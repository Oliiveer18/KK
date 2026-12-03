"use strict";
/* ===================== PERSONAJE: soldado con malla con esqueleto (SkinnedMesh) =====================
   Port a three r128 del personaje de referencia del usuario (tubos Catmull-Rom con radio variable, cajas redondeadas, esferas, materiales con textura procedural,
   cara completa, gorra, auricular, chaleco, mochila, botas, fusil con cargador). Toda la geometría se fusiona en UNA SkinnedMesh por material con pesos de hueso
   calculados por vértice (articulaciones suaves) y se anima con IK de dos huesos + ciclo de marcha, apuntado, retroceso y recarga.
   PERSONAJE.crear({lod:0|1, color:{uni,chaleco,pantalon,gorra}}) → {root, skel, bones, update(dt,vel,giro,{crouch,aim,shot,reload,dir,snap}), muzzle(pos,dir), hideLegs(b), makeShadow(mat), tris, draws}
   Marco: de pie en +y, mirando a +z, 2,5 de alto (se escala fuera). lod 1 = menos segmentos para muchos bots. */
const PERSONAJE = (function () {
  const T = THREE, v3 = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
  let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const texCache = {}, matCache = {};
  function tex(col, a, n, grid) {
    const k = col + a + n + grid; if (texCache[k]) return texCache[k];
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = col; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < n; i++) { const g = rnd() > .5 ? 255 : 0; c.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',' + rnd() * a + ')'; const r = 1 + rnd() * (rnd() > .97 ? 14 : 2.5); c.beginPath(); c.arc(rnd() * 256, rnd() * 256, r, 0, 7); c.fill(); }
    if (grid) { c.fillStyle = 'rgba(0,0,0,.09)'; for (let i = 0; i < 256; i += 4) { c.fillRect(i, 0, 1, 256); c.fillRect(0, i, 256, 1); } }
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2); return (texCache[k] = t);
  }
  function mat(col, rough, metal, noise, grid) {
    rough = rough == null ? .8 : rough; metal = metal || 0; noise = noise == null ? .08 : noise; grid = grid !== false;
    const k = [col, rough, metal, noise, grid].join(); return matCache[k] || (matCache[k] = Object.assign(new T.MeshStandardMaterial({ map: tex(col, noise * .6, 900, grid), roughness: rough, metalness: metal }), { userData: { col: col, metal: metal, rough: rough } }));
  }
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /* caja redondeada (BoxGeometry subdividida con los vértices proyectados a una caja interior + radio) */
  function rbox(w, h, d, r, sg) {
    if (sg < 2) return new T.BoxGeometry(w, h, d);
    const g = new T.BoxGeometry(w, h, d, sg, sg, sg), p = g.attributes.position, nrm = g.attributes.normal, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, q = v3(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ix = Math.max(-hx, Math.min(hx, x)), iy = Math.max(-hy, Math.min(hy, y)), iz = Math.max(-hz, Math.min(hz, z));
      q.set(x - ix, y - iy, z - iz); if (q.lengthSq() < 1e-12) continue; q.normalize(); p.setXYZ(i, ix + q.x * r, iy + q.y * r, iz + q.z * r); nrm.setXYZ(i, q.x, q.y, q.z);
    } return g;
  }
  /* ---- construcción de la geometría (se cachea por nivel de detalle y paleta; la comparten todos los personajes) ---- */
  function construir(LOD, C) {
    const sg = (hi, lo) => LOD === 0 ? hi : LOD === 1 ? lo : Math.max(5, Math.ceil(lo * .55)), RS = LOD === 0 ? 5 : LOD === 1 ? 3 : 1;
    const o = mat(C.uni || '#41414a', .9), a = mat(C.pantalon || '#5a5650', .92), l = mat(C.chaleco || '#3a3933', .85), c = mat('#4a4434', .85), h = mat('#585640', .6, .1, .1, false),
      u = mat('#4c4b4d', .75), d = mat('#35353a', .9), p = mat(C.gorra || '#3c3a37', .9), g = mat('#8a704a', .85), q = mat('#d99a6c', .55, 0, .025, false), m = mat('#3b332d', .55, 0, .12, false),
      f = mat('#26221f', .8, 0, .1, false), S = mat('#47444a', .5, .15, .12, false), A = mat('#242428', .42, .65, .06, false), v = mat('#151414', .6, 0, .04, false);
    const I = new T.Group(); let bindN = 'chest';
    const k = (geo, mt, pos, rot, sc, par) => { const me = new T.Mesh(geo, mt); me.position.set.apply(me.position, pos || [0, 0, 0]); me.rotation.set.apply(me.rotation, rot || [0, 0, 0]); me.scale.set.apply(me.scale, sc || [1, 1, 1]); me.userData.bind = bindN; (par || I).add(me); return me; };
    const V = (w, hh, dd, mt, pos, rot, r, par) => k(rbox(w, hh, dd, Math.min(r == null ? .025 : r, w / 2.1, hh / 2.1, dd / 2.1), RS), mt, pos, rot, null, par);
    const E = (r, mt, pos, sc, rot, par) => k(new T.SphereGeometry(r, r > .2 ? sg(40, 20) : r > .07 ? sg(24, 12) : r > .03 ? sg(14, 8) : 8, r > .2 ? sg(28, 14) : r > .07 ? sg(18, 9) : r > .03 ? sg(10, 6) : 6), mt, pos, rot, sc, par);
    const L = (rt, rb, hh, mt, pos, rot, sc, par) => k(new T.CylinderGeometry(rt, rb, hh, rt > .08 ? sg(24, 12) : 8), mt, pos, rot, sc, par);
    const W = (pts, r, mt, par) => k(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(x => v3(x[0], x[1], x[2]))), sg(24, 10), r, r > .025 ? sg(8, 6) : 5, false), mt, null, null, null, par);
    function TT(pts, rad, mt, noise, par) {   /* tubo con radio variable y relieve opcional (tela) */
      noise = noise || 0; const cv = new T.CatmullRomCurve3(pts.map(x => v3(x[0], x[1], x[2]))), big = rad[0] > .06, nt = big ? sg(44, 14) : 10, nr = big ? sg(22, 8) : 6, fr = cv.computeFrenetFrames(nt, false), P = [], U = [], ix = [];
      for (let i = 0; i <= nt; i++) {
        const s = i / nt, fp = s * (rad.length - 1), a0 = Math.min(Math.floor(fp), rad.length - 2), fa = fp - a0, R = rad[a0] + (rad[a0 + 1] - rad[a0]) * fa * fa * (3 - 2 * fa), pt = cv.getPointAt(s), e = Math.min(1, Math.min(s, 1 - s) / .05), rr = R * (.8 + .2 * Math.sqrt(e));
        for (let j = 0; j <= nr; j++) {
          const an = j / nr * PI * 2, w = noise * (Math.sin(s * 46 + Math.sin(an * 2) * 2.4) * Math.max(0, Math.sin(s * 13 + an)) + .5 * Math.sin(s * 23 - an * 3)), r2 = rr * (1 + w);
          const q2 = pt.clone().addScaledVector(fr.normals[i], Math.cos(an) * r2).addScaledVector(fr.binormals[i], Math.sin(an) * r2); P.push(q2.x, q2.y, q2.z); U.push(j / nr, s * 2);
        }
      }
      for (let i = 0; i < nt; i++) for (let j = 0; j < nr; j++) { const a1 = i * (nr + 1) + j, b1 = a1 + nr + 1; ix.push(a1, a1 + 1, b1, b1, a1 + 1, b1 + 1); }
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(P, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); ge.setIndex(ix); ge.computeVertexNormals();
      E(rad[0] * .78, mt, pts[0], null, null, par); return k(ge, mt, null, null, null, par);
    }
    const pouch = (x, y, z, w, hh, dd, mt, ry) => {
      mt = mt || l; const gp = new T.Group(); gp.position.set(x, y, z); gp.rotation.y = ry || 0; I.add(gp);
      V(w, hh, dd, mt, [0, 0, 0], [0, 0, 0], .03, gp); V(w * 1.06, hh * .28, dd * 1.12, mt, [0, hh * .38, .004], [0, 0, 0], .02, gp); V(w * .2, hh * .5, .015, v, [0, hh * .16, dd * .6], [0, 0, 0], .005, gp); if (LOD < 2) E(.014, S, [0, hh * .28, dd * .66], null, null, gp);
    };
    /* ---- piernas ---- */
    for (const w of [-1, 1]) {
      bindN = 'leg' + w; TT([[w * .13, 1.28, 0], [w * .2, 1, .01], [w * .265, .7, .02], [w * .28, .5, 0], [w * .29, .34, -.01]], [.19, .175, .145, .17, .11], a, .045);
      bindN = 'shin' + w; const kp = new T.Group(); kp.position.set(w * .275, .67, .135); kp.rotation.y = w * .22; I.add(kp);
      E(.15, S, [0, 0, 0], [1, 1.28, .55], null, kp); E(.105, u, [0, 0, .06], [1, 1.25, .45], null, kp);
      if (LOD < 2) for (const x of [-1, 1]) for (const y of [-1, 1]) E(.014, v, [x * .085, y * .12, .07], null, null, kp);
      for (const y of [.76, .58]) L(.163, .163, .045, v, [w * (.275 - (y - .67) * .25), y, .015]);
      bindN = 'foot' + w; const ft = new T.Group(); ft.position.set(w * .3, 0, .02); ft.rotation.y = w * .26; I.add(ft);
      L(.12, .135, .27, m, [0, .25, -.02], [0, 0, 0], [1, 1, 1.05], ft); k(new T.TorusGeometry(.12, .025, sg(12, 6), sg(32, 14)), f, [0, .385, -.02], [PI / 2, 0, 0], [1, 1.05, 1], ft);
      V(.27, .15, .43, m, [0, .13, .07], [0, 0, 0], .07, ft); E(.138, m, [0, .11, .2], [1, .68, 1.05], null, ft); V(.31, .075, .5, f, [0, .045, .085], [0, 0, 0], .035, ft); V(.295, .03, .47, u, [0, .092, .085], [0, 0, 0], .012, ft);
      if (LOD === 0) for (let i = 0; i < 4; i++) { const y = .2 + i * .05, z = .19 - i * .038; W([[-.07, y, z - .03], [0, y + .025, z + .005], [.07, y + .045, z - .04]], .011, v, ft); W([[.07, y, z - .03], [0, y + .025, z + .008], [-.07, y + .045, z - .04]], .011, v, ft); }
    }
    /* ---- cadera ---- */
    bindN = 'hips'; E(.24, a, [0, 1.18, -.01], [1.12, .8, .82]); L(.275, .27, .11, v, [0, 1.33, 0], [0, 0, 0], [1.04, 1, .78]); V(.11, .085, .035, A, [0, 1.33, .215]);
    for (const e of [[-.2, .17, -.55], [.2, .17, .55], [.27, -.04, 1.5], [-.1, -.22, 3.1], [.12, -.22, 3.1]]) pouch(e[0], 1.3, e[1], .11, .15, .07, l, e[2]);
    bindN = 'thigh-1'; pouch(-.39, 1.03, .07, .15, .27, .11, l, -.7); V(.07, .12, .08, A, [-.4, 1.2, .08], [0, -.7, .15]); TT([[-.28, 1.32, .08], [-.38, 1.12, .07]], [.025, .025], v);
    for (const y of [1.01, .93]) k(new T.TorusGeometry(.17, .022, 6, sg(24, 12)), v, [-.215, y, .012], [PI / 2, .28, 0]);
    /* ---- torso y chaleco ---- */
    bindN = 'torso'; TT([[0, 1.28, 0], [0, 1.55, .005], [0, 1.85, 0], [0, 2.08, -.01]], [.25, .27, .31, .17], o, .025).scale.z = .82;
    bindN = 'chest'; V(.54, .54, .15, l, [0, 1.68, .18], [-.03, 0, 0], .07); V(.54, .58, .14, l, [0, 1.72, -.2], [0, 0, 0], .07);
    for (const w of [-1, 1]) { V(.13, .44, .34, l, [w * .27, 1.62, 0], [0, 0, w * .04], .05); W([[w * .17, 1.86, .24], [w * .2, 2.06, .16], [w * .2, 2.13, 0], [w * .19, 2.02, -.18], [w * .18, 1.9, -.25]], .052, c); V(.12, .075, .05, v, [w * .18, 1.96, .245], [-.35, 0, 0]); }
    for (const y of [1.88, 1.8]) V(.44, .035, .03, c, [0, y, .262], [0, 0, 0], .008);
    for (const x of [-.165, 0, .165]) pouch(x, 1.64, .295, .14, .25, .085); pouch(.2, 1.45, .27, .12, .17, .08); pouch(-.2, 1.45, .27, .12, .15, .07);
    for (let i = 0; i < 3; i++) V(.46, .04, .02, c, [0, 1.55 + i * .14, -.28], [0, 0, 0], .006);
    V(.36, .34, .13, h, [0, 1.66, -.32], [0, 0, 0], .06); pouch(0, 1.5, -.4, .25, .15, .07, l, PI); k(new T.TorusGeometry(.165, .07, sg(16, 8), sg(40, 16)), o, [0, 2.1, -.01], [PI / 2 - .12, 0, 0], [1.05, .95, 1]);
    /* ---- cabeza ---- */
    const P = new T.Group(); P.position.set(0, 2.46, .02); I.add(P);
    bindN = 'neck'; L(.12, .14, .18, d, [0, -.28, -.02], [0, 0, 0], [1, 1, 1], P);
    bindN = 'head'; E(.345, q, [0, 0, 0], [1, 1.02, .96], null, P);
    const sclera = mat('#e9e2da', .25, 0, .01, false), iris = mat('#4a2814', .15, 0, .15, false), lid = mat('#b57450', .6), brow = mat('#241610', .9), white = new T.MeshBasicMaterial({ color: 0xffffff });
    for (const w of [-1, 1]) {
      const ey = new T.Group(); ey.position.set(w * .128, .025, .306); ey.rotation.y = w * .28; P.add(ey);
      E(.082, sclera, [0, 0, 0], [1.08, .74, .34], null, ey); E(.05, iris, [-w * .008, -.004, .019], [1, 1.05, .34], null, ey); E(.027, v, [-w * .008, -.004, .031], [1, 1, .3], null, ey); E(.011, white, [-w * .008 + .019, .017, .04], null, null, ey);
      W([[-.09, .022, .016], [-.02, .06, .042], [.05, .058, .036], [.09, .025, .01]], .011, v, ey); W([[-.08, -.045, .014], [0, -.066, .028], [.08, -.04, .012]], .007, lid, ey);
      TT([[w * .028, .083, .348], [w * .12, .128, .35], [w * .225, .142, .275]], [.022, .031, .012], brow, 0, P);
    }
    E(.04, q, [0, -.045, .33], [.9, 1, .9], null, P);
    k(new T.SphereGeometry(.362, sg(56, 24), sg(32, 14), 0, PI * 2, PI * .575, PI * .36), d, [0, 0, .004], [-.04, 0, 0], [1.02, 1.04, 1.02], P); E(.075, d, [0, -.095, .318], [1.15, 1, .85], null, P);
    for (const w of [-1, 1]) { W([[0, -.07, .385], [w * .12, -.098, .356], [w * .26, -.075, .255], [w * .345, -.04, .08]], .012, d, P); W([[w * .04, -.14, .37], [w * .15, -.2, .31], [w * .27, -.17, .19]], .007, v, P); }
    V(.13, .085, .055, S, [0, -.255, .285], [.5, 0, 0], .027, P);
    k(new T.SphereGeometry(.356, sg(48, 20), sg(24, 12), PI * .8, PI * 1.4, PI * .18, PI * .6), mat('#2e1d13', .95, 0, .05, false), [0, 0, -.006], null, null, P);
    k(new T.SphereGeometry(.375, sg(56, 24), sg(28, 12), 0, PI * 2, 0, PI * .46), p, [0, .105, -.012], [-.17, 0, 0], [1.015, .93, 1.03], P);
    const sh = new T.Shape(); sh.moveTo(-.29, 0); sh.bezierCurveTo(-.28, .2, -.15, .29, 0, .29); sh.bezierCurveTo(.15, .29, .28, .2, .29, 0); sh.quadraticCurveTo(0, .09, -.29, 0);
    const br = new T.ExtrudeGeometry(sh, { depth: .022, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 4, curveSegments: sg(40, 14) }); br.rotateX(PI / 2);
    { const ps = br.attributes.position; for (let i = 0; i < ps.count; i++) ps.setY(i, ps.getY(i) - ps.getX(i) ** 2 * .65); br.computeVertexNormals(); }
    k(br, mat('#55524b', .85), [0, .19, .285], [-.2, 0, 0], null, P); V(.2, .12, .022, g, [0, .32, .33], [-.55, 0, 0], .012, P); V(.15, .075, .012, mat('#76603f', .9), [0, .322, .341], [-.55, 0, 0], .006, P);
    W([[-.2, .17, -.34], [0, .19, -.385], [.2, .17, -.34]], .017, v, P); V(.1, .055, .025, g, [0, .19, -.395], [0, 0, 0], .008, P);
    for (const w of [-.22, .22]) W([[w, .2, .285], [w * .75, .38, .19], [w * .2, .45, -.02]], .005, v, P);
    for (const w of [-1, 1]) { const ph = new T.Group(); ph.position.set(w * .385, -.02, -.02); ph.rotation.z = w * .06; P.add(ph); V(.1, .29, .23, v, [-w * .025, 0, 0], [0, 0, 0], .05, ph); V(.12, .27, .21, h, [w * .045, 0, 0], [0, 0, 0], .058, ph); V(.035, .18, .13, u, [w * .11, 0, 0], [0, 0, 0], .017, ph); V(.035, .12, .05, v, [w * .075, .17, 0], [0, 0, 0], .012, ph); }
    const band = r => Array.from({ length: 13 }, (_, i) => { const K = i / 12 * PI; return [Math.cos(K) * r, .08 + Math.sin(K) * (r - .005), -.035]; });
    W(band(.415), .036, h, P); W(band(.448), .014, v, P); W([[.43, -.1, .04], [.4, -.23, .2], [.27, -.25, .34], [.16, -.235, .37]], .014, v, P); E(.035, v, [.15, -.233, .372], [1.5, 1, 1], null, P);
    /* ---- brazos ---- */
    const lerp3 = (A_, B_, t) => v3(A_[0], A_[1], A_[2]).lerp(v3(B_[0], B_[1], B_[2]), t).toArray();
    const brazo = (w, F, J) => {
      const K = [w * .28, 1.98, -.02]; bindN = 'arm' + w; TT([K, [w * .43, 1.83, -.01], F], [.15, .13, .105], o, .04);
      bindN = 'fore' + w; const h1 = lerp3(F, J, .13); TT([F, h1], [.12, .118], u, .07); const a1 = lerp3(F, J, .7); TT([h1, a1], [.093, .07], q); TT([a1, lerp3(F, J, .86)], [.088, .088], v);
      bindN = 'upper' + w; pouch(w * .5, 1.84, .05, .13, .15, .05, o, w);
    };
    brazo(-1, [-.54, 1.55, .02], st); brazo(1, [.55, 1.46, .07], rt);
    /* ---- fusil ---- */
    bindN = 'gun'; const gv = v3(-.36, 1.94, .34), gY = v3(.66, .78, .57), gd = gY.clone().sub(gv), Rt = new T.Group(); Rt.position.copy(gv); Rt.quaternion.setFromUnitVectors(v3(1, 0, 0), gd.normalize()); I.add(Rt);
    const qt = (x, y, w, hh, dd, rz, mt) => V(w, hh, dd == null ? .08 : dd, mt || A, [x, y, 0], [0, 0, rz || 0], .014, Rt);
    qt(.03, -.01, .07, .2, .085, .08); qt(.19, .045, .3, .045, .05); qt(.18, -.05, .3, .035, .045, .24); L(.033, .033, .22, A, [.39, .03, 0], [0, 0, PI / 2], null, Rt); qt(.6, .02, .26, .12, .095); qt(.6, .095, .28, .03, .06); qt(.54, -.115, .07, .17, .065, -.35, v);
    bindN = 'mag'; { const sp = new T.Shape(); sp.moveTo(.63, -.03); sp.lineTo(.745, -.03); sp.quadraticCurveTo(.78, -.18, .87, -.285); sp.lineTo(.765, -.34); sp.quadraticCurveTo(.66, -.2, .63, -.03); k(new T.ExtrudeGeometry(sp, { depth: .05, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3 }), A, [0, 0, -.025], null, null, Rt); }
    bindN = 'gun'; qt(.95, .015, .4, .105, .105);
    for (let i = 0; i < 9; i++) { qt(.78 + i * .042, .078, .022, .025, .065); qt(.78 + i * .042, -.047, .022, .025, .065); V(.022, .05, .115, v, [.78 + i * .042, .012, 0], [0, 0, 0], .005, Rt); }
    L(.026, .026, .24, A, [1.25, .015, 0], [0, 0, PI / 2], null, Rt); L(.042, .042, .1, A, [1.39, .015, 0], [0, 0, PI / 2], null, Rt); qt(1.19, .09, .03, .14, .035, .25); qt(1.15, .09, .025, .14, .035, -.4); qt(.52, .13, .09, .06, .05);
    /* ---- manos ---- */
    function mano(pos, rz, sgn) {
      bindN = 'hand' + sgn; const gp = new T.Group(); gp.position.set(pos[0], pos[1], pos[2]); gp.rotation.z = rz; I.add(gp);
      V(.17, .18, .13, v, [0, 0, .01], [0, 0, 0], .065, gp); V(.115, .11, .04, u, [-.005, .012, .085], [0, 0, 0], .02, gp);
      for (let i = 0; i < 4; i++) { const x = -.065 + i * .044; TT([[x, -.05, .055], [x + .008, -.12, .06], [x + .012, -.135, -.03]], [.026, .024, .021], v, 0, gp); E(.024, u, [x + .004, -.075, .075], null, null, gp); }
      TT([[.07, .045, 0], [.105, -.04, .045], [.09, -.1, .065]], [.034, .029, .023], v, 0, gp);
    }
    mano([-.11, 1.45, .48], -.3, -1); mano([.41, 1.1, .535], .75, 1);
    I.updateMatrixWorld(true);
    const porMat = new Map(), todas = [], c2 = new T.Color();
    I.traverse(me => {
      if (!me.isMesh) return; if (C.sinArma && (me.userData.bind === 'gun' || me.userData.bind === 'mag')) return; const ge = me.geometry.index ? me.geometry.toNonIndexed() : me.geometry.clone(); ge.applyMatrix4(me.matrixWorld);
      for (const nm of Object.keys(ge.attributes)) if (nm !== 'position' && nm !== 'normal' && nm !== 'uv') ge.deleteAttribute(nm);
      const ps = ge.attributes.position, si = new Float32Array(ps.count * 4), sw = new Float32Array(ps.count * 4), pt = v3(0, 0, 0);
      for (let i = 0; i < ps.count; i++) {
        pt.fromBufferAttribute(ps, i); const ws = pesos(me.userData.bind, pt).sort((x, y) => y[1] - x[1]).slice(0, 4), tot = ws.reduce((s, x) => s + x[1], 0) || 1;
        ws.forEach((x, j) => { si[i * 4 + j] = idx[x[0]]; sw[i * 4 + j] = x[1] / tot; });
      }
      ge.setAttribute('skinIndex', new T.Float32BufferAttribute(si, 4)); ge.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
      let key = me.material;
      if (LOD === 2) {   /* lejos: color por vértice y sólo dos materiales (metal / no metal) */
        const ud = me.material.userData || {}; c2.set(ud.col || '#ffffff').convertSRGBToLinear(); const ca = new Float32Array(ps.count * 3); for (let i = 0; i < ps.count; i++) { ca[i * 3] = c2.r; ca[i * 3 + 1] = c2.g; ca[i * 3 + 2] = c2.b; }
        ge.setAttribute('color', new T.BufferAttribute(ca, 3)); ge.deleteAttribute('uv'); key = lod2Mat(ud.metal > .3);
      }
      if (!porMat.has(key)) porMat.set(key, []); porMat.get(key).push(ge); todas.push(ge);
    });
    const parts = []; let tris = 0; for (const [mt, list] of porMat) { const ge = fusion(list); tris += ge.attributes.position.count / 3; parts.push({ mt, geo: ge }); }
    return { parts, todas, tris: Math.round(tris), shadow: null };
  }
  const lod2M = {}; function lod2Mat(metal) { const k = metal ? 'm' : 'n'; return lod2M[k] || (lod2M[k] = new T.MeshStandardMaterial({ vertexColors: true, roughness: metal ? .45 : .8, metalness: metal ? .6 : 0 })); }
  function fusion(list) {
    let n = 0; for (const ge of list) n += ge.attributes.position.count; const out = new T.BufferGeometry();
    for (const nm of ['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight']) {
      if (!list[0].attributes[nm]) continue; const sz = list[0].attributes[nm].itemSize, arr = new Float32Array(n * sz); let off = 0; for (const ge of list) { arr.set(ge.attributes[nm].array, off); off += ge.attributes[nm].array.length; } out.setAttribute(nm, new T.BufferAttribute(arr, sz));
    } return out;
  }
  const cacheGeo = {};
  function geometria(lod, C) { const k = lod + JSON.stringify(C); return cacheGeo[k] || (cacheGeo[k] = construir(lod, C)); }
  const st = [-.1, 1.47, .43], rt = [.39, 1.14, .47];
  const REST = { hips: [0, 1.25, 0], spine: [0, 1.45, 0], chest: [0, 1.7, 0], neck: [0, 2.12, -.01], head: [0, 2.24, 0], gun: [.1, 1.45, .43] }, PAR = { hips: null, spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', gun: 'chest' };
  const SH = { '-1': [-.54, 1.55, .02], 1: [.55, 1.46, .07] }, HD = { '-1': st, 1: rt };
  for (const w of [-1, 1]) {
    REST['thigh' + w] = [w * .14, 1.22, 0]; REST['shin' + w] = [w * .265, .68, .02]; REST['foot' + w] = [w * .29, .25, -.01]; PAR['thigh' + w] = 'hips'; PAR['shin' + w] = 'thigh' + w; PAR['foot' + w] = 'shin' + w;
    REST['upper' + w] = [w * .29, 1.97, -.02]; REST['fore' + w] = SH[w]; REST['hand' + w] = v3(SH[w][0], SH[w][1], SH[w][2]).lerp(v3(HD[w][0], HD[w][1], HD[w][2]), .82).toArray(); PAR['upper' + w] = 'chest'; PAR['fore' + w] = 'upper' + w; PAR['hand' + w] = 'fore' + w;
  }
  { const o0 = v3(-.36, 1.94, .34), dir = v3(.66, .78, .57).sub(o0).normalize(), up = v3(0, 1, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(v3(1, 0, 0), dir)); REST.mag = o0.addScaledVector(dir, .69).addScaledVector(up, -.1).toArray(); PAR.mag = 'gun'; }
  const names = Object.keys(REST), idx = {}; names.forEach((n, i) => { idx[n] = i; });
  const R_ = n => v3(REST[n][0], REST[n][1], REST[n][2]);
  function seg3(pt, A_, B_, C_, hh) { const at = B_.clone().sub(A_).normalize().add(C_.clone().sub(B_).normalize()).normalize(); return sm(-hh, hh, pt.clone().sub(B_).dot(at)); }
  function pesos(b, pt) {
    if (b === 'torso') { const K = sm(1.3, 1.52, pt.y), hh = sm(1.54, 1.78, pt.y); return [['hips', 1 - K], ['spine', K * (1 - hh)], ['chest', K * hh]]; }
    let mm = /^leg(-?1)$/.exec(b);
    if (mm) { const s = mm[1], hh = seg3(pt, R_('thigh' + s), R_('shin' + s), R_('foot' + s), .11), at = sm(1.08, 1.27, pt.y); return [['hips', at], ['thigh' + s, (1 - at) * (1 - hh)], ['shin' + s, (1 - at) * hh]]; }
    mm = /^arm(-?1)$/.exec(b);
    if (mm) { const s = mm[1], hh = seg3(pt, R_('upper' + s), R_('fore' + s), R_('hand' + s), .09), at = 1 - sm(.02, .17, pt.distanceTo(R_('upper' + s))); return [['chest', at], ['upper' + s, (1 - at) * (1 - hh)], ['fore' + s, (1 - at) * hh]]; }
    return [[b, 1]];
  }
  function crear(opt) {
    opt = opt || {}; const C = Object.assign({}, opt.color || {}, opt.sinArma ? { sinArma: 1 } : {});
    const G = {}; names.forEach(n => { G[n] = new T.Bone(); G[n].name = n; });
    const Z = new T.Group();
    for (const n of names) { const pn = PAR[n]; G[n].position.set(REST[n][0], REST[n][1], REST[n][2]); if (pn) { G[n].position.sub(v3(REST[pn][0], REST[pn][1], REST[pn][2])); G[pn].add(G[n]); } else Z.add(G[n]); }
    Z.updateMatrixWorld(true); const skel = new T.Skeleton(names.map(n => G[n]));
    const lods = [0, 1, 2].map(lv => geometria(lv, C).parts.map(pp => { const sk = new T.SkinnedMesh(pp.geo, pp.mt); sk.frustumCulled = false; sk.castShadow = sk.receiveShadow = lv < 2; sk.visible = lv === (opt.lod || 0); Z.add(sk); sk.bind(skel, new T.Matrix4()); return sk; }));
    let lodAct = opt.lod || 0; function setLod(n) { if (n === lodAct) return; lods[lodAct].forEach(s => s.visible = false); lods[n].forEach(s => s.visible = true); lodAct = n; }
    function makeShadow(mt, lv) { const c = geometria(lv == null ? 1 : lv, C); c.shadow = c.shadow || fusion(c.todas); const sk = new T.SkinnedMesh(c.shadow, mt); sk.frustumCulled = false; sk.bind(skel, new T.Matrix4()); return sk; }
    /* ---- animación: IK de dos huesos + marcha + apuntado + recarga ---- */
    const bas = (w, F) => { const J = w.clone().normalize(), K = F.clone().addScaledVector(J, -F.dot(J)).normalize(), hh = K.clone().cross(J); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(J, hh, K)); };
    const X = {}, Jw = {};
    function fijar(n, qw) { const pn = PAR[n], pq = pn ? X[pn] : new T.Quaternion(); X[n] = qw.clone(); G[n].quaternion.copy(pq.clone().invert().multiply(qw)); Jw[n] = pn ? G[n].position.clone().applyQuaternion(pq).add(Jw[pn]) : G[n].position.clone(); }
    function ik(b1, b2, b3, tg, pole, rest) {
      const l1 = R_(b2).distanceTo(R_(b1)), l2 = R_(b3).distanceTo(R_(b2)), pn = PAR[b1], o1 = G[b1].position.clone().applyQuaternion(X[pn]).add(Jw[pn]), dv = tg.clone().sub(o1);
      let ln = Math.min(dv.length(), (l1 + l2) * .999); ln = Math.max(ln, Math.abs(l1 - l2) + .01); dv.normalize();
      const co = (l1 * l1 + ln * ln - l2 * l2) / (2 * l1 * ln), pl = pole.clone().addScaledVector(dv, -pole.dot(dv)).normalize(), mid = o1.clone().addScaledVector(dv, l1 * co).addScaledVector(pl, l1 * Math.sqrt(Math.max(0, 1 - co * co))), end = o1.clone().addScaledVector(dv, ln);
      fijar(b1, bas(mid.clone().sub(o1), pole).multiply(bas(R_(b2).sub(R_(b1)), rest).invert())); fijar(b2, bas(end.sub(mid), pole).multiply(bas(R_(b3).sub(R_(b2)), rest).invert()));
    }
    const eu = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')), st0 = { t: 0, ph: 0, v: 0, turn: 0, cr: 0, aim: 0, dir: 0, kick: 0 };
    const gp0 = v3(-.36, 1.94, .34), gdir = v3(.66, .78, .57).sub(gp0).normalize(), gup = v3(0, 1, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(v3(1, 0, 0), gdir));
    const Xg = bas(v3(0, 0, 1), v3(0, 1, 0)).multiply(bas(gdir, gup).invert()), muz = gp0.clone().addScaledVector(gdir, 1.47).sub(R_('gun'));
    function update(dt, vel, giro, o) {
      o = o || {}; giro = giro || 0; st0.t += dt; const kk = x => 1 - Math.exp(-x * dt);
      st0.cr += ((o.crouch ? 1 : 0) - st0.cr) * (o.snap ? 1 : kk(10)); st0.aim += ((o.aim ? 1 : 0) - st0.aim) * (o.snap ? 1 : kk(14));
      st0.dir += Math.atan2(Math.sin((o.dir || 0) - st0.dir), Math.cos((o.dir || 0) - st0.dir)) * kk(10); if (o.shot) st0.kick = 1; st0.kick *= Math.exp(-18 * dt);
      const rl = o.reload == null ? null : o.reload, rb = rl === null ? 0 : sm(0, .14, rl) * (1 - sm(.9, 1, rl)), cr = st0.cr, aim = st0.aim * (1 - rb) + .55 * rb, kick = st0.kick, sd = Math.sin(st0.dir), cd = Math.cos(st0.dir);
      st0.v += (vel - st0.v) * Math.min(1, dt * 9); st0.turn += (giro - st0.turn) * Math.min(1, dt * 6);
      const sp = st0.v, mv = sm(.05, .7, sp), run = sm(2.6, 4.6, sp) * (1 - cr), duty = .62 - .26 * run, stride = (.56 + .34 * run) * sm(0, 1.4, sp) * (1 - .35 * Math.abs(sd)) * (1 - .25 * cr), per = Math.max(.001, stride / Math.max(sp, .001) / duty);
      if (sp > .05) st0.ph = (st0.ph + dt / Math.max(per, .3)) % 1;
      const M = st0.ph, D = st0.t, N = PI * 2, z = Math.sin(D * 2.1), O = Math.sin(D * .55) * (1 - mv);
      const bob = mv * ((1 - run) * (.028 * Math.cos(M * N * 2 - .3)) + run * (.065 * -Math.cos((M - duty / 2) * N * 2)));
      const hy = 1.25 - .035 - .025 * mv - .05 * run - .4 * cr - .03 * aim * (1 - cr) + bob * (1 - .5 * cr) + z * .004 * (1 - mv), hx = O * .025 + mv * (1 - run * .6) * .032 * Math.sin(M * N), tw = Math.sin(M * N) * mv * (.1 + .08 * run);
      const lean = (.04 * mv + .22 * run * (1 - .6 * aim)) * (cd > -.2 ? 1 : -.5) + .3 * cr + .06 * aim, roll = -st0.turn * .025 * mv;
      G.hips.position.set(hx, hy, -.1 * cr); fijar('hips', eu(lean * .35, tw, roll - mv * .045 * Math.cos(M * N))); fijar('spine', eu(lean * .7 + z * .008, tw * .1, roll + O * .012));
      fijar('chest', eu(lean + z * .016 - kick * .07, -tw * .75 * (1 - aim) - .45 * aim, roll * .5 + O * .01)); fijar('neck', eu(lean * .45 * (1 - cr * .7) + .05 * aim, -tw * .3 * (1 - aim) - .2 * aim, 0));
      fijar('head', eu(Math.sin(D * .9) * .015 * (1 - mv) + lean * .1, Math.sin(D * .37) * .22 * (1 - mv) * Math.max(0, Math.sin(D * .21)) - st0.turn * -.05, -O * .015));
      if (aim > .01) fijar('head', X.head.clone().slerp(eu(.12 - kick * .05 + .2 * rb, -.06 + .12 * rb, -.1), aim)); else if (cr > .01) fijar('head', X.head.clone().slerp(eu(.05, 0, 0), cr));
      for (const s of [-1, 1]) {
        const ph = (M + (s > 0 ? .5 : 0)) % 1; let fz, lift = 0, pit = 0;
        if (ph < duty) { const e = ph / duty; fz = stride * (.5 - e); pit = -.28 * (1 - sm(0, .22, e)) + .55 * sm(.68, 1, e) * (.6 + run * .4); }
        else { const e = (ph - duty) / (1 - duty); fz = stride * (-.5 + sm(0, 1, e)); lift = Math.sin(e * PI) * (.13 + .24 * run) * (1 + .25 * Math.sin(e * PI * .9) * run); pit = .55 * (1 - sm(0, .55, e)) * (1 + run * .6) - .28 * sm(.65, 1, e); }
        pit *= mv; lift *= mv; fz = fz * mv - .01; const fx = s * (.29 - .075 * mv - .03 * run), gn = Math.max(0, Math.sin(pit)) * .2 + Math.max(0, -Math.sin(pit)) * .08, idle = 1 - mv, zz = fz + .01;
        const tg = v3(fx + zz * sd + s * .07 * (cr + aim * (1 - mv)), .25 + lift * (1 - .4 * cr) + gn, zz * cd - .01 - s * (.2 * cr + .13 * aim * (1 - cr)) * idle - .05 * cr), yaw = s * .2 * (1 - mv * .8) + (s < 0 ? -.35 * aim * idle : 0);
        ik('thigh' + s, 'shin' + s, 'foot' + s, tg, v3(s * (.12 * (1 - mv) + .25 * cr) + Math.sin(yaw) * .2, 0, 1), v3(0, 0, 1)); fijar('foot' + s, eu(pit, yaw - s * .26, 0));
      }
      const sw = Math.sin(M * N) * mv, off = R_('gun').sub(R_('chest')); off.y += z * .006 + Math.cos(M * N * 2 - .9) * mv * (.014 + .025 * run) - .04 * run; off.x += sw * (.02 + .03 * run); off.z += -.02 * run;
      const qHip = X.chest.clone().multiply(eu(-.05 * run + Math.cos(M * N * 2 - 1.2) * .025 * mv, sw * .09, -sw * .05 + .1 * run)), pHip = off.applyQuaternion(X.chest).add(Jw.chest), qAim = eu(-kick * .06, 0, 0).multiply(Xg);
      const kt = v3(-.13, .27, .1 - kick * .07).add(Jw.chest); kt.y += z * .005 + Math.cos(M * N * 2) * mv * .012; const pAim = kt.sub(gp0.clone().sub(R_('gun')).applyQuaternion(qAim));
      const qG = qHip.slerp(qAim, aim), pG = pHip.lerp(pAim, aim);
      if (rb) { qG.multiply(new T.Quaternion().setFromAxisAngle(gdir, -.6 * rb)); qG.premultiply(eu(-.16 * rb, .12 * rb, 0)); pG.y -= .07 * rb; if (rl > .74 && rl < .8) pG.y += .035 * Math.sin((rl - .74) / .06 * PI); }
      G.gun.position.copy(pG.sub(Jw.chest).applyQuaternion(X.chest.clone().invert())); fijar('gun', qG);
      const magP = R_('mag').sub(R_('gun')); G.mag.position.copy(magP); G.mag.scale.setScalar(1);
      for (const s of [-1, 1]) {
        const tg = R_('hand' + s).sub(R_('gun')); if (s > 0) tg.addScaledVector(gdir, -.42 * aim); tg.applyQuaternion(X.gun).add(Jw.gun);
        const pole = R_('fore' + s).sub(R_('upper' + s).add(R_('hand' + s)).multiplyScalar(.5)), rest = pole.clone().normalize();
        if (s > 0 && rl !== null) {
          const TG = y => y.applyQuaternion(X.gun).add(Jw.gun), fo = v3(.1, -.2, 0), mg = magP.clone().add(fo), mgo = mg.clone().addScaledVector(gup, -.28), hip = v3(.43, -.02, .2).applyQuaternion(X.hips).add(Jw.hips);
          const ins = gp0.clone().sub(R_('gun')).addScaledVector(gdir, .5).addScaledVector(gup, .17).add(v3(.1, 0, 0)), ins2 = ins.clone().addScaledVector(gdir, -.17);
          const ks = [[0, tg.clone()], [.18, TG(mg.clone())], [.23, TG(mg.clone())], [.33, TG(mgo.clone())], [.47, hip], [.55, hip], [.68, TG(mgo.clone())], [.75, TG(mg.clone())], [.79, TG(mg.clone())], [.85, TG(ins.clone())], [.9, TG(ins2.clone())], [1, tg.clone()]];
          let i = 1; while (i < ks.length - 1 && rl > ks[i][0]) i++; tg.copy(ks[i - 1][1].clone().lerp(ks[i][1], sm(ks[i - 1][0], ks[i][0], rl)));
          if (rl > .23 && rl < .75) { G.mag.position.copy(tg.clone().sub(Jw.gun).applyQuaternion(X.gun.clone().invert()).sub(fo)); if (rl > .49 && rl < .53) G.mag.scale.setScalar(.001); }
        }
        ik('upper' + s, 'fore' + s, 'hand' + s, tg, rest.clone().applyQuaternion(X.chest).lerp(v3(s * .7, -.7, -.15), aim).normalize(), rest); fijar('hand' + s, X.gun);
      }
    }
    function muzzle(pos, dir) { Z.updateWorldMatrix(true, true); pos.copy(muz).applyMatrix4(G.gun.matrixWorld); dir.copy(gdir).transformDirection(G.gun.matrixWorld); }
    /* monta un arma ajena (la del juego) en el hueso del fusil: su +z queda a lo largo del cañón del modelo y su empuñadura sobre la mano de disparo */
    function monta(o, esc) {
      esc = esc || 1; const xx = gdir.clone(), yy = gup.clone(), zz = xx.clone().cross(yy), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(zz.clone().negate(), yy, xx));
      o.quaternion.copy(q); o.position.copy(gp0).addScaledVector(gdir, .5 + .04 * esc).addScaledVector(gup, -.115 + .12 * esc).sub(R_('gun')); o.scale.setScalar(esc); G.gun.add(o);
    }
    /* brazos guiados desde fuera: A = mano delantera (+x), B = mano del gatillo, en el espacio del padre de root (se corrigen posición, giro y escala del soldado) */
    function manos(tA, tB) {
      const sc = Z.scale.x, cy = Math.cos(Z.rotation.y), sy = Math.sin(Z.rotation.y);
      const loc = t => { const x = t.x - Z.position.x, y = t.y - Z.position.y, zz = t.z - Z.position.z; return v3((x * cy - zz * sy) / sc, y / sc, (x * sy + zz * cy) / sc); };
      [[1, tA], [-1, tB]].forEach(([s, t]) => { const rest = R_('fore' + s).sub(R_('upper' + s).add(R_('hand' + s)).multiplyScalar(.5)).normalize(); ik('upper' + s, 'fore' + s, 'hand' + s, loc(t), v3(s * .7, -1, -.3).normalize(), rest); fijar('hand' + s, X.gun); });
    }
    /* copia la pose de otro soldado (para el cadáver del jugador) */
    function copiar(o) { for (const n of names) { G[n].position.copy(o.bones[n].position); G[n].quaternion.copy(o.bones[n].quaternion); G[n].scale.copy(o.bones[n].scale); } Z.position.copy(o.root.position); Z.rotation.copy(o.root.rotation); Z.scale.copy(o.root.scale); setLod(o.lod); Z.updateMatrixWorld(true); }
    function hideLegs(b) { for (const s of [-1, 1]) G['thigh' + s].scale.setScalar(b ? .001 : 1); }
    update(0, 0);
    return { root: Z, skel, bones: G, update, makeShadow, muzzle, monta, manos, copiar, hideLegs, setLod, get lod() { return lodAct; }, get phase() { return st0.ph; }, tris: [0, 1, 2].map(lv => geometria(lv, C).tris), draws: [0, 1, 2].map(lv => geometria(lv, C).parts.length) };
  }
  function precalentar(paletas) { for (const C of paletas || [{}]) for (const lv of [0, 1, 2]) geometria(lv, C); }
  return { crear, precalentar };
})();
