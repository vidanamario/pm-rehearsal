'use strict';
// Simplified interface for the rehearsal room. app.js still owns audio, timing, mixing and the 3D scene.
// It runs against the hidden controls in #engine, and this file draws the visible screen on top of it.
const App={
 play,pause,jump,choose,toggle,mix,redraw,now,ready:()=>ready,cam:()=>cam,
 speed(x){if(x===speed)return;if(playing)pos=now();speed=x;if(playing)play()}
};
{
 // init() opens the first song. Prepare its score for the 3D view but wait for a choice before downloading audio.
 const open=select;
 select=i=>{song=songs[i];setup()};
 init();
 select=open;App.select=open;
 // Chord diagrams number the fingers, so the 3D markers do too.
 const hud=$('points').getContext('2d'),text=hud.fillText.bind(hud),digit={I:'1',M:'2',R:'3',P:'4'};
 hud.fillText=(t,...at)=>text(digit[t]??t,...at);
}
(()=>{
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ico=p=>`<span class="m" aria-hidden="true">${p}</span>`,emo=p=>`<span class="e" aria-hidden="true">${p}</span>`;
const I={play:'play_arrow',pause:'pause',speed:'slow_motion_video',loop:'repeat',on:'volume_up',off:'volume_off',check:'check',more:'expand_more'};
const roles={ // name, what it does, name on buttons, chord caption, how to read the tab, emoji
 rh:['Rhythm guitar','Strums the chords','guitar','Play this chord','Each line is a string and the number is where you press. Follow the blue column.','🎸'],
 lead:['Lead guitar','Plays the melodies and solos','lead guitar','The band plays','Each line is a string and the number is where you press. Follow the blue column.','⚡'],
 bass:['Bass','Plays the low notes','bass','The band plays','Each line is a string and the number is where you press. Follow the blue column.','🎶'],
 drums:['Drums','Keeps the beat','drums','The band plays','Each dot is a hit. Follow the blue column.','🥁'],
 vocals:['Vocals','Sings over the chords','vocals','Sing over this chord','This is what the guitar plays under your voice. Follow the blue column.','🎤'],
 listen:['Just listening','Watch the whole band','','The band plays','','🎧']};
const parts=[['vocals','Vocals'],['rh','Rhythm guitar'],['lead','Lead guitar'],['bass','Bass'],['drums','Drums'],['other','Everything else']];
// muted, solo, speed, pos and playing belong to app.js. This file only reads them or calls app.js to change them.
let S,track=-1,role='rh',loop=null,loading=false,failed=false,drag=null,lastBar=-1,lastSlot=-1,lastT=0,wasPlaying=false,lastCam='',changes=[],opener,open=null,read=false;
const mm=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const end=i=>S.t[i+1]??S.dur;
const barAt=t=>Math.max(0,S.t.findLastIndex(x=>x<=t+1e-3));
const slotAt=(t,i)=>clamp(Math.floor((t+1e-3-S.t[i])/(end(i)-S.t[i])*S.bars[i].r.length),0,S.bars[i].r.length-1);
const secAt=i=>S.sections.findLastIndex(s=>s[0]-1<=i);
const secRange=j=>[S.sections[j][0]-1,(S.sections[j+1]?.[0]??S.bars.length+1)-2];
const nm=c=>c==='N'?'N.C.':c;
const heard=isOn;

function grip(name){
 const sh=S.shapes[name];if(!sh||name==='N')return '';
 const f=fingerings[sh]||'000000',base=Math.max(1,Math.max(...[...sh].map(x=>+x||0))-3);
 let s='<svg viewBox="6 0 76 72" aria-hidden="true" text-anchor="middle" font-size="10" fill="currentColor">';
 for(let i=0;i<5;i++)s+=`<path d="M14 ${16+13*i}h60" stroke="currentColor" stroke-width="${!i&&base===1?2.6:.5}" stroke-linecap="round"/>`;
 if(base>1)s+=`<text x="9" y="26" font-size="9">${base}</text>`;
 for(let i=0;i<6;i++){const x=14+12*i;s+=`<path d="M${x} 16v52" stroke="currentColor" stroke-width=".5"/>`;
  if('x0'.includes(sh[i]))s+=`<text x="${x}" y="11">${sh[i]==='x'?'×':'○'}</text>`;
  else{const y=22.5+(+sh[i]-base)*13;s+=`<circle cx="${x}" cy="${y}" r="5.8"/><text x="${x}" y="${y+3.2}" fill="#fff" font-size="9" font-weight="600">${' 1234T'[+f[i]]}</text>`}}
 return s+'</svg>';
}
// one entry per bar: start time, chords and notes, from songs.js
function readSong(s){
 const t=[];let k=0;for(const b of s.bars){t.push(k?s.ts[k]:0);k+=b.rh.length}
 return {title:s.title,tempo:s.tempo,dur:s.duration,sections:s.sections,shapes:s.shapes,t,bars:s.bars.map(b=>({c:b.ch,r:b.rh,l:b.lead,b:b.bass,k:b.kit}))};
}
function peaks(s){
 const n=180,len=s.duration*20,w=[],env=Object.values(s.env);
 for(let i=0;i<n;i++){let v=0,m=0;for(let x=Math.floor(i*len/n);x<(i+1)*len/n;x++){for(const p of env)v+=parseInt(p[x]||'0',16)**2;m++}w.push(v/m)}
 const top=Math.max(1,...w);return w.map(x=>x/top);
}
async function load(i){
 track=i;S=readSong(songs[i]);loop=null;loading=true;failed=false;changes=[];
 S.bars.forEach((b,j)=>b.c.forEach((c,k)=>{if(changes.at(-1)?.c!==c)changes.push({c,t:S.t[j]+(end(j)-S.t[j])*k/b.c.length})}));
 $('songTitle').querySelector('b').textContent=S.title;
 $('peaks').innerHTML=peaks(songs[i]).map((v,x)=>{const h=8+v*87;return `<rect x="${x+.17}" y="${50-h/2}" width=".66" height="${h}" rx=".3" fill="#c7c7cc"/>`}).join('');
 $('names').innerHTML=S.sections.map((s,j)=>{const r=secRange(j);return `<button data-j="${j}" title="${esc(s[1])}" style="flex:${(end(r[1])-S.t[r[0]]).toFixed(1)} 1 0"><span>${esc(s[1])}</span></button>`}).join('');
 $('partSel').innerHTML=S.sections.map((s,j)=>`<option value="${j}">${esc(s[1])}</option>`).join('');
 const done=App.select(i);paint();watch();await done;
 if(track!==i)return;loading=false;failed=!App.ready();playIcon();if(!failed&&!$('app').hidden)tip('play');
}
// 3D: which player and camera go with your part
const inspecting=()=>$('inspect')?.getAttribute('aria-pressed')==='true';
function watch(c){const k=role==='vocals'?'rh':role;if(role==='listen')wholeBand();else App.choose(k,k==='drums'?'player':c||'multi')}
function wholeBand(){ // on a narrow screen come closer, or the room's fog washes the band out
 App.choose(null,'band');$('home5').click();
 if($('stage').clientWidth<$('stage').clientHeight*1.25){$('plus5').click();$('plus5').click()}
}
function labels(){
 const c=App.cam(),box=$('stage'),w=box.clientWidth,h=box.clientHeight,ins=inspecting();
 $('detailPick').hidden=!ins;if(ins&&!$('detailPick').length)$('detailPick').append(...[...$('detail').options].map(o=>new Option(o.text,o.value)));
 $('viewBtn').lastChild.textContent=ins?'Done':'Change view';
 const names=[['player','Whole body'],['fret','Left hand'],['pick','Right hand']];
 const L=ins||!w||!$('no3d').hidden?[]:c==='multi'?names.map((n,i)=>[...n,MultiView.panels(w,h)[i]]):role==='listen'?[c==='band'?['','The band',[0,0,w,h]]:['band','Show the whole band',[0,0,w,h]]]:role==='drums'?[['','Drummer',[0,0,w,h]]]:[['multi',names.find(n=>n[0]===c)[1]+', show all',[0,0,w,h]]];
 $('labels').innerHTML=L.map(([to,t,[x,y,,ph]])=>`<button data-to="${to}"${to?'':' disabled'} style="left:${x+8}px;bottom:${h-y-ph+8}px">${t}</button>`).join('');
}
function paint(){ // everything that changes with a tap
 const B=document.body.classList,R=roles[role];B.toggle('listen',role==='listen');
 $('roleBtn').innerHTML=emo(R[5])+' '+(role==='listen'?'Just listening':'<span class="yp">You play </span><span class="rn">'+R[0]+'</span>')+ico(I.more);
 const n=parts.filter(p=>heard(p[0])).length;
 $('mixBtn').lastElementChild.textContent=n===6?'Band':'Band '+n+'/6';$('mixBtn').classList.toggle('on',n<6);$('mixBtn').setAttribute('aria-label','Choose who plays, '+n+' of 6 on');
 $('swap').innerHTML=B.contains('tabview')?ico('visibility')+'Watch the hands':ico('music_note')+'Show what to play';
 $('how').querySelector('span').textContent=R[4];$('how').hidden=read;$('tip').hidden=!read;
 const lp=!loop?'Until you get it':loop.kind==='section'?S.sections[secAt(loop.a)][1]:loop.a===loop.b?'Bar '+(loop.a+1):'Bars '+(loop.a+1)+' to '+(loop.b+1),m=muted.has(role);
 const act=(id,i,a,b,on)=>`<button id="${id}" class="${on?'on':''}">${ico(i)}<span><b>${a}</b><small>${b}</small></span></button>`;
 $('acts').innerHTML=act('speedBtn',I.speed,speed<1?'Slowed down':'Slow down',(speed<1?emo('🐢')+' '+speed*100+'%, ':'Normal, ')+Math.round(S.tempo*speed)+' BPM',speed<1)+act('loopBtn',I.loop,loop?'Repeating':'Repeat a part',esc(lp),loop)+(role==='listen'?'':act('mineBtn',m?I.off:I.on,(m?'':'Mute the ')+(m?R[2][0].toUpperCase()+R[2].slice(1)+' muted':R[2]),m?emo('🤘')+' Your turn':'So you can play it',m));
 showRange(loop);playIcon();labels();lastBar=lastSlot=-1;draw();if(tipNow)document.querySelector(TIPS[tipNow][0])?placeTip():endTip();
}
function playIcon(){wasPlaying=playing;$('playBtn').disabled=loading;$('playBtn').innerHTML=loading?'Loading':failed?'Try again':ico(playing?I.pause:I.play)+(playing?'Pause':'Play')}
function showRange(r){$('range').hidden=!r;if(r){$('range').style.left=S.t[r.a]/S.dur*100+'%';$('range').style.width=(end(r.b)-S.t[r.a])/S.dur*100+'%'}}
function bar(i){
 const b=S.bars[i],n=b.r.length,k=role==='vocals'?'rh':role,L=k==='drums'?['K','S','H']:k==='bass'?[...'EADG']:[...'EADGBe'];
 let h=`<div class="bar"><h2><b>${i===barAt(pos)?'Now':'Next'}</b><span>${b.c.map(c=>esc(nm(c))).join(', then ')}</span></h2><div class="grid" data-b="${i}" style="grid-template-columns:${k==='drums'?52:20}px repeat(${n},1fr)">`;
 for(let r=L.length-1;r>=0;r--){h+=`<i>${k==='drums'?{K:'Kick',S:'Snare',H:'Cymbal'}[L[r]]:L[r]}</i>`;
  for(let a=0;a<n;a++){let v='';
   if(k==='drums')v=b.k[a].includes(L[r])?'●':'';
   else if(k==='rh'){v=S.shapes[b.r[a]]?.[r]??'';if(v==='x')v=''}
   else{const q=(k==='lead'?b.l:b.b)[a];if(Array.isArray(q)&&q[0]===r)v=q[1]}
   h+=`<span data-s="${a}"${r===L.length-1?' class="first"':''}>${v===''?'&nbsp;':'<u>'+v+'</u>'}</span>`}}
 h+='<i></i>';for(let a=0;a<n;a++)h+=`<span data-s="${a}" class="count">${a%4?'&nbsp;':1+a/4}</span>`;
 return h+'</div></div>';
}
function draw(){
 const i=barAt(pos),s=slotAt(pos,i);
 if(i!==lastBar){
  $('tab').hidden=role==='listen';
  if(role!=='listen')$('tab').innerHTML=bar(i)+(i+1<S.bars.length?bar(i+1):'');
  const j=secAt(i);[...$('names').children].forEach((b,x)=>b.setAttribute('aria-current',x===j));$('partSel').value=j;$('tip').textContent=S.sections[j][2];
 }
 if(i!==lastBar||s!==lastSlot){
  const c=Math.max(0,changes.findLastIndex(x=>x.t<=pos+.02)),g=!['lead','bass','drums'].includes(role);
  const one=(x,y)=>`<button data-t="${x.t}"${y?'':` class="now${w?' wait':''}"`}><span>${y?'':`<span class="cap">${cap}</span>`}<b>${esc(nm(x.c))}</b></span>${g?grip(x.c):''}</button>`,nx=changes.slice(c+1,c+3);
  const w=wait(i),cap=w>0?`⏳ Your part starts in ${Math.max(1,Math.round(w/speed))} s`:w<0?'👏 Your part is done':roles[role][3],key=c+cap+role+track;
  if(key!==$('chords').dataset.key){$('chords').dataset.key=key;$('chords').innerHTML=one(changes[c],0)+(nx.length?`<div id="then"><span class="cap">Coming up</span><div>${nx.map(x=>one(x,1)).join('')}</div></div>`:'')}
  for(const e of $('tab').querySelectorAll('.on'))e.classList.remove('on');
  for(const e of $('tab').querySelectorAll(`[data-b="${i}"] [data-s="${s}"]`))e.classList.add('on');
  lastBar=i;lastSlot=s;
 }
 $('playhead').style.left=pos/S.dur*100+'%';
 const t=`<b>${esc(S.sections[secAt(i)][1])}</b><span class="g">${mm(pos)} of ${mm(S.dur)}</span>`;if($('time').dataset.t!==t){$('time').dataset.t=t;$('time').innerHTML=t}
}
// seconds until your part comes in, 0 while it plays, -1 once it is over
const busy=j=>{const b=S.bars[j];return role==='drums'?b.k.some(x=>x):(role==='lead'?b.l:b.b).some(x=>x!=='.')};
function wait(i){if(!['lead','bass','drums'].includes(role)||busy(i))return 0;for(let j=i+1;j<S.bars.length;j++)if(busy(j))return S.t[j]-pos;return -1}
function go(t){App.jump(clamp(t,0,S.dur-.01));if(loop&&(pos<S.t[loop.a]-.01||pos>=end(loop.b))){loop=null;paint()}else draw()}
function tick(t){
 if(S&&!$('app').hidden){
  if(playing){watchTips(Math.min(.25,(t-lastT)/1000));if(loop&&App.now()>=end(loop.b)-.03)App.jump(S.t[loop.a])}
  if(playing!==wasPlaying)playIcon();
  if(lastCam!==App.cam()+inspecting()){lastCam=App.cam()+inspecting();labels()}
  draw();
 }
 lastT=t;requestAnimationFrame(tick);
}
const toggle=()=>{if(loading)return;if(failed){load(track);return}playing?App.pause():App.play();playIcon();endTip('play')};
const step=d=>{const n=clamp(barAt(pos)+d,0,S.bars.length-1);if(loop?.kind==='bar'){loop={kind:'bar',a:n,b:n};App.jump(S.t[n]);paint()}else go(S.t[n])};
const flip=(k,set)=>{App.toggle(set,k);paint()};
const everyone=()=>{muted.clear();solo.clear();App.mix()};

// the sheet mirrors the hidden controls, so app.js keeps owning every setting
const sel=(n,src)=>src?`<label><span>${n}</span><select data-src="${src.id||src.getAttribute('aria-label')}">${[...src.options].filter(o=>!o.disabled).map(o=>`<option value="${esc(o.value)}"${o.selected?' selected':''}>${esc(o.text)}</option>`).join('')}</select></label>`:'';
const chk=(n,id)=>`<label><span>${n}</span><input class="sw" type="checkbox" role="switch" data-press="${id}"${$(id).classList.contains('on')?' checked':''}></label>`;
const source=k=>$(k)||$('instrument').querySelector(`select[aria-label="${k}"]`);
function finishes(){
 const b=[...$('instrument').querySelectorAll('[data-finish]')];
 return `<label><span>Finish</span><select data-finishes>${b.map(x=>`<option value="${esc(x.dataset.finish)}"${x.getAttribute('aria-pressed')==='true'?' selected':''}>${esc(x.title)}</option>`).join('')}</select></label>`;
}
const panels={
 role:()=>['What do you play?',`<div class="list">${Object.entries(roles).map(([k,x])=>`<button class="song" data-role="${k}" aria-current="${k===role}"><span class="who">${emo(x[5])}<span>${x[0]}<small>${x[1]}</small></span></span>${k===role?ico(I.check):''}</button>`).join('')}</div>`],
 mix:()=>['Who is playing?',`<div class="list">${parts.map(([k,n])=>`<div><span class="who">${emo(roles[k]?.[5]||'🎹')}<span>${n}${k===role?'<span class="sub">Your part</span>':''}</span></span><span class="pair"><button class="only" data-s="${k}" aria-pressed="${solo.has(k)}">Only this</button><input class="sw" type="checkbox" role="switch" aria-label="${n}" data-m="${k}"${heard(k)?' checked':''}></span></div>`).join('')}<button class="act" data-reset>Bring everyone back</button></div>`],
 view:()=>{
  const axe=!['listen','drums'].includes(role);
  return ['Change view',`<div class="list">${sel('Angle',$('view5'))}${axe?chk('Finger numbers','marks')+chk('See through neck','cut5')+chk('Joints','motion'):''}<button class="act" data-do="home5">Reset view</button></div>`
   +(axe?`<h3>Instrument</h3><div class="list">${sel('Model',source('Instrument model'))+finishes()+(['strat','precision','jazz'].includes(source('Instrument model').value)?sel('Fingerboard',$('wood')):'')}<button class="act" data-do="inspect">Inspect instrument</button></div>`:'')
   +`<h3>Look</h3><div class="list">${sel('Characters',$('characterStyle'))+sel('Quality',$('quality'))}<button class="act" data-do="expand5">Full screen</button></div>`]},
 help:()=>['Help','<div class="list"><button class="act" data-tour>Show the tips again</button></div><h3>Good to know</h3><div class="list">'+(roles[role][4]?`<p>${roles[role][4]}</p>`:'')+'<p>Tap the song map to jump. Drag across it to repeat those bars.</p><p>Tap a chord or a number to go there.</p><p>Space plays and pauses. The arrow keys move one bar.</p><p>Drag the 3D view to turn it. Pinch or scroll to zoom. Tap a picture to enlarge it.</p></div><h3>More</h3><div class="list"><a class="act" href="study.html">Guitar study: open chords</a></div><h3>Chords, tabs and fingering are estimates made by ear. Some sound carries between the two guitars. Version 7.2.</h3>']
};
function show(k){
 if(!open)opener=document.activeElement;open=k;const [t,h]=panels[k](),y=$('panel').scrollTop;
 $('panel').innerHTML=`<header><h2 id="ptitle">${t}</h2><button data-close>Done</button></header>${h}`;
 $('panel').hidden=$('veil').hidden=false;$('panel').scrollTop=y;$('panel').querySelector('[data-close]').focus({focusVisible:false});
}
function shut(){open=null;$('panel').hidden=$('veil').hidden=true;opener?.focus({focusVisible:false})}
$('panel').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if('close' in d)shut();
 else if(d.role){role=d.role;read=false;paint();watch();shut()}
 else if(d.do){shut();$(d.do).click();paint()}
 else if('tour' in d){shut();tipsDone.clear();played=0;tip('play')}
 else if(d.m||d.s||'reset' in d){if(d.m)flip(d.m,muted);else if(d.s)flip(d.s,solo);else{everyone();paint()}
  const q=d.m?`[data-m="${d.m}"]`:d.s?`[data-s="${d.s}"]`:'[data-reset]';show('mix');$('panel').querySelector(q).focus({focusVisible:false})}
};
$('panel').onchange=e=>{
 const t=e.target,k=t.dataset.m;
 if(t.dataset.src){const s=source(t.dataset.src);s.value=t.value;s.dispatchEvent(new Event('change'));if(t.dataset.src==='Instrument model')show('view');return}
 if('finishes' in t.dataset){[...$('instrument').querySelectorAll('[data-finish]')].find(b=>b.dataset.finish===t.value).click();return}
 if(t.dataset.press){const id=t.dataset.press;if(t.checked&&id==='cut5')watch('fret');if(t.checked&&id==='motion')watch('multi');$(id).click();return}
 if(!k)return;
 if(solo.size){for(const p of parts)if(!heard(p[0]))muted.add(p[0]);solo.clear()}
 muted.has(k)?muted.delete(k):muted.add(k);App.mix();paint();show('mix');$('panel').querySelector(`[data-m="${k}"]`).focus({focusVisible:false})};
$('veil').onclick=shut;
$('roleBtn').onclick=()=>show('role');$('mixBtn').onclick=()=>show('mix');$('helpBtn').onclick=()=>show('help');$('viewBtn').onclick=()=>{if(inspecting()){$('inspect').click();paint()}else show('view')};
// start screen
function home(){if(playing)App.pause();$('app').hidden=true;$('home').hidden=false;
 $('who').innerHTML=Object.entries(roles).map(([k,x])=>`<button data-k="${k}" aria-pressed="${k===role}">${emo(x[5])}<b>${x[0]}</b><small>${x[1]}</small></button>`).join('');
 $('songs').innerHTML=songs.map((s,i)=>{const c=new Set(s.bars.flatMap(b=>b.ch).filter(x=>x!=='N')).size;return `<button data-i="${i}"><span><b>${esc(s.title)}</b><small>${Math.round(s.duration/60)} min, ${c} chords, key of ${esc(s.key)}</small></span><i>${ico(I.play)}</i></button>`}).join('');
}
$('who').onclick=e=>{const b=e.target.closest('button');if(b){role=b.dataset.k;read=false;for(const x of $('who').children)x.setAttribute('aria-pressed',x===b)}};
$('songs').onclick=e=>{const b=e.target.closest('button');if(!b)return;everyone();App.speed(1);$('home').hidden=true;$('app').hidden=false;load(+b.dataset.i)};
$('back').onclick=()=>{endTip();home()};
$('gotit').onclick=()=>{read=true;paint()};
// tips: one at a time, next to the button they describe, when they become useful
const tipsDone=new Set();let tipNow='',played=0;
const TIPS={play:['#playBtn','Press Play','Then follow the blue column.'],slow:['#speedBtn','Too fast?','Slow it down here.'],mute:['#mineBtn','Know it already?','Mute it and play along with the band.']};
function tip(k){if(tipsDone.has(k)||!document.querySelector(TIPS[k][0]))return;tipNow=k;let [,a,b]=TIPS[k];if(k==='play'&&role==='listen')b='Watch the band and see each chord.';
 $('tipbox').innerHTML=`<span><b>${a}</b>${b}</span><button aria-label="Close tip">${ico('close')}</button>`;$('tipbox').hidden=false;document.body.dataset.tip=k;placeTip()}
function endTip(k){if(k)tipsDone.add(k);if(!k||k===tipNow){tipNow='';$('tipbox').hidden=true;delete document.body.dataset.tip}}
function placeTip(){const r=document.querySelector(TIPS[tipNow][0]).getBoundingClientRect(),t=$('tipbox'),c=r.left+r.width/2,x=clamp(c-t.offsetWidth/2,12,Math.max(12,innerWidth-t.offsetWidth-12));
 t.style.left=x+'px';t.style.top=(innerWidth<=560&&tipNow!=='play'?$('playBtn').getBoundingClientRect().top:r.top)-t.offsetHeight-14+'px';t.style.setProperty('--x',c-x+'px')}
function watchTips(d){played+=d;if(tipNow||open)return;if(played>8&&!tipsDone.has('slow'))tip('slow');else if(played>22&&role!=='listen'&&!tipsDone.has('mute'))tip('mute')}
$('tipbox').onclick=e=>{if(e.target.closest('button'))endTip(tipNow)};
addEventListener('resize',()=>{if(tipNow)placeTip()});

$('acts').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id!=='loopBtn')endTip(b.id==='mineBtn'?'mute':'slow');
 if(b.id==='speedBtn')App.speed(speed===1?.75:speed===.75?.5:1);
 if(b.id==='loopBtn'){const i=barAt(pos);if(!loop){const [x,y]=secRange(secAt(i));loop={kind:'section',a:x,b:y}}else loop=loop.kind==='section'?{kind:'bar',a:i,b:i}:null}
 if(b.id==='mineBtn')flip(role,muted);else paint();
 $(b.id).focus({focusVisible:false})};
