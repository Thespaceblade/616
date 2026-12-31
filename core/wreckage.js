// 616 | Damage to road vehicles, and what a crash leaves on the road: for any scene, on top of core/cars.js.
//
//   const W = WRECKAGE.of(S, { seed, ground(x, z) -> y })
//     W.car(type, o)       a vehicle of core/cars.js, damaged. o: what CARS takes (x, z, ry, col, wreck, burnt, doors ...), and
//                            y       height it stands at (default: the ground's)
//                            flip    'roof' (upside down) or 'left' / 'right' (on that side)
//                            flat    'FL FR RL RR': tyres that burst; it sinks on them, and shreds of rubber lie by them
//                            holes   n, or [n, side]: punctures in its panels, on their real surface. side: 'left', 'right', 'front', 'back', 'top'
//                            glass   grains of its windows on the road round it, 0 to 2 (default: by wreck)
//                          -> { at(x, y, z) -> [x, y, z] of a point in its own frame (forward +z, left +x), m, size }
//     W.debris({ x, z, r, n, kind, dir })     kind: 'glass', 'metal', 'rubber', 'stone', 'casing'. dir: [x, z], how far the field is drawn out
//     W.skid([[x, z], ...], { track, w, dark })   tyre marks; track: between the two wheels (0: a single mark)
//     W.scorch({ x, z, r, dark })             soot on the road
//     W.stain({ x, z, r })                    oil or coolant that ran out
//     W.pit({ x, z, r, stone })               a hole in asphalt or concrete: dark floor, broken rim, pieces thrown out
//     W.fire({ at, size, n })                 flames with their smoke (K.fx.billows)
//     W.smoke({ at, to, size, top, n, tone }) a column that leaves `at` and leans along `to` (metres)
//     W.sparks({ at, to, n, reach })          short bright streaks
//     W.finish()                              builds the meshes: once, after the last of these
//
// Crumpled panels, crazed and missing glass and charred paint are the vehicle shader's own (wreck, burnt in core/cars.js); this adds the
// rest. Not duplicated here: blasts and falling walls (core/destruction.js), craters in earth and turf (core/impacts.js), a shock ring in a
// road (core/effects-ground.js). A vehicle's roof cannot be torn off: its shape has no cut there. CARS.cut saws a whole one through.
//
// Draws: marks one, holes one, each kind of debris one, fire and smoke one, sparks one. The same seed gives the same wreckage.
window.WRECKAGE = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, hypot, max, min } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const KIND = {   // size from, to (metres); how flat; colours; finish
    glass:  [.008, .026, .7, ['#b9cdd0', '#8fa9ab', '#dfe9ea'], ['glass', { metalness: .1, roughness: .15 }]],
    metal:  [.04, .3, .14, ['#3a3c40', '#7b7f84', '#22252a', '#8d2a22'], ['metal', { roughness: .5, side: 2 }]],
    rubber: [.06, .34, .16, ['#121213', '#1c1c1e'], ['rubber', {}]],
    stone:  [.03, .3, .75, ['#77746d', '#59574f', '#8d8a82'], ['rubble', {}]],
    casing: [.01, .01, 1, ['#b08b3c', '#c39a45'], ['metal', { roughness: .3 }]],
  };
  // Flat marks: triangles with a colour and a strength at each corner, just clear of the road.
  function sheet(lift = .012) {
    const p = [], c = [], ix = [];
    const vert = (x, y, z, r, g, b, a) => { p.push(x, y + lift, z); c.push(r, g, b, a); return p.length / 3 - 1; };
    return { vert, tri: (...i) => ix.push(...i), done(parent, name, o = {}) {
      if (!ix.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4));
      g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
      const m = new T.Mesh(g, K.mat({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, ...o }));
      m.receiveShadow = true; m.name = name; m.userData.noContact = true; parent.add(m); return m; } };
  }
  function of(S, { seed = 1, ground = () => 0 } = {}) {
    const R = K.rng(seed), fleet = CARS.of(S), marks = sheet(), loose = {}, holes = [], streaks = [], M = K.fx.billows.maker(K.rng(seed + 7), innerWidth < 760 ? .6 : 1);
    const pick = L => L[R() * L.length | 0], range = (a, b) => a + (b - a) * R();
    function debris({ x, z, r = 2, n = 40, kind = 'metal', dir = [0, 0], y }) {
      const [a, b, flat, cols] = KIND[kind], L = loose[kind] ??= [];
      for (let i = 0; i < n; i++) {
        const t = R() * 2 * PI, d = r * R() ** .8, k = R(), px = x + cos(t) * d + dir[0] * k, pz = z + sin(t) * d + dir[1] * k, s = a + (b - a) * R() ** 3, h = kind === 'casing' ? .006 : s * flat * .5;
        L.push([px, (y ?? ground(px, pz)) + h + .012, pz, kind === 'casing' ? [.0055, .034, .0055] : [s, s * flat, s * range(.4, 1)], kind === 'casing' ? [PI / 2, R() * 6.28, 0] : [range(-.2, .2), R() * 6.28, range(-.2, .2)], pick(cols)]);
      }
    }
    function blot(x, z, r, dark, rgb, ragged = .35) {
      const n = 40, rings = [0, .35, .7, 1], id = [], q = R() * 50, y = ground(x, z);
      rings.forEach((u, j) => { id.push([]); for (let i = 0; i <= n; i++) { const a = i % n / n * 2 * PI, w = 1 + ragged * (sin(a * 3 + q) * .4 + sin(a * 7 + q * 2) * .35 + sin(a * 13 + q * 3) * .25); id[j].push(marks.vert(x + cos(a) * r * u * w, y, z + sin(a) * r * u * w, ...rgb, dark * [1, .85, .4, 0][j])); } });
      for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [id[j][i], id[j][i + 1], id[j + 1][i], id[j + 1][i + 1]]; marks.tri(a, b, c, b, d, c); }
    }
    function skid(P, { track = 1.55, w = .2, dark = .6 } = {}) {
      const c = new T.CatmullRomCurve3(P.map(p => V(p[0], 0, p[1]))), n = max(6, Math.ceil(c.getLength() / .5)), Q = c.getSpacedPoints(n);
      for (const s of track ? [-track / 2, track / 2] : [0]) { let last = null; Q.forEach((p, i) => {
        const e = Q[min(n, i + 1)].clone().sub(Q[max(0, i - 1)]).normalize(), nx = -e.z, nz = e.x, a = dark * min(1, i / n * 3) * range(.75, 1), y = ground(p.x, p.z);
        const row = [-.5, -.3, .3, .5].map((u, k) => marks.vert(p.x + nx * (s + u * w), y, p.z + nz * (s + u * w), .012, .012, .013, k % 3 ? a : 0));
        if (last) for (let k = 0; k < 3; k++) marks.tri(last[k], last[k + 1], row[k], last[k + 1], row[k + 1], row[k]); last = row; }); }
    }
    function car(type, o = {}) {
      const s = CARS.SHAPE[CARS.kind(type)], wreck = o.wreck || 0, y0 = o.y ?? ground(o.x, o.z), E = new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'), m = new T.Matrix4(), up = V(0, 0, 0);
      const flat = (o.flat || '').split(' ').filter(Boolean), sink = .075;
      if (flat.length && !o.flip) { let l = 0, f = 0; for (const t of flat) { f += t[0] === 'F' ? 1 : -1; l += t[1] === 'L' ? 1 : -1; } E.x += f * sink / 2 / (s.wb || s.L * .6); E.z -= l * sink / 2 / s.W; up.y -= sink * flat.length / 4; }
      if (o.flip) { const lie = o.flip === 'roof' ? PI : o.flip === 'left' ? -PI / 2 : PI / 2; m.makeRotationFromEuler(E).multiply(new T.Matrix4().makeRotationZ(lie)); up.y += o.flip === 'roof' ? s.H * (1 - wreck * .3 * min(1, s.crush ?? 1)) : s.W / 2 - .03; if (o.flip !== 'roof') up.add(V(o.flip === 'left' ? -s.H / 2 : s.H / 2, 0, 0).applyEuler(new T.Euler(0, o.ry || 0, 0))); }
      else m.makeRotationFromEuler(E);
      m.setPosition(o.x + up.x, y0 + up.y, o.z + up.z);
      const { flat: _f, flip: _p, holes: h, glass, x, z, y, rx, ry, rz, ...rest } = o; fleet.add(type, { ...rest, m });
      const at = (a, b, c) => V(a, b, c).applyMatrix4(m).toArray(), g = glass ?? min(1.2, wreck * 1.6);
      if (g) debris({ x: o.x, z: o.z, r: s.L * .55, n: 260 * g | 0, kind: 'glass', y: y0 }); if (wreck > .3) debris({ x: o.x, z: o.z, r: s.L * .6, n: 26 * wreck | 0, y: y0 });
      for (const t of flat) { const p = at((t[1] === 'L' ? 1 : -1) * s.W * .5, 0, (t[0] === 'F' ? 1 : -1) * (s.wb || s.L * .6) / 2); debris({ x: p[0], z: p[2], r: .7, n: 14, kind: 'rubber', y: y0 }); }
      if (h) punch(type, m, s, Array.isArray(h) ? h : [h, null], rest);
      return { at, m, size: s };
    }
    // Punctures: a ray at the real panel for each, so that none of them floats.
    function punch(type, m, s, [n, side], o) {
      const mesh = new T.Mesh(CARS.geo(CARS.kind(type), 0), K.mat.basic({ side: T.DoubleSide })), ray = new T.Raycaster(), SIDE = { left: [1, 0, 0], right: [-1, 0, 0], front: [0, 0, 1], back: [0, 0, -1], top: [0, 1, 0] }, N = Object.values(SIDE);
      for (let i = 0, tries = 0; i < n && tries < n * 4; tries++) {
        const d = side ? SIDE[side] : N[R() * 4 | 0], from = V(d[0] ? d[0] * 4 : range(-.42, .42) * s.W, d[1] ? 6 : range(.3, .8) * s.H, d[2] ? d[2] * 12 : range(-.44, .44) * s.L); ray.set(from, V(-d[0], -d[1], -d[2]));
        const hit = ray.intersectObject(mesh)[0]; if (!hit) continue; i++; const nn = hit.face.normal.clone(); if (nn.dot(ray.ray.direction) > 0) nn.negate();
        holes.push([hit.point.addScaledVector(nn, .004).applyMatrix4(m), nn.transformDirection(m), range(.012, .02)]);
      }
    }
    return {
      car, debris, skid, scorch: ({ x, z, r, dark = .85 }) => blot(x, z, r, dark, [.012, .011, .01]), stain: ({ x, z, r }) => blot(x, z, r, .6, [.02, .019, .018], .7),
      pit({ x, z, r = .8, stone = '#6d6a63' }) {
        blot(x, z, r * 1.7, .55, [.09, .085, .078]); blot(x, z, r, .95, [.02, .019, .017], .2); const L = loose.stone ??= [], y = ground(x, z), n = Math.round(14 + r * 8);
        for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + range(-.1, .1), d = r * range(.85, 1.08), k = r * range(.2, .36); L.push([x + cos(a) * d, y + k * .08, z + sin(a) * d, [k, k * .32, k * range(.6, 1)], [range(.2, .5), PI / 2 - a, range(-.2, .2)], stone]); }
        debris({ x, z, r: r * 2.6, n: 50 * r | 0, kind: 'stone' });
      },
      fire({ at, size = 1, n = 16 }) { for (let i = 0; i < n; i++) { const u = i / n, a = R() * 6.28, d = size * .45 * (1 - u) * R(); M.put([at[0] + cos(a) * d, at[1] + size * (.15 + 1.2 * u), at[2] + sin(a) * d], size * range(.5, .9) * (1 - u * .55), .2, .75, 1 - u * .3); } },
      smoke({ at, to = [6, 18, -2], size = 1, top = 8, n = 40, tone = .1, hot = 0 }) { M.plume(at, to, size, top, n, { tone, hot }); },
      sparks({ at, to = [0, 1, 0], n = 30, reach = 1.2 }) { const d = V(...to).normalize(); for (let i = 0; i < n; i++) { const e = d.clone().add(V(range(-.7, .7), range(-.7, .7), range(-.7, .7))).normalize(), u = reach * R() ** 1.5, a = V(...at).addScaledVector(e, u); streaks.push(a, a.clone().addScaledVector(e, .05 + .1 * R())); } },
      finish() {
        const out = {}, m4 = new T.Matrix4(), Q = new T.Quaternion(), c = new T.Color(); out.marks = marks.done(S, 'Marks on the road');
        for (const k in loose) { const L = loose[k], [name, o] = KIND[k][4], im = new T.InstancedMesh(k === 'casing' ? K.kit.shape.drum(6) : k === 'stone' ? K.kit.shape.chunk : K.kit.shape.blob, K.surface(name, o), L.length);
          L.forEach(([x, y, z, s, r, col], i) => { im.setMatrixAt(i, m4.compose(V(x, y, z), Q.setFromEuler(new T.Euler(...r, 'YXZ')), V(...s).multiplyScalar(k === 'casing' ? 1 : .6))); im.setColorAt(i, c.set(col)); });
          im.castShadow = k !== 'glass' && k !== 'casing'; im.receiveShadow = true; im.frustumCulled = false; im.name = 'Debris: ' + k; im.userData.noContact = true; S.add(im); out[k] = im; }
        if (holes.length) { const g = new T.CircleGeometry(1, 9), im = new T.InstancedMesh(g, K.std('#ffffff', .6, .3), holes.length * 2); holes.forEach(([p, n, r], i) => { Q.setFromUnitVectors(V(0, 0, 1), n); im.setMatrixAt(i * 2, m4.compose(p, Q, V(r * 1.9, r * 1.9, 1))); im.setColorAt(i * 2, c.set('#8b8e90')); im.setMatrixAt(i * 2 + 1, m4.compose(p.clone().addScaledVector(n, .002), Q, V(r, r, 1))); im.setColorAt(i * 2 + 1, c.set('#050505')); }); im.frustumCulled = false; im.name = 'Punctures'; im.userData.noContact = true; S.add(im); out.holes = im; }
        if (streaks.length) { const l = new T.LineSegments(new T.BufferGeometry().setFromPoints(streaks), K.fx.line('spark', { color: '#ffd08a', transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false })); l.name = 'Sparks'; S.add(l); out.sparks = l; }
        if (M.puffs.length) out.smoke = K.fx.billows(S, M.puffs, { name: 'Fire and smoke' });
        return out;
      },
    };
  }
  return { of, sheet, KIND };
})();
