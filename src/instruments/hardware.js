'use strict';
function fitHardware({p,d,m,tools,pin,ring,rounded,screw,sheet,top,gz}){
 const {box,oval,rod,group,arc}=tools,{chrome,nickel,black,bone}=m;
 const casino=d.id==='casino',jag=d.id==='jaguar',strat=d.id==='strat',jazz=d.id==='jazz',bass=d.bass;
 // Pickups, pole pieces and adjustment screws.
 d.picks.forEach((u,i)=>{
  const split=bass&&!jazz,y=split?(i?14:-14):0;
  const a=group(p,u,y,0),b=split?22:bass?45:casino?36:34;
  if(strat&&!i)a.rotation.z=-.165;
  if(casino){
   sheet(a,[[-14,-32],[-6,-48],[6,-48],[14,-32],[14,32],[6,48],[-6,48],[-14,32]],chrome,top,4,1);
   rounded(a,nickel,0,0,top,34,70,4,10.6);
   rounded(a,chrome,0,0,-7,33,69,4,2.2);
  }else{
   if(jag){
    rounded(a,nickel,0,0,top,22,79,6,6);
    for(let j=-3;j<=3;j++)for(const s of [-1,1])box(a,chrome,s*10,9.7*j,-5.4,1.8,4,3.5);
   }
   rounded(a,bass?black:bone,0,0,top,bass?19:17,b*2,Math.min(b,bass?3:8),7.8);
  }
  for(const side of [-1,1]){
   if(bass){
    for(const s of [-1,1]){
     const v=side*(b-8);
     pin(a,black,s*10,v,top,4.7,7.5);screw(a,s*10,v,-4.3);
    }
   }else screw(a,0,side*(casino?42:38),casino?-12:gz);
  }
  d.saddles.forEach((_,s)=>{
   const v=d.string(u,s)[1]-y;
   if(split&&Math.abs(v)>b)return;
   if(casino)screw(a,0,v,-4.8,1,2.5);
   else for(const x of (bass?[-4,4]:[0]))pin(a,nickel,0,v+x,-4.3,bass?2.4:2.6,.65);
  });
 });
 if(jag||casino){
  rounded(p,nickel,0,0,top,13,75,3,-top-6);
  for(const side of [-1,1]){
   pin(p,chrome,0,side*35,top,5,-top-3);screw(p,0,side*35,-3);
  }
  if(jag){
   sheet(p,[[-131,-39],[-131,39],[-122,55,-58,43,-53,21],[-48,-6,-47,-37,-81,-43],[-119,-49,-129,-45,-131,-39]],chrome,top,2.5);
   for(const v of [-37,37])for(const u of [-122,-100])screw(p,u,v,top+2.5);
   box(p,nickel,-117,0,-6,9,65,7);
   for(let i=0;i<3;i++)screw(p,-109,i*24-24,-8);
   pin(p,chrome,-60,0,-11,5,4);pin(p,nickel,-74,0,-10,4,4);
   box(p,chrome,18,0,-7,12,81,3);box(p,black,18,0,-4.8,9,63,1.6);
   sheet(p,[[103,50],[157,49],[216,39,193,66,222,83],[253,125,147,90,98,73],[95,62]],chrome,top,3);
   for(const x of [131,166]){box(p,black,x,73,-8.5,19,8,3);rod(p,black,[x,70,-8],[x,76,-8],6)}
   box(p,black,200,80,-6,9,14,8);
   sheet(p,[[85,-88],[94,-70],[137,-70],[149,-89],[138,-109],[96,-109]],chrome,top,3);
   for(let i=0;i<3;i++){box(p,black,102+i*15,-90,-8,8,14,2);box(p,black,102+i*15,-87-5*(i%2),-3,6,8,8)}
   for(let y of [-75,-104])for(let x of [103,132])screw(p,x,y,-9);
   for(let x of [108,155,191])screw(p,x,59,-9);
   sheet(p,[[-98,-128],[-96,-100,-56,-79,-17,-49],[12,-48],[16,-95],[-36,-96,-61,-143,-91,-141]],chrome,top,3);
  }else{
   for(const s of [-1,1])rod(p,chrome,[-196,s*12,-25],[-85,s*33,-9],2.5);
   rounded(p,chrome,-85,0,-13,16,74,4,7);rounded(p,nickel,-188,0,-26,15,33,4,5);
   pin(p,black,-11,-81,-28,10,5);pin(p,chrome,-11,-81,-20,5,4);
   rod(p,chrome,[-11,-81,-16],[-16,-83,-4],1.9);oval(p,bone,-16,-83,-3,4,4,7);
  }
 }else{
  rounded(p,chrome,-8,0,top,42,bass?78:75,3,3);
  box(p,nickel,-26,0,-7,4,bass?72:64,7);
  for(const sign of [-1,1])screw(p,9,sign*33,-9,1,3.6);
 }
 d.saddles.forEach(([x,y,z],s)=>{
  const r=d.gauges[s]/2;
  if(jag||casino){
   const u=jag?-117:-85;
   rod(p,nickel,[u,y*.97,jag?-4:-6],[x,y,z],r,r,9);
   pin(p,chrome,u,y*.97,jag?-6:-8,2,2);
  }
  if(bass||jag){
   const w=bass?8.7:4.6;
   rod(p,nickel,[x,y-w,z-r-3.5],[x,y+w,z-r-3.5],3.5,3.5,20);
   for(const sign of [-1,1])screw(p,x,y+sign*w*.66,z-r-.35,1,1.1);
  }else if(strat){
   rounded(p,nickel,-5,y,-8,20,9.6,1.5,5);
   rod(p,chrome,[0,y-4.5,z-r-1.8],[0,y+4.5,z-r-1.8],1.8);
   for(const sign of [-1,1])screw(p,-4,y+sign*3,-3,1,1.15);
  }else box(p,chrome,0,y,z-r-3,5,8,6);
  if(!casino&&!jag){
   rod(p,chrome,[-29,y,-6],[0,y,-6],1.34);
   for(let j=0;j<5;j++)ring(p,nickel,-22+1.4*j,y,-6,2,.4).rotation.y=Math.PI/2;
  }
 });
 if(strat||jag){
  const x=strat?1:-83;
  pin(p,chrome,x,-25,-9,4,9);
  arc(p,chrome,[[x,-25,-2],[x+4,-29,14],[x+67,-57,25],[x+99,-58,28]],2.6);
  rod(p,bone,[x+99,-58,28],[x+135,-58,30],4,3);
 }
 if(strat){
  rounded(p,chrome,65,-94,gz,44,4,2,1).rotation.z=.68;
  rod(p,nickel,[65,-94,gz],[73,-87,7],1.6);oval(p,bone,74,-86,8,4,4,7);
 }else if(jazz){
  sheet(p,[[106,-43],[145,-63],[151,-100],[95,-99,75,-164,18,-151],[-7,-128,75,-100,106,-43]],chrome,top,3);
  for(const pt of [[15,-142],[112,-54],[140,-93]])screw(p,...pt,top+3);
 }
 const amber=m.physical(0xc6873d,.33,.26);
 for(const [x,y] of d.knobs){
  const c=casino?amber:strat?bone:jazz||jag?black:chrome;
  const h=casino?-20:gz;
  pin(p,black,x,y,h,9,3);
  pin(p,c,x,y,h+2,12.4,4,10);
  pin(p,c,x,y,h+6,9,9,8.4,32);
  for(let j=0;j<20;j++){
   const a=j*Math.PI/10;pin(p,c,x+8.6*Math.sin(a),y+8.6*Math.cos(a),h+6,.44,8,.36,5);
   if(j%2===0)box(p,c===bone?black:bone,x+10.4*Math.sin(a),y+10.4*Math.cos(a),h+5.6,.65,1.6,.6).rotation.z=-a;
  }
  if(casino)pin(p,nickel,x,y,h+15,6,.4);
  box(p,c===bone?black:bone,x,y+4,h+15.2,1.2,6,.48);
 }
 const [jx,jy]=strat?[-49,-90]:jag?[-77,-120]:casino?[-145,-60]:jazz?[36,-132]:[-17,-94];
 const z=casino?-24:gz;
 if(strat){
  const jack=group(p,jx,jy,z);jack.rotation.z=.92;
  oval(jack,chrome,0,0,0,40,16,4.5);oval(jack,black,-4,0,2,23,8,3);
  for(const s of [-1,1])screw(jack,s*32,0,2.5);
 }
 pin(p,chrome,jx,jy,z,7.7,6);ring(p,nickel,jx,jy,z+6,5,1.6);pin(p,black,jx,jy,z+6,3.6,.5);
}