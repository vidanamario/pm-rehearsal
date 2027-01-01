'use strict';

// Scores use string indices 0..5 (bass to treble), -1 for skip, 0 for open.
// Times are seconds at practice tempo. Positions are millimetres from the nut.
const Guitar = (() => {
  const standard = Object.freeze([40,45,50,55,59,64]);
  const names = ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  const note = m => names[m%12]+(Math.floor(m/12)-1);
  const fretMm = (f,scale=649.59) => scale*(1-2**(-f/12));
  const gap = 8.424; // V5.2 model in millimetres
  const shapes = {
    G: [[3,2,0,0,0,3],[2,1,0,0,0,4]],
    C: [[-1,3,2,0,1,0],[0,3,2,0,1,0]],
    Em:[[0,2,2,0,0,0],[0,2,3,0,0,0]],
    D: [[-1,-1,0,2,3,2],[0,0,0,1,3,2]],
    F: [[1,3,3,2,1,1],[1,3,4,2,1,1]]
  };
  function check(test,message) {
    if(!test) throw new RangeError(message);
  }
  function validateTuning(tuning) {
    check(Array.isArray(tuning) && tuning.length===6 &&
      Array.from(tuning).every(m=>Number.isInteger(m)&&m>=0&&m<=105),'Invalid six-string tuning');
  }
  function positions(midi,tuning=standard) {
    validateTuning(tuning);
    check(Number.isInteger(midi)&&midi>=0&&midi<=127,'Invalid MIDI pitch');
    return tuning.flatMap((p,s)=>midi>=p && midi-p<=22 ? [{s,f:midi-p}] : []);
  }
  // Dynamic programming over a monophonic phrase. Hard tab constraints take priority.
  function phrase(notes,tuning=standard) {
    let frontier=[{cost:0}];
    for (const {midi,string,fret} of notes) {
      const candidates=positions(midi,tuning).filter(({s,f})=>
        (string===undefined||s===string)&&(fret===undefined||f===fret));
      check(candidates.length,'Unplayable note or inconsistent tab');
      frontier=candidates.map(({s,f})=>{
        let best={cost:Infinity};
        for(const prev of frontier) {
          const cost=prev.cost + f*.06 + (prev.s===undefined?0:
            Math.abs(s-prev.s)*1.2 + (prev.f&&f?Math.abs(f-prev.f):0));
          if(cost<best.cost) best={s,f,midi,cost,prev};
        }
        return best;
      });
    }
    const path=[];
    let end=frontier.sort((a,b)=>a.cost-b.cost)[0];
    while(end.prev) {
      path.push({s:end.s,f:end.f,midi:end.midi});
      end=end.prev;
    }
    return path.reverse();
  }
  function chord(name,shape=shapes[name],tuning=standard) {
    validateTuning(tuning);
    const match=/^([A-G])([#b]?)(m?)$/.exec(name);
    check(match && shape?.[0]?.length===6 && shape?.[1]?.length===6,'Expected major or minor triad and six strings');
    const root=({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[match[1]]+({'':0,'#':1,b:-1})[match[2]];
    const required=[0,match[3]?3:4,7].map(x=>(root+x+12)%12);
    const strings=[], fingers=[];
    for(let s=0;s<6;s++) {
      const f=shape[0][s],n=shape[1][s];
      check(Number.isInteger(f)&&f>=-1&&f<=22,'Invalid fret');
      check(Number.isInteger(n)&&(f>0?n>=1&&n<=4:n===0),'Invalid finger');
      const midi=f<0?null:tuning[s]+f;
      strings.push({s,f,n,midi});
      if(f<=0) continue;
      let p=fingers[n];
      if(p) {
        check(p.f===f,'Finger assigned to different frets');
        for(let i=p.s+1;i<s;i++) check(strings[i].f>=f,'Barre blocks lower string stop');
        p.last=s;
      } else fingers[n]={s,f,n,last:s};
    }
    const sounding=strings.filter(x=>x.f>=0);
    const heard=new Set(sounding.map(x=>x.midi%12));
    check(heard.size===3 && required.every(pc=>heard.has(pc)),'Voicing disagrees with chord');
    const points=fingers.filter(Boolean);
    for(const p of points) {
      const peers=points.filter(q=>q.f===p.f);
      // Stagger fingertips sharing a fret to leave room for their pads.
      const spread=peers.length===2 && Math.abs(peers[1].s-peers[0].s)>2 ? .23 : .54;
      const inset=peers.length===1 ? .22 : .2+spread*(1-peers.indexOf(p)/(peers.length-1));
      p.mm=fretMm(p.f)-inset*(fretMm(p.f)-fretMm(p.f-1));
    }
    for(const p of points) for(const q of points) if(q.n>p.n) {
      const d=Math.hypot(p.mm-q.mm,(p.s-q.s)*gap);
      check(d>=12 && d<=64+18*(q.n-p.n-1),'Outside modeled finger span');
    }
    return {name,strings,sounding,fingers};
  }

  const bar=3.2, step=.012, shift=.32;
  const pattern=[[0,1],[1.6,1],[2,-1]];
  function study(order=['G','C','Em','D']) {
    check(order.length,'Empty exercise');
    check(order.every(name=>['G','C','Em','D'].includes(name)),'Unsupported study grip');
    const grips=order.map(name=>chord(name));
    const strokes=[],attacks=[];
    grips.forEach((g,i)=>{
      for(const [offset,dir] of pattern) {
        const t=i*bar+offset;
        const list=dir===1?g.sounding:g.sounding.slice().reverse();
        check(list.at(-1).s===list[0].s+dir*(list.length-1),'Stroke crosses a skipped string');
        const end=t+step*(list.length-1);
        const stroke={i,t,end,dir,first:list[0].s,last:list.at(-1).s};
        strokes.push(stroke);
        list.forEach((p,j)=>attacks.push({...p,i,t:t+step*j,dir,
          until:Math.min((i+1)*bar-shift-.045,t+(offset===0?1.45:dir>0?.38:.8))}));
      }
    });
    return {grips,strokes,attacks,duration:bar*grips.length};
  }
  const unit=x=>Math.max(0,Math.min(1,x));
  const ease=x=>unit(x)**2*(3-2*unit(x));
  const mix=(a,b,t)=>a+(b-a)*t;
  function pickAt(score,t) {
    // Linear through the strings. The return travels above them.
    const k=score.strokes.findLastIndex(x=>x.t<=t);
    const a=score.strokes[k],b=score.strokes[k+1]||{...score.strokes[0],t:score.duration};
    if(t<=a.end) return {s:a.first+a.dir*(t-a.t)/step,lift:0,dir:a.dir};
    const tail=t-a.end, lead=b.t-t, window=.035;
    const follow=d=>window/(4*step)*(1-(1-unit(d/window))**4);
    const phase=ease((tail-window)/(b.t-a.end-2*window));
    return {s:mix(a.last+a.dir*follow(tail),b.first-b.dir*follow(lead),phase),
      lift:ease(Math.min(tail,lead)/window),dir:phase<.5?a.dir:b.dir};
  }

  function gripPose(g) {
    const points=g.fingers.filter(Boolean);
    const offsets=[0,30,8,-11,-30];
    const center=points.reduce((sum,p)=>sum+p.mm+offsets[p.n],0)/points.length;
    const fingers=[null];
    for(let n=1;n<=4;n++) {
      const p=g.fingers[n];
      fingers.push(p?{...p,lift:0}:{n,s:n===4?5.35:n===3?3.17:3.8,mm:center-offsets[n]+(n===3?7.34:0),lift:n===3?33:19});
    }
    return {center,fingers};
  }
  function pose(score,time) {
    const t=Math.max(0,Math.min(time,score.duration));
    const i=Math.min(Math.floor((t+1e-9)/bar),score.grips.length-1);
    const a=gripPose(score.grips[i]),b=gripPose(score.grips[(i+1)%score.grips.length]);
    const u=unit(1-((i+1)*bar-t-.045)/shift);
    const travel=ease((u-.17)/.66);
    const fingers=a.fingers.map((p,n)=>{
      if(!n) return null;
      const q=b.fingers[n];
      const change=Math.hypot(p.mm-q.mm,(p.s-q.s)*gap);
      const arc=ease(u/.32)*ease((1-u)/.32);
      // Abduct the little finger during a crossing release. Leave held
      // contacts and stationary targets untouched.
      const spread=n===4?Math.min(.36,change*.018)*Math.sin(travel*Math.PI):0;
      return {n,mm:mix(p.mm,q.mm,travel),s:mix(p.s,q.s,travel)+spread,
        lift:mix(p.lift,q.lift,travel)+arc*Math.min(13,change*.58)};
    });
    return {i,fingers,center:mix(a.center,b.center,travel),pick:pickAt(score,t),u};
  }
  return {note,fretMm,standard,positions,phrase,chord,study,pose,bar,step,shift,gap};
})();
if(typeof module!=='undefined') module.exports=Guitar;
