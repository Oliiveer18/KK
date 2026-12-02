"use strict";
/* ===================== PERSECUCIÓN DE HERIDOS Y DE QUIEN MATA A UN COMPAÑERO (campaña) =====================
   Solo usa lo que la facción HA VISTO: cada vez que un bot ve a un enemigo se anota dónde y cuándo (y si estaba herido o acaba de matar a un aliado). Si ese enemigo desaparece de la vista
   (p. ej. se mete en una casa) y sigue vivo, los 2–3 bots libres más cercanos al sitio donde se le vio por última vez (a < 30 m de ellos) van allí a rematarlo y registran el interior unos
   segundos; también la escuadra del jugador (sin alejarse del jugador más de 35 m). Se cancela a los 25 s, si el enemigo muere, si lo vuelven a ver (entonces combaten normal) o si hay
   un peligro real a la vista. Los bots no conocen la vida real del rival: «herido» es lo que vieron (le dispararon o los tiros que ya le acertaron). `?nopersecucion` lo desactiva. */
(function () {
const M = MX.M, SQ = MX.SQ, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const HU = { mem: [new Map(), new Map(), new Map(), new Map()], hunt: [], stats: { started: 0, kills: 0 }, on: !/[?&]nopersecucion\b/.test(location.search) };
MX.HUNT = HU;
function observe() {
  for (const e of M.ents) { if (e.dead || e.dwn || e.isPlayer || !e.vis || !e.tgt || !(e.tgt.team >= 0) || e.tgt.team === e.team) continue; const f = e.tgt, m = HU.mem[e.team], r = m.get(f) || { hurt: 0 };
    r.x = f.p.x; r.z = f.p.z; r.t = M.t; if (f.lastHurt !== undefined && M.t - f.lastHurt < 8) r.hurt = M.t; if (f.lastKillT !== undefined && M.t - f.lastKillT < 20) r.killer = M.t; m.set(f, r); }
}
function inBuilding(x, z) { return typeof OBJ !== 'undefined' && OBJ.insideBuilding ? !!OBJ.insideBuilding(x, z) : false; }
function plan() {
  for (let t = 0; t < 4; t++) for (const [f, r] of HU.mem[t]) {
    if (f.dead || M.t - r.t > 25) { HU.mem[t].delete(f); continue; }
    if (M.t - r.t < 2.5) continue;                                                // sigue a la vista: combate normal
    if (!(M.t - r.hurt < 25 || M.t - (r.killer || -99) < 25) || HU.hunt.some(h => h.foe === f && h.team === t)) continue;
    const c = M.ents.filter(e => e.team === t && !e.dead && !e.dwn && !e.isPlayer && !e.hunt && !e.gar && !e.lg && !e.eng && !e.siege && !(e.vis && e.tgt) && e.st !== 'fight' && e.hp >= 40 && dist(e.p, r) < 30 && (!e.sqd || !e.sqd.playerLead || (MX.pl && dist(r, MX.pl.p) < 35)))
      .sort((a, b) => dist(a.p, r) - dist(b.p, r)).slice(0, 3); if (!c.length) continue;
    const h = { team: t, foe: f, x: r.x, z: r.z, t0: M.t, who: c }; for (const e of c) e.hunt = h; HU.hunt.push(h); HU.stats.started++;
  }
}
function tick() {
  for (let i = HU.hunt.length - 1; i >= 0; i--) { const h = HU.hunt[i], seen = HU.mem[h.team].get(h.foe), end = why => { for (const e of h.who) if (e.hunt === h) e.hunt = null; HU.hunt.splice(i, 1); if (why === 'muerto') HU.stats.kills++; };
    if (h.foe.dead) { end('muerto'); continue; } if (M.t - h.t0 > 25 || h.who.every(e => e.dead || e.dwn)) { end('tiempo'); continue; } if (seen && M.t - seen.t < 1.5 && M.t - h.t0 > 2) { end('visto'); continue; }
    for (const e of h.who) if (e.dead || e.dwn || (e.vis && e.tgt && e.tgt.team >= 0 && e.tgt.team !== e.team)) e.hunt = null; }
}
const sqGoal = SQ.goalFor;
SQ.goalFor = e => {
  const h = e.hunt; if (h && HU.on && !e.isPlayer && HU.hunt.includes(h)) { const d = dist(e.p, h), k = h.who.indexOf(e), a = k * 2.1, tx = h.x + Math.sin(a) * (k ? 2.2 : 0), tz = h.z + Math.cos(a) * (k ? 2.2 : 0);
    return { x: tx, z: tz, speed: d > 12 ? 7 : 4.2, hold: true, face: Math.atan2(h.x - e.p.x, h.z - e.p.z), crouch: false, catchUp: d > 12 }; }
  return sqGoal(e);
};
let ta = 0; const sqUpdate = SQ.update;
SQ.update = dt => { sqUpdate(dt); if (!MX.campaign || !HU.on) return; ta += dt; if (ta >= .25) { ta = 0; observe(); plan(); tick(); } };
const rs = MX.restart; if (rs) MX.restart = function () { const r = rs.apply(this, arguments); for (const m of HU.mem) m.clear(); HU.hunt.length = 0; for (const e of M.ents) e.hunt = null; return r; };
})();
