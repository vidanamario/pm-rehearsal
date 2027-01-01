"""Capture the cast in each style and check that style never changes the score."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
dest=Path(sys.argv[1]).absolute() if len(sys.argv)>1 else None
if dest:dest.mkdir(exist_ok=True,parents=True)
styles=['realistic','anime','arcade']
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-gpu','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1480,'height':1120})
    page.set_default_timeout(30000)
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.route('**/*.mp3*',lambda r:r.abort())
    page.add_init_script("""const oldFetch=window.fetch;
      window.fetch=(u,...a)=>String(u).includes('.mp3')?new Promise(()=>{}):oldFetch(u,...a);
    """)
    def snap(name):
        if dest:page.locator('#viewport').screenshot(path=dest/(name+'.png'))
    page.goto((root/'advanced.html').as_uri())
    assert page.input_value('#characterStyle')=='realistic'
    page.select_option('#quality','2')
    page.click('#marks')
    page.add_style_tag(content='#caption,#cue,#expand5{display:none!important}')
    page.wait_for_timeout(600)
    for style in styles:
        page.select_option('#characterStyle',style)
        page.evaluate("choose(null,'band')")
        snap(style+'-band')
        for k in ['rh','lead','bass','drums']:
            page.evaluate("k=>choose(k,'player')",k)
            for v in ['front','face']+(['side','back'] if k=='rh' else []):
                page.select_option('#view5',v)
                snap(style+'-'+k+'-'+v)
        print('Checked cast',style,flush=True)
    page.reload()
    assert page.input_value('#characterStyle')=='arcade'
    page.goto((root/'study.html').as_uri())
    page.select_option('#quality','2')
    page.click('#marks')
    page.select_option('#instrument select:first-child','strat')
    page.locator('#instrument button[data-finish="Olympic white"]').click()
    page.wait_for_timeout(450)
    for style in styles:
        page.select_option('#characterStyle',style)
        for v in ['multi','pick','fret','player']:
            page.click('[data-view="'+v+'"]')
            snap(style+'-study-'+v)
    page.select_option('#quality','0')
    page.add_script_tag(path=str(root/'tests/inspect.js'))
    page.set_viewport_size({'width':768,'height':780})
    for model in ['strat','jaguar','casino']:
        page.select_option('#instrument select:first-child',model)
        baseline=None
        for style in styles:
            page.select_option('#characterStyle',style)
            result=page.evaluate('inspectStudy()')
            assert result['poses']==72 and result['neck']==0 and result['picks']==63
            assert result['pickError']<.001 and result['stretch']<.005
            assert min(result['open'])>2 and result['minSpacing']>12
            error=max(abs(c['clearance']) for c in result['contacts'])
            assert error<.031 and len(result['contacts'])==11
            for c in result['contacts']:
                assert c['bone']==3*(1+c['finger']) and -30<c['along']< -3 and abs(c['deltaX'])<3
            if baseline is None:baseline=result
            assert all(abs(a['clearance']-b['clearance'])<.00001
                       for a,b in zip(baseline['contacts'],result['contacts']))
            print(model,style,'max pad error (mm)',round(error,6),flush=True)
    page.set_viewport_size({'width':390,'height':844})
    page.click('[data-view="multi"]')
    page.click('#start')
    page.wait_for_function('playing && pos>0')
    for style in styles:
        page.select_option('#characterStyle',style)
        assert page.evaluate("playing && cam==='multi' && document.body.scrollWidth<=innerWidth")
    page.click('#start')
    assert not errors,errors
    print('Character styles, persistence, live switches and small layout passed.')
    browser.close()
