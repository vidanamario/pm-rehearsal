"""Evaluate the original identities and actual hand boundaries in Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-gpu','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1024,'height':780})
    page.route('**/*.mp3*',lambda r:r.abort())
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.add_init_script("""const oldFetch=window.fetch;
      window.fetch=(u,...a)=>String(u).includes('.mp3')?new Promise(()=>{}):oldFetch(u,...a);
    """)
    # Inspect through the scene graph without adding runtime test globals.
    def instrument(route):
        src=(root/'src/rigging/performer.js').read_text(encoding='utf8')
        src+="""
        const createPerformer=performer;
        window.members={};
        performer=(T,body,k,...rest)=>{
          members[k]=body;
          return createPerformer(T,body,k,...rest);
        };
        """
        route.fulfill(body=src,content_type='application/javascript')
    page.route('**/performer.js*',instrument)
    page.goto((root/'advanced.html').as_uri())
    page.evaluate("choose(null,'band')")
    page.wait_for_timeout(400)
    page.evaluate("""()=>{
      for(const [key,width] of Object.entries({rh:.987,lead:1.04,bass:1.07,drums:.987})){
        const has=n=>!!members[key].getObjectByName(n);
        const data=StudioCast[key];
        if(data.width!==width||data.edge.length!==20||!has(key+' groom')||
           has(key+' eyewear')!==(key!=='drums')||has('watch')!==(key==='rh')||
           has('cap')!==(key==='lead')||has(key+' hair')!==(key==='lead'))
           throw Error(key+' identity');
        if(!has(key+' left hand')||!has(key+' right hand'))throw Error(key+' hands');
      }
    }""")
    page.goto((root/'study.html').as_uri())
    page.select_option('#quality','0')
    page.click('[data-view="player"]')
    metrics=page.evaluate("""()=>{
      const T=THREE,body=members.rh,rig=body.userData.rig;
      const skin=body.getObjectByName('rh skin'),rest=skin.geometry.attributes.position;
      const V=()=>new T.Vector3(),v=V(),u=V(),q=V();
      const byPos=new Map();
      const key=p=>p.map(v=>Math.round(v*2800)).join();
      for(let i=0;i<rest.count;i++)byPos.set(key(v.fromBufferAttribute(rest,i).toArray()),i);
      const hands=['left','right'].map((name,j)=>{
        const hand=body.getObjectByName('rh '+name+' hand'),pos=hand.geometry.attributes.position;
        const ring=StudioCast.rh.edge.map(([a,m,c,l,r,L,R])=>[a,m,c,byPos.get(key(j?L:l)),byPos.get(key(j?R:r))]);
        if(ring.some(pair=>pair.includes(undefined)))throw Error('open forearm');
        return {hand,pos,ring};
      });
      let maxGap=0,maxStep=0,previous,minFree=Infinity,samples=0;
      function poseAt(t){
        pos=t;draw();body.updateWorldMatrix(true,true);
        const pose=[];
        for(const {hand,pos:verts,ring} of hands){
          for(const [a,m,c,i,j] of ring){
            skin.applyBoneTransform(i,u.fromBufferAttribute(rest,i)).applyMatrix4(skin.matrixWorld);
            skin.applyBoneTransform(j,q.fromBufferAttribute(rest,j)).applyMatrix4(skin.matrixWorld);
            for(const [index,target] of [[a,u],[c,q],[m,u.clone().lerp(q,.5)]]){
              maxGap=Math.max(maxGap,target.distanceTo(v.fromBufferAttribute(verts,index).applyMatrix4(hand.matrixWorld))*100);
            }
          }
          pose.push(V().setFromMatrixPosition(hand.matrixWorld));
        }
        const right=hands[1];
        for(let i=0;i<right.pos.count;i++){
          v.fromBufferAttribute(right.pos,i).applyMatrix4(right.hand.matrix);
          if(Math.abs(v.y)<.245&&v.x>-1.24&&v.x<0)minFree=Math.min(minFree,v.z*100);
        }
        samples++;
        return pose;
      }
      const initial=poseAt(.033);
      for(const start of [0,1.928,2.91,6.11,9.31,12.51]){
        previous=undefined;
        for(let i=0;i<=18;i++){
          const cur=poseAt(start+i*.016);
          if(previous)maxStep=Math.max(maxStep,...cur.map((p,j)=>p.distanceTo(previous[j])*100));
          previous=cur;
        }
      }
      const seek=Math.max(...poseAt(.033).map((v,i)=>v.distanceTo(initial[i])*100));
      return {maxGap,maxStep,minFree,seek,samples};
    }""")
    print('Study wrist and pick-hand samples (mm)',metrics)
    assert metrics['maxGap']<.001 and metrics['seek']<.001
    assert metrics['maxStep']<45 and metrics['minFree']>0
    assert not errors,errors
    browser.close()
