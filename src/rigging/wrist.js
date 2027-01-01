'use strict';

// Each original control quad corresponds to eight triangles in the
// subdivision. Duplicate only UV seams, preserving all contact indices.
function handAtlas(T,rest,faces){
 const coords=new Uint16Array(Uint8Array.from(atob(StudioCast.rh.handUV),s=>s.charCodeAt(0)).buffer);
 const ids=new Map(),uv=[],extra=[],tri=[],n=rest.length/3;
 function corner(i,u,v){
  const key=i+':'+u+':'+v;
  if(ids.has(key))return ids.get(key);
  let j=i;
  if(uv[2*i]!=null){j=n+extra.length;extra.push(i)}
  uv[2*j]=u/16000;uv[2*j+1]=v/16000;ids.set(key,j);return j;
 }
 for(let i=0;i<faces.length;i+=24){
  const points=Array.from({length:4},(_,a)=>[coords[i/3+a*2],coords[i/3+a*2+1]]);
  const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
  const center=mid(mid(points[0],points[1]),mid(points[2],points[3]));
  for(let a=0;a<4;a++){
   const j=i+6*a,p=points[a],v=corner(faces[j],...p),c=corner(faces[j+2],...center);
   tri.push(v,corner(faces[j+1],...mid(p,points[(a+1)%4])),c,v,c,corner(faces[j+5],...mid(p,points[(a+3)%4])));
  }
 }
 return {extra,tri,uv,size:n+extra.length};
}

// Roll the distal forearm to match the hand around its own axis. Fit all
// twenty points in the wrist loop together so the correspondence stays
// fixed through the stroke. Blend back to the elbow with skin weights.
function wristJoin(T,k,side,rig,parent,object){
 const V=(...args)=>new T.Vector3(...args),i=side===1?4:6,b=side===1?13:14;
 const {bones}=rig,loop=StudioCast[k].edge.map(([a,m,c,l,r,L,R])=>
  ({a,m,c,src:V(...(side===1?l:L)),end:V(...(side===1?r:R)),p:V(),q:V()}));
 const toBody=new T.Matrix4(),toLocal=new T.Matrix4(),roll=new T.Matrix4(),back=new T.Matrix4();
 const u=V(),v=V(),cross=V(),axis=V(),pivot=V();
 // Supply the same boundary normals to both surfaces. The hand and
 // forearm are distinct draws and cannot share a GPU vertex buffer.
 const {position,normal}=rig.skinGeo.attributes;
 const seam=new Map();
 for(let j=0;j<position.count;j++){
  if(Math.abs(position.getX(j))<4)continue;
  const key=V().fromBufferAttribute(position,j).toArray().map(t=>Math.round(t*2800)).join();
  seam.set(key,V().fromBufferAttribute(normal,j));
 }
 const edgeNormal=p=>seam.get(p.toArray().map(t=>Math.round(t*2800)).join());
 for(const e of loop){e.startN=edgeNormal(e.src);e.endN=edgeNormal(e.end)}
 function smooth(normals){
  for(const {a,m,c,startN,endN} of loop){
   if(!startN||!endN)continue;
   u.copy(startN).transformDirection(back);v.copy(endN).transformDirection(back);
   normals.setXYZ(a,u.x,u.y,u.z);normals.setXYZ(c,v.x,v.y,v.z);
   normals.setXYZ(m,(u.x+v.x)*.5,(u.y+v.y)*.5,(u.z+v.z)*.5);
  }
 }
 function close(pos){
  parent.updateMatrix();
  toBody.multiplyMatrices(parent.matrix,object.matrix);toLocal.copy(toBody).invert();
  const arm=bones[i].matrix;
  pivot.setFromMatrixPosition(toBody);
  axis.fromArray(StudioCast[k].joints['l-elbow']);axis.x*=side;
  axis.applyMatrix4(arm).sub(pivot).normalize();
  let sine=0,cosine=0;
  for(const {a,src} of loop){
   u.copy(src).applyMatrix4(arm).sub(pivot);
   v.fromBufferAttribute(pos,a).applyMatrix4(toBody).sub(pivot);
   cosine+=u.dot(v)-u.dot(axis)*v.dot(axis);
   sine+=cross.crossVectors(u,v).dot(axis);
  }
  const twist=Math.atan2(sine,cosine);
  for(let step=1;step<=3;step++){
   roll.makeRotationAxis(axis,twist*step/3);
   roll.setPosition(v.copy(pivot).sub(u.copy(pivot).applyMatrix4(roll)));
   const bone=bones[step===3?b:b+2*step];
   bone.matrix.multiplyMatrices(roll,arm);bone.matrixWorldNeedsUpdate=true;
  }
  back.multiplyMatrices(toLocal,bones[b].matrix);
  for(const {a,m,c,src,end,p,q} of loop){
   p.copy(src).applyMatrix4(back);q.copy(end).applyMatrix4(back);
   pos.setXYZ(a,p.x,p.y,p.z);pos.setXYZ(c,q.x,q.y,q.z);
   pos.setXYZ(m,(p.x+q.x)*.5,(p.y+q.y)*.5,(p.z+q.z)*.5);
  }
 }
 return {close,smooth};
}

// Accumulate the same area-weighted triangle normals as BufferGeometry.
// The hand topology is constant, so use the contiguous float buffers
// directly on this hot path (eight moving hands in band view).
function handNormals(geometry){
 const p=geometry.attributes.position.array,attr=geometry.attributes.normal;
 const n=attr.array,tri=geometry.index.array;
 n.fill(0);
 for(let j=0;j<tri.length;j+=3){
  const a=tri[j]*3,b=tri[j+1]*3,c=tri[j+2]*3;
  const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2];
  const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2];
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
  n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;
  n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;
  n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz;
 }
 for(let i=0;i<n.length;i+=3){
  const x=n[i],y=n[i+1],z=n[i+2],scale=1/(Math.sqrt(x*x+y*y+z*z)||1);
  n[i]=x*scale;n[i+1]=y*scale;n[i+2]=z*scale;
 }
 attr.needsUpdate=true;
}
