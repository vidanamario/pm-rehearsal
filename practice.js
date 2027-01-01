'use strict';

// V5.2 already carries per-part energy samples at 20 Hz. Visualize their
// envelope, without downloading or decoding another copy of a recording.
const Practice=(()=>{
  let region=null,drag=null,changes=[],last=-1,sourceSong,sourceWidth=0;
  function paint(){
    const canvas=$('energy'),w=canvas.clientWidth;
    if(!song||!w||sourceSong===song&&sourceWidth===w)return;
    sourceSong=song;sourceWidth=w;
    canvas.width=w*2;canvas.height=88;
    const brush=canvas.getContext('2d');
    if(!brush)return;
    const size=song.duration*20;
    brush.fillStyle='#888';
    const bars=[];
    for(let x=0;x<w;x+=3){
      let value=0,count=0;
      for(let i=Math.floor(x*size/w);i<(x+3)*size/w;i++){
        let power=0;
        for(const part of Object.values(song.env))power+=parseInt(part[i]||'0',16)**2;
        value+=power;count++;
      }
      bars.push(value/count);
    }
    const peak=Math.max(1,...bars);
    for(let x=0;x<w;x+=3){
      const h=2+41*bars[x/3]/peak;
      brush.fillRect(x*2,44-h,3,h*2);
    }
  }
  function mark(bounds){
    const box=$('selection');
    box.hidden=!bounds;
    $('loopBar').textContent=bounds?'Clear range':'Loop bar';
    $('loopBar').classList.toggle('on',!!bounds);
    if(bounds){
      box.style.left=bounds[0]*100/song.duration+'%';
      box.style.width=(bounds[1]-bounds[0])*100/song.duration+'%';
      $('rangeHint').textContent='Loop  '+time(bounds[0])+' – '+time(bounds[1])+'  ·  '+(bounds[1]-bounds[0]).toFixed(2)+' s';
    }else $('rangeHint').textContent='Click to seek · Drag to loop';
  }
  function setRange(bounds){
    region=bounds;
    mark(region);
    loop=false;$('loop').classList.remove('on');
    if(region)jump(region[0]);
  }
  function onSeek(t){
    if(region&&(t<region[0]||t>=region[1]))setRange(null);
  }
  function reset(){
    drag=null;region=null;last=-1;changes=[];
    for(let j=0;j<grips.length;j++){
      if(grips[j]!==grips[j-1])changes.push({name:grips[j].name,t:j?song.ts[j]:0,slot:j});
    }
    mark(null);paint();
  }
  function mini(name){
    const shape=song.shapes[name],map=fingerings[shape];
    if(!shape||name==='N')return '';
    let svg='<svg viewBox="0 0 82 72" aria-hidden="true">';
    const base=Math.max(1,Math.max(...[...shape].map(x=>Number(x)||0))-3);
    for(let i=0;i<=4;i++)svg+='<path d="M16 '+(16+i*13)+'h60" stroke="#888" stroke-width="'+(i===0&&base===1?2:1)+'"/>';
    if(base>1)svg+='<text x="5" y="26">'+base+'</text>';
    for(let i=0;i<6;i++){
      const x=16+12*i;
      svg+='<path d="M'+x+' 16v52" stroke="#aaa"/>';
      if('x0'.includes(shape[i]))svg+='<text x="'+x+'" y="11">'+(shape[i]==='x'?'×':'○')+'</text>';
      else{
        const y=22.5+(Number(shape[i])-base)*13;
        svg+='<circle cx="'+x+'" cy="'+y+'" r="5.8" fill="#222"/>';
        if(map)svg+='<text x="'+x+'" y="'+(y+3.2)+'" fill="white" font-size="9">'+' IMRPT'[map[i]]+'</text>';
      }
    }
    return svg+'</svg>';
  }
  function display(){
    paint();
    $('needle').style.left=clamp(pos/song.duration)*100+'%';
    const strip=$('voicings');
    $('harmony').hidden=part!=='rh';
    if(part!=='rh')return;
    const current=grips[slot];
    if(current===last)return;
    last=current;
    const i=changes.findLastIndex(e=>e.slot<=slot);
    strip.replaceChildren();
    for(const e of changes.slice(i,i+4)){
      const b=document.createElement('button');
      const tag=document.createElement('span'),shape=song.shapes[e.name];
      const title=document.createElement('b'),caption=document.createElement('small');
      title.textContent=describe(e.name);caption.textContent=time(e.t);
      tag.append(title,caption);b.append(tag);
      b.insertAdjacentHTML('beforeend',mini(e.name));
      b.setAttribute('aria-label',title.textContent+' '+(shape||'')+' at '+caption.textContent);
      if(e===changes[i])b.setAttribute('aria-current','true');
      b.onclick=()=>jump(e.t);
      strip.append(b);
    }
  }
  function bind(){
    const el=$('energy');
    const x=e=>clamp((e.clientX-el.getBoundingClientRect().left)/el.clientWidth)*song.duration;
    function bounds(e){
      const a=drag.start,b=x(e);
      return [Math.min(a,b),Math.max(a,b)];
    }
    el.onpointerdown=e=>{
      if(e.button||drag)return;
      el.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,start:x(e),px:e.clientX};
    };
    el.onpointermove=e=>{
      if(drag?.id===e.pointerId && Math.abs(e.clientX-drag.px)>=5)mark(bounds(e));
    };
    el.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      const span=bounds(e),moved=Math.abs(e.clientX-drag.px);
      drag=null;
      if(moved>=5&&span[1]-span[0]>=.25)setRange(span);
      else{mark(region);jump(x(e))}
    };
    el.onlostpointercapture=el.onpointercancel=()=>{drag=null;mark(region)};
    $('loopBar').onclick=()=>setRange(region?null:[barTime(idx),barTime(idx+1)]);
  }
  return {bind,display,reset,onSeek,get range(){return region},clear:()=>setRange(null)};
})();
