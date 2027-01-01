'use strict';

// Style affects only performer rendering and expression. All three use
// the same score, clock, camera controls, hand solver and instrument.
function characterStyles(T,scene,redraw){
 const options=['realistic','anime','arcade'],control=document.createElement('select');
 const mode={value:0},outlines=[],palettes=[0xf4f3f0,0xe9edf6,0xe0ecef];
 control.id='characterStyle';control.setAttribute('aria-label','Character style');
 control.title='Character style';
 ['Realistic','Anime','Arcade 3D'].forEach((name,i)=>control.append(new Option(name,options[i])));
 document.querySelector('#quality').before(control);
 try{
  const saved=localStorage.getItem('pm.castStyle');
  if(options.includes(saved))control.value=saved;
 }catch{}
 function set(){
  mode.value=control.selectedIndex;
  for(const o of outlines)o.visible=mode.value===1;
 }
 set();
 control.onchange=()=>{
  set();
  try{localStorage.setItem('pm.castStyle',control.value)}catch{}
  redraw();
 };
 // Sculpt only the torso, cheeks and proximal arms in bind space.
 // Taper to zero before the cuffs. Keep the instrument contact frame rigid.
 function sculpt(kind){
  if(kind==='groom')return `
   float hairMass=smoothstep(7.62,8.25,position.y);
   if(castMode>1.5){
    transformed.x*=1.+.115*hairMass;
    transformed.y+=.119*hairMass*smoothstep(8.1,9.54,position.y);
    transformed.z+=.023*hairMass;
   }
   else if(castMode>.5){
    transformed.x+=.053*hairMass*sin(4.*position.y+position.z);
    transformed.y+=.068*smoothstep(8.3,9.35,position.y);
   }
  `;
  if(!['skin','cloth'].includes(kind))return '';
  return `
   float extent=abs(position.x);
   float bulk=smoothstep(2.2,4.98,position.y)*(1.-smoothstep(6.08,6.65,position.y));
   float sleeve=smoothstep(1.8,2.27,extent)*(1.-smoothstep(3.15,3.64,extent));
   float chin=smoothstep(6.88,7.31,position.y)*(1.-smoothstep(7.35,7.96,position.y));
   if(castMode>1.5){
    transformed.x+=sign(position.x)*(.183*bulk*min(1.,extent*.73)*(1.-smoothstep(2.27,3.56,extent))
       +.106*chin*smoothstep(.23,.61,extent));
    transformed.z+=.102*sleeve*(position.z-.21);
    transformed.y+=bulk*sleeve*.16*(position.y-5.1);
   }else if(castMode>.5){
    transformed.x-=.16*chin*position.x;
    transformed.z-=.064*(1.-smoothstep(.04,.31,extent))*smoothstep(1.53,1.76,position.z)*smoothstep(7.6,7.82,position.y);
   }
  `;
 }
 function vertex(shader,kind){
  shader.uniforms.castMode=mode;
  shader.vertexShader='uniform float castMode; varying vec3 castBind;\n'+shader.vertexShader
   .replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\ncastBind=position;\n'+sculpt(kind));
 }
 function shade(object,kind,k){
  const mat=object.material,shader0=mat.onBeforeCompile.bind(mat),id=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>id+'-cast-'+kind+'-'+k;
  const skin=kind==='skin'||kind==='hand',hair=kind==='groom'||kind==='hair';
  const tone={rh:'1.,.786,.645',lead:'.88,.603,.418',bass:'.84,.58,.412',drums:'1.,.728,.568'}[k];
  mat.onBeforeCompile=(shader,renderer)=>{
   shader0(shader,renderer);vertex(shader,kind);
   shader.fragmentShader='uniform float castMode; varying vec3 castBind;\n'+shader.fragmentShader
    .replace('#include <colorspace_fragment>',`
     #include <colorspace_fragment>
     if(castMode>.5){
      vec3 n=normalize(normal),eyeDir=normalize(vViewPosition);
      float light=dot(n,normalize(vec3(-.52,.69,.53)));
      float edge=clamp(1.-abs(dot(eyeDir,n)),0.,1.);
      vec3 original=gl_FragColor.rgb;
      vec3 ink=vec3(.092,.071,.121);
      float baseLum=dot(original,vec3(.26,.62,.12));
      vec3 albedo=pow(max(vec3(0.),diffuseColor.rgb),vec3(.455));
      vec3 base=albedo;
      ${skin?`
       vec3 tone=vec3(${tone});
       float deep=1.-smoothstep(.19,.475,dot(albedo,vec3(.3,.6,.1)));
       base=mix(tone,albedo,.18);
       base=mix(base,ink,.84*deep);
       float rose=exp(-length((castBind.xy-vec2(sign(castBind.x)*.42,7.92))*vec2(6.,8.)));
       base+=rose*vec3(.07,-.097,-.095)*smoothstep(.89,1.37,castBind.z);
       float lip=(1.-smoothstep(.046,.091,length(vec2(castBind.x*.32,castBind.y-7.443))))*smoothstep(1.36,1.53,castBind.z);
       base=mix(base,vec3(.731,.341,.32),lip*.68);
      `:''}
      if(castMode<1.5){
       float shade=smoothstep(-.052,.012,light);
       float shine=smoothstep(.668,.717,light);
       vec3 cold=vec3(.675,.572,.701)*base+vec3(.034,.019,.065);
       vec3 anime=mix(cold,base*.984,shade);
       anime+=vec3(.084,.076,.064)*shine;
       ${hair?`
        float band=abs(castBind.y-8.935+.14*abs(castBind.x)+.036*sin(26.*castBind.x+castBind.z));
        float streak=(1.-smoothstep(.045,.084,band))*smoothstep(-.41,.9,light);
        anime=mix(ink,vec3(.253,.171,.203),shade)+vec3(.355,.269,.215)*streak;
       `:''}
       anime=mix(anime,ink,smoothstep(.74,.945,edge)*.94);
       gl_FragColor.rgb=anime;
      }else{
       float soft=pow(clamp(.57+.51*light,0.,1.),.87);
       vec3 fill=mix(vec3(.48,.38,.63),vec3(1.16,1.065,.978),soft);
       float rim=smoothstep(.33,.94,edge)*smoothstep(-.45,.42,n.x+n.y*.45);
       vec3 sat=mix(vec3(baseLum),original,1.31);
       vec3 hero=mix(base*fill,sat,.36)+vec3(.174,.269,.335)*rim;
       ${hair?`
        hero=mix(vec3(.097,.063,.128),vec3(.379,.229,.161),soft*soft)
          +vec3(.24,.124,.075)*smoothstep(.77,.96,light)+vec3(.174,.19,.273)*rim;
       `:''}
       gl_FragColor.rgb=hero;
      }
     }
    `);
  };
 }
 function ink(object,kind){
  const mat=new T.MeshNormalMaterial({side:T.BackSide});
  mat.customProgramCacheKey=()=>'ink-'+kind;
  mat.onBeforeCompile=s=>{
   vertex(s,kind);
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    gl_Position.xy+=normalize(transformedNormal.xy+vec2(.00001))*.0038*gl_Position.w*vec2(.62,1.);
    gl_Position.z+=.000024*gl_Position.w;
   `);
   s.fragmentShader='void main(){gl_FragColor=vec4(.098,.079,.131,1.);}';
  };
  const hull=new T.SkinnedMesh(object.geometry,mat);
  hull.bind(object.skeleton,object.bindMatrix);
  if(object.morphTargetInfluences)hull.morphTargetInfluences=object.morphTargetInfluences;
  hull.visible=mode.value===1;hull.frustumCulled=false;hull.name='ink '+kind;
  object.parent.add(hull);outlines.push(hull);
 }
 function attach(body,k){
  for(const kind of ['skin','cloth','shoes','hair','groom','left hand','right hand']){
   const o=body.getObjectByName(k+' '+kind);
   if(!o)continue;
   shade(o,kind.endsWith('hand')?'hand':kind,k);
   if(kind==='skin'||kind==='cloth')ink(o,kind);
  }
 }
 return {attach,mode,background(isolate,lesson){
  scene.background.set(isolate||!mode.value?lesson?0xf3f3f2:palettes[0]:palettes[mode.value]);
  control.hidden=isolate;
 }};
}
