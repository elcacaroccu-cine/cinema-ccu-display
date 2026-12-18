"""Local audience flow with disposable users, plus the disconnected sample."""
import json
import os
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def fit(page):
    for width in [320, 390, 768, 1280]:
        page.set_viewport_size(dict(width=width, height=840))
        page.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        assert page.evaluate("""[...document.querySelectorAll('input,select,button')]
          .every(n=>!n.offsetWidth||n.getBoundingClientRect().height>=44)"""), width
        if width==390:
            assert page.locator('.times').first.bounding_box()['y']<800

def exercise(engine,info,sample):
    browser=engine.launch(executable_path=os.environ.get(engine.name.upper()+'_PATH'))
    print(engine.name,browser.version,flush=True)
    cred=next(a for a in info['accounts'] if a['name']=='visitante')
    page=browser.new_page(http_credentials=dict(username=cred['name'],password=cred['password']))
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.install()
    page.goto(info['url'])
    page.get_by_text('Consultar la red de cineclubes').click()
    count=page.locator('#count')
    expect(count).to_have_text('5 funciones en 2 sedes')
    page.keyboard.press('Tab')
    expect(page.locator('#site')).to_be_focused()
    assert page.evaluate("getComputedStyle(document.activeElement).outlineStyle!='none'")
    fit(page)
    page.locator('#query').fill('RIO')
    expect(count).to_have_text('5 funciones en 2 sedes')
    page.locator('#free').check()
    expect(count).to_have_text('1 función en 1 sede')
    expect(page.locator('article')).to_contain_text('Doblada')
    page.locator('#site').select_option('demo-b')
    expect(count).to_contain_text('Sin coincidencias')
    page.locator('#free').uncheck()
    expect(page.locator('.times')).to_have_text('18:0020:00')
    page.reload()
    expect(page.locator('h3')).to_have_text('Cineclub B · ensayo')
    page.locator('#date').fill('2027-01-16')
    page.locator('#date').dispatch_event('change')
    page.get_by_text('Próxima función',exact=False).first.click()
    expect(page.locator('.times')).to_have_text('18:0020:00')
    page.locator('#clear').click()
    expect(count).to_have_text('5 funciones en 2 sedes')
    # Deliver the previous day's response after the current selection.
    page.evaluate("""()=>{
      const fetchOriginal=window.fetch;
      window.fetch=async (...args)=>{
        const result=await fetchOriginal(...args);
        if(new URL(args[0]).searchParams.get('dia')==='1'){
          const copy=await result.json();
           document.body.dataset.waiting="true"; return new Promise(resolve=>window.release=()=>resolve(Response.json(copy)));
        }
        return result;
      };
    }""")
    page.get_by_text('Mañana',exact=True).click()
    expect(page.locator("body")).to_have_attribute("data-waiting","true")
    page.get_by_text('Pasado mañana',exact=True).click()
    expect(count).to_have_text('1 función en 1 sede')
    page.evaluate("window.release()")
    expect(page.locator('article')).to_contain_text('Doblada')
    with page.expect_response(lambda r:'version=' in r.url and r.status==204):
        page.clock.fast_forward(31000)
    page.context.set_offline(True)
    expect(page.locator('article')).to_have_count(0)
    expect(page.locator('#retry')).to_be_visible()
    page.context.set_offline(False)
    expect(page.locator('article')).to_have_count(1)
    page.locator('#site').select_option('demo-b')
    expect(page.locator('article')).to_have_count(0)
    assert not errors,errors
    print('keyboard, filters, time, next date, delayed response, 204, offline/recovery OK',flush=True)
    offline=browser.new_page()
    offline.on('pageerror',lambda e:errors.append(str(e)))
    outside=[]
    def restrict(route):
        if route.request.url.startswith('file:'):
            route.continue_()
        else:
            outside.append(route.request.url)
            route.abort()
    offline.route('**/*',restrict)
    offline.goto(sample.as_uri())
    offline.context.set_offline(True)
    fit(offline)
    expect(offline.locator('#count')).to_have_text('6 funciones en 2 sedes')
    offline.locator('#query').fill('lunas')
    expect(offline.locator('#count')).to_have_text('1 función en 1 sede')
    offline.locator('#free').check()
    offline.get_by_text('Mañana',exact=True).click()
    expect(offline.locator('h3')).to_have_text('Cineclub del Valle')
    offline.locator('#clear').click()
    expect(offline.locator('.times time')).to_have_count(6)
    assert not outside and not errors,(outside,errors)
    print('offline example, search and reset OK',flush=True)
    browser.close()

cmd="""import {startUsers} from './scripts/central/users.mjs';
const {url,accounts}=await startUsers({now:()=>new Date('2027-01-18T18:00:00Z')});
console.log(JSON.stringify({url,accounts}));"""
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    sample=Path(tmp)/'sample.html'
    subprocess.run(['node','scripts/central/network-sample.mjs',sample],check=True)
    proc=subprocess.Popen(['node','--input-type=module','-e',cmd],stdout=subprocess.PIPE)
    try:
        info=json.loads(proc.stdout.readline())
        for engine in (p.chromium,p.webkit):
            exercise(engine,info,sample)
    finally:
        proc.terminate()
        proc.wait()
