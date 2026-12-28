// 616 | Trees and water for every scene, from one place. Nothing here belongs to a scene: change it once and it changes everywhere.
//
//   Trees   K.nature.plant(S, [{ x, z, y, h, r, kind, col }], { season, eye })     a whole planting: the detail follows the distance from eye
//           K.nature.tree(put, x, y, z, h, r, { kind, col, bark, lod, bare, ry })   one tree into a scene's own batch; put(geometry, material, colour, x, y, z, w, h, d, ry)
//           K.nature.unit(kind, seed, lod) -> { wood, leaf }                        the shapes alone, one high and one in radius
//           kind: oak, elm, cherry, holly, magnolia, or a genus from the city's tree survey (KIND)
//   Leaves  K.leaves.mat, K.leaves.clump(full), K.leaves.far                        shrubs, hedges, planters, ivy
//   Water   K.water(S, { y, ... })  (core/lib.js)                                   ripples, and what stands over it mirrored in it: K.nature.mirror
(() => {
  'use strict';
  const T = THREE, { std, rng, C, tex, cv } = K, PI = Math.PI, TAU = PI * 2;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const small = () => innerWidth < 760, cached = {}, once = (k, f) => cached[k] ??= f();
  function meshOf(b, mat, shadow = false) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); if (b.u.length) g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); if (b.c) g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
    g.setIndex(b.i); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
  }
  const pair = (key, n, draw) => once(key, () => { const a = cv(n, n, () => {}), b = cv(n, n, () => {}); draw(a.getContext('2d'), b.getContext('2d'), n); return { map: K.shared(tex(a)), bumpMap: K.shared(tex(b, false)) }; });
  const barkTex = () => pair('bark', 256, (g, b, n) => { const R = rng(7); g.fillStyle = '#c8c0b4'; g.fillRect(0, 0, n, n); b.fillStyle = '#909090'; b.fillRect(0, 0, n, n); for (let i = 0; i < 420; i++) { const x = R() * n, y = R() * n, l = 24 + R() * 80, v = R(), w = 1.5 + R() * 4; for (const [c, k] of [[g, v > .5 ? '#ece4d8' : '#6d6459'], [b, v > .5 ? '#ffffff' : '#101010']]) { c.strokeStyle = k; c.globalAlpha = .5; c.lineWidth = w; for (const d of [-n, 0]) { c.beginPath(); c.moveTo(x, y + d); c.quadraticCurveTo(x + (R() - .5) * 14, y + d + l / 2, x + (R() - .5) * 12, y + d + l); c.stroke(); } } } g.globalAlpha = b.globalAlpha = 1; });

  // ------------------------------------------------------------------ trees that grow
  // A trunk, limbs, branches and twigs from a seed, the leaves on cards along the twigs. One seed gives the same tree at
  // every detail level of DETAIL.
  // How much of a tree is drawn, by level. sides: of the trunk, limbs, branches, twigs (0: left out). seg: lengths the trunk is made of (8). every: one leaf card in so many. card: how much larger the rest are.
  const DETAIL = [
    { sides: [10, 7, 5, 3], every: 1, card: 1 },        // 0 within arm's reach
    { sides: [6, 4, 0, 0], every: 4, card: 1.6 },       // 1 across the street
    { sides: [4, 0, 0, 0], every: 22, card: 3.2, seg: 5 },      // 2 across the park
    { sides: [5, 3, 0, 0], every: 12, card: 2.5 },       // 3 between 1 and 2: city streets, where there are hundreds
    { sides: [3, 0, 0, 0], every: 60, card: 4.8, seg: 2 },      // 4 blocks away
    { sides: [3, 0, 0, 0], every: 220, card: 8.2, seg: 1 },       // 5 the far end of the city: over a thousand at once (cityLod)
  ];
  const SPECIES = {
    oak:      { h: 15, r: .36, clear: .2, limbs: 11, len: .4, a0: 1.25, a1: .45, rise: .16, sub: 5, twig: 4, card: .84, per: 10 },
    elm:      { h: 17, r: .36, clear: .26, limbs: 7, len: .56, a0: .7, a1: .3, rise: -.05, sub: 6, twig: 4, card: .8, per: 10 },
    cherry:   { h: 7, r: .24, clear: .17, limbs: 6, len: .66, a0: 1.12, a1: .5, rise: .1, sub: 7, twig: 5, card: .46, per: 13, low: 1 },
    holly:    { h: 11, r: .2, clear: .04, limbs: 26, len: .25, a0: 1.45, a1: .5, rise: .05, sub: 3, twig: 3, card: .7, per: 6, cone: 1 },
    magnolia: { h: 13, r: .3, clear: .03, limbs: 24, len: .36, a0: 1.5, a1: .5, rise: .08, sub: 4, twig: 3, card: .85, per: 8, cone: .7 },
  };
  function grow(kind, seed, lod) {
    return once(`tree ${kind} ${seed} ${lod}`, () => {
      const o = SPECIES[kind], R = rng(seed * 131 + kind.length * 17), wood = { p: [], n: [], u: [], i: [] }, leaf = { p: [], n: [], u: [], c: [], i: [] }, cards = [], sides = DETAIL[lod].sides;
      const tube = (P, r0, r1, n) => { // P: points along it
        if (!n) return; const b = wood.p.length / 3; let len = 0;
        P.forEach((p, i) => { const d = (P[i + 1] || p).clone().sub(P[i - 1] || p).normalize(), e = V().crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), f = V().crossVectors(d, e), u = i / (P.length - 1), flare = r0 > .15 && P[0].y < .2 && i === 0 ? 1.7 : 1, r = (r0 + (r1 - r0) * u) * flare; if (i) len += p.distanceTo(P[i - 1]);
          for (let k = 0; k <= n; k++) { const a = k / n * TAU, c = Math.cos(a), s = Math.sin(a), q = e.clone().multiplyScalar(c).addScaledVector(f, s); wood.p.push(p.x + q.x * r, p.y + q.y * r, p.z + q.z * r); wood.n.push(q.x, q.y, q.z); wood.u.push(k / n * Math.max(1, Math.round(r0 * 5)), len * .7); } });
        for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) { const a = b + i * (n + 1) + k, c = a + n + 1; wood.i.push(a, a + 1, c, a + 1, c + 1, c); }
      };
      const path = (p, d, len, seg, wob, rise) => { const P = [p.clone()], q = p.clone(), e = d.clone(); for (let i = 0; i < seg; i++) { e.x += (R() - .5) * wob; e.y += (R() - .5) * wob + rise; e.z += (R() - .5) * wob; e.normalize(); q.addScaledVector(e, len / seg); P.push(q.clone()); } P.dir = e; return P; };
      const at = (P, t) => { const f = t * (P.length - 1), i = Math.min(P.length - 2, f | 0); return P[i].clone().lerp(P[i + 1], f - i); };
      const lean = (d, ang, az) => { const e = V().crossVectors(d, Math.abs(d.y) > .95 ? V(1, 0, 0) : V(0, 1, 0)).normalize().applyAxisAngle(d, az); return d.clone().multiplyScalar(Math.cos(ang)).addScaledVector(e, Math.sin(ang)); };
      const branch = (p, d, len, r, level) => {
        const P = path(p, d, len, [0, 5, 3, 2][level], [0, .36, .5, .5][level], level === 1 ? o.rise : level === 3 ? -.12 : .02); tube(P, r, r * (level === 3 ? .4 : .42), sides[level]);
        if (level < 3) { const n = level === 1 ? o.sub : o.twig; for (let i = 0; i < n; i++) { const t = .3 + .7 * (i + R() * .8) / n; branch(at(P, t), lean(P.dir, .5 + R() * .6, i * 2.4 + R()), len * (level === 1 ? .5 : .48) * (1.15 - t * .4), r * .36, level + 1); } if (level === 2) branch(at(P, 1), P.dir, len * .4, r * .4, 3); }
        else for (let i = 0; i < o.per; i++) { const c = at(P, .15 + .85 * (i + R()) / o.per); c.x += (R() - .5) * o.card * .8; c.y += (R() - .5) * o.card * .6; c.z += (R() - .5) * o.card * .8; cards.push(c); }
      };
      const stem = path(V(0, -.3, 0), V((R() - .5) * .12, 1, (R() - .5) * .12).normalize(), o.h * (o.low ? .34 : .84) + .3, 8, o.low ? .22 : .07, o.low ? 0 : .05); { const q = DETAIL[lod].seg; tube(q ? Array.from({ length: q + 1 }, (_, i) => at(stem, i / q)) : stem, o.r, o.low ? o.r * .55 : .04, sides[0]); } if (o.low) { const e = stem[stem.length - 1]; tube([e, e.clone().add(V(0, .05, 0)), e.clone().add(V(0, .08, 0))], o.r * .55, .005, sides[0]); }
      for (let i = 0; i < o.limbs; i++) { const u = (i + R() * .5) / o.limbs, t = o.low ? .5 + .5 * u : o.clear + (1 - o.clear) * u, ang = o.a0 + (o.a1 - o.a0) * u, size = o.cone ? 1.12 - u * o.cone * .95 : .72 + .5 * Math.sin(PI * (.2 + u * .66)); branch(at(stem, t), lean(V(0, 1, 0), ang * (.85 + R() * .3), i * 2.39996 + R() * .6), o.h * o.len * size, o.r * (o.low ? .55 : .42) * (1.05 - u * .5), 1); }
      // leaves: each card shades as part of the whole crown, darker within
      const box = new T.Box3().setFromPoints(cards), c = box.getCenter(V()), s = box.getSize(V()).multiplyScalar(.5), every = DETAIL[lod].every, big = o.card * DETAIL[lod].card * .5;
      for (let i = (seed * 3) % every; i < cards.length; i += every) {
        const p = cards[i], d = V((p.x - c.x) / s.x, (p.y - c.y) / s.y, (p.z - c.z) / s.z), k = Math.min(1, d.length()), m = V(d.x + (R() - .5) * .7, d.y * .8 + .3 + (R() - .5) * .5, d.z + (R() - .5) * .7).normalize(), w = big * (.7 + R() * .6), b = V(p.x + (R() - .5) * s.x, (p.y - c.y) * .5 + (R() - .62) * s.y * .8, p.z + (R() - .5) * s.z).normalize(), a = V().crossVectors(b, V(R() - .5, .25 + R(), R() - .5).normalize()).normalize().multiplyScalar(w), q = leaf.p.length / 3, sh = (o.low ? .4 + .64 * k * k : .3 + .74 * k * k) * (.9 + .2 * d.y) * (.8 + R() * .4);
        b.multiplyScalar(w); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { leaf.p.push(p.x + a.x * x + b.x * y, p.y + a.y * x + b.y * y, p.z + a.z * x + b.z * y); leaf.n.push(m.x, m.y, m.z); leaf.u.push((x + 1) / 2, (y + 1) / 2); leaf.c.push(sh, sh, sh); } leaf.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
      }
      return { wood: K.shared(meshOf(wood, null).geometry), leaf: K.shared(meshOf(leaf, null).geometry), h: box.max.y, r: Math.max(1, (box.max.x - box.min.x + box.max.z - box.min.z) / 4) };
    });
  }
  // Leaves let some light through from behind.
  function leafy(mat, thru, key) {
    mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * ${thru.toFixed(2)} * (.35 + .65 * max(0., -dot(normal, directionalLights[0].direction))); reflectedLight.directSpecular *= .12; reflectedLight.indirectSpecular *= .25;
      #endif`); };
    mat.customProgramCacheKey = () => '616-leaf' + key; return K.shared(mat);
  }
  // Sprays on their twigs, one to a card: a ragged outline, sky between. Leaves in neutral tones for each tree's own colour to tint.
  const spray = (key, seed, stems, wood, draw, passes = 3, keep = 1) => once(key, () => { const t = K.shared(tex(cv(512, 512, g => {
    const R = rng(seed), N = 512, spots = []; g.fillStyle = 'rgba(214,214,204,.02)'; g.fillRect(0, 0, N, N); g.strokeStyle = wood; g.lineCap = 'round';
    const twig = (x, y, a, l, w, depth) => { const b = (R() - .5) * .5, n = Math.max(4, l / 26 | 0); let px = x, py = y, side = R() < .5 ? 1 : -1; for (let i = 1; i <= n; i++) { const c = a + b * i / n + (R() - .5) * .16, qx = px + Math.cos(c) * l / n, qy = py + Math.sin(c) * l / n; g.lineWidth = w * (1.2 - i / n * .8); g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); px = qx; py = qy; if (depth < 2 || i > n * .3) spots.push([px, py, c]); if (depth && i < n) { side = -side; const u = i / n; twig(px, py, c + side * (.65 + R() * .4), l * (depth > 1 ? .5 * Math.sin(PI * (.22 + u * .66)) : .34) * (.8 + R() * .4), w * .55, depth - 1); } } };
    twig(N / 2, N - 14, -PI / 2, N * .84, 5, stems);
    for (let pass = 3 - passes; pass < 3; pass++) for (const [x, y, a] of spots) if (keep === 1 || R() < keep) draw(g, R, clamp(x + (R() - .5) * 26, 22, N - 22), clamp(y + (R() - .5) * 26, 22, N - 22), a, [.6, .82, 1][pass] * (.86 + R() * .2));
  }))); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 4; return t; });
  // far: a card stands for more of the tree, so its leaves are smaller.
  const leafTex = far => spray('leafTex' + (far ? 2 : ''), 52, 2, '#6f6456', (g, R, x, y, a, v) => { for (const s of far ? [-1, -.3, .4, 1] : [-1, 1]) { const c = a + s * (.4 + R() * .9), l = (7.5 + R() * 5.5) * (far ? .8 : 1), q = v * 236 | 0, y0 = (R() - .5) * .2; g.save(); g.translate(x + Math.cos(c) * l, y + Math.sin(c) * l); g.rotate(c); g.fillStyle = `rgb(${q * (.95 + y0) | 0},${q},${q * (.8 - y0 * .8) | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * .1, -l * .62, l, 0); g.quadraticCurveTo(-l * .1, l * .62, -l, 0); g.fill(); g.strokeStyle = `rgba(90,96,70,.35)`; g.lineWidth = .8; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * .8, 0); g.stroke(); g.restore(); } }, far ? 3 : 2, far ? 1 : .8);
  // Blossom: bunches of five-petalled flowers all along the twigs.
  const blossomTex = () => spray('blossomTex', 1912, 2, '#5d463d', (g, R, x, y, a, v) => { const q = 12 + R() * 11, n = 6 + R() * 5 | 0; g.fillStyle = `rgba(${150 * v | 0},${104 * v | 0},${116 * v | 0},.9)`; g.beginPath(); g.arc(x, y + 3, q * .72, 0, TAU); g.fill();
    for (let j = 0; j < n; j++) { const c = R() * TAU, d = Math.sqrt(R()) * q, dx = Math.cos(c) * d, dy = Math.sin(c) * d, px = x + dx, py = y + dy, rr = 6.5 + R() * 4, t0 = R() * 6, w = v * clamp(.9 - (dx + dy) / q * .13 + (j / n - .5) * .24, .6, 1); for (let k = 0; k < 5; k++) { const e = t0 + k * 1.2566; g.fillStyle = `rgb(${255 * w | 0},${(236 - R() * 20) * w | 0},${(242 - R() * 14) * w | 0})`; g.beginPath(); g.ellipse(px + Math.cos(e) * rr * .55, py + Math.sin(e) * rr * .55, rr * .56, rr * .42, e, 0, TAU); g.fill(); } g.fillStyle = `rgba(178,84,112,${.6 * v})`; g.beginPath(); g.arc(px, py, rr * .2, 0, TAU); g.fill(); } }, 2, .42);
  const leafMat = far => once('leafMat' + !!far, () => leafy(std('#ffffff', .8, 0, { map: leafTex(far), alphaTest: .34, side: T.DoubleSide, vertexColors: true }), .16, 'a'));
  const bloomMat = () => once('bloomMat', () => leafy(std('#ffffff', .85, 0, { map: blossomTex(), alphaTest: .4, side: T.DoubleSide, vertexColors: true }), .22, 'b'));
  const barkMat = () => once('barkMat', () => K.shared(std('#ffffff', .95, 0, { map: barkTex().map, bumpMap: barkTex().bumpMap, bumpScale: .03 })));
  // ------------------------------------------------------------------ trees for any scene
  // The street tree survey's genera, by the form each grows to.
  const KIND = { ulmus: 'elm', zelkova: 'elm', gleditsia: 'elm', styphnolobium: 'elm', prunus: 'cherry', malus: 'cherry', pyrus: 'cherry', pinus: 'holly', picea: 'holly', ilex: 'holly', magnolia: 'magnolia' };
  const formOf = k => SPECIES[k] ? k : KIND[k] || 'oak';
  const unit = (kind, seed = 1, lod = 1) => once(`unit ${formOf(kind)} ${seed} ${lod}`, () => {
    const g = grow(formOf(kind), seed, lod), fit = q => { const c = q.clone(); c.scale(1 / g.r, 1 / g.h, 1 / g.r); c.computeBoundingSphere(); return K.shared(c); };
    return { wood: fit(g.wood), leaf: fit(g.leaf) };
  });
  // Detail for a distance in metres; many: hundreds of trees share the view.
  const lodAt = (d, many = true) => { const k = small() ? .6 : 1; return many ? d < 20 * k ? 1 : d < 95 * k ? 3 : d < 260 * k ? 2 : 4 : d < 18 * k ? 0 : d < 60 * k ? 1 : d < 130 * k ? 3 : d < 300 * k ? 2 : 4; };
  // The same for the city's own street trees, of which a scene draws over a thousand: past 150 m the simplest shape.
  const cityLod = d => d > 150 ? 5 : lodAt(d);
  // Which shape stands for a tree at a level: every shape is a draw of its own, so far trees share a few. s: any whole number of the tree's own.
  const pick = (kind, s, lod) => { const f = formOf(kind); return lod >= 4 ? ['oak', 1] : lod === 2 ? [f === 'holly' ? 'holly' : 'oak', 1] : [f, lod < 2 && f === 'oak' ? 1 + s % 2 : 1]; };
  const GREEN = ['#4c6331', '#56703a', '#435a2c', '#5f7842', '#495f31'];
  function tree(put, x, y, z, h, r, o = {}) {
    const lod = o.lod ?? 1, s = Math.abs(Math.round(x * 7.3 + z * 3.1)), g = unit(...pick(o.kind, s, lod), lod), ry = o.ry ?? s % 63 / 10;
    put(g.wood, barkMat(), o.bark || '#6b5f52', x, y, z, r, h, r, ry); if (!o.bare) put(g.leaf, leafMat(lod), o.col || GREEN[s % GREEN.length], x, y, z, r, h, r, ry);
  }
  const FALL = ['#a5702f', '#b8973f', '#8a5a2a', '#9a4f2c', '#7d7434'];
  function plant(S, list, o = {}) {
    const sets = new Map(), eye = o.eye || [0, 0], M = new T.Matrix4(), Q = new T.Quaternion(), up = V(0, 1, 0), bare = o.season === 'winter', out = [];
    const put = (g, m, col, x, y, z, w, h, d, ry) => { const k = g.uuid + m.uuid; if (!sets.has(k)) sets.set(k, { g, m, L: [] }); sets.get(k).L.push([M.compose(V(x, y, z), Q.setFromAxisAngle(up, ry), V(w, h, d)).clone(), C(col)]); };
    list.forEach((t, i) => { const h = t.h || 9, form = formOf(t.kind); tree(put, t.x, t.y || 0, t.z, h, t.r || h * .36, { ...t, col: t.col || (o.season === 'fall' && form !== 'holly' ? FALL[i % FALL.length] : undefined), bare: t.bare ?? (bare && form !== 'holly'), lod: t.lod ?? lodAt(Math.hypot(t.x - eye[0], t.z - eye[1]), o.many ?? list.length > 60) }); });
    for (const { g, m, L } of sets.values()) { const im = new T.InstancedMesh(g, m, L.length); L.forEach(([a, c], i) => { im.setMatrixAt(i, a); im.setColorAt(i, c); }); im.castShadow = o.shadow !== false; im.receiveShadow = true; im.frustumCulled = false; im.name = o.name || 'Trees'; (o.parent || S).add(im); out.push(im); }
    return out;
  }
  // A loose ball of sprays, each growing outward: shrubs, hedges, planters, and whatever a scene builds from masses of leaves.
  const clump = n => once('clump ' + n, () => {
    const R = rng(n * 7 + 3), b = { p: [], n: [], u: [], c: [], i: [] }, size = n > 20 ? .4 : n > 10 ? .58 : .72;
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + R() * .7, q = Math.sqrt(1 - y * y), d = V(Math.cos(a) * q, y, Math.sin(a) * q), k = i % 4 === 3 ? .26 : .4 + R() * .32, c = d.clone().multiplyScalar(k), w = size * (.85 + R() * .4);
      const e = V(d.x + (R() - .5) * .9, d.y + (R() - .5) * .9 + .15, d.z + (R() - .5) * .9).normalize(), f = V().crossVectors(e, V(R() - .5, .3 + R(), R() - .5).normalize()).normalize().multiplyScalar(w), sh = (.42 + .62 * Math.min(1, k / .72)) * (.92 + .2 * d.y) * (.86 + R() * .28), m = V(d.x, d.y * .8 + .4, d.z).normalize(), j = b.p.length / 3; e.multiplyScalar(w);
      for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.p.push(c.x + f.x * s + e.x * t, c.y + f.y * s + e.y * t, c.z + f.z * s + e.z * t); b.n.push(m.x, m.y, m.z); b.u.push((s + 1) / 2, (t + 1) / 2); b.c.push(sh, sh, sh); } b.i.push(j, j + 1, j + 2, j, j + 2, j + 3);
    }
    return K.shared(meshOf(b, null).geometry);
  });
  K.leaves = { get mat() { return leafMat(1); }, get far() { return clump(8); }, clump: full => clump(full ? 36 : 12) };

  // ------------------------------------------------------------------ water with what stands over it in it
  // A second camera, mirrored in the surface, draws the scene before each picture; the water shows that by its angle, broken by ripples.
  // userData.dry: left out of the reflection (grass, small far things).
  // o: chop (how rough), size (pixels across), land(x, z) -> true where the surface is hidden by ground: no picture is drawn while only hidden water is in view.
  function mirror(S, mesh, y, o = {}) {
    const mat = mesh.material, cam = new T.PerspectiveCamera(), rt = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType }), tm = new T.Matrix4(), size = new T.Vector2(), u = { natRT: { value: rt.texture }, natTM: { value: tm }, natT: { value: 0 }, natOn: { value: 0 } };
    let busy = false; cam.layers.set(1);
    const before = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.onBeforeCompile = function (sh, ren) { before?.call(this, sh, ren);
      Object.assign(sh.uniforms, u); sh.vertexShader = 'varying vec3 natW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nnatW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = 'varying vec3 natW; uniform sampler2D natRT; uniform mat4 natTM; uniform float natT, natOn;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `
        float natD = length(vViewPosition), natF = 1. / (1. + natD * natD / 1600.), natG = 1. / (1. + natD * natD / 90000.); vec2 natQ = natW.xz;
        vec2 natN = (texture2D(normalMap, natQ / 61. + natT * vec2(.004, .003)).xy * 2. - 1.) * .55 * natG + (texture2D(normalMap, natQ.yx / 17. + natT * vec2(-.013, .01)).xy * 2. - 1.) * .5 * natG + (texture2D(normalMap, natQ / 4.3 + natT * vec2(.03, -.04)).xy * 2. - 1.) * .55 * natF + (texture2D(normalMap, natQ.yx / 1.3 + natT * vec2(.07, .05)).xy * 2. - 1.) * .3 * natF;
        vec3 natUp = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); normal = normalize((viewMatrix * vec4(natN.x * ${(o.chop ?? .17).toFixed(3)}, 1., natN.y * ${(o.chop ?? .17).toFixed(3)}, 0.)).xyz);`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec4 q = natTM * vec4(natW, 1.); vec2 uv = q.xy / q.w + (normal - natUp).xy * vec2(.35, .8); float e = max(0., dot(normal, normalize(vViewPosition)));
          vec2 st = vec2(0., .004 + .012 * (1. - natF)); vec3 r = texture2D(natRT, clamp(uv, .002, .998)).rgb * .4 + (texture2D(natRT, clamp(uv + st, .002, .998)).rgb + texture2D(natRT, clamp(uv - st, .002, .998)).rgb) * .3;
          reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, r * (.03 + .97 * pow(1. - e, 4.2)) * .94, natOn); }`);
    };
    mat.customProgramCacheKey = () => key + '616-mirror' + (o.chop ?? ''); mat.needsUpdate = true; mesh.userData.dry = true; S.up(t => { u.natT.value = t; });
    const eye = V(), look = V(), up = V(), q = new T.Vector4(), pl = new T.Plane(), cp = new T.Vector4();
    // Is open water on the screen? A grid of sight lines meets the surface; the answer holds until the camera moves.
    const seen = new T.Matrix4(), ray = V(); let wet = !o.land;
    const inView = main => {
      if (!o.land) return true; if (seen.equals(main.matrixWorld)) return wet; seen.copy(main.matrixWorld); wet = false; let n = 0; const near = o.near || 900;
      for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { ray.set(i / 11 * 2 - 1, j / 8 * 2 - 1, .5).unproject(main).sub(eye).normalize(); if (ray.y > -.002) continue; const t = (y - eye.y) / ray.y; if (t > near) continue; if (!o.land(eye.x + ray.x * t, eye.z + ray.z * t)) n++; }
      return wet = n >= (o.least ?? 3);
    };
    // The picture is kept until the camera, its lens, the window or what stands in the scene changes; small street fittings are left out of it.
    // Moves too small to see do not count, but they add up against the last picture. While only the lens moves (the engine eases a
    // scene's zoom and slides its view into the open part of the page), what is mirrored stays true: the next picture waits for it to stop.
    let last = null, was = null, tick = null, easing = false;   // the engine draws a scene more than once a frame: the lens is judged once in each
    const same = (r, scene, main) => {
      if (!S.frozen) return false; let n = 0; scene.traverse(m => { if (m.isMesh) n++; }); r.getDrawingBufferSize(size);
      const P = main.projectionMatrix.elements, k = { n, w: size.x, h: size.y, at: [...main.matrixWorld.elements], lens: [P[0], P[5], P[8], P[9]] }, px = 1 / size.x;
      const off = (a, b, by) => a.some((e, i) => Math.abs(e - b[i]) > by);
      if (S.frame !== tick || S.frame == null) { easing = !!was && off(k.lens, was.lens, 1.2 * px); was = k; tick = S.frame; }
      if (last && n === last.n && k.w === last.w && k.h === last.h && !off(k.at, last.at, .001) && (easing || !off(k.lens, last.lens, 3 * px))) return true;
      last = k; return false;
    };
    const fitting = m => m.userData.dry || m.name.startsWith('NYC ') && !m.name.includes('~');
    const draw = (r, scene, main) => {
      eye.setFromMatrixPosition(main.matrixWorld); if (eye.y < y + .02 || !inView(main)) { u.natOn.value = 0; return; } u.natOn.value = 1; if (same(r, scene, main)) return;
      scene.traverse(m => { if (!m.isMesh && !m.isLight && !m.isPoints) return; const k = m.layers; if (k.mask & 1) fitting(m) ? k.disable(1) : k.enable(1); });
      r.getDrawingBufferSize(size); const w = Math.min(o.size || (small() ? 512 : 1280), Math.ceil(size.x / 2)), h = Math.ceil(w * size.y / size.x); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      look.set(0, 0, -1).transformDirection(main.matrixWorld).multiplyScalar(100).add(eye); up.set(0, 1, 0).transformDirection(main.matrixWorld); up.y *= -1; look.y = 2 * y - look.y; cam.position.set(eye.x, 2 * y - eye.y, eye.z); cam.up.copy(up); cam.lookAt(look); cam.near = main.near; cam.far = main.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(main.projectionMatrix);
      tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // nothing under the water's surface is drawn: the near plane is laid on it (Lengyel)
      pl.set(V(0, 1, 0), -y + .02).applyMatrix4(cam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = cam.projectionMatrix.elements; q.set((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const sm = r.shadowMap, was = [r.getRenderTarget(), r.toneMapping, sm.autoUpdate, sm.needsUpdate, r.outputEncoding, r.autoClear, r.getActiveCubeFace(), r.getActiveMipmapLevel()]; sm.autoUpdate = sm.needsUpdate = false; r.toneMapping = T.NoToneMapping; r.outputEncoding = T.LinearEncoding; r.autoClear = true;
      try { r.setRenderTarget(rt); r.render(scene, cam); } finally { [, r.toneMapping, sm.autoUpdate, sm.needsUpdate, r.outputEncoding, r.autoClear] = was; r.setRenderTarget(was[0], was[6], was[7]); }
    };
    S.scene.onBeforeRender = (r, scene, main) => { if (busy || !main.isPerspectiveCamera || main === cam) return; busy = true; try { draw(r, scene, main); } finally { busy = false; } };
    return u;
  }

  K.nature = { SPECIES, DETAIL, grow, unit, tree, plant, pick, lodAt, cityLod, formOf, clump, leafy, spray, leafMat, bloomMat, barkMat, barkTex, mirror };
})();
