"""Frame delivery with Chromium and actual WebGL. No recording traffic."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json

base=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-gpu','--enable-unsafe-swiftshader'])
    print(browser.version)
    page=browser.new_page(viewport={'width':1360,'height':960})
    page.add_init_script("""const original=window.fetch;
    window.fetch=(url,...args)=>String(url).includes('.mp3')?new Promise(()=>{}):original(url,...args);""")
    page.route('**/*.mp3*',lambda r:r.abort())
    page.goto((base/'advanced.html').as_uri())
    page.wait_for_timeout(900)
    print(page.evaluate("""()=>{const gl=$('viewport').getContext('webgl2');
       return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"""))
    for preset,camera,width in [(1,'multi',1360),(1,'band',1360),(0,'multi',1360),
                                (2,'multi',1360),(2,'player',1360),(0,'multi',390)]:
        page.set_viewport_size({'width':width,'height':844 if width==390 else 960})
        page.evaluate("c=>choose('rh',c)",camera)
        page.select_option('#quality',str(preset))
        page.wait_for_timeout(550)
        result=page.evaluate("""async()=>{
          const times=[],work=[],canvas=$('viewport');
          const tick=()=>new Promise(r=>requestAnimationFrame(r));
          const origin=await tick();
          for(let i=0;i<92;i++){
            const t=await tick();
            if(i>=11)times.push(t);
            const start=performance.now();
            pos=2+(t-origin)/1000;
            update();draw();
            if(i>=11)work.push(performance.now()-start);
          }
          const intervals=times.slice(1).map((t,i)=>t-times[i]);
          const p=(a,q)=>+a.slice().sort((a,b)=>a-b)[Math.ceil(a.length*q)-1].toFixed(2);
          return {pixels:[canvas.width,canvas.height],fps:+(80000/(times.at(-1)-times[0])).toFixed(1),
            median:p(intervals,.5),p95:p(intervals,.95),cpu:p(work,.5)};
        }""")
        print(preset,camera,width,json.dumps(result),flush=True)
    browser.close()