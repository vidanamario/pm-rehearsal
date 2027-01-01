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
    key.shadow.mapSize.setScalar(preset===2?2048:1024);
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