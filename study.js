'use strict';

const lesson = (() => {
  const full=Guitar.study();
  let score=full, isolate=-1, source, buffer, lastKey='', animation;
  const colors=['','#202020','#202020','#202020','#202020'];
  const tips=[
    'Middle on low E, index on A, pinky on high e. Let the three inner open strings ring.',
    'Start on A. Arch the index on B so the open high e stays clear.',
    'Middle on A, ring on D. Keep both fingertips clear of the open G string.',
    'Start on open D. Keep the index and middle apart on fret 2. Ring takes B at fret 3.'
  ];
  part='rh';
  cam='multi';

  // Convert millimetres to the original instrument coordinate system only here.
  function hand(){
    const h=Guitar.pose(score,pos);
    const pts=h.fingers.map(p=>{
      if(!p)return null;
      const y=sy(p.s,'rh');
      // Bind endpoints differ from the fleshy pads. The curled middle
      // finger on high e needs an extra lateral correction (see tests/inspect.js).
      const treble=p.n===2?clamp((p.s-2)/3):0;
      // Submillimetre pad compensation by digit and lateral reach.
      const correction=[0,.38-.15*p.s,.15-.15*Math.min(2,p.s)+.03*Math.max(0,p.s-2)-.25*treble**2,.065-.02*p.s+.04*Math.max(0,1-Math.abs(p.s-2)),.059];
      const z=[0,0,-.010,.0045,.011][p.n]+.03*treble+(p.lift+correction[p.n])/100;
      return {x:300-p.mm/1.835,y,bar:y,contact:clamp(1-p.lift/3),z,padY:-.05*treble,lift:0};
    });
    const y=sy(h.pick.s,'rh');
    // Sample across the loop boundary. The larger joints anticipate
    // several string crossings while the plectrum follows the exact score.
    const at=dt=>Guitar.pose(score,(pos+score.duration+dt)%score.duration).pick;
    const pre=at(-.058),post=at(.058),lead=at(.023),lag=at(-.023);
    const support=(pre.s+post.s+2*(lag.s+lead.s)+3*h.pick.s)/9;
    return {pts,x:300-h.center/1.835,depth:0,px:-20+.25*y,y,
      roll:.018*y,clearance:.105*h.pick.lift,travel:h.u,
      sweep:(post.s-pre.s)*.18,
      support:sy(support,'rh')*.018,load:(pre.lift+post.lift+lead.lift+lag.lift)*.25,
      release:h.pick.lift};
  }

  // Solve a planar three-link curl. Coupled DIP flexion keeps a single
  // continuous solution as the hand opens. Lengths come from the bind mesh.
  function curl(root,tip,[a,b,c]){
    const axis=tip.clone().sub(root), distance=axis.length();
    axis.normalize();
    const arc=new THREE.Vector3(0,.45,1);
    arc.addScaledVector(axis,-arc.dot(axis)).normalize();
    const ratio=.72;
    let lo=0,hi=2;
    for(let j=0;j<20;j++){
      const theta=(lo+hi)/2;
      const span2=a*a+b*b+c*c+2*(a*b*Math.cos(theta)+
        b*c*Math.cos(theta*ratio)+a*c*Math.cos(theta*(1+ratio)));
      if(span2>distance**2)lo=theta;else hi=theta;
    }
    const total=lo*(1+ratio);
    const angle=Math.atan2(b*Math.sin(lo)+c*Math.sin(total),a+b*Math.cos(lo)+c*Math.cos(total));
    const along=(start,l,t)=>start.clone().addScaledVector(axis,l*Math.cos(t)).addScaledVector(arc,l*Math.sin(t));
    const pip=along(root,a,angle);
    return [pip,along(pip,b,angle-lo)];
  }

  function camera(view){
    cam=view;
    for(const b of $('views').children) {
      b.classList.toggle('on',b.dataset.view===cam);
      b.setAttribute('aria-pressed',b.dataset.view===cam);
    }
    draw();
  }

  const label=(x,y,t,size=14,color='#202020',weight=500)=>
    '<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+color+'" font-size="'+size+'" font-weight="'+weight+'">'+t+'</text>';
  const line=(x,y,x2,y2,w=1,c='#aaa')=>
    '<line x1="'+x+'" x2="'+x2+'" y1="'+y+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'"/>';
  function diagram(g){
    let svg='<svg viewBox="0 0 268 225" role="img" aria-label="'+g.name+' '+g.strings.map(x=>x.f<0?'skip':x.f).join(' ')+'">';
    for(let j=0;j<=4;j++){
      svg+=line(28,48+36*j,238,48+36*j,j?1.4:5,j?'#aaa':'#202020');
      if(j)svg+=label(10,34+36*j,j,11,'#666');
    }
    for(const {s,n,f,midi} of g.strings){
      const x=28+42*s;
      svg+=label(x,15,strs[s],14,'#666',600)+line(x,48,x,192,2.25-.28*s,'#666');
      if(f<=0)svg+=label(x,38,f===0?'○':'×',18);
      else svg+='<circle cx="'+x+'" cy="'+(30+36*f)+'" r="14" fill="'+colors[n]+'"/>'+label(x,35+36*f,' IMRP'[n],14,'white',700);
      svg+=label(x,214,midi===null?'–':Guitar.note(midi),14,'#202020',600);
    }
    $('diagram').innerHTML=svg+'</svg>';
  }
  function tab(g,active){
    let svg='<svg viewBox="0 0 230 145" aria-hidden="true">'+label(18,21,g.name,19,'#202020',700);
    if(active>=0)svg+='<rect x="'+(40+60*active)+'" y="4" width="40" height="137" rx="6" fill="#dedede"/>';
    for(let j=0;j<3;j++)svg+=label(60+60*j,21,['1 ↓','3 ↓','& ↑'][j],15);
    for(const {s,f} of g.strings){
      const y=130-18*s;
      svg+=label(14,y+5,strs[s],13)+line(30,y,222,y,.85);
      if(f>=0)for(let j=0;j<3;j++){
        const x=60+60*j;
        svg+='<rect x="'+(x-8)+'" y="'+(y-8)+'" width="16" height="16" fill="'+(j===active?'#dedede':'#fff')+'"/>'+label(x,y+5,f,14,'#202020',600);
      }
    }
    return svg+'</svg>';
  }
  function display(){
    const h=Guitar.pose(score,pos);
    const i=isolate<0?h.i:isolate;
    const which=score.strokes.findLastIndex(x=>x.t<=pos)%3;
    const changing=h.u>0 && isolate<0;
    const attack=score.attacks.findLast(e=>e.t<=pos+1e-7);
    const exact=attack && pos-attack.t<.012;
    const key=[i,which,changing,isolate,exact?attack.s:''].join('/');
    if(lastKey!==key){
      const g=full.grips[i],next=full.grips[(i+1)%4].name;
      $('symbol').textContent=g.name;
      $('coming').textContent=isolate<0?'Next  →  '+next:'Repeating '+g.name;
      $('tip').textContent=tips[i];
      $('stroke').textContent=changing?'Move to '+next:
        (which===2?'↑ Up':'↓ Down')+'   ·   '+(which===2?'1 → '+(6-g.sounding[0].s):(6-g.sounding[0].s)+' → 1')+(exact?'   ·   String '+(6-attack.s)+'   /   '+Guitar.note(attack.midi):'   ·   '+g.sounding.length+' strings');
      diagram(g);
      full.grips.forEach((grip,j)=>{
        const b=$('tabs').children[j];
        b.classList.toggle('current',i===j);
        b.setAttribute('aria-current',i===j);
        b.innerHTML=tab(grip,i===j&&!changing?which:-1);
      });
      lastKey=key;
    }
    $('clock').textContent=pos.toFixed(2)+' / '+score.duration.toFixed(1)+' s';
    $('scrub').value=pos;
    draw();
  }
  function clock(){
    if(!playing)return pos;
    const stampOut=ctx.getOutputTimestamp?.().contextTime??ctx.currentTime;
    return (origin+Math.max(0,stampOut-stamp)*speed)%score.duration;
  }
  function tick(){
    pos=clock();
    display();
    animation=requestAnimationFrame(tick);
  }
  function stop(){
    pos=clock();
    playing=false;
    cancelAnimationFrame(animation);
    if(source){source.stop();source.disconnect();source=null}
    $('start').textContent='▶  Play';
  }
  function start(){
    ctx??=new AudioContext();
    ctx.resume();
    if(!buffer){
      const data=practiceBuffer(score,speed);
      buffer=ctx.createBuffer(1,data.length,24000);
      buffer.copyToChannel(data,0);
    }
    source=ctx.createBufferSource();
    source.buffer=buffer;
    source.loop=true;
    source.connect(ctx.destination);
    origin=pos%score.duration;
    stamp=ctx.currentTime+.035;
    source.start(stamp,origin/speed);
    playing=true;
    $('start').textContent='Ⅱ  Pause';
    tick();
  }
  function change(fn){
    const resume=playing;
    stop();
    fn();
    if(resume)start();else display();
  }
  function setLoop(i){
    isolate=i;
    score=i<0?full:Guitar.study([full.grips[i].name]);
    buffer=null;
    $('scrub').max=score.duration;
    $('solo').classList.toggle('on',i>=0);
    $('solo').setAttribute('aria-pressed',i>=0);
  }
  function selectChord(i){
    change(()=>{
      if(isolate>=0)setLoop(i);
      pos=isolate<0?i*Guitar.bar:0;
    });
  }
  function initStudy(){
    // Direct file previews lack the HTTP origin needed by the full stem player.
    if(location.protocol==='file:'){
      const link=document.querySelector('header a');
      link.href='https://vidanamario.github.io/pm-rehearsal/advanced.html';
      link.textContent='Live advanced mode ↗';
    }
    try{draw=buildStage($('viewport'),lesson)}
    catch(err){
      console.warn('3D unavailable',err);
      for(const id of ['views','camera','viewport','points'])$(id).hidden=true;
      $('webglNotice').hidden=false;
      draw=()=>{};
    }
    for(const b of $('views').children)b.onclick=()=>camera(b.dataset.view);
    full.grips.forEach((g,i)=>{
      const b=document.createElement('button');
      b.setAttribute('aria-label','Go to '+g.name);
      b.onclick=()=>selectChord(i);
      $('tabs').append(b);
    });
    $('step').onclick=()=>{
      stop();
      pos=score.attacks.find(e=>e.t>pos+.00001)?.t??0;
      display();
    };
    $('start').onclick=()=>{if(playing){stop();display()}else start()};
    $('rate').onchange=e=>change(()=>{speed=Number(e.target.value);buffer=null});
    $('scrub').oninput=e=>change(()=>{pos=Number(e.target.value)});
    $('solo').onclick=()=>change(()=>{
      const i=isolate<0?Guitar.pose(full,pos).i:isolate;
      setLoop(isolate<0?i:-1);
      pos=isolate<0?i*Guitar.bar:0;
    });
    document.addEventListener('keydown',e=>{
      if(e.target.matches('input,select')||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.code==='Space'){e.preventDefault();if(!e.repeat)$('start').click()}
      if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();
        const i=isolate<0?Guitar.pose(full,pos).i:isolate;
        selectChord((i+(e.key==='ArrowLeft'?3:1))%4);
      }
    });
    window.addEventListener('resize',()=>draw());
    setLoop(-1);
    camera('multi');
    display();
  }
  return {hand,camera,curl,initStudy,shortLoop:()=>isolate>=0};
})();
lesson.initStudy();
