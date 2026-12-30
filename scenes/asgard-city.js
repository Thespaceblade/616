// 616 | Asgard's buildings, for scenes/asgard.js: the palace of organ-pipe towers, the city on its terraces, the gate, the bridge's pylons and
// the Observatory at the far end. Everything is drawn into one batch (kit) with one material that knows metal from stone by the
// numbers each point carries, so the whole city is a handful of draws. Metres; each part is built in its own frame, front to +z.
window.ASGARD_CITY = (() => {
  'use strict';
  const T = THREE, W = ASGARD_WORLD, { rng } = K, { PI, sin, cos, hypot, atan2, abs, min, max, round, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k;

  // ------------------------------------------------------------------ surfaces: colour, then metal, polish, windows (0 to 1; 2 and up: an arcade with bays that many metres wide)
  const M = {
    gold: [[.80, .47, .17], .97, .27, 0], goldLit: [[.72, .42, .16], .95, .32, .32], pipe: [[.76, .43, .17], .97, .29, .10], rose: [[.66, .37, .165], .94, .34, .08], bronze: [[.30, .175, .095], .9, .40, .22], pale: [[.92, .64, .32], .94, .28, .1],
    copper: [[.54, .285, .125], .92, .36, 0], stone: [[.40, .335, .262], .0, .78, .45], pave: [[.33, .29, .245], .0, .62, 0], dark: [[.045, .040, .038], .3, .6, 0], wall: [[.34, .285, .225], .0, .8, 9], slate: [[.105, .125, .135], .35, .5, .25], leaf: [[.040, .062, .022], 0, .95, 0], leaf2: [[.075, .080, .026], 0, .95, 0],
  };
  function kit() {
    const p = [], n = [], u = [], c = [], a = [], B = { p, m: new T.Matrix4() }, v = V(), w = V(), nm = new T.Matrix3(), stack = [];
    let tint = 1;
    const vert = (x, y, z, nx, ny, nz, s, t, k) => { v.set(x, y, z).applyMatrix4(B.m); w.set(nx, ny, nz).applyMatrix3(nm).normalize(); p.push(v.x, v.y, v.z); n.push(w.x, w.y, w.z); u.push(s, t); const q = k[0]; c.push(q[0] * tint, q[1] * tint, q[2] * tint); a.push(k[1], k[2], k[3]); };
    B.tint = t => { tint = t; }; B.push = (x, y, z, ry = 0, s = 1) => { stack.push(B.m.clone()); B.m.multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), typeof s === 'number' ? V(s, s, s) : V(...s))); nm.getNormalMatrix(B.m); return B; }; B.pop = () => { B.m.copy(stack.pop()); nm.getNormalMatrix(B.m); return B; }; nm.getNormalMatrix(B.m);
    // turn a line of [radius, height] round the upright axis; o.arc: [from, to]; o.sx, o.sz squash; o.flat keeps its sides flat
    B.lathe = (prof, sides, k, o = {}) => {
      const [a0, a1] = o.arc || [0, 2 * PI], sx = o.sx || 1, sz = o.sz || 1; let len = 0;
      for (let j = 0; j + 1 < prof.length; j++) {
        const [r0, y0] = prof[j], [r1, y1, k2] = prof[j + 1], d = hypot(r1 - r0, y1 - y0); if (!d) continue; const ny = (r0 - r1) / d, nr = (y1 - y0) / d, mt = k2 || k, big = max(r0, r1);
        for (let i = 0; i < sides; i++) { const A = lerp(a0, a1, i / sides), C = lerp(a0, a1, (i + 1) / sides), mid = (A + C) / 2, sa = sin(A), ca = cos(A), sc = sin(C), cc = cos(C), n0 = o.flat ? [sin(mid), cos(mid)] : [sa, ca], n1 = o.flat ? n0 : [sc, cc];
          const P = [[r0, y0, sa, ca, n0, A, 0], [r0, y0, sc, cc, n1, C, 0], [r1, y1, sc, cc, n1, C, 1], [r1, y1, sa, ca, n0, A, 1]], put = q => { const [r, y, s, c2, m, an, e] = P[q]; vert(s * r * sx, y, c2 * r * sz, m[0] * nr / sx, ny, m[1] * nr / sz, an * big, len + e * d, mt); };
          if (r0 > 1e-3) { put(0); put(1); put(2); } if (r1 > 1e-3) { put(0); put(2); put(3); } }
        len += d;
      }
    };
    B.quad = (A, C, D, E, k, uv) => { const e1 = V(C[0] - A[0], C[1] - A[1], C[2] - A[2]), e2 = V(E[0] - A[0], E[1] - A[1], E[2] - A[2]), q = V().crossVectors(e1, e2).normalize(), l1 = e1.length(), l2 = e2.length(), U = uv || [[0, 0], [l1, 0], [l1, l2], [0, l2]], P = [A, C, D, E]; for (const i of [0, 1, 2, 0, 2, 3]) vert(...P[i], q.x, q.y, q.z, U[i][0], U[i][1], k); };
    // a box standing on y0, middle at x, z; top: how much narrower it is above
    B.box = (x, z, bw, bd, y0, h, k, top = 1, lid = k) => { const f = bw / 2, g = bd / 2, y1 = y0 + h, q = (s, t, e) => [x + s * f * (e ? top : 1), e ? y1 : y0, z + t * g * (e ? top : 1)]; for (const [s, t, s2, t2] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) B.quad(q(s, t), q(s2, t2), q(s2, t2, 1), q(s, t, 1), k); B.quad(q(-1, 1, 1), q(1, 1, 1), q(1, -1, 1), q(-1, -1, 1), lid); };
    B.geo = (g, k, mat) => { const G = g.index ? g.toNonIndexed() : g, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, x = V(), y = V(), n3 = mat && new T.Matrix3().getNormalMatrix(mat); for (let i = 0; i < P.count; i++) { x.fromBufferAttribute(P, i); y.fromBufferAttribute(N, i); if (mat) { x.applyMatrix4(mat); y.applyMatrix3(n3); } vert(x.x, x.y, x.z, y.x, y.y, y.z, U ? U.getX(i) * 20 : 0, U ? U.getY(i) * 5 : 0, k); } };
    // a blade: outline [[out, up], ...] in the plane it stands in (out along +z), th thick
    B.blade = (pts, th, k, edge = k) => { const f = T.ShapeUtils.triangulateShape(pts.map(q => new T.Vector2(...q)), []), area = T.ShapeUtils.area(pts.map(q => new T.Vector2(...q))) > 0;   // the triangles come wound the same way whichever way the outline runs
      for (const s of [-1, 1]) for (const t of f) for (const i of s > 0 ? [t[0], t[2], t[1]] : t) vert(s * th / 2, pts[i][1], pts[i][0], s, 0, 0, pts[i][0] * .3, pts[i][1] * .3, k);
      pts.forEach((A, i) => { const C = pts[(i + 1) % pts.length], [P, Q] = area ? [A, C] : [C, A]; B.quad([th / 2, P[1], P[0]], [th / 2, Q[1], Q[0]], [-th / 2, Q[1], Q[0]], [-th / 2, P[1], P[0]], edge); }); };
    B.tube = (pts, r, sides, k) => { const cur = new T.CatmullRomCurve3(pts.map(q => V(...q))); B.geo(new T.TubeGeometry(cur, max(2, pts.length * 4), r, sides, false), k); };
    B.geometry = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(a, 3)); g.computeBoundingSphere(); return g; };
    return B;
  }

  // ------------------------------------------------------------------ the material
  // Metal is only as good as what it mirrors: the sky's reflections do most of the work. Plates, seams, dents, rain streaks, and windows in the
  // rows a building of that size would have, so that the eye can read how large it is.
  const SURF = cut => `
    { vec2 q = asU; float dist = length( asvW - cameraPosition ), metal = asA.x, win = asA.z * step( abs( inverseTransformDirection( normal, viewMatrix ).y ), .55 ); vec2 fw = fwidth( q ) + 1e-4; float far = clamp( max( fw.x, fw.y ), 0., 4. );
      metalnessFactor = metal; roughnessFactor = asA.y; diffuseColor.rgb = vColor;
      ${cut}
      vec2 plate = vec2( 3.4, 7.2 ), pc = q / plate; pc.x += .5 * mod( floor( pc.y ), 2. ); vec2 pi_ = floor( pc ), pf = fract( pc ); float rn = cxN( vec3( pi_ * 3.71 + .5, 2.5 ) ), rn2 = cxN( vec3( pi_ * 5.13 + 9.5, 7.5 ) );
      float seam = max( smoothstep( .035 + far * .2, .0, min( pf.y, 1. - pf.y ) * 1.3 ), smoothstep( .05 + far * .3, .0, min( pf.x, 1. - pf.x ) ) * .6 ) / ( 1. + far * 3. ), st = cxF( vec3( q.x * .55, q.y * .035, 3. ), 4 ), st2 = cxF( vec3( asvW * .021 ), 3 );
      float m = step( .5, metal );
      diffuseColor.rgb *= mix( 1., .82 + .36 * rn, m * .7 / ( 1. + far ) ); diffuseColor.rgb *= mix( vec3( 1. ), mix( vec3( .74, .66, .60 ), vec3( 1.06 ), smoothstep( .3, .62, st ) ), .55 * m + .35 ); diffuseColor.rgb *= 1. - seam * .55; diffuseColor.rgb *= .8 + .4 * st2;
      roughnessFactor = clamp( roughnessFactor + m * ( ( rn2 - .5 ) * .16 + ( .5 - st ) * .34 ), .13, 1. );
      vec3 dent = vec3( cxN( vec3( q * .42, 1.5 ) ), cxN( vec3( q * .42, 11.5 ) ), cxN( vec3( q * .42, 21.5 ) ) ) - .5 + ( vec3( rn, rn2, fract( rn * 7. + rn2 ) ) - .5 ) * .55; normal = normalize( normal + dent * .11 * m / ( 1. + far * .6 ) );
      if ( win > 1.5 ) {   // an arcade: round-headed bays, dark behind, some with a lamp
        vec2 b = vec2( fract( q.x / win ) - .5, 0. ); float by = asU.y, cell = floor( q.x / win ), hw = .31, head = win * .92, in_ = step( abs( b.x ), hw ) * smoothstep( .0, .05, by - .6 ) * step( by, head + sqrt( max( 0., hw * hw - b.x * b.x ) ) * win );
        float soft = 1. / ( 1. + far * .8 ); diffuseColor.rgb *= mix( 1., .12, in_ * soft ); float lampy = step( .52, cxN( vec3( cell * 1.7 + .5, .5, 3.5 ) ) ); totalEmissiveRadiance += vec3( 1., .52, .20 ) * in_ * lampy * soft * .75 * exp( - by * .12 ); roughnessFactor = mix( roughnessFactor, .5, in_ );
      } else if ( win > .01 ) {
        vec2 g = vec2( 2.6, 4.2 ), w = q / g, wi = floor( w ), wf = fract( w ); float r1 = cxN( vec3( wi * 2.31 + .5, 5.5 ) ), r2 = cxN( vec3( wi * 1.77 + .5, 15.5 ) ), rows = step( .35, cxN( vec3( wi.y * 3.3 + .5, 1.5, floor( q.x / 31. ) + .5 ) ) );
        float on = smoothstep( .78 - win * .55, .84 - win * .55, r1 ) * rows, sl = smoothstep( .16 + fw.x * .3, .16 - fw.x * .1, abs( wf.x - .5 ) ) * smoothstep( .30 + fw.y * .3, .30 - fw.y * .1, abs( wf.y - .5 ) ), av = .19, k = mix( sl, av, smoothstep( .3, 1.6, far ) ) * on;
        diffuseColor.rgb *= 1. - .82 * k; totalEmissiveRadiance += mix( vec3( 1., .50, .19 ), vec3( 1., .74, .42 ), r2 ) * k * smoothstep( .42, .6, r2 ) * 1.5; metalnessFactor *= 1. - .6 * k;
      } }`;
  const VERT = sh => { Object.assign(sh.uniforms, { cxT: { value: CRYSTAL.noise() } }); sh.vertexShader = 'attribute vec3 aM; varying vec3 asA; varying vec2 asU; varying vec3 asO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nasA = aM; asU = uv; asO = position;'); };
  let shared = null;
  function material(kind = 'city', cut = '', o = {}) {
    if (kind === 'city' && shared && !o.fresh) return shared;
    const m = W.std({ vertexColors: true, roughness: .4, metalness: .9, envMapIntensity: 1.15, ...o.std }, kind, sh => { VERT(sh); sh.fragmentShader = CRYSTAL.NOISE + 'varying vec3 asA; varying vec2 asU; varying vec3 asO;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', SURF(cut)); });
    return kind === 'city' ? shared = m : m;
  }
  function mesh(B, name, mat = material()) { const m = new T.Mesh(B.geometry(), mat); m.name = name; m.castShadow = m.receiveShadow = true; m.userData.keep = true; return m; }

  // ------------------------------------------------------------------ parts
  // one pipe of the organ: a tall tube with collars and an open, dark mouth
  function pipe(B, x, z, r, h, k, sides = 12) { B.push(x, 0, z); const c = r * .16; B.lathe([[r * 1.04, 0], [r * 1.0, h * .55], [r * .96, h - r * 1.9], [r * 1.07, h - r * 1.7, M.pale], [r * 1.07, h - r * 1.3, M.pale], [r * .97, h - r * 1.2], [r * .96, h], [r * .96 - c, h, M.pale], [r * .9 - c, h - r * .9, M.dark], [0, h - r * .9, M.dark]], sides, k); B.pop(); }

  // The palace: tubes shoulder to shoulder, rising in steps to one peak, wide and low at the foot. o: { height, wide, deep, seed }
  function palace(B, o = {}) {
    const H = o.height ?? 560, w = o.wide ?? 214, d = o.deep ?? 104, R = rng(o.seed || 31);
    B.lathe([[w * 1.13, 0], [w * 1.13, 13], [w * 1.10, 14, M.gold], [w * 1.10, 17, M.gold], [w * 1.02, 17]], 120, M.wall, { sx: 1, sz: (d + 22) / (w + 22) }); B.lathe([[w * 1.02, 17], [w * 1.02, 30], [w * 1.0, 31, M.gold], [w * 1.0, 33, M.gold], [0, 33]], 120, M.goldLit, { sx: 1, sz: d / w });
    // plan: rows one behind another across the front, each a little lower than the one behind it, so that the tubes run down in long lines;
    // from the middle out they step down, steeply at first
    const rows = [[1, .80], [.70, .90], [.34, .98], [-.08, 1], [-.5, .95], [-.85, .84]];
    rows.forEach(([v, low], k) => { const n = round(2 * w / 14.6); for (let i = 0; i <= n; i++) { const x = ((i + (k % 2) * .5) / n * 2 - 1) * w, q = abs(x) / w; if (q > 1) continue; const zm = d * sqrt(1 - q * q * .96), t = Math.round(q * 13) / 13, f = Math.pow(max(0, 1 - lerp(q, t, .7)), 1.55); let h = (38 + (H * .90 - 38) * f) * low * (.94 + .1 * R()); h = max(h, 30 + 24 * R());
      const rad = lerp(9.4, 6.6, q) * (.85 + .26 * R()); B.tint(.74 + .36 * R()); pipe(B, x + (R() - .5) * 2.4, v * zm + (R() - .5) * 5, rad, h, R() < .62 ? M.pipe : R() < .55 ? M.rose : M.gold, 12);
      if (v === 1 && R() < .75) pipe(B, x + (R() - .5) * 9, zm + rad + 2, rad * (.35 + .2 * R()), h * (.5 + .4 * R()), R() < .5 ? M.bronze : M.pale, 9); } });
    B.tint(1);
    // the peak: a cluster drawn close together, and a needle on it
    for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; pipe(B, sin(a) * 11.5, cos(a) * 9.5 + 3, 6.2, H * (.90 + .05 * cos(a)) - i * 3, i % 2 ? M.gold : M.pipe, 12); }
    B.push(0, 0, 3); B.lathe([[7.4, 0], [6.8, H * .955], [8.0, H * .957, M.pale], [8.0, H * .968, M.pale], [5.4, H * .975], [4.7, H * 1.02], [3.0, H * 1.055, M.pale], [0, H * 1.10, M.pale]], 8, M.gold, { flat: true }); B.pop();
    // ribs that sweep down the front and out over the terrace, as roots do
    for (const [a, h, out, th] of [[0, .60, 62, 11], [-.30, .50, 58, 8], [.30, .50, 58, 8], [-.58, .39, 54, 7], [.58, .39, 54, 7], [-.92, .29, 50, 6], [.92, .29, 50, 6], [-1.28, .20, 44, 5.5], [1.28, .20, 44, 5.5]]) { const zr = 1 / hypot(sin(a) / w, cos(a) / d); B.push(0, 0, 0, a); const in_ = zr * .42, top = H * h, P = [[in_, 0], [in_, top]]; for (let i = 0; i <= 12; i++) { const t = i / 12; P.push([in_ + 5 + (zr * .60 + out * .62) * Math.pow(t, 2.6), top * (1 - t) * (1 - .22 * sin(t * PI))]); } B.blade(P, th, a ? M.rose : M.gold, M.pale); B.pop(); }
    // the great door between them
    B.push(0, 0, d + 6); B.lathe([[17, 0], [17, 58], [18.5, 60, M.pale], [18.5, 63, M.pale], [0, 82]], 20, M.gold, { sz: .5 }); B.pop(); B.push(0, 0, d + 14.7); B.box(0, 0, 15, 1.2, 0, 40, M.dark); for (const s of [-1, 1]) B.box(s * 8.6, .4, 2, 2, 0, 44, M.pale); B.box(0, .4, 21, 2.4, 44, 3, M.pale); B.pop();
  }

  // ---- the city's other buildings, each about as many metres high as h
  const KINDS = {
    // slim towers in a bundle, pointed
    spire(B, R, h) { const n = 2 + (R() * 4 | 0); for (let i = 0; i < n; i++) { const r = h * (.035 + .025 * R()) + 1.2, a = i * 2.4, d = i ? h * .075 + 1.5 : 0, y = h * (i ? .5 + .38 * R() : 1); B.push(sin(a) * d, 0, cos(a) * d); B.lathe([[r * 1.15, 0], [r, y * .1], [r * .88, y * .74], [r * 1.12, y * .75, M.gold], [r * 1.12, y * .775, M.gold], [r * .8, y * .79], [r * .72, y * .86], [0, y, M.gold]], 9, R() < .45 ? M.goldLit : R() < .5 ? M.stone : M.bronze); B.pop(); } B.lathe([[h * .15 + 3, 0], [h * .15 + 3, h * .10], [h * .12, h * .115, M.gold], [0, h * .115]], 14, M.stone); },
    // a drum and a dome with a lantern
    dome(B, R, h) { const r = h * (.42 + .16 * R()), y = h * .42, P = [[r, 0], [r, y], [r * 1.07, y + .4, M.gold], [r * 1.07, y + h * .045, M.gold], [r * .97, y + h * .05]], k = R() < .6 ? M.gold : R() < .5 ? M.copper : M.slate; for (let i = 1; i <= 7; i++) { const a = i / 7 * PI / 2 * .93; P.push([r * .97 * cos(a), y + h * .05 + h * .43 * sin(a), k]); } P.push([r * .1, y + h * .56, M.pale], [0, h * 1.12, M.pale]); B.lathe(P, 20, [M.stone[0], 0, .75, 4 + R() * 3]); if (R() < .5) for (const s of [-1, 1]) { B.push(s * r * 1.2, 0, r * .4); B.lathe([[h * .07 + .6, 0], [h * .06 + .4, h * .72], [h * .085 + .5, h * .73, M.gold], [0, h * .95, M.gold]], 8, M.stone); B.pop(); } },
    // stepped, each stage smaller, edged with metal
    steps(B, R, h) { const n = 4 + (R() * 3 | 0), s = R() < .5 ? 4 : 8; let r = h * (.42 + .15 * R()), y = 0; B.push(0, 0, 0, PI / s); for (let i = 0; i < n; i++) { const t = h / n * (1.25 - .5 * i / n); B.lathe([[r, y], [r * .95, y + t * .82], [r * 1.0, y + t * .84, M.gold], [r * 1.0, y + t, M.gold], [r * .75, y + t, M.pave]], s, i % 2 ? M.goldLit : M.stone, { flat: true }); y += t; r *= .74; } B.lathe([[r * .8, y], [0, y + h * .3]], s, M.gold, { flat: true }); B.pop(); },
    // nested pointed shells, open to the front, with lit floors inside
    shell(B, R, h) { const r = h * (.105 + .03 * R()); for (let k = 0; k < 3; k++) { const q = 1 - k * .2, open = .55 + k * .28, P = []; for (let i = 0; i <= 9; i++) { const t = i / 9; P.push([r * q * (1 + .28 * sin(t * PI * .75)) * Math.pow(max(0, 1 - t ** 2.6), .62), h * (1 - k * .06) * t]); } B.lathe(P, 16, [M.gold, M.copper, M.goldLit][(k + (h | 0)) % 3], { arc: [open, 2 * PI - open] }); } B.lathe([[r * .62, 0], [r * .55, h * .62], [r * .7, h * .63, M.gold], [0, h * .8, M.gold]], 10, [M.bronze[0], .7, .4, .75]); for (let i = 1; i < 6; i++) { const y = h * .11 * i; B.lathe([[r * .5, y], [r * 1.02, y, M.pale], [r * 1.02, y + 1, M.pale], [r * .5, y + 1, M.pave]], 14, M.pave); } },
    // a long hall under a curved roof, blades along its ridge
    hall(B, R, h) { const w = h * (.8 + .5 * R()), l = w * (1.5 + R()), e = h * .5; B.box(0, 0, w, l, 0, e, [M.stone[0], 0, .75, 5]); B.box(0, 0, w * 1.05, l * 1.03, e, h * .05, M.gold); const P = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI; P.push([cos(a) * w * .5, e * 1.08 + sin(a) * h * .46]); } for (let i = 0; i < 10; i++) B.quad([P[i][0], P[i][1], l / 2], [P[i][0], P[i][1], -l / 2], [P[i + 1][0], P[i + 1][1], -l / 2], [P[i + 1][0], P[i + 1][1], l / 2], R() < 2 ? M.rose : M.gold); for (const s of [-1, 1]) for (let i = 1; i < 10; i++) { const A = P[i], C = P[i + 1] || A, O = [0, e * 1.08, s * l / 2]; if (i < 10) { const a = [A[0], A[1], s * l / 2], c = [C[0], C[1], s * l / 2]; s > 0 ? B.quad(O, a, c, c, M.goldLit) : B.quad(O, c, a, a, M.goldLit); } } for (let i = -2; i <= 2; i++) { B.push(0, e + h * .5, i * l * .2); B.lathe([[h * .035, 0], [h * .03, h * .2], [0, h * .42]], 5, M.pale); B.pop(); } },
    // two blades leaning to each other over a tall core
    blades(B, R, h) { const w = h * .13; for (const s of [0, PI]) { B.push(0, 0, 0, s + .2); B.blade([[w * .5, 0], [w * 1.9, 0], [w * 1.75, h * .3], [w * 1.25, h * .66], [w * .35, h], [w * .2, h * .97], [w * .7, h * .6]], w * .55, M.rose, M.pale); B.pop(); } B.lathe([[w * .85, 0], [w * .7, h * .6], [w * .85, h * .61, M.gold], [w * .5, h * .64, M.gold], [0, h * .78, M.gold]], 6, [M.slate[0], .4, .4, .8], { flat: true }); },
    // plain houses and stores round a court
    block(B, R, h) { const n = 3 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const w = h * (.6 + .5 * R()), y = h * (.5 + .5 * R()), x = (R() - .5) * h * 1.5, z = (R() - .5) * h * 1.5; B.box(x, z, w, w * (.7 + .6 * R()), 0, y, R() < .7 ? M.stone : M.bronze, .94, M.pave); B.push(x, y, z); R() < .5 ? B.lathe([[w * .36, 0], [w * .36, h * .1], [w * .2, h * .26, M.gold], [0, h * .3, M.gold]], 10, M.goldLit) : B.box(0, 0, w * .5, w * .5, 0, h * .22, M.gold, .1); B.pop(); } },
  };
  function tree(B, R, s) { B.tint(.7 + .7 * R()); const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .32 * (W.noise(p.getX(i) * 2.3 + s * 9, p.getZ(i) * 2.3 + p.getY(i) * 2 + 7) - .5) * 2; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); B.geo(g, R() < .7 ? M.leaf : M.leaf2, new T.Matrix4().compose(V(0, s * .75, 0), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), R() * 6), V(s * .72, s * (.75 + .5 * R()), s * .72))); B.tint(1); }

  // ---- the terraces: walls with arcades, one above another, a stair up the middle
  const TIERS = [[562, 22], [436, 36], [334, 50], [246, 64]], FORE = 16;   // radius about the city's middle, height of its top; FORE: the plaza at the gate, level with the bridge
  const tierY = r => { let y = 9; for (const [R, h] of TIERS) if (r < R) y = h; return y; };
  function terraces(B) {
    TIERS.forEach(([r, y], i) => { const y0 = i ? TIERS[i - 1][1] : -6, k = [M.wall[0], 0, .8, 8 + i]; B.lathe([[r + 2, y0], [r, y - 1.6], [r + 1.6, y - 1.5, M.gold], [r + 1.6, y + .9, M.gold], [r + .6, y + .9, M.gold], [r + .6, y, M.pave], [i < 3 ? TIERS[i + 1][0] - 4 : 0, y, M.pave]], 200, k); });
    B.push(0, 0, W.CITY[1] * -1 - 57); B.lathe([[66, -8], [64, FORE - 1.4], [65.5, FORE - 1.3, M.gold], [65.5, FORE - .02, M.gold], [0, FORE - .02, M.pave]], 90, M.wall); B.pop();
    for (let i = 0; i < 4; i++) { const [r, y] = TIERS[i], y0 = i ? TIERS[i - 1][1] : FORE, n = round((y - y0) / .7), z1 = r - 1, run = (y - y0) * 2.1; for (let k = 0; k < n; k++) B.quad([-19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - (k + 0) / n)], [19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - k / n)], [19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - (k + 1) / n)], [-19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - (k + 1) / n)], M.pave), B.quad([-19, y0 + k / n * (y - y0), z1 + run * (1 - k / n)], [19, y0 + k / n * (y - y0), z1 + run * (1 - k / n)], [19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - k / n)], [-19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - k / n)], M.pave); for (const s of [-1, 1]) { B.box(s * 21, z1 + run / 2, 4, run + 6, y0 - 8, y - y0 + 9.4, M.stone); B.push(s * 21, y + 1.4, z1 + run + 1); B.lathe([[1.5, 0], [1.3, 5], [2.1, 5.4, M.gold], [2.1, 6, M.gold], [0, 9, M.pale]], 8, M.gold); B.pop(); } }
  }
  // Everything that fills them. o: { seed, count }
  function city(B, o = {}) {
    const R = rng(o.seed || 616), n = (o.count ?? 620) * (W.lite() ? .6 : 1), taken = []; terraces(B);
    const free = (x, z, r) => { for (const q of taken) if (hypot(q[0] - x, q[1] - z) < (q[2] + r) * .92) return false; return true; };
    const room = (r, s) => { for (const [e] of TIERS) if (abs(r - e) < s + 4) return false; return true; };
    for (let tries = 0, done = 0; tries < n * 14 && done < n; tries++) {
      const r = 130 + 440 * Math.pow(R(), .62), a = (R() - .5) * 2 * PI * (tries % 5 ? .62 : 1), x = sin(a) * r, z = cos(a) * r, big = R(), front = cos(a) > .3; if (abs(x) < 30 && z > 0) continue; if (hypot(x / 262, z / 168) < 1) continue;
      const side = abs(sin(a)), h = big > .955 ? 95 + 85 * R() * side : big > .8 ? 46 + 42 * R() : 13 + 24 * R() * R() + (front ? 0 : 6), kind = big > .8 ? ['spire', 'shell', 'blades', 'spire', 'steps', 'shell'][R() * 6 | 0] : ['block', 'dome', 'steps', 'hall', 'block', 'spire', 'dome'][R() * 7 | 0], foot = h * { spire: .16, dome: .55, steps: .5, shell: .22, hall: .9, blades: .24, block: 1.05 }[kind] + 2;
      if (r + foot > 556 || !room(r, foot * .75) || !free(x, z, foot)) continue; taken.push([x, z, foot]); done++;
      B.push(x, tierY(r), z, a + (R() - .5) * .3); B.tint(.8 + .4 * R()); KINDS[kind](B, R, h); B.tint(1); B.pop();
    }
    for (let i = 0, k = 0; i < 5000 && k < (W.lite() ? 260 : 760); i++) { const r = 150 + 410 * sqrt(R()), a = (R() - .5) * 2 * PI * .7, x = sin(a) * r, z = cos(a) * r, s = 3 + 5 * R(); if (abs(x) < 27 && z > 0 || hypot(x / 250, z / 160) < 1 || !room(r, s) || !free(x, z, s * .5)) continue; k++; B.push(x, tierY(r), z); tree(B, R, s); B.pop(); }
    return taken;
  }
  // One building by itself, for a prop. o: { height, seed }
  const single = (B, kind, o = {}) => { if (kind === 'tree') return tree(B, rng(o.seed || 5), o.height || 7); KINDS[kind](B, rng(o.seed || 5), o.height || 40); };

  // ---- the gate at the head of the bridge: horns to each side and a ring between them
  function gate(B, o = {}) {
    const h = o.height ?? 58, w = o.width ?? 19;
    for (const s of [-1, 1]) { B.push(s * w, 0, 0, s > 0 ? 0 : PI);   // turned round, so both horns lean in
      B.box(1, 0, 13, 15, -1, 7, M.stone, .92); B.box(1, 0, 11, 12.6, 6, 1.4, M.gold); let px = 1, py = 7.4, pr = 4.6; for (let i = 1; i <= 12; i++) { const t = i / 12, x = 1 - 9.5 * t ** 2.3 + 1.6 * sin(t * PI), y = 7.4 + (h - 7.4) * t, r = 4.6 * (1 - t) ** .75 + .15, k = i % 3 ? M.rose : M.pale, C = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; for (let j = 0; j < 4; j++) { const a = C[j], b = C[(j + 1) % 4], P = [[px + a[0] * pr, py, a[1] * pr], [px + b[0] * pr, py, b[1] * pr], [x + b[0] * r, y, b[1] * r], [x + a[0] * r, y, a[1] * r]]; B.quad(...P, k, [[j * 9, py * .3], [j * 9 + pr * .6, py * .3], [j * 9 + pr * .6, y * .3], [j * 9, y * .3]]); } [px, py, pr] = [x, y, r]; }
      for (const z of [-9.5, 9.5]) { B.push(2, 0, z); B.lathe([[2.2, 0], [1.7, 1.5], [1.35, 20], [2.1, 20.5, M.pale], [2.1, 21.5, M.pale], [0, 27, M.gold]], 10, M.goldLit); B.pop(); } B.pop(); }
    const ring = (r, t, k, z, sq) => B.geo(new T.TorusGeometry(r, t, 6, 72), k, new T.Matrix4().makeTranslation(0, 13.5, z).multiply(new T.Matrix4().makeScale(1, 1, sq))); ring(17.6, 1.5, M.gold, 0, 2.2); ring(15.5, .5, M.pale, 1.6, 1); ring(15.5, .5, M.pale, -1.6, 1); for (let i = 0; i < 22; i++) { const a = i / 22 * 2 * PI + .07, y = 13.5 + cos(a) * 17.6; if (y < 4) continue; B.geo(new T.BoxGeometry(.7, 4.4, 5), i % 2 ? M.copper : M.pale, new T.Matrix4().makeTranslation(sin(a) * 17.8, y, 0).multiply(new T.Matrix4().makeRotationZ(-a))); }
  }

  // ---- a pylon of the bridge: a bar under the deck, a pile down into the sea, and a slim mast with a lamp at each end. y = 0 is the deck.
  function pylon(B, o = {}) {
    const w = (o.width ?? 14) / 2 + 3.2, down = o.down ?? 26, up = o.height ?? 11;
    B.push(0, 0, 0); B.lathe([[2.6, -down], [1.7, -8], [2.3, -6.8, M.pale], [2.3, -5.8, M.pale], [1.6, -5.6]], 10, M.rose); B.pop();
    B.box(0, 0, w * 2 + 1.6, 1.7, -5.6, 1.1, M.gold); for (const s of [-1, 1]) { B.push(0, 0, 0, s * PI / 2); B.blade([[1.4, -7.6], [w * .6, -5.6], [1.4, -5.6]], 1, M.rose); B.pop(); B.push(s * w, 0, 0); B.lathe([[.0, -11], [.75, -6.6], [.95, -5.6], [.62, -3], [.40, up * .8], [.72, up * .82, M.pale], [.72, up * .86, M.pale], [.34, up * .87]], 8, M.gold); B.lathe([[.34, up * .87], [.55, up * .94, [[3.2, 3.6, 4], 0, .4, 0]], [0, up * 1.12, [[3.2, 3.6, 4], 0, .4, 0]]], 6, M.gold, { flat: true }); B.pop(); }
  }

  // ------------------------------------------------------------------ the Observatory: a ribbed golden dome on a flared round base, a mast on top. Its door
  // faces the bridge (-z), its round window space (+z). y = 0 is its floor, level with the deck. Everything hangs from one group.
  const DOOR = { w: 5.8, h: 7.4 }, EYE = { y: 12.6, r: 7.6 }, RD = 26, CY = 9.5;
  const CUT = `if ( asO.z < 0. && abs( asO.x ) < ${DOOR.w.toFixed(2)} && asO.y < ${DOOR.h.toFixed(2)} + sqrt( max( 0., ${(DOOR.w ** 2).toFixed(2)} - asO.x * asO.x ) ) ) discard; if ( asO.z > 0. && length( asO.xy - vec2( 0., ${EYE.y.toFixed(2)} ) ) < ${EYE.r.toFixed(2)} ) discard;`;
  // chased metal: fans and rings in low relief
  const RELIEF = `{ float an = atan( asO.x, asO.z ), el = atan( asO.y - ${CY.toFixed(1)}, length( asO.xz ) ), rr = length( asO.xz ); vec2 e = vec2( an * 22.92, el * 18. ); vec2 c = floor( e / 3. ) * 3. + vec2( 1.5, .2 ); vec2 l = e - c; float r = length( l ), th = atan( l.x, l.y ); float g = smoothstep( .2, .5, abs( fract( r * 1.7 ) - .5 ) ) * .6 + smoothstep( .1, .5, abs( fract( th * 3.2 ) - .5 ) ) * .5 * step( .5, r ), fd = 1. / ( 1. + dot( fwidth( e ), vec2( 14. ) ) ); diffuseColor.rgb *= mix( 1., .35 + .8 * g, fd ); roughnessFactor = .34; normal = normalize( normal + ( clamp( vec3( dFdx( g ), dFdy( g ), 0. ), -.3, .3 ) ) * .9 * fd ); }`;
  function observatory(o = {}) {
    const G = new T.Group(); G.name = 'Observatory'; const B = kit(), A = kit(), I = kit(), F = kit();
    // the bowl it stands on, with copper wings
    B.lathe([[17, -30], [34, -14], [42, -5], [44.5, -2.6, M.gold], [45, -1.4, M.gold], [44, -.4, M.gold], [42.6, 0, M.gold], [RD, 0, M.pave]], 96, M.copper); B.lathe([[44.2, -.4], [44.2, 1.1], [43.2, 1.1], [43.2, 0]], 96, M.gold, { arc: [PI + .22, 3 * PI - .22] });
    for (let i = 0; i < 14; i++) { const a = PI + .42 + i / 13 * (2 * PI - .84); if (abs(((a + PI) % (2 * PI)) - PI) < .30) continue; B.push(0, 0, 0, a); B.blade([[RD - .5, 0], [40.5, 0], [39.6, 2.6], [36.6, 4.4], [33.4, 8], [31.6, 12.6], [31.2, 16.5], [29.2, 17.6], [27.0, 14.5], [RD - .5, 10]], 2.3, i % 2 ? M.rose : M.gold, M.pale); B.pop(); }
    for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; B.push(0, 0, 0, a); B.blade([[33.5, -14.6], [43.6, -3.6], [43.6, -5.4], [35, -16.5]], 1.1, M.gold); B.pop(); }
    // drum and dome, cut for the door and the window
    A.lathe([[RD + .6, 0], [RD + .6, 7.6], [RD + 1.8, 8, M.pale], [RD + 1.8, 9.3, M.pale], [RD, 9.6, M.pale]], 120, [M.bronze[0], .85, .4, 0]); { const P = []; for (let i = 0; i <= 26; i++) { const e = i / 26 * 1.24; P.push([RD * cos(e), CY + RD * 1.02 * sin(e)]); } A.lathe(P, 120, [[.50, .29, .16], .92, .34, 0]); }
    // inside: the same, facing in
    { const P = []; for (let i = 26; i >= 0; i--) { const e = i / 26 * 1.5; P.push([(RD - 1.1) * cos(e), CY + (RD - 1.1) * 1.02 * sin(e)]); } P.push([RD - 1.1, 0]); I.lathe(P, 110, [[.70, .39, .16], .92, .34, 0]); }
    // ribs up the dome and hoops round it; they give way to the door and the window
    const open = (x, y, z, k = 1) => z < 0 && abs(x) < DOOR.w + 1.1 * k && y < DOOR.h + DOOR.w + 1 * k || z > 0 && hypot(x, y - EYE.y) < EYE.r + 1.2 * k;
    const bars = (r, th, k, nm, no, sd) => { for (let i = 0; i < nm; i++) { const a = i / nm * 2 * PI; let run = []; const end = () => { if (run.length > 1) B.tube(run, th, sd, k); run = []; }; for (let j = 0; j <= 16; j++) { const e = j / 16 * 1.24, p = [sin(a) * cos(e) * r, CY + r * 1.02 * sin(e), cos(a) * cos(e) * r]; open(...p) ? end() : run.push(p); } end(); }
      for (let j = 1; j <= no; j++) { const e = j / (no + .4) * 1.2; let run = []; const end = () => { if (run.length > 2) B.tube(run, th * .8, sd, M.pale); run = []; }; for (let i = 0; i <= 48; i++) { const a = PI + i / 48 * 2 * PI, p = [sin(a) * cos(e) * r, CY + r * 1.02 * sin(e), cos(a) * cos(e) * r]; open(...p) ? end() : run.push(p); } end(); } };
    W.lite() ? bars(RD + .25, .34, M.gold, 24, 6, 3) : bars(RD + .25, .30, M.gold, 40, 11, 4);
    // frames of the door and of the window, with teeth round it
    { const P = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * PI; P.push([-cos(a) * (DOOR.w + .5), DOOR.h + sin(a) * (DOOR.w + .5)]); } P.unshift([-(DOOR.w + .5), 0]); P.push([DOOR.w + .5, 0]); for (const [z, r, k] of [[-RD - 3.2, 1, M.pale], [-RD - .4, 1.1, M.gold], [-RD + 1.6, .8, M.gold]]) B.tube(P.map(q => [q[0], q[1], z]), r, 6, k); for (let i = 0; i + 1 < P.length; i++) { const z0 = -RD - 3.4, z1 = -RD + 3.2, a = P[i], b = P[i + 1]; B.quad([a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], M.goldLit); B.quad([a[0] * 1.09, a[1] * 1.05, z0], [b[0] * 1.09, b[1] * 1.05, z0], [b[0] * 1.09, b[1] * 1.05, z1], [a[0] * 1.09, a[1] * 1.05, z1], M.rose); } }
    { const z = sqrt(RD * RD - EYE.r * EYE.r * .6), at = (r, t, k, dz, sq = 1) => B.geo(new T.TorusGeometry(r, t, 8, 64), k, new T.Matrix4().makeTranslation(0, EYE.y, z + dz).multiply(new T.Matrix4().makeScale(1, 1, sq))); at(EYE.r + .5, 1.1, M.gold, 1.4, 2.4); at(EYE.r + 2.4, .7, M.pale, .4, 2); at(EYE.r - .3, .35, M.pale, -2, 1); for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * PI; B.geo(new T.BoxGeometry(.55, 1.5, 2.2), i % 3 ? M.copper : M.pale, new T.Matrix4().makeTranslation(sin(a) * (EYE.r + 1.5), EYE.y + cos(a) * (EYE.r + 1.5), z + 1.6).multiply(new T.Matrix4().makeRotationZ(-a))); } }
    // collar and mast: an open lattice that narrows to a point; options.lean tips it toward space
    B.push(0, CY + RD * .955, 0); B.lathe([[11, -1.6], [11, .6], [8.4, 1.1, M.pale], [8.4, 3.4], [6.8, 4, M.pale], [6.8, 5.2, M.pale], [0, 5.4]], 48, M.gold); B.m.multiply(new T.Matrix4().makeRotationX(o.lean || 0)); { const h = o.mast ?? 56, n = 8, st = 11, r = t => 5.4 * (1 - t) + 1.15 * t, P = (i, j) => { const a = (i + .5) / n * 2 * PI, t = j / st; return [sin(a) * r(t), 4.5 + h * t, cos(a) * r(t)]; }; for (let i = 0; i < n; i++) { B.tube([P(i, 0), P(i, st / 2), P(i, st)], .34, 4, M.pale); for (let j = 0; j < st; j++) { const bar = (a, b, w) => { const x = V(...a), y = V(...b), d = y.clone().sub(x), g = new T.CylinderGeometry(w, w, d.length(), 4, 1, true); B.geo(g, M.gold, new T.Matrix4().compose(x.clone().add(y).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); }; bar(P(i, j), P(i + 1, j + 1), .16); bar(P(i + 1, j), P(i, j + 1), .16); bar(P(i, j), P(i + 1, j), .2); } } B.lathe([[3.4, 4], [.7, 4 + h * .98], [1.7, 4.4 + h, M.pale], [1.1, 7 + h, M.pale], [0, 15 + h, M.pale]], 10, M.bronze); } B.pop();
    // floor inside: rings of inlay, three steps, and the stand in the middle
    const glow = [[1.5, .82, .34], 0, .5, 0]; F.lathe([[RD - 1.0, .02], [21, .02, M.bronze], [20.6, .03, glow], [15.4, .03, M.rose], [15.0, .04, M.pale], [9.6, .04, M.bronze], [9.3, .05, glow], [9, .05, M.pale], [9, .55, M.gold], [7.2, .55, M.rose], [7.2, 1.05, M.gold], [5.6, 1.05, M.rose], [5.6, 1.5, M.gold], [0, 1.5, M.bronze]], 96, M.pave); F.push(0, 1.5, 1.6); F.lathe([[1.15, 0], [.8, .15], [.62, .95], [.95, 1.05, M.pale], [.95, 1.2, M.pale], [.28, 1.22], [.28, .9, M.dark], [0, .9, M.dark]], 24, M.gold); F.pop();
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI; if (abs(sin(a)) < .3) continue; F.push(0, 0, 0, a); F.blade([[RD - 1.3, 0], [RD - 1.3, 20], [21.5, 24.5], [23.2, 18], [23.6, 6], [22, 1.4], [22, 0]], .9, M.gold, M.pale); F.pop(); }
    for (const [y, r] of [[22.5, 21.2], [30.6, 13.2]]) F.geo(new T.TorusGeometry(r, .28, 6, 90), glow, new T.Matrix4().makeTranslation(0, y, 0).multiply(new T.Matrix4().makeRotationX(PI / 2)));
    const dim = { envMapIntensity: .22 }, add = (k, name, mat) => { const m = mesh(k, name, mat); G.add(m); return m; };
    add(B, 'Observatory frame'); add(A, 'Observatory dome', material('observatory dome', CUT, { std: { side: T.DoubleSide } })); add(I, 'Observatory inside', material('observatory inside', CUT + RELIEF, { std: { ...dim, side: T.DoubleSide } })).castShadow = false; add(F, 'Observatory floor', material('observatory floor', '', { fresh: true, std: dim })).castShadow = false;
    for (const [x, y, z, i] of [[0, 9, -11, .95], [0, 17, 4, 1.15]]) { const l = new T.PointLight('#ffb468', i * (o.light ?? 1), 62, 1.3); l.position.set(x, y, z); G.add(l); }
    return G;
  }

  return { M, kit, mesh, material, palace, city, single, kinds: Object.keys(KINDS), gate, pylon, observatory, tierY, TIERS, FORE };
})();
