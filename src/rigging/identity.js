'use strict';

function identity(T,k,bones,at,face,kit){
 const {group,mesh,oval,box,rod,arc,loft,merge,tex}=kit;
 const V=(...p)=>new T.Vector3(...p),pi=Math.PI;
 let seed=13481;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const head=bones[1],move=groom(T,k,head,rand);
 const finish=(color,roughness=.34,metalness=.18)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
 const black=finish(0x161416,.26),steel=finish(0xb9b9ba,.23,.84),brass=finish(0xd09a57,.33,.72);
 const scale=StudioCast[k].width,look={value:0};
 if(k!=='drums'){
  const specs=group(head);specs.name=k+' eyewear';specs.scale.x=scale;
  const lead=k==='lead',bass=k==='bass';
  const rim=bass?finish(0x301f17,.27):black;
  const glass=finish(bass?0x30251e:0x12151c,.15,.29);
  glass.transparent=true;glass.opacity=bass?.56:.923;
  // Reflected horizon and softbox strip across the curved lenses.
  glass.onBeforeCompile=s=>{
   s.uniforms.lensStyle=look;
   s.fragmentShader='uniform float lensStyle;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 refl=reflect(-normalize(vViewPosition),normal);
    float sky=smoothstep(.005,.48,refl.y);
    float strip=exp(-pow(abs(refl.x+.18-.39*refl.y)*13.,2.))*smoothstep(.02,.19,refl.y);
    outgoingLight+=vec3(.024,.037,.056)*sky+vec3(.043,.057,.066)*strip;
    if(lensStyle>.5){
     float streak=abs(refl.x-.42*refl.y+.04);
     if(lensStyle<1.5){
      outgoingLight=mix(vec3(.014,.012,.029),vec3(.042,.043,.095),step(.08,refl.y));
      outgoingLight+=vec3(.19,.17,.23)*(1.-smoothstep(.021,.032,streak))*smoothstep(-.2,.3,refl.y);
     }else{
      outgoingLight=mix(vec3(.014,.006,.021),vec3(.046,.098,.14),sky)
       +vec3(.14,.109,.089)*exp(-pow(streak*15.,2.));
     }
    }
    #include <opaque_fragment>
   `);
  };
  const rx=lead?.255:.27,ry=lead?.126:bass?.176:.185,z=1.654,cy=8.18;
  const power=lead?.83:.67,curve=t=>Math.sign(t)*Math.abs(t)**power;
  for(const s of [-1,1]){
   const pts=[],v=[],f=[];
   const pt=(t,r)=>{
    const y=curve(Math.sin(t))*r;
    const x=.34+rx*curve(Math.cos(t))*r*(1+.104*y);
    return [x*s,cy+y*ry+(x-.34)*.047,z-.34*x*x+.024*(1-r*r)];
   };
   v.push(...pt(0,0));
   for(let j=0;j<5;j++){
    for(let i=0;i<48;i++){
     const a=2*pi*i/48,p=pt(a,(j+1)/5);
     v.push(...p);
     const h=j*48+i+1,q=j*48+(i+1)%48+1;
     if(!j)f.push(0,h,q);
     else f.push(h-48,h,q,q,q-48,h-48);
     if(j===4)pts.push(V(...p));
    }
   }
   const surface=new T.BufferGeometry();
   surface.setAttribute('position',new T.Float32BufferAttribute(v,3));surface.setIndex(f);surface.computeVertexNormals();
   mesh(specs,surface,glass);
   mesh(specs,new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),52,bass?.014:lead?.021:.026,8,true),rim);
   box(specs,rim,s*.621,8.242,1.52,.074,.084,.069);
   for(let j of [-1,1])oval(specs,steel,s*.627,8.236+j*.018,1.557,.014,.006,.006);
   arc(specs,rim,[[s*.631,8.24,1.518],[s*.71,8.25,1.32],[s*.774,8.225,.93],[s*.805,8.21,.56],[s*.795,8.06,.39]],bass?.018:.029);
   arc(specs,rim,[[s*.602,8.29,1.505],[s*.686,8.278,1.394],[s*.749,8.247,1.103]],bass?.013:.021);
  }
  arc(specs,rim,[[-.092,8.214,1.654],[0,8.237,1.683],[.092,8.214,1.654]],bass?.019:.03);
  merge(specs);
 }
 if(k==='lead'){
  const cap=group(head);cap.name='cap';
  const cotton=finish(0x1e1c20,.91,0),thread=finish(0x383333,.8,0);
  const rows=[[8.48,.89,1.085,.6],[8.55,.91,1.109,.6],[8.73,.918,1.116,.591],[9.03,.85,1.053,.563],
   [9.23,.713,.918,.533],[9.398,.461,.65,.517],[9.474,.21,.321,.514],[9.52,.02,.024,.514]];
  loft(cap,cotton,rows,.008,64);
  for(let i=0;i<6;i++){
   const a=(i+.5)*pi/3;
   arc(cap,thread,rows.map(([y,x,z,c])=>[(x+.004)*Math.sin(a),y,c+(z+.005)*Math.cos(a)]),.008,23);
  }
  oval(cap,cotton,0,9.52,.52,.092,.042,.092);
  const shape=new T.Shape();shape.absellipse(0,0,.925,.705,0,2*pi,false);
  const bill=new T.ExtrudeGeometry(shape,{depth:.038,bevelSegments:2,bevelSize:.019,bevelThickness:.01});
  const pos=bill.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)-pos.getX(i)**2*.149+.12*pos.getY(i));
  bill.computeVertexNormals();
  mesh(cap,bill,cotton,0,8.518,1.71).rotation.x=-pi/2;
  mesh(cap,new T.TorusGeometry(.159,.028,8,36),brass,0,8.842,1.684).rotation.x=-.2;
  merge(cap);
 }
 if(k==='rh'){
  const start=at('l-elbow'),end=at('l-hand');
  const normal=end.clone().sub(start).normalize();
  const watch=group(bones[13]);watch.name='watch';
  watch.position.copy(start.lerp(end,.786));
  const z=V(-.8,-.4,.2);z.addScaledVector(normal,-normal.dot(z)).normalize().applyAxisAngle(normal,-.124);
  watch.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(normal,z),normal,z));
  const leather=finish(0x251b16,.71,.01);
  for(let j=0;j<4;j++){
   const r=.333+.008*Math.sin(j*pi/3),y=(j-1.5)*.06;
   rod(watch,leather,[0,y-.031,0],[0,y+.031,0],r,r,44).scale.x*=1.13;
  }
  for(const [a,b,r,m] of [[.293,.368,.204,steel],[.366,.374,.184,black],[.373,.38,.17,leather]])
   rod(watch,m,[0,0,a],[0,0,b],r,r,40);
  mesh(watch,new T.TorusGeometry(.184,.013,6,44),steel,0,0,.382);
  for(let i=0;i<12;i++){
   const a=i*pi/6;
   box(watch,brass,.144*Math.sin(a),.144*Math.cos(a),.385,.01,i%3?.025:.045,.009).rotation.z=-a;
  }
  rod(watch,steel,[0,0,.391],[.102,.069,.391],.008);
  rod(watch,brass,[0,0,.391],[-.071,.048,.391],.011);
  rod(watch,steel,[.191,0,.33],[.228,0,.33],.027);
  merge(watch);
 }
 return (rx,ry,rz,effort,near,style,lag)=>{
  look.value=style;
  move((2.6*rz-.73*ry+.13*effort+lag)*(style?1.65:1),near,style);
 };
}
