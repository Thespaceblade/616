// 616 | The parts of the Battle of Harlem that are not the fighters: the broken road, the fires, the front of the Apollo,
// Hotel Theresa and the Army. scenes/harlem.js places them.
//
//   HARLEM.road(parent, { w, d, y, seed, hits, burns, skids, clear })   what the fight did to a flat asphalt street, in the parent's frame
//        hits: [{ x, z, r, lift }]   a blow: slabs broken loose round it and cracks running out   burns: [[x, z, r]] soot   skids: [[x, z, length, ry]]
//        feet: [[x, z]]   no slab under these
//        clear: (x, z) => true where no loose piece may lie                          draws: the paint, the slabs, two sizes of lumps
//   HARLEM.wet(parent, [[x, z, w, d], ...], y)        water lying on it
//   HARLEM.crater(parent, { x, z, r, y, seed })       a hole ringed by heaved slabs. The street under it is one flat sheet, so the
//                                                     hole is a dish inside a raised rim and nothing goes under the road
//   HARLEM.fires(S, [{ at: [x, y, z], w, d, h, k, smoke }], few)        every fire and its smoke in one draw (K.fx.billows)
//   HARLEM.sheet(k, x, z, o)                          a torn panel of a car body lying in the road, into a K.kit
//   HARLEM.beam()                                     a searchlight's beam with soft sides: unit length, from the origin down -y
//   HARLEM.apollo(S, { workshop, at2, e0, e1, u, south })   the theatre's front on its own lot
//   HARLEM.theresa(S, { ring, h, toEU, at2 })         Hotel Theresa in its white terracotta, on its own lot
//   HARLEM.hawk()                                     the Army's Black Hawk, nose +x; userData.spin(t) turns the rotors
//   HARLEM.humvees(S, [[x, y, z, ry], ...])           hard-top Humvees, forward +z, all in a few draws
//   HARLEM.soldier(f)                                 helmet, vest, pack and rifle on a posed civilian figure in uniform
//
// Everything stands still, so what can be merged is. core/army.js and core/impacts.js (Culver University's branch) draw vehicles
// and broken ground for any scene: once they are on main, humvees and crater here should give way to them if they look better.
window.HARLEM = (() => {
  'use strict';
  const T = THREE, { rng, cv, tex, C } = K, { PI, sin, cos, min, max, hypot, atan2, sqrt } = Math, TAU = PI * 2;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => max(a, min(b, v));
  const lite = () => !!window.LOOK && LOOK.state.tier !== 'full';

  // ---------------------------------------------------------------- flat-faced pieces with a colour at every corner
  class Faces {
    constructor() { this.p = []; this.c = []; this.k = C('#fff'); }
    tri(a, b, c, col, m = 1) { this.k.set(col); for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.c.push(this.k.r * m, this.k.g * m, this.k.b * m); } }
    fan(P, col, m) { for (let i = 1; i + 1 < P.length; i++) this.tri(P[0], P[i], P[i + 1], col, m); }
    mesh(mat, name) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = name; m.userData.noContact = true; return m; }
  }
  // A slab of road: the outline P [[x, z], ...] thick t, turned up by `tip` about its own middle along the direction a, its middle at y.
  function slab(F, P, y, t, tip, a, top, side, R) {
    const mx = P.reduce((s, q) => s + q[0], 0) / P.length, mz = P.reduce((s, q) => s + q[1], 0) / P.length, ux = cos(a), uz = sin(a), up = [], low = [];
    for (const [x, z] of P) { const d = (x - mx) * ux + (z - mz) * uz, h = y + d * tip; up.push([x, h + (R() - .5) * .012, z]); low.push([mx + (x - mx) * 1.03 + ux * tip * t, h - t * (.8 + .4 * R()), mz + (z - mz) * 1.03 + uz * tip * t]); }
    F.fan([...up].reverse(), top, .85 + .3 * R());
    for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; F.tri(up[i], up[j], low[j], side, .75 + .4 * R()); F.tri(up[i], low[j], low[i], side, .75 + .4 * R()); }
  }
  // Broken pieces of ring round a blow: outline by outline, clockwise seen from above.
  function ring(F, R, { x, z, r0, r1, n, y, t, tip, skip = .2, top, side, lean = 0, feet = [] }) {
    const cut = Array.from({ length: n }, (_, i) => (i + (R() - .5) * .55) / n * TAU), rad = r => r * (.8 + .34 * R());
    for (let i = 0; i < n; i++) {
      const a = cut[i], b = i + 1 < n ? cut[i + 1] : cut[0] + TAU, m = (a + b) / 2, q0 = (r0 + r1) / 2; if (R() < skip || feet.some(f => hypot(x + cos(m) * q0 - f[0], z + sin(m) * q0 - f[1]) < .42 + (r1 - r0) / 2)) continue; const g = .05 * (b - a), pt = (q, r) => [x + cos(q) * r, z + sin(q) * r];
      const out = rad(r1), P = [pt(a + g, rad(r0)), pt(a + g, out), pt(m + (R() - .5) * .1, out * (1.02 + R() * .16)), pt(b - g, rad(r1)), pt(b - g, rad(r0))];
      slab(F, P, y + (r1 - r0) * .5 * tip * (.5 + R() * .7), t, tip * (.45 + R() * .95), m + lean + (R() - .5) * .5, top[R() * top.length | 0], side[R() * side.length | 0], R);
    }
  }
  const TAR = ['#46464a', '#3d3d41', '#505054'], BED = ['#6d6b68', '#605e5b', '#7a7670'];   // the black top, and the pale stone and concrete under it

  // ---------------------------------------------------------------- the road
  function road(parent, o) {
    const { w, d, y = .04, seed = 1, hits = [], burns = [], skids = [], feet = [], clear = () => false } = o, R = rng(seed), px = min(80, (lite() ? 1024 : 2048) / max(w, d)), rnd = (a, b) => a + R() * (b - a);
    const map = tex(cv(Math.round(w * px), Math.round(d * px), g => {
      g.scale(px, px); g.translate(w / 2, d / 2); g.lineCap = g.lineJoin = 'round';
      const soft = (x, z, r, col, a) => { const q = g.createRadialGradient(x, z, 0, x, z, r), s = k => `rgba(${col},${(a * k).toFixed(3)})`; q.addColorStop(0, s(1)); q.addColorStop(.45, s(.55)); q.addColorStop(1, s(0)); g.fillStyle = q; g.fillRect(x - r, z - r, 2 * r, 2 * r); };
      for (const [x, z, r] of burns) for (let i = 0; i < 26; i++) { const a = R() * TAU, q = sqrt(R()) * r; soft(x + cos(a) * q, z + sin(a) * q, r * rnd(.25, .7), '10,9,8', .24); }
      for (const [x, z, l, ry] of skids) for (const s of [-.76, .76]) { g.save(); g.translate(x, z); g.rotate(-ry); for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(12,12,13,${rnd(.1, .22)})`; g.lineWidth = rnd(.03, .07); g.beginPath(); const e = s + rnd(-.09, .09); g.moveTo(e, -l / 2); g.quadraticCurveTo(e + rnd(-.1, .3), 0, e + .35, l / 2); g.stroke(); } g.restore(); }
      // where a blow landed the top is ground to pale grit
      for (const h of hits) { for (let i = 0; i < 12; i++) { const a = R() * TAU, q = R() * h.r * .9; soft(h.x + cos(a) * q, h.z + sin(a) * q, h.r * rnd(.4, .9), '120,112,102', .15); } soft(h.x, h.z, h.r * .9, '14,13,12', .7); }
      // cracks: each one a run of short strokes that thins out and forks, with the broken edge catching the light on one side
      const lines = []; const run = (x, z, a, len, wide, deep = 0) => { let u = 0; while (u < len) { const s = rnd(.1, .26), e = 1 - u / len, x1 = x + cos(a) * s, z1 = z + sin(a) * s; lines.push([x, z, x1, z1, wide * (.25 + .75 * e) * rnd(.7, 1.3)]); x = x1; z = z1; u += s; a += rnd(-.42, .42); if (deep < 3 && R() < .13) run(x, z, a + rnd(.4, 1.1) * (R() < .5 ? -1 : 1), (len - u) * rnd(.35, .7), wide * .6, deep + 1); } };
      for (const h of hits) { const n = Math.round(7 + h.r * 3); for (let i = 0; i < n; i++) run(h.x + cos(i / n * TAU) * h.r * .5, h.z + sin(i / n * TAU) * h.r * .5, i / n * TAU + rnd(-.25, .25), h.r * rnd(1.6, 3.6), .055); for (const k of [1.25, 1.75, 2.4]) for (let i = 0; i < 5; i++) { const a = R() * TAU; run(h.x + cos(a) * h.r * k, h.z + sin(a) * h.r * k, a + PI / 2, h.r * rnd(.5, 1.1), .034, 2); } }
      const draw = (col, k, dx) => { g.strokeStyle = col; for (const [a, b, c, e, q] of lines) { g.lineWidth = max(.006, q * k); g.beginPath(); g.moveTo(a + dx, b + dx); g.lineTo(c + dx, e + dx); g.stroke(); } };
      draw('rgba(150,143,134,.2)', 2.3, .008); draw('rgba(8,8,9,.92)', 1, 0);
      // grit thrown out over the road, and glass
      const near = () => { const h = hits[R() * hits.length | 0], a = R() * TAU, q = h.r * (.3 + 3.2 * R() * R()); return [h.x + cos(a) * q, h.z + sin(a) * q]; };
      for (let i = 0; i < (lite() ? 2500 : 9000); i++) { const [x, z] = R() < .75 && hits.length ? near() : [rnd(-w / 2, w / 2), rnd(-d / 2, d / 2)], s = .006 + .03 * R() ** 3, k = R() < .5 ? rnd(95, 150) : rnd(18, 45); g.fillStyle = `rgba(${k | 0},${k * .96 | 0},${k * .9 | 0},${rnd(.35, .9)})`; g.fillRect(x, z, s * rnd(.7, 1.6), s); }
      // no edge to be seen where the sheet ends
      g.globalCompositeOperation = 'destination-out'; const f = 1.4; for (const [x0, z0, x1, z1, bx, bz, bw, bd] of [[-w / 2, 0, -w / 2 + f, 0, -w / 2, -d / 2, f, d], [w / 2, 0, w / 2 - f, 0, w / 2 - f, -d / 2, f, d], [0, -d / 2, 0, -d / 2 + f, -w / 2, -d / 2, w, f], [0, d / 2, 0, d / 2 - f, -w / 2, d / 2 - f, w, f]]) { const q = g.createLinearGradient(x0, z0, x1, z1); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(bx, bz, bw, bd); }
    })); map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
    const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-PI / 2), K.mat({ map, transparent: true, roughness: .93, depthWrite: false })); m.position.y = y + .012; m.receiveShadow = true; m.renderOrder = -7; m.name = 'Broken road'; m.userData.noContact = true; parent.add(m);
    const F = new Faces();
    for (const h of hits) { const l = h.lift ?? .3, t = min(.14, .05 + h.r * .06), n = Math.round(8 + h.r * 4); ring(F, R, { x: h.x, z: h.z, r0: h.r * .4, r1: h.r * .66, n, y: y + .01, t, tip: l * .55, skip: .22, top: TAR, side: BED, feet }); ring(F, R, { x: h.x, z: h.z, r0: h.r * .7, r1: h.r * .97, n: n + 5, y: y - .005, t, tip: l, skip: .34, top: TAR, side: BED, lean: .1, feet }); ring(F, R, { x: h.x, z: h.z, r0: h.r * 1.0, r1: h.r * 1.26, n: n + 9, y: y - .01, t: t * .8, tip: l * .8, skip: .6, top: TAR, side: BED, lean: -.15, feet }); }
    if (F.p.length) parent.add(F.mesh(K.surface('rubble', { vertexColors: true }), 'Slabs'));
    // lumps: many small ones, some of a size to stumble on, all of them lying on the road
    const k = K.kit({ cast: mat => !mat.userData.grit, receive: () => true, each: q => { q.name = 'Lumps'; q.userData.noContact = true; } }), big = K.surface('rubble'), small = K.mat({ roughness: .95 }); small.userData.grit = 1;
    const lay = (n, a, b, mat, shape) => { for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) { const h = hits[R() * hits.length | 0], q = R() * TAU, f = h.r * (.5 + 3.4 * R() ** 1.6), x = h.x + cos(q) * f, z = h.z + sin(q) * f; if (Math.abs(x) > w / 2 || Math.abs(z) > d / 2 || clear(x, z, b)) continue; const s = a + (b - a) * R() ** 3, c = R(); k.put(shape, mat, c < .45 ? '#5b5752' : c < .75 ? '#48484b' : c < .93 ? '#837b70' : '#6d4a3d', x, y + s * .24, z, s * rnd(.7, 1.25), s * rnd(.45, .8), s * rnd(.7, 1.25), rnd(-.4, .4), R() * TAU, rnd(-.4, .4)); i++; } };
    lay(o.big ?? 46, .07, .34, big, K.kit.shape.chunk); lay(o.small ?? 240, .025, .09, small, K.kit.shape.blob);
    k.finish(parent, true); return m;
  }

  // Water standing on the road, [[x, z, w, d], ...]: smooth and dark, with a soft uneven edge.
  function wet(parent, list, y) {
    const map = tex(cv(256, 128, g => { const R = rng(31); g.fillStyle = '#23272b'; for (let i = 0; i < 40; i++) { const a = R() * TAU, r = sqrt(R()), x = 128 + cos(a) * r * 84, z = 64 + sin(a) * r * 38, q = g.createRadialGradient(x, z, 0, x, z, 24); q.addColorStop(0, 'rgba(30,33,37,.5)'); q.addColorStop(.7, 'rgba(30,33,37,.4)'); q.addColorStop(1, 'rgba(30,33,37,0)'); g.fillStyle = q; g.fillRect(x - 24, z - 24, 48, 48); } }));
    const k = K.kit({ cast: () => false, receive: () => true, each: m => { m.name = 'Water in the gutter'; m.renderOrder = -4; m.userData.noContact = true; } }), m = K.mat({ map, transparent: true, roughness: .05, metalness: .1, depthWrite: false }), g = K.kit.shape.own('harlem-wet', () => new T.PlaneGeometry(1, 1).rotateX(-PI / 2));
    for (const [x, z, w, d] of list) k.put(g, m, '#ffffff', x, y, z, w, 1, d); k.finish(parent, true);
  }

  // ---------------------------------------------------------------- Banner's crater
  function crater(parent, { x, z, r, y = .04, seed = 7 }) {
    const R = rng(seed), N = 44, rows = [0, .22, .45, .66, .82, .93, 1, 1.09, 1.24, 1.45, 1.7], H = u => u < 1 ? .03 + .46 * Math.pow(u, 2.6) : .49 * Math.pow(max(0, 1 - (u - 1) / .7), 1.7), F = new Faces(), rim = Array.from({ length: N }, () => .9 + .22 * R());
    const P = rows.map((u, j) => Array.from({ length: N }, (_, i) => { const a = i / N * TAU, q = r * u * lerp(1, rim[i], min(1, u)); return [x + cos(a) * q, y + H(u) * (j && j < rows.length - 1 ? .8 + .45 * R() : 1) + (j === rows.length - 1 ? .008 : .015), z + sin(a) * q]; }));
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < N; i++) { const e = (i + 1) % N, A = P[j][i], B = P[j][e], D = P[j + 1][i], E = P[j + 1][e], u = rows[j], c = u < .5 ? '#2c2722' : u < .9 ? '#4a4239' : u < 1.2 ? '#5c564e' : '#424245', q = () => .8 + .4 * R(); if (j) F.tri(A, B, E, c, q()); F.tri(A, E, D, c, q()); }
    ring(F, R, { x, z, r0: r * .74, r1: r * 1.02, n: 15, y: y + .34, t: .2, tip: .42, skip: .2, top: TAR, side: BED });
    ring(F, R, { x, z, r0: r * 1.02, r1: r * 1.42, n: 19, y: y + .2, t: .17, tip: -.26, skip: .2, top: TAR, side: BED });
    ring(F, R, { x, z, r0: r * 1.46, r1: r * 1.8, n: 21, y: y + .02, t: .12, tip: .16, skip: .5, top: TAR, side: BED });
    parent.add(F.mesh(K.surface('rubble', { vertexColors: true }), 'Crater'));
  }

  // ---------------------------------------------------------------- fire: tongues out of what burns, and one column of smoke from each
  function fires(S, list, few = lite() ? .5 : 1) {
    const B = K.fx.billows.emitters(few, 808), E = [];
    for (const { at: [x, y, z], w = .8, d = .6, h = 2, k = 1, smoke = 1 } of list) {
      E.push(B.flame([x, y, z], w * .8, d * .8, h, Math.round(46 * k), .6 * sqrt(k)), B.flame([x + w * .3, y - .15, z - d * .2], w * .6, d * .6, h * .45, Math.round(22 * k), .4));
      if (smoke) E.push(B.plume([x, y + h * .75, z], [5 * k, 17 * smoke, -3 * k], 1.1 * k, 6.5 * k, Math.round(30 * smoke), { life: 11, hot: .05, tone: .08, pale: .2, a: .42 }));
    }
    return K.fx.billows.play(S, E, { name: 'Fires', near: true, relief: .4, flame: .22, reach: 40 });
  }

  // ---------------------------------------------------------------- a panel torn off a car, lying in the road: bent, creased, painted on one side
  const sheets = new Map();
  function sheet(k, x, y, z, { w = 1.2, d = 1, ry = 0, bend = .25, col = '#eef0f1', band = 0, seed = 1, rx = 0, rz = 0 }) {
    const key = [w, d, bend, seed, band].join(); let g = sheets.get(key);
    if (!g) { g = new T.PlaneGeometry(w, d, 10, 8).rotateX(-PI / 2); const P = g.attributes.position, R = rng(seed), a = R() * 9, b = R() * 9; for (let i = 0; i < P.count; i++) { const u = P.getX(i) / w * 2, v = P.getZ(i) / d * 2, e = max(Math.abs(u), Math.abs(v)); P.setXYZ(i, P.getX(i) * (1 - .1 * Math.abs(v) * sin(a + v * 3)) + (e > .95 ? (R() - .5) * .035 : 0), bend * (u * u * .5 + v * v * .22 * sin(b)) * w + .035 * sin(u * 5 + a) * cos(v * 4 + b) + .02, P.getZ(i) + (e > .95 ? (R() - .5) * .035 : 0)); } g.computeVertexNormals(); sheets.set(key, g = K.shared(g)); }
    k.put(g, K.surface('enamel', { side: T.DoubleSide }), col, x, y, z, 1, 1, 1, rx, ry, rz);
  }

  // ---------------------------------------------------------------- the searchlight's beam: thick in the middle, nothing at its sides, thinning toward the street
  function beam(r = 7) {
    const g = new T.ConeGeometry(r, 1, 40, 1, true); g.translate(0, -.5, 0);
    const m = K.fx.shader('beam', { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { col: { value: C('#fff0d2') }, k: { value: .055 } },
      vertexShader: 'varying vec3 vN, vE; varying float vY; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vE = normalize(-p.xyz); vY = -position.y; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 col; uniform float k; varying vec3 vN, vE; varying float vY; void main() { float e = abs(dot(normalize(vN), normalize(vE))); gl_FragColor = vec4(col, k * smoothstep(.0, .95, e) * e * mix(1.4, .3, vY)); }' });
    const o = new T.Mesh(g, m); o.name = 'Searchlight beam'; o.userData.noContact = true; o.frustumCulled = false; return o;
  }

  // ---------------------------------------------------------------- the Apollo Theater, 253 West 125th Street
  // Three storeys of white glazed terracotta between fluted pilasters over a glass ground floor. The marquee (2005, after the 1940s
  // one) covers the western half, over the lobby and the box office; the blade sign stands on it. Local +x east, +z south to the street.
  const words = (lines, o = {}) => tex(cv(o.w || 1024, o.h || 256, g => {
    const W = o.w || 1024, H = o.h || 256; g.fillStyle = o.bg || '#efe6cd'; g.fillRect(0, 0, W, H);
    if (o.tubes) { for (let x = 0; x < W; x += 64) { const q = g.createLinearGradient(x, 0, x + 64, 0); q.addColorStop(0, 'rgba(120,96,52,.2)'); q.addColorStop(.5, 'rgba(255,255,246,.34)'); q.addColorStop(1, 'rgba(120,96,52,.2)'); g.fillStyle = q; g.fillRect(x, 0, 64, H); } g.fillStyle = 'rgba(60,50,34,.4)'; for (const y of o.tubes) g.fillRect(0, H * y, W, 3); }   // lit from behind by tubes, with the rails the letters hang on
    g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, y, size, col, font] of lines) { g.fillStyle = col || '#111'; g.font = `${font || 800} ${size}px Arial, sans-serif`; g.fillText(t, W / 2, H * y, W * .94); }
  }));
  // what is behind the glass: the lobby with its doors, and a record shop
  const inside = kind => tex(cv(1024, 384, g => {
    const W = 1024, H = 384, R = rng(kind === 'lobby' ? 5 : 9), q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#f2d9a2'); q.addColorStop(.35, '#c99a5e'); q.addColorStop(.8, '#6e4327'); q.addColorStop(1, '#3a231a'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    if (kind === 'lobby') {
      g.fillStyle = '#7c1a1c'; g.fillRect(0, H * .82, W, H * .18); g.fillStyle = 'rgba(255,214,140,.25)'; for (let i = 0; i < 9; i++) g.fillRect(i * 118 + 20, H * .82, 40, H * .18);   // carpet
      for (let i = 0; i < 7; i++) { const x = 30 + i * 145; g.fillStyle = '#3c2418'; g.fillRect(x, H * .3, 96, H * .4); g.fillStyle = ['#a7822f', '#5c6f86', '#8c3a34', '#476049'][i % 4]; g.fillRect(x + 7, H * .3 + 7, 82, H * .4 - 14); g.fillStyle = 'rgba(20,14,10,.55)'; g.beginPath(); g.arc(x + 48, H * .46, 17, 0, 7); g.fill(); g.fillRect(x + 22, H * .54, 52, 36); }   // pictures along the wall
      for (let i = 0; i < 4; i++) { const x = 130 + i * 255, e = g.createRadialGradient(x, 34, 2, x, 34, 120); e.addColorStop(0, 'rgba(255,250,226,1)'); e.addColorStop(.18, 'rgba(255,226,160,.7)'); e.addColorStop(1, 'rgba(255,210,130,0)'); g.fillStyle = e; g.fillRect(x - 120, 0, 240, 160); }
    } else {
      g.fillStyle = 'rgba(30,20,16,.55)'; g.fillRect(0, H * .16, W, H * .7); for (let r = 0; r < 4; r++) for (let i = 0; i < 17; i++) { if (R() < .08) continue; g.fillStyle = `hsl(${R() * 360},${22 + R() * 34}%,${20 + R() * 30}%)`; g.fillRect(12 + i * 60, H * (.19 + r * .165), 52, 52); g.fillStyle = 'rgba(240,226,196,.35)'; g.fillRect(16 + i * 60, H * (.19 + r * .165) + 8 + R() * 30, 30, 5); }
      g.fillStyle = '#4a2f20'; g.fillRect(0, H * .86, W, H * .14);
    }
  }));
  function apollo(S, { workshop, at2, e0, e1, u, south }) {
    const A = workshop(S, true), M = A.M, w = e1 - e0, p0 = at2((e0 + e1) / 2, u), tr = K.surface('stone'), MQ = .56, mw = w * MQ, mx = -w / 2 + .3 + mw / 2, F = 4.72, planes = [];
    const put = (map, pw, ph, x, y, z, ry = 0, rx = 0, col = '#ffffff') => planes.push([map, pw, ph, x, y, z, ry, rx, col]);
    A.at(p0[0], 0, p0[1], south, () => {
      const terra = '#e6dfcd', bay = (w - .7) / 4, X0 = -w / 2 + .35;
      A.box(terra, 0, 9.6, .25, w, 9.2, .5, tr); A.box('#d3cbb6', 0, 14.55, .45, w + .1, .5, .9, tr); A.box('#c5bca6', 0, 14.86, .52, w + .16, .12, 1.06, tr); A.box(terra, 0, 15.6, .25, w, 1.5, .5, tr); A.box('#cfc7b2', 0, 16.4, .28, w + .06, .14, .66, tr);
      for (let i = 0; i < 36; i++) A.box('#e2dbc8', X0 - .1 + i * (w - .5) / 35, 14.18, .62, .16, .2, .24, tr);
      for (let i = 0; i <= 4; i++) { const x = X0 + i * bay; A.box('#ebe5d5', x, 9.6, .6, .7, 9, .3, tr); for (const d of [-.2, 0, .2]) A.box('#bfb7a1', x + d, 9.6, .76, .05, 8.4, .04, tr); A.box('#d9d1bc', x, 14.0, .66, .9, .5, .42, tr); A.box('#d9d1bc', x, 5.2, .66, .86, .4, .4, tr); }
      for (let i = 0; i < 4; i++) for (const y of [7.4, 11.4]) {   // paired windows, set back between the piers; an office lit here and there
        const x = X0 + (i + .5) * bay, lit = (i * 5 + (y > 9 ? 2 : 0)) % 7 < 2;
        A.box('#16181a', x, y, .5, bay - 1.05, 2.4, .06, M.glass); if (lit) A.box('#c08f55', x, y, .535, bay - 1.25, 2.2, .02, K.lamp.room(i + (y > 9 ? 2 : 0)));
        A.box('#cdc5af', x, y - 1.32, .62, bay - .72, .2, .36, tr); A.box('#d9d1bc', x, y + 1.36, .58, bay - .72, .3, .26, tr);
        for (const d of [-1, 0, 1]) A.box('#6a5a44', x + d * (bay - 1.1) / 2, y, .56, d ? .1 : .13, 2.42, .1, M.paint); A.box('#6a5a44', x, y + .35, .56, bay - 1.1, .08, .09, M.paint);
      }
      // ground floor: the lobby stands back 2.4 m under the marquee, the shop to its east is flush
      const lx0 = -w / 2 + .3, lx1 = lx0 + mw, lc = (lx0 + lx1) / 2, back = -2.3, sx = (lx1 + w / 2) / 2, sw = w / 2 - lx1;
      A.box('#8a7f72', 0, 10.4, -4, w, 11.6, 8, tr); A.box('#5b5148', 0, 2.3, -5.3, w, 4.7, 5.4, tr); A.box('#5d4a3e', 3, 10.45, -32, 27, 20.9, 50, tr);
      A.box('#241f1b', lc, F - .06, -1.1, mw, .14, 2.6, M.matte); A.box('#8d8579', lc, .17, -1.0, mw, .03, 2.7, K.surface('polished')); for (const x of [lx0 - .06, lx1 + .06]) A.box('#7a5b3f', x, 2.4, -1, .24, 4.6, 2.8, tr);
      put(inside('lobby'), mw - .1, 2.7, lc, 1.55, back + .02); A.box('#d2b06a', lc, 3.02, back + .08, mw, .14, .14, M.metal); A.box('#33261c', lc, 3.85, back + .04, mw, 1.6, .1, M.matte);
      for (let i = 0; i <= 12; i++) { const x = lx0 + .05 + i * (mw - .1) / 12; A.box('#c9a35c', x, 1.55, back + .1, i % 2 ? .05 : .11, 2.75, .07, M.metal); if (i % 2 && i < 12) for (const s of [-1, 1]) A.rod('#e2c07a', [x + s * .1, 1.0, back + .17], [x + s * .1, 1.55, back + .17], .018); }
      for (const y of [.36, 2.32]) A.box('#c9a35c', lc, y, back + .1, mw, .07, .06, M.metal);
      for (let i = 0; i < 6; i++) A.ball('#ffe6b0', lx0 + (i + .5) * mw / 6, F - .16, -1.0, .13, .05, .13, M.lit);
      // the box office, a half-round booth of steel at the west corner
      const bx = lx0 + 1.35, bz = -.45; A.cyl('#8f959a', bx, .72, bz, 1.0, 1.12, M.metal); A.cyl('#b08d4a', bx, 1.3, bz, 1.05, .08, M.metal); A.cyl('#33373a', bx, 1.82, bz, .93, .96, M.glass); A.cyl('#8f959a', bx, 2.62, bz, 1.02, .62, M.metal); A.cyl('#b08d4a', bx, 2.3, bz, 1.05, .07, M.metal);
      for (const a of [-.75, 0, .75]) { A.at(bx + sin(a) * .94, 0, bz + cos(a) * .94, a, () => { A.box('#f3d79a', 0, 1.82, 0, .6, .82, .02, M.lit); A.box('#2a2420', 0, 1.62, .012, .26, .34, .01, M.matte); A.box('#2a2420', 0, 1.88, .012, .15, .17, .01, M.matte); for (const s of [-1, 1]) A.box('#b08d4a', s * .34, 1.82, .02, .05, .96, .05, M.metal); }); }
      put(words([['BOX OFFICE', .5, 74, '#f1dfae', 700]], { bg: '#5a1216', w: 512, h: 96 }), 1.1, .24, bx, 2.62, bz + 1.035);
      // framed bills on the piers beside the doors
      for (const [x, z, ry] of [[lx1 - .07, -1.05, -PI / 2]]) put(words([['AMATEUR', .2, 60, '#e9cf7a', 900], ['NIGHT', .36, 76, '#e9cf7a', 900], ['WEDNESDAY', .62, 42, '#f3ead6'], ['7:30 PM', .76, 46, '#f3ead6']], { bg: '#6a1418', w: 300, h: 420 }), 1.1, 1.55, x, 1.85, z, ry);
      A.box('#2a2622', sx, F - .55, .18, sw, 1.1, .3, tr); put(words([['RECORDS', .5, 120, '#f2e3bd', 900]], { bg: '#3a1220', w: 768, h: 168 }), sw - .3, .74, sx, F - .55, .35, 0, 0, '#c9c9c9');
      A.box('#2a2622', sx, .4, .16, sw, .5, .26, tr); put(inside('shop'), sw - .24, 2.6, sx, 1.95, .14, 0, 0, '#d8d0c4'); for (let i = 0; i <= 4; i++) A.box('#24262a', lx1 + .14 + i * (sw - .28) / 4, 1.95, .2, .07, 2.7, .09, M.metal); A.box('#24262a', sx, 3.28, .2, sw, .08, .1, M.metal);
      // the marquee: a steel box hung over the walk, its underside set with bulbs
      A.box('#1a1714', mx, 5.75, 1.75, mw, 2.06, 3.3, M.matte); for (const y of [4.76, 6.78]) { A.box('#b5a06c', mx, y, 1.78, mw + .1, .1, 3.42, M.metal); A.box('#7c1519', mx, y + (y < 5 ? .11 : -.11), 1.78, mw + .06, .11, 3.38, M.paint); }
      put(tex(cv(512, 208, g => { g.fillStyle = '#6b5230'; g.fillRect(0, 0, 512, 208); for (let i = 0; i < 20; i++) for (let j = 0; j < 8; j++) { const x = 13 + i * 25.6, y = 13 + j * 26, q = g.createRadialGradient(x, y, 1, x, y, 13); q.addColorStop(0, '#fffbe6'); q.addColorStop(.3, '#ffdf96'); q.addColorStop(1, 'rgba(190,130,56,.35)'); g.fillStyle = q; g.fillRect(x - 13, y - 13, 26, 26); } })), mw - .1, 3.24, mx, 4.7, 1.77, 0, PI / 2);
      for (let i = 0; i < 26; i++) for (const y of [4.76, 6.78]) A.ball(i % 2 ? '#ffe9b4' : '#ffc569', mx - mw / 2 + .15 + i * (mw - .3) / 25, y, 3.5, .048, .048, .048, M.lit);
      for (const s of [-1, 1]) for (let i = 0; i < 10; i++) for (const y of [4.76, 6.78]) A.ball(i % 2 ? '#ffe9b4' : '#ffc569', mx + s * (mw / 2 + .05), y, .3 + i * .33, .048, .048, .048, M.lit);
      for (const s of [-1, 1]) A.rod('#24211d', [mx + s * (mw / 2 - .4), 6.8, 3.2], [mx + s * (mw / 2 - .8), 11.6, .5], .03);
      const rails = [.42, .73]; put(words([['APOLLO', .23, 88, '#b8121f', 900], ['AMATEUR NIGHT  •  WEDNESDAYS', .57, 56, '#17140f'], ['TICKETS AT BOX OFFICE', .86, 36, '#2b261d']], { tubes: rails }), mw - .16, 1.7, mx, 5.77, 3.42, 0, 0, '#e2ded2');
      const end = words([['APOLLO', .5, 120, '#b8121f', 900]], { w: 512, h: 256, tubes: [.76] }); for (const s of [-1, 1]) put(end, 3.1, 1.7, mx + s * (mw / 2 + .015), 5.77, 1.77, s * PI / 2, 0, '#e2ded2');
      // the blade: yellow faces lettered in red, a red steel edge with a line of neon, from the marquee to the parapet
      const vx = -w / 2 + 2.6; A.box('#6d1216', vx, 11.2, 1.35, .42, 8.3, 2.16, M.paint); A.box('#54100f', vx, 15.5, 1.35, .5, .3, 2.3, M.paint); A.box('#54100f', vx, 6.95, 1.35, .5, .24, 2.3, M.paint);
      for (const s of [-1, 1]) A.box('#ff4a36', vx + s * .13, 11.2, 2.45, .035, 8.1, .035, M.lit); for (let i = 0; i < 24; i++) A.ball('#ffdf9c', vx, 7.3 + i * .34, 2.46, .045, .045, .045, M.lit);
      const blade = tex(cv(256, 1024, g => { g.fillStyle = '#d9a628'; g.fillRect(0, 0, 256, 1024); g.strokeStyle = '#8c1318'; g.lineWidth = 16; g.strokeRect(9, 9, 238, 1006); g.strokeStyle = '#ffe3a0'; g.lineWidth = 3; g.strokeRect(24, 24, 208, 976); g.textAlign = 'center'; g.textBaseline = 'middle'; 'APOLLO'.split('').forEach((c, i) => { g.font = '900 168px Arial, sans-serif'; g.fillStyle = '#b5121e'; g.fillText(c, 128, 104 + i * 164); g.strokeStyle = '#ff9d7c'; g.lineWidth = 3; g.strokeText(c, 128, 104 + i * 164); }); }));
      for (const s of [-1, 1]) put(blade, 2.0, 7.9, vx + s * .222, 11.2, 1.35, s * PI / 2, 0, '#d8d2c6');
    });
    A.finish('Apollo Theater');
    const G = new T.Group(); G.position.set(p0[0], 0, p0[1]); G.rotation.y = south; G.name = 'Apollo signs'; S.add(G);
    for (const [map, pw, ph, x, y, z, ry, rx, col] of planes) { const m = new T.Mesh(new T.PlaneGeometry(pw, ph), K.mat.basic({ map, color: col })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.userData.noContact = true; G.add(m); }
    return { at: p0, mid: (e0 + e1) / 2, marquee: at2(e0 + .3 + mw / 2, u - 1.8), doors: at2(e0 + .3 + mw / 2, u + 1) };
  }

  // ---------------------------------------------------------------- Hotel Theresa (1913), thirteen storeys of white terracotta at Seventh Avenue
  function theresa(S, { ring: P, h, toEU, at2, workshop, sign }) {
    const q = P.map(p => toEU(p[0], p[1])), e0 = min(...q.map(a => a[0])), e1 = max(...q.map(a => a[0])), u0 = min(...q.map(a => a[1])), u1 = max(...q.map(a => a[1])), w = e1 - e0, d = u1 - u0, c = at2((e0 + e1) / 2, (u0 + u1) / 2), G = new T.Group(); G.name = 'Hotel Theresa';
    const m = new T.Mesh(K.facades.box(w, h, d, 'prewar'), [K.facades.material('prewar', 1913, { height: h, tint: '#d8d3c6', lit: 1.5 }), K.surface('concrete', { color: '#4a4846' })]); m.castShadow = m.receiveShadow = true; G.add(m); G.position.set(c[0], 0, c[1]); G.rotation.y = K.GRID; S.add(G);
    const A = workshop(S, true), tr = K.surface('stone'), white = '#d6d0c1', pale = '#c2bbab';
    A.at(c[0], 0, c[1], K.GRID, () => {   // local +x east, +z downtown: the short front is at -z, on 125th Street
      const belt = (y, t, o, col) => { A.box(col, 0, y, -d / 2 - o / 2, w + 2 * o, t, o, tr); A.box(col, w / 2 + o / 2, y, 0, o, t, d, tr); A.box(col, -w / 2 - o / 2, y, 0, o, t, d, tr); };
      belt(8.6, .5, .4, pale); belt(9.2, .2, .6, white); belt(h * .75, .45, .4, pale); belt(h - .5, .9, .9, white); belt(h - 1.35, .4, .55, pale); belt(h + .55, 1.1, .1, white);
      const pier = (x, z, a, b) => A.box(white, x, (a + b) / 2, z, .55, b - a, .55, tr); for (let i = 0; i <= 5; i++) pier(-w / 2 + .3 + i * (w - .6) / 5, -d / 2 - .1, 9.3, h - 1); for (let i = 0; i <= 14; i++) pier(w / 2 + .1, -d / 2 + .3 + i * (d - .6) / 14, 9.3, h - 1);
      // the pointed gables along the roof
      for (const [x, z, ry] of [[-w / 4, -d / 2 - .2, 0], [w / 4, -d / 2 - .2, 0], ...[-.38, -.13, .13, .38].map(k => [w / 2 + .2, k * d, PI / 2])]) A.at(x, h, z, ry, () => { A.box(white, 0, 1.7, 0, 5.2, 2.4, .5, tr); for (const s of [-1, 1]) A.box(white, s * 1.25, 3.05, 0, 3.4, .5, .5, tr, 0, 0, -s * .72); A.box(pale, 0, 2.7, -.05, 2.2, 1.3, .5, tr); A.box('#1b1d20', 0, 1.9, -.28, 1.3, 1.5, .05, A.M.glass); });
    });
    A.finish('Hotel Theresa trim');
    const f = at2((e0 + e1) / 2, u1 + .75), s = new T.Mesh(new T.PlaneGeometry(min(15, w * .8), 2.1), K.mat.basic({ map: words([['HOTEL THERESA', .5, 124, '#f0e8d2', 900]], { bg: '#241f1c', w: 1024, h: 144 }), color: '#cfc8ba' })); s.position.set(f[0], h - 5.6, f[1]); s.rotation.y = K.GRID + PI; S.add(s);
    return f;
  }

  // ---------------------------------------------------------------- the Black Hawk: a hull in rings, stub tail, four blades, the light under its nose
  function hawk() {
    const g = new T.Group(), k = K.kit(), SH = K.kit.shape, body = K.mat({ color: '#30362b', roughness: .62, metalness: .15 }), dark = K.surface('iron'), glass = K.surface('glass'); g.name = 'Black Hawk';
    // [x, middle height, half height, half width]; a squared ellipse, flat below
    const H = [[4.75, -.75, .05, .05], [4.6, -.7, .34, .42], [4.1, -.5, .62, .78], [3.3, -.2, .95, 1.05], [2.4, 0, 1.15, 1.18], [1, .05, 1.2, 1.2], [-1.2, .05, 1.2, 1.2], [-2.3, .15, 1.08, 1.1], [-3.4, .4, .78, .8], [-4.6, .62, .5, .48], [-7.4, .8, .32, .28], [-9.4, .95, .24, .18], [-9.9, 1.0, .1, .08]], N = 18, F = new Faces(), W = new Faces(), pt = (r, a) => { const c = cos(a), s = sin(a), e = .62; return [r[0], r[1] + Math.sign(s) * Math.abs(s) ** e * r[2], Math.sign(c) * Math.abs(c) ** e * r[3]]; };
    for (let i = 0; i + 1 < H.length; i++) for (let j = 0; j < N; j++) { const a = j / N * TAU, b = (j + 1) / N * TAU, A = pt(H[i], a), B = pt(H[i], b), D = pt(H[i + 1], a), E = pt(H[i + 1], b), m = (a + b) / 2, x = (H[i][0] + H[i + 1][0]) / 2, up = sin(m), pane = x > 2.2 && x < 4.5 && up > .18 && up < .97 || x < 1 && x > -2 && up > .1 && up < .75, L = pane ? W : F; L.tri(A, D, E, pane ? '#0d1114' : '#ffffff'); L.tri(A, E, B, pane ? '#0d1114' : '#ffffff'); }
    body.vertexColors = true; const hull = F.mesh(body, 'Hull'); hull.material.side = T.DoubleSide; const win = W.mesh(K.mat({ vertexColors: true, roughness: .08, metalness: .5, side: T.DoubleSide }), 'Glass'); g.add(hull, win);
    const green = '#30362b', plain = K.surface('matte');
    for (const s of [-1, 1]) { k.put(SH.ball(12, 8), plain, green, -.5, 1.45, s * .62, 1.9, .42, .42); k.put(SH.drum(10), dark, '#17181a', -2.35, 1.4, s * .7, .3, .5, .3, 0, 0, PI / 2); k.rod(SH.drum(8), plain, green, [2.2, -.9, s * .9], [2.5, -1.75, s * 1.35], .08); k.put(SH.drum(12), K.surface('rubber'), '#141414', 2.5, -1.85, s * 1.4, .36, .24, .36, PI / 2, 0, 0); k.put(SH.cube, plain, green, .6, -.35, s * 1.24, 1.5, 1.5, .05); }
    k.put(SH.cube, plain, green, -.6, 1.75, 0, 2.6, .5, .8); k.put(SH.drum(10), dark, '#1b1c1e', -.2, 2.3, 0, .16, .9, .16); k.put(SH.cube, plain, green, -9.8, 2.1, 0, 1.1, 2.6, .16, 0, 0, .42); k.put(SH.cube, plain, green, -9.6, 1.0, 0, .95, .09, 4.3); k.rod(SH.drum(6), plain, green, [-8.6, .7, 0], [-8.9, -.7, 0], .06);
    k.put(SH.ball(10, 8), dark, '#17181a', 3.5, -1.3, 0, .26, .26, .26); k.put(SH.ball(10, 8), K.mat.basic({ color: '#fff' }), '#fff6dd', 3.56, -1.42, 0, .19, .19, .19); k.put(SH.ball(8, 6), K.mat.basic({ color: '#fff' }), '#ff3a22', -10.2, 3.3, 0, .09, .09, .09); k.finish(g, true);
    const rot = new T.Group(), r = K.kit(); rot.position.set(-.2, 2.78, 0); r.put(SH.drum(10), dark, '#1b1c1e', 0, 0, 0, .34, .2, .34); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .3; r.put(SH.cube, dark, '#1d1f1f', cos(a) * 4.3, .02, -sin(a) * 4.3, 7.6, .06, .5, 0, a, 0); } r.finish(rot, false); g.add(rot);
    const tail = new T.Group(), q = K.kit(); tail.position.set(-10.25, 2.95, .32); for (let i = 0; i < 2; i++) q.put(SH.cube, dark, '#1d1f1f', 0, 0, 0, .22, 3.2, .05, 0, 0, i * PI / 2 + .4); q.finish(tail, false); g.add(tail);
    const blur = new T.Mesh(new T.RingGeometry(1, 8.1, 48), K.mat.basic({ color: '#23272a', transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide })); blur.rotation.x = -PI / 2; blur.position.set(-.2, 2.83, 0); g.add(blur);
    g.traverse(o => { o.userData.noContact = true; }); g.userData.lamp = V(3.56, -1.5, 0); g.userData.spin = t => { rot.rotation.y = t * 22; tail.rotation.z = t * 30; }; return g;
  }

  // ---------------------------------------------------------------- a Humvee: slab sides, a wide sloping bonnet, a slanted back, a gun ring on the roof
  const profile = (name, P, W0, W1 = W0) => K.kit.shape.own(name, () => {   // a side view [[z, y], ...] drawn across the width, narrower where it is higher (W0 at the lowest point, W1 at the highest)
    const F = new Faces(), y0 = min(...P.map(p => p[1])), y1 = max(...P.map(p => p[1])), hw = y => lerp(W0, W1, (y - y0) / (y1 - y0)) / 2, L = P.map(([z, y]) => [-hw(y), y, z]), R = P.map(([z, y]) => [hw(y), y, z]);
    F.fan(L, '#fff'); F.fan([...R].reverse(), '#fff'); for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; F.tri(L[i], R[i], R[j], '#fff'); F.tri(L[i], R[j], L[j], '#fff'); } const g = F.mesh(null, '').geometry; g.deleteAttribute('color');
    const v = V().fromBufferAttribute(g.attributes.normal, 0); if (v.x > 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let e = 0; e < 3; e++) { const t = p[i + 3 + e]; p[i + 3 + e] = p[i + 6 + e]; p[i + 6 + e] = t; } g.computeVertexNormals(); } return g;
  });
  function humvees(S, list) {
    const M = { matte: K.surface('matte'), metal: K.surface('metal'), glass: K.surface('glass'), rubber: K.surface('rubber'), lit: K.mat.basic({ color: '#fff' }) }, green = '#5a6046', dark = '#23251f', SH = K.kit.shape;
    const k = K.kit({ ...K.kit.baked, to: S, cast: (m, s) => s && m !== M.lit, receive: m => m !== M.lit, each: m => { m.name = 'Humvees'; } }), put = k.put, W = { box: (c, x, y, z, w, h, d, m = M.matte, rx, ry, rz) => put(SH.cube, m, c, x, y, z, w, h, d, rx, ry, rz), cyl: (c, x, y, z, r, h, m) => put(SH.drum(14), m, c, x, y, z, r, h, r), whl: (c, x, y, z, r, w, m = M.rubber) => put(SH.drum(16), m, c, x, y, z, r, w, r, 0, 0, PI / 2), rod: (c, a, b, r) => k.rod(SH.drum(8), M.metal, c, a, b, r) };
    for (const [x, y, z, ry] of list) k.at(x, y, z, ry, () => {
      put(profile('harlem-hmv-body', [[2.3, .62], [2.36, 1.02], [2.2, 1.2], [.85, 1.38], [-2.2, 1.38], [-2.32, 1.2], [-2.3, .62]], 2.16, 2.0), M.matte, green, 0, 0, 0, 1, 1, 1);
      put(profile('harlem-hmv-cab', [[.98, 1.36], [.55, 1.86], [-1.15, 1.88], [-2.2, 1.36]], 2.0, 1.72), M.matte, green, 0, 0, 0, 1, 1, 1);
      for (const s of [-1, 1]) { for (const q of [1.62, -1.62]) { W.whl('#191a19', s * .93, .47, q, .47, .34); W.whl('#4b4f3c', s * 1.075, .47, q, .24, .06, M.matte); W.box(dark, s * .98, 1.0, q, .3, .14, 1.16); }
        for (const q of [.22, -.72]) W.box('#14181a', s * .935, 1.63, q, .03, .34, .74, M.glass, 0, 0, s * .28); W.box(dark, s * 1.045, 1.1, -.24, .03, .62, .03); W.box('#ffe6b4', s * .78, 1.0, 2.36, .2, .15, .05, M.lit); W.box('#14181a', s * .46, 1.62, .78, .8, .42, .03, M.glass, -.72); W.box(green, s * 1.14, 1.5, .78, .07, .26, .2); W.box('#7a1310', s * .84, 1.0, -2.33, .14, .1, .04); }
      W.box(dark, 0, .98, 2.35, 1.02, .34, .05); for (let i = 0; i < 7; i++) W.box(green, -.42 + i * .14, .98, 2.38, .045, .32, .04); W.box(dark, 0, .66, 2.44, 1.9, .16, .16); W.box(dark, 0, .66, -2.38, 1.9, .14, .14); for (const s of [-1, 1]) W.rod(dark, [s * .5, .7, 2.5], [s * .5, 1.24, 2.46], .035);
      W.cyl(dark, 0, 1.92, -.45, .52, .1, M.matte); W.box(green, 0, 2.16, -.02, .84, .42, .06); W.rod(dark, [0, 2.12, -.5], [0, 2.2, 1.0], .045); W.box(dark, 0, 2.13, -.45, .16, .2, .56); W.box('#4b4f3c', .28, 2.05, -.3, .18, .24, .34); W.rod('#1b1c1b', [-.9, 1.3, -2.1], [-.98, 3.5, -2.35], .012);
    });
    return k.finish(S, true);
  }

  // ---------------------------------------------------------------- a soldier's kit, hung on the figure's own head, trunk and hand
  function soldier(f, std) {
    const r = f.rig, add = (p, g, c, x, y, z, rx = 0, ry = 0, rz = 0, w = 1, h = 1, d = 1) => { const m = new T.Mesh(g, std(c)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(w, h, d); p.add(m); }, box = new T.BoxGeometry(1, 1, 1);
    add(r.head, new T.SphereGeometry(.142, 12, 7, 0, TAU, 0, PI * .56), '#5d6148', 0, .085, -.008, 0, 0, 0, 1, 1.02, 1.12); add(r.head, new T.CylinderGeometry(.148, .158, .03, 12), '#565a42', 0, .075, -.006, .06, 0, 0, 1, 1, 1.13);
    add(r.trunk, box, '#4f543e', 0, .33, .02, .02, 0, 0, .39, .4, .31); for (let i = -1; i <= 1; i++) add(r.trunk, box, '#454a36', i * .115, .22, .19, 0, 0, 0, .095, .15, .06); add(r.trunk, box, '#474c38', 0, .36, -.215, 0, 0, 0, .3, .38, .16);
    const h = r.hands[1], iron = '#1a1b1c'; add(h, box, iron, 0, .01, .1, 0, 0, 0, .05, .075, .42); add(h, box, iron, 0, .02, .48, 0, 0, 0, .02, .02, .4); add(h, box, iron, 0, -.015, -.24, .08, 0, 0, .045, .1, .28); add(h, box, iron, 0, -.1, .13, -.25, 0, 0, .035, .19, .06); add(h, box, iron, 0, .075, .08, 0, 0, 0, .02, .05, .17);
  }
  // Woodland patches over the greens of a baked figure: the corners of each face take one of four colours by where they are.
  function camo(g) {
    const P = g.attributes.position, A = g.attributes.color, c = C('#000'), cols = ['#6a7150', '#5c523c', '#827f61', '#3d4033'].map(q => C(q)), n = (x, y, z) => sin(x * 17 + sin(y * 11)) * sin(y * 13 + sin(z * 9 + x * 5)) + .5 * sin(z * 19 + y * 7);
    for (let i = 0; i < P.count; i += 3) { c.setRGB(A.getX(i), A.getY(i), A.getZ(i)); const l = max(c.r, c.g, c.b); if (!(c.g >= c.b * 1.05 && c.g > c.r * .92 && l > .008 && l < .4)) continue; const v = n(P.getX(i), P.getY(i), P.getZ(i)), q = cols[v > .45 ? 1 : v < -.55 ? 3 : v > .1 ? 0 : 2]; for (let j = 0; j < 3; j++) A.setXYZ(i + j, q.r, q.g, q.b); }
    return g;
  }

  // The pools of warm light under street lamps, as the city's own lamps have them (city/city-detail.js).
  function pools(parent, list, y = .075) {
    const m = K.mat.basic({ color: '#ffb469', map: K.glowTex, transparent: true, opacity: .34, depthWrite: false, blending: T.AdditiveBlending }), g = new T.PlaneGeometry(1, 1).rotateX(-PI / 2), im = new T.InstancedMesh(g, m, list.length), q = new T.Matrix4();
    list.forEach(([x, z, w, d, ry = 0], i) => im.setMatrixAt(i, q.makeRotationY(ry).scale(V(w, 1, d)).setPosition(x, y, z))); im.name = 'Lamplight'; im.renderOrder = -5; im.userData.noContact = true; parent.add(im); return im;
  }

  return { road, wet, crater, fires, sheet, beam, apollo, theresa, hawk, humvees, soldier, camo, pools, Faces, TAR, BED };
})();
