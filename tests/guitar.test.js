'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../guitar');
const score=G.study();
const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);

test('independent MIDI and finger fixtures in string order',()=>{
  const fixtures=[
    [[43,47,50,55,59,67],'210004'],
    [[null,48,52,55,60,64],'032010'],
    [[40,47,52,55,59,64],'023000'],
    [[null,null,50,57,62,66],'000132']
  ];
  for(const [i,g] of score.grips.entries()){
    assert.deepEqual(g.strings.map(x=>x.midi),fixtures[i][0]);
    assert.equal(g.strings.map(x=>x.n).join(''),fixtures[i][1]);
  }
  near(G.fretMm(0),0);
  near(G.fretMm(12),649.59/2);
  assert.equal(G.note(66),'F♯4');
});
test('alternative G, complete F barre and invalid inputs',()=>{
  assert.equal(G.chord('G',[[3,2,0,0,3,3],[2,1,0,0,3,4]]).strings[4].midi,62);
  assert.equal(G.chord('F').fingers[1].last,5);
  assert.throws(()=>G.study(['F']));
  assert.throws(()=>G.chord('Am',[[3,2,0,0,0,3],[2,1,0,0,0,4]]),/disagrees/);
  assert.throws(()=>G.chord('C',[[0,3,2,0,1,0],[0,1,2,0,1,0]]),/different/);
  assert.throws(()=>G.chord('G',[[3,2,0,0,0,3],[2,1,0,0,0,2]]),/Barre/);
  assert.throws(()=>G.chord('G',[[15,2,0,0,0,3],[2,1,0,0,0,4]]),/span/);
  assert.throws(()=>G.chord('G',undefined,[38,45,50,55,59,64]));
});
test('drop D, alternatives and hard tab constraints',()=>{
  assert.deepEqual(G.positions(38,[38,45,50,55,59,64]),[{s:0,f:0}]);
  assert.equal(G.positions(64).length,5);
  assert.deepEqual(G.phrase([{midi:64,string:4},{midi:65}]).map(p=>p.f),[5,6]);
  assert.throws(()=>G.phrase([{midi:64,string:4,fret:4}]));
});
test('all 63 attacks coincide with stationary contacts, correct fret bay and pick',()=>{
  assert.equal(score.attacks.length,63);
  for(const e of score.attacks){
    const h=G.pose(score,e.t);
    assert.equal(h.i,e.i);
    near(h.pick.s,e.s);
    near(h.pick.lift,0);
    assert.ok(e.until>e.t);
    if(e.n){
      const p=h.fingers[e.n];
      near(p.s,e.s);
      near(p.lift,0);
      assert.ok(p.mm>G.fretMm(e.f-1)&&p.mm<G.fretMm(e.f));
    }
  }
  for(const s of score.strokes){
    const list=score.attacks.filter(e=>e.t>=s.t&&e.t<=s.end);
    assert.deepEqual(list.map(x=>x.s),Array.from({length:s.dir*(s.last-s.first)+1},(_,i)=>s.first+i*s.dir));
  }
});
test('1 ms trajectory samples and loop seam are continuous, including reduced loops',()=>{
  for(const sc of [score,G.study(['C']),G.study(['D','G'])]){
    let prev=G.pose(sc,0);
    for(let j=1;j<=Math.round(sc.duration*1000);j++){
      const h=G.pose(sc,j/1000);
      for(let n=1;n<=4;n++){
        const p=prev.fingers[n],q=h.fingers[n];
        assert.ok(Math.hypot(p.mm-q.mm,(p.s-q.s)*G.gap,p.lift-q.lift)<1);
      }
      assert.ok(Math.abs(prev.pick.s-h.pick.s)<.09);
      prev=h;
    }
    assert.deepEqual(prev.fingers,G.pose(sc,0).fingers);
    near(prev.pick.s,G.pose(sc,0).pick.s);
  }
});
