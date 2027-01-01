'use strict';
const Coatings=(()=>{
 const colors={
  'Black':'#151821','Olympic white':'#f9f0db',Cherry:'#a51d24',Seafoam:'#79bfad','Lake blue':'#3475a6',
  Natural:'#e6b773',Sunburst:'#ac4922','Fiesta Red':'#e24b40','Candy Apple Red':'#b4152e',
  'Sonic Blue':'#a1c7e2','Surf Green':'#a4dbbf','Shell Pink':'#f8c7bf','Burgundy Mist':'#9a5a78',
  'Vintage Sunburst':'#a55c2a',Ebony:'#121115','Vintage Blonde':'#f5d493'
 };
 const names={'Lake blue':'Lake Placid Blue',Seafoam:'Seafoam Green',Sunburst:'Three-Color Sunburst','Olympic white':'Olympic White'};
 const palette=d=>Object.keys(colors).filter((_,i)=>i<7||(d.id==='casino'?i>=13:i<13));
 function make(d,{T,tex},shape){
  let seed=1643;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const physical=(color,metalness,roughness,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,...extra});
  const plate=physical(0xfffbef,.03,.36);
  const lacquer=new T.MeshPhysicalMaterial({clearcoat:.49,clearcoatRoughness:.18,roughness:.32,side:T.DoubleSide});
  const chrome=physical(0xe6e8ef,.93,.175),nickel=physical(0xc2beb5,.78,.335),black=physical(0x17171a,.09,.33),bone=physical(0xfff4d6,.04,.3);
  const grain=tex((g,w,h)=>{
   g.fillStyle='#fff5df';g.fillRect(0,0,w,h);
   for(let i=0;i<2100;i++){
    const y=rand()*h,x=rand()*w;
    g.strokeStyle='rgba(67,31,11,'+(.024+rand()**4*.28)+')';
    g.lineWidth=.25+rand()*1.3;g.beginPath();g.moveTo(x,y);
    g.bezierCurveTo(x+60,y+1,x+160,y-2,x+rand()*380,y+.8);g.stroke();
   }
  },1024,256);
  grain.repeat.set(1.4,4);grain.wrapS=grain.wrapT=T.RepeatWrapping;
  const neck=physical(0xecba7d,0,.39,{map:grain}),board=physical(d.id==='casino'?0x77452b:0x4b3027,0,.53,{map:grain});
  const pearl=tex((g,w)=>{
   g.fillStyle='#eee6d7';g.fillRect(0,0,w,w);
   for(let i=0;i<1900;i++){
    g.fillStyle=['#fff8','#b4b7ac4d','#d6ece944'][i%3];
    g.beginPath();g.ellipse(rand()*w,rand()*w,3+rand()*9,1+rand()*4,rand()*6,0,7);g.fill();
   }
  });
  const tort=tex((g,w)=>{
   g.fillStyle='#290e0a';g.fillRect(0,0,w,w);
   for(let i=0;i<32000;i++){
    const x=rand()*w,y=rand()*w,r=1+rand()**4*6;
    const c=g.createRadialGradient(x,y,0,x,y,r);
    c.addColorStop(0,['#b22e18cc','#fa7224cc','#530e04aa','#ffcd89aa','#170500ee'][i%5]);
    c.addColorStop(1,'#38000000');g.fillStyle=c;g.fillRect(x-r,y-r,2*r,2*r);
   }
  },512);
  const inlay=physical(0xfbf7f1,.16,.29,{map:pearl});
  const woods={};
  function finish(name){
   if(woods[name])return woods[name];
   return woods[name]=tex((g,w,h)=>{
    g.fillStyle=name==='Sunburst'?'#ffb432':name==='Vintage Sunburst'?'#ecb058':colors[name];g.fillRect(0,0,w,h);
    for(let j=0;j<2800;j++){
     let y=rand()*h,x=rand()*w-440;
     g.lineWidth=.4+rand()**3*3;g.strokeStyle='rgba(67,27,5,'+(.015+rand()**2*.096)+')';
     const bend=a=>Math.sin((a+y*.37)/106)*7+Math.sin(a/184+y/82)*13;
     g.beginPath();g.moveTo(x,y+bend(x));g.bezierCurveTo(x+100,y+bend(x+100),x+270,y+bend(x+270),x+440,y+bend(x+440));g.stroke();
    }
    if(name.endsWith('burst')){
     const path=new Path2D(),points=shape.getPoints(26);
     points.forEach(({x,y},i)=>path[i?'lineTo':'moveTo']((x+225)*w/700,(230-y)*h/460));path.closePath();
     g.lineJoin='round';
     for(let j=79;j>=1;j--){
      g.strokeStyle=j>46?(name==='Sunburst'?'#ad190711':'#7f340911'):j>30?'#510a051b':'#160d0c35';
      g.lineWidth=2*j*w/700;g.stroke(path);
     }
    }
   },1024,672);
  }
  function paint(name){
   const wood=['Natural','Sunburst','Cherry','Vintage Sunburst','Vintage Blonde'].includes(name);
   lacquer.color.set(wood?'#fff':colors[name]);
   lacquer.map=wood?finish(name):null;
   lacquer.metalness=['Lake blue','Candy Apple Red','Burgundy Mist'].includes(name)?.42:.035;
   lacquer.needsUpdate=true;
   plate.color.set((d.id==='precision'&&name==='Sunburst')||(d.id==='strat'&&name==='Olympic white')?0x171518:0xfff9ec);
   plate.map=d.id==='jaguar'&&name!=='Lake blue'||d.bass&&['Olympic white','Natural'].includes(name)?tort:
    ['Burgundy Mist','Seafoam','Candy Apple Red'].includes(name)?pearl:null;
   plate.needsUpdate=true;
  }
  return {physical,plate,lacquer,chrome,nickel,black,bone,neck,board,inlay,paint};
 }
 return {make,colors,names,palette};
})();