"use strict";
/* ===================== LIGA 5 vs 5 (modo oficial, sin conexión) =====================
   Tu club: plantilla de 8 (tú + 7 bots), juegan 5. Cada bot tiene ficha: rol (asalto, tirador, apoyo, ingeniero, explorador), 6 atributos de 1 a 20
   (puntería, reacción, temple, movilidad, liderazgo, equipo), a veces un rasgo, forma, nivel y experiencia. Los atributos cambian de verdad cómo juega
   (partida.js: dispersión, tiempo de reacción, efecto de la supresión, velocidad, reanimación; escuadras.js: liderazgo).
   Liga de 8 clubes a ida y vuelta (14 jornadas), 3 puntos por victoria, sin empates (gana quien llega primero a la meta del dominio). Cuatro divisiones
   (Bronce, Plata, Oro, Élite): suben los 2 primeros y bajan los 2 últimos. Mercado entre jornadas con presupuesto y tope salarial por división.
   Tras cada partido: experiencia (sube de nivel y mejora atributos), forma, cansancio y lesiones. Todo se guarda en este dispositivo. */
(function () {
  const KEY = 'kk_liga_v1';
  /* roles = las clases del juego (clases.js): misma arma y mismo comportamiento de clase */
  const ROLES = { asalto: { n: 'Asalto', w: 'E2', c: 'asa', b: { rea: 1, mov: 1 } }, fusilero: { n: 'Fusilero', w: 'F1', c: 'fus', b: { pun: 1, tem: 1 } }, medico: { n: 'Médico', w: 'S1', c: 'med', b: { equ: 3 } },
    apoyo: { n: 'Apoyo', w: 'H1', c: 'apo', b: { tem: 2, equ: 1 } }, flanqueador: { n: 'Flanqueador', w: 'S2', c: 'fla', b: { mov: 3, rea: 1 } }, tirador: { n: 'Tirador', w: 'F2', c: 'fra', b: { pun: 3, mov: -1 } } };
  const OLD_ROLE = { ingeniero: 'medico', explorador: 'flanqueador' };            // partidas guardadas con los roles antiguos
  const RK = Object.keys(ROLES);
  const ATTR = [['pun', 'Puntería'], ['rea', 'Reacción'], ['tem', 'Temple'], ['mov', 'Movilidad'], ['lid', 'Liderazgo'], ['equ', 'Equipo']];
  const TRAITS = { sereno: 'Sereno bajo fuego', impulsivo: 'Impulsivo', halcon: 'Ojo de halcón', veloz: 'Veloz', lider: 'Líder nato', sanitario: 'Sanitario' };
  const DIVS = [{ n: 'Bronce', lv: [1, 10], cap: 260 }, { n: 'Plata', lv: [10, 20], cap: 360 }, { n: 'Oro', lv: [20, 35], cap: 480 }, { n: 'Élite', lv: [35, 50], cap: 620 }];   // niveles de los bots en cada división
  const xpNeed = l => 80 + l * 20, MAXL = 50;
  const STYLES = { agresivo: { n: 'Agresivo', plan: ['B', 'B', 'C', 'C', 'A'], def: false }, defensivo: { n: 'Defensivo', plan: ['C', 'C', 'B', 'B', 'C'], def: true },
    flanqueo: { n: 'Flanqueo', plan: ['A', 'A', 'C', 'B', 'A'], def: false }, equilibrado: { n: 'Equilibrado', plan: ['C', 'B', 'B', 'A', 'C'], def: false } };
  const NOM = ['Álex', 'Bruno', 'Carla', 'Dani', 'Elena', 'Fran', 'Gael', 'Hugo', 'Irene', 'Javi', 'Lara', 'Leo', 'Marta', 'Nico', 'Olga', 'Pablo', 'Rosa', 'Sergio', 'Teo', 'Vera', 'Íker', 'Noa', 'Raúl', 'Sara', 'Unai', 'Zoe', 'Mario', 'Lucía', 'Iván', 'Nerea'];
  const APE = ['Ortega', 'Vidal', 'Romero', 'Navarro', 'Gil', 'Serrano', 'Molina', 'Castro', 'Rubio', 'Marín', 'Iglesias', 'Medina', 'Cano', 'Prieto', 'Lozano', 'Cortés', 'Garrido', 'Vega', 'Fuentes', 'León', 'Herrera', 'Peña', 'Soler', 'Rey'];
  const CLUBS = ['Lobos del Norte', 'Halcones Grises', 'Brigada Ámbar', 'Cuervos de Hierro', 'Tormenta Roja', 'Escorpiones', 'Vanguardia', 'Centinelas', 'Linces Negros', 'Martillo Azul', 'Coyotes', 'Guardia Vieja'];
  const rnd = Math.random, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)], cl = (v, a, b) => Math.max(a, Math.min(b, v));
  let UID = 1;
  const ovr = p => { const a = p.at; return Math.round((a.pun * 1.3 + a.rea * 1.2 + a.tem + a.mov * .8 + a.lid * .6 + a.equ * .7) / 5.6 * 10) / 10; };
  function gen(div, role, plus) {
    const lv = DIVS[div].lv, lvl = cl(ri(lv[0], lv[1]) + Math.round((plus || 0) * 2), 1, MAXL), base = 4 + lvl * .3, r = role || pick(RK), at = {};
    for (const [k] of ATTR) at[k] = cl(Math.round(base + (rnd() - .5) * 5 + (ROLES[r].b[k] || 0)), 1, 20);
    const p = { id: 'p' + (UID++) + '_' + Math.floor(rnd() * 1e6), name: pick(NOM) + ' ' + pick(APE), role: r, at, tr: rnd() < .35 ? pick(Object.keys(TRAITS)) : null, lvl, xp: 0, form: 1, inj: 0, age: ri(19, 34), st: { pj: 0, k: 0, d: 0, cap: 0, rev: 0 } };
    p.wage = wageOf(p); return p;
  }
  const wageOf = p => Math.max(8, Math.round(Math.pow(ovr(p), 2) * .34));
  const valueOf = p => Math.round(wageOf(p) * 9 * (p.age > 30 ? .8 : 1));
  /* ficha → efectos en el juego */
  function profOf(p) {
    const a = Object.assign({}, p.at); if (p.tr === 'lider') a.lid = Math.min(20, a.lid + 4);
    const f = p.form || 1, iq = cl((p.lvl || 1) / MAXL + (p.tr === 'lider' ? .05 : 0), .02, 1);   // iq: criterio táctico (asomarse, retirarse, granadas, esperar al grupo)
    return { role: p.role, at: a, tr: p.tr, iq, lvl: p.lvl || 1,
      errK: (1.45 - a.pun * .045) * (p.tr === 'halcon' ? .88 : 1) * (p.tr === 'impulsivo' ? 1.08 : 1) * (1.1 - (f - .9) * .5) * (1.12 - iq * .25),
      reactAdd: (10 - a.rea) * .035 - (p.tr === 'impulsivo' ? .12 : 0) + (1 - iq) * .15, suppK: (1.5 - a.tem * .05) * (p.tr === 'sereno' ? .6 : 1),
      spdK: (.93 + a.mov * .007) * (p.tr === 'veloz' ? 1.04 : 1), revK: (.8 + a.equ * .02) * (p.tr === 'sanitario' ? 1.3 : 1) };
  }
  MX.roleWeapon = e => { const s = ROLES[e.prof.role] ? ROLES[e.prof.role].w : 'F1', i = WP.findIndex(w => w.sid === s); return i >= 0 ? i : 0; };
  /* ---------- guardado ---------- */
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) { UID = s.uid || UID; const fix = p => { if (OLD_ROLE[p.role]) p.role = OLD_ROLE[p.role]; }; (s.roster || []).forEach(fix); (s.market || []).forEach(fix); (s.clubs || []).forEach(c => (c.roster || []).forEach(fix)); return s; } } catch (e) { } return null; };
  const save = s => { s.uid = UID; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } };
  /* ---------- temporada ---------- */
  function fixtures(n) {                                                             // ida y vuelta, método del círculo
    const ids = [...Array(n).keys()], R = [];
    for (let r = 0; r < n - 1; r++) { const m = []; for (let i = 0; i < n / 2; i++) { const a = ids[i], b = ids[n - 1 - i]; m.push(r % 2 ? [b, a] : [a, b]); } R.push(m); ids.splice(1, 0, ids.pop()); }
    return R.concat(R.map(m => m.map(([a, b]) => [b, a])));
  }
  function newSeason(s, keepClubs) {
    const used = new Set([s.club.name]); const names = CLUBS.filter(n => !used.has(n)).sort(() => rnd() - .5);
    s.clubs = [{ id: 0, name: s.club.name, style: 'tú' }];
    for (let i = 1; i < 8; i++) { const str = (rnd() - .5) * 3, style = pick(Object.keys(STYLES)), roster = RK.map(r => gen(s.div, r, str)).concat([gen(s.div, null, str)]); s.clubs.push({ id: i, name: names[i - 1], style, roster }); }
    s.fix = fixtures(8); s.round = 0; s.table = {}; for (const c of s.clubs) s.table[c.id] = { pj: 0, g: 0, p: 0, pts: 0, pf: 0, pc: 0, k: 0, d: 0 }; s.results = [];
    refreshMarket(s);
  }
  function refreshMarket(s) { s.market = [...Array(6)].map(() => gen(s.div, null, (rnd() - .3) * 3)); }
  function newGame(name) {
    const s = { v: 1, season: 1, div: 0, budget: 150, club: { name: name || 'Tu club' }, roster: [], plan: {}, lineup: [], me: { lvl: 1, xp: 0, cls: 'fusilero', st: { pj: 0, k: 0, d: 0, cap: 0, rev: 0 } }, hist: [] };
    for (const r of RK) s.roster.push(gen(0, r)); s.roster.push(gen(0, null));   // uno de cada rol (6) y uno más
    s.lineup = s.roster.slice().sort((a, b) => ovr(b) - ovr(a)).slice(0, 4).map(p => p.id); s.lineup.forEach((id, i) => { s.plan[id] = ['A', 'B', 'conmigo', 'conmigo'][i]; });   // plan por defecto: uno a A, otro a B y dos contigo
    newSeason(s); save(s); return s;
  }
  /* tu nivel (1–50): sólo desbloquea opciones, nunca más vida ni más daño (justo para el futuro online) */
  const UNLOCK = [[2, 'Elegir tu clase'], [4, '8.ª plaza en la plantilla'], [6, 'Plan: ruta de flanqueo y mirador de tirador'], [8, 'Color del club'], [12, 'Líder inspirador: si juegas bien, tus titulares ganan forma']];
  const meFix = s => { const m = s.me; if (m.lvl === undefined) { m.lvl = 1; m.xp = 0; m.cls = 'fusilero'; } };
  const maxBots = s => 7 + (s.me.lvl >= 4 ? 1 : 0);
  const COLORS = ['#e8eef8', '#4aa3ff', '#6dff9a', '#ffd24a', '#ff9440', '#ff6a8a', '#c08aff'];
  const strengthOf = roster => { const t = roster.filter(p => !p.inj).sort((a, b) => ovr(b) - ovr(a)).slice(0, 5); return t.reduce((a, p) => a + ovr(p), 0) / Math.max(1, t.length); };
  function simMatch(s, a, b) {                                                        // partido entre dos clubes de la IA
    const sa = strengthOf(s.clubs[a].roster), sb = strengthOf(s.clubs[b].roster), pa = 1 / (1 + Math.exp(-(sa - sb) * .45)), wa = rnd() < pa, lose = ri(70, 192);
    const kw = ri(16, 32), kl = ri(8, kw);                                            // bajas del ganador y del perdedor (las muertes de uno son las bajas del otro)
    record(s, a, b, wa ? 200 : lose, wa ? lose : 200, wa ? kw : kl, wa ? kl : kw);
  }
  function record(s, a, b, fa, fb, ka, kb) {
    const A = s.table[a], B = s.table[b]; A.pj++; B.pj++; A.pf += fa; A.pc += fb; B.pf += fb; B.pc += fa;
    A.k = (A.k || 0) + (ka || 0); A.d = (A.d || 0) + (kb || 0); B.k = (B.k || 0) + (kb || 0); B.d = (B.d || 0) + (ka || 0);   // bajas y muertes totales del equipo
    if (fa > fb) { A.g++; A.pts += 3; B.p++; } else { B.g++; B.pts += 3; A.p++; }
    s.results.push({ r: s.round, a, b, fa, fb, ka: ka || 0, kb: kb || 0 });
  }
  const standings = s => s.clubs.map(c => Object.assign({ id: c.id, name: c.name }, s.table[c.id])).sort((x, y) => y.pts - x.pts || (y.pf - y.pc) - (x.pf - x.pc) || y.pf - x.pf);
  /* ---------- partido real: preparar y cerrar ---------- */
  const myMatch = s => { const m = s.fix[s.round] && s.fix[s.round].find(([a, b]) => a === 0 || b === 0); return m ? (m[0] === 0 ? m[1] : m[0]) : null; };
  const aiLineup = c => c.roster.filter(p => !p.inj).sort((a, b) => ovr(b) - ovr(a)).slice(0, 5);
  const short = n => { const [a, b] = n.split(' '); return (a.slice(0, 1) + '. ' + (b || '')).slice(0, 10); };
  MX.ligaSetup = ents => {
    const s = load(), pend = s && s.pending, blue = ents.filter(e => e.team === 0 && !e.isPlayer), red = ents.filter(e => e.team === 1);
    let mine, theirs, style = 'equilibrado', names = ['Azul', 'Rojo'], plan = {};
    if (pend) { const c = s.clubs[pend.opp]; mine = pend.lineup.map(id => s.roster.find(p => p.id === id)).filter(Boolean); theirs = aiLineup(c); style = c.style; names = [s.club.name, c.name]; plan = pend.plan || {}; }
    if (!mine || mine.length < 4) mine = [0, 1, 2, 3].map(() => gen(1)); if (!theirs || theirs.length < 5) theirs = [0, 1, 2, 3, 4].map(() => gen(1));
    const st = STYLES[style] || STYLES.equilibrado;
    blue.forEach((e, i) => { const p = mine[i % mine.length]; e.prof = profOf(p); e.ligaP = p.id; e.id = short(p.name); e.ligaTask = plan[p.id] || (pend ? 'conmigo' : ['A', 'B', 'conmigo', 'conmigo'][i % 4]); });
    red.forEach((e, i) => { const p = theirs[i % theirs.length]; e.prof = profOf(p); e.ligaP = p.id; e.id = short(p.name); e.ligaTask = st.plan[i % 5]; e.ligaStyle = st.def ? 'def' : ''; });
    if (MX.SQ && MX.SQ.TN) { MX.SQ.TN[0] = names[0]; MX.SQ.TN[1] = names[1]; }
    MX.ligaNames = names; MX.ligaPend = !!pend;
    const pc = s && s.me && s.me.lvl >= 2 ? s.me.cls : null; if (pc && pc !== 'fusilero') setTimeout(() => { if (MX.setPlayerClass) MX.setPlayerClass(ROLES[pc].c); }, 60);   // tu clase (desbloqueo del nivel 2)
  };
  MX.ligaEnd = w => {
    const s = load(), pend = s && s.pending, ents = MX.M.ents, mineWin = w === 0, sc = MX.SQ.score;
    let rep = [];
    if (pend) {
      const opp = pend.opp, home = s.fix[s.round].find(([a, b]) => a === 0 || b === 0), fa = home[0] === 0 ? sc[0] : sc[1], fb = home[0] === 0 ? sc[1] : sc[0];
      const kMine = ents.filter(e => e.team === 0).reduce((a, e) => a + e.kills, 0), kTheirs = ents.filter(e => e.team === 1).reduce((a, e) => a + e.kills, 0);
      record(s, home[0], home[1], home[0] === 0 ? sc[0] : sc[1], home[0] === 0 ? sc[1] : sc[0], home[0] === 0 ? kMine : kTheirs, home[0] === 0 ? kTheirs : kMine); void fa; void fb;
      for (const [a, b] of s.fix[s.round]) if (a !== 0 && b !== 0) simMatch(s, a, b);
      /* fichas: experiencia, forma, lesiones, estadísticas */
      const played = new Set();
      for (const e of ents) {
        if (e.isPlayer) { const m = s.me.st; m.pj++; m.k += e.kills; m.d += e.deaths; m.cap += e.caps || 0; m.rev += e.revs || 0; meFix(s);
          const xp = 30 + e.kills * 6 + (e.caps || 0) * 12 + (e.revs || 0) * 8 + (mineWin ? 25 : 0); s.me.xp += xp; const was = s.me.lvl; while (s.me.lvl < MAXL && s.me.xp >= xpNeed(s.me.lvl) * 1.5) { s.me.xp -= xpNeed(s.me.lvl) * 1.5; s.me.lvl++; }
          s.me.lastXp = xp; s.me.newUnl = UNLOCK.filter(u => u[0] > was && u[0] <= s.me.lvl).map(u => u[1]);
          if (s.me.lvl >= 12 && e.kills >= Math.max(3, e.deaths * 1.5)) s.me.inspire = true; continue; }
        if (e.team !== 0 || !e.ligaP) continue; const p = s.roster.find(q => q.id === e.ligaP); if (!p) continue; played.add(p.id);
        const xp = 20 + e.kills * 5 + (e.caps || 0) * 10 + (e.revs || 0) * 8 + (mineWin ? 15 : 0); p.xp += xp; p.st.pj++; p.st.k += e.kills; p.st.d += e.deaths; p.st.cap += e.caps || 0; p.st.rev += e.revs || 0;
        const ups = []; while (p.lvl < MAXL && p.xp >= xpNeed(p.lvl)) { p.xp -= xpNeed(p.lvl); p.lvl++; for (let k = 0; k < 1; k++) { const b = ROLES[p.role].b, keys = ATTR.map(a => a[0]), wts = keys.map(q => 1 + Math.max(0, b[q] || 0)); let r = rnd() * wts.reduce((x, y) => x + y, 0), i = 0; while (r > wts[i]) { r -= wts[i]; i++; } const q = keys[i]; if (p.at[q] < 20) { p.at[q]++; ups.push(q); } } }
        p.form = cl(p.form + (mineWin ? .05 : -.05) - .03, .8, 1.15);
        let inj = 0; if (e.deaths >= 4 && rnd() < .25) { inj = ri(1, 2); p.inj = inj; }
        p.wage = wageOf(p); rep.push({ name: p.name, k: e.kills, d: e.deaths, cap: e.caps || 0, rev: e.revs || 0, xp, ups, inj, lvl: p.lvl });
      }
      if (s.me.inspire) { for (const p of s.roster) if (played.has(p.id)) p.form = cl(p.form + .03, .8, 1.15); s.me.inspire = false; }   // líder inspirador
      for (const p of s.roster) { if (!played.has(p.id)) p.form = cl(p.form + .04, .8, 1.15); if (p.inj > 0 && !played.has(p.id)) p.inj--; }
      for (const c of s.clubs.slice(1)) for (const p of c.roster) { if (p.inj > 0) p.inj--; else if (rnd() < .06) p.inj = ri(1, 2); if (rnd() < .3) { const q = pick(ATTR)[0]; if (p.at[q] < 20) p.at[q]++; } }
      s.budget += mineWin ? 60 : 25; s.last = { win: mineWin, opp, score: [sc[0], sc[1]], rep, round: s.round + 1 };
      s.round++; s.pending = null; refreshMarket(s);
      if (s.round >= s.fix.length) seasonEnd(s);
      save(s);
    }
    showEnd(w, s, rep);
  };
  function seasonEnd(s) {
    const tb = standings(s), pos = tb.findIndex(r => r.id === 0) + 1, prize = [180, 140, 110, 90, 70, 55, 40, 30][pos - 1];
    let move = 0; if (pos <= 2 && s.div < 3) move = 1; else if (pos >= 7 && s.div > 0) move = -1;
    s.hist.push({ season: s.season, div: DIVS[s.div].n, pos, pts: tb[pos - 1].pts, move });
    s.budget += prize; s.div += move; s.season++; s.seasonMsg = 'Temporada ' + (s.season - 1) + ' terminada: ' + pos + '.º en ' + DIVS[s.div - move].n + (move > 0 ? ' · ¡ASCENSO a ' + DIVS[s.div].n + '!' : move < 0 ? ' · descenso a ' + DIVS[s.div].n : '') + ' · premio ' + prize;
    for (const p of s.roster) { p.age++; p.form = 1; p.inj = 0; }
    newSeason(s);
  }
  /* ---------- interfaz (pantalla completa, con el mando: cruceta para moverse, ✕ para pulsar, ○ para volver; también táctil y ratón) ----------
     Identidad visual común (identidad.js): fondo azul noche con retícula, naranja de marca, escudos de club, insignias de división y fichas por clase. */
  const ROLEC = { asalto: '#ff5a48', fusilero: '#4aa3ff', medico: '#6dff9a', apoyo: '#ffd24a', flanqueador: '#c08aff', tirador: '#3fd0c9' };
  const DIVC = ['#c9834a', '#c0c8d4', '#ffcf4a', '#b07cff'];
  const css = document.createElement('style'); css.textContent = `
#liga{position:fixed;inset:0;z-index:10000;color:var(--k-ink);font:600 13px/1.35 var(--k-font);display:none;flex-direction:column;gap:8px;padding:calc(10px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));box-sizing:border-box}
#liga *{box-sizing:border-box}#liga button{font:inherit;color:var(--k-ink);cursor:pointer}#liga button:focus{outline:2px solid var(--k-gold);outline-offset:2px}
#liga .hd{display:flex;align-items:center;gap:14px;min-width:0}#liga .hd .nm{min-width:0;flex:1}
#liga .club{font:900 clamp(17px,2.6vw,24px)/1 var(--k-font);font-style:italic;letter-spacing:.03em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#liga .meta{display:flex;gap:6px 12px;flex-wrap:wrap;align-items:center;margin-top:5px;color:var(--k-mute);font-size:11.5px;letter-spacing:.04em;text-transform:uppercase}
#liga .meta b{color:var(--k-ink);font-variant-numeric:tabular-nums}
#liga .div{display:inline-flex;align-items:center;gap:5px;font:900 10.5px/1 var(--k-font);letter-spacing:.16em;padding:4px 9px 4px 7px;color:#111;transform:skewX(-12deg)}#liga .div>span{transform:skewX(12deg)}
#liga .lv{display:inline-flex;align-items:center;gap:8px;padding:3px 8px;background:#ffd24a14;border:1px solid #ffd24a44;min-width:150px}
#liga .lv .n{font:900 13px/1 var(--k-font);color:var(--k-gold);font-variant-numeric:tabular-nums}#liga .lv .t{display:block;font-size:9.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--k-gold)}
#liga .bar{display:block;height:4px;background:#ffffff14;position:relative;overflow:hidden;margin-top:3px}#liga .bar>i{position:absolute;inset:0 auto 0 0;background:var(--k-gold)}
#liga .row{display:flex;gap:8px;align-items:stretch;flex-wrap:wrap}
#liga .tabs{display:flex;gap:0;flex:1 1 0;min-width:0;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--k-line)}
#liga .tabs button{background:none;border:0;border-bottom:3px solid transparent;padding:8px 12px 6px;font:800 12px/1 var(--k-font);letter-spacing:.12em;text-transform:uppercase;color:var(--k-mute);white-space:nowrap}
#liga .tabs button.on{color:var(--k-ink);border-bottom-color:var(--k-acc)}#liga .tabs button:hover{color:var(--k-ink)}
#liga .ghost{background:none;border:1px solid var(--k-line);padding:6px 12px;font:800 11px/1 var(--k-font);letter-spacing:.12em;text-transform:uppercase;color:var(--k-mute)}
#liga .next{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,var(--k-panel2),#2a1d12);border:1px solid var(--k-line);border-left:4px solid var(--k-acc);padding:6px 6px 6px 10px}
#liga .next .vs{font:900 13px var(--k-font);color:var(--k-mute);font-style:italic}#liga .next .who{font:800 11px/1.25 var(--k-font);text-transform:uppercase;letter-spacing:.06em;max-width:170px}#liga .next .who small{display:block;color:var(--k-mute);font-weight:700;letter-spacing:.1em}
#liga button.go{background:var(--k-acc);color:#140b03;border:0;padding:10px 18px;font:900 15px/1 var(--k-font);letter-spacing:.12em;text-transform:uppercase;transform:skewX(-10deg);box-shadow:0 6px 20px #ff944055;white-space:nowrap}
#liga button.go:hover,#liga button.go:focus{background:var(--k-acc2)}
#liga .body{flex:1;overflow:auto;min-height:0;padding:2px 2px 10px}
#liga .sec{font:800 11px/1 var(--k-font);letter-spacing:.22em;text-transform:uppercase;color:var(--k-acc);margin:10px 0 7px;display:flex;align-items:center;gap:10px}#liga .sec:after{content:"";flex:1;height:1px;background:var(--k-line)}
#liga .sub{color:var(--k-mute);font-weight:600;font-size:12px}
#liga .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:8px}
#liga .pc{position:relative;background:linear-gradient(180deg,var(--k-panel2),var(--k-panel));border:1px solid var(--k-line);border-top:3px solid var(--rc);padding:9px 10px 8px;display:flex;flex-direction:column;gap:6px}
#liga .pc.on{box-shadow:inset 0 0 0 1px var(--k-ok)}#liga .pc.inj{opacity:.6}
#liga .pc .tp{display:flex;align-items:flex-start;gap:8px}#liga .pc .ov{font:900 26px/.9 var(--k-font);font-variant-numeric:tabular-nums}#liga .pc .ov small{display:block;font-size:9px;letter-spacing:.16em;color:var(--k-mute);margin-top:3px}
#liga .pc .pn{font:800 13px/1.15 var(--k-font);flex:1;min-width:0}#liga .pc .pn small{display:block;color:var(--rc);font-size:10px;letter-spacing:.14em;text-transform:uppercase;margin-top:3px}
#liga .badge{font:900 10px/1 var(--k-font);padding:4px 6px;background:#0007;border:1px solid var(--k-line);letter-spacing:.06em;white-space:nowrap}
#liga .ats{display:grid;grid-template-columns:repeat(3,1fr);gap:3px 8px}#liga .ats div{font-size:9.5px;letter-spacing:.08em;color:var(--k-mute);text-transform:uppercase}#liga .ats div b{float:right;color:var(--k-ink);font-variant-numeric:tabular-nums}
#liga .ats i{display:block;height:3px;background:#ffffff14;margin-top:2px}#liga .ats i>u{display:block;height:100%;text-decoration:none}
#liga .ft span{white-space:nowrap}#liga .ft{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;font-size:10.5px;color:var(--k-mute);letter-spacing:.03em}#liga .ft b{color:var(--k-ink)}
#liga .tr{font-size:10.5px;color:var(--k-gold);letter-spacing:.03em}
#liga .tg{border:1px solid var(--k-line);background:#0006;padding:6px 8px;font:800 11px/1 var(--k-font);letter-spacing:.14em;text-transform:uppercase;color:var(--k-mute)}
#liga .tg.on{background:var(--k-ok);color:#06140b;border-color:var(--k-ok)}#liga .tg.bad{color:var(--k-bad);border-color:#ff6a4a66}
#liga .me{background:linear-gradient(90deg,#ffd24a1c,var(--k-panel));border:1px solid var(--k-line);border-left:4px solid var(--k-gold);padding:10px 12px;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}
#liga .me .t{font:900 15px var(--k-font);text-transform:uppercase;letter-spacing:.04em}
#liga .opt{background:var(--k-panel2);border:1px solid var(--k-line);padding:6px 10px;font:800 11.5px/1 var(--k-font);letter-spacing:.06em;text-transform:uppercase;color:var(--k-ink)}
#liga .chips{display:flex;flex-wrap:wrap;gap:5px}#liga .chip{background:#0006;border:1px solid var(--k-line);padding:6px 10px;font:800 11px/1 var(--k-font);letter-spacing:.08em;text-transform:uppercase;color:var(--k-mute)}
#liga .chip.on{background:var(--k-acc);border-color:var(--k-acc);color:#140b03}
#liga .pl{display:grid;grid-template-columns:minmax(150px,220px) 1fr;gap:10px;align-items:center;background:var(--k-panel);border:1px solid var(--k-line);border-left:3px solid var(--rc);padding:8px 10px;margin-bottom:6px}
#liga table{border-collapse:collapse;width:100%;font-size:12px}#liga td,#liga th{padding:6px 8px;text-align:left;white-space:nowrap}
#liga th{color:var(--k-mute);font:800 10px var(--k-font);letter-spacing:.14em;text-transform:uppercase;border-bottom:1px solid var(--k-line)}
#liga tbody tr{background:var(--k-panel)}#liga tbody tr:nth-child(even){background:var(--k-panel2)}#liga td{border-bottom:1px solid #0b111c}
#liga .num{text-align:right;font-variant-numeric:tabular-nums}#liga tr.mine td{color:var(--k-gold)}#liga tr.up td:first-child{box-shadow:inset 3px 0 var(--k-ok)}#liga tr.dn td:first-child{box-shadow:inset 3px 0 var(--k-bad)}
#liga .cl{display:flex;align-items:center;gap:8px;font-weight:800;text-transform:uppercase;letter-spacing:.03em}
#liga .rd{background:var(--k-panel);border:1px solid var(--k-line);padding:8px 10px}#liga .rd.cur{border-color:var(--k-acc);box-shadow:inset 0 3px var(--k-acc)}#liga .rd.done{opacity:.75}
#liga .rd h4{margin:0 0 6px;font:800 10.5px var(--k-font);letter-spacing:.18em;text-transform:uppercase;color:var(--k-mute)}#liga .mt{display:flex;align-items:center;gap:6px;font-size:11.5px;padding:2px 0}
#liga .mt.mine{color:var(--k-gold);font-weight:800}#liga .mt .s{margin-left:auto;font-variant-numeric:tabular-nums;color:var(--k-ink)}
#liga .mk{display:flex;gap:6px;align-items:center;justify-content:space-between}#liga .buy{background:var(--k-acc);color:#140b03;border:0;padding:7px 14px;font:900 11px/1 var(--k-font);letter-spacing:.14em;text-transform:uppercase}
#liga .sell{background:none;border:1px solid #ff6a4a66;color:var(--k-bad);padding:6px 10px;font:800 11px/1 var(--k-font);letter-spacing:.08em;text-transform:uppercase}
#liga .stat{display:flex;gap:8px;flex-wrap:wrap}#liga .stat>div{background:var(--k-panel);border:1px solid var(--k-line);padding:8px 12px;min-width:96px}
#liga .stat b{display:block;font:900 20px/1 var(--k-font);font-variant-numeric:tabular-nums}#liga .stat span{font-size:9.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--k-mute)}
.k-note{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:10002;background:var(--k-panel2);border:1px solid var(--k-gold);border-left:4px solid var(--k-gold);padding:9px 14px;font:700 13px var(--k-font);color:var(--k-ink);box-shadow:0 10px 30px #000a}
#ligaEnd{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;font:600 13px/1.35 var(--k-font);color:var(--k-ink);padding:16px;background:#070a10e6}
#ligaEnd .card{position:relative;background:linear-gradient(180deg,var(--k-panel2),var(--k-panel));border:1px solid var(--k-line);border-top:4px solid var(--wc);padding:14px 22px 16px;max-width:min(680px,94vw);max-height:92vh;overflow:auto;text-align:center}
#ligaEnd .res{font:900 clamp(30px,6vw,46px)/1 var(--k-font);font-style:italic;letter-spacing:.06em;color:var(--wc)}#ligaEnd .sc{display:flex;align-items:center;justify-content:center;gap:14px;margin:10px 0 12px;font:900 15px var(--k-font);text-transform:uppercase}
#ligaEnd .sc .n{font-size:30px;font-variant-numeric:tabular-nums}#ligaEnd table{margin:0 auto;border-collapse:collapse;font-size:12px}#ligaEnd th{padding:4px 8px;color:var(--k-mute);font:800 10px var(--k-font);letter-spacing:.14em;text-transform:uppercase;border-bottom:1px solid var(--k-line)}
#ligaEnd td{padding:4px 8px;border-bottom:1px solid #ffffff0d;font-variant-numeric:tabular-nums}#ligaEnd .go{margin-top:14px;background:var(--k-acc);color:#140b03;border:0;padding:11px 26px;font:900 15px/1 var(--k-font);letter-spacing:.14em;text-transform:uppercase;transform:skewX(-10deg);cursor:pointer}
#start.k-menu .k-pre-wrap{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;width:100%;padding:calc(14px + env(safe-area-inset-top)) 20px calc(12px + env(safe-area-inset-bottom));text-align:center;color:var(--k-ink);font-family:var(--k-font)}
#start.k-menu .k-vs{display:flex;align-items:center;justify-content:center;gap:clamp(14px,4vw,48px)}#start.k-menu .k-side{display:flex;flex-direction:column;align-items:center;gap:6px;width:clamp(130px,26vw,260px)}
#start.k-menu .k-side b{font:900 clamp(14px,2.2vw,20px)/1.1 var(--k-font);text-transform:uppercase;letter-spacing:.03em;font-style:italic}#start.k-menu .k-side span{font:700 10.5px var(--k-font);letter-spacing:.16em;text-transform:uppercase;color:var(--k-mute)}
#start.k-menu .k-x{font:900 italic clamp(22px,4vw,40px) var(--k-font);color:var(--k-acc)}
#start.k-menu .k-ln{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}#start.k-menu .k-ln div{background:var(--k-panel);border:1px solid var(--k-line);border-top:3px solid var(--rc);padding:5px 9px;font:800 11px/1.25 var(--k-font);text-align:left}
#start.k-menu .k-ln small{display:block;color:var(--k-mute);font-size:9.5px;letter-spacing:.12em;text-transform:uppercase}
#start.k-menu .k-press{font:900 13px var(--k-font);letter-spacing:.3em;text-transform:uppercase;color:var(--k-ink);animation:kPulse 1.6s ease-in-out infinite}@keyframes kPulse{50%{opacity:.35}}
@media (max-height:520px){#liga{gap:5px;font-size:12px}#liga .meta{margin-top:3px;gap:3px 10px;font-size:10.5px}#liga .tabs button{padding:6px 9px 5px}#liga .grid{grid-template-columns:repeat(auto-fill,minmax(185px,1fr))}#liga .pc{padding:7px 8px 6px;gap:5px}#liga .pc .ov{font-size:22px}#liga td,#liga th{padding:4px 6px}#liga .next .who{max-width:120px}#liga button.go{padding:9px 14px;font-size:13px}
  #start.k-menu .k-pre-wrap{gap:8px}}`;
  document.head.appendChild(css);
  const UI = document.createElement('div'); UI.id = 'liga'; UI.className = 'k-bgfx'; document.body.appendChild(UI);
  let S = null, tab = 'plantilla', padStop = null;
  const h = (t, a, c) => { const e = document.createElement(t); if (a) for (const k in a) { if (k === 'on') { for (const ev in a.on) e.addEventListener(ev, a.on[ev]); } else if (k === 'cls') e.className = a[k]; else if (k === 'html') e.innerHTML = a[k]; else e.setAttribute(k, a[k]); } for (const x of c == null ? [] : [].concat(c)) if (x != null) e.append(x.nodeType ? x : String(x)); return e; };
  const btn = (txt, f, cls) => { const b = h('button', { cls }, txt); b.addEventListener('click', ev => { ev.stopPropagation(); f(); }); return b; };
  const wages = s => s.roster.reduce((a, p) => a + p.wage, 0);
  const KC = (n, c, st, sz) => window.KID ? h('span', { html: KID.crest(n, c, st, sz), style: 'display:inline-flex' }) : null;
  const clubColor = s => s.club.color && s.club.color !== COLORS[0] ? s.club.color : '#ff9440';
  const crestOf = (s, id, sz) => { const c = s.clubs[id]; return id === 0 ? KC(c.name, clubColor(s), 'tú', sz) : KC(c.name, null, c.style, sz); };
  const divBadge = d => h('span', { cls: 'div', style: 'background:' + DIVC[d] }, h('span', null, '◆ ' + DIVS[d].n.toUpperCase()));
  const atColor = v => v >= 15 ? '#6dff9a' : v >= 10 ? '#eef3fb' : '#ffb07a';
  function pcard(p, extra) {
    const c = h('div', { cls: 'pc' + (extra.on ? ' on' : '') + (p.inj ? ' inj' : ''), style: '--rc:' + ROLEC[p.role] });
    c.append(h('div', { cls: 'tp' }, [h('div', { cls: 'ov' }, [ovr(p).toFixed(1), h('small', null, 'MEDIA')]), h('div', { cls: 'pn' }, [p.name, h('small', null, ROLES[p.role].n)]), h('span', { cls: 'badge' }, 'NV ' + p.lvl)]));
    const ats = h('div', { cls: 'ats' }); for (const [k, n] of ATTR) { const v = p.at[k]; ats.append(h('div', null, [n.slice(0, 3), h('b', { style: 'color:' + atColor(v) }, v), h('i', null, h('u', { style: 'width:' + Math.min(100, v / 20 * 100) + '%;background:' + atColor(v) }))])); }
    c.append(ats); c.append(h('div', { cls: 'tr' }, p.tr ? '★ ' + TRAITS[p.tr] : ' '));
    c.append(h('div', { cls: 'ft' }, extra.foot)); if (extra.act) c.append(extra.act); return c;
  }
  function render() {
    const s = S; UI.replaceChildren();
    const opp = myMatch(s), oc = opp !== null ? s.clubs[opp] : null;
    meFix(s); const need = Math.round(xpNeed(s.me.lvl) * 1.5), T = s.table[0] || {};
    /* cabecera: escudo, club, división, temporada, dinero · tu nivel · próximo partido */
    const hd = h('div', { cls: 'hd' });
    hd.append(KC(s.club.name, clubColor(s), 'tú', 46), h('div', { cls: 'nm' }, [h('div', { cls: 'club' }, s.club.name), h('div', { cls: 'meta' }, [divBadge(s.div), h('span', null, ['Temporada ', h('b', null, s.season)]), h('span', null, ['Jornada ', h('b', null, Math.min(s.round + 1, s.fix.length) + '/' + s.fix.length)]),
      h('span', null, ['Presupuesto ', h('b', null, s.budget)]), h('span', null, ['Salarios ', h('b', { style: wages(s) > DIVS[s.div].cap * .9 ? 'color:#ff6a4a' : '' }, wages(s) + '/' + DIVS[s.div].cap)]),
      h('span', null, ['Equipo ', h('b', null, (T.g || 0) + 'V–' + (T.p || 0) + 'D'), ' · ', h('b', null, T.k || 0), ' bajas · ', h('b', null, T.d || 0), ' muertes' + ((T.d || 0) ? ' · relación ' + ((T.k || 0) / T.d).toFixed(2) : '')]),
      h('span', { cls: 'lv' }, [h('span', { cls: 'n' }, 'NV ' + s.me.lvl), h('span', { style: 'flex:1' }, [h('span', { cls: 't' }, 'Tu nivel · ' + s.me.xp + '/' + need + ' XP'), h('span', { cls: 'bar' }, h('i', { style: 'width:' + Math.min(100, s.me.xp / need * 100) + '%' }))])])])]));
    if (oc) hd.append(h('div', { cls: 'next' }, [crestOf(s, 0, 30), h('span', { cls: 'vs' }, 'VS'), crestOf(s, opp, 30), h('div', { cls: 'who' }, [h('small', null, 'Próximo rival'), oc.name, h('small', null, STYLES[oc.style].n)]), btn('JUGAR · jornada ' + (s.round + 1), play, 'go')]));
    UI.append(hd);
    if (s.seasonMsg) UI.append(h('div', { cls: 'me', style: 'border-left-color:var(--k-acc)' }, s.seasonMsg));
    const row = h('div', { cls: 'row' }), tabs = h('div', { cls: 'tabs' });
    for (const [k, n] of [['plantilla', 'Plantilla'], ['plan', 'Plan'], ['clasif', 'Clasificación'], ['calendario', 'Calendario'], ['mercado', 'Mercado'], ['historial', 'Historial']]) tabs.append(btn(n, () => { tab = k; render(); }, tab === k ? 'on' : ''));
    row.append(tabs);
    row.append(btn('Salir', () => { location.href = location.pathname; }, 'ghost'));
    UI.append(row); const body = h('div', { cls: 'body' }); UI.append(body);
    const sec = t => h('div', { cls: 'sec' }, t);
    if (tab === 'plantilla') {
      { const me = s.me, nx = UNLOCK.find(u => u[0] > me.lvl), card = h('div', { cls: 'me' });
        card.append(h('span', { cls: 't' }, '★ Tú · nivel ' + me.lvl), h('span', { cls: 'sub', style: 'flex:1;min-width:220px' }, 'Desbloqueado: ' + (UNLOCK.filter(u => u[0] <= me.lvl).map(u => u[1]).join(' · ') || 'nada todavía') + (nx ? ' — siguiente en el nivel ' + nx[0] + ': ' + nx[1] : '')));
        if (me.lvl >= 2) card.append(btn('Tu clase: ' + ROLES[me.cls || 'fusilero'].n, () => { me.cls = RK[(RK.indexOf(me.cls || 'fusilero') + 1) % RK.length]; save(s); render(); }, 'opt'));
        if (me.lvl >= 8) card.append(btn('Color del club', () => { s.club.color = COLORS[(COLORS.indexOf(s.club.color || COLORS[0]) + 1) % COLORS.length]; save(s); render(); }, 'opt'));
        card.append(h('span', { cls: 'sub' }, me.st.pj + ' PJ · ' + me.st.k + ' bajas · ' + me.st.cap + ' capturas'));
        body.append(card); }
      body.append(sec('Titulares ' + s.lineup.length + '/4 · plantilla ' + s.roster.length + '/' + maxBots(s)));
      const g = h('div', { cls: 'grid' });
      for (const p of s.roster.slice().sort((a, b) => (s.lineup.includes(b.id) - s.lineup.includes(a.id)) || ovr(b) - ovr(a))) {
        const on = s.lineup.includes(p.id);
        g.append(pcard(p, { on, foot: [h('span', null, ['Forma ', h('b', null, Math.round(p.form * 100) + '%')]), h('span', null, ['Sal. ', h('b', null, p.wage)]), h('span', null, [h('b', null, p.st.pj), ' PJ · ', h('b', null, p.st.k), ' B · ', h('b', null, p.st.cap), ' C'])],
          act: btn(on ? 'TITULAR' : p.inj ? 'LESIÓN ' + p.inj : 'banquillo', () => toggle(p), 'tg' + (on ? ' on' : p.inj ? ' bad' : '')) }));
      }
      body.append(g, h('div', { cls: 'sub', style: 'margin-top:8px' }, 'Pulsa TITULAR / banquillo para alinear. Juegan tú y 4 bots; los lesionados no pueden jugar.'));
    } else if (tab === 'plan') {
      body.append(sec('Plan inicial'), h('div', { cls: 'sub', style: 'margin-bottom:8px' }, 'A qué punto va cada titular al empezar. «Conmigo» te sigue y obedece tus órdenes con la cruceta.'));
      const NAME = { conmigo: 'Conmigo', A: 'Punto A', B: 'Punto B', C: 'Punto C', flanco: 'Flanqueo', mirador: 'Mirador' }, o = ['conmigo', 'A', 'B', 'C'].concat(s.me.lvl >= 6 ? ['flanco', 'mirador'] : []);
      for (const id of s.lineup) { const p = s.roster.find(q => q.id === id); if (!p) continue; const c = s.plan[id] || 'conmigo', chips = h('div', { cls: 'chips' });
        for (const k of o) chips.append(btn(NAME[k], () => { s.plan[id] = k; save(s); render(); }, 'chip' + (k === c ? ' on' : '')));
        body.append(h('div', { cls: 'pl', style: '--rc:' + ROLEC[p.role] }, [h('div', null, [h('b', null, p.name), h('div', { cls: 'sub', style: 'color:' + ROLEC[p.role] + ';font-size:10.5px;letter-spacing:.12em;text-transform:uppercase' }, ROLES[p.role].n + ' · nv ' + p.lvl)]), chips])); }
      if (s.me.lvl < 6) body.append(h('div', { cls: 'sub' }, 'Flanqueo y Mirador se desbloquean en tu nivel 6.'));
    } else if (tab === 'clasif') {
      body.append(sec('Clasificación · ' + DIVS[s.div].n));
      const t = h('table'), tb = h('tbody'); t.append(h('thead', null, h('tr', null, ['#', 'Club', 'PJ', 'G', 'P', 'Pts', 'Dif.', 'Bajas', 'Muertes'].map((x, j) => h('th', { cls: j > 1 ? 'num' : '' }, x)))));
      standings(s).forEach((r, i) => { const up = i < 2 && s.div < 3, dn = i >= 6 && s.div > 0;
        tb.append(h('tr', { cls: (r.id === 0 ? 'mine ' : '') + (up ? 'up' : dn ? 'dn' : '') }, [h('td', { cls: 'num' }, i + 1), h('td', null, h('span', { cls: 'cl' }, [crestOf(s, r.id, 20), r.name])), ...[r.pj, r.g, r.p].map(x => h('td', { cls: 'num' }, x)),
          h('td', { cls: 'num', style: 'font-weight:900' }, r.pts), h('td', { cls: 'num' }, (r.pf - r.pc > 0 ? '+' : '') + (r.pf - r.pc)), h('td', { cls: 'num' }, r.k || 0), h('td', { cls: 'num' }, r.d || 0)])); });
      t.append(tb); body.append(t, h('div', { cls: 'sub', style: 'margin-top:8px' }, [h('span', { style: 'color:var(--k-ok)' }, '▌'), ' ascenso (2 primeros) · ', h('span', { style: 'color:var(--k-bad)' }, '▌'), ' descenso (2 últimos) · victoria 3 puntos, derrota 0']));
    } else if (tab === 'calendario') {
      body.append(sec('Calendario · ida y vuelta')); const g = h('div', { cls: 'grid' });
      s.fix.forEach((m, r) => { const res = s.results.filter(q => q.r === r), card = h('div', { cls: 'rd' + (r === s.round ? ' cur' : r < s.round ? ' done' : '') }, h('h4', null, 'Jornada ' + (r + 1) + (r === s.round ? ' · siguiente' : '')));
        for (const [a, b] of m) { const q = res.find(x => x.a === a && x.b === b); card.append(h('div', { cls: 'mt' + (a === 0 || b === 0 ? ' mine' : '') }, [crestOf(s, a, 15), s.clubs[a].name, h('span', { style: 'color:var(--k-mute)' }, '–'), crestOf(s, b, 15), s.clubs[b].name, h('span', { cls: 's' }, q ? q.fa + '–' + q.fb : '')])); }
        g.append(card); });
      body.append(g);
    } else if (tab === 'mercado') {
      body.append(h('div', { cls: 'stat' }, [h('div', null, [h('b', null, s.budget), h('span', null, 'Presupuesto')]), h('div', null, [h('b', null, wages(s) + '/' + DIVS[s.div].cap), h('span', null, 'Salarios / tope')]), h('div', null, [h('b', null, s.roster.length + '/' + maxBots(s)), h('span', null, 'Plantilla')])]));
      body.append(sec('Agentes libres'));
      const g = h('div', { cls: 'grid' });
      for (const p of s.market) g.append(pcard(p, { foot: [h('span', null, ['Edad ', h('b', null, p.age)]), h('span', null, ['Sal. ', h('b', null, p.wage)]), h('span', null, ['Precio ', h('b', { style: 'color:var(--k-gold)' }, valueOf(p))])], act: h('div', { cls: 'mk' }, [h('span', { cls: 'sub' }, s.budget >= valueOf(p) ? '' : 'sin presupuesto'), btn('Fichar', () => buy(p), 'buy')]) }));
      body.append(g, sec('Tu plantilla · vender devuelve el 60 %'));
      const g2 = h('div', { cls: 'grid' });
      for (const p of s.roster) g2.append(h('div', { cls: 'pl', style: '--rc:' + ROLEC[p.role] + ';grid-template-columns:1fr auto;margin:0' }, [h('div', null, [h('b', null, p.name), h('div', { cls: 'sub', style: 'font-size:10.5px' }, ROLES[p.role].n + ' · media ' + ovr(p).toFixed(1))]), btn('Vender (' + Math.round(valueOf(p) * .6) + ')', () => sell(p), 'sell')]));
      body.append(g2);
    } else if (tab === 'historial') {
      const m = s.me.st; body.append(sec('Tu carrera'), h('div', { cls: 'stat' }, [['Partidos', m.pj], ['Bajas', m.k], ['Muertes', m.d], ['Capturas', m.cap], ['Reanimaciones', m.rev]].map(([n, v]) => h('div', null, [h('b', null, v), h('span', null, n)]))));
      body.append(sec('Temporadas'));
      if (!s.hist.length) body.append(h('div', { cls: 'sub' }, 'Aún no has terminado ninguna temporada.'));
      for (const q of s.hist) body.append(h('div', { cls: 'me', style: 'margin-bottom:6px;border-left-color:' + (q.move > 0 ? 'var(--k-ok)' : q.move < 0 ? 'var(--k-bad)' : 'var(--k-line)') }, [h('span', { cls: 't' }, 'Temporada ' + q.season), h('span', null, q.div + ' · ' + q.pos + '.º con ' + q.pts + ' puntos'), h('b', { style: 'color:' + (q.move > 0 ? 'var(--k-ok)' : q.move < 0 ? 'var(--k-bad)' : 'var(--k-mute)') }, q.move > 0 ? '▲ ASCENSO' : q.move < 0 ? '▼ DESCENSO' : 'PERMANENCIA')]));
    }
    const f = UI.querySelector('button.go') || UI.querySelector('.tabs button.on') || UI.querySelector('button'); if (f) f.focus({ preventScroll: true });
  }
  function toggle(p) { const s = S; if (s.lineup.includes(p.id)) { s.lineup = s.lineup.filter(x => x !== p.id); } else { if (p.inj) return note('Está lesionado ' + p.inj + ' jornada(s)'); if (s.lineup.length >= 4) return note('Ya hay 4 titulares: quita uno antes'); s.lineup.push(p.id); s.plan[p.id] = s.plan[p.id] || 'conmigo'; } save(s); render(); }
  function buy(p) { const s = S, cap = DIVS[s.div].cap; if (s.roster.length >= maxBots(s)) return note('Plantilla llena (' + maxBots(s) + ' bots): vende a alguien antes'); if (s.budget < valueOf(p)) return note('No te llega el presupuesto'); if (wages(s) + p.wage > cap) return note('Superarías el tope salarial (' + cap + ')');
    s.budget -= valueOf(p); s.roster.push(p); s.market = s.market.filter(q => q !== p); save(s); render(); note('Fichado: ' + p.name); }
  function sell(p) { const s = S; if (s.roster.length <= 4) return note('Necesitas al menos 4 bots'); s.budget += Math.round(valueOf(p) * .6); s.roster = s.roster.filter(q => q !== p); s.lineup = s.lineup.filter(x => x !== p.id); save(s); render(); }
  function note(t) { const n = h('div', { cls: 'k-note' }, t); document.body.append(n); setTimeout(() => n.remove(), 1800); }
  function play() {
    const s = S; s.lineup = s.lineup.filter(id => { const p = s.roster.find(q => q.id === id); return p && !p.inj; });
    for (const p of s.roster.filter(q => !q.inj && !s.lineup.includes(q.id)).sort((a, b) => ovr(b) - ovr(a))) if (s.lineup.length < 4) s.lineup.push(p.id);
    if (s.lineup.length < 4) return note('Necesitas 4 bots sanos para jugar: ficha en el mercado');
    s.pending = { opp: myMatch(s), lineup: s.lineup.slice(), plan: Object.assign({}, s.plan) }; s.seasonMsg = null; save(s);
    location.href = location.pathname + '?mapa=7&jornada=' + (s.round + 1);
  }
  function open() {
    S = load() || newGame(); if (typeof started !== 'undefined') started = true;     // la pantalla de la liga sustituye a la de inicio (no arranca el polígono por detrás)
    const st = document.getElementById('start'); if (st) st.style.display = 'none'; if (window.KMENU) KMENU.on = false;
    UI.style.display = 'flex'; render();
    /* mando: cruceta = mover el foco al botón más cercano en esa dirección; ✕ = pulsar; ○ = volver a la pestaña Plantilla */
    if (!padStop && window.KID) padStop = KID.nav(UI, () => { if (tab !== 'plantilla') { tab = 'plantilla'; render(); } });
  }
  /* previa del partido (?mapa=7): los dos escudos, la jornada, tu alineación con su plan y «pulsa para empezar» */
  function preMatch() {
    const st = document.getElementById('start'); if (!st || !window.KMENU) return; const s = load(), pd = s && s.pending;
    KMENU.pre = true; st.classList.add('k-menu', 'k-bgfx', 'k-pre');
    const side = (cr, n, t) => h('div', { cls: 'k-side' }, [cr, h('b', null, n), h('span', null, t)]);
    const wrap = h('div', { cls: 'k-pre-wrap' }); const NAME = { conmigo: 'Contigo', A: 'Punto A', B: 'Punto B', C: 'Punto C', flanco: 'Flanqueo', mirador: 'Mirador' };
    if (pd && pd.opp != null && s.clubs[pd.opp]) {
      const oc = s.clubs[pd.opp];
      wrap.append(h('div', { cls: 'k-kick' }, 'Liga · jornada ' + (s.round + 1) + ' de ' + s.fix.length), h('div', { cls: 'meta', style: 'display:flex;gap:10px;align-items:center;color:var(--k-mute);font:700 11px var(--k-font);letter-spacing:.14em;text-transform:uppercase' }, ['Temporada ' + s.season, h('span', { style: 'color:' + DIVC[s.div] }, '◆ ' + DIVS[s.div].n), 'Dominio · meta 200']));
      wrap.append(h('div', { cls: 'k-vs' }, [side(KC(s.club.name, clubColor(s), 'tú', 92), s.club.name, 'Local · azul'), h('div', { cls: 'k-x' }, 'VS'), side(KC(oc.name, null, oc.style, 92), oc.name, 'Estilo ' + STYLES[oc.style].n + ' · rojo')]));
      const ln = h('div', { cls: 'k-ln' }); ln.append(h('div', { style: '--rc:var(--k-gold)' }, [h('small', null, 'Tú'), ROLES[s.me.lvl >= 2 && s.me.cls ? s.me.cls : 'fusilero'].n]));
      for (const id of pd.lineup) { const p = s.roster.find(q => q.id === id); if (p) ln.append(h('div', { style: '--rc:' + ROLEC[p.role] }, [h('small', null, ROLES[p.role].n + ' · nv ' + p.lvl), p.name.split(' ')[0] + ' → ' + (NAME[pd.plan[id] || 'conmigo'])])); }
      wrap.append(ln);
    } else {
      wrap.append(h('div', { cls: 'k-kick' }, 'Partida rápida · dominio 5 contra 5'), h('div', { cls: 'k-vs' }, [side(KC('Equipo Azul', '#4aa3ff', 'equilibrado', 84), 'Equipo azul', 'Tu equipo'), h('div', { cls: 'k-x' }, 'VS'), side(KC('Equipo Rojo', '#ff5a48', 'agresivo', 84), 'Equipo rojo', 'Rival')]),
        h('div', { cls: 'sub', style: 'color:var(--k-mute);font:600 12px var(--k-font)' }, 'Toma A, B y C. Cada punto suma; el primero en llegar a 200 gana.'));
    }
    wrap.append(h('div', { cls: 'k-press' }, (matchMedia('(pointer:coarse)').matches ? 'Toca' : 'Pulsa ✕ · clic') + ' para empezar'));
    st.replaceChildren(wrap);
  }
  /* fin del partido de liga: resultado, rendimiento de tus bots y continuar */
  function showEnd(w, s, rep) {
    const n = MX.ligaNames || ['Azul', 'Rojo'], sc = MX.SQ.score, ov = h('div', { id: 'ligaEnd' }), card = h('div', { cls: 'card', style: '--wc:' + (w === 0 ? 'var(--k-ok)' : 'var(--k-red)') });
    const cr = i => { const st = s && s.clubs ? s.clubs.find(c => c.name === n[i]) : null; return KC(n[i], i === 0 ? (s ? clubColor(s) : '#4aa3ff') : (st ? null : '#ff5a48'), i === 0 ? 'tú' : st ? st.style : 'agresivo', 40); };
    card.append(h('div', { cls: 'k-kick' }, 'Final del partido'), h('div', { cls: 'res' }, w === 0 ? 'VICTORIA' : 'DERROTA'),
      h('div', { cls: 'sc' }, [cr(0), h('span', null, n[0]), h('span', { cls: 'n', style: 'color:var(--k-blue)' }, sc[0]), h('span', { style: 'color:var(--k-mute)' }, '–'), h('span', { cls: 'n', style: 'color:var(--k-red)' }, sc[1]), h('span', null, n[1]), cr(1)]));
    if (rep.length) { const t = h('table'); t.append(h('tr', null, ['Jugador', 'B', 'M', 'Capt.', 'Rean.', 'XP', 'Mejoras'].map(x => h('th', null, x))));
      for (const r of rep) t.append(h('tr', null, [r.name + (r.inj ? ' (lesión ' + r.inj + ')' : ''), r.k, r.d, r.cap, r.rev, '+' + r.xp, r.ups.length ? 'nivel ' + r.lvl + ': ' + r.ups.map(q => ATTR.find(a => a[0] === q)[1]).join(', ') : ''].map((x, j) => h('td', { style: j === 5 ? 'color:var(--k-gold);font-weight:800' : j === 6 ? 'color:var(--k-ok)' : '' }, x)))); card.append(t); }
    { const E = MX.M.ents, k0 = E.filter(e => e.team === 0).reduce((a, e) => a + e.kills, 0), d0 = E.filter(e => e.team === 0).reduce((a, e) => a + e.deaths, 0); card.append(h('div', { style: 'margin:10px 0 2px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;font-size:12px' }, 'Equipo: ' + k0 + ' bajas · ' + d0 + ' muertes')); }
    if (s && s.me && s.me.lastXp) card.append(h('div', { style: 'color:var(--k-gold);margin-top:6px;font-weight:800' }, 'Tú: +' + s.me.lastXp + ' XP · nivel ' + s.me.lvl + (s.me.newUnl && s.me.newUnl.length ? ' · ¡desbloqueado: ' + s.me.newUnl.join(', ') + '!' : '')));
    const me = MX.pl; card.append(h('div', { style: 'color:var(--k-mute);margin-top:6px' }, 'Tú: ' + me.kills + ' bajas · ' + me.deaths + ' muertes · ' + (me.caps || 0) + ' capturas'));
    const go = h('button', { cls: 'go' }, MX.ligaPend ? 'CONTINUAR' : 'JUGAR OTRA VEZ');
    const cont = () => { location.href = location.pathname + (MX.ligaPend ? '?liga=1' : '?mapa=7'); };
    go.addEventListener('click', cont); go.addEventListener('touchstart', e => { e.preventDefault(); cont(); }); card.append(h('div', null, go)); ov.append(card); document.body.append(ov); go.focus();
    const loop = () => { const g = typeof getPad === 'function' ? getPad() : null; if (g && g.buttons[0] && g.buttons[0].pressed && MX.M.endT > 1.2) return cont(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  /* ---------- IA de la liga por clase (se pone por encima del resto de objetivos de escuadra; fuera de combate) ----------
     tirador → su mirador con vista al punto (cambia de mirador tras 2 bajas); flanqueador → la ruta lateral hacia el punto que se ataca;
     apoyo → a ~16 m del punto atacado, a cubierto, fijando al defensor; el médico ya va a los heridos (clases.js); asalto y fusilero, al punto. */
  const near2 = (a, x, z) => Math.hypot(a[0] - x, a[1] - z);
  function ligaGoal(e) {
    const s = e.sqd, m = s && s.mission, info = MAPA.built && MAPA.built.info; if (!m || m.x === undefined || !info || (s.retreatT > MX.M.t)) return null;
    const task = e.ligaTask, team = e.team;
    if (e.cls === 'fra' || task === 'mirador') {
      const P = (info.perches || []).filter(q => q.team === team);
      if (P.length) { if (!e.perch || e.kills - (e.perchK || 0) >= 2) { const c = P.filter(q => q !== e.perch).sort((a, b) => Math.hypot(a.lx - m.x, a.lz - m.z) - Math.hypot(b.lx - m.x, b.lz - m.z))[0] || e.perch; e.perch = c; e.perchK = e.kills; }
        const q = e.perch; return { x: q.x, z: q.z, speed: 4.8, hold: true, face: Math.atan2(q.lx - q.x, q.lz - q.z), crouch: false }; }
    }
    if ((e.cls === 'fla' || task === 'flanco') && m.type === 'attack') {
      const F = (info.flanks || []).filter(f => f.team === team);
      if (F.length) { if (!e.flk || e.flk.m !== m) { const f = F.slice().sort((a, b) => near2(a.path[a.path.length - 1], m.x, m.z) - near2(b.path[b.path.length - 1], m.x, m.z))[0]; let i0 = 0, bd = 1e9; f.path.forEach((p, i) => { const d = near2(p, e.p.x, e.p.z); if (d < bd) { bd = d; i0 = i; } });
          e.flk = { f, i: near2(f.path[f.path.length - 1], m.x, m.z) < 25 ? i0 : f.path.length, m }; }   // sólo si la ruta lleva cerca del punto (a la A, junto a la base, se va derecho)
        const fk = e.flk; while (fk.i < fk.f.path.length && near2(fk.f.path[fk.i], e.p.x, e.p.z) < 4) fk.i++;
        if (fk.i < fk.f.path.length) { const [x, z] = fk.f.path[fk.i]; return { x, z, speed: 5.6, hold: false }; } }
    }
    if (e.cls === 'apo' && m.type === 'attack') {
      if (!e.apoPt || e.apoPt.m !== m) { const L = s.leader && s.leader !== e ? s.leader.p : e.p, dx = L.x - m.x, dz = L.z - m.z, l = Math.hypot(dx, dz) || 1; let x = m.x + dx / l * 16, z = m.z + dz / l * 16;
        const cp = MX.coverPoint({ p: { x, z } }, m.x, m.z); if (cp && Math.hypot(cp.x - x, cp.z - z) < 6) { x = cp.x; z = cp.z; } else { const q = MX.navNear(x, z); x = q.x; z = q.z; } e.apoPt = { m, x, z }; }
      return { x: e.apoPt.x, z: e.apoPt.z, speed: 4.6, hold: true, face: Math.atan2(m.x - e.apoPt.x, m.z - e.apoPt.z), crouch: false };
    }
    return null;
  }
  { const SQ = MX.SQ, gF = SQ && SQ.goalFor; if (gF) SQ.goalFor = e => { if (MX.liga && e.prof && !e.isPlayer && e.sqd && e.st !== 'fight' && !e.dwn && !(e.sqd.contact && MX.M.t - e.sqd.contact.t < 6)) { const g = ligaGoal(e); if (g) return g; } return gF(e); }; }
  /* botón en la pantalla de inicio y apertura directa con ?liga=1 */
  const addStart = () => { const st = document.getElementById('start'); if (!st) return; let b = document.getElementById('goLiga');
    if (!b) { const box = st.querySelector('div'); if (!box) return; const p = h('p'); b = h('button', { id: 'goLiga', style: 'font-size:15px;padding:10px 24px;border-radius:8px;border:0;background:#ff9440;color:#140b03;font-weight:800' }, 'LIGA 5 vs 5 · MODO OFICIAL'); p.append(b); box.insertBefore(p, box.children[2] || null); }
    for (const ev of ['pointerdown', 'touchstart', 'click']) b.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); open(); }); };
  addStart();
  if (MX.liga && !(typeof started !== 'undefined' && started)) preMatch();
  if (/[?&]liga=1/.test(location.search)) setTimeout(open, 0);
  window.LIGA = { open, load, newGame, gen, profOf, ovr, standings, fixtures, DIVS, ROLES, _state: () => S, _reset: () => { try { localStorage.removeItem(KEY); } catch (e) { } } };
})();
