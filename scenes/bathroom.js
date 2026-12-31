// 616 | The bathroom of an old rented flat, at its true size and worked down to the half millimetre: a room only, with no event, camera or date in it.
// scenes/antman-bath.js uses it for Scott Lang's first shrinking (Ant-Man, 2015); dev/antman-bath.html#room shows it alone.
//
//   const R = await BATHROOM.build(S, { renderer, light: 1, tint: [r, g, b], lite, basin: true })
//        light, tint   how bright the windows are, and the colour of the day outside
//     R.group, R.parts     everything, and the pieces by name (tub, drain, stopper, chain, cloth, curtains, taps, floor, walls, fittings, outside)
//     R.O                  the light of the room (scenes/bathroom-finish.js): R.O.at(p, n) for whatever is put into it
//     R.finish(name, o)    a material of the room for something put into it;  R.bag() to put it in;  R.env.tub, R.env.room  what is mirrored there
//     R.anchors            spout [x, y, z] its mouth, r its radius; drain; plug; tap (where the wall is under it)
//   BATHROOM.tub           the basin as numbers: height(x, z) its surface, floorY(x, z), wall(y) its half width and lengths at a height, RIM, DRAIN, inside(x, z)
//
// SOURCED, from the film's own stills and clip (artofvfx.com on Double Negative's work, fxguide.com, Marvel's clip of 29 June 2015); looked at, not copied into the repo:
//   a white iron tub on claw feet, round at the foot end, the taps with lever handles and the spout at the other end, a pipe going up from them;
//   white cloth curtains hanging inside the tub from an oval rail under the ceiling; two old sash windows, one past the foot end with a roller blind
//   and one behind the curtain; square white tiles below, grey-green paint above; a drain with a grid; a pale rubber plug marked 1 1/2, with a ring
//   and a ball chain; a red cloth lying in the tub; a white painted, chipped floor with gaps in it (awn.com: he "ends up falling through cracks in a floorboard").
// JUDGED: every measurement (a five-foot tub 0.76 m wide, 1 1/2 inch waste, 4 1/4 inch tiles: the common American sizes), the plan of the room, and
//   what the pictures do not show: washbasin, mirror, toilet, door, towels, mat, stool, bottles, light, and the pipes below the tub.
// The floor is y = 0, the tub stands along z with its taps at +z, the room opens to +x. Metres.
window.BATHROOM = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, sqrt, abs, min, max, floor, hypot, pow, sign, atan2 } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = h => new T.Color(h);
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const BOX = { x0: -.62, x1: 1.5, y1: 2.6, z0: -1.2, z1: 1.06 }, TILES = 1.118, BLIND = 1.83;
  const WIN = { foot: { wall: 'z0', c: .13, w: .62, y0: .96, y1: 2.24 }, side: { wall: 'x0', c: -.22, w: .7, y0: 1, y1: 2.3 } };

  // ------------------------------------------------------------------ the tub, as numbers
  // An outline at every height: round at the foot (-z), squarer at the taps (+z). From the floor's edge to the rim it follows one curve, so the
  // side is steep at the taps and leans back at the foot.
  const RIM = .585, ROLL = .021, DRAIN = [0, .47], F = { W: .2, m: .5, p: .575 }, E = { W: .335, m: .715, p: .7 }, NF = 2.15, NT = 3.4;
  const outline = (th, o) => { const c = cos(th), s = sin(th), e = 2 / (s > 0 ? NT : NF); return [o.W * sign(c) * pow(abs(c), e), (s > 0 ? o.p : o.m) * sign(s) * pow(abs(s), e)]; };
  const rho = (x, z, o) => { const n = z > 0 ? NT : NF; return pow(pow(abs(x) / o.W, n) + pow(abs(z) / (z > 0 ? o.p : o.m), n), 1 / n); };
  const floorY = (x, z) => .17 + .012 * (DRAIN[1] - z) + .05 * x * x - .003 * Math.exp(-(x * x + (z - DRAIN[1]) ** 2) / .003);
  const bez = (t, a, b, c, d) => { const s = 1 - t; return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d; }, runs = t => bez(t, 0, .7, .985, 1), rises = t => bez(t, 0, 0, .34, 1);
  const at = R => ({ W: mix(F.W, E.W, R), m: mix(F.m, E.m, R), p: mix(F.p, E.p, R) });
  const wallAt = (th, t) => { const [x, z] = outline(th, at(runs(t))), [a, b] = outline(th, F), y = floorY(a, b); return [x, y + (RIM - y) * rises(t), z]; };
  const wall = y => { const h = clamp((y - .172) / (RIM - .172)); let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (rises(m) < h) a = m; else b = m; } return at(runs(a)); };
  const inside = (x, z) => (1 - rho(x, z, E)) * .4;
  function height(x, z) { if (rho(x, z, F) <= 1) return floorY(x, z); if (rho(x, z, E) >= 1) return RIM; let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (rho(x, z, at(runs(m))) > 1) a = m; else b = m; } const k = rho(x, z, F), y = floorY(x / k, z / k); return y + (RIM - y) * rises(a); }
  // the tap end's wall at a height: the point in the middle, and which way it faces
  const tapWall = y => { const a = wall(y).p, b = wall(y + .01).p, n = V(0, -(a - b) / .01 * -1, -1).normalize(); return { z: a, n }; };
  const tub = { height, floorY, wall, tapWall, inside, rho: (x, z, y) => rho(x, z, wall(y)), RIM, TOP: RIM + ROLL, DRAIN, outline: (th, y) => outline(th, wall(y)) };
  // steps round the outline of even length
  const evenly = (() => { const made = new Map(); return n => { if (made.has(n)) return made.get(n); const M = 4000, L = [0], P = i => outline(i / M * TAU, at(.6)); let p = P(0); for (let i = 1; i <= M; i++) { const q = P(i); L.push(L[i - 1] + hypot(q[0] - p[0], q[1] - p[1])); p = q; } const out = []; for (let k = 0, i = 0; k <= n; k++) { const w = L[M] * k / n; while (i < M && L[i + 1] < w) i++; out.push((i + (w - L[i]) / (L[i + 1] - L[i] || 1)) / M * TAU); } made.set(n, out); return out; }; })();

  // ------------------------------------------------------------------ shapes
  // f(u, v) -> [x, y, z], u and v in 0..1. round: u closes on itself. The outside is where (along u) x (along v) points; flip turns it.
  function grid(nu, nv, f, { round = false, flip = false } = {}) {
    const p = new Float32Array((nu + 1) * (nv + 1) * 3), ix = []; for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 3) { const q = f(i / nu, j / nv, i, j); p[k] = q[0]; p[k + 1] = q[1]; p[k + 2] = q[2]; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (flip) ix.push(a, c, b, b, c, d); else ix.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g.userData.grid = [nu, nv];
    if (round) { const N = g.attributes.normal, a = V(), b = V(); for (let j = 0; j <= nv; j++) { const i = j * (nu + 1), k = i + nu; a.fromBufferAttribute(N, i).add(b.fromBufferAttribute(N, k)).normalize(); N.setXYZ(i, a.x, a.y, a.z); N.setXYZ(k, a.x, a.y, a.z); } }
    return g;
  }
  // rings one over another: [half width, half length, height, x, z], n: how square; from below upwards the outside faces out
  const rings = (L, seg = 40, n = 2, close = true) => { const R = L.map(l => ({ W: l[0], m: l[1], p: l[1], y: l[2], x: l[3] || 0, z: l[4] || 0 })), e = 2 / n; return grid(seg, R.length - 1, (u, v, i, j) => { const r = R[j], a = -u * TAU, c = cos(a), s = sin(a); return [r.x + r.W * sign(c) * pow(abs(c), e), r.y, r.z + r.p * sign(s) * pow(abs(s), e)]; }, { round: close }); };
  const lathe = (pts, seg = 32) => rings(pts.map(([r, y]) => [r, r, y]), seg);
  const tube = (pts, r, seg = 24, rad = 10, closed = false) => { const c = new T.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V(...p) : p), closed, 'centripetal'), g = new T.TubeGeometry(c, seg, typeof r === 'function' ? 1 : r, rad, closed); if (typeof r === 'function') { const P = g.attributes.position, N = g.attributes.normal, q = V(); for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, q); const k = r(i / seg); for (let j = 0; j <= rad; j++) { const o = i * (rad + 1) + j; P.setXYZ(o, q.x + N.getX(o) * k, q.y + N.getY(o) * k, q.z + N.getZ(o) * k); } } } return g; };
  const ball = (r, w = 16, h = 12) => new T.SphereGeometry(r, w, h), torus = (R, r, a = 28, b = 10) => new T.TorusGeometry(R, r, b, a);
  // a box with its edges rounded
  function rbox(w, h, d, r = .004, s = 3) { const g = new T.BoxGeometry(w, h, d, s * 2 + 1, s * 2 + 1, s * 2 + 1), P = g.attributes.position, N = g.attributes.normal, a = V(), b = V(), H = [w / 2, h / 2, d / 2], step = (v, half) => { const k = Math.round((v / half * .5 + .5) * (s * 2 + 1)); return k <= s ? -half + r * (1 - cos(k / s * PI / 2)) : half - r * (1 - cos((s * 2 + 1 - k) / s * PI / 2)); };
    for (let i = 0; i < P.count; i++) { a.set(step(P.getX(i), H[0]), step(P.getY(i), H[1]), step(P.getZ(i), H[2])); b.set(clamp(a.x, -H[0] + r, H[0] - r), clamp(a.y, -H[1] + r, H[1] - r), clamp(a.z, -H[2] + r, H[2] - r)); const n = a.clone().sub(b); if (n.lengthSq() < 1e-14) n.fromBufferAttribute(N, i); n.normalize(); a.copy(b).addScaledVector(n, r); P.setXYZ(i, a.x, a.y, a.z); N.setXYZ(i, n.x, n.y, n.z); } return g; }
  const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')); if (s !== 1) m.scale(Array.isArray(s) ? V(...s) : V(s, s, s)); return m.setPosition(x, y, z); };
  // from a to b: the shape's +y along the way
  const along = (a, b) => { const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(); return new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l || 1)), V(1, 1, 1)); };
  const rod = (a, b, r, r1 = r, seg = 12) => { const l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new T.CylinderGeometry(r1, r, l, seg); return [g, along(a, b)]; };

  // ------------------------------------------------------------------ parts gathered by material, each with the light that falls on it
  function gather(O, mats, S) {
    const L = new Map();
    function light(P, N, o) {
      const n = P.length / 3, E4 = new Float32Array(n * 4), box = [9, 9, 9, -9, -9, -9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { box[k] = min(box[k], P[i + k]); box[k + 3] = max(box[k + 3], P[i + k]); }
      if (o.nodes) {   // a net: worked out at some of its corners, evened out between them
        const [nu, nv] = o.grid, [cu, cv] = o.nodes, A = new Float32Array((cu + 1) * (cv + 1) * 4);
        for (let j = 0; j <= cv; j++) for (let i = 0; i <= cu; i++) { const q = (Math.round(j / cv * nv) * (nu + 1) + Math.round(i / cu * nu)) * 3, m = [N[q], N[q + 1], N[q + 2]], p = [P[q] + m[0] * .002, P[q + 1] + m[1] * .002, P[q + 2] + m[2] * .002], e = O.at(p, m, o.rays || 64, o); if (o.through) { const b = O.at([P[q] - m[0] * .002, P[q + 1] - m[1] * .002, P[q + 2] - m[2] * .002], m.map(v => -v), o.rays || 64, o); for (let k = 0; k < 4; k++) e[k] += b[k] * o.through; } A.set(e, (j * (cu + 1) + i) * 4); }
        for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 4) { const x = min(i / nu * cu, cu - 1e-4), y = min(j / nv * cv, cv - 1e-4), a = floor(x), b = floor(y), s = x - a, t = y - b, q = (b * (cu + 1) + a) * 4, r = q + (cu + 1) * 4; for (let c = 0; c < 4; c++) E4[k + c] = (A[q + c] * (1 - s) + A[q + 4 + c] * s) * (1 - t) + (A[r + c] * (1 - s) + A[r + 4 + c] * s) * t; }
        return E4;
      }
      const d = [0, 1, 2].map(k => box[k + 3] - box[k]), big = max(...d) > .22, pt = (a, b, c) => [mix(box[0], box[3], a), mix(box[1], box[4], b), mix(box[2], box[5], c)], at = o.at, plain = { plain: true };
      const near = q => [clamp(q[0], BOX.x0 + .02, BOX.x1 - .02), clamp(q[1], .02, BOX.y1 - .02), clamp(q[2], BOX.z0 + .02, BOX.z1 - .02)], pr = big && !at ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => O.probe(near(pt(i & 1 ? .88 : .12, i & 2 ? .88 : .12, i & 4 ? .88 : .12)), 32, plain)) : [O.probe(near(at || pt(.5, .5, .5)), 48, plain)];
      for (let i = 0; i < n; i++) { const m = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; let e; if (pr.length === 1) e = pr[0](m); else { e = [0, 0, 0, 0]; const u = [0, 1, 2].map(k => clamp(((P[i * 3 + k] - box[k]) / (d[k] || 1) - .12) / .76)); for (let q = 0; q < 8; q++) { const w = (q & 1 ? u[0] : 1 - u[0]) * (q & 2 ? u[1] : 1 - u[1]) * (q & 4 ? u[2] : 1 - u[2]); if (w < .001) continue; const r = pr[q](m); for (let k = 0; k < 4; k++) e[k] += r[k] * w; } } E4.set(e, i * 4); }
      return E4;
    }
    const m3 = new T.Matrix3(), v = V();
    // add(material, shape, matrix, colour, o): o.dim makes it darker (a hollow); o.nodes, o.at: see light
    function add(mat, g, m, col, o = {}) {
      if (Array.isArray(g)) { m = m ? m.clone().multiply(g[1]) : g[1]; g = g[0]; }
      const A = g.attributes.position, B = g.attributes.normal, n = A.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), K3 = new Float32Array(n * 3), c = col && col.isColor ? col : C(col || '#ffffff'); if (m) m3.getNormalMatrix(m);
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(A, i); if (m) v.applyMatrix4(m); P.set([v.x, v.y, v.z], i * 3); v.fromBufferAttribute(B, i); if (m) v.applyMatrix3(m3).normalize(); N.set([v.x, v.y, v.z], i * 3); K3.set([c.r, c.g, c.b], i * 3); }
      const Q = light(P, N, { ...o, grid: g.userData.grid }); if (o.dim) for (let i = 0; i < Q.length; i++) Q[i] *= o.dim;
      if (!L.has(mat)) L.set(mat, []); L.get(mat).push({ P, N, K3, Q, ix: g.index ? Array.from(g.index.array) : null, n });
    }
    // everything of one material as one mesh
    function finish(parent, name, { cast = true, receive = true } = {}) {
      const out = []; for (const [mat, list] of L) {
        let n = 0, k = 0; for (const p of list) { n += p.n; k += p.ix ? p.ix.length : p.n; } const g = new T.BufferGeometry(), P = new Float32Array(n * 3), N = new Float32Array(n * 3), K3 = new Float32Array(n * 3), Q = new Float32Array(n * 4), I = new Uint32Array(k); let a = 0, b = 0;
        for (const p of list) { P.set(p.P, a * 3); N.set(p.N, a * 3); K3.set(p.K3, a * 3); Q.set(p.Q, a * 4); if (p.ix) for (const i of p.ix) I[b++] = i + a; else for (let i = 0; i < p.n; i++) I[b++] = i + a; a += p.n; }
        g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(K3, 3)); g.setAttribute('aE', new T.BufferAttribute(Q, 4)); g.setIndex(new T.BufferAttribute(I, 1));
        const o = new T.Mesh(g, mats(mat)); o.name = name + ', ' + mat; o.castShadow = cast; o.receiveShadow = receive; o.userData.keep = o.userData.noContact = true; parent.add(o); out.push(o);
      }
      L.clear(); return out;
    }
    return { add, finish };
  }

  // ------------------------------------------------------------------ what age has done, in the shader (p: metres)
  const AGE = {
    // limescale rings and a duller floor, rust at the waste and under the overflow, grey scuffs, a few chips down to the iron
    enamel: `{ float d = length( p.xz - vec2( 0., ${DRAIN[1].toFixed(3)} ) ), a = fbm( p * 9. ), b = fbm( p * 46. + 3. ), c = vn( p * 210. ), low = 1. - smoothstep( .3, .37, p.y + ( a - .5 ) * .03 );
      float scum = exp( -pow( ( p.y - .335 - ( a - .5 ) * .02 ) / .006, 2. ) ) + .6 * exp( -pow( ( p.y - .305 - ( b - .5 ) * .012 ) / .004, 2. ) );
      col *= mix( vec3( 1. ), vec3( .80, .80, .765 ), low * ( .35 + .65 * a ) ); col *= 1. - .30 * smoothstep( .42, .8, b ) * ( .3 + .7 * low ); col = mix( col, vec3( .62, .59, .5 ), scum * .30 * ( .4 + c ) );
      float rust = smoothstep( .066, .026, d + ( b - .5 ) * .03 ) * step( p.y, .22 ), run = smoothstep( .02, .002, abs( p.x + ( a - .5 ) * .012 ) ) * smoothstep( .39, .34, p.y ) * smoothstep( .52, .6, p.z );
      col = mix( col, vec3( .30, .17, .085 ), rust * ( .18 + .5 * c * b ) ); col = mix( col, vec3( .46, .36, .22 ), run * ( .25 + .5 * b ) );
      float chip = smoothstep( .80, .83, vn( p * 34. + 11. ) + .1 * c ) * smoothstep( .58, .66, a ); col = mix( col, vec3( .10, .085, .075 ), chip * .85 );
      rough = mix( rough, rough * 1.55 + .05, low * ( .4 + .6 * b ) ); rough += rust * .3 + scum * .2 + chip * .3; g *= 1. + low * .8; }`,
    // four and a quarter inch tiles, no two quite level, their joints grey with mildew low down and in the corners
    tile: `{ vec2 q = abs( n.x ) > .5 ? p.zy : p.xy, c = q / .1085, id = floor( c ), f = ( fract( c ) - .5 ) * .1085, e = .05425 - abs( f ); float edge = min( e.x, e.y ), aa = fwidth( q.x ) + fwidth( q.y ), joint = 1. - smoothstep( .0011 - aa * .4, .0013 + aa * .6, edge ), h = h31( vec3( id, 3. ) );
      vec2 lean = ( vec2( h31( vec3( id, 7. ) ), h31( vec3( id, 9. ) ) ) - .5 ) * .022 + sign( f ) * smoothstep( .0042, .0014, e ) * .5; vec3 tn = abs( n.x ) > .5 ? vec3( 0., lean.y, lean.x ) : vec3( lean, 0. );
      float m = fbm( p * 7. ), mould = smoothstep( .52, .78, fbm( p * 15. + 5. ) + .22 * smoothstep( .7, .1, p.y ) );
      col *= .93 + .09 * h; col = mix( col, col * vec3( .93, .91, .84 ), m ); col = mix( col, mix( vec3( .50, .49, .44 ), vec3( .10, .105, .085 ), mould * .85 ), joint ); rough = mix( rough * ( .8 + .8 * m ), .92, joint ); n = normalize( n + tn * ( 1. - joint ) ); g *= 1. + joint * 6.;
      float crack = step( .93, h ) * smoothstep( .0007 + aa * .5, .0, abs( f.x * .7 + f.y + .012 * sin( f.x * 90. ) ) ); col = mix( col, vec3( .25, .23, .2 ), crack * .8 ); }`,
    // painted many times over; damp near the ceiling, hair cracks
    plaster: `{ float a = fbm( p * 2.3 ), b = fbm( p * 13. ), k = abs( vn( p * vec3( 5., 3., 5. ) + b * .7 ) - .5 ); col *= .9 + .16 * a; col = mix( col, vec3( .42, .40, .32 ), .35 * smoothstep( .55, .85, a + .25 * smoothstep( 2.1, 2.6, p.y ) ) ); col *= 1. - .35 * smoothstep( .006, .0, k ) * smoothstep( .5, .7, a ); rough += .1 * b; }`,
    // boards along the room under white paint, worn through where feet go, dirt in the gaps
    boards: `{ float c = p.x / .083, i = floor( c ), f = abs( fract( c ) - .5 ) * .083, e = .0415 - f, aa = fwidth( p.x ); float gap = 1. - smoothstep( .0010 - aa * .4, .0012 + aa * .6, e ), h = h31( vec3( i, 5., 1. ) ), a = fbm( p * 6. + i ), b = fbm( vec3( p.x * 120., 1., p.z * 14. ) + i ), w = fbm( p * 21. + 4. );
      float bare = smoothstep( .57, .61, .55 * a + .45 * w + .10 * smoothstep( .012, .0, e ) + .05 * smoothstep( .9, .3, length( p.xz - vec2( .75, .1 ) ) ) ); col *= .92 + .1 * h; col = mix( col, col * vec3( .8, .78, .7 ), fbm( p * 3. ) );
      vec3 wood = mix( vec3( .20, .145, .10 ), vec3( .34, .27, .20 ), b ); float lip = bare * ( 1. - bare ) * 4.; col = mix( col, wood, bare ); col *= 1. - .35 * lip; rough = mix( rough, .85, bare ); col = mix( col, vec3( .018, .016, .014 ), gap ); rough = mix( rough, 1., gap );
      n = normalize( n + vec3( sign( fract( c ) - .5 ) * smoothstep( .005, .001, e ) * .5, 0., 0. ) ); }`,
    // cast iron under old cream paint, rust where it has gone
    paint: `{ float a = fbm( p * 24. ), b = fbm( p * 90. ), r = smoothstep( .64, .72, a * .7 + b * .35 + .10 * smoothstep( .12, .0, p.y ) ); col *= .86 + .2 * a; col = mix( col, mix( vec3( .20, .10, .05 ), vec3( .07, .06, .055 ), b ), r * .9 ); rough = mix( rough, .9, r ); }`,
    chrome: `{ float a = fbm( p * 60. ), b = fbm( p * 240. ), lime = smoothstep( .52, .74, a ); rough = clamp( rough * ( .8 + 1.1 * lime ), .08, .7 ); col = mix( col, vec3( .62, .61, .57 ), .35 * lime * b ); float pit = smoothstep( .74, .8, vn( p * 700. ) ) * smoothstep( .5, .7, a ); col = mix( col, vec3( .16, .10, .06 ), pit * .8 ); rough += pit * .4; }`,
    drain: `{ float a = fbm( p * 70. ), b = fbm( p * 260. ); col = mix( col, vec3( .20, .115, .06 ), smoothstep( .38, .7, a ) * .75 ); col *= .55 + .5 * b; rough = clamp( rough + .35 * a, .2, .95 ); }`,
    cotton: `{ float a = fbm( p * 11. ), low = smoothstep( .62, .36, p.y ); col = mix( col, col * vec3( .84, .82, .72 ), .75 * low * smoothstep( .3, .75, a ) ); col *= .95 + .08 * fbm( p * vec3( 60., 9., 60. ) ); }`,
    rubber: `{ float a = fbm( p * 130. ); col = mix( col, col * vec3( .62, .56, .43 ), smoothstep( .45, .75, a ) ); }`,
    red: `{ col *= .82 + .3 * fbm( p * 80. ); }`,
  };

  // ------------------------------------------------------------------ the building of it
  async function build(S, o = {}) {
    const full = !window.LOOK || LOOK.state.tier === 'full', fine = o.lite == null ? full : !o.lite, pause = () => window.SC?._h?.pause ? SC._h.pause() : null, k = o.light ?? 1, tint = o.tint || [1, .985, .94], root = new T.Group(); root.name = 'Bathroom'; S.add(root);
    const q = (a, b) => fine ? a : b, renderer = o.renderer ?? window.NYC?.renderer, parts = {};

    // ---------- the light: two windows, the blind over the top of one, the curtains
    const side = [[-1, -.28, -.62, .6], [1, .28, .14, .6]], avg = []; for (const [th, t] of [[0, .3], [1.6, .6], [3.1, .3], [3.1, .8], [4.7, .4], [4.7, .8], [0, .8]]) { const p = wallAt(th, t); avg.push([p, V(-p[0], .12, -p[2]).normalize().toArray()]); } for (const z of [-.35, 0, .35]) avg.push([[0, floorY(0, z) + .002, z], [0, 1, 0]]);
    const dark = { x0: [.4, .42, .38], y0: [.44, .42, .38], y1: [.5, .5, .47] }, albedo = (f, p) => f[0] === 'y' ? dark[f] : p[1] < TILES ? [.68, .675, .63] : [.4, .425, .38];
    const O = ROOMLIGHT.oven({ box: BOX, albedo, windows: [{ ...WIN.foot, L: (u, y) => (y > BLIND ? 2.1 : 8.5) * k }, { ...WIN.side, L: 7.5 * k }],
      sheets: [...side.map(([, x, a0, a1]) => ({ axis: 'x', at: x, a0, a1, y0: .34, y1: 1.98, through: .42 })), { axis: 'z', at: .6, a0: -.28, a1: .28, y0: .34, y1: 1.98, through: .42 }],
      tub: { rim: RIM + .01, floor: .17, w: E.W + .04, z0: -E.m - .04, z1: E.p + .04, inside, avg }, boxes: [[.99, 0, -1.2, 1.45, .8, -.5], [1.1, .62, -.46, 1.5, .84, .06], [.5, .0, -.74, .74, .44, -.5]] });
    await pause();
    const env = { room: O.env(renderer, [.45, 1.2, 0], { window: tint }), tub: O.env(renderer, [0, .24, .05], { window: tint }) };
    const LOOKS = { enamel: ['enamel', { env: env.tub, macro: AGE.enamel }], outer: ['paint', { env: env.room, macro: AGE.paint, color: '#cfcabb' }], tile: ['tile', { env: env.room, macro: AGE.tile }], plaster: ['plaster', { env: env.room, macro: AGE.plaster }], boards: ['boards', { env: env.room, macro: AGE.boards }],
      paint: ['paint', { env: env.room }], glaze: ['glaze', { env: env.room }], chrome: ['chrome', { env: env.room, macro: AGE.chrome }], tap: ['chrome', { env: env.tub, macro: AGE.chrome }], drain: ['chrome', { env: env.tub, macro: AGE.drain, color: '#8d8a84', rough: .3 }], brass: ['brass', { env: env.room, macro: AGE.chrome }], iron: ['iron', { env: env.room }],
      cotton: ['cotton', { macro: AGE.cotton, env: env.room, envMapIntensity: .3 }], cloth: ['cotton', { macro: AGE.red, env: env.tub, envMapIntensity: .25, size: .011 }], terry: ['terry', { env: env.room, envMapIntensity: .2 }], rubber: ['rubber', { env: env.tub, macro: AGE.rubber }], plastic: ['plastic', { env: env.room }], wood: ['wood', { env: env.room }], mirror: ['chrome', { env: env.room, rough: .05, color: '#dfe4e2' }] };
    const made = new Map(), mats = n => { if (!made.has(n)) { const [f, p] = LOOKS[n]; made.set(n, ROOMLIGHT.finish(f, { win: tint, ...p })); } return made.get(n); }, bag = () => gather(O, mats, S);
    let B = bag(); const add = (...a) => B.add(...a), done = (name, p) => { const g = parts[name] = new T.Group(); g.name = name; root.add(g); B.finish(g, name, p); return g; };

    // ---------- the shell
    const nodes = (a, b) => ({ nodes: [a, b], rays: 80 }), WALLS = { x0: (u, y) => [BOX.x0, y, u], x1: (u, y) => [BOX.x1, y, u], z0: (u, y) => [u, y, BOX.z0], z1: (u, y) => [u, y, BOX.z1] };
    const panel = (m, w, u0, u1, y0, y1) => { if (u1 - u0 < .001 || y1 - y0 < .001) return; const n = max(2, Math.round((u1 - u0) * 12)), j = max(2, Math.round((y1 - y0) * 12)); add(m, grid(n * 2, j * 2, (u, v) => WALLS[w](mix(u0, u1, u), mix(y0, y1, v)), { flip: w === 'x0' || w === 'z1' }), null, '#ffffff', nodes(n, j)); };
    for (const w of ['x0', 'x1', 'z0', 'z1']) {
      const [a, b] = w[0] === 'x' ? [BOX.z0, BOX.z1] : [BOX.x0, BOX.x1], W = Object.values(WIN).find(q => q.wall === w), bands = [['tile', 0, TILES], ['plaster', TILES, BOX.y1]];
      for (const [m, y0, y1] of bands) { if (!W) { panel(m, w, a, b, y0, y1); continue; } const l = W.c - W.w / 2, r = W.c + W.w / 2, lo = clamp(W.y0, y0, y1), hi = clamp(W.y1, y0, y1); panel(m, w, a, l, y0, y1); panel(m, w, r, b, y0, y1); panel(m, w, l, r, y0, lo); panel(m, w, l, r, hi, y1); }
      // the row that ends the tiles, and a cove under the ceiling
      const len = b - a, run = (g, y, m, c) => { const at = w === 'x0' ? M4(BOX.x0, y, (a + b) / 2, 0, PI / 2) : w === 'x1' ? M4(BOX.x1, y, (a + b) / 2, 0, -PI / 2) : w === 'z0' ? M4((a + b) / 2, y, BOX.z0) : M4((a + b) / 2, y, BOX.z1, 0, PI); add(m, g, at, c); };
      if (!W) run(rbox(len, .038, .024, .009), TILES + .012, 'glaze', '#ccd0c6'); else for (const [s, e] of [[a, W.c - W.w / 2 - .09], [W.c + W.w / 2 + .09, b]]) { const c = (s + e) / 2, g = rbox(e - s, .038, .024, .009); add('glaze', g, w === 'x0' ? M4(BOX.x0, TILES + .012, c, 0, PI / 2) : M4(c, TILES + .012, BOX.z0), '#ccd0c6'); }
      run(rbox(len, .05, .05, .02), BOX.y1 - .01, 'paint', '#a9ada2');
    }
    add('plaster', grid(40, 40, (u, v) => [mix(BOX.x0, BOX.x1, u), BOX.y1, mix(BOX.z0, BOX.z1, v)]), null, C('#dfe2da'), nodes(14, 14)); await pause();
    done('walls', { cast: false });
    add('boards', grid(80, 80, (u, v) => [mix(BOX.x0, BOX.x1, u), 0, mix(BOX.z0, BOX.z1, v)], { flip: true }), null, '#ffffff', nodes(40, 40)); done('floor', { cast: false }); await pause();

    // ---------- the windows: casing, sill, two sashes that slide past each other, old glass
    const glassM = K.mat({ color: '#aeb6ae', roughness: .12, metalness: 0, transparent: true, opacity: .13, envMap: env.room, depthWrite: false }); glassM.userData.keepEnv = glassM.userData.keep = true;
    const glass = new T.Group(); glass.name = 'glass'; root.add(glass); parts.glass = glass;
    const sash = (W, face) => {
      const m = face, w = W.w, h = W.y1 - W.y0, box = (a, b, c, x, y, z, col = '#d5d2c6', r = .004) => add('paint', rbox(a, b, c, r), m.clone().multiply(M4(x, y, z)), col);
      for (const s of [-1, 1]) { box(.09, h + .1, .022, s * (w / 2 + .043), h / 2 + .03, .011); box(.02, h, .16, s * (w / 2 - .006), h / 2, -.075, '#c5c2b6'); } box(w + .2, .1, .026, 0, h + .05, .013); box(w + .24, .022, .05, 0, h + .11, .022); box(w + .22, .03, .085, 0, -.012, .035, '#cfccc0', .01); box(w + .16, .07, .018, 0, -.06, .009); box(w, .02, .16, 0, h - .006, -.075, '#b9b6aa');
      const pane = (y0, y1, z) => { const H = y1 - y0; for (const s of [-1, 1]) box(.046, H, .034, s * (w / 2 - .038), (y0 + y1) / 2, z, '#c9c6ba'); box(w - .03, .05, .034, 0, y0 + .025, z, '#c9c6ba'); box(w - .03, .042, .034, 0, y1 - .021, z, '#c9c6ba'); const p = new T.Mesh(new T.PlaneGeometry(w - .12, H - .09), glassM); p.applyMatrix4(m.clone().multiply(M4(0, (y0 + y1) / 2, z))); p.userData.keep = p.userData.noContact = true; glass.add(p); };
      pane(.0, h / 2 + .02, -.052); pane(h / 2 - .02, h, -.092); add('brass', rbox(.03, .012, .02, .003), m.clone().multiply(M4(0, h / 2 + .026, -.036)));
    };
    const frame = { foot: M4(WIN.foot.c, WIN.foot.y0, BOX.z0), side: M4(BOX.x0, WIN.side.y0, WIN.side.c, 0, PI / 2) }; sash(WIN.foot, frame.foot); sash(WIN.side, frame.side);
    { const w = WIN.foot.w - .05, y = BLIND - WIN.foot.y0, h = WIN.foot.y1 - WIN.foot.y0 - .03; add('paint', rod([-w / 2, h, -.012], [w / 2, h, -.012], .016, .016, 16), frame.foot, '#b9b29a'); add('cotton', grid(24, 20, (u, v) => [mix(-w / 2, w / 2, u), mix(h, y, v), -.02 + .0012 * sin(u * 9 + v * 4)], { flip: true }), frame.foot, '#cdbf94'); add('wood', rbox(w, .02, .007, .003), frame.foot.clone().multiply(M4(0, y, -.02)), '#b8a888'); add('cotton', tube([[0, y, -.018], [.004, y - .05, -.014], [0, y - .1, -.016]], .0012, 10, 6), frame.foot, '#cfc6ac'); add('plastic', torus(.011, .0022), frame.foot.clone().multiply(M4(0, y - .112, -.016)), '#cfc3a0'); }
    done('windows', { cast: false }); await pause();
    // across the street and across the light well: only ever seen through old glass
    const outside = parts.outside = new T.Group(); outside.name = 'outside'; root.add(outside);
    const facade = (seed, tone) => K.tex(K.cv(512, 512, g => { const r = K.rng(seed); g.fillStyle = tone; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '90,80,60' : '255,250,235'},${.03 + .04 * r()})`; g.fillRect(r() * 512, r() * 512, 20 + 60 * r(), 4 + 9 * r()); } for (let j = 0; j < 3; j++) { g.fillStyle = 'rgba(120,108,84,.35)'; g.fillRect(0, j * 171 + 150, 512, 7); for (let i = 0; i < 4; i++) { const x = 26 + i * 128, y = j * 171 + 26; g.fillStyle = 'rgba(150,140,115,.8)'; g.fillRect(x - 7, y - 7, 78, 116); g.fillStyle = '#6f7672'; g.fillRect(x, y, 64, 102); g.fillStyle = r() < .6 ? '#c9c3ac' : '#8f968f'; g.fillRect(x + 3, y + 3, 58, 24 + 50 * r()); g.fillStyle = 'rgba(210,205,190,.9)'; g.fillRect(x, y + 49, 64, 5); } } }));
    const away = (w, h, seed, tone, x, y, z, ry) => { const m = K.mat.basic({ map: facade(seed, tone), color: C('#ffffff').multiply(new T.Color(...tint)).multiplyScalar(1.25 * k), fog: false }); m.userData.keep = true; const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; p.userData.keep = p.userData.noContact = true; outside.add(p); };
    away(16, 16, 3, '#d9cfb4', .6, 3, BOX.z0 - 8, 0); away(14, 14, 8, '#c9c4b4', BOX.x0 - 4.5, 2.5, 0, PI / 2);

    // ---------- the tub: basin and rolled rim in one skin, its iron outside, four claw feet
    const NU = q(320, 160), th = evenly(NU), NW = q(44, 24), NR = q(20, 10);
    add('enamel', grid(NU, NW + NR, (u, v, i, j) => { if (j <= NW) return wallAt(th[i], j / NW); const a = PI - (j - NW) / NR * PI * 1.42, [x, z] = outline(th[i], { W: E.W + ROLL * (1 + cos(a)), m: E.m + ROLL * (1 + cos(a)), p: E.p + ROLL * (1 + cos(a)) }); return [x, RIM + ROLL * sin(a), z]; }, { round: true }), null, '#ffffff', { nodes: [48, 20], rays: 128 }); await pause();
    { const N = q(48, 24), g = grid(NU, N, (u, v, i, j) => { const [x, z] = outline(th[i], F), e = v; return [x * e, floorY(x * e, z * e), z * e]; }, { round: true }), P = g.attributes.position, ix = [], I = g.index.array; for (let i = 0; i < I.length; i += 3) { let r = 9; for (let j = 0; j < 3; j++) r = min(r, hypot(P.getX(I[i + j]) - DRAIN[0], P.getZ(I[i + j]) - DRAIN[1])); if (r > .024) ix.push(I[i], I[i + 1], I[i + 2]); } g.setIndex(ix); add('enamel', g, null, '#ffffff', { nodes: [40, 12], rays: 160 });
      add('enamel', grid(64, 12, (u, v) => { const r = mix(.0235, .058, v), x = r * cos(-u * TAU), z = DRAIN[1] + r * sin(-u * TAU); return [x, floorY(x, z) + mix(.00006, -.00006, v), z]; }, { round: true, flip: true }), null, '#ffffff', { nodes: [12, 2], rays: 160 }); }
    parts.tub = done('tub'); await pause();
    add('outer', grid(q(160, 80), 20, (u, v, i) => { const [x, y, z] = wallAt(u * TAU, .985 * (1 - v)), k = 1 + .011 / hypot(x, z), d = V(x, 0, z).normalize(); return [x + d.x * (.009 + .009 * v), y - .012 * v, z + d.z * (.009 + .009 * v)]; }, { round: true }), null, '#ffffff', { nodes: [36, 8] });
    add('outer', grid(q(160, 80), 8, (u, v) => { const [x, z] = outline(u * TAU, F), e = 1.03 * (1 - v); return [x * e, floorY(x, z) - .012 - .004 * v, z * e]; }, { round: true }), null, '#ffffff', { nodes: [20, 3] });
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = x * .19, Z = z * .44, d = x, m = M4(X, 0, Z, 0, atan2(x, z * .35)); add('outer', tube([[0, .2, -.02], [0, .165, .035], [0, .11, .066], [0, .066, .05], [0, .038, .042]], t => mix(.034, .015, ss(0, .75, t)), 22, 12), m); add('outer', ball(.024, 18, 14), m.clone().multiply(M4(0, .024, .052))); for (const a of [-.9, 0, .9]) { const s = sin(a), c = cos(a); add('outer', tube([[s * .006, .056, .04], [s * .02, .05, .052 + c * .018], [s * .03, .028, .054 + c * .026], [s * .026, .006, .053 + c * .024]], t => mix(.0085, .003, t), 12, 8), m); } add('outer', rbox(.07, .05, .012, .004), m.clone().multiply(M4(0, .17, .02, -.5))); }
    done('shell'); await pause();

    // ---------- the waste: a worn flange, a grid, and the pipe going down
    const dy = floorY(...DRAIN) + .0002, D = M4(DRAIN[0], dy, DRAIN[1]), lit = { at: [0, dy + .01, DRAIN[1]] };
    add('drain', lathe([[.0335, -.0012], [.0333, .0006], [.0318, .0013], [.0275, .0016], [.0245, .0012], [.0228, .0002], [.0216, -.0022], [.0212, -.0065]], 72), D, '#ffffff', lit);
    { const s = new T.Shape(); s.absarc(0, 0, .0214, 0, TAU); for (const [n, r, a] of [[1, 0, 0], [6, .0068, 0], [12, .0136, .26]]) for (let i = 0; i < n; i++) { const h = new T.Path(), t = a + i / n * TAU; h.absarc(r * cos(t), r * sin(t), .0019, 0, TAU, true); s.holes.push(h); } const g = new T.ExtrudeGeometry(s, { depth: .0012, bevelEnabled: true, bevelThickness: .0003, bevelSize: .0003, bevelOffset: -.0003, bevelSegments: 2, curveSegments: 20 }); add('drain', g, D.clone().multiply(M4(0, -.0058, 0, -PI / 2)), '#c9c6c0', { ...lit, dim: .7 }); }
    add('drain', rings([[.0212, .0212, -.005], [.0205, .0205, -.03], [.0195, .0195, -.16]].reverse(), 40), D.clone().multiply(M4(0, 0, 0, 0, 0, 0, [-1, 1, 1])), '#5a4a3a', { ...lit, dim: .16 }); add('drain', new T.CircleGeometry(.021, 32), D.clone().multiply(M4(0, -.1, 0, -PI / 2)), '#14110e', { ...lit, dim: .1 });
    done('drain');

    // ---------- the plug on its chain. A tapered plug lies on its side, its face nearly upright
    const PLUG = [.049, .418], stopper = parts.stopper = new T.Group(); stopper.name = 'stopper'; root.add(stopper);
    { const r = .0225, r2 = .0192, h = .0115, lean = Math.atan((r - r2) / h), py = floorY(...PLUG), axis = M4(PLUG[0], py + (r + r2) / 2 * cos(lean) + .0002, PLUG[1], 0, PI + .5), m = axis.multiply(M4(0, 0, 0, PI / 2 - lean, 0, .5)), put = { at: [PLUG[0], py + .024, PLUG[1] - .01] };
      add('rubber', lathe([[.0001, -h / 2], [r2 - .001, -h / 2], [r2, -h / 2 + .0008], [r - .0012, h / 2 - .003], [r, h / 2 - .002], [r, h / 2 - .0008], [r - .0009, h / 2], [r - .003, h / 2 - .0001], [r - .0036, h / 2 - .0008], [.0062, h / 2 - .0008], [.0056, h / 2 + .0002], [.0046, h / 2 + .0006], [.0001, h / 2 + .0006]], 64), m, '#ffffff', put);
      const y = h / 2 - .0005, line = (...p) => add('rubber', tube(p.map(([a, b]) => [a, y, b]), .00045, max(6, p.length * 4), 6), m, '#efe8cc', put); line([-.0118, .0092], [-.0102, .0078], [-.0102, .0078], [-.0102, .0152]); line([-.0122, .0153], [-.0082, .0153]); line([-.0048, .0085], [-.0036, .0076], [-.0036, .0076], [-.0036, .0118]); line([.0062, .0072], [-.0002, .0158]); line([.0046, .0128], [.0056, .0116], [.0072, .0118], [.0076, .0132], [.006, .015], [.0044, .0166], [.0044, .0166], [.0082, .0166]);
      add('brass', lathe([[.0034, 0], [.0034, .003], [.0028, .0036], [.0018, .004], [.0018, .0075], [.0026, .008], [.0026, .0095], [.0001, .0102]], 20), m.clone().multiply(M4(0, h / 2, 0)), '#cfc7b4', put); add('tap', torus(.0088, .00075, 48, 10), m.clone().multiply(M4(0, h / 2 + .0072, .0075, -.45)), '#ffffff', put); B.finish(stopper, 'stopper'); }
    { const over = tapWall(.405), hook = [.0, .398, over.z - .008], P = [[.045, .402], [.03, .392], [.004, .394], [-.02, .408], [-.034, .43], [-.022, .452], [.002, .462], [.018, .478], [.012, .5], [-.006, .523], [-.012, .55]].map(([x, z]) => V(x, height(x, z) + .0018 + (hypot(x, z - DRAIN[1]) < .036 ? .0017 : 0), z)); P[0].y += .009; for (const y of [.215, .27, .33]) P.push(V(-.012 + (y - .2) * .06, y, wall(y).p - .0022)); P.push(V(...hook));
      const c = new T.CatmullRomCurve3(P, false, 'centripetal'), len = c.getLength(), n = Math.round(len / .0043), bead = ball(.00165, q(14, 8), q(10, 6)); let a = c.getPointAt(0); for (let i = 0; i <= n; i++) { const b = c.getPointAt(i / n), f = { at: [b.x, b.y + .004, b.z] }; add('tap', bead, M4(b.x, b.y, b.z), '#ffffff', f); if (i) add('tap', rod(a.toArray(), b.toArray(), .00045, .00045, 6), null, '#ffffff', f); a = b; } done('chain'); }
    await pause();

    // ---------- the taps: two valves with levers, a spout between them, the pipe that goes up to the shower
    const TY = .507, tw = tapWall(TY), Z = tw.z - .048, spout = [0, .452, Z - .012];
    for (const s of [-1, 1]) { const x = s * .046; add('tap', lathe([[.0001, 0], [.02, 0], [.0205, .002], [.0185, .005], [.013, .0065], [.0125, .03]], 32), M4(x, TY, tw.z + .002, -PI / 2)); add('tap', rod([x, TY, tw.z - .02], [x, TY, Z], .0125, .0125, 24)); add('tap', lathe([[.0125, 0], [.0165, .003], [.0172, .009], [.0172, .0185], [.0158, .0215], [.011, .0235], [.0095, .0255], [.0001, .0262]], 36), M4(x, TY, Z, -PI / 2));
      add('tap', tube([[x, TY, Z - .017], [x + s * .014, TY - .013, Z - .0185], [x + s * .03, TY - .029, Z - .021], [x + s * .037, TY - .037, Z - .0225]], t => .0056 - .0008 * sin(t * 6) + .0016 * ss(.75, 1, t), 20, 12)); add('tap', ball(.0066), M4(x + s * .037, TY - .037, Z - .0225)); }
    add('tap', rod([-.046, TY, Z], [.046, TY, Z], .0118, .0118, 24)); add('tap', ball(.0185, 24, 18), M4(0, TY, Z)); add('tap', tube([[0, TY, Z], [0, TY - .008, Z - .009], [0, TY - .024, Z - .012], [0, .455, Z - .012]], .0135, 20, 20)); add('tap', lathe([[.0128, 0], [.0158, 0], [.0162, .0018], [.0162, .009], [.015, .011], [.0135, .0125]], 36), M4(...spout)); add('tap', rings([[.0128, .0128, 0], [.0122, .0122, .02]].reverse(), 32), M4(...spout, 0, 0, 0, [-1, 1, 1]), '#5d5a55', { dim: .4 });
    add('tap', lathe([[.0135, .012], [.0135, .02], [.0155, .022], [.0155, .034], [.012, .037], [.0085, .039]], 6), M4(0, TY, Z)); add('chrome', tube([[0, TY + .03, Z], [0, 1.2, Z], [0, 1.86, Z], [0, 1.97, Z - .03], [0, 1.99, Z - .11], [0, 1.95, Z - .17]], .0085, 60, 14)); add('chrome', lathe([[.043, 0], [.045, .004], [.04, .012], [.016, .034], [.011, .05]], 36), M4(0, 1.905, Z - .2, .72)); add('chrome', new T.CircleGeometry(.043, 32), M4(0, 1.905, Z - .2, PI / 2 + .72), '#8a8a86');
    { const y = .398, w = tapWall(y), a = Math.asin(clamp(w.n.y, -1, 1)), m = M4(0, y, w.z - .0004, -PI / 2 + a); add('tap', lathe([[.036, 0], [.0362, .0015], [.0345, .003], [.03, .0036], [.0001, .0044]], 48), m); for (const x of [-.014, -.007, 0, .007, .014]) add('iron', rbox(.0026, .0012, .016, .0006, 2), m.clone().multiply(M4(x, .0042, .014)), '#1a1815', { dim: .3 }); add('brass', lathe([[.0045, 0], [.0045, .0012], [.003, .0024], [.0001, .0027]], 20), m.clone().multiply(M4(0, .0038, -.008))); add('tap', torus(.0045, .0009, 20, 8), m.clone().multiply(M4(0, .006, .0))); }
    done('taps'); await pause();
    // outside the tub: supplies out of the floor, waste and overflow, the trap
    for (const s of [-1, 1]) { const x = s * .046, z = E.p + .085; add('chrome', tube([[x, 0, z], [x, .3, z], [x, TY - .03, z], [x, TY - .004, z - .012], [x, TY, z - .035], [x, TY, tw.z + .01]], .0085, 40, 14)); add('chrome', lathe([[.03, 0], [.03, .002], [.017, .009], [.0095, .012]], 32), M4(x, 0, z)); add('brass', rbox(.03, .04, .03, .007), M4(x, .16, z)); add('chrome', rod([x, .16, z + .012], [x, .16, z + .036], .005)); add('chrome', rbox(.034, .012, .006, .003), M4(x, .16, z + .038)); add('brass', lathe([[.015, 0], [.015, .02], [.011, .022]], 6), M4(x, TY - .07, z)); }
    { const z = wall(.4).p + .04; add('brass', tube([[0, .4, z - .035], [0, .397, z - .006], [0, .37, z], [0, .14, z], [0, .1, z - .012]], .0185, 30, 16)); add('brass', tube([[0, .128, DRAIN[1]], [0, .098, DRAIN[1] + .012], [0, .092, DRAIN[1] + .05], [0, .092, z - .03]], .0185, 24, 16)); add('brass', rbox(.052, .05, .05, .014), M4(0, .094, z - .008)); add('chrome', tube([[0, .08, z - .006], [0, .045, z], [.02, .024, z + .008], [.05, .026, z + .014], [.066, .055, z + .016], [.07, .05, z + .02], [.072, 0, z + .022]], .017, 36, 14)); add('chrome', lathe([[.04, 0], [.04, .002], [.024, .008], [.018, .01]], 32), M4(.072, 0, z + .022)); }
    done('pipes'); await pause();

    // ---------- the rail under the ceiling, its rings, and the curtains inside the tub
    const RY = 2.02, ov = { W: .275, m: .665, p: .62 }, on = a => { const n = 2.5, c = cos(a), s = sin(a), e = 2 / n; return [ov.W * sign(c) * pow(abs(c), e), (s > 0 ? ov.p : ov.m) * sign(s) * pow(abs(s), e)]; }, even = (() => { const M = 2000, L = [0]; let p = on(0); for (let i = 1; i <= M; i++) { const r = on(i / M * TAU); L.push(L[i - 1] + hypot(r[0] - p[0], r[1] - p[1])); p = r; } return { len: L[M], at(s) { s = ((s % L[M]) + L[M]) % L[M]; let a = 0, b = M; while (b - a > 1) { const m = a + b >> 1; if (L[m] <= s) a = m; else b = m; } return on((a + (s - L[a]) / (L[b] - L[a] || 1)) / M * TAU); }, of(a) { return L[Math.round(((a / TAU % 1) + 1) % 1 * M)]; } }; })();
    { const pts = []; for (let i = 0; i < 64; i++) { const [x, z] = even.at(i / 64 * even.len); pts.push([x, RY, z]); } add('chrome', tube(pts, .0095, 200, 12, true)); add('chrome', rod([0, RY, -ov.m], [0, BOX.y1, -ov.m], .007)); add('chrome', lathe([[.03, 0], [.028, .006], [.01, .012]], 28), M4(0, BOX.y1, -ov.m, PI)); for (const s of [-1, 1]) { add('chrome', rod([s * .16, RY, ov.p - .012], [s * .16, RY, BOX.z1], .007)); add('chrome', lathe([[.028, 0], [.026, .006], [.01, .012]], 28), M4(s * .16, RY, BOX.z1, -PI / 2)); } add('chrome', tube([[BOX.x0, RY, -.05], [-.4, RY, -.05], [-ov.W, RY, -.05]], .006, 8, 10)); }
    // hung: s0 to s1 along the rail, in folds. Below the rim the cloth lies against the tub, a few millimetres off
    const HEM = .335, hang = (s0, s1, folds, seed, skip, col) => {
      const R = K.rng(seed), ph = R() * 6, jig = Array.from({ length: 9 }, () => R() - .5), len = s1 - s0, top = RY - .034, nS = q(folds * 22, folds * 12), nY = q(96, 48), end = a => HEM + .016 * sin(a * 5 + ph) + .012 * sin(a * 11.3 + ph * 2);
      const P = (u, v, off = 0) => {
        const deep = mix(.010, .031, ss(0, .55, v)), w = u + (jig[3] * .02 + .006 * sin(u * 17 + ph)) * v, a = w * folds * TAU + ph, fold = sin(a) + .32 * sin(2 * a + jig[1] * 6 + v * 1.4) + .25 * sin(a * .37 + jig[2] * 9 + v * 2.2) * v, s = s0 + len * clamp(w, 0, 1) + .012 * cos(a) * ss(0, .5, v), e = .004, [x, z] = even.at(s), [xa, za] = even.at(s - e), [xb, zb] = even.at(s + e), l = hypot(xb - xa, zb - za) || 1, nx = (zb - za) / l, nz = -(xb - xa) / l, y = mix(top, end(u * len), v), d = deep * fold * (1 - .12 * ss(.75, 1, v)); let X = x + nx * d, Zz = z + nz * d;
        if (y < .64) { const o = wall(min(y, RIM)), k = rho(X, Zz, o), lim = 1 - (.006 + .004 * (1 + sin(a))) / o.W; if (k > lim) { const g = mix(1, lim / k, ss(.64, .575, y)); X *= g; Zz *= g; } }
        return [X + nx * off, y, Zz + nz * off];
      };
      const L = { nodes: [min(nS, folds * 6), 22], rays: 48, through: .5, skip };
      for (const f of [1, -1]) { add('cotton', grid(nS, nY, (u, v) => P(u, v, f * .00035), { flip: f < 0 }), null, col, L); add('cotton', grid(nS, 6, (u, v) => { const [x, y, z] = P(u, 1 - .0135 * v, f * (.0012 - .0006 * ss(.8, 1, v))); return [x, y, z]; }, { flip: f > 0 }), null, col, { ...L, nodes: [min(nS, folds * 6), 1] }); }
      const line = v => Array.from({ length: nS + 1 }, (_, i) => V(...P(i / nS, v))); { const c = line(1); add('cotton', grid(nS, 6, (u, v, i) => { const a = -PI * v, p = c[i], [x, , z] = P(u, 1, .0013 * cos(a)); return [x, p.y - .0011 * sin(-a), z]; }, { flip: true }), null, col, { ...L, nodes: [min(nS, folds * 6), 1] }); }
      if (fine) for (const f of [1, -1]) { const n = Math.round(len * 1.6 / .0042), st = new T.BoxGeometry(.0026, .0004, .0004); let a = P(0, .988, f * .0016); for (let i = 1; i <= n; i++) { const b = P(i / n, .988, f * .0016), l = hypot(b[0] - a[0], b[2] - a[2]); if (l > .001) add('cotton', st, M4((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0, atan2(-(b[2] - a[2]), b[0] - a[0]), 0, [min(1.5, l / .0032), 1, 1]), '#f3efe2', { at: i % 24 ? last : last = [a[0], a[1] + .01, a[2]] }); a = b; } }
      for (let i = 0; i <= folds; i++) { const [x, z] = even.at(s0 + len * i / folds), [a, b] = even.at(s0 + len * i / folds + .01); add('chrome', torus(.0185, .0019, 24, 8), M4(x, RY - .009, z, 0, atan2(a - x, b - z) + PI / 2)); }
    }; let last = [0, 1, 0];
    const tap = even.of(PI / 2); hang(tap + .055, tap + .055 + (even.of(PI * 1.5) - tap) - .11, 11, 3, [0, 2], '#ffffff'); await pause(); hang(tap - .055 - .62, tap - .055, 7, 8, [1, 2], '#ffffff'); done('curtains'); await pause();

    // ---------- a red cloth left in the tub
    { const at0 = [-.075, -.13], n = q(70, 36), R = K.rng(9), W = [.074, .06], fold = (u, v) => { const x = u - .5, y = v - .5, r = hypot(x * 1.1, y * 1.2), e = max(0, 1 - r / .62); return .0235 * pow(e, 1.25) * (.72 + .38 * sin(atan2(y, x) * 4 + r * 5)) + .0035 * (1 + sin(x * 17 + y * 9)) * ss(.6, .2, r) + .0012 * (1 + sin(x * 31 - y * 23 + 2)); }, P = (u, v, off) => { const e = .1 * sin(v * 5 + 1), a = .5, x0 = (u - .5 + .05 * e) * W[0] * (1 - .12 * sin(v * PI)), z0 = (v - .5 + .04 * sin(u * 6)) * W[1] * (1 - .1 * sin(u * PI)), x = at0[0] + x0 * cos(a) - z0 * sin(a), z = at0[1] + x0 * sin(a) + z0 * cos(a); return [x, height(x, z) + .0011 + fold(u, v) + off, z]; };
      const l = { nodes: [14, 12], rays: 64 }; add('cloth', grid(n, n, (u, v) => P(u, v, .0008), { flip: true }), null, '#c9563f', l); add('cloth', grid(n, n, (u, v) => P(u, v, -.0002)), null, '#a8452f', { ...l, dim: .5 }); const rim = []; for (let i = 0; i < 4 * n; i++) { const e = floor(i / n), t = (i % n) / n, [u, v] = [[t, 0], [1, t], [1 - t, 1], [0, 1 - t]][e]; rim.push(P(u, v, .0004)); } add('cloth', tube(rim, .00115, 4 * n, 8, true), null, '#b94c36'); done('cloth'); }

    // ---------- the rest of the room
    if (o.fittings !== false) {
      // washbasin on the wall, its trap, a mirror cabinet
      const bx = 1.285, bz = -.2, m = M4(bx, 0, bz); add('glaze', rings([[.08, .1, .62], [.13, .16, .66], [.19, .235, .74], [.206, .255, .8], [.208, .258, .826], [.202, .252, .834], [.178, .222, .836, -.012], [.165, .21, .828, -.014], [.15, .195, .79, -.016], [.12, .16, .735, -.018], [.06, .08, .706, -.02], [.0195, .0195, .702, -.02]], 72, 3.2), m); add('glaze', rbox(.045, .1, .5, .014), M4(1.48, .86, bz)); add('chrome', lathe([[.021, 0], [.0205, .002], [.016, .002], [.0145, -.004], [.0001, -.004]], 32), M4(bx - .02, .7025, bz));
      for (const s of [-1, 1]) { add('chrome', lathe([[.022, 0], [.022, .004], [.013, .009], [.012, .04], [.015, .043], [.015, .052], [.0001, .055]], 28), M4(1.44, .836, bz + s * .09)); for (const a of [0, PI / 2]) add('chrome', rod([1.44 - .022 * cos(a), .884, bz + s * .09 - .022 * sin(a)], [1.44 + .022 * cos(a), .884, bz + s * .09 + .022 * sin(a)], .0042)); add('chrome', tube([[1.44, .84, bz + s * .09], [1.42, .866, bz + s * .09], [1.385, .868, bz + s * .09], [1.375, .85, bz + s * .09]], .008, 16, 12)); add('chrome', tube([[1.44, .66, bz + s * .09], [1.445, .45, bz + s * .09], [1.47, .42, bz + s * .09], [1.5, .42, bz + s * .09]], .006, 24, 10)); }
      add('chrome', tube([[bx - .02, .7, bz], [bx - .02, .5, bz], [bx, .45, bz], [bx + .03, .46, bz], [bx + .05, .5, bz], [bx + .1, .52, bz], [1.5, .52, bz]], .017, 48, 14)); add('chrome', lathe([[.04, 0], [.036, .006], [.018, .01]], 28), M4(1.5, .52, bz, 0, 0, PI / 2));
      add('paint', rbox(.12, .62, .46, .006), M4(1.44, 1.58, bz), '#c9cabf'); add('mirror', rbox(.004, .56, .4, .0015), M4(1.379, 1.58, bz)); for (const y of [-.29, .29]) add('chrome', rbox(.008, .02, .42, .002), M4(1.378, 1.58 + y, bz));
      // toilet
      const tx = 1.22, tz = BOX.z0 + .4, t = M4(tx, 0, tz); add('glaze', rings([[.1, .16, 0, 0, -.02], [.102, .165, .02, 0, -.02], [.09, .14, .06, 0, -.03], [.095, .15, .18, 0, -.01], [.15, .205, .3, 0, .02], [.182, .236, .372, 0, .025], [.186, .24, .392, 0, .025], [.18, .234, .4, 0, .025], [.0001, .0001, .4, 0, .025]], 56, 2.3), t); add('plastic', rings([[.186, .238, .402], [.192, .244, .408], [.192, .244, .416], [.186, .238, .421], [.0001, .0001, .423]].map(r => [...r, 0, .022]), 56, 2.3), t, '#d9d5c7'); add('plastic', rings([[.184, .236, .4225], [.189, .241, .427], [.188, .24, .435], [.18, .232, .441], [.0001, .0001, .446]].map(r => [...r, 0, .02]), 56, 2.3), t, '#dedacc');
      add('glaze', rbox(.43, .34, .18, .025, 5), M4(tx, .6, BOX.z0 + .11)); add('glaze', rbox(.45, .036, .2, .012, 4), M4(tx, .787, BOX.z0 + .112)); add('glaze', rbox(.2, .09, .16, .03, 4), M4(tx, .39, BOX.z0 + .16)); add('chrome', lathe([[.014, 0], [.014, .006], [.008, .01]], 20), M4(tx - .15, .7, BOX.z0 + .2, PI / 2)); add('chrome', tube([[tx - .15, .7, BOX.z0 + .212], [tx - .12, .697, BOX.z0 + .216], [tx - .08, .69, BOX.z0 + .214]], .0048, 12, 10)); add('chrome', tube([[tx - .17, .43, BOX.z0 + .08], [tx - .18, .3, BOX.z0 + .07], [tx - .2, .19, BOX.z0 + .05], [tx - .2, .17, BOX.z0]], .0055, 24, 10)); add('plastic', lathe([[.013, 0], [.018, .003], [.018, .008], [.012, .012]], 20), M4(tx + .13, .0, tz + .06), '#d4d0c2');
      // door, skirting, a pipe up the corner
      const X = 1.08, W = .72, H = 2.03, zz = BOX.z1; add('paint', rbox(W, H, .04, .003), M4(X, H / 2, zz - .008), '#c3c1b2'); for (const [a, b, c, d] of [[-.17, .42, .24, .5], [.17, .42, .24, .5], [-.17, 1.28, .24, .98], [.17, 1.28, .24, .98]]) { add('paint', rbox(c, d, .008, .003), M4(X + a, b, zz - .03), '#b8b6a7'); add('paint', rbox(c - .07, d - .07, .014, .006), M4(X + a, b, zz - .034), '#c6c4b5'); } for (const s of [-1, 1]) add('paint', rbox(.09, H + .08, .03, .006), M4(X + s * (W / 2 + .045), H / 2 + .04, zz - .014), '#ccc9bb'); add('paint', rbox(W + .2, .1, .034, .006), M4(X, H + .05, zz - .016), '#ccc9bb'); add('brass', lathe([[.028, 0], [.028, .003], [.011, .007], [.01, .03], [.02, .036], [.027, .046], [.027, .056], [.02, .066], [.0001, .07]], 32), M4(X - .3, .98, zz - .028, -PI / 2)); add('paint', tube([[.62, 0, BOX.z0 + .03], [.62, 1.3, BOX.z0 + .03], [.62, BOX.y1, BOX.z0 + .03]], .0165, 40, 14), null, '#aeb1a5');
      // towel on its rail, a second one over the tub's rim
      const rail = 1.42; add('chrome', rod([.69, rail, BOX.z0 + .07], [.98, rail, BOX.z0 + .07], .008)); for (const x of [.69, .98]) { add('chrome', rod([x, rail, BOX.z0], [x, rail, BOX.z0 + .075], .009)); add('chrome', lathe([[.022, 0], [.022, .004], [.011, .008]], 24), M4(x, rail, BOX.z0, PI / 2)); }
      const towel = (x, w, y0, y1, col, sd) => add('terry', grid(28, 60, (u, v) => { const L1 = rail - y0, L2 = rail - y1, r = .013, tot = L1 + PI * r + L2, s = v * tot, wob = .005 * sin(u * 9 + sd) + .004 * sin(u * 4.3 + sd * 2); if (s < L1) return [x + (u - .5) * w * (1 - .03 * (1 - s / L1)), y0 + s, BOX.z0 + .07 + r + wob * (1 - s / L1) + .003]; if (s < L1 + PI * r) { const a = (s - L1) / r; return [x + (u - .5) * w, rail + r * sin(a), BOX.z0 + .07 + r * cos(a) + .001]; } return [x + (u - .5) * w, rail - (s - L1 - PI * r), BOX.z0 + .07 - r]; }), null, col, { nodes: [6, 14], rays: 40 }); towel(.835, .25, .84, 1.0, '#b9a98a', 1);
      // mat, stool with a folded towel and a bottle, bottles and soap on the sill
      add('terry', grid(60, 60, (u, v) => { const x = mix(.44, .86, u), z = mix(-.36, .32, v), e = min(u, 1 - u) * .42, f = min(v, 1 - v) * .68, h = .013 * ss(0, .012, min(e, f)); return [x + .006 * sin(v * 7), h * (.86 + .14 * sin(x * 210) * sin(z * 190)) + .0006, z + .008 * sin(u * 5)]; }, { flip: true }), null, '#8d9a95', { nodes: [14, 20], rays: 64 });
      const sx = .62, sz = -.62; add('wood', rings([[.13, .13, .425], [.138, .138, .432], [.138, .138, .446], [.13, .13, .452], [.0001, .0001, .452]], 40), M4(sx, 0, sz), '#c8b08d'); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) add('wood', rod([sx + a * .11, 0, sz + b * .11], [sx + a * .075, .43, sz + b * .075], .014, .016)); add('wood', rod([sx - .1, .16, sz + .1], [sx + .1, .16, sz + .1], .009), null, '#c8b08d'); add('wood', rod([sx - .1, .16, sz - .1], [sx + .1, .16, sz - .1], .009), null, '#c8b08d');
      for (const [y, c] of [[.466, '#c2b79c'], [.492, '#a9b3ae']]) add('terry', rbox(.17, .025, .13, .011, 4), M4(sx - .02, y, sz + .01, 0, .2 + y), c);
      const bottle = (x, y, z, h, r, col, cap) => { add('plastic', rings([[r * .9, r * .56, 0], [r, r * .62, .004], [r, r * .62, h * .72], [r * .85, r * .55, h * .84], [r * .4, r * .4, h * .9], [r * .4, r * .4, h * .93]], 36, 2.4), M4(x, y, z, 0, .3), col); add('plastic', lathe([[r * .46, h * .92], [r * .46, h * 1.05], [r * .4, h * 1.08], [.0001, h * 1.08]], 28), M4(x, y, z), cap); }, sy = WIN.foot.y0 + .003, szz = BOX.z0 + .045;
      bottle(sx + .08, .452, sz - .05, .16, .03, '#7f9c8d', '#e2dfd2'); bottle(.33, sy, szz, .19, .032, '#c9b26a', '#ece8da'); bottle(.25, sy, szz + .004, .14, .026, '#5b7f97', '#d8d6cc'); add('glaze', rings([[.045, .03, 0], [.058, .04, .01], [.06, .042, .016], [.055, .037, .014], [.04, .026, .007], [.0001, .0001, .006]], 40, 2.6), M4(.0, sy, szz)); add('plastic', rings([[.028, .018, .006], [.036, .024, .011], [.037, .025, .018], [.03, .02, .025], [.0001, .0001, .027]], 32, 2.7), M4(.0, sy, szz), '#d9c9a4');
      // the lamp on the ceiling, off by day; a switch by the door
      add('paint', lathe([[.09, 0], [.092, .012], [.07, .03], [.05, .034]], 40), M4(.45, BOX.y1, .0, PI), '#d9d8cd'); add('glaze', lathe([[.0001, -.19], [.05, -.182], [.088, -.15], [.1, -.11], [.088, -.07], [.056, -.035]], 40), M4(.45, BOX.y1, .0)); add('plastic', rbox(.072, .115, .006, .003), M4(.6, 1.2, zz - .003), '#d8d3bf'); add('plastic', rbox(.012, .024, .012, .003), M4(.6, 1.2, zz - .008, .3), '#e2ddca');
      done('fittings'); await pause();
    }
    return { group: root, parts, O, env, bag, finish: (n, p = {}) => ROOMLIGHT.finish(n, { win: tint, env: env.tub, ...p }), mats, tint, box: BOX, windows: WIN, anchors: { spout, r: .0125, drain: [DRAIN[0], dy, DRAIN[1]], plug: [PLUG[0], floorY(...PLUG), PLUG[1]], tap: tw.z } };
  }
  return { build, tub, BOX, WIN };
})();
