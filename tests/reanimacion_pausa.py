"""Reanimación: mientras te reaniman, la cuenta atrás de desangrado se detiene (si el tiempo se acaba a mitad, no mueres: da tiempo a terminar); un infectado que pasa de largo
no interrumpe al rescatador, pero uno que lo persigue de cerca sí."""
import os
from playwright.sync_api import sync_playwright
bad = 0
def chk(c, m):
    global bad
    print(('OK  ' if c else 'FALLO ') + m); bad += 0 if c else 1
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 900, 'height': 500}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); ev = pg.evaluate
    pg.goto('file://' + os.path.abspath('index.html') + '?mapa=6&escala=.75'); pg.wait_for_timeout(1000); ev('begin()'); pg.wait_for_timeout(800)
    ev('''()=>{ MX.zom.noRestock=true; window.kz=()=>{for(const z of MX.zom.list){z.dead=true;z.st='dead';z.deadT=99}}; kz(); for(const e of MX.ents) if(e!==MX.pl&&e.team!==0){e.p.set(-600,0,-600);e.inv=1e9}
      window.run=(s)=>{ for(let i=0;i<60*s;i++){ kz(); time+=1/60; update(1/60) } };
      const pl=MX.pl; pl.p.set(-100,0,100); P.pos.set(-100,0,100); window.bot=MX.ents.find(e=>e.team===0&&!e.isPlayer); window.others=MX.ents.filter(e=>e.team===0&&!e.isPlayer&&e!==bot); others.forEach(e=>e.p.set(-300,0,300));
      bot.kits=1; bot.p.set(-98,0,100); bot.inv=1e9; bot.dead=false; bot.dwn=false; bot.hp=100; run(1) }''')
    # el jugador cae; casi se acaba su tiempo; el bot lo reanima
    r = ev('''()=>{ const pl=MX.pl; pl.inv=0; pl.hp=100; MX.hit(pl, 500, MX.ents.find(e=>e.team===1), 1, 0); run(.2); const dwn=pl.dwn; pl.dwT=DWN_T_VAL(); return {dwn} }'''.replace('DWN_T_VAL()','22.5'))
    print(r)
    chk(r['dwn'], 'el jugador queda abatido')
    r = ev('''()=>{ const pl=MX.pl; bot.p.set(-99.3,0,100); const out=[]; for(let i=0;i<60*8;i++){ bot.p.set(-99.3,0,100); kz(); time+=1/60; update(1/60); if(i%60===59) out.push({rt:!!bot.rt, kits:bot.kits, bvis:!!bot.vis, bst:bot.st, bh:+(MX.M.t-bot.lastHurt).toFixed(1), resc:!!pl.rescuer, dwn:pl.dwn, dead:pl.dead, dwT:+pl.dwT.toFixed(1), revP:+(pl.revP||0).toFixed(2)}); if(!pl.dwn) break } return {out, alive:!pl.dead&&!pl.dwn} }''')
    print(r)
    chk(r['alive'], 'aunque el tiempo de desangrado se agotaría a mitad, la reanimación termina y no mueres')
    chk(not errs, 'sin errores JS %s' % errs[:3])
    b.close()
print('FALLOS:', bad); raise SystemExit(1 if bad else 0)
