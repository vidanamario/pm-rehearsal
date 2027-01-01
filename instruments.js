'use strict';
const Instruments=(()=>{
 const choices={rh:['strat','Olympic white'],lead:['jaguar','Lake blue'],bass:['precision','Sunburst']};
 const allowed=k=>k==='bass'?['precision','jazz']:['strat','jaguar','casino'];
 const key='pm-rehearsal.instruments.v1';
 try{
  const state=JSON.parse(localStorage.getItem(key));
  for(const k in choices){
   const pair=state?.[k];
   if(Array.isArray(pair)&&allowed(k).includes(pair[0])&&Coatings.palette(Plans[pair[0]]).includes(pair[1]))choices[k]=pair;
  }
 }catch{}
 const plan=k=>Plans[choices[k][0]];
 function controls(redraw){
  const root=document.querySelector('#instrument');
  const model=document.createElement('select'),palette=document.createElement('div');
  model.setAttribute('aria-label','Instrument model');
  const inspect=document.createElement('button'),area=document.createElement('select');
  inspect.className='inspect';inspect.id='inspect';inspect.textContent='Inspect';
  inspect.setAttribute('aria-pressed','false');
  area.id='detail';area.setAttribute('aria-label','Inspect detail');
  area.append(...['Whole instrument','Body','Headstock','Bridge','Back'].map((s,i)=>new Option(s,i)));area.hidden=true;
  root.append(model,palette,inspect,area);
  let current;
  function update(){
   const d=plan(current),name=choices[current][1];
   try{localStorage.setItem(key,JSON.stringify(choices))}catch{}
   for(const b of palette.children)b.setAttribute('aria-pressed',b.title===name);
   model.title=d.name+' · '+d.scale+' mm · '+d.frets+' frets';
  }
  function swatches(){
   const d=plan(current);
   palette.replaceChildren(...Coatings.palette(d).map(name=>{
    const b=document.createElement('button');
    b.title=name;b.setAttribute('aria-label',Coatings.names[name]||name);
    b.style.background=name.endsWith('burst')?'radial-gradient(#edb453,#8b3016 51%,#281708 72%)':Coatings.colors[name];
    b.onclick=()=>{choices[current][1]=name;update();redraw()};
    return b;
   }));
   update();
  }
  model.onchange=()=>{
   const pair=choices[current];pair[0]=model.value;
   if(!Coatings.palette(plan(current)).includes(pair[1]))pair[1]=model.value==='casino'?'Natural':'Olympic white';
   swatches();redraw();
  };
  function toggle(value){area.hidden=!value;inspect.textContent=value?'Done':'Inspect';inspect.setAttribute('aria-pressed',value)}
  inspect.onclick=()=>{toggle(area.hidden);area.value=0;redraw()};
  area.onchange=redraw;
  return k=>{
   root.hidden=!choices[k];
   if(current!==k){
    current=k;toggle(false);
    if(!root.hidden){
     model.replaceChildren(...allowed(k).map(id=>new Option(Plans[id].name,id)));
     model.value=choices[k][0];swatches();
    }
   }
   return area.hidden?-1:Number(area.value);
  };
 }
 function mount(root,k,tools){
  const cache=new Map();let live,previous;
  root.userData.cutaway=on=>{
   const [id,finish]=choices[k];
   if(!cache.has(id))cache.set(id,buildInstrument(root,plan(k),tools));
   if(live!==cache.get(id)){
    if(live)live.p.visible=false;
    live=cache.get(id);live.p.visible=true;previous=null;
   }
   if(previous!==finish){live.paint(finish);previous=finish}
   for(const m of live.cover){
    if(m.material.transparent===on)continue;
    m.material.transparent=on;m.material.depthWrite=!on;m.material.opacity=on?.105:1;m.material.needsUpdate=true;
   }
   return live;
  };
  return root;
 }
 return {controls,mount,plan,scale:k=>plan(k).scale};
})();