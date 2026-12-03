"use strict";
/* ===================== HUMANO: figura humana procedural (prototipo) =====================
   Sustituye las cajas, esferas y cilindros del «robot» por formas humanas generadas con código (sin ficheros): cada pieza es un LOFT de secciones elípticas
   a lo largo de un eje (torso, pelvis, cabeza, casco, mochila, botas) o de un perfil de radios (brazos y piernas que se afinan hacia la articulación), con las normales
   suavizadas. Dos estilos con el mismo esqueleto y las mismas piezas:
     'real'  — realista estilizado: ~7,5 cabezas, hombros anchos, cuello, mandíbula, nariz, orejas, ojos hundidos.
     'toon'  — cartoon: ~5 cabezas, cabeza y manos grandes, extremidades gruesas, ojos grandes.
   HUMANO.figure(estilo, opciones) → THREE.Group de pie, mirando a +z, con el fusil en posición de tiro. Sólo es una pose estática de prueba: la integración con el esqueleto del juego
   (IK, pasos, recarga) usa las mismas formas colocadas con setLimb. */
const HUMANO = (function () {
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UPV = V3(0, 1, 0);
  const STY = {
    real: { H: .92, torso: .56, shW: .205, hs: 1, k: 1, limb: 1, hand: 1, foot: 1, upper: .33, fore: .31, head: 'real', gz: .17, gs: 1 },
    toon: { H: .66, torso: .45, shW: .22, hs: 1.55, k: 1.12, limb: 1.32, hand: 1.7, foot: 1.35, upper: .28, fore: .26, head: 'toon', gz: .12, gs: .85 }
  };
  /* loft: secciones [{t, rx, rz, cx, cz}] a lo largo de un eje ('y': t es la altura, rx/rz los semiejes en x/z; 'z': t es la profundidad, rx en x, rz en y). Las puntas se cierran con radios casi nulos. */
  function loft(secs, seg, axis) {
    seg = seg || 14; const n = secs.length, pos = new Float32Array(n * seg * 3), idx = [];
    for (let i = 0; i < n; i++) { const s = secs[i]; for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, u = (s.cx || 0) + s.rx * Math.cos(a), v = (s.cz || 0) + s.rz * Math.sin(a), o = (i * seg + k) * 3;
      if (axis === 'z') { pos[o] = u; pos[o + 1] = v; pos[o + 2] = s.t; } else { pos[o] = u; pos[o + 1] = s.t; pos[o + 2] = v; } } }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg, c = (i + 1) * seg + k, d = (i + 1) * seg + (k + 1) % seg; if (axis === 'z') idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /* miembro entre dos puntos con perfil de radios [[fracción, radio]…] (se afina hacia la articulación) */
  function limb(a, b, prof, seg) {
    const L = a.distanceTo(b), secs = [{ t: 0, rx: prof[0][1] * .3, rz: prof[0][1] * .3 }];
    prof.forEach(([f, r], i) => secs.push({ t: Math.max(f * L, i === 0 ? L * .02 : 0), rx: r, rz: r * .94 }));
    secs.push({ t: L, rx: prof[prof.length - 1][1] * .3, rz: prof[prof.length - 1][1] * .3 });
    const g = loft(secs, seg || 10, 'y'); const q = new THREE.Quaternion().setFromUnitVectors(UPV, b.clone().sub(a).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(a, q, V3(1, 1, 1))); return g;
  }
  /* IK de dos huesos: codo/rodilla en el plano que marca el polo */
  function ik2(s, w, l1, l2, pole) {
    const d0 = w.clone().sub(s), d = Math.min(Math.max(d0.length(), .01), l1 + l2 - .002), dir = d0.normalize(), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
    const pp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize(); const e = s.clone().addScaledVector(dir, a).addScaledVector(pp, h);
    return { e, w: s.clone().addScaledVector(dir, d) };
  }
  const sph = (r, sx, sy, sz) => { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(sx || 1, sy || 1, sz || 1); return g; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  function figure(style, opt) {
    const S = STY[style || 'real'], o = Object.assign({ uni: 0x3d4b66, pants: 0x2a3347, gear: 0x20262f, acc: 0x2f9bff, trim: 0xa8d8ff, skin: 0xe2b898, hair: 0x2a1d14, helmet: true }, opt || {});
    const G = new THREE.Group(), mk = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? .85 : r, metalness: m || 0 });
    const M = { uni: mk(o.uni, .9), pants: mk(o.pants, .9), gear: mk(o.gear, .6, .2), acc: mk(o.acc, .55), trim: mk(o.trim, .6), skin: mk(o.skin, .8), hair: mk(o.hair, .9), gun: mk(0x1a1d24, .4, .6),
      dark: mk(0x0d0f13, .5), white: mk(0xf4f4f2, .4), eye: mk(0x14110e, .3), lens: new THREE.MeshStandardMaterial({ color: new THREE.Color(o.acc).multiplyScalar(.5), roughness: .2, metalness: .5, emissive: new THREE.Color(o.acc).multiplyScalar(.25) }) };
    const add = (g, m, x, y, z) => { const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; if (x !== undefined) me.position.set(x, y, z); G.add(me); return me; };
    const H = S.H, T = S.torso, k = S.k, L = S.limb, sy = H + T, hs = S.hs, hy = style === 'toon' ? sy + .085 * hs + .03 : sy + .22, ank = .095 * S.foot;
    /* pelvis (pantalón) y torso (chaqueta) */
    add(loft([{ t: H - .13, rx: .02, rz: .02 }, { t: H - .10, rx: .13 * k, rz: .09 * k }, { t: H - .03, rx: .165 * k, rz: .105 * k }, { t: H + .05, rx: .158 * k, rz: .1 * k }, { t: H + .09, rx: .15 * k, rz: .095 * k }], 16, 'y'), M.pants);
    add(loft([{ t: H + .03, rx: .15 * k, rz: .097 * k }, { t: H + .05 * T / .56 + .07, rx: .145 * k, rz: .093 * k }, { t: H + T * .5, rx: .162 * k, rz: .102 * k }, { t: H + T * .75, rx: .187 * k, rz: .118 * k, cz: .01 }, { t: H + T * .93, rx: .207 * k, rz: .108 * k },
      { t: sy, rx: .185 * k, rz: .092 * k }, { t: sy + .045, rx: .1 * k, rz: .074 * k }, { t: sy + .075, rx: .06 * k, rz: .06 * k }, { t: sy + .085, rx: .02, rz: .02 }], 18, 'y'), M.uni);
    /* cuello y cabeza */
    add(limb(V3(0, sy - .02, 0), V3(0, hy - .085 * hs, .012), [[0, .056 * L], [1, .05 * L]], 10), M.skin);
    const hsec = style === 'toon' ? [{ t: -.12, rx: .02, rz: .02 }, { t: -.11, rx: .06, rz: .065, cz: .02 }, { t: -.08, rx: .095, rz: .1, cz: .012 }, { t: -.02, rx: .115, rz: .12 }, { t: .04, rx: .118, rz: .122 }, { t: .09, rx: .1, rz: .105, cz: -.004 }, { t: .125, rx: .06, rz: .07, cz: -.008 }, { t: .14, rx: .01, rz: .012, cz: -.01 }]
      : [{ t: -.125, rx: .012, rz: .012, cz: .04 }, { t: -.115, rx: .035, rz: .05, cz: .045 }, { t: -.09, rx: .058, rz: .075, cz: .025 }, { t: -.04, rx: .074, rz: .09, cz: .008 }, { t: .02, rx: .081, rz: .098 }, { t: .07, rx: .08, rz: .096, cz: -.004 }, { t: .105, rx: .065, rz: .082, cz: -.008 }, { t: .125, rx: .03, rz: .05, cz: -.01 }, { t: .132, rx: .005, rz: .01, cz: -.012 }];
    const hg = loft(hsec.map(s => ({ t: s.t * hs, rx: s.rx * hs, rz: s.rz * hs, cz: (s.cz || 0) * hs })), 20, 'y'), head = add(hg, M.skin, 0, hy, 0);
    const zf = style === 'toon' ? .118 * hs : .097 * hs;                                                  // hasta dónde llega la cara por delante a la altura de los ojos
    if (style === 'toon') {
      for (const sg of [-1, 1]) { add(sph(.034 * hs, 1, 1.1, .6), M.white, sg * .052 * hs, hy + .012 * hs, zf - .005 * hs); add(sph(.018 * hs, 1, 1, .6), M.eye, sg * .052 * hs, hy + .008 * hs, zf + .012 * hs);
        add(box(.052 * hs, .014 * hs, .016 * hs), M.hair, sg * .054 * hs, hy + .058 * hs, zf - .004 * hs).rotation.z = -sg * .18; add(sph(.02 * hs, .8, 1.2, .7), M.skin, sg * .122 * hs, hy - .005 * hs, -.01 * hs); }
      add(sph(.03 * hs, 1, .9, 1), M.skin, 0, hy - .03 * hs, zf + .004 * hs); add(box(.06 * hs, .012 * hs, .014 * hs), M.dark, 0, hy - .072 * hs, zf - .02 * hs);
    } else {
      for (const sg of [-1, 1]) { add(sph(.0105 * hs, 1, .8, .6), M.eye, sg * .033 * hs, hy + .014 * hs, zf - .004 * hs); add(box(.034 * hs, .008 * hs, .012 * hs), M.hair, sg * .033 * hs, hy + .036 * hs, zf - .006 * hs).rotation.z = -sg * .12;
        add(sph(.011 * hs, .55, 1.5, .9), M.skin, sg * .08 * hs, hy - .006 * hs, -.008 * hs); }
      add(sph(.017 * hs, .8, 1.5, 1.2), M.skin, 0, hy - .022 * hs, zf + .001 * hs); add(box(.036 * hs, .006 * hs, .01 * hs), M.dark, 0, hy - .066 * hs, zf - .012 * hs);
    }
    /* casco con visera, franja de facción y gafas subidas */
    if (o.helmet) {
      const hh = loft([{ t: .035, rx: .1, rz: .114, cz: -.012 }, { t: .06, rx: .104, rz: .118, cz: -.014 }, { t: .095, rx: .097, rz: .11, cz: -.012 }, { t: .125, rx: .072, rz: .088, cz: -.01 }, { t: .147, rx: .032, rz: .046, cz: -.008 }, { t: .155, rx: .004, rz: .006, cz: -.008 }].map(s => ({ t: s.t * hs, rx: s.rx * hs, rz: s.rz * hs, cz: s.cz * hs })), 20, 'y');
      add(hh, M.gear, 0, hy + (style === 'toon' ? .03 : .012) * hs, 0);
      const yy = hy + (style === 'toon' ? .03 : .012) * hs;
      add(box(.03 * hs, .006 * hs, .19 * hs), M.acc, 0, yy + .15 * hs, -.01 * hs);
      add(loft([{ t: .066 * hs, rx: .001, rz: .001 }, { t: .07 * hs, rx: .1065 * hs, rz: .1205 * hs, cz: -.014 * hs }, { t: .084 * hs, rx: .1055 * hs, rz: .1195 * hs, cz: -.014 * hs }, { t: .088 * hs, rx: .001, rz: .001 }], 20, 'y'), M.acc, 0, yy, 0);   // cinta de facción
      for (const sg of [-1, 1]) add(sph(.04 * hs, .5, 1, .9), M.gear, sg * .106 * hs, yy + .012 * hs, -.014 * hs);                                                   // protectores de oído
      add(box(.11 * hs, .03 * hs, .05 * hs), M.gear, 0, yy + .05 * hs, .11 * hs).rotation.x = .35;                                                                    // visera corta
    } else add(loft([{ t: .04, rx: .086, rz: .102, cz: -.012 }, { t: .075, rx: .087, rz: .102, cz: -.016 }, { t: .105, rx: .071, rz: .088, cz: -.012 }, { t: .128, rx: .035, rz: .055, cz: -.01 }, { t: .136, rx: .005, rz: .01, cz: -.01 }].map(s => ({ t: s.t * hs, rx: s.rx * hs, rz: s.rz * hs, cz: s.cz * hs })), 18, 'y'), M.hair, 0, hy, 0);
    /* chaleco portaplacas, cargadores, cinturón, mochila, hombreras */
    add(loft([{ t: H + T * .36, rx: .17 * k, rz: .113 * k }, { t: H + T * .5, rx: .18 * k, rz: .12 * k }, { t: H + T * .75, rx: .202 * k, rz: .138 * k, cz: .012 }, { t: H + T * .9, rx: .198 * k, rz: .124 * k }, { t: H + T * .98, rx: .13 * k, rz: .1 * k }], 18, 'y'), M.gear);
    add(box(.2 * k, .035, .012), M.acc, 0, H + T * .84, .15 * k * (style === 'toon' ? .95 : 1) + .005);
    for (const x of [-.075, 0, .075]) add(box(.06 * k, .09 * k, .045), M.gear, x * k, H + T * .46, .122 * k + .03);
    add(loft([{ t: H + .005, rx: .001, rz: .001 }, { t: H + .01, rx: .168 * k, rz: .112 * k }, { t: H + .055, rx: .168 * k, rz: .112 * k }, { t: H + .06, rx: .001, rz: .001 }], 16, 'y'), M.gear); add(box(.06, .045, .012), M.acc, 0, H + .033, .118 * k);
    add(loft([{ t: H + T * .2, rx: .1, rz: .06 }, { t: H + T * .3, rx: .135, rz: .09 }, { t: H + T * .72, rx: .14, rz: .095 }, { t: H + T * .92, rx: .105, rz: .075 }, { t: H + T * .97, rx: .02, rz: .02 }], 16, 'y'), M.gear, 0, 0, -(.13 * k + .055)); add(box(.2, .05, .14), M.acc, 0, H + T * .96, -(.13 * k + .055));
    for (const sg of [-1, 1]) { const q = sph(.062 * L * (style === 'toon' ? 1.25 : 1), 1, .78, 1); add(q, M.acc, sg * S.shW, sy - .035, 0); }
    /* brazos: el fusil apoyado en el hombro y sujeto con las dos manos (empuñadura y guardamanos) */
    const sh = [V3(-S.shW, sy - .045, 0), V3(S.shW, sy - .045, 0)], gx = -.06 * k, gy = sy - .24 * (T / .56) - (style === 'toon' ? .02 : 0), gs = S.gs, gz = S.gz;
    const hand = [V3(gx, gy + .05 - .097 * gs, gz + .06 * gs), V3(gx, gy + .05 - .05 * gs, gz + .3 * gs)];
    for (let i = 0; i < 2; i++) { const r = ik2(sh[i], hand[i], S.upper, S.fore, V3(i ? .8 : -.8, -1, -.2));
      add(limb(sh[i], r.e, [[0, .058 * L], [.35, .062 * L], [1, .048 * L]], 10), M.uni); add(sph(.049 * L), M.uni, r.e.x, r.e.y, r.e.z);
      add(limb(r.e, r.w, [[0, .047 * L], [.3, .05 * L], [1, .034 * L]], 10), M.uni);
      add(sph(.042 * S.hand, 1, .95, 1.25), M.gear, r.w.x, r.w.y, r.w.z); }
    /* piernas con las botas */
    const foot = [V3(-.115 * k, ank, .13), V3(.115 * k, ank, -.1)], hip = [V3(-.095 * k, H - .035, 0), V3(.095 * k, H - .035, 0)], reach = (H - .035 - ank) * 1.045;
    for (let i = 0; i < 2; i++) { const r = ik2(hip[i], foot[i], reach * .505, reach * .495, V3(0, 0, 1));
      add(limb(hip[i], r.e, [[0, .098 * L], [.25, .103 * L], [.7, .078 * L], [1, .064 * L]], 12), M.pants); add(sph(.066 * L), M.pants, r.e.x, r.e.y, r.e.z); add(sph(.07 * L, 1, 1, .8), M.gear, r.e.x, r.e.y, r.e.z + .035 * L);
      add(limb(r.e, r.w, [[0, .064 * L], [.3, .07 * L], [.82, .05 * L], [1, .05 * L]], 12), M.pants);
      add(limb(V3(r.w.x, r.w.y + .1 * S.foot, r.w.z), V3(r.w.x, r.w.y - .01, r.w.z), [[0, .064 * S.foot], [1, .06 * S.foot]], 12), M.gear);
      const f = S.foot; add(loft([{ t: -.095 * f, rx: .01, rz: .01, cz: .06 * f }, { t: -.08 * f, rx: .045 * f, rz: .05 * f, cz: .062 * f }, { t: 0, rx: .054 * f, rz: .06 * f, cz: .062 * f }, { t: .1 * f, rx: .056 * f, rz: .046 * f, cz: .048 * f }, { t: .19 * f, rx: .047 * f, rz: .032 * f, cz: .034 * f }, { t: .215 * f, rx: .016, rz: .015, cz: .028 * f }], 12, 'z'), M.gear, foot[i].x, -.0 + (style === 'toon' ? -.004 : 0), foot[i].z); }
    /* fusil */
    const gun = new THREE.Group(); G.add(gun); const gm = (g, x, y, z) => { const me = new THREE.Mesh(g, M.gun); me.castShadow = true; me.position.set(x, y, z); gun.add(me); return me; };
    gm(box(.052, .075, .3), 0, 0, .15); gm(box(.046, .058, .2), 0, -.004, .36); { const c = new THREE.CylinderGeometry(.011, .011, .26, 8); c.rotateX(Math.PI / 2); gm(c, 0, .006, .59); } gm(box(.026, .026, .04), 0, .006, .72);
    gm(box(.044, .095, .2), 0, -.012, -.1).rotation.x = .08; gm(box(.034, .13, .055), 0, -.095, .21).rotation.x = .14; gm(box(.03, .085, .042), 0, -.07, .06).rotation.x = -.25;
    gm(box(.042, .05, .11), 0, .06, .18); { const me = new THREE.Mesh(box(.02, .02, .02), M.lens); me.position.set(0, .062, .245); gun.add(me); }
    gun.position.set(gx, gy + .05, gz); gun.scale.setScalar(gs);
    G.userData = { top: hy + .15 * hs, style }; return G;
  }

  /* caja de esquinas redondeadas (bolsillos, placas, rodilleras, suelas): sin bordes duros, que es lo que más delata a un modelo hecho de cajas */
  function rbox(w, h, d, r, seg) {
    seg = seg || 4; r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3); const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ix = Math.max(-hx, Math.min(hx, x)), iy = Math.max(-hy, Math.min(hy, y)), iz = Math.max(-hz, Math.min(hz, z));
      let dx = x - ix, dy = y - iy, dz = z - iz; const l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l > 1e-6) { dx /= l; dy /= l; dz /= l; p.setXYZ(i, ix + dx * r, iy + dy * r, iz + dz * r); n.setXYZ(i, dx, dy, dz); } }
    return g;
  }
  const tor = (R, r, arc) => new THREE.TorusGeometry(R, r, 8, 22, arc || Math.PI * 2);
  const rAt = (prof, f) => { for (let i = 1; i < prof.length; i++) if (f <= prof[i][0]) { const a = prof[i - 1], b = prof[i], t = (f - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return prof[prof.length - 1][1]; };
  /* estilo 'tac': soldado táctico estilizado (camisa con mangas remangadas, chaleco con bolsillos, cinturón, pistolera y bolsillo de pierna, rodilleras, botas con cordones,
     guantes sin dedos, gorra con auriculares y cara con expresión) */
  function tactical(opt) {
    const o = Object.assign({ uni: 0x1f3a6e, pants: 0x3b3f4a, gear: 0x15161b, gear2: 0x2a2c33, acc: 0x2f9bff, skin: 0xe6b48f, hair: 0x2a1d14 }, opt || {});
    const G = new THREE.Group(), mk = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? .88 : r, metalness: m || 0 });
    const M = { uni: mk(o.uni, .92), pants: mk(o.pants, .92), gear: mk(o.gear, .7, .1), gear2: mk(o.gear2, .78), acc: mk(o.acc, .55), skin: mk(o.skin, .75), hair: mk(o.hair, .9), gun: mk(0x15171d, .4, .6), dark: mk(0x0b0c10, .5), white: mk(0xf4f4f2, .35), sole: mk(0x0e0f13, .85), boot: mk(0x4a3224, .8), metal: mk(0x4a4f5c, .35, .7) };
    const add = (g, m, x, y, z, rx, ry, rz) => { const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; me.position.set(x || 0, y || 0, z || 0); if (rx || ry || rz) me.rotation.set(rx || 0, ry || 0, rz || 0); G.add(me); return me; };
    const alignTo = (me, dir) => { me.quaternion.setFromUnitVectors(V3(0, 0, 1), dir.clone().normalize()); return me; };
    const H = .82, T = .5, k = 1.2, L = 1.3, hs = 1.55, sy = H + T, hy = sy + .067 + .125 * hs, shW = .235, Z = V3(0, 0, 1);
    /* cuerpo: pelvis y camisa */
    add(loft([{ t: H - .13, rx: .02, rz: .02 }, { t: H - .10, rx: .13 * k, rz: .09 * k }, { t: H - .03, rx: .165 * k, rz: .105 * k }, { t: H + .05, rx: .158 * k, rz: .1 * k }, { t: H + .09, rx: .15 * k, rz: .095 * k }], 16, 'y'), M.pants);
    add(loft([{ t: H + .03, rx: .15 * k, rz: .097 * k }, { t: H + .12, rx: .145 * k, rz: .093 * k }, { t: H + T * .5, rx: .162 * k, rz: .102 * k }, { t: H + T * .75, rx: .19 * k, rz: .118 * k, cz: .01 }, { t: H + T * .93, rx: .212 * k, rz: .108 * k }, { t: sy, rx: .19 * k, rz: .092 * k }, { t: sy + .045, rx: .105 * k, rz: .076 * k }, { t: sy + .075, rx: .065 * k, rz: .062 * k }, { t: sy + .085, rx: .02, rz: .02 }], 18, 'y'), M.uni);
    add(limb(V3(0, sy - .02, 0), V3(0, hy - .07 * hs, .012), [[0, .058], [1, .052]], 10), M.skin);
    add(loft([{ t: sy + .005, rx: .001, rz: .001 }, { t: sy + .012, rx: .086, rz: .08 }, { t: sy + .05, rx: .074, rz: .068 }, { t: sy + .055, rx: .001, rz: .001 }], 16, 'y'), M.uni);   // cuello de la camisa
    /* cabeza con expresión */
    const hsec = [{ t: -.125, rx: .012, rz: .012, cz: .04 }, { t: -.115, rx: .04, rz: .052, cz: .045 }, { t: -.09, rx: .064, rz: .078, cz: .026 }, { t: -.04, rx: .076, rz: .091, cz: .008 }, { t: .02, rx: .082, rz: .099 }, { t: .07, rx: .081, rz: .096, cz: -.004 }, { t: .105, rx: .066, rz: .082, cz: -.008 }, { t: .125, rx: .03, rz: .05, cz: -.01 }, { t: .132, rx: .005, rz: .01, cz: -.012 }];
    add(loft(hsec.map(q => ({ t: q.t * hs, rx: q.rx * hs, rz: q.rz * hs, cz: (q.cz || 0) * hs })), 22, 'y'), M.skin, 0, hy, 0);
    const zf = .097 * hs;
    for (const sg of [-1, 1]) {
      add(sph(.021 * hs, 1.1, .8, .55), M.white, sg * .037 * hs, hy + .012 * hs, zf - .006 * hs); add(sph(.0125 * hs, 1, 1, .6), M.dark, sg * .036 * hs, hy + .01 * hs, zf + .001 * hs);
      add(rbox(.048 * hs, .013 * hs, .016 * hs, .005), M.hair, sg * .038 * hs, hy + .042 * hs, zf - .003 * hs, 0, 0, sg * .42);                      // cejas fruncidas
      add(sph(.011 * hs, .55, 1.5, .9), M.skin, sg * .082 * hs, hy - .006 * hs, -.008 * hs); }
    add(rbox(.02 * hs, .03 * hs, .022 * hs, .008), M.skin, 0, hy - .02 * hs, zf + .002 * hs); add(rbox(.07 * hs, .022 * hs, .012 * hs, .005), M.dark, 0, hy - .068 * hs, zf - .001 * hs); add(rbox(.055 * hs, .008 * hs, .006 * hs, .002), M.white, 0, hy - .06 * hs, zf + .004 * hs); for (const sg of [-1, 1])  add(rbox(.04 * hs, .008 * hs, .01 * hs, .003), M.skin, 0, hy - .074 * hs, zf - .002 * hs);
    /* gorra, auriculares */
    const yy = hy + .012 * hs;
    add(loft([{ t: .03, rx: .102, rz: .116, cz: -.012 }, { t: .06, rx: .106, rz: .12, cz: -.014 }, { t: .098, rx: .099, rz: .113, cz: -.012 }, { t: .128, rx: .072, rz: .09, cz: -.01 }, { t: .148, rx: .032, rz: .047, cz: -.008 }, { t: .156, rx: .004, rz: .006, cz: -.008 }].map(q => ({ t: q.t * hs, rx: q.rx * hs, rz: q.rz * hs, cz: q.cz * hs })), 22, 'y'), M.gear2, 0, yy, 0);
    add(rbox(.17 * hs, .012 * hs, .095 * hs, .006), M.gear2, 0, yy + .04 * hs, .13 * hs, .2);                                                                           // visera
    add(rbox(.07 * hs, .042 * hs, .012 * hs, .005), M.acc, 0, yy + .082 * hs, .112 * hs, -.15);                                                                         // parche de facción
    for (const sg of [-1, 1]) { add(rbox(.05 * hs, .105 * hs, .09 * hs, .022), M.gear, sg * .113 * hs, hy - .002 * hs, -.01 * hs); add(sph(.018 * hs, .6, 1, 1), M.acc, sg * .139 * hs, hy - .002 * hs, -.01 * hs); }
    add(tor(.118 * hs, .011 * hs, Math.PI), M.gear, 0, hy + .005 * hs, -.016 * hs, -.18, 0, 0);
    /* chaleco: casco del chaleco, placa frontal, tirantes, bolsillos de cargadores con solapa, bolsa de radio, mochilita */
    add(loft([{ t: H + T * .34, rx: .172 * k, rz: .115 * k }, { t: H + T * .5, rx: .184 * k, rz: .124 * k }, { t: H + T * .75, rx: .206 * k, rz: .142 * k, cz: .012 }, { t: H + T * .9, rx: .2 * k, rz: .128 * k }, { t: H + T * .98, rx: .135 * k, rz: .104 * k }], 18, 'y'), M.gear2);
    add(rbox(.25 * k, .27, .05, .02), M.gear, 0, H + T * .66, .165 * k);
    for (const sg of [-1, 1]) { add(rbox(.075, .022, .21, .009), M.gear2, sg * .115 * k, sy - .01, .0, 0, 0, -sg * .2); add(rbox(.02, .06, .075, .008), M.acc, sg * (shW + .072), sy - .1, 0); }
    for (const x of [-.088, 0, .088]) { add(rbox(.074, .105, .055, .014), M.gear, x * k, H + T * .37, .158 * k); add(rbox(.077, .03, .06, .012), M.gear2, x * k, H + T * .37 + .058, .16 * k); }
    add(rbox(.075, .125, .085, .018), M.gear, -.205 * k, H + T * .47, .02); add(rbox(.2, .06, .15, .02), M.gear2, 0, H + T * .93, -(.13 * k + .02));
    add(loft([{ t: H + T * .22, rx: .1, rz: .06 }, { t: H + T * .3, rx: .13, rz: .085 }, { t: H + T * .7, rx: .135, rz: .09 }, { t: H + T * .9, rx: .1, rz: .07 }, { t: H + T * .95, rx: .02, rz: .02 }], 16, 'y'), M.gear, 0, 0, -(.13 * k + .05));
    /* cinturón con hebilla y bolsa, bolsillo de pierna, pistolera con correas */
    add(loft([{ t: H + .005, rx: .001, rz: .001 }, { t: H + .01, rx: .17 * k, rz: .114 * k }, { t: H + .06, rx: .17 * k, rz: .114 * k }, { t: H + .065, rx: .001, rz: .001 }], 18, 'y'), M.gear);
    add(rbox(.07, .05, .022, .008), M.metal, 0, H + .035, .12 * k); add(rbox(.07, .1, .06, .016), M.gear, -.18 * k, H + .0, .0); add(rbox(.06, .12, .03, .01), M.gear2, .17 * k, H - .01, .04);
    /* brazos: camisa remangada (antebrazo al aire), parche, guantes sin dedos */
    const sh = [V3(-shW, sy - .045, 0), V3(shW, sy - .045, 0)], gx = -.06 * k, gy = sy - .27, gz = .15;
    const hand = [V3(gx, gy + .05 - .097, gz + .06), V3(gx, gy + .05 - .05, gz + .3)];
    for (let i = 0; i < 2; i++) { const r = ik2(sh[i], hand[i], .33, .31, V3(i ? .8 : -.8, -1, -.2)), mid = r.e.clone().lerp(r.w, .42), dir = r.w.clone().sub(r.e).normalize();
      add(limb(sh[i], r.e, [[0, .06 * L], [.35, .064 * L], [1, .052 * L]], 10), M.uni); add(sph(.051 * L), M.uni, r.e.x, r.e.y, r.e.z);
      add(limb(r.e, mid, [[0, .051 * L], [1, .052 * L]], 10), M.uni); alignTo(add(tor(.052 * L, .0125 * L), M.uni, mid.x, mid.y, mid.z), dir);                                 // manga remangada con puño
      add(limb(mid, r.w, [[0, .043 * L], [.5, .042 * L], [1, .033 * L]], 10), M.skin);
      const fist = add(rbox(.072, .066, .096, .024), M.gear, r.w.x + dir.x * .03, r.w.y + dir.y * .03, r.w.z + dir.z * .03); alignTo(fist, dir);
      const tip = add(rbox(.062, .026, .03, .01), M.skin, r.w.x + dir.x * .082, r.w.y + dir.y * .082 - .008, r.w.z + dir.z * .082); alignTo(tip, dir); }
    /* piernas: pantalón con bolsillo y pistolera, rodilleras con remaches, botas con cordones y suela */
    const foot = [V3(-.115 * k, .125, .13), V3(.115 * k, .125, -.1)], hip = [V3(-.095 * k, H - .035, 0), V3(.095 * k, H - .035, 0)], reach = (H - .035 - .125) * 1.045, tp = [[0, .098 * L], [.25, .103 * L], [.7, .078 * L], [1, .064 * L]];
    for (let i = 0; i < 2; i++) { const r = ik2(hip[i], foot[i], reach * .505, reach * .495, V3(0, 0, 1)), sg = i ? 1 : -1, td = r.e.clone().sub(hip[i]), kd = r.w.clone().sub(r.e);
      add(limb(hip[i], r.e, tp, 12), M.pants); add(sph(.066 * L), M.pants, r.e.x, r.e.y, r.e.z);
      add(limb(r.e, r.w, [[0, .064 * L], [.3, .07 * L], [.82, .054 * L], [1, .056 * L]], 12), M.pants);
      const at = f => hip[i].clone().lerp(r.e, f), tdn = td.clone().normalize();
      if (i === 0) { const c = at(.5); add(rbox(.05, .13, .105, .016), M.pants, c.x - .09 * L, c.y, c.z + .01).rotation.z = 0.12; }                                                                    // bolsillo de pierna (derecha)
      else { for (const f of [.3, .55]) { const c = at(f); alignTo(add(tor(rAt(tp, f) * 1.03, .0085), M.gear, c.x, c.y, c.z), tdn); } const c = at(.42); add(rbox(.05, .17, .08, .018), M.gear, c.x + .1 * L, c.y, c.z + .005); }   // pistolera con correas (izquierda)
      const kn = r.e, pad = add(rbox(.115 * L, .15, .075, .032), M.gear, kn.x, kn.y - .005, kn.z + .052 * L); pad.rotation.x = -.15; for (const q of [-1, 1]) add(sph(.0085), M.metal, kn.x + q * .035, kn.y + .045, kn.z + .088 * L);
      const an = r.w; add(limb(V3(an.x, an.y + .14, an.z), V3(an.x, an.y - .06, an.z), [[0, .068], [.7, .062], [1, .064]], 12), M.boot);
      for (let j = 0; j < 5; j++) add(rbox(.055, .0075, .012, .003), M.metal, an.x, an.y + .105 - j * .026, an.z + .061);
      add(loft([{ t: -.095, rx: .01, rz: .01, cz: .08 }, { t: -.08, rx: .047, rz: .05, cz: .082 }, { t: 0, rx: .056, rz: .06, cz: .082 }, { t: .1, rx: .058, rz: .046, cz: .068 }, { t: .19, rx: .049, rz: .032, cz: .054 }, { t: .215, rx: .016, rz: .015, cz: .047 }], 12, 'z'), M.boot, foot[i].x, 0, foot[i].z);
      add(rbox(.122, .034, .3, .014), M.sole, foot[i].x, .017, foot[i].z + .052); }
    /* fusil con carril, óptica y cargador */
    const gun = new THREE.Group(); G.add(gun); const gm = (g, x, y, z, m) => { const me = new THREE.Mesh(g, m || M.gun); me.castShadow = true; me.position.set(x, y, z); gun.add(me); return me; };
    gm(rbox(.054, .078, .3, .012), 0, 0, .15); gm(rbox(.048, .06, .2, .012), 0, -.004, .36); gm(rbox(.03, .012, .46, .004), 0, .045, .26, M.metal);
    { const c = new THREE.CylinderGeometry(.011, .011, .26, 10); c.rotateX(Math.PI / 2); gm(c, 0, .006, .6); const m2 = new THREE.CylinderGeometry(.017, .017, .06, 10); m2.rotateX(Math.PI / 2); gm(m2, 0, .006, .73); }
    gm(rbox(.046, .095, .2, .014), 0, -.012, -.1).rotation.x = .08; gm(rbox(.034, .13, .055, .01), 0, -.095, .21).rotation.x = .14; gm(rbox(.03, .085, .042, .01), 0, -.07, .06).rotation.x = -.25;
    gm(rbox(.044, .05, .11, .012), 0, .075, .2, M.gear); gm(rbox(.02, .02, .02, .004), 0, .078, .26, M.acc);
    gun.position.set(gx, gy + .05, gz);
    G.userData = { top: hy + .17, style: 'tac' }; return G;
  }
  const _fig = figure; return { figure: (st, o) => st === 'tac' ? tactical(o) : _fig(st, o), loft, limb, ik2, rbox, STY };
})();
