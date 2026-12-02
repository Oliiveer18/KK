"use strict";
/* ===================== ELEGIR DÓNDE REAPARECER (jugador) =====================
   Mientras esperas para reaparecer puedes elegir (◀ ▶ del teclado, cruceta ←→ del mando o tocando el aviso) entre tu refugio y cualquier punto que tu facción controle (puestos avanzados y puntos
   comunes). Un punto no se ofrece si tu facción ha visto enemigos a menos de 30 m de él en los últimos 12 s (o si está disputado). Al reaparecer en un punto tienes 3 s de protección; el
   refugio sigue siendo la opción por defecto. Si tu refugio está destruido, se elige el punto propio más seguro. */
(function () {
const M = MX.M, SQ = MX.SQ, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const RP = { idx: 0, el: null, opts: [] };
MX.RP = RP;
function options() {
  const pl = MX.pl, t = pl.team, out = [{ k: 'ref', name: 'Tu refugio' }];
  const unsafe = o => o.contested || M.ents.some(e => !e.dead && e.team !== t && dist(e.p, o) < 30 && SQ.knows(t, e, 12));
  for (const o of SQ.objs) if (!o.refuge && o.owner === t && !unsafe(o)) out.push({ k: 'pt', o, name: o.name.replace(/^Puesto avanzado/, 'Puesto') });
  if (MX.REF && MX.REF.destroyed[t]) out.shift();
  return out;
}
function ui() {
  if (RP.el) return RP.el; const st = document.createElement('style'); st.textContent = '#spawnPick{position:fixed;left:50%;bottom:calc(70px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:5;display:none;font:700 13px system-ui,-apple-system,sans-serif;color:#fff;background:#0b0f18d8;border:1px solid #ffffff33;border-radius:999px;padding:7px 16px;text-shadow:0 1px 2px #000;white-space:nowrap}#spawnPick b{color:#6dd5ff}';
  document.head.appendChild(st); const el = RP.el = document.createElement('div'); el.id = 'spawnPick'; document.body.appendChild(el); el.addEventListener('pointerdown', () => RP.step(1)); return el;
}
RP.step = d => { const n = RP.opts.length; if (n > 1) RP.idx = (RP.idx + d + n) % n; };
addEventListener('keydown', ev => { if (!MX.pl || !MX.pl.dead) return; if (ev.code === 'ArrowRight') RP.step(1); else if (ev.code === 'ArrowLeft') RP.step(-1); });
const pad = {}; function padTick() { const gp = (navigator.getGamepads ? navigator.getGamepads() : [])[0]; if (!gp) return; for (const [k, d] of [[15, 1], [14, -1]]) { const v = !!(gp.buttons[k] && gp.buttons[k].pressed); if (v && !pad[k]) RP.step(d); pad[k] = v; } }
const spawnFor = SQ.spawnFor;
SQ.spawnFor = e => {
  if (e.isPlayer && RP.picked && RP.picked.k === 'pt') { const o = RP.picked.o, q = MX.navNear ? MX.navNear(o.x + (Math.random() - .5) * 8, o.z + (Math.random() - .5) * 8) : { x: o.x, z: o.z }; return { x: q.x, z: q.z, yaw: Math.atan2(-q.x, -q.z) }; }
  return spawnFor(e);
};
const sqUpdate = SQ.update;
SQ.update = dt => {
  sqUpdate(dt); const pl = MX.pl; const on = MX.campaign && MX.on && pl && pl.dead && !M.over && !(MX.REF && MX.REF.eliminated[pl.team]);
  if (!on) { if (RP.el) RP.el.style.display = 'none'; RP.picked = null; RP.idx = 0; return; }
  RP.opts = options(); if (RP.idx >= RP.opts.length) RP.idx = 0; padTick(); RP.picked = RP.opts[RP.idx] || null;
  const el = ui(), p = RP.picked; el.style.display = 'block'; el.innerHTML = 'Reaparecer en: <b>' + (p ? p.name : '—') + '</b>' + (RP.opts.length > 1 ? ' · ◀ ▶ para cambiar' : '');
};
const onResp = SQ.onRespawn; SQ.onRespawn = e => { onResp(e); if (e.isPlayer && e.inv < 3 && MX.REF && !MX.REF.destroyed[e.team]) { const r = MAPA.built && MAPA.built.info && MAPA.built.info.refugeRects && MAPA.built.info.refugeRects.find(q => q.fac === e.team); if (r && (Math.abs(e.p.x - r.x) > r.hx || Math.abs(e.p.z - r.z) > r.hz)) e.inv = 3; } };
})();
