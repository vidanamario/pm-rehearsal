'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../guitar');
const render=require('../tones');
const rate=24000;

test('every attack starts at its scheduled sample and the loop ends silent',()=>{
  const score=G.study();
  for(const speed of [1,.75,.5,.25]){
    const data=render(score,speed);
    assert.equal(data.length,Math.round(rate*score.duration/speed));
    assert.ok(data.every(v=>Math.abs(v)<1));
    assert.equal(data.at(-1),0);
    for(const a of score.attacks){
      const t=Math.round(rate*a.t/speed);
      const part=render({duration:a.t+.02,attacks:[{...a,until:a.t+.02}]},speed);
      assert.equal(part.findIndex(v=>v!==0),t+1);
      assert.ok(a.until>a.t);
      const next=score.attacks.find(b=>b.t>a.t&&b.s===a.s);
      if(next)assert.ok(a.until<=next.t);
    }
  }
});
test('fundamental frequency stays within two cents at all speeds',()=>{
  const midi=new Set(G.study().attacks.map(a=>a.midi));
  for(const speed of [1,.75,.5,.25]) for(const pitch of midi){
    const data=render({duration:.6,attacks:[{s:0,midi:pitch,t:0,until:.6,dir:1}]},speed);
    const crossings=[];
    for(let i=1;i<data.length-1;i++)if(data[i-1]<=0&&data[i]>0)crossings.push(i);
    const f=(crossings.length-1)*rate/(crossings.at(-1)-crossings[0]);
    assert.ok(Math.abs(1200*Math.log2(f/(440*2**((pitch-69)/12))))<2);
  }
});