$('labels').onclick=e=>{const to=e.target.closest('button')?.dataset.to;if(!to)return;watch(to)};
$('detailPick').onchange=e=>{$('detail').value=e.target.value;$('detail').dispatchEvent(new Event('change'))};
// app.js enlarges the panel you tap. Here a second tap brings all of them back.
{
 const view=$('viewport'),tapped=view.onpointerup;let at=null;
 if(tapped){
  view.addEventListener('pointerdown',e=>{at=at?{moved:true}:{x:e.clientX,y:e.clientY}});
  view.addEventListener('pointermove',e=>{if(at&&Math.hypot(e.clientX-at.x,e.clientY-at.y)>=3)at.moved=true});
  view.addEventListener('pointercancel',()=>{at=null});
  view.onpointerup=e=>{
   const tap=at&&!at.moved&&e.button===0;at=null;
   if(tap&&!inspecting()&&!['multi','band'].includes(App.cam())){tapped({pointerId:e.pointerId,button:1});watch()}else tapped(e);
  };
 }
}
$('swap').onclick=()=>{document.body.classList.toggle('tabview');document.body.classList.toggle('handview');paint();App.redraw()};
$('chords').onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.t+.01)};
$('tab').onclick=e=>{const c=e.target.closest('[data-s]');if(!c)return;const i=+c.parentNode.dataset.b;go(S.t[i]+(end(i)-S.t[i])*c.dataset.s/S.bars[i].r.length+.005)};
$('names').onclick=e=>{const j=e.target.closest('button')?.dataset.j;if(j)go(S.t[S.sections[j][0]-1])};
$('partSel').onchange=e=>go(S.t[S.sections[+e.target.value][0]-1]);
$('playBtn').onclick=toggle;$('backBtn').onclick=()=>step(-1);$('aheadBtn').onclick=()=>step(1);
const wave=$('wave'),at=e=>clamp((e.clientX-wave.getBoundingClientRect().left)/wave.clientWidth,0,.9999)*S.dur;
const span=e=>{const a=barAt(drag.t),b=barAt(at(e));return {kind:'own',a:Math.min(a,b),b:Math.max(a,b)}};
wave.onpointerdown=e=>{if(e.button)return;wave.setPointerCapture(e.pointerId);drag={t:at(e),x:e.clientX,far:false}};
wave.onpointermove=e=>{if(!drag)return;if(Math.abs(e.clientX-drag.x)>6)drag.far=true;if(drag.far)showRange(span(e))};
wave.onpointerup=e=>{if(!drag)return;const r=span(e),{far,t}=drag;drag=null;if(far){loop=r;App.jump(S.t[r.a]);paint()}else go(t)};
wave.onpointercancel=()=>{drag=null;showRange(loop)};
document.onkeydown=e=>{
 if($('app').hidden)return;
 if(open){if(e.key==='Escape')shut();return}
 if(e.target.matches('select,input')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
 if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};

$('no3d').hidden=$('webglNotice').hidden;
new ResizeObserver(()=>{App.redraw();if(S)labels()}).observe($('stage'));
home();requestAnimationFrame(tick);
})();
