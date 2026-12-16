import subprocess,json
from playwright.sync_api import sync_playwright
import os
cmd="import {startUsers} from './scripts/central/users.mjs';const {url,accounts}=await startUsers();console.log(JSON.stringify({url,accounts}));"
proc=subprocess.Popen(['node','--input-type=module','-e',cmd],stdout=subprocess.PIPE)
try:
 info=json.loads(proc.stdout.readline())
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
  def page(name,width):
   person=next(a for a in info['accounts'] if a['name']==name)
   t=browser.new_page(http_credentials={'username':name,'password':person['password']},viewport={'width':width,'height':840})
   t.set_default_timeout(3000)
   assert t.goto(info['url']).status==200
   return t
  def check(t):
   assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
   assert t.evaluate("Array.from(document.querySelectorAll('input:not([type=hidden]),select,button')).every(v=>v.getBoundingClientRect().height>=44)")
  t=page('coordinacion',1280)
  t.keyboard.press('Tab')
  assert t.evaluate("document.activeElement.textContent")=='Cineclubes y sedes'
  t.keyboard.press('Enter')
  t.wait_for_url('**/sedes')
  check(t)
  for name,v in dict(newClub="Cineclub Nube",alias="nube-uno",name="Auditorio del Sur",address="Patio 5",room="Sala Azul",capacity="127",manager="apoyo").items():
   t.locator('[name="'+name+'"]').fill(v)
  t.get_by_text('Guardar sede').click()
  assert t.get_by_role('status').is_visible()
  assert t.get_by_text('Auditorio del Sur').is_visible()
  print('Chromium',browser.version,'1280x840 registro y navegación con teclado OK')
  t.set_viewport_size({'width':320,'height':800})
  check(t)
  u=page('apoyo',375)
  u.get_by_text('Auditorio del Sur').click()
  u.get_by_text('Datos de la sede y salas').click()
  check(u)
  add=u.get_by_role('form',name='Nueva sala')
  add.get_by_label('Nombre de sala').fill('Sala 2')
  add.get_by_label('Aforo').fill('85')
  add.get_by_role('button').click()
  assert u.get_by_text('Sala 2',exact=True).is_visible()
  check(u)
  u.get_by_role('form',name='Servicio de Sala 2').get_by_role('button').click()
  assert u.get_by_text('Fuera de servicio').is_visible()
  u.get_by_text('Reactivar sala').click()
  assert u.get_by_text('En servicio').count()==2
  assert t.goto(u.url).status==200
  assert t.get_by_text('En servicio').count()==2
  check(t)
  print('320x800 y 375x840 salas alta, pausa, reactivación y consulta cruzada OK')
  f=page('admin-demo-b',1280)
  assert f.goto(u.url).status==403
  print('sede ajena 403 OK')
  f.goto(info["url"]+"/sede/demo-b")
  alta=f.get_by_role("form",name="Alta de acceso")
  alta.get_by_label("Identificador de prueba").fill("visitante")
  alta.get_by_role("button").click()
  assert f.get_by_role("status").is_visible()
  assert f.get_by_role("heading",name="visitante",exact=True).is_visible()
  f.get_by_role("form",name="Estado de visitante").get_by_role("button").click()
  assert f.get_by_text("Reactivar",exact=True).is_visible()
  f.get_by_role("form",name="Estado de visitante").get_by_role("button").click()
  assert f.get_by_role("form",name="Estado de visitante").get_by_text("Suspender").is_visible()
  print("Alta, suspensión y reactivación en formulario 10 OK")
  browser.close()
finally:
 proc.terminate()
 proc.wait()
