"""Liga 5 vs 5, segunda entrega: mapa de 150 × 90 m con miradores y rutas de flanqueo; sin puestos de curación ni objetos que recoger; bajas y muertes
totales del equipo; niveles 1–50 (bots según la división; tú con desbloqueos de opciones, nunca más vida ni daño); IA profesional por clase y en equipo:
tirador a su mirador, flanqueador por la ruta lateral, reunión antes de atacar, repliegue en inferioridad, cobrarse la baja y asomarse/cubrirse."""
import os, sys
from playwright.sync_api import sync_playwright
bad = 0
def chk(c, m):
    global bad
    print(('OK  ' if c else 'FALLO ') + m); bad += 0 if c else 1
URL = 'file://' + os.path.abspath('index.html')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1000, 'height': 600}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); ev = pg.evaluate
    pg.goto(URL); pg.wait_for_timeout(400); ev('LIGA._reset()')
    # niveles por división
    r = ev('''()=>{const L=[0,3].map(d=>{const P=[...Array(40)].map(()=>LIGA.gen(d));return {mn:Math.min(...P.map(q=>q.lvl)),mx:Math.max(...P.map(q=>q.lvl)),ovr:P.reduce((a,q)=>a+LIGA.ovr(q),0)/P.length}});
      const p=LIGA.gen(0);p.lvl=40;const hi=LIGA.profOf(p);p.lvl=2;const lo=LIGA.profOf(p);return {L,iq:[lo.iq,hi.iq],err:[lo.errK,hi.errK],re:[lo.reactAdd,hi.reactAdd]}}''')
    print(r)
    chk(r['L'][0]['mn'] >= 1 and r['L'][0]['mx'] <= 10 and r['L'][1]['mn'] >= 35 and r['L'][1]['mx'] <= 50, 'bots de nivel 1–10 en Bronce y 35–50 en Élite')
    chk(r['L'][1]['ovr'] > r['L'][0]['ovr'] + 6, 'los de Élite son mucho mejores (media %.1f frente a %.1f)' % (r['L'][1]['ovr'], r['L'][0]['ovr']))
    chk(r['iq'][1] > r['iq'][0] and r['err'][1] < r['err'][0] and r['re'][1] < r['re'][0], 'a más nivel, más criterio, mejor puntería y reacción con los mismos atributos')
    # tu nivel: clase propia (nivel 2) y plan con flanco y mirador (nivel 6)
    pg.goto(URL + '?liga=1'); pg.wait_for_timeout(700)
    ev('''()=>{const s=LIGA._state();s.me.lvl=6;s.me.cls='tirador';s.plan[s.lineup[0]]='mirador';s.plan[s.lineup[1]]='flanco';localStorage.setItem('kk_liga_v1',JSON.stringify(s))}''')
    pg.goto(URL + '?liga=1'); pg.wait_for_timeout(700)
    t = ev("document.getElementById('liga').textContent")
    chk('Tu clase: Tirador' in t and 'Desbloqueado' in t, 'nivel 6: elegir tu clase y opciones de plan desbloqueadas')
    with pg.expect_navigation(): ev('''()=>[...document.querySelectorAll('#liga button')].find(x=>/^JUGAR/.test(x.textContent)).click()''')
    pg.wait_for_timeout(600); ev('begin()'); pg.wait_for_timeout(400)
    r = ev('''()=>{menuOpen=true;const I=MAPA.built.info;return {half:[WORLD.x,WORLD.z],perch:I.perches.length,flank:I.flanks.length,st:MX.stations?MX.stations.list.length:0,cls:MX.pl.cls,hp:MX.pl.hp}}''')
    print(r)
    chk(abs(r['half'][0] - 74.4) < .1 and abs(r['half'][1] - 44.4) < .1 and r['perch'] == 4 and r['flank'] == 4, 'mapa de 150 × 90 m con 2 miradores y 2 rutas de flanqueo por equipo')
    chk(r['st'] == 0, 'sin puestos de curación en el mapa de dominio')
    chk(r['cls'] == 'fra' and r['hp'] == 100, 'juegas con tu clase (tirador) y la misma vida que todos')
    # sin objetos que recoger: al morir no se suelta nada y no hay nada que registrar
    r = ev('''()=>{const n0=OBJ.pickups.length;const v=MX.M.ents.find(e=>e.team===1&&e.bot);MX.hit(v,999,MX.pl,1,0,WP[1]);for(let i=0;i<30;i++)update(1/60);return {n0,n1:OBJ.pickups.length}}''')
    chk(r['n1'] == r['n0'], 'al morir no se suelta mochila ni botín (%s)' % r)
    # IA: 40 s de partida
    r = ev('''()=>{MX.pl.inv=1e9;P.pos.set(-70,0,40);MX.pl.p.set(-70,0,40);const E=MX.M.ents,S=MX.SQ.list;const sn=E.find(e=>e.team===0&&e.ligaTask==='mirador'),fl=E.find(e=>e.team===0&&e.ligaTask==='flanco');
      for(const o of MX.SQ.objs)o.owner=o.code==='A'?0:1;let stage=0,flNear=1e9,trade=0,snMin=1e9;const PR=MAPA.built.info.perches.filter(q=>q.team===0);const F=MAPA.built.info.flanks.filter(f=>f.team===0);
      for(let i=0;i<60*40;i++){P.pos.set(-70,0,40);update(1/60);for(const s of S)if(s.mission&&s.mission.name==='reunión')stage++;for(const f of F)for(const q of f.path)flNear=Math.min(flNear,Math.hypot(q[0]-fl.p.x,q[1]-fl.p.z));for(const q of PR)snMin=Math.min(snMin,Math.hypot(q.x-sn.p.x,q.z-sn.p.z))}
      const pr=MAPA.built.info.perches.filter(q=>q.team===0),dSn=Math.min(...pr.map(q=>Math.hypot(q.x-sn.p.x,q.z-sn.p.z)));
      return {dSn:snMin,flNear,stage,snDead:sn.dead,score:MX.SQ.score.slice(0,2),kd:E.map(e=>e.kills+'/'+e.deaths).join(' ')}}''')
    print(r)
    chk(r['dSn'] < 4 or r['snDead'], 'el tirador llega a su mirador (a %.1f m)' % r['dSn'])
    chk(r['flNear'] < 4, 'el flanqueador va por la ruta lateral (pasa a %.1f m de ella)' % r['flNear'])
    st = ev('''()=>{const s=MX.SQ.list.find(q=>q.team===1&&!q.playerLead&&q.members.length>=2);s.leader=s.members[0];s.members.forEach((m,i)=>{m.dead=false;m.dwn=false;m.vis=false;m.p.set(64,0,-4+i*2)});s.retreatT=0;s.stage=null;s.ligaTask='A';
      for(const o of MX.SQ.objs)o.owner=o.code==='C'?1:0;for(const k of MX.SQ.seen)k.clear();MX.SQ.ligaAssign(s);const a=s.mission.name;s.members.forEach((m,i)=>m.p.set(s.stage.x+i,0,s.stage.z));MX.SQ.ligaAssign(s);return [a,s.mission.name]}''')
    print(st)
    chk(st[0] == 'reunión' and st[1] != 'reunión', 'antes de atacar se reúnen a cubierto y, ya juntos, atacan el punto %s' % st)
    # repliegue en inferioridad y cobrarse la baja
    r = ev('''()=>{const S=MX.SQ;const s=S.list.find(q=>q.team===1&&q.members.filter(e=>!e.dead).length>=2);const L=s.leader||s.members[0];const foes=MX.M.ents.filter(e=>e.team===0&&e.bot).slice(0,4);
      s.leader=s.members[0];s.members.forEach((m,i)=>{if(i>=2){m.dead=true;return}m.dead=false;m.dwn=false;m.p.set(30+i,0,-30);m.vis=true;m.tgt=foes[i%foes.length]});foes.forEach((f,i)=>{f.dead=false;f.dwn=false;f.p.set(20+i*2,0,-28)});s.retreatT=0;s.cmd=0;if(MX.SQ.seen&&MX.SQ.seen[1])for(const f of foes)MX.SQ.seen[1].set(f,MX.M.t);
      MX.SQ.ligaAssign(s);const ret=s.retreatT>MX.M.t&&s.mission.name==='repliegue';
      const s2=S.list.find(q=>q.team===1&&!q.playerLead&&q.members.length>=2);const v=s2.members[0],k=MX.M.ents.find(e=>e.team===0&&e.bot);s2.contact=null;v.lastAtt=k;v.lastAttT=MX.M.t;MX.SQ.onDeath(v);
      return {ret,trade:!!(s2.contact&&s2.contact.foe===k)}}''')
    print(r)
    chk(r['ret'], 'en clara inferioridad, la escuadra se repliega hacia lo suyo')
    chk(r['trade'], 'al caer un compañero, la escuadra va a cobrarse la baja (contacto en quien lo tumbó)')
    # asomarse y cubrirse tras cobertura
    r = ev('''()=>{const e=MX.M.ents.find(q=>q.team===1&&q.bot&&!q.dead);const c=props.find(p=>!p.dead&&p.h>=.7&&p.h<1.3&&!p.type.startsWith('wallLow')&&p.type!=='car');
      e.p.set(c.x+c.hx+.4,0,c.z);e.cover=c;e.st='fight';const f=MX.M.ents.find(q=>q.team===0&&q.bot);f.dead=false;f.p.set(c.x+c.hx+9,0,c.z);e.tgt=f;e.vis=true;e.canShoot=true;e.dT=9;e.ideal=12;e.maxEng=20;
      let sw=0,last=null;for(let i=0;i<60*6;i++){e.cover=c;e.st='fight';e.tgt=f;e.vis=true;e.canShoot=true;f.p.set(c.x+c.hx+9,0,c.z);MX.moveBotDbg?0:0;update(1/60);if(e.hide!==last){sw++;last=e.hide}}return {sw}}''')
    print(r)
    chk(r['sw'] >= 3, 'tras una cobertura se asoma y vuelve a cubrirse (%d cambios en 6 s)' % r['sw'])
    # bajas y muertes totales del equipo en la liga
    r = ev('''()=>{MX.SQ.score[0]=199;MX.SQ.objs[0].owner=0;for(let i=0;i<60*6&&!MX.M.over;i++)update(1/60);const s=LIGA.load(),T=s.table[0],E=MX.M.ents;
      return {k:T.k,d:T.d,ek:E.filter(e=>e.team===0).reduce((a,e)=>a+e.kills,0),ed:E.filter(e=>e.team===0).reduce((a,e)=>a+e.deaths,0),others:Object.values(s.table).filter(t=>t.pj>0&&t.k>0).length,xp:s.me.lastXp,end:document.getElementById('ligaEnd').textContent}}''')
    print(r)
    chk(r['k'] == r['ek'] and r['d'] == r['ed'], 'la liga suma las bajas (%d) y muertes (%d) totales del equipo' % (r['k'], r['d']))
    chk(r['others'] >= 6, 'también en los partidos simulados de los demás clubes')
    chk(r['xp'] and 'Equipo:' in r['end'] and 'XP' in r['end'], 'pantalla final con totales del equipo y tu experiencia')
    chk(not errs, 'sin errores JS ' + str(errs[:2]))
sys.exit(1 if bad else 0)
