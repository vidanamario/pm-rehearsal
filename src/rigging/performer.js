'use strict';
const StudioCast={};

// Mesh assets use the MakeHuman A pose. Bone matrices carry each bind-space
// segment directly to its target, in the same body frame as the hand IK.
function performer(T,body,k,refresh,kit){
 const {joints,meshes}=StudioCast[k],V=(...a)=>new T.Vector3(...a),mat=()=>new T.Matrix4();
 const at=(key,s=1)=>V(...joints[key]).multiply(V(s,1,1));
 const neck=at('neck'),eye=at('l-eye'),shoulder=s=>at('l-shoulder',s);
 const bones=Array.from({length:19},()=>{
  const bone=new T.Bone();body.add(bone);bone.matrixAutoUpdate=false;return bone;
 });
 const skeleton=new T.Skeleton(bones,bones.map(mat));
 const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
 const blend=(a,b,t)=>[a,b,1-t,t];
 function weights(x,y,z,kind){
  const side=x>0?1:-1,X=Math.abs(x),i=side===1?3:5;
  if(kind==='eyes')return blend(side===1?11:12,1,0);
  if(kind==='brow'||kind==='hair')return blend(1,0,0);
  if(y>neck.y-.7)return blend(0,1,smooth(y,neck.y-.43,neck.y+.47));
  if(y<1.82&&X<3.18){
   const leg=side===1?7:9;
   if(y<-.3)return blend(leg,leg+1,1-smooth(y,joints['l-knee'][1]-.5,joints['l-knee'][1]+.5));
   return y<1.14?blend(leg,2,smooth(y,.18,1.14)):blend(2,0,smooth(y,1.14,1.82));
  }
  const [sx,sy]=joints['l-shoulder'],[ex,ey,ez]=joints['l-elbow'];
  const arm= X-sx+(y-sy)*.22;
  if(arm<.72)return blend(0,i,smooth(arm,-.39,.64));
  if(X>3.29){
   const [wx,wy,wz]=joints['l-hand'];
   const depth=((X-ex)*(wx-ex)+(y-ey)*(wy-ey)+(z-ez)*(wz-ez))/((wx-ex)**2+(wy-ey)**2+(wz-ez)**2);
   const end=side===1?13:14;
   if(depth>.57)return blend(end+4,end,smooth(depth,.57,.78));
   if(depth>.375)return blend(end+2,end+4,smooth(depth,.375,.57));
   if(depth>.17)return blend(i+1,end+2,smooth(depth,.17,.375));
  }
  return blend(i,i+1,smooth((X-ex)*.62-(y-ey)*.68+(z-ez)*.34,-.46,.45));
 }
 function bytes(s){return Uint8Array.from(atob(s),ch=>ch.charCodeAt(0)).buffer}
 const decode=(s,scale)=>Float32Array.from(new Int16Array(bytes(s)),x=>x/scale);
 function map(uri,srgb){
  const texture=new T.TextureLoader().load(uri,refresh);
  if(srgb)texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;return texture;
 }
 let face,coarse,full;
 for(const spec of meshes){
  const {kind}=spec,cutout=kind==='hair'||kind==='brow';
  const geometry=new T.BufferGeometry(),pos=decode(spec.position,2800),uv=decode(spec.uv,16000);
  const indices=[],amounts=[],blink=[],expression=[],shading=[];
  for(let j=0;j<pos.length;j+=3){
   const x=pos[j],y=pos[j+1],z=pos[j+2],[a,b,u,v]=weights(x,y,z,kind);
   indices.push(a,b,0,0);amounts.push(u,v,0,0);
   if(kind==='skin'){
    const dx=Math.abs(x)-eye.x,dy=y-eye.y+.016;
    // A sparse jaw shadow follows the chin and sideburn region. Mask lips
    // and nostrils so the complexion map still defines the expression.
    const X=Math.abs(x),depth=z-eye.z,below=-dy;
    const beard=(1-smooth(X,.57,.74))*smooth(depth,-.55,-.14)*
     smooth(below,.91-X*.83,1.09-X*.9)*(1-smooth(below,1.1,1.31));
    const whiskers=(1-smooth(X,.2,.36))*smooth(below,.49,.57)*(1-smooth(below,.58,.64))*smooth(depth,.04,.19);
    const shade=Math.max(whiskers,beard)*({rh:.39,lead:.58,bass:.91,drums:.68}[k]);
    shading.push(1-.77*shade,1-.63*shade,1-.52*shade);
    const w=(1-smooth(Math.abs(dx),.08,.18))*(1-smooth(Math.abs(dy),.051,.18))*smooth(z,eye.z+.04,eye.z+.108);
    blink.push(0,(-dy-.016)*w,.019*w);
    const brow=(1-smooth(Math.abs(dx),0,.27))*(1-smooth(Math.abs(dy-.145),0,.16))*smooth(z,eye.z,eye.z+.065);
    const cheek=(1-smooth(Math.abs(X-.36),.01,.26))*(1-smooth(Math.abs(y-7.61),.05,.42))*smooth(z,.92,1.36);
    const lips=(1-smooth(X,.15,.35))*(1-smooth(Math.abs(y-7.44),0,.14))*smooth(z,1.31,1.48);
    expression.push(Math.sign(x)*cheek*.027,cheek*.038-brow*.032+.016*lips,-.017*lips);
   }
  }
  geometry.setAttribute('position',new T.BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(amounts,4));
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes(spec.index)),1));geometry.computeVertexNormals();
  if(kind==='skin'){
   // Smooth across texture atlas seams, especially the elbow and neck.
   const shared=new Map(),normals=geometry.attributes.normal;
   for(let i=0;i<normals.count;i++){
    const id=pos[3*i]+','+pos[3*i+1]+','+pos[3*i+2];
    if(!shared.has(id))shared.set(id,[]);
    shared.get(id).push(i);
   }
   for(const same of shared.values())if(same.length>1){
    const avg=V();
    for(const i of same)avg.add(V().fromBufferAttribute(normals,i));
    avg.normalize();
    for(const i of same)normals.setXYZ(i,avg.x,avg.y,avg.z);
   }
   geometry.setAttribute('color',new T.Float32BufferAttribute(shading,3));
   geometry.morphTargetsRelative=true;
   geometry.morphAttributes.position=[new T.Float32BufferAttribute(blink,3),new T.Float32BufferAttribute(expression,3)];
  }
  const material=new T.MeshStandardMaterial({
   map:map(spec.color,true),side:T.DoubleSide,vertexColors:kind==='skin',alphaTest:cutout?.14:0,
   roughness:kind==='eyes'?.24:kind==='skin'?.69:kind==='hair'?.5:.87,
   color:kind==='skin'?0xffe6d8:0xffffff,metalness:0
  });
  if(kind==='brow'){
   material.transparent=true;material.alphaTest=.035;material.opacity=.74;material.depthWrite=false;
   material.roughness=1;
  }
  if(kind==='hair'){
   material.alphaToCoverage=true;material.alphaTest=.25;material.roughness=.64;
   material.color.set(k==='rh'?0x836351:0x624d43);
  }
  if(kind==='cloth')tailor(material,k);
  if(kind==='skin'){
   skinDetail(T,material,k);
   if(k==='drums')armBands(material);
  }
  if(spec.normal){material.normalMap=map(spec.normal,false);material.normalScale.set(.43,.43)}
  const object=new T.SkinnedMesh(geometry,material);
  object.name=k+' '+kind;object.bind(skeleton,mat());object.frustumCulled=false;
  object.castShadow=kind!=='eyes';object.receiveShadow=true;body.add(object);
  if(kind==='skin'){
   face=object;
   full=geometry.index;
   if(spec.coarse)coarse=new T.BufferAttribute(new Uint16Array(bytes(spec.coarse)),1);
  }
  if(kind==='eyes'){
   // Small corneal catchlights sit on the eye surface and follow the gaze.
   for(const s of [-1,1]){
    const center=at('l-eye',s);
    const highlight=new T.Mesh(new T.SphereGeometry(.012,8,6),new T.MeshBasicMaterial({color:0xfff6ed}));
    highlight.position.copy(center).add(V(-.032,.03,.139));
    bones[s===1?11:12].add(highlight);
   }
  }
 }
 const details=identity(T,k,bones,at,face,kit);
 function write(id,m){bones[id].matrix.copy(m);bones[id].matrixWorldNeedsUpdate=true}
 const translate=v=>mat().makeTranslation(v.x,v.y,v.z);
 function rotate(point,rx,ry,rz){
  return translate(point).multiply(mat().makeRotationFromEuler(new T.Euler(rx,ry,rz))).multiply(translate(point.clone().negate()));
 }
 function align(a,b,A,B){
  const dir=b.clone().sub(a),target=B.clone().sub(A),stretch=target.length()/dir.length()-1;
  const q=new T.Quaternion().setFromUnitVectors(dir.normalize(),target.normalize());
  const {x,y,z}=dir;
  const scale=mat().set(1+stretch*x*x,stretch*x*y,stretch*x*z,0,stretch*x*y,1+stretch*y*y,stretch*y*z,0,
   stretch*x*z,stretch*y*z,1+stretch*z*z,0,0,0,0,1);
  return translate(A).multiply(mat().makeRotationFromQuaternion(q)).multiply(scale).multiply(translate(a.clone().negate()));
 }
 // Use the proportions of the fitted upper arm and forearm. The
 // direction of the elbow plane is independent of frame history.
 const upper=at('l-shoulder').distanceTo(at('l-elbow'))*1.087;
 const lower=at('l-hand').distanceTo(at('l-elbow'))*1.078;
 function arm(s,wrist,bent){
  const i=s===1?3:5,root=shoulder(s);
  const goal=wrist.clone().sub(root),len=goal.length();goal.normalize();
  const pole=bent?V(s*.49,-1,-.63):s<0?V(-.84,-1,.405):V(.49,-1,-.32);
  pole.addScaledVector(goal,-pole.dot(goal)).normalize();
  const reach=k==='rh'?Math.max(1,len/(upper+lower-.028)):1;
  const proximal=upper*reach,distal=lower*reach;
  const along=k==='rh'?(len*len+proximal**2-distal**2)/(2*len):len*.51;
  const bend=k==='rh'?proximal**2-along**2:2.94**2-len**2*.25;
  const elbow=root.clone().addScaledVector(goal,along)
   .addScaledVector(pole,Math.sqrt(Math.max(.065,bend)));
  const elbow0=at('l-elbow',s);
  write(i,align(root,elbow0,root,elbow));write(i+1,align(elbow0,at('l-hand',s),elbow,wrist));
  return elbow;
 }
 function pose(rx,ry,rz,glance,blink,effort,near,style,gesture,lag){
  const head=rotate(neck,rx,ry*(.58+.42*gesture),rz*gesture);
  if(style){
   const scale=style===1?V(1.112,1.075,1.1):V(1.088,1.047,1.055);
   head.multiply(translate(neck)).multiply(mat().makeScale(...scale.toArray())).multiply(translate(neck.clone().negate()));
  }
  if(coarse)face.geometry.setIndex(near?full:coarse);
  details(rx,ry,rz,effort,near,style,lag);
  write(1,head);face.morphTargetInfluences[0]=blink;face.morphTargetInfluences[1]=effort;
  body.updateMatrix();
  const inverse=body.matrix.clone().invert();write(2,inverse);
  for(const s of [-1,1]){
   const joint=s===1?7:9;
   if(k==='drums'){
    const hip=at('l-upper-leg',s),knee=at('l-knee',s),ankle=at('l-ankle',s);
    const target=V(s*1.82,-.48,3.17),foot=V(s*2.11,-4.46,3.52);
    write(joint,inverse.clone().multiply(align(hip,knee,hip,target)));
    write(joint+1,inverse.clone().multiply(align(knee,ankle,target,foot)));
   }else{write(joint,inverse);write(joint+1,inverse)}
   const socket=s===1?11:12;
   write(socket,head.clone().multiply(rotate(at('l-eye',s),.086+glance*.135,glance*.139-.055,0)));
   bones[socket].children[0].visible=blink<.32;
  }
 }
 return {arm,pose,shoulder,eye,bones,skin:face.material,skinGeo:face.geometry};
}

