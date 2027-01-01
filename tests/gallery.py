"""Reproduce unmarked V7 camera coverage. Output lives outside the app."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).absolute()
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-gpu','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1480,'height':1120})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*.mp3*',lambda r:r.abort())
    page.add_init_script("""const origFetch=window.fetch;
      window.fetch=(u,...args)=>String(u).includes('.mp3')?new Promise(()=>{}):origFetch(u,...args);
    """)
    def snap(name):
        page.locator('#viewport').screenshot(path=out/(name+'.png'))
    page.goto((base/'advanced.html').as_uri())
    page.wait_for_timeout(600)
    page.set_default_timeout(10000)
    page.select_option('#quality','2')
    page.click('#marks')
    page.add_style_tag(content='#caption,#cue,#expand5{display:none!important}')
    page.evaluate("choose(null,'band')")
    snap('band')
    page.evaluate("choose('drums','player')")
    snap('drums')
    page.select_option('#view5','face')
    snap('drums-face')
    for player,model,finish in [('rh','strat','Fiesta Red'),('lead','jaguar','Lake blue'),
                                ('rh','casino','Vintage Sunburst'),('bass','precision','Sunburst'),
                                ('bass','jazz','Seafoam')]:
        print('Render',model,flush=True)
        page.evaluate("k=>choose(k,'player')",player)
        page.select_option('#instrument select:first-child',model)
        page.locator('#instrument button[data-finish="'+finish+'"]').click()
        page.click('#inspect')
        if model=='jazz':
            page.select_option('#wood','maple')
        for i in range(5):
            page.select_option('#detail',str(i))
            snap(model+str(i))
        page.click('#inspect')
        for v in ['front','full','face','side','back']:
            page.select_option('#view5',v)
            snap(model+'-'+v)
        for c in ['multi','pick','fret']:
            page.evaluate('v=>choose(part,v)',c)
            snap(model+'-'+c)
        page.select_option('#view5','player')
        snap(model+'-shoulder')
        page.click('#cut5')
        snap(model+'-cut')
        page.click('#cut5')
    page.goto((base/'study.html').as_uri())
    page.click('#marks')
    page.select_option('#instrument select:first-child','strat')
    page.locator('#instrument button[data-finish="Olympic white"]').click()
    page.wait_for_timeout(350)
    for v in ['multi','fret','pick','player']:
        page.click('[data-view="'+v+'"]')
        snap('study-'+v)
    assert not errors,errors
    browser.close()