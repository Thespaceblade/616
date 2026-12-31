// 616 | The craft kit: shields, round one ship or held up by many. Load after core/spacecraft.js.
//
// ------------------------------------------------------------------ CRAFT.shield(S, o)      a skin of energy round a ship
//   on         an Object3D it moves with, or a function (t, out) => { p, q } as a ship's or fleet's poseAt; or nothing: at, turn
//   size       [30, 12, 40]  half width, height and length, metres (or one number), or `hull`: a registered hull, whose size is taken
//   colour     '#6fc3ff'     colour2 '#e8f6ff' (where it is struck)      cell  3    width of its cells, metres. 0: none
//   rest       .12           how much of it is seen when nothing strikes it, 0 to 1
//   hits       [{ t, at: [x, y, z] direction from the middle, in the ship's frame, k: 1, every: 0 or seconds }]     at most 12 at a time
//   up         1 or t => 0..1    how much of it stands: it goes down cell by cell
//   Cost: 1 draw, 2,560 triangles.
//     CRAFT.shield(S, { on: ship.group, hull: 'test-freighter', hits: [{ t: 2, at: [1, .3, .2], every: 3 }] });
//
// ------------------------------------------------------------------ CRAFT.wall(S, o)        many craft linked wing to wing, that hold a barrier between them
//   hull       a registered name          cols, rows   16, 9
//   at         [0, 0, 0]     its middle       heading  0     degrees clockwise from -z: the way its ships face, and the side the barrier holds
//   tilt       0             degrees it leans back
//   gap        [1.25, 1]     from ship to ship, across in spans and up in lengths                bow  .25    how far it is hollowed, as a share of its width; or
//   shape      (a, b) => [x, y, z]     a and b from -1 to 1 across and up: any surface, in the wall's own frame (+z: the way its ships face)
//   stagger    .5            every other row moved over by this much of a gap
//   gather     1 or t => 0..1     0: apart and unlinked, 1: linked. The ships come in one after another from `from`
//   from       (i, random) => [x, y, z]     where each comes from, in the wall's frame (default: from behind and all sides)
//   power      1 or t => 0..1.5   strength of the barrier          colour  '#ffc46b'   links and rims      colour2  '#7fb8ff'   the skin between
//   hits       [{ t, at: [a, b], r: 60 (metres), k: 1, every }]     blows it takes: light runs out from there, at most 12 at a time
//   lost       [{ i (or at: [a, b], r), t }]     ships gone from t on. The cells beside them go out; .lostAt(i) tells when, to put a CRAFT.wreck there
//   Handle: .poseAt(i, t, out), .index(a, b), .pointAt(a, b, out) in the scene, .cols, .rows, .count
//   Cost: the hull's draws at the levels in view, 1 for the barrier, 1 for lights. 16 x 9 ships: 288 triangles for the barrier.
//     CRAFT.wall(S, { hull: 'test-dart', cols: 20, rows: 11, at: [0, 900, 0], heading: 180, gather: t => t / 4, hits: [{ t: 6, at: [.1, 0], r: 120, every: 4 }] });
(() => {
  'use strict';
  const T = THREE, { clamp, lerp, ss, lite, redraw, NOISE, noise, OUT, before, handle } = COSMOS.kit, { V, u, lin, copies, lamps, blank, OVER, FOG, fogIn } = CRAFT.kit, { PI, sin, cos, min, max, floor, hypot, sqrt, abs, exp } = Math, val = (v, t, d = 1) => typeof v === 'function' ? v(t) : v ?? d;
  const MAXH = 12, none = () => Array.from({ length: MAXH }, () => new T.Vector4(0, 0, 0, -1));
  // The blows that can be seen at second t: [hit, seconds since], the newest first.
  const struck = (hits, t, last) => { const L = []; for (const h of hits || []) { let a = t - (h.t || 0); if (a < 0) continue; if (h.every) a %= h.every; if (a < last) L.push([h, a]); } return L.sort((p, q) => p[1] - q[1]).slice(0, MAXH); };
  const CELLS = `vec4 hexa( vec2 p ) { vec2 s = vec2( 1., 1.7320508 ), h = s * .5, a = mod( p, s ) - h, b = mod( p - h, s ) - h, g = dot( a, a ) < dot( b, b ) ? a : b; vec2 q = abs( g ); return vec4( g, .5 - max( dot( q, vec2( .5, .8660254 ) ), q.x ), fract( sin( dot( floor( ( p - g ) * 4. + .5 ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) ); }`;
  const END = `vec4 keep = gl_FragColor; gl_FragColor = vec4( keep.rgb / max( keep.a, 1e-4 ), 1. ); ${OUT} gl_FragColor = vec4( gl_FragColor.rgb * keep.a, keep.a );`;

  function shield(S, opts = {}) {
    const o = { on: null, at: [0, 0, 0], turn: [0, 0, 0], size: null, colour: '#6fc3ff', colour2: '#e8f6ff', cell: 3, rest: .12, hits: [], up: 1, ...opts }, U = { ...noise(), ...FOG(S), t: u(0), cA: u(new T.Color()), cB: u(new T.Color()), hit: u(none()), up: u(1), rest: u(.1), cell: u(3), siz: u(V(1, 1, 1)) };
    const m = K.mat.shader({ ...OVER, side: T.DoubleSide, uniforms: U, vertexShader: `varying vec3 vP, vN, vE; varying float vF; uniform vec3 siz; void main() { vP = position; vec4 mv = modelViewMatrix * vec4( position * siz, 1. ); vN = normalize( normalMatrix * ( position / siz ) ); vE = - mv.xyz; vF = - mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: NOISE + CELLS + `varying vec3 vP, vN, vE; varying float vF; uniform vec3 cA, cB, siz, fogC, fogR; uniform vec4 hit[ ${MAXH} ]; uniform float t, up, rest, cell;
        void main() { vec3 v = normalize( vP ), q = v * siz, w = pow( abs( v ), vec3( 6. ) ); float rim = pow( 1. - abs( dot( normalize( vN ), normalize( vE ) ) ), 2.6 ), line = 0., id = .5;
          if ( cell > 0. ) { vec2 p = w.y > w.x && w.y > w.z ? q.xz : w.x > w.z ? q.zy : q.xy; vec4 h = hexa( p / cell ); float aa = max( fwidth( h.z ), 1e-4 ); line = ( 1. - smoothstep( .02, .05 + aa, h.z ) ) * ( 1. - smoothstep( .15, .5, aa ) ); id = h.w; }
          float blow = 0., glow = 0.; for ( int i = 0; i < ${MAXH}; i ++ ) { if ( hit[ i ].w < 0. ) continue; float a = hit[ i ].w, d = acos( clamp( dot( v, normalize( hit[ i ].xyz ) ), -1., 1. ) ), k = length( hit[ i ].xyz ), ring = exp( - pow( ( d - a * 1.5 ) * 9., 2. ) ) * exp( - a * 2.2 ); blow += k * ( ring * .8 + exp( - d * d * 26. ) * exp( - a * 3.4 ) * 1.6 ); glow += k * exp( - d * 2.2 ) * exp( - a * 1.8 ); }
          vec4 n = n4( v * .8 + vec3( 0., t * .05, 0. ) ); float stands = smoothstep( id * .7 + n.r * .3 - .02, id * .7 + n.r * .3 + .06, up * 1.1 - .03 ), a = rest * ( rim * 1.1 + .06 + .30 * line * ( .3 + n.b ) ) + blow * ( .45 + .8 * line ) + glow * ( .22 * line + .06 ); a *= stands; float f = 1. - smoothstep( fogR.x, fogR.y, vF );
          vec3 c = mix( cA, cB, clamp( blow * .8, 0., 1. ) ) * a * 1.7; gl_FragColor = vec4( c, clamp( a * .45, 0., .8 ) ) * f; ${END} }` });
    m.userData.nycFx = 1; const mesh = new T.Mesh(new T.IcosahedronGeometry(1, 11), m); mesh.name = 'Shield'; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.userData.keep = mesh.userData.noContact = mesh.userData.dynamic = true; const now = blank(), M = new T.Matrix4();
    function look() { const s = o.size ?? (o.hull ? (h => [h.span * .72, h.length * .3, h.length * .68])(CRAFT.hull(o.hull)) : [30, 12, 40]); U.siz.value.set(...(typeof s === 'number' ? [s, s, s] : s)); U.cA.value.copy(lin(o.colour)); U.cB.value.copy(lin(o.colour2)); U.cell.value = o.cell; U.rest.value = o.rest; }
    const undo = before(S, () => fogIn(S, U)), h = handle(S, o, { mesh, set: look, update(t) { U.t.value = t % 1000; U.up.value = clamp(val(o.up, t)); mesh.visible = U.up.value > .002 && !(o.hull && CRAFT.hull(o.hull).missing); const L = struck(o.hits, t, 2.4); U.hit.value.forEach((v, i) => { const e = L[i]; if (e) { const d = V(...(e[0].at || [0, 0, 1])).normalize().multiplyScalar(e[0].k ?? 1); v.set(d.x, d.y, d.z, e[1]); } else v.w = -1; });
      if (typeof o.on === 'function') { o.on(t, now); mesh.position.copy(now.p); mesh.quaternion.copy(now.q); mesh.visible &&= now.show !== false; } else if (!o.on) { mesh.position.set(...o.at); mesh.rotation.set(...o.turn); } }, dispose() { undo(); mesh.removeFromParent(); mesh.geometry.dispose(); m.dispose(); } });
    look(); h.update(S.t || 0); if (o.on?.isObject3D) o.on.add(mesh); else S.add(mesh); S.own?.(m); S.own?.(mesh.geometry); return h;
  }

  // ------------------------------------------------------------------ the wall
  function wall(S, opts = {}) {
    const o = { cols: 16, rows: 9, at: [0, 0, 0], heading: 0, tilt: 0, gap: [1.25, 1], bow: .25, shape: null, stagger: .5, gather: 1, from: null, power: 1, colour: '#ffc46b', colour2: '#7fb8ff', hits: [], lost: [], scale: 1, seed: 1, ...opts }, h0 = CRAFT.hull(o.hull); let n, W, H, base, away, delay, gone, body, glow, mesh, poses, grid; const Q = new T.Quaternion(), O = V(), cE = h0.engines.map(e => lin(e.colour || '#8fd0ff'));
    const U = { ...noise(), ...FOG(S), t: u(0), cA: u(new T.Color()), cB: u(new T.Color()), hit: u(none()), rad: u(new Float32Array(MAXH)), pow_: u(1), dim: u(new T.Vector4()) };
    const m = K.mat.shader({ ...OVER, side: T.DoubleSide, uniforms: U, vertexShader: `attribute vec2 aG; attribute float aL; varying vec2 vG; varying vec3 vP; varying float vF, vL; void main() { vG = aG; vP = position; vL = aL; vec4 mv = modelViewMatrix * vec4( position, 1. ); vF = - mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: NOISE + `varying vec2 vG; varying vec3 vP; varying float vF, vL; uniform vec3 cA, cB, fogC, fogR; uniform vec4 hit[ ${MAXH} ], dim; uniform float t, pow_, rad[ ${MAXH} ]; // dim: cell across, cell up
        void main() { vec2 g = fract( vG ), aa = fwidth( vG ) * 1.2; vec2 e = min( g, 1. - g ) * dim.xy, ee = vec2( abs( g.x - g.y ), abs( 1. - g.x - g.y ) ) * dim.xy; float w = .035 * dim.x, pw = max( aa.x * dim.x, w * .5 );
          float side = exp( - e.y * e.y / ( w * w + pw * pw ) ) + exp( - e.x * e.x / ( w * w + pw * pw ) ), run = .55 + .45 * n4( vec3( vG * .7 + vec2( t * .35, - t * .22 ), t * .05 ) ).b; vec4 n = n4( vec3( vG * .31, t * .06 ) ), n2 = n4( vec3( vG * 1.3 + n.rg, - t * .11 ) );
          float blow = 0., ring = 0.; for ( int i = 0; i < ${MAXH}; i ++ ) { if ( hit[ i ].w < 0. ) continue; float a = hit[ i ].w, d = length( vP - hit[ i ].xyz ) / rad[ i ]; ring += exp( - pow( ( d - a * 1.6 ) * 4., 2. ) ) * exp( - a * 1.5 ); blow += exp( - d * d * 2.4 ) * exp( - a * 1.7 ); }
          float skin = ( .10 + .20 * smoothstep( .4, .7, n.r * .6 + n2.g * .4 ) + .10 * n2.b ), live = clamp( vL, 0., 1. ), flick = smoothstep( .02, .3, live ); float a1 = side * run * ( .75 + .9 * ring + .8 * blow ), a2 = skin + ring * .5 + blow * .75; float f = 1. - smoothstep( fogR.x, fogR.y, vF );
          vec3 c = ( cA * a1 * 2.3 + mix( cB, cA, clamp( blow + ring * .5, 0., 1. ) ) * a2 ) * flick * pow_; gl_FragColor = vec4( c, clamp( a1 * .95 + a2 * .55, 0., .92 ) * flick * min( pow_, 1. ) ) * f; ${END} }` }); m.userData.nycFx = 1;
    const local = (a, b, row = 0) => { if (o.shape) return V(...o.shape(a, b)); const w = W / 2, hh = H / 2, r2 = a * a + b * b * (hh / w) ** 2; return V(a * w, b * hh, o.bow * w * r2); };
    function plan() {
      n = o.cols * o.rows; W = (o.cols - 1 + (o.rows > 1 ? o.stagger : 0)) * h0.span * o.scale * o.gap[0] || 1; H = (o.rows - 1) * h0.length * o.scale * o.gap[1] || 1; const R = K.rng(o.seed * 733 + 9); O.set(...o.at); Q.setFromEuler(new T.Euler(-o.tilt * PI / 180, PI - o.heading * PI / 180, 0, 'YXZ')); base = []; away = []; delay = [];
      const steps = (o.cols - 1 + (o.rows > 1 ? o.stagger : 0)) || 1, M = new T.Matrix4(), e = .01;
      for (let j = 0; j < o.rows; j++) for (let i = 0; i < o.cols; i++) { const a = (i + (j % 2 ? o.stagger : 0)) / steps * 2 - 1, b = o.rows > 1 ? j / (o.rows - 1) * 2 - 1 : 0, p = local(a, b), x = local(a + e, b).sub(local(a - e, b)).normalize(), y = local(a, b + e).sub(local(a, b - e)).normalize(), z = x.clone().cross(y).normalize(); y.crossVectors(z, x); M.makeBasis(x, y, z); base.push({ p, q: new T.Quaternion().setFromRotationMatrix(M), a, b }); const k = base.length - 1; away.push(V(...(o.from ? o.from(k, R) : [p.x * (1.6 + R()) + (R() - .5) * W, p.y * (1.4 + R()) + (R() - .5) * W * .6, -W * (.8 + 1.4 * R())]))); delay.push(.55 * R() + .15 * hypot(a, b)); }
      gone = new Float32Array(n).fill(1e9); for (const l of o.lost) { if (l.i != null) gone[l.i] = min(gone[l.i], l.t || 0); else base.forEach((q, i) => { if (hypot((q.a - l.at[0]) * W / 2, (q.b - l.at[1]) * H / 2) < (l.r ?? 40)) gone[i] = min(gone[i], (l.t || 0) + .12 * hypot(q.a - l.at[0], q.b - l.at[1])); }); }
      U.dim.value.set(W / steps, H / max(1, o.rows - 1), 0, 0); U.cA.value.copy(lin(o.colour)); U.cB.value.copy(lin(o.colour2));
    }
    const linked = (i, t) => { const g = clamp(val(o.gather, t)); return t >= gone[i] ? 0 : ss(0, 1, clamp((g * 1.7 - delay[i]) / .95)); }, tmp = V();
    function poseAt(i, t, out = blank()) {
      const B = base[i], k = linked(i, t), k3 = t >= gone[i] ? 1 : k; out.p.copy(B.p); if (k3 < 1) { const c = 1 - k3; out.p.addScaledVector(tmp.copy(away[i]).sub(B.p), c * c * (1.6 - .6 * c)); out.p.y += sin(k3 * PI) * H * .05 * (i % 3 - 1); } const s = h0.length * .012; out.p.x += s * sin(t * .7 + i * 1.7); out.p.y += s * sin(t * .9 + i * 2.3); out.q.copy(B.q); if (k3 < 1) out.q.multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, (1 - k3) * 1.4 * (i % 2 ? 1 : -1)))); out.p.applyQuaternion(Q).add(O); out.q.premultiply(Q); out.scale = o.scale; out.show = t < gone[i]; return out;
    }
    function build() {
      body?.dispose(); glow?.dispose(); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); } plan(); poses = Array.from({ length: n }, blank); body = copies(S, h0, n, { tint: o.tint ?? .1 }); body.put(poses);  glow = lamps(S, n * h0.engines.length); h.group = body.group;
      const P = [], G = [], I = [], g = new T.BufferGeometry(), id = (i, j) => j * o.cols + i; grid = []; for (let j = 0; j < o.rows - 1; j++) for (let i = 0; i < o.cols - 1; i++) { const c = [id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)], b = P.length / 3; c.forEach((k, q) => { P.push(...base[k].p.toArray()); G.push(i + (q & 1), j + (q >> 1)); }); I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); grid.push(c); }
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aG', new T.Float32BufferAttribute(G, 2)); g.setAttribute('aL', new T.Float32BufferAttribute(new Float32Array(P.length / 3), 1).setUsage(T.DynamicDrawUsage)); g.setIndex(I); mesh = h.mesh = new T.Mesh(g, m); mesh.name = 'Barrier'; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.userData.keep = mesh.userData.noContact = true; S.add(mesh);
    }
    const inv = new T.Quaternion(), pp = V();
    function update(t) {
      for (let i = 0; i < n; i++) poseAt(i, t, poses[i]); const A = mesh.geometry.attributes; grid.forEach((c, q) => { const l = min(...c.map(i => ss(.86, 1, linked(i, t)))); c.forEach((i, k) => { const p = poses[i].p; A.position.setXYZ(q * 4 + k, p.x, p.y, p.z); A.aL.setX(q * 4 + k, l); }); }); A.position.needsUpdate = A.aL.needsUpdate = true; if (h0.missing) mesh.visible = false;
      U.t.value = t % 1000; U.pow_.value = val(o.power, t); const L = struck(o.hits, t, 3); U.hit.value.forEach((v, i) => { const e = L[i]; if (e) { pointAt(...(e[0].at || [0, 0]), pp); v.set(pp.x, pp.y, pp.z, e[1]); U.rad.value[i] = (e[0].r ?? 60) * sqrt(e[0].k ?? 1); } else v.w = -1; });
      glow.begin(); for (const p of poses) if (p.show) h0.engines.forEach((e, k) => glow.put(pp.set(...e.at).multiplyScalar(p.scale).applyQuaternion(p.q).add(p.p), (e.size || 1) * 1.7 * p.scale, cE[k], .8)); glow.end();
    }
    const pointAt = (a, b, out = V()) => out.copy(local(a, b)).applyQuaternion(Q).add(O), undo = before(S, () => fogIn(S, U));
    const h = handle(S, o, { poseAt, pointAt, lostAt: i => gone[i], index(a, b) { let best = 0, d = 1e9; base.forEach((q, i) => { const e = hypot(q.a - a, q.b - b); if (e < d) { d = e; best = i; } }); return best; }, get cols() { return o.cols; }, get rows() { return o.rows; }, get count() { return n; }, stats: () => body.used.slice(), show(v) { body.group.visible = glow.mesh.visible = mesh.visible = !!v; }, set(p) { if (Object.keys(p).some(k => !['gather', 'power', 'hits'].includes(k))) build(); }, update, dispose() { undo(); body.dispose(); glow.dispose(); mesh.removeFromParent(); mesh.geometry.dispose(); m.dispose(); } });
    build(); update(S.t || 0); S.own?.(m); return h;
  }
  Object.assign(CRAFT, { shield, wall }); Object.assign(CRAFT.kit, { struck, val });
})();
