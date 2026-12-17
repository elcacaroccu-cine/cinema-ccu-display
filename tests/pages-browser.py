"""Run from repository root. All records and passwords expire with the process."""
import json
import os
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def check(page, width, height, lobby=False):
    page.set_viewport_size({'width': width, 'height': height})
    page.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
    if lobby:
        size = page.evaluate("[document.documentElement.scrollHeight,innerHeight]")
        assert size[0] <= size[1], (width, size)
    assert page.evaluate("""Array.from(document.querySelectorAll('a,button,input'))
        .every(el=>!el.offsetWidth || el.getBoundingClientRect().height>=44)"""), width

def run(engine, path, info, sample):
    browser = engine.launch(executable_path=path)
    print(engine.name, browser.version, flush=True)
    base = info['url']
    def tab(name):
        person = next(a for a in info['accounts'] if a['name']==name)
        page = browser.new_page(http_credentials={'username':name,'password':person['password']})
        page.set_default_timeout(4000)
        return page
    admin = tab('admin-demo-a')
    admin.goto(base+'/sedes/demo-a')
    admin.get_by_role('link',name='Ver cartelera de').click()
    expect(admin.locator('article')).to_have_count(2)
    for width in [320, 390, 768, 1280]:
        check(admin, width, 840)
    admin.locator('input').fill('2027-01-19')
    admin.get_by_role('button',name='Ver',exact=True).click()
    expect(admin.locator('article')).to_have_count(1)
    expect(admin.locator('.times')).to_have_text('17:0019:30')
    admin.get_by_role('link',name='Hoy').click()
    admin.locator('#mode').click()
    expect(admin.locator('.lobby')).to_be_visible()
    for width,height in [(1280,720),(1366,768),(1920,1080)]:
        check(admin,width,height,True)
    admin.locator('#pause').click()
    expect(admin.locator('#pause')).to_have_text('Reanudar')
    admin.locator('#next').click()
    expect(admin.locator('article:visible')).to_contain_text('Sala 1')
    admin.locator('#prev').click()
    expect(admin.locator('article:visible')).to_contain_text('Sala 2')
    print('Calendar, grouping, navigation, controls and dimensions OK', flush=True)
    viewer = tab('operador')
    viewer.clock.install()
    viewer.goto(base+'/cartelera/demo-a/lobby/')
    expect(viewer.locator('#counter')).to_have_text('1 / 2')
    viewer.clock.fast_forward(13000)
    expect(viewer.locator('#counter')).to_have_text('2 / 2')
    admin.goto(base+'/sedes/demo-a')
    admin.get_by_label('Dirección').fill('Cambio de dirección de prueba')
    admin.get_by_text('Guardar datos').click()
    expect(admin.get_by_role('status')).to_be_visible()
    viewer.clock.fast_forward(18000)
    expect(viewer.locator('.address')).to_have_text('Cambio de dirección de prueba')
    admin.goto(base+'/sede/demo-a')
    admin.get_by_role('form',name='Estado de operador').get_by_role('button').click()
    expect(admin.get_by_role('status')).to_be_visible()
    viewer.clock.fast_forward(31000)
    expect(viewer.locator('body')).to_contain_text('ya no está disponible')
    print('Rotation, edit from another session, timed refresh and suspension OK',flush=True)
    offline = browser.new_page(reduced_motion='reduce')
    offline.set_default_timeout(4000)
    network = []
    offline.route('**/*',lambda route: route.continue_() if route.request.url.startswith('file:') else (network.append(route.request.url),route.abort()))
    offline.goto(sample.as_uri())
    offline.context.set_offline(True)
    expect(offline.locator('h1')).to_have_text('Cineclub Horizonte')
    assert offline.locator('.brand img').evaluate('el=>el.naturalWidth>0')
    for w in (320,390,1280):
        check(offline,w,800)
    offline.keyboard.press('Tab')
    assert 'Cambiar de sede' in offline.evaluate('document.activeElement.textContent')
    offline.keyboard.press('Enter')
    expect(offline.locator('h1')).to_have_text('Cineclub del Valle')
    expect(offline.locator('.price')).to_have_text('$25 MXN')
    offline.get_by_role('link',name='Mañana').click()
    expect(offline.locator('.empty')).to_be_visible()
    offline.get_by_role('link',name='Hoy').click()
    offline.get_by_role('link',name='Cambiar de sede').click()
    offline.locator('#mode').click()
    expect(offline.locator('#pause')).to_have_text('Reanudar')
    check(offline,1280,720,True)
    assert not network
    print('Offline, keyboard, empty day, reduced motion and logo OK',flush=True)
    browser.close()

cmd = """import {startUsers} from './scripts/central/users.mjs';
const {url,accounts}=await startUsers({now:()=>new Date('2027-01-18T18:00:00Z')});
console.log(JSON.stringify({url,accounts}));"""
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    sample = Path(tmp)/'sample.html'
    subprocess.run(['node','scripts/central/pages-sample.mjs',sample],check=True)
    for engine in (p.chromium,p.webkit):
        proc = subprocess.Popen(['node','--input-type=module','-e',cmd],stdout=subprocess.PIPE)
        try:
            run(engine,os.environ.get(engine.name.upper()+'_PATH'),json.loads(proc.stdout.readline()),sample)
        finally:
            proc.terminate()
            proc.wait()
