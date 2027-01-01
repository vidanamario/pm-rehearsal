'use strict';

// Loft ribbons across the V6 center-part guides, with a denser footing
// below the fine outer strands. No external textures or per-frame RNG.
function partedHair(T,head,sections){
 let seed=95741;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const V=(...p)=>new T.Vector3(...p),pi=Math.PI;
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1024;
 const ctx=canvas.getContext('2d');
 // Adjacent fibres have different pigmentation, length and taper.
 for(let i=0;i<1180;i++){
  const x=random()*1024,y=1024*(.76+.24*random()**.38),a=7*(random()-.5);
  const l=56+47*random(),u=random();
  ctx.strokeStyle='rgba('+l+','+(.679*l)+','+(.496*l)+','+(.65+.35*u)+')';
  ctx.lineWidth=1+1.52*random();ctx.beginPath();ctx.moveTo(x,-1);
  ctx.bezierCurveTo(x+a,283,x+8+a,678,x-a,y);ctx.stroke();
 }
 const map=new T.CanvasTexture(canvas);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
 const pos=[],uv=[],index=[],low=[],color=[],flow=[],swing=[],curveNormals=[];
 const guides=sections.map(row=>new T.CatmullRomCurve3(row.map(p=>V(...p))));
 const clamp=t=>Math.max(0,Math.min(1,t));
 // Along a single row, all ribbon columns use the same four positions.
 // Cache only that row and its two tangent samples during construction.
 const cache=new Map();
 function guide(n,t){
  let row=cache.get(t);
  if(!row){row=[];cache.set(t,row)}
  const i=Math.min(7,Math.max(0,n));
  return (row[i]??=guides[i].getPoint(clamp(t))).clone();
 }
 function sample(s,u,t){
  // Spline through the successive guide curves along the side of the head.
  const j=Math.min(6,Math.floor(u)),a=u-j;
  const knot=n=>guide(n,t);
  const p=knot(j-1),q=knot(j),r=knot(j+1),w=knot(j+2);
  const a2=a*a,a3=a2*a;
  const out=p.multiplyScalar(-.5*a+a2-.5*a3).addScaledVector(q,1-2.5*a2+1.5*a3)
   .addScaledVector(r,.5*a+2*a2-1.5*a3).addScaledVector(w,-.5*a2+.5*a3);
  const fringe=1-clamp(u*.305);
  const angle=pi*t;
  // Let the heavier side fall forward and part slightly off the midline.
  out.x=s*(out.x+.026*Math.sin(3.4*angle+u*.67)*Math.sin(angle)+.022*Math.sin(u*5.8)*t*t)
    +.048*(1-t)*fringe-.024*(1-t)*Math.cos(1.7*u);
  out.z+=.027*Math.sin(1.51*angle+.96*u)+.025*fringe;
  out.y+=(s*.056-.033)*fringe*Math.sin(angle*.84)-.06*(1-t)**2;
  out.x-=s*(s===1?.066:.152)*fringe*Math.sin(angle)**2;
  out.y+=.139*fringe*(1-t)**3-.038*fringe*Math.sin(2*angle);
  out.y+=.083*Math.exp(-t*t*75)-.042*Math.sin(angle*2.2)*fringe;
  out.x+=.041*fringe*(1-t)**3+.023*Math.cos(3*u)*Math.sin(angle)**2;
  out.z+=.061*fringe*(1-t)**2;
  out.x-=s*.027*(1-t)**3;
  out.x+=s*.036*Math.sin(1.38*angle)*Math.sin(angle);
  out.x-=s*.054*fringe*t**3;
  out.z+=.047*fringe*Math.sin(angle);
  out.y-=.102*t**2*fringe;
  out.y+=t**3*(.07*Math.cos(u*4.8+s)+.025*Math.cos(u*15))-.052*t;
  return out;
 }
 function ribbon(s,start,width,layer){
  const core=layer===0,fine=layer===2,n=core?20:fine?1:4,m=core?32:fine?16:22;
  const offset=(random()-.5)*.095,phase=random()*pi*2,stretch=core?.971:fine?.85+.15*random():.92+.08*random();
  const tint=(core?.58:fine?1.08:.79)*(.69+.52*random());
  const lift=core?0:fine?.055+.074*random():.041+.064*random();
  const x0=random()*.77,span=core?.79:fine?.014:.15+.075*random();
  const first=pos.length/3,rows=[];
  for(let j=0;j<=m;j++){
   const rate=j/m,t=rate*stretch;
   cache.clear();
   const row=[];
   for(let i=0;i<=n;i++){
    const f=i/n;
    const wave=core?0:.052*Math.sin(7*t+phase)*t;
    const loc=start+f*width+wave+offset*t*(core?0:1);
    const p=sample(s,loc,t);
    const dir=sample(s,loc,t+.002).sub(sample(s,loc,t-.002)).normalize();
    const lateral=sample(s,loc+.009,t).sub(sample(s,loc-.009,t)).normalize();
    const normal=V().crossVectors(dir,lateral).normalize();
    const outward=V(p.x,Math.max(0,p.y-8.21),p.z-.525);
    if(normal.dot(outward)<0)normal.negate();
    // Transport the outer normal toward the rounded skull at the part and
    // temples, where the tangent of neighboring locks can reverse.
    normal.lerp(outward.normalize(),.57+.43*clamp((t-.36)*2.9)).normalize();
    const body=Math.sin(pi*rate)**.61;
    const curl=core?.018*Math.cos(17*loc+2.6*t):.016*Math.sin(8*t+phase);
    const height=(lift+curl+(core?0:.021*Math.sin(pi*f)))*body;
    if(!core&&start<.7){
     p.x+=s*.046*Math.sin(phase+4*t)*body;
     p.y-=.065*(1+Math.cos(phase))*body;
     p.z+=.037*Math.sin(phase+t*2)*body;
    }
    p.addScaledVector(normal,height);
    if(fine)p.addScaledVector(lateral,(f-.5)*.0045);
    if(!core){
     p.y+=rate**3*(.064*Math.cos(phase)+.036*(f-.5));
     p.x+=s*.036*rate**4*Math.sin(phase);
    }
    const density=core?.75+.18*Math.sin(loc*12):.76+.24*Math.sin(phase+f*pi);
    const shade=tint*density*(.52+.48*body);
    row.push({p,normal,dir,shade,u:core?f*.998:x0+span*f});
   }
   rows.push(row);
  }
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const {p,normal,dir,shade,u}=rows[j][i],t=j/m;
   pos.push(...p.toArray());uv.push(u,1-t*(core?.74:1));curveNormals.push(...normal.toArray());
   color.push(shade,.956*shade,.902*shade);flow.push(...dir.toArray());
   swing.push(t**2*(.072+.02*Math.sin(start)),.008*s*t**3,.035*t*t*Math.sin(phase+start));
   if(i&&j){
    const q=first+j*(n+1)+i;
    if(!fine&&i%2===0&&j%2===0&&(core||Math.round((start+.093)/.164)%2===0)){
     const a=q-2*(n+1)-2,b=q-2,c=q-2*(n+1);
     if(s===1)low.push(a,b,q,a,q,c);
     else low.push(a,q,b,a,c,q);
    }
    if(s===1)index.push(q-n-2,q-1,q,q-n-2,q,q-n-1);
    else index.push(q-n-2,q,q-1,q-n-2,q-n-1,q);
   }
  }
 }
 for(const s of [-1,1]){
  for(let i=0;i<7;i++)ribbon(s,i,1,0);
  for(let i=0;i<43;i++)ribbon(s,i*.164-.093,.355+random()*.157,1);
 }

 for(const s of [-1,1])for(let i=0;i<154;i++){
  ribbon(s,i<50?random()*.52-.178:7*random(),.009+random()*.025,2);
 }
 const geo=new T.BufferGeometry();
 for(const [key,a,n] of [['position',pos,3],['uv',uv,2],['normal',curveNormals,3],['color',color,3],['flow',flow,3]])
  geo.setAttribute(key,new T.Float32BufferAttribute(a,n));
 geo.setIndex(index.concat(low));geo.morphTargetsRelative=true;
 geo.morphAttributes.position=[new T.Float32BufferAttribute(swing,3)];
 const mat=new T.MeshStandardMaterial({map,vertexColors:true,alphaTest:.38,alphaToCoverage:true,
  side:T.DoubleSide,roughness:.82});
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 flow; varying vec3 alongHair;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nalongHair=normalize(normalMatrix*flow);');
  s.fragmentShader='varying vec3 alongHair;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 halfKey=normalize(normalize(vViewPosition)+vec3(-.51,.74,.48));
    float proj=dot(normalize(alongHair),halfKey);
    float shine=pow(max(0.,1.-proj*proj),15.);
    float fine=fract(52.982*fract(floor(vMapUv.x*988.)*.0695));
    float detail=1.-smoothstep(.6,3.6,fwidth(vMapUv.x*988.));
    outgoingLight=outgoingLight*(.91+detail*(fine-.5)*.79)
     +vec3(.038,.027,.019)*shine*(.8+fine*detail)*smoothstep(-.19,.87,dot(halfKey,normal));
    #include <opaque_fragment>
  `);
 };
 const surface=new T.Mesh(geo,mat);
 surface.name='rh parted hair';surface.castShadow=surface.receiveShadow=true;
 head.add(surface);
 return (sway,near,style)=>{
  surface.visible=style===0;
  geo.setDrawRange(near?0:index.length,near?index.length:low.length);
  surface.morphTargetInfluences[0]=sway;
 };
}
