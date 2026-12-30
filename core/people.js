// 616 | People with one closed, skinned surface: bodies, heads, hair and clothes made from parts that any figure can share.
//   PEOPLE.figure(S, spec, x, z, o) -> THREE.Group with .rig     spec: a name in PEOPLE.CAST or an object like one; S: { add(object) }
//     o: { ry, y, scale, pose, hands: 'relaxed' | 'fist' | 'grip' | 'flat', expression, lod: 0 | 1 | 2 (fixed; by distance when left out) }
//   PEOPLE.pose(fig, name, t)        a pose of PEOPLE.POSES at t seconds       PEOPLE.express(fig, { smile: .6, blink: 1 })
//   PEOPLE.stats(fig)                triangles, vertices and draws by level    PEOPLE.release() frees every shared geometry and material
// The rig is the one CH.figure gives (trunk, head, arms[i].reach, hands, legs, knees, feet; the first of a pair on -x; the same arm
// lengths), so pose code for those figures drives these. Feet at y = 0, facing +z, metres.
// To add a person: an entry in CAST (or pass such an object). build: a name in BUILDS or its numbers; face: numbers of FACE, 1 is average;
//   hair: [a name in HAIR, colour]; wear: [[a name in WEAR, colour], ...] from the inside out; shoe: colour, or null for bare feet.
//   A variant is a copy with some fields changed: { ...PEOPLE.CAST.odell, wear: [...] }. Bodies, heads and clothes that agree are shared.
// To add a part: a build is a row of BUILDS, a hairstyle of HAIR, a garment of WEAR, an expression of EXPRESSIONS. Look at it in
//   dev/people.html, and run  node --test tools/ci/people.test.mjs
// Making a person takes one to three seconds of the main thread at all three levels (lod: 2 alone about .2), so no event uses this yet.
// A body is a distance field made of muscles and bones; the surface is found once per spec and level, then shared.
window.PEOPLE = (() => {
  const T = THREE, pi = Math.PI, sides = [-1, 1];
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, gauss = (d, w) => Math.exp(-(d * d) / (w * w));
  const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / (4 * k) : Math.min(a, b); }, smax = (a, b, k) => -smin(-a, -b, k);

  // ------------------------------------------------------------ parts of a field
  // A tapering limb from a to b.
  const rod = (a, b, r0, r1 = r0) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], q = 1 / (dx * dx + dy * dy + dz * dz || 1); return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * dx + py * dy + pz * dz) * q); return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - r0 - (r1 - r0) * t; }; };
  // An ellipsoid, turned about z by `tilt` (muscles lie across the bones).
  const egg = (c, r, tilt = 0) => { const s = Math.sin(tilt), k = Math.cos(tilt), low = Math.min(...r); return (x, y, z) => { const u = x - c[0], v = y - c[1], X = u * k + v * s, Y = v * k - u * s, Z = z - c[2], a = Math.hypot(X / r[0], Y / r[1], Z / r[2]), b = Math.hypot(X / r[0] ** 2, Y / r[1] ** 2, Z / r[2] ** 2); return b < 1e-6 ? -low : a * (a - 1) / b; }; };

  // ------------------------------------------------------------ builds
  // muscle and fat 0..1; widths in metres at half; limb is the thickness of arms and legs.
  const BUILDS = {
    athletic: { shoulder: .192, chest: .152, waist: .122, hip: .142, muscle: .55, fat: .1, limb: 1, neck: .052, bust: 0 },
    muscular: { shoulder: .212, chest: .172, waist: .132, hip: .148, muscle: 1, fat: .08, limb: 1.16, neck: .06, bust: 0 },
    slender: { shoulder: .172, chest: .134, waist: .106, hip: .13, muscle: .22, fat: .05, limb: .86, neck: .05, bust: 0 },
    curved: { shoulder: .166, chest: .13, waist: .102, hip: .152, muscle: .3, fat: .14, limb: .9, neck: .047, bust: .042 },
    heavy: { shoulder: .2, chest: .172, waist: .176, hip: .17, muscle: .3, fat: .8, limb: 1.14, neck: .068, bust: 0 },
    oversized: { shoulder: .262, chest: .222, waist: .182, hip: .178, muscle: 1.5, fat: .12, limb: 1.58, neck: .078, bust: 0 }
  };
  const HIP = .94, UP = .32, FORE = .302;
  // The joints at rest, in the figure's frame: arms a little out from the body so the armpits have room to deform.
  function joints(B) {
    const sx = B.shoulder * .93, out = B.limb > 1.3 ? .62 : .5, J = { arms: [], legs: [], reach: .062 * B.limb + .034 };
    for (const s of sides) {
      const a = [s * sx, HIP + .5, -.005], e = [a[0] + s * UP * Math.sin(out), a[1] - UP * Math.cos(out), a[2] - .012], k = Math.hypot(...[0, 1, 2].map(i => e[i] - a[i])) / UP; for (let i = 0; i < 3; i++) e[i] = a[i] + (e[i] - a[i]) / k;
      const d = [s * Math.sin(out * .82), -Math.cos(out * .82), .14], n = Math.hypot(...d); J.arms.push([a, e, e.map((v, i) => v + d[i] / n * FORE)]);
      const h = B.hip * .62; J.legs.push([[s * h, .92, 0], [s * (h + .012), .5, .016], [s * (h + .022), .088, -.022], [s * (h + .042), .03, .125]]);
    }
    return J;
  }
  const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], add3 = (a, x, y, z) => [a[0] + x, a[1] + y, a[2] + z];

  function bodyField(B) {
    const J = joints(B), M = B.muscle, F = B.fat, L = B.limb, list = [], put = (f, k) => list.push([f, k]);
    // rib cage, belly, pelvis
    put(egg([0, 1.29, -.012], [B.chest, .2, .108 + .018 * M]), .05); put(egg([0, 1.115, -.002], [B.waist, .17, .092 + .07 * F]), .09); put(egg([0, .965, -.01], [B.hip, .115, .104 + .02 * F]), .08);
    if (F > .3) put(egg([0, 1.09, .055 * F], [B.waist * .92, .13, .12 * F + .05]), .08);
    put(rod([-B.shoulder * .62, 1.455, -.022], [B.shoulder * .62, 1.455, -.022], .05 + .012 * M), .07);
    put(rod([0, 1.44, -.022], [0, 1.64, .004], B.neck * 1.12, B.neck), .055);
    for (const s of sides) {
      put(rod([s * .03, 1.555, -.03], [s * B.shoulder * .8, 1.462, -.022], .026 + .016 * M, .03 + .012 * M), .05);        // trapezius
      put(egg([s * B.chest * .5, 1.342, .066 + .012 * M], [B.chest * .5, .062 + .012 * M, .034 + .02 * M], s * -.18), .026);   // chest
      if (B.bust) put(egg([s * .068, 1.31, .083], [.058, .06, .05 + B.bust * .5]), .03);
      put(egg([s * B.chest * .74, 1.27, -.058], [.05 + .018 * M, .125, .04 + .02 * M], s * .16), .05);                     // back
      put(egg([s * .062, 1.36, -.09], [.055, .07, .024 + .012 * M], s * .3), .04);
      put(egg([s * B.hip * .5, .925, -.07], [.074, .082, .062 + .014 * M]), .04);                                       // seat
      const i = +(s > 0), [a, e, w] = J.arms[i], [h, k, n, t] = J.legs[i], at = (p, q, u, x, y, z) => add3(lerp3(p, q, u), s * x, y, z);
      put(egg(at(a, e, .1, .008, .004, 0), [.058 * L, .078 * L, .06 * L], s * .5), .05);                                 // deltoid
      put(rod(a, e, .046 * L, .037 * L), .05);
      put(egg(at(a, e, .57, 0, 0, .02 * L), [.03 * L + .008 * M, .088, .028 * L + .012 * M], s * .5), .022); put(egg(at(a, e, .47, 0, 0, -.022 * L), [.032 * L + .008 * M, .1, .028 * L + .012 * M], s * .5), .026);
      put(rod(e, w, .038 * L, .0255 * (1 + (L - 1) * .75)), .03); put(egg(at(e, w, .25, .008, 0, .006), [.041 * L, .084, .038 * L], s * .41), .03);
      put(rod(h, k, .083 * L, .051 * L), .045); put(egg(at(h, k, .4, .012, 0, .026), [.058 * L, .16, .05 * L + .01 * M]), .035); put(egg(at(h, k, .45, 0, 0, -.03), [.052 * L, .15, .044 * L]), .035);
      put(egg(at(h, k, .84, -.024, 0, .024), [.026 * L, .05, .026 * L]), .025); put(egg(add3(k, 0, 0, .022), [.034 * L, .04, .032 * L]), .02);
      put(rod(k, n, .047 * L, .031 * (1 + (L - 1) * .7)), .03); put(egg(at(k, n, .27, .004, 0, -.028), [.045 * L, .105, .04 * L + .008 * M]), .03);
    }
    const n = list.length, trunk = list;
    const f = (x, y, z) => { let d = 1; for (let i = 0; i < n; i++) { const e = trunk[i][0](x, y, z), k = trunk[i][1]; if (e < d + k) d = smin(d, e, k); } // breastbone, midline of the belly, spine
      if (y > 1 && y < 1.5 && Math.abs(x) < .1) { const q = (.007 + .006 * Math.min(1, M)) * gauss(x, .016); d += z > 0 ? q * smooth(1.02, 1.1, y) * (1 - smooth(1.4, 1.46, y)) * (1 - F) : q * smooth(1, 1.06, y) * (1 - smooth(1.44, 1.5, y));
        if (z > 0 && M > .4 && F < .3) for (const h of [1.2, 1.14, 1.08]) d += .0045 * Math.min(1, M) * gauss(y - h, .009) * (1 - smooth(.05, .085, Math.abs(x))); }
      return d; };
    f.J = J; f.B = B; return f;
  }
  // A foot in its own frame: the ankle at the origin, the sole at y = -.088. Shoes are the same shape, thicker, with a sole.
  function footField(s, shoe) {
    const o = shoe ? .007 : 0, P = [rod([0, .03, 0], [0, -.02, 0], .031 + o, .034 + o), egg([0, -.05, -.03], [.033 + o, .037, .042 + o]), rod([s * .003, -.045, .01], [s * .012, -.064, .1], .036 + o, .024 + o), egg([s * .012, -.066, .098], [.044 + o, .024 + o, .052])], toes = [];
    if (shoe) toes.push(egg([s * .01, -.064, .14], [.043, .026, .05])); else for (let i = 0; i < 5; i++) { const x = s * (-.022 + i * .0165), z = .16 - i * i * .0028; toes.push(rod([x, -.07, .115], [x, -.076, z], .0125 - i * .001, .0105 - i * .0011)); }
    return (x, y, z) => { let d = 1; for (const p of P) d = smin(d, p(x, y, z), .035); let t = 1; for (const p of toes) t = smin(t, p(x, y, z), shoe ? .02 : .004); d = smin(d, t, shoe ? .03 : .012); return smax(d, -.088 - y, .01); };
  }
  // A hand in its own frame: the wrist at the origin, the fingers down -y, the palm to +z, the thumb on the side of the body's front.
  const CURL = { relaxed: [.28, .42, .3], fist: [1.42, 1.62, 1.05], grip: [.95, 1.25, .8], flat: [.03, .05, .04] };
  function handField(style, s, L) {
    const C = CURL[style] || CURL.relaxed, k = 1 + (L - 1) * .75, parts = [[egg([0, -.052, 0], [.037, .05, .0155]), .02], [rod([0, .034, 0], [0, -.03, 0], .0262, .0235), .03], [egg([-s * .02, -.043, .011], [.017, .031, .014]), .015]], fingers = [];
    [[-.027, .040, .0085], [-.009, .045, .0088], [.009, .042, .0085], [.026, .033, .0075]].forEach(([x, l, r], i) => { let p = [s * x, -.088 + Math.abs(i - 1.2) * .0035, 0], a = 0; const segs = []; [l, l * .62, l * .5].forEach((n, j) => { a += C[j] * (1 + .06 * i); const q = [p[0] + s * x * .05, p[1] - Math.cos(a) * n, p[2] + Math.sin(a) * n]; segs.push(rod(p, q, r * (1 - j * .08), r * (.94 - j * .09))); p = q; }); fingers.push(segs); });
    const c = style === 'flat' ? 0 : style === 'relaxed' ? .35 : 1, t0 = [-s * .026, -.03, .006], t1 = [-s * mix(.052, .036, c), -.06, mix(.012, .032, c)], t2 = [-s * mix(.062, .006, c), mix(-.092, -.083, c), mix(.016, .046, c)]; fingers.push([rod(t0, t1, .0125, .0105), rod(t1, t2, .0102, .0085)]);
    return (X, Y, Z) => { const x = X / k, y = Y / k, z = Z / k; let d = 1; for (const [p, q] of parts) d = smin(d, p(x, y, z), q); for (const f of fingers) { let e = 1; for (const p of f) e = smin(e, p(x, y, z), .004); d = smin(d, e, .0065); } return d * k; };
  }

  // ------------------------------------------------------------ heads
  // In the head's frame: the joint at the base of the skull is the origin, eyes at y = .105, chin about -.012, crown .235. Every
  // number of a face is a multiple of the average (1), or an offset in millimetres where the name says so.
  const FACE = { skull: 1, long: 1, jaw: 1, chin: 1, cheek: 1, brow: 1, eyes: 1, eyeSize: 1, nose: 1, noseWide: 1, bridge: 1, lips: 1, mouth: 1, ears: 1, fat: 0, tilt: 0 };
  function headField(face, neck) {
    const f = { ...FACE, ...face }, ex = .0315 * f.eyes, ey = .105, ez = .073, er = .0122 * f.eyeSize, l = f.long, my = .034 * mix(1, l, .3), nose = .0155 * f.nose, P = [], put = (g, k) => P.push([g, k]);
    put(egg([0, .15, -.018], [.0735 * f.skull, .087, .096]), .02); put(egg([0, .128, .028], [.062 * f.skull, .07, .063]), .03);
    put(egg([0, .072, .03], [.056 * mix(1, f.cheek, .5), .062, .052]), .03);
    put(rod([-.045 * f.jaw, .042, -.004], [-.019 * f.chin, .0 - .012 * (l - 1), .064], .017, .0125), .03); put(rod([.045 * f.jaw, .042, -.004], [.019 * f.chin, .0 - .012 * (l - 1), .064], .017, .0125), .03);
    put(egg([0, .001 - .014 * (l - 1), .072], [.0195 * f.chin, .0145, .0145]), .02); put(egg([0, my, .063], [.034, .027, .0255]), .025);
    put(rod([0, -.1, -.026], [0, .05, -.02], neck * .86, neck * .99), .03);
    if (f.fat) put(egg([0, .02, .035], [.05 + .018 * f.fat, .036, .045]), .035);
    for (const s of sides) { put(egg([s * .043 * f.cheek, .08, .05], [.018, .0125, .0185], s * .35), .022); put(rod([s * .012, .1235, .087], [s * .045, .124, .066], .0066 * f.brow, .0055 * f.brow), .016); if (f.fat) put(egg([s * .043, .045, .043], [.022, .026, .026]), .03); }
    // nose: bridge, tip, wings
    const tip = [0, .066 - .004 * (f.nose - 1) + .002 * f.tilt, .0915 + nose];
    const N = [[rod([0, .113, .086 + .004 * f.bridge], tip, .0062 * f.bridge, .0082 * f.noseWide), .011], [egg([0, tip[1], tip[2] - .002], [.0095 * f.noseWide, .008, .0085]), .007], ...sides.map(s => [egg([s * .0118 * f.noseWide, tip[1] - .002, tip[2] - .0125], [.0072, .0068, .0095]), .006])];
    const wide = .0245 * f.mouth, lipZ = x => .0893 - 9 * x * x;
    const ear = sides.map(s => { const c = [s * .0755 * f.skull, .092, -.012], out = egg(c, [.0085, .0315 * f.ears, .0185 * f.ears], s * -.16), dent = egg([c[0] + s * .0085, c[1] + .004, c[2] + .003], [.007, .019 * f.ears, .0105 * f.ears]); return (x, y, z) => smax(out(x, y, z), -dent(x, y, z), .004); });
    const F = (x, y, z) => {
      let d = 1; for (const [g, k] of P) { const e = g(x, y, z); if (e < d + k) d = smin(d, e, k); }
      const ax = Math.abs(x);
      if (z > .02) {
        d = smax(d, .0185 - Math.hypot((ax - ex) * .82, (y - ey) * 1.12, z - ez - .021), .012);                                   // sockets
        for (const [g, k] of N) d = smin(d, g(x, y, z), k);
        if (y < .075 && y > .005) {
          const u = clamp(ax / wide, 0, 1.4), h = Math.max(0, 1 - u * u), lz = lipZ(ax), full = .0052 * f.lips * Math.sqrt(h);
          if (h > 0) { d = smin(d, Math.hypot((y - my - .0042) * .95, z - lz + .0035) - full * (1 - .16 * gauss(ax, .004)) - .0006, .005); d = smin(d, Math.hypot((y - my + .0052) * .9, z - lz + .0045) - full * 1.14 - .0006, .005); }
          d += .0042 * gauss(y - my - .0012 * u * u, .0017) * smooth(1.25, .85, u) + .0014 * gauss(ax, .0042) * gauss(y - my - .014, .008) + .002 * gauss(ax - wide * 1.12, .004) * gauss(y - my, .005) + .0022 * gauss(y - my + .0165, .005) * gauss(ax, .018);
          for (const s of sides) d += .004 * gauss(x - s * .0062 * f.noseWide, .003) * gauss(y - tip[1] + .009, .0035) * smooth(.085, .098, z);
        }
        // Lids: a shell round the eyeball with an almond left open.
        const q = Math.hypot(ax - ex, y - ey, z - ez), v = (ax - ex) / (er * 1.12), open = Math.max(0, 1 - v * v), up = ey + .0044 * f.eyeSize * Math.pow(open, .6) + .0009 * v, lo = ey - .0038 * f.eyeSize * Math.pow(open, .75) + .0009 * v;
if (q < er * 2.4) { d = smin(d, q - er - .0019, .009); const cut = Math.max(y - up, lo - y, ez + er * .25 - z); d = smax(d, -cut, .0009); }
      }
      for (const e of ear) d = smin(d, e(x, y, z), .006);
      return d;
    };
    Object.assign(F, { f, ex, ey, ez, er, my, wide, tip }); return F;
  }
  // Expressions move the points of a finished face. Each returns the shift of one point for a weight of 1.
  const EXPRESSIONS = {
    smile: (H, x, y, z, s, ax) => { const c = gauss(ax - H.wide, .014) * gauss(y - H.my, .014), k = gauss(ax - .04, .018) * gauss(y - .07, .018); return [s * (.0045 * c + .0015 * k), .0062 * c + .003 * k, -.002 * c + .0028 * k]; },
    frown: (H, x, y, z, s, ax) => { const c = gauss(ax - H.wide, .012) * gauss(y - H.my, .012), b = gauss(ax - .014, .012) * gauss(y - .124, .011); return [-s * .003 * b, -.005 * c - .0042 * b, .0012 * b]; },
    surprise: (H, x, y, z, s, ax) => { const b = gauss(y - .126, .015) * smooth(.062, .05, ax), l = gauss(y - .012, .026) * smooth(H.my, H.my - .006, y); return [0, .0065 * b - .009 * l, 0]; },
    anger: (H, x, y, z, s, ax) => { const b = gauss(ax - .013, .012) * gauss(y - .122, .01), o = gauss(ax - .043, .012) * gauss(y - .128, .01), m = gauss(y - H.my, .012) * smooth(.03, .02, ax); return [-s * .0035 * b, -.006 * b + .0022 * o, .0022 * b - .0012 * m]; },
    blink: (H, x, y, z, s, ax) => { const X = ax - H.ex, Y = y - H.ey, Z = z - H.ez, q = Math.hypot(X, Y, Z), w = smooth(H.er * 1.75, H.er * 1.22, q) * smooth(0, .002, Z + .002) * smooth(-.0012, .0014, Y); if (!w) return [0, 0, 0]; const to = -.0036 * Math.max(.2, 1 - (X / (H.er * 1.12)) ** 2), ny = mix(Y, to, smooth(.0125, .0045, Y)), r = Math.max(q, H.er + .0012), nz = Math.sqrt(Math.max(1e-6, r * r - X * X - ny * ny)); return [0, (ny - Y) * w, (nz - Z) * w]; }
  };
  // Hair: how far it stands off the head in a direction, and where it stops.
  const HAIR = {
    none: null,
    crop: { lift: .005, line: .166, nape: .055, strand: .0009, n: 60 }, short: { lift: .014, line: .168, nape: .05, strand: .0013, n: 46, top: .012 },
    swept: { lift: .013, line: .172, nape: .04, strand: .0015, n: 38, top: .02, sweep: .5 }, bob: { lift: .019, line: .166, nape: -.03, strand: .0014, n: 42, top: .008, side: .012 }, bun: { lift: .008, line: .17, nape: .035, strand: .0009, n: 52, bun: true }
  };
  function hairField(H, name) {
    const h = HAIR[name], bun = h.bun && egg([0, .172, -.128], [.036, .034, .031]);
    return (x, y, z) => {
      const a = Math.atan2(x, z + .018), aa = Math.abs(a), up = smooth(.13, .23, y), g = Math.sin(a * h.n + (h.sweep || 0) * y * 90 + 2.2 * Math.sin(a * 7)) * .6 + .4 * Math.sin(a * h.n * 2.3 + y * 40);
      
      // The hairline: over the brow, back at the temples, before the ear, down to the nape.
      const low = aa < .75 ? h.line - .008 * smooth(.35, 0, aa) + .004 * smooth(.4, .7, aa) : aa < 1.25 ? mix(h.line + .004, .098, smooth(.75, 1.2, aa)) : aa < 1.9 && !h.side ? .124 : mix(.112, h.nape, smooth(1.7, 2.3, aa));
      const edge = h.side && aa > 1.1 ? h.nape : low, thin = h.side && aa > 1.1 ? 1 : .22 + .78 * smooth(0, .034, y - edge); let d = H(x, y, z) - (h.lift + (h.top || 0) * up * smooth(-.09, .05, z) + h.strand * g) * thin; d = smax(d, edge - y + .0016 * g, h.side ? .012 : .006);
      return bun ? smin(d, bun(x, y, z) - .0015 * Math.sin(Math.atan2(y - .172, x) * 18), .008) : d;
    };
  }

  // ------------------------------------------------------------ clothes
  // A garment is the body, a few millimetres larger, with folds, between edges. `on(p)` is above zero where it covers.
  const along = (a, b, x, y, z) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2); };
  const armAt = (J, x, y, z) => { const a = J.arms[+(x > 0)], t = along(a[0], a[1], x, y, z); return t < 1 ? t : 1 + Math.max(0, along(a[1], a[2], x, y, z)); };
  // How far a point is from the middle of the nearest arm.
  const armOff = (J, x, y, z) => { const a = J.arms[+(x > 0)]; let d = 9; for (let q = 0; q < 2; q++) { const t = clamp(along(a[q], a[q + 1], x, y, z)); d = Math.min(d, Math.hypot(x - mix(a[q][0], a[q + 1][0], t), y - mix(a[q][1], a[q + 1][1], t), z - mix(a[q][2], a[q + 1][2], t))); } return d; };
  const isArm = (J, x, y, z) => { const a = J.arms[+(x > 0)]; return Math.abs(x) > Math.abs(a[0][0]) * .8 && armAt(J, x, y, z) > .12 && armOff(J, x, y, z) < J.reach; };
  const WEAR = {
    tee: { off: .009, fold: .0035, sleeve: .62, hem: .9, kind: 'knit' }, shirt: { off: .011, fold: .0048, sleeve: 1.93, hem: .885, kind: 'cloth' }, jacket: { off: .019, fold: .006, sleeve: 1.95, hem: .865, kind: 'leather', open: true },
    vest: { off: .006, fold: .002, sleeve: .3, hem: .92, ring: .1, kind: 'knit' },
    trousers: { legs: true, off: .011, fold: .0055, waist: 1.0, hem: .075, kind: 'cloth' }, shorts: { legs: true, off: .014, fold: .005, waist: .985, hem: .56, kind: 'cloth' }, tights: { legs: true, off: .003, fold: .0008, waist: 1.02, hem: .11, kind: 'knit' }
  };
  function garment(body, name) {
    const w = WEAR[name], J = body.J, B = body.B;
    const fold = (x, y, z) => {
      if (w.legs) { const L = J.legs[+(x > 0)], k = gauss(y - L[1][1], .075) * smooth(.03, -.05, z), c = gauss(y - w.hem - .05, .07), h = gauss(y - .9, .06) * smooth(-.02, .06, z); return w.fold * (k * 1.3 * Math.sin(y * 150 + x * 25) + c * Math.sin(y * 125 + z * 34 + x * 18) + h * .4 * Math.sin(y * 85 + Math.abs(x) * 95) + .35 * Math.sin(y * 19 + Math.atan2(z, x - L[1][0]) * 2)); }
      if (isArm(J, x, y, z)) { const t = armAt(J, x, y, z), A = J.arms[+(x > 0)]; return w.fold * (1.1 * gauss(t - 1, .2) * Math.sin(t * 42 + z * 45) + .9 * smooth(w.sleeve - .3, w.sleeve, t) * Math.sin(t * 48 + z * 30) + .4 * Math.sin(t * 13 + (z - A[0][2]) * 40)); }
      const a = Math.atan2(x, z), b = smooth(1.28, 1.05, y); return w.fold * (b * Math.sin(a * 6 + y * 16 + 1.2 * Math.sin(y * 24)) + .9 * gauss(y - w.hem - .06, .05) * Math.sin(y * 90 + a * 3));
    };
    const cover = (x, y, z) => {   // metres inside the edge; below zero is bare
      if (w.legs) return Math.min(w.waist - y, y - w.hem, isArm(J, x, y, z) ? -1 : 1);
      if (isArm(J, x, y, z)) return (w.sleeve - armAt(J, x, y, z)) * .31;
      const c = Math.min(y - w.hem, y < 1.38 ? .1 : Math.hypot(x, (z + .02) * .9, Math.min(0, y - 1.5)) - (w.ring || .078) * (1 + (B.neck - .052) * 9) - .012 * smooth(0, .06, z), 1.56 - y); return w.open && z > 0 ? Math.min(c, Math.abs(x) - .018 - .05 * smooth(1.2, 1.5, y) - .03 * smooth(1.1, .88, y)) : c;
    };
    const f = (x, y, z) => { return body(x, y, z) - w.off - fold(x, y, z) - (w.legs ? 0 : .012 * smooth(1.2, .95, y) * +!isArm(J, x, y, z)); };
    f.cover = cover; f.w = w; return f;
  }

  // ------------------------------------------------------------ from a field to a mesh
  // Surface nets: one point in each cell the surface crosses, moved onto it. Far blocks of cells are skipped.
  // `step(axis, at)`: a share of `cell` for places that need finer lines, such as the eyes.
  function net(F, lo, hi, cell, keep, step) {
    const ax = [0, 1, 2].map(i => { const l = [lo[i]]; while (l[l.length - 1] < hi[i]) { const p = l[l.length - 1]; l.push(p + cell * (step ? step(i, p) : 1)); } return l; }), [AX, AY, AZ] = ax, [nx, ny, nz] = ax.map(l => l.length), V = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), Q = 4;
    for (let k = 0; k < nz; k += Q) for (let j = 0; j < ny; j += Q) for (let i = 0; i < nx; i += Q) {
      const i1 = Math.min(nx - 1, i + Q), j1 = Math.min(ny - 1, j + Q), k1 = Math.min(nz - 1, k + Q), m = F((AX[i] + AX[i1]) / 2, (AY[j] + AY[j1]) / 2, (AZ[k] + AZ[k1]) / 2), far = Math.abs(m) > Math.hypot(AX[i1] - AX[i], AY[j1] - AY[j], AZ[k1] - AZ[k]) * .8 + cell;
      for (let c = k; c < Math.min(nz, k + Q); c++) for (let b = j; b < Math.min(ny, j + Q); b++) for (let a = i; a < Math.min(nx, i + Q); a++) V[id(a, b, c)] = far ? m : F(AX[a], AY[b], AZ[c]);
    }
    const at = new Int32Array(nx * ny * nz).fill(-1), P = [], idx = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const v = []; let m = 0; for (let q = 0; q < 8; q++) { v[q] = V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q; } if (!m || m === 255) continue;
      let x = 0, y = 0, z = 0, c = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++; }
      const dx = AX[i + 1] - AX[i], dy = AY[j + 1] - AY[j], dz = AZ[k + 1] - AZ[k], small = Math.min(dx, dy, dz), e = small * .2, p = [AX[i] + x / c * dx, AY[j] + y / c * dy, AZ[k] + z / c * dz];
      for (let r = 0; r < 2; r++) { const d = F(...p), g = [F(p[0] + e, p[1], p[2]) - F(p[0] - e, p[1], p[2]), F(p[0], p[1] + e, p[2]) - F(p[0], p[1] - e, p[2]), F(p[0], p[1], p[2] + e) - F(p[0], p[1], p[2] - e)], l = Math.hypot(...g); if (l < 1e-9) break; const s = clamp(d / Math.max(.35, l / (2 * e)), -small * .5, small * .5) / l; for (let q = 0; q < 3; q++) p[q] -= g[q] * s; }
      at[id(i, j, k)] = P.length / 3; P.push(...p);
    }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const v = V[id(i, j, k)] < 0;
      if (v !== V[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], v);
      if (v !== V[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], v);
      if (v !== V[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], v);
    }
    let I = idx; if (keep) { const ok = i => keep(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); I = []; for (let t = 0; t < idx.length; t += 3) if (ok(idx[t]) || ok(idx[t + 1]) || ok(idx[t + 2])) I.push(idx[t], idx[t + 1], idx[t + 2]); }
    // drop points no triangle uses
    const map = new Int32Array(P.length / 3).fill(-1), pos = []; I = I.map(i => { if (map[i] < 0) { map[i] = pos.length / 3; pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); } return map[i]; });
    const N = new Float32Array(pos.length), h = Math.max(.0008, cell * .3); for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], g = [F(x + h, y, z) - F(x - h, y, z), F(x, y + h, z) - F(x, y - h, z), F(x, y, z + h) - F(x, y, z - h)], l = Math.hypot(...g) || 1; N[i] = g[0] / l; N[i + 1] = g[1] / l; N[i + 2] = g[2] / l; }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.setIndex(I); return G;
  }
  // Trims a garment: the last points past its edge slide along the cloth to the edge itself, so a hem is a clean line.
  function trim(G, F, cover, cell) {
    const P = G.attributes.position, N = G.attributes.normal, h = .002, grad = (f, p) => [f(p[0] + h, p[1], p[2]) - f(p[0] - h, p[1], p[2]), f(p[0], p[1] + h, p[2]) - f(p[0], p[1] - h, p[2]), f(p[0], p[1], p[2] + h) - f(p[0], p[1], p[2] - h)].map(v => v / (2 * h));
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)]; if (cover(...p) >= 0) continue; const p0 = p.slice();
      for (let q = 0; q < 6; q++) { const c = cover(...p); if (Math.abs(c) < 2e-4) break; const n = grad(F, p), nl = Math.hypot(...n) || 1, g = grad(cover, p), k = (g[0] * n[0] + g[1] * n[1] + g[2] * n[2]) / nl / nl; for (let a = 0; a < 3; a++) g[a] -= n[a] * k; const l = g[0] ** 2 + g[1] ** 2 + g[2] ** 2; if (l < .05) break; const s = clamp(-c / l, -cell, cell); for (let a = 0; a < 3; a++) p[a] += g[a] * s; const d = F(...p) / nl / nl; for (let a = 0; a < 3; a++) p[a] -= n[a] * d; }
      if (Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]) < cell * 2.5) { P.setXYZ(i, ...p); const n = grad(F, p), l = Math.hypot(...n) || 1; N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l); }
    }
    return G;
  }
  // Texture coordinates by the side a point faces, in metres x 4; colour from paint(x, y, z) -> [r, g, b].
  function finish(G, paint, field) {
    const P = G.attributes.position, N = G.attributes.normal, U = new Float32Array(P.count * 2), C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), nz = N.getZ(i); U[i * 2] = (Math.abs(nx) > Math.abs(nz) ? z : x) * 4; U[i * 2 + 1] = y * 4; let o = 1; if (field) o = .5 + .5 * clamp(field(x + nx * .03, y + N.getY(i) * .03, z + nz * .03) / .03); const c = paint ? paint(x, y, z) : [1, 1, 1]; for (let q = 0; q < 3; q++) C[i * 3 + q] = c[q] * o; }
    G.setAttribute('uv', new T.BufferAttribute(U, 2)); G.setAttribute('color', new T.BufferAttribute(C, 3)); return G;
  }

  // ------------------------------------------------------------ skinning
  // Bones: 0 pelvis, 1 trunk, 2 neck, 3 head, then per side shoulder, elbow, palm, hip, knee, foot.
  const BONE = { pelvis: 0, trunk: 1, neck: 2, head: 3 }, SIDE = i => 4 + i * 6;
  function weigh(G, J, B) {
    const P = G.attributes.position, n = P.count, W = Array.from({ length: n }, () => new Float32Array(16)), R = B.limb;
    const put = (w, i, a, b) => { w[a] += 1 - i; w[b] += i; };
    for (let v = 0; v < n; v++) {
      const x = P.getX(v), y = P.getY(v), z = P.getZ(v), i = +(x > 0), o = SIDE(i), [a, e, w] = J.arms[i], [, k, f] = J.legs[i], q = W[v], t = along(a, e, x, y, z), arm = armOff(J, x, y, z) < J.reach + (t < .35 ? .05 * R : 0);
      if (arm && y > .5 && Math.abs(x) > Math.abs(a[0]) * .75 && t > -.25) { const in0 = smooth(-.16, .3, t); if (in0 < 1) put(q, in0, 1, o); else { const u = along(e, w, x, y, z), el = smooth(-.16, .16, u), wr = smooth(.9, 1.06, u); q[o] = 1 - el; q[o + 1] = el * (1 - wr); q[o + 2] = el * wr; } }
      else if (y > 1.47) put(q, smooth(1.48, 1.56, y), 1, 2);
      else if (y > .97) put(q, smooth(.97, 1.1, y), 0, 1);
      else { const hp = smooth(.97, .82, y) * smooth(-.004, .03, Math.abs(x)), kn = smooth(k[1] + .06, k[1] - .06, y), an = smooth(f[1] + .05, f[1] - .02, y); q[0] = 1 - hp; q[o + 3] = hp * (1 - kn); q[o + 4] = hp * kn * (1 - an); q[o + 5] = hp * kn * an; }
    }
    // Even the weights out over the surface, so no joint has an edge.
    const near = Array.from({ length: n }, () => new Set()), I = G.index.array; for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { near[I[t + q]].add(I[t + (q + 1) % 3]); near[I[t + (q + 1) % 3]].add(I[t + q]); }
    let now = W; for (let r = 0; r < 4; r++) now = now.map((w, v) => { const s = Float32Array.from(w); for (const u of near[v]) for (let q = 0; q < 16; q++) s[q] += now[u][q]; const k = 1 + near[v].size; for (let q = 0; q < 16; q++) s[q] /= k; return s; });
    const SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4); now.forEach((w, v) => { const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), s = top.reduce((a, b) => a + w[b], 0) || 1; top.forEach((b, q) => { SI[v * 4 + q] = b; SW[v * 4 + q] = w[b] / s; }); });
    G.setAttribute('skinIndex', new T.BufferAttribute(SI, 4)); G.setAttribute('skinWeight', new T.BufferAttribute(SW, 4)); return G;
  }

  // ------------------------------------------------------------ materials
  const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
  const lend = o => window.K && K.lend ? K.lend(o) : o, mat = o => window.K && K.mat ? K.mat(o) : new T.MeshStandardMaterial(o);   // the kit's (surfaces.js), kept from scene to scene
  // Small relief as a normal map: h(u, v) in 0..1 over a square that repeats.
  function relief(key, h, k, size = 128) {
    return once('relief/' + key, () => { const H = new Float32Array(size * size), D = new Uint8Array(size * size * 4), g = (i, j) => H[((j + size) % size) * size + (i + size) % size]; for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) H[j * size + i] = h(i / size, j / size);
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const x = (g(i - 1, j) - g(i + 1, j)) * k, y = (g(i, j - 1) - g(i, j + 1)) * k, l = Math.hypot(x, y, 1), o = (j * size + i) * 4; D[o] = (x / l * .5 + .5) * 255; D[o + 1] = (y / l * .5 + .5) * 255; D[o + 2] = (1 / l * .5 + .5) * 255; D[o + 3] = 255; }
      const t = new T.DataTexture(D, size, size); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return lend(t); });
  }
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, noise = n => (u, v) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), h = (p, q) => hash((p + n) % n, (q + n) % n); return mix(mix(h(i, j), h(i + 1, j), s), mix(h(i, j + 1), h(i + 1, j + 1), s), t); };
  const FINISH = {
    skin: { rough: .56, k: .55, rep: 6, h: () => { const a = noise(32), b = noise(64); return (u, v) => .6 * a(u, v) + .4 * b(u, v); } }, cloth: { rough: .88, k: 1.1, rep: 34, h: () => (u, v) => .5 + .25 * Math.sin(u * 32 * pi) * (Math.sin(v * 32 * pi) > 0 ? 1 : .4) + .25 * Math.sin(v * 32 * pi) },
    knit: { rough: .93, k: .8, rep: 38, h: () => (u, v) => .5 + .5 * Math.abs(Math.sin(u * 16 * pi)) * (.6 + .4 * Math.sin(v * 32 * pi + (Math.sin(u * 16 * pi) > 0 ? 1.6 : 0))) }, leather: { rough: .5, k: 1.5, rep: 3, h: () => { const a = noise(16), b = noise(40); return (u, v) => Math.abs(a(u, v) - .5) + .5 * Math.abs(b(u, v) - .5); } },
    hair: { rough: .48, k: 1.6, rep: 2, h: () => { const a = noise(64); return (u, v) => a(u, Math.floor(v * 4) / 64); } }, metal: { rough: .32, metal: .9, k: .25, rep: 4, h: () => noise(32) }, armor: { rough: .38, metal: .65, k: .35, rep: 3, h: () => noise(24) }
  };
  function material(kind, color, rough, both) {
    return once(['mat', kind, color, rough, both].join('/'), () => { const f = FINISH[kind], t = relief(kind, f.h(), f.k * 2), map = once('rep/' + kind, () => { const c = t.clone(); c.repeat.set(f.rep / 4, f.rep / 4); c.needsUpdate = true; return lend(c); });
      const m = mat({ color, roughness: rough ?? f.rough, metalness: f.metal || 0, normalMap: map, vertexColors: true, side: both ? T.DoubleSide : T.FrontSide }); m.normalScale.setScalar({ skin: .07, hair: .12, armor: .2, metal: .15, cloth: .22, knit: .22 }[kind] || .35); m.name = kind; return lend(m); });
  }
  function eyeGeometry() {   // white, iris, pupil and its dark rim, painted in the points; the front is +z
    return once('eye', () => { const g = new T.SphereGeometry(1, 28, 28); g.rotateX(pi / 2); const P = g.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) C.set([1, 1, 1], i * 3); g.setAttribute('color', new T.BufferAttribute(C, 3)); return lend(g); });
  }
  function eyeMaterial(color) {
    return once('iris/' + color, () => { const n = 128, D = new Uint8Array(n * n * 4), c = new T.Color(color).convertLinearToSRGB(); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = i / n, t = 1 - j / n, r = t * pi, o = (j * n + i) * 4; let p; if (r < .2) p = [6, 6, 8]; else if (r < .5) { const s = (.75 + .35 * hash(Math.floor(a * 90), 3)) * (r > .44 ? .45 : .8 + .5 * (r - .2)); p = [c.r * 255 * s, c.g * 255 * s, c.b * 255 * s]; } else { const s = 1 - .12 * smooth(.9, 1.6, r); p = [226 * s, 218 * s, 212 * s]; } for (let q = 0; q < 3; q++) D[o + q] = clamp(p[q], 0, 255); D[o + 3] = 255; }
      const t = new T.DataTexture(D, n, n); t.encoding = T.sRGBEncoding; t.magFilter = t.minFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; lend(t); return lend(mat({ map: t, roughness: .12 })); });
  }

  // ------------------------------------------------------------ people to test with: original, of no film
  const CAST = {
    maren: { label: 'Maren, climber', build: 'curved', height: 1.7, skin: '#c98f6b', eyes: '#4c6b46', hair: ['bun', '#3a2216'], face: { jaw: .9, chin: .88, cheek: 1.06, nose: .85, noseWide: .88, lips: 1.25, brow: .72, eyeSize: 1.06 }, wear: [['vest', '#2f6f73'], ['tights', '#23262d']], shoe: '#b8552f' },
    tobin: { label: 'Tobin, clerk', build: 'slender', height: 1.84, skin: '#e2b08e', eyes: '#5b7f9b', hair: ['swept', '#7a4a25'], face: { long: 1.35, jaw: .92, chin: .95, nose: 1.3, bridge: 1.15, eyes: .95, ears: 1.14, lips: .8 }, wear: [['shirt', '#dfe3e6'], ['trousers', '#4a5163']], shoe: '#3a2a20' },
    odell: { label: 'Odell, dock worker', build: 'heavy', height: 1.78, skin: '#7a4a32', eyes: '#3b2415', hair: ['crop', '#14110f'], face: { fat: .8, jaw: 1.12, chin: 1.1, noseWide: 1.32, lips: 1.35, brow: 1.1, skull: 1.03 }, wear: [['tee', '#c08a2e'], ['trousers', '#2c3a4d']], shoe: '#4d3a28' },
    brannoch: { label: 'Brannoch, quarry giant', build: 'oversized', height: 2.45, skin: '#a9775c', eyes: '#6d5a2c', hair: ['short', '#8c3f1f'], face: { jaw: 1.28, chin: 1.35, brow: 1.7, cheek: 1.12, nose: 1.1, noseWide: 1.25, eyes: .96, eyeSize: .9, long: 1.2 }, wear: [['shorts', '#4b4032']], shoe: null, headScale: .92, headDrop: .062 }
  };

  // ------------------------------------------------------------ putting one together
  const CELL = [.0165, .028, .048], HEADCELL = [.0056, .0095, .0175], HANDCELL = [.0064, .011, .021], rgb = c => { const k = new T.Color(c); return [k.r, k.g, k.b]; };
  function parts(spec, lod) {
    const B = { ...BUILDS[typeof spec.build === 'string' ? spec.build : 'athletic'], ...(typeof spec.build === 'object' ? spec.build : {}) }, id = JSON.stringify([B, spec.face, spec.wear.map(w => w[0]), spec.hair[0], spec.headScale, spec.headDrop, lod]);
    return once('parts/' + id, () => {
      const body = once('field/' + JSON.stringify(B), () => bodyField(B)), J = body.J, out = { J, B, clothes: [], hands: {}, body: null }, coats = spec.wear.map(([n]) => garment(body, n)), wide = Math.abs(J.arms[1][2][0]) + .1;
      const drop = spec.headDrop || 0;
      // Skin that a garment covers by more than a centimetre is not drawn.
      const bare = (x, y, z) => y < 1.62 - drop && y > .06 && coats.every(c => c.cover(x, y, z) < .014) && (armAt(J, x, y, z) < 2.09 || !isArm(J, x, y, z));
      const flush = (x, y, z) => { const e = gauss(y - J.legs[0][1][1], .05) * +(z > 0) * .5; return [1, 1 - .06 * e, 1 - .06 * e]; };
      out.body = weigh(finish(net(body, [-wide, .04, -.26], [wide, 1.64, .3], CELL[lod], bare), flush, body), J, B);
      coats.forEach((c, i) => { const y0 = c.w.legs ? c.w.hem - .03 : .72, y1 = c.w.legs ? c.w.waist + .03 : 1.6, x = c.w.legs ? B.hip + .12 : wide; const g = net(c, [-x, y0, -.28], [x, y1, .32], CELL[lod] * .92, (x, y, z) => c.cover(x, y, z) > 0); out.clothes[i] = weigh(finish(trim(g, c, c.cover, CELL[lod]), null, null), J, B); });
      const H = headField(spec.face, B.neck / (spec.headScale || 1)), my = H.my, skin = (x, y, z) => {
        const ax = Math.abs(x), front = smooth(.05, .075, z), u = ax / H.wide, lip = front * smooth(1.05, .8, u) * smooth(.0088, .0062, Math.abs(y - my + .0004) / Math.max(.25, Math.sqrt(Math.max(.05, 1 - u * u)))), blush = .55 * gauss(ax - .042, .017) * gauss(y - .068, .017) * front + .5 * gauss(ax, .013) * gauss(y - H.tip[1], .012) * front + .4 * smooth(.07, .08, ax), sock = .3 * gauss(ax - H.ex, .015) * gauss(y - H.ey + .004, .012) * front;
        return [1 - .16 * lip - .12 * sock, 1 - .46 * lip - .14 * blush - .2 * sock, 1 - .42 * lip - .13 * blush - .16 * sock]; };
      const h = out.head = finish(net(H, [-.105, -.062, -.13], [.105, .255, .145], HEADCELL[lod], null, lod > 1 ? null : (i, p) => i === 0 ? (Math.abs(p) < .05 ? .42 : 1) : i === 1 ? (p > .092 && p < .118 ? .26 : p > my - .013 && p < my + .012 ? .34 : p > .05 && p < .13 ? .6 : 1) : p > .055 && p < .125 ? .5 : 1), skin, H); out.H = H;
      if (lod < 2) { const P = h.attributes.position; h.morphAttributes.position = Object.values(EXPRESSIONS).map(f => { const D = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i); D.set(P.getZ(i) > .02 ? f(H, x, P.getY(i), P.getZ(i), Math.sign(x), Math.abs(x)) : [0, 0, 0], i * 3); } return new T.BufferAttribute(D, 3); }); h.morphTargetsRelative = true; }
      if (HAIR[spec.hair[0]]) { const f = hairField(H, spec.hair[0]); out.hair = finish(net(f, [-.125, -.07, -.175], [.125, .285, .15], HEADCELL[lod] * 1.05, (x, y, z) => H(x, y, z) > .0008), (x, y) => { const k = .82 + .3 * hash(Math.round(Math.atan2(x, .1) * 40), 7); return [k, k, k]; }, null); }
      out.brow = brows(H, lod); return out;
    });
  }
  // Eyebrows: a row of short tapering hairs laid on the skin. They carry the same expressions as the face under them.
  function brows(H, lod) {
    if (lod > 1) return null; const pos = [], idx = [], n = lod ? 9 : 22; for (const s of sides) for (let i = 0; i < n; i++) for (let r = 0; r < (lod ? 1 : 2); r++) { const t = i / (n - 1), x = s * mix(.0125, .047, t) * H.f.eyes, y = .1235 + .0055 * Math.sin(t * 2.3) - .0035 * t + r * .0022 * (1 - t); let z = .12; for (let q = 0; q < 24; q++) z -= Math.max(0, H(x, y, z)) * .8; const w = lod ? .0028 : .0013, l = .0062 * (1 - .4 * t), o = pos.length / 3, tx = s * mix(.35, .95, t) * l, ty = mix(.9, .1, t) * l * .8; pos.push(x - s * w, y - w, z + .0004, x + s * w, y - w * .4, z + .0004, x + tx, y + ty, z + .0009 - .16 * Math.abs(tx)); idx.push(...(s > 0 ? [o, o + 1, o + 2] : [o, o + 2, o + 1])); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const P = g.attributes.position; g.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.count * 2), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
    g.morphAttributes.position = Object.values(EXPRESSIONS).map(f => { const D = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i); D.set(f(H, x, P.getY(i), P.getZ(i), Math.sign(x), Math.abs(x)), i * 3); } return new T.BufferAttribute(D, 3); }); g.morphTargetsRelative = true; return g;
  }

  function figure(S, spec, x = 0, z = 0, { ry = 0, y = 0, scale = 1, pose = 'stand', hands = 'relaxed', expression, lod } = {}) {
    if (typeof spec === 'string') { if (!CAST[spec]) throw new RangeError('Unknown person ' + spec); spec = CAST[spec]; } spec = { build: 'athletic', height: 1.78, skin: '#c98f6b', eyes: '#4a3524', hair: ['short', '#2a1c14'], face: {}, wear: [], ...spec };
    const root = new T.Group(); root.name = spec.label || 'person'; root.position.set(x, y, z); root.rotation.y = ry; root.scale.setScalar(scale * spec.height / 1.85); S && S.add(root);
    const levels = lod === undefined ? [0, 1, 2] : [lod], P = levels.map(l => parts(spec, l)), J = P[0].J, B = P[0].B, HS = spec.headScale || 1, node = (parent, p, name) => { const b = new T.Bone(); b.name = name; b.position.set(...p); parent.add(b); return b; };
    // The joints. Everything above the waist hangs in the trunk's frame, as in CH.figure.
    const g = node(root, [0, 0, 0], 'body'), pelvis = node(g, [0, HIP, 0], 'pelvis'), trunk = node(g, [0, HIP, 0], 'trunk'), neck = node(trunk, [0, 1.5 - HIP, -.012], 'neck'), head = node(trunk, [0, 1.6 - HIP - (spec.headDrop || 0), (spec.headDrop || 0) * .55], 'head'), bones = [pelvis, trunk, neck, head], rig = { g, pelvis, trunk, neck, head, arms: [], hands: [], legs: [], knees: [], feet: [], build: B, parts: {} };
    sides.forEach((s, i) => {
      const loc = p => [p[0], p[1] - HIP, p[2]], [a, e, w] = J.arms[i].map(loc), shoulder = node(trunk, a, 'shoulder' + s), elbow = node(trunk, e, 'elbow' + s), hand = node(trunk, w, 'hand' + s), palm = node(hand, [0, 0, 0], 'palm' + s), A = new T.Vector3(...a), u = new T.Vector3(...e).sub(A).normalize(), v = new T.Vector3(...w).sub(new T.Vector3(...e)).normalize(), dir = new T.Vector3(), bend = new T.Vector3(), t = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), m = new T.Matrix4();
      const arm = { shoulder, elbow, hand, palm, upper: shoulder, fore: elbow, wrist: { hint: [-s * .92, 0, .38], bend: 0, axis: null }, bindA: a, bindE: e, bindW: w };
      arm.orient = () => { Y.subVectors(elbow.position, hand.position).normalize(); Z.fromArray(arm.wrist.axis || arm.wrist.hint).addScaledVector(Y, -Z.dot(Y)); if (Z.lengthSq() < .02) Z.set(-s, 0, 0).addScaledVector(Y, s * Y.x); Z.normalize(); X.crossVectors(Y, Z); palm.quaternion.setFromRotationMatrix(m.makeBasis(X, Y, Z)); if (arm.wrist.bend) palm.rotateX(-arm.wrist.bend); };
      arm.reach = (px, py, pz, qx = s, qy = -1, qz = -.48) => { dir.set(px, py, pz).sub(A); const d = clamp(dir.length(), .045, UP + FORE - .001); dir.normalize(); bend.set(qx, qy, qz); bend.addScaledVector(dir, -bend.dot(dir)).normalize(); const k = (d * d + UP * UP - FORE * FORE) / (2 * d); elbow.position.copy(A).addScaledVector(dir, k).addScaledVector(bend, Math.sqrt(Math.max(0, UP * UP - k * k))); hand.position.copy(A).addScaledVector(dir, d); shoulder.quaternion.setFromUnitVectors(u, t.subVectors(elbow.position, A).normalize()); elbow.quaternion.setFromUnitVectors(v, t.subVectors(hand.position, elbow.position).normalize()); arm.orient(); };
      const [h, k, n] = J.legs[i], hip = node(pelvis, [h[0], h[1] - HIP, h[2]], 'hip' + s), knee = node(hip, k.map((c, q) => c - h[q]), 'knee' + s), foot = node(knee, n.map((c, q) => c - k[q]), 'foot' + s);
      arm.orient(); rig.arms.push(arm); rig.hands.push(hand); rig.legs.push(hip); rig.knees.push(knee); rig.feet.push(foot); bones.push(shoulder, elbow, palm, hip, knee, foot);
    });
    root.updateMatrixWorld(true);
    // The palms are bound along the forearm at rest, so the wrist's skin follows them.
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(), skeleton = new T.Skeleton(bones, bones.map(b => new T.Matrix4().multiplyMatrices(inv, b.matrixWorld).invert())), skinM = material('skin', spec.skin), ident = new T.Matrix4(), LODS = new T.LOD(); LODS.name = 'levels'; root.add(LODS); rig.faces = []; rig.eyes = []; rig.skeleton = skeleton;
    const solid = (parent, geo, m, name, level) => { const o = new T.Mesh(geo, m); o.name = name; o.castShadow = o.receiveShadow = true; o.userData.level = level; parent.add(o); return o; };
    levels.forEach((l, q) => {
      const p = P[q], set = new T.Group(); LODS.addLevel(set, [0, 7, 22][q] * (spec.height / 1.8));
      const skinned = (geo, m, name) => { const o = new T.SkinnedMesh(geo, m); o.name = name; o.bind(skeleton, ident); o.bindMode = 'detached'; o.bindMatrixInverse.copy(ident); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; set.add(o); return o; };
      // Skin matrices are in world space, so these meshes take no place of their own.
      for (const o of [skinned(p.body, skinM, 'body'), ...p.clothes.map((c, i) => skinned(c, material(WEAR[spec.wear[i][0]].kind, spec.wear[i][1], undefined, true), spec.wear[i][0]))]) { o.bindMode = 'attached'; }
      // Heads, hands and feet turn as solids, on nodes that only this level shows.
      const on = (bone, k = 1) => { const n = new T.Group(); n.scale.setScalar(k); bone.add(n); (rig.shown || (rig.shown = [])).push([set, n]); return n; };
      const hd = on(head, HS), face = solid(hd, p.head, skinM, 'face', l); if (p.hair) solid(hd, p.hair, material('hair', spec.hair[1]), 'hair', l); if (p.head.morphAttributes.position) rig.faces.push(face); if (p.brow) { const b = solid(hd, p.brow, material('hair', spec.hair[1]), 'brows', l); b.castShadow = false; rig.faces.push(b); }
      for (const s of sides) { const e = solid(hd, eyeGeometry(), eyeMaterial(spec.eyes), 'eye', l); e.position.set(s * p.H.ex, p.H.ey, p.H.ez); e.scale.setScalar(p.H.er); e.castShadow = false; rig.eyes.push(e); }
      sides.forEach((s, i) => { const hand = once(['hand', hands, s, B.limb, l].join('/'), () => finish(net(handField(hands, s, B.limb), [-.1, -.23, -.07].map(v => v * Math.max(1, B.limb * .85)), [.1, .03, .11].map(v => v * Math.max(1, B.limb * .85)), HANDCELL[l]), null, null)); solid(on(rig.arms[i].palm), hand, skinM, 'hand', l);
        const foot = once(['foot', s, !!spec.shoe, l].join('/'), () => finish(net(footField(s, !!spec.shoe), [-.08, -.1, -.1], [.08, .05, .22], HANDCELL[l] * 1.25), spec.shoe ? (x, y) => y < -.074 ? [.25, .23, .22] : [1, 1, 1] : null, null)); solid(on(rig.feet[i], 1 + (B.limb - 1) * .5), foot, spec.shoe ? material('leather', spec.shoe) : skinM, 'foot', l); });
    });
    // Solids follow the level the distance picks. A scene that never draws the LOD object (a still) sees the first.
    const sync = () => { for (const [set, n] of rig.shown) n.visible = set.visible; }; const upd = LODS.update; LODS.update = function (cam) { upd.call(this, cam); sync(); }; LODS.levels.forEach((e, i) => { e.object.visible = i === 0; }); sync();
    root.rig = rig; root.spec = spec; posed(root, pose, 0); if (expression) express(root, typeof expression === 'string' ? { [expression]: 1 } : expression); return root;
  }

  // ------------------------------------------------------------ poses
  // The weight goes over a foot: legs(…) sets both by where the ankles stand, and the body sinks as far as they need.
  const L1 = .4206, L2 = .4139;
  function legs(rig, drop, spots) {   // spots: [[x out, z, lift, toe up]...] of the ankles; drop: how far the hips sink
    const g = rig.g; g.position.y = -drop;
    spots.forEach(([ox, oz, lift = 0, toe = 0, turn = 0], i) => { const s = sides[i], h = rig.legs[i], y = -(.92 - drop - .088 - lift), z = oz, x = s * ox, side = Math.atan2(x, -y), len = Math.hypot(x, y), d = clamp(Math.hypot(len, z), .2, L1 + L2 - .0015), a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), b = pi - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), t = Math.atan2(z, len); h.rotation.order = 'ZYX'; h.rotation.set(-t - a + .038, turn * s, side); rig.knees[i].rotation.set(b - .129 + .0, 0, 0); rig.feet[i].rotation.set(t + a - b - .0 - toe + .09, 0, -side); });
  }
  // An arm at the side: clear of the hips of this build, the elbow behind. dx: nearer or farther out; z: forward.
  const hang = (r, i, dx, z) => { const s = sides[i], a = r.arms[i], out = Math.max(Math.abs(a.bindA[0]) + .075, r.build.hip + .062 * r.build.limb + .045) + dx, dy = Math.sqrt(Math.max(.01, .606 ** 2 - (out - Math.abs(a.bindA[0])) ** 2 - z * z)); a.reach(s * out, a.bindA[1] - dy, z, s * .35, 0, -1); };
  const POSES = {
    stand: (r, t) => { const b = Math.sin(t * 1.4); r.trunk.rotation.set(.01 + .006 * b, .05, .03); r.trunk.position.x = .012; legs(r, .004, [[.03, -.02], [.045, .045, 0, 0, .16]]); r.pelvis.rotation.z = -.0; hang(r, 0, -.035, .05); hang(r, 1, -.03, .085); r.head.rotation.set(.0, -.08, -.02); },
    bind: r => { legs(r, .002, [[.022, -.022], [.022, -.022]]); r.arms.forEach(a => a.reach(...a.bindW)); },
    walk: (r, t) => { const p = t * 5.2, S = Math.sin(p), foot = q => { const c = Math.cos(q), u = Math.max(0, -Math.sin(q)); return [.02, .27 * c, .085 * u, .32 * Math.max(0, c) * +(Math.sin(q) < .35) - .45 * smooth(-.6, -1, c)]; }; legs(r, .026 + .023 * Math.cos(2 * p), [foot(p), foot(p + pi)]); r.trunk.rotation.set(.05, .1 * Math.cos(p), .02 * S); hang(r, 0, -.03, .04 - .24 * Math.cos(p)); hang(r, 1, -.03, .04 + .24 * Math.cos(p)); r.head.rotation.set(-.03, -.08 * Math.cos(p), 0); },
    run: (r, t) => { const p = t * 9, foot = q => { const c = Math.cos(q), u = Math.max(0, -Math.sin(q)); return [.012, .38 * c - .06, .34 * u * (c < 0 ? 1 : .75), .2 * c]; }; legs(r, .075 + .035 * Math.cos(2 * p + .6), [foot(p), foot(p + pi)]); r.trunk.rotation.set(.24, .2 * Math.cos(p), 0); const c = Math.cos(p); r.arms[0].reach(-.24, .19 - .12 * c, .08 - .3 * c, -.6, -.6, -1); r.arms[1].reach(.24, .19 + .12 * c, .08 + .3 * c, .6, -.6, -1); r.head.rotation.set(-.2, -.16 * c, 0); },
    fight: (r, t) => { const b = Math.sin(t * 3); legs(r, .1 + .012 * b, [[.09, .2, 0, 0, .1], [.12, -.2, 0, 0, .5]]); r.trunk.rotation.set(.12, -.42, 0); r.arms[0].reach(-.12, .46 + .02 * b, .42, -1, -1, 0); r.arms[1].reach(.13, .45 - .02 * b, .25, 1, -1, -.2); r.head.rotation.set(-.05, .38, 0); },
    fly: (r, t) => { const b = Math.sin(t * 1.7); r.g.position.y = .35 + .03 * b; r.g.rotation.x = 1.05; r.legs[0].rotation.set(.1, 0, 0); r.legs[1].rotation.set(-.25, 0, 0); r.knees[1].rotation.x = .6; r.feet.forEach(f => { f.rotation.x = .9; }); r.arms[0].reach(-.3, .1, -.12); r.arms[1].reach(.2, 1.05, .16, 1, 0, 0); r.head.rotation.x = -.75; },
    crouch: r => { legs(r, .4, [[.1, .16, 0, 0, .3], [.12, -.12, .05, -.5, .4]]); r.trunk.rotation.set(.5, 0, 0); r.arms[0].reach(-.2, .1, .42); r.arms[1].reach(.22, .02, .36); r.head.rotation.x = -.4; }
  };
  function posed(fig, name, t = 0) {
    const r = fig.rig, p = POSES[name]; if (!p) throw new RangeError('Unknown pose ' + name); r.g.position.set(0, 0, 0); r.g.rotation.set(0, 0, 0); r.trunk.position.set(0, HIP, 0); for (const o of [r.trunk, r.head, r.pelvis, r.neck, ...r.legs, ...r.knees, ...r.feet]) { o.rotation.order = 'XYZ'; o.rotation.set(0, 0, 0); }
    p(r, t); r.neck.quaternion.identity().slerp(r.head.quaternion, .45); fig.updateMatrixWorld(true); return fig;
  }
  function express(fig, w = {}) { const names = Object.keys(EXPRESSIONS); for (const f of fig.rig.faces) names.forEach((n, i) => { f.morphTargetInfluences[i] = w[n] || 0; }); return fig; }
  function stats(fig) { const out = {}; const L = fig.children.find(o => o.name === 'levels'); L.levels.forEach((e, i) => { const s = out[i] = { tris: 0, verts: 0, draws: 0 }, add = o => { if (o.isMesh) { s.tris += o.geometry.index.count / 3; s.verts += o.geometry.attributes.position.count; s.draws++; } }; e.object.traverse(add); for (const [set, n] of fig.rig.shown) if (set === e.object) n.traverse(add); }); return out; }
  function release() { const free = v => { if (!v || typeof v !== 'object') return; if (v.dispose) v.dispose(); else if (!v.isObject3D) for (const c of Object.values(v)) if (c && typeof c === 'object' && (c.dispose || Array.isArray(c))) free(c); }; for (const v of kept.values()) free(v); kept.clear(); }
  return { figure, pose: posed, express, stats, release, CAST, BUILDS, FACE, WEAR, HAIR: Object.keys(HAIR), HANDS: Object.keys(CURL), POSES: Object.keys(POSES), EXPRESSIONS: Object.keys(EXPRESSIONS), FINISH: Object.keys(FINISH) };
})();
