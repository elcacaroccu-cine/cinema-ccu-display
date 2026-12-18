"""Three independent sessions against a disposable server. No remote accounts."""
import json
import os
import subprocess
from playwright.sync_api import sync_playwright, expect

def exercise(engine, info):
    browser = engine.launch(executable_path=os.environ.get(engine.name.upper()+'_PATH'))
    print(engine.name, browser.version, flush=True)
    def session(name, link):
        account = next(x for x in info['accounts'] if x['name']==name)
        page = browser.new_page(http_credentials={'username':name,'password':account['password']})
        page.set_default_timeout(6000)
        page.goto(info['url'])
        page.get_by_role('link',name=link).click()
        return page
    def fit(page):
        for width in [320,390,768,1280]:
            page.set_viewport_size({'width':width,'height':840})
            page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
            assert page.evaluate("""Array.from(document.querySelectorAll('a,button,input,select,summary'))
                .every(el=>!el.offsetWidth || el.getBoundingClientRect().height>=44)"""), width
    central = session('coordinacion','Distribución cinematográfica')
    central.keyboard.press('Tab')
    assert central.evaluate('document.activeElement.textContent')=='Volver al inicio'
    for title in ['La última estación','El bosque de sal']:
        form = central.get_by_role('form',name='Registrar película')
        form.get_by_label('Título').fill(title)
        form.get_by_label('Año').fill('2026')
        form.get_by_role('button').click()
        expect(central.get_by_role('status')).to_be_visible()
    central.get_by_text('Agregar más películas al ciclo').click()
    fit(central)
    form = central.get_by_role('form',name='Enviar propuesta')
    form.get_by_role('combobox',name='Película 1',exact=True).select_option(label='La última estación (2026) · rev. 1')
    form.get_by_label('Nombre del ciclo').fill('Cartas del paisaje')
    form.get_by_role('combobox',name='Película 2',exact=True).select_option(value='film-01')
    form.get_by_role('combobox',name='Película 3',exact=True).select_option(label='El bosque de sal (2026) · rev. 1')
    form.get_by_label('demo-a').check()
    form.get_by_label('demo-b').check()
    form.get_by_role('button').click()
    expect(central.get_by_text('Pendiente',exact=True)).to_have_count(2)
    a = session('operador','Propuestas de')
    b = session('admin-demo-b','Propuestas de')
    fit(a)
    expect(a.locator('article ol li').first).to_contain_text('La última estación')
    expect(a.locator('article ol li').last).to_contain_text('El bosque de sal')
    assert 'demo-b' not in a.content()
    a.get_by_text('Aceptar propuesta',exact=True).click()
    expect(a.get_by_text('Aceptada',exact=True)).to_be_visible()
    b.get_by_text('Rechazar propuesta',exact=True).click()
    expect(b.get_by_text('Rechazada',exact=True)).to_be_visible()
    central.get_by_text('Actualizar propuestas').click()
    first = central.locator('.destination').filter(has_text='demo-a')
    expect(first).to_contain_text('Aceptada')
    expect(central.locator('.destination').filter(has_text='demo-b')).to_contain_text('Rechazada')
    first.locator('summary').click()
    fit(central)
    first.get_by_role('checkbox').check()
    first.get_by_text('Confirmar retiro').click()
    expect(first).to_contain_text('Retirada')
    a.reload()
    b.reload()
    expect(a.locator('article')).to_contain_text('Retirada')
    expect(b.locator('article')).to_contain_text('Rechazada')
    editor = central.locator('article').filter(has_text='Corregir ficha').filter(has_text='La última estación')
    editor.locator('summary').click()
    editor.get_by_label('Título').fill('La estación del sol')
    editor.get_by_role('button').click()
    expect(central.get_by_role('heading',name='La estación del sol (2026) · rev. 2')).to_be_visible()
    form.get_by_role('combobox',name='Película 1',exact=True).select_option(label='La estación del sol (2026) · rev. 2')
    form.get_by_label('demo-a').check()
    form.get_by_role('button').click()
    expect(central.get_by_text('Pendiente',exact=True)).to_have_count(1)
    a.reload()
    b.reload()
    expect(a.locator('article')).to_have_count(2)
    expect(a.locator('article').first).to_contain_text('rev. 2')
    expect(b.locator('article')).to_have_count(1)
    assert 'La estación del sol' not in b.content()
    print('3 sessions, ordered cycle, decisions, withdrawal, revision, single film, mobile widths OK', flush=True)
    browser.close()

cmd = """import {startUsers} from './scripts/central/users.mjs';
const {url,accounts}=await startUsers();console.log(JSON.stringify({url,accounts}));"""
with sync_playwright() as p:
    for engine in (p.chromium,p.webkit):
        proc = subprocess.Popen(['node','--input-type=module','-e',cmd],stdout=subprocess.PIPE)
        try:
            exercise(engine,json.loads(proc.stdout.readline()))
        finally:
            proc.terminate()
            proc.wait()
