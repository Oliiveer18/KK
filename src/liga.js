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
  /* ---------- interfaz (pantalla completa, con el mando: cruceta para moverse, ✕ para pulsar, ○ para volver; también táctil y ratón) ---------- */
  const css = document.createElement('style'); css.textContent = `
#liga{position:fixed;inset:0;z-index:10000;background:#0c1018;color:#e8eef8;font:600 13px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;display:none;flex-direction:column;padding:calc(8px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left))}
#liga h1{font-size:18px;margin:0}#liga .top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px}#liga .sub{opacity:.7;font-weight:600;font-size:12px}
#liga .tabs{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px}#liga button{font:inherit;color:#e8eef8;background:#1b2333;border:1px solid #2b3650;border-radius:7px;padding:5px 10px;cursor:pointer}
#liga button.on{background:#2b4a7a;border-color:#4aa3ff}#liga button:focus{outline:2px solid #ffd24a;outline-offset:1px}#liga button.go{background:#ff9440;color:#111;border-color:#ff9440;font-weight:800}
#liga .body{flex:1;overflow:auto;min-height:0}#liga table{border-collapse:collapse;width:100%;font-size:12px}#liga td,#liga th{padding:4px 6px;border-bottom:1px solid #ffffff12;text-align:left;white-space:nowrap}
#liga th{opacity:.6;font-weight:700}#liga .num{text-align:right;font-variant-numeric:tabular-nums}#liga .me td{color:#ffd24a}#liga .tit{color:#6dff9a}#liga .inj{color:#ff6a4a}
#liga .card{background:#151b28;border:1px solid #2b3650;border-radius:10px;padding:10px 12px;margin:6px 0}#liga .at{display:inline-block;min-width:26px;text-align:center;border-radius:4px;padding:0 3px;margin-right:2px;background:#0b0f18}
@media (max-height:520px){#liga{font-size:11px}#liga h1{font-size:15px}#liga td,#liga th{padding:2px 4px}}`;
  document.head.appendChild(css);
  const UI = document.createElement('div'); UI.id = 'liga'; document.body.appendChild(UI);
  let S = null, tab = 'plantilla', sel = null, padLoop = 0, prev = [];
  const h = (t, a, c) => { const e = document.createElement(t); if (a) for (const k in a) { if (k === 'on') { for (const ev in a.on) e.addEventListener(ev, a.on[ev]); } else if (k === 'cls') e.className = a[k]; else e.setAttribute(k, a[k]); } for (const x of [].concat(c || [])) if (x != null) e.append(x.nodeType ? x : String(x)); return e; };
  const btn = (txt, f, cls) => { const b = h('button', { cls }, txt); b.addEventListener('click', ev => { ev.stopPropagation(); f(); }); return b; };
  const atCell = v => h('span', { cls: 'at', style: 'color:' + (v >= 15 ? '#6dff9a' : v >= 10 ? '#e8eef8' : '#ffb07a') }, v);
  const wages = s => s.roster.reduce((a, p) => a + p.wage, 0);
  function render() {
    const s = S; UI.replaceChildren();
    const opp = myMatch(s), oc = opp !== null ? s.clubs[opp] : null;
    meFix(s); const need = Math.round(xpNeed(s.me.lvl) * 1.5);
    UI.append(h('div', { cls: 'top' }, [h('h1', { style: 'color:' + (s.club.color || '#e8eef8') }, s.club.name), h('span', { cls: 'sub', style: 'color:#ffd24a' }, 'Tu nivel ' + s.me.lvl + ' · ' + s.me.xp + '/' + need + ' XP'), h('span', { cls: 'sub' }, 'Temporada ' + s.season + ' · División ' + DIVS[s.div].n + ' · Jornada ' + Math.min(s.round + 1, s.fix.length) + '/' + s.fix.length + ' · Presupuesto ' + s.budget + ' · Salarios ' + wages(s) + '/' + DIVS[s.div].cap)]));
    { const T = s.table[0] || {}; UI.append(h('div', { cls: 'sub', style: 'margin:-2px 0 6px' }, 'Equipo esta temporada: ' + (T.g || 0) + ' victorias · ' + (T.p || 0) + ' derrotas · ' + (T.k || 0) + ' bajas · ' + (T.d || 0) + ' muertes' + ((T.d || 0) ? ' · relación ' + ((T.k || 0) / T.d).toFixed(2) : ''))); }
    if (s.seasonMsg) UI.append(h('div', { cls: 'card', style: 'border-color:#ffd24a' }, s.seasonMsg));
    const tabs = h('div', { cls: 'tabs' }); for (const [k, n] of [['plantilla', 'Plantilla'], ['plan', 'Plan'], ['clasif', 'Clasificación'], ['calendario', 'Calendario'], ['mercado', 'Mercado'], ['historial', 'Historial']]) tabs.append(btn(n, () => { tab = k; render(); }, tab === k ? 'on' : ''));
    if (oc) tabs.append(btn('JUGAR · jornada ' + (s.round + 1) + ' contra ' + oc.name + ' (' + STYLES[oc.style].n + ')', play, 'go'));
    tabs.append(btn('Salir', () => { location.href = location.pathname; }));
    UI.append(tabs); const body = h('div', { cls: 'body' }); UI.append(body);
    if (tab === 'plantilla') {
      { const me = s.me, nx = UNLOCK.find(u => u[0] > me.lvl), card = h('div', { cls: 'card' });
        card.append(h('b', null, 'Tú · nivel ' + me.lvl + ' '), h('span', { cls: 'sub' }, 'Desbloqueado: ' + (UNLOCK.filter(u => u[0] <= me.lvl).map(u => u[1]).join(' · ') || 'nada todavía') + (nx ? ' — siguiente en el nivel ' + nx[0] + ': ' + nx[1] : '')));
        if (me.lvl >= 2) card.append(h('div', null, [btn('Tu clase: ' + ROLES[me.cls || 'fusilero'].n, () => { me.cls = RK[(RK.indexOf(me.cls || 'fusilero') + 1) % RK.length]; save(s); render(); })]));
        if (me.lvl >= 8) card.append(h('div', null, [btn('Color del club', () => { s.club.color = COLORS[(COLORS.indexOf(s.club.color || COLORS[0]) + 1) % COLORS.length]; save(s); render(); })]));
        body.append(card); }
      body.append(h('div', { cls: 'sub' }, 'Titulares: tú y 4 bots (pulsa un bot para ponerlo o quitarlo). Lesionados no pueden jugar. Plantilla: ' + s.roster.length + '/' + maxBots(s) + ' bots.'));
      const t = h('table'); t.append(h('tr', null, ['', 'Nombre', 'Rol', 'Nv', 'Media'].concat(ATTR.map(a => a[1].slice(0, 3)), ['Rasgo', 'Forma', 'Salario', 'PJ', 'Bajas', 'Capt.']).map(x => h('th', null, x))));
      t.append(h('tr', { cls: 'me' }, ['★', 'Tú', '—', '—', '—', '', '', '', '', '', '', '', '', '', s.me.st.pj, s.me.st.k, s.me.st.cap].map(x => h('td', null, x))));
      for (const p of s.roster.slice().sort((a, b) => ovr(b) - ovr(a))) {
        const on = s.lineup.includes(p.id), tr = h('tr', { cls: p.inj ? 'inj' : on ? 'tit' : '' });
        tr.append(h('td', null, btn(on ? 'TITULAR' : p.inj ? 'LESIÓN ' + p.inj : 'banquillo', () => toggle(p))), h('td', null, p.name), h('td', null, ROLES[p.role].n), h('td', { cls: 'num' }, p.lvl), h('td', { cls: 'num' }, ovr(p).toFixed(1)));
        for (const [k] of ATTR) tr.append(h('td', null, atCell(p.at[k])));
        tr.append(h('td', null, p.tr ? TRAITS[p.tr] : ''), h('td', { cls: 'num' }, Math.round(p.form * 100) + '%'), h('td', { cls: 'num' }, p.wage), h('td', { cls: 'num' }, p.st.pj), h('td', { cls: 'num' }, p.st.k), h('td', { cls: 'num' }, p.st.cap));
        t.append(tr);
      }
      body.append(t);
    } else if (tab === 'plan') {
      body.append(h('div', { cls: 'sub' }, 'Plan inicial: a qué punto va cada titular al empezar (pulsa para cambiar). «Conmigo» te sigue y obedece tus órdenes con la cruceta.'));
      for (const id of s.lineup) { const p = s.roster.find(q => q.id === id); if (!p) continue; const c = s.plan[id] || 'conmigo';
        const NAME = { conmigo: 'Conmigo', A: 'Punto A', B: 'Punto B', C: 'Punto C', flanco: 'Ruta de flanqueo', mirador: 'Mirador de tirador' }, o = ['conmigo', 'A', 'B', 'C'].concat(s.me.lvl >= 6 ? ['flanco', 'mirador'] : []);
        body.append(h('div', { cls: 'card' }, [h('b', null, p.name + ' · ' + ROLES[p.role].n + ' · nivel ' + p.lvl + ' '), btn(NAME[c] || c, () => { s.plan[id] = o[(o.indexOf(c) + 1) % o.length]; save(s); render(); })])); }
    } else if (tab === 'clasif') {
      const t = h('table'); t.append(h('tr', null, ['#', 'Club', 'PJ', 'G', 'P', 'Pts', 'Dif.', 'Bajas', 'Muertes'].map(x => h('th', null, x))));
      standings(s).forEach((r, i) => t.append(h('tr', { cls: r.id === 0 ? 'me' : '' }, [i + 1 + (i < 2 && s.div < 3 ? ' ▲' : i >= 6 && s.div > 0 ? ' ▼' : ''), r.name, r.pj, r.g, r.p, r.pts, r.pf - r.pc, r.k || 0, r.d || 0].map((x, j) => h('td', { cls: j > 1 ? 'num' : '' }, x)))));
      body.append(t, h('div', { cls: 'sub' }, 'Victoria 3 puntos, derrota 0. Suben los 2 primeros y bajan los 2 últimos.'));
    } else if (tab === 'calendario') {
      s.fix.forEach((m, r) => { const res = s.results.filter(q => q.r === r); body.append(h('div', { cls: 'card', style: r === s.round ? 'border-color:#ff9440' : '' }, [h('b', null, 'Jornada ' + (r + 1) + ' '), ...m.map(([a, b]) => { const q = res.find(x => x.a === a && x.b === b); return h('div', { style: a === 0 || b === 0 ? 'color:#ffd24a' : '' }, s.clubs[a].name + ' – ' + s.clubs[b].name + (q ? '  ' + q.fa + '–' + q.fb + ' · bajas ' + (q.ka || 0) + '–' + (q.kb || 0) : '')); })])); });
    } else if (tab === 'mercado') {
      body.append(h('div', { cls: 'sub' }, 'Fichar cuesta su precio y su salario cuenta para el tope de tu división. Máximo ' + maxBots(s) + ' bots. Vender devuelve el 60 % de su valor.'));
      const t = h('table'); t.append(h('tr', null, ['', 'Nombre', 'Rol', 'Media'].concat(ATTR.map(a => a[1].slice(0, 3)), ['Rasgo', 'Edad', 'Salario', 'Precio']).map(x => h('th', null, x))));
      for (const p of s.market) { const tr = h('tr'); tr.append(h('td', null, btn('Fichar', () => buy(p))), h('td', null, p.name), h('td', null, ROLES[p.role].n), h('td', { cls: 'num' }, ovr(p).toFixed(1)));
        for (const [k] of ATTR) tr.append(h('td', null, atCell(p.at[k]))); tr.append(h('td', null, p.tr ? TRAITS[p.tr] : ''), h('td', { cls: 'num' }, p.age), h('td', { cls: 'num' }, p.wage), h('td', { cls: 'num' }, valueOf(p))); t.append(tr); }
      body.append(t, h('div', { cls: 'sub', style: 'margin-top:8px' }, 'Tu plantilla:'));
      for (const p of s.roster) body.append(h('div', null, [btn('Vender (' + Math.round(valueOf(p) * .6) + ')', () => sell(p)), ' ' + p.name + ' · ' + ROLES[p.role].n + ' · media ' + ovr(p).toFixed(1)]));
    } else if (tab === 'historial') {
      if (!s.hist.length) body.append(h('div', { cls: 'sub' }, 'Aún no has terminado ninguna temporada.'));
      for (const q of s.hist) body.append(h('div', { cls: 'card' }, 'Temporada ' + q.season + ' · ' + q.div + ' · ' + q.pos + '.º con ' + q.pts + ' puntos' + (q.move > 0 ? ' · ascenso' : q.move < 0 ? ' · descenso' : '')));
      const m = s.me.st; body.append(h('div', { cls: 'card' }, 'Tú: ' + m.pj + ' partidos · ' + m.k + ' bajas · ' + m.d + ' muertes · ' + m.cap + ' capturas · ' + m.rev + ' reanimaciones'));
    }
    const f = UI.querySelector('button.go') || UI.querySelector('button.on') || UI.querySelector('button'); if (f) f.focus();
  }
  function toggle(p) { const s = S; if (s.lineup.includes(p.id)) { s.lineup = s.lineup.filter(x => x !== p.id); } else { if (p.inj) return note('Está lesionado ' + p.inj + ' jornada(s)'); if (s.lineup.length >= 4) return note('Ya hay 4 titulares: quita uno antes'); s.lineup.push(p.id); s.plan[p.id] = s.plan[p.id] || 'conmigo'; } save(s); render(); }
  function buy(p) { const s = S, cap = DIVS[s.div].cap; if (s.roster.length >= maxBots(s)) return note('Plantilla llena (' + maxBots(s) + ' bots): vende a alguien antes'); if (s.budget < valueOf(p)) return note('No te llega el presupuesto'); if (wages(s) + p.wage > cap) return note('Superarías el tope salarial (' + cap + ')');
    s.budget -= valueOf(p); s.roster.push(p); s.market = s.market.filter(q => q !== p); save(s); render(); note('Fichado: ' + p.name); }
  function sell(p) { const s = S; if (s.roster.length <= 4) return note('Necesitas al menos 4 bots'); s.budget += Math.round(valueOf(p) * .6); s.roster = s.roster.filter(q => q !== p); s.lineup = s.lineup.filter(x => x !== p.id); save(s); render(); }
  function note(t) { const n = h('div', { cls: 'card', style: 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:10001;border-color:#ffd24a' }, t); document.body.append(n); setTimeout(() => n.remove(), 1800); }
  function play() {
    const s = S; s.lineup = s.lineup.filter(id => { const p = s.roster.find(q => q.id === id); return p && !p.inj; });
    for (const p of s.roster.filter(q => !q.inj && !s.lineup.includes(q.id)).sort((a, b) => ovr(b) - ovr(a))) if (s.lineup.length < 4) s.lineup.push(p.id);
    if (s.lineup.length < 4) return note('Necesitas 4 bots sanos para jugar: ficha en el mercado');
    s.pending = { opp: myMatch(s), lineup: s.lineup.slice(), plan: Object.assign({}, s.plan) }; s.seasonMsg = null; save(s);
    location.href = location.pathname + '?mapa=7&jornada=' + (s.round + 1);
  }
  function open() {
    S = load() || newGame(); if (typeof started !== 'undefined') started = true;     // la pantalla de la liga sustituye a la de inicio (no arranca el polígono por detrás)
    const st = document.getElementById('start'); if (st) st.style.display = 'none';
    UI.style.display = 'flex'; render(); padLoop = requestAnimationFrame(pad);
  }
  /* mando: cruceta = mover el foco al botón más cercano en esa dirección; ✕ = pulsar; ○ = volver a la pestaña Plantilla */
  function pad() {
    padLoop = requestAnimationFrame(pad); if (UI.style.display === 'none') return;
    const g = typeof getPad === 'function' ? getPad() : null, down = g ? Array.from(g.buttons, b => b.pressed) : [], edge = i => down[i] && !prev[i]; prev = down;
    const dir = edge(12) ? [0, -1] : edge(13) ? [0, 1] : edge(14) ? [-1, 0] : edge(15) ? [1, 0] : null;
    if (dir) { const B = [...UI.querySelectorAll('button')], c = document.activeElement && B.includes(document.activeElement) ? document.activeElement.getBoundingClientRect() : null;
      if (!c) { if (B[0]) B[0].focus(); return; } const cx = (c.left + c.right) / 2, cy = (c.top + c.bottom) / 2; let best = null, bd = 1e9;
      for (const b of B) { const r = b.getBoundingClientRect(), x = (r.left + r.right) / 2 - cx, y = (r.top + r.bottom) / 2 - cy, along = x * dir[0] + y * dir[1]; if (along <= 2) continue; const d = along + Math.abs(x * dir[1] + y * dir[0]) * 2.5; if (d < bd) { bd = d; best = b; } }
      if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); } }
    if (edge(0) && document.activeElement && UI.contains(document.activeElement)) document.activeElement.click();
    if (edge(1) && tab !== 'plantilla') { tab = 'plantilla'; render(); }
  }
  /* fin del partido de liga: resultado, rendimiento de tus bots y continuar */
  function showEnd(w, s, rep) {
    const ov = h('div', { id: 'ligaEnd', style: 'position:fixed;inset:0;z-index:10000;background:#0c1018ee;display:flex;align-items:center;justify-content:center;font:600 13px system-ui,-apple-system,sans-serif;color:#e8eef8;padding:16px' });
    const n = MX.ligaNames || ['Azul', 'Rojo'], sc = MX.SQ.score, card = h('div', { style: 'background:#151b28;border:1px solid #2b3650;border-radius:14px;padding:16px 22px;max-width:min(620px,94vw);max-height:90vh;overflow:auto;text-align:center' });
    card.append(h('div', { style: 'font-size:26px;font-weight:800;color:' + (w === 0 ? '#4aa3ff' : '#ff5a4a') }, w === 0 ? 'VICTORIA' : 'DERROTA'), h('div', { style: 'font-size:18px;margin:4px 0 10px' }, n[0] + ' ' + sc[0] + ' – ' + sc[1] + ' ' + n[1]));
    if (rep.length) { const t = h('table', { style: 'margin:0 auto;border-collapse:collapse;font-size:12px' }); t.append(h('tr', null, ['Jugador', 'B', 'M', 'Capt.', 'Rean.', 'XP', 'Mejoras'].map(x => h('th', { style: 'padding:2px 8px;opacity:.6' }, x))));
      for (const r of rep) t.append(h('tr', null, [r.name + (r.inj ? ' (lesión ' + r.inj + ')' : ''), r.k, r.d, r.cap, r.rev, '+' + r.xp, r.ups.length ? 'nivel ' + r.lvl + ': ' + r.ups.map(q => ATTR.find(a => a[0] === q)[1]).join(', ') : ''].map(x => h('td', { style: 'padding:2px 8px' }, x)))); card.append(t); }
    { const E = MX.M.ents, k0 = E.filter(e => e.team === 0).reduce((a, e) => a + e.kills, 0), d0 = E.filter(e => e.team === 0).reduce((a, e) => a + e.deaths, 0); card.append(h('div', { style: 'margin:6px 0 2px;font-weight:800' }, 'Equipo: ' + k0 + ' bajas · ' + d0 + ' muertes')); }
    if (s && s.me && s.me.lastXp) card.append(h('div', { style: 'color:#ffd24a;margin-top:6px' }, 'Tú: +' + s.me.lastXp + ' XP · nivel ' + s.me.lvl + (s.me.newUnl && s.me.newUnl.length ? ' · ¡desbloqueado: ' + s.me.newUnl.join(', ') + '!' : '')));
    const me = MX.pl; card.append(h('div', { style: 'opacity:.8;margin-top:8px' }, 'Tú: ' + me.kills + ' bajas · ' + me.deaths + ' muertes · ' + (me.caps || 0) + ' capturas'));
    const go = h('button', { style: 'margin-top:14px;font:inherit;font-size:15px;padding:10px 26px;border-radius:8px;border:0;background:#ff9440;color:#111;font-weight:800;cursor:pointer' }, MX.ligaPend ? 'CONTINUAR' : 'JUGAR OTRA VEZ');
    const cont = () => { location.href = location.pathname + (MX.ligaPend ? '?liga=1' : '?mapa=7'); };
    go.addEventListener('click', cont); go.addEventListener('touchstart', e => { e.preventDefault(); cont(); }); card.append(go); ov.append(card); document.body.append(ov); go.focus();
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
  const addStart = () => { const st = document.getElementById('start'); const box = st && st.querySelector('div'); if (!box || document.getElementById('goLiga')) return;
    const p = h('p'), b = h('button', { id: 'goLiga', style: 'font-size:15px;padding:10px 24px;border-radius:8px;border:0;background:#6dff9a;color:#06101f;font-weight:800' }, 'LIGA 5 vs 5 · MODO OFICIAL');
    for (const ev of ['pointerdown', 'touchstart', 'click']) b.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); open(); }); p.append(b); box.insertBefore(p, box.children[2] || null); };
  addStart();
  if (/[?&]liga=1/.test(location.search)) setTimeout(open, 0);
  window.LIGA = { open, load, newGame, gen, profOf, ovr, standings, fixtures, DIVS, ROLES, _state: () => S, _reset: () => { try { localStorage.removeItem(KEY); } catch (e) { } } };
})();
