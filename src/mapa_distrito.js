"use strict";
/* ===================== DATOS DEL DISTRITO (sector de prueba M1: 250 × 250 m) =====================
   Cuadrícula de calles (x e z = −70, 0, +70), un refugio provisional por esquina (Azul NO, Rojo NE, Ámbar SO, Violeta SE), plaza al noreste del cruce central,
   tiendas sobre la Avenida Mayor, gasolinera, aparcamiento y una vía. Norte = z negativo. Se amplía por sectores (M2/M3). */
(function () {
const fp = (k, g) => OBJ.footprint(k, g || 0, {});
MAPA.data.M1 = function () {
  const SW = 3.2, AV = 12, CALLE = 8, half = 125;
  const D = { half, ground: 'grass', roads: [], surfaces: [], lots: [], refuges: [], buildings: [], objects: [], rails: [], hot: [] };
  D.roads.push({ axis: 'x', c: 0, a0: -half, a1: half, w: AV }, { axis: 'z', c: 0, a0: -half, a1: half, w: 9 });                         // Avenida Mayor y Calle Central
  for (const c of [-70, 70]) D.roads.push({ axis: 'x', c, a0: -half, a1: half, w: CALLE }, { axis: 'z', c, a0: -half, a1: half, w: CALLE });   // calles perimetrales
  /* refugios (provisionales): portón hacia la calle más cercana */
  D.refuges.push({ fac: 0, x: -98, z: -98, w: 44, d: 40, face: 's', gate: 8 }, { fac: 1, x: 98, z: -98, w: 44, d: 40, face: 's', gate: 8 },
                 { fac: 2, x: -98, z: 98, w: 44, d: 40, face: 'n', gate: 8 }, { fac: 3, x: 98, z: 98, w: 44, d: 40, face: 'n', gate: 8 });
  /* tiendas en la acera norte de la Avenida Mayor (puerta hacia +z, a la avenida) */
  const front = AV / 2 + SW + .3, put = (k, x, side, fac) => { const f = fp(k), D_ = f.hz, z = side * (front + D_); D.buildings.push({ k, x, z, rot: side < 0 ? 0 : Math.PI, fac }); return [x, z]; };
  const s1 = put('super', -38, -1), s2 = put('pharm', -9, -1), s3 = put('mini', 22, 1);
  D.hot.push([s1[0], -6], [s2[0], -6], [s3[0], 6]);
  /* plaza al noreste del cruce central */
  D.surfaces.push({ t: 'cobble', x: 36, z: -37, w: 44, d: 44 });
  D.objects.push({ t: 'bench', x: 24, z: -26 }, { t: 'bench', x: 48, z: -26 }, { t: 'planter', x: 26, z: -48, g: 0 }, { t: 'planter', x: 46, z: -48 }, { t: 'kiosk', x: 36, z: -50 }, { t: 'busStop', x: 12, z: -8.5 },
                 { t: 'bench', x: 24, z: -50 }, { t: 'floodlight', x: 36, z: -36 });
  D.hot.push([36, -37]);
  /* gasolinera al sureste */
  D.surfaces.push({ t: 'concrete', x: 40, z: 38, w: 36, d: 24 });
  D.objects.push({ t: 'pump', x: 30, z: 36 }, { t: 'pump', x: 38, z: 36 }, { t: 'pump', x: 46, z: 36 }, { t: 'kiosk', x: 50, z: 46 }, { t: 'car', x: 34, z: 44, g: Math.PI / 2 }, { t: 'dumpster', x: 56, z: 30 });
  D.hot.push([40, 38]);
  /* aparcamiento al suroeste */
  D.lots.push({ x: -36, z: 40, w: 40, d: 24 });
  D.objects.push({ t: 'car', x: -48, z: 36, g: Math.PI / 2 }, { t: 'car', x: -42, z: 44, g: Math.PI / 2 }, { t: 'car', x: -30, z: 36, g: Math.PI / 2 }, { t: 'car', x: -24, z: 44, g: Math.PI / 2 },
                 { t: 'wheelie', x: -56, z: 30 }, { t: 'dumpster', x: -54, z: 52 }, { t: 'pallet', x: -16, z: 52 });
  D.hot.push([-36, 40]);
  /* una vía al sur, entre los dos refugios del sur */
  D.surfaces.push({ t: 'dirt', x: 0, z: 100, w: 120, d: 10 });
  D.rails.push({ x: 0, z: 100, len: 120, ry: 0 });
  D.hot.push([0, 100], [0, -70], [0, 70], [-70, 0], [70, 0], [-70, -70], [70, -70], [-70, 70], [70, 70], [0, 0]);
  return D;
};

/* ===================== DISTRITO v3 (1 km², cuadrícula recta y simétrica; `?mapa=6`) =====================
   Igualdad total entre facciones: se diseña UN cuarto (el del Azul, noroeste) y se copia girado 90°, 180° y 270° alrededor del centro (Azul → Rojo → Violeta → Ámbar).
   Con D.sym = 4, COMP.put / COMP.building / COMP.reserve colocan cada cosa en las 4 copias o en ninguna. Los objetivos de borde van con D.sym = 2 (giro de 180°):
   Fábrica al norte y al sur, Estación y supermercado al este y al oeste (cada facción tiene uno de cada a 437 m). La Plaza Mayor está en el centro exacto (618 m de cada refugio).
   Calles rectas en 4 categorías: avenidas en cruz (14 m), ronda interior (±250, 11 m), ronda exterior (±375, 8 m) y calles de barrio y de aldea (7 m). Manzanas de 125 m.
   Coordenadas del mundo: x → este, z → sur, norte arriba. Determinista. Lista exacta de ubicaciones: docs/DISTRITO_V3.md (tools/foto_distrito.py). */
MAPA.data.M2 = function () {
  const rng = (a => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(20261126);
  /* ESCALA del mapa (un solo valor): 0,75 = 750 × 750 m; 1 = el mapa original de 1 km (?escala=1). Las posiciones del diseño (calles, refugios, zonas, objetivos) se llevan al mapa con P();
     los tamaños de edificios y objetos no cambian. Dentro de la ronda exterior (375) todo se escala por igual; fuera de ella los primeros 60 m se conservan (portones, patios y recintos
     de los objetivos de borde) y el resto se comprime hasta el borde. A() escala longitudes a lo largo de una calle. */
  const ESC = (typeof location !== 'undefined' && +new URLSearchParams(location.search).get('escala')) || .6;
  const BQ = (125 * ESC - 60) / 65, BD = d => d <= 60 ? d : 60 + (d - 60) * BQ;
  const P = v => { const a = Math.abs(v), r = a <= 375 ? a * ESC : 375 * ESC + BD(a - 375); return v < 0 ? -r : r; }, A = v => v < 20 ? v : v * ESC;
  const half = Math.round(P(500)), PI = Math.PI, H = PI / 2;
  const D = { half, ground: 'grass', roads: [], surfaces: [], lots: [], refuges: [], buildings: [], objects: [], rails: [], hot: [], occ: [], trees: [], sym: 4, info: { roads: [], places: [], blocks: [], zones: [], nodes: [] } };
  const R = COMP.rot, KS = n => n === 4 ? [0, 1, 2, 3] : n === 2 ? [0, 2] : [0], FN = ['Azul', 'Rojo', 'Violeta', 'Ámbar'];
  const withSym = (n, f) => { const s = D.sym; D.sym = n; try { return f(); } finally { D.sym = s; } };
  /* ---------- calles: tramos del cuarto Azul que, girados, forman la red completa (los tramos en línea se funden en una sola calle) ---------- */
  const SEG = [[0, P(-375), 0, 0, 14],                                    // mitad norte de la Avenida Norte-Sur (girada: las 4 medias avenidas)
    [P(-250) - 8.7, P(-250), P(250) + 8.7, P(-250), 11],                 // ronda interior, lado norte
    [P(-445) - 7.2, P(-375), P(375), P(-375), 8],                        // ronda exterior, lado norte (sigue al oeste hasta el acceso del refugio)
    [P(-445), P(-415), P(-445), P(-375), 8],                             // acceso del refugio (de la explanada del portón a la ronda exterior)
    [P(-125), P(-375), P(-125), 0, 7], [P(125), P(-375), P(125), 0, 7],  // calles de barrio (mitades norte)
    [P(-375), P(-312.5), P(-125), P(-312.5), 7], [P(-312.5), P(-375), P(-312.5), P(-125), 7]];   // calles de la aldea
  const raw = [];
  for (const [x0, z0, x1, z1, w] of SEG) for (const k of KS(4)) { const a = R(k, x0, z0), b = R(k, x1, z1);
    if (Math.abs(a[0] - b[0]) < .01) raw.push({ axis: 'z', c: +a[0].toFixed(2), a0: Math.min(a[1], b[1]), a1: Math.max(a[1], b[1]), w });
    else raw.push({ axis: 'x', c: +a[1].toFixed(2), a0: Math.min(a[0], b[0]), a1: Math.max(a[0], b[0]), w }); }
  raw.sort((p, q) => (p.axis + p.c + '|' + p.w).localeCompare(q.axis + q.c + '|' + q.w) || p.a0 - q.a0);
  for (const r of raw) { const l = D.roads[D.roads.length - 1]; if (l && l.axis === r.axis && l.c === r.c && l.w === r.w && r.a0 <= l.a1 + .01) l.a1 = Math.max(l.a1, r.a1); else D.roads.push(Object.assign({}, r)); }
  const side = (axis, c) => axis === 'x' ? (c < 0 ? 'norte' : 'sur') : (c < 0 ? 'oeste' : 'este');
  for (const r of D.roads) {
    const ac = Math.abs(r.c);
    r.name = r.w === 14 ? (r.axis === 'x' ? 'Avenida Mayor (E-O)' : 'Avenida Norte-Sur') : r.w === 11 ? 'Ronda interior ' + side(r.axis, r.c) : Math.abs(ac - P(375)) < .01 ? 'Ronda exterior ' + side(r.axis, r.c)
      : r.w === 8 ? 'Acceso al refugio' : Math.abs(ac - P(125)) < .01 ? 'Calle de barrio ' + (r.axis === 'x' ? 'z ' : 'x ') + r.c : 'Calle de la aldea';
    D.info.roads.push({ name: r.name, w: r.w, pts: r.axis === 'x' ? [[r.a0, r.c], [r.a1, r.c]] : [[r.c, r.a0], [r.c, r.a1]] });
  }
  for (const r of D.roads) if (r.axis === 'x') for (const o of D.roads) if (o.axis === 'z' && o.c >= r.a0 - .01 && o.c <= r.a1 + .01 && r.c >= o.a0 - .01 && r.c <= o.a1 + .01) D.info.nodes.push({ id: 'X', x: o.c, z: r.c });
  const RD = (axis, c, at) => D.roads.find(r => r.axis === axis && Math.abs(r.c - P(c)) < .01 && P(at) >= r.a0 && P(at) <= r.a1);
  D.RI = MAPA.roadIndex(D.roads);
  /* ---------- ayudas ---------- */
  const surf = (t, x, z, w, d, n) => { for (const k of KS(n || 4)) { const [a, b] = R(k, x, z); D.surfaces.push({ t, x: a, z: b, w: k % 2 ? d : w, d: k % 2 ? w : d }); } };
  const surfP = (t, x, z, w, d, n) => { const a = P(x - w / 2), b = P(x + w / 2), c = P(z - d / 2), e = P(z + d / 2); surf(t, (a + b) / 2, (c + e) / 2, b - a, e - c, n); };
  const zoneP = (name, x0, z0, x1, z1, n, nm2) => zone(name, P(x0), P(z0), P(x1), P(z1), n, nm2);
  const NAMES2 = { 0: ' (norte)', 2: ' (sur)' }, NAMES2W = { 0: ' (oeste)', 2: ' (este)' };
  const place = (id, name, x, z, n, nm2) => { for (const k of KS(n || 4)) { const [a, b] = R(k, x, z); D.info.places.push({ id: id === 'REF' ? 'REF-' + FN[k] : id, name: name + ((n || 4) === 4 ? (id === 'REF' ? ' ' + FN[k] : ' · ' + FN[k]) : (nm2 || NAMES2)[k] || ''), x: Math.round(a), z: Math.round(b), fac: (n || 4) === 4 ? k : -1 }); } };
  const zone = (name, x0, z0, x1, z1, n, nm2) => { for (const k of KS(n || 4)) { const [a, b] = R(k, x0, z0), [c, d] = R(k, x1, z1); D.info.zones.push({ name: name + ((n || 4) === 4 ? ' · ' + FN[k] : (nm2 || NAMES2)[k] || ''), x0: Math.round(Math.min(a, c)), z0: Math.round(Math.min(b, d)), x1: Math.round(Math.max(a, c)), z1: Math.round(Math.max(b, d)) }); } };
  const hot = (x, z, n) => { for (const k of KS(n || 4)) D.hot.push(R(k, x, z)); };
  const SET = 4.6;                                                                                       // fachada a 4,6 m del asfalto (1,4 m detrás de la acera)
  const frontR = (kind, axis, c, w, along, sd, extra) => { const f = OBJ.footprint(kind, 0, {}), off = w / 2 + SET + f.hz;
    return axis === 'x' ? COMP.building(D, Object.assign({ kind, x: along, z: c + sd * off, rot: sd > 0 ? PI : 0, pad: 1 }, extra || {}))
                        : COMP.building(D, Object.assign({ kind, x: c + sd * off, z: along, rot: sd > 0 ? -H : H, pad: 1 }, extra || {})); };
  const front = (kind, axis, c, w, along, sd, extra) => frontR(kind, axis, P(c), w, P(along), sd, extra);
  const LOTS = [], row = (axis, c, w, sd, from, to, step) => { let n = 0; c = P(c); for (let a = P(from); a <= P(to) + .01; a += step) if (frontR('house', axis, c, w, a, sd)) { n++; LOTS.push({ axis, c, w, sd, a, step }); } return n; };
  const free = (x, z, m) => D.occ.every(o => Math.abs(o.x - x) > o.hx + (m || 2) || Math.abs(o.z - z) > o.hz + (m || 2)) && D.RI.gap(x, z) > 4;
  const spot = (x, z) => { for (let r = 0; r <= 40; r += 3) for (let a = 0; a < 6.28; a += .6) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (free(px, pz, 2.5) && Math.abs(px) < half - 8 && Math.abs(pz) < half - 8) return [px, pz]; } return null; };
  let sd = 200;
  /* ---------- 1. refugios (esquinas): compactos y defendibles, 23,4 × 16 m (79 m de perímetro) ----------
     Todo el perímetro es parapeto de troncos (wallLow1, 1,2 m: agachado cubre y oculta pero no deja disparar; de pie se dispara por encima, expuesto de hombros
     arriba; se repara y mejora con las obras: troncos → piedra
     → hierro). Portón de madera de dos hojas (alto) en el centro del frente, hacia el acceso y la ronda exterior; nidos de sacos fuera, a sus lados. Dentro, un
     tabique alto (wall1) con la puerta interior separa la zona de aparición y defensa (delante) del almacén, armero, catres y tablón (detrás): segunda línea si
     revientan el portón. Delante, 25 m despejados. Coordenadas locales del Azul: a = hacia el portón (+z), b = lateral (+x). Tramos de 3,2 m. */
  const RX = P(-445), RZ = P(-428), HX = 11.2, HD = 8, FACE = ['s', 'w', 'n', 'e'], PI2 = Math.PI / 2;
  const at = (a, b) => [RX + b, RZ + a];
  for (const k of KS(4)) { const [x, z] = R(k, RX, RZ); D.refuges.push({ fac: COMP.facRot(0, k), x, z, w: k % 2 ? 2 * HD : 2 * HX + 1, d: k % 2 ? 2 * HX + 1 : 2 * HD, face: FACE[k], gate: 8, noWalls: true }); }   // w/d: medida en x/z del mundo (girada)
  const pc = (t, a, b, rot, o) => { const [x, z] = at(a, b); COMP.put(D, t, x, z, rot, o || { fac: 0 }, -.02); };   // tramos borde con borde: 2 cm de margen para el redondeo de las copias giradas
  const AF = HD - .3;                                                                                       // eje del muro delantero y trasero
  for (const b of [-9.6, -6.4, 6.4, 9.6]) pc('wallLow1', AF, b, 0);                                         // frente: 2 tramos · [portón 9,6 m] · 2 tramos
  for (const b of [-2.1, 2.1]) pc('gate1', AF, b, 0, { abierto: true, fac: 0 });
  for (const b of [-9.6, -6.4, -3.2, 0, 3.2, 6.4, 9.6]) pc('wallLow1', -AF, b, 0);                          // fondo: 7 tramos
  for (const sg of [-1, 1]) for (const a of [-6.4, -3.2, 0, 3.2, 6.4]) pc('wallLow1', a, sg * (HX + .3), PI2);   // costados, por fuera de los extremos del frente y del fondo
  const AP = -2.2;                                                                                          // tabique alto con la puerta interior
  for (const b of [-9.6, -6.4, -3.2, 3.2, 6.4, 9.6]) pc('wall1', AP, b, 0);
  pc('gateInner', AP, 0, 0, { abierto: true });
  /* dentro, detrás: almacén (materiales, munición, médico), armero, catres, tablón; focos en las esquinas */
  { const P = (t, a, b, g, o) => { const [x, z] = at(a, b); COMP.put(D, t, x, z, g || 0, o, .1); };
    P('storeMat', -6.9, -7.9); P('storeAmmo', -6.9, -5.6); P('storeMed', -6.9, -2.8); P('rack', -6.95, 3.6); P('rack', -6.95, 6.2);
    for (const b of [2.4, 4.4, 6.4, 8.4]) P('cot', -4.7, b, 0);
    P('board', -2.9, -7.6); P('crate', -3.9, -10.2); P('crateS', -4.9, -10.3); P('barrel', -3.6, 10.3); P('barrelFuel', -4.5, 10.3);
    for (const [a, b] of [[-1.5, -10.6], [-1.5, 10.6], [-2.9, -10.6]]) P('floodlight', a, b); }   // sin pisar los puestos de defensa
  /* fuera: nidos de sacos a los lados del portón, mirando al acceso */
  for (const sg of [-1, 1]) { const [x, z] = at(HD + 2.6, sg * 7.4); COMP.nest(D, { x, z, face: 's' }); }
  COMP.reserve(D, RX, RZ, HX + .7, HD, 'refugio'); surf('concrete', RX, RZ + 10.5, 10, 5);                  // explanada entre el portón y el acceso
  { const pts = [];                                                                                         // puestos de defensa (pegados al muro bajo, mirando fuera)
    for (const b of [-9.6, -6.4, 6.4, 9.6]) pts.push([HD - 1.3, b, 0]);
    for (const sg of [-1, 1]) for (const a of [4.8, 1.6]) pts.push([a, sg * (HX - .75), sg * PI2]);
    pts.push([HD - 2.2, -2.6, 0], [HD - 2.2, 2.6, 0]);
    for (const b of [-10, 10]) pts.push([-HD + 1.25, b, Math.PI]);
    D.info.defense = [0, 1, 2, 3].map(k => ({ team: COMP.facRot(0, k), pts: pts.map(([a, b, yaw]) => { const [x, z] = at(a, b), [rx, rz] = R(k, x, z); return [rx, rz, yaw - k * PI2]; }) })); }
  /* puesto de clases: 6 chapas en fila dentro del refugio, delante del tabique (una por clase); al pisarla se cambia de clase y de equipo (src/clases.js). Misma disposición en los 4 refugios. */
  D.info.classPads = [0, 1, 2, 3].map(k => ({ team: COMP.facRot(0, k), pts: [-8.5, -5.1, -1.7, 1.7, 5.1, 8.5].map(b => { const [x, z] = at(-.8, b), [rx, rz] = R(k, x, z); return [+rx.toFixed(2), +rz.toFixed(2)]; }) }));
  /* zona de depósito: junto a la entrada interior (delante del tabique, entre el portón y las chapas de clase); descarga automática del material de la mochila. Mismo sitio en los 4 refugios. */
  D.info.depositZones = [0, 1, 2, 3].map(k => { const [x, z] = at(4.1, 0), [rx, rz] = R(k, x, z); return { team: COMP.facRot(0, k), x: +rx.toFixed(2), z: +rz.toFixed(2), r: 2.4, rot: -k * PI2 }; });
  D.info.refugeRects = D.refuges.map(r => ({ fac: r.fac, x: r.x, z: r.z, hx: r.w / 2 + .6, hz: r.d / 2 + .6 }));
  place('REF', 'Refugio', RX, RZ); zone('Refugio', RX - HX, RZ - HD, RX + HX, RZ + HD);
  /* ---------- 2. Plaza Mayor (centro exacto): 4 cuadros de adoquín en las esquinas del cruce, cada uno con el mismo campamento ---------- */
  surf('cobble', -30.1, -30.1, 39.8, 39.8);
  COMP.camp(D, { x: -30, z: -33, seed: 7002 });
  COMP.put(D, 'kiosk', -44, -18, 0); COMP.put(D, 'busStop', -30, -12.2, 0); COMP.put(D, 'floodlight', -13, -13, 0);
  for (const dx of [-40, -30, -20]) { COMP.put(D, 'shutter', dx - 2, -49.2, 0); COMP.put(D, 'glassPane', dx + 2.6, -49.2, 0); }
  COMP.reserve(D, -30.1, -30.1, 19.9, 19.9, 'plaza');
  D.info.places.push({ id: 'PLAZA', name: 'Plaza Mayor (objetivo central)', x: 0, z: 0, fac: -1 }); D.hot.push([-30, -30], [30, -30], [30, 30], [-30, 30]);
  zone('Plaza Mayor', -50, -50, 50, 50, 1);
  /* ---------- 2b. objetivos como zonas de combate: cada punto de captura tiene una pieza propia y cobertura repartida a varias alturas y distancias ----------
     ringPut coloca una lista [tipo, dx, dz, giro, opciones] alrededor de un centro (con la simetría activa: se copia a los otros lados). Lo que no cabe se omite. */
  const ringPut = (cx, cz, list) => { let n = 0; for (const [t, dx, dz, g, o] of list) if (COMP.put(D, t, cx + dx, cz + dz, g || 0, o, .15)) n++; return n; };
  /* Plaza Mayor: glorieta con monumento indestructible en el centro del cruce y un molinillo de cobertura baja y alta alrededor (calles de 14 y 9 m: nada cierra el paso a menos de 3 m) */
  COMP.put(D, 'monument', 0, 0, 0, null, .2);
  ringPut(0, 0, [
    ['jersey', 5.6, 3.1, 0], ['jersey', 3.1, -5.6, H], ['car', 11.2, -3.2, 0], ['car', 3.4, 11.4, H],                          // anillo interior (se repite girado 4 veces)
    ['planter', 8.4, 9.4, 0], ['planter', 10.6, 8.2, H], ['sandbags', 7.4, 6.2, 0], ['blocks', 9.4, 12.2, 0],                  // rincones del cruce (aceras)
    ['bench', 14.2, 4.8, H], ['crateS', 12.4, 7.6, 0], ['barrier', 6.0, 11.0, H], ['jersey', 14.5, -8.2, 0],
    ['jersey', 9.8, 4.6, 0], ['stall', 15.8, 11.2, 0], ['crate', 5.2, 9.4, 0], ['barrelFuel', 13.4, 6.2, 0], ['palletBoxes', 16.4, 7.4, 0]]);   // barril de combustible: una explosión en cadena también es táctica
  /* ---------- 3. retenes (antes que los edificios, para que tengan sitio): media avenida, y la ronda exterior a la salida de cada refugio, con torre ---------- */
  const rb = (r, x, z, extra) => { const n = COMP.nearest(r, x, z); COMP.roadblock(D, Object.assign({ road: r, s: n.s, seed: ++sd }, extra || {})); place('RET', 'Retén', n.q.x, n.q.z); };
  rb(RD('z', 0, -300), 0, P(-312));
  rb(RD('x', -375, -200), P(-200), P(-375), { tower: true, level: 2, fac: 0, side: 1 });
  rb(RD('z', -375, -200), P(-375), P(-200), { tower: true, level: 2, fac: 0, side: -1 });
  /* ---------- 4. objetivos de borde (comunes a dos facciones vecinas; simetría de 180°) ---------- */
  withSym(2, () => {
    // Fábrica (norte y sur): recinto de hierro en el centro con portón a la avenida, dos naves a los lados, dos patios de carga detrás y una pasarela
    surfP('concrete', 0, -438.5, 246, 113, 2);
    COMP.compound(D, { at: [P(3), P(-385)], side: -1, level: 3, w: 40, d: 28, seed: 8003, n: 10 });
    for (const x of [-70, 70]) front('warehouse', 'x', -375, 8, x, -1);
    COMP.yard(D, { x: P(-70), z: P(-458), w: 30, d: 22, seed: 7001, n: 10, gateSide: 1 }); COMP.yard(D, { x: P(70), z: P(-458), w: 30, d: 22, seed: 7004, n: 10, gateSide: 1 });
    COMP.footbridge(D, { x: 0, z: P(-484), axis: 'x' });
    place('FAB', 'Fábrica', 0, P(-425), 2); hot(0, P(-425), 2); zoneP('Fábrica', -125, -500, 125, -379, 2);
    /* patio de carga: cuatro contenedores en molinillo (paso de 3,5 m entre ellos), barreras bajas en el centro, carretillas y palés en el anillo exterior */
    ringPut(0, P(-425), [
      ['container', -8.5, -3.5, 0], ['container', 8.5, 3.5, 0], ['container', -3, 9, H], ['container', 3, -9, H],
      ['jersey', 3.6, -2.4, 0], ['jersey', -3.6, 2.4, 0], ['jersey', 2.4, 3.6, H], ['jersey', -2.4, -3.6, H],
      ['sandbags', 6.4, -6.6, 0], ['sandbags', -6.4, 6.6, 0], ['forklift', 12.5, -4.5, H], ['forklift', -12.5, 4.5, H],
      ['palletBoxes', 5.6, 8.6, 0], ['palletBoxes', -5.6, -8.6, 0], ['crate', 11, 9, 0], ['crate', -11, -9, 0], ['barrel', 8.4, 0.2, 0], ['barrel', -8.4, -0.2, 0], ['cage', 0.5, 13, 0], ['cage', -0.5, -13, 0]]);
    // Estación y supermercado (oeste y este): supermercado a la ronda, aparcamientos a ambos lados, estación detrás
    surfP('concrete', -438.5, 0, 113, 246, 2);
    COMP.building(D, { kind: 'super', x: P(-392.5), z: 0, rot: H });                                  // a la ronda exterior, frente al final de la Avenida Mayor
    for (const lz0 of [-40, 40]) { const lz = P(lz0); for (const k of KS(2)) { const [a, b] = R(k, P(-403), lz); D.lots.push({ x: a, z: b, w: 40, d: 24 }); }
      for (let i = 0; i < 6; i++) COMP.put(D, 'car', P(-418) + i * 6, lz + (i % 2 ? -4 : 4), H, null, .1); COMP.reserve(D, P(-403), lz, 20, 12, 'aparcamiento'); }
    COMP.building(D, { kind: 'station', x: P(-458), z: 0, rot: H });
    place('EST', 'Estación y supermercado', P(-430), 0, 2, NAMES2W); hot(P(-430), 0, 2); zoneP('Estación y supermercado', -500, -125, -379, 125, 2, NAMES2W);
    /* andén y aparcamiento: autobuses siniestrados como muros largos, quioscos, marquesinas y bancos para cubrirse, y barreras bajas para cruzar entre ellos */
    ringPut(P(-430), 0, [
      ['wreckBus', -6, -9, H], ['wreckBus', 6, 9, H], ['kiosk', 0.5, -4.5, 0], ['kiosk', -0.5, 4.5, 0], ['busStop', -10.5, 0, H], ['busStop', 10.5, 0, H],
      ['jersey', -3.4, 1.0, H], ['jersey', 3.4, -1.0, H], ['jersey', 8.5, -6.5, 0], ['jersey', -8.5, 6.5, 0],
      ['planter', -4.6, -11.0, 0], ['planter', 4.6, 11.0, 0], ['waitSeat', -7.8, 5.2, 0], ['waitSeat', 7.8, -5.2, 0], ['waitSeat', 3.2, -7.8, 0], ['waitSeat', -3.2, 7.8, 0],
      ['crate', 12, 5, 0], ['crate', -12, -5, 0], ['dumpster', 6.5, -12, 0], ['dumpster', -6.5, 12, 0]]);
  });
  /* ---------- 5. objetivos y edificios propios de cada facción (cuarto Azul; se copia a los otros tres) ---------- */
  // comercios junto a la plaza: clínica a la Avenida Mayor, mercado a la Avenida Norte-Sur
  { const b = front('clinic', 'x', 0, 14, -80, -1); if (b) { place('CLI', 'Clínica', b.x, b.z); hot(b.x, b.z - 10); } }
  front('market', 'z', 0, 14, -80, -1);
  // casco: farmacia (a la Avenida Norte-Sur) y tienda (a la Avenida Mayor)
  { const b = front('pharm', 'z', 0, 14, -187, -1); if (b) { place('FAR', 'Farmacia', b.x, b.z); hot(b.x - 10, b.z); } }
  { const b = front('mini', 'x', 0, 14, -187, -1); if (b) { place('TIE', 'Tienda', b.x, b.z); hot(b.x, b.z - 10); } }
  // puesto avanzado (esquina de la ronda interior): gasolinera a la ronda y recinto de piedra con torre
  { const gc = front('gascanopy', 'x', -250, 11, -160, 1, { reserve: false, pad: 0 }); if (gc) for (const dx of [-5, 0, 5]) COMP.put(D, 'pump', gc.x + dx, gc.z, 0); front('gasshop', 'x', -250, 11, -205, 1);
    const c = COMP.compound(D, { at: [P(-187), P(-130)], side: -1, level: 2, w: 36, d: 26, seed: 8002, n: 9,
      fill: [['jersey', -3.6, -3.4, 0], ['jersey', 3.6, 3.4, 0], ['jersey', 3.4, -3.6, H], ['jersey', -3.4, 3.6, H], ['sandbags', 0, -6.4, 0], ['sandbags', 0, 6.4, 0], ['sandbags', -6.6, 0, H], ['sandbags', 6.6, 0, H],
        ['container', 9.5, -7, 0], ['container', -9.5, 7, 0], ['crate', 7.4, 5.6, 0], ['crate', -7.4, -5.6, 0], ['barrier', 5.8, -2, H], ['barrier', -5.8, 2, H], ['barrelFuel', 8.4, 1, 0], ['palletBoxes', -8.4, -1.2, 0], ['crateS', 2.4, 8.6, 0], ['crateS', -2.4, -8.6, 0]] }); if (c) { place('PUE', 'Puesto avanzado', c.x, c.z); hot(c.x, c.z); } }
  // granjas (bandas exteriores): recinto de madera a la ronda exterior, casas y campo de cultivo detrás
  { const c1 = COMP.compound(D, { at: [P(-187), P(-380)], side: -1, level: 1, w: 30, d: 22, seed: 8001, n: 7 }); if (c1) { place('GRA', 'Granja', c1.x, c1.z); hot(c1.x, c1.z); }
    const c2 = COMP.compound(D, { at: [P(-380), P(-187)], side: 1, level: 1, w: 30, d: 22, seed: 8004, n: 7 }); if (c2) { place('GRA', 'Granja', c2.x, c2.z); hot(c2.x, c2.z); }
    surfP('dirt', -187, -458, 104, 56); surfP('dirt', -458, -187, 56, 104);
    for (const x of [-232, -142]) front('house', 'x', -375, 8, x, -1); for (const z of [-232, -142]) front('house', 'z', -375, 8, z, -1);
    zoneP('Granja 1', -250, -500, -125, -379); zoneP('Granja 2', -500, -250, -379, -125); }
  // aldea (entre las dos rondas, en la esquina): subestación vallada, torre en el cruce y casas a sus dos calles
  { const b = COMP.building(D, { kind: 'substation', x: P(-344), z: P(-346), rot: 0 }); if (b) { COMP.fenceRect(D, { x: P(-344), z: P(-344), w: 28, d: 22, gateSide: 1 }); place('SUB', 'Subestación', P(-344), P(-346)); }
    COMP.towerPost(D, { x: P(-299), z: P(-299), level: 1, seed: 960 }); place('ALD', 'Aldea (cruce)', P(-312), P(-312));
    zoneP('Aldea', -375, -375, -250, -250); }
  /* ---------- 6. casas: filas a lo largo de las calles, con la puerta a la calle ---------- */
  let nh = 0; const ST = 26;                                                                             // parcelas de 26 m: casa, jardín trasero y coche delante
  nh += row('x', -312.5, 7, -1, -292, -140, ST) + row('x', -312.5, 7, 1, -292, -140, ST) + row('z', -312.5, 7, -1, -292, -140, ST) + row('z', -312.5, 7, 1, -292, -140, ST);   // aldea, a sus dos calles
  nh += row('x', -250, 11, -1, -236, -140, ST) + row('z', -250, 11, -1, -236, -140, ST);                                                                                   // aldea, a la ronda interior
  nh += row('x', -375, 8, 1, -104, -24, ST) + row('x', -250, 11, -1, -104, -24, ST) + row('z', -125, 7, 1, -352, -268, ST) + row('z', 0, 14, -1, -352, -268, ST);         // residencial 1
  nh += row('z', -375, 8, 1, -104, -24, ST) + row('z', -250, 11, -1, -104, -24, ST) + row('x', -125, 7, 1, -352, -268, ST) + row('x', 0, 14, -1, -352, -268, ST);         // residencial 2
  nh += row('x', -250, 11, 1, -104, -24, ST) + row('x', -125, 7, -1, -104, -24, ST) + row('z', -125, 7, 1, -230, -146, ST);                                                // casco 1
  nh += row('z', -250, 11, 1, -104, -24, ST) + row('z', -125, 7, -1, -104, -24, ST) + row('x', -125, 7, 1, -230, -146, ST) + row('x', 0, 14, -1, -236, -140, ST);          // casco 2
  nh += row('z', -125, 7, 1, -104, -52, ST) + row('x', -125, 7, 1, -104, -52, ST) + row('z', -125, 7, -1, -236, -150, ST);                                                 // comercios y puesto avanzado
  D.nHouses = nh * 4;
  /* jardines traseros (árboles instanciados: casi gratis de dibujar) y un coche aparcado delante de cada dos casas, en el carril de la acera */
  const GT = [];
  { const f = OBJ.footprint('house', 0, {});
    LOTS.forEach((L, i) => {
      const back = L.w / 2 + SET + 2 * f.hz + 7, at = (along, off) => L.axis === 'x' ? [along, L.c + L.sd * off] : [L.c + L.sd * off, along];
      for (const [da, dd] of [[-5, 0], [5, 5]]) { const [x, z] = at(L.a + da + (rng() - .5) * 2, back + dd + rng() * 2); if (D.RI.gap(x, z) > 9 && D.occ.every(o => Math.abs(o.x - x) > o.hx + 3 || Math.abs(o.z - z) > o.hz + 3) && GT.every(t => Math.hypot(t[0] - x, t[1] - z) > 6)) GT.push([x, z, +(.75 + rng() * .35).toFixed(2)]); }
      if (i % 2 === 0) { const lane = L.w / 2 - 1.3, [x, z] = at(L.a + 6, lane); COMP.put(D, 'car', x, z, L.axis === 'x' ? (L.sd > 0 ? 0 : PI) : (L.sd > 0 ? -H : H), null, .3); }
    });
    for (const t of GT) for (const k of KS(4)) { const [a, b] = R(k, t[0], t[1]); D.trees.push([+a.toFixed(1), +b.toFixed(1), t[2]]); } }
  zoneP('Residencial 1', -125, -375, 0, -250); zoneP('Residencial 2', -375, -125, -250, 0); zoneP('Puesto avanzado', -250, -250, -125, -125);
  zoneP('Casco 1 (farmacia)', -125, -250, 0, -125); zoneP('Casco 2 (tienda)', -250, -125, -125, 0); zoneP('Comercios', -125, -125, 0, 0);
  /* ---------- 7. atascos y mobiliario urbano (sólo en las calles del cuarto Azul: al girar cubren todas) ---------- */
  const CC = RD('z', 0, -300), IRN = RD('x', -250, 0), ORN = RD('x', -375, -200), LW = RD('z', -125, -300), LE = RD('z', 125, -300), AZ = RD('x', -312.5, -200), AX = RD('z', -312.5, -200);
  for (const [s0, s1] of [[8, 112], [136, 232], [262, 318]]) COMP.jam(D, { road: CC, s0: A(s0), s1: A(s1), seed: ++sd });
  for (const [s0, s1] of [[25, 118], [142, 232]]) COMP.jam(D, { road: IRN, s0: A(s0), s1: A(s1), gap: [14, 26], seed: ++sd });
  COMP.jam(D, { road: ORN, s0: A(160), s1: A(312), gap: [16, 28], seed: ++sd });
  COMP.street(D, { road: CC, s0: 6, s1: A(362), every: 30, seed: ++sd }); COMP.street(D, { road: IRN, every: 40, seed: ++sd }); COMP.street(D, { road: ORN, s0: A(90), every: 50, seed: ++sd });
  for (const r of [LW, LE]) COMP.street(D, { road: r, s0: 6, s1: A(370), every: 45, seed: ++sd });
  for (const r of [AZ, AX]) COMP.street(D, { road: r, every: 40, seed: ++sd });
  COMP.fenceRun(D, { road: AZ, side: -1, s0: 14, s1: A(236) });                                             // vallas de huerto en la calle de la aldea
  /* ---------- 8. nidos de zombis (en el interior de las manzanas y en los bosques) ---------- */
  for (const [x, z, nm] of [[-62, -312, 'residencial 1'], [-312, -62, 'residencial 2'], [-330, -448, 'bosque 1'], [-448, -330, 'bosque 2'], [-62, -187, 'casco']]) {
    const w = spot(P(x), P(z)); if (w) { hot(w[0], w[1]); COMP.scatter(D, { x: w[0], z: w[1], r: 12, n: 8, seed: ++sd, types: ['crate', 'crateS', 'barrier', 'blocks', 'pallet', 'barrel'] }); place('NIDO', 'Nido de zombis (' + nm + ')', w[0], w[1]); } }
  /* ---------- 8b. relleno táctico de cada zona (cuarto Azul; COMP lo copia girado a los otros tres) ----------
     Que ninguna manzana sea un campo abierto: líneas de vallas que parten los patios (con pasos), barricadas improvisadas (coche cruzado, bloques y sacos),
     arboledas, contenedores y restos; vallas de huerto y de campo; campamentos abandonados en el bosque; carga apilada en la Fábrica y la Estación. */
  { const okPt = (x, z, c) => D.RI.gap(x, z) > (c || 5) && free(x, z, 1.5);
    const rp = (z, m) => { for (let t = 0; t < 50; t++) { const x = z.x0 + m + rng() * (z.x1 - z.x0 - 2 * m), zz = z.z0 + m + rng() * (z.z1 - z.z0 - 2 * m); if (okPt(x, zz)) return [x, zz]; } return null; };
    const fenceLine = (x0, z0, x1, z1) => { const X = Math.abs(x1 - x0) >= Math.abs(z1 - z0), L = X ? x1 - x0 : z1 - z0, n = Math.floor(Math.abs(L) / 2.25);
      let gapLeft = 0, next = 3 + Math.floor(rng() * 6); for (let i = 0; i < n; i++) { if (gapLeft > 0) { gapLeft--; continue; } if (--next <= 0) { gapLeft = 1 + (rng() < .4 ? 1 : 0); next = 5 + Math.floor(rng() * 6); continue; } const a = (X ? x0 : z0) + Math.sign(L) * (1.1 + i * 2.25), x = X ? a : x0, z = X ? z0 : a; if (D.RI.gap(x, z) > 4 && free(x, z, .3)) COMP.put(D, 'fence', x, z, X ? 0 : H, null, .05); } };   // pasos de 2,3–4,5 m a distancias irregulares (no un ritmo medido)
    const barricade = (x, z) => { const rot = rng() < .5 ? 0 : H, ax = rot ? 0 : 1, az = rot ? 1 : 0; if (!COMP.put(D, 'car', x, z, rot, null, .3)) return;
      for (const sg of [-1, 1]) COMP.put(D, rng() < .5 ? 'blocks' : 'barrier', x + ax * sg * 3.3, z + az * sg * 3.3, rot, null, .1);
      for (const sg of [-1, 1]) COMP.put(D, 'sandbags', x + az * sg * 1.6 + ax * sg * 1.2, z + ax * sg * 1.6 + az * sg * 1.2, rot, null, .1); };
    const grove = (x, z, n) => { for (let i = 0; i < n; i++) { const a = rng() * 6.28, r = 3 + rng() * 6, tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r; if (D.RI.gap(tx, tz) > 8 && free(tx, tz, 2.5) && GT.every(t => Math.hypot(t[0] - tx, t[1] - tz) > 5)) GT2.push([tx, tz, +(.8 + rng() * .3).toFixed(2)]); } };
    const GT2 = [], SC = (x, z, types, n, r) => COMP.scatter(D, { x, z, r: r || 6, n: n || 5, seed: ++sd, types });
    const GARDEN = ['wheelie', 'pallet', 'crateS', 'barrel', 'fence', 'bench'], DEBRIS = ['crate', 'crateS', 'pallet', 'palletBoxes', 'barrel', 'blocks', 'barrier', 'dumpster'];
    for (const zn of D.info.zones.filter(z => / · Azul$/.test(z.name))) {
      const base = zn.name.split(' · ')[0], cx = (zn.x0 + zn.x1) / 2, cz = (zn.z0 + zn.z1) / 2, W = zn.x1 - zn.x0, Dd = zn.z1 - zn.z0;
      if (/^Residencial/.test(base)) {
        if (W >= Dd) fenceLine(zn.x0 + 14, cz, zn.x1 - 14, cz); else fenceLine(cx, zn.z0 + 14, cx, zn.z1 - 14);      // parte los patios traseros
        grove(cx + (rng() - .5) * 20, cz + (rng() - .5) * 20, 7);
        for (let k = 0; k < 3; k++) { const q = rp(zn, 12); if (q) SC(q[0], q[1], GARDEN, 4, 5); }
        for (let k = 0; k < 2; k++) { const q = rp(zn, 14); if (q) COMP.put(D, 'car', q[0], q[1], rng() < .5 ? 0 : H, null, .4); }
      } else if (/^Casco/.test(base)) {
        if (W >= Dd) fenceLine(zn.x0 + 14, cz + 8, zn.x1 - 14, cz + 8); else fenceLine(cx + 8, zn.z0 + 14, cx + 8, zn.z1 - 14);
        for (let k = 0; k < 3; k++) { const q = rp(zn, 14); if (q) barricade(q[0], q[1]); }
        for (let k = 0; k < 3; k++) { const q = rp(zn, 12); if (q) SC(q[0], q[1], DEBRIS, 5, 6); }
        grove(cx, cz, 4);
      } else if (/^Comercios/.test(base)) {
        for (let k = 0; k < 2; k++) { const q = rp(zn, 14); if (q) barricade(q[0], q[1]); }
        for (let k = 0; k < 2; k++) { const q = rp(zn, 14); if (q) { COMP.put(D, 'stall', q[0], q[1], 0, null, .3); SC(q[0], q[1] + 4, ['cart', 'crate', 'crateS', 'palletBoxes'], 4, 4); } }
        const q = rp(zn, 12); if (q) SC(q[0], q[1], DEBRIS, 6, 7);
      } else if (/^Aldea/.test(base)) {
        fenceLine(zn.x0 + A(70), zn.z0 + 14, zn.x0 + A(70), zn.z0 + A(54)); fenceLine(zn.x0 + A(80), zn.z0 + A(84), zn.x1 - 12, zn.z0 + A(84));   // huertos
        for (let k = 0; k < 4; k++) { const q = rp(zn, 10); if (q) SC(q[0], q[1], ['pallet', 'palletBoxes', 'barrel', 'cage', 'crate', 'wheelie'], 5, 5); }
        grove(zn.x0 + A(95), zn.z0 + A(30), 6);
      } else if (/^Puesto avanzado/.test(base)) {
        for (let k = 0; k < 3; k++) { const q = rp(zn, 14); if (q) barricade(q[0], q[1]); }
        for (const [dx, dz, f] of [[-22, -18, 'n'], [22, -18, 'n'], [0, 26, 's']]) { const x = cx + dx, z = cz + dz; if (okPt(x, z, 4)) COMP.nest(D, { x, z, face: f }); }
      } else if (/^Granja/.test(base)) {
        const fq = (x, z, w, d) => { const a = P(x - w / 2), b = P(x + w / 2), c = P(z - d / 2), e = P(z + d / 2); return { x: (a + b) / 2, z: (c + e) / 2, w: b - a, d: e - c }; };
        const field = zn.name.startsWith('Granja 1') ? fq(-187, -458, 104, 56) : fq(-458, -187, 56, 104);
        const fx0 = field.x - field.w / 2 - 1.5, fx1 = field.x + field.w / 2 + 1.5, fz0 = field.z - field.d / 2 - 1.5, fz1 = field.z + field.d / 2 + 1.5;
        if (field.w > field.d) { fenceLine(fx0, fz1, fx1, fz1); fenceLine(fx0, fz0, fx0, fz1); } else { fenceLine(fx1, fz0, fx1, fz1); fenceLine(fx0, fz0, fx1, fz0); }   // cercado del campo (dos lados, con pasos)
        for (let k = 0; k < 3; k++) { const q = rp(zn, 8); if (q) SC(q[0], q[1], ['pallet', 'palletBoxes', 'cage', 'barrel', 'crate'], 5, 5); }
      } else if (/^Bosque/.test(base)) {
        for (let k = 0; k < 2; k++) { const q = rp(zn, 12); if (q) SC(q[0], q[1], ['crate', 'crateS', 'barrel', 'blocks', 'pallet', 'sandbags'], 6, 5); }   // campamentos abandonados
      }
    }
    for (const t of GT2) for (const k of KS(4)) { const [a, b] = R(k, t[0], t[1]); D.trees.push([+a.toFixed(1), +b.toFixed(1), t[2]]); }
    withSym(2, () => {                                                                // objetivos de borde: más cobertura de carga
      for (const [x, z] of [[-45, -405], [45, -405], [0, -470], [-100, -440], [100, -440]]) SC(P(x), P(z), ['palletBoxes', 'pallet', 'crate', 'crateS', 'forklift', 'barrel', 'cage'], 6, 7);
      for (const [x, z] of [[-420, -80], [-420, 80], [-480, -60], [-480, 60]]) SC(P(x), P(z), ['crate', 'crateS', 'pallet', 'palletBoxes', 'barrel', 'dumpster', 'cart'], 5, 6);
    });
  }
  /* ---------- 8c. RITMO (cuarto Azul; COMP lo copia girado): algo interesante cada 50–70 m andando ----------
     Carreteras tácticas: atascos en todas las calles (se avanza de coche en coche) y accidentes en la mitad de los cruces. Lugares con historia (control
     militar, convoy emboscado, hospital de campaña, casa atrincherada, campamento, carga abandonada, restos con nido), cada uno con una caja de botín.
     Al final (tras los bosques) se garantiza cobertura: ningún punto transitable a más de ~9 m de algo tras lo que cubrirse. */
  const zoneAt = (x, z) => { const q = D.info.zones.find(q => / · Azul$/.test(q.name) && x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1); return q ? q.name.split(' · ')[0] : ''; };
  const okP = (x, z, m, rg) => Math.abs(x) < half - 10 && Math.abs(z) < half - 10 && free(x, z, m === undefined ? 2 : m) && D.RI.gap(x, z) > (rg === undefined ? 4 : rg);
  const nearOk = (x, z, R0, m, rg) => { for (let r = 0; r <= R0; r += 2) for (let a = rng() * 6.28, k = 0; k < 12; k++, a += .52) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (okP(px, pz, m, rg)) return [px, pz]; } return null; };
  const PUT = (t, x, z, g, o) => COMP.put(D, t, x, z, g || 0, o, .1);
  const LOOT = ['supplyAmmo', 'supplyMed', 'supplyMat']; let nLoot = 0;
  const loot = (x, z, t) => { const q = nearOk(x, z, 8, 1, 3); if (q && PUT(t || LOOT[nLoot++ % 3], q[0], q[1], rng() < .5 ? 0 : H)) return true; return false; };
  D.info.pois = []; const poi = (name, x, z) => { for (const k of KS(4)) { const [a, b] = R(k, x, z); D.info.pois.push({ name, x: Math.round(a), z: Math.round(b) }); } };
  { // carreteras tácticas
    for (const r of [LW, LE]) COMP.jam(D, { road: r, s0: 12, s1: 360, gap: [10, 18], extras: .35, seed: ++sd });
    for (const r of [AZ, AX]) COMP.jam(D, { road: r, s0: 12, s1: 230, gap: [12, 20], extras: .3, seed: ++sd });
    COMP.jam(D, { road: ORN, s0: 20, s1: 150, gap: [14, 22], seed: ++sd });
    for (const nd of D.info.nodes) { if (!(nd.x < -1 && nd.z <= 0) || rng() < .45) continue;                   // accidente en el cruce (uno de cada dos), dejando paso
      if (Math.hypot(nd.x - RX, nd.z - RZ) < 60 || Math.hypot(nd.x, nd.z) < 20) continue;
      const sx = rng() < .5 ? -1 : 1, sz = rng() < .5 ? -1 : 1;
      if (PUT('car', nd.x + sx * 5.5, nd.z + sz * 1.6, 0) | PUT('car', nd.x + sx * 1.6, nd.z + sz * 5.8, H)) {
        COMP.scatter(D, { x: nd.x + sx * 4, z: nd.z + sz * 4, r: 2.5, n: 2, seed: ++sd, types: ['barrier', 'crateS', 'barrel', 'blocks'] }); poi('Accidente', nd.x, nd.z); } }
  }
  { // tácticas de calle: cobertura cada ≤ ~14 m a los lados y un rompe-líneas cada ~50 m en TODAS las calles (misma disposición en las calles idénticas)
    const skipRd = (x, z) => D.refuges.some(r => Math.hypot(x - r.x, z - r.z) < 70) || D.info.places.some(q => ['PLAZA', 'FAB', 'EST', 'PUE'].includes(q.id) && Math.hypot(x - q.x, z - q.z) < 26);
    let nRoad = 0; withSym(1, () => { for (const r of D.roads) nRoad += COMP.roadTactics(D, { road: r, nodes: D.info.nodes, skip: skipRd }); }); D.info.roadTactics = nRoad;
  }
  { // lugares con historia en una rejilla de ~62 m por todo el cuarto
    const taken = D.info.places.filter(p => p.fac === 0 || p.fac === -1).map(p => [p.x, p.z]).concat([[RX, RZ]]);
    const BUILD = {
      control(x, z) { const n = COMP.roadNear(D, x, z, 26); if (!n) return false; COMP.roadblock(D, { road: n.road, s: n.s, seed: ++sd }); loot(n.q.x, n.q.z, 'supplyAmmo'); return 'Control militar'; },
      convoy(x, z) { const n = COMP.roadNear(D, x, z, 26); if (!n) return false; const k = COMP.jam(D, { road: n.road, s0: Math.max(4, n.s - 16), s1: n.s + 16, gap: [5.5, 8], extras: .7, types: ['crate', 'crateS', 'barrel', 'barrelFuel', 'palletBoxes'], seed: ++sd }); if (!k) return false; loot(n.q.x, n.q.z, 'supplyAmmo'); return 'Convoy emboscado'; },
      hospital(x, z) { const q = nearOk(x, z, 20, 6, 6); if (!q) return false; const [cx, cz] = q, g = rng() < .5 ? 0 : H; let n = 0;
        for (let i = 0; i < 3; i++) n += PUT('cot', cx + (g ? 0 : (i - 1) * 2.4), cz + (g ? (i - 1) * 2.4 : 0), g) ? 1 : 0; if (!n) return false;
        PUT('supplyMed', cx + (g ? 2.4 : 0), cz + (g ? 0 : 2.4), 0); PUT('floodlight', cx - 4, cz - 4, 0); for (const [dx, dz] of [[-5, 0], [5, 0], [0, -5], [0, 5]]) if (rng() < .7) PUT(rng() < .5 ? 'barrier' : 'sandbags', cx + dx, cz + dz, dx ? H : 0);
        return 'Hospital de campaña'; },
      trinchera(x, z) { const q = nearOk(x, z, 20, 5, 6); if (!q) return false; const f = ['n', 's', 'e', 'w']; COMP.nest(D, { x: q[0], z: q[1], face: f[Math.floor(rng() * 4)] }); COMP.nest(D, { x: q[0] + 6, z: q[1] + 3, face: f[Math.floor(rng() * 4)] });
        COMP.scatter(D, { x: q[0] + 3, z: q[1] - 3, r: 4, n: 3, seed: ++sd, types: ['blocks', 'crate', 'barrier'] }); loot(q[0] + 2, q[1] + 1); return 'Posición atrincherada'; },
      campamento(x, z) { const q = nearOk(x, z, 20, 8, 7); if (!q) return false; const n = COMP.camp(D, { x: q[0], z: q[1], seed: ++sd }); if (!n) return false; loot(q[0], q[1] + 7, 'supplyMat'); return 'Campamento abandonado'; },
      carga(x, z) { const q = nearOk(x, z, 20, 6, 6); if (!q) return false; COMP.scatter(D, { x: q[0], z: q[1], r: 7, n: 8, seed: ++sd, types: ['palletBoxes', 'pallet', 'cage', 'crate', 'crateS', 'barrel', 'cart'] }); PUT('forklift', q[0] + 5, q[1] - 4, rng() < .5 ? 0 : H); loot(q[0], q[1], 'supplyMat'); return 'Carga abandonada'; },
      restos(x, z) { const q = nearOk(x, z, 20, 4, 5); if (!q) return false; COMP.scatter(D, { x: q[0], z: q[1], r: 6, n: 7, seed: ++sd, types: ['crate', 'crateS', 'pallet', 'palletBoxes', 'barrel', 'blocks', 'barrier', 'dumpster'] }); COMP.nest(D, { x: q[0] + 4, z: q[1] + 4, face: 's' }); loot(q[0], q[1]); return 'Restos de una defensa'; },
    };
    const pick = (zn, road) => road ? (rng() < .5 ? 'convoy' : 'control')
      : /^Residencial/.test(zn) ? (rng() < .5 ? 'trinchera' : 'restos') : /^Casco|^Comercios/.test(zn) ? (rng() < .55 ? 'hospital' : 'trinchera')
      : /^Bosque/.test(zn) ? 'campamento' : /^Granja|^Aldea/.test(zn) ? (rng() < .5 ? 'carga' : 'campamento') : /^Fábrica|^Estación/.test(zn) ? 'carga' : 'restos';
    for (let gx = -(half - 30); gx <= -15; gx += 62 * ESC) for (let gz = -(half - 30); gz <= -15; gz += 62 * ESC) {
      const x = gx + (rng() - .5) * 24, z = gz + (rng() - .5) * 24;
      if (taken.some(t => Math.hypot(t[0] - x, t[1] - z) < 34) || Math.hypot(x - RX, z - RZ) < 55 || Math.hypot(x, z) < 55) continue;
      const zn = zoneAt(x, z), road = D.RI.gap(x, z) < 10 && !/^Bosque/.test(zn), kind = pick(zn, road), name = BUILD[kind](x, z);
      if (name) { poi(name, x, z); taken.push([x, z]); }
    }
  }
  /* ---------- 9. bosques propios (en L junto al refugio): árboles instanciados que esquivan calles, edificios y refugios ---------- */
  const FOR = [[-410, -495, -258, -386, 'Bosque 1'], [-495, -366, -386, -258, 'Bosque 2']].map(f => [P(f[0]), P(f[1]), P(f[2]), P(f[3]), f[4]]), ARB = ESC * ESC;
  const treeOk = (x, z) => D.RI.gap(x, z) > 10 && D.occ.every(o => Math.abs(o.x - x) > o.hx + 5 || Math.abs(o.z - z) > o.hz + 5);
  for (const [x0, z0, x1, z1, name] of FOR) { let n = 0; surf('forest', (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0); zone(name, x0, z0, x1, z1);
    for (const k of KS(4)) { const [a, b] = R(k, x0, z0), [c, d] = R(k, x1, z1); D.info.blocks.push({ name: name + ' · ' + FN[k], x0: Math.min(a, c), z0: Math.min(b, d), x1: Math.max(a, c), z1: Math.max(b, d) }); }
    /* bosque con estructura: 3 claros (anillo de rocas, troncos y arbustos) unidos por senderos sin árboles, ~260 árboles de tres especies (conífera, frondoso y seco) en rodales,
       y sotobosque (arbustos, rocas y troncos caídos) por todo el bosque: casi ningún punto queda a más de ~6 m de algo que cubra u oculte */
    const oc = D.occ.filter(o => o.x > x0 - 14 && o.x < x1 + 14 && o.z > z0 - 14 && o.z < z1 + 14);
    const okT = (x, z) => D.RI.gap(x, z) > 10 && oc.every(o => Math.abs(o.x - x) > o.hx + 5 || Math.abs(o.z - z) > o.hz + 5);
    const cl = []; for (let t = 0; t < 600 && cl.length < 3; t++) { const x = x0 + 16 + rng() * (x1 - x0 - 32), z = z0 + 16 + rng() * (z1 - z0 - 32); if (okT(x, z) && cl.every(c => Math.hypot(c[0] - x, c[1] - z) > 38)) cl.push([x, z]); }
    const trail = (x, z) => { for (let q = 0; q + 1 < cl.length; q++) { const [ax, az] = cl[q], [bx, bz] = cl[q + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1; const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); if (Math.hypot(x - (ax + dx * u), z - (az + dz * u)) < 2.4) return true; } return false; };
    const mine = [], sp = (x, z) => rng() < .05 ? 2 : (Math.sin(x * .045 + 1.3) + Math.cos(z * .06 + .7)) > .55 ? 1 : 0;
    for (let tr = 0; tr < 12000 && n < Math.round(260 * ARB); tr++) { const x = x0 + 6 + rng() * (x1 - x0 - 12), z = z0 + 6 + rng() * (z1 - z0 - 12); if (!okT(x, z) || cl.some(c => Math.hypot(c[0] - x, c[1] - z) < 10) || trail(x, z)) continue; if (mine.some(t => Math.hypot(t[0] - x, t[1] - z) < 5.2)) continue;
      const sc = +(.9 + rng() * .5).toFixed(2), spc = sp(x, z); mine.push([x, z]); for (const k of KS(4)) { const [a, b] = R(k, x, z); D.trees.push([+a.toFixed(1), +b.toFixed(1), sc, spc]); } n++; }
    for (const [cx, cz] of cl) ringPut(cx, cz, [['rockM', 6.4, 0.5, 0], ['rockS', -5.8, 2.8, 0], ['rockL', -1.5, -7.4, 0], ['log', 2.4, 6.0, 0], ['log', -6.4, -3.4, H], ['bush', 4.6, -4.8, 0], ['bush', -3.8, 5.0, 0], ['bush', 7.4, 4.2, 0], ['rockS', 1.6, -5.2, 0]]);
    let u = 0; const UT = ['bush', 'bush', 'bush', 'rockS', 'log', 'bush', 'rockM', 'log', 'bush', 'rockS', 'rockL'];
    for (let tr = 0; tr < 900 && u < Math.round(170 * ARB); tr++) { const x = x0 + 5 + rng() * (x1 - x0 - 10), z = z0 + 5 + rng() * (z1 - z0 - 10); if (D.RI.gap(x, z) < 8 || cl.some(c => Math.hypot(c[0] - x, c[1] - z) < 4.5) || trail(x, z) || D.trees.some(t => Math.abs(t[0] - x) < 2.6 && Math.abs(t[1] - z) < 2.6)) continue;
      if (COMP.put(D, UT[Math.floor(rng() * UT.length)], x, z, rng() < .5 ? 0 : H, null, .2)) u++; } }
  /* ---------- 10. cobertura garantizada (cuarto Azul, tras los bosques): ninguna celda transitable de 8 m a más de ~6 m de algo tras lo que cubrirse u ocultarse; las piezas son propias de cada zona ---------- */
  { const COV = ['crate', 'barrier', 'sandbags', 'blocks', 'palletBoxes', 'crate', 'barrier', 'dumpster', 'car', 'crateS'];
    const BYZ = { Bosque: ['bush', 'rockS', 'bush', 'log', 'rockM'], Granja: ['hedge', 'crateS', 'palletBoxes', 'hedge', 'barrel', 'rockS', 'bush'], Aldea: ['hedge', 'crateS', 'palletBoxes', 'bush', 'barrel', 'rockS'],
      Residencial: ['hedge', 'planter', 'bush', 'dumpster', 'wheelie', 'hedge', 'barrier'], Casco: ['barrier', 'jersey', 'dumpster', 'planter', 'blocks', 'car', 'crate'], Comercios: ['jersey', 'dumpster', 'stall', 'barrier', 'crate', 'planter'] };
    const isCov = o => !/^(reserva|plaza|aparcamiento|refugio|recinto)$/.test(o.t) && (o.hx > .45 || o.hz > .45);
    const covNear = (x, z, r) => D.occ.some(o => isCov(o) && Math.max(Math.abs(o.x - x) - o.hx, 0) ** 2 + Math.max(Math.abs(o.z - z) - o.hz, 0) ** 2 < r * r) || D.trees.some(t => (t[0] - x) ** 2 + (t[1] - z) ** 2 < r * r);
    const cells = []; for (let x = -(half - 5); x < 0; x += 8) for (let z = -(half - 5); z <= 0; z += 8) cells.push([x + 4, z + 4]);
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    let added = 0;
    for (const [x, z] of cells) { if (added >= Math.round(1100 * ARB)) break; if (x > -1 || z > -1 || !free(x, z, .5) || Math.hypot(x - RX, z - RZ) < 30 || covNear(x, z, 6)) continue;
      const q = (() => { for (let r = 0; r <= 5; r += 1.25) for (let a = rng() * 6.28, k = 0; k < 8; k++, a += .785) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (Math.abs(px) < half - 6 && Math.abs(pz) < half - 6 && free(px, pz, 1.2) && D.RI.gap(px, pz) > 1.5) return [px, pz]; } return null; })();
      const zn = zoneAt(x, z), L = BYZ[Object.keys(BYZ).find(k => zn.startsWith(k))] || COV;
      if (q && COMP.put(D, L[Math.floor(rng() * L.length)], q[0], q[1], rng() < .5 ? 0 : H, null, .1)) added++; }
    D.info.coverAdded = added * 4; }
  D.info.esc = ESC; delete D.sym;
  return D;
};

/* ===================== DOMINIO 5 vs 5 (M3, 150 × 90 m; modo Liga) =====================
   Dos bases (Azul al oeste, Rojo al este) y tres puntos: A junto a la base azul, B en el centro, C junto a la roja. Simetría de giro de 180° (D.sym = 2):
   se diseña la mitad oeste y se copia girada, así ningún bando tiene ventaja.
   Carriles: norte (avenida larga para fusiles, con un callejón trasero de flanqueo), centro (plazas A/B/C y un patio con puertas entre A y B) y sur
   (casas, tienda, farmacia y clínica con interior; callejón trasero). Miradores de tirador con vista a un punto y retirada a cubierto.
   Para la IA: D.info.perches (miradores por equipo), D.info.flanks (rutas de flanqueo por equipo) y D.info.doms (puntos). */
MAPA.data.M3 = function () {
  const rng = (a => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(20261203);
  const half = 75, HZ = 45, H = Math.PI / 2;
  const D = { half, halfZ: HZ, ground: 'grass', roads: [], surfaces: [], lots: [], refuges: [], buildings: [], objects: [], rails: [], hot: [], occ: [], trees: [], sym: 2, info: { roads: [], places: [], blocks: [], zones: [], nodes: [], perches: [], flanks: [] } };
  const R = COMP.rot, put = (t, x, z, g, o) => COMP.put(D, t, x, z, g || 0, o, .12);
  const surf = (t, x, z, w, d) => { for (const k of [0, 2]) { const [a, b] = R(k, x, z); D.surfaces.push({ t, x: a, z: b, w, d }); } };
  const both = (f, x, z, ...a) => { for (const k of [0, 2]) { const [px, pz] = R(k, x, z); f(k ? 1 : 0, px, pz, ...a); } };   // anota algo para cada equipo (el del este, girado)
  /* calles: avenida norte (mitad oeste) → girada, avenida sur (mitad este) */
  D.roads.push({ axis: 'x', c: -32, a0: -75, a1: -8, w: 8 }, { axis: 'x', c: 32, a0: 8, a1: 75, w: 8 }); D.RI = MAPA.roadIndex(D.roads);
  /* bases */
  D.refuges.push({ fac: 0, x: -67, z: 0, w: 10, d: 18, face: 'e', gate: 8, noWalls: true }, { fac: 1, x: 67, z: 0, w: 10, d: 18, face: 'w', gate: 8, noWalls: true });
  for (const z of [-7.6, -4.4, 5.2, 8.4]) put('wallLow1', -72.3, z, H, { fac: 0 });
  for (const x of [-70.4, -67.2, -64]) { put('wallLow1', x, -9.3, 0, { fac: 0 }); put('wallLow1', x, 9.3, 0, { fac: 0 }); }
  for (const z of [-6.5, 6.5]) COMP.nest(D, { x: -59.5, z, face: 'e' });
  COMP.reserve(D, -67, 0, 5.5, 9.6, 'refugio');
  /* puntos de dominio */
  for (const [code, name, x, z] of [['A', 'Plaza de la fuente', -38, -4], ['B', 'Cruce central', 0, 0], ['C', 'Plaza de la fuente', 38, 4]]) { D.info.places.push({ id: 'DOM', code, name: code + ' · ' + name + (code === 'A' ? ' (oeste)' : code === 'C' ? ' (este)' : ''), x, z, fac: -1 }); D.hot.push([x, z]); }
  surf('cobble', -38, -4, 20, 18); surf('concrete', 0, 0, 24, 20);
  /* A: plaza con fuente (quiosco), bancos, jardineras y sacos: se defiende desde varios lados */
  put('kiosk', -38, -4); put('planter', -44, -9); put('planter', -32, 1, H); put('bench', -43, 2); put('bench', -33, -10);
  COMP.nest(D, { x: -46, z: 2, face: 'e' }); put('barrier', -30.5, -9, H); put('crate', -31, 3.5); put('sandbags', -38, 5.5);
  /* B: palés y jaula en el centro (cobertura alta), coche cruzado y barreras: tres entradas */
  put('palletBoxes', 0, -1.2); put('palletBoxes', 0, 1.2); put('cage', -1.4, 0, H); put('car', -7, -6, H); put('barrier', 6, -5); put('crateS', 4, 5); put('blocks', -5, 6); put('busStop', 0, -9.5);
  /* carril norte (mitad oeste): avenida larga con coches y poca cobertura (tiradores) */
  for (const [x, lane] of [[-64, -1], [-52, 1], [-40, -1], [-28, 1], [-17, -1]]) put('car', x, -32 + lane * 1.9, 0);
  for (const x of [-58, -46, -33, -21, -12]) put(rng() < .5 ? 'sandbags' : 'barrier', x, -27.2, 0);
  for (const x of [-61, -49, -36, -24, -13]) put(rng() < .5 ? 'dumpster' : 'crate', x, -37.2, 0);
  /* callejón de flanqueo detrás de la avenida norte (z ≈ −41): vallas y contenedores que lo esconden */
  for (let x = -70, i = 0; x < -6; x += 2.2, i++) if (i % 6 !== 5) put('fence', x, -38.9, 0);
  for (const x of [-56, -40, -22]) put('dumpster', x, -42.5, 0);
  /* carril sur (mitad oeste): casas y tiendas con interior (combate cerrado), entradas hacia el centro; callejón trasero */
  COMP.building(D, { kind: 'house', x: -60, z: 33, rot: Math.PI, pad: .6 }); COMP.building(D, { kind: 'mini', x: -45, z: 33.5, rot: Math.PI, pad: .6 });
  COMP.building(D, { kind: 'pharm', x: -30, z: 33.5, rot: Math.PI, pad: .6 }); COMP.building(D, { kind: 'clinic', x: -12.5, z: 34.5, rot: Math.PI, pad: .4 });
  for (const [x, z, t] of [[-52.5, 27, 'crate'], [-37.5, 27, 'barrel'], [-67, 26, 'pallet'], [-22, 27.5, 'dumpster'], [-52.5, 40, 'wheelie'], [-37.5, 40.5, 'crateS'], [-4, 27, 'palletBoxes']]) put(t, x, z);
  /* centro: tapias con huecos entre la avenida y el centro; patio con puertas entre A y B (ruta interior); setos de valla hacia las casas */
  for (let x = -70.4, i = 0; x < -6; x += 3.2, i++) if (i % 3 !== 2) put(i % 4 === 0 ? 'wallLow1' : 'wall1', x, -21.5, 0);
  for (const [x, z, g] of [[-22.6, 7, 0], [-16.2, 7, 0], [-22.6, 17, 0], [-16.2, 17, 0], [-25.5, 10.2, H], [-25.5, 13.8, H], [-13.3, 10.2, H], [-13.3, 13.8, H]]) put('wall1', x, z, g);   // patio 12 × 10 con 4 puertas
  for (let x = -69, i = 0; x < -6; x += 2.2, i++) if (i % 4 !== 3 && (x < -27 || x > -12)) put('fence', x, 22, 0);
  for (const [x, z, t, g] of [[-50, -6, 'sandbags', H], [-50, 7, 'sandbags', H], [-24, -7, 'blocks', H], [-24, -1, 'barrier', H], [-62, -18, 'car', 0], [-31, -17, 'dumpster', 0], [-10, -16.5, 'palletBoxes', 0],
    [-58, 18, 'palletBoxes', 0], [-42, 17, 'car', 0], [-28, 19, 'crate', 0], [-8, 17.5, 'dumpster', 0], [-19, 12, 'crate', 0]]) put(t, x, z, g);
  /* ALTURAS (alturas.js): torres de tirador (2 por equipo, 4,2 m, rampa hacia su base) y dos plataformas de 2,8 m sobre el cruce central (una a cada lado de B).
     Cada estructura se anota girada para el otro equipo (la rampa, en sentido contrario). Los miradores de tirador están arriba (up). */
  D.towers = []; const ROTD = { w: 'e', e: 'w', n: 's', s: 'n' };
  const tower = (x, z, hx, hz, Y, dir, L) => { for (const k of [0, 2]) { const [a, b] = R(k, x, z); D.towers.push({ x: a, z: b, hx, hz, Y, dir: k ? ROTD[dir] : dir, L }); }
    const rx = { w: -1, e: 1 }[dir] || 0, rz = { n: -1, s: 1 }[dir] || 0, len = hx + L + 1.6; COMP.reserve(D, x + rx * (len - hx) / 2, z + rz * (len - hz) / 2, rx ? (len + hx) / 2 + .4 : hx + 1, rz ? (len + hz) / 2 + .4 : hz + 1, 'torre'); };
  const perch = (x, z, lx, lz) => { tower(x, z, 2, 2, 4.2, 'w', 7); const l = Math.hypot(lx - x, lz - z), px = x + (lx - x) / l * .8, pz = z + (lz - z) / l * .8;
    both((team, qx, qz) => { const [ax, az] = team ? R(2, lx, lz) : [lx, lz]; D.info.perches.push({ team, x: qx, z: qz, lx: ax, lz: az, up: true }); }, px, pz); };
  perch(-54, -24.6, -38, -4); perch(-20, -24.6, 0, 0);
  tower(0, -13.75, 2.6, 1.8, 2.8, 'w', 5.5);
  /* rutas de flanqueo por equipo (las del Rojo, giradas): callejón norte hacia B y patio interior hacia B */
  for (const path of [[[-60, -41], [-30, -41], [-8, -41], [-6, -19]], [[-48, 12], [-25, 12], [-19, 12], [-12, 12], [-6, 6]]]) for (const k of [0, 2]) D.info.flanks.push({ team: k ? 1 : 0, path: path.map(([x, z]) => R(k, x, z)) });
  /* cobertura garantizada (mitad oeste; se copia): nadie a más de 4,5 m de algo sólido tras lo que cubrirse */
  const COV = ['sandbags', 'barrier', 'palletBoxes', 'blocks', 'dumpster', 'crate', 'wallLow1', 'car', 'sandbags', 'palletBoxes'];
  const isCov = o => !/^(reserva|refugio)$/.test(o.t) && (o.hx > .3 || o.hz > .3);
  const covNear = (x, z, r) => D.occ.some(o => isCov(o) && Math.max(Math.abs(o.x - x) - o.hx, 0) ** 2 + Math.max(Math.abs(o.z - z) - o.hz, 0) ** 2 < r * r);
  const free = (x, z, m) => D.occ.every(o => Math.abs(o.x - x) > o.hx + m || Math.abs(o.z - z) > o.hz + m);
  const cells = []; for (let x = -73; x < 0; x += 4) for (let z = -43; z <= 43; z += 4) cells.push([x, z]);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  for (const [x, z] of cells) { if (!free(x, z, .4) || Math.abs(x + 67) < 7 && Math.abs(z) < 11 || covNear(x, z, 4.5)) continue;
    for (let r = 0; r <= 3; r += 1) { const a = rng() * 6.28, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (Math.abs(px) < half - 2 && Math.abs(pz) < HZ - 2 && free(px, pz, 1) && Math.abs(pz + 32) > 4.5 && Math.abs(px) > .5 && put(COV[Math.floor(rng() * COV.length)], px, pz, rng() < .5 ? 0 : H)) break; } }
  /* árboles en los bordes */
  for (const [x, z] of [[-72, -44], [-46, -44.5], [-20, -44.5], [-73, 43], [-3, 44]]) for (const k of [0, 2]) { const [a, b] = R(k, x, z); D.trees.push([a, b, 1]); }
  D.info.zones.push({ name: 'Base Azul', x0: -73, z0: -9, x1: -61, z1: 9 }, { name: 'Base Roja', x0: 61, z0: -9, x1: 73, z1: 9 });
  delete D.sym;
  return D;
};
})();
