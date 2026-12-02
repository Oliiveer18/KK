"""Alturas en el mapa de la liga (?mapa=7): torres de tirador y plataformas a las que se sube por una rampa.
- 6 estructuras simétricas (2 torres por equipo a 4,2 m y 2 plataformas de 2,8 m junto a B).
- El jugador sube por la rampa hasta lo alto; no se cuela por los lados de la base ni se cae por el parapeto; vuelve a bajar.
- Desde arriba se dispara a la calle (la bala baja: no se estrella en la propia torre); desde abajo se ve a quien está de pie arriba, no a quien se agacha tras el parapeto.
- Entre dos a ras de suelo, las balas van rectas como siempre.
- Una granada que cae en la plataforma se queda en ella; lo que estalla debajo apenas hiere a quien está arriba."""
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
    pg.goto(URL + '?mapa=7'); pg.wait_for_timeout(800); ev('begin()'); pg.wait_for_timeout(400)
    ev('()=>{menuOpen=true;for(const e of MX.M.ents){e.inv=1e9}MX.pl.hp=1e9}')
    r = ev('()=>({n:ALT.n,Y:ALT.list.map(s=>s.Y),sym:ALT.list.every(s=>ALT.list.some(q=>Math.abs(q.x+s.x)<.01&&Math.abs(q.z+s.z)<.01&&q.Y===s.Y))})')
    chk(r['n'] == 6 and sorted(r['Y']) == [2.8, 2.8, 4.2, 4.2, 4.2, 4.2] and r['sym'], '6 estructuras simétricas: 4 torres de 4,2 m y 2 plataformas de 2,8 m %s' % r)
    walk = '''([k,n])=>{menuOpen=false;for(let i=0;i<n;i++){for(const q of ['KeyW','KeyA','KeyS','KeyD'])keys[q]=q===k;update(1/60)}for(const q of ['KeyW','KeyA','KeyS','KeyD'])keys[q]=false;menuOpen=true;return {x:P.pos.x,z:P.pos.z,gy:P.pos.gy||0}}'''
    # 1. subir por la rampa (torre azul del oeste: la rampa baja hacia el oeste)
    ev('()=>{const S=ALT.list[0];P.pos.set(S.bx,0,S.bz);P.pos.gy=0;P.vel.set(0,0,0)}')
    r = ev(walk, ['KeyD', 150]); S = ev('()=>{const S=ALT.list[0];return {x:S.x,z:S.z,hx:S.hx,hz:S.hz,Y:S.Y}}')
    chk(abs(r['gy'] - S['Y']) < .01 and abs(r['x'] - S['x']) < S['hx'], 'el jugador sube la rampa hasta lo alto de la torre (%.2f m)' % r['gy'])
    # 2. arriba: no se cae por el parapeto
    r = ev(walk, ['KeyS', 120])
    chk(abs(r['gy'] - S['Y']) < .01 and r['z'] < S['z'] + S['hz'] - .3, 'arriba, el parapeto impide caerse (sigue a %.2f m)' % r['gy'])
    r2 = ev('()=>({px:PG.position.y,cam:camLook.y})')
    chk(abs(r2['px'] - S['Y']) < .01 and r2['cam'] > 1, 'la figura y la cámara suben con el jugador %s' % r2)
    # 3. bajar
    ev('()=>{const S=ALT.list[0];P.pos.x=S.x;P.pos.z=S.z;P.vel.set(0,0,0)}'); r = ev(walk, ['KeyA', 200])
    chk(r['gy'] < .01 and r['x'] < S['x'] - S['hx'] - 3, 'vuelve a bajar por la rampa (%.2f m)' % r['gy'])
    # 4. desde la calle no se cuela por el lado de la base
    ev('()=>{const S=ALT.list[0];P.pos.set(S.x,0,S.z+S.hz+1.2);P.pos.gy=0;P.vel.set(0,0,0)}'); r = ev(walk, ['KeyW', 90])
    chk(r['gy'] < .01 and r['z'] > S['z'] + S['hz'] + .3, 'desde la calle la base de la torre es maciza (no se sube por el lado)')
    # 5. disparo desde arriba a la calle; visión con parapeto
    r = ev('''()=>{const S=ALT.list[0],E=MX.M.ents,a=E.find(e=>e.team===0&&!e.isPlayer),t=E.find(e=>e.team===1);
      a.p.set(S.x+.5,0,S.z);a.p.gy=S.Y;a.crouch=0;t.p.set(S.x+14,0,S.z);t.p.gy=0;t.crouch=0;t.inv=0;t.hp=t.sh=100;update(1/60);a.p.set(S.x+.5,0,S.z);t.p.set(S.x+14,0,S.z);a.vis=true;a.tgt=t;   /* un fotograma para que la rejilla de personajes los vea en su sitio */
      BUL.forEach(q=>{q.on=false});const w=WP.find(q=>q.sid==='F1'),hp0=t.hp+t.sh;spawnBullet(a.p.x+.6,S.Y+1.12,a.p.z,1,0,w,a);const vy=BUL.find(q=>q.on).vy;for(let i=0;i<40;i++)updateBullets(1/60);
      const hit=t.hp+t.sh<hp0;t.inv=1e9;
      const seeStand=MX.seesH(t,a);a.p.x=S.x+S.hx-.7;a.crouch=1;const seeCrouch=MX.seesH(t,a);a.crouch=0;
      /* a ras de suelo, recto */ const c=E.find(e=>e.team===0&&!e.isPlayer&&e!==a);c.p.set(t.p.x,0,t.p.z+10);c.p.gy=0;t.vis=true;t.tgt=c;spawnBullet(t.p.x,1.12,t.p.z,0,1,w,t);const vy0=BUL.filter(q=>q.on).pop().vy;
      return {vy,hit,seeStand,seeCrouch,vy0}}''')
    chk(r['vy'] < -.1 and r['hit'], 'desde lo alto la bala baja y alcanza al de la calle (pendiente %.2f)' % r['vy'])
    chk(r['seeStand'] and not r['seeCrouch'], 'desde la calle se ve al de la torre de pie, no agachado tras el parapeto')
    chk(r['vy0'] == 0, 'entre dos a ras de suelo la bala va recta, como siempre')
    # 6. granada en la plataforma; explosión debajo
    r = ev('''()=>{const S=ALT.list[4],g={p:new THREE.Vector3(S.x,S.Y+3,S.z),v:new THREE.Vector3(.5,0,0)};for(let i=0;i<180;i++)stepG(g,1/60);
      const T=ALT.list[0],e=MX.M.ents.find(q=>q.team===0&&!q.isPlayer);e.p.set(T.x,0,T.z);e.p.gy=T.Y;e.inv=0;e.hp=100;e.sh=0;const h0=e.hp+e.sh;MX.explosion({x:T.x+T.hx+.8,y:.09,z:T.z},5,1,null,false);const up=h0-(e.hp+e.sh);e.inv=1e9;
      return {gy:g.p.y,Y:S.Y,up}}''')
    chk(abs(r['gy'] - r['Y'] - .09) < .02, 'una granada que cae en la plataforma se queda en ella (%.2f m)' % r['gy'])
    chk(r['up'] < 20, 'una explosión al pie de la torre apenas hiere a quien está arriba (%.0f de daño)' % r['up'])
    # 7. un bot sube por su cuenta a lo alto (destino arriba → pie de la rampa → rampa → plataforma)
    r = ev('''()=>{const S=ALT.list[0],e=MX.M.ents.find(q=>q.team===0&&!q.isPlayer&&q.cls!=='fra');e.p.set(S.bx-8,0,S.bz);e.p.gy=0;e.vis=false;e.tgt=null;
      const g0=MX.SQ.goalFor;MX.SQ.goalFor=q=>q===e?{x:S.x,z:S.z,hold:true,speed:5}:g0(q);let best=0;for(let i=0;i<60*12;i++){update(1/60);best=Math.max(best,e.p.gy||0)}MX.SQ.goalFor=g0;return {best,Y:S.Y,d:Math.hypot(e.p.x-S.x,e.p.z-S.z)}}''')
    chk(abs(r['best'] - r['Y']) < .01, 'un bot con su puesto en lo alto sube solo por la rampa (%.1f m)' % r['best'])
    chk(not errs, 'sin errores JS ' + str(errs[:2]))
sys.exit(1 if bad else 0)
