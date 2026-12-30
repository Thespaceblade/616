// 616 | Asgard's buildings, for scenes/asgard.js: the palace of organ-pipe towers, the city on its terraces and along the shore, the winged gate,
// the claws the bridge runs between, and the Observatory at the far end. The shapes follow stills of Thor (2011). Everything is drawn into one batch (kit) with one material that knows metal from stone by the
// numbers each point carries, so the whole city is a handful of draws. Metres; each part is built in its own frame, front to +z.
window.ASGARD_CITY = (() => {
  'use strict';
  const T = THREE, W = ASGARD_WORLD, { rng } = K, { PI, sin, cos, hypot, atan2, abs, min, max, round, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k;

  // ------------------------------------------------------------------ surfaces: colour, then metal, polish, windows (0 to 1; 2 and up: an arcade with bays that many metres wide; -1 fluted; -2 paved, or grass where it is green). A colour above 1 gives light
  const M = {
    gold: [[.80, .47, .17], .97, .27, 0], goldLit: [[.72, .42, .16], .95, .32, .32], pipe: [[.76, .43, .17], .97, .29, .10], rose: [[.66, .37, .165], .94, .34, .08], bronze: [[.30, .175, .095], .9, .40, .22], pale: [[.92, .64, .32], .94, .28, .1],
    copper: [[.54, .285, .125], .92, .36, 0], stone: [[.40, .335, .262], .0, .78, .45], pave: [[.33, .29, .245], .0, .62, -2], dark: [[.045, .040, .038], .3, .6, 0], wall: [[.34, .285, .225], .0, .8, 9], slate: [[.105, .125, .135], .35, .5, .25], iron: [[.17, .125, .095], .92, .42, 0], lamp: [[3.8, 2.7, 1.55], 0, .5, 0], hull: [[.44, .255, .115], .9, .47, -1], hull2: [[.26, .155, .078], .9, .52, -1], pale2: [[.46, .43, .37], .0, .7, .5], leaf: [[.040, .062, .022], 0, .95, 0], leaf2: [[.075, .080, .026], 0, .95, 0],
  };
  const NONE = [1, 1, 1];
  function kit() {
    const p = [], n = [], u = [], c = [], a = [], B = { p, raw: { p, n, u, c, a }, m: new T.Matrix4() }, v = V(), w = V(), nm = new T.Matrix3(), stack = [];
    let tint = 1, wash = [1, 1, 1];   // wash: a colour over everything that gives no light of its own, until it is set again
    const vert = (x, y, z, nx, ny, nz, s, t, k) => { v.set(x, y, z).applyMatrix4(B.m); w.set(nx, ny, nz).applyMatrix3(nm).normalize(); p.push(v.x, v.y, v.z); n.push(w.x, w.y, w.z); u.push(s, t); const q = k[0], g = q[0] > 1 ? NONE : wash; c.push(q[0] * tint * g[0], q[1] * tint * g[1], q[2] * tint * g[2]); a.push(k[1], g[3] && k[1] < .5 ? max(k[2], g[3]) : k[2], k[3]); };
    B.tint = t => { tint = t; }; B.wash = w => { wash = w || NONE; }; B.push = (x, y, z, ry = 0, s = 1) => { stack.push(B.m.clone()); B.m.multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), typeof s === 'number' ? V(s, s, s) : V(...s))); nm.getNormalMatrix(B.m); return B; }; B.pop = () => { B.m.copy(stack.pop()); nm.getNormalMatrix(B.m); return B; }; nm.getNormalMatrix(B.m);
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
    B.vert = vert;
    // rings of points, one above another, joined by walls; k: a surface, or a function of the ring's number
    B.skin = (rings, k, cap = true) => { for (let j = 0; j + 1 < rings.length; j++) { const a = rings[j], b = rings[j + 1], m = typeof k === 'function' ? k(j) : k; for (let i = 0; i < a.length; i++) { const l = (i + 1) % a.length; B.quad(a[i], a[l], b[l], b[i], m); } } if (cap) { const t = rings[rings.length - 1], m = typeof k === 'function' ? k(rings.length - 1) : k; for (let i = 1; i + 1 < t.length; i += 2) B.quad(t[0], t[i], t[i + 1], t[(i + 2) % t.length] === t[0] ? t[i + 1] : t[i + 2], m); } };
    // a tower with flat sides whose top is cut at a slant. o: { top: how much narrower above, slant: metres the cut falls across it, dir: where it falls to, sx, ry }
    B.shaft = (x, z, r, sides, y0, h, k, o = {}) => { const { top = .9, slant = 0, dir = 0, sx = 1, ry = 0, lid = k } = o, at = (i, q, y) => { const a = ry + (i + .5) / sides * 2 * PI, u = sin(a) * r * q * sx, v = cos(a) * r * q; return [x + u, y + (y > y0 ? -slant * (sin(dir) * u + cos(dir) * v) / r : 0), z + v]; }, a = [], b = []; for (let i = 0; i < sides; i++) { a.push(at(i, 1, y0)); b.push(at(i, top, y0 + h)); } B.skin([a, b], j => j ? lid : k); };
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
  const SURF = (cut, plain) => `
    { vec2 q = asU; float dist = length( asvW - cameraPosition ), metal = asA.x, win = asA.z * step( abs( inverseTransformDirection( normal, viewMatrix ).y ), .55 ); vec2 fw = fwidth( q ) + 1e-4; float far = clamp( max( fw.x, fw.y ), 0., 4. );
      metalnessFactor = metal; roughnessFactor = asA.y; diffuseColor.rgb = min( vColor, vec3( 1. ) ); totalEmissiveRadiance += max( vColor - 1., 0. );
      ${cut}${plain === true ? '' : plain === 'smooth' ? PLATES.replace('* .11 * m', '* .045 * m').replace('.82 + .36 * rn', '.93 + .14 * rn') : PLATES} }`;
  const PLATES = `
      vec2 plate = vec2( 3.4, 7.2 ), pc = q / plate; pc.x += .5 * mod( floor( pc.y ), 2. ); vec2 pi_ = floor( pc ), pf = fract( pc ); float rn = cxN( vec3( pi_ * 3.71 + .5, 2.5 ) ), rn2 = cxN( vec3( pi_ * 5.13 + 9.5, 7.5 ) );
      float seam = max( smoothstep( .035 + far * .2, .0, min( pf.y, 1. - pf.y ) * 1.3 ), smoothstep( .05 + far * .3, .0, min( pf.x, 1. - pf.x ) ) * .6 ) / ( 1. + far * 3. ), st = cxF( vec3( q.x * .55, q.y * .035, 3. ), 4 ), st2 = cxF( vec3( asvW * .021 ), 3 );
      float m = step( .5, metal );
      diffuseColor.rgb *= mix( 1., .82 + .36 * rn, m * .7 / ( 1. + far ) ); diffuseColor.rgb *= mix( vec3( 1. ), mix( vec3( .74, .66, .60 ), vec3( 1.06 ), smoothstep( .3, .62, st ) ), .55 * m + .35 ); diffuseColor.rgb *= 1. - seam * .55; diffuseColor.rgb *= .8 + .4 * st2;
      roughnessFactor = clamp( roughnessFactor + m * ( ( rn2 - .5 ) * .16 + ( .5 - st ) * .34 ), .13, 1. );
      vec3 dent = vec3( cxN( vec3( q * .42, 1.5 ) ), cxN( vec3( q * .42, 11.5 ) ), cxN( vec3( q * .42, 21.5 ) ) ) - .5 + ( vec3( rn, rn2, fract( rn * 7. + rn2 ) ) - .5 ) * .55; normal = normalize( normal + dent * .11 * m / ( 1. + far * .6 ) );
      if ( asA.z < -1.5 && far < .6 ) {   // underfoot: slabs of three sizes, worn; on a lawn, blades and patches
        vec3 w = asvW; float near = 1. - smoothstep( .1, .6, far ), grass = smoothstep( .0, .03, vColor.g - vColor.r ); vec2 g = vec2( w.x, w.z ) / vec2( 2.4, 1.6 ); g.x += .5 * mod( floor( g.y ), 2. ); vec2 gi = floor( g ), gf = fract( g ); if ( cxN( vec3( gi * 1.9 + .5, 4.5 ) ) > .55 ) { gi.x += .5 * floor( gf.x * 2. ); gf.x = fract( gf.x * 2. ); }
        float edge = min( min( gf.x, 1. - gf.x ) * 1.8, min( gf.y, 1. - gf.y ) * 1.6 ), joint = smoothstep( .028 + far * .5, .006, edge ), slab = cxN( vec3( gi * 3.3 + .5, 8.5 ) ), wear = cxF( vec3( w.xz * .9, 3.5 ), 4 ), fine = cxF( vec3( w.xz * 9., 6.5 ), 3 );
        vec3 stone = ( .74 + .34 * slab ) * ( .72 + .5 * wear ) * ( .86 + .28 * fine ) * mix( vec3( 1. ), vec3( .32, .30, .28 ), joint ), blade = vec3( .55 + .9 * cxF( vec3( w.xz * vec2( 14., 11. ), 9.5 ), 3 ) ) * ( .7 + .6 * wear ); diffuseColor.rgb *= mix( vec3( 1. ), mix( stone, blade, grass ), near ); roughnessFactor = clamp( roughnessFactor + ( ( slab - .5 ) * .25 + ( .5 - fine ) * .2 ) * near * ( 1. - grass ), .3, 1. );
      }
      if ( asA.z < -.5 && asA.z > -1.5 ) { float fl = abs( fract( q.x / 1.25 ) - .5 ), k = 1. / ( 1. + far * 2.5 ); diffuseColor.rgb *= 1. - k * ( .55 * smoothstep( .16, .02, fl ) - .16 * smoothstep( .2, .45, fl ) ); roughnessFactor = clamp( roughnessFactor + k * .18 * smoothstep( .2, .0, fl ), .1, 1. ); }
      if ( win > 1.5 ) {   // an arcade: round-headed bays, dark behind, some with a lamp
        vec2 b = vec2( fract( q.x / win ) - .5, 0. ); float by = asU.y, cell = floor( q.x / win ), hw = .31, head = win * .92, in_ = step( abs( b.x ), hw ) * smoothstep( .0, .05, by - .6 ) * step( by, head + sqrt( max( 0., hw * hw - b.x * b.x ) ) * win );
        float soft = 1. / ( 1. + far * .8 ); diffuseColor.rgb *= mix( 1., .12, in_ * soft ); float lampy = step( .52, cxN( vec3( cell * 1.7 + .5, .5, 3.5 ) ) ); totalEmissiveRadiance += vec3( 1., .52, .20 ) * in_ * lampy * soft * .75 * exp( - by * .12 ) * ( 1. - .92 * asDay ); roughnessFactor = mix( roughnessFactor, .5, in_ );
      } else if ( win > .01 ) {
        vec2 g = vec2( 2.6, 4.2 ), w = q / g, wi = floor( w ), wf = fract( w ); float r1 = cxN( vec3( wi * 2.31 + .5, 5.5 ) ), r2 = cxN( vec3( wi * 1.77 + .5, 15.5 ) ), rows = step( .35, cxN( vec3( wi.y * 3.3 + .5, 1.5, floor( q.x / 31. ) + .5 ) ) );
        float on = smoothstep( .78 - win * .55, .84 - win * .55, r1 ) * rows, sl = smoothstep( .16 + fw.x * .3, .16 - fw.x * .1, abs( wf.x - .5 ) ) * smoothstep( .30 + fw.y * .3, .30 - fw.y * .1, abs( wf.y - .5 ) ), av = .19, k = mix( sl, av, smoothstep( .3, 1.6, far ) ) * on;
        diffuseColor.rgb *= 1. - .82 * k; totalEmissiveRadiance += mix( vec3( 1., .50, .19 ), vec3( 1., .74, .42 ), r2 ) * k * smoothstep( .42, .6, r2 ) * 1.5 * ( 1. - .96 * asDay ); metalnessFactor *= 1. - .6 * k;
      }`;
  const VERT = sh => { Object.assign(sh.uniforms, { cxT: { value: CRYSTAL.noise() } }); sh.vertexShader = 'attribute vec3 aM; varying vec3 asA; varying vec2 asU; varying vec3 asO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nasA = aM; asU = uv; asO = position;'); };
  let shared = null;
  function material(kind = 'city', cut = '', o = {}) {
    if (kind === 'city' && shared && !o.fresh) return shared;
    const m = W.std({ vertexColors: true, roughness: .4, metalness: .9, envMapIntensity: 1.15, ...o.std }, kind, sh => { VERT(sh); sh.fragmentShader = CRYSTAL.NOISE + 'varying vec3 asA; varying vec2 asU; varying vec3 asO;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', SURF(cut, o.plain)); });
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
    for (const [a, h, out, th] of [[-.30, .50, 58, 8], [.30, .50, 58, 8], [-.58, .39, 54, 7], [.58, .39, 54, 7], [-.92, .29, 50, 6], [.92, .29, 50, 6], [-1.28, .20, 44, 5.5], [1.28, .20, 44, 5.5]]) { const zr = 1 / hypot(sin(a) / w, cos(a) / d); B.push(0, 0, 0, a); const in_ = zr * .42, top = H * h, P = [[in_, 0], [in_, top]]; for (let i = 0; i <= 12; i++) { const t = i / 12; P.push([in_ + 5 + (zr * .60 + out * .62) * Math.pow(t, 2.6), top * (1 - t) * (1 - .22 * sin(t * PI))]); } B.blade(P, th, a ? M.rose : M.gold, M.pale); B.pop(); }
    // the great door between them
    B.push(0, 0, d + 6); B.lathe([[17, 0], [17, 58], [18.5, 60, M.pale], [18.5, 63, M.pale], [13, 66], [12.4, 71, M.pale], [0, 72.5]], 20, M.gold, { sz: .5 }); B.pop(); B.push(0, 0, d + 14.7); B.box(0, 0, 15, 1.2, 0, 40, M.dark); for (const s of [-1, 1]) B.box(s * 8.6, .4, 2, 2, 0, 44, M.pale); B.box(0, .4, 21, 2.4, 44, 3, M.pale); B.pop();
  }

  // ---- the city's other buildings, each about as many metres high as h
  const KINDS = {
    // slabs shoulder to shoulder, their tops cut at a slant, highest in the middle, on a stepped foot; now and then a needle
    spire(B, R, h) {
      const n = 4 + (R() * 4 | 0), line = R() * PI, r0 = h * .058 + 1.3, main = [M.gold, M.bronze, M.goldLit, M.copper, M.pale2, M.goldLit][R() * 6 | 0], two = [M.bronze, M.stone, M.goldLit, M.pale2][R() * 4 | 0];
      for (let i = 0; i < n; i++) { const e = i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) : 0, off = i % 3 === 2 ? 1 : 0, x = sin(line) * e * r0 * 1.35 + cos(line) * off * r0, z = cos(line) * e * r0 * 1.35 - sin(line) * off * r0, y = h * (i ? (.86 - .15 * abs(e)) * (.8 + .3 * R()) : 1), r = r0 * (1 - .1 * abs(e)) * (.8 + .35 * R()), dir = i ? atan2(x, z) : line, o = { sx: .8 + .3 * R(), ry: line, dir, slant: r * (.7 + 1.1 * R()), top: .86, lid: M.gold };
        B.shaft(x, z, r, i % 2 ? 4 : 6, 0, y, i % 2 ? two : main, o); if (R() < .6) B.shaft(x + sin(dir) * r * .8, z + cos(dir) * r * .8, r * .45, 4, 0, y * (.55 + .2 * R()), M.bronze, { ...o, slant: r * .5 }); }
      if (R() < .4) B.lathe([[r0 * .16, h * .9], [r0 * .1, h * 1.12, M.pale], [0, h * 1.26, M.pale]], 4, M.gold, { flat: true }); B.lathe([[r0 * 3, 0], [r0 * 2.8, h * .07], [r0 * 2.1, h * .085, M.gold], [r0 * 2.0, h * .15], [0, h * .155, M.gold]], 8, M.stone, { flat: true });
    },
    // long low roofs in curved layers, one over another, each with a bright edge
    terrace(B, R, h) { const n = 4 + (R() * 3 | 0), r = h * (1.3 + .5 * R()), span = 1.0 + .5 * R(), t = h / n * .8; for (let i = 0; i < n; i++) { const q = r * (1 - i * .115), w = r * .26, a = span * (1 - i * .09), sh = (i % 2 ? .06 : -.05), y = i * t; B.push(0, 0, -r * .6); B.lathe([[q, 0], [q, y + t * .55], [q + w * .13, y + t * .6, M.gold], [q + w * .13, y + t * .74, M.gold], [q - w, y + t * 1.25, i % 2 ? M.rose : M.pale2], [q - w, 0, M.stone]], 12, i % 2 ? M.goldLit : M.stone, { arc: [sh - a, sh + a] }); for (const e of [-1, 1]) { const an = sh + e * a, P = (g, y2) => [sin(an) * g, y2, cos(an) * g], A = P(q, 0), C = P(q - w, 0), D = P(q - w, y + t * 1.25), E = P(q, y + t * .6); e > 0 ? B.quad(A, C, D, E, M.bronze) : B.quad(C, A, E, D, M.bronze); } B.pop(); } },
    // drums hung side by side on a mast, with no ground under them. It is this building's own height that h gives
    floating(B, R, h) {
      const drum = (x, z, r, y0, y1) => { const P = [[r * .55, y0 - r * .3, M.dark], [r * .98, y0]], m = max(4, round((y1 - y0) / (h * .045))); for (let i = 0; i < m; i++) { const a = lerp(y0, y1, i / m), b = lerp(y0, y1, (i + 1) / m); P.push([r, a + (b - a) * .2], [r, b - (b - a) * .2], [r * .955, b, M.bronze]); } P.push([r * .8, y1 + r * .12, M.gold], [0, y1 + r * .12, M.gold]); B.push(x, 0, z); B.lathe([[0, y0 - r * .3], ...P], 18, M.goldLit); B.pop(); };
      drum(0, 0, h * .105, h * .12, h); drum(h * .24, h * .03, h * .10, h * .05, h * .52); drum(-h * .22, h * .02, h * .085, h * .2, h * .62); drum(h * .06, -h * .2, h * .08, h * .16, h * .74); drum(h * .09, h * .17, h * .06, h * .02, h * .4);
      B.lathe([[h * .022, -h * .04], [h * .03, h * .02], [h * .03, h * .3]], 6, M.bronze); for (const y of [.3, .46]) { B.box(0, 0, h * .5, h * .03, h * y, h * .022, M.bronze); B.box(h * .06, 0, h * .03, h * .4, h * y, h * .022, M.bronze); }
    },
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
  function tree(B, R, s) { B.tint(.7 + .7 * R()); const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .32 * (W.noise(p.getX(i) * 2.3 + s * 9, p.getZ(i) * 2.3 + p.getY(i) * 2 + 7) - .5) * 2; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } { const q = g.attributes.normal; for (let i = 0; i < p.count; i++) { const l = hypot(p.getX(i), p.getY(i), p.getZ(i)) || 1; q.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); } } B.geo(g, R() < .7 ? M.leaf : M.leaf2, new T.Matrix4().compose(V(0, s * .75, 0), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), R() * 6), V(s * .72, s * (.75 + .5 * R()), s * .72))); B.tint(1); }

  // ---- the terraces: walls with arcades, one above another, a stair up the middle
  const TIERS = [[562, 22], [436, 36], [334, 50], [246, 64]], FORE = 16;   // radius about the city's middle, height of its top; FORE: the plaza at the gate, level with the bridge
  const tierY = r => { let y = 9; for (const [R, h] of TIERS) if (r < R) y = h; return y; };
  // Where the city is green: lawns and trees between the quarters.
  const lawn = (x, z) => { const k = W.noise(x / 88 + 3.3, z / 88 + 9.1) * .72 + W.noise(x / 27 + 11, z / 27 + 5) * .28, t = min(1, max(0, (k - .47) / .1)); return abs(x) < 30 && z > 0 ? 0 : t * t * (3 - 2 * t); };
  function top(B, r0, r1, y) {
    const na = 132, nr = max(2, round((r1 - r0) / 22)), G = [.060, .074, .026], at = (i, j) => { const a = i / na * 2 * PI, r = lerp(r0, r1, j / nr), x = sin(a) * r, z = cos(a) * r, g = lawn(x, z); return [x, z, [M.pave[0].map((c, n) => lerp(c, G[n], g)), 0, lerp(.62, .95, g), -2]]; };
    for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; for (const o of [0, 1, 2, 0, 2, 3]) B.vert(q[o][0], y, q[o][1], 0, 1, 0, q[o][0], q[o][1], q[o][2]); }
  }
  function terraces(B) {
    TIERS.forEach(([r, y], i) => { const y0 = i ? TIERS[i - 1][1] : -6, k = [M.wall[0], 0, .8, 8 + i]; B.lathe([[r + 2, y0], [r, y - 1.6], [r + 1.6, y - 1.5, M.gold], [r + 1.6, y + .9, M.gold], [r + .6, y + .9, M.gold], [r + .6, y, M.pave]], 160, k); top(B, i < 3 ? TIERS[i + 1][0] - 4 : 0, r + .6, y); });
    B.push(0, 0, W.CITY[1] * -1 - 57); B.lathe([[66, -8], [64, FORE - 1.4], [65.5, FORE - 1.3, M.gold], [65.5, FORE - .02, M.gold], [0, FORE - .02, M.pave]], 90, M.wall); B.pop();
    for (let i = 0; i < 4; i++) { const [r, y] = TIERS[i], y0 = i ? TIERS[i - 1][1] : FORE, n = round((y - y0) / .7), z1 = r - 1, run = (y - y0) * 2.1; for (let k = 0; k < n; k++) B.quad([-19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - (k + 0) / n)], [19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - k / n)], [19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - (k + 1) / n)], [-19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - (k + 1) / n)], M.pave), B.quad([-19, y0 + k / n * (y - y0), z1 + run * (1 - k / n)], [19, y0 + k / n * (y - y0), z1 + run * (1 - k / n)], [19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - k / n)], [-19, y0 + (k + 1) / n * (y - y0), z1 + run * (1 - k / n)], M.pave); for (const s of [-1, 1]) { B.box(s * 21, z1 + run / 2, 4, run + 6, y0 - 8, y - y0 + 9.4, M.stone); B.push(s * 21, y + 1.4, z1 + run + 1); B.lathe([[1.5, 0], [1.3, 5], [2.1, 5.4, M.gold], [2.1, 6, M.gold], [0, 9, M.pale]], 8, M.gold); B.pop(); } }
  }
  // Everything that fills them, and what stands on the shore to both sides. o: { seed, count, tone, keep }. tone: a colour over all of it, [r, g, b], and with a fourth number how dull its stone is at least;
  // keep: places left free, [[x, z, radius], ...] from its middle; tree(B, R, height): what to do where a tree stands, in place of the plain ones. It returns what it built: [x, z, radius, y, height, kind].
  // Tall towers stand together in quarters of different heights; between them it is low and green, so the skyline has peaks and gaps.
  const QUARTERS = [[-.52, 470, 175, 62], [.62, 430, 150, 58], [-1.02, 400, 125, 60], [1.12, 455, 185, 66], [-.24, 330, 70, 46], [.30, 372, 84, 50], [-1.5, 440, 140, 70], [1.7, 420, 120, 70], [.02, 505, 46, 60]];   // angle, distance, height, how wide
  function city(B, o = {}) {
    const R = rng(o.seed || 616), n = (o.count ?? 430) * (W.lite() ? .6 : 1), taken = (o.keep || []).map(q => [...q]), at = QUARTERS.map(([a, r, h, w]) => [sin(a) * r, cos(a) * r, h, w]); if (o.tone) B.wash(o.tone); terraces(B);
    const free = (x, z, r) => { for (const q of taken) if (hypot(q[0] - x, q[1] - z) < (q[2] + r) * .92) return false; return true; };
    const room = (r, s) => { for (const [e] of TIERS) if (abs(r - e) < s + 4) return false; return true; };
    const FOOT = { spire: .22, dome: .55, steps: .5, shell: .22, hall: .9, blades: .24, block: 1.05, terrace: 1.25 }, put = (kind, x, z, y, h, a, foot) => { taken.push([x, z, foot, y, h, kind]); B.push(x, y, z, a); B.tint(.72 + .5 * R()); KINDS[kind](B, R, h); B.tint(1); B.pop(); };
    // a few that everybody would know the city by
    for (const [kind, a, r, h] of [['dome', -.80, 498, 74], ['terrace', .86, 500, 34], ['terrace', -.36, 488, 26], ['dome', .47, 494, 48], ['shell', -.66, 505, 150], ['blades', .74, 500, 128], ['terrace', -1.22, 500, 32], ['dome', 1.3, 500, 66]]) put(kind, sin(a) * r, cos(a) * r, tierY(r), h, a, h * FOOT[kind] + 2);
    for (let tries = 0, done = 0; tries < n * 16 && done < n; tries++) {
      const r = 130 + 440 * Math.pow(R(), .62), a = (R() - .5) * 2 * PI * (tries % 7 ? .62 : 1), x = sin(a) * r, z = cos(a) * r; if (abs(x) < 30 && z > 0) continue; if (hypot(x / 262, z / 168) < 1) continue;
      let k = 0, H = 0; for (const [qx, qz, qh, qw] of at) { const e = Math.exp(-((x - qx) ** 2 + (z - qz) ** 2) / (qw * qw)); if (e > k) { k = e; H = qh; } } const big = k * (.55 + .75 * R()) > .42; if (!big && lawn(x, z) > .35 && R() < .85) continue;
      const h = big ? H * (.38 + .62 * R() * R() + .25 * k) : 10 + 20 * R() * R() + 14 * k, kind = big ? ['spire', 'spire', 'shell', 'blades', 'spire', 'steps', 'spire'][R() * 7 | 0] : ['block', 'dome', 'terrace', 'hall', 'block', 'steps', 'dome', 'terrace'][R() * 8 | 0], foot = h * FOOT[kind] + 2;
      if (r + foot > 556 || !room(r, foot * .75) || !free(x, z, foot)) continue; done++; put(kind, x, z, tierY(r), h, a + (R() - .5) * .3, foot);
    }
    // along the shore to both sides, on the low ground at the mountains' feet
    for (let tries = 0, done = 0, m = W.lite() ? 26 : 64; tries < 4000 && done < m; tries++) {
      const a = (R() < .5 ? -1 : 1) * (.5 + 1.0 * R()), r = 612 + 330 * R(), x = sin(a) * r, z = cos(a) * r, L = (u, v) => W.land(W.CITY[0] + x + u, W.CITY[1] + z + v), y = L(0, 0); if (y < 4 || y > 75) continue; const big = R() < .4, h = big ? 50 + 80 * R() * R() : 14 + 16 * R(), kind = big ? ['spire', 'shell', 'spire', 'blades'][R() * 4 | 0] : ['dome', 'terrace', 'block', 'steps', 'hall'][R() * 5 | 0], foot = h * FOOT[kind] + 2, low = min(L(foot, 0), L(-foot, 0), L(0, foot), L(0, -foot)); if (y - low > 9 || low < 1 || !free(x, z, foot * 1.15)) continue; done++;
      B.push(x, 0, z); B.lathe([[foot * 1.02, low - 4], [foot, y + 1], [foot * .97, y + 1.6, M.gold], [0, y + 1.6, M.pave]], 14, M.stone); B.pop(); put(kind, x, z, y + 1.6, h, a, foot);
    }
    for (let i = 0, k = 0; i < 6000 && k < (W.lite() ? 220 : 560); i++) { const r = 150 + 410 * sqrt(R()), a = (R() - .5) * 2 * PI * .66, x = sin(a) * r, z = cos(a) * r, s = 3.4 + 5.5 * R() * R() + 2 * R(); if (abs(x) < 27 && z > 0 || hypot(x / 250, z / 160) < 1 || lawn(x, z) < .3 && R() < .85 || !room(r, s) || !free(x, z, s * .5)) continue; k++; B.push(x, tierY(r), z); o.tree ? o.tree(B, R, s) : tree(B, R, s); B.pop(); }
    if (o.tone) B.wash(null); return taken;
  }
  // One building by itself, for a prop. o: { height, seed }
  const single = (B, kind, o = {}) => { if (kind === 'tree') return tree(B, rng(o.seed || 5), o.height || 7); KINDS[kind](B, rng(o.seed || 5), o.height || 40); };

  // ---- the gate at the head of the bridge: two golden walls that sweep out over the water to the shore on both sides, and rise toward the bridge
  // to a pair of prows, as a ship's bow does. y = 0 is the deck. o: { height: of the prows above the deck, width: half the gap between them, reach, down }
  function gate(B, o = {}) {
    const h = o.height ?? 40, w = o.width ?? 10.4, reach = (o.reach ?? 264) / 264, down = o.down ?? 22, n = 34, cur = new T.CatmullRomCurve3([[0, 17], [27, 5], [66, -6], [118, -15], [174, -33], [226, -73], [253, -114]].map(([x, z]) => V(x * reach, 0, z)));
    // the wall seen end on: [out toward the sea, part of the height]
    const SEC = [[4.6, 0], [3.9, .2], [2.7, .55], [2.5, .86], [3.3, .93], [3.3, 1], [-1.9, 1], [-1.9, .93], [-1.2, .86], [-2.6, 0]], K_ = [M.hull2, M.hull, M.hull, M.pale, M.pale, M.gold, M.pale, M.hull, M.hull2, M.dark];
    for (const s of [-1, 1]) { B.push(s * w, 0, 0); let last = null, lastU = 0;
      for (let i = 0; i <= n; i++) { const t = i / n, p = cur.getPoint(t), d = cur.getTangent(t), top_ = -down + 12 + (h * .74 + down - 12) * (1 - t) ** 2.1, thick = 1 + .5 * (1 - t) ** 3, ring = SEC.map(([e, y]) => [s * (p.x + -d.z * e * thick), -down + (top_ + down) * y, p.z + d.x * e * thick]), U = t * 290;
        if (last) for (let j = 0; j < SEC.length; j++) { const l = (j + 1) % SEC.length, A = [last[j], ring[j], ring[l], last[l]], y = q => q[1]; const uv = [[lastU, y(A[0])], [U, y(A[1])], [U, y(A[2])], [lastU, y(A[3])]]; s > 0 ? B.quad(A[0], A[1], A[2], A[3], K_[j], uv) : B.quad(A[3], A[2], A[1], A[0], K_[j], [uv[3], uv[2], uv[1], uv[0]]); }
        else { const c = ring; for (const [a, b, e, f] of [[0, 1, 8, 9], [1, 2, 7, 8], [2, 3, 6, 7], [3, 4, 5, 6]]) s < 0 ? B.quad(c[a], c[f], c[e], c[b], M.gold) : B.quad(c[a], c[b], c[e], c[f], M.gold); }
        if (i && i < n && i % 2) { const e = 3.4 * thick, a = atan2(d.x * s, d.z) , y0 = -down, H = (top_ + down) * .9; B.push(s * (p.x - d.z * e), y0, p.z + d.x * e, a); B.box(0, 0, 1.5, 1.6, 0, H, M.bronze, .62); B.pop(); B.push(s * (p.x - d.z * 1), top_, p.z + d.x * 1, a); B.box(0, 0, .8, .8, 0, 1.3, M.lamp, .7); B.pop(); }
        last = ring; lastU = U; }
      // the prow: a tall stem that leans out over the sea, in plates
      const R_ = []; for (let i = 0; i <= 12; i++) { const t = i / 12, y = lerp(-down, h, t), z = 17 + 5 * sin(t * PI * .55) + 7 * t ** 3, x = s * (1.4 + 2.2 * t * t), a = 3.5 * (1 - t) ** .7 + .12, b = 6.6 * (1 - t) ** .62 + .2; R_.push([[-a, -b], [-a * .4, b], [a * .4, b], [a, -b]].map(([u, v]) => [x + u, y, z + v])); } B.skin(R_, j => j % 3 ? M.hull : M.gold);
      for (const y of [-2, 8]) B.box(s * 1.6, 26 - (y < 0 ? 2 : 0), 1.6, .8, y, 1.4, M.lamp); B.pop(); }
  }

  // ---- a pair of claws the bridge runs between: they stand in the sea, rise past the deck on both sides and bend in over it, in plates laid one
  // over another. A beam under the deck joins them. y = 0 is the deck. o: { width: of the deck, down, height }
  function pylon(B, o = {}) {
    const in_ = (o.width ?? 14) / 2 + 1.9, down = o.down ?? 26, up = o.height ?? 34;
    const claw = (s, x0, z0, big, tall, turn, k) => { B.push(s * x0, 0, z0, s * turn); const N = 10, rings = []; for (let i = 0; i <= N; i++) for (const lap of i && i < N && i % 2 === 0 ? [1.07, .97] : [1]) { const t = i / N, y = lerp(-down, tall, t), wx = (14 * sqrt(max(0, 1 - t * t)) + .5) * big * lap, dz = (6.2 * (1 - t) ** .62 + .25) * big * lap, xi = -1.6 * t ** 3; rings.push([[xi, -dz * .5], [xi, dz * .5], [xi + wx * .5, dz], [xi + wx, dz * .16], [xi + wx, -dz * .16], [xi + wx * .5, -dz]].map(([u, v]) => [s * u, y, v])); }
      B.skin(s > 0 ? rings : rings.map(r => r.slice().reverse()), j => k[(j / 3 | 0) % k.length]); B.pop(); };
    for (const s of [-1, 1]) { claw(s, in_, 0, 1, up, 0, [M.hull, M.hull2, M.hull, M.iron]); claw(s, in_ + 4.5, 8.4, .62, up * .52, -.35, [M.hull2, M.hull]); claw(s, in_ + 4.5, -8.4, .62, up * .46, .35, [M.hull2, M.hull]);
      for (const z of [-1.7, 1.7]) B.box(s * (in_ - .1), z, .5, .7, 1.2, 1.1, M.lamp); B.push(s * (in_ + .3), 1.2, 0); B.geo(new T.TorusGeometry(3.4, .5, 5, 20), M.pale, new T.Matrix4().makeRotationY(PI / 2)); B.pop(); }
    B.box(0, 0, in_ * 2 + 3, 3.4, -5.4, 1.7, M.gold); B.box(0, 0, in_ * 2, 1.4, -7.6, 2.2, M.bronze, 1.1);
  }

  // ------------------------------------------------------------------ the Observatory: a smooth dome of bronze plates on a low flared skirt with a row of round
  // lobes under its rim, a solid spire on top. Its door faces the bridge (-z) and its round opening space (+z); that reaches the floor, so a figure can
  // stand in it. Inside: walls of great spoked wheels, dark ring steps to both sides, and in the middle the lit drum with the stand the sword goes in.
  // y = 0 is its floor, level with the deck. Everything hangs from one group.
  const DOOR = { w: 5.6, h: 6.2 }, EYE = { y: 5.4, r: 7.2 }, RD = 26, CY = 7, AISLE = .40, DAIS = { r: 3.1, y: 1.25 }, STEPS = { n: 6, r: 11, w: 2.1, h: .30 };
  const CUT = `if ( asO.z < 0. && abs( asO.x ) < ${DOOR.w.toFixed(2)} && asO.y < ${DOOR.h.toFixed(2)} + sqrt( max( 0., ${(DOOR.w ** 2).toFixed(2)} - asO.x * asO.x ) ) ) discard; if ( asO.z > 0. && length( asO.xy - vec2( 0., ${EYE.y.toFixed(2)} ) ) < ${EYE.r.toFixed(2)} ) discard;`;
  // The wheels on the inner wall: [angle, how far up in radians, radius in metres]. They leave the door (at PI) and the opening (at 0) free.
  const WHEELS = (() => { const o = []; for (const s of [1, -1]) o.push([s * .66, .20, 5.6], [s * 1.15, .13, 4.9], [s * 1.63, .24, 6.4], [s * 2.13, .13, 5.0], [s * 2.60, .27, 5.2], [s * .88, .60, 5.2], [s * 1.36, .63, 4.2], [s * 1.88, .63, 5.0], [s * 2.42, .70, 5.0], [s * .40, .62, 3.6], [s * .64, .98, 4.3], [s * 1.40, 1.0, 4.6], [s * 2.15, 1.04, 4.4], [s * 2.88, .78, 3.7]); return o; })();
  const wheelAt = ([a, e, r], R = RD - 1.1) => ({ c: V(sin(a) * cos(e) * R, CY + R * 1.02 * sin(e), cos(a) * cos(e) * R), n: V(-sin(a) * cos(e), -sin(e), -cos(a) * cos(e)), r });
  // chased metal in low relief: spokes, rings and curling leaves in the wheels, fine leaves between them
  const RELIEF = () => `{ vec4 wh[ ${WHEELS.length} ]; ${WHEELS.map((w, i) => { const { c, r } = wheelAt(w); return `wh[${i}] = vec4( ${[c.x, c.y, c.z, r].map(v => v.toFixed(2)).join()} );`; }).join(' ')}
    float best = 9., rr = 0.; vec3 ctr = vec3( 0. ); for ( int i = 0; i < ${WHEELS.length}; i ++ ) { float q = length( asO - wh[i].xyz ) / wh[i].w; if ( q < best ) { best = q; ctr = wh[i].xyz; rr = wh[i].w; } }
    vec3 dn = normalize( ctr - vec3( 0., ${CY.toFixed(1)}, 0. ) ), e1 = normalize( cross( vec3( 0., 1., 0. ), dn ) ), e2 = cross( dn, e1 ), pd = asO - ctr; float th = atan( dot( pd, e1 ), dot( pd, e2 ) ), r = best * rr, px = length( fwidth( asO ) );
    float leaf = cxF( vec3( asO * 2.6 ) + 2. * cxN( asO * .8 ), 3 ), curl = smoothstep( .09, .0, abs( leaf - .5 ) ); float g = .34 + .20 * curl;
    if ( best < 1. ) { float n = floor( rr * 2.4 ), scroll = smoothstep( .34, .04, abs( sin( r * 4.2 + 1.9 * sin( th * n ) + leaf * 2. ) ) ), wave = smoothstep( .3, .05, abs( sin( th * n + 1.7 * sin( r * 3.1 ) ) ) ); g = .24 + .34 * max( scroll, .8 * wave ) * smoothstep( .16, .24, best ); g = mix( g, .2, smoothstep( .90, .97, best ) ); }
    float fd = 1. / ( 1. + px * px * 30. ); g = mix( .42, g, fd ); diffuseColor.rgb *= .10 + 1.0 * g * g; roughnessFactor = mix( .62, .30, g ); normal = normalize( normal + clamp( vec3( dFdx( g ), dFdy( g ), 0. ) / max( px, .02 ) * .03, -.25, .25 ) * fd ); }`;
  function observatory(o = {}) {
    const G = new T.Group(); G.name = 'Observatory'; const B = kit(), A = kit(), I = kit(), F = kit(), low = W.lite();
    const two = f => { for (const s of [0, PI]) f([s + AISLE, s + PI - AISLE]); };   // everything round the dome but the two ways through it, at the door and at the opening
    // the bowl it stands on, its deck, and the skirt: a sloping roof of plates with ribs, cut where the ways go through
    B.lathe([[17, -32], [33, -17], [39.5, -9, M.hull2], [41, -8.4, M.pale], [41, -3.2, M.iron], [44.6, -2.4, M.gold], [45.2, -1.2, M.gold], [44, -.3, M.gold], [42.6, 0, M.gold], [RD, 0, M.pave]], low ? 64 : 96, M.copper);
    two(arc => { B.lathe([[44.4, -.3], [43.4, 1.0, M.pale], [40.5, 1.5, M.bronze], [31.0, 5.0, M.bronze], [30.4, 6.0, M.pale], [27.8, 6.6, M.bronze], [27.2, 7.9, M.gold], [RD, 8.1, M.gold]], low ? 26 : 40, M.gold, { arc });
      for (const a of arc) { const out = a === arc[0] ? -1 : 1, P = (r, y) => [sin(a) * r, y, cos(a) * r], L = [[RD, 8.1], [27.2, 7.9], [30.4, 6.0], [31, 5], [40.5, 1.5], [43.4, 1.0], [44.4, 0]]; for (let i = 0; i + 1 < L.length; i++) { const p = P(L[i][0], 0), q = P(L[i + 1][0], 0), u = P(...L[i + 1]), v = P(...L[i]); out < 0 ? B.quad(p, q, u, v, M.bronze) : B.quad(q, p, v, u, M.bronze); } B.push(0, 0, 0, a); B.blade([[RD, 0], [44.8, 0], [44.4, 1.6], [40.8, 2.4], [31.6, 6.6], [27.6, 9.0], [RD, 9.0]], 1.0, M.gold, M.pale); B.pop(); }
      for (let i = 1; i < 15; i++) { const a = lerp(arc[0], arc[1], i / 15); B.push(0, 0, 0, a); B.blade([[40.4, 1.5], [40.2, 2.15], [31.4, 5.6], [31.2, 5.0]], i % 3 ? .5 : 1.3, i % 3 ? M.rose : M.gold, M.pale); B.pop(); } });
    // round lobes under the rim, each with a light behind it
    for (let i = 0, n = 26; i < n; i++) { const a = (i + .5) / n * 2 * PI; B.push(sin(a) * 40.6, -5.8, cos(a) * 40.6, a); B.geo(new T.TorusGeometry(2.0, .62, 5, 14), M.gold, new T.Matrix4().makeTranslation(0, 0, .8)); B.geo(new T.CircleGeometry(1.6, 12), i % 2 ? M.bronze : M.lamp, new T.Matrix4().makeTranslation(0, 0, .75)); B.pop(); }
    for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * 2 * PI; B.push(0, 0, 0, a); B.blade([[33, -17.4], [39.4, -9.2], [39.4, -11.6], [34, -19]], 1.6, M.gold); B.pop(); }
    // drum and dome, cut for the door and the opening: plain plates, a few broad bands
    { const P = [[RD, 0], [RD, CY]]; for (let i = 1; i <= 26; i++) { const e = i / 26 * 1.36, band = i === 13 ? .32 : 0; P.push([(RD + band) * cos(e), CY + (RD + band) * 1.02 * sin(e), i === 13 || i === 14 ? M.gold : undefined]); } A.lathe(P.map(q => q[2] ? q : q.slice(0, 2)), low ? 72 : 112, [[.40, .235, .13], .95, .27, 0]); }
    // inside: the same, facing in
    { const P = []; for (let i = 26; i >= 0; i--) { const e = i / 26 * 1.5; P.push([(RD - 1.1) * cos(e), CY + (RD - 1.1) * 1.02 * sin(e)]); } P.push([RD - 1.1, 0]); I.lathe(P, low ? 72 : 110, [[.50, .29, .12], .9, .40, 0]); }
    // a housing round the door and round the opening, with rings one inside another as in a lens
    { const P = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * PI; P.push([-cos(a) * (DOOR.w + .5), DOOR.h + sin(a) * (DOOR.w + .5)]); } P.unshift([-(DOOR.w + .5), 0]); P.push([DOOR.w + .5, 0]); for (const [z, r, k] of [[-RD - 3.2, 1, M.pale], [-RD - .4, 1.1, M.gold], [-RD + 1.6, .8, M.gold]]) B.tube(P.map(q => [q[0], q[1], z]), r, 5, k); for (let i = 0; i + 1 < P.length; i++) { const z0 = -RD - 3.4, z1 = -RD + 3.2, a = P[i], b = P[i + 1]; B.quad([a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], M.goldLit); B.quad([a[0] * 1.09, a[1] * 1.05, z0], [b[0] * 1.09, b[1] * 1.05, z0], [b[0] * 1.09, b[1] * 1.05, z1], [a[0] * 1.09, a[1] * 1.05, z1], M.rose); } }
    { const cut = (r, y0 = 0) => { const lo = Math.asin(max(-1, min(1, (y0 - EYE.y) / r))); return [lo, PI - lo]; }, ringUp = (r, tr, z, k, sq = 1) => { const [a0, a1] = cut(r), g = new T.TorusGeometry(r, tr, 6, low ? 30 : 48, a1 - a0); g.rotateZ(a0); B.geo(g, k, new T.Matrix4().makeTranslation(0, EYE.y, z).multiply(new T.Matrix4().makeScale(1, 1, sq))); };
      const zi = RD - 3.4, zo = RD + 3.0, sleeve = (r0, z0, r1, z1, k, inward) => { const n = 36, [a0, a1] = cut(max(r0, r1)); for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), p = (r, t, z) => [cos(t) * r, max(0, EYE.y + sin(t) * r), z]; inward ? B.quad(p(r0, a, z0), p(r0, b, z0), p(r1, b, z1), p(r1, a, z1), k) : B.quad(p(r0, b, z0), p(r0, a, z0), p(r1, a, z1), p(r1, b, z1), k); } };
      sleeve(EYE.r + .1, zi, EYE.r + .1, zo, M.iron, true); sleeve(EYE.r + .1, zo, EYE.r + 2.6, zo - .5, M.gold, false); sleeve(EYE.r + 2.6, zo - .5, EYE.r + 3.4, RD - 4, M.bronze, false); sleeve(EYE.r + 2.2, zi, EYE.r + .1, zi, M.iron, false);
      for (const [r, tr, z, k] of [[EYE.r + .15, .42, zo, M.pale], [EYE.r + 1.3, .34, zo - .1, M.gold], [EYE.r + 2.6, .5, zo - .5, M.pale], [EYE.r + .1, .22, RD + 1.2, M.lamp], [EYE.r + .1, .3, RD - .6, M.gold], [EYE.r + .1, .22, RD - 2.0, M.lamp], [EYE.r + .4, .5, zi, M.pale], [EYE.r + 2.1, .4, zi, M.gold]]) ringUp(r, tr, z, k);
      const [t0, t1] = cut(EYE.r + 1.9); for (let i = 0; i < 30; i++) { const a = lerp(t0, t1, (i + .5) / 30); B.geo(new T.BoxGeometry(.5, .9, 1), i % 3 ? M.copper : M.pale, new T.Matrix4().makeTranslation(cos(a) * (EYE.r + 1.95), EYE.y + sin(a) * (EYE.r + 1.95), zo - .1).multiply(new T.Matrix4().makeRotationZ(a - PI / 2))); } }
    // collar and spire: solid, fluted, narrowing to a blunt point; options.lean tips it toward space, as it does when the way is opened
    B.push(0, CY + RD * .985, 0); B.lathe([[9.6, -2.2], [9.4, -.5], [8.2, .2, M.pale], [7.4, 1.2]], 40, M.gold); B.m.multiply(new T.Matrix4().makeRotationX(o.lean || 0)); { const h = o.mast ?? 46, n = 12, P = [[6.6, 0], [6.2, h * .05, M.pale], [5.7, h * .07, M.rose], [4.4, h * .34, M.bronze], [4.55, h * .345, M.gold], [4.45, h * .37, M.gold], [3.2, h * .66, M.bronze], [3.3, h * .665, M.gold], [3.2, h * .685, M.gold], [2.0, h * .95, M.bronze], [2.2, h * .955, M.pale], [1.5, h, M.pale], [0, h + .8, M.pale]]; B.lathe(P, n, M.gold, { flat: true }); for (let i = 0; i < n; i += 2) { B.push(0, 0, 0, (i + .5) / n * 2 * PI); B.blade([[5.4, .5], [7.6, .5], [2.35, h * .93], [1.8, h * .93]], .42, M.gold, M.pale); B.pop(); } } B.pop();

    // ---- inside. The floor: a pale disc, a dark polished ring round it with thin bright lines, and steps up to the wall on both sides
    const pale = [[.30, .285, .215], .15, .52, 0], black = [[.022, .020, .019], .35, .22, 0], line = [[.80, .50, .21], .4, .4, 0], glow = [[2.4, 1.75, 1.2], 0, .5, 0], N = low ? 56 : 84;
    F.lathe([[RD - 1.0, .02], [STEPS.r, .02, black], [STEPS.r - .12, .03, line], [9.4, .03, black], [9.2, .04, line], [6.4, .04, pale], [6.2, .05, M.pale], [0, .05, pale]], N, black);
    two(arc => { for (let i = 0; i < STEPS.n; i++) { const r = STEPS.r + i * STEPS.w, y = i * STEPS.h, y1 = y + STEPS.h, r1 = i < STEPS.n - 1 ? r + STEPS.w : RD - 1.05; F.lathe([[r1, y1], [r + .13, y1, black], [r, y1 - .04, line], [r, y, black]], low ? 24 : 34, black, { arc });
        for (const a of arc) { const out = a === arc[0] ? -1 : 1, P = (q, h) => [sin(a) * q, h, cos(a) * q]; out < 0 ? F.quad(P(r, y), P(RD - 1.05, y), P(RD - 1.05, y1), P(r, y1), black) : F.quad(P(RD - 1.05, y), P(r, y), P(r, y1), P(RD - 1.05, y1), black); } }
      for (let i = 0; i < 9; i++) { const a = lerp(arc[0], arc[1], (i + .5) / 9); F.push(sin(a) * (STEPS.r + .02), .17, cos(a) * (STEPS.r + .02), a + PI); F.box(0, .03, .5, .06, -.05, .1, glow); F.pop(); } });
    // the drum: louvred, lit from inside, a thin plate on top; and the stand on it
    { const { r, y } = DAIS, n = 5; F.lathe([[r + .95, .05], [r + .95, .1, M.gold], [r + .8, .1, M.gold], [r + .28, y - .12, [[3.4, 2.75, 1.95], 0, .5, 0]]], 40, M.gold); for (let i = 0; i < n; i++) { const t = (i + .5) / n, q = lerp(r + .86, r + .34, t), h = lerp(.12, y - .14, t); F.lathe([[q - .04, h - .02], [q + .16, h], [q + .16, h + .035], [q - .04, h + .05]], 40, M.pale); } for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; F.push(0, 0, 0, a); F.blade([[r + .76, .1], [r + .98, .1], [r + .42, y - .1], [r + .26, y - .1]], .16, M.gold, M.pale); F.pop(); }
      F.lathe([[r + .3, y - .13], [r + .5, y - .1], [r + .5, y - .02], [r + .42, y], [1.25, y, pale], [1.2, y + .02, M.pale], [.62, y + .10, M.pale], [.30, y + .34, M.gold], [.20, y + .62, M.pale], [.26, y + .66, M.gold], [.26, y + .74, M.gold], [.17, y + .78, M.pale], [.17, y + .98, M.gold], [.23, y + 1.0, M.pale], [.23, y + 1.06, M.pale], [.08, y + 1.07, M.gold], [.08, y + .9, M.dark], [0, y + .9, M.dark]], 40, M.gold); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; F.push(0, y, 0, a); F.blade([[.2, .0], [1.12, .0], [.66, .15], [.34, .38], [.22, .62]], .035, M.gold); F.pop(); } }
    // the wheels stand out from the wall: a rim, a boss, and a stud at the end of every third spoke
    for (const w of WHEELS) { const { c, n, r } = wheelAt(w), q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), n), m = new T.Matrix4().compose(c, q, V(1, 1, 1)), up = d => m.clone().multiply(new T.Matrix4().makeTranslation(0, 0, d)), sag = d => d * d / (2 * (RD - 1.1)) + .06;   // the wall curves toward the middle, so what lies further out stands further in
      F.geo(new T.TorusGeometry(r * .955, .20, 5, low ? 22 : 34), M.hull, up(sag(r * .955))); F.geo(new T.TorusGeometry(r * .55, .09, 4, low ? 16 : 26), M.hull, up(sag(r * .55))); F.geo(new T.SphereGeometry(r * .085, 10, 6), M.pale, up(.1)); F.geo(new T.TorusGeometry(r * .16, .10, 4, 14), M.gold, up(.12));
      const k = r > 4.6 ? 22 : 18; for (let i = 0; i < k; i++) { const a = i / k * 2 * PI, x = cos(a), y = sin(a), z = d => sag(d) + .13, A_ = [x * r * .2, y * r * .2, z(r * .2)], C_ = [x * r * .93, y * r * .93, z(r * .93)], o = r * .013, P = (p, e) => V(p[0] - y * o * e, p[1] + x * o * e, p[2] + .05).applyMatrix4(m).toArray(); F.quad(P(A_, -1), P(C_, -1), P(C_, 1), P(A_, 1), M.gold); if (i % 3 === 1) F.geo(new T.OctahedronGeometry(.17), M.pale, m.clone().multiply(new T.Matrix4().makeTranslation(x * r * .80, y * r * .80, z(r * .8) + .1))); } }
    // broad bands over the top, and a ring round the crown
    for (const a of [AISLE, PI - AISLE, PI + AISLE, -AISLE]) { const L = [[], []]; for (let i = 0; i <= 16; i++) { const e = i / 16 * 1.42; for (const [k, r] of [[0, RD - 1.2], [1, RD - 2.1]]) L[k].push([r * cos(e), CY + r * 1.02 * sin(e)]); } F.push(0, 0, 0, a); F.blade([[RD - 1.2, .05], ...L[0], ...L[1].reverse(), [RD - 2.1, .05]], .7, M.bronze, M.pale); F.pop(); }
    F.geo(new T.TorusGeometry(4.6, .5, 6, 40), M.pale, new T.Matrix4().makeTranslation(0, CY + (RD - 1.8) * 1.0, 0).multiply(new T.Matrix4().makeRotationX(PI / 2)));
    const dim = { envMapIntensity: .10 }, add = (k, name, mat) => { const m = mesh(k, name, mat); G.add(m); return m; };
    add(B, 'Observatory frame'); add(A, 'Observatory dome', material('observatory dome', CUT, { plain: 'smooth', std: { side: T.DoubleSide } })); add(I, 'Observatory inside', material('observatory inside', CUT + RELIEF(), { plain: true, std: { ...dim, side: T.DoubleSide } })).castShadow = false; add(F, 'Observatory floor', material('observatory floor', '', { fresh: true, std: { envMapIntensity: .16 } })).castShadow = false;
    for (const [x, y, z, i, c] of [[0, 4.6, 0, .60, '#ffd096'], [0, 15, 3, .50, '#ffb468']]) { const l = K.lamp('lamp', c, i * (o.light ?? 1), 62, 1.2); l.position.set(x, y, z); G.add(l); }
    return G;
  }
  // How high its floor is above the deck, x and z from its middle.
  const obsFloor = (x, z) => { const r = hypot(x, z), a = abs(atan2(x, z)); return r < DAIS.r + .4 ? DAIS.y : r > STEPS.r && r < RD - 1 && a > AISLE && a < PI - AISLE ? min(STEPS.n, Math.floor((r - STEPS.r) / STEPS.w) + 1) * STEPS.h : .05; };

  return { M, kit, mesh, material, palace, city, single, kinds: Object.keys(KINDS), gate, pylon, observatory, obsFloor, tierY, TIERS, FORE, tree, pipe };
})();
