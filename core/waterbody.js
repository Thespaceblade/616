// 616 — bodies of water: large figures and shapes made of moving water, and what they do to the water round them.
// Nothing here belongs to one scene, and no figure here is anybody's character: a scene gives the proportions and the pose.
//   WATERBODY.figure(S, o)    an articulated figure in one skin of water: { mesh, joints, sdf, height }
//       o: x, y, z, ry        where it stands (y the water's level) and which way it faces (+z at ry 0)
//          scale              metres per unit; the default figure stands about 24 units out of the water
//          body               proportions, over WATERBODY.BODY (shoulder, chest, waist, arm, fore, hand, neck, head, skirt ...)
//          pose               over WATERBODY.POSE: lean, turn, bow, tilt, and each arm's elbow and hand as points in the figure's own frame (palm: the way it faces, dir: the way the fingers point, curl 0..1)
//          veil               0..1, how much water falls from the head down the back
//          intensity          0..1.5, how rough and how white the water is
//          cell               size of the net the skin is drawn over (default .2)
//   WATERBODY.falls(S, list, o)    sheets of falling water: [from, to, width] with both ends in metres
//   WATERBODY.spray(S, list, o)    thrown drops: { at, n, up, out, r, size } per burst
//   WATERBODY.swell(list)          -> h(x, z), foam(x, z): mounds, hollows and rings on open water
//   WATERBODY.surface(S, o)        a net of open water that takes the shape of a swell
window.WATERBODY = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, sqrt, exp, floor, ceil, atan2, round } = Math;
  const small = () => !!(window.LOOK && LOOK.state && LOOK.state.tier !== 'full');
  const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => hypot(...a), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

  const BODY = { waist: 9, chest: 14.4, shoulder: 3.5, neck: 17.4, head: 19.6, headR: [1.42, 1.86, 1.62], girth: 1, arm: 5.4, fore: 5.2, armR: [1.12, .86, .62], hand: 1.9, skirt: 6.4 };
  const POSE = { lean: .1, turn: 0, bow: .3, tilt: 0, left: { elbow: [5.6, 9.4, 3], hand: [4.2, 9.2, 7.6], palm: [0, 1, 0] }, right: { elbow: [-5.6, 9.4, 3], hand: [-4.2, 9.2, 7.6], palm: [0, 1, 0] } };

  // ---------------------------------------------------------------- noise the skin is roughened with: smooth, repeatable
  const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
  function noise(x, y, z) {
    const i = floor(x), j = floor(y), k = floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), L = (a, b, t) => a + (b - a) * t;
    return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
  }

  // ---------------------------------------------------------------- the figure as distances
  // Rounded cones and ellipsoids, melted into one another. Each part: distance, how softly it joins, a box for a quick no.
  const cone = (a, b, ra, rb, k = .6) => { const d = sub(b, a), l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-6; return { k, f: (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * d[0] + py * d[1] + pz * d[2]) / l2, 0, 1); return hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (ra + (rb - ra) * t); } }; };
  // an ellipsoid with axes of its own: X and Y given, Z their cross
  const ball = (c, r, k = .6, X = [1, 0, 0], Y = [0, 1, 0]) => { const Z = cross(X, Y), m = min(...r); return { k, f: (x, y, z) => { const p = [x - c[0], y - c[1], z - c[2]], u = (p[0] * X[0] + p[1] * X[1] + p[2] * X[2]) / r[0], v = (p[0] * Y[0] + p[1] * Y[1] + p[2] * Y[2]) / r[1], w = (p[0] * Z[0] + p[1] * Z[1] + p[2] * Z[2]) / r[2], q = hypot(u, v, w); if (q > 2) return (q - 1) * m; const g = hypot(u / r[0], v / r[1], w / r[2]); return g < 1e-6 ? -m : q * (q - 1) / g; } }; };
  const melt = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };

  function parts(b, p, veil) {
    const out = [], J = {}, rotY = (v, a) => [v[0] * cos(a) + v[2] * sin(a), v[1], -v[0] * sin(a) + v[2] * cos(a)];
    const spine = (y, k = 1) => [0, y, sin(p.lean) * (y - 4) * k], G = b.girth;      // she leans from the hips
    const hip = spine(b.waist - 3), waist = spine(b.waist), chest = spine(b.chest), neck = spine(b.neck), turn = v => add(rotY(sub(v, chest), p.turn), chest);
    // the skirt of water she rises out of
    out.push(cone([0, -3, 0], hip, b.skirt, 2.9 * G, 2.4), cone(hip, waist, 2.75 * G, 2.0 * G, 1.6));
    out.push(ball(mix(waist, chest, .62), [2.75 * G, 3.6, 1.95 * G], 1.4), ball(add(chest, [0, .35, 0]), [b.shoulder * .98, 1.55, 1.7 * G], 1.2));
    const nape = add(neck, [0, 0, .15]); out.push(cone(add(chest, [0, 1, 0]), nape, 1.15 * G, .8 * G, 1.1));
    const up = unit([sin(p.tilt), cos(p.bow), sin(p.bow)]), X = unit(cross(up, unit([0, -sin(p.bow), cos(p.bow)]))), head = add(nape, up, b.head - b.neck); J.head = head; J.up = up;
    const F = unit(cross(X, up)); out.push(ball(head, b.headR, .8, X, up));
    // a brow, a nose and a chin under the water, no more than that
    out.push(cone(add(add(head, F, b.headR[2] * .84), up, .42), add(add(head, F, b.headR[2] * 1.05), up, -.32), .16, .27, .5), ball(add(add(head, F, b.headR[2] * .66), up, -b.headR[1] * .72), [.62, .5, .55], .6, X, up), cone(add(add(add(head, F, b.headR[2] * .84), up, .5), X, -.8), add(add(add(head, F, b.headR[2] * .84), up, .5), X, .8), .2, .2, .45));
    J.chest = chest; J.waist = waist; J.neck = nape;
    for (const [s, name] of [[1, 'left'], [-1, 'right']]) {
      const q = p[name], sh = turn(add(chest, [s * b.shoulder, .5, 0])), el = q.elbow, wr = q.hand, dir = unit(q.dir || sub(wr, el)), palm = unit(q.palm), side = unit(cross(palm, dir)), nrm = unit(cross(dir, side)), H = b.hand;
      out.push(ball(sh, [1.35 * G, 1.3 * G, 1.3 * G], 1.2), cone(sh, el, b.armR[0], b.armR[1], .9), cone(el, wr, b.armR[1] * 1.04, b.armR[2], .8));
      const mid = add(wr, dir, H * .62); out.push(ball(mid, [H * .62, H * .25, H * .66], .45, side, nrm));
      // four fingers and a thumb, curled up round what lies in the palm
      for (let i = 0; i < 4; i++) { const u = (i - 1.5) * .31 * H, a = add(add(mid, side, u), dir, H * .5), c = add(add(a, dir, H * .52), nrm, H * (.16 + .1 * q.curl || .16)), e = add(add(c, dir, H * .26), nrm, H * (.3 + .35 * (q.curl || 0))); out.push(cone(a, c, H * .15, H * .135, .16), cone(c, e, H * .135, H * .105, .12)); }
      const t0 = add(mid, side, -s * H * .5), t1 = add(add(t0, side, -s * H * .3), dir, H * .3); out.push(cone(t0, t1, H * .17, H * .14, .3), cone(t1, add(add(t1, dir, H * .28), nrm, H * .34), H * .14, H * .09, .2));
      J[name] = { shoulder: sh, elbow: el, wrist: wr, palm: add(mid, nrm, H * .27), dir, side, nrm };
    }
    // the veil: a hood over the back of the head, and the fall of it down past the shoulders into the canal
    if (veil > 0) {
      const back = add(head, F, -.35), w = lerp(.5, 1, veil); out.push(ball(back, [b.headR[0] * 1.2, b.headR[1] * 1.14, b.headR[2] * 1.08], .5, X, up));
      for (const s of [-1, 0, 1]) { const a = add(add(back, X, s * 1.25), up, -.7), c = add(chest, [s * 2.9 * w, .6, -1.5 - .4 * (s === 0)]), e = [s * 3.6 * w, 5, -2.6], g = [s * 5.6 * w, -3, -5]; out.push(cone(a, c, .62, .8, 1.1), cone(c, e, .8, 1.15, 1.4), cone(e, g, 1.15, 1.9, 1.6)); }
    }
    return { list: out, J };
  }

  // The skin: surface nets over a grid, with the empty blocks passed over.
  function skin(f, box, cell) {
    const n = [0, 1, 2].map(i => ceil((box[i + 3] - box[i]) / cell) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz).fill(9), B = 8, reach = B * cell * .5 * 1.7321 + cell * 2;
    for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
      const d = f(box[0] + (bx + B / 2) * cell, box[1] + (by + B / 2) * cell, box[2] + (bz + B / 2) * cell); if (abs(d) > reach * 1.35) { if (d < 0) for (let z = bz; z < min(nz, bz + B); z++) for (let y = by; y < min(ny, by + B); y++) for (let x = bx; x < min(nx, bx + B); x++) D[(z * ny + y) * nx + x] = -9; continue; }
      for (let z = bz; z < min(nz, bz + B); z++) for (let y = by; y < min(ny, by + B); y++) for (let x = bx; x < min(nx, bx + B); x++) D[(z * ny + y) * nx + x] = f(box[0] + x * cell, box[1] + y * cell, box[2] + z * cell);
    }
    const pos = [], idx = [], at = new Int32Array(nx * ny * nz).fill(-1), I = (x, y, z) => (z * ny + y) * nx + x;
    for (let z = 0; z + 1 < nz; z++) for (let y = 0; y + 1 < ny; y++) for (let x = 0; x + 1 < nx; x++) {
      const c = [], q = I(x, y, z); let neg = 0; for (let i = 0; i < 8; i++) { const v = D[q + (i & 1) + (i >> 1 & 1) * nx + (i >> 2) * nx * ny]; c.push(v); if (v < 0) neg++; } if (!neg || neg === 8) continue;
      let sx = 0, sy = 0, sz = 0, m = 0;
      for (const [a, b] of EDGE) { const u = c[a], v = c[b]; if (u < 0 === v < 0) continue; const t = u / (u - v); sx += lerp(a & 1, b & 1, t); sy += lerp(a >> 1 & 1, b >> 1 & 1, t); sz += lerp(a >> 2, b >> 2, t); m++; }
      at[q] = pos.length / 3; pos.push(box[0] + (x + sx / m) * cell, box[1] + (y + sy / m) * cell, box[2] + (z + sz / m) * cell);
    }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
    for (let z = 1; z + 1 < nz; z++) for (let y = 1; y + 1 < ny; y++) for (let x = 1; x + 1 < nx; x++) {
      const q = I(x, y, z), s = D[q] < 0;
      if (s !== D[q + 1] < 0) quad(at[I(x, y - 1, z - 1)], at[I(x, y, z - 1)], at[q], at[I(x, y - 1, z)], !s);
      if (s !== D[q + nx] < 0) quad(at[I(x - 1, y, z - 1)], at[I(x - 1, y, z)], at[q], at[I(x, y, z - 1)], !s);
      if (s !== D[q + nx * ny] < 0) quad(at[I(x - 1, y - 1, z)], at[I(x, y - 1, z)], at[q], at[I(x - 1, y, z)], !s);
    }
    return { pos, idx };
  }
  const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

  // ---------------------------------------------------------------- how it looks
  // Clear green lagoon water with light coming through it. White where it is torn, where it runs thin and where it falls.
  // On a full machine the picture behind it is bent through it (three's transmission); on a phone it is plain and see-through.
  function material(o = {}) {
    const lite = small(), m = new T.MeshPhysicalMaterial({ color: o.col || (lite ? '#3f8d80' : '#d5ece6'), roughness: .1, metalness: 0, envMapIntensity: 1.2, clearcoat: .3, clearcoatRoughness: .1, ior: 1.33,
      ...(lite ? { transparent: true, opacity: .86 } : { transmission: .94, thickness: o.thick || 2.2, attenuationColor: new T.Color(o.deep || '#3f9a8b'), attenuationDistance: o.clear || 6.5 }) });
    const n = LONDON_RIPPLES(), u = { wbN: { value: n }, wbT: { value: 0 }, wbF: { value: (o.foam ?? 1) * (lite ? .8 : 1) }, wbK: { value: lite ? .62 : 1 }, wbS: { value: streaks() }, wbSun: { value: new T.Vector3(...unit(o.sun || [-.8, .3, .4])) }, wbGlow: { value: new T.Color(o.glow || '#ffb877') } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = 'attribute float foam; varying float wbFoam; varying vec3 wbP, wbW, wbNw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwbFoam = foam; wbP = position; wbW = (modelMatrix * vec4(position, 1.)).xyz; wbNw = normalize(mat3(modelMatrix) * normal);');
      sh.fragmentShader = `varying float wbFoam; varying vec3 wbP, wbW, wbNw; uniform sampler2D wbN, wbS; uniform float wbT, wbF, wbK; uniform vec3 wbSun, wbGlow; float wbWhite;
        vec3 wbTri(vec2 s, float t) { vec3 w = pow(abs(normalize(wbNw)), vec3(3.)); w /= w.x + w.y + w.z;      // the ripples, laid on from three sides and running down
          return (texture2D(wbN, vec2(wbP.z, wbP.y + t) * s).xyz * w.x + texture2D(wbN, wbP.xz * s.x).xyz * w.y + texture2D(wbN, vec2(wbP.x, wbP.y + t) * s).xyz * w.z) * 2. - 1.; }
      ` + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 a = wbTri(vec2(.16, .035), wbT * 6.), b = wbTri(vec2(.47, .085), wbT * 9.), c = wbTri(vec2(1.25, .2), wbT * 11.);
          vec3 q = vec3(a.x + b.x * .9 + c.x * .6, a.y * .45 + b.y * .4 + c.y * .35, a.y * .7 - b.x * .7 + c.x * .4);
          normal = normalize(normal + (viewMatrix * vec4(q, 0.)).xyz * 1.6);
          float run = a.x * .9 + b.x * 1.1 + c.x * .9 + b.y * .5;      // white threads that follow the run of the water
          vec3 sw = abs(normalize(wbNw)); float sy = -wbP.y / 11. + a.x * .05;
          float th = mix(texture2D(wbS, vec2(wbP.x * .15 + b.x * .02, sy + .3)).a, texture2D(wbS, vec2(wbP.z * .15 + b.x * .02, sy)).a, smoothstep(.35, .65, sw.x / (sw.x + sw.z + .001))) * (1. - .8 * smoothstep(.75, 1., sw.y));
          wbWhite = clamp(smoothstep(.16, .72, wbFoam * wbF * .66 + run * .42 + th * (.95 + .5 * wbFoam)), 0., 1.) * .9 * wbK; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>')
        .replace('#include <lights_physical_fragment>', `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .97, .96), wbWhite); roughnessFactor = mix(roughnessFactor, .72, wbWhite); ${lite ? 'diffuseColor.a = mix(diffuseColor.a, .97, wbWhite);' : ''}
        #include <lights_physical_fragment>
        ${lite ? '' : 'material.transmission *= 1. - .93 * wbWhite;'}`)
        .replace('#include <output_fragment>', `
        { vec3 E = normalize(cameraPosition - wbW), N = normalize(wbNw); float thin = pow(1. - abs(dot(E, N)), 2.2), through = pow(max(0., dot(-E, wbSun)), 3.);
          outgoingLight += wbGlow * through * (.16 + .85 * thin) * (1. - .55 * wbWhite) + vec3(.045, .13, .115) * (1. - thin) * (1. - wbWhite); }
        #include <output_fragment>`);
    };
    m.customProgramCacheKey = () => 'waterbody' + (lite ? 'l' : ''); m.userData.time = u.wbT; return m;
  }
  let rip = null; const LONDON_RIPPLES = () => rip || (rip = K.water({ add() {}, up() {} }, { w: 1, d: 1 }).material.normalMap);

  function figure(S, o = {}) {
    const body = { ...BODY, ...o.body }, pose = { ...POSE, ...o.pose, left: { ...POSE.left, ...(o.pose || {}).left }, right: { ...POSE.right, ...(o.pose || {}).right } }, veil = o.veil ?? 1, wild = o.intensity ?? 1, s = o.scale || 1, cell = (o.cell || .2) * (small() ? 1.25 : 1);
    const { list, J } = parts(body, pose, veil);
    const raw = (x, y, z) => { let d = 1e3; for (const p of list) { const q = p.f(x, y, z); if (q - p.k < d) d = d > 900 ? q : melt(d, q, p.k); } return d; };
    // folds that run down with the water, and rougher lumps low down where it is still pouring off her
    const folds = (x, y, z) => { const low = 1 - step(4, 13, y), a = atan2(x, z + 2.2), g = noise(a * 6.5 + 40, y * .16, 3) * .5 + noise(a * 15 + 9, y * .22, 7) * .26, lump = noise(x * .55, y * .34, z * .55) * .3 + noise(x * 1.3, y * .7, z * 1.3) * .14; const thread = noise(a * 34, y * .3, 11) * .1; return wild * ((g * (.42 + .75 * low) + thread) * (.3 + .7 * step(body.neck + .5, body.neck - 3, y)) + lump * (.62 + 1.1 * low)); };
    const palms = [J.left.palm, J.right.palm], f = (x, y, z) => { const d = raw(x, y, z); if (d > 1.6 || d < -1.8) return d; let q = 1; for (const a of palms) q = min(q, .16 + .84 * step(body.hand * 1.2, body.hand * 2.4, hypot(x - a[0], y - a[1], z - a[2]))); return d - folds(x, y, z) * .62 * q; };
    const bx = [-9, -1.6, -8], hi = [9, body.head + body.headR[1] + 1, 9]; for (const n of ['left', 'right']) for (const p of [J[n].elbow, J[n].wrist, add(J[n].wrist, J[n].dir, body.hand * 2.3)]) for (let i = 0; i < 3; i++) { bx[i] = min(bx[i], p[i] - 1.8); hi[i] = max(hi[i], p[i] + 1.8); } bx[1] = -1.6;
    const { pos, idx } = skin(f, [...bx, ...hi], cell), nrm = new Float32Array(pos.length), foam = new Float32Array(pos.length / 3), e = cell * .7;
    for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = hypot(a, b, c) || 1; nrm[i] = a /= l; nrm[i + 1] = b /= l; nrm[i + 2] = c /= l;
      // white low down, on the under sides it drips from, and along the ridges of the folds
      const ridge = f(x + a * .55, y + b * .55, z + c * .55) - .55, under = max(0, -b); foam[i / 3] = clamp((1 - step(-.5, 5.5, y)) * .75 + under * .32 + clamp(-ridge * 1.6, 0, .5) + clamp(ridge * 1.2, 0, .2) + noise(x * .4, y * .13, z * .4) * .2 * wild, 0, 1.1) * clamp(wild, 0, 1.3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nrm, 3)); g.setAttribute('foam', new T.BufferAttribute(foam, 1)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new T.Mesh(g, material({ sun: o.sun, glow: o.glow, col: o.col, deep: o.deep, foam: .75 + .25 * wild })); m.name = o.name || 'Water figure'; m.castShadow = m.receiveShadow = true; m.userData.keep = true; m.scale.setScalar(s); m.position.set(o.x || 0, o.y || 0, o.z || 0); m.rotation.y = o.ry || 0; m.updateMatrixWorld(); S.add(m); S.up(t => { m.material.userData.time.value = t * .05; });
    const out = p => new T.Vector3(...p).applyMatrix4(m.matrixWorld).toArray(), turned = d => new T.Vector3(...d).transformDirection(m.matrixWorld).toArray(), W = {}; for (const k in J) W[k] = k === 'up' ? turned(J[k]) : Array.isArray(J[k]) ? out(J[k]) : { shoulder: out(J[k].shoulder), elbow: out(J[k].elbow), wrist: out(J[k].wrist), palm: out(J[k].palm), dir: turned(J[k].dir), side: turned(J[k].side), nrm: turned(J[k].nrm) };
    return { mesh: m, joints: W, sdf: f, height: (body.head + body.headR[1]) * s, tris: idx.length / 3 };
  }

  // ---------------------------------------------------------------- falling sheets, drops
  let streak = null;
  function streaks() {                                // long threads of white with gaps between them, opening out downwards
    if (streak) return streak; const W = 256, H = 512, R = K.rng(91), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
    for (let i = 0; i < 230; i++) { const x = R() * W, y = R() * H, l = 60 + 330 * R(), w = .6 + 2.6 * R() * R(), a = .1 + .5 * R(); for (const d of [0, -H]) for (const q of [0, W, -W]) { const G = g.createLinearGradient(0, y + d, 0, y + d + l); G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(.3, `rgba(255,255,255,${a})`); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(x + q, y + d, w, l); } }
    const t = K.tex(c, true); t.wrapS = t.wrapT = T.RepeatWrapping; return streak = t;
  }
  function falls(S, list, o = {}) {
    const p = [], u = [], c = [], ix = [], R = K.rng(o.seed || 17);
    for (const [a, b, w, k = 1] of list) for (let q = 0; q < (small() ? 1 : 2); q++) {
      const n = 14, ang = R() * PI + q * 1.4, dx = cos(ang), dz = sin(ang), u0 = R() * 4, L = max(.1, a[1] - b[1]), base = p.length / 3;
      for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(a[0], b[0], sqrt(t)), y = lerp(a[1], b[1], t), z = lerp(a[2], b[2], sqrt(t)), W = w * (.75 + .7 * t), sway = sin(t * 5 + u0) * .12 * w * t; for (const s of [-.5, 0, .5]) { const bow = (s === 0 ? .2 : 0) * W; p.push(x + dx * (s * W + sway) - dz * bow, y, z + dz * (s * W + sway) + dx * bow); u.push(u0 + s * W / 3.4, -t * L / 9 - u0); const al = k * min(1, t * 9 + .25) * (1 - .45 * t); c.push(1, 1, 1, s ? al * .5 : al); } if (i) { const e = base + i * 3; for (const j of [0, 1]) ix.push(e + j - 3, e + j, e + j - 2, e + j - 2, e + j, e + j + 1); } }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setIndex(ix); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: streaks(), vertexColors: true, color: o.col || '#e9f5f1', roughness: .5, transparent: true, opacity: o.alpha ?? .9, side: T.DoubleSide, depthWrite: false, emissive: o.glow || '#8a6a50', emissiveIntensity: .22, emissiveMap: streaks() })); m.name = 'Falling water'; m.userData.keep = true; m.renderOrder = 3; S.add(m); return m;
  }
  function spray(S, bursts, o = {}) {
    const R = K.rng(o.seed || 5), M = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), v = new T.Vector3(), P = new T.Vector3(), s = new T.Vector3(), all = [];
    for (const b of bursts) for (let i = 0, n = round(b.n * (small() ? .4 : 1)); i < n; i++) {
      const a = b.to != null ? b.to + (R() - .5) * (b.fan ?? 1) : R() * 2 * PI, r = (b.r || 1) * (.6 + .5 * R()), vy = (b.up || 8) * (.35 + .75 * R()), vo = (b.out || 4) * (.4 + .8 * R()), t = R() * vy / 9.81 * 1.75, x = b.at[0] + cos(a) * (r + vo * t), z = b.at[2] + sin(a) * (r + vo * t), y = b.at[1] + vy * t - 4.905 * t * t; if (y < (b.floor ?? -1.1)) continue;
      v.set(cos(a) * vo, vy - 9.81 * t, sin(a) * vo); const sp = v.length(); q.setFromUnitVectors(Y, v.normalize()); const z0 = (b.size || .08) * (.22 + .85 * R() ** 5 + .28 * R()); all.push(new T.Matrix4().compose(P.set(x, y, z), q, s.set(z0, z0 * (1.1 + sp * .11), z0)));
    }
    const m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: o.col || '#dcebe6', roughness: .2, metalness: .05, envMapIntensity: 1.6, transparent: true, opacity: .86 }), all.length); all.forEach((a, i) => m.setMatrixAt(i, a)); m.name = 'Drops'; m.userData.keep = true; m.frustumCulled = false; S.add(m); return m;
  }

  // ---------------------------------------------------------------- open water pushed out of level
  // Each: { x, z, r, h } a mound (or a hollow, h < 0); { x, z, ring, h, w, wave } waves running out from a ring; { x0, z0, x1, z1, r, h } a long one.
  function swell(list) {
    const D = (q, x, z) => { if (q.x1 == null) return hypot(x - q.x, z - q.z); const dx = q.x1 - q.x0, dz = q.z1 - q.z0, t = clamp(((x - q.x0) * dx + (z - q.z0) * dz) / (dx * dx + dz * dz), 0, 1); return hypot(x - q.x0 - dx * t, z - q.z0 - dz * t); };
    const h = (x, z) => { let y = 0; for (const q of list) { const d = D(q, x, z); if (q.ring != null) { const e = d - q.ring; if (abs(e) > q.w * 3) continue; y += q.h * exp(-(e * e) / (q.w * q.w)) * (q.wave ? cos(e / q.wave * 2 * PI + .5 * sin(atan2(z - q.z, x - q.x) * 5)) : 1); } else if (d < q.r * 3) y += q.h * exp(-(d * d) / (q.r * q.r)); } return y + .12 * noise(x * .32, 5, z * .32) * min(1, abs(y) * 2 + .25) + .3 * abs(y) * noise(x * .9, 1, z * .9) * .5; };
    const foam = (x, z) => { let f = 0; for (const q of list) if (q.foam) { const d = D(q, x, z), R = q.ring ?? 0, w = q.fw || q.w || q.r; f += q.foam * exp(-((d - R) ** 2) / (w * w)); } return f * (.55 + .75 * noise(x * .21, 9, z * .21) + .4 * noise(x * .8, 2, z * .8)); };
    return { h, foam };
  }
  // o: y level, at [x, z] the middle, r how far it reaches, shape (from swell), calm(x, z) 0..1 how much of the shape is let through (0 along a wall).
  // A round net, fine in the middle and wide at the rim, so one sheet serves the whole of a canal or a bay.
  function surface(S, o) {
    const seg = small() ? 128 : 256, rings = small() ? 90 : 170, [cx, cz] = o.at, r0 = o.fine || .3, grow = ringGrow(o.r / r0, rings), p = [cx, 0, cz], f = [0], nm = [0, 1, 0], ix = [], H = (x, z) => { const k = o.calm ? o.calm(x, z) : 1; return k ? o.shape.h(x, z) * k : 0; };
    p[1] = o.y + H(cx, cz); let r = 0, d = r0;
    for (let j = 1; j <= rings; j++) { r += d; d *= grow; for (let i = 0; i < seg; i++) { const t = (i + j % 2 / 2) / seg * 2 * PI, x = cx + cos(t) * r, z = cz + sin(t) * r, y = H(x, z), a = H(x + .3, z) - H(x - .3, z), b = H(x, z + .3) - H(x, z - .3), l = hypot(a, .6, b), k = o.calm ? o.calm(x, z) : 1;
      p.push(x, o.y + y, z); nm.push(-a / l, .6 / l, -b / l); f.push(clamp(o.shape.foam(x, z) * (.35 + .65 * k) + max(0, hypot(a, b) / .6 - .42) * .8, 0, 1.2));
      const q = 1 + (j - 1) * seg + i, q1 = 1 + (j - 1) * seg + (i + 1) % seg; if (j === 1) ix.push(0, q1, q); else { const u = q - seg, u1 = q1 - seg; j % 2 ? ix.push(u, u1, q, u1, q1, q) : ix.push(u, q1, q, u, u1, q1); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nm, 3)); g.setAttribute('foam', new T.Float32BufferAttribute(f, 1)); g.setIndex(ix); g.computeBoundingSphere();
    const m = new T.Mesh(g, new T.MeshPhysicalMaterial({ color: o.col || '#2f5a50', roughness: .16, normalMap: null })); m.name = 'Open water'; m.receiveShadow = true; m.userData.keep = true; S.add(m); return { mesh: m, h: (x, z) => o.y + H(x, z) };
  }
  // the growth from ring to ring that makes n of them, the first 1 wide, add up to `sum`
  function ringGrow(sum, n) { let a = 1.00001, b = 1.5; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; (m ** n - 1) / (m - 1) > sum ? b = m : a = m; } return a; }
  // The foam a surface carries, drawn over whatever material it ends up with (its own, or a mirror's), and its slopes given to that mirror.
  function froth(mesh, o = {}) {
    const m = mesh.material, prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '', n = LONDON_RIPPLES();
    m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); sh.uniforms.frN = { value: n };
      sh.vertexShader = 'attribute float foam; varying float frF; varying vec3 frN3, frW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfrF = foam; frN3 = normal; frW = position;');
      sh.fragmentShader = 'varying float frF; varying vec3 frN3, frW; uniform sampler2D frN;\n' + sh.fragmentShader.replace('vec2 s0 = slope(vGW.xz);', 'vec2 s0 = slope(vGW.xz) + frN3.xz / max(.2, frN3.y) * .9;')
        .replace('#include <output_fragment>', `{ vec2 a = texture2D(frN, frW.xz * .19).xy, b = texture2D(frN, frW.zx * .53 + a * .2).xy, c = texture2D(frN, frW.xz * 1.7).xy; float net = 1. - abs(a.x + b.y - 1.) * 5., bub = .5 + .5 * (c.x - .5) * 2.;
          float w = clamp(smoothstep(.42, 1., frF * .92 + net * .3 + bub * .16 - .1), 0., 1.) * step(.02, frF); outgoingLight = mix(outgoingLight, vec3(${(o.white || [.62, .6, .55]).join()}) * (.75 + .5 * bub), w * .92); }
        #include <output_fragment>`); };
    m.customProgramCacheKey = () => key + '-froth'; m.needsUpdate = true;
  }
  return { figure, falls, spray, swell, surface, froth, material, noise, BODY, POSE };
})();
