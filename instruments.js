'use strict';

// Nominal scale lengths in mm. Preserve string index, fret number and tuning
// when a player changes instruments. Each musician owns a separate selection.
const Instruments=(()=>{
  const models={
    strat:['Fender Stratocaster',647.7],jaguar:['Fender Jaguar',609.6],
    casino:['Epiphone Casino',628.65],precision:['Fender Precision Bass',863.6],
    jazz:['Fender Jazz Bass',863.6]
  };
  const finishes={
    'Black':'#17191e','Olympic white':'#f5efdc','Cherry':'#a21d2a',
    'Seafoam':'#78bfa9','Lake blue':'#306997','Natural':'#deb074','Sunburst':'#ad5423'
  };
  const choices={rh:['strat','Olympic white'],lead:['jaguar','Lake blue'],bass:['precision','Sunburst']};
  const allowed=k=>k==='bass'?['precision','jazz']:['strat','jaguar','casino'];
  const storageKey='pm-rehearsal.instruments.v1';
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey));
    for(const k in choices){
      const pair=saved?.[k];
      if(Array.isArray(pair)&&allowed(k).includes(pair[0])&&Object.hasOwn(finishes,pair[1]))choices[k]=pair;
    }
  }catch{}
  function scale(k){return models[choices[k][0]][1]}
  function controls(redraw){
    const root=document.querySelector('#instrument');
    const model=document.createElement('select'),palette=document.createElement('div');
    model.setAttribute('aria-label','Instrument model');
    root.append(model,palette);
    let current;
    function update(){
      try{localStorage.setItem(storageKey,JSON.stringify(choices))}catch{}
      for(const b of palette.children)b.setAttribute('aria-pressed',b.title===choices[current][1]);
      model.title=models[model.value][0]+' · '+scale(current)+' mm';
    }
    model.onchange=()=>{choices[current][0]=model.value;update();redraw()};
    for(const [name,color] of Object.entries(finishes)){
      const b=document.createElement('button');
      b.title=name;
      b.setAttribute('aria-label',name);
      b.style.background=name==='Sunburst'?'radial-gradient(#edb453,#8b3016 51%,#281708 72%)':color;
      b.onclick=()=>{choices[current][1]=name;update();redraw()};
      palette.append(b);
    }
    return k=>{
      root.hidden=!choices[k];
      if(root.hidden||current===k)return;
      current=k;
      model.replaceChildren(...allowed(k).map(id=>new Option(models[id][0],id)));
      model.value=choices[k][0];
      update();
    };
  }

  // Rigid parts are built lazily and merged once per model. The hand mesh
  // stays parented to the instrument root during changes.
  function mount(root,k,tools){
    const {T,group,mesh,oval,box,rod,arc,merge,mat,tex,steel,gray,wood,black,cream,gy,sy}=tools;
    const bass=k==='bass',count=bass?4:6;
    const cache=new Map();
    let live,previous;
    function make(id){
      const p=group(root),casino=id==='casino',jag=id==='jaguar',jazz=id==='jazz',strat=id==='strat';
      const nut=scale(k)/100-1.24,w=bass?.284:.255;
      const x=f=>(nut+1.24)*2**(-f/12)-1.24,L=x(22);
      const lacquer=mat(0xffffff,43).clone();
      const guard=mat(cream,26).clone();
      const body=new T.Shape();
      const curve=(...pts)=>body.bezierCurveTo(...pts);
      if(casino){
        body.moveTo(-1.49,1.92);
        curve(-3.86,1.88,-3.86,-1.88,-1.49,-1.92);
        curve(-.42,-1.96,-.28,-.84,.49,-1.27);
        curve(1.45,-1.83,1.94,-.58,1.37,-.62);
        curve(.82,-.69,.72,-.34,.78,0);
        curve(.72,.34,.82,.69,1.37,.62);
        curve(1.94,.58,1.45,1.83,.49,1.27);
        curve(-.28,.84,-.42,1.96,-1.49,1.92);
      }else if(jag||jazz){
        body.moveTo(-1.87,1.64);
        curve(-3.45,1.48,-3.22,-1.23,-1.79,-1.5);
        curve(-.83,-1.68,-.61,-1.19,.4,-1.42);
        curve(1.51,-1.7,2.03,-.28,1.29,-.55);
        curve(.45,-.76,.08,.66,1.31,.57);
        curve(jazz?3.65:2.75,.39,jazz?2.3:1.85,1.29,.75,1.16);
        curve(-.48,.99,-.85,1.76,-1.87,1.64);
      }else{
        body.moveTo(-1.55,1.58);
        curve(-3.45,1.57,-3.33,-1.57,-1.49,-1.61);
        curve(-.61,-1.68,-.34,-.73,.45,-1.08);
        curve(1.42,-1.44,1.91,-.35,1.27,-.56);
        curve(.04,-.95,.16,.91,1.35,.65);
        curve(bass?3.67:2.74,.31,bass?2.63:2.04,1.55,1.02,1.29);
        curve(-.45,.9,-.62,1.62,-1.55,1.58);
      }
      const depth=casino?.41:.37;
      const geo=new T.ExtrudeGeometry(body,{depth,bevelSize:.063,bevelThickness:.06,bevelSegments:6,curveSegments:24});
      const {position,uv}=geo.attributes;
      for(let i=0;i<position.count;i++)uv.setXY(i,(position.getX(i)+3.4)/6,(position.getY(i)+2)/4);
      mesh(p,geo,lacquer,0,0,-depth-.15);
      const burst=tex((g,W,H)=>{
        const fill=g.createRadialGradient(.43*W,H/2,20,.43*W,H/2,.49*H);
        for(const [t,c] of [[0,'#ffcd71'],[.48,'#d8802a'],[.73,'#952f13'],[.92,'#371811'],[1,'#1f100d']])fill.addColorStop(t,c);
        g.fillStyle=fill;g.fillRect(0,0,W,H);
        for(let i=0;i<H;i++){
          g.fillStyle='rgba(55,22,5,'+(.034+.032*Math.sin(i*.77))+')';
          g.fillRect(0,i,W,1);
        }
      },768,512);
      if(casino){
        const outline=body.getPoints(30).map(v=>[v.x,v.y,-.099]);
        arc(p,cream,outline,.021,200);
        for(const sign of [-1,1]){
          const hole=[[-1.65,1.12],[-1.52,1.22],[-1.23,1.04],[-.73,.94],[-.56,.79],[-.49,.86]].map(([a,b])=>[a,b*sign,-.089]);
          arc(p,0x20120b,hole,.036);
          for(const v of [hole[0],hole.at(-1)])oval(p,0x20120b,...v,.07,.059,.022);
          rod(p,steel,[-3.24,sign*.14,-.09],[-2.11,sign*.28,-.024],.025);
        }
        box(p,steel,-2.11,0,-.027,.125,.67,.06);
        for(let i=0;i<count;i++){
          const y=gy(k,sy(i,k));
          rod(p,steel,[-2.11,y,-.014],[-1.24,y,0],.006);
        }
        const plate=new T.Shape();
        plate.moveTo(-1.01,-.34);plate.lineTo(.59,-.34);
        plate.bezierCurveTo(.9,-1.1,.35,-.98,-.19,-.74);
        plate.lineTo(-1.01,-.52);plate.closePath();
        mesh(p,new T.ExtrudeGeometry(plate,{depth:.022,bevelEnabled:false}),cream,0,0,-.086);
      }else{
        const plate=group(p);
        plate.scale.set(jag?.63:.62,jag?.72:.68,.05);
        plate.position.set(-.12,-.048,-.087);
        mesh(plate,new T.ExtrudeGeometry(body,{depth:.2,bevelEnabled:false}),guard);
        if(jag){
          oval(p,steel,-2.16,0,-.072,.48,.45,.025);
          box(p,gray,.55,-.79,-.064,.58,.29,.037);
          box(p,gray,.66,.78,-.064,.67,.26,.037);
          for(let i=0;i<3;i++)box(p,black,.37+i*.17,-.79,-.026,.068,.15,.059);
          for(let i=0;i<2;i++)oval(p,black,.51+.25*i,.78,-.03,.064,.082,.03);
          for(let i=0;i<6;i++){
            const y=gy(k,sy(i,k));
            rod(p,steel,[-2.02,y,-.038],[-1.24,y,0],.005);
          }
          box(p,gray,-2.03,0,-.049,.15,.61,.067);
        }
        if(jag||strat){
          const u=jag?-2.14:-1.29;
          arc(p,steel,[[u,-.31,-.02],[u+.07,-.39,.15],[u+.52,-.62,.202],[u+.78,-.66,.223]],.016);
          rod(p,cream,[u+.78,-.66,.223],[u+1.04,-.7,.23],.036);
        }
      }
      const neck=group(p,(L+nut)/2,0,-.16);
      const back=rod(neck,wood,[-(nut-L)/2,0,0],[(nut-L)/2,0,0],w,w,36);
      back.scale.z*=.384;
      const board=mat(0x462e23);
      box(p,board,(L+nut)/2,0,-.101,nut-L,w*2,.118);
      for(let f=0;f<=22;f++){
        const u=x(f);
        rod(p,f?steel:cream,[u,-w,-.039],[u,w,-.039],f?.012:.028);
        if([3,5,7,9,12,15,17,19,21].includes(f)){
          const mid=(u+x(f-1))/2;
          if(casino)box(p,cream,mid,0,-.041,.064,.27,.004).rotation.z=-.18;
          else for(const y of f===12?[-.112,.112]:[0])oval(p,cream,mid,y,-.041,.041,.041,.004);
          oval(p,cream,mid,w,-.104,.019,.006,.019);
        }
      }
      const hs=group(p,nut,0,-.168);
      if(casino){
        box(hs,black,.65,0,0,1.31,.69,.21);
        box(hs,cream,.71,0,.112,.237,.13,.012).rotation.z=.78;
      }else{
        const head=new T.Shape();
        head.moveTo(0,-w);head.lineTo(0,w);
        head.bezierCurveTo(.35,.37,.8,.32,1.16,.36);
        head.bezierCurveTo(1.78,.47,1.79,-.36,1.25,-.23);
        head.bezierCurveTo(.48,.019,.34,-.23,0,-w);
        mesh(hs,new T.ExtrudeGeometry(head,{depth:.19,bevelSize:.018,bevelThickness:.016}),wood,0,0,-.1);
      }
      box(p,gray,-1.27,0,-.069,.31,.686,.078);
      for(let i=0;i<count;i++){
        const y=gy(k,sy(i,k)),tx=casino?.24+.36*Math.min(i,5-i):.18+i*(bass?.354:.219);
        const sign=casino&&i>=3?-1:1,ty=sign*.196,r=(bass?.014:.0078)-.00088*i;
        box(p,steel,-1.257,y,-.059,.22,.075,.127);
        rod(p,steel,[-1.24,y,0],[nut,y,0],r);
        rod(p,steel,[nut,y,0],[nut+tx,ty,-.02],r);
        rod(hs,gray,[tx,ty,.06],[tx,ty,.18],.055);
        rod(hs,steel,[tx,sign*.29,0],[tx,sign*.441,0],.029);
        oval(hs,gray,tx,sign*.479,0,bass?.124:.078,bass?.12:.089,.049);
      }
      const pickup=(u,y,span,slant=0)=>{
        const pickup=group(p,u,y,-.063);
        pickup.rotation.z=slant;
        const c=casino?gray:strat||jag?cream:black;
        const width=casino?.31:bass?.215:.16;
        box(pickup,c,0,0,0,width,span,.074);
        for(const side of [-1,1])oval(pickup,c,0,side*span/2,0,width/2,.062,.037);
        for(let i=0;i<count;i++){
          const v=gy(k,sy(i,k))-y;
          if(Math.abs(v)<span/2)oval(pickup,casino?black:gray,0,v,.04,.024,.024,.01);
        }
      };
      if(id==='precision'){pickup(-.27,.156,.313);pickup(-.49,-.156,.313)}
      else if(jazz){pickup(-.87,0,.66);pickup(-.13,0,.66)}
      else if(casino){pickup(-.87,0,.69);pickup(.23,0,.69)}
      else if(jag){pickup(-.88,0,.65);pickup(.146,0,.65)}
      else{pickup(-.88,0,.64,-.18);pickup(-.36,0,.64);pickup(.14,0,.64)}
      const knobs=casino?[[-1.99,-.78],[-1.56,-.64],[-2.12,-1.12],[-1.69,-1.02]]:
        jag?[[-1.44,-.78],[-1.03,-.82]]:id==='precision'?[[-1.31,-.83],[-.87,-.73]]:
        [[-1.39,-.927],[-.99,-.78],[-.6,-.64]];
      if(jazz||jag)oval(p,gray,-1.04,-.802,-.069,.69,.211,.033).rotation.z=.26;
      for(const [a,b] of knobs){
        rod(p,casino?0xb36622:strat?cream:gray,[a,b,-.089],[a,b,.05],.113,.091,26);
        box(p,black,a,b+.034,.052,.014,.075,.008);
      }
      merge(p);
      const cover=p.children.filter(m=>m.material===mat(wood)||m.material===board);
      for(const m of cover)m.material=m.material.clone();
      return {p,cover,paint(name){
        lacquer.color.set(name==='Sunburst'?'#fff':finishes[name]);
        lacquer.map=name==='Sunburst'?burst:null;
        lacquer.needsUpdate=true;
        guard.color.set(name==='Olympic white'||name==='Natural'?0x242124:cream);
      }};
    }
    root.userData.cutaway=on=>{
      const [id,finish]=choices[k];
      if(!cache.has(id))cache.set(id,make(id));
      if(live!==cache.get(id)){
        if(live)live.p.visible=false;
        live=cache.get(id);live.p.visible=true;previous=null;
      }
      if(previous!==finish){live.paint(finish);previous=finish}
      for(const m of live.cover){
        if(m.material.transparent===on)continue;
        m.material.transparent=on;m.material.depthWrite=!on;m.material.opacity=on?.105:1;m.material.needsUpdate=true;
      }
    };
    root.userData.cutaway(false);
    return root;
  }
  return {controls,mount,scale};
})();
