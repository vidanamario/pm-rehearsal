"""Sample virtual wrist paths at 16 ms intervals over the study loop.

Run from the project root with Python, NumPy and Playwright Chromium.
Use --compare for the checked-in V7.1 baseline if local Git history exists.
"""
from pathlib import Path
import subprocess
import sys
import numpy as np
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
base='7a9511f00c3cbd65796d4499f40053f6f86298d5'
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-gpu','--enable-unsafe-swiftshader'])
    for rev in ([base,'current'] if '--compare' in sys.argv else ['current']):
        page=browser.new_page(viewport={'width':1100,'height':810})
        def serve(route):
            rel=route.request.url.split('?')[0].removeprefix(root.as_uri()+'/')
            suffix=Path(rel).suffix
            types={'.js':'application/javascript','.html':'text/html','.css':'text/css'}
            if suffix not in types or '..' in rel or ':' in rel:
                route.abort()
                return
            src=(root/rel).read_bytes() if rev=='current' else subprocess.check_output(
                ['git','show',rev+':'+rel],cwd=root)
            if rel=='app.js':
                # Observe after both arm solves. During path sampling, skip
                # only the subsequent camera and raster passes.
                src=src.replace(b'if(a)goal.set',b'if(window.onlyMotion)return; if(a)goal.set')
                src=src.replace(b'r.palm(wr,rad,ax,re);',
                    b'r.palm(wr,rad,ax,re);window.sample={w,wr,le,re,ax,along};')
            route.fulfill(body=src,content_type=types[suffix])
        page.route('**/*',serve)
        page.goto((root/'study.html').as_uri(),timeout=60000)
        data=page.evaluate("""()=>{
          window.onlyMotion=true;
          const rows=[];
          for(let i=0;i<800;i++){
            pos=.016*i;draw();
            const {wr,w,re,le,ax,along}=window.sample;
            rows.push([wr,re,w,le,ax,along].map(v=>v.toArray()));
          }
          return rows;
        }""")
        a=np.array(data)
        assert a.shape==(800,6,3) and np.isfinite(a).all()
        print(rev,'median / p95 / max')
        def stats(v):return np.round(np.percentile(v,[50,95,100]),2)
        def delta(v):return np.roll(v,1,axis=0)-v
        def mm(v):return 100*np.linalg.norm(v,axis=1)
        for j,name in [(0,'Picking'),(2,'Fretting')]:
            forearm=a[:,j]-a[:,j+1]
            axis=a[:,4+j//2]
            cosine=np.sum(forearm*axis,1)/(np.linalg.norm(forearm,axis=1)*np.linalg.norm(axis,axis=1))
            bend=np.degrees(np.arccos(np.clip(cosine,-1,1)))
            print(name,'axis angle (degrees)',stats(bend),'wrist displacement (mm)',stats(mm(delta(a[:,j]))),
                  'elbow displacement (mm)',stats(mm(delta(a[:,j+1]))),
                  'wrist second difference (mm)',stats(mm(delta(delta(a[:,j])))))
        page.close()
    browser.close()
