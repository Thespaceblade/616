// 616 | What grows on the grounds of the Avengers Compound, its lake, and the small things that stand about (districts/compound.js, read its head first).
//
//   COMPOUND.woods(k)          the woods to the horizon: whole trees along every edge and through the near woods, standing in a sheet of crowns that goes on alone
//   COMPOUND.lake(k)           the lake with its shore of broken rock
//   COMPOUND.planting(k)       round brick beds with a tree, single trees on the lawns, hedges and shrubs along the walls
//   COMPOUND.grass(k, { eye, look, wide })   blades round one place to look from: long dry grass in the field, short on the lawns
//   COMPOUND.things(k)         lamps, the fence, signs with the A, parked vehicles, the helicopter on its pad
//
// From the stills of Ant-Man: dense mixed woods, green with some gold in it (the plates were shot in autumn), a belt of trees between the field and the
// road, two trimmed columns and a yellowing tree on the lawn before the hall, long bleached grass in the field. Kinds of trees, the fence, the signs' place and wording
// ("New Avengers Facility" is the title card of Age of Ultron), the parked cars: judged. Marks and makers are left off the cars.
(() => {
  'use strict';
  const T = THREE, C = window.COMPOUND, { fbm, noise, lerp, clamp, sm, once, V } = PILE, { PI, sin, cos, hypot, min, max, floor, abs, sqrt, atan2 } = Math, TAU = PI * 2, { hash, piece } = C;

  // ---------------------------------------------------------------- the woods
  const LEAF = ['#40542a', '#4b6030', '#384b27', '#55662f', '#475a2e', '#5f6c33', '#3b4f2c'], GOLD = ['#8b7a33', '#9a8138', '#7d7434', '#86692f'], DARK = ['#26361f', '#2b3b24', '#223120'];
  // metres into the wood: 0 at its edge, less outside
  const deep = (k, x, z) => { let d = -k.clearing(x, z) - 3; if (d > -20 && hypot(x, z) < 900) { d = min(d, k.road(x, z) - 4.5, k.path(x, z) - 3, k.store(x, z) - 6); const l = k.lake(x, z); d = min(d, -l - 7); } return d; };
  function woods(k) {
    const { S } = k, lo = k.lite, sheetAt = d => sm(16, 34, d);
    // the crowns seen from above and afar: a sheet over the ground, sunk under it at every edge
    const tile = 64, tex = once('cp-crowns', () => PILE.paint(1024, 1024, tile, (g, n) => {
      const R = K.rng(64), px = n / tile; g.fillStyle = '#3c4430'; g.fillRect(0, 0, n, n); const L = []; for (let i = 0; i < 190; i++) L.push([R() * n, R() * n, (2.6 + 3.2 * R()) * px, R()]);
      for (const [x, y, r, q] of L) for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) { const X = x + a, Y = y + b; if (X < -r || X > n + r || Y < -r || Y > n + r) continue; const J = K.rng(q * 1e6 | 0); g.fillStyle = 'rgba(16,20,12,.6)'; g.beginPath(); g.arc(X, Y, r * 1.06, 0, 7); g.fill(); const w = q < .1 ? [1.2, 1.02, .6] : q < .3 ? [.72, .78, .68] : [.98, 1, .8]; for (let i = 0; i < 210; i++) { const t = J() * TAU, d = sqrt(J()) * r, e = .5 + .5 * (1 - d / r), v = (90 + 120 * e + 50 * J()) * (.8 + .4 * hash(q)), s = (.16 + .3 * J()) * px; g.fillStyle = `rgba(${min(255, v * w[0]) | 0},${min(255, v * w[1]) | 0},${min(255, v * w[2]) | 0},.85)`; g.beginPath(); g.ellipse(X + cos(t) * d, Y + sin(t) * d, s, s * .6, J() * 3, 0, 7); g.fill(); } }
    }));
    const lines = (a, b, u, v, step) => { const L = []; for (let x = u; x <= v + .01; x += step) L.push(x); let s = step; for (let x = v; x < b;) { s = min(s * 1.16, 170); x = min(b, x + s); L.push(x); } s = step; for (let x = u; x > a;) { s = min(s * 1.16, 170); x = max(a, x - s); L.unshift(x); } return L; };
    const X = lines(-6300, 6300, -420, 540, lo ? 12 : 8), Z = lines(-6300, 6300, -400, 470, lo ? 12 : 8), nx = X.length, p = [], u = [], c = [], ix = [], up = [], q = new T.Color(), gold = new T.Color('#8a7a3a'), dark = new T.Color('#27361f'), mid = new T.Color('#465a2c');
    Z.forEach(z => X.forEach(x => {
      const d = deep(k, x, z), s = sheetAt(d), r = hypot(x, z), lump = hash(x * .37, z * .73), h = lerp(-4, 9.5 + 6 * lump + 5 * fbm(x * .012, z * .012, 2, 2), s); up.push(s); p.push(x, k.H(x, z) + h, z); u.push(x, z);
      const g = fbm(x * .009 + 3, z * .009 + 6, 1, 3); q.copy(mid).lerp(dark, sm(.5, .68, g)).lerp(gold, .75 * sm(.55, .3, g) * (.3 + .7 * lump)).multiplyScalar((.62 + .5 * lump) * lerp(1, .84, sm(500, 2500, r))); c.push(q.r, q.g, q.b);
    }));
    for (let j = 1; j < Z.length; j++) for (let i = 1; i < nx; i++) { const a = j * nx + i, t = [a - nx - 1, a - 1, a - nx, a]; if (t.every(e => up[e] < .02)) continue; ix.push(t[0], t[1], t[2], t[2], t[1], t[3]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = K.mat({ map: tex, vertexColors: true, roughness: 1 }); m.color.setScalar(1.7); const o = new T.Mesh(g, m); o.name = 'Crowns'; o.receiveShadow = true; o.userData.keep = true; S.add(o);
    // trees one by one: close along the edges, wider apart further in, none past a kilometre and a half
    const R = K.rng(41), near = [], far = [], eyes = [...k.eyes.map(e => [e[0], 2, e[1]]), ...(k.o.high || [])];
    const set = (x, z, d, big) => {
      const e = min(...eyes.map(a => hypot(x - a[0], a[1] - 8, z - a[2]))), t = R(), g = fbm(x * .009 + 3, z * .009 + 6, 1, 3), pine = t < .12 + .3 * sm(.52, .7, g), brim = d < 9, h = (pine ? 15 + 8 * R() : brim ? 5 + 9 * R() : 11 + 7 * R()) * big, a = (pine ? .17 : .33 + .12 * R()) * h * (big > 1 ? 1.15 : 1);
      const l = { x, y: k.H(x, z) - .25, z, h, r: a, kind: pine ? 'holly' : R() < .75 ? 'oak' : 'elm', col: pine ? DARK[R() * 3 | 0] : R() < .05 + .3 * sm(.5, .32, g) ? GOLD[R() * 4 | 0] : LEAF[R() * 7 | 0], ry: R() * 6.3, lod: e < 55 ? 3 : e < 150 ? 2 : e < 330 ? 4 : 5 }; if (lo && l.lod !== 5) l.lod = l.lod === 3 ? 2 : l.lod === 2 ? 4 : 5; (e < 170 ? near : far).push(l);
    };
    const sow = (r0, r1, step, keep, big) => { for (let z = -r1; z <= r1; z += step) for (let x = -r1; x <= r1; x += step) { const X = x + 40 + (R() - .5) * step * .95, Y = z + 20 + (R() - .5) * step * .95, r = hypot(X - 40, Y - 20); if (r < r0 || r > r1) continue; const d = deep(k, X, Y); if (d > 0 && keep(d, r)) set(X, Y, d, big); } };
    const thin = lo ? .5 : 1; sow(0, 560, 7.2, (d, r) => R() < (d < 14 ? .92 : d < 40 ? .5 : .2) * lerp(1, .55, sm(250, 560, r)) * (lo ? .62 : 1), 1); sow(560, 1500, lo ? 40 : 27, () => R() < .9, 1.12);
    K.nature.plant(S, near, { name: 'Wood', many: true }); K.nature.plant(S, far, { name: 'Far wood', many: true, shadow: false });
    // under the edge: bushes, saplings, dead grass
    const bush = [], near2 = (x, z) => k.away(x, z); for (let i = 0; i < 9000 * thin; i++) { const x = -300 + R() * 660, z = -250 + R() * 540, d = deep(k, x, z); if (d < -2.4 || d > 7) continue; const s = .5 + 1.5 * R() * R(), y = k.H(x, z); if (R() < .55) bush.push([x, y + s * .5, z, s * 1.25, s, s * 1.25, R() * 6.3, (R() < .16 ? GOLD : LEAF)[R() * 4 | 0]]); }
    k.many(K.leaves.far, K.leaves.mat, bush, 'Undergrowth', { cast: false }); return { near: near.length, far: far.length };
  }

  // ---------------------------------------------------------------- the lake
  function lake(k) {
    const y = k.P.lake.y, { S } = k, p = [], u = [], ix = []; for (const r of k.lakes) { const v = r.map(q => new T.Vector2(...q)), n = p.length / 3; for (const [x, z] of r) { p.push(x, y, z); u.push(x / 60, z / 60); } for (const t of T.ShapeUtils.triangulateShape(v, [])) { const [a, b, c] = t, [A, B, D] = t.map(i => r[i]), w = (B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]); ix.push(...(w > 0 ? [a, c, b] : [a, b, c]).map(i => i + n)); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
    const w = K.water(S, { kind: 'river', y, geometry: g, lying: true, col: '#1f3440', sky: 1.1, mirror: false }); w.name = 'Lake';
    // rocks: broken slabs along the shore, half in the water
    const rock = i => once('cp-rock' + i, () => { const b = new T.IcosahedronGeometry(1, 1).toNonIndexed(), a = b.attributes.position; for (let j = 0; j < a.count; j++) { const v = V(a.getX(j), a.getY(j), a.getZ(j)), s = .72 + .5 * noise(v.x * 1.3 + i * 7, v.y * 1.3 + 4, v.z * 1.3 + 9); a.setXYZ(j, v.x * s, clamp(v.y * s, -.6, .5 + .12 * i), v.z * s); } b.computeVertexNormals(); return K.shared(b); });
    const R = K.rng(8), L = [[], [], []], col = ['#8f877a', '#a39a8a', '#7a756b', '#b0a593', '#6a665e']; for (const r of k.lakes) r.forEach((a, i) => { const b = r[(i + 1) % r.length], n = floor(hypot(b[0] - a[0], b[1] - a[1]) * (k.lite ? .7 : 1.5)); for (let j = 0; j < n; j++) { const t = R(), o = (R() - .42) * 6 * (.4 + R()), dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz), x = a[0] + dx * t - dz / l * o, z = a[1] + dz * t + dx / l * o, s = .35 + 1.7 * R() * R(); L[R() * 3 | 0].push([x, max(y - .2, k.H(x, z)) + s * .1, z, s * (1 + R()), s * (.5 + .5 * R()), s * (1 + R() * .7), R() * 6.3, col[R() * 5 | 0], (R() - .5) * .5, (R() - .5) * .5]); } });
    const m = K.mat({ roughness: .95 }); L.forEach((l, i) => k.many(rock(i), m, l, 'Shore rocks'));
  }

  // ---------------------------------------------------------------- planting
  function planting(k) {
    const { S, P } = k, pile = k.pile, R = K.rng(17), trees = [], bush = [], full = [], put = (x, z, s, h, col, y) => bush.push([x, (y ?? k.H(x, z)) + h * .45, z, s, h, s, R() * 6.3, col || LEAF[R() * 7 | 0]]);
    // round beds: a low brick wall, earth, a tree and what grows under it
    for (const [x, z, r] of P.rounds) { const y = k.H(x, z); pile.at(x, y, z, 0, () => { pile.arc('brick', r, r + .45, 0, TAU, -.3, .62, { ends: false, step: .16, top: 'concrete' }); pile.arc('walk', r + .45, r + 2.2, 0, TAU, -.2, .06, { ends: false, step: .16, inner: false }); pile.arc('wood', 0, r, 0, TAU, .2, .46, { ends: false, inner: false, step: .3, tint: .42 }); }); trees.push({ x, y: y + .4, z, h: 9.5 + R() * 2, r: 3.9, kind: 'elm', col: '#5b6a30', lod: 3 }); for (let i = 0; i < 26; i++) { const a = R() * 6.3, d = r * sqrt(R()) * .86; put(x + cos(a) * d, z + sin(a) * d, .5 + .4 * R(), .45 + .3 * R(), R() < .3 ? '#7a4030' : null, y + .46); } }
    // the lawn before the hall, as the still from the field shows it: two trimmed columns, a yellowing tree between; then single trees
    const lawn = [[93.5, 113, 5.6, .8, 'holly', '#5a6a2c'], [84, 119.5, 5.4, .8, 'holly', '#56662b'], [91, 104, 9.4, 3.2, 'elm', '#8c8a36'], [58, 118, 8, 2.8, 'oak', '#6d6e32'], [44, 224, 12, 4.8, 'oak'], [4, 196, 11, 4.4, 'oak'], [120, 262, 10, 4, 'elm'], [196, 214, 8, 3, 'elm', '#6b7034'], [206, 100, 10, 3.8, 'oak'], [262, 92, 11, 4, 'oak'], [300, 138, 12, 4.6, 'oak'], [306, 214, 10, 4, 'elm', '#8c7c36'], [80, 256, 9, 3.6, 'oak'], [236, 256, 11, 4.4, 'oak'], [28, 160, 7, 2.6, 'elm', '#77742f'], [190, 74, 8, 3, 'elm'], [140, 70, 6, 2.2, 'elm']];
    const e = (x, z) => min(k.away(x, z), ...(k.o.high || []).map(a => hypot(x - a[0], a[1], z - a[2]))); for (const [x, z, h, r, kind, col] of lawn) { const d = e(x, z); trees.push({ x, y: k.H(x, z) - .1, z, h, r, kind, col: col || LEAF[R() * 7 | 0], lod: k.lite ? 2 : d < 130 ? 3 : d < 300 ? 2 : 4 }); }
    K.nature.plant(S, trees, { name: 'Lawn trees' });
    // along the hall's long walls: clipped shrubs in a strip of bark, and yews beside the doors
    const h = P.hall; for (const s of [-1, 1]) for (let u = 6; u < h.len - 3; u += 1.15) { if ([21.8, 78.2, 113].some(d => abs(u - d) < 4)) continue; if (s > 0 && abs(u - 97) < 3) continue; const q = k.xz(u + (R() - .5) * .5, s * (h.half + 1.5 + R() * .5)); put(...q, .62 + .25 * R(), .7 + .25 * R(), R() < .12 ? '#7b4a34' : R() < .3 ? '#6a7236' : null); }
    for (const s of [-1, 1]) for (const d of [18.6, 25, 75, 81.4]) { const q = k.xz(d, s * (h.half + 2)); full.push([q[0], k.H(...q) + .9, q[1], .55, 1.2, .55, R() * 6, '#2f4526']); }
    // the deck's north corner has a bed of red and green shrubs; hedges by the drive; low ones round the house and the pad
    for (let i = 0; i < 70; i++) { const q = k.xz(-6 - R() * 20, -h.half - 10 - R() * 9); if (k.built(...q, 1.5)) continue; put(...q, .8 + R() * .7, .8 + R() * .8, ['#6e3a26', '#7d5a2c', '#4d5f2c', '#5b6a30'][R() * 4 | 0]); }
    for (let i = 0; i < 150; i++) { const a = i / 150 * TAU, r = P.pad.r + 3.6 + R() * .5; if (abs(sin(a)) < .22 || abs(cos(a)) < .1) continue; put(P.pad.x + sin(a) * r, P.pad.z + cos(a) * r, .55, .55); }
    { const L = k.roads[6].L; for (let i = 2; i < L.length - 2; i++) { const a = L[i], b = L[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if (i < 32 || i > 40 && i < 62) for (const t of [.2, .7]) { const x = lerp(a[0], b[0], t) + n[0] * 4.2, z = lerp(a[1], b[1], t) + n[1] * 4.2; if (!k.built(x, z, 1) && k.path(x, z) > 1) put(x, z, .85, .8, '#3a5029'); } } }
    // the court between the stores: planters, weeds in the joints; scrub where the lawn stops at the stores
    for (let i = 0; i < 420; i++) { const x = 60 + R() * 130, z = -50 + R() * 110; if (k.court(x, z) > -1.5 || k.store(x, z) < 1 || k.store(x, z) > 9 || k.road(x, z) < 1 || k.path(x, z) < 1 || x < 74) continue; put(x, z, .4 + .8 * R(), .35 + .7 * R(), R() < .3 ? '#7f7a3c' : null); }
    k.many(K.leaves.far, K.leaves.mat, bush.map(b => { b[1] = max(b[1], -1e3); return b; }), 'Shrubs'); k.many(K.leaves.clump(false), K.leaves.mat, full, 'Yews');
  }

  // ---------------------------------------------------------------- grass
  // A tuft: bent blades, two pieces each, paler to the tip
  const tuft = (key, n, tall, wide, spread, seed, bend = .5) => once('cp-tuft ' + key, () => {
    const R = K.rng(seed), P = [], N = [], C3 = [], I = []; for (let i = 0; i < n; i++) { const a = R() * TAU, r = sqrt(R()) * spread, x = cos(a) * r, z = sin(a) * r, t = R() * TAU, h = tall * (.45 + .75 * R()), l = h * bend * (.3 + 1.1 * R()), w = wide * (.6 + .7 * R()), c = cos(t), s = sin(t), v = .72 + .5 * R(), lean = [c * l, s * l], side = [-s * w, c * w], b = P.length / 3; for (const [f, y, q] of [[0, 0, 1], [.32, .62, .8]]) for (const e of [-1, 1]) P.push(x + lean[0] * f + side[0] * e * q, h * y, z + lean[1] * f + side[1] * e * q); P.push(x + lean[0], h * (1 - .22 * bend), z + lean[1]); for (let j = 0; j < 5; j++) { N.push(c * .25, 1, s * .25); const q = v * [.42, .42, .92, .92, 1.2][j]; C3.push(q, q, q * .96); } I.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 4); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C3, 3)); g.setIndex(I); return K.shared(g);
  });
  const blades = () => once('cp-blades', () => { const m = K.mat({ vertexColors: true, roughness: .9, side: T.DoubleSide }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; m.customProgramCacheKey = () => 'cp-blades'; return K.shared(m); });
  const STRAW = ['#b3a25f', '#a8975a', '#c2b172', '#97894f', '#ab9b52'], FRESH = ['#7d8238', '#6f7a33', '#8a8a40', '#66722f', '#93904a'];
  // eye, look: [x, z]; wide: half the angle that is sown, radians; mark(x, z) -> 0 to 1 where the grass is pressed flat
  function grass(k, { eye, look, wide = 1.05, flat = () => 0, clear = () => false, seed = 5 } = {}) {
    const R = K.rng(seed), a0 = atan2(look[1] - eye[1], look[0] - eye[0]), lo = k.lite ? .38 : 1;
    const zones = [[0, 4.5, 62, 'a', 16, .17, .0021, .085, .8], [4.5, 11, 24, 'b', 14, .19, .0034, .12, .75], [11, 30, 5.6, 'c', 11, .2, .0062, .2, .7], [30, 80, 1.05, 'd', 9, .24, .013, .42, .6]];
    for (const [r0, r1, per, key, n, tall, w, spread, bend] of zones) {
      const L = [], count = floor((r1 * r1 - r0 * r0) * (r0 ? wide : PI) * per * lo); for (let i = 0; i < count; i++) {
        const r = sqrt(lerp(r0 * r0, r1 * r1, R())), a = a0 + (R() - .5) * 2 * (r0 ? wide : PI), x = eye[0] + cos(a) * r, z = eye[1] + sin(a) * r; if (clear(x, z)) continue; const kd = k.kind(x, z); if (kd !== 'field' && kd !== 'wood' && kd !== 'lawn') continue;
        const f = flat(x, z), g = fbm(x * .35, z * .35, 4, 3), dry = R() < sm(.4, .62, g) * .8 + .2, s = kd === 'lawn' ? .34 : (.7 + .75 * fbm(x * .16 + 7, z * .16, 9, 2)) * (dry ? .95 : 1.12); L.push([x, k.H(x, z) - .008, z, s * (1 + f), s * (1 - .75 * f), s * (1 + f), R() * 6.3, (dry ? STRAW : FRESH)[R() * 5 | 0], f * (R() - .5) * 1.4, f * (R() - .5) * 1.4]); }
      k.many(tuft(key, n, tall * 1.25, w, spread, 3 + r0, bend), blades(), L, 'Field grass ' + key, { cast: r0 < 11 && !k.lite, dry: true });
    }
    // seed heads and bent straw, a few standing over the rest
    const S2 = []; for (let i = 0; i < 520 * lo; i++) { const r = 1 + 16 * R(), a = a0 + (R() - .5) * 2 * wide, x = eye[0] + cos(a) * r, z = eye[1] + sin(a) * r; if (clear(x, z) || k.kind(x, z) !== 'field' || flat(x, z) > .3) continue; const s = .8 + .5 * R(); S2.push([x, k.H(x, z), z, s, s, s, R() * 6.3, STRAW[R() * 5 | 0], (R() - .5) * .3, (R() - .5) * .3]); }
    k.many(tuft('seed', 4, .46, .0015, .05, 77, .35), blades(), S2, 'Seed heads', { cast: false, dry: true });
  }

  // ---------------------------------------------------------------- things
  function sign(k, x, z, ry, text, w = 5.2) {
    const P = k.pile, y = k.H(x, z); P.at(x, y, z, ry, () => { P.box('concrete', 0, -.3, 0, w + .6, .55, .9); P.box('skin', 0, .25, 0, w, 1.55, .34, 1.05); C.badge(P, 'grey', (a, b, d) => [-w / 2 + .95 + a, 1.03 + b, .17 + d], .58, .05);
      const c = K.cv(1024, 256, g => { g.fillStyle = '#4a4d50'; g.textBaseline = 'middle'; g.font = '600 104px "Eurostile Extended", "Arial Narrow", Arial, sans-serif'; g.fillText(text[0], 10, 74); g.font = '500 74px Arial, sans-serif'; g.fillText(text[1], 12, 184); }), m = k.mats['sign ' + text] ??= Object.assign(K.mat({ map: K.tex(c), transparent: true, depthWrite: false, roughness: .7 }), { userData: { light: true } }); P.quad('sign ' + text, [[-w / 2 + 1.75, .5, .18], [w / 2 - .15, .5, .18], [w / 2 - .15, 1.45, .18], [-w / 2 + 1.75, 1.45, .18]], 1, [[0, 0], [1, 0], [1, 1], [0, 1]]); });
  }
  function things(k) {
    const { S, P } = k, Q = k.near, pile = k.pile, R = K.rng(23), along = (L, step, off, f, from = 0) => { let run = from; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], l = hypot(b[0] - a[0], b[1] - a[1]); run += l; if (run < step) continue; run -= step; const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; f(b[0] + n[0] * off, b[1] + n[1] * off, atan2(-n[0] * off, -n[1] * off)); } };
    // lamps: a slim post with a short arm over the road, low ones by the paths
    const lamp = (x, z, ry) => { if (k.built(x, z, 1) || k.court(x, z) > 0 || k.road(x, z) < .3) return; const y = k.H(x, z); pile.at(x, y, z, ry, () => { pile.box('concrete', 0, -.2, 0, .5, .32, .5); pile.rod('grey', [0, 0, 0], [0, 6.2, 0], .07, .9, 6); pile.rod('grey', [0, 6.1, 0], [0, 6.35, 1.3], .045, .9, 5); }); const was = Q.M; Q.at(x, y, z, ry, () => { Q.box('grey', 0, 6.3, 1.45, .26, .1, .62); Q.box('lamp', 0, 6.27, 1.45, .2, .03, .5); }); };
    along(k.roads[0].L.filter(p => p[0] > -230), 30, 4.6, lamp); along(k.roads[1].L.filter(p => p[1] < 420), 30, -4.4, lamp); along(k.roads[6].L, 22, -4.2, lamp); along(k.roads[3].L, 34, -3.6, lamp);
    const low = (x, z) => { if (k.built(x, z, .6) || k.road(x, z) < .4) return; const y = k.H(x, z); Q.at(x, y, z, 0, () => { Q.box('grey', 0, -.1, 0, .16, 1, .16); Q.box('lamp', 0, .82, 0, .17, .1, .17); }); }; for (const p of k.paths) { along(p.L, 11, p.w / 2 + .5, low); along(p.L, 11, -p.w / 2 - .5, low, 5.5); }
    // the fence round the grounds, set into the wood, with the gate where the main road comes in from the west
    const F = C.smooth([[-292, 210], [-318, 60], [-318, -120], [-250, -262], [-90, -304], [90, -300], [180, -206], [236, -130], [250, -60]], 3), mesh = []; let last = null; for (const [x, z] of F) { const y = k.H(x, z), gate = k.road(x, z) < 3.4; if (!gate) { Q.rod('metal', [x, y - .2, z], [x, y + 2.7, z], .035, .8, 5); Q.rod('metal', [x, y + 2.7, z], [x + .25, y + 3.05, z + .1], .02, .8, 4); if (last) { mesh.push([last, [x, y, z]]); for (const h of [2.7, 1.3]) Q.rod('metal', [last[0], last[1] + h, last[2]], [x, y + h, z], .02, .8, 4); } } last = gate ? null : [x, y, z]; }
    k.mats.mesh ??= Object.assign(K.mat({ map: once('cp-mesh', () => { const t = K.tex(K.cv(128, 128, g => { g.clearRect(0, 0, 128, 128); g.strokeStyle = '#c4c8c8'; g.lineWidth = 3.4; g.beginPath(); for (let i = -1; i < 3; i++) { g.moveTo(i * 64, 0); g.lineTo(i * 64 + 128, 128); g.moveTo(i * 64 + 128, 0); g.lineTo(i * 64, 128); } g.stroke(); })); t.wrapS = t.wrapT = T.RepeatWrapping; return K.shared(t); }), transparent: true, opacity: .55, depthWrite: false, roughness: .6, metalness: .4, side: T.DoubleSide, vertexColors: true }), { userData: { light: true } });
    for (const [a, b] of mesh) { const l = hypot(b[0] - a[0], b[2] - a[2]) * 5; k.near.quad('mesh', [a, b, [b[0], b[1] + 2.7, b[2]], [a[0], a[1] + 2.7, a[2]]], 1, [[0, 0], [l, 0], [l, 13], [0, 13]]); }
    // the gate: a guard's hut and a barrier
    { const i = k.roads[0].L.findIndex(p => p[0] > -296), a = k.roads[0].L[i], b = k.roads[0].L[i + 1], ry = atan2(-(b[1] - a[1]), b[0] - a[0]), y = k.H(...a); pile.at(a[0], y, a[1], ry, () => { pile.box('skin', 6, 0, -6.4, 4.4, 2.9, 3); pile.box('glass', 6, 1.05, -6.4, 4.5, 1.1, 3.1); pile.box('white', 6, 2.9, -6.4, 5.4, .22, 4); pile.box('grey', 6, 0, -4.1, .5, 1.1, .4); pile.rod('white', [6, 1, -4.1], [6, 1.05, 3.6], .06); for (const t of [-2.6, -.6, 1.4]) pile.rod('red', [6, 1.02, t], [6, 1.02, t + 1], .066); }); }
    sign(k, -52, 131, .42, ['New Avengers', 'Facility']); sign(k, 118, 76, -.1, ['Main Hall', 'Storage 1 – 8'], 4.6); sign(k, 236, 246, 2.9, ['Visitors', 'Reception'], 4.4);
    // parking: two paved lots with their bays, and what stands on them; makes and marks left off
    const W = window.CARS && CARS.of(S), cars = (x, z, ry, n, list) => { const y = k.H(x, z), c = cos(ry), s = sin(ry), on = (u, v) => [x + u * c + v * s, z - u * s + v * c], L = n * 2.9; pile.at(x, y, z, ry, () => { pile.box('tar', 0, -.25, 0, L + 2, .32, 14); pile.box('concrete', 0, -.25, -7.1, L + 2.4, .42, .24); for (let i = 0; i <= n; i++) pile.box('line', -L / 2 + i * 2.9, .05, -4.2, .1, .035, 5.2); }); list.forEach((t, i) => { if (!t || !W) return; const q = on(-L / 2 + (i + .5) * 2.9, -4 + (R() - .5) * .4); W.add(t[0], { x: q[0], y: y + .07, z: q[1], ry: ry + (R() < .7 ? PI : 0), col: t[1], seed: i + n }); }); };
    const B = '#15181b', G = '#3a3f44', L = '#b7bbbc'; cars(...P.parking[0], 8, [['suv', B], ['suv', B], null, ['van', '#d9dad6'], ['pickup', G], null, ['sedan', L], ['suv', G]]); cars(...P.parking[1], 11, [['sedan', '#7d1f1c'], ['suv', B], ['sedan', G], null, ['compact', L], ['sedan', '#24364e'], ['suv', '#dcdcd8'], null, ['suv', B], ['minivan', '#59626a'], ['sedan', B]]);
    if (W) for (const [t, x, z, ry, col] of [['truck', 118, 30, .2, '#4d5348'], ['flatbed', 128, 10, 1.7, G], ['suv', -120, 151.6, 1.46, B], ['van', 4, 233, -2.4, '#d9dad6'], ['pickup', 176, 53.8, 1.55, G]]) W.add(t, { x, y: k.H(x, z) + .07, z, ry, col, seed: x });
    // on the court: crates, drums, a skip, barriers
    for (let i = 0; i < 34; i++) { const x = 104 + R() * 42, z = 6 + R() * 38; if (k.court(x, z) < 2 || k.road(x, z) < 1.5 || k.store(x, z) < 3) continue; const y = k.H(x, z), t = R(); if (t < .5) { pile.at(x, y, z, R() * 3, () => { pile.box('wood', 0, 0, 0, 1.3, .14, 1.1); for (let j = 0; j < 1 + R() * 2; j++) pile.box(R() < .5 ? 'box' : 'grey', 0, .14 + j * .62, 0, 1.15, .6, 1, .8 + R() * .3); }); } else if (t < .8) for (let j = 0; j < 3; j++) pile.rod(j ? 'grey' : 'red', [x + j * .64, y, z], [x + j * .64, y + .9, z], .29, .9, 12); else pile.box('concrete', x, y, z, 2.2, .8, .5); }
    pile.at(108, k.H(108, 42), 42, .5, () => { pile.box('louvre', 0, .2, 0, 5.6, 1.7, 2.2, .7); pile.box('black', 0, 1.7, 0, 5.3, .22, 1.9); });
    if (window.BELL407) BELL407.make(S, { x: P.pad.x, y: k.H(P.pad.x, P.pad.z) + .17, z: P.pad.z, ry: 2.2, paint: '#3a4046', seed: 3 });
  }
  Object.assign(C, { woods, lake, planting, grass, things, sign });
})();
