// 616 — Breakout at Cinder Pass: a prisoner walks out of a desert cave in a machine she built there, and burns the camp's stores.
//
// An original scene: the valley, the camp, the prisoner and her machine belong to no film. Nothing here is surveyed.
// The machine is the Kiln: a boiler for a body, its firebox showing through a grate at the belly, a diver's helm with
// three portholes set to one side, two chimneys, a digger's yellow shoulder gears, a three-fingered clamp for a left hand
// and a burner lance for a right.
//
// +z is out of the cave and down the valley (south), +x is east. The mouth of the cave is at the origin, 8.6 m wide.
// Everything in the air is a function of the scene's clock (puffs, chunks, sparks), so the still and ?still=0 agree.
// Other cameras: ?view=workshop | kiln | camp | out | phone (VIEWS, below).
(() => {
  const T = THREE, PI = Math.PI, TAU = PI * 2, C = c => new T.Color(c), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const { rng, std, cv, tex } = K, held = {}, once = (k, f) => held[k] ??= f();

  // ------------------------------------------------------------------ noise
  const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 58); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function noise(x, y = 0, z = 0) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), q = (a, b, c) => hash(i + a, j + b, k + c);
    return lerp(lerp(lerp(q(0, 0, 0), q(1, 0, 0), u), lerp(q(0, 1, 0), q(1, 1, 0), u), v), lerp(lerp(q(0, 0, 1), q(1, 0, 1), u), lerp(q(0, 1, 1), q(1, 1, 1), u), v), w);
  }
  const fbm = (x, y, z, n = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); t += a; a *= .5; x = x * 2.03 + 11.3; y = y * 2.03 + 4.7; z = z * 2.03 + 7.9; } return s / t; };
  const ridge = (x, y, z, n = 5) => { let s = 0, a = .5, t = 0, p = 1; for (let i = 0; i < n; i++) { const v = 1 - Math.abs(noise(x, y, z) * 2 - 1), q = v * v; s += a * q * p; t += a; p = clamp(q * 1.6, .25, 1); a *= .5; x = x * 2.1 + 5.2; y = y * 2.1 + 1.3; z = z * 2.1 + 9.1; } return s / t; };

  // ------------------------------------------------------------------ the land
  const MW = 4.3, MH = 5;                    // the mouth: half its width, its height
  const EDGE = 100, BACK = 66;               // the cliff is a mesh of its own this far to each side and this far back
  function H(x, z) {
    const r = Math.hypot(x, z), side = Math.abs(x - 90 * Math.sin(z / 420) * sm(60, 400, z)), far = sm(500, 1700, z);
    const m = Math.max(sm(62, 330, side), z < 0 ? sm(-1, 46, -z) * .8 + sm(46, 260, -z) * .2 : 0, far);
    const flat = sm(34, 80, r) * (fbm(x * .02, 3, z * .02, 3) - .5) * 3.4 * (1 - m);
    if (m <= 0) return flat;
    const big = lerp(ridge(x / 430 + 3.1, 0, z / 430 + 8.4, 4), ridge(x / 1500 + 3.1, 0, z / 1500 + 8.4, 4), sm(250, 900, r)), fine = ridge(x / 88, 2, z / 88, 3) * (1 - .8 * sm(300, 1500, r)), k = 52 + 260 * sm(120, 1500, r) + 460 * sm(1200, 4200, r);
    return flat + m * (12 + k * big * big * 1.5 + fine * 15 * Math.min(1, m * 2));
  }
  const SAND = C('#a98f69'), DUST = C('#c0a67e'), ROCK = C('#87705a'), RUST = C('#74594a'), PALE = C('#c2ae90'), DARK = C('#4d3a2d');
  const grain = () => once('grain', () => { const n = 512, H0 = new Float32Array(n * n), w = (a, m) => (a % m + m) % m; for (let o = 0, f = 8, a = 1; o < 5; o++, f *= 2, a *= .56) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, v = y / n * f, i = Math.floor(u), j = Math.floor(v), s = t => t * t * (3 - 2 * t), p = s(u - i), q = s(v - j), h = (c, d) => hash(w(i + c, f), w(j + d, f), o); H0[y * n + x] += a * (o ? 1 : .35) * lerp(lerp(h(0, 0), h(1, 0), p), lerp(h(0, 1), h(1, 1), p), q); }
    const map = cv(n, n, g => { const d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = clamp(214 + (H0[i] - .75) * 92, 150, 255); d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); });
    return { map: K.shared(tex(map)), bump: K.shared(tex(map, false)) }; });
  const rockMat = (o = {}) => std('#ffffff', .97, 0, { vertexColors: true, map: grain().map, bumpMap: grain().bump, bumpScale: .12, side: T.DoubleSide, ...o });
  function sheet(P, UV, COL, I) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new T.Float32BufferAttribute(COL, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }

  // Each face takes the grain along the axis it looks down most, so no slope stretches it.
  function faced(g, k = 4) { g = g.toNonIndexed(); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const f = i - i % 3, a = Math.abs(n.getX(f)), b = Math.abs(n.getY(f)), c = Math.abs(n.getZ(f)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); if (b >= a && b >= c) u.setXY(i, X / k, Z / k); else if (a > c) u.setXY(i, Z / k, Y / k); else u.setXY(i, X / k, Y / k); } return g; }

  // The valley: rings round the mouth, close together near it.
  function land(S, lite) {
    const A = lite ? 180 : 300, rs = [0]; for (let r = .7; r < 6200; r *= 1.0, r += Math.max(.75, r * (lite ? .06 : .042))) rs.push(r);
    const P = [], U = [], L = [], I = [], c = C(0);
    for (const r of rs) for (let i = 0; i <= A; i++) {
      const a = i / A * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r, y = H(x, z); P.push(x, y, z); U.push(x / 8.3 + z / 31, z / 8.3 - x / 31);
      const e = 2 + r * .02, s = Math.hypot(H(x + e, z) - y, H(x, z + e) - y) / e, n = fbm(x * .05, 1, z * .05, 3), band = noise(y * .11, x * .004, 3);
      c.copy(SAND).lerp(DUST, n).lerp(band > .5 ? ROCK : RUST, sm(.18, .7, s) * .85).lerp(PALE, sm(.55, .8, band) * sm(.3, .9, s) * .5);
      const trod = sm(46, 8, r) * .16; c.multiplyScalar(.94 - trod + (n - .5) * .22); L.push(c.r, c.g, c.b);
    }
    const under = i => { const x = P[i * 3], z = P[i * 3 + 2]; return Math.abs(x) < EDGE - 5 && z < -.6 && z > 5 - BACK; }, w = A + 1;
    for (let j = 0; j + 1 < rs.length; j++) for (let i = 0; i < A; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; if (under(a) && under(b) && under(d) && under(e)) continue; if (j) I.push(a, d, b); I.push(b, d, e); }
    const m = new T.Mesh(sheet(P, U, L, I), rockMat({ bumpScale: .035, side: T.FrontSide })); m.name = 'Valley'; m.receiveShadow = true; m.castShadow = false; S.add(m);
  }

  // The cliff: beds of rock stepped back one over the other, broken by gullies, with the mouth cut out of it.
  const inMouth = (x, y, k = 1) => { const u = Math.abs(x) / (MW * k), v = y / (MH * k); return v < 0 ? u < 1 : u ** 2.6 + v ** 2.6 < 1; };
  function cliffAt(x, s) {
    const top = 9.5 + 9 * fbm(x * .05 + 4, 2, 0, 3) + 9 * sm(9, 34, Math.abs(x + 4)) * fbm(x * .03, 8, 1, 2), up = Math.min(1, s / .68), over = clamp((s - .68) / .32, 0, 1);
    let y = lerp(-1.2, top, up ** 1.12), d = 6 * up ** 1.7;
    if (over > 0) { d = lerp(6, BACK, over ** 1.15); y = lerp(top, H(x, -BACK) + 1, sm(0, 1, over)) + (fbm(x * .06, 7, d * .06, 4) - .35) * 11 * Math.sin(over * PI); }
    const bed = y * .42 + fbm(x * .035, 5, 1, 2) * 3.4, step = (Math.floor(bed) + sm(.55, .95, bed - Math.floor(bed)) - bed) * 1.5;
    const gully = ridge(x * .052 + 2, y * .012, 4, 4), near = sm(1.02, 1.9, Math.hypot(x / MW, Math.max(0, y) / MH));
    let push = (gully - .38) * 7.5 + (fbm(x * .28, y * .3, 9, 4) - .5) * 2.7 + step;
    push *= up < 1 ? near * lerp(.4, 1, sm(0, .15, up)) : 1 - over;
    const e = sm(EDGE - 24, EDGE, Math.abs(x)); y = lerp(y, H(x, -d) - .6, e); return [x + (fbm(x * .3, y * .3, 2, 2) - .5) * 1.1 * near, y, -d + push * (1 - e)];
  }
  function cliff(S, lite) {
    const xs = []; for (let x = 0; x < EDGE; x += .42 + x * .021 * (lite ? 1.8 : 1)) xs.push(x); xs.push(EDGE); const X = [...xs.slice(1).map(v => -v).reverse(), ...xs], N = lite ? 70 : 118, P = [], U = [], L = [], I = [], w = X.length, c = C(0);
    for (let j = 0; j <= N; j++) for (const x of X) {
      const [a, y, z] = cliffAt(x, j / N); P.push(a, y, z); U.push(a / 4 + z * .1, y / 4 + z * .16);
      const band = noise(y * .5 + fbm(x * .03, 5, 1, 2) * 4, 1, 3), n = fbm(a * .16, y * .16, z * .16, 3); c.copy(ROCK).lerp(RUST, sm(.35, .75, band) * .8).lerp(PALE, sm(.62, .85, noise(y * .27 + 9, x * .01, 5)) * .75).lerp(SAND, sm(12, 40, -z) * .5);
      c.multiplyScalar(.78 + n * .5); if (Math.hypot(x, y - 4.4) < 7) c.lerp(C('#241a14'), sm(6.6, 3.8, Math.hypot(x * .9, y - 4.7)) * .75); L.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i + 1 < w; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; if ([a, b, d, e].some(q => inMouth(P[q * 3], P[q * 3 + 1]) && P[q * 3 + 2] > -6)) continue; I.push(a, b, d, b, e, d); }
    const m = new T.Mesh(faced(sheet(P, U, L, I)), rockMat()); m.name = 'Cliff'; m.castShadow = m.receiveShadow = true; S.add(m);
  }
  // The cave: a passage that opens into a room. Its colours carry the dark, since the sky's light knows no walls.
  const ROOM = 23, wide = d => lerp(MW * 1.03, 8.3, sm(2, 8, d)) * (1 - .82 * sm(ROOM - 6, ROOM, d)), high = d => lerp(MH * 1.03, 6, sm(2, 8, d)) * (1 - .55 * sm(ROOM - 6, ROOM, d)), gloom = d => lerp(1, .5, sm(-1, 7, d));
  function cave(S) {
    const P = [], U = [], L = [], I = [], A = 34, N = 46, c = C(0);
    for (let j = 0; j <= N; j++) { const d = lerp(-1.1, ROOM, j / N), flare = 1 + .16 * sm(.6, -1.1, d); for (let i = 0; i <= A; i++) { const a = i / A * PI, q = 2 / 2.6, ca = Math.cos(a), sa = Math.sin(a), k = flare * (1 + (fbm(ca * 2.4 + 9, sa * 2.4, d * .42, 4) - .5) * .42 * sm(-.8, 2.5, d)); const x = Math.sign(ca) * Math.abs(ca) ** q * wide(d) * k, y = sa ** q * high(d) * k - .12; P.push(x, y, -d); U.push(i / A * 5, d / 4); const n = fbm(x * .5, y * .5, d * .5, 3); c.copy(ROCK).lerp(RUST, n).multiplyScalar((.55 + n * .6) * gloom(d)); L.push(c.r, c.g, c.b); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i; I.push(a, a + 1, a + A + 1, a + 1, a + A + 2, a + A + 1); }
    const base = P.length / 3, F = 16; for (let j = 0; j <= N; j++) { const d = lerp(-1.4, ROOM, j / N); for (let i = 0; i <= F; i++) { const x = lerp(-1, 1, i / F) * (wide(d) + 1.2); P.push(x, .012 + (fbm(x * .7, 1, d * .7, 3) - .5) * .1 * sm(0, 2, d), -d); U.push(x / 4, d / 4); c.copy(SAND).lerp(ROCK, .5).multiplyScalar(.8 * gloom(d)); L.push(c.r, c.g, c.b); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < F; i++) { const a = base + j * (F + 1) + i; I.push(a, a + 1, a + F + 1, a + 1, a + F + 2, a + F + 1); }
    { const e = N * (A + 1), c0 = P.length / 3; P.push(0, .8, -ROOM - .3); U.push(0, 0); L.push(.03, .025, .02); for (let i = 0; i < A; i++) I.push(e + i, e + i + 1, c0); }   // the end wall
    const g = faced(sheet(P, U, L, I)), mat = rockMat({ envMapIntensity: .12 }); mat.userData.keepEnv = true; const m = new T.Mesh(g, mat); m.name = 'Cave'; m.receiveShadow = true; m.castShadow = false; m.userData.noContact = true; S.add(m);
  }
  function stones(S, lite) {
    const g = once('stone', () => { const q = new T.IcosahedronGeometry(1, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const v = V().fromBufferAttribute(p, i), k = .72 + noise(v.x * 1.7 + 9, v.y * 1.7 + 9, v.z * 1.7 + 9) * .55; p.setXYZ(i, v.x * k * 1.15, v.y * k * .72, v.z * k); } q.computeVertexNormals(); return K.shared(q); });
    const R = rng(41), L = []; const put = (x, z, s, y) => L.push([x, y ?? H(x, z), z, s]);
    for (let i = 0; i < 1500 * (lite ? .4 : 1); i++) { const a = R() * TAU, r = 7 + 110 * R() ** 1.5, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z < 1.5 || Math.hypot(x - KILN.x, z - KILN.z) < 2) continue; put(x, z, r < 32 ? .05 + R() ** 4 * .3 : .1 + R() ** 5 * 2.6); }
    for (let i = 0; i < 260; i++) { const x = (R() < .5 ? -1 : 1) * (MW + 2.4 + R() ** 1.4 * 70), s = .25 + R() ** 3 * 2.3; put(x, 1.2 + R() * 2.6, s, s * .1); }          // scree at the foot
    for (let i = 0; i < 34; i++) { const a = i / 33 * PI, x = Math.cos(a) * (MW + .5), y = Math.sin(a) * (MH + .35); if (i > 1 && i < 32) put(x + (R() - .5) * .4, .1 + R() * .35,   .26 + R() * .4, y); }  // the broken lip
    const m = new T.InstancedMesh(g, rockMat({ vertexColors: false }), L.length), M = new T.Matrix4(), Q = new T.Quaternion(), c = C(0); L.forEach(([x, y, z, s], i) => { m.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromEuler(new T.Euler(R() * .7, R() * 6, R() * .7)), V(s * (.8 + R() * .5), s * (.7 + R() * .5), s * (.8 + R() * .5)))); m.setColorAt(i, c.copy(ROCK).lerp(R() < .5 ? RUST : PALE, R() * .7).multiplyScalar(.85 + R() * .3)); });
    m.name = 'Stones'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.noContact = true; S.add(m);
  }

  // ------------------------------------------------------------------ a yard: shaped metal, merged one mesh a surface
  const MAT = { copper: () => std('#ffffff', .36, .82, { vertexColors: true }), iron: () => std('#ffffff', .52, .74, { vertexColors: true }), paint: () => std('#ffffff', .5, .22, { vertexColors: true }), cloth: () => std('#ffffff', .96, 0, { vertexColors: true, side: T.DoubleSide }),
    glow: () => new T.MeshStandardMaterial({ color: '#000', emissive: '#ff7a1e', emissiveIntensity: 5.5 }), amber: () => new T.MeshStandardMaterial({ color: '#000', emissive: '#ffb347', emissiveIntensity: 3 }), lamp: () => new T.MeshStandardMaterial({ color: '#000', emissive: '#ffdca0', emissiveIntensity: 5 }) };
  function yard() {
    const L = new Map(), st = [new T.Matrix4()], M = new T.Matrix4(), F = new T.Matrix4(), N3 = new T.Matrix3(), Q = new T.Quaternion(), E = new T.Euler(), v = V(), c = C(0); let dim = 1;
    const put = (sf, g, col, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { let l = L.get(sf); if (!l) L.set(sf, l = { p: [], n: [], c: [] }); const I = g.index, p = g.attributes.position, n = g.attributes.normal; F.multiplyMatrices(st[st.length - 1], M.compose(v.set(x, y, z).clone(), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), V(sx, sy, sz))); N3.getNormalMatrix(F); c.set(col || '#888');
      for (let i = 0, k = I ? I.count : p.count; i < k; i++) { const a = I ? I.getX(i) : i; v.fromBufferAttribute(p, a).applyMatrix4(F); l.p.push(v.x, v.y, v.z); const w = typeof dim === 'function' ? dim(v) : dim, wear = .8 + .34 * noise(v.x * 7 + 50, v.y * 7 + 50, v.z * 7 + 50); l.c.push(c.r * w * wear, c.g * w * wear, c.b * w * wear); v.fromBufferAttribute(n, a).applyMatrix3(N3).normalize(); l.n.push(v.x, v.y, v.z); } };
    const cyl = (r2, n) => once(`cyl${r2.toFixed(2)}/${n}`, () => new T.CylinderGeometry(r2, 1, 1, n)), BOX = once('box', () => new T.BoxGeometry()), BALL = n => once('ball' + n, () => new T.SphereGeometry(1, n, n * .6 | 0));
    const y = {
      put, shade(f) { dim = f; return y; },
      push(x = 0, h = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { st.push(st[st.length - 1].clone().multiply(new T.Matrix4().compose(V(x, h, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(s, s, s)))); return y; }, pop() { st.pop(); return y; },
      at: (x, h, z) => V(x, h, z).applyMatrix4(st[st.length - 1]),
      box: (sf, col, x, h, z, w, t, d, rx, ry, rz) => put(sf, BOX, col, x, h, z, w, t, d, rx, ry, rz), ball: (sf, col, x, h, z, r, ky = 1, n = 14) => put(sf, BALL(n), col, x, h, z, r, r * ky, r),
      rod(sf, col, a, b, r, r2 = r, n = 12) { const A = V(...a), D = V(...b).sub(A), l = D.length(); st.push(st[st.length - 1].clone().multiply(new T.Matrix4().compose(A.addScaledVector(D, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), D.normalize()), V(r, l, r)))); put(sf, cyl(r2 / r, n), col); st.pop(); },
      lathe: (sf, col, prof, n = 32, ...a) => put(sf, once('lathe' + prof + n, () => new T.LatheGeometry(prof.map(p => new T.Vector2(...p)), n)), col, ...a),
      ring: (sf, col, x, h, z, r, t, rx = 0, ry = 0, rz = 0, n = 28) => put(sf, once(`ring${(t / r).toFixed(3)}/${n}`, () => new T.TorusGeometry(1, t / r, 7, n)), col, x, h, z, r, r, r, rx, ry, rz),
      pipe: (sf, col, pts, r, n = 26) => put(sf, new T.TubeGeometry(K.curve(pts), n, r, 8), col),
      rivets(col, n, f, r = .017) { for (let i = 0; i < n; i++) put('iron', BALL(6), col, ...f(i / n), r, r, r); },
      gear(sf, col, r, t, teeth) { y.rod(sf, col, [0, 0, -t / 2], [0, 0, t / 2], r, r, 28); for (let i = 0; i < teeth; i++) { const a = i / teeth * TAU; put(sf, BOX, col, Math.cos(a) * r, Math.sin(a) * r, 0, r * .3, r * .24, t, 0, 0, a); } y.ring('iron', '#5b5f60', 0, 0, t / 2, r * .62, .025); y.rod('iron', '#3b3f41', [0, 0, -t * .7], [0, 0, t * .75], r * .3, r * .24, 12); },
      finish(S, name, o = {}) { const g = new T.Group(); g.name = name; for (const [sf, l] of L) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(l.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(l.n, 3)); q.setAttribute('color', new T.Float32BufferAttribute(l.c, 3)); const m = new T.Mesh(q, MAT[sf]()), lit = sf === 'glow' || sf === 'amber' || sf === 'lamp'; m.name = name + ' ' + sf; m.castShadow = !lit && o.cast !== false; m.receiveShadow = !lit; if (o.env != null && !lit) { m.material.envMapIntensity = o.env; m.material.userData.keepEnv = true; } g.add(m); } S.add(g); return g; },
    };
    return y;
  }

  // ------------------------------------------------------------------ the Kiln, 3 m tall, facing +z, mid-stride
  const KILN = { x: -1.7, z: 7.6, ry: -.12 };
  function kiln(S) {
    const Y = yard(), GREEN = '#4f8a7c', COPPER = '#b8703f', YEL = '#c8922c', IRON = '#5d6264', BLACK = '#26282a', RED = '#7d3a2c'; let muzzle, aim;
    Y.push(KILN.x, 0, KILN.z, 0, KILN.ry);
    // legs: short pistons under a wide boiler, on treaded feet
    for (const [s, up, fwd] of [[-1, 0, .42], [1, .1, -.36]]) {
      const hip = [s * .36, 1.18, 0], knee = [s * .47, .74 + up, fwd * .8 + .12], foot = [s * .47, .2 + up, fwd];
      Y.rod('iron', IRON, hip, knee, .17, .14, 16); Y.rod('copper', COPPER, [hip[0] + s * .13, hip[1], .1], [knee[0] + s * .1, knee[1], knee[2] + .06], .045); Y.push(...knee, 0, PI / 2); Y.gear('paint', YEL, .17, .24, 10); Y.pop();
      Y.rod('paint', GREEN, [knee[0], knee[1] - .02, knee[2]], [foot[0], foot[1] + .08, foot[2]], .15, .24, 18); for (const q of [.3, .75]) Y.ring('iron', BLACK, lerp(knee[0], foot[0], q), lerp(knee[1], foot[1] + .08, q), lerp(knee[2], foot[2], q), lerp(.16, .25, q), .022, PI / 2);
      Y.push(foot[0], up, foot[2] + .1, s > 0 ? .22 : 0); Y.box('iron', '#474c4e', 0, .13, 0, .46, .2, .74); Y.box('paint', YEL, 0, .25, -.05, .38, .08, .5); for (let i = 0; i < 7; i++) Y.box('iron', BLACK, 0, .025, -.33 + i * .11, .5, .06, .055); for (const t of [-.15, 0, .15]) { Y.box('iron', IRON, t, .12, .43, .12, .16, .2, .18); } Y.pop();
    }
    Y.rod('iron', BLACK, [-.42, 1.16, 0], [.42, 1.16, 0], .2, .2, 18);
    // the boiler
    Y.push(0, 1.12, 0, .07); const body = [[.02, 0], [.4, .02], [.62, .14], [.76, .38], [.8, .68], [.76, .98], [.62, 1.2], [.42, 1.33], [.02, 1.36]]; Y.lathe('paint', GREEN, body, 40, 0, 0, 0, 1, 1, .86);
    const rad = h => { for (let i = 1; i < body.length; i++) if (body[i][1] >= h) return lerp(body[i - 1][0], body[i][0], (h - body[i - 1][1]) / (body[i][1] - body[i - 1][1])); return 0; }, on = (a, h, k = 1) => [Math.sin(a) * rad(h) * k, h, Math.cos(a) * rad(h) * .86 * k];
    for (const h of [.2, .5, .86, 1.16]) { const r = rad(h) * 1.012; Y.put('copper', once('hoop', () => new T.CylinderGeometry(1, 1, 1, 40, 1, true)), COPPER, 0, h, 0, r, .085, r * .86); Y.rivets('#d8a06a', 38, u => on(u * TAU, h, 1.03)); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .35; if (Math.cos(a) > .82) continue; for (let q = 0; q < 6; q++) { const p = on(a, .3 + q * .14, 1.012); Y.put('iron', once('ball6', () => new T.SphereGeometry(1, 6, 4)), '#89908c', ...p, .015, .015, .015); } }
    for (const [a, h, w, t, col] of [[1, .68, .34, .26, RED], [-1.05, .7, .3, .24, YEL], [2.4, .6, .4, .3, IRON], [-.62, 1.02, .2, .12, IRON]]) { const p = on(a, h, 1.0); Y.box('paint', col, ...p, w, t, .05, 0, a); for (const q of [-1, 1]) for (const e of [-1, 1]) Y.ball('iron', '#a5a9a4', p[0] + Math.cos(a) * q * w * .42 + Math.sin(a) * .03, h + e * t * .4, p[2] - Math.sin(a) * q * w * .42 + Math.cos(a) * .03, .018, 1, 6); }
    // the firebox door in the belly: fire behind bars
    Y.push(0, .5, .69, -.05); Y.rod('glow', 0, [0, 0, -.06], [0, 0, -.005], .25, .25, 24); Y.ring('iron', BLACK, 0, 0, .01, .28, .055); for (let i = -3; i <= 3; i++) { const h = Math.sqrt(.26 ** 2 - (i * .072) ** 2); Y.rod('iron', BLACK, [i * .072, -h, .03], [i * .072, h, .03], .014, .014, 6); } Y.rod('iron', BLACK, [-.26, 0, .045], [.26, 0, .045], .018, .018, 6); Y.box('iron', IRON, .31, 0, .02, .09, .2, .07); Y.box('iron', IRON, -.32, .02, .03, .05, .1, .09); Y.rivets('#a5a9a4', 12, u => [Math.cos(u * TAU) * .28, Math.sin(u * TAU) * .28, .065], .016); Y.pop();
    // gauge and valve wheel
    { const p = on(.62, .98, 1.02); Y.push(...p, 0, .62); Y.rod('copper', COPPER, [0, 0, -.04], [0, 0, .05], .085, .085, 18); Y.rod('amber', 0, [0, 0, .048], [0, 0, .054], .062, .062, 18); Y.pop(); const q = on(-.95, .4, 1.05); Y.push(...q, 0, -.95); Y.rod('iron', IRON, [0, 0, -.05], [0, 0, .09], .02); Y.ring('paint', RED, 0, 0, .1, .1, .016); for (let i = 0; i < 3; i++) Y.box('paint', RED, 0, 0, .1, .19, .016, .014, 0, 0, i * PI / 3); Y.pop(); }
    // the helm, set to its left, with three portholes in a row
    Y.push(.12, 1.3, .06, .1, -.12); Y.ring('iron', BLACK, 0, .03, 0, .31, .05, PI / 2); Y.lathe('copper', COPPER, [[.31, 0], [.33, .1], [.33, .27], [.28, .41], [.17, .5], [.02, .53]], 30); Y.ring('iron', IRON, 0, .3, 0, .335, .02, PI / 2); Y.rivets('#e0b07a', 24, u => [Math.sin(u * TAU) * .345, .1, Math.cos(u * TAU) * .345], .014); Y.box('iron', IRON, 0, .47, -.02, .05, .12, .4);
    for (const a of [-.72, 0, .72]) { Y.push(Math.sin(a) * .3, .19, Math.cos(a) * .3, 0, a); Y.rod('iron', BLACK, [0, 0, -.03], [0, 0, .05], .1, .1, 18); Y.rod('amber', 0, [0, 0, .04], [0, 0, .058], .066, .066, 16); Y.ring('copper', '#d08a52', 0, 0, .06, .088, .018, 0, 0, 0, 20); Y.pop(); } Y.pop();
    // back: fuel drums, chimneys
    for (const s of [-1, 1]) { Y.rod('paint', RED, [s * .3, .34, -.86], [s * .3, 1.12, -.86], .23, .23, 20); Y.ball('paint', RED, s * .3, 1.12, -.86, .23, .5); for (const h of [.5, .94]) Y.ring('iron', BLACK, s * .3, h, -.86, .238, .018, PI / 2); Y.pipe('iron', '#3a3331', [[s * .42, .9, -.55], [s * .5, 1.25, -.66], [s * .5, 1.6, -.68], [s * .53, 2.02 + s * .14, -.7]], .085); Y.ring('copper', COPPER, s * .53, 2.03 + s * .14, -.7, .095, .022, PI / 2); }
    // shoulders: the slewing gears of a digger, striped
    for (const s of [-1, 1]) { Y.push(s * .82, .98, 0, 0, s * PI / 2, 0); Y.gear('paint', YEL, .33, .2, 14); for (let i = -1; i <= 1; i++) Y.box('paint', BLACK, i * .17, .02, .112, .055, .4 - Math.abs(i) * .1, .012, 0, 0, .5); Y.pop(); }
    // its left arm (+x): drum forearm, a clamp of three fingers held high, a cut chain hanging from it
    { const sh = [.95, .98, 0], el = [1.32, .8, .42], wr = [1.9, 1.08, .56]; Y.rod('iron', IRON, sh, el, .13, .12, 14); Y.rod('copper', COPPER, [sh[0], sh[1] + .16, .05], [el[0], el[1] + .2, el[2]], .04); Y.ball('paint', YEL, ...el, .18); Y.rod('paint', GREEN, el, wr, .17, .2, 20); for (const q of [.3, .62, .94]) { Y.push(...el.map((e, i) => lerp(e, wr[i], q))); const d = V(...wr).sub(V(...el)).normalize(); Y.ring('copper', COPPER, 0, 0, 0, .19 + q * .015, .022, -Math.asin(d.y), Math.atan2(d.x, d.z)); Y.pop(); }
      Y.push(...wr, -.72); Y.rod('iron', BLACK, [0, 0, 0], [0, 0, .14], .2, .2, 18); for (let i = 0; i < 3; i++) { Y.push(0, 0, .12, 0, 0, i * TAU / 3 + .5); Y.box('paint', YEL, 0, .2, .1, .13, .11, .26, -.75); Y.box('iron', IRON, 0, .29, .32, .11, .09, .3, .15); Y.box('iron', '#8d9290', 0, .2, .53, .08, .06, .22, .75); Y.rod('iron', BLACK, [-.09, .28, .2], [.09, .28, .2], .035, .035, 8); Y.pop(); } Y.pop();
      for (let i = 0; i < 9; i++) Y.ring('iron', '#777c7c', wr[0] + .05 + Math.sin(i) * .012, wr[1] - .26 - i * .078, wr[2] - .1, .042, .012, 0, i % 2 * PI / 2, 0, 10); }
    // its right arm (-x): the lance, in a cooling jacket, its hose looping to the drums
    { const sh = [-.95, .98, 0], el = [-1.28, .6, .3], wr = [-1.98, .52, .56]; Y.rod('iron', IRON, sh, el, .13, .12, 14); Y.ball('paint', YEL, ...el, .17); const d = V(...wr).sub(V(...el)).normalize(), p = q => el.map((e, i) => e + d.getComponent(i) * q); Y.rod('paint', GREEN, el, p(.42), .16, .15, 18); Y.rod('iron', IRON, p(.4), p(1.02), .075, .075, 14); for (let i = 0; i < 8; i++) { Y.rod('copper', COPPER, p(.46 + i * .062), p(.482 + i * .062), .125, .125, 18); } Y.rod('iron', BLACK, p(.98), p(1.2), .085, .15, 18); Y.rod('glow', 0, p(1.19), p(1.202), .125, .125, 16);
      Y.rod('copper', COPPER, [p(.5)[0], p(.5)[1] - .15, p(.5)[2]], [p(1.16)[0], p(1.16)[1] - .15, p(1.16)[2]], .022); Y.pipe('iron', '#1f1d1c', [[-.36, .5, -.8], [-.95, .2, -.72], [-1.42, .18, -.25], [-1.5, .42, .2], [...p(.36)]], .05, 34); muzzle = Y.at(...p(1.24)); aim = Y.at(...p(2.24)).sub(muzzle).normalize(); }
    const vents = [-1, 1].map(s => Y.at(s * .53, 2.1 + s * .14, -.7)), belly = Y.at(0, .5, .95); Y.pop(); Y.pop();
    const g = Y.finish(S, 'The Kiln'); return { g, muzzle, aim, vents, belly };
  }

  // ------------------------------------------------------------------ the workshop
  function workshop(S, k) {
    const Y = yard(), W = '#7a5a3a', IR = '#4a4f52'; Y.shade(v => gloom(-v.z) * 1.15);
    // forge: a brick hearth with a hood, coals and bellows
    Y.push(-4.7, 0, -11.2, 0, .5); for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { Y.box('cloth', ['#8a4a35', '#7b4030', '#955842'][(r + i) % 3], -.95 + i * .37 + r % 2 * .1, .08 + r * .15, .62, .34, .13, .22); if (i < 4) for (const s of [-1, 1]) Y.box('cloth', ['#7b4030', '#8a4a35'][(r + i) % 2], s * 1, .08 + r * .15, -.5 + i * .3, .24, .13, .27); } Y.box('iron', '#2a2624', 0, .82, 0, 1.9, .1, 1.2); const R = rng(5); for (let i = 0; i < 60; i++) Y.ball(R() < .62 ? 'glow' : 'iron', '#1c1917', (R() - .5) * 1.3, .92 + R() * .1, (R() - .5) * .8, .05 + R() * .06, .8, 6);
    Y.put('iron', once('hood', () => { const g = new T.CylinderGeometry(.24, 1.15, 1.1, 4, 1, true); g.rotateY(PI / 4); return g; }), '#7d766e', 0, 2.5, -.05); Y.rod('iron', '#3b3532', [0, 3, 0], [0, 5.6, -.4], .22, .22, 14); for (const s of [-1, 1]) Y.rod('iron', IR, [s * .8, .85, -.5], [s * .8, 2, -.5], .035); Y.pop();
    Y.push(-6.5, .7, -9.4, 0, 1.2); Y.put('cloth', once('bellows', () => { const g = new T.CylinderGeometry(.5, .42, .5, 20, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.round(p.getY(i) * 12) % 2) p.setXYZ(i, p.getX(i) * .85, p.getY(i), p.getZ(i) * .85); g.computeVertexNormals(); return g; }), '#5a3423'); Y.box('cloth', W, 0, .3, 0, .9, .07, 1.2); Y.box('cloth', W, 0, -.3, 0, .9, .07, 1.2); Y.rod('iron', IR, [0, -.2, .5], [0, 0, 1.4], .06); Y.pop();
    // anvil on a stump
    Y.push(-2.5, 0, -9.6, 0, .5); Y.rod('cloth', '#6a4c31', [0, 0, 0], [0, .55, 0], .3, .27, 14); Y.box('iron', '#5e6365', 0, .62, 0, .22, .12, .34); Y.box('iron', '#5e6365', 0, .73, 0, .13, .12, .2); Y.box('iron', '#7b8183', 0, .85, 0, .2, .13, .5); Y.rod('iron', '#7b8183', [0, .87, .24], [0, .89, .56], .085, .02); Y.box('glow', 0, .02, .93, .05, .05, .03, .4, 0, .4); Y.rod('cloth', W, [.1, .95, -.2], [.5, .96, -.32], .018); Y.box('iron', IR, .1, .96, -.2, .07, .07, .17, 0, .3); Y.pop();
    // the long bench down the east wall, its tools, a board of tools over it
    Y.push(5.3, 0, -10.5, 0, -PI / 2); for (const x of [-2.5, 0, 2.5]) for (const z of [-.35, .35]) Y.box('cloth', W, x, .42, z, .11, .84, .11); Y.box('cloth', '#86643f', 0, .88, 0, 5.6, .08, .95); Y.box('cloth', W, 0, .24, 0, 5.3, .05, .8); Y.box('cloth', '#6b5033', 0, 1.75, -.5, 5, 1.15, .05);
    for (let i = 0; i < 15; i++) { const x = -2.25 + i * .32, l = .26 + R() * .4, m = i % 5; Y.rod('iron', m === 1 ? '#8c5a2e' : '#8b9092', [x, 2.2, -.45], [x, 2.2 - l, -.45], .016); if (m === 0) Y.box('iron', '#8b9092', x, 2.2 - l, -.45, .14, .07, .06); else if (m === 1) Y.box('iron', '#8b9092', x, 2.2 - l, -.45, .05, .2, .03); else if (m === 2) Y.ring('iron', '#8b9092', x, 2.16 - l, -.45, .045, .015, 0, 0, 0, 10); else if (m === 3) Y.box('paint', '#a8752a', x, 2.14, -.45, .05, .16, .05); else Y.put('iron', once('blade', () => new T.CylinderGeometry(1, 1, 1, 20)), '#a7acad', x, 2.1 - l, -.45, .1, .012, .1, PI / 2); }
    Y.push(1.9, .92, .22); Y.box('paint', '#2f5a63', 0, .08, 0, .2, .16, .3); Y.box('iron', '#8b9092', 0, .2, .08, .22, .12, .07); Y.box('iron', '#8b9092', 0, .2, -.06, .22, .12, .07); Y.rod('iron', '#8b9092', [0, .16, .1], [0, .16, .4], .022); Y.rod('iron', '#8b9092', [-.13, .16, .38], [.13, .16, .38], .012); Y.pop();
    for (let i = 0; i < 16; i++) { const x = -2.5 + R() * 4, z = -.3 + R() * .6; if (i % 4 === 0) Y.box('paint', ['#8c3b2b', '#2f5a63', '#a8752a'][i % 3], x, 1, z, .26, .16, .18, 0, R()); else if (i % 4 === 1) Y.ring('copper', '#b8703f', x, .95, z, .09, .025, PI / 2); else if (i % 4 === 2) Y.rod('iron', '#8b9092', [x, .94, z], [x + .3, .94, z + .1], .02); else { Y.rod('iron', IR, [x, .92, z], [x, 1.12, z], .06); } } Y.pop();
    // rocket casings, opened for their parts, on trestles down the middle
    for (const [x, z, ry, open] of [[1.2, -13.6, .1, 1], [2.3, -15.4, .3, 0]]) { Y.push(x, 0, z, 0, ry + PI / 2); for (const q of [-.8, .8]) { for (const s of [-1, 1]) Y.rod('cloth', W, [s * .32, 0, q], [0, .85, q], .045, .045, 6); } const n = 24, col = '#77805f'; Y.rod('paint', col, [0, 1.06, -1.5], [0, 1.06, open ? .4 : 1.2], .22, .22, n); for (let i = 0; i < 4; i++) { Y.push(0, 1.06, -1.36, 0, 0, i * PI / 2 + PI / 4); Y.box('paint', '#59614a', 0, .32, 0, .02, .26, .34); Y.pop(); } Y.ring('paint', '#b8912f', 0, 1.06, .2, .224, .012); if (open) { Y.pipe('copper', '#b8703f', [[0, 1.06, .4], [.06, 1.1, .7], [-.05, 1, .95], [.04, 1.05, 1.2]], .025); Y.rod('iron', '#8b9092', [0, 1.06, .4], [0, 1.06, .85], .12, .12); Y.push(.55, .24, 1.2, 1.2); Y.lathe('paint', col, [[.22, 0], [.2, .25], [.12, .5], [.01, .66]], 24); Y.pop(); } else Y.push(0, 1.06, 1.2, PI / 2), Y.lathe('paint', '#8c3b2b', [[.22, 0], [.2, .25], [.12, .5], [.01, .66]], 24), Y.pop(); Y.pop(); }
    // where the Kiln hung: a gantry with its chains let go
    for (const s of [-1, 1]) { Y.rod('iron', '#8d8a72', [-.6 + s * 2.3, 0, -8], [-.6 + s * 2.1, 4.1, -8], .07); Y.rod('iron', '#8d8a72', [-.6 + s * 2.8, 0, -8.9], [-.6 + s * 2.1, 3.4, -8], .05); } Y.rod('iron', '#8d8a72', [-2.9, 4.1, -8], [1.7, 4.1, -8], .085); for (const [x, n] of [[-1.7, 15], [-.6, 9], [.5, 18]]) for (let i = 0; i < n; i++) Y.ring('iron', '#80868a', x + Math.sin(i * .3) * .03, 3.95 - i * .12, -8, .06, .016, 0, i % 2 * PI / 2, 0, 10);
    // gas bottles, drums, a cot, shelves at the back
    for (const [x, c] of [[-1.2, '#7d3a2c'], [-.8, '#2f5a63']]) { Y.rod('paint', c, [x, 0, -17], [x, 1.25, -17], .14, .14, 16); Y.ball('paint', c, x, 1.25, -17, .14, .8); Y.rod('copper', '#b8703f', [x, 1.32, -17], [x, 1.48, -17], .03); }
    for (const [x, z] of [[-6.4, -14.2], [-5.7, -15.1], [4.9, -15.4]]) { Y.rod('paint', '#51646a', [x, 0, z], [x, .9, z], .3, .3, 20); for (const h of [.02, .3, .6, .9]) Y.ring('paint', '#51646a', x, h, z, .305, .018, PI / 2, 0, 0, 20); }
    Y.box('cloth', '#75705c', -3.3, .45, -16.3, 1.9, .12, .8, 0, .2); Y.box('cloth', '#a39a80', -4, .56, -16.45, .45, .13, .6, 0, .2); for (const s of [-1, 1]) Y.rod('iron', IR, [-3.3 + s * .85, 0, -16.6], [-3.3 + s * .85, .45, -16.1], .025);
    // lamps on a sagging wire
    { const pts = []; for (let i = 0; i <= 8; i++) pts.push([-3 + i * .85, 4.5 - Math.sin(i / 8 * PI) * .35 - (i % 2) * .12, -4.5 - i * 1.25]); Y.pipe('iron', '#111111', pts, .012, 40); for (let i = 1; i < 8; i += 2) { const [x, y, z] = pts[i]; Y.ball('lamp', 0, x, y - .16, z, .065, 1.2); Y.rod('iron', '#222', [x, y - .1, z], [x, y, z], .03, .02, 8); } }
    // her plan for the machine, chalked on a sheet of iron
    { const t = K.shared(once('plan', () => tex(cv(512, 384, (g, w, h) => { g.fillStyle = '#23302f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9d3bd'; g.lineWidth = 3; g.lineCap = 'round'; const o = (x, y, r, a = 0, b = TAU) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); }, l = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }; g.beginPath(); g.ellipse(200, 190, 74, 88, 0, 0, TAU); g.stroke(); o(200, 205, 26); o(212, 92, 28, PI, 0); for (const x of [196, 212, 228]) o(x, 92, 7); o(126, 150, 28); o(274, 150, 28); l(126, 178, 92, 226, 30, 240); l(274, 178, 318, 200, 330, 140); l(330, 140, 318, 112); l(330, 140, 344, 110); l(330, 140, 330, 104); l(176, 276, 170, 336, 150, 344, 192, 344); l(226, 276, 232, 336, 214, 344, 256, 344); g.lineWidth = 1.5; for (const [x, y, u, v] of [[226, 205, 400, 230], [300, 140, 400, 120], [230, 80, 400, 50]]) { l(x, y, u, v); for (let i = 0; i < 3; i++) l(u + 8, v - 8 + i * 9, u + 60 + i * 11 % 30, v - 8 + i * 9); } l(40, 366, 470, 366); })))); const m = new T.Mesh(new T.PlaneGeometry(2.2, 1.65), std('#8a8a80', .85, .1, { map: t })); m.position.set(3.1, 2, -17.2); m.rotation.y = -.35; m.name = 'Her plan'; m.receiveShadow = true; S.add(m); Y.push(3.1, 0, -17.25, 0, -.35); for (const s of [-1, 1]) Y.rod('cloth', W, [s * 1.05, 0, 0], [s * 1.05, 2.9, 0], .05); Y.pop(); }
    Y.finish(S, 'Workshop', { env: .16, cast: false });

    // the door: a steel frame round the mouth and two leaves, blown out into the yard
    const D = yard(), RU = '#554d46'; for (const s of [-1, 1]) { D.box('iron', RU, s * (MW - .5), 1.75, .5, .24, 3.6, .3, .05, 0, s * .03); } D.box('iron', RU, .1, 3.62, .55, (MW - .4) * 2, .26, .3, 0, 0, .025);
    const leaf = (x, y, z, rx, ry, rz) => { D.push(x, y, z, rx, ry, rz); const g = once('leaf', () => { const q = new T.BoxGeometry(3.3, 3.3, .09, 14, 14, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i); p.setZ(i, p.getZ(i) + .62 * Math.exp(-((a - .3) ** 2 + (b + .2) ** 2) / .75) + Math.max(0, a + b - 1.7) * .42 + (noise(a * 2 + 9, b * 2 + 9) - .5) * .12); } q.computeVertexNormals(); return q; }); D.put('paint', g, '#66594c'); for (const q of [-1.25, 0, 1.25]) D.box('iron', RU, 0, q, -.08, 3.2, .16, .08); D.rivets('#3f3530', 26, u => [-1.5 + (u * 26 % 13) / 12 * 3, u < .5 ? 1.5 : -1.5, .1], .035); D.pop(); };
    leaf(3.35, .32, 3.9, -PI / 2 + .1, .5, 0); leaf(-5.2, 1.35, 1.75, -.42, .5, .3); D.finish(S, 'Blown door');
  }

  // ------------------------------------------------------------------ the camp
  function tent(Y, x, z, ry, w, l, col, burn = 0, seed = 1) {
    const P = [], I = [], NU = 16, NL = 14, h = 1.55, top = w * .36 + h; const pt = (u, v) => { const a = u * 2 - 1, s = Math.abs(a); let X, y; if (s > .72) { X = w / 2 * Math.sign(a) * lerp(1, 1.05, (s - .72) / .28); y = lerp(h, 0, (s - .72) / .28); } else { X = w / 2 * a / .72; y = lerp(top, h, s / .72) - Math.sin(s / .72 * PI) * .14; } y -= Math.sin(v * PI * 3) ** 2 * .07 * (s < .72 ? 1 : 0); return [X + (noise(u * 9, v * 9, seed) - .5) * .12, y, (v - .5) * l]; };
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NL; j++) P.push(...pt(i / NU, j / NL)); const at = (i, j) => i * (NL + 1) + j; for (let i = 0; i < NU; i++) for (let j = 0; j < NL; j++) { if (burn && fbm(i * .35 + seed, j * .35, seed, 2) < burn) continue; const a = at(i, j), b = at(i + 1, j); I.push(a, b, a + 1, b, b + 1, a + 1); }
    if (!burn) { const e = P.length / 3; for (const v of [0]) { const c0 = P.length / 3; P.push(0, .02, (v - .5) * l); for (let i = 0; i < NU; i++) if (i < 6 || i > 9) I.push(c0, at(i, 0), at(i + 1, 0)); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); Y.push(x, H(x, z), z, 0, ry); if (I.length) Y.put('cloth', g, burn ? '#3a3029' : col);
    for (const e of [-1, 0, 1]) { Y.rod('iron', '#4a4038', [0, 0, e * l / 2], [0, top + .1, e * l / 2], .045, .04, 6); for (const s of [-1, 1]) { Y.rod('iron', '#4a4038', [0, top, e * l / 2], [s * w / 2, h, e * l / 2], .03, .03, 6); Y.rod('iron', '#4a4038', [s * w / 2, h, e * l / 2], [s * w / 2, 0, e * l / 2], .03, .03, 6); if (e) Y.rod('cloth', '#8f8468', [s * w / 2, h, e * l / 2], [s * (w / 2 + 1.3), 0, e * (l / 2 + .5)], .012, .012, 4); } }
    Y.pop();
  }
  const STORE = { x: -10.4, z: 8 };
  function camp(S, k, lite) {
    const Y = yard(), R = rng(63), CAN = ['#8b8058', '#9a8a62', '#7d7852', '#a08e68'], OL = '#62684a', W = '#8a6a43';
    // tents: two rows down the wash; those nearest the cave are alight
    const T0 = [[-25, 3, 1.3, 5, 7, .62], [-24, 14, 1.45, 5, 7, .4], [24, 9, -1.4, 5.4, 8, .5], [-23, 27, 1.6, 5, 7.5, 0], [-24, 39, 1.5, 5, 7.5, 0], [-22, 52, 1.7, 6, 10, 0], [23, 24, -1.55, 5, 7.5, 0], [25, 36, -1.7, 5, 7.5, 0], [23, 49, -1.5, 6, 10, 0], [-37, 20, 1.5, 4.6, 6.5, 0], [-38, 34, 1.4, 4.6, 6.5, 0], [38, 30, -1.5, 4.6, 6.5, 0], [37, 44, -1.6, 4.6, 6.5, 0], [-8, 66, .1, 6, 10, 0], [9, 68, -.1, 6, 10, 0]]; T0.forEach(([x, z, ry, w, l, b], i) => tent(Y, x, z, ry, w, l, CAN[i % 4], b, i + 1));
    // stores: crates, shells and rockets on pallets
    const crate = (x, y, z, ry, w = 1.15, h = .5, d = .62, c) => { Y.push(x, y + H(x, z), z, 0, ry); const q = c || ['#6b7050', '#747046', '#5f6648', W][R() * 4 | 0]; Y.box('cloth', q, 0, h / 2, 0, w, h, d); for (const s of [-1, 1]) { Y.box('cloth', '#50543c', s * w * .36, h / 2, 0, .07, h + .03, d + .04); Y.box('iron', '#3a3a34', s * w * .5, h * .62, 0, .035, .07, .18); } Y.box('cloth', '#c2ae5a', 0, h * .5, d / 2 + .004, w * .34, h * .22, .008); Y.pop(); };
    const stack = (x, z, ry, nx, ny, nz, gone = 0) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let q = 0; q < nz; q++) { if (R() < gone * j) continue; const a = (i - (nx - 1) / 2) * 1.22, b = (q - (nz - 1) / 2) * .7; crate(x + Math.cos(ry) * a + Math.sin(ry) * b, .1 + j * .52, z - Math.sin(ry) * a + Math.cos(ry) * b, ry + (R() - .5) * .09); } };
    const shell = (x, z, y = 0, rx = 0, ry = 0, s = 1, c = OL) => { Y.push(x, y + H(x, z), z, rx, ry, 0, s); Y.rod('paint', c, [0, 0, 0], [0, .62, 0], .11, .11, 14); Y.ring('copper', '#b8703f', 0, .12, 0, .112, .01, PI / 2, 0, 0, 14); Y.lathe('paint', '#a8842f', [[.11, .62], [.095, .76], [.05, .92], [.012, 1]], 14); Y.pop(); };
    const rocket = (x, y, z, ry, c = '#77805f') => { Y.push(x, y + H(x, z), z, 0, ry); Y.rod('paint', c, [0, 0, -1.25], [0, 0, .95], .15, .15, 18); Y.push(0, 0, .95, PI / 2); Y.lathe('paint', '#8c3b2b', [[.15, 0], [.13, .22], [.07, .42], [.01, .52]], 18); Y.pop(); for (let i = 0; i < 4; i++) { Y.push(0, 0, -1.08, 0, 0, i * PI / 2 + PI / 4); Y.box('paint', '#4f573f', 0, .24, 0, .018, .22, .3); Y.pop(); } Y.ring('paint', '#b8912f', 0, 0, .5, .153, .01, 0, 0, 0, 18); Y.pop(); };
    const X = STORE.x, Z = STORE.z; stack(X - 1.6, Z - 1.2, 1.25, 3, 4, 2, .12); stack(X + .2, Z - 3.4, .3, 3, 3, 2, .1); for (let i = 0; i < 18; i++) shell(X + 1 + (i % 6) * .27, Z - 1.5 + (i / 6 | 0) * .27); for (let i = 0; i < 6; i++) rocket(X - .4 + (i % 3) * .36 - (i > 2 ? .2 : 0), .3 + (i / 3 | 0) * .33, Z + 1.6, 1.3 + (i % 2) * .04); Y.box('cloth', W, X, .08, Z + 1.6, 2.4, .12, 1.4, 0, 1.3 + PI / 2);
    for (const [x, z, a, b, c, d] of [[14.5, 1.8, .2, 3, 3, 2], [18.6, 18, 1.4, 4, 3, 2], [-19, 21, .2, 3, 3, 3], [-18, 33, 1.5, 4, 4, 2], [18, 31, .1, 3, 4, 3], [17, 43, 1.4, 4, 3, 2], [-17, 46, .3, 3, 3, 3], [31, 21, .4, 4, 3, 3]]) stack(x, z, a, b, c, d, .1);
    for (let q = 0; q < 3; q++) { const [x, z] = [[19, 25.5], [-19.5, 27.5], [-16.5, 39]][q]; for (let i = 0; i < 24; i++) shell(x + (i % 6) * .28, z + (i / 6 | 0) * .28); for (let i = 0; i < 6; i++) rocket(x + 2.6 * (q ? 1 : -1) + (i % 3) * .36, .3 + (i / 3 | 0) * .33, z + 1, .1 * i % 3); }
    // thrown about the yard, none of it tall
    for (const [x, z, ry] of [[4.6, 9.5, .7], [-6.2, 12.4, 2], [7.4, 6.2, 1.1], [-4.7, 3.7, .3], [9.6, 11.5, 2.4]]) crate(x, -.05, z, ry, 1.1, .42, .6); for (const [x, z, a] of [[3.3, 11.2, .4], [-5.1, 14, 2.1], [6.2, 8.1, 1.3], [1.9, 5.7, 2.8], [-7.4, 10.6, .9]]) shell(x, z, .11, PI / 2, a);
    // watchtower by the cliff, one leg gone; a radio mast; barrels; a searchlight; sandbag walls
    Y.push(-18.5, 0, .2, 0, .3, -.12); for (const a of [-1, 1]) for (const b of [-1, 1]) Y.rod('cloth', W, [a * 1.5, a > 0 && b > 0 ? 2.6 : 0, b * 1.5], [a * 1.1, 6.4, b * 1.1], .09, .08, 8); for (const q of [2, 4.2]) for (const s of [-1, 1]) { Y.rod('cloth', W, [-1.4, q, s * 1.35], [1.3, q + 1.5, s * 1.3], .05, .05, 6); Y.rod('cloth', W, [s * 1.35, q, 1.35], [s * 1.3, q + 1.5, -1.3], .05, .05, 6); } Y.box('cloth', '#7c5d3b', 0, 6.4, 0, 2.7, .12, 2.7); for (const s of [-1, 1]) { Y.box('cloth', W, 0, 7, s * 1.3, 2.7, .7, .06); Y.box('cloth', W, s * 1.3, 7, 0, .06, .7, 2.7); for (const e of [-1, 1]) Y.rod('cloth', W, [s * 1.2, 6.4, e * 1.2], [s * 1.2, 8.6, e * 1.2], .05, .05, 6); } Y.box('iron', '#6d5a48', 0, 8.7, 0, 3.2, .06, 3.2, .1); Y.pop();
    Y.push(29, 0, 14); Y.rod('iron', '#6c6f6d', [0, 0, 0], [0, 13, 0], .07, .05, 8); for (let i = 0; i < 5; i++) Y.rod('iron', '#6c6f6d', [-.9 + i * .12, 9 + i * .8, 0], [.9 - i * .12, 9 + i * .8, 0], .025, .025, 6); for (const a of [0, 2.1, 4.2]) Y.rod('iron', '#3a3a38', [0, 11.5, 0], [Math.cos(a) * 5, 0, Math.sin(a) * 5], .012, .012, 4); Y.pop();
    const drum = (x, z, y = 0, fall = 0, c = '#6d3b2a') => { Y.push(x, H(x, z) + y + (fall ? .3 : 0), z, fall ? PI / 2 : 0, fall); Y.rod('paint', c, [0, fall ? -.45 : 0, 0], [0, fall ? .45 : .9, 0], .3, .3, 18); for (const h of [0, .3, .6, .9]) Y.ring('paint', c, 0, h - (fall ? .45 : 0), 0, .305, .018, PI / 2, 0, 0, 18); Y.pop(); }; for (const [x, z, f] of [[13, 5.4, 0], [13.7, 5, 0], [13.4, 5.9, 0], [11.2, 4.4, 1.2], [15.4, 8.4, 2.2], [-15.6, 6.4, 0], [-16.2, 7, 0], [19, 36, 0], [19.6, 36.4, 0], [19.3, 37, 0], [-9, 14.6, 1.9]]) drum(x, z, 0, f, f % 2 > 1 ? '#7a4630' : '#4f6468');
    const bags = (x, z, ry, n, rows) => { for (let j = 0; j < rows; j++) for (let i = 0; i < n - j % 2; i++) { const a = (i - n / 2 + (j % 2) * .5) * .56; Y.put('cloth', once('bag', () => { const g = new T.SphereGeometry(1, 10, 7), p = g.attributes.position; for (let q = 0; q < p.count; q++) for (const [s, f] of [['X', p.getX(q)], ['Y', p.getY(q)], ['Z', p.getZ(q)]]) p['set' + s](q, Math.sign(f) * Math.abs(f) ** .62); g.computeVertexNormals(); return g; }), ['#a18c62', '#93805a', '#ab986c'][(i + j) % 3], x + Math.cos(ry) * a, .1 + j * .19 + H(x, z), z - Math.sin(ry) * a, .3, .11, .19, 0, ry + (R() - .5) * .1); } }; bags(8.6, 1.9, .25, 7, 5); bags(-8.7, 2.4, -.35, 7, 4); bags(-15, 17.5, 1.3, 8, 4); bags(16.4, 13.8, -1.2, 8, 4); bags(-6, 58, 0, 9, 4); bags(6, 58, 0, 9, 4);
    Y.finish(S, 'Camp');

    // vehicles: the ordinary kind, painted sand; two of them finished
    const f = CARS.of(S), car = (t, x, z, ry, o = {}) => f.add(t, { x, y: o.y ?? H(x, z), z, ry, col: o.col || '#8c7d58', wreck: o.wreck || 0, burnt: o.burnt || 0, rx: o.rx || 0, rz: o.rz || 0 });
    car('truck', 18.2, 5.2, -.7, { wreck: .9, burnt: 1, rz: 1.25, y: 1.1 }); car('pickup', -16.6, 12.4, 2.3, { wreck: .6, burnt: 1 }); car('van', 14, 27, 2.95, { col: '#857a58' }); car('van', -13.5, 29, 3.3, { col: '#73704e' }); car('pickup', 12.5, 38, 3.4, { col: '#a59468' }); car('suv', -12.6, 44, 2.9, { col: '#6b6a4c' }); car('van', 13.5, 52, 3.05); car('pickup', -3, 76, .4, { col: '#8c7d58' });
    // people: hands in plain work clothes, all of them getting out of the way
    const dress = { '#645e48': '#6a6047', '#161922': '#33302a' }, P = (x, z, ry, pose, phase = 0) => k.person(x, z, ry, { outfit: 'uniform', pose, phase, map: dress, lod: 1, y: H(x, z) });
    P(9.2, 3.5, 2.2, 'crouch'); P(-7.6, 1.3, .6, 'crouch'); P(11.4, 7.6, 1.5, 'run', 1.2); P(-14.2, 14.4, -.9, 'run', 2.6); P(-9.4, 17.4, -.6, 'run', .4); P(13.2, 16.4, .8, 'run', 3.4); P(-15.6, 20.6, -.3, 'run', 4.4); P(16.6, 21.6, .5, 'run', 2); P(-14.2, 25.4, 3.5, 'crouch'); P(4.2, 47, .2, 'run', 1); P(-5, 52, -.2, 'run', 3); P(15.5, 34.6, 3.6, 'crouch');
  }
  // burnt ground, wheel tracks
  function marks(S) {
    const t = once('scorch', () => K.shared(tex(cv(256, 256, g => { const d = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = (x - 128) / 128, v = (y - 128) / 128, a = Math.atan2(v, u), r = Math.hypot(u, v) * (1 + .5 * (fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, 1, 3) - .5)); d.data.set([18, 13, 10, 255 * sm(.92, .15, r + (fbm(x / 22, y / 22, 4, 3) - .5) * .5) * .88], (y * 256 + x) * 4); } g.putImageData(d, 0, 0); }))));
    const P = [], U = [], I = [], quad = (x, z, w, d, ry, u0 = 0, u1 = 1, h = .03) => { const b = P.length / 3, c = Math.cos(ry), s = Math.sin(ry); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + p * w / 2 * c + q * d / 2 * s, Z = z - p * w / 2 * s + q * d / 2 * c; P.push(X, H(X, Z) + h, Z); U.push(p < 0 ? u0 : u1, q < 0 ? u0 : u1); } I.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    for (const [x, z, w] of [[STORE.x, STORE.z, 11], [17.4, 4.6, 14], [0, 2.6, 8], [-24, 9, 14], [24, 9, 10], [-5.8, 9.6, 5], [1.8, 9.9, 3], [5.6, 3.2, 5]]) quad(x, z, w, w, x); for (const o of [-.85, .85]) for (let i = 0; i < 22; i++) { const z = 29 + i * 3, x = 3.5 * Math.sin(z * .06) + o + 1; quad(x, z, .32, 3.4, Math.cos(z * .06) * .21, .45, .55, .018); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, std('#ffffff', 1, 0, { map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.name = 'Scorched ground'; m.receiveShadow = true; m.renderOrder = 1; m.userData.noContact = true; S.add(m);
  }

  // ------------------------------------------------------------------ fire and smoke
  // One mesh of cards that face the eye. Every puff has a place, size, colour, heat and light for a given clock.
  const billow = () => once('billow', () => { const n = 256, c = cv(n * 2, n * 2, g => { const d = g.createImageData(n * 2, n * 2); for (let k = 0; k < 4; k++) { const h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, r = Math.hypot(u, v); let b = 0, a = 1, f = 2.4; for (let o = 0; o < 5; o++, f *= 2, a *= .52) b += a * (1 - Math.abs(noise(u * f + 20 + k * 9, v * f + 20, o + k * 7) * 2 - 1)); h[y * n + x] = Math.max(0, 1 - r * r * 1.12) ** .8 * .8 + (b / 2.05 - .62) * 2.1 * sm(1.05, .7, r); }
      const q = (x, y) => h[clamp(y, 0, n - 1) * n + clamp(x, 0, n - 1)]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x / n * 2 - 1, y / n * 2 - 1), o = ((y + (k >> 1) * n) * n * 2 + x + (k & 1) * n) * 4; d.data[o] = clamp(128 - (q(x + 1, y) - q(x - 1, y)) * 1500, 0, 255); d.data[o + 1] = clamp(128 - (q(x, y + 1) - q(x, y - 1)) * 1500, 0, 255); d.data[o + 2] = clamp(h[y * n + x] * 215, 0, 255); d.data[o + 3] = Math.max(1, 255 * sm(.2, .62, h[y * n + x]) * sm(1, .7, r)); } } g.putImageData(d, 0, 0); }); const t = tex(c, false); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return K.shared(t); });
  function air(S, E, sun) {
    const list = []; E.forEach(e => { for (let i = 0; i < e.n; i++) list.push([e, i]); }); const n = list.length, q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4), D = new Float32Array(n * 4), at = [A, B, D].map(a => { const b = new T.InstancedBufferAttribute(a, 4); b.setUsage(T.DynamicDrawUsage); return b; }); ['iP', 'iC', 'iD'].forEach((k, i) => g.setAttribute(k, at[i])); g.instanceCount = n;
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { map: { value: billow() }, sun: { value: sun }, key: { value: C('#ffd2a0').multiplyScalar(2.1) }, sky: { value: C('#a9b6cc').multiplyScalar(.75) }, low: { value: C('#8a6545').multiplyScalar(.5) } },
      vertexShader: `attribute vec4 iP, iC, iD; varying vec2 vUv; varying vec4 vC; varying vec3 vL, vU, vK; uniform vec3 sun;
        void main() { vec4 mv = modelViewMatrix * vec4(iP.xyz, 1.); float r = iD.x * 6.2832; mat2 m = mat2(cos(r), sin(r), -sin(r), cos(r)); vec3 l = (viewMatrix * vec4(sun, 0.)).xyz, u = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; vL = vec3(l.xy * m, l.z); vU = vec3(u.xy * m, u.z);
          float far = length(mv.xyz); vec4 near = mv; near.xyz *= 1. - min(.35, iP.w * .3 / max(1., far)); mv.xy += m * position.xy * iP.w; near = projectionMatrix * near; gl_Position = projectionMatrix * mv; gl_Position.z = near.z / near.w * gl_Position.w;
          vUv = (uv + vec2(mod(iD.y, 2.), floor(iD.y / 2.))) * .5; vC = iC; vC.a *= smoothstep(iP.w * .3, iP.w * .9 + .6, far); vK = vec3(iD.z, iD.w, 0.); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 key, sky, low; varying vec2 vUv; varying vec4 vC; varying vec3 vL, vU, vK;
        void main() { vec4 t = texture2D(map, vUv); vec2 q = (t.xy * 2. - 1.) * .38; vec3 n = normalize(vec3(q.x, -q.y, .8)); float a = mix(smoothstep(.1, .8, t.b) * min(1., t.a * 3.), t.a, smoothstep(0., .25, vK.x)) * vC.a, w = max(0., dot(n, vL) * .62 + .38);
          vec3 c = vC.rgb * (key * w * w * vK.y + mix(low, sky, dot(n, vU) * .5 + .5) * (.35 + .65 * vK.y));
          float h = clamp(vK.x * 1.5 - .75 + t.b * .95 * step(.01, vK.x) - (1. - t.a) * .3, 0., 1.); vec3 f = mix(mix(vec3(.45, .03, .004), vec3(2.3, .5, .05), smoothstep(.08, .5, h)), vec3(4.4, 2., .42), smoothstep(.5, 1., h));
          c = mix(c, f, smoothstep(.03, .3, h)); gl_FragColor = vec4(c, a);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          gl_FragColor.rgb *= a;
        }` });
    const o = new T.Mesh(g, m); o.name = 'Fire and smoke'; o.frustumCulled = false; o.renderOrder = 6; o.userData.noContact = true; S.add(o);
    const st = list.map(() => ({ p: [0, 0, 0], s: 0, c: 0, a: 0, heat: 0, lit: 1, r: 0, k: 0, w: null })), order = list.map((e, i) => i), dist = new Float32Array(n), eye = V(), was = V(1e9); let stale = true;
    S.up(t => { list.forEach(([e, i], j) => e.at(st[j], i, t)); stale = true; });
    const hook = S.scene.onBeforeRender; S.scene.onBeforeRender = function (r, sc, cam, rt) { hook?.call(this, r, sc, cam, rt); if (!cam.isPerspectiveCamera || !(cam.layers.mask & 1)) return; eye.setFromMatrixPosition(cam.matrixWorld); if (!stale && eye.distanceTo(was) < .5) return; stale = false; was.copy(eye);
      for (let i = 0; i < n; i++) { const f = st[i]; dist[i] = Math.hypot(f.p[0] - eye.x, f.p[1] - eye.y, f.p[2] - eye.z); } order.sort((a, b) => dist[b] - dist[a]); order.forEach((e, i) => { const f = st[e], w = f.w || [1, .96, .91]; A.set([f.p[0], f.p[1], f.p[2], f.s], i * 4); B.set([f.c * w[0], f.c * w[1], f.c * w[2], f.a], i * 4); D.set([f.r, f.k, f.heat, f.lit], i * 4); }); at.forEach(a => { a.needsUpdate = true; }); };
    return n;
  }
  const fr = x => x - Math.floor(x);
  function emitters(few) {
    let seed = 100; const pre = (n, f) => { n = Math.max(3, n * few | 0); const R = rng(seed++); return [n, Array.from({ length: n }, (_, i) => f(R, i, n))]; }, r2 = R => (R() - .5) * 2;
    // a column: up from p along d, opening from s0 to s1, hot at its foot
    const plume = (p, d, s0, s1, n0, { life = 9, hot = .12, tone = .1, pale = .3, a = .7, curl = .42 } = {}) => { const [n, q] = pre(n0, (R, i, n) => ({ u: (i + R()) / n, x: r2(R), y: r2(R), z: r2(R), s: .75 + R() * .6, c: .8 + R() * .5, r: R(), k: R() * 4 | 0, h: .55 + R() * .45, w: r2(R) })); return { n, at(o, i, t) { const e = q[i], u = Math.pow(fr(e.u + t / life), 1.12), s = lerp(s0, s1, Math.pow(u, .8)), b = s * curl, m = Math.sin(u * 7 - t * .5 + p[0]) * d[1] * .05 * u; o.p[0] = p[0] + d[0] * u * u ** .3 + e.x * b + m; o.p[1] = p[1] + d[1] * Math.pow(u, .85) + e.y * b * .7; o.p[2] = p[2] + d[2] * u * u ** .3 + e.z * b + m * .6; o.s = s * e.s; o.c = lerp(tone, pale, u) * e.c; o.a = a * sm(0, .03, u) * (1 - sm(.4, 1, u) * .95); o.heat = u < hot ? (1 - u / hot) * e.h : 0; o.lit = clamp(.62 - e.x * .42 + u * .2, .15, 1); o.r = e.r + t * .02 * e.w; o.k = e.k; } }; };
    // flames: short tongues over something that burns
    const flame = (p, w, d, h, n0, s = 1) => { const [n, q] = pre(n0, R => ({ u: R(), x: r2(R), z: r2(R), s: .7 + R() * .6, r: R(), k: R() * 4 | 0, v: .7 + R() * .6 })); return { n, at(o, i, t) { const e = q[i], u = fr(e.u + t * e.v * .9), tight = 1 - u * .55; o.p[0] = p[0] + e.x * w * tight + Math.sin(t * 3 + e.r * 9) * .12 * u + u * h * .12; o.p[1] = p[1] + u * h * e.s; o.p[2] = p[2] + e.z * d * tight; o.s = s * lerp(1.05, .6, u) * e.s; o.c = .1; o.a = .8 * sm(0, .08, u) * (1 - sm(.55, 1, u)); o.heat = lerp(1, .42, u); o.lit = .7; o.r = e.r + t * .1; o.k = e.k; } }; };
    // a burst every `every` seconds, first at t0: fire at its heart, soot and dust thrown out round it
    const burst = (p, rad, n0, { every = 7, t0 = 0, to = [0, .35, 0], tone = .1, heat = 1 } = {}) => { const [n, q] = pre(n0, R => { const v = V(r2(R), r2(R), r2(R)).normalize(); return { v: [v.x + to[0], v.y + to[1], v.z + to[2]], u: Math.pow(R(), .55), s: .7 + R() * .6, c: .8 + R() * .8, r: R(), k: R() * 4 | 0, h: R() * .35 }; }); return { n, at(o, i, t) { const e = q[i], g = t < t0 ? -1 : (t - t0) % every, x = Math.max(0, g), grow = 1 - Math.exp(-x * 2.6), u = e.u * grow; for (let j = 0; j < 3; j++) o.p[j] = p[j] + e.v[j] * rad * u; o.p[1] = Math.max(o.s * .2, o.p[1]) + x * x * .35 + x * 1.1 * e.u; o.s = rad * lerp(.42, .8, e.u) * e.s * (.35 + .75 * grow) * (1 + x * .07); o.c = tone * e.c * (1 + x * .3); o.a = g < 0 ? 0 : .93 * sm(0, .05, g) * (1 - sm(every * .35, every * .95, x)); o.heat = heat * clamp(1.2 - e.u * .72 - e.h - x * .42, 0, 1); o.lit = clamp(.5 - e.v[0] * .35 + e.v[1] * .2, .15, 1); o.r = e.r + x * .03; o.k = e.k; } }; };
    // the lance: burning fuel from a to b, drooping, breaking on what it hits
    const jet = (a, b, n0) => { const [n, q] = pre(n0, (R, i, n) => ({ u: (i + R()) / n, x: r2(R), y: r2(R), z: r2(R), s: .75 + R() * .5, r: R(), k: R() * 4 | 0, h: R() })); return { n, at(o, i, t) { const e = q[i], v = fr(e.u + t * 1.15), u = Math.min(1, v / .84), w = clamp((v - .84) / .16, 0, 1), sp = .04 + .62 * u * u; for (let j = 0; j < 3; j++) o.p[j] = lerp(a[j], b[j], u) + [e.x, e.y, e.z][j] * (sp + w * 1.5); o.p[1] += Math.sin(u * PI) * .42 + w * 1.7 * Math.abs(e.y) + Math.sin(u * 9 - t * 11) * .1 * u; o.p[1] = Math.max(.15, o.p[1]); o.s = (lerp(.24, 1.7, u ** .85) + w * .7) * e.s; o.c = .1; o.a = .92 * (1 - w * .6) * sm(0, .02, u + .02); o.heat = clamp(1.08 - u * .28 - w * .35 - e.h * .2, .2, 1); o.lit = .7; o.r = e.r + t * .3; o.k = e.k; } }; };
    const dust = (x, z, w, d, h, s, n0, a = .16, tone = .52) => { const [n, q] = pre(n0, R => ({ x: r2(R), y: R(), z: r2(R), s: .7 + R() * .7, r: R(), k: R() * 4 | 0, c: .85 + R() * .3 })); return { n, at(o, i, t) { const e = q[i]; o.p[0] = x + e.x * w + Math.sin(t * .15 + e.r * 9) * .8; o.p[1] = .3 + e.y * h; o.p[2] = z + e.z * d; o.s = s * e.s; o.c = tone * e.c; o.w = [1, .84, .66]; o.a = a; o.heat = 0; o.lit = .75; o.r = e.r + t * .01; o.k = e.k; } }; };
    return { plume, flame, burst, jet, dust };
  }

  // chunks, plates and sparks on their arcs, thrown by the same bursts
  function flying(S, B, few) {
    const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), p = V(), up = V(0, 0, 1), d = V(), s = V();
    const make = (name, geo, mat, n, f, streak) => { n = n * few | 0; const R = rng(name.length * 77), o = new T.InstancedMesh(geo, mat, n), L = []; for (let i = 0; i < n; i++) { const b = B[i % B.length], a = R() * TAU, e = .25 + R() * 1.1, v = b.v * (.35 + R() * .75); L.push({ b, o: [b.p[0] + (R() - .5) * 2, b.p[1] + R(), b.p[2] + (R() - .5) * 2], v: [Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v], w: [R() * 9, R() * 7], ...f(R) }); o.setColorAt(i, C(L[i].c)); }
      o.name = name; o.castShadow = !streak; o.frustumCulled = false; o.userData.noContact = true; o.instanceMatrix.setUsage(T.DynamicDrawUsage); S.add(o);
      S.up(t => { L.forEach((e, i) => { const g = t < e.b.t0 ? -1 : (t - e.b.t0) % e.b.every, x = Math.max(0, g), y = e.o[1] + e.v[1] * x - 4.9 * x * x, k = g < 0 || streak && (y < 0 || x > 2.6 || e.o[2] + e.v[2] * x > 12.5) ? 0 : 1; p.set(e.o[0] + e.v[0] * x, y, e.o[2] + e.v[2] * x); if (streak) { d.set(e.v[0], e.v[1] - 9.8 * x, e.v[2]); const l = d.length() || 1; Q.setFromUnitVectors(up, d.divideScalar(l)); s.set(.011 * k, .011 * k, clamp(l * .022, .05, .32) * k); } else { const land = (e.v[1] + Math.sqrt(e.v[1] ** 2 + 19.6 * e.o[1])) / 9.8, z = Math.min(x, land); p.set(e.o[0] + e.v[0] * z, Math.max(e.s[1] * .3, e.o[1] + e.v[1] * z - 4.9 * z * z), e.o[2] + e.v[2] * z); if (p.z < 1.2) p.z = 1.2; Q.setFromEuler(E.set(e.w[0] * z, e.w[1] * z, 0)); s.set(e.s[0] * k, e.s[1] * k, e.s[2] * k); } o.setMatrixAt(i, M.compose(p, Q, s)); }); o.instanceMatrix.needsUpdate = true; }); };
    const box = new T.BoxGeometry(), rock = new T.IcosahedronGeometry(.6, 0); make('Thrown rock', rock, std('#ffffff', .95, 0, { flatShading: true }), 240, R => { const k = .08 + R() ** 4 * .55; return { s: [k, k * .7, k * .9], c: ['#6d5a49', '#5b473a', '#85705a'][R() * 3 | 0] }; }); make('Thrown wreckage', box, std('#ffffff', .6, .35), 200, R => { const k = .14 + R() ** 3 * .75; return { s: [k, .03 + R() * .05, k * (.3 + R() * .5)], c: ['#3a332c', '#62684a', '#8a6a43', '#2a2725'][R() * 4 | 0] }; }); make('Sparks', box, std('#000000', 1, 0, { emissive: '#ff9a3c', emissiveIntensity: 8 }), 420, () => ({ s: [1, 1, 1], c: '#ffffff' }), true);
    // embers going up with the heat
    const R = rng(12), n = 520 * few | 0, L = Array.from({ length: n }, () => { const [x, z, w] = [[STORE.x, STORE.z, 4], [17.4, 4.4, 5], [-1, 6, 5], [-24, 9, 6], [24, 9, 4]][R() * 5 | 0]; return { x: x + (R() - .5) * 2 * w, z: z + (R() - .5) * 2 * w, u: R(), v: .05 + R() * .07, s: .006 + R() * .01, a: R() * 9 }; }), e = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), std('#000000', 1, 0, { emissive: '#ff8427', emissiveIntensity: 7 }), n); e.name = 'Embers'; e.frustumCulled = false; e.userData.noContact = true; S.add(e); Q.identity();
    S.up(t => { L.forEach((q, i) => { const u = fr(q.u + t * q.v), k = q.s * (1 - u * .7); Q.identity(); e.setMatrixAt(i, M.compose(p.set(q.x + Math.sin(t * .9 + q.a + u * 7) * 1.3 * u + u * 5, .4 + u * 13, q.z + Math.cos(t * .7 + q.a + u * 5) * 1.3 * u), Q, s.set(k, k * 1.2, k))); }); e.instanceMatrix.needsUpdate = true; });
  }

  // ------------------------------------------------------------------ the scene
  const VIEWS = {
    main: { p: [3.2, 2.1, 20.6], t: [-3.3, 3.5, 6.6], fov: 52 }, phone: { p: [1.4, 2.4, 24], t: [-3.7, 3.5, 7], fov: 60 },
    workshop: { p: [1.4, 2.1, -3], t: [-1.2, 1.5, -12.4], fov: 62 }, kiln: { p: [1.9, 1.9, 13.4], t: [-1.9, 1.62, 7.6], fov: 38 },
    camp: { p: [31, 17, 50], t: [-2, 3.5, 11], fov: 50 }, out: { p: [2.3, 2.3, -4.2], t: [-2.2, 2.2, 14], fov: 58 },
  };
  async function build(S) {
    S.key = 'caveescape'; S.year = 2009; const q = new URLSearchParams(location.search), lite = innerWidth < 760, few = lite ? .55 : 1, tall = innerWidth < innerHeight * .8, pause = SC._h.pause;
    const pre = { tod: 'golden', weather: 'clear', sky: { top: '#5d7f9f', mid: '#d9b98f', bot: '#9a7a5a', fog: '#cfae88', near: 300, far: 6800 }, li: { sky: '#c3cfe0', ground: '#7a5c40', hemi: .8, sunCol: '#ffd6a0', sun: 2.6, dir: [-.86, .42, .2] }, lit: .1, exp: 1 };
    S.shadowSpan = 46; LOOK.pick(S, 'caveescape', { caveescape: pre }); S._pre = pre; K.sky(S, pre.sky); K.lights(S, { ...pre.li, size: 180 });
    land(S, lite); await pause(); cliff(S, lite); await pause(); cave(S); stones(S, lite); marks(S); await pause();
    const k = STK.kit(S, { seed: 909 }); workshop(S, k); await pause(); camp(S, k, lite); await pause(); const it = kiln(S); await pause();
    k.small(); k.papers(1.5, 4.6, 3, 14); k.finish('Loose');

    const F = emitters(few), hit = [STORE.x + 1.2, 1.05, STORE.z - .3], mz = it.muzzle.toArray(), wind = [16, 46, -10];
    const B = [{ p: [17.6, 2.2, 3.6], v: 21, every: 7, t0: .35 }, { p: [STORE.x - 1.2, 1.6, STORE.z - 2.2], v: 15, every: 6.2, t0: .9 }], E = [
      F.jet(mz, hit, 150), F.flame([STORE.x - .6, .8, STORE.z - 1.6], 2.6, 2.4, 3.6, 70, 1.5), F.flame([hit[0] - .3, .5, hit[2] + .4], 1.6, 1.8, 2.6, 34, 1.2), F.plume([STORE.x - .8, 3, STORE.z - 2], wind, 2.4, 13, 90, { life: 10 }),
      F.burst(B[0].p, 5.6, 120, B[0]), F.burst(B[1].p, 3, 46, { ...B[1], heat: .95 }), F.plume([18, 3, 3.6], [20, 60, -16], 3.4, 19, 90, { life: 12 }), F.flame([18.2, .6, 5.2], 2.4, 1.8, 3, 40, 1.4),
      F.flame([-24.6, .8, 3], 2.6, 3, 4.4, 40, 1.7), F.flame([-24, .8, 14], 2.6, 3, 4, 40, 1.7), F.plume([-24.4, 3.4, 8], [18, 54, -14], 3.2, 16, 70, { life: 12 }), F.flame([24, 1, 9], 2.6, 3, 4.2, 40, 1.7), F.plume([24, 4, 9], [18, 50, -12], 2.6, 14, 50, { life: 11 }), F.flame([-16.6, .9, 12.4], 1.2, 1.4, 2.6, 24, 1.1), F.plume([-16.6, 2, 12.4], [10, 30, -8], 1.4, 7, 34, { life: 8 }), F.flame([-18.5, 6.6, .4], 1.3, 1.2, 2.2, 22, 1.1),
      F.plume(it.vents[0].toArray(), [1.3, 4.6, -1.2], .22, 1.3, 26, { life: 3, hot: .08, a: .5, tone: .1 }), F.plume(it.vents[1].toArray(), [1.3, 4.6, -1.2], .22, 1.3, 26, { life: 3, hot: .08, a: .5, tone: .1 }),
      F.plume([0, 4.1, .6], [3, 17, 1.5], 1.5, 6.5, 46, { life: 8, hot: 0, a: .5, tone: .16, pale: .4 }), F.dust(0, 4.5, 7, 3, 1.2, 3.4, 34, .13), F.dust(0, 26, 34, 24, 3, 11, 50, .07), F.dust(17, 6, 7, 4, 1.5, 4.5, 26, .2), F.dust(0, 130, 160, 60, 12, 60, 20, .1, .6)];
    S.puffs = air(S, E, V(-.86, .42, .2).normalize()); flying(S, B, few); await pause();

    const lamp = (c, i, r, x, y, z, w = 0) => { const l = new T.PointLight(c, i, r, 1.5); l.position.set(x, y, z); S.add(l); if (w) S.up(t => { l.intensity = i * (1 + w * (Math.sin(t * 13 + x) * .5 + Math.sin(t * 7.7 + z) * .5)); }); };
    lamp('#ff9c58', 4.4, 13, -4, 1.9, -10.2, .12); lamp('#ffdfb0', 6.5, 19, 1.4, 3.4, -9.5); lamp('#ffa25e', 3.2, 14, mz[0] - 3.6, 2, mz[2] + 1.2, .14); lamp('#ff9a55', 2, 5, ...it.belly.toArray(), .1); lamp('#ffa25e', 6, 34, 16.4, 5, 5.5, .1); lamp('#ffa25e', 3.4, 22, STORE.x, 4, STORE.z + 1, .14);

    S.near = .2; S.far = 12000; S.camPlanned = true; S.swing = 0; S.still = 1.75; S.maxPolar = PI * .56; S.camFloor = .5; S.solid = () => 0;
    const v = VIEWS[q.get('view')] ? q.get('view') : tall ? 'phone' : 'main'; S.cam = VIEWS[v]; S.views = Object.keys(VIEWS);
    S.orbit = v === 'main' || v === 'phone' ? { az: [-.8, .8], dist: [.5, 1.35], polar: [.95, 1.62] } : { az: [-.35, .35], dist: [.6, 1.2], polar: [.9, 1.66] };
    S.label('The Kiln', KILN.x, 3.5, KILN.z); S.label('The workshop', 1.2, 3.2, -6); S.label('Burner lance', mz[0] - 1, mz[1] + .8, mz[2]); S.label('Camp stores', STORE.x - 1, 3.4, STORE.z - 1); S.label('Fuel truck', 17.6, 5.2, 4); S.label('Watchtower', -18.8, 9.6, .4); S.label('The blown door', 3.4, 1.1, 3.9); S.label('The camp', 0, 4, 40);
    STK.hold(S); await pause(true); SC._h.batchScene(S);
  }
  SC.caveescape = { at: [24.6, 9.9], r: 1400, sky: 0, bare: true, away: true, noClear: true, building: 'Building Cinder Pass', build };
})();
