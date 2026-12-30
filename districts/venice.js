// 616 — Venice: the Grand Canal at the Rialto. Real canals, quays and buildings from open data (data/venice, made by tools/venice)
// for about 300 m round the bridge, which is modelled here. The place only: nothing of any event.
//   VENICE.site(S, o)     -> a kit: the canals (k.canal), the houses (k.B) and the batches everything goes into
//   VENICE.ground(k) VENICE.houses(k) VENICE.quays(k) VENICE.rialto(k) VENICE.landings(k) VENICE.poles(k, list)
//   VENICE.water(k, o)    the canal, one sheet; o.shape (core/waterbody.js swell) pushes it out of level
//   VENICE.gondola(k, m)  a gondola in the frame of matrix m, lying along z with its iron bow towards +z
// Metres, +x east, +z south, y = 0 the paving, k.wy the water. The solids, their skins and the mirror come from the London set
// (districts/london.js, districts/london-light.js), which must be loaded first.
window.VENICE = (() => {
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, atan2, floor, round, sqrt } = Math;
  const { Solid, wind, area, inset } = LONDON, { pts, inside, near, lerp, clamp, small, skin, aged } = LONDON.parts;
  const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); };
  let data = null;
  const load = () => data || (data = fetch(`data/venice/rialto.json${window.V616 && V616.d ? '?v=' + V616.d : ''}`).then(r => { if (!r.ok) throw new Error('data/venice ' + r.status); return r.json(); }).catch(e => { data = null; throw e; }));
  // The bridge: its middle, the way it runs (local x from the San Polo side to the San Marco side) and its size
  const BR = { x: 2.3, z: -5.6, ry: -atan2(29, 37), half: 24, w: 11.2, span: 14.4, crown: 5.5, top: 6.5 };
  const local = (x, z) => { const a = x - BR.x, b = z - BR.z, c = cos(BR.ry), s = sin(BR.ry); return [a * c - b * s, a * s + b * c]; };
  const world = (u, v) => { const c = cos(BR.ry), s = sin(BR.ry); return [BR.x + u * c + v * s, BR.z - u * s + v * c]; };
  const deck = u => lerp(BR.top, .15, clamp((abs(u) - 2.6) / (BR.half - 2.6), 0, 1));     // its stairs, as a slope

  async function site(S, o = {}) {
    const D = await load(), k = { S, D, o, wy: D.water, night: false, R: K.rng(1187), noMirror: [], eye: o.eye || [0, 0, 0] };
    for (const n of ['stucco', 'brick', 'stone', 'roof', 'glass', 'wood', 'paint', 'flag', 'glow', 'metal']) k[n] = new Solid();
    k.canal = D.wet.map(([r, ...h]) => ({ r: pts(r), holes: h.map(pts) })); k.wet = (x, z) => k.canal.some(w => inside(w.r, x, z) && !w.holes.some(q => inside(q, x, z)));
    const edges = []; for (const w of k.canal) for (const r of [w.r, ...w.holes]) r.forEach((a, i) => edges.push([a, r[(i + 1) % r.length]])); k.shore = edges;
    k.toShore = (x, z, far = 40) => { let m = far; for (const [a, b] of edges) { if (min(a[0], b[0]) > x + m || max(a[0], b[0]) < x - m || min(a[1], b[1]) > z + m || max(a[1], b[1]) < z - m) continue; m = min(m, near([a, b], x, z)); } return m; };
    k.B = D.b.map(([e, pitch, use, r, ...h], i) => { const ring = wind(pts(r)), c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]); return { i, e: e / 10, pitch, use, ring, holes: h.map(q => wind(pts(q), true)), c, isBridge: inside(ring, BR.x, BR.z) }; });
    k.onBridge = (x, z) => { const [u, v] = local(x, z); return abs(u) < BR.half && abs(v) < BR.w ? deck(u) : null; };
    const boxes = k.B.filter(b => !b.isBridge && b.use !== 'r').map(b => { const X = b.ring.map(p => p[0]), Z = b.ring.map(p => p[1]); return [min(...X), min(...Z), max(...X), max(...Z), b]; });
    k.house = (x, z) => { for (const [a, b, c, d, q] of boxes) if (x > a && x < c && z > b && z < d && inside(q.ring, x, z)) return q; return null; };
    k.solid = (x, z) => { const h = k.house(x, z); if (h) return h.e + 5; const d = k.onBridge(x, z); if (d != null) return d + 7.5; return (k.wet(x, z) ? k.wy : 0) + .7; };
    k.finish = () => finish(k); return k;
  }

  // Lime plaster, drawn once: a fine grain, the sweep of the trowel, hair cracks. Grey, multiplied by the colour of each wall.
  let lime = null;
  function plaster() {
    if (lime) return lime; const N = small() ? 256 : 1024, R = K.rng(4021), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, N, N);
    const all = (x, y, r, f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) if (x + dx > -r && x + dx < N + r && y + dy > -r && y + dy < N + r) f(x + dx, y + dy); };
    for (let i = 0; i < 900; i++) { const v = R() < .5 ? 0 : 255, s = N * (.012 + R() * R() * .07), a = R() * PI, o = .018 + .03 * R(); all(R() * N, R() * N, s, (x, y) => { g.fillStyle = `rgba(${v},${v},${v},${o})`; g.beginPath(); g.ellipse(x, y, s, s * .3, a, 0, 7); g.fill(); }); }
    for (let i = 0; i < N * 26; i++) { const v = R() < .55 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${.05 + .12 * R()})`; g.fillRect(R() * N, R() * N, 1 + R() * N / 600, 1 + R() * N / 600); }
    g.strokeStyle = 'rgba(30,24,18,.34)'; g.lineWidth = N / 1000; for (let i = 0; i < 9; i++) { let x = R() * N, y = R() * N, a = R() * 6.3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) { a += (R() - .5) * 1.1; x += cos(a) * N * .018; y += sin(a) * N * .018; g.lineTo(x, y); } g.stroke(); }
    lime = K.tex(c, true); lime.anisotropy = 8; return lime;
  }
  // What the lagoon does to a wall, on top of m's own surface. fall: how much plaster has come off its brick; soil: how streaked it is. Damp climbs from the
  // water and leaves salt, rain runs down from the sills, and by day the canal throws a net of light up the walls beside it.
  function weather(k, m, name, o = {}) {
    const prev = m.onBeforeCompile, U = { vnN: { value: skin('noise') }, vnB: { value: skin('brick') }, vnY: { value: k.wy }, vnSun: { value: k.day ? 1 : 0 } };
    m.onBeforeCompile = function (sh, r) { prev && prev.call(this, sh, r); Object.assign(sh.uniforms, U);
      sh.fragmentShader = 'uniform sampler2D vnN, vnB; uniform float vnY, vnSun; float vnCaust = 0.;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { vec3 n = normalize(cross(dFdx(vGW), dFdy(vGW))); if (abs(n.y) < .7) { vec2 d = normalize(vec2(-n.z, n.x) + 1e-5); float u = dot(vGW.xz, d), y = vGW.y - vnY; vec2 q = vec2(u, y);
          float a = texture2D(vnN, q * .031).r, b = texture2D(vnN, q * .13 + a).r, c = texture2D(vnN, q * .52).r, run = texture2D(vnN, vec2(u * .55, y * .022)).r, big = (a - .8) * 1.6 + (b - .8) * 1.1 + (c - .8) * .6;
          float damp = 1. - smoothstep(.6, 3.4 + big * 5., y), salt = smoothstep(.5, 1.6, y) * (1. - smoothstep(2.2, 4.6 + big * 6., y));
          diffuseColor.rgb *= ${(o.lift || 1).toFixed(2)} + ((run - .8) * .5 + big * .2) * ${(o.soil ?? 1).toFixed(2)};
          float bare = ${(o.fall || 0).toFixed(2)} * smoothstep(.02, .07, big * .5 - .1 + .2 * salt + .16 * damp);
          if (bare > 0.) { vec3 br = texture2D(vnB, q / vec2(2.25, 2.4)).rgb * vec3(.56, .3, .21); float rim = smoothstep(0., .5, bare) * (1. - smoothstep(.5, 1., bare)); diffuseColor.rgb = mix(diffuseColor.rgb, br, bare) * (1. - .35 * rim); }
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.34))) * 1.25 + .03, salt * .3 * smoothstep(.72, .86, c)); diffuseColor.rgb *= 1. - .38 * damp; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .09, .05), (1. - smoothstep(.1, .75, y)) * .8);
          roughnessFactor = mix(roughnessFactor, .45, damp * .7);
          vec2 w = q * vec2(.34, .5) + vec2(b, a) * .5; float e = texture2D(vnN, w * .6).r + texture2D(vnN, w.yx * .83 + .4).r - 1.63; vnCaust = vnSun * pow(max(0., 1. - abs(e) * 13.), 3.) * (1. - smoothstep(1.5, 9., y)) * smoothstep(.2, .8, y); } }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .95, .8) * vnCaust * .5;'); };
    m.customProgramCacheKey = () => 'venice-' + name + (o.fall || 0); return m;
  }

  function finish(k) {
    const std = (map, rough, metal, rep, x = {}, bump) => { let m = null; if (map) { m = skin(map).clone(); m.needsUpdate = true; m.repeat.set(1 / rep[0], 1 / rep[1]); } return K.mat({ map: m, vertexColors: true, roughness: rough, metalness: metal, ...(bump && !small() ? { bumpMap: m, bumpScale: bump } : {}), ...x }); };
    const put = (s, m, name, o) => { const q = s.mesh(m, { name, ...o }); if (q) { q.userData.keep = true; k.S.add(q); } };
    const wall = std('noise', .92, 0, [3.6, 3.6], {}, .014); wall.map = plaster().clone(); wall.map.needsUpdate = true; wall.map.repeat.set(1 / 3.6, 1 / 3.6); if (wall.bumpMap) wall.bumpMap = wall.map;
    put(k.stucco, weather(k, aged(wall, .12), 'stucco', { fall: 1 }), 'Stucco'); put(k.brick, weather(k, aged(std('brick', .93, 0, [2.25, 2.4], {}, .018), .3), 'brick'), 'Brick'); put(k.stone, weather(k, aged(std(null, .72, 0, 1), .3), 'stone', { soil: .85, lift: 1.05 }), 'Istrian stone');
    put(k.roof, aged(std('slate', .88, 0, [2.6, 2.2], {}, .02), .6), 'Tiles'); put(k.flag, std('flags', .85, 0, [3.4, 3.4], {}, .012), 'Paving'); put(k.wood, std('wood', .72, 0, [1.3, 1.3], {}, .008), 'Timber');
    put(k.paint, std(null, .34, .05), 'Painted'); put(k.metal, std(null, .52, .6), 'Metal'); put(k.glass, std(null, .06, .15, 1, { envMapIntensity: 2.1 }), 'Glass', { cast: false }); if (k.glow.p.length) put(k.glow, K.mat.basic({ vertexColors: true }), 'Lights', { cast: false });
  }

  // ---------------------------------------------------------------- ground, quays, water
  function ground(k) { k.flag.tint('#8f887c'); for (const [r, ...h] of k.D.land) k.flag.flat(wind(pts(r)), 0, h.map(q => wind(pts(q), true))); }
  // Istrian stone down into the water, green where the tide stands, with a pale coping along the edge.
  function quays(k) {
    for (const [a, b] of k.shore) {
      const l = hypot(b[0] - a[0], b[1] - a[1]); if (l < .2 || max(abs(a[0]), abs(b[0])) > 330) continue; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, s = k.wet(mx + nx * .3, mz + nz * .3) ? 1 : -1; if (s < 0 && !k.wet(mx - nx * .3, mz - nz * .3)) continue;
      const wall = (y0, y1, c0, out = 0) => { k.stone.tint(c0); const A = [a[0] + nx * s * out, a[1] + nz * s * out], B = [b[0] + nx * s * out, b[1] + nz * s * out], P = s > 0 ? [B, A] : [A, B]; k.stone.quad([P[0][0], y0, P[0][1]], [P[1][0], y0, P[1][1]], [P[1][0], y1, P[1][1]], [P[0][0], y1, P[0][1]]); };
      wall(k.wy - 2.6, k.wy + .15, '#2f3a2c'); wall(k.wy + .15, k.wy + .45, '#5d6350'); wall(k.wy + .45, -.2, '#a39c8b'); wall(-.22, .07, '#cfc8b8', .1);
      const A = [a[0] + nx * s * .1, a[1] + nz * s * .1], B = [b[0] + nx * s * .1, b[1] + nz * s * .1], C = [b[0] - nx * s * .42, b[1] - nz * s * .42], E = [a[0] - nx * s * .42, a[1] - nz * s * .42], y = .07; if (s > 0) k.stone.quad([A[0], y, A[1]], [B[0], y, B[1]], [C[0], y, C[1]], [E[0], y, E[1]]); else k.stone.quad([B[0], y, B[1]], [A[0], y, A[1]], [E[0], y, E[1]], [C[0], y, C[1]]);
    }
  }
  // The canal. calm: the shape dies away at the walls, so the water keeps to its bed; o.over lets some of it run up them.
  function water(k, o = {}) {
    const at = o.at || [0, 0], shape = o.shape || WATERBODY.swell([]), calm = (x, z) => { if (hypot(x - at[0], z - at[1]) > (o.reach || 75) || !k.wet(x, z)) return 0; const t = clamp(k.toShore(x, z, 9) / 7, 0, 1); return lerp(o.over || .12, 1, t * t * (3 - 2 * t)); };
    // what stands on the banks shows in it softly, as in the Thames and the Regent's Canal (K.water.soft; LONDON.mirror: not on phones)
    const soft = LONDON.mirror ? LONDON.mirror(k, { col: '#234a41', f: ['.07', '.23', '.018'], a: ['.17', '.1', '.09'], blur: '.055', reach: '24.', res: .55 }) : null;
    const w = WATERBODY.surface(k.S, { at, r: 330, y: k.wy, shape, calm, col: '#27463e', soft });
    WATERBODY.froth(w.mesh, { white: o.white }); k.level = w.h; return w;
  }

  // ---------------------------------------------------------------- houses
  // Stucco in the reds and ochres of the city over brick, pale stone round every opening. A front that looks on the canal gets its
  // floors, arched windows, shutters, balconies and a water door; the rest get plain windows, and the far ones only their walls.
  const DOOR = ['#3b4a33', '#4c3524', '#5a4632', '#2f3f3c', '#6a2f25'], PLASTER = ['#d08c6c', '#c4735c', '#dfb27a', '#d3a468', '#e6cb9a', '#dcb88e', '#b9604e', '#ead9b6', '#cd8a63', '#dc9f88', '#d8bd8e', '#c97f5a'], SHUT = ['#2f4a3c', '#3d4b34', '#4a3427', '#2f4147', '#54402c'];
  const face = (s, a, b, y0, y1) => s.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]);
  // an opening w wide, h high with a round or pointed head, as a fan of points from the lower left round to the lower right
  const arch = (w, h, kind, n = 6) => { const r = w / 2, p = [[-r, 0]], y = h - (kind === 'ogee' ? r * 1.5 : kind === 'flat' ? 0 : r); if (kind === 'flat') return [[-r, 0], [-r, h], [r, h], [r, 0]]; for (let i = 0; i <= 2 * n; i++) { const t = PI - i / (2 * n) * PI; p.push([cos(t) * r, y + (kind === 'ogee' ? sin(t) * r * .92 + Math.pow(1 - abs(cos(t)), 3) * r * .58 : sin(t) * r)]); } p.push([r, 0]); return p; };
  function opening(k, x, y, w, h, kind, o = {}) {
    const g = o.door ? k.wood : o.lit ? k.glow : k.glass, P = arch(w, h, kind, o.fine ? 4 : 2), F = arch(w + .34, h + .17, kind, o.fine ? 4 : 2), d = o.fine ? .16 : .1; const h0 = hash(x * 3.7 + y * 9.1 + w); g.tint(o.door ? o.door : o.lit ? '#ffc27a' : h0 < .2 ? '#6d675b' : h0 < .5 ? '#1c2830' : '#2b3a44', o.lit ? 1.25 : 1);      // a drawn curtain here and there
    for (let i = 1; i + 1 < P.length; i++) g.tri([x + P[0][0], y + P[0][1], .02], [x + P[i + 1][0], y + P[i + 1][1], .02], [x + P[i][0], y + P[i][1], .02]);
    k.stone.tint('#d9d1c0'); for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], c = F[i + 1], e = F[i]; k.stone.quad([x + a[0], y + a[1], d], [x + b[0], y + b[1], d], [x + c[0], y + c[1], d], [x + e[0], y + e[1], d]); if (o.fine) { k.stone.quad([x + e[0], y + e[1], d], [x + c[0], y + c[1], d], [x + c[0], y + c[1], 0], [x + e[0], y + e[1], 0]); k.stone.quad([x + b[0], y + b[1], d], [x + a[0], y + a[1], d], [x + a[0], y + a[1], .02], [x + b[0], y + b[1], .02]); } }
    if (o.fine) { k.wood.tint('#4a3a2c'); k.wood.box(x - .03, y, .02, x + .03, y + h - (kind === 'flat' ? 0 : w * .25), .06, ''); if (!o.door) k.wood.box(x - w / 2, y + h * .52, .02, x + w / 2, y + h * .52 + .05, .055, ''); }
    if (o.door && o.fine) { k.stone.tint('#bdb6a6'); k.stone.box(x - w / 2 - .22, y, 0, x + w / 2 + .22, y + .15, .42, 'b'); k.metal.tint('#2a2622'); for (const q of [-.12, .12]) k.metal.box(x + q - .025, y + h * .42, .06, x + q + .025, y + h * .42 + .16, .1, ''); }
    if (o.bars) { k.metal.tint('#22201d'); for (let i = 0; i < 4; i++) { const u = x - w / 2 + (i + .5) * w / 4; k.metal.box(u - .014, y, d - .04, u + .014, y + h, d - .012, ''); } for (const v of [.3, .7]) k.metal.box(x - w / 2, y + h * v - .014, d - .045, x + w / 2, y + h * v + .014, d - .01, ''); }
  }
  function balcony(k, x0, x1, y) {
    const s = k.stone; s.tint('#dcd5c6'); s.box(x0, y - .2, 0, x1, y, .92, ''); s.box(x0, y + .86, .76, x1, y + 1, .94, ''); for (const x of [x0, x1 - .16]) s.box(x, y, .76, x + .16, y + .9, .94, ''); s.box(x0, y + .86, 0, x0 + .14, y + 1, .8, ''); s.box(x1 - .14, y + .86, 0, x1, y + 1, .8, '');
    const n = max(2, round((x1 - x0) / .42)); for (let i = 1; i < n; i++) { const x = lerp(x0, x1, i / n); s.turn(x, .85, [[.05, y], [.075, y + .3], [.035, y + .55], [.05, y + .86]], 4); } for (let x = x0 + .3; x < x1; x += 1.3) s.box(x - .1, y - .55, 0, x + .1, y - .2, .6, '');
  }
  function front(k, b, a, c, L, water, seen) {
    const id = b.i * 7.3 + L, h = b.e, grand = water && L > 9 && h > 12, G = water ? 4.6 : 3.8, n = max(1, round((h - G) / 3.7)), fh = (h - G - .3) / n, kind = grand ? ['ogee', 'round', 'round', 'ogee'][floor(hash(b.i) * 4)] : hash(b.i + 3) < .35 ? 'round' : 'flat', fine = seen > 1;
    const ry = atan2(c[1] - a[1], -(c[0] - a[0])), put = f => { const set = ['stucco', 'brick', 'stone', 'glass', 'wood', 'paint', 'glow', 'metal']; const old = set.map(q => k[q].m), M = new T.Matrix4().makeRotationY(ry).setPosition(c[0], 0, c[1]); set.forEach(q => k[q].m = M); f(); set.forEach((q, i) => k[q].m = old[i]); };
    put(() => {
      const bays = max(1, floor((L - 1) / (grand ? 2.55 : 3))), gap = L / bays, mid = grand ? min(bays - 2, bays > 6 ? 4 : 3) : 0, m0 = floor((bays - mid) / 2), shut = SHUT[floor(hash(b.i + 9) * SHUT.length)];
      if (fine) { k.stone.tint('#cfc6b4'); k.stone.box(0, h - .42, 0, L, h - .12, .34, ''); for (let x = .6; x < L; x += 1.2) k.stone.box(x - .12, h - .66, 0, x + .1, h - .42, .26, ''); if (water) { k.stone.tint('#8d8a78'); k.stone.box(0, -1, 0, L, .5, .08, ''); } else { k.stone.tint('#b4ad9d'); k.stone.box(0, 0, 0, L, .5, .07, ''); } }
      for (let f = 0; f <= n; f++) {
        const y0 = f ? G + (f - 1) * fh : water ? .15 : 0; if (fine && f) { k.stone.tint('#d2cab9'); grand ? k.stone.box(0, y0 - .16, 0, L, y0 + .06, .16, '') : k.stone.box(.3, y0 - .1, 0, L - .3, y0 + .03, .09, ''); }
        for (let i = 0; i < bays; i++) {
          const x = (i + .5) * gap, main = grand && i >= m0 && i < m0 + mid, piano = f === 1 || f === 2, q = hash(id + i * 3.1 + f * 17.7), lit = !k.day && q > .8;
          if (!f) { const door = water && (grand ? main && i === m0 + floor(mid / 2) : i === floor(bays / 2)); if (door) { opening(k, x, water ? -.9 : 0, min(2.1, gap * .8), 4, 'round', { fine, lit: false }); } else if (q < .75) { if (water) opening(k, x, 1.4, .9, 1.5, 'flat', { fine: 0, lit, bars: fine }); else if (fine && q > .3) opening(k, x, .5, min(1.7, gap * .62), 2.2, 'round', { fine, door: DOOR[floor(q * 97) % DOOR.length] }); else opening(k, x, fine ? .5 : 0, min(1.9, gap * .7), fine ? 2.2 : 2.7, 'round', { fine: 0, lit: !k.day && q < .4, bars: fine }); } continue; }
          const tall = main && piano, w = tall ? gap * .7 : min(1.15, gap * .46), H = tall ? fh * .8 : min(2.15, fh * .62); opening(k, x, y0 + (tall ? .1 : .75), w, H, main ? kind : kind === 'flat' ? 'flat' : 'round', { fine, lit });
          if (!main && fine) { k.stone.tint('#ded6c6'); k.stone.box(x - w * .5 - .26, y0 + .58, 0, x + w * .5 + .26, y0 + .72, .24, ''); }
          if (!main && fine) { k.stone.tint('#d6cebd'); const top = y0 + .75 + H + .17; if (kind === 'flat') { k.stone.box(x - w * .5 - .3, top, 0, x + w * .5 + .3, top + .1, .24, ''); k.stone.box(x - w * .5 - .24, top - .07, 0, x + w * .5 + .24, top, .19, ''); } else k.stone.box(x - .1, top - .22, 0, x + .1, top + .12, .22, ''); }
          if (!main && fine && q > .52 && q < .68) { const u0 = x - w * .46, u1 = x + w * .46, y = y0 + .72; k.paint.tint('#8c5238'); k.paint.box(u0, y, .1, u1, y + .17, .32, 't'); k.paint.tint('#3d6230'); k.paint.box(u0 + .03, y + .15, .12, u1 - .03, y + .27, .3, ''); for (let j = 0; j < 7; j++) { const u = lerp(u0 + .08, u1 - .08, hash(id + i + j * 5.3)), v = .13 + hash(j * 2.1 + i) * .13; k.paint.tint(['#c8343a', '#e06a8c', '#f2e9d8', '#d6452e'][floor(hash(b.i + i * 3 + f) * 4)]); k.paint.box(u - .045, y + .26, v, u + .045, y + .34, v + .08, ''); } }
          if (!main && fine && q > .25) { k.paint.tint(shut); for (const s of [-1, 1]) { const u = x + s * (w * .5 + .17 + w * .25); k.paint.box(u - w * .24, y0 + .75, .04, u + w * .24, y0 + .75 + H * (kind === 'flat' ? 1 : .82), .1, ''); } }
          if (tall && fine && i > m0) { k.stone.tint('#e2dccd'); k.stone.turn(x - gap / 2, .16, [[.17, y0], [.12, y0 + .15], [.1, y0 + H * .62], [.2, y0 + H * .72]], 8); }
          if (!main && fine && grand && piano && q > .72) balcony(k, x - w * .85, x + w * .85, y0 + .7);
        }
        if (grand && fine && f && f < 3) balcony(k, m0 * gap + .1, (m0 + mid) * gap - .1, y0 + .08);
      }
      if (fine) { k.stone.tint('#cfc6b4'); for (const x of [0, L - .32]) for (let y = 0; y < h - 1; y += .85) k.stone.box(x + (round(y / .85) % 2 ? 0 : x ? -.16 : 0), y, 0, x + .32 + (round(y / .85) % 2 ? 0 : x ? 0 : .16), y + .42, .05, ''); }
    });
  }
  function roof(k, b) {
    const y = b.e, c = ['#8f6a57', '#85604e', '#98745f', '#7d5b4b'][b.i % 4]; k.roof.tint(c);
    if (!b.pitch || b.holes.length) { k.roof.flat(b.ring, y, b.holes); return; }
    const E = inset(b.ring, -.55) || b.ring; let R = null, d = 0; for (const t of [6, 5, 4, 3.2, 2.4, 1.6, .9]) { R = inset(b.ring, t); if (R && area(R) > 0) { d = t; break; } R = null; } if (!R) { k.roof.flat(b.ring, y + .3); return; }
    const up = d * .36; E.forEach((a, i) => { const j = (i + 1) % E.length, q = E[j]; k.roof.quad([q[0], y - .16, q[1]], [a[0], y - .16, a[1]], [R[i][0], y + up, R[i][1]], [R[j][0], y + up, R[j][1]]); }); k.roof.flat(E, y - .17, [], true); k.roof.flat(R, y + up);
    // chimneys that widen at the top like an upturned bell, as they do here
    if (hypot(b.c[0], b.c[1]) < 190) for (let i = 0; i < 2 + b.i % 2; i++) { const p = b.ring[floor(hash(b.i * 3 + i) * b.ring.length)], x = lerp(p[0], b.c[0], .35), z = lerp(p[1], b.c[1], .35); if (!inside(b.ring, x, z)) continue; k.stucco.tint('#b98a6c'); k.stucco.box(x - .35, y, z - .35, x + .35, y + 3, z + .35); k.stucco.turn(x, z, [[.38, y + 3], [.85, y + 4.1], [.85, y + 4.4], [0, y + 4.5]], 8, { smooth: false }); }
  }
  function houses(k, o = {}) {
    for (const b of k.B) {
      if (b.isBridge || b.use === 'r') continue; const d = hypot(b.c[0] - (o.at || [0, 0])[0], b.c[1] - (o.at || [0, 0])[1]), brick = b.use !== 'h' ? hash(b.i) < .8 : hash(b.i + 5) < .16, s = brick ? k.brick : k.stucco; s.tint(brick ? '#94705f' : PLASTER[floor(hash(b.i + 1) * PLASTER.length)], brick ? 1 : .96);
      for (const [r, hole] of [[b.ring, 0], ...b.holes.map(q => [q, 1])]) r.forEach((a, i) => {
        const c = r[(i + 1) % r.length], L = hypot(c[0] - a[0], c[1] - a[1]), nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L, mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, w = k.wet(mx + nx * 1.6, mz + nz * 1.6); face(s, a, c, w ? k.wy - 1 : 0, b.e); if (hole || L < 2.4) return;
        const open = w || k.toShore(mx + nx * 3, mz + nz * 3, 16) < 13, seen = open && hypot(mx - (o.at || [0, 0])[0], mz - (o.at || [0, 0])[1]) < 72 ? 2 : open && d < 190 || d < 45 ? 1 : 0; if (seen && !(k.house(mx + nx * 1.2, mz + nz * 1.2))) front(k, b, a, c, L, w, b.use === 'h' ? seen : min(1, seen)); });
      roof(k, b);
    }
    // the slim brick tower of San Bartolomeo, behind the San Marco side
    const [x, z] = [47, 38]; k.brick.tint('#a4644c'); k.brick.box(x - 2.4, 0, z - 2.4, x + 2.4, 27, z + 2.4); k.stone.tint('#d8d1c1'); k.stone.box(x - 2.7, 27, z - 2.7, x + 2.7, 27.6, z + 2.7, ''); for (const [u, v] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) k.stone.box(x + u - .45, 27.6, z + v - .45, x + u + .45, 32, z + v + .45); k.stone.box(x - 2.7, 32, z - 2.7, x + 2.7, 32.7, z + 2.7, ''); k.stone.turn(x, z, [[2.3, 32.7], [2.3, 34.6], [2.5, 35], [1.9, 37], [.8, 38.6], [.15, 39.6], [0, 41]], 8, { smooth: false });
  }

  // ---------------------------------------------------------------- the Rialto Bridge
  // One low arch of white stone, stairs up both sides, two rows of arcaded shops and an open portico in the middle.
  function rialto(k, o = {}) {
    const gone = u => o.gap && u > o.gap[0] && u < o.gap[1];   // o.gap: the stretch [from, to] along it that has been knocked out
    const s = k.stone, old = ['stone', 'roof', 'glow', 'glass', 'wood', 'paint'].map(n => [n, k[n].m]), M = new T.Matrix4().makeRotationY(BR.ry).setPosition(BR.x, 0, BR.z); old.forEach(([n]) => k[n].m = M);
    const { half, w, span, crown, top } = BR, spring = k.wy - .3, rise = crown - spring, Rr = (span * span + rise * rise) / (2 * rise), under = u => abs(u) >= span ? spring - 2 : sqrt(max(0, Rr * Rr - u * u)) - (Rr - crown), N = 64, U = i => lerp(-half, half, i / N);
    for (let i = 0; i < N; i++) {
      const a = U(i), b = U(i + 1); if (gone((a + b) / 2)) continue; const ta = deck(a), tb = deck(b), ua = min(under(a), ta - .5), ub = min(under(b), tb - .5);
      for (const v of [w, -w]) { const q = (x0, x1, y0a, y0b, y1a, y1b, z) => v > 0 ? s.quad([x0, y0a, z], [x1, y0b, z], [x1, y1b, z], [x0, y1a, z]) : s.quad([x1, y0b, z], [x0, y0a, z], [x0, y1a, z], [x1, y1b, z]); s.tint('#d6cfc0'); q(a, b, ua, ub, ta + .12, tb + .12, v); if (abs(a) < span && abs(b) <= span + .01) { s.tint('#e6e0d2'); q(a, b, under(a), under(b), under(a) + .75, under(b) + .75, v + Math.sign(v) * .1); } }
      s.tint('#a9a596'); if (abs(a) < span || abs(b) < span) s.quad([a, ua, w], [a, ua, -w], [b, ub, -w], [b, ub, w]);
      s.tint('#cdc6b6'); s.quad([a, ta, w], [b, tb, w], [b, tb, -w], [a, ta, -w]);
      for (const v of [w, -w]) { const d = Math.sign(v); s.tint('#e4decf'); s.bar([a, ta + 1.12, v], [b, tb + 1.12, v], .36, .16); s.bar([a, ta + .16, v + d * .06], [b, tb + .16, v + d * .06], .44, .2); for (let j = 0; j < 3; j++) { const u = lerp(a, b, (j + .5) / 3), y = lerp(ta, tb, (j + .5) / 3); s.turn(u, v, [[.06, y + .24], [.1, y + .5], [.05, y + .8], [.07, y + 1.06]], 5); } }
    }
    // the arcades: six arches a side of the middle, stepping down with the stairs; their lead roofs follow
    for (const side of [1, -1]) for (const v0 of [3.1, -7.6]) {
      const v1 = v0 + 4.5; for (let i = 0; i < 6; i++) {
        const u0 = side * (4.2 + i * 2.95), u1 = side * (4.2 + (i + 1) * 2.95), a = min(u0, u1), b = max(u0, u1), m = (a + b) / 2, y = deck(m), H = 4.3, W = b - a, P = arch(1.95, 3.1, 'round', 5); if (gone(m)) continue;
        for (const [v, d] of [[v1, 1], [v0, -1]]) {
          const X = q => m + d * q, wall = (x0, y0, x1, y1) => s.quad([X(x0), y0, v], [X(x1), y0, v], [X(x1), y1, v], [X(x0), y1, v]); s.tint('#dfd8c9'); wall(-W / 2, y - .8, -.975, y + H); wall(.975, y - .8, W / 2, y + H);
          for (let j = 1; j + 2 < P.length; j++) { const p = P[j], q = P[j + 1]; s.quad([X(p[0]), y + p[1], v], [X(q[0]), y + q[1], v], [X(q[0]), y + H, v], [X(p[0]), y + H, v]); }
          const lit = !k.day && (i * 5 + side + (v0 > 0 ? 2 : 0)) % 3 > 0, g = lit ? k.glow : k.wood; g.tint(lit ? '#ffb469' : '#4b3626', lit ? .85 : 1); const zi = v - d * .4; for (let j = 1; j + 1 < P.length; j++) g.tri([X(P[0][0]), y + P[0][1], zi], [X(P[j + 1][0]), y + P[j + 1][1], zi], [X(P[j][0]), y + P[j][1], zi]);
          s.tint('#ece7db'); s.box(a, y + H - .3, min(v, v + d * .22), b, y + H, max(v, v + d * .22), ''); s.box(m - .16, y + 3, min(v, v + d * .14), m + .16, y + 3.5, max(v, v + d * .14), '');
        }
        s.tint('#cfc8b8'); for (const [x, d] of [[b, 1], [a, -1]]) d > 0 ? s.quad([x, y - 1, v1], [x, y - 1, v0], [x, y + H, v0], [x, y + H, v1]) : s.quad([x, y - 1, v0], [x, y - 1, v1], [x, y + H, v1], [x, y + H, v0]);
        k.paint.tint('#7e8583'); const c = (v0 + v1) / 2; k.paint.quad([a, y + H, v1 + .3], [b, y + H, v1 + .3], [b, y + H + 1.1, c], [a, y + H + 1.1, c]); k.paint.quad([b, y + H, v0 - .3], [a, y + H, v0 - .3], [a, y + H + 1.1, c], [b, y + H + 1.1, c]); k.paint.tri([b, y + H, v1 + .3], [b, y + H, v0 - .3], [b, y + H + 1.1, c]); k.paint.tri([a, y + H, v0 - .3], [a, y + H, v1 + .3], [a, y + H + 1.1, c]);
      }
    }
    // the portico: a taller arch each way under a gable
    const y = top, H = 6.6; for (const v of [7.9, -7.9]) {
      const d = Math.sign(v), P = arch(4.1, 5.2, 'round', 8), X = q => d * q; for (const [z, e] of [[v, 1], [v - d * .9, -1]]) { const Q = (x0, y0, x1, y1, x2, y2, x3, y3) => (d * e > 0) === (d > 0) ? s.quad([X(x0), y0, z], [X(x1), y1, z], [X(x2), y2, z], [X(x3), y3, z]) : s.quad([X(x1), y1, z], [X(x0), y0, z], [X(x3), y3, z], [X(x2), y2, z]); s.tint('#e6e0d3'); Q(-3.5, y, -2.05, y, -2.05, y + H, -3.5, y + H); Q(2.05, y, 3.5, y, 3.5, y + H, 2.05, y + H); for (let j = 1; j + 2 < P.length; j++) { const p = P[j], q = P[j + 1]; Q(p[0], y + p[1], q[0], y + q[1], q[0], y + H, p[0], y + H); } }
      for (let j = 0; j + 1 < P.length; j++) { const p = P[j], q = P[j + 1]; s.tint('#c9c2b2'); s.quad([p[0], y + p[1], 7.9 * d], [q[0], y + q[1], 7.9 * d], [q[0], y + q[1], 7 * d], [p[0], y + p[1], 7 * d]); s.quad([q[0], y + q[1], 7.9 * d], [p[0], y + p[1], 7.9 * d], [p[0], y + p[1], 7 * d], [q[0], y + q[1], 7 * d]); }
      s.tint('#eee9dd'); const z0 = min(v - d * .9, v + d * .3), z1 = max(v - d * .9, v + d * .3); s.box(-3.75, y + H, z0, 3.75, y + H + .4, z1, ''); for (const e of [-1, 1]) s.bar([e * 3.8, y + H + .5, (z0 + z1) / 2], [0, y + H + 2.1, (z0 + z1) / 2], z1 - z0, .32); s.tri([-3.5, y + H + .4, v], [3.5, y + H + .4, v], [0, y + H + 2, v]); s.tri([3.5, y + H + .4, v], [-3.5, y + H + .4, v], [0, y + H + 2, v]); }
    k.paint.tint('#7e8583'); k.paint.quad([3.8, y + H + .4, 7.9], [3.8, y + H + .4, -7.9], [0, y + H + 2.2, -7.9], [0, y + H + 2.2, 7.9]); k.paint.quad([-3.8, y + H + .4, -7.9], [-3.8, y + H + .4, 7.9], [0, y + H + 2.2, 7.9], [0, y + H + 2.2, -7.9]);
    for (const e of [-1, 1]) for (const v of [-4.6, 0, 4.6]) { s.tint('#ddd6c7'); s.box(e * 3.5 - .3, y, v - .3, e * 3.5 + .3, y + H, v + .3); }
    // the broken ends: a rough face, with courses of stone left sticking out of it
    if (o.gap) o.gap.forEach((g, e) => {
      const d = e ? -1 : 1, u = U(round((g + half) / (2 * half) * N) ), y0 = min(under(u), deck(u) - .5), y1 = deck(u); s.tint('#a79f8e'); d > 0 ? s.quad([u, y0, w], [u, y0, -w], [u, y1, -w], [u, y1, w]) : s.quad([u, y0, -w], [u, y0, w], [u, y1, w], [u, y1, -w]);
      for (let i = 0; i < 90; i++) { const l = .25 + hash(i * 3.1 + e) * 1.3, h = .3 + hash(i * 1.7) * .4, z = lerp(-w, w - 1, hash(i * 5.3 + e)), y = lerp(y0, max(y0 + .1, y1 - h), hash(i * 7.9 + e)); s.tint(['#d6cfc0', '#b9b1a0', '#c9c2b2', '#9d9584'][i % 4]); s.box(min(u - d * .2, u + d * l), y, z, max(u - d * .2, u + d * l), y + h, z + .5 + hash(i) * .8, ''); }
    });
    // the abutments, out to the quays
    s.tint('#c6bfae'); for (const e of [-1, 1]) s.box(min(e * span, e * (half + .5)), k.wy - 2, -w + .05, max(e * span, e * (half + .5)), .1, w - .05);
    old.forEach(([n, m]) => k[n].m = m);
  }

  // ---------------------------------------------------------------- what stands in the water
  function pole(k, x, z, h = 3.4, stripe, lean = 0, dir = 0) {
    const y0 = k.wy - 1.5, top = [x + sin(lean) * cos(dir) * h, k.wy + h * cos(lean), z + sin(lean) * sin(dir) * h], a = [x, y0, z]; if (!stripe) { k.wood.tint('#5b4733'); k.wood.bar(a, top, .26); return; }
    const n = 12; for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, P = t => [lerp(a[0], top[0], t), lerp(a[1], top[1], t), lerp(a[2], top[2], t)]; k.paint.tint(i % 2 ? stripe : '#e9e3d4'); k.paint.bar(P(p), P(q), .2); } k.metal.tint('#c79a45'); k.metal.turn(top[0], top[2], [[.13, top[1]], [.2, top[1] + .12], [.12, top[1] + .3], [0, top[1] + .42]], 8);
  }
  function poles(k, list) { for (const p of list) pole(k, ...p); }
  // the floating stops: a pontoon, a white cabin with a yellow band and a flat roof
  function landings(k) { for (const b of k.B) { if (b.use !== 'r' || !k.wet(...b.c) || hypot(b.c[0] - BR.x, b.c[1] - BR.z) > 160) continue; const y = k.wy; k.metal.tint('#5e6666'); k.metal.prism(b.ring, y - .4, y + .55); const q = inset(b.ring, .5) || b.ring; k.paint.tint('#e8e6df'); k.paint.prism(q, y + .55, y + 1.45, { open: 1 }); k.glass.tint('#3b4a50'); k.glass.prism(q, y + 1.45, y + 2.9, { open: 1 }); k.paint.tint('#e2b23c'); k.paint.prism(q, y + 2.9, y + 3.2, { open: 1 }); k.metal.tint('#767d7c'); k.metal.prism(b.ring, y + 3.2, y + 3.34, { floor: 1 }); const c = LONDON.rect(b.ring); if (c) for (let u = -8; u <= 8; u += 2) { const [mx, mz] = b.c, r = b.ring, l = (r[1][0] - r[0][0]) || 1e-6, m = r[1][1] - r[0][1], h = hypot(l, m), px = mx + l / h * u, pz = mz + m / h * u; if (inside(r, px, pz)) { k.paint.tint('#8e9391'); k.paint.box(px - .35, y + 3.34, pz - .35, px + .35, y + 3.5, pz + .35); } } } }

  // A gondola, 10.8 m: black hull rising at both ends, the comb-toothed iron at the bow, two seats, the rowlock and the stern deck.
  function gondola(k, m, o = {}) {
    const set = ['paint', 'metal', 'wood'], old = set.map(n => k[n].m); set.forEach(n => k[n].m = m); const p = k.paint, N = 26, Z = i => lerp(-5.2, 5.2, i / N), sheer = z => .5 + .95 * Math.pow(abs(z) / 5.2, 3.2) + (z < 0 ? .18 * Math.pow(-z / 5.2, 2) : 0), beam = z => .74 * Math.pow(max(0, 1 - Math.pow(abs(z) / 5.3, 2.4)), .8) + .03, keel = z => -.12 + .85 * Math.pow(abs(z) / 5.2, 3.6);
    for (let i = 0; i < N; i++) { const a = Z(i), b = Z(i + 1); for (const s of [1, -1]) { const q = (A, B, C, E) => s > 0 ? p.quad(A, B, C, E) : p.quad(B, A, E, C); p.tint('#0e0f11');
      q([s * beam(b) * .62, keel(b), b], [s * beam(a) * .62, keel(a), a], [s * beam(a), sheer(a), a], [s * beam(b), sheer(b), b]); q([0, keel(b) - .05, b], [0, keel(a) - .05, a], [s * beam(a) * .62, keel(a), a], [s * beam(b) * .62, keel(b), b]);
      const inA = max(0, beam(a) - .09), inB = max(0, beam(b) - .09); p.tint('#191a1d'); q([s * beam(b), sheer(b), b], [s * beam(a), sheer(a), a], [s * inA, sheer(a), a], [s * inB, sheer(b), b]);
      if (abs(a) > 2.7) { p.tint('#141518'); q([s * inB, sheer(b) - .01, b], [s * inA, sheer(a) - .01, a], [0, sheer(a) + .06, a], [0, sheer(b) + .06, b]); } else { k.wood.tint('#3a2a20'); const f = (y0, z) => [s * beam(z) * .6, y0, z]; const Q = (A, B, C, E) => s > 0 ? k.wood.quad(A, B, C, E) : k.wood.quad(B, A, E, C); Q(f(.08, b), f(.08, a), [0, .08, a], [0, .08, b]); Q([s * inB, sheer(b), b], [s * inA, sheer(a), a], f(.08, a), f(.08, b)); } } }
    const f = k.metal; f.tint('#8f9496'); const zb = 5.2, yb = sheer(5.2); f.box(-.03, yb - .75, zb - .05, .03, yb + .62, zb + .13, ''); f.box(-.03, yb + .5, zb - .12, .03, yb + .78, zb + .34, ''); for (let i = 0; i < 6; i++) f.box(-.025, yb - .55 + i * .17, zb + .1, .025, yb - .47 + i * .17, zb + .36, ''); f.box(-.025, yb - .1, zb - .32, .025, yb - .02, zb, '');
    const c = o.seat || '#7d1f24'; p.tint(c); p.box(-.5, .08, -1.55, .5, .52, -.85, ''); p.box(-.55, .52, -1.75, .55, 1.12, -1.55, ''); p.box(-.3, .08, .75, .3, .42, 1.15, ''); f.tint('#c79a45'); f.box(-.58, 1.1, -1.78, .58, 1.18, -1.52, ''); for (const s of [-1, 1]) f.turn(s * .66, .4, [[.05, .55], [.08, .7], [.03, .85], [0, .95]], 6);
    k.wood.tint('#6b4a2c'); k.wood.bar([.7, sheer(-2.2), -2.2], [.8, sheer(-2.2) + .55, -2.25], .1); if (o.oar) k.wood.bar(o.oar[0], o.oar[1], .06); set.forEach((n, i) => k[n].m = old[i]);
  }
  return { site, ground, quays, water, houses, rialto, landings, poles, gondola, deck, local, world, BR };
})();
