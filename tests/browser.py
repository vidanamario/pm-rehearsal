"""Optional Chromium integration test. Requires Python Playwright and Chromium."""
import pathlib
import sys
from playwright.sync_api import sync_playwright

base = pathlib.Path(__file__).resolve().parents[1]
errors = []
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=["--enable-gpu","--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1250, "height": 930})
    page.on("pageerror", lambda exc: (print("Page error", exc), errors.append(str(exc))))
    page.goto((base / "study.html").as_uri())
    assert page.locator("#webglNotice").is_hidden()
    assert page.locator("#symbol").inner_text() == "G"
    assert page.evaluate("cam==='multi'")
    page.click("#motion")
    assert page.get_attribute("#motion", "aria-pressed") == "true"
    page.evaluate("""()=>{
      const v=$('viewport'),box=v.getBoundingClientRect();
      const [x,y,w,h]=MultiView.panels(box.width,box.height)[1];
      v.dispatchEvent(new PointerEvent('pointerup',{clientX:box.x+x+w/2,clientY:box.y+y+h/2}));
    }""")
    assert page.evaluate("cam==='fret'")
    page.add_script_tag(path=str(base / "tests/inspect.js"))
    for model in ("casino","jaguar","strat"):
        page.select_option("#instrument select[aria-label='Instrument model']", model)
        print("Verifying",model)
        data = page.evaluate("inspectStudy()")
        assert data["poses"] == 72 and len(data["contacts"]) == 11
        assert data["neck"] == 0 and data["stretch"] < .005
        print("Pad error, open clearance, spacing (mm)", max(abs(c['clearance']) for c in data['contacts']),
              min(data['open']), data['minSpacing'])
        print("PIP/DIP (degrees), length error, pick error (mm)", data['pip'],data['dip'],data['stretch'],data['pickError'])
        assert data["minSpacing"]>12
        assert data["pip"] < 110 and data["dip"] < 80
        assert data["picks"] == 63 and data["pickError"] < .001
        for c in data["contacts"]:
            assert c["bone"] == 3 * (1 + c["finger"]), c
            assert abs(c["clearance"]) < .3 and abs(c["deltaX"]) < 3, c
            assert -30 < c["along"] < -3, c
        assert len(data["open"]) == 10 and min(data["open"]) > 2
        print("Passed WebGL checks on", data["poses"], "poses and", data["picks"], "pick contacts.")
    page.click('#inspect')
    page.select_option('#wood','maple')
    assert page.input_value('#wood')=='maple'
    page.select_option('#wood','rosewood')
    for area in ['0','1','2','3','4']:
        page.select_option('#detail',area)
        assert page.get_attribute('#inspect','aria-pressed')=='true'
    page.click('#inspect')
    assert page.locator('#detail').is_hidden()
    for view in ['face','full','side','back','front']:
        page.select_option('#view5',view)
        assert page.evaluate("cam==='player'")
    page.click('[data-view="fret"]')
    for level in ['0','2','1']:
        page.select_option('#quality',level)
    page.click('[data-view="pick"]')
    page.click("#step")
    assert "String 5" in page.inner_text("#stroke")
    page.click('[data-view="player"]')
    page.click('[data-view="fret"]')
    page.select_option("#view5", "player")
    page.click("#cut5")
    page.click("#marks")
    page.click("#home5")
    page.click("#tabs button:nth-child(4)")
    page.click("#solo")
    assert page.evaluate("Number($('scrub').max)") == 3.2
    page.select_option("#rate", ".25")
    page.click("#start")
    page.wait_for_function("playing && pos > .06", timeout=7000)
    page.select_option("#rate", ".75")
    page.wait_for_function("playing && speed === .75 && pos > .20")
    page.click("#start")
    assert page.evaluate("!playing && pos>0 && ctx.state==='running'")
    page.click("#solo")
    page.evaluate("""()=>{ $('scrub').value=6.42; $('scrub').dispatchEvent(new Event('input')) }""")
    assert page.inner_text("#symbol") == "Em"
    page.click('[data-view="multi"]')
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_function("document.body.scrollWidth<=innerWidth")
    if len(sys.argv) > 1:
        page.screenshot(path=sys.argv[1], full_page=True)
    page.set_viewport_size({"width": 1200, "height": 850})
    # Exercise legacy Web Audio with a generated silent WAV. No MP3 requests.
    page.add_init_script("""(() => {
      const bytes=new ArrayBuffer(48044), v=new DataView(bytes);
      for(const [p,s] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
        [...s].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)));
      for(const [p,n] of [[4,48036],[16,16],[24,24000],[28,48000],[40,48000]])v.setUint32(p,n,true);
      for(const [p,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(p,n,true);
      window.fetch=async()=>new Response(bytes.slice(0));
    })()""")
    # The old link should open the new homepage, with the full room one click away.
    page.goto((base / "rehearsal.html").as_uri() + "?test=1#start", wait_until="commit")
    page.wait_for_url("**/index.html?test=1#start")
    assert page.locator("#who button").count() == 6
    assert page.locator("#songs button").count() == 9
    page.click('a[href="advanced.html"]')
    page.wait_for_url("**/advanced.html")
    page.wait_for_function("ready", timeout=10000)
    assert page.evaluate("cam==='multi' && $('voicings').children.length===4")
    page.click("#motion")
    page.evaluate("""()=>{
      for(const [k,list] of [['rh',['casino','strat','jaguar']],['bass',['precision','jazz']]]){
        choose(k,'multi');
        const select=document.querySelector('#instrument select:first-child');
        for(const model of list){
          select.value=model;select.dispatchEvent(new Event('change'));
          if(select.value!==model)throw Error('model');
          const chips=[...document.querySelectorAll('#instrument div button')];
          const expected=model==='casino'?10:13;
          if(chips.length!==expected || new Set(chips.map(b=>b.title)).size!==expected)throw Error('finishes');
          for(const b of chips){
            b.click();
            if(b.getAttribute('aria-pressed')!=='true')throw Error('finish');
          }
        }
      }
      choose('lead','multi');
      if(!document.querySelector('#instrument button[data-finish="Lake blue"][aria-pressed="true"]'))throw Error('lead finish');
      choose('rh','multi');
      if(document.querySelector('#instrument select:first-child').value!=='jaguar')throw Error('rhythm selection');
    }""")
    page.click("#voicings button:nth-child(2)")
    assert page.evaluate("pos>0 && $('voicings').firstChild.getAttribute('aria-current')==='true'")
    page.click("#loopBar")
    assert page.evaluate("Practice.range[0]===barTime(idx) && Practice.range[1]===barTime(idx+1)")
    page.click("#loopBar")
    box = page.locator("#energy").bounding_box()
    page.mouse.move(box["x"]+box["width"]*.15, box["y"]+18)
    page.mouse.down()
    page.mouse.move(box["x"]+box["width"]*.23, box["y"]+18, steps=5)
    page.mouse.up()
    assert page.evaluate("Math.abs(Practice.range[1]-Practice.range[0]-.08*song.duration)<1")
    page.click("#loop")
    assert page.evaluate("!Practice.range && loop")
    page.click("#loop")
    page.evaluate("jump(0)")
    assert page.evaluate("songs.length===9 && !$('play').disabled && $('webglNotice').hidden")
    page.click("#play")
    page.wait_for_function("pos>.01")
    page.click("#play")
    page.evaluate("""async()=>{
      for(let i=0;i<songs.length;i++){
        await select(i);
        if(!ready || Object.keys(buffers).length!==7)throw Error('decode');
        choose('rh','fret'); jump(song.duration*.5);
      }
      choose('lead','multi');choose('lead','pick');choose('bass','multi');choose('bass','fret');
      choose('drums','multi');if(cam!=='player')throw Error('drum fallback');
      choose(null,'band');toggle(muted,'bass');
    }""")
    assert page.evaluate("muted.has('bass') && cam==='band'")
    page.click('a[href="index.html"]')
    page.wait_for_selector('#who button')
    page.click('a[href="advanced.html"]')
    page.click('a[href="study.html"]')
    page.wait_for_function("document.querySelector('#symbol')?.textContent==='G'",timeout=10000)
    # Local study copies point to the hosted room because the recordings need HTTP.
    assert page.get_attribute("header a", "href") == "https://vidanamario.github.io/pm-rehearsal/advanced.html"
    # Fallback while 3D is unavailable.
    page.add_init_script("HTMLCanvasElement.prototype.getContext=()=>null")
    page.reload()
    assert page.locator("#webglNotice").is_visible()
    page.click("#tabs button:nth-child(2)")
    assert page.inner_text("#symbol") == "C"
    assert not errors, errors
    print("Transport, mobile width, cameras, WebGL fallback and all nine silent-buffer regressions passed.")
    browser.close()
