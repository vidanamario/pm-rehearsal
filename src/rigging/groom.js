'use strict';

// Guide curves run from the part to the temple, over the ears and
// around the nape. Each row describes one section through the haircut.
function groom(T,k,head,rand){
 const V=(...p)=>new T.Vector3(...p),pi=Math.PI;
 const drummer=k==='drums',dense=k==='rh';
 const positions=[],indices=[],detail=[],shades=[],bend=[],fibres=[];
 function lock(points,radius,depth,base,steps,sides,axis,fall){
  const path=new T.CatmullRomCurve3(points),phase=rand()*pi*2;
  const c=new T.Color(base).multiplyScalar(.6+rand()*.72);
  const bands=Array.from({length:sides},()=>.76+rand()*.45);
  let width=axis.clone();
  for(let j=0;j<=steps;j++){
   const t=j/steps,p=path.getPoint(t),dir=path.getTangent(t);
   width.addScaledVector(dir,-dir.dot(width)).normalize();
   const front=V().crossVectors(dir,width);
   const end=Math.pow(Math.max(0,1-t**2.15),.53);
   const r=(.28+.72*Math.min(1,t*7))*end;
   const tint=(.59+.41*Math.min(1,t*5))*(1-.23*t**3);
   for(let i=0;i<sides;i++){
    const a=2*pi*i/sides+.18*Math.sin(phase+t*4),x=Math.cos(a),y=Math.sin(a);
    const q=p.clone().addScaledVector(width,radius*r*x).addScaledVector(front,depth*r*y);
    const m=positions.length/3;
    positions.push(...q.toArray());
    fibres.push(i/sides+phase,t);
    const b=bands[i]*tint;
    shades.push(c.r*b,c.g*b,c.b*b);
    bend.push(.056*fall*t**2,.012*fall*t**2*Math.sin(phase),.036*fall*t**3*Math.cos(phase));
    if(j){
     const next=i===sides-1?m+1-sides:m+1;
     (fall&&sides===3?detail:indices).push(m-sides,next-sides,m,m,next-sides,next);
    }
   }
  }
 }
 const sections=[
  [[.015,8.94,1.36],[.17,9.16,1.52],[.41,9.03,1.62],[.52,8.77,1.61],[.62,8.53,1.53],[.77,8.35,1.33],[.86,8.27,1.22]],
  [[.018,9.15,1.14],[.25,9.34,1.32],[.56,9.09,1.47],[.68,8.69,1.48],[.77,8.31,1.32],[.84,8.08,1.13],[.97,7.96,1.07]],
  [[.014,9.28,.82],[.33,9.48,.96],[.64,9.18,1.14],[.79,8.66,1.18],[.85,8.22,1.03],[.91,7.94,.87],[1.02,7.77,.8]],
  [[.012,9.28,.44],[.37,9.49,.53],[.73,9.19,.68],[.87,8.65,.72],[.9,8.22,.68],[.96,7.87,.56],[.99,7.68,.56]],
  [[.013,9.21,.16],[.4,9.4,.16],[.71,9.03,.19],[.86,8.61,.21],[.88,8.09,.16],[.9,7.81,.08],[.91,7.55,.04]],
  [[.012,9.06,-.1],[.33,9.22,-.23],[.61,8.89,-.27],[.7,8.5,-.31],[.72,8.05,-.32],[.75,7.74,-.34],[.81,7.48,-.33]],
  [[.02,9.08,.08],[.16,9.13,-.31],[.35,8.9,-.51],[.43,8.45,-.59],[.46,8,-.55],[.5,7.72,-.51],[.59,7.45,-.48]],
  [[-.03,9.05,.11],[-.02,9.15,-.31],[-.022,8.93,-.55],[-.01,8.41,-.66],[-.014,7.95,-.59],[.01,7.65,-.56],[.03,7.39,-.54]]
 ];
 if(dense||drummer){
  for(const s of [-1,1]){
   const n=dense?35:23;
   for(let i=0;i<=n;i++){
    const f=6.9999*i/n,j=Math.floor(f),frac=f-j;
    const wave=rand()*5,delta=(rand()-.5)*.26;
    const axis=V().fromArray(sections[j+1][3]).sub(V().fromArray(sections[j][3]));axis.x*=s;axis.normalize();
    const row=sections[j].map((p,index)=>{
     const pt=V(...p).lerp(V(...sections[j+1][index]),frac);
     const end=(index/6)**2;
     pt.x=s*(pt.x+(drummer?.057:.021)*Math.sin(index*1.54+wave)+.035*end);
     pt.y+=delta*(.32+end)+.025*Math.cos(wave+index)+.07*s*(1-i/n)*.48;
     pt.z+=.022*Math.sin(index+wave)+end*.057*Math.sin(wave);
     if(!drummer){
      pt.y-=.065*Math.max(0,1-Math.abs(index-1)*.8);
      if(!index){pt.z-=.091;pt.y+=.037;pt.x*=.48}
      if(index===1)pt.x*=.89;
      if(index>3)pt.x*=1-.052*end;
      pt.y+=end*.081*Math.sin(i*.65+s*.85);
     }
     if(drummer){pt.x*=.94;pt.y-=.11*end;pt.z+=.063*Math.cos(wave+index*2)}
     return pt;
    });
    const normal=V(row[3].x,.19,row[3].z-.49).normalize();
    // Wisps at the hairline break up the edge over the forehead.
    if(i<5&&dense){
     for(let j=0;j<23;j++){
      const phase=rand()*pi*2;
      const front=row.map((p,t)=>p.clone().add(V(.027*Math.sin(phase+t),.02*Math.cos(phase+t)+.019*rand(),
       (.052+.075*rand())*Math.sin(.21+t*.48))));
      lock(front,.0055,.004,j%4===0?0x725045:0x3e281f,17,3,axis,1);
     }
    }
    const color=drummer?0x291c19:0x38261e;
    lock(row,.171,.101,color,22,10,axis,1);
    for(let a=0;a<(dense?9:5);a++){
     const angle=pi*(rand()-.5),offset=.108*Math.sin(angle),lift=(a===0?.122:.102)*Math.cos(angle);
     const loose=row.map((p,t)=>p.clone().addScaledVector(axis,offset+.015*Math.cos(t*1.31+a))
       .addScaledVector(normal,lift+.016*Math.sin(t+a)).add(V(0,(rand()-.5)*(.036+t*.011),0)));
     lock(loose,a<2?.005:.013,a<2?.003:.008,a%4?color:0x624232,15,3,axis,1);
    }
   }
  }
  if(drummer){
   for(let i=-15;i<=15;i++){
    const x=i/25,tilt=.08*Math.sin(i),length=rand()*.19;
    const row=[[x*.6,9.23,.81],[x*.91,9.29,1.23],[x+.08,9.04,1.48],[x-.05,8.76,1.61],
      [x+tilt,8.48,1.67],[x+.015,8.29+length,1.6]].map(p=>V(...p));
    lock(row,.106,.084,0x251918,15,7,V(1,0,0),.4);
   }
  }
 }
 const realistic=dense?partedHair(T,head,sections):null,beard=indices.length;
 // The moustache grows in two fans. Individual roots follow the upper lip
 // and wrap around the mouth instead of sitting on a single flat plane.
 const width=StudioCast[k].width;
 for(const s of [-1,1]){
  for(let i=0;i<(dense?208:108);i++){
   const f=rand(),a=.002+.239*f,d=rand()*.032,end=.012+f*.286+rand()*.044;
   const z=x=>1.644-1.73*x*x+d;
   const y=7.637-.073*f+.055*rand();
   const p=[[a,y,z(a)-.073],[a+.013,y-.035,z(a+.013)-.014],[(end+a)*.5,y-.077,z((end+a)*.5)],
    [end,7.56-.11*f+.05*rand()-.021*Math.sin(3.7*f),z(end)+.007]].map(([x,y,z])=>V(s*x*width,y,z));
   lock(p,.003+.008*rand(),.006,i%5===0?0x694538:0x31201b,5,3,V(1,0,0),0);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('fibre',new T.Float32BufferAttribute(fibres,2));
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));geo.setIndex(indices.concat(detail));
 geo.morphTargetsRelative=true;geo.morphAttributes.position=[new T.Float32BufferAttribute(bend,3)];
 geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72});
 // Resolve fine directional strands only when their projected width
 // is large enough. The coarser physical locks form the distant silhouette.
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute vec2 fibre; varying vec2 follicle;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nfollicle=fibre;');
  s.fragmentShader='varying vec2 follicle;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float x=follicle.x*53.+.51*sin(8.*follicle.y+follicle.x*30.);
   float amp=1.-smoothstep(.26,3.4,fwidth(x));
   float vein=fract(sin(floor(x)*13.721)*17643.781);
   float fine=.55+.45*abs(sin(6.283*(x+.19)));
   diffuseColor.rgb*=1.+amp*(vein-.5)*1.31;
   diffuseColor.rgb+=vec3(.034,.018,.009)*amp*pow(vein,3.)*fine;
  `);
 };
 const hair=new T.Mesh(geo,mat);hair.castShadow=hair.receiveShadow=true;
 hair.name=k+' groom';head.add(hair);
 return (amount,near,style)=>{
  if(realistic)realistic(amount,near,style);
  hair.morphTargetInfluences[0]=amount;
  if(realistic&&style===0)geo.setDrawRange(beard,indices.length-beard);
  else geo.setDrawRange(0,indices.length+(near&&style===0?detail.length:0));
 };
}
