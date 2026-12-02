"""Identidad visual (menú principal y pantallas antes de jugar):
- Portada = menú «Dominio · Liga oficial»: nada arranca al tocar el fondo, pulsar una tecla o esperar; hay que elegir una opción.
- Con el mando, la cruceta mueve el foco entre las opciones (se simula con el foco + click).
- Liga 5 vs 5 abre la pantalla del club (escudo, división, próximo rival con JUGAR); Enfrentamiento 6 vs 6 arranca la partida.
- Previa del partido de liga (?mapa=7 tras JUGAR): los dos escudos y la alineación; al tocar empieza.
- Los enlaces directos (?mapa=…, ?liga=1) siguen sin menú."""
import os, sys
from playwright.sync_api import sync_playwright
bad = 0
def chk(c, m):
    global bad
    print(('OK  ' if c else 'FALLO ') + m); bad += 0 if c else 1
URL = 'file://' + os.path.abspath('index.html')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 844, 'height': 390}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); ev = pg.evaluate
    pg.goto(URL); pg.wait_for_timeout(500); ev('LIGA._reset()'); pg.goto(URL); pg.wait_for_timeout(700)
    r = ev('''()=>({menu:KMENU.on,ids:['goLiga','goQuick','goCampaign','goMatch','go'].every(i=>document.getElementById(i)),focus:document.activeElement&&document.activeElement.id,
      bg:getComputedStyle(document.getElementById('start')).backgroundImage.includes('gradient')})''')
    chk(r['menu'] and r['ids'] and r['focus'] == 'goLiga' and r['bg'], 'portada con el menú principal (5 opciones, foco en Liga 5 vs 5, fondo propio) %s' % r)
    pg.mouse.click(40, 380); pg.keyboard.press('KeyW'); pg.wait_for_timeout(6500)
    chk(ev('!started') and ev("getComputedStyle(document.getElementById('start')).display") != 'none', 'tocar el fondo, pulsar una tecla o esperar 6 s no arranca nada')
    pg.click('#goLiga'); pg.wait_for_timeout(400)
    r = ev('''()=>{const L=document.getElementById('liga');return {vis:getComputedStyle(L).display!=='none',crest:L.querySelectorAll('svg').length,div:!!L.querySelector('.div'),go:[...L.querySelectorAll('button')].some(x=>/^JUGAR/.test(x.textContent)),cards:L.querySelectorAll('.pc').length,start:getComputedStyle(document.getElementById('start')).display}}''')
    chk(r['vis'] and r['crest'] >= 3 and r['div'] and r['go'] and r['cards'] == 7 and r['start'] == 'none', 'Liga 5 vs 5: club con escudo, división, próximo rival con JUGAR y fichas de los 7 bots %s' % r)
    with pg.expect_navigation(): ev('''()=>[...document.querySelectorAll('#liga button')].find(x=>/^JUGAR/.test(x.textContent)).click()''')
    pg.wait_for_timeout(700)
    r = ev('''()=>{const st=document.getElementById('start');return {pre:KMENU.pre,menu:KMENU.on,crests:st.querySelectorAll('svg').length,ln:st.querySelectorAll('.k-ln>div').length,txt:st.textContent}}''')
    chk(r['pre'] and not r['menu'] and r['crests'] == 2 and r['ln'] == 5 and 'VS' in r['txt'], 'previa del partido: dos escudos, VS y la alineación (tú + 4)')
    pg.mouse.click(400, 200); pg.wait_for_timeout(500)
    chk(ev('started') and ev('MX.liga') and ev("getComputedStyle(document.getElementById('start')).display") == 'none', 'al tocar la previa empieza el partido')
    pg.goto(URL); pg.wait_for_timeout(700); ev("document.getElementById('goMatch').focus()"); pg.keyboard.press('Enter'); pg.wait_for_timeout(700)
    chk(ev('started') and ev('MX.want') and not ev('MX.campaign'), 'Enfrentamiento 6 vs 6 (elegido con el foco, como con el mando) arranca la partida')
    pg.goto(URL + '?mapa=3'); pg.wait_for_timeout(600)
    chk(not ev('KMENU.on') and not ev('KMENU.pre'), 'los enlaces directos no muestran el menú')
    chk(not errs, 'sin errores JS ' + str(errs[:2]))
sys.exit(1 if bad else 0)
