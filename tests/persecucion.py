"""Persecución: si un enemigo VISTO (herido o que acaba de matar a un aliado) desaparece de la vista, los bots libres cercanos van a donde se le vio por última vez; si nunca se le vio, nadie lo busca
(los bots no saben lo que no han visto)."""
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
    ev('''()=>{ MX.zom.noRestock=true; window.kz=()=>{for(const z of MX.zom.list){z.dead=true;z.st='dead'}}; kz(); MX.pl.inv=1e9; MX.pl.p.set(-100,0,100); P.pos.set(-100,0,100);
      window.park=()=>{ for(const e of MX.ents) if(e!==MX.pl&&e!==foe&&!B.includes(e)){ e.p.set(e.team===0?-330:(e.team===1?330:(e.team===2?-330:300)),0,e.team===0?-330:(e.team===1?-330:330)); e.inv=1e9 } };
      window.B=MX.ents.filter(e=>e.team===0&&!e.isPlayer&&(!e.sqd||!e.sqd.playerLead)).slice(0,4); window.foe=MX.ents.find(e=>e.team===1&&!e.isPlayer);
      B.forEach((e,i)=>{ e.p.set(0+i*2,0,0); e.inv=1e9; e.dead=false; e.dwn=false; e.hp=100; e.hunt=null; e.clsWait=null }); foe.dead=false; foe.dwn=false; foe.inv=1e9; foe.hp=30; foe.p.set(8,0,0);
      window.__hold=1e9; window.run=(s,f)=>{ for(let i=0;i<60*s;i++){ park(); kz(); B.forEach((e,k)=>{ if(k>0&&!e.hunt&&MX.M.t<window.__hold) e.p.set(0+k*2,0,0) }); if(f) f(i); time+=1/60; update(1/60) } } }''')
    # 1) enemigo herido que NUNCA se vio: nadie lo busca
    ev('''()=>{ foe.lastHurt=MX.M.t; foe.p.set(60,0,60); run(8) }''')
    r = ev('()=>({n:MX.HUNT.hunt.length, started:MX.HUNT.stats.started})'); chk(r['n'] == 0 and r['started'] == 0, 'un enemigo que nadie ha visto no se busca (%s)' % r)
    # 2) visto 4 s por un bot, luego desaparece
    ev('''()=>{ foe.p.set(8,0,0); foe.lastHurt=MX.M.t; run(4,(i)=>{ foe.p.set(8,0,0); foe.lastHurt=MX.M.t; B[0].vis=true; B[0].tgt=foe; }); foe.p.set(70,0,0); B[0].vis=false; B[0].tgt=null }''')
    ev('()=>run(3,()=>{ foe.p.set(70,0,0) })')
    r = ev('()=>({n:MX.HUNT.hunt.length, started:MX.HUNT.stats.started, who:MX.HUNT.hunt[0]&&MX.HUNT.hunt[0].who.length, at:MX.HUNT.hunt[0]&&[Math.round(MX.HUNT.hunt[0].x),Math.round(MX.HUNT.hunt[0].z)]})')
    print(r); chk(r['started'] >= 1 and r['who'] >= 2, 'el enemigo visto y herido que desaparece activa la búsqueda con 2-3 bots (%s)' % r)
    ev('()=>{ window.__hold=0; run(12,()=>{ foe.p.set(70,0,0) }) }')
    r = ev('()=>({d:B.map(e=>Math.round(Math.hypot(e.p.x-8,e.p.z)))})'); print(r)
    chk(sum(1 for d in r['d'] if d < 8) >= 2, 'los cazadores llegan al último punto donde se le vio %s' % r)
    r = ev('()=>{ foe.dead=true; foe.respT=1e9; run(1); return {n:MX.HUNT.hunt.length, hunters:B.filter(e=>e.hunt).length} }'); chk(r['n'] == 0 and r['hunters'] == 0, 'si el enemigo muere, la búsqueda termina %s' % r)
    chk(not errs, 'sin errores JS %s' % errs[:3])
    b.close()
print('FALLOS:', bad); raise SystemExit(1 if bad else 0)
