'use strict';
// Use bind-space coordinates so the check pattern stays on the garment
// through elbow rotations and the folds retain the original normal maps.
function tailor(material,k){
 material.customProgramCacheKey=()=>'cloth-'+k;
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 panel;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\npanel=position;');
  const shirt={
   rh:'vec3(.89,.804,.66)*clamp(pow(lum/.064,.53),.35,1.26)',
   lead:'mix(vec3(.047,.039,.033),vec3(.34,.27,.18),checks)*clamp(lum*11.,.38,1.55)',
   bass:'vec3(.016,.014,.017)*(.84+.51*lum)',
   drums:'vec3(.022,.019,.023)*(.83+.42*lum)'
  }[k];
  s.fragmentShader='varying vec3 panel;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float lum=dot(diffuseColor.rgb,vec3(.25,.65,.10));
    vec2 p=vec2(panel.x+panel.z*.39,panel.y+.082*sin(3.0*panel.x))*4.8;
    vec2 size=max(fwidth(p),vec2(.0001));
    vec2 lines=abs(fract(p)-.5);
    vec2 bars=1.-smoothstep(vec2(.018),.058+size*.6,lines);
    bars=mix(bars,vec2(.089),smoothstep(.12,.67,size));
    float checks=max(bars.x,bars.y);
    diffuseColor.rgb=panel.y>(1.75-.15*cos(panel.x*4.))?${shirt}:
      vec3(${k==='rh'?'.067,.056,.049':'.022,.019,.022'})*clamp(pow(lum/.046,.49),.38,2.1);
  `);
 };
}
function complexion(k){
 return {rh:0xffe1cd,lead:0xe2b494,bass:0xe4b79c,drums:0xffd4b9}[k];
}
function skinDetail(T,material,k){
 material.color.set(complexion(k));
 material.roughness=.61;
 material.customProgramCacheKey=()=>'skin-detail-'+k;
 material.onBeforeCompile=s=>{
  // Simulate diffuse skin fill at a cast shadow edge. Keep the direct
  // key and the specular highlight, with a softer transition under the frames.
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',
   T.ShaderChunk.lights_fragment_begin.replace(/getShadow\( directionalShadowMap.*?\)/g,
    call=>'mix(.31,1.,'+call+')'));
  s.vertexShader='varying vec3 skinPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nskinPoint=position;');
  s.fragmentShader='varying vec3 skinPoint;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec2 xy=vMapUv*3410.;
    float pore=fract(52.982*fract(dot(floor(xy),vec2(.06711056,.00583715))))-.5;
    pore*=1.-smoothstep(.58,3.85,length(fwidth(xy)));
    roughnessFactor+=pore*.22;
    diffuseColor.rgb*=1.+pore*.166;
    if(skinPoint.y>6.12){
     vec3 p=skinPoint;
     p.x=abs(p.x);
     // Warm the cheeks and nose, soften the dark beard edge and add
     // sub-pixel variation to the jaw. All features follow the bind mesh.
     float front=smoothstep(1.15,1.45,p.z);
     float cheeks=exp(-length((p.xy-vec2(.38,7.94))*vec2(5.3,7.1)));
     float nose=exp(-length((p.xy-vec2(.02,7.79))*vec2(8.,10.)));
     diffuseColor.rgb*=1.+front*(cheeks+.5*nose)*vec3(.17,-.105,-.07);
     float corner=exp(-length((p.xy-vec2(.245,7.446))*vec2(32.,40.)));
     diffuseColor.rgb*=1.-.54*front*corner;
     float cheek=smoothstep(.07,.17,p.z)*(1.-smoothstep(.66,.84,p.x));
     float jaw=(1.-smoothstep(7.09,7.43,p.y-.85*p.x))*smoothstep(6.96,7.19,p.y);
     float mouth=smoothstep(.11,.23,length(vec2(p.x,p.y-7.46)));
     float stubble=cheek*jaw*mouth;
     vec2 root=vMapUv*2670.;
     float strand=fract(52.982*fract(dot(floor(root),vec2(.06711056,.00583715))));
     float hair=1.-smoothstep(.28,.47,strand);
     float coverage=mix(hair,.33,smoothstep(.45,2.8,length(fwidth(root))));
     diffuseColor.rgb*=1.-stubble*(.34+.61*coverage)*${{rh:'.53',lead:'.69',drums:'.67',bass:'1.05'}[k]};
     float upper=exp(-pow(abs(p.y+.23*p.x-7.59)*15.,2.))*smoothstep(1.34,1.5,p.z);
    diffuseColor.rgb*=1.-upper*.77;
    float occ=exp(-pow(abs(p.y-8.13)*5.2,2.)-pow(abs(p.x-.33)*3.54,2.));
     diffuseColor.rgb*=1.-occ*${k==='drums'?'.07':'.41'};
     float brow=exp(-pow(abs(p.y+.79*p.x-9.018)*5.,2.))*front;
     diffuseColor.rgb*=1.-brow*${k==='rh'?'.25':'.0'};
     float sideburn=smoothstep(.45,.75,p.x)*smoothstep(7.9,8.45,p.y);
     diffuseColor.rgb*=1.-sideburn*${k==='bass'?'.0':'.32'};
     diffuseColor.rgb*=1.-.26*exp(-pow(abs(p.y-6.94)*3.1,2.))*smoothstep(.15,1.07,p.z);
    }
  `);
 };
}

function armBands(material){
 const compile=material.onBeforeCompile;
 material.customProgramCacheKey=()=>'skin-bands';
 material.onBeforeCompile=s=>{
  compile(s);
  s.vertexShader='varying vec3 bindPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nbindPoint=position;');
  s.fragmentShader='varying vec3 bindPoint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(bindPoint.x< -1.57){
    float d=dot(bindPoint-vec3(-1.88,5.815,.214),vec3(-.657,-.754,-.009));
    float stripes=min(min(abs(d-1.024),abs(d-1.166)),abs(d-1.308));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.017,.015,.014),1.-smoothstep(.036,.05,stripes));
   }
  `);
 };
}
