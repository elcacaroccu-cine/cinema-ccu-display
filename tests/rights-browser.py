"""End-to-end rehearsal using three isolated sessions and a fixed local date."""
import json
import os
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

def fit(page):
    for width in [320,390,768,1280]:
        page.set_viewport_size({'width':width,'height':840})
        page.evaluate("new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
        assert page.evaluate("""Array.from(document.querySelectorAll('a,button,input,select,summary'))
            .every(el=>!el.offsetWidth || el.getBoundingClientRect().height>=44)"""), width

def exercise(engine,info,sample):
    browser=engine.launch(executable_path=os.environ.get(engine.name.upper()+'_PATH'))
    print(engine.name,browser.version,flush=True)
    def session(name):
        account=next(x for x in info['accounts'] if x['name']==name)
        page=browser.new_page(http_credentials={'username':name,'password':account['password']})
        page.set_default_timeout(6000)
        page.goto(info['url'])
        return page
    net=session('coordinacion')
    net.get_by_text('Distribución cinematográfica').click()
    send=net.get_by_role('form',name='Enviar propuesta')
    send.get_by_role('combobox').select_option(value='film-01')
    send.get_by_label('demo-a').check()
    send.get_by_role('button').click()
    expect(net.get_by_text('Pendiente',exact=True)).to_be_visible()
    local=session('operador')
    local.get_by_role('link',name='Propuestas de').click()
    local.get_by_text('Aceptar propuesta',exact=True).click()
    expect(local.get_by_text('Aceptada',exact=True)).to_be_visible()
    tv=session('admin-demo-a')
    tv.clock.install()
    tv.goto(info['url']+'/cartelera/demo-a/lobby/?fecha=2027-01-24')
    expect(tv.locator('.empty')).to_be_visible()
    net.goto(info['url'])
    net.get_by_text('Derechos de exhibición').click()
    net.keyboard.press('Tab')
    assert net.evaluate("document.activeElement.textContent")=='Inicio'
    net.get_by_text('Registrar autorización').click()
    fit(net)
    form=net.get_by_role('form',name='Autorizar El río')
    form.get_by_role('combobox',name='Sala',exact=True).select_option('r1')
    for key,value in dict(holder='Distribuidora de ensayo',edition='Subtitulada',reference='FICT-17',
                          start='2027-01-24',end='2027-01-27',quota='2').items():
        form.locator('[name="'+key+'"]').fill(value)
    form.get_by_role('combobox',name='Entrada',exact=True).select_option('paid')
    form.get_by_label('Revisé').check()
    form.get_by_role('button').click()
    expect(net.get_by_text('Próxima',exact=True)).to_be_visible()
    local.goto(info['url'])
    local.get_by_role('link',name='Derechos de Cine').click()
    fit(local)
    assert 'FICT-17' not in local.content()
    form=local.get_by_role('form',name='Programar El río')
    form.locator('[name=times]').fill('17:00, 19:30')
    form.get_by_label('Precio en MXN').fill('50')
    form.get_by_role('button').click()
    expect(local.get_by_text('Cupo agotado',exact=True)).to_be_visible()
    tv.clock.fast_forward(31000)
    expect(tv.locator('.times')).to_have_text('17:0019:30')
    assert 'FICT-17' not in tv.content()
    tv.context.set_offline(True)
    expect(tv.locator('.cards')).to_be_hidden()
    tv.context.set_offline(False)
    expect(tv.locator('.times')).to_be_visible()
    net.reload()
    net.get_by_text('Revocar autorización',exact=True).click()
    fit(net)
    revoke=net.get_by_role('form',name='Revocar El río')
    revoke.get_by_label('Motivo').fill('Retiro de ejemplo')
    revoke.get_by_role('checkbox').check()
    revoke.get_by_role('button').click()
    expect(net.get_by_text('Revocada',exact=True)).to_be_visible()
    tv.clock.fast_forward(31000)
    expect(tv.locator('.empty')).to_be_visible()
    local.reload()
    expect(local.get_by_text('Revocada',exact=True)).to_be_visible()
    assert 'Retiro de ejemplo' not in local.content()
    print('Acceptance, grant, schedule, cap, offline/reconnect, revocation, lobby and local privacy OK',flush=True)
    offline=browser.new_page()
    network=[]
    def restrict(route):
        if route.request.url.startswith('file:'):
            route.continue_()
        else:
            network.append(route.request.url)
            route.abort()
    offline.route('**/*',restrict)
    offline.goto(sample.as_uri())
    offline.context.set_offline(True)
    active=offline.locator('section:visible')
    for i in range(1,6):
        expect(active).to_have_count(1)
        expect(active).to_have_id('paso'+str(i))
        expect(active.locator('strong').last).to_have_text('12:00 · 14:30' if i in [3,4] else 'Sin funciones')
        fit(offline)
        active.locator('a').first.click()
    expect(active).to_have_id('paso1')
    assert not network
    print('Offline walkthrough and restart OK',flush=True)
    browser.close()

cmd="""import {startUsers} from './scripts/central/users.mjs';
const {url,accounts}=await startUsers({now:()=>new Date('2027-01-18T18:00:00Z')});
console.log(JSON.stringify({url,accounts}));"""
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    sample=Path(tmp)/'sample.html'
    subprocess.run(['node','scripts/central/rights-sample.mjs',sample],check=True)
    for engine in (p.chromium,p.webkit):
        proc=subprocess.Popen(['node','--input-type=module','-e',cmd],stdout=subprocess.PIPE)
        try:
            exercise(engine,json.loads(proc.stdout.readline()),sample)
        finally:
            proc.terminate()
            proc.wait()
