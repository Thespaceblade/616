// 616 | A cargo port by night, in parts: ship-to-shore cranes, yard cranes, container stacks, an oil tanker, a container ship, quay, sheds, tanks and
// pipework, elevated walkways, floodlight masts, and a skyline. Nothing here belongs to one scene. Metres; x along the quay, y up, z out over the water.
//
//   const L = PORT.light()            the work lamps. L.add([x, y, z], reach, strength, colour), up to 32; L.on(material) lets a material take their light
//   const M = PORT.mats(L)            the finishes: steel, dull, dark, conc, yard, hull, glass, lit (lamps), warm (windows), box (containers), rope
//   PORT.crane(k, M, o)               a ship-to-shore gantry crane into the kit k, its waterside rail at z = 0. o: { up: boom raised, trolley: z of the
//                                     trolley, load: false | true (a container on the spreader) | metres of bare rope, col } -> { lamps, tip, hook }
//   PORT.repeat(S, M, make, places)   one model drawn at many places [x, y, z, ry]: make(k) fills a kit once. A draw for each finish, not for each copy
//   PORT.yardCrane(k, M, o)           a rubber-tyred gantry over a block of stacks: { span, h, col }
//   PORT.stacks(o)                    a block of containers: { x, z, bays, rows, high, gap, R, fix: [[bay, row, tiers]] } -> [[x, y, z, len, ry, colour]]
//   PORT.containers(S, M, list, name) draws any such list: one draw, 12 triangles each
//   PORT.tanker(S, M, o)              { x, z, len, beam, deck, water, name, R } bow towards +x -> { deck, group, lamps, at(u, v) }
//   PORT.boxship(S, M, o)             { x, z, len, beam, deck, water, R }
//   PORT.quay(S, M, o)                { x0, x1, z1, water }: the apron, its wall, fenders, bollards, crane rails and painted lines
//   PORT.shed(k, M, o), PORT.tank(k, M, o), PORT.pipes(k, M, points, n), PORT.walkway(k, M, o), PORT.mast(k, M, x, z, h) -> lamps
//   PORT.skyline(S, towers)           [[x, z, w, d, h, kind], ...] far lit towers in one draw
//   PORT.glows(S, lamps)              the bloom of every lamp [[x, y, z, size, colour]], one draw for each colour
//
// SIZES. The crane is a super post-Panamax one. Its reach, 213 ft (65 m) from the waterside rail out over the ship, is what PortMiami's tariff gives, read
// in search results only: the page itself was not opened. The 100 ft (30.5 m) between its rails is a common figure for the class, with no source here, and
// its other sizes are judged. Containers are ISO: 12.19 or 6.06 by 2.44 by 2.59 m. The tanker is a type, about 230 m long, not a survey of one ship.
//
// LIGHT. A yard has far more lamps than a scene can have real lights. PORT.light works its lamps out in the vertex shader (reach, distance, angle), so
// they cost nothing per pixel; things with few corners (the apron) are cut fine for it. They cast no shadow.
window.PORT = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, { rng, cv, tex } = K, C = c => new T.Color(c), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sh = K.kit.shape, lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const cube = () => sh.cube, drum = n => sh.drum(n || 10);

  // ================================================================ light
  const MAX = 32;
  function light() {
    const at = Array.from({ length: MAX }, () => new T.Vector4(0, -1e4, 0, 1)), col = Array.from({ length: MAX }, () => V()), u = { pAt: { value: at }, pCol: { value: col } }; let n = 0;
    return { u, get count() { return n; }, add(p, reach, k = 1, c = '#ffe2b8') { if (n >= MAX) { console.warn('PORT.light: more than ' + MAX + ' lamps'); return; } at[n].set(p[0], p[1], p[2], reach); const q = C(c).multiplyScalar(k); col[n++].set(q.r, q.g, q.b); },
      on(m) {
        const was = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
        m.onBeforeCompile = function (s, r) { was?.call(this, s, r); Object.assign(s.uniforms, u);
          s.vertexShader = `uniform vec4 pAt[${MAX}]; uniform vec3 pCol[${MAX}]; varying vec3 vPort;\n` + s.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
            { vec4 w = vec4(transformed, 1.); vec3 nw = objectNormal;
              #ifdef USE_INSTANCING
                w = instanceMatrix * w; nw = mat3(instanceMatrix) * nw;
              #endif
              w = modelMatrix * w; nw = normalize(mat3(modelMatrix) * nw); vPort = vec3(0.);
              for (int i = 0; i < ${MAX}; i ++) { vec3 d = pAt[i].xyz - w.xyz; float r = length(d), f = max(0., 1. - r / pAt[i].w); vPort += pCol[i] * f * f * (.16 + .84 * max(0., dot(nw, d / max(r, .01)))); } }`);
          s.fragmentShader = 'varying vec3 vPort;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vPort * diffuseColor.rgb;'); };
        m.customProgramCacheKey = () => key + '616-port'; m.needsUpdate = true; return m;
      } };
  }

  // ================================================================ finishes
  const speck = (g, R, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * a})`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); } };
  // One picture for a container: a long side (left half), an end with doors, a roof. Light and shade of the pressed ribs, rust at the edges.
  const boxPic = relief => tex(cv(1024, 256, g => {
    const R = rng(4), W = 1024, H = 256; g.fillStyle = relief ? '#8080ff' : '#e8e8e8'; g.fillRect(0, 0, W, H);
    const ribs = (x0, w, y0, h, step) => { for (let x = x0; x < x0 + w - 1; x += step) { if (relief) { g.fillStyle = '#4080e0'; g.fillRect(x, y0, step * .22, h); g.fillStyle = '#c080e0'; g.fillRect(x + step * .5, y0, step * .22, h); } else { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + step * .5, y0, step * .3, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y0, step * .2, h); } } };
    ribs(12, 488, 18, 220, 11); ribs(776, 240, 8, 240, 10);
    if (!relief) {
      g.fillStyle = 'rgba(0,0,0,.32)'; for (const [x, w] of [[0, 10], [502, 10], [512, 8], [760, 8]]) g.fillRect(x, 0, w, H); g.fillRect(0, 0, 768, 12); g.fillRect(0, H - 14, 768, 14);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(638, 14, 3, 226); for (const x of [560, 600, 680, 720]) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 3, 12, 3, 230); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x, 12, 4, 230); g.fillStyle = 'rgba(40,40,40,.8)'; g.fillRect(x - 8, 130, 20, 6); }
      for (let i = 0; i < 90; i++) { const x = R() * W, y = R() * H, r = 4 + R() * 26, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(84,44,22,${.1 + R() * .3})`); q.addColorStop(1, 'rgba(84,44,22,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
      for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(70,36,18,${R() * .25})`; const x = R() * 768; g.fillRect(x, R() * 60, 1 + R() * 3, 40 + R() * 180); } speck(g, R, W, H, 3000, .1);
    }
  }), !relief);
  const boxGeo = () => sh.own('port container', () => { const g = new T.BoxGeometry(1, 1, 1), U = g.attributes.uv, put = (f, a, b) => { for (let i = f * 4; i < f * 4 + 4; i++) U.setX(i, lerp(a, b, U.getX(i))); }; put(0, .5, .75); put(1, .5, .75); put(2, .755, .995); put(3, .755, .995); put(4, 0, .5); put(5, 0, .5); return g; });
  const hullPic = () => tex(cv(1024, 512, g => { const R = rng(31); g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, 1024, 512); for (let y = 0; y < 512; y += 64) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, y, 1024, 2); } for (let x = 0; x < 1024; x += 128) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 2, 512); }
    for (let i = 0; i < 260; i++) { const x = R() * 1024, y = R() * 300, l = 40 + R() * 200, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(122,62,28,${R() * .5})`); q.addColorStop(1, 'rgba(122,62,28,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + R() * 9, l); }
    for (let i = 0; i < 120; i++) { const x = R() * 1024, y = R() * 512, r = 8 + R() * 50, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${R() < .6 ? '96,52,28' : '20,18,16'},${R() * .4})`); q.addColorStop(1, 'rgba(60,40,30,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } speck(g, R, 1024, 512, 5000, .12); }), true);
  const yardPic = () => { const t = tex(cv(1024, 1024, g => { const R = rng(8), n = 1024; g.fillStyle = '#7b7a77'; g.fillRect(0, 0, n, n); speck(g, R, n, n, 26000, .16);
    for (let i = 0; i < 90; i++) for (const dx of [0]) { const x = R() * n, y = R() * n, r = 20 + R() * 130, q = g.createRadialGradient(x, y, 0, x, y, r), c = R() < .75 ? '18,18,20' : '170,166,158'; q.addColorStop(0, `rgba(${c},${R() * .3})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.strokeStyle = 'rgba(20,20,22,.6)'; for (let i = 0; i <= 4; i++) { g.lineWidth = 3; g.strokeRect(i * 256, 0, 0, n); g.strokeRect(0, i * 256, n, 0); } for (let i = 0; i < 24; i++) { g.lineWidth = 1 + R() * 1.4; g.beginPath(); let x = R() * n, y = R() * n; g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (R() - .5) * 90, y += (R() - .5) * 90); g.stroke(); }
    for (let i = 0; i < 40; i++) { const x = R() * n, y = R() * n; g.strokeStyle = `rgba(14,14,16,${.1 + R() * .2})`; g.lineWidth = 9; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 200, y + 10 - R() * 20, x + 300, y + 40 * (R() - .5), x + 600, y + 90 * (R() - .5)); g.stroke(); } }), true); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
  function mats(L) {
    const on = m => L ? L.on(m) : m, own = { own: true, vertexColors: true };
    const h = hullPic(); h.wrapS = h.wrapT = T.RepeatWrapping; h.repeat.set(1 / 32, 1 / 16); h.anisotropy = 8; const bp = boxPic(false), bn = boxPic(true); bp.anisotropy = bn.anisotropy = 8;
    const lamp = (c, k) => Object.assign(K.mat.basic({ color: C(c).multiplyScalar(k) }), { userData: { noShadow: true } });
    return { steel: on(K.surface('steelwork', { ...own })), dull: on(K.surface('steelwork', { ...own, roughness: .8, metalness: 0 })), dark: on(K.surface('iron', { ...own, metalness: .3 })), conc: on(K.surface('concrete', { ...own })),
      yard: on(K.mat({ map: yardPic(), roughness: .82, metalness: 0, vertexColors: true })), hull: on(K.mat({ map: h, vertexColors: true, roughness: .62, metalness: .1, side: T.DoubleSide })), glass: on(K.mat({ color: '#0d1418', vertexColors: true, roughness: .12, metalness: .3 })),
      box: on(K.mat({ map: bp, normalMap: bn, normalScale: new T.Vector2(.7, .7), roughness: .62, metalness: .1 })), lit: lamp('#fff1d8', 4), white: lamp('#eaf3ff', 4), warm: lamp('#ffca86', 1.15), red: lamp('#ff2a1a', 3), rope: K.mat({ color: '#15171a', roughness: .7, metalness: .4 }) };
  }

  // ================================================================ one model, many places
  function repeat(S, M, make, places, name = 'Port') {
    const hold = new T.Group(), k = K.kit({ to: hold, merge: true }), info = make(k); k.finish(hold); const m = new T.Matrix4(), out = [];
    for (const e of hold.children.slice()) { const I = places.length > 1 ? new T.InstancedMesh(e.geometry, e.material, places.length) : new T.Mesh(e.geometry, e.material); places.forEach(([x, y, z, ry = 0], i) => { m.makeRotationY(ry).setPosition(x, y, z); places.length > 1 ? I.setMatrixAt(i, m) : I.applyMatrix4(m); }); I.name = name; I.castShadow = !e.material.userData.noShadow; I.receiveShadow = !e.material.userData.noShadow; I.frustumCulled = places.length === 1; I.userData.noContact = true; S.add(I); out.push(I); }
    return { meshes: out, info, at: p => places.map(([x, y, z, ry = 0]) => V(...p).applyAxisAngle(V(0, 1, 0), ry).add(V(x, y, z)).toArray()) };
  }

  // ================================================================ cranes
  function crane(k, M, { up = false, trolley = 24, load = false, col = '#8fa3ad', trim = '#c7cdd0' } = {}) {
    const b = (m, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => k.put(cube(), m, c, x, y, z, w, h, d, rx, ry, rz), r = (c, a, q, t = .12, m = M.dull) => k.rod(drum(6), m, c, a, q, t), beam = (c, a, q, w, d = w) => k.rod(cube(), M.steel, c, a, q, w, d);
    const G = 30.5, X = 8.6, B = 43, lamps = [], rail = (a, q, h = 1.1) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) / 3)); for (let i = 0; i <= n; i++) { const p = [0, 1, 2].map(j => lerp(a[j], q[j], i / n)); r(trim, p, [p[0], p[1] + h, p[2]], .03); } for (const y of [h * .55, h]) r(trim, [a[0], a[1] + y, a[2]], [q[0], q[1] + y, q[2]], .035); };
    for (const z of [0, -G]) {
      b(M.steel, col, 0, 2.3, z, 25, 1.7, 1.3); for (const s of [-1, 1]) { b(M.dark, '#4b5156', s * 9.4, 1.05, z, 6.6, .9, .9); for (let i = 0; i < 4; i++) k.put(drum(12), M.dark, '#33373b', s * 9.4 - 2.4 + i * 1.6, .45, z, .42, .3, .42, PI / 2); b(M.steel, '#d8a22c', s * 12.7, 1.5, z, .5, 1.1, .8); }
      for (const s of [-1, 1]) b(M.steel, col, s * X, B / 2 + 1.5, z, 1.5, B - 2, 1.7); b(M.steel, col, 0, 15, z, X * 2, 2, 1.4); b(M.steel, col, 0, B - .6, z, X * 2 + 1.5, 2.2, 1.6);
    }
    for (const s of [-1, 1]) {
      b(M.steel, col, s * X, 15, -G / 2, 1.3, 1.9, G); b(M.steel, col, s * X, B - .6, -G / 2, 1.3, 2, G); beam(col, [s * X, 16, -G], [s * X, B - 1.6, 0], .8); beam(col, [s * X, 3, 0], [s * X, 14.2, -G / 2], .7); beam(col, [s * X, 3, -G], [s * X, 14.2, -G / 2], .7);
      // the frame that holds the boom, and its stays
      beam(col, [s * 6, B, 0], [s * 1.6, 74, -4], 1.1); beam(col, [s * 6, B, -G], [s * 1.6, 73.4, -5], .8);
    }
    b(M.steel, col, 0, 73.6, -4.4, 5, 1.6, 2.4); rail([-2.4, 74.5, -3.2], [2.4, 74.5, -3.2]); b(M.red, '#fff', 0, 76.4, -4.4, .4, .5, .4); r(trim, [0, 74, -4.4], [0, 76.3, -4.4], .06);
    // stairs up one leg
    for (let i = 0; i < 13; i++) { const y = 3 + i * 3.05, a = i % 2 ? -1 : 1; beam('#9aa3a8', [X + 1.5, y, -G + 1.4 - a * 1.8], [X + 1.5, y + 3, -G + 1.4 + a * 1.8], .75, .12); b(M.dull, '#7d868b', X + 1.5, y + 3, -G + 1.4 + a * 2.4, 1, .1, 1.2); r(trim, [X + 2, y + 1, -G + 1.4 - a * 1.8], [X + 2, y + 4, -G + 1.4 + a * 1.8], .035); }
    // the boom: two girders with ties, walks on both sides; the part beyond the hinge swings up
    const girders = (z0, z1) => { for (const s of [-1, 1]) { b(M.steel, col, s * 3.4, 0, (z0 + z1) / 2, .9, 2.3, z1 - z0); b(M.dull, '#6d767b', s * 4.6, -.6, (z0 + z1) / 2, 1.2, .1, z1 - z0); rail([s * 5.1, -.55, z0], [s * 5.1, -.55, z1]); } const n = Math.round((z1 - z0) / 7); for (let i = 0; i <= n; i++) { const z = lerp(z0 + .4, z1 - .4, i / n); b(M.steel, col, 0, .8, z, 6.6, .5, .5); if (i < n) beam(col, [i % 2 ? -3.2 : 3.2, .9, z], [i % 2 ? 3.2 : -3.2, .9, lerp(z0 + .4, z1 - .4, (i + 1) / n)], .3); } };
    k.at(0, B + 2, 0, 0, () => girders(-46, 3)); const tilt = up ? -1.36 : 0, on = z => { const c = Math.cos(tilt), s = Math.sin(tilt); return [0, B + 2 - s * (z - 3), 3 + c * (z - 3)]; };
    k.at(0, B + 2, 3, 0, () => k.at(0, 0, -3, 0, () => girders(3, 65)), tilt); for (const s of [-1, 1]) { if (up) { r('#aab3b8', [s * 1.7, 74, -4], [s * 3.4, on(40)[1], on(40)[2]], .11); } else for (const z of [31, 60]) r('#aab3b8', [s * 1.7, 74.2, -4], [s * 3.4, B + 3.1, z], .13); r('#aab3b8', [s * 1.7, 73.6, -5], [s * 3.4, B + 3.1, -G], .13); }
    // machinery house, trolley, cab and spreader
    b(M.steel, trim, 0, B + 6.1, -G - 4, 7.6, 5.4, 15); b(M.dull, '#7f888d', 0, B + 9, -G - 4, 8.2, .4, 15.6); for (let i = 0; i < 5; i++) b(M.dark, '#565e63', 3.86, B + 6.4, -G - 9 + i * 2.6, .1, 1.6, 1.4);
    const tz = up ? -12 : trolley; b(M.dark, '#4a5156', 0, B + .7, tz, 6, .9, 6.4); b(M.steel, trim, 2.4, B - 2.1, tz + 5, 2.3, 2.5, 3); b(M.glass, '#26343c', 2.4, B - 2.3, tz + 6.55, 2.1, 1.7, .1); b(M.warm, '#fff', 2.4, B - 1.2, tz + 6.62, 1.6, .12, .05); b(M.glass, '#26343c', 3.58, B - 2.3, tz + 5.2, .06, 1.6, 2.2);
    const drop = typeof load === 'number' ? load : load ? 12 : 9, hy = B - drop; for (const s of [-1, 1]) for (const q of [-1, 1]) k.rod(drum(5), M.rope, '#fff', [s * 1.9, B + .4, tz + q * 1.5], [s * 1.9, hy, tz + q * .8], .045); if (typeof load !== 'number') { b(M.dark, '#c79a24', 0, hy, tz, 12, .5, 1.6); b(M.dark, '#c79a24', 0, hy + .5, tz, 4, .7, 2.2); for (const s of [-1, 1]) b(M.dark, '#c79a24', s * 5.9, hy, tz, .4, .5, 2.4); }
    // floodlights: under the boom, on the portal, on the back reach
    const lamp = (x, y, z, m = M.white) => { b(M.dark, '#3a4045', x, y + .22, z, .9, .3, .7); b(m, '#fff', x, y, z, .75, .14, .55); lamps.push([x, y - .2, z]); };
    for (const z of [-40, -22, -6]) for (const s of [-1, 1]) lamp(s * 4.2, B + .2, z); if (!up) for (const z of [18, 34, 50, 63]) for (const s of [-1, 1]) lamp(s * 4.2, B + .2, z); for (const s of [-1, 1]) { lamp(s * 6, 13.7, 1.2); lamp(s * 6, 13.7, -G - 1.2); }
    return { lamps, tip: on(65), hook: [0, hy, tz] };
  }
  function yardCrane(k, M, { span = 23.5, h = 20, col = '#b98f2a' } = {}) {
    const b = (m, c, x, y, z, w, H, d) => k.put(cube(), m, c, x, y, z, w, H, d), X = 5.4, Z = span / 2, lamps = [];
    for (const z of [-Z, Z]) { b(M.steel, col, 0, 2.2, z, 13.6, 1, 1); for (const s of [-1, 1]) { b(M.steel, col, s * X, h / 2 + 1, z, .9, h - 2, .9); for (const q of [-1.1, 1.1]) k.put(drum(14), M.dark, '#17191b', s * X + q, .8, z, .8, .6, .8, PI / 2); } b(M.steel, col, 0, h * .45, z, X * 2, .7, .6); b(M.steel, '#8c979c', 3.4, 4.2, z + .9 * Math.sign(z), 3.6, 2.6, 1.4); }
    for (const s of [-1, 1]) { b(M.steel, col, s * X, h, 0, 1, 1.7, span + 3); k.rod(drum(5), M.dull, '#d8c9a0', [s * 6.1, h + 1.9, -Z], [s * 6.1, h + 1.9, Z], .04); for (let i = 0; i <= 8; i++) k.rod(drum(5), M.dull, '#d8c9a0', [s * 6.1, h + .8, lerp(-Z, Z, i / 8)], [s * 6.1, h + 1.9, lerp(-Z, Z, i / 8)], .03); }
    b(M.dark, '#4a5156', 0, h + 1.1, 3, 11.6, 1, 4.2); b(M.steel, '#c7cdd0', 3.6, h - 2, 6.4, 2, 2.2, 2.2); b(M.glass, '#26343c', 3.6, h - 2.1, 7.55, 1.8, 1.4, .1); for (const s of [-1, 1]) { k.rod(drum(5), M.rope, '#fff', [s * 2, h, 3], [s * 2, h - 5, 3], .05); for (const z of [-Z + 2, Z - 2]) { b(M.lit, '#fff', s * 4.4, h - 1.05, z, .7, .14, .5); lamps.push([s * 4.4, h - 1.2, z]); } } b(M.dark, '#c79a24', 0, h - 5, 3, 12, .45, 1.6);
    return { lamps };
  }

  // ================================================================ containers
  const PAINT = ['#7a2f24', '#8f3b26', '#6d2a22', '#24486b', '#2f5f86', '#1f3c56', '#2f5d49', '#4a6b46', '#9a9c9a', '#b9b6ac', '#c4b98f', '#a5642a', '#5b6066', '#3a4148', '#8a7a34'];
  function stacks({ x, z, bays = 6, rows = 6, high = 5, gap = .45, R = rng(1), fix = [], lean = .62, len = 12.19 }) {
    const out = [], set = new Map(fix.map(([b, r, t]) => [b + '/' + r, t]));
    for (let b = 0; b < bays; b++) { let run = 1 + R() * high | 0; for (let r = 0; r < rows; r++) { if (R() < .55) run = clamp(run + (R() < lean ? 1 : -1) * (1 + R() * 1.6 | 0), 0, high); const n = set.get(b + '/' + r) ?? run, half = R() < .16; for (let t = 0; t < n; t++) { const c = PAINT[R() * PAINT.length | 0], j = () => (R() - .5) * .07, X = x + b * (len + 1.1), Z = z - r * (2.44 + gap); if (half) for (const s of [-1, 1]) out.push([X + s * 3.06 + j(), 1.3 + .12 + t * 2.59, Z + j(), 6.06, 0, s > 0 ? c : PAINT[R() * PAINT.length | 0]]); else out.push([X + j(), 1.3 + .12 + t * 2.59, Z + j(), len, 0, c]); } } }
    return out;
  }
  function containers(S, M, list, name = 'Containers') {
    const m = new T.InstancedMesh(boxGeo(), M.box, list.length), Q = new T.Quaternion(), X = new T.Matrix4(), E = new T.Euler(); list.forEach(([x, y, z, len, ry = 0, c, rx = 0, rz = 0], i) => { m.setMatrixAt(i, X.compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V(len, 2.57, 2.44))); m.setColorAt(i, C(c)); });
    m.name = name; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.noContact = true; S.add(m); return m;
  }

  // ================================================================ ships
  // Half the beam of a hull at u (0 stern, 1 bow) and v (0 keel, 1 deck).
  const half = (u, v, fine) => { const bow = Math.pow(clamp((1 - u) / fine, 0, 1), lerp(.75, .42, v)), aft = lerp(sm(-.02, .22, u), 1, Math.pow(v, .5) * .94); return Math.sqrt(bow) * aft * Math.pow(clamp(v * 7 + .25, 0, 1), .4); };
  function hull(S, M, { x, z, len, beam, deck, water, col, boot, name, fine = .16, sheer = 3, R = rng(3) }) {
    const nu = 90, vs = [0, .1, .2, .3, .301, .5, .7, .85, 1], keel = water - 4, pos = [], uv = [], cl = [], ix = [], top = u => deck + sheer * Math.pow(sm(.8, 1, u), 1.5), pt = (u, v, s) => { const y = lerp(keel, top(u), v), rake = 9 * Math.pow(sm(.88, 1, u), 2) * v; return [x - len / 2 + u * len + rake, y, z + s * half(u, v, fine) * beam / 2]; };
    const c1 = C(col), c0 = C(boot), line = (water + 1.6 - keel) / (deck - keel); vs[3] = line; vs[4] = line + .001;
    for (const s of [1, -1]) { const o = pos.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j < vs.length; j++) { const u = i / nu, p = pt(u, vs[j], s); pos.push(...p); uv.push(p[0], p[1] * 1.05); const c = j <= 3 ? c0 : c1; cl.push(c.r, c.g, c.b); } for (let i = 0; i < nu; i++) for (let j = 0; j < vs.length - 1; j++) { const a = o + i * vs.length + j, b = a + vs.length; s > 0 ? ix.push(a, b, b + 1, a, b + 1, a + 1) : ix.push(a, b + 1, b, a, a + 1, b + 1); } }
    // the deck and the transom
    { const o = pos.length / 3, d = C('#6e3a30'); for (let i = 0; i <= nu; i++) { const u = i / nu; for (const s of [-1, 1]) { const p = pt(u, 1, s); pos.push(p[0], p[1] - .02, p[2]); uv.push(p[0], p[2]); cl.push(d.r, d.g, d.b); } } for (let i = 0; i < nu; i++) { const a = o + i * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
    { const o = pos.length / 3; vs.forEach((v, j) => { for (const s of [-1, 1]) { pos.push(...pt(0, v, s)); uv.push(s * 9, v * 14); const c = j <= 3 ? c0 : c1; cl.push(c.r, c.g, c.b); } }); for (let j = 0; j < vs.length - 1; j++) { const a = o + j * 2; ix.push(a, a + 3, a + 1, a, a + 2, a + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, M.hull); m.name = name + ' hull'; m.castShadow = m.receiveShadow = true; m.userData.noContact = true; S.add(m);
    // a strip of the side, for letters: from u0 to u1, between two heights as shares of the depth
    const strip = (s, u0, u1, v0, v1, mat, flip) => { const P = [], U = [], I = [], n = 14; for (let i = 0; i <= n; i++) for (const v of [v0, v1]) { const u = lerp(u0, u1, i / n), p = pt(u, v, s), q = pt(u + .004, v, s), nx = -(q[2] - p[2]) * s, nz = (q[0] - p[0]), l = Math.hypot(nx, nz) || 1; P.push(p[0] + nx / l * .12, p[1], p[2] + s * nz / l * .12); U.push(flip ? 1 - i / n : i / n, v === v0 ? 0 : 1); } for (let i = 0; i < n; i++) { const a = i * 2; s > 0 ? I.push(a, a + 2, a + 3, a, a + 3, a + 1) : I.push(a, a + 3, a + 2, a, a + 1, a + 3); } const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); e.setIndex(I); e.computeVertexNormals(); const o = new T.Mesh(e, mat); o.name = name + ' name'; o.userData.noContact = true; o.renderOrder = 1; S.add(o); };
    return { mesh: m, pt, top, strip };
  }
  const word = t => { const c = cv(1024, 192, g => { g.clearRect(0, 0, 1024, 192); g.fillStyle = '#e4e0d4'; g.font = '700 168px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.split('').join(' '), 512, 100); const R = rng(9); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${R() * .5})`; g.fillRect(R() * 1024, R() * 192, 1 + R() * 14, 1 + R() * 5); } }); return tex(c, true); };
  const house = (k, M, x, y, z, w, d, floors, R, bridge) => {   // the white block aft: decks, rows of ports, a bridge with wings
    const b = (m, c, X, Y, Z, W, H, D) => k.put(cube(), m, c, X, Y, Z, W, H, D), rail = (x0, z0, x1, z1, Y) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.4)); for (let i = 0; i <= n; i++) k.rod(drum(4), M.dull, '#cfd2cf', [lerp(x0, x1, i / n), Y, lerp(z0, z1, i / n)], [lerp(x0, x1, i / n), Y + 1.1, lerp(z0, z1, i / n)], .03); for (const h of [.55, 1.1]) k.rod(drum(4), M.dull, '#cfd2cf', [x0, Y + h, z0], [x1, Y + h, z1], .03); };
    for (let f = 0; f < floors; f++) { const Y = y + f * 3, W = w - f * .9, D = d - (f > 1 ? 2 : 0); b(M.steel, '#c9c8bf', x, Y + 1.5, z, W, 3, D); b(M.steel, '#a9aaa4', x, Y + 2.95, z, W + 2.4, .16, D + 2.4); rail(x + W / 2 + 1.1, z - D / 2 - 1.1, x + W / 2 + 1.1, z + D / 2 + 1.1, Y + 3); for (const s of [-1, 1]) rail(x - W / 2 - 1.1, z + s * (D / 2 + 1.1), x + W / 2 + 1.1, z + s * (D / 2 + 1.1), Y + 3);
      for (let i = 0, n = Math.round(D / 2.6); i < n; i++) { const Z = z - D / 2 + (i + .5) * D / n; b(R() < .42 ? M.warm : M.glass, R() < .5 ? '#fff' : '#20282c', x + W / 2 + .03, Y + 1.75, Z, .06, .8, .75); } for (const s of [-1, 1]) for (let i = 0, n = Math.round(W / 3); i < n; i++) b(R() < .4 ? M.warm : M.glass, '#dfe6e6', x - W / 2 + (i + .5) * W / n, Y + 1.75, z + s * (D / 2 + .03), .75, .8, .06); }
    const Y = y + floors * 3, W = w - floors * .9; b(M.steel, '#c9c8bf', x + 1, Y + 1.7, z, W * .7, 3.4, bridge); b(M.glass, '#26343c', x + 1 + W * .35 + .03, Y + 2.1, z, .08, 1.3, bridge - .8); b(M.steel, '#a9aaa4', x + 1, Y + 3.45, z, W * .7 + 1.2, .2, bridge + 1); k.rod(cube(), M.steel, '#c9c8bf', [x, Y + 3.5, z], [x, Y + 12, z], .5); for (const h of [6, 8.6]) b(M.steel, '#c9c8bf', x, Y + h, z, .3, .3, 6); b(M.dull, '#d8d8d0', x + .6, Y + 9.5, z, .3, .5, 4.4);
    return Y;
  };
  function tanker(S, M, { x = 0, z = 25, len = 228, beam = 36, deck = 9.6, water = -2.5, name = '', R = rng(12), col = '#454c52', boot = '#7a3026' } = {}) {
    const H = hull(S, M, { x, z, len, beam, deck, water, col, boot, name: name || 'Tanker', R }), g = new T.Group(); g.name = (name || 'Tanker') + ' deck'; S.add(g); const k = K.kit({ to: g, merge: true }), b = (m, c, X, Y, Z, W, h, D, rx, ry, rz) => k.put(cube(), m, c, x + X, deck + Y, z + Z, W, h, D, rx, ry, rz), P = (a) => [x + a[0], deck + a[1], z + a[2]], r = (c, a, q, t, m = M.dull, n = 8) => k.rod(drum(n), m, c, P(a), P(q), t), lamps = [], half2 = beam / 2;
    // the pipe rack down the middle, its frames, the walk above it
    const x0 = -len / 2 + 44, x1 = len / 2 - 26, pipes = [[-3.6, .3], [-2.7, .3], [-1.8, .22], [-.9, .3], [.2, .36], [1.3, .3], [2.2, .2], [3.1, .3]]; pipes.forEach(([Z, t], i) => r(['#8b5a3c', '#9aa0a2', '#7d8386', '#a0673e', '#8b9194', '#6f777b', '#b0a07a', '#8b5a3c'][i], [x0 - 3, 1.5, Z], [x1, 1.5, Z], t, M.dull, 9));
    for (let X = x0; X < x1; X += 7) { b(M.dull, '#6b7276', X, .75, 0, .3, 1.5, 9); b(M.dull, '#6b7276', X, 1.05, 0, .35, .2, 9.6); for (const s of [-1, 1]) b(M.dull, '#6b7276', X, 2, s * 4.7, .22, 4, .22); }
    b(M.dull, '#7f8588', (x0 + x1) / 2, 4.05, 4.7, x1 - x0 + 4, .12, 1.4); for (const Z of [4.05, 5.35]) { for (const h of [.6, 1.15]) r('#c9b35a', [x0 - 2, 4.1 + h, Z], [x1 + 2, 4.1 + h, Z], .035, M.dull, 4); for (let X = x0 - 2; X <= x1 + 2; X += 3.5) r('#c9b35a', [X, 4.1, Z], [X, 5.25, Z], .03, M.dull, 4); }
    // manifolds amidships, with valves, drip trays and hose cranes
    for (let i = 0; i < 4; i++) { const X = -6 + i * 4; for (const s of [-1, 1]) { r('#9aa0a2', [X, 1.9, 0], [X, 1.9, s * (half2 - 5)], .3, M.dull, 10); k.put(drum(12), M.dark, '#a43a2a', x + X, deck + 1.9, z + s * (half2 - 4.8), .5, .3, .5, PI / 2); k.put(drum(12), M.dark, '#a43a2a', x + X, deck + 2.7, z + s * (half2 - 8), .42, .08, .42); r('#8d8f90', [X, 1.9, s * (half2 - 8)], [X, 2.7, s * (half2 - 8)], .06); } }
    for (const s of [-1, 1]) b(M.dull, '#5c6367', 0, .5, s * (half2 - 5), 18, .6, 3); for (const s of [-1, 1]) { r('#c7a13a', [9, 0, s * 9], [9, 9, s * 9], .5, M.steel, 12); k.rod(cube(), M.steel, '#c7a13a', P([9, 8.6, s * 9]), P([-6, 13.4, s * 11]), .55); k.rod(drum(5), M.rope, '#fff', P([-6, 13.2, s * 11]), P([-6, 5, s * 11]), .05); }
    // tank hatches, cleaning ports, vents, frames across the deck
    for (let i = 0; i < 9; i++) { const X = lerp(x0 + 2, x1 - 6, i / 8); b(M.dull, '#5d342b', X + 4, .28, 0, .3, .56, beam - 3 - (i > 7 ? 9 : 0)); for (const s of [-1, 1]) { const Z = s * (half2 * .58 - (i > 7 ? 4 : 0)); k.put(drum(14), M.steel, '#8d3f31', x + X, deck + .55, z + Z, .95, 1.1, .95); k.put(drum(14), M.dark, '#60686c', x + X, deck + 1.16, z + Z, 1.05, .14, 1.05); r('#a9aeb0', [X + 6.5, 0, Z + s], [X + 6.5, 3.4, Z + s], .14); k.put(drum(10), M.dark, '#60686c', x + X + 6.5, deck + 3.5, z + Z + s, .3, .5, .3); b(M.dull, '#777d80', X + 9, .35, Z - s * 2, .8, .7, .8); } }
    // rails along the edge of the deck, bollards, windlass, foremast, anchor chains
    for (const s of [-1, 1]) { let last = null; for (let i = 0; i <= 76; i++) { const u = i / 76 * .985, p = H.pt(u, 1, s), q = [p[0], p[1], p[2] - s * .35]; k.rod(drum(4), M.dull, '#c4c6c0', q, [q[0], q[1] + 1.15, q[2]], .035); if (last) for (const h of [.6, 1.15]) k.rod(drum(4), M.dull, '#c4c6c0', [last[0], last[1] + h, last[2]], [q[0], q[1] + h, q[2]], .032); last = q; } for (let i = 0; i < 12; i++) for (const e of [-.6, .6]) k.put(drum(10), M.dark, '#c9b35a', x - len / 2 + 14 + i * 17 + e, deck + .5, z + s * (half2 - 1.6 - (i > 10 ? 5 : 0)), .3, 1, .3); }
    { const X = len / 2 - 16; k.at(x + X, deck + 1.2, z, 0, () => { for (const s of [-1, 1]) { k.put(drum(14), M.dark, '#5f676b', 0, .8, s * 3, 1, 1.6, 1, PI / 2); k.put(cube(), M.dark, '#4f575b', 1.6, .6, s * 3, 1.6, 1.4, 2); } k.rod(drum(8), M.steel, '#c9c8bf', [6, 0, 0], [6, 13, 0], .28); k.put(cube(), M.steel, '#c9c8bf', 6, 9, 0, .3, .3, 3); k.put(cube(), M.white, '#fff', 6.3, 12.4, 0, .3, .3, .5); }); lamps.push([x + X + 6.4, deck + 13.4, z]); }
    // the block aft, funnel, boats
    const hx = -len / 2 + 25; house(k, M, x + hx, deck, z, 21, beam - 5, 5, R, beam); k.put(cube(), M.steel, '#3a3f44', x + hx - 15, deck + 9, z, 8, 18, 8.4); k.put(cube(), M.steel, '#8a3a2c', x + hx - 15, deck + 15, z, 8.1, 3.4, 8.5); for (const s of [-1, 1]) { r('#24282b', [hx - 15, 18, s * 2], [hx - 15, 21, s * 2], .7, M.dark, 12); k.put(sh.ball(12, 8), M.steel, '#c2601f', x + hx - 4, deck + 8.6, z + s * (half2 - .6), 4, 1.3, 1.4); for (const e of [-3, 3]) k.rod(cube(), M.steel, '#b9bab3', [x + hx - 4 + e, deck + 6, z + s * (half2 - 3)], [x + hx - 4 + e, deck + 10.6, z + s * (half2 - .2)], .25); }
    // deck lamps: on the front of the house, on posts down the ship
    const L = (X, Y, Z, m = M.lit) => { b(M.dark, '#3a4045', X, Y + .2, Z, .5, .3, .9); b(m, '#fff', X + .1, Y, Z, .45, .16, .75); lamps.push([x + X, deck + Y - .2, z + Z]); }; for (const Z of [-11, 0, 11]) L(hx + 11.6, 14.6, Z); for (const X of [-34, 26, 62]) { r('#9aa0a2', [X, 0, -6.4], [X, 11, -6.4], .16); L(X, 11, -6.1); L(X, 11, -6.9); }
    k.finish(g); for (const m of g.children) { m.castShadow = !m.material.userData.noShadow; m.receiveShadow = true; m.userData.noContact = true; }
    if (name) { const t = K.mat({ map: word(name), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: .7, emissive: '#ffffff', emissiveIntensity: .12, fog: false }); t.emissiveMap = t.map; for (const s of [-1, 1]) H.strip(s, .845, .925, .72, .87, t, s < 0); }
    return { hull: H, deck, group: g, lamps, x, z, len, beam, water };
  }
  function boxship(S, M, { x = 0, z = 25, len = 250, beam = 32, deck = 9, water = -2.5, R = rng(5), col = '#1d3a52' } = {}) {
    hull(S, M, { x, z, len, beam, deck, water, col, boot: '#6b2a22', name: 'Container ship', fine: .2, sheer: 4, R }); const list = [], k = K.kit({ to: S, merge: true }); for (let i = 0; i < 15; i++) { const X = x - len / 2 + 46 + i * 13.1, n = i > 13 ? 7 : 12, h = 3 + R() * 3 | 0; for (let r = 0; r < n; r++) for (let t = 0; t < h + (R() < .3 ? -1 : 0); t++) list.push([X, deck + 2.6 + t * 2.59, z + (r - (n - 1) / 2) * 2.52, 12.19, 0, PAINT[R() * PAINT.length | 0]]); }
    house(k, M, x - len / 2 + 26, deck, z, 14, beam - 3, 7, R, beam); k.put(cube(), M.steel, '#274a63', x - len / 2 + 14, deck + 13, z, 7, 26, 8); const m = k.finish(S); for (const e of m) e.userData.noContact = true; containers(S, M, list, 'Containers on the ship'); return { list };
  }

  // ================================================================ ground, buildings, works
  function quay(S, M, { x0 = -420, x1 = 420, z1 = -300, water = -2.5, cell = 9, gauge = 30.5, rail = -3.2 } = {}) {
    const nx = Math.round((x1 - x0) / cell), nz = Math.round(-z1 / cell), g = new T.PlaneGeometry(x1 - x0, -z1, nx, nz); g.rotateX(-PI / 2); g.translate((x0 + x1) / 2, 0, z1 / 2); const P = g.attributes.position, U = g.attributes.uv, cl = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { U.setXY(i, P.getX(i) / 24, P.getZ(i) / 24); cl.fill(P.getZ(i) > -40 ? 1.12 : .86, i * 3, i * 3 + 3); } g.setAttribute('color', new T.BufferAttribute(cl, 3)); const m = new T.Mesh(g, M.yard); m.name = 'Quay'; m.receiveShadow = true; m.userData.noContact = true; S.add(m);
    const k = K.kit({ to: S, merge: true }), b = (f, c, X, Y, Z, W, H, D) => k.put(cube(), f, c, X, Y, Z, W, H, D), mid = (x0 + x1) / 2, w = x1 - x0; b(M.conc, '#8a877f', mid, (water - 3) / 2, -.4, w, -water + 3, .8); b(M.conc, '#9b978d', mid, .12, -.5, w, .24, 1); b(M.conc, '#77746d', x0, water / 2 - 1, z1 / 2, .8, -water + 2, -z1); b(M.conc, '#77746d', x1, water / 2 - 1, z1 / 2, .8, -water + 2, -z1);
    for (const Z of [rail, rail - gauge]) for (const e of [-.05]) { b(M.dark, '#8f9496', mid, .04, Z + e, w, .1, .12); b(M.dark, '#2a2c2e', mid, .015, Z, w, .03, .7); }
    for (let X = x0 + 8; X < x1; X += 14) { b(M.dark, '#16181a', X, water / 2 - .1, .35, 1.6, 2.6, .8); b(M.dark, '#16181a', X, water / 2 - .1, .8, 2.2, 2.2, .3); k.put(drum(12), M.dark, '#c9a63a', X + 6, .5, -1.3, .28, .8, .28); k.put(drum(12), M.dark, '#c9a63a', X + 6, .95, -1.3, .48, .22, .48); }
    for (const Z of [-9.5, -14, -18.5, -23]) for (let X = x0 + 4; X < x1; X += 9) b(M.dull, '#c9c39f', X, .012, Z, 4.4, .02, .16); for (const Z of [-1.9, -37.6]) b(M.dull, '#b9942e', mid, .012, Z, w, .02, .2);
    const o = k.finish(S); for (const e of o) e.userData.noContact = true; return m;
  }
  // A shed: a steel frame, ribbed walls, a low gable, doors on its front (+z), some of them open and lit
  function shed(k, M, { x, z, w = 60, d = 34, h = 11, doors = 5, R = rng(7), col = '#8d9490' }) {
    const b = (f, c, X, Y, Z, W, H, D, rx, ry, rz) => k.put(cube(), f, c, X, Y, Z, W, H, D, rx, ry, rz), f = z + d / 2, lamps = []; b(M.steel, col, x, h / 2, z, w, h, d); b(M.conc, '#77746d', x, .5, z, w + .4, 1, d + .4); const rise = 3, a = Math.atan2(rise, d / 2), L = Math.hypot(rise, d / 2) + .8; for (const s of [-1, 1]) { b(M.dull, '#5c6468', x, h + rise / 2 + .1, z + s * d / 4, w + 1.4, .25, L, s * a); for (let i = 0; i <= w / 3; i++) b(M.dull, '#6d767a', x - w / 2 + i * 3, h + rise / 2 + .28, z + s * d / 4, .16, .14, L, s * a); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b(M.steel, col, x + s * w / 2, h + (i + .5) * rise / 6, z, .3, rise / 6, d * (1 - (i + .5) / 6)); for (let i = 0; i <= w / 1.5; i++) b(M.dull, '#79817e', x - w / 2 + i * 1.5, h / 2 + .5, f + .06, .12, h - 1, .12);
    for (let i = 0; i < doors; i++) { const X = x - w / 2 + (i + .5) * w / doors, open = R() < .4; b(open ? M.warm : M.dull, open ? '#b98a56' : '#4d6470', X, 2.7, f + .12, 5, 5.4, .12); for (let j = 0; j < 8 && !open; j++) b(M.dull, '#3c505a', X, .5 + j * .66, f + .2, 4.9, .07, .06); b(M.dull, '#c9a63a', X - 2.7, 1.2, f + .6, .25, 2.4, .25); b(M.dull, '#c9a63a', X + 2.7, 1.2, f + .6, .25, 2.4, .25); b(M.dull, '#5c6468', X, 6.1, f + 1.2, 6.4, .16, 2.4); b(M.lit, '#fff', X, 7.2, f + .5, .6, .2, .4); lamps.push([X, 7, f + .8]); }
    return { lamps };
  }
  function tank(k, M, { x, z, r = 9, h = 12, col = '#a5a49a' }) {
    k.put(drum(32), M.steel, col, x, h / 2 + .3, z, r, h, r); k.put(sh.cone(32, false, .06), M.steel, col, x, h + 1.05, z, r, 1.5, r); k.put(drum(32), M.conc, '#77746d', x, .15, z, r + .8, .3, r + .8); for (const y of [h * .3, h * .62, h + .2]) k.put(drum(32), M.dull, '#8b8a82', x, y, z, r + .09, .16, r + .09);
    const n = 26, p = i => { const a = .4 + i / n * 2.5; return [x + Math.sin(a) * (r + .7), .3 + i / n * h, z + Math.cos(a) * (r + .7)]; }; for (let i = 0; i < n; i++) { k.rod(cube(), M.dull, '#8f989c', p(i), p(i + 1), 1, .12); const a = p(i), q = p(i + 1); k.rod(drum(4), M.dull, '#c9a63a', [a[0], a[1] + 1.1, a[2]], [q[0], q[1] + 1.1, q[2]], .035); k.rod(drum(4), M.dull, '#c9a63a', a, [a[0], a[1] + 1.1, a[2]], .03); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU, R1 = r - .2, q = t => [x + Math.sin(t) * R1, h + 1.4, z + Math.cos(t) * R1]; k.rod(drum(4), M.dull, '#c9a63a', q(a), q(b), .035); k.rod(drum(4), M.dull, '#c9a63a', [q(a)[0], h + .3, q(a)[2]], q(a), .03); }
  }
  // Pipes side by side along a line of points, on frames; n of them
  function pipes(k, M, pts, n = 5, gap = .8) { const cols = ['#8b5a3c', '#9aa0a2', '#a43a2a', '#7d8386', '#b0a07a', '#5f7a86']; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / L, sz = (b[0] - a[0]) / L; for (let j = 0; j < n; j++) { const o = (j - (n - 1) / 2) * gap; k.rod(drum(9), M.dull, cols[j % 6], [a[0] + sx * o, a[1], a[2] + sz * o], [b[0] + sx * o, b[1], b[2] + sz * o], j % 3 ? .2 : .32); } if (Math.abs(a[1] - b[1]) < .1) for (let d = 0; d < L; d += 8) { const X = lerp(a[0], b[0], d / L), Z = lerp(a[2], b[2], d / L), h = n * gap / 2 + .4; for (const s of [-1, 1]) k.rod(cube(), M.dull, '#6b7276', [X + sx * s * h, 0, Z + sz * s * h], [X + sx * s * h, a[1] + .3, Z + sz * s * h], .25); k.rod(cube(), M.dull, '#6b7276', [X - sx * h, a[1] - .45, Z - sz * h], [X + sx * h, a[1] - .45, Z + sz * h], .25); } } }
  // An elevated walk along x: grating, a truss on each side, legs, a stair at each end. gone: [from, to] a stretch that has fallen
  function walkway(k, M, { x0, x1, z, y = 9.6, w = 2.6, bay = 4.5, legs = 27, col = '#8d979c', gone = null }) {
    const n = Math.round((x1 - x0) / bay), lamps = [], out = X => gone && X > gone[0] && X < gone[1], r = (a, b, t, c = col) => k.rod(cube(), M.steel, c, a, b, t);
    for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), m = (a + b) / 2; if (out(m)) continue; k.put(cube(), M.dull, '#5f686c', m, y - .06, z, b - a - .05, .1, w); for (let j = 1; j < 5; j++) k.put(cube(), M.dark, '#3a4145', lerp(a, b, j / 5), y - .005, z, .06, .03, w); for (const s of [-1, 1]) { const Z = z + s * w / 2; r([a, y - .3, Z], [b, y - .3, Z], .24); k.rod(drum(8), M.steel, '#c9a63a', [a, y + 1.1, Z], [b, y + 1.1, Z], .035); k.rod(drum(6), M.steel, '#c9a63a', [a, y + .58, Z], [b, y + .58, Z], .025); r([a, y + .08, Z], [b, y + .08, Z], .1); for (const j of [0, .5]) k.rod(drum(6), M.steel, '#c9a63a', [lerp(a, b, j), y - .3, Z], [lerp(a, b, j), y + 1.1, Z], .03); r([a, y - .3, Z], [b, y - 1.7, Z], .12); r([b, y - .3, Z], [a, y - 1.7, Z], .12); r([a, y - 1.7, Z], [b, y - 1.7, Z], .18); } }
    for (let X = x0 + 2; X <= x1; X += legs) { if (out(X)) continue; for (const s of [-1, 1]) { r([X, 0, z + s * (w / 2 + .6)], [X, y - 1.7, z + s * w / 2], .42); k.put(cube(), M.conc, '#77746d', X, .3, z + s * (w / 2 + .6), 1.3, .6, 1.3); } r([X, 1, z - w / 2 - .5], [X, y - 2.4, z + w / 2], .16); r([X, 1, z + w / 2 + .5], [X, y - 2.4, z - w / 2], .16); k.rod(drum(5), M.dull, '#8d979c', [X, y, z - w / 2], [X, y + 4.4, z - w / 2], .06); k.put(cube(), M.lit, '#fff', X, y + 4.3, z - w / 2 + .5, .3, .12, .7); lamps.push([X, y + 4.1, z - w / 2 + .5]); }
    for (const [X, s] of [[x0, -1], [x1, 1]]) for (let f = 0; f < 3; f++) { const h = y / 3, a = [X + s * (f % 2 ? 5.4 : 1), f * h, z], b = [X + s * (f % 2 ? 1 : 5.4), (f + 1) * h, z]; for (const q of [-1, 1]) { const o = (f % 2 ? 1 : -1) * .75; r([a[0], a[1], z + o + q * .55], [b[0], b[1], z + o + q * .55], .16); r([a[0], a[1] + 1.1, z + o + q * .55], [b[0], b[1] + 1.1, z + o + q * .55], .06, '#c9a63a'); } for (let i = 0; i < 14; i++) k.put(cube(), M.dull, '#5f686c', lerp(a[0], b[0], i / 14), lerp(a[1], b[1], i / 14) + .1, z + (f % 2 ? .75 : -.75), .34, .05, 1.1); k.put(cube(), M.dull, '#5f686c', b[0] + s * (f % 2 ? -.6 : .6), b[1] - .05, z, 1.4, .1, w); for (const q of [-1, 1]) r([b[0] + s * (f % 2 ? -.6 : .6), 0, z + q * 1.3], [b[0] + s * (f % 2 ? -.6 : .6), b[1], z + q * 1.3], .2); }
    return { lamps };
  }
  function mast(k, M, x, z, h = 30) { k.rod(sh.taper(.5, 10), M.steel, '#9aa3a8', [x, 0, z], [x, h, z], .42); k.put(cube(), M.conc, '#8a877f', x, .5, z, 1.8, 1, 1.8); k.put(drum(12), M.dark, '#4a5156', x, h, z, 1.7, .25, 1.7); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.put(cube(), M.dark, '#3a4045', x + Math.sin(a) * 1.7, h - .1, z + Math.cos(a) * 1.7, .8, .55, .5, 0, a); k.put(cube(), M.lit, '#fff', x + Math.sin(a) * 1.75, h - .42, z + Math.cos(a) * 1.75, .7, .12, .45, 0, a); } return [x, h - .6, z]; }

  // ================================================================ far off
  function skyline(S, towers, k = .7) {
    const N = 16, pic = (seed, lit) => { const R = rng(seed); return cv(512, 512, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); for (let j = 0; j < N * 2; j++) { const row = R() < .12 ? 1.8 : 1; for (let i = 0; i < N; i++) if (R() < lit * row) { g.fillStyle = ['#ffd9a0', '#ffc27c', '#f4f0e4', '#d6e6ff', '#ffe6c0'][R() * 5 | 0]; g.globalAlpha = .3 + R() * .7; g.fillRect(i * 32 + 5, j * 16 + 4, 22, 8); } } }); };
    const sheet = cv(1024, 512, g => { g.drawImage(pic(3, .34), 0, 0); g.drawImage(pic(17, .2), 512, 0); }), t = tex(sheet, true); t.wrapS = t.wrapT = T.RepeatWrapping; const p = [], n = [], u = [], c = [], R = rng(41);
    for (const [x, z, w, d, h, kind = 0] of towers) { const col = .5 + R() * .5, ox = kind ? .5 : 0, oy = Math.floor(R() * 8) / 8, quad = (a, b, len, nx, nz) => { const U = Math.min(.5, Math.max(1, Math.round(len / 4)) / 32), H = h / 112; for (const [q, y] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { p.push(q[0], y * h, q[1]); n.push(nx, 0, nz); u.push(ox + (q === b ? U : 0), oy + y * H); c.push(col, col, col); } }; const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2; quad([a, f], [b, f], w, 0, 1); quad([b, f], [b, e], d, 1, 0); quad([b, e], [a, e], w, 0, -1); quad([a, e], [a, f], d, -1, 0); for (const [X, Z] of [[a, f], [b, f], [b, e], [a, f], [b, e], [a, e]]) { p.push(X, h, Z); n.push(0, 1, 0); u.push(0, 0); c.push(col, col, col); } }
    const g = new T.BufferGeometry(); for (const [nm, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(nm, new T.Float32BufferAttribute(a, s)); const m = new T.Mesh(g, K.mat({ color: '#2a3038', vertexColors: true, roughness: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: k })); m.name = 'Skyline'; m.userData.noContact = true; S.add(m); return m;
  }
  function glows(S, lamps, k = .5) { const by = new Map(); for (const [x, y, z, size = 7, c = '#ffe2b4'] of lamps) { const q = c + '/' + size; if (!by.has(q)) by.set(q, []); by.get(q).push([x, y, z]); } for (const [q, P] of by) { const [c, s] = q.split('/'); K.fx.blooms(S.scene || S, P, c, +s, k); } }

  return { light, mats, repeat, crane, yardCrane, stacks, containers, tanker, boxship, quay, shed, tank, pipes, walkway, mast, skyline, glows, PAINT, MAX };
})();
