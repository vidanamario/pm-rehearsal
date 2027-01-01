'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const page=read('rehearsal.html');
const ids=new Set([...page.matchAll(/\bid="([\w-]+)"/g)].map(m=>m[1]));

test('the simplified page keeps every control the player looks up',()=>{
  // these are created by the scripts themselves
  const made=new Set(['detail','inspect','wood','quality','characterStyle']);
  for(const file of ['app.js','practice.js','instruments.js','src/rendering/studio.js','src/rigging/styles.js']){
    const code=read(file);
    const used=[...code.matchAll(/\$\('([\w-]+)'\)/g),...code.matchAll(/querySelector\('#([\w-]+)'\)/g),...code.matchAll(/\bbtn\('([\w-]+)'/g)].map(m=>m[1]);
    for(const id of used)if(!made.has(id))assert.ok(ids.has(id),file+' needs #'+id);
  }
});
test('ids are unique and every script and asset exists',()=>{
  const all=[...page.matchAll(/\bid="([\w-]+)"/g)].map(m=>m[1]);
  assert.equal(all.length,ids.size);
  for(const m of page.matchAll(/(?:src|href)="([^"?#]+)[^"]*"/g))assert.ok(fs.existsSync(path.join(__dirname,'..',m[1])),m[1]);
});
test('both pages load the same engine in the same order',()=>{
  const list=html=>[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
  const mine=list(page).filter(s=>s!=='ui/rehearsal.js');
  assert.deepEqual(mine,list(read('index.html')).map(s=>s.startsWith('multiview.js')?'ui/views.js':s));
});
