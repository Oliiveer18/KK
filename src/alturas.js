"use strict";
/* ===================== ALTURAS (torres, plataformas y rampas) =====================
   El juego se mueve en el plano; esto añade pisos elevados a los que se sube por una rampa con escalones:
   · Cada estructura es una plataforma (x, z, hx, hz) a la altura Y, con base maciza, parapeto de 1,05 m con hueco hacia la rampa y una rampa
     de ancho 1,6 m con barandillas a los lados (sólo se entra por abajo o por arriba).
   · Cada personaje lleva su altura del suelo en p.gy (0 = calle). ALT.h(x, z, gy) da la altura bajo los pies: en la rampa, según lo que se ha subido;
     en la plataforma, Y si se llega desde arriba (la base maciza impide entrar desde la calle).
   · Las cajas de colisión llevan rango vertical: base (top = Y), parapetos (y0 = Y, top = Y + 1,05) y barandillas por tramos. collide, las balas,
     las granadas y la línea de visión de los bots las respetan: desde arriba se dispara por encima de lo bajo y, agachado tras el parapeto, no te ven.
   Sin estructuras (todos los mapas salvo el de la liga) ALT.n = 0 y nada cambia. */
const ALT = (function () {
  const A = { n: 0, list: [], meshes: [], boxes: [] };
  const PAR = 1.05, RW = .8;   // altura del parapeto y semiancho de la rampa
  /* une cajas (BoxGeometry ya colocadas) en una sola geometría por material: pocas llamadas de dibujo */
  function merge(geos) {
    let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni); let ov = 0, oi = 0;
    for (const g of geos) { pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3); const I = g.index.array; for (let i = 0; i < I.length; i++) idx[oi + i] = I[i] + ov; ov += g.attributes.position.count; oi += I.length; g.dispose(); }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setIndex(new THREE.BufferAttribute(idx, 1)); G.computeBoundingSphere(); return G;
  }
  const boxG = (x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
  const MAT = {
    base: new THREE.MeshStandardMaterial({ color: 0x7d838c, roughness: .92, flatShading: true }),
    deck: new THREE.MeshStandardMaterial({ color: 0x5b616b, roughness: .95, flatShading: true }),
    step: new THREE.MeshStandardMaterial({ color: 0x9aa1aa, roughness: .9, flatShading: true }),
    bag: new THREE.MeshStandardMaterial({ color: 0xb7a27a, roughness: 1, flatShading: true }),
    rail: new THREE.MeshStandardMaterial({ color: 0x39414e, roughness: .5, metalness: .4, flatShading: true }),
    acc: new THREE.MeshStandardMaterial({ color: 0xff9440, roughness: .6, flatShading: true })
  };
  const addBox = b => { boxes.push(b); A.boxes.push(b); return b; };
  /* s: { x, z, hx, hz, Y, dir: 'n'|'s'|'e'|'w' (hacia dónde baja la rampa), L (largo de la rampa) } */
  function make(s) {
    const D = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[s.dir], ux = D[0], uz = D[1], ax = Math.abs(ux) > 0, hd = ax ? s.hx : s.hz, L = s.L || Math.max(5.5, s.Y * 1.7), Y = s.Y;
    const S = Object.assign({}, s, { ux, uz, L, hd });
    /* rampa: rectángulo desde el borde de la plataforma hacia fuera; arriba (u = 1) junto a la plataforma */
    const rc = hd + L / 2; S.ramp = { x: s.x + ux * rc, z: s.z + uz * rc, hx: ax ? L / 2 : RW, hz: ax ? RW : L / 2 };
    S.tx = s.x + ux * (hd - .8); S.tz = s.z + uz * (hd - .8);              // arriba, ya en la plataforma
    S.bx = s.x + ux * (hd + L + .9); S.bz = s.z + uz * (hd + L + .9);      // abajo, fuera de la rampa
    /* colisión */
    addBox({ x: s.x, z: s.z, hx: s.hx, hz: s.hz, top: Y, alt: S });
    const t = .25, gap = RW + .05;
    for (const sg of [-1, 1]) {                                                         // parapetos de los 4 lados (el de la rampa, partido por el hueco)
      const ex = ax ? sg : 0, ez = ax ? 0 : sg;                                          // lados perpendiculares al eje de la rampa: enteros
      const nx = ax ? 0 : sg, nz = ax ? sg : 0;
      addBox({ x: s.x + nx * (s.hx - t / 2), z: s.z + nz * (s.hz - t / 2), hx: nx ? t / 2 : s.hx, hz: nz ? t / 2 : s.hz, y0: Y, top: Y + PAR, alt: S, para: true });
      if (sg === Math.sign(ax ? ux : uz)) {                                              // lado de la rampa: dos tramos con el hueco en medio
        const half = (ax ? s.hz : s.hx), seg = (half - gap) / 2;
        for (const q of [-1, 1]) { const c = q * (gap + seg); addBox({ x: s.x + (ax ? ex * (s.hx - t / 2) : c), z: s.z + (ax ? c : ez * (s.hz - t / 2)), hx: ax ? t / 2 : seg, hz: ax ? seg : t / 2, y0: Y, top: Y + PAR, alt: S, para: true }); }
      } else addBox({ x: s.x + ex * (s.hx - t / 2), z: s.z + ez * (s.hz - t / 2), hx: ax ? t / 2 : s.hx, hz: ax ? s.hz : t / 2, y0: Y, top: Y + PAR, alt: S, para: true });
    }
    const NS = 3;                                                                          // barandillas: macizas, por tramos de altura creciente (para las balas)
    for (const q of [-1, 1]) for (let i = 0; i < NS; i++) { const a0 = hd + L * i / NS, a1 = hd + L * (i + 1) / NS, ac = (a0 + a1) / 2, uTop = 1 - i / NS;
      addBox({ x: s.x + (ax ? ux * ac : q * (RW + .1)), z: s.z + (ax ? q * (RW + .1) : uz * ac), hx: ax ? L / NS / 2 : .1, hz: ax ? .1 : L / NS / 2, top: Y * uTop + 1, alt: S, rail: true }); }
    /* mallas */
    const G = { base: [], deck: [], step: [], bag: [], rail: [], acc: [] };
    G.base.push(boxG(s.x, (Y - .12) / 2, s.z, s.hx * 2, Y - .12, s.hz * 2));
    G.deck.push(boxG(s.x, Y - .06, s.z, s.hx * 2 + .1, .12, s.hz * 2 + .1));
    for (let k = 0; k < 4; k++) { const cx = s.x + (k & 1 ? 1 : -1) * (s.hx - .18), cz = s.z + (k & 2 ? 1 : -1) * (s.hz - .18); G.rail.push(boxG(cx, (Y - .2) / 2, cz, .4, Y - .2, .4)); }   // pilares de esquina
    G.acc.push(boxG(s.x, Y - .55, s.z, s.hx * 2 + .14, .14, s.hz * 2 + .14));             // franja de color (se reconoce desde arriba)
    for (const b of A.boxes) if (b.alt === S && b.para) G.bag.push(boxG(b.x, b.y0 + PAR / 2, b.z, b.hx * 2, PAR, b.hz * 2));
    const N = Math.max(6, Math.round(L / .45));
    for (let i = 0; i < N; i++) { const a0 = hd + L * (1 - (i + 1) / N), a1 = hd + L * (1 - i / N), ac = (a0 + a1) / 2, h = Y * (i + 1) / N;   // escalones macizos desde abajo
      G.step.push(boxG(s.x + (ax ? ux * ac : 0), h / 2, s.z + (ax ? 0 : uz * ac), ax ? a1 - a0 + .01 : RW * 2, h, ax ? RW * 2 : a1 - a0 + .01)); }
    for (const q of [-1, 1]) for (let i = 0; i < N; i++) { const a0 = hd + L * (1 - (i + 1) / N), a1 = hd + L * (1 - i / N), ac = (a0 + a1) / 2, h = Y * (i + 1) / N;   // zanca + pasamanos
      G.rail.push(boxG(s.x + (ax ? ux * ac : q * (RW + .1)), h / 2 + .45, s.z + (ax ? q * (RW + .1) : uz * ac), ax ? a1 - a0 + .01 : .2, h + .9, ax ? .2 : a1 - a0 + .01)); }
    for (const k in G) if (G[k].length) { const m = new THREE.Mesh(merge(G[k]), MAT[k]); m.castShadow = m.receiveShadow = true; scene.add(m); A.meshes.push(m); }
    A.list.push(S); A.n = A.list.length; return S;
  }
  const inR = (r, x, z, m) => Math.abs(x - r.x) <= r.hx + (m || 0) && Math.abs(z - r.z) <= r.hz + (m || 0);
  /* altura de la rampa en (x, z): 0 abajo, Y arriba */
  const rampY = (S, x, z) => { const a = (x - S.x) * S.ux + (z - S.z) * S.uz - S.hd; return S.Y * Math.min(1, Math.max(0, 1 - a / S.L)); };
  A.h = function (x, z, gy) {
    for (let i = 0; i < A.n; i++) { const S = A.list[i];
      if (inR(S.ramp, x, z, .02)) return rampY(S, x, z);
      if (gy > S.Y - 1.2 && inR(S, x, z, .05)) return S.Y; }
    return 0;
  };
  /* estructura en la que está alguien (plataforma o rampa), o null */
  A.at = function (x, z, gy) { for (let i = 0; i < A.n; i++) { const S = A.list[i]; if (inR(S.ramp, x, z, .05) || (gy > S.Y - 1.2 && inR(S, x, z, .05))) return S; } return null; };
  A.onRamp = (S, x, z) => inR(S.ramp, x, z, .05);
  A.inPlat = function (x, z) { for (let i = 0; i < A.n; i++) { const S = A.list[i]; if (inR(S, x, z, -.2)) return S; } return null; };
  /* suelo para granadas y objetos que caen: plataforma o rampa si vienen de arriba */
  A.floor = function (x, z, y) {
    for (let i = 0; i < A.n; i++) { const S = A.list[i];
      if (inR(S, x, z, 0) && y > S.Y - .5) return S.Y;
      if (inR(S.ramp, x, z, 0)) { const h = rampY(S, x, z); if (y > h - .5) return h; } }
    return 0;
  };
  /* rango vertical de una caja: [y0, top] (las que no lo tienen: objetos a su altura, muros 3 m, árboles altos) */
  A.top = b => b.top !== undefined ? b.top : b.prop ? (b.prop.h || 1) : b.wall ? (b.h || 3) : (b.h || 3);
  A.y0 = b => b.y0 || 0;
  /* a qué altura se apunta a alguien (hombros: asoma por encima del parapeto de pie) y hasta dónde se le ve (cabeza) */
  const cr = o => (o.isPlayer ? P.crouch : o.crouch) > .5;
  A.chest = o => (o.p.gy || 0) + (cr(o) ? .9 : 1.5);
  A.head = o => (o.p.gy || 0) + (cr(o) ? 1.0 : 1.6);
  A.build = function (list) { A.reset(); for (const s of list || []) make(s); };
  A.reset = function () { for (const m of A.meshes) { scene.remove(m); m.geometry.dispose(); } A.meshes.length = 0; for (const b of A.boxes) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); } A.boxes.length = 0; A.list.length = 0; A.n = 0; };
  return A;
})();
