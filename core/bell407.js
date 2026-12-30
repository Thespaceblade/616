// 616 | The Bell 407, a light helicopter, plain or armed. Drawn here from its published dimensions; no model is loaded.
//
//   BELL407.make(S, { x, y, z, ry, rx, rz, paint, armed, seed })   -> a THREE.Group in the scene, y at the foot of its skids, nose to +z
//     paint   the body's colour ('#30353a')          armed   guns and missile tubes on both sides (false)
//     burnt   0 to 1: soot, and no glass
//   and on the group
//     .guns      [Object3D, Object3D]   the muzzles, right (-x) first, +z the way they fire
//     .tubes     [Object3D, Object3D]   the missile tubes' mouths, likewise
//     .spin(t)   turns both rotors to second t; a scene that moves calls it, a still needs nothing
//     .size      [width over the skids, height, length with the rotors turning]
//
// Verified (Wikipedia, Skybrary): main rotor 10.67 m across, four blades; 12.70 m long with the rotors turning; 3.56 m high.
// Sources differ: fuselage 9.77 to 10.57 m (10.4 here), tail rotor 1.56 to 1.65 m (1.6 here). Judged: every curve in between, the skids' width.
// Armed: for Iron Man 3 the studio Scanline started from "a base Bell 407A model", a civil helicopter that "doesn't typically come equipped
// with side mounted machine guns" (Bryan Grill, artofvfx.com). The mounts, the guns' type, the tubes and the dark paint here are judged.
window.BELL407 = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, sign, abs, pow } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), SIDES = [-1, 1], cache = new Map();
  const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); }, keep = o => (K.shared ? K.shared(o) : o);
  const HUB = [0, 3.36, 0], TAIL = [.3, 2.42, -6.56], R = 5.335, r2 = .8;

  // One surface: triangles gathered from lofts, boxes and rods, with a colour for each part.
  class Part {
    constructor() { this.p = []; this.c = []; this.col = new T.Color('#fff'); }
    ink(c) { this.col.set(c); return this; }
    geo(g, m) { const q = g.index ? g.toNonIndexed() : g; if (m) q.applyMatrix4(m); const a = q.attributes.position.array; for (let i = 0; i < a.length; i++) this.p.push(a[i]); for (let i = 0; i < a.length; i += 3) this.c.push(this.col.r, this.col.g, this.col.b); return this; }
    box(x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) { return this.geo(new T.BoxGeometry(w, h, d), new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(1, 1, 1))); }
    rod(a, b, r0, r1 = r0, n = 10) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); return this.geo(new T.CylinderGeometry(r1, r0, L, n), new T.Matrix4().compose(A.add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); }
    // rings [{ z, y, w, h, p, x }]: half width, half height, roundness (2 an ellipse, more is squarer); only(u, v) leaves faces out
    loft(rings, n = 28, only = null) {
      const at = (q, i) => { const a = i / n * TAU, e = 2 / (q.p || 2.4), c = cos(a), s = sin(a); return [(q.x || 0) + q.w * sign(c) * pow(abs(c), e), q.y + q.h * sign(s) * pow(abs(s), e), q.z]; }, P = [];
      for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < n; i++) { if (only && !only((i + .5) / n, k)) continue; const a = at(rings[k], i), b = at(rings[k], i + 1), c = at(rings[k + 1], i + 1), d = at(rings[k + 1], i); P.push(...a, ...b, ...c, ...a, ...c, ...d); }
      if (!only) for (const [q, f] of [[rings[0], 1], [rings[rings.length - 1], 0]]) for (let i = 0; i < n; i++) { const a = at(q, i), b = at(q, i + 1), m = [q.x || 0, q.y, q.z]; P.push(...m, ...(f ? b : a), ...(f ? a : b)); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return this.geo(g);
    }
    // Normals are shared between faces that meet at less than about 40 degrees, so the body is smooth and its edges stay sharp.
    finish() {
      const g = new T.BufferGeometry(), p = this.p, n = new Float32Array(p.length), by = new Map(), face = []; const key = i => Math.round(p[i] * 500) + ',' + Math.round(p[i + 1] * 500) + ',' + Math.round(p[i + 2] * 500);
      for (let i = 0; i < p.length; i += 9) { const a = V(p[i], p[i + 1], p[i + 2]), f = V(p[i + 3], p[i + 4], p[i + 5]).sub(a).cross(V(p[i + 6], p[i + 7], p[i + 8]).sub(a)); face.push(f); for (let k = 0; k < 9; k += 3) { const q = key(i + k); if (!by.has(q)) by.set(q, []); by.get(q).push(f); } }
      for (let i = 0; i < p.length; i += 3) { const f = face[i / 9 | 0], u = f.clone().normalize(), s = V(); for (const o of by.get(key(i))) if (o.lengthSq() > 1e-14 && u.dot(o.clone().normalize()) > .76) s.add(o); s.normalize(); n[i] = s.x; n[i + 1] = s.y; n[i + 2] = s.z; }
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); return keep(g);
    }
  }

  // The cabin from the nose back, then the boom. The glass is the same skin a little further out, over the upper front and the doors.
  const HULL = [
    { z: 3.22, y: 1.12, w: .05, h: .05, p: 2 }, { z: 3.12, y: 1.13, w: .26, h: .2, p: 2.1 }, { z: 2.86, y: 1.17, w: .45, h: .35, p: 2.3 }, { z: 2.4, y: 1.27, w: .6, h: .52, p: 2.5 }, { z: 1.9, y: 1.43, w: .67, h: .72, p: 2.7 },
    { z: 1.35, y: 1.53, w: .7, h: .85, p: 3 }, { z: .6, y: 1.55, w: .7, h: .88, p: 3.2 }, { z: -.4, y: 1.55, w: .7, h: .87, p: 3.2 }, { z: -1.2, y: 1.58, w: .64, h: .78, p: 3 }, { z: -1.9, y: 1.68, w: .48, h: .58, p: 2.6 }, { z: -2.5, y: 1.78, w: .31, h: .38, p: 2.2 },
    { z: -3.2, y: 1.84, w: .235, h: .27, p: 2 }, { z: -5, y: 1.95, w: .185, h: .205, p: 2 }, { z: -6.75, y: 2.06, w: .13, h: .15, p: 2 }, { z: -7.1, y: 2.08, w: .06, h: .08, p: 2 },
  ];
  const lerp = (a, b, k) => a + (b - a) * k, ringAt = z => { let i = 0; while (i + 2 < HULL.length && HULL[i + 1].z > z) i++; const a = HULL[i], b = HULL[i + 1], k = (a.z - z) / (a.z - b.z); return { z, y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), p: lerp(a.p, b.p, k) }; };
  const skin = (z0, z1, n, out) => Array.from({ length: n + 1 }, (_, i) => { const q = ringAt(lerp(z0, z1, i / n)); return { ...q, w: q.w + out, h: q.h + out }; });

  function body() {
    const b = new Part().ink('#ffffff'); b.loft(HULL, 32);
    // the engine's cowling on the roof, its two intakes, the exhaust that turns up behind
    b.loft([{ z: 1.2, y: 2.36, w: .2, h: .06, p: 2.4 }, { z: .85, y: 2.48, w: .36, h: .24, p: 2.6 }, { z: .2, y: 2.56, w: .43, h: .36, p: 2.8 }, { z: -.8, y: 2.55, w: .43, h: .36, p: 2.8 }, { z: -1.7, y: 2.42, w: .36, h: .32, p: 2.6 }, { z: -2.5, y: 2.16, w: .2, h: .2, p: 2.2 }], 24);
    b.ink('#0c0d0e'); for (const s of SIDES) b.box(s * .43, 2.56, .32, .06, .24, .36); b.ink('#4b4640').rod([0, 2.6, -1.35], [0, 2.98, -1.66], .17, .16, 14); b.ink('#080808').rod([0, 2.975, -1.655], [0, 2.985, -1.664], .14, .14, 14);
    // the mast and the hub
    b.ink('#3a3d40').rod([0, 2.86, 0], HUB, .07, .06, 12).rod([0, 3.27, 0], [0, 3.47, 0], .2, .15, 16); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; b.rod([0, 3.36, 0], [cos(a) * .72, 3.38, sin(a) * .72], .075, .06, 8); }
    // the fin, above and below the boom, swept back; the tailplane with an upright plate at each end
    b.ink('#ffffff'); const fin = (list, x = 0, t = .05) => { const g = new T.ExtrudeGeometry(new T.Shape(list.map(([z, y]) => new T.Vector2(-z, y))), { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); g.rotateY(PI / 2); g.translate(x, 0, 0); b.geo(g); };
    fin([[-6.0, 2.1], [-6.92, 3.42], [-7.32, 3.42], [-6.98, 2.1]], 0, .075); fin([[-6.1, 2.06], [-6.98, 2.06], [-7.02, 1.2], [-6.68, 1.2]], 0, .06);
    b.box(0, 1.93, -4.45, 2.3, .045, .46); for (const s of SIDES) fin([[-4.05, 1.72], [-4.18, 2.36], [-4.72, 2.42], [-4.86, 1.66]], s * 1.16, .035);
    b.ink('#3a3d40').rod([0, TAIL[1], TAIL[2]], [TAIL[0], TAIL[1], TAIL[2]], .075, .06, 10).rod([0, 1.22, -6.86], [0, 1.04, -7.2], .022, .022, 7);
    // seams of the doors, a step, the aerials
    b.ink('#101214'); for (const s of SIDES) { for (const z of [1.42, .52, -.42]) b.box(s * .708, 1.42, z, .012, 1.02, .018); b.box(s * .71, .92, .5, .012, .018, 1.86); } b.rod([0, .7, 1.7], [0, .5, 1.62], .012).rod([0, 2.86, -.9], [0, 3.02, -.96], .012);
    // the skids: two tubes turned up in front, two bent cross tubes
    b.ink('#25282a'); for (const s of SIDES) { const x = s * 1.14; b.rod([x, .05, -1.55], [x, .05, 1.65], .045, .045, 10).rod([x, .05, 1.63], [x, .17, 1.98], .045, .04, 10).rod([x, .17, 1.97], [x, .36, 2.16], .04, .03, 10); for (const z of [.95, -.95]) b.rod([x, .06, z], [s * .82, .56, z], .042, .042, 10).rod([s * .83, .55, z], [s * .3, .78, z], .042, .042, 10); }
    return b;
  }
  // A beam through the cabin, on each side a gun of three barrels and under it two missile tubes.
  function arms(b) {
    b.ink('#1b1d1f').rod([-1.42, 1.02, .2], [1.42, 1.02, .2], .05, .05, 10); for (const s of SIDES) {
      b.ink('#1b1d1f').box(s * 1.08, 1.02, .2, .1, .16, .3).box(s * 1.2, 1.13, .12, .2, .2, .72).box(s * .94, 1.18, -.02, .24, .24, .38); b.ink('#2f3235'); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; b.rod([s * 1.2 + cos(a) * .042, 1.13 + sin(a) * .042, .46], [s * 1.2 + cos(a) * .042, 1.13 + sin(a) * .042, 1.36], .015, .015, 7); } b.rod([s * 1.2, 1.13, 1.2], [s * 1.2, 1.13, 1.25], .07, .07, 12);
      b.ink('#30342f'); for (const e of SIDES) b.rod([s * 1.2 + e * .11, .82, -.62], [s * 1.2 + e * .11, .82, .92], .09, .09, 14); b.ink('#1b1d1f').box(s * 1.2, .95, .16, .12, .1, .5); b.ink('#050505'); for (const e of SIDES) b.rod([s * 1.2 + e * .11, .82, .915], [s * 1.2 + e * .11, .82, .926], .074, .074, 14);
    } return b;
  }
  const glass = () => { const g = new Part().ink('#ffffff'); // u: 0 at +x, a quarter at the top, half at -x
    g.loft(skin(2.78, 1.5, 7, .012), 48, u => u > .055 && u < .445 && abs(u - .25) > .012); for (const [z0, z1] of [[1.36, .58], [.46, -.36]]) g.loft(skin(z0, z1, 3, .011), 48, u => u > .985 || u < .125 || u > .375 && u < .515); g.loft(skin(2.9, 2.35, 3, .012), 48, u => u > .72 && u < .775); return g; };

  // Four blades that turn too fast to see: a faint disc with a darker arc behind each blade.
  const discTex = () => once('disc', () => { const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.translate(N / 2, N / 2); g.fillStyle = 'rgba(24,26,28,.09)'; g.beginPath(); g.arc(0, 0, N * .497, 0, 7); g.fill(); for (let i = 0; i < 4; i++) for (let j = 0; j < 14; j++) { g.save(); g.rotate(i * PI / 2 - j * .016); g.fillStyle = `rgba(20,22,24,${j < 2 ? .55 : .15 * (1 - j / 14)})`; g.fillRect(N * .035, -N * .0125, N * .462, N * .025); g.restore(); } return keep(K.tex(c, true)); });
  const discMat = () => once('discMat', () => keep(K.mat({ map: discTex(), transparent: true, side: T.DoubleSide, depthWrite: false, roughness: .8 })));
  const paintMat = (paint, burnt) => once('paint' + paint + burnt, () => { const m = K.mat({ color: burnt ? new T.Color(paint).lerp(new T.Color('#0b0a09'), burnt) : paint, vertexColors: true, roughness: lerp(.42, .95, burnt), metalness: lerp(.3, .1, burnt), side: T.DoubleSide }); m.name = 'Bell 407 paint'; return keep(m); });
  const glassMat = () => once('glassMat', () => { const m = K.mat({ color: '#0d1316', roughness: .07, metalness: .55, side: T.DoubleSide }); m.envMapIntensity = 1.35; m.name = 'Bell 407 glass'; return keep(m); });

  function make(S, { x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, paint = '#30353a', armed = false, burnt = 0 } = {}) {
    const g = new T.Group(); g.name = 'Bell 407'; g.position.set(x, y, z); g.rotation.set(rx, ry, rz, 'YXZ');
    const add = (geo, m, name) => { const q = new T.Mesh(geo, m); q.name = name; q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    add(once('body' + armed, () => (armed ? arms(body()) : body()).finish()), paintMat(paint, burnt), 'Bell 407'); if (burnt < .5) add(once('glass', () => glass().finish()), glassMat(), 'Bell 407 glass');
    const disc = (rad, at, turn) => { const holder = new T.Group(), q = new T.Mesh(once('circle' + rad, () => { const c = new T.CircleGeometry(rad, 56); c.rotateX(-PI / 2); return keep(c); }), discMat()); q.name = 'Rotor'; q.renderOrder = 3; holder.position.set(...at); holder.rotation.set(...turn); holder.add(q); g.add(holder); return q; };
    const main = disc(R, [HUB[0], HUB[1] + .04, HUB[2]], [.03, 0, 0]), tail = disc(r2, TAIL, [0, 0, -PI / 2]); main.rotation.y = .5; tail.rotation.y = .3;
    g.spin = t => { main.rotation.y = .5 + t * 9; tail.rotation.y = .3 + t * 13; };   // slower than life, so the arcs do not flicker
    const mark = (n, p) => { const o = new T.Object3D(); o.name = n; o.position.set(...p); g.add(o); return o; }; g.guns = armed ? SIDES.map(s => mark(s < 0 ? 'gun_right' : 'gun_left', [s * 1.2, 1.13, 1.38])) : []; g.tubes = armed ? SIDES.map(s => mark(s < 0 ? 'tube_right' : 'tube_left', [s * 1.2, .82, .94])) : [];
    g.size = [2.37, 3.56, 12.7]; g.userData.kind = 'bell407'; if (S) S.add(g); return g;
  }
  return { make };
})();
