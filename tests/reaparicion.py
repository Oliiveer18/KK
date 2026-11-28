"""Elegir dónde reaparecer: por defecto el refugio; con puntos propios seguros aparecen como opciones; elegir un punto reaparece allí con 3 s de protección; un punto con enemigos vistos cerca no se ofrece."""
import os
from playwright.sync_api import sync_playwright
bad = 0
def chk(c, m):
    global bad
    print(('OK  ' if c else 'FALLO ') + m); bad += 0 if c else 1
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 900, 'height': 500}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); ev = pg.evaluate
    pg.goto('file://' + os.path.abspath('index.html') + '?mapa=6&escala=.75&nodefensa'); pg.wait_for_timeout(1000); ev('begin()'); pg.wait_for_timeout(800)
    ev('''()=>{ MX.zom.noRestock=true; window.kz=()=>{for(const z of MX.zom.list){z.dead=true;z.st='dead'}}; kz(); for(const e of MX.ents) if(e!==MX.pl&&e.team!==0){e.p.set(e.team===1?250:-250,0,e.team===1?-250:250);e.inv=1e9}
      window.run=(s)=>{ for(let i=0;i<60*s;i++){ kz(); time+=1/60; update(1/60) } }; MX.SQ.objs.forEach(o=>{ if(!o.refuge) o.owner=-1; }); window.pt=MX.SQ.objs.find(o=>o.id==='PUE'&&o.home===0); pt.owner=0; run(1) }''')
    ev('''()=>{ const pl=MX.pl; pl.inv=0; pl.hp=100; pl.revived=true; MX.hit(pl, 900, MX.ents.find(e=>e.team===1), 1, 0); pl.respT=1e9; run(.3) }''')
    r = ev('()=>({dead:MX.pl.dead, opts:MX.RP.opts.map(o=>o.name), shown:getComputedStyle(document.getElementById("spawnPick")).display})'); print(r)
    chk(r['dead'] and len(r['opts']) == 2 and r['shown'] == 'block', 'muerto: se ofrece el refugio y el puesto propio (%s)' % r['opts'])
    ev('()=>MX.RP.step(1)'); r = ev('()=>MX.RP.picked.name'); chk('Puesto' in r, 'la flecha cambia la opción (%s)' % r)
    ev('()=>{ MX.ents.find(e=>e.team===1&&!e.isPlayer).p.set(pt.x+10,0,pt.z); MX.SQ.seen[0].set(MX.ents.find(e=>e.team===1&&!e.isPlayer), MX.M.t); }')
    r = ev('()=>{ run(.2); return MX.RP.opts.map(o=>o.name) }'); chk(len(r) == 1, 'un punto con enemigos vistos a < 30 m no se ofrece (%s)' % r)
    ev('()=>{ MX.ents.find(e=>e.team===1&&!e.isPlayer).p.set(250,0,-250); MX.SQ.seen[0].clear(); run(13); MX.RP.idx=1; run(.1) }')
    r = ev('''()=>{ MX.pl.respT=0; for(let i=0;i<60*3&&MX.pl.dead;i++){ kz(); time+=1/60; update(1/60) } return {dead:MX.pl.dead, d:Math.round(Math.hypot(MX.pl.p.x-pt.x, MX.pl.p.z-pt.z)), inv:+MX.pl.inv.toFixed(1)} }''')
    print(r); chk(not r['dead'] and r['d'] < 15 and r['inv'] > 1.5, 'elegido el puesto, reaparece allí con protección (%s)' % r)
    chk(not errs, 'sin errores JS %s' % errs[:3])
    b.close()
print('FALLOS:', bad); raise SystemExit(1 if bad else 0)