// Two ends in instrument space, one shoulder in the moving torso frame.
// Parallel strips share the stitch texture and follow each selection.
function guitarStrap(T,body,axe,rig,k,tex){
 const v=(...a)=>new T.Vector3(...a),count=46;
 const map=tex((g,w,h)=>{
  g.fillStyle=k==='lead'?'#643825':'#342925';g.fillRect(0,0,w,h);
  for(let j=0;j<h;j+=4){g.fillStyle='#16131344';g.fillRect(0,j,w,2)}
  for(const x of [10,w-10]){
   g.strokeStyle='#bc9b7033';g.lineWidth=6;g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();
   g.strokeStyle='#d5b887';g.setLineDash([8,6]);g.lineWidth=1.8;g.stroke();
  }
 },128,1024);
 const pos=new T.BufferAttribute(new Float32Array(6*(count+1)),3),uv=[],faces=[];
 for(let i=0;i<=count;i++){
  const j=2*i;uv.push(0,i/count,1,i/count);
  if(i)faces.push(j-2,j-1,j,j,j-1,j+1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);
 const strap=new T.Mesh(g,new T.MeshStandardMaterial({map,roughness:.7,side:T.DoubleSide}));
 strap.frustumCulled=false;strap.castShadow=strap.receiveShadow=true;body.add(strap);
 return ()=>{
  const d=Instruments.plan(k),y=rig.shoulder(1).y;
  axe.updateMatrix();
  const ends=d.buttons.map(([x,y],i)=>v(x/100-1.24,y/100,d.id==='casino'&&i?-.55:-.34).applyMatrix4(axe.matrix));
  const curve=new T.CatmullRomCurve3([ends[0],v(ends[0].x-.12,ends[0].y+.22,-.24),v(-1.71,2.36,-1.34),
   v(-.5,3.62,-1.53),v(.72,y-.3,-1.42),v(1.21,y+.67,-.78),v(1.33,y+.94,.18),
   v(1.32,y+.75,.87),v(1.19,y+.16,1.47),v(1.11,y-.49,1.66),ends[1]]);
  for(let i=0;i<=count;i++){
   const t=i/count,c=curve.getPoint(t),tan=curve.getTangent(t);
   const axis=v(1,0,0);
   axis.addScaledVector(tan,-tan.x).normalize().multiplyScalar(.236*Math.min(1,.43+Math.min(t,1-t)*10));
   for(const j of [0,1]){
    const a=c.clone().addScaledVector(axis,2*j-1);pos.setXYZ(2*i+j,a.x,a.y,a.z);
   }
  }
  pos.needsUpdate=true;g.computeVertexNormals();
 };
}