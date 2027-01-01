'use strict';
// Analytic softbox panorama, generated once. No network or external HDR.
function Studio(T,renderer,scene){
 const w=256,h=128,pixels=new Uint16Array(w*h*4);
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h;
  const key=Math.abs(u-.34)<.067&&v>.52&&v<.86;
  const line=Math.abs(u-.78)<.023&&v>.32&&v<.74;
  const strip=(u<.065||u>.935)&&v>.59&&v<.75;
  const light=key?2.45:line?4.2:strip?1.7:v>.78?.52:v>.48?.084:v>.4?.024:.18;
  for(const c of [1,.983,.965])pixels[i++]=T.DataUtils.toHalfFloat(c*light);
  pixels[i++]=T.DataUtils.toHalfFloat(1);
 }
 const env=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType);
 env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
 scene.environment=env;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.83;
 const hemi=new T.HemisphereLight(0xfffaf3,0xa9a9b6,.66);
 scene.add(hemi);
 function lamp(x,y,z,c,n){
  const l=new T.DirectionalLight(c,n);
  l.position.set(x,y,z);scene.add(l);return l;
 }
 const key=lamp(-7,14,10,0xfff2e5,1.67);
 lamp(6,6,-8,0xffecd5,2.05);lamp(8,4,7,0xd8e9ff,.46);
 key.castShadow=true;scene.add(key.target);key.shadow.bias=-.00021;
 key.shadow.normalBias=.009;key.shadow.radius=2;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const q=document.createElement('select');q.id='quality';q.setAttribute('aria-label','Render quality');
 q.append(...['Performance','Balanced','High quality'].map((n,i)=>new Option(n,i)));
 document.querySelector('#view5').after(q);q.value=innerWidth<620?'0':'1';
 try{const last=localStorage.getItem('pm.quality');if(['0','1','2'].includes(last))q.value=last}catch{}
 q.onchange=()=>{try{localStorage.setItem('pm.quality',q.value)}catch{}draw()};
 let old=-1;
 return {
  ratio:()=>Math.min([1,1.5,2][+q.value],(devicePixelRatio||1)*(+q.value===2?1.5:1)),
  shadows(target,r){
   const preset=+q.value;
   if(preset!==old){
    old=preset;renderer.shadowMap.enabled=!!preset;
    key.shadow.map?.dispose();key.shadow.map=null;
    key.shadow.mapSize.setScalar(preset===2?1536:1024);
    scene.traverse(o=>{if(o.material)o.material.needsUpdate=true});
   }
   if(!preset)return;
   key.target.position.copy(target);
   key.position.copy(target).add(new T.Vector3(-14,28,20));
   Object.assign(key.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:76});
   key.shadow.camera.updateProjectionMatrix();
   renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  }
 };
}

function rehearsalRoom(studio,{T,box,mesh,tex,group,merge}){
 const wall=group(studio);
 const felt=tex((g,w,h)=>{
  const shade=g.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#706a66');shade.addColorStop(.55,'#545253');shade.addColorStop(1,'#363639');
  g.fillStyle=shade;g.fillRect(0,0,w,h);
  for(let j=0;j<w;j+=3){g.fillStyle='#1210122e';g.fillRect(j,0,1,h)}
  for(let j=0;j<h;j+=3){g.fillStyle='#e2dfd911';g.fillRect(0,j,w,1)}
 },256,512);
 const fabric=new T.MeshStandardMaterial({map:felt,roughness:1});
 const oak=new T.MeshStandardMaterial({color:0xb28b65,roughness:.69});
 const tan=new T.MeshStandardMaterial({color:0x957152,roughness:.72});
 const plaster=new T.MeshStandardMaterial({color:0xddd9d0,roughness:1});
 const luminous=new T.MeshBasicMaterial({color:0xffeac8,toneMapped:false});
 box(wall,plaster,0,5,-21,88,27,.5);
 box(wall,0x272629,0,-7.61,-20.4,88,1.1,.6);
 for(const x of [-26,-16,-6,4,14,24]){
  box(wall,0x343334,x,4.1,-20.39,8.94,17.6,.66);
  box(wall,fabric,x,4.1,-19.91,8.7,17.42,.33);
  box(wall,luminous,x+4.58,4.1,-20.47,.11,17.2,.16);
  for(let n=0;n<5;n++)box(wall,n%2?oak:tan,x-4.16+n*.43,4.1,-19.55,.27,17.34,.56);
 }
 merge(wall);
 const floorTex=tex((g,w,h)=>{
  g.fillStyle='#b9aa9b';g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=64){
   g.fillStyle=['#c6b6a5','#b9ab9c','#c5b4a3','#c0b3a4'][y/64%4];g.fillRect(0,y,w,63);
   for(let j=0;j<63;j++){g.fillStyle='rgba(68,46,29,'+(.018+.016*Math.sin(47*y+79*j))+')';g.fillRect(0,y+j,w,1)}
   g.fillStyle='#51453247';g.fillRect(0,y,w,1);g.fillRect(y*7%w,y,1,64);
  }
 },1024,1024);
 floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(7,7);
 const floor=mesh(studio,new T.PlaneGeometry(230,230),new T.MeshStandardMaterial({
  color:0xd8d8d8,map:floorTex,roughness:.71}),0,-8.165,0);
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
}