// 616 — A Deviant in Camden (Eternals, 2021), laid over the finished place (scenes/london.js, londonCamden).
//
// The moment: Kro has just come up out of the Regent's Canal at Sersi, Sprite and Dane Whitman. Sersi has softened the paving under
// him, he has sunk into it, and she is setting it hard round him. Next, in the film, she climbs to the bridge to draw him away from Dane, Kro
// breaks loose and follows, and Ikaris comes: that is later, so he has no slot here. In stills of the film he comes out over the lock gate behind
// Dane, and is caught beside a hoarding covered in posters; which stretch of the bank that is, is not certain. This stands on the towpath by the lower
// gates, in the open paving under the lamp, and there is no hoarding. What is broken, and where, was chosen for this set.
//
// The four are in core/cast-camden.js (CAMDEN.slot gives what a slot asks for). While a slot is empty the scene builds without that character and without what they cause: no softened paving without Sersi, no water running off Kro.
//
// The map loads it with londonCamden and shows the staged moment: the four, and ATTACK's levels. dev/camden.html sets its own. Without this file the place is as it was; a level of 0 leaves its part of the place alone.
//
//   LONDON.camdenEvent.use = { slots, levels, moment, view, period }     set before the scene is built, in place of the staged moment; what is left out comes from the layout below
//   slots    { name: { x, z, y?, ry?, scale?, pose?, figure, ... } }   figure: () => THREE.Object3D, or a promise of one: metres, +y up, front +z, origin on the
//            ground between the feet; null: empty. y: metres above (or below) the paving. ry: turned about +y. pose: for whoever makes the figure, handed to it as
//            figure({ name, pose }). A slot of your own name works too. A bad entry is reported once in the console and skipped.
//   levels   0 none .. 1 as designed, up to about 1.5. ATTACK is the staged moment; the layout's own are all 0.
//   moment   the second of the event's clock that the still shows (0: the water breaks). ?still=0 runs it, over and over every `period` seconds.
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, atan2, floor, round, sqrt } = Math, P = LONDON.parts, { frame, lerp, rnd, onWall, clamp } = P, V = (x, y, z) => new T.Vector3(x, y, z);

  // ------------------------------------------------------------------ the layout: everything that is a matter of place, look or time
  // The stage: u runs east along the quay from a point on its edge, v from the edge in across the towpath.
  const E = [55.03, 8.62], DU = [.8641, -.5034], DV = [-.5034, -.8641], at = (u, v) => [E[0] + DU[0] * u + DV[0] * v, E[1] + DU[1] * u + DV[1] * v], back = (x, z) => [(x - E[0]) * DU[0] + (z - E[1]) * DU[1], (x - E[0]) * DV[0] + (z - E[1]) * DV[1]], RY = atan2(-DU[1], DU[0]);
  const LEVELS = { splash: 0, wet: 0, paving: 0, quay: 0, brick: 0, railings: 0, gates: 0, lamps: 0, sparks: 0, furniture: 0, bridge: 0 };
  const LAYOUT = {
    slots: {
      // Sersi: her everyday clothes in London, not the green suit. About 1.75 m. Reaching down, a palm on the paving at `touch` (metres to her own left, in front).
      // She crouches with a hand to the ground in the film too. Drives the softened and set paving, and the light at her hand.
      sersi: { x: 50.4, z: 5.3, ry: 1.48, figure: null, pose: 'touching the ground', touch: [.1, .62], label: 'Sersi' },
      // Sprite: her everyday clothes; the size of a girl of about twelve. Standing, behind Sersi. Her illusions come later in the fight, so she drives nothing here.
      sprite: { x: 49.5, z: 4.1, ry: 1.25, figure: null, pose: 'standing back', label: 'Sprite' },
      // Dane Whitman: his ordinary clothes, no Black Knight armor or sword. He has no part in the fight. Drives nothing.
      dane: { x: 49.0, z: 6.3, ry: 1.7, figure: null, pose: 'standing back', label: 'Dane Whitman' },
      // Kro as he first appears: the large beast, before he takes a man's shape. Facing Sersi, `y` sunk into the paving. sunk: what of him is in the ground, in his
      // own metres [to his left, forward, radius]; a figure can bring its own as userData.sunk. Drives where the paving rings, and the water that runs off him.
      kro: { x: 54.2, z: 5.65, ry: -1.35, y: -.32, figure: null, pose: 'caught in the paving, straining forward', sunk: [[.5, .85, .2], [-.5, .85, .2], [.45, -.75, .2], [-.45, -.75, .2]], label: 'Kro' },
    },
    levels: LEVELS, moment: 1.15, period: 9, view: 'attack',
    // his way out of the water: where it breaks, and where he comes over the edge
    out: { u: .9, v: -1.9, size: 6.5, start: .3 }, over: .8,
    change: { path: .42, pools: [[0, 0, 1.75], [.7, -.9, 1.1]], soft: { at: -.75, speed: 6 }, set: { at: .42, speed: 3.6 } },     // pools: from Kro's slot, in u and v
    lamp: [47.5, 9.4], lean: [-.16, .1],
    tall: { p: [52, 3.4, -3.2], t: [52.9, 1.7, 6.4], fov: 72 },       // the first view on an upright screen
    views: {
      attack: { p: [49.9, 3.1, -.7], t: [52.5, 1.6, 7.7], fov: 48 }, side: { p: [52.6, 3.2, -1], t: [53, 1.4, 7.4], fov: 62 }, water: { p: [58.5, 3.3, 17.5], t: [53.2, 1.6, 5.6], fov: 55 }, gate: { p: [52, 3.4, 17.5], t: [53.5, 1.5, 6], fov: 52 },
      paving: { p: [51.7, 3.1, 2.7], t: [54.6, 1.1, 7.2], fov: 60 }, wall: { p: [50.6, 2.5, 4.2], t: [46.9, 2, 6.2], fov: 56 }, railing: { p: [47.8, 2.9, 14.5], t: [44.6, 1.6, 12.4], fov: 60 }, bridge: { p: [83.5, 5.4, -1.2], t: [78.2, 3.8, 2.8], fov: 58 },
    },
  };
  const ATTACK = { splash: 1, wet: 1, paving: 1, quay: 1, brick: 1, railings: 1, gates: 1, lamps: 1, sparks: 1, furniture: 1, bridge: 0 };

  // ------------------------------------------------------------------ changing what is already built (districts/london.js Solids, before they become meshes)
  const box = (M, lo, hi) => { const b = { M, inv: M.clone().invert(), lo, hi, w0: [1e9, 1e9, 1e9], w1: [-1e9, -1e9, -1e9] }; for (let i = 0; i < 8; i++) { const p = V(i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]).applyMatrix4(M).toArray(); for (let a = 0; a < 3; a++) { b.w0[a] = min(b.w0[a], p[a]); b.w1[a] = max(b.w1[a], p[a]); } } return b; };
  const stand = (x, y, z, ry = 0, rx = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1));
  // Triangles of a mesh's four arrays that lie in a box are taken out; one that crosses its side is cut there, and the part outside stays.
  function cut(s, b) {
    const { p, n, u, c } = s, A = [[p, 3], [n, 3], [u, 2], [c, 3]], out = [], v = V();
    const read = i => { const q = []; for (const [a, k] of A) for (let j = 0; j < k; j++) q.push(a[i * k + j]); v.set(q[0], q[1], q[2]).applyMatrix4(b.inv); q.push(v.x, v.y, v.z); return q; };
    for (let t = p.length / 9 - 1; t >= 0; t--) {
      const o = t * 9; let miss = false; for (let a = 0; a < 3 && !miss; a++) { const x = p[o + a], y = p[o + 3 + a], z = p[o + 6 + a]; miss = max(x, y, z) < b.w0[a] || min(x, y, z) > b.w1[a]; } if (miss) continue;
      let poly = [read(t * 3), read(t * 3 + 1), read(t * 3 + 2)]; const rest = [];
      for (let a = 0; a < 3 && poly.length; a++) for (const [d, e] of [[1, b.lo[a]], [-1, -b.hi[a]]]) {      // d q[11 + a] >= e is inside
        const I = [], O = []; poly.forEach((q, i) => { const r = poly[(i + 1) % poly.length], x = d * q[11 + a] - e, y = d * r[11 + a] - e; (x >= 0 ? I : O).push(q); if (x >= 0 !== y >= 0) { const k = x / (x - y), m = q.map((w, j) => w + (r[j] - w) * k); I.push(m); O.push(m); } });
        if (O.length > 2) rest.push(O); poly = I; if (!poly.length) break; }
      if (poly.length < 3) continue; const last = p.length / 9 - 1;
      for (const [a, k] of A) { if (t !== last) for (let j = 0; j < 3 * k; j++) a[t * 3 * k + j] = a[last * 3 * k + j]; a.length -= 3 * k; }
      for (const q of rest) for (let i = 1; i + 1 < q.length; i++) for (const w of [q[0], q[i], q[i + 1]]) out.push(w);
    }
    for (const w of out) { let j = 0; for (const [a, k] of A) for (let i = 0; i < k; i++) a.push(w[j++]); }
  }
  // Points of a solid are moved: f(v, normal) for all from index `from` on, or for those in a box.
  function move(s, where, f) { const { p, n } = s, a = V(), b = V(), from = typeof where === 'number' ? where : 0, w = where.w0 && where; for (let i = from; i < p.length; i += 3) { if (w && (p[i] < w.w0[0] || p[i] > w.w1[0] || p[i + 2] < w.w0[2] || p[i + 2] > w.w1[2] || p[i + 1] < w.w0[1] || p[i + 1] > w.w1[1])) continue; a.set(p[i], p[i + 1], p[i + 2]); b.set(n[i], n[i + 1], n[i + 2]); f(a, b); p[i] = a.x; p[i + 1] = a.y; p[i + 2] = a.z; n[i] = b.x; n[i + 1] = b.y; n[i + 2] = b.z; } }
  const turn = (M, N = new T.Matrix3().setFromMatrix4(M)) => (a, b) => { a.applyMatrix4(M); b.applyMatrix3(N).normalize(); };
  const place = (s, M, f) => { const o = s.m; s.m = M; f(s); s.m = o; };
  // a lump of cut stone: a block with its corners knocked about
  function lump(s, M, w, h, d, seed, rough = .25) { place(s, M, () => { const Q = []; for (let i = 0; i < 8; i++) Q.push([(i & 1 ? .5 : -.5) * w * (1 - rough * rnd(seed + i)), (i & 2 ? 1 : 0) * h * (1 - rough * (i & 2 ? rnd(seed + i * 3) : 0)), (i & 4 ? .5 : -.5) * d * (1 - rough * rnd(seed + i * 7))]); for (const [a, b, c, e] of [[4, 5, 7, 6], [1, 0, 2, 3], [5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4]]) s.quad(Q[a], Q[b], Q[c], Q[e]); }); }

  // ------------------------------------------------------------------ torn brickwork
  // In a wall's own plane (a to b left to right from outside; x along it, y world height): three claws raked down across x0..x1, y0..y1. The face is cut out and
  // laid again brick by brick, each whole, broken off or gone; the bricks keep to the courses of the wall's own picture.
  function tear(k, a, b, r, col, amount, seed = 1) {
    if (amount <= 0) return []; const w = .225, h = .075, L = hypot(b[0] - a[0], b[1] - a[1]), dx = -(b[0] - a[0]) / L, dz = -(b[1] - a[1]) / L, [x0, , x1] = r, [y0, y1] = [r[1], r[3]].map(y => round(y / h) * h), s0 = b[0] * dx + b[1] * dz, gone = [], s = k.brick, A = min(1.5, amount);
    const nx = -dz, nz = dx;   // left to right from outside is b to a, so that is the way x runs
    onWall(k, a, b, () => {
      const M = s.m.clone(); cut(s, box(M, [x0, y0, -.02], [x1, y1, .02])); s.tint('#8a6d4c', .75); s.quad([x0, y0, -.085], [x1, y0, -.085], [x1, y1, -.085], [x0, y1, -.085]); s.tint('#2c241d'); s.quad([x1, y0, -.09], [x0, y0, -.09], [x0, y1, -.09], [x1, y1, -.09]); s.quad([x0, y1 + .002, 0], [x1, y1 + .002, 0], [x1, y1 + .002, -.09], [x0, y1 + .002, -.09]); s.tint('#8a6d4c', .75); for (const [p, q] of [[[x0, y0], [x0, y1]], [[x1, y1], [x1, y0]], [[x1, y0], [x0, y0]], [[x0, y1], [x1, y1]]]) s.quad([p[0], p[1], 0], [p[0], p[1], -.085], [q[0], q[1], -.085], [q[0], q[1], 0]);
      const W = x1 - x0, H = y1 - y0, hit = (x, y) => { let m = 0; const t = (y1 - y) / H; for (let i = 0; i < 3; i++) { const c = x0 + W * (.15 + .21 * i + .28 * t + .02 * sin(t * 5 + i)), top = .03 + .12 * rnd(seed + i), end = .74 + .22 * rnd(seed + i * 3), wd = .1 * A * sin(PI * clamp((t - top) / (end - top), 0, 1)) ** .5; m = max(m, 1.3 - max(0, abs(x - c) - .03) / max(.01, wd) * .8); } return m + (rnd(floor(x * 9) + floor(y * 14) * 17 + seed) - .5) * .22; };
      for (let j = Math.ceil(y0 / h - .001); j * h < y1 - .01; j++) for (let i = 3 * floor((x0 + s0) / w) - 3; ; i++) { const q = (i / 3 + (j % 2 ? 0 : .5)) * w - s0, xa = max(x0, q), xb = min(x1, q + w / 3), ya = max(y0, j * h), yb = min(y1, (j + 1) * h); if (q > x1) break; if (xb - xa < .015) continue;
        const m = hit((xa + xb) / 2, (ya + yb) / 2), e = i * 31 + j * 7 + seed; if (m > .8) { if (rnd(e) < .9) { gone.push([(xa + xb) / 2, (ya + yb) / 2]); if (rnd(e + 1) < .55) { s.tint(col, .5); lump(s, M.clone().multiply(stand((xa + xb) / 2, ya, -.075, 0)), xb - xa, h * .9, .05, e, .5); } continue; } }
        const d = m > .3 ? -.008 - .045 * rnd(e + 2) : 0, g = m > .3 ? .5 + .25 * rnd(e + 3) : 1; s.tint(m > .3 ? '#c49a66' : col, m > .3 ? g * 1.35 : 1);
        if (d) { const c = (.5 - rnd(e + 4)) * .05, f = (.5 - rnd(e + 5)) * .05; s.quad([xa, ya, d + c], [xb, ya, d - c], [xb, yb, d - c + f], [xa, yb, d + c + f]); s.tint(col, .5); s.quad([xa, yb, d + c + f], [xb, yb, d - c + f], [xb, yb, -.085], [xa, yb, -.085]); s.quad([xa, ya, -.085], [xb, ya, -.085], [xb, ya, d - c], [xa, ya, d + c]); s.quad([xb, ya, d - c], [xb, ya, -.085], [xb, yb, -.085], [xb, yb, d - c + f]); s.quad([xa, ya, -.085], [xa, ya, d + c], [xa, yb, d + c + f], [xa, yb, -.085]); }
        else { s.quad([xa, ya, 0], [xb, ya, 0], [xb, yb, 0], [xa, yb, 0]); s.tint(col, .45); s.quad([xa, yb, 0], [xb, yb, 0], [xb, yb, -.085], [xa, yb, -.085]); s.quad([xa, ya, -.085], [xb, ya, -.085], [xb, ya, 0], [xa, ya, 0]); s.quad([xb, ya, 0], [xb, ya, -.085], [xb, yb, -.085], [xb, yb, 0]); s.quad([xa, ya, -.085], [xa, ya, 0], [xa, yb, 0], [xa, yb, -.085]); } }
    });
    return gone.map(([x, y]) => [b[0] + dx * x + nx * .1, y, b[1] + dz * x + nz * .1, nx, nz]);
  }
  // bricks and bits of brick on the ground at the foot of it, thrown the way n points
  function spill(k, x, z, [nx, nz], n, col, H, seed, reach = 1.2) { for (let i = 0; i < n; i++) { const r = K_(seed, i), d = .12 + reach * r(0) ** 1.6, a = (r(1) - .5) * 2.4, X = x + nx * d - nz * a * (.5 + d * .5), Z = z + nz * d + nx * a * (.5 + d * .5), big = r(2) < .45; if (k.water(X, Z)) continue; k.brick.tint(col, .55 + .6 * r(3)); lump(k.brick, stand(X, H(X, Z) - .005, Z, r(4) * 6.3, r(5) < .3 ? PI / 2 * .9 : (r(5) - .5) * .3, (r(6) - .5) * .4), big ? .21 : .05 + .08 * r(7), big ? .065 : .03 + .04 * r(8), big ? .1 : .05 + .05 * r(9), seed + i, big ? .12 : .5); } }
  const K_ = (seed, i) => j => rnd(seed * 13.7 + i * 5.31 + j * 1.77);

  // ------------------------------------------------------------------ iron that has been leant on
  // Railings like the place's own, along a to b, pushed out of line by push(t, y) -> [sideways, down, along]
  function bent(k, a, b, y, o, push) {
    const p = k.paint, L = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, X = (t, h) => { const [s, d, l] = push(t, h); return [lerp(a[0], b[0], t) - dz * s + dx * l, y(t) + h - d, lerp(a[1], b[1], t) + dx * s + dz * l]; }, N = 14, h = o.h;
    p.tint(o.col); for (const [v, w, q] of o.rails) for (let i = 0; i < N; i++) if (!o.gap || abs((i + .5) / N - o.gap) > .055 || v < h * .5) p.bar(X(i / N, v), X((i + 1) / N, v), w, q);
    for (const t of o.posts) { for (let i = 0; i < 4; i++) p.bar(X(t, h * i / 4 * 1.08), X(t, h * (i + 1) / 4 * 1.08), .055); if (o.white) { p.tint('#e8e4d8'); p.bar(X(t, h * 1.09), X(t, h * 1.145), .07); p.tint(o.col); } }
    if (o.gapBars) { const n = round(L / o.gapBars); for (let q = 1; q < n; q++) { const t = q / n, r = rnd(q * 3.3 + 5); if (o.posts.some(v => abs(v - t) < .3 / n)) continue; const loose = abs(push(t, h)[0]) > .2 && r < .4, top = loose ? .75 * h : h; let last = X(t, .14); for (let i = 1; i < 4; i++) { const f = i / 3, v = X(t, lerp(.14, top, f)); if (loose) { v[0] += (r - .2) * .7 * f * f; v[2] += (rnd(q) - .5) * .5 * f * f; } p.bar(last, v, .02); last = v; } } }
  }

  // ------------------------------------------------------------------ bits that fly: sparks, drops and drips, each a streak worked out from the clock
  function bits(S, list, clock, period, light, name) {
    if (!list.length) return; const g = new T.InstancedBufferGeometry(), F = (a, n) => new T.InstancedBufferAttribute(new Float32Array(a), n); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = list.length;
    g.setAttribute('b0', F(list.flatMap(b => [...b.p, b.born]), 4)); g.setAttribute('b1', F(list.flatMap(b => [...b.v, b.life]), 4)); g.setAttribute('b2', F(list.flatMap(b => [b.size, b.floor, b.trail ?? .03, b.every || period]), 4)); g.setAttribute('b3', F(list.flatMap(b => b.col), 3));
    const U = { uT: { value: 0 }, ...T.UniformsUtils.clone(T.UniformsLib.fog) }, m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: true, side: T.DoubleSide, blending: light ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: `attribute vec4 b0, b1, b2; attribute vec3 b3; uniform float uT; varying vec4 vC; varying vec2 vQ;
        #include <common>
        #include <logdepthbuf_pars_vertex>
        #include <fog_pars_vertex>
        vec3 way(float a) { return b0.xyz + b1.xyz * a - vec3(0., 4.905 * a * a, 0.); }
        void main() { float a = mod(uT - b0.w, b2.w), on = step(a, b1.w); vec3 q = way(a), v = b1.xyz - vec3(0., 9.81 * a, 0.); if (q.y < b2.y) on = 0.;
          vec3 tail = way(max(0., a - b2.z)), e = normalize(cameraPosition - q), s = normalize(cross(v + vec3(1e-3), e)) * b2.x, w = mix(tail, q, position.y) + s * position.x + normalize(v + vec3(0., 1e-3, 0.)) * b2.x * (position.y * 2. - 1.);
          float k = a / b1.w; vC = vec4(b3 * ${light ? '(1. - k * k * .9)' : '1.'}, on * ${light ? '1.' : '(1. - .7 * k)'}); vQ = vec2(position.x, position.y * 2. - 1.); vec4 mvPosition = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mvPosition; if (on < .5) gl_Position = vec4(2., 2., 2., 1.);
          #include <logdepthbuf_vertex>
          #include <fog_vertex>
        }`,
      fragmentShader: `varying vec4 vC; varying vec2 vQ;
        #include <common>
        #include <logdepthbuf_pars_fragment>
        #include <fog_pars_fragment>
        void main() {
          #include <logdepthbuf_fragment>
          float r = max(abs(vQ.x), smoothstep(.6, 1., abs(vQ.y))); gl_FragColor = vec4(vC.rgb, vC.a * (1. - r * r) * ${light ? '1.' : '.55'});
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          #include <fog_fragment>
        }` }));
    m.frustumCulled = false; m.name = name; m.renderOrder = 7; m.userData.keep = m.userData.noContact = m.userData.dynamic = true; S.scene.add(m); S.up(t => { U.uT.value = clock(t); }); return m;
  }

  // ------------------------------------------------------------------ the towpath
  // The ground of the stage is cut out of the place's own and laid again in the same material, with a vertex every 7.5 cm where Sersi makes it flow, if she is there, and 11 cm if not: broken, wet, or softened. dm: r where the
  // setts are gone, g cracks, b wet.
  const STAGE = [-6.5, 0, 5.3, 8.3];
  function plan(L, set) {
    const [u0, v0, u1, v1] = STAGE, px = 128, c = document.createElement('canvas'); c.width = round((u1 - u0) * px); c.height = round((v1 - v0) * px); const g = c.getContext('2d', { willReadFrequently: true }), R = K.rng(1407); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.scale(px, px); g.translate(-u0, -v0); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    const blob = (u, v, r, n, col, rough) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = r * (1 - rough + 2 * rough * R()); g[i ? 'lineTo' : 'moveTo'](u + cos(a) * q, v + sin(a) * q); } g.closePath(); g.fill(); };
    const crack = (u, v, a, len, w) => { let x = u, y = v; for (let d = 0; d < len;) { const s = .1 + .16 * R(), X = x + cos(a) * s, Y = y + sin(a) * s; g.strokeStyle = '#00ff00'; g.lineWidth = w * (1 - .8 * d / len); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); if (R() < .16 && len > .7) crack(X, Y, a + (R() < .5 ? -1 : 1) * (.5 + .6 * R()), len * .35, w * .6); a += (R() - .5) * .75; d += s; x = X; y = Y; } };
    const a = L.paving, o = set.over; if (a > 0) {
      blob(o, .55, .5 * a, 13, '#ff0000', .25); blob(o + .55, .95, .3 * a, 9, '#ff0000', .3); blob(o - .6, .8, .22 * a, 8, '#ff0000', .3);
      for (let i = 0; i < 13; i++) crack(o + (R() - .5) * .5, .6 + R() * .3, .1 + i / 12 * 2.9 + (R() - .5) * .3, (1 + 2 * R()) * a, .035 * min(1.2, a)); for (let i = 0; i < 3; i++) { const r = (.8 + .5 * i) * a, s = R() * .6 + .3; g.strokeStyle = '#00ff00'; g.lineWidth = .014; for (let q = s; q < s + 1.7; q += .13) { g.beginPath(); g.moveTo(o + cos(q) * r, .5 + sin(q) * r * .9); g.lineTo(o + cos(q + .13) * r * (1 + .05 * (R() - .5)), .5 + sin(q + .13) * r * .9); g.stroke(); } }
      // claws through the setts, in from the edge
      for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) { const u = o + (s ? 1.25 : -1.5) + i * .15, l = (.8 + .5 * R()) * a, q = (s ? -.25 : -.1); g.strokeStyle = '#ff6000'; let x = u, y = .5 + .1 * R(); for (let j = 0; j < 9; j++) { g.lineWidth = .07 * sin(PI * (j + .7) / 9.6) + .01; g.beginPath(); g.moveTo(x, y); x += q * l / 9; y += l / 9; g.lineTo(x, y); g.stroke(); } } }
    if (L.wet > 0) { const w = min(1, L.wet), B = (u, v, r, s) => { const q = g.createRadialGradient(u, v, 0, u, v, r), b = round(255 * w * s); q.addColorStop(0, `rgb(0,0,${b})`); q.addColorStop(.72, `rgb(0,0,${round(b * .8)})`); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(u - r, v - r, 2 * r, 2 * r); };
      for (let i = 0; i < 34; i++) { const t = R(); B(o + (R() - .5) * (1.6 + 2.4 * t), .2 + 3.6 * t, (.35 + .5 * R()) * L.wet, .55); } for (let i = 0; i < 190; i++) { const d = R() ** .8 * 4.8 * L.wet, q = R() * PI, t = R(); B(o + cos(q) * d * 1.15, .1 + sin(q) * d, .05 + .2 * t * t, .34 + .3 * t); } for (let i = 0; i < 12; i++) B(o + (R() - .5) * 5.5, .3 + R() * 2.6, .28 + .3 * R(), .5); }
    return c;
  }
  function towpath(k, S, L, set) {
    const G = S.scene.children.find(m => m.name === 'Ground'), g = G.geometry, D = k.D.g, [u0, v0, u1, v1] = STAGE, up = g.attributes.normal, H = k.H, grid = (x, z, f) => { const a = (x - D.x0) / D.cell, b = (z - D.z0) / D.cell, i = floor(a), j = floor(b), s = a - i, t = b - j, q = (i, j) => f(j * D.nx + i); return s + t < 1 ? q(i, j).multiplyScalar(1 - s - t).addScaledVector(q(i + 1, j), s).addScaledVector(q(i, j + 1), t) : q(i + 1, j + 1).multiplyScalar(s + t - 1).addScaledVector(q(i, j + 1), 1 - s).addScaledVector(q(i + 1, j), 1 - t); }, [X0, Z0, X1, Z1] = k.D.win;
    { const q = { p: [], n: [], u: [], c: [] }, pos = g.attributes.position, uv = g.attributes.uv, B = box(stand(E[0], 0, E[1], RY), [u0, -9, -v1], [u1, 9, -v0]), ix = [], near = i => pos.getX(i) > B.w0[0] - 4 && pos.getX(i) < B.w1[0] + 4 && pos.getZ(i) > B.w0[2] - 4 && pos.getZ(i) < B.w1[2] + 4, src = g.index.array;
      for (let i = 0; i < src.length; i += 3) { const t = [src[i], src[i + 1], src[i + 2]]; if (!t.some(near)) { ix.push(...t); continue; } for (const v of t) { q.p.push(pos.getX(v), pos.getY(v), pos.getZ(v)); q.n.push(up.getX(v), up.getY(v), up.getZ(v)); q.u.push(uv.getX(v), uv.getY(v)); q.c.push(0, 0, 0); } }
      cut(q, B); const n = pos.count, join = (a, b, s) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return new T.BufferAttribute(o, s); }, h = new T.BufferGeometry(); h.setAttribute('position', join(pos.array, q.p, 3)); h.setAttribute('normal', join(up.array, q.n, 3)); h.setAttribute('uv', join(uv.array, q.u, 2)); for (let i = 0; i < q.p.length / 3; i++) ix.push(n + i); h.setIndex(ix); G.geometry = h; g.dispose(); }
    const c = plan(L, set), W = c.width, Hh = c.height, px = c.getContext('2d').getImageData(0, 0, W, Hh).data, dm = (u, v, ch) => px[4 * (clamp(floor((v - v0) / (v1 - v0) * Hh), 0, Hh - 1) * W + clamp(floor((u - u0) / (u1 - u0) * W), 0, W - 1)) + ch] / 255;
    // a vertex every 7.5 cm where Sersi's change moves the ground (set.flow: from and to in u, then in v), one every 16 cm round it
    const lines = (a, b, c, d) => { const l = [a], to = (e, w) => { const s = l[l.length - 1], n = Math.ceil((e - s) / w - .01); for (let i = 1; i <= n; i++) l.push(lerp(s, e, i / n)); }; c = clamp(c, a, b); d = clamp(d, c, b); to(c, .16); to(d, .075); to(b, .16); return l; }, even = (a, b) => { const n = round((b - a) / .11); return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)); }, us = set.flow ? lines(u0, u1, set.flow[0], set.flow[1]) : even(u0, u1), vs = set.flow ? lines(v0, v1, set.flow[2], set.flow[3]) : even(v0, v1), nu = us.length - 1, nv = vs.length - 1;
    const p = [], n = [], uv = [], ix = [], o = set.over, a = L.paving, nrm = V(), dip = (u, v) => { if (a <= 0) return 0; const r = hypot(u - o, v - .5) / a, e = min(1, min(u - u0, u1 - u, v1 - v) / .4); return e * (-.06 * a * Math.exp(-r * r * 1.6) + .035 * a * Math.exp(-(((r - 1.05) / .28) ** 2)) * (.6 + .8 * rnd(floor(u * 5) + floor(v * 8) * 31)) - .045 * dm(u, v, 0)); };
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = us[i], v = vs[j], [x, z] = at(u, v); p.push(x, H(x, z) + dip(u, v), z); nrm.copy(grid(x, z, q => V(up.getX(q), up.getY(q), up.getZ(q)))).normalize(); n.push(nrm.x, nrm.y, nrm.z); uv.push((x - X0) / (X1 - X0), 1 - (z - Z0) / (Z1 - Z0)); if (i && j) { const q = j * (nu + 1) + i, r = q - nu - 1; ix.push(r - 1, r, q, r - 1, q, q - 1); } }
    const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(p, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); h.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); h.setIndex(ix);
    const m = G.material.clone(), was = G.material.onBeforeCompile, wasKey = G.material.customProgramCacheKey(), t = K.tex(c, false); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; t.flipY = false; t.needsUpdate = true; m.name = 'Towpath';
    m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.uniforms.uDm = { value: t }; sh.vertexShader = 'varying vec2 vSt;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvSt = vec2((dot(position.xz - vec2(${E}), vec2(${DU})) - ${u0.toFixed(2)}) / ${(u1 - u0).toFixed(2)}, (dot(position.xz - vec2(${E}), vec2(${DV})) - ${v0.toFixed(2)}) / ${(v1 - v0).toFixed(2)});`);
      sh.fragmentShader = 'varying vec2 vSt; uniform sampler2D uDm; vec4 dmg; float wetn;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          dmg = texture2D(uDm, vSt); 
          #ifdef TRANSMUTED
            dmg.rg *= 1. - tms.x; dmg.b *= 1. - .7 * tms.x;      // where the ground has flowed there are no cracks left
          #endif
          float grit = texture2D(uN, vGW.xz * 5.1).r / .64; vec3 bed = vec3(.115, .085, .058) * grit * grit * (.6 + .5 * texture2D(uN, vGW.xz * 1.3).r / .64);
          float edge = smoothstep(.25, .6, dmg.r + (grit - 1.) * .35), low = 1. - texture2D(uC, vGW.xz / 1.7).r / .8; diffuseColor.rgb = mix(diffuseColor.rgb, bed, edge); diffuseColor.rgb *= 1. - .82 * smoothstep(.2, .75, dmg.g) * (1. - edge);
          wetn = smoothstep(.12, .7, dmg.b + low * .25 * step(.02, dmg.b)); diffuseColor.rgb *= 1. - .4 * wetn;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, mix(.34, .07, smoothstep(.55, .95, wetn)), wetn);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          if (wetn > .01 || dmg.r + dmg.g > .02) { const float e = .008; vec2 q = vGW.xz / 1.7; float s0 = texture2D(uC, q).r, k = .05 * wetn * (1. - .8 * smoothstep(.6, 1., wetn)); vec2 d = vec2(texture2D(uC, q + vec2(e, 0.)).r - s0, texture2D(uC, q + vec2(0., e)).r - s0) / (e * 1.7) * k * .35;
            vec2 o = vec2(.6 / ${W}., .6 / ${Hh}.); vec2 r = vec2(texture2D(uDm, vSt + vec2(o.x, 0.)).r - texture2D(uDm, vSt - vec2(o.x, 0.)).r, texture2D(uDm, vSt + vec2(0., o.y)).r - texture2D(uDm, vSt - vec2(0., o.y)).r) * -1.1; d += r.x * vec2(${DU}) + r.y * vec2(${DV});
            normal = normalize(normal - (viewMatrix * vec4(d.x, 0., d.y, 0.)).xyz); }`); };
    m.customProgramCacheKey = () => wasKey + '-towpath';
    const mesh = new T.Mesh(h, m); mesh.name = 'Ground'; mesh.receiveShadow = true; mesh.userData.keep = true; S.add(mesh); return { mesh, dm, y: (x, z) => { const [u, v] = back(x, z); return H(x, z) + (u > u0 && u < u1 && v > v0 && v < v1 ? dip(u, v) : 0); } };
  }

  // ------------------------------------------------------------------ the event
  const bad = (who, why) => console.error(`Camden event, ${who}: ${why}. Skipped.`);
  async function build(k, S) {
    const over = LONDON.camdenEvent.use || (window.CAMDEN ? { slots: Object.fromEntries(Object.keys(LAYOUT.slots).map(n => [n, { figure: CAMDEN.slot(n) }])), levels: ATTACK } : {}), set = { ...LAYOUT, ...over, slots: {}, levels: { ...LEVELS } }, few = window.LOOK && LOOK.state.tier !== 'full';
    for (const [n, v] of Object.entries(over.levels || {})) if (!(n in LEVELS)) bad(`level "${n}"`, 'there is no such level'); else if (!(v >= 0)) bad(`level "${n}"`, `${v} is not a number from 0 up`); else set.levels[n] = min(2, v);
    const L = set.levels, view = set.views[LONDON.spot] || !SC.londonCamden.spots.includes(LONDON.spot) && set.views[set.view];

    // ---- who is here
    const who = {}; for (const n of new Set([...Object.keys(LAYOUT.slots), ...Object.keys(over.slots || {})])) {
      const s = { ...LAYOUT.slots[n], ...(over.slots || {})[n] }; if (!s.figure) continue;
      try { if (![s.x, s.z, s.ry ?? 0, s.y ?? 0, s.scale ?? 1].every(Number.isFinite)) throw new Error('x, z, y, ry and scale must be numbers'); if (typeof s.figure !== 'function') throw new Error('figure must be a function'); const g = await s.figure({ name: n, pose: s.pose, S }); if (!g?.isObject3D) throw new Error('figure gave no Object3D'); s.g = new T.Group(); s.g.add(g); s.own = g; s.g.name = s.label || n; who[n] = s; } catch (e) { bad(`slot "${n}"`, e.message); }
    }
    const some = Object.values(L).some(v => v > 0); if (!some && !Object.keys(who).length) return;
    if (view) { S.cam = view === set.views.attack && innerWidth < innerHeight * .8 ? set.tall : view; k.eye = S.cam.p; S.opening = false; }     // opening: this camera is the event's own, not to be moved back like the place's
    const clock = t => { const e = t + set.moment - (S.still ?? 1); return e < 0 ? e : (e + 1) % set.period - 1; }, up = f => S.up(t => f(clock(t))), H0 = k.H, KRO = { ...LAYOUT.slots.kro, ...(over.slots || {}).kro }, kc = back(KRO.x, KRO.z);

    // ---- the ground, and what changes it
    const hand = who.sersi && (({ x, z, ry, touch: [l, f] }) => back(x + l * cos(ry) + f * sin(ry), z - l * sin(ry) + f * cos(ry)))(who.sersi), ends = [hand && [...hand, .3], ...set.change.pools.map(([u, v, r]) => [kc[0] + u, kc[1] + v, r + .45])].filter(Boolean), flow = hand && [0, 1].flatMap(i => [min(...ends.map(e => e[i] - e[2])), max(...ends.map(e => e[i] + e[2]))]);
    const path = L.paving > 0 || L.wet > 0 || who.sersi ? towpath(k, S, L, { ...set, flow }) : null, H = path ? path.y : H0;
    const lamp = k.lampList.reduce((m, q) => hypot(q[0] - set.lamp[0], q[1] - set.lamp[1]) < hypot(m[0] - set.lamp[0], m[1] - set.lamp[1]) ? q : m);
    for (const s of Object.values(who)) { s.g.position.set(s.x, H0(s.x, s.z) + (s.y || 0), s.z); s.g.rotation.y = s.ry || 0; s.g.scale.setScalar(s.scale || 1); s.g.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent && !o.userData.noShadow; o.receiveShadow = true; } }); S.add(s.g); s.g.updateMatrixWorld(true); K.batch?.(S, s.g); if (s.label) S.labelObj(s.label, s.g, new T.Box3().setFromObject(s.g).max.y - s.g.position.y + .3); }
    if (who.sersi) {
      const sunk = who.kro ? (who.kro.own.userData.sunk || who.kro.sunk || []).map(([x, z, r, d]) => { const v = V(x, 0, z).applyMatrix4(who.kro.g.matrixWorld); return [...back(v.x, v.z), r * (who.kro.scale || 1), d ?? .3]; }) : [];
      const F = TRANSMUTE.field({ o: [E[0], 0, E[1]], u: [DU[0], 0, DU[1]], v: [DV[0], 0, DV[1]], from: hand, ...set.change, pools: set.change.pools.map(([u, v, r]) => [kc[0] + u, kc[1] + v, r]), sunk }).apply(path.mesh); up(t => F.at(t)); S.camdenField = F;
      const [hx, hz] = at(...hand), light = new T.PointLight('#ffbe5a', 1, 4.5, 2); light.position.set(hx, H0(hx, hz) + .22, hz); S.add(light); up(t => { light.intensity = t > set.change.soft.at - .1 && t < 4 ? .9 + .12 * sin(t * 23) : 0; });
    }
    if (L.paving > 0) {        // setts thrown out of the ground, and the edge stones he came over
      const R = K.rng(233), o = set.over, a = L.paving; for (let i = 0; i < 74 * a; i++) { const q = .15 + R() * 2.85, d = (.35 + 1.9 * R() ** 1.7) * a, u = o + cos(q) * d, v = .55 + sin(q) * d * .95, [x, z] = at(u, v); if (k.water(x, z)) continue; k.plain.tint(['#6d675e', '#5b5750', '#787167', '#4e4a45'][floor(R() * 4)], .8 + .3 * R()); const tip = R(); lump(k.plain, stand(x, H(x, z) - (tip < .5 ? .05 : .005), z, R() * 6.3, (R() - .5) * (tip < .5 ? .5 : .3), (R() - .5) * (tip < .5 ? .5 : .25)), .19, .1, .115, i, .1); }
      for (let i = 0; i < 90 * a; i++) { const q = R() * PI, d = R() ** .8 * 2.4 * a, [x, z] = at(o + cos(q) * d, .45 + sin(q) * d), s = .02 + .045 * R(); if (k.water(x, z)) continue; k.plain.tint('#8f8778', .5 + .5 * R()); lump(k.plain, stand(x, H(x, z) - .004, z, R() * 6.3), s * 1.4, s * .7, s, i + 99, .5); }
    }
    const top = (() => { let y = 0; const b = box(stand(E[0], 0, E[1], RY), [-.4, .5, -.4], [1.8, 2.2, .2]), p = k.plain.p; for (let i = 0; i < p.length; i += 3) if (p[i] > b.w0[0] && p[i] < b.w1[0] && p[i + 2] > b.w0[2] && p[i + 2] < b.w1[2] && p[i + 1] < 2.2 && back(p[i], p[i + 2])[1] < .5) y = max(y, p[i + 1]); return y; })();
    if (L.quay > 0) {
      const o = set.over, a = L.quay, w = 1.05 * min(1.3, .45 + .55 * a), g0 = o - w, g1 = o + w, M = stand(E[0], 0, E[1], RY), rest = [box(M, [g0, top - .32, -.5], [g1, top + .05, .14])]; for (const b of rest) cut(k.plain, b);
      frame(k, E[0], 0, E[1], RY, () => { const s = k.plain; s.tint('#8d8678', .8); for (const x of [g0, g1]) { const d = x === g0 ? 1 : -1, z = .1, b = -.42, y0 = top - .3, q = [[x, y0, b], [x, y0, z], [x, top, z], [x, top, b]], c = q.map(([X, y, Z], i) => [X + d * (.05 + .16 * rnd(i + x * 9)), y - (i > 1 ? .03 : 0), Z]); d > 0 ? s.quad(c[1], c[0], c[3], c[2]) : s.quad(...c); s.tint('#9d978a'); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; d > 0 ? s.quad(q[j], q[i], c[i], c[j]) : s.quad(q[i], q[j], c[j], c[i]); } }
        s.tint('#4a4238'); s.quad([g0 - .1, top - .17, .035], [g1 + .1, top - .17, .035], [g1 + .1, top - .2, -.45], [g0 - .1, top - .2, -.45]); });
      const bits = [[-.55, .75, .1, .55, .3, .15, .2], [.35, 1.05, -.5, .7, .34, .1, -.1], [1.15, .5, .7, .42, .28, .35, .3], [-.95, .28, .3, .4, .3, -.5, .15], [.5, .22, 1.2, .3, .24, .2, .5]]; bits.forEach(([u, v, ry, w, d, rx, rz], i) => { const [x, z] = at(o + u * a, v); k.plain.tint('#9d978a', .9 + .1 * rnd(i)); lump(k.plain, stand(x, max(H(x, z), v < .35 ? top - .22 : 0) - .03, z, RY + ry, rx, rz), w, .26, d, i * 5 + 3, .22); });
      tear(k, at(5.4, 0), at(-3.54, 0), [o + 3.54 - 1.05, .56, o + 3.54 + 1.05, top - .17], '#75604a', a, 5);
    }

    // ---- the walls: the corner of the terrace beside them
    if (L.brick > 0) { const a = [44.2, 1.3], b = [47.2, 7.2], y = H0(47.4, 6.4);      // the pier at the corner, on its end wall
      for (const [x0, y0, x1, y1, s] of [[.3, .95, 2.15, 2.65, 11]]) { const gone = tear(k, a, b, [x0, y + y0, x1, y + y1], '#b3935d', L.brick, s); if (!gone.length) continue; const c = gone.reduce((m, q) => [m[0] + q[0] / gone.length, m[1] + q[2] / gone.length], [0, 0]); spill(k, c[0], c[1], [gone[0][3], gone[0][4]], round(56 * L.brick), '#b3935d', H, s); } }

    // ---- railings and gates that took his weight
    if (L.railings > 0) { const A0 = [35, 18.9], B0 = [46.6, 11.4], q = 5 / 7, a = [lerp(A0[0], B0[0], q), lerp(A0[1], B0[1], q)], b = B0, len = hypot(b[0] - a[0], b[1] - a[1]), ry = atan2(-(b[1] - a[1]), b[0] - a[0]), f = L.railings, hy = t => H0(lerp(a[0], b[0], t), lerp(a[1], b[1], t)); cut(k.paint, box(stand(a[0], 0, a[1], ry), [.04, 0, -.06], [len + .05, 3, .06]));
      bent(k, a, b, hy, { h: 1.1, col: '#17191a', rails: [[1.1, .05, .035], [.14, .035, .025]], posts: [.5, 1], white: 1, gapBars: .13, gap: f > .7 ? .74 : 0 }, (t, y) => { const w = Math.exp(-abs(t - .74) / .13) * f, e = y / 1.1; return [-.62 * w * e * e, .3 * w * e * e, .12 * w * e]; }); }
    if (L.gates > 0) for (const [gx, gz, ga] of (k.o.gates || []).slice(0, 1)) {      // the near leaf of the lower gate, found as camdenLock does it
      const c = cos(ga), s = sin(ga), run = d => { let t = 0; while (t < 6 && k.water(gx + c * t * d, gz + s * t * d)) t += .1; return t * d; }, u = run(-1), v = run(1), m = (u + v) / 2, Q = [[gx + c * u, gz + s * u], [gx + c * m + s, gz + s * m - c], [gx + c * v, gz + s * v]], upw = k.wet.filter(w => !w.tidal && Q.some(p => p[0] > w.b[0] - 3 && p[0] < w.b[2] + 3 && p[1] > w.b[1] - 3 && p[1] < w.b[3] + 3)).reduce((v, w) => max(v, w.y), -1e9), topG = max(upw + .5, H0(...Q[0]) + .1), sx = Q[1][0] - (Q[0][0] + Q[2][0]) / 2, sz = Q[1][1] - (Q[0][1] + Q[2][1]) / 2;
      const e = Q[0][1] < Q[2][1] ? Q[0] : Q[2], n = Q[1], Lg = hypot(n[0] - e[0], n[1] - e[1]), dx = (n[0] - e[0]) / Lg, dz = (n[1] - e[1]) / Lg, f = -dz * sx + dx * sz > 0 ? 1 : -1, off = -.72 * f, a = [e[0] - dz * off + dx * .4, e[1] + dx * off + dz * .4], b = [e[0] - dz * off + dx * (Lg - .25), e[1] + dx * off + dz * (Lg - .25)];
      cut(k.paint, box(stand(e[0], 0, e[1], -atan2(dz, dx)), [.3, topG + .26, min(off - .06, off + .06)], [Lg - .15, topG + 1.4, max(off - .06, off + .06)])); const G = L.gates, o = -f;
      bent(k, a, b, () => topG + .2, { h: 1.02, col: '#22262a', rails: [[1.02, .055, .05], [.53, .04, .03]], posts: [0, .52, 1] }, (t, y) => { const w = Math.exp(-abs(t - .42) / .2) * G, e = y / 1.02; return [o * .38 * w * e, .46 * w * e * e, .1 * w * e]; });
      // planks of its footway stove in
      cut(k.wood, box(stand(e[0], 0, e[1], -atan2(dz, dx)), [Lg * .32, topG + .17, min(-.78 * f, -.17 * f)], [Lg * .6, topG + .3, max(-.78 * f, -.17 * f)])); for (let i = 0; i < 3; i++) { k.wood.tint('#6d5c45', .8 + .3 * rnd(i)); place(k.wood, stand(e[0], topG, e[1], -atan2(dz, dx)).multiply(stand(Lg * (.36 + .1 * i), .12 - .1 * G * rnd(i + 2), -.45 * f, (rnd(i) - .5) * .5, .5 * G * f, (rnd(i + 5) - .5) * .5)), q => q.box(-.13, 0, -.28 + .1 * i, .11, .045, .28, '')); }
    }

    // ---- the lamp: knocked out of true, its light failing
    if (L.lamps > 0 || L.sparks > 0) {
      const [x, z] = lamp, y = H0(x, z), a = min(1.5, L.lamps), M = stand(x, y, z, 0, set.lean[1] * a, -set.lean[0] * a).multiply(stand(-x, -y, -z)), f = turn(M), near = [x - .45, y + .3, z - .45], far = [x + .45, y + 6, z + .45], reg = { w0: near, w1: far }, head = V(x, y + 4.62, z).applyMatrix4(M);
      if (a > 0) { move(k.paint, reg, f); const s = k.glow, q = { p: [], n: [], u: [], c: [] }; for (let i = s.p.length - 9; i >= 0; i -= 9) if (abs(s.p[i] - x) < .45 && abs(s.p[i + 2] - z) < .45 && s.p[i + 1] > y + 3.5) { const l = s.p.length - 9; for (const [A, B, n] of [[s.p, q.p, 9], [s.n, q.n, 9], [s.u, q.u, 6], [s.c, q.c, 9]]) { const j = i / 9 * n, e = l / 9 * n; B.push(...A.slice(j, j + n)); if (i !== l) for (let m = 0; m < n; m++) A[j + m] = A[e + m]; A.length = e; } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(q.c, 3)); g.applyMatrix4(M); const glass = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true })); glass.name = 'Failing lamp'; glass.userData.keep = glass.userData.dynamic = true; S.add(glass);
        const bulb = S.scene.children.filter(o => o.isPointLight).reduce((m, o) => !m || hypot(o.position.x - x, o.position.z - z) < hypot(m.position.x - x, m.position.z - z) ? o : m, null), full = bulb.intensity; bulb.position.copy(head);
        // steady for a while, then a run of quick drops; at the still it is a little down
        up(t => { const n = floor(t * 13), q = rnd(n * 1.7 + 3), low = q < .3 + .25 * sin(t * 1.9 + 1) ? .22 + .5 * rnd(n) : .8 + .2 * rnd(n + 9), v = 1 - min(1, a) * (1 - low); glass.material.color.setScalar(.25 + .75 * v); bulb.intensity = full * v; }); }
      if (L.sparks > 0) { const R = K.rng(88), l = []; for (let i = 0; i < 190 * L.sparks * (few ? .5 : 1); i++) { const q = R() * 2 * PI, s = .4 + 2.6 * R() ** 2, burst = [.62, .74, .97, 1.08][i % 4], hot = R(); l.push({ p: [head.x + (R() - .5) * .16, head.y - .42 + (R() - .5) * .2, head.z + (R() - .5) * .16], v: [cos(q) * s, .3 + 2.4 * R(), sin(q) * s], born: burst + .16 * R(), life: .45 + .75 * R(), size: .005 + .006 * R(), trail: .035, floor: H0(x, z) + .02, every: 2.25, col: [7, 3.2 + 1.8 * hot, .9 + 2.2 * hot * hot] }); } bits(S, l, clock, set.period, true, 'Sparks'); }
    }

    // ---- what stood on the towpath
    if (L.furniture > 0) {
      const f = L.furniture, table = (x, z, ry, M) => { const n = k.wood.p.length; P.picnic(k, x, z, ry); move(k.wood, n, turn(M.multiply(stand(-x, -H0(x, z), -z)))); }, [x, z] = at(3.9, 2.9), [px, pz] = at(-2.5, 1.15);
      table(x, z, .5, stand(x, H(x, z) + .78 * min(1, f), z, 2.2, min(1, f) * 2.93, .06)); if (f > .5) { const R = K.rng(51); for (let i = 0; i < 9 * f; i++) { const [a, b] = at(3.3 + (R() - .5) * 2.6, 2.6 + (R() - .5) * 2.4), l = .25 + .6 * R(); k.wood.tint('#8a6a48', .8 + .3 * R()); lump(k.wood, stand(a, H(a, b), b, R() * 6.3, 0, (R() - .5) * .12), l, .035, .1, i, .3); } }
      { const w = k.wood.p.length, p = k.paint.p.length, M = stand(px, H(px, pz) + .24 * min(1, f), pz, 4.2, min(1, f) * 1.5, 0).multiply(stand(-px, -H0(px, pz), -pz)); P.planter(k, px, pz, .57); const g = turn(M); move(k.wood, w, g); move(k.paint, p, g); const R = K.rng(52); for (let i = 0; i < 46 * f; i++) { const q = R() * 6.3, d = R() ** .7 * .75, a = px + .35 + cos(q) * d, b = pz + .3 + sin(q) * d, s = .03 + .07 * R(); k.plain.tint('#3a2a1c', .6 + .6 * R()); lump(k.plain, stand(a, H(a, b) - .01, b, R() * 6), s * 1.6, s * .7, s * 1.2, i, .5); } }
    }

    // ---- the High Street bridge: a panel of its iron side stove in (later in the fight; not part of the staged moment)
    if (L.bridge > 0) { const f = min(1.4, L.bridge), a = [90.2, 4.7], b = [76.9, -9.3], M = stand((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, -atan2(b[1] - a[1], b[0] - a[0])), Y = 3.2, w = .9 * f, side = back(M.elements[12], M.elements[14])[0] > 0 && V(0, 0, 7.2).applyMatrix4(M).distanceTo(V(50, 0, 6)) < V(0, 0, -7.2).applyMatrix4(M).distanceTo(V(50, 0, 6)) ? 1 : -1; cut(k.paint, box(M, [-w, Y + .28, side * 7.2 - .3], [w, Y + 1.5, side * 7.2 + .3]));
      place(k.paint, M, s => { for (let i = 0; i < 7; i++) { const x = lerp(-w, w, (i + .5) / 7), h = .5 + .6 * rnd(i), o = side * (.1 + .5 * rnd(i + 3) * f), z = side * 7.2; s.tint(i % 2 ? '#17191b' : '#2a3033'); const l = [x - w / 7, Y + .28, z], r = [x + w / 7 * .9, Y + .28, z], q = [x + w / 7 * .7, Y + .28 + h * .55, z + o * .5], t = [x - w / 7, Y + .28 + h * .6, z + o * .45], q2 = [x + w / 7 * .4, Y + .3 + h * .8, z + o], t2 = [x - w / 7 * .8, Y + .28 + h * .85, z + o]; s.quad(l, r, q, t); s.quad(r, l, t, q); s.quad(t, q, q2, t2); s.quad(q, t, t2, q2); } s.bar([-w - .1, Y + 1.27, side * 7.2], [-w * .2, Y + .95, side * 7.65], .13, .1); s.bar([w + .1, Y + 1.27, side * 7.2], [w * .35, Y + 1.05, side * 7.5], .13, .1); }); }

    // ---- water: what he threw up, what fell on the paving, what runs off him
    const O = set.out, [ox, oz] = at(O.u, O.v), wy = (k.water(ox, oz) || { y: .3 }).y, water = [], R = K.rng(606), pale = [.5, .56, .58];
    if (L.splash > 0) { const sp = HYDRO.splash(S, { x: ox, z: oz, water: wy + .015, size: O.size * sqrt(L.splash), power: .92, radius: .15, grain: .5, lean: [DV[0] * .16, DV[1] * .16], moment: null, colours: { deep: '#0f1a18', glow: '#2b3f3c', foam: '#8f9a98', sea: '#0d1413' }, intensity: { all: min(1.4, L.splash), mist: .5 }, parent: { add: g => S.add(g) }, own: true }); { const d = sp.group.getObjectByName('Splash drops').geometry; d.instanceCount = round(d.instanceCount * .45); }      // they are in no order, so this thins them evenly
      up(t => { sp.at(t < O.start ? 1e3 : t - O.start); sp.uniforms.hyR.value.w *= .16; });
      for (let i = 0; i < 420 * L.splash * (few ? .5 : 1); i++) { const q = -.2 + PI * R(), s = .8 + 3.2 * R(), v = 2 + 5 * R(), u = O.u + (R() - .5) * 1.6; const [x, z] = at(u, O.v + (R() - .5) * 1.2), vx = DU[0] * cos(q) * s + DV[0] * sin(q) * s, vz = DU[1] * cos(q) * s + DV[1] * sin(q) * s; water.push({ p: [x, wy + .1, z], v: [vx, v, vz], born: O.start + .02 + .3 * R(), life: 2, size: .006 + .012 * R() ** 2, trail: .03, floor: wy, col: pale }); } }
    if (who.kro) { const own = [], v = V(); who.kro.g.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; const p = o.geometry.attributes.position; for (let i = 0; i < 160; i++) { v.fromBufferAttribute(p, floor(R() * p.count)).applyMatrix4(o.matrixWorld); if (v.y > who.kro.g.position.y + .45) own.push(v.toArray()); } }); for (let i = 0; own.length && i < 420 * (few ? .5 : 1); i++) { const p = own[floor(R() * own.length)]; water.push({ p: p.map(q => q + (R() - .5) * .12), v: [(R() - .5) * .5, -.2 * R(), (R() - .5) * .5], born: R() * 1.4, life: 1, size: .005 + .007 * R(), trail: .05, floor: H0(p[0], p[2]) + .02, every: 1.4, col: pale }); } }
    bits(S, water, clock, set.period, false, 'Drops');
  }
  LONDON.camdenEvent = { layout: LAYOUT, levels: LEVELS, attack: ATTACK, use: null, stage: { at, back }, views: Object.keys(LAYOUT.views) };
  (LONDON.events = LONDON.events || {}).camden = build;
})();
