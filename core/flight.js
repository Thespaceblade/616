// 616 | Powered flight for any jointed figure: poses, jets, trails and the light they throw. Nothing here belongs to one scene or one suit.
//
//   FLIGHT.path(keys, { loop })          keys [{ t, p: [x, y, z] }] in seconds and metres -> { dur, at(t, out), vel(t, out), acc(t, out) }
//   FLIGHT.flier(S, fig, o)              a figure that flies a path; f.at(t) puts everything (body, limbs, jets, trail, light) where second t has
//                                        them. It keeps no history, so a still, a loop and a jump in time all give the same picture.
//     path        from FLIGHT.path                      face    [x, z] it looks toward while it stands still in the air
//     jets        { boots, palms, back }: nozzle size, 0 for none; or a list of { on: Object3D, dir: [x, y, z], size, like: 'boot' | 'palm' }
//     core, edge  the flame's two colours               power   strength of the flame (1)
//     trail       { life, width, tint, wind } or false  light   { strength, range, wash } or false
//     ground      (x, z) -> height of the flat surface below, or null: the jets light and scour it
//     pose        t -> { hover: 1 } and so on, instead of the poses the motion asks for
//   FLIGHT.POSES                         hover, launch, cruise, bank, brake. FLIGHT.add(name, pose) adds one
//   FLIGHT.mix({ cruise: .7, bank: .3 }) a blend of them; FLIGHT.wear(fig, mixed) puts a figure in it
//   FLIGHT.read(vel, acc)                the blend a motion asks for
//   FLIGHT.flames(S, o), FLIGHT.trail(S, o)   the effects alone, for anything else that burns or leaves a line behind it
//
// A figure needs `fig.rig`, as core/characters.js gives: trunk, head, legs, knees, feet, hands and arms[i].reach(x, y, z, pole...), the
// first of each pair on its -x side, facing +z. Lengths are read from the figure, so any scale will do.
window.FLIGHT = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = c => new T.Color(c);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

  // ---------- where: a smooth line through timed points
  function path(keys, { loop = false } = {}) {
    const n = keys.length, dur = keys[n - 1].t, P = keys.map(k => V(...k.p)), slope = P.map((p, i) => {
      const a = i ? i - 1 : loop ? n - 2 : 0, b = i < n - 1 ? i + 1 : loop ? 1 : n - 1, wrap = loop && (!i || i === n - 1) ? dur : 0;
      return P[b].clone().sub(P[a]).divideScalar(Math.max(1e-6, keys[b].t - keys[a].t + wrap));
    });
    keys.forEach((k, i) => { if (k.still) slope[i].set(0, 0, 0); });
    const at = (t, out = V()) => {
      t = loop ? ((t % dur) + dur) % dur : clamp(t, 0, dur); let i = 0; while (i < n - 2 && t > keys[i + 1].t) i++;
      const h = keys[i + 1].t - keys[i].t, u = (t - keys[i].t) / h, u2 = u * u, u3 = u2 * u;
      return out.set(0, 0, 0).addScaledVector(P[i], 2 * u3 - 3 * u2 + 1).addScaledVector(slope[i], (u3 - 2 * u2 + u) * h).addScaledVector(P[i + 1], 3 * u2 - 2 * u3).addScaledVector(slope[i + 1], (u3 - u2) * h);
    };
    const a = V(), b = V(), c = V(), H = .22;   // read over a moment, not at a point: a body does not change its attitude at once
    return { dur, loop, at, vel: (t, out = V()) => out.copy(at(t + H, a)).sub(at(t - H, b)).divideScalar(2 * H), acc: (t, out = V()) => { at(t + 2 * H, a); at(t - 2 * H, b); at(t, c); return out.copy(a).add(b).addScaledVector(c, -2).divideScalar(4 * H * H); } };
  }

  // ---------- how: poses as plain numbers, so that any two can be mixed
  // lean: the body forward from upright. twist: chest about the spine. nod: the head. hip [forward, out], knee, foot (toes down), hand [x out, y, z]
  // from the hips in the trunk's frame, pole: where the elbow points, palm: which way the palm and its jet face. Pairs are given [-x side, +x side] or once for both.
  const one = { lean: 0, twist: 0, nod: 0, hip: [0, .05], knee: 0, foot: 0, hand: [.4, 0, .05], pole: [1, -.2, -.6], palm: [.2, -1, 0], boot: 1, jet: 1 }, POSES = {}, KEYS = Object.keys(one), LEN = {};
  const pairOf = (v, k) => { const w = Array.isArray(one[k]), two = w ? Array.isArray(v[0]) : Array.isArray(v), l = two ? v : [v, v]; return l.flat(); };
  const SOLO = new Set(['lean', 'twist', 'nod', 'boot', 'jet']);
  const add = (name, p) => { const o = {}; for (const k of KEYS) { const v = p[k] ?? one[k]; o[k] = SOLO.has(k) ? [v] : pairOf(v, k); LEN[k] = o[k].length; } POSES[name] = o; };
  add('hover', { lean: .06, nod: .1, hip: [[-.2, .09], [.05, .07]], knee: [.42, .16], foot: .45, hand: [.43, .1, .14], pole: [1, .1, -.7], palm: [.3, -1, .12], boot: .55, jet: .5 });
  add('launch', { lean: -.04, nod: -.34, hip: [0, .035], knee: .04, foot: .6, hand: [.31, -.05, -.05], pole: [1, 0, -.5], palm: [.16, -1, -.06], boot: 1, jet: .95 });
  add('cruise', { lean: 1.46, nod: -.92, hip: [[.05, .035], [.1, .035]], knee: [.06, .12], foot: 1, hand: [.27, -.05, -.13], pole: [1, 0, -.6], palm: [.12, -1, -.1], boot: 1, jet: .34 });
  add('bank', { lean: 1.38, twist: .3, nod: -.8, hip: [[-.24, .09], [.2, .04]], knee: [.62, .1], foot: .9, hand: [[.56, .3, .1], [.3, 0, -.16]], pole: [1, .1, -.6], palm: [[.5, -1, .1], [.1, -1, -.1]], boot: .95, jet: .7 });
  add('brake', { lean: -.42, nod: .34, hip: [[-.62, .1], [-.36, .1]], knee: [.74, .36], foot: -.05, hand: [.4, .42, .46], pole: [1, -.5, -.2], palm: [.16, -.34, 1], boot: .85, jet: 1 });
  function mix(w) {
    let sum = 0; for (const n in w) if (w[n] > 0) { if (!POSES[n]) throw new RangeError('Unknown pose ' + n); sum += w[n]; }
    const out = {}; for (const k of KEYS) { out[k] = new Array(LEN[k]).fill(0); if (!sum) { out[k] = POSES.hover[k].slice(); continue; } for (const n in w) if (w[n] > 0) for (let i = 0; i < LEN[k]; i++) out[k][i] += POSES[n][k][i] * w[n] / sum; }
    return out;
  }
  // flip: the same pose seen in a mirror (a bank to the other side)
  function flip(p) { const o = {}; for (const k of KEYS) { const l = p[k], h = l.length / 2; o[k] = SOLO.has(k) ? (k === 'twist' ? [-l[0]] : l) : [...l.slice(h), ...l.slice(0, h)]; } return o; }
  // turn: -1 to 1, how hard and which way it is banking; the two mirrored poses meet in the middle, so it rolls through level without a jump
  function lay(w, turn) { const a = mix(w), b = flip(a), k = clamp(turn * 3 + .5), o = {}; for (const n of KEYS) o[n] = a[n].map((v, i) => b[n][i] + (v - b[n][i]) * k); return o; }
  function wear(fig, p) {
    const r = fig.rig; if (!r) throw new TypeError('FLIGHT needs a figure with a rig');
    if (r.trunk) { r.trunk.rotation.y = p.twist[0]; } if (r.head) { r.head.rotation.x = p.nod[0]; r.head.rotation.y = -p.twist[0] * .5; }
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, h = r.legs?.[i], k = r.knees?.[i], f = r.feet?.[i], q = i * 3, a = r.arms?.[i];
      if (h) h.rotation.set(p.hip[i * 2], 0, s * p.hip[i * 2 + 1]); if (k) k.rotation.set(p.knee[i], 0, 0); if (f) f.rotation.set(p.foot[i], 0, 0);
      if (a) { if (a.wrist) { a.wrist.axis = null; a.wrist.bend = 1.15; a.wrist.hint = [s * p.palm[q], p.palm[q + 1], p.palm[q + 2]]; } a.reach(s * p.hand[q], p.hand[q + 1], p.hand[q + 2], s * p.pole[q], p.pole[q + 1], p.pole[q + 2]); }
    }
    return fig;
  }
  // The poses a motion asks for: standing in the air, going up, going along, turning, slowing.
  function read(v, a) {
    const s = v.length(), flat = Math.hypot(v.x, v.z), fast = ss(5, 17, flat + Math.max(0, -v.y) * .6), up = ss(1.2, 6, v.y) * (1 - fast);
    const along = s > .5 ? a.dot(v) / s : 0, side = flat > 1 ? (a.x * v.z - a.z * v.x) / flat : 0;   // + toward the body's own +x
    const brake = ss(3, 11, -along) * ss(2.5, 7, s) * (1 - ss(26, 40, s)), turn = clamp(side / 26, -1, 1) * fast, bank = ss(.2, .95, Math.abs(turn)) * (1 - brake);
    const w = { brake, bank: fast * bank, cruise: fast * (1 - bank) * (1 - brake), launch: up * (1 - brake) }; w.hover = Math.max(0, 1 - w.brake - w.bank - w.cruise - w.launch);
    return { w, turn, fast: fast * (1 - brake), speed: s };
  }

  // ---------- jets: every flame of a scene's flier in one draw, each a streak that turns about its own axis to face the eye, with a flare at its mouth
  const OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
  const glow = (vertexShader, fragmentShader, uniforms, o = {}) => new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, ...o });
  const NOISE = 'float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }\nfloat ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }\n';
  function flames(S, { max = 12, core = '#fff2d8', edge = '#ff8a2e', power = 1 } = {}) {
    const n = max * 2, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4), aA = new T.InstancedBufferAttribute(A, 4).setUsage(T.DynamicDrawUsage), aB = new T.InstancedBufferAttribute(B, 4).setUsage(T.DynamicDrawUsage); g.setAttribute('iA', aA); g.setAttribute('iB', aB); g.instanceCount = 0;
    const u = { core: { value: C(core) }, edge: { value: C(edge) }, time: { value: 0 }, power: { value: power } };
    const m = glow(`attribute vec4 iA, iB; varying vec2 q; varying float k, flare, sd; void main(){ vec3 a = (modelViewMatrix * vec4(iA.xyz, 1.)).xyz; k = iB.w; sd = iA.x * 3.1 + iA.w * 91.; flare = step(dot(iB.xyz, iB.xyz), 1e-8); vec3 p;
        if (flare > .5) { q = vec2(position.x, position.y * 2. - 1.); p = a + vec3(q, 0.) * iA.w; p += normalize(-a) * iA.w * .15; }
        else { vec3 d = mat3(modelViewMatrix) * iB.xyz, w = cross(d, a); w = w / max(1e-5, length(w)); q = position.xy; p = a + d * (q.y * 1.06 - .06) + w * q.x * iA.w * (1. + q.y * .5); }
        gl_Position = projectionMatrix * vec4(p, 1.); }`,
    `uniform vec3 core, edge; uniform float time, power; varying vec2 q; varying float k, flare, sd; ${NOISE}
      void main(){ vec3 c;
        if (flare > .5) { float r = length(q); float s = pow(max(0., 1. - r), 3.); c = edge * s * .85 + core * pow(max(0., 1. - r * 3.2), 2.) * 3.4; }
        else { float y = clamp(q.y, 0., 1.), n = ns(vec2(q.x * 2. + sd, y * 5. - time * 19.)), wide = .52 * (1. - y * .62) + .16 * n * y, body = smoothstep(wide, 0., abs(q.x)), tip = pow(1. - y, 1.25) * smoothstep(-.0, .05, q.y);
          float heart = smoothstep(wide * .42 * (1. - y), 0., abs(q.x)) * smoothstep(.72, 0., y), diamonds = .7 + .5 * pow(.5 + .5 * cos(y * 38. - .6), 3.) * (1. - y);
          c = edge * body * body * tip * (1.5 + n) + core * heart * diamonds * 7.; }
        gl_FragColor = vec4(c * k * power, 1.);${OUT}}`, u);
    const mesh = new T.Mesh(g, m); mesh.name = 'Jets'; mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.userData.noContact = mesh.userData.keep = true; S.add(mesh); let i = 0;
    const put = (p, w, d, k) => { if (i >= n) return; A.set([p.x, p.y, p.z, w], i * 4); B.set([d ? d.x : 0, d ? d.y : 0, d ? d.z : 0, k], i * 4); i++; };
    return { mesh, begin(t = 0) { i = 0; u.time.value = t; }, add(p, dir, len, width, k = 1) { put(p, width, dir.clone().multiplyScalar(len), k); put(p, width * 3.4, null, k); }, end() { g.instanceCount = i; aA.needsUpdate = aB.needsUpdate = true; } };
  }

  // ---------- trails: a ribbon for each line, wide where it is old, turned to the eye; hot by the jets, then thin vapour in the moonlight
  function trail(S, { lines = 2, steps = 90, hot = '#ff9a48', tint = '#7f93b8', width = .16, spread = 1.5, glow: k = 1 } = {}) {
    const n = lines * (steps + 1) * 2, P = new Float32Array(n * 3), D = new Float32Array(n * 3), Q = new Float32Array(n * 4), idx = [];
    for (let l = 0; l < lines; l++) for (let i = 0; i < steps; i++) { const a = (l * (steps + 1) + i) * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const g = new T.BufferGeometry(), at = [['position', P, 3], ['dir', D, 3], ['q', Q, 4]].map(([nm, arr, s]) => { const x = new T.BufferAttribute(arr, s).setUsage(T.DynamicDrawUsage); g.setAttribute(nm, x); return x; }); g.setIndex(idx);
    const u = { hot: { value: C(hot) }, tint: { value: C(tint) }, k: { value: k } };
    const m = glow(`attribute vec3 dir; attribute vec4 q; varying vec4 v; varying float s; void main(){ vec4 a = modelViewMatrix * vec4(position, 1.); vec3 d = mat3(modelViewMatrix) * dir, w = cross(d, a.xyz); w /= max(1e-5, length(w)); a.xyz += w * q.x * q.y; v = q; s = dot(position, vec3(.31, .17, .23)); gl_Position = projectionMatrix * a; }`,
      `uniform vec3 hot, tint; uniform float k; varying vec4 v; varying float s; ${NOISE}
      void main(){ float age = v.z, x = v.x, n = ns(vec2(s * 1.7, x * 1.6 + s * .4)), body = pow(max(0., 1. - x * x), 1.6) * (.45 + .85 * n), fade = (1. - age) * (1. - age), heat = exp(-age * 15.);
        vec3 c = tint * body * fade * .26 + hot * (pow(max(0., 1. - abs(x)), 2.) * heat * 1.5 + body * exp(-age * 6.) * .12); float a = clamp(body * fade * .22, 0., 1.);
        gl_FragColor = vec4(c * v.w * k, a * v.w);${OUT}}`, u, { blendDst: T.OneMinusSrcAlphaFactor });
    const mesh = new T.Mesh(g, m); mesh.name = 'Trails'; mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.userData.noContact = mesh.userData.keep = true; S.add(mesh);
    const a = V(), b = V();
    return { mesh, lines, steps,
      // point(line, age 0..1, out) gives the line; strength(age) how much was burning when that bit was laid
      set(point, strength = () => 1) {
        for (let l = 0; l < lines; l++) for (let i = 0; i <= steps; i++) {
          const age = Math.pow(i / steps, 1.7), o = (l * (steps + 1) + i) * 2; point(l, age, a); point(l, Math.min(1.01, age + .004), b).sub(a).normalize(); const w = width * (1 + spread * 6 * Math.pow(age, .75)), s = strength(age);
          for (let j = 0; j < 2; j++) { const e = o + j; P.set([a.x, a.y, a.z], e * 3); D.set([b.x, b.y, b.z], e * 3); Q.set([j ? 1 : -1, w, age, s], e * 4); }
        }
        at.forEach(x => { x.needsUpdate = true; });
      } };
  }
  // What the jets do to a flat surface under them: a pool of light and rings of air or spray running out.
  function wash(S, { color = '#ff9a48', max = 11 } = {}) {
    const u = { col: { value: C(color) }, k: { value: 0 }, time: { value: 0 } }, m = glow('varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      `uniform vec3 col; uniform float k, time; varying vec2 q; ${NOISE} void main(){ float r = length(q), a = atan(q.y, q.x), n = mix(.5, ns(vec2(cos(a) * 3.2 + 9., sin(a) * 3.2 + r * 6. - time * 5.)), smoothstep(.05, .3, r)), e = smoothstep(1., .55, r); float c = exp(-r * r * 9.) * .75 + pow(.5 + .5 * sin(r * 22. - time * 15. + n * 3.), 5.) * n * e * exp(-r * 2.6) * .55; gl_FragColor = vec4(col * c * k, 1.);${OUT}}`, u, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), m); mesh.rotation.x = -PI / 2; mesh.name = 'Jet wash'; mesh.renderOrder = 6; mesh.userData.noContact = mesh.userData.keep = true; S.add(mesh);
    return { mesh, set(p, y, thrust, t) { const h = y == null ? 99 : p.y - y, k = thrust * (1 - ss(1, max, h)); mesh.visible = k > .004; if (!mesh.visible) return; mesh.position.set(p.x, y + .05, p.z); mesh.scale.setScalar(2.6 + h * .75); u.k.value = k; u.time.value = t; } };
  }

  // ---------- all of it on one figure
  function flier(S, fig, o = {}) {
    const r = fig.rig; if (!r) throw new TypeError('FLIGHT needs a figure with a rig');
    fig.traverse(x => { if (x.isMesh) x.userData.dynamic = true; });
    const root = new T.Group(), P = o.path; root.name = 'Flier'; root.userData.dynamic = true; S.add(root); fig.position.set(0, 0, 0); fig.rotation.set(0, 0, 0); root.add(fig); root.updateMatrixWorld(true);
    const size = fig.scale.y || 1, mid = o.middle ?? (r.trunk ? r.trunk.getWorldPosition(V()).y - root.position.y + .2 * size : 1.1 * size); fig.position.y = -mid;
    // the nozzles
    const J = Array.isArray(o.jets) ? o.jets : null, sz = { boots: 1, palms: 1, back: 0, ...(J ? {} : o.jets) }, noz = J ? J.map(j => ({ ...j, dir: V(...(j.dir || [0, -1, 0])) })) : [];
    if (!J) { (r.feet || []).forEach((f, i) => { const at = new T.Object3D(); at.position.set(0, o.sole ?? -.075, .035); f.add(at); if (sz.boots) noz.push({ on: at, dir: V(0, -1, 0), size: sz.boots, like: 'boot', side: i, from: r.knees?.[i] }); }); (r.hands || []).forEach((h, i) => { if (sz.palms) noz.push({ on: h, palm: i, size: sz.palms, like: 'palm' }); }); if (sz.back) (r.back || []).forEach(b => noz.push({ on: b, dir: V(0, -1, 0), size: sz.back, like: 'boot' })); }
    const edge = o.edge || '#ff8a2e', core = o.core || '#fff2d8', fire = flames(S, { max: Math.max(4, noz.length), core, edge, power: o.power ?? 1 });
    const TR = o.trail === false || !P ? null : { life: 3.2, width: .13, wind: [0, .12, 0], ...o.trail }, legs = noz.filter(n => n.like === 'boot').slice(0, 2), line = TR && trail(S, { lines: Math.max(1, legs.length), hot: edge, tint: TR.tint || '#8b9cbd', width: TR.width, spread: TR.spread ?? 1.4, glow: TR.glow ?? 1 });
    const LT = o.light === false ? null : { strength: 3, range: 46, wash: 1, ...o.light }, lamp = LT && new T.PointLight(edge, LT.strength, LT.range, 1.5); if (lamp) { lamp.name = 'Jet light'; S.add(lamp); }
    const pool = o.ground ? wash(S, { color: edge }) : null;
    const v = V(), a = V(), pos = V(), d = V(), w = V(), q = V(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), Y = V(0, 1, 0), face = o.face || [0, 1], yawF = Math.atan2(face[0], face[1]), F = { root, fig, lamp, nozzles: noz, state: null };
    // where the body is and how it lies at a moment; no figure needed, so the trail can ask it about the past
    function lie(t, out = {}) {
      P.vel(t, v); P.acc(t, a); const R = read(v, a), fl = Math.hypot(v.x, v.z), own = o.pose && o.pose(t), wts = own || R.w, p = lay(wts, R.turn), along = clamp((wts.cruise || 0) + (wts.bank || 0));
      const go = ss(1.5, 7, fl), dir = Math.atan2(v.x, v.z), dy = ((dir - yawF + PI * 3) % (2 * PI)) - PI, yaw = yawF + dy * go, climb = Math.atan2(v.y, Math.max(.001, fl));
      E.set(p.lean[0] - climb * along + (1 - along) * clamp(fl / 40, 0, .35) * (1 - (wts.brake || 0)), yaw, 0); out.q = (out.q || new T.Quaternion()).setFromEuler(E).multiply(Q2.setFromAxisAngle(Y, -R.turn * 1.25 * along)); out.p = P.at(t, out.p || V()); out.pose = p; out.w = wts; out.R = R; return out;
    }
    const now = {}, past = {};
    F.at = t => {
      const L = P ? lie(t, now) : { q: Q.identity(), p: pos.copy(root.position), pose: mix(o.pose ? o.pose(t) : { hover: 1 }), w: { hover: 1 }, R: { speed: 0, turn: 0 } };
      root.position.copy(L.p); root.quaternion.copy(L.q); wear(fig, L.pose); root.updateMatrixWorld(true);
      const k = size * (o.jetScale ?? 1), throb = 1 + .06 * Math.sin(t * 47) + .05 * Math.sin(t * 31.7), push = .72 + .5 * ss(4, 34, L.R.speed); let thrust = 0; fire.begin(t);
      for (const n of noz) {
        n.on.getWorldPosition(w); const boot = n.like !== 'palm', pw = (boot ? L.pose.boot[0] : L.pose.jet[0]) * throb;
        if (n.palm != null) { const i = n.palm * 3, s = n.palm ? 1 : -1; d.set(s * L.pose.palm[i], L.pose.palm[i + 1], L.pose.palm[i + 2]).normalize(); if (r.trunk) d.transformDirection(r.trunk.matrixWorld); w.addScaledVector(d, .055 * size); }
        else d.copy(n.dir).transformDirection((n.from || n.on).matrixWorld);   // along the shin, whichever way the toes point
        thrust += pw * n.size; fire.add(w, d, (boot ? 1.15 : .62) * k * n.size * pw * push, (boot ? .15 : .1) * k * n.size, pw);
      }
      fire.end(); thrust /= Math.max(1, noz.length);
      const y = o.ground ? o.ground(L.p.x, L.p.z) : null; if (pool) pool.set(L.p, y, thrust * 1.5 * (LT ? LT.wash : 1), t);
      if (lamp) { q.set(0, -1.5 * size, 0).applyQuaternion(L.q); lamp.position.copy(L.p).add(q); if (y != null && lamp.position.y < y + .5) lamp.position.y = y + .5; lamp.intensity = LT.strength * thrust * throb; }
      if (line) {
        const off = [], M = root.matrixWorld.clone().invert(); legs.forEach((n, i) => { n.on.getWorldPosition(w); off[i] = w.clone().applyMatrix4(M); }); if (!off.length) off[0] = V(0, -mid, 0);
        const cache = new Map(), life = TR.life, was = age => { const key = age.toFixed(5); if (!cache.has(key)) { const L2 = lie(t - age * life, past); cache.set(key, { p: L2.p.clone(), q: L2.q.clone(), s: ss(6, 24, L2.R.speed) * .85 + .15 * ss(.5, 4, L2.R.speed) }); } return cache.get(key); };
        line.set((l, age, out) => { const e = was(age), s = age * life; out.copy(off[l]).applyQuaternion(e.q).add(e.p); const c = 1 - Math.exp(-s * 1.4), ph = (t - s) * 2.3 + l * 2; out.x += TR.wind[0] * s + Math.sin(ph) * .22 * c; out.y += TR.wind[1] * s + Math.sin(ph * 1.31 + 1) * .2 * c; out.z += TR.wind[2] * s + Math.cos(ph * .83) * .22 * c; return out; }, age => was(age).s);
        cache.clear();
      }
      F.state = { w: L.w, speed: L.R.speed, turn: L.R.turn, thrust }; return F;
    };
    F.show = on => { for (const x of [root, fire.mesh, line?.mesh, lamp]) if (x) x.visible = on; if (pool && !on) pool.mesh.visible = false; };
    return F;
  }
  return { path, flier, POSES, add, mix, flip, wear, read, flames, trail, wash };
})();
