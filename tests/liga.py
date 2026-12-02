"""Liga 5 vs 5 (modo oficial, sin conexión): mapa nuevo de dominio (M3, 110 × 70 m, simétrico) con A, B y C; 5 contra 5 sin zombis; meta 200, sin empates.
Pantalla de la liga (?liga=1): tu club (tú + 7 bots con rol, atributos y rasgo), titulares y plan (A/B/C/conmigo), clasificación, calendario de 14 jornadas,
mercado con tope salarial. Jugar una jornada: tus titulares salen con su ficha y su plan, el rival con su estilo; al ganar: 3 puntos, el resto de partidos
de la jornada se simulan, experiencia y estadísticas; al acabar la temporada, ascenso de división."""
import os, sys
from playwright.sync_api import sync_playwright
bad = 0
def chk(c, m):
    global bad
    print(('OK  ' if c else 'FALLO ') + m); bad += 0 if c else 1
URL = 'file://' + os.path.abspath('index.html')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = b.new_context(viewport={'width': 1000, 'height': 600}); pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); ev = pg.evaluate
    pg.goto(URL); pg.wait_for_timeout(500); ev('LIGA._reset()')
    # 1. pantalla de la liga
    pg.goto(URL + '?liga=1'); pg.wait_for_timeout(800)
    r = ev('''()=>{const s=LIGA._state();return {vis:getComputedStyle(document.getElementById('liga')).display!=='none',roster:s.roster.length,line:s.lineup.length,clubs:s.clubs.length,rounds:s.fix.length,
      roles:[...new Set(s.roster.map(q=>q.role))].length,attrs:Object.keys(s.roster[0].at).length,txt:document.getElementById('liga').textContent.slice(0,120),market:s.market.length,started:started}}''')
    print(r)
    chk(r['vis'] and r['started'], 'la pantalla de la liga se abre (sin arrancar el polígono por detrás)')
    chk(r['roster'] == 7 and r['line'] == 4 and r['roles'] >= 6 and r['attrs'] == 6, 'plantilla de 7 bots (los 6 roles = clases del juego, 6 atributos) y 4 titulares + tú')
    chk(r['clubs'] == 8 and r['rounds'] == 14, '8 clubes, 14 jornadas (ida y vuelta)')
    # 2. mercado: fichar y vender (presupuesto y tope)
    r = ev('''()=>{const s=LIGA._state(),b0=s.budget;s.budget=9999;const sold=s.roster.find(q=>!s.lineup.includes(q.id));[...document.querySelectorAll('#liga button')].find(x=>/Mercado/.test(x.textContent)).click();
      [...document.querySelectorAll('#liga button')].find(x=>/^Vender/.test(x.textContent)).click();const n1=LIGA._state().roster.length;
      [...document.querySelectorAll('#liga button')].find(x=>x.textContent==='Fichar').click();return {n1,n2:LIGA._state().roster.length}}''')
    chk(r['n1'] == 6 and r['n2'] == 7, 'mercado: vender (6) y fichar (7) %s' % r)
    # 3. plan: el primer titular va a A
    ev('''()=>{const s=LIGA._state();[...document.querySelectorAll('#liga button')].find(x=>x.textContent==='Plan').click();s.plan[s.lineup[0]]='A';s.plan[s.lineup[1]]='C'}''')
    plan = ev('()=>{const s=LIGA._state();return [s.lineup[0],s.lineup[1]]}')
    # 4. jugar la jornada
    with pg.expect_navigation(): ev('''()=>[...document.querySelectorAll('#liga button')].find(x=>/^JUGAR/.test(x.textContent)).click()''')
    pg.wait_for_timeout(800); chk('mapa=7' in pg.url, 'JUGAR abre el partido (mapa de dominio)')
    ev('begin()'); pg.wait_for_timeout(300)
    r = ev('''([a,c])=>{menuOpen=true;const E=MX.M.ents;return {n:[E.filter(e=>e.team===0).length,E.filter(e=>e.team===1).length],objs:MX.SQ.objs.map(o=>o.code).join(''),half:[WORLD.x,WORLD.z],
      prof:E.filter(e=>e.prof).length,taskA:E.find(e=>e.ligaP===a).ligaTask,taskC:E.find(e=>e.ligaP===c).ligaTask,names:MX.ligaNames,zom:MX.zom.list.length,meta:MX.SQ.meta,
      weap:E.filter(e=>e.prof).every(e=>e.w.sid==={asalto:'E2',fusilero:'F1',medico:'S1',apoyo:'H1',flanqueador:'S2',tirador:'F2'}[e.prof.role]&&e.cls==={asalto:'asa',fusilero:'fus',medico:'med',apoyo:'apo',flanqueador:'fla',tirador:'fra'}[e.prof.role])}}''', plan)
    print(r)
    chk(r['n'] == [5, 5] and r['objs'] == 'ABC' and r['zom'] == 0 and r['meta'] == 200, '5 contra 5, puntos A B C, sin zombis, meta 200')
    chk(abs(r['half'][0] - 54.4) < .1 and abs(r['half'][1] - 34.4) < .1, 'mapa de 110 × 70 m')
    chk(r['prof'] == 9 and r['weap'], 'los 9 bots salen con su ficha, la clase y el arma de su rol')
    chk(r['taskA'] == 'A' and r['taskC'] == 'C', 'tus bots siguen el plan (A y C)')
    # 5. ganar y cerrar el partido
    r = ev('''()=>{MX.pl.inv=1e9;const e=MX.M.ents.find(q=>q.team===0&&q.bot);e.kills=3;e.caps=1;MX.SQ.score[0]=199;MX.SQ.score[1]=120;MX.SQ.objs[0].owner=0;for(let i=0;i<60*6&&!MX.M.over;i++)update(1/60);
      const s=LIGA.load();const me=s.table[0];return {over:MX.M.over,end:!!document.getElementById('ligaEnd'),txt:document.getElementById('ligaEnd')?document.getElementById('ligaEnd').textContent.slice(0,40):'',
        round:s.round,pts:me.pts,res:s.results.length,xp:s.roster.reduce((a,q)=>a+q.xp+(q.lvl-1)*100,0),pj:s.me.st.pj,pend:s.pending}}''')
    print(r)
    chk(r['over'] and r['end'] and 'VICTORIA' in r['txt'], 'al llegar a la meta: VICTORIA y pantalla de resultado')
    chk(r['round'] == 1 and r['pts'] == 3 and r['res'] == 4 and r['pend'] is None, 'jornada 1 cerrada: 3 puntos, los otros 3 partidos simulados')
    chk(r['xp'] > 0 and r['pj'] == 1, 'tus bots ganan experiencia y se guardan las estadísticas')
    # 6. fin de temporada con ascenso
    r = ev('''()=>{const s=LIGA.load();s.table[0].pts=99;s.round=s.fix.length-1;s.pending={opp:s.fix[s.round].find(m=>m[0]===0||m[1]===0).filter(x=>x!==0)[0],lineup:s.lineup,plan:s.plan};localStorage.setItem('kk_liga_v1',JSON.stringify(s));
      MX.M.over=false;MX.SQ.winner=-1;MX.SQ.score[0]=199;MX.SQ.objs[0].owner=0;for(let i=0;i<60*6&&!MX.M.over;i++)update(1/60);const t=LIGA.load();return {season:t.season,div:t.div,round:t.round,hist:t.hist.length,msg:t.seasonMsg}}''')
    print(r)
    chk(r['season'] == 2 and r['div'] == 1 and r['round'] == 0 and r['hist'] == 1, 'fin de temporada: ascenso a Plata y temporada nueva (%s)' % r['msg'])
    chk(not errs, 'sin errores JS ' + str(errs[:2]))
sys.exit(1 if bad else 0)
