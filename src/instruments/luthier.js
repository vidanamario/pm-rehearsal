'use strict';
function buildInstrument(parent,d,tools){
 const {group,T,mesh,box,rod,oval,arc,merge}=tools;
 const p=group(parent,-1.24,0,0);p.scale.setScalar(.01);
 const casino=d.id==='casino',jag=d.id==='jaguar',strat=d.id==='strat',jazz=d.id==='jazz',bass=d.bass;
 const path=rows=>{
  const shape=new T.Shape();
  rows.forEach((v,i)=>shape[i?(v.length===2?'lineTo':'bezierCurveTo'):'moveTo'](...v));
  shape.closePath();return shape;
 };
 const body=path(d.body),m=Coatings.make(d,tools,body);
 const {plate,lacquer,chrome,nickel,black,bone,neck,board,inlay}=m;
 const top=casino?-16:-12,back=top-d.depth;
 function sheet(o,rows,c,z,depth=2,r=.5,warp=null){
  const s=rows.isShape||rows instanceof T.Shape?rows:path(rows);
  const geo=new T.ExtrudeGeometry(s,{depth:depth-2*r,bevelEnabled:r>0,bevelSegments:r>2?6:3,bevelSize:r,bevelThickness:r,curveSegments:15});
  const {position:v,uv}=geo.attributes;
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i);
   uv.setXY(i,(x+225)/700,(y+230)/460);
   if(warp)v.setZ(i,v.getZ(i)+warp(x,y,z+r+v.getZ(i)));
  }
  if(warp){
   const n=geo.attributes.normal;
   for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),h=n.getZ(i)>0?z+depth:z;
    const grad=axis=>(warp(x+axis,y+1-axis,h)-warp(x-axis,y-1+axis,h))*.5;
    const normal=new T.Vector3().fromBufferAttribute(n,i);
    normal.x-=grad(1)*normal.z;normal.y-=grad(0)*normal.z;normal.normalize();
    n.setXYZ(i,normal.x,normal.y,normal.z);
   }
  }
  return mesh(o,geo,c,0,0,z+r);
 }
 function pin(o,c,x,y,z,r,h,r2=r,n=18){return rod(o,c,[x,y,z],[x,y,z+h],r,r2,n)}
 function screw(o,x,y,z,sign=1,r=1.85){
  pin(o,chrome,x,y,z,r,sign*.87,r*.87,10);
  box(o,black,x,y,z+sign*.91,r*1.33,.48,.11).rotation.z=Math.cos(x+y)*2;
 }
 function ring(o,c,x,y,z,r,wire){
  return mesh(o,new T.TorusGeometry(r,wire,6,24),c,x,y,z);
 }
 function rounded(o,c,x,y,z,w,h,r,thick=1.8){
  let s=new T.Shape(),a=w/2,b=h/2;
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
  s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const obj=sheet(o,s,c,z,thick,Math.min(.4,thick*.35));obj.position.x=x;obj.position.y=y;return obj;
 }
 if(casino){
  // Two thin shells and a bent rim. Split the long chords of the triangulated
  // plates before applying the arch so the F-hole edges follow the crown.
  for(const side of [-1,1]){
   const f=[[-26,140],[-16,154,-40,164,-47,148],[-58,123,-12,113,12,106],
    [20,98],[40,97,86,97,87,81],[82,67,102,65,103,81],
    [104,102,65,105,39,117],[30,124],[5,122,-31,123,-35,139],
    [-36,145,-31,134,-26,140]];
   body.holes.push(path(f.map(v=>v.map((x,i)=>i%2?side*x:x))));
  }
  const arch=(x,y)=>Math.max(0,1-((x-8)/226)**2-(y/180)**2)**2*9;
  function shell(s,z,sign){
   const a=new T.ExtrudeGeometry(s,{depth:3.6,bevelEnabled:false,curveSegments:18}).attributes.position;
   const pos=[],uv=[],v=i=>new T.Vector3().fromBufferAttribute(a,i);
   function triangle(a,b,c,depth){
    // Bisect the longest edge so adjacent plate triangles split their
    // shared edges at exactly the same positions. Avoid cracks in the arch.
    const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a);
    if(depth>0&&Math.max(ab,bc,ca)>17*17){
     if(bc>=ab&&bc>=ca)[a,b,c]=[b,c,a];
     else if(ca>=ab&&ca>=bc)[a,b,c]=[c,a,b];
     const mid=a.clone().lerp(b,.5);
     triangle(a,mid,c,depth-1);triangle(mid,b,c,depth-1);return;
    }
    for(const pt of [a,b,c]){pos.push(pt.x,pt.y,z+pt.z+sign*arch(pt.x,pt.y));uv.push((pt.x+225)/700,(pt.y+230)/460)}
   }
   for(let i=0;i<a.count;i+=3)triangle(v(i),v(i+1),v(i+2),13);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();mesh(p,g,lacquer);
  }
  shell(body,top-12.6,1);shell(path(d.body),back+9,-1);
  const rim=path(d.body),points=rim.getPoints(18);
  const inner=points.map(v=>[v.x*.968+1,v.y*.97]);rim.holes.push(path(inner));
  sheet(p,rim,lacquer,back+11,top-back-22,0);
  for(const z of [top-9,back+9])arc(p,bone,points.map(v=>[v.x,v.y,z]),2.35,220);
  const cavity=m.physical(0x29180c,0,.95);
  sheet(p,inner,cavity,back+13,.7,0);
  box(p,neck,225,0,-32,41,54,33);
 }else{
  sheet(p,body,lacquer,back,d.depth,d.round,(x,y,z)=>{
   const bevel=Math.max(0,(y-51-.62*x)/160);
   const belly=Math.max(0,1-((x-135)/145)**2);
   return -Math.min(12,bevel*bevel*11)*Math.max(0,(z-back)/d.depth)+
     belly*Math.max(0,y-37)*.21*(top-z)/d.depth;
  });
  const hx=d.end+33;
  rounded(p,chrome,hx,0,back-2.5,61,50,5,2.5);
  for(const a of [-24,24])for(const b of [-19,19])screw(p,hx+a,b,back-2.5,-1,3.6);
  if(strat){
   rounded(p,bone,10,0,back-2.2,95,143,5,2.2).rotation.z=Math.PI/2;
   rounded(p,black,-43,0,back-2.5,10,60,4,.5);
   for(const x of [-55,10,74])for(const y of [-41,41])screw(p,x,y,back-2.3,-1);
  }
 }
 const gz=casino?-8.8:top+2.45;
 sheet(p,d.guard,black,gz-2.55,2,.38);
 sheet(p,d.guard,plate,gz-1.7,1.7,.46);
 d.screws.forEach(([x,y])=>screw(p,x,y,gz));
 if(casino)arc(p,chrome,[[46,-87,gz-2],[39,-148,-18],[26,-194,-29],[24,-197,-40]],2);
 for(const [x,y] of d.buttons){
  if(casino&&x>0){pin(p,chrome,x,y,back+11,4,-10,7);continue}
  const a=x>0?1:-1;
  rod(p,chrome,[x-13*a,y,(back+top)/2],[x+4*a,y,(back+top)/2],4,3);
  rod(p,chrome,[x+4*a,y,(back+top)/2],[x+9*a,y,(back+top)/2],3.5,7);
 }
 // Radius and taper are shared with the finger solver. Loft separate
 // cross sections for the fretboard and the C-shaped neck.
 for(const fretboard of [true,false]){
  const pos=[],uv=[],faces=[],n=28;
  for(let i=0;i<=26;i++){
   const x=d.end+(d.scale-d.end)*i/26,w=d.width(x)/2;
   for(let j=0;j<=n;j++){
    const t=j/n,a=Math.PI*t;
    const y=w*Math.cos(a);
    const z=fretboard?d.board(x,y):d.board(x,w)-5.9-(14.4+2.75*(1-i/26))*Math.sin(a);
    const h=pos.length/3;pos.push(x,y,z);uv.push(i/13,t);
    if(i&&j)faces.push(h-n-2,h-n-1,h,h-n-2,h,h-1);
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(faces);g.computeVertexNormals();mesh(p,g,fretboard?board:neck);
 }
 const wedge=[[d.end,-d.heel/2],[d.scale,-d.nut/2],[d.scale,d.nut/2],[d.end,d.heel/2]];
 sheet(p,wedge,board,-10.5,5,0,(x,y)=>d.board(x,d.width(x)/2)+5.4);
 for(let i=0;i<=d.frets;i++){
  const x=d.fret(i),w=d.width(x)/2;
  if(!i)box(p,bone,x+.9,0,-3.4,4,w*2,6);
  else arc(p,nickel,[-1,-.5,0,.5,1].map(a=>[x,w*a,d.board(x,w*a)+.2]),1.06,12);
  if([3,5,7,9,12,15,17,19,21].includes(i)){
   const u=(x+d.fret(i-1))*.5,z=d.board(u,0);
   if(casino)sheet(p,[[u-5,-14],[u+4,-14],[u+7,14],[u-2,14]],inlay,z-.45,.6,0);
   else for(const y of i===12?[-10,10]:[0])pin(p,inlay,u,y,d.board(u,y)-.38,3.45,.52);
   oval(p,bone,u,d.width(u)/2,-6.7,1.1,.64,1.1);
  }
 }
 const head=group(p,d.scale,0,casino?-3.5:-11);
 if(casino)head.rotation.y=.225;
 sheet(head,d.head,neck,-15,15,1.8);
 if(casino){
  sheet(head,d.head,black,-.65,1.2,.21);
  sheet(head,[[83,0],[101,10],[124,0],[101,-10]],inlay,.55,.45,.15);
  sheet(head,[[1,11],[48,3],[48,-3],[1,-11]],black,.7,1.7,.45);
  screw(head,43,0,2.5);
 }else oval(head,black,13,0,.35,10,3.6,1.3);
 for(const [i,pt] of d.saddles.entries()){
  const [tx,ty]=d.post(i),side=ty<0&&casino?-1:1,r=d.gauges[i]/2;
  const A=d.string(d.scale,i),end=[tx*Math.cos(head.rotation.y)+d.scale,ty,head.position.z-tx*Math.sin(head.rotation.y)+6];
  rod(p,nickel,pt,A,r,r,8);rod(p,nickel,A,end,r,r,8);
  pin(head,chrome,tx,ty,-17,bass?7:3.4,28);
  pin(head,nickel,tx,ty,0,bass?10:6,2);ring(head,chrome,tx,ty,2,bass?8:5,1.1);
  for(let j=0;j<3;j++)ring(head,nickel,tx,ty,4+j*(bass?2:1),bass?7:3.5,bass?1.1:.65);
  rounded(head,nickel,tx,ty,-22,bass?35:19,bass?39:20,3,7);
  pin(head,chrome,tx,ty,-22,bass?11:7,-5);
  rod(head,chrome,[tx,ty,-19],[tx,ty+side*(bass?48:29),-19],bass?3.4:2.45);
  if(bass){
   for(const [a,b] of [[-10,0],[10,0],[0,9]])oval(head,chrome,tx+a,ty+48+b,-19,10,10,2.6);
   for(const s of [-1,1])screw(head,tx+s*12,ty+11,-22,-1);
  }else oval(head,casino?bone:chrome,tx,ty+side*31,-19,9.2,7.7,4.2);
 }
 const kit={p,d,m,tools,pin,ring,rounded,screw,sheet,top,gz};
 fitHardware(kit);
 merge(p);
 const cover=p.children.filter(obj=>obj.material===neck||obj.material===board);
 for(const obj of p.children){obj.castShadow=true;obj.receiveShadow=true}
 return {p,cover,plan:d,paint(name,maple){
  m.paint(name);
  board.color.set(maple?0xeebf80:casino?0x704026:0x483027);
  inlay.color.set(maple?0x1f1d18:0xfbf7f1);
 }};
}