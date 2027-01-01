'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const plans=require('../src/instruments/plans.js');
const score=require('../guitar.js');
const equal=(x,y)=>assert.ok(Math.abs(x-y)<1e-8);
const specs={
 strat:[25.5,22,42,6,3,3],jaguar:[24,22,42,6,2,2],casino:[24.75,22,42.67,6,2,4],
 precision:[34,20,41.3,4,2,2],jazz:[34,20,38.1,4,2,3]
};
for(const [id,[inches,frets,nut,count,pickups,knobs]] of Object.entries(specs)){
 test(id+' dimensions, tapered string paths, frets and hardware',()=>{
  const d=plans[id];
  equal(d.scale,inches*25.4);
  assert.equal(d.frets,frets);equal(d.width(d.scale),nut);equal(d.width(d.end),d.heel);
  assert.equal(d.picks.length,pickups);assert.equal(d.knobs.length,knobs);
  assert.equal(d.buttons.length,2);assert.equal(d.saddles.length,count);
  assert.equal(new Set(d.saddles.map((_,s)=>d.post(s).join())).size,count);
  for(let f=0;f<=frets;f++){
   const x=d.fret(f);
   equal(d.scale-x,score.fretMm(f,d.scale));
   const points=d.saddles.map((p,s)=>{
    const [u,y,z]=d.string(x,s);
    equal(u,x);
    const b=d.string(d.scale,s),fraction=x/d.scale;
    equal(y,p[1]+fraction*(b[1]-p[1]));
    equal(z,p[2]+fraction*(b[2]-p[2]));
    assert.ok(Math.abs(y)+d.gauges[s]*.5<d.width(x)*.5,'string clears board edge');
    assert.ok(z-d.gauges[s]*.5>d.board(x,y)+1.26,'string clears fret');
    return y;
   });
   assert.ok(points.slice(1).every((y,i)=>y<points[i]));
  }
  if(count===6){
   const study=score.study();
   for(const a of study.attacks){
    const pose=score.pose(study,a.t);
    equal(pose.pick.s,a.s);
    if(a.n){
     const f=pose.fingers[a.n],x=d.scale*(1-f.mm/649.59);
     assert.ok(x>d.fret(a.f)&&x<d.fret(a.f-1));
     equal(f.s,a.s);
    }
   }
  }
 });
}