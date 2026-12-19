"""Local test of editorial publication, reader refresh and the portable sample."""
import json
import os
import subprocess
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect


def fit(page):
    for width in [320,390,768,1280]:
        page.set_viewport_size(dict(width=width,height=840))
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        assert page.evaluate("""[...document.querySelectorAll('input,select,button,textarea,summary')]
          .every(n=>!n.offsetWidth||n.getBoundingClientRect().height>=44)"""),width


def exercise(engine,info,sample):
    browser=engine.launch(executable_path=os.environ.get(engine.name.upper()+'_PATH'))
    print(engine.name,browser.version,flush=True)
    errors=[]
    def session(name):
        account=next(a for a in info['accounts'] if a['name']==name)
        page=browser.new_page(http_credentials=dict(username=name,password=account['password']))
        page.set_default_timeout(7000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        return page
    editor=session('coordinacion')
    reader=session('visitante')
    reader.clock.install()
    reader.goto(info['url']+'/red/')
    expect(reader.locator('#count')).to_have_text('5 funciones en 2 sedes')
    reader.locator('#switch').click()
    expect(reader.locator('#search')).to_be_focused()
    expect(reader.locator('#count')).to_have_text('No hay lecturas vigentes.')
    editor.goto(info['url'])
    editor.get_by_role('link',name='Cultura cinematográfica').click()
    editor.get_by_text('Crear contenido').click()
    fit(editor)
    form=editor.get_by_role('form',name='Nuevo texto')
    form.locator('[name=kind]').select_option('Ensayo')
    for field,value in dict(title='El contraplano',author='Cineclub de prueba',credits='Equipo',
                            sources='Notas',tags='Mirada',body='¿Qué quedó fuera del cuadro?',
                            starts='2027-01-18',ends='2027-01-19').items():
        form.locator('[name='+field+']').fill(value)
    form.locator('[name=venue]').select_option('demo-a')
    form.locator('[name=film]').select_option('film-01:1')
    form.get_by_role('button').click()
    expect(editor.get_by_role('status')).to_be_visible()
    editor.get_by_text('Vista previa',exact=False).click()
    expect(editor.locator('.reading')).to_have_text('¿Qué quedó fuera del cuadro?')
    with reader.expect_response(lambda r:'cultura.json' in r.url and r.status==204):
        reader.clock.fast_forward(31000)
    expect(reader.locator('.story')).to_have_count(0)
    def confirm(label):
        action=editor.get_by_role('form',name=label)
        action.get_by_role('checkbox').check()
        action.get_by_role('button').click()
        expect(editor.get_by_role('status')).to_be_visible()
    confirm('Publicar en el ensayo')
    reader.clock.fast_forward(31000)
    expect(reader.locator('.story')).to_have_count(1)
    reader.locator('#destination').select_option('demo-b')
    expect(reader.locator('.story')).to_have_count(0)
    reader.locator('#destination').select_option('demo-a')
    reader.locator('summary').focus()
    reader.keyboard.press('Enter')
    expect(reader.locator('.copy')).to_contain_text('fuera del cuadro')
    fit(reader)
    editor.get_by_text('Editar texto').click()
    edit=editor.get_by_role('form',name='Editar El contraplano')
    edit.locator('textarea').fill('Segunda edición')
    edit.get_by_role('button').click()
    expect(editor.get_by_role('status')).to_be_visible()
    with reader.expect_response(lambda r:'cultura.json' in r.url and r.status==204):
        reader.clock.fast_forward(31000)
    expect(reader.locator('.copy')).to_contain_text('fuera del cuadro')
    confirm('Publicar en el ensayo')
    reader.clock.fast_forward(31000)
    expect(reader.locator('.copy')).to_contain_text('Segunda edición')
    reader.context.set_offline(True)
    expect(reader.locator('.story')).to_have_count(0)
    reader.context.set_offline(False)
    expect(reader.locator('.story')).to_have_count(1)
    confirm('Retirar publicación')
    reader.clock.fast_forward(31000)
    expect(reader.locator('.story')).to_have_count(0)
    expect(reader.locator('#count')).to_have_text('No hay lecturas vigentes.')
    print('Draft, publish, site, second edition, 204, reconnect and withdrawal OK',flush=True)
    offline=browser.new_page()
    offline.on('pageerror',lambda e:errors.append(str(e)))
    offline.goto(sample.as_uri())
    offline.context.set_offline(True)
    expect(offline.locator('.story')).to_have_count(4)
    offline.locator('#search').fill('fotografia')
    expect(offline.locator('.story')).to_have_count(1)
    offline.locator('#reset').click()
    offline.locator('#format').select_option('Texto curatorial')
    offline.locator('summary').click()
    fit(offline)
    offline.get_by_text('Buscar en cartelera').click()
    expect(offline.locator('#query')).to_have_value('El río de papel')
    expect(offline.locator('#count')).to_have_text('5 funciones en 2 sedes')
    offline.locator('#switch').click()
    expect(offline.locator('.story')).to_have_count(1)
    assert not errors,errors
    print('Sample, accent-insensitive search, format, film and return OK',flush=True)
    browser.close()


cmd="""import {startUsers} from './scripts/central/users.mjs';
const {url,accounts}=await startUsers({now:()=>new Date('2027-01-18T18:00:00Z')});
console.log(JSON.stringify({url,accounts}));"""
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    sample=Path(tmp)/'sample.html'
    subprocess.run(['node','scripts/central/network-sample.mjs',sample,'--cultura'],check=True)
    for engine in (p.chromium,p.webkit):
        proc=subprocess.Popen(['node','--input-type=module','-e',cmd],stdout=subprocess.PIPE)
        try:
            exercise(engine,json.loads(proc.stdout.readline()),sample)
        finally:
            proc.terminate()
            proc.wait()
