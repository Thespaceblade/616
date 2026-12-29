// 616 | molten rock: creatures of cracked basalt over running lava, of any build, size and pose.
// Load after look.js and lib.js; an event scene lists 'core/molten.js' in its NEED (engine.js). dev/molten.html shows it.
//
//   const m = MOLTEN.creature(S, { body: 'titan', height: 22, pose: 'roar', intensity: 1, x, y, z, ry });
//   const m = await MOLTEN.creatureA(S, { ... });       the same in slices, for a builder that is async (engine.js K.slice)
//   const m = MOLTEN.wrap(S, object, { ... });          the same surface and fires on a model that is there already
//
// Options (all have defaults)
//   body         a name in MOLTEN.BODIES, or a body of your own (below)
//   height       metres, for the body as it stands in its rest pose
//   proportions  { group or joint: k | { long, thick } }, as in { arms: 1.3, head: { thick: .8 } }
//   pose         a name in body.poses, or { joint: [x, y, z] } in radians; { base: 'stand', armL: [...] } changes a named one
//   intensity    0 cold rock, 1 as designed, 2 about to come apart
//   effects      a factor on intensity for one thing: { glow, cracks, flow, deform, fire, embers, smoke, heat, drip, light }
//   plate        width of a rock plate as a share of the height      melt  how far the limbs run into each other
//   open         how much of the crust is gone everywhere, 0 to 1    pool  radius in heights of the lava it stands in (from its stance), 0 none
//   lights       how many point lights (0 to 2)      wind [x, z]     seed     tris  about how many the body gets     idle  sway, 0 to 1
// What comes back: { group, mesh, bones, lights, height, stats, set({ intensity, effects }), pose(p), lean({ joint: [x, y, z] }), update(t) }
//   set() is free at any time. pose() makes the surface again (a build, some tenths of a second). lean() turns joints a little
//   from the pose the surface was made in, by skinning, every frame if you like.
//
// A body is plain data. Lengths are shares of its height; it faces +z, its left is +x, its origin is the ground between its feet.
//   joints  { name: { in: parent, at: [x, y, z] } }     each in the frame of its parent, parents first
//   flesh   shapes in the frame of their joint (on), melted into one skin:
//             { on, a, b, r: [r0, r1] }                 a tapered limb          { on, ball: [x, y, z], r: [rx, ry, rz] }
//             { on, box: [x, y, z], r: [hx, hy, hz], round, turn }              any of them with cut: true is carved away
//             { on, geo: BufferGeometry, at, turn, size }                       a mesh of your own, carried by the joint
//   hot     { on, at, r, k }                            where the crust is open       groups  { name: /joints/ } for proportions
//   calm    { joint: 0 to 1 }                           how far the plates are kept from breaking up a fine shape (a face)
//   fire, drips  [{ on, at, k }]                        set places; more are found on the surface     sunk: true rises from the ground
//   poses   { name: { joint: [x, y, z] } }
//
// How it is made: the shapes, already posed, are one distance field; rock plates (a tiling block of 3D noise, `rock`) are cut
// into it, and it is meshed once. Every vertex keeps where it lies on the body at rest, so the shader reads the same block there:
// its cracks are the cracks of the mesh. One draw for the body and its pool, one each for flames with smoke and embers,
// for drips, and for the bent air. All motion is a function of t alone, so a still (engine.js freeze) is the same every time.
window.MOLTEN = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, LITE = () => !!window.LOOK && LOOK.state.tier !== 'full';
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

  // ---------- the block of rock: red how far to the nearest crack, green the plate's own number, blue and alpha noise
  const CELLS = 5, SKIN = 3;   // SKIN: triangles per cell of the shapes' own surface, measured
  let block = null;
  function* rock() {
    if (block) return block;
    const n = LITE() ? 64 : 96, data = new Uint8Array(n * n * n * 4), R = K.rng(616), C = CELLS;
    const px = new Float32Array(C * C * C * 4); for (let i = 0; i < px.length; i++) px[i] = R();
    const lattice = p => { const a = new Float32Array(p * p * p); for (let i = 0; i < a.length; i++) a[i] = R(); return { p, a }; };
    const L = [lattice(4), lattice(8), lattice(16), lattice(9), lattice(18), lattice(32)];
    const val = ({ p, a }, x, y, z) => {
      x *= p; y *= p; z *= p; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
      const i0 = i % p, i1 = (i + 1) % p, j0 = (j % p) * p, j1 = ((j + 1) % p) * p, k0 = (k % p) * p * p, k1 = ((k + 1) % p) * p * p, m = 1 - u;
      return ((a[i0 + j0 + k0] * m + a[i1 + j0 + k0] * u) * (1 - v) + (a[i0 + j1 + k0] * m + a[i1 + j1 + k0] * u) * v) * (1 - w) + ((a[i0 + j0 + k1] * m + a[i1 + j0 + k1] * u) * (1 - v) + (a[i0 + j1 + k1] * m + a[i1 + j1 + k1] * u) * v) * w;
    };
    const wrap = i => i < 0 ? i + C : i >= C ? i - C : i, N = new Float32Array(27 * 3);
    for (let c = 0, o = 0; c < n; c++) {
      for (let b = 0; b < n; b++) for (let a = 0; a < n; a++, o += 4) {
        const u = (a + .5) / n, v = (b + .5) / n, w = (c + .5) / n, x = u * C, y = v * C, z = w * C, ci = Math.floor(x), cj = Math.floor(y), ck = Math.floor(z);
        let best = 9, bi = 0, id = 0, m = 0;
        for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++, m += 3) {
          const q = (wrap(ci + i) + wrap(cj + j) * C + wrap(ck + k) * C * C) * 4;
          const dx = ci + i + .08 + .84 * px[q] - x, dy = cj + j + .08 + .84 * px[q + 1] - y, dz = ck + k + .08 + .84 * px[q + 2] - z, d = dx * dx + dy * dy + dz * dz;
          N[m] = dx; N[m + 1] = dy; N[m + 2] = dz; if (d < best) { best = d; bi = m; id = px[q + 3]; }
        }
        let e = 9; const ax = N[bi], ay = N[bi + 1], az = N[bi + 2];
        for (m = 0; m < 81; m += 3) { if (m === bi) continue; const ex = N[m] - ax, ey = N[m + 1] - ay, ez = N[m + 2] - az, l = Math.sqrt(ex * ex + ey * ey + ez * ez); e = Math.min(e, ((N[m] + ax) * ex + (N[m + 1] + ay) * ey + (N[m + 2] + az) * ez) * .5 / l); }
        data[o] = clamp(e / .6) * 255; data[o + 1] = id * 255;
        data[o + 2] = clamp((val(L[0], u, v, w) * .55 + val(L[1], u, v, w) * .29 + val(L[2], u, v, w) * .16 - .5) * 1.5 + .5) * 255;
        data[o + 3] = clamp((val(L[3], u, v, w) * .48 + val(L[4], u, v, w) * .3 + val(L[5], u, v, w) * .22 - .5) * 1.6 + .5) * 255;
      }
      yield;
    }
    const tex = new T.Data3DTexture(data, n, n, n); tex.format = T.RGBAFormat; tex.type = T.UnsignedByteType; tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.unpackAlignment = 1; tex.needsUpdate = true; K.shared(tex);
    // The block read as the GPU reads it: p in tiles, four numbers 0 to 1 into out.
    const read = (x, y, z, out) => {
      x = (x - Math.floor(x)) * n - .5; y = (y - Math.floor(y)) * n - .5; z = (z - Math.floor(z)) * n - .5; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k;
      const i0 = (i + n) % n * 4, i1 = (i + 1) % n * 4, j0 = (j + n) % n * n * 4, j1 = (j + 1) % n * n * 4, k0 = (k + n) % n * n * n * 4, k1 = (k + 1) % n * n * n * 4;
      const a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, d = u * v;
      for (let q = 0; q < 4; q++) out[q] = ((data[i0 + j0 + k0 + q] * a + data[i1 + j0 + k0 + q] * b + data[i0 + j1 + k0 + q] * c + data[i1 + j1 + k0 + q] * d) * (1 - w) + (data[i0 + j0 + k1 + q] * a + data[i1 + j0 + k1 + q] * b + data[i0 + j1 + k1 + q] * c + data[i1 + j1 + k1 + q] * d) * w) / 255;
      return out;
    };
    return block = { tex, read };
  }

  // The crust, in numbers the mesh and the shader share. e: 0 in a crack, 1 mid-plate. open: 0 closed crust, 1 a few islands left.
  const WARP = .11, W0 = .05, W1 = .5, wide = (open, k) => (W0 + (W1 - W0) * open) * k;
  const GLSL = `
    precision highp sampler3D;
    uniform sampler3D rockT; uniform float mTime, mFreq, mGlow, mCrack, mFlow, mSeed;
    vec3 bentAt( vec3 r ) { vec3 q = r * mFreq + mSeed; return q + ( vec3( texture( rockT, q * .61 + .17 ).ba, texture( rockT, q * .53 + .71 ).b ) - .5 ) * ${(WARP * 2).toFixed(3)}; }
    float gapOf( float open ) { return ( ${W0} + ${(W1 - W0).toFixed(3)} * clamp( open, 0., 1. ) ) * mCrack + 3. * max( open - 1.3, 0. ); }   // past 1.3 (an eye, a mouth) there is no crust at all
    // Light of rock at a temperature: 0 none, .3 dull red, .6 orange, 1 yellow, more: white hot.
    vec3 blaze( float t ) {
      vec3 c = mix( vec3( .16, .004, 0. ), vec3( 1.5, .115, .004 ), smoothstep( .08, .5, t ) );
      c = mix( c, vec3( 4.2, .72, .03 ), smoothstep( .45, .95, t ) ); c = mix( c, vec3( 7.5, 3., .45 ), smoothstep( .95, 1.6, t ) );
      return c * smoothstep( 0., .14, t );
    }`;

  // ---------- the bodies
  const LR = [['L', 1], ['R', -1]], both = f => LR.flatMap(([s, k]) => f(s, k)), pairs = f => Object.fromEntries(both(f));
  // the same turn for the other side
  const flip = a => [a[0], -a[1], -a[2]];
  const fingers = (on, k, n, len, r) => Array.from({ length: n }, (_, i) => { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0; return { on, a: [k * .01, -.05, u * .045], b: [k * -.012, -.05 - len * (1 - .18 * u * u), u * .062 + .012], r: [r, r * .62] }; });
  const BODIES = {
    // A giant: a boulder of a chest, small head sunk between the shoulders, forearms heavier than the arms.
    titan: {
      groups: { arms: /^(arm|fore|hand)/, legs: /^(leg|shin|foot)/, torso: /^(hips|waist|chest)/, head: /^(neck|head|jaw)/, hands: /^hand/ },
      calm: { head: .78, jaw: .8, handL: .35, handR: .35 },
      joints: { hips: { at: [0, .475, 0] }, waist: { in: 'hips', at: [0, .06, 0] }, chest: { in: 'waist', at: [0, .1, 0] }, neck: { in: 'chest', at: [0, .185, .055] }, head: { in: 'neck', at: [0, .03, .02] }, jaw: { in: 'head', at: [0, .012, .012] },
        ...pairs((s, k) => [['arm' + s, { in: 'chest', at: [k * .2, .145, 0] }], ['fore' + s, { in: 'arm' + s, at: [k * .02, -.2, 0] }], ['hand' + s, { in: 'fore' + s, at: [0, -.2, 0] }],
          ['leg' + s, { in: 'hips', at: [k * .092, -.035, 0] }], ['shin' + s, { in: 'leg' + s, at: [k * .012, -.2, 0] }], ['foot' + s, { in: 'shin' + s, at: [0, -.19, 0] }]]) },
      flesh: [
        { on: 'hips', ball: [0, 0, 0], r: [.125, .085, .095] }, { on: 'waist', ball: [0, .035, 0], r: [.115, .09, .09] },
        { on: 'chest', ball: [0, .075, -.005], r: [.185, .125, .125] }, { on: 'chest', ball: [.085, .1, .05], r: [.095, .075, .075] }, { on: 'chest', ball: [-.085, .1, .05], r: [.095, .075, .075] },
        { on: 'chest', ball: [0, .16, -.075], r: [.13, .09, .075] },   // the hump behind the neck
        { on: 'neck', a: [0, -.03, 0], b: [0, .04, .01], r: [.065, .055] },
        { on: 'head', ball: [0, .064, .004], r: [.06, .066, .068] }, ...both((s, k) => [{ on: 'head', box: [k * .028, .084, .062], r: [.026, .004, .02], round: .009, turn: [.3, 0, k * .36] }]), { on: 'head', a: [0, .075, .066], b: [0, .044, .082], r: [.011, .013] },   // skull, brow, nose
        { on: 'head', ball: [.043, .04, .045], r: [.02, .016, .026] }, { on: 'head', ball: [-.043, .04, .045], r: [.02, .016, .026] }, { on: 'head', a: [0, .112, .04], b: [0, .16, -.04], r: [.017, .006] },   // cheeks, a crest
        { on: 'jaw', ball: [0, -.012, .036], r: [.048, .02, .046] }, { on: 'jaw', ball: [0, -.016, .07], r: [.027, .016, .018] },
        { on: 'head', ball: [.026, .062, .074], r: [.022, .0115, .026], cut: true, turn: [0, 0, .42] }, { on: 'head', ball: [-.026, .062, .074], r: [.022, .0115, .026], cut: true, turn: [0, 0, -.42] },
        { on: 'head', ball: [0, .016, .074], r: [.034, .0085, .036], cut: true },
        ...both((s, k) => [
          { on: 'arm' + s, ball: [k * .012, .012, 0], r: [.088, .082, .085] }, { on: 'arm' + s, a: [k * .012, -.02, 0], b: [k * .02, -.18, 0], r: [.066, .052] },
          { on: 'fore' + s, a: [0, -.02, 0], b: [0, -.165, .004], r: [.056, .076] }, { on: 'fore' + s, ball: [k * .035, -.09, -.02], r: [.04, .075, .045] },
          { on: 'hand' + s, ball: [0, -.03, 0], r: [.052, .055, .068] }, ...fingers('hand' + s, k, 4, .07, .021), { on: 'hand' + s, a: [k * -.02, -.02, .06], b: [k * -.045, -.065, .085], r: [.021, .014] },
          { on: 'leg' + s, a: [0, 0, 0], b: [k * .012, -.18, 0], r: [.09, .064] }, { on: 'shin' + s, a: [0, 0, 0], b: [0, -.165, 0], r: [.063, .07] }, { on: 'shin' + s, ball: [0, .005, .035], r: [.045, .045, .04] },
          { on: 'foot' + s, box: [0, -.022, .03], r: [.052, .012, .085], round: .02 }]) ],
      hot: [{ on: 'chest', at: [0, .05, .12], r: .085, k: .5 }, { on: 'jaw', at: [0, .01, .05], r: .027, k: 1.35 }, { on: 'head', at: [.026, .061, .066], r: .0195, k: 2 }, { on: 'head', at: [-.026, .061, .066], r: .0195, k: 2 }, { on: 'waist', at: [0, 0, .08], r: .06, k: .25 },
        ...both((s, k) => [{ on: 'arm' + s, at: [k * .02, .075, -.02], r: .05, k: .5 }, { on: 'hand' + s, at: [0, -.075, .01], r: .07, k: .4 }, { on: 'fore' + s, at: [0, 0, 0], r: .06, k: .22 }, { on: 'shin' + s, at: [0, 0, 0], r: .06, k: .2 }, { on: 'foot' + s, at: [0, -.03, .03], r: .07, k: .5 }])],
      fire: [{ on: 'armL', at: [.03, .085, -.02], k: 1.25 }, { on: 'armR', at: [-.03, .085, -.02], k: 1.25 }, { on: 'chest', at: [0, .23, -.08], k: 1.1 }, { on: 'head', at: [0, .115, -.01], k: .8 }, { on: 'handL', at: [0, -.02, 0], k: .8 }, { on: 'handR', at: [0, -.02, 0], k: .8 }],
      drips: [{ on: 'jaw', at: [.012, -.02, .06] }, { on: 'handL', at: [0, -.12, .02] }, { on: 'handR', at: [0, -.12, .02] }, { on: 'foreL', at: [.04, -.12, -.02] }, { on: 'foreR', at: [-.04, -.12, -.02] }],
      poses: {
        rest: {},
        stand: { chest: [.12, 0, 0], neck: [-.05, 0, 0], armL: [.08, 0, .32], armR: [.08, 0, -.32], foreL: [-.42, 0, -.12], foreR: [-.42, 0, .12], legL: [-.08, 0, .1], legR: [.06, 0, -.1], shinL: [.14, 0, -.06], shinR: [.1, 0, .06] },
        roar: { hips: [-.05, 0, 0], waist: [-.12, 0, 0], chest: [-.1, 0, 0], neck: [.05, 0, 0], head: [-.02, 0, 0], jaw: [.55, 0, 0], armL: [-.35, .2, 1.32], armR: [-.35, -.2, -1.32], foreL: [-.55, 0, .75], foreR: [-.55, 0, -.75], handL: [-.2, 0, .3], handR: [-.2, 0, -.3], legL: [-.2, .2, .22], legR: [.12, -.2, -.22], shinL: [.32, 0, -.12], shinR: [.18, 0, .12] },
        stride: { hips: [.1, .1, 0], waist: [.06, .1, 0], chest: [.14, .16, 0], neck: [-.2, -.2, 0], armL: [.55, 0, .22], armR: [-.75, 0, -.2], foreL: [-.4, 0, 0], foreR: [-.75, 0, 0], legL: [-.72, 0, .06], shinL: [.5, 0, 0], footL: [.08, 0, 0], legR: [.42, 0, -.05], shinR: [.42, 0, 0], footR: [.1, 0, 0] },
        smash: { hips: [.3, 0, 0], waist: [.28, .12, 0], chest: [.34, .22, 0], neck: [-.45, -.1, 0], jaw: [.4, 0, 0], armL: [-1.02, .1, .2], foreL: [-.25, 0, 0], armR: [-2.55, 0, -.35], foreR: [-.75, 0, 0], legL: [-.85, 0, .22], shinL: [.75, 0, 0], footL: [-.2, 0, 0], legR: [.06, 0, -.3], shinR: [.24, 0, .1], footR: [-.42, 0, 0] },
      },
    },
    // A beast on four legs, plated along the back, with a tail.
    beast: {
      groups: { legs: /^(leg|shin|paw)/, tail: /^tail/, head: /^(neck|head|jaw)/, torso: /^(hips|chest)/ }, calm: { head: .7, jaw: .75, pawFL: .3, pawFR: .3, pawBL: .3, pawBR: .3 },
      joints: { hips: { at: [0, .66, -.42] }, chest: { in: 'hips', at: [0, .03, .62] }, neck: { in: 'chest', at: [0, .07, .2] }, head: { in: 'neck', at: [0, .02, .2] }, jaw: { in: 'head', at: [0, -.045, .03] },
        tail1: { in: 'hips', at: [0, .03, -.2] }, tail2: { in: 'tail1', at: [0, -.02, -.27] }, tail3: { in: 'tail2', at: [0, 0, -.27] },
        ...pairs((s, k) => [['legF' + s, { in: 'chest', at: [k * .2, -.06, .04] }], ['shinF' + s, { in: 'legF' + s, at: [k * .03, -.27, -.04] }], ['pawF' + s, { in: 'shinF' + s, at: [0, -.27, .05] }],
          ['legB' + s, { in: 'hips', at: [k * .17, -.04, 0] }], ['shinB' + s, { in: 'legB' + s, at: [k * .03, -.26, .08] }], ['pawB' + s, { in: 'shinB' + s, at: [0, -.27, -.07] }]]) },
      flesh: [
        { on: 'hips', ball: [0, 0, .02], r: [.19, .18, .25] }, { on: 'hips', a: [0, .02, .1], b: [0, .03, .5], r: [.18, .22] }, { on: 'chest', ball: [0, .02, 0], r: [.24, .25, .26] }, { on: 'chest', ball: [0, .19, -.06], r: [.17, .12, .2] },
        { on: 'neck', a: [0, 0, -.04], b: [0, .02, .16], r: [.16, .12] }, { on: 'head', ball: [0, .03, .05], r: [.105, .085, .14] }, { on: 'head', a: [0, .012, .12], b: [0, -.012, .3], r: [.066, .038] }, { on: 'head', a: [0, .085, -.02], b: [0, .045, .16], r: [.05, .028] }, { on: 'jaw', a: [0, -.03, 0], b: [0, -.03, .25], r: [.055, .026] }, ...both((s, k) => [{ on: 'head', a: [k * .034, -.03, .25], b: [k * .037, -.064, .262], r: [.014, .004] }, { on: 'jaw', a: [k * .026, -.01, .2], b: [k * .029, .012, .208], r: [.011, .003] }]),
        { on: 'head', ball: [.066, .052, .13], r: [.024, .011, .028], cut: true, turn: [0, 0, .5] }, { on: 'head', ball: [-.066, .052, .13], r: [.024, .011, .028], cut: true, turn: [0, 0, -.5] },
        ...[[-.3, .1], [-.12, .13], [.06, .15], [.24, .14]].map(([z, h]) => ({ on: 'hips', a: [0, .17, z + .16], b: [0, .19 + h, z + .08], r: [.06, .02] })),
        { on: 'tail1', a: [0, 0, .06], b: [0, -.02, -.25], r: [.12, .08] }, { on: 'tail2', a: [0, 0, 0], b: [0, 0, -.25], r: [.08, .055] }, { on: 'tail3', a: [0, 0, 0], b: [0, .02, -.24], r: [.055, .02] }, { on: 'tail3', ball: [0, .03, -.24], r: [.07, .06, .08] },
        ...both((s, k) => [...['F', 'B'].flatMap(e => [{ on: 'leg' + e + s, a: [0, .02, 0], b: [k * .03, -.25, e === 'F' ? -.035 : .07], r: [e === 'F' ? .12 : .125, .075] }, { on: 'shin' + e + s, a: [0, 0, 0], b: [0, -.25, e === 'F' ? .045 : -.06], r: [.075, .062] },
          { on: 'paw' + e + s, ball: [0, -.02, .04], r: [.085, .05, .11] }, ...[-1, 0, 1].map(t => ({ on: 'paw' + e + s, a: [t * .045, -.03, .1], b: [t * .06, -.045, .17], r: [.03, .014] }))]), { on: 'head', a: [k * .07, .08, -.02], b: [k * .15, .15, -.12], r: [.04, .03] }, { on: 'head', a: [k * .15, .15, -.12], b: [k * .15, .25, -.27], r: [.03, .007] }]) ],
      hot: [{ on: 'jaw', at: [0, .02, .13], r: .055, k: 1.2 }, { on: 'head', at: [.062, .052, .125], r: .03, k: 2 }, { on: 'head', at: [-.062, .052, .125], r: .03, k: 2 }, { on: 'chest', at: [0, -.2, .08], r: .13, k: .55 }, { on: 'hips', at: [0, -.15, .2], r: .13, k: .45 }, { on: 'hips', at: [0, .2, .25], r: .1, k: .4 }, { on: 'tail3', at: [0, .03, -.25], r: .09, k: .6 },
        ...both((s) => ['F', 'B'].flatMap(e => [{ on: 'shin' + e + s, at: [0, 0, 0], r: .07, k: .25 }, { on: 'paw' + e + s, at: [0, -.04, .08], r: .08, k: .35 }]))],
      fire: [{ on: 'chest', at: [0, .28, -.1], k: 1.3 }, { on: 'hips', at: [0, .2, .1], k: 1.1 }, { on: 'tail3', at: [0, .07, -.24], k: 1.2 }, { on: 'head', at: [0, .09, 0], k: .8 }],
      drips: [{ on: 'jaw', at: [.03, -.06, .16] }, { on: 'jaw', at: [-.02, -.06, .1] }, { on: 'chest', at: [.05, -.22, 0] }, { on: 'hips', at: [-.05, -.15, .2] }],
      poses: {
        rest: {}, stand: { neck: [-.1, 0, 0], tail1: [.35, .2, 0], tail2: [-.2, .3, 0], tail3: [-.35, .3, 0] },
        stalk: { chest: [.16, .1, 0], neck: [-.05, .2, 0], head: [.05, .1, 0], jaw: [.35, 0, 0], legFL: [-.65, 0, .1], shinFL: [.55, 0, 0], legFR: [.4, 0, -.1], shinFR: [-.12, 0, 0], legBL: [.45, 0, .08], legBR: [-.35, 0, -.08], shinBR: [.12, 0, 0], tail1: [.4, -.4, 0], tail2: [-.4, -.35, 0], tail3: [-.45, -.3, 0] },
        rear: { hips: [-.85, 0, 0], chest: [-.12, 0, 0], neck: [.35, 0, 0], head: [.25, 0, 0], jaw: [.6, 0, 0], legFL: [-.6, 0, .3], shinFL: [1., 0, 0], legFR: [-.2, 0, -.3], shinFR: [.9, 0, 0], legBL: [.75, 0, .15], legBR: [.65, 0, -.15], shinBL: [.1, 0, 0], shinBR: [.2, 0, 0], tail1: [.55, .1, 0], tail2: [.12, .2, 0], tail3: [-.2, .2, 0] },
      },
    },
    // A serpent out of a pool of lava: no legs, nothing below the ground.
    serpent: {
      sunk: true, groups: { neck: /^s\d/, head: /^(head|jaw)/ }, calm: { head: .75, jaw: .8, s6: .3 },
      joints: { s0: { at: [0, -.06, 0] }, ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => ['s' + i, { in: 's' + (i - 1), at: [0, .15, 0] }])), head: { in: 's6', at: [0, .1, .01] }, jaw: { in: 'head', at: [0, -.01, .02] } },
      flesh: [...[0, 1, 2, 3, 4, 5, 6].map(i => ({ on: 's' + i, a: [0, 0, 0], b: [0, i === 6 ? .09 : .15, 0], r: [.125 - i * .0095, .1155 - i * .0095] })), ...[1, 2, 3, 4, 5, 6].map(i => ({ on: 's' + i, a: [0, .04, -.08 + i * .006], b: [0, .1, -.155 + i * .01], r: [.035, .012] })),
        { on: 'head', ball: [0, .03, .03], r: [.075, .055, .095] }, { on: 'head', a: [0, .025, .08], b: [0, .012, .17], r: [.052, .034] }, { on: 'jaw', a: [0, -.02, .0], b: [0, -.026, .13], r: [.045, .025] },
        ...both((s, k) => [{ on: 'head', ball: [k * .045, .052, .09], r: [.019, .012, .022], cut: true }, { on: 'head', a: [k * .05, .06, -.01], b: [k * .1, .13, -.11], r: [.028, .009] }, { on: 'head', a: [k * .03, .0, .15], b: [k * .032, -.045, .16], r: [.009, .003] }])],
      hot: [{ on: 'jaw', at: [0, .008, .07], r: .04, k: 1.3 }, { on: 'head', at: [.043, .052, .085], r: .02, k: 2 }, { on: 'head', at: [-.043, .052, .085], r: .02, k: 2 }, { on: 's0', at: [0, .04, 0], r: .13, k: .85 }, { on: 's2', at: [0, .05, .1], r: .08, k: .35 }, { on: 's4', at: [0, .05, .09], r: .08, k: .4 }, { on: 's6', at: [0, 0, .07], r: .055, k: .5 }],
      fire: [{ on: 'head', at: [0, .085, -.03], k: 1 }, { on: 's5', at: [0, .1, -.12], k: .9 }, { on: 's3', at: [0, .1, -.13], k: 1 }, { on: 's1', at: [.12, .05, 0], k: 1.2 }, { on: 's1', at: [-.12, .05, -.04], k: 1.2 }],
      drips: [{ on: 'jaw', at: [.015, -.045, .11] }, { on: 'jaw', at: [-.02, -.045, .05] }, { on: 's5', at: [0, 0, .07] }],
      poses: { rest: {}, rise: { s1: [-.18, 0, .1], s2: [-.2, 0, .08], s3: [.05, 0, -.05], s4: [.35, 0, -.1], s5: [.45, 0, -.1], s6: [.35, 0, 0], head: [.1, 0, 0], jaw: [.5, 0, 0] },
        strike: { s1: [.25, 0, 0], s2: [.35, .1, 0], s3: [.3, .1, 0], s4: [.05, 0, 0], s5: [-.15, 0, 0], s6: [.0, 0, 0], head: [.35, 0, 0], jaw: [.75, 0, 0] } },
    },
  };

  // ---------- a body, sized and posed
  const e1 = new T.Euler(), q1 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);
  const turned = a => q1.setFromEuler(e1.set(...(a || [0, 0, 0]))).clone();
  function poseOf(body, p) {
    if (typeof p === 'string') { if (!body.poses?.[p]) throw new Error('MOLTEN: no pose ' + p); return body.poses[p]; }
    return p ? { ...(p.base ? poseOf(body, p.base) : {}), ...p } : body.poses?.stand || {};
  }
  function build(body, o) {
    const P = o.proportions || {}, names = Object.keys(body.joints), J = names.map(name => {
      let long = 1, thick = 1;
      for (const k in P) if (k === name || body.groups?.[k]?.test(name)) { const v = P[k]; long *= v.long ?? (+v || 1); thick *= v.thick ?? (+v || 1); }
      return { name, long, thick };
    }), at = Object.fromEntries(names.map((n, i) => [n, i])), pose = poseOf(body, o.pose);
    for (const k in pose) if (k !== 'base' && !(k in at)) console.warn('MOLTEN: no joint', k);
    const rest = [], posed = [];
    J.forEach((j, i) => {
      const d = body.joints[j.name], up = d.in != null ? at[d.in] : -1; if (d.in != null && !(up < i)) throw new Error('MOLTEN: joint ' + j.name + ' comes before its parent ' + d.in);
      j.up = up; j.at = new T.Vector3(...d.at).multiplyScalar(up < 0 ? 1 : J[up].long); j.q = turned(pose[j.name]);
      rest[i] = new T.Matrix4().compose(j.at, new T.Quaternion(), ONE); posed[i] = new T.Matrix4().compose(j.at, j.q, ONE);
      if (up >= 0) { rest[i].premultiply(rest[up]); posed[i].premultiply(posed[up]); }
    });
    // The shapes, flat: 0 a limb, 1 a ball, 2 a box; its place undone (12 numbers), then its sizes.
    const shapes = [], own = [], lo = new T.Vector3(9, 9, 9), hi = lo.clone().negate(), all = lo.clone(), top = hi.clone();
    for (const f of body.flesh) {
      const i = at[f.on]; if (i == null) throw new Error('MOLTEN: no joint ' + f.on);
      const { long: l, thick: k } = J[i], put = a => a.map(v => v * l);
      if (f.geo) { own.push({ geo: f.geo, i, m: new T.Matrix4().compose(new T.Vector3(...put(f.at || [0, 0, 0])), turned(f.turn), v1.setScalar((f.size ?? 1) * k)) }); continue; }
      const kind = f.a ? 0 : f.ball ? 1 : 2, m = posed[i].clone(), s = { kind, i, cut: !!f.cut, b: null, r: null };
      if (kind === 0) { s.a = put(f.a); s.b = put(f.b); s.r = f.r.map(v => v * k); }
      else { m.multiply(new T.Matrix4().compose(v1.set(...put(f.ball || f.box)), turned(f.turn), ONE)); s.r = f.r.map(v => v * k); s.round = (f.round || 0) * k; }
      s.inv = m.clone().invert().elements; shapes.push(s);
      if (s.cut) continue;
      const pts = kind === 0 ? [[s.a, s.r[0]], [s.b, s.r[1]]] : null, big = kind ? Math.max(...s.r) + s.round : 0;
      for (const [M, a, b] of [[m, lo, hi], [rest[i], all, top]]) {
        const E = M.elements, grow = (x, y, z) => { a.min(v2.set(x, y, z)); b.max(v2); };
        if (pts) for (const [p, r] of pts) { v1.set(...p).applyMatrix4(M); grow(v1.x - r, v1.y - r, v1.z - r); grow(v1.x + r, v1.y + r, v1.z + r); }
        else { const c = v1.setFromMatrixPosition(M === m ? m : new T.Matrix4().makeTranslation(...put(f.ball || f.box)).premultiply(M)).clone(), h = [0, 1, 2].map(q => Math.min(big * 1.75, Math.abs(E[q]) * s.r[0] + Math.abs(E[q + 4]) * s.r[1] + Math.abs(E[q + 8]) * s.r[2] + s.round)); grow(c.x - h[0], c.y - h[1], c.z - h[2]); grow(c.x + h[0], c.y + h[1], c.z + h[2]); }
      }
    }
    for (const w of own) { w.geo.computeBoundingBox(); const b = w.geo.boundingBox.clone().applyMatrix4(w.m.clone().premultiply(posed[w.i])); lo.min(b.min); hi.max(b.max); }
    // It stands on what is lowest in this pose (a body that rises from the ground stays where it is).
    const drop = body.sunk ? 0 : -lo.y;
    if (drop) { const D = new T.Matrix4().makeTranslation(0, drop, 0), U = new T.Matrix4().makeTranslation(0, -drop, 0); for (const m of posed) m.premultiply(D); for (const s of shapes) s.inv = new T.Matrix4().fromArray(s.inv).multiply(U).elements; lo.y += drop; hi.y += drop; J.forEach(j => { if (j.up < 0) j.at.y += drop; }); }
    // From where a point of a joint is now to where it was at rest.
    const back = posed.map((m, i) => rest[i].clone().multiply(m.clone().invert()).elements);
    const spots = list => (list || []).filter(h => h.on in at).map(h => { const i = at[h.on]; return { i, k: h.k ?? 1, r: (h.r || 0) * Math.max(J[i].thick, .6), local: new T.Vector3(...h.at).multiplyScalar(J[i].long), p: new T.Vector3(...h.at).multiplyScalar(J[i].long).applyMatrix4(posed[i]) }; });
    return { body, J, at, rest, posed, back, shapes, own, lo, hi, hot: spots(body.hot), fire: spots(body.fire), drips: spots(body.drips) };
  }

  // ---------- its surface
  function* mesh(F, o, B) {
    const { shapes, back, J, hot } = F, calm = J.map(j => 1 - (F.body.calm?.[j.name] || 0)), bend = J.map(j => Math.min(1, 2 * Math.acos(Math.min(1, Math.abs(j.q.w))) / .9)), thin = shapes.filter(s => !s.cut).map(s => s.kind ? Math.min(...s.r) + (s.round || 0) : (s.r[0] + s.r[1]) / 2), solid = shapes.filter(s => !s.cut), cuts = shapes.filter(s => s.cut), nj = J.length;
    const k = .017 * o.melt, kw = .045, freq = 1 / (o.plate * CELLS), seed = o.seedAt, deep = .115 * o.plate + .002, lift = .19 * o.plate, lump = .4 * o.plate, reach = (deep + lift + lump) * o.rough + .006;
    const dist = (s, x, y, z) => {
      const m = s.inv, a = m[0] * x + m[4] * y + m[8] * z + m[12], b = m[1] * x + m[5] * y + m[9] * z + m[13], c = m[2] * x + m[6] * y + m[10] * z + m[14], r = s.r;
      if (s.kind === 0) {
        const p = s.a, q = s.b, ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], X = a - p[0], Y = b - p[1], Z = c - p[2], t = clamp((X * ux + Y * uy + Z * uz) / (ux * ux + uy * uy + uz * uz + 1e-12));
        return len(X - ux * t, Y - uy * t, Z - uz * t) - r[0] - (r[1] - r[0]) * t;
      }
      if (s.kind === 1) { const A = a / r[0], D = b / r[1], E = c / r[2], k0 = len(A, D, E), k1 = len(A / r[0], D / r[1], E / r[2]); return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1; }
      const X = Math.abs(a) - r[0], Y = Math.abs(b) - r[1], Z = Math.abs(c) - r[2]; return len(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - s.round;
    };
    // The field at a point: how far outside, where that is at rest (R), how open the crust is there, the joints' shares (W).
    const D = new Float64Array(solid.length), W = new Float64Array(nj), R = [0, 0, 0], s0 = [0, 0, 0, 0], s1 = [0, 0, 0, 0], s2 = [0, 0, 0, 0]; let open = 0, strain = 0, bold = 1, body = 1;
    function plain(x, y, z, list) {
      let m = 9; for (const i of list) { const d = D[i] = dist(solid[i], x, y, z); if (d < m) m = d; }
      let sum = 0; for (const i of list) sum += Math.exp((m - D[i]) / k); m -= k * Math.log(sum) * .8;
      for (const c of cuts) { const d = -dist(c, x, y, z); if (d > m) m = d; }
      return m;
    }
    function place(x, y, z, list) {
      let m = 9; for (const i of list) if (D[i] < m) m = D[i];
      W.fill(0); let sum = 0, most = 0, tr = 0, turn = 0; for (const i of list) { const w = Math.exp((m - D[i]) / kw * 3); W[solid[i].i] += w; sum += w; tr += w * thin[i]; }
      body = clamp(tr / sum / (.85 * o.plate), .3, 1);
      R[0] = R[1] = R[2] = 0;
      for (let j = 0; j < nj; j++) { if (W[j] < 1e-5) continue; const w = W[j] /= sum, b = back[j]; if (w > most) most = w; if (w > .12 && bend[j] > turn) turn = bend[j]; R[0] += w * (b[0] * x + b[4] * y + b[8] * z + b[12]); R[1] += w * (b[1] * x + b[5] * y + b[9] * z + b[13]); R[2] += w * (b[2] * x + b[6] * y + b[10] * z + b[14]); }
      strain = (1 - most) * turn; bold = 0; for (let j = 0; j < nj; j++) bold += W[j] * calm[j];
      let h = (o.open + .5 * strain) * bold; for (const s of hot) { const d = len(x - s.p.x, y - s.p.y, z - s.p.z) / s.r; if (d < 1.6) h += s.k * (1 - ss(.35, 1.6, d)); }
      return h;
    }
    // Plates stand out of the crust, each at a height of its own; where it is open they are few and what lies between is smooth.
    function relief() {
      const x = R[0] * freq + seed, y = R[1] * freq + seed, z = R[2] * freq + seed, rd = B.read;
      rd(x * .61 + .17, y * .61 + .17, z * .61 + .17, s0); rd(x * .53 + .71, y * .53 + .71, z * .53 + .71, s1);
      rd(x + (s0[2] - .5) * WARP * 2, y + (s0[3] - .5) * WARP * 2, z + (s1[2] - .5) * WARP * 2, s2);
      const patch = ss(.66, .8, s1[2]) * .3 * bold; open = clamp(open + patch, 0, 1.6);
      const w = wide(Math.min(open, 1), o.cracks), g = ss(w * .35, w + .17, s2[0]);
      return ((g - 1) * deep + g * (s2[1] - .45) * lift * (1 - .4 * Math.min(open, 1)) + (s0[2] - .5) * lump) * o.rough * bold * body;
    }

    // Points on a grid, worked out only near the surface: blocks of 8 whose middle is too far from it get a sign and no more.
    // Cells small enough for the triangles asked for, by the skin the shapes have between them.
    const skin = solid.reduce((a, s) => { const r = s.r; return a + (s.kind === 0 ? PI * (r[0] + r[1]) * len(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]) + PI * (r[0] * r[0] + r[1] * r[1]) : 4 * PI * ((r[0] * r[1] + r[1] * r[2] + r[0] * r[2]) / 3) * (s.kind === 2 ? 1.7 : 1)); }, 0);
    const h = clamp(Math.sqrt(skin * SKIN / o.tris), 1 / 320, 1 / 36), pad = reach + 2.5 * h, lo = F.lo.clone().subScalar(pad), hi = F.hi.clone().addScalar(pad); if (F.body.sunk) lo.y = Math.max(lo.y, -.05);
    const Q = 8, nx = Math.ceil((hi.x - lo.x) / h / Q) * Q + 1, ny = Math.ceil((hi.y - lo.y) / h / Q) * Q + 1, nz = Math.ceil((hi.z - lo.z) / h / Q) * Q + 1, V = new Float32Array(nx * ny * nz).fill(1), near = [], every = solid.map((_, i) => i), half = Q * h * .5 * Math.sqrt(3);
    for (let c = 0; c < nz - 1; c += Q) {
      for (let b = 0; b < ny - 1; b += Q) for (let a = 0; a < nx - 1; a += Q) {
        const x = lo.x + (a + Q / 2) * h, y = lo.y + (b + Q / 2) * h, z = lo.z + (c + Q / 2) * h, d = plain(x, y, z, every);
        const far = Math.abs(d) > half * 1.35 + reach + h, list = far ? null : every.filter(i => D[i] < d + half * 2.7 + .12); if (!far) near.push([a, b, c, list]);
        for (let q = c; q < c + Q; q++) for (let p = b; p < b + Q; p++) { let i = a + p * nx + q * nx * ny; for (let n = 0; n < Q; n++, i++) {
          if (far) { V[i] = d; continue; }
          const X = lo.x + (a + n) * h, Y = lo.y + p * h, Z = lo.z + q * h, v = plain(X, Y, Z, list);
          if (Math.abs(v) > reach + 2 * h) V[i] = v; else { open = place(X, Y, Z, list); V[i] = v - relief(); }
        } }
      }
      yield;
    }
    // Surface nets: a vertex in every cell the surface passes through, a face across every edge it crosses.
    const pos = [], cell = new Int32Array(V.length).fill(-1), from = [], sy = nx, sz = nx * ny, corner = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v8 = new Float64Array(8);
    for (const [a, b, c, list] of near) for (let q = c; q < c + Q; q++) for (let p = b; p < b + Q; p++) for (let n = a; n < a + Q; n++) {
      const i = n + p * sy + q * sz; let m = 0; for (let e = 0; e < 8; e++) { v8[e] = V[i + corner[e]]; if (v8[e] < 0) m |= 1 << e; }
      if (!m || m === 255) continue;
      let x = 0, y = 0, z = 0, k = 0;
      for (const [s, t] of EDGE) { if ((v8[s] < 0) === (v8[t] < 0)) continue; const u = v8[s] / (v8[s] - v8[t]); x += (s & 1) + ((t & 1) - (s & 1)) * u; y += (s >> 1 & 1) + ((t >> 1 & 1) - (s >> 1 & 1)) * u; z += (s >> 2 & 1) + ((t >> 2 & 1) - (s >> 2 & 1)) * u; k++; }
      cell[i] = pos.length / 3; from.push(list); pos.push(lo.x + (n + x / k) * h, lo.y + (p + y / k) * h, lo.z + (q + z / k) * h);
    }
    yield;
    const idx = [], face = (a, b, c, d, out) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (out) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
    for (const [a, b, c] of near) for (let q = Math.max(1, c); q < c + Q; q++) for (let p = Math.max(1, b); p < b + Q; p++) for (let n = Math.max(1, a); n < a + Q; n++) {
      const i = n + p * sy + q * sz, u = V[i] < 0;
      if (u !== V[i + 1] < 0) face(cell[i - sy - sz], cell[i - sz], cell[i], cell[i - sy], u);
      if (u !== V[i + sy] < 0) face(cell[i - 1 - sz], cell[i - 1], cell[i], cell[i - sz], u);
      if (u !== V[i + sz] < 0) face(cell[i - 1 - sy], cell[i - sy], cell[i], cell[i - 1], u);
    }
    yield;
    // What each vertex knows: its place at rest; how open, how strained, 0, 1 if it lies in the pool; and its joints.
    const G = { pos, idx, rest: [], molt: [], si: [], sw: [] }, order = [];
    for (let i = 0; i < from.length; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; plain(x, y, z, from[i]); open = place(x, y, z, from[i]); relief();
      G.rest.push(R[0], R[1], R[2]); G.molt.push(open, strain, 0, 0); joints(G, W, order);
      if (!(i & 4095)) yield;
    }
    return G;
  }
  function joints(G, W, order) {
    order.length = 0; for (let j = 0; j < W.length; j++) if (W[j] > .01) order.push(j); order.sort((a, b) => W[b] - W[a]); if (!order.length) order.push(0);
    let s = 0; for (let q = 0; q < 4; q++) s += q < order.length ? W[order[q]] : 0;
    for (let q = 0; q < 4; q++) { G.si.push(q < order.length ? order[q] : 0); G.sw.push(q < order.length ? s ? W[order[q]] / s : 1 : 0); }
  }
  // A mesh somebody else made, on a joint: the plates raise its vertices as far as it has any (corners that share a point move together).
  function graft(G, g, m, j, toRest, o, B) {
    const P = g.attributes.position, N = g.attributes.normal || (g = g.clone(), g.computeVertexNormals(), g.attributes.normal), n3 = new T.Matrix3().getNormalMatrix(m), base = G.pos.length / 3, sum = new Map(), key = i => `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`;
    for (let i = 0; i < P.count; i++) { const k = key(i), v = sum.get(k) || new T.Vector3(); sum.set(k, v.add(v1.fromBufferAttribute(N, i))); }
    for (let i = 0; i < P.count; i++) {
      v1.fromBufferAttribute(P, i).applyMatrix4(m); v2.copy(v1).applyMatrix4(toRest); const c = crust(v2, o.open, o, B), n = sum.get(key(i)).clone().applyMatrix3(n3).normalize(); v1.addScaledVector(n, c.up);
      G.pos.push(v1.x, v1.y, v1.z); G.rest.push(v2.x, v2.y, v2.z); G.molt.push(c.open, 0, 0, 0); G.si.push(j, 0, 0, 0); G.sw.push(1, 0, 0, 0);
    }
    const turn = m.determinant() < 0, I = g.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2; G.idx.push(base + a, base + (turn ? c : b), base + (turn ? b : c)); }
  }
  function crust(r, open, o, B) {
    const f = 1 / (o.plate * CELLS), x = r.x * f + o.seedAt, y = r.y * f + o.seedAt, z = r.z * f + o.seedAt, a = B.read(x * .61 + .17, y * .61 + .17, z * .61 + .17, [0, 0, 0, 0]), b = B.read(x * .53 + .71, y * .53 + .71, z * .53 + .71, [0, 0, 0, 0]), c = B.read(x + (a[2] - .5) * WARP * 2, y + (a[3] - .5) * WARP * 2, z + (b[2] - .5) * WARP * 2, [0, 0, 0, 0]);
    open = clamp(open + ss(.66, .8, b[2]) * .3, 0, 1.6); const w = wide(Math.min(open, 1), o.cracks), g = ss(w * .35, w + .17, c[0]);
    return { open, up: ((g - 1) * (.115 * o.plate + .002) + g * (c[1] - .45) * .19 * o.plate + (a[2] - .5) * .4 * o.plate) * o.rough };
  }
  // The lava it stands in: thick and bright in the middle, crusted over toward an uneven rim.
  function pool(G, r, cx, cz, o, B) {
    const rings = LITE() ? 18 : 30, seg = LITE() ? 64 : 110, base = G.pos.length / 3, s = [0, 0, 0, 0], p = new T.Vector3();
    for (let j = 0; j <= rings; j++) for (let i = 0; i < seg; i++) {
      const a = i / seg * PI * 2, u = j / rings; B.read(Math.cos(a) * .21 + o.seedAt, .3, Math.sin(a) * .21 + .5, s); const R = r * u * (.62 + .5 * s[2] + .28 * s[3]);
      p.set(Math.cos(a) * R, 0, Math.sin(a) * R); const c = crust(p, .98 - .95 * ss(.25, .95, u), o, B), y = .014 * (1 - u ** 5) + c.up * .55 * (1 - .4 * u) - .012 * u ** 6;
      G.pos.push(cx + p.x, j === rings ? -.02 : y, cz + p.z); G.rest.push(p.x, 0, p.z); G.molt.push(c.open, u, 0, 1); G.si.push(0, 0, 0, 0); G.sw.push(1, 0, 0, 0);
      if (j) { const b = base + (j - 1) * seg, d = base + j * seg, n = (i + 1) % seg; G.idx.push(b + i, d + n, d + i, b + i, b + n, d + n); }
    }
  }
  function geometry(G, H) {
    const g = new T.BufferGeometry(), n = G.pos.length / 3; for (let i = 0; i < G.pos.length; i++) G.pos[i] *= H;
    g.setAttribute('position', new T.Float32BufferAttribute(G.pos, 3)); g.setIndex(n > 65535 ? new T.Uint32BufferAttribute(G.idx, 1) : new T.Uint16BufferAttribute(G.idx, 1)); g.computeVertexNormals();
    g.setAttribute('aRest', new T.Float32BufferAttribute(G.rest, 3)); g.setAttribute('aMolt', new T.Float32BufferAttribute(G.molt, 4));
    if (G.si.length) { g.setAttribute('skinIndex', new T.Uint16BufferAttribute(G.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(G.sw, 4)); }
    return g;
  }

  // ---------- what it is made of
  function rockMaterial(U) {
    const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, metalness: 0 });
    m.name = 'Molten rock'; m.userData.keep = true;   // never merged with others (lib.js batch): the shader knows its own mesh
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = `attribute vec3 aRest; attribute vec4 aMolt; varying vec3 vRest, vRun; varying vec4 vMolt; uniform float mHeave, mH, mWrap;
        ${GLSL}
        ` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vRest = aRest; vMolt = aMolt;
          { // the melt swells and sinks, and here and there a blister comes up
            float n = textureLod( rockT, aRest * mFreq * .43 + vec3( 0., - mTime * .021, mTime * .013 ), 0. ).b, b = textureLod( rockT, aRest * mFreq * .8 + mTime * .035, 0. ).a, o = min( aMolt.x, 1. );
            transformed += objectNormal * mH * mHeave * ( ( n - .5 ) * ( .006 + .016 * o ) + .017 * o * smoothstep( .66, .86, b ) ) * ( 1. - .6 * aMolt.w ); }`)
        .replace('#include <project_vertex>', `vRun = mWrap > .5 ? aRest : transformed / mH; if ( aMolt.w > .5 ) vRun.y = - length( aRest.xz );   // down the body, and outward in the pool
          #include <project_vertex>`);
      sh.fragmentShader = `varying vec3 vRest, vRun; varying vec4 vMolt; uniform float mAsh, mH;
        ${GLSL}
        float mGap, mSand, mFine; vec4 mE, mGr;
        // Height of the crust at a point of the body, and the plate, crack and grain there.
        float crustAt( vec3 r, float gap, out vec4 e, out vec4 gr ) {
          vec3 q = bentAt( r ); e = texture( rockT, q ); gr = texture( rockT, q * 3.7 + .31 );
          float sand = texture( rockT, r * mFreq * 12.7 + .6 ).a; mSand = sand; float up = smoothstep( gap * .4, gap + .13, e.r ), in2 = smoothstep( .02, .2, gr.r );
          // every plate, and every chip of one, leans its own way
          vec3 t1 = fract( e.g * vec3( 7.1, 13.7, 23.3 ) ) - .5, t2 = fract( gr.g * vec3( 5.3, 11.9, 19.1 ) ) - .5;
          return up * ( .6 + .5 * e.g + .3 * gr.b + .22 * gr.a + dot( t1, q ) * 5. * smoothstep( .04, .2, e.r ) * ( 1. - smoothstep( .004, .009, mFine ) ) + dot( t2, q ) * 9. * in2 * ( 1. - smoothstep( .0008, .0024, mFine ) ) + .16 * sand ) - .3 * ( 1. - in2 ) * up; }
        ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          float mOpen = vMolt.x, mUp;
          mGap = gapOf( mOpen ); mFine = max( length( dFdx( vRest ) ), length( dFdy( vRest ) ) ) * mFreq;   // tiles to a pixel
          float mHt = crustAt( vRest, mGap, mE, mGr );
          float mSoot = smoothstep( mGap, mGap + .3, mE.r );   // burnt black along the cracks, greyer mid-plate
          vec3 mRock = mix( vec3( .013, .013, .014 ), mix( vec3( .042, .045, .05 ), vec3( .086, .084, .084 ), mE.g * mE.g ), mSoot * ( .3 + .7 * mGr.b ) ) * ( .55 + .9 * mSand );
          diffuseColor.rgb *= mRock;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = clamp( .98 - .36 * mE.g * smoothstep( .35, .8, mGr.a ) + .25 * ( mSand - .5 ) + .3 * smoothstep( .001, .005, mFine ), .5, 1. );`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { // the crust's own relief, finer than the mesh; gone where a pixel covers more than it
            vec3 dx = dFdx( vRest ), dy = dFdy( vRest ); vec4 a, b; float far = max( 1., .0042 / max( mFine, 1e-6 ) );   // close up, a step wide enough for the block to tell two points apart
            float hx = ( crustAt( vRest + dx * far, mGap, a, b ) - mHt ) / far, hy = ( crustAt( vRest + dy * far, mGap, a, b ) - mHt ) / far, k = mH / mFreq * .036 * ( 1. - .75 * smoothstep( .002, .012, mFine ) );
            vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 ) * faceDirection;
            normal = normalize( abs( det ) * normal - sign( det ) * ( hx * k * r1 + hy * k * r2 ) ); }
          mUp = smoothstep( .35, .95, ( vec4( normal, 0. ) * viewMatrix ).y );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .15, .15, .152 ) * ( .5 + .8 * mSand ), mAsh * mUp * mSoot * smoothstep( .35, .7, mGr.b ) );   // ash lies where it can`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          {
            // Cracks: molten where the plate ends. A pixel that covers a whole crack still gets its share.
            float aa = max( fwidth( mE.r ), .012 ), gap = mGap * ( .86 + .4 * ( mGr.a - .5 ) ), melt = 1. - smoothstep( gap - aa, gap + aa, mE.r );
            float run = mTime * mFlow; vec3 q = vRun * mFreq;
            float f1 = texture( rockT, vec3( q.x * 1.1, q.y * .42 + run * .055, q.z * 1.1 ) + mSeed ).b, f2 = texture( rockT, vec3( q.x * 2.7, q.y * .95 + run * .15, q.z * 2.7 ) + ( f1 - .5 ) * .25 ).a;
            float mid = 1. - clamp( mE.r / max( gap, 1e-3 ), 0., 1. ), o = min( mOpen, 1.3 );
            float heat = .42 + .36 * mid + .2 * o + ( f1 - .5 ) * .85 + ( f2 - .5 ) * .75;
            float raft = smoothstep( .5, .66, f1 * .45 + f2 * .4 + mGr.b * .15 ) * smoothstep( .3, .7, mOpen ) * ( 1. - .7 * smoothstep( 1.05, 1.35, mOpen ) );   // skins of cooled rock riding on it
            heat *= 1. - .74 * raft;
            heat *= .9 + .14 * sin( mTime * 1.1 + vRest.y * 11. + mE.g * 6. );
            float edge = max( mE.r - gap, 0. );
            vec3 glow = blaze( heat * ( .55 + .45 * min( mGlow, 1.6 ) ) ) * melt;
            // Hairline cracks in the plates, hot only near the melt; and the rock beside a crack lit by it.
            float hair = ( 1. - smoothstep( .0, .055 + aa * 2., mGr.r ) ) * smoothstep( .26, .0, edge - .2 * mOpen ) * ( 1. - melt );
            glow += blaze( .12 + .5 * exp( - edge * 7. ) ) * hair * .45 * smoothstep( .4, .62, mGr.b + .25 * mOpen );
            glow += vec3( 1., .13, .012 ) * ( .3 * exp( - edge * 16. ) + .022 * exp( - edge * 4. ) ) * ( 1. - melt ) * ( .35 + .65 * o );
            totalEmissiveRadiance += glow * mGlow;
            diffuseColor.rgb *= 1. - .8 * melt * min( mGlow, 1. );
          }`);
    };
    m.customProgramCacheKey = () => 'nyc-molten';
    return m;
  }
  const FOGV = 'varying float vFar;', FOGF = `uniform vec3 fogColor; uniform float fogNear, fogFar; varying float vFar;
    vec3 hazed( vec3 c, float a ) { return mix( c, fogColor * a, smoothstep( fogNear, fogFar, vFar ) ); }`;
  const FOG = () => ({ fogColor: { value: new T.Color(0) }, fogNear: { value: 1e6 }, fogFar: { value: 2e6 }, fogDensity: { value: 0 } });
  // Colours here are light, premultiplied, so one draw can both cover (smoke) and add (fire).
  const over = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true, fog: true };
  const MAX = 18, MAXD = 14, LOGV = '\n#include <logdepthbuf_vertex>\n', LOGF = '\n#include <logdepthbuf_fragment>\n';

  // Smoke, flames, embers: quads in one draw, in that order. aKind 0, 1, 2; aBy the place it comes from; aR its own four numbers.
  function plume(U, H, o) {
    const lite = LITE(), n = lite ? { smoke: 44, tongues: 2, embers: 70 } : { smoke: 110, tongues: 4, embers: 190 }, R = K.rng(77 + o.seed), kind = [], r = [];
    const add = (k, i) => { kind.push(k, i % MAX); r.push(R(), R(), R(), R()); };
    for (let i = 0; i < n.smoke; i++) add(0, i % 7); for (let i = 0; i < MAX * n.tongues; i++) add(1, i); for (let i = 0; i < n.embers; i++) add(2, i);
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aKind', new T.InstancedBufferAttribute(new Float32Array(kind), 2)); g.setAttribute('aR', new T.InstancedBufferAttribute(new Float32Array(r), 4)); g.instanceCount = kind.length / 2;
    const m = new T.ShaderMaterial({ ...over, uniforms: { ...FOG(), ...U }, vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      attribute vec2 aKind; attribute vec4 aR; varying vec2 vQ; varying vec4 vA, vB; ${FOGV}
      uniform vec4 src[ ${MAX} ]; uniform float mTime, mH, mFire, mSmoke, mEmber, mPx; uniform vec2 mWind;
      vec3 rise( vec3 p, float u, float s, float wide ) { return p + mH * vec3( mWind.x * u * u + wide * u * sin( aR.z * 40. + u * ( 5. + 6. * aR.w ) ), s * u, mWind.y * u * u + wide * u * cos( aR.y * 40. + u * ( 4. + 7. * aR.x ) ) ); }
      void main() {
        vec4 S = src[ int( aKind.y ) ]; vQ = position.xy; vB = vec4( aKind.x, aR.x, aR.y, S.w ); vec4 mv; float dead = step( S.w, .001 );
        if ( aKind.x < .5 ) {        // smoke: up off the fires, spreading and thinning
          float u = fract( aR.x + mTime * ( .045 + .03 * aR.w ) ), size = mH * ( .04 + .23 * pow( u, .75 ) ) * ( .7 + .6 * aR.z );
          vec3 p = rise( S.xyz, u, 1.05 + .5 * aR.w, .07 ); mv = modelViewMatrix * vec4( p, 1. );
          float a = aR.y * 6.3 + ( aR.z - .5 ) * mTime * .35, c = cos( a ), s = sin( a ); mv.xy += mat2( c, s, - s, c ) * position.xy * size;
          vA = vec4( u, smoothstep( 0., .1, u ) * pow( 1. - u, 1.25 ) * mSmoke * min( S.w, 1.2 ), .5 + .5 * ( c * position.y + s * position.x ), 0. ); dead += step( mSmoke, .001 );
        } else if ( aKind.x < 1.5 ) { // a tongue of flame, standing on its place
          float beat = .72 + .28 * sin( mTime * ( 7. + 5. * aR.x ) + aR.y * 40. ) * sin( mTime * ( 3.1 + 2. * aR.z ) + aR.w * 30. ), k = S.w * mFire, tall = mH * .14 * k * ( .55 + .75 * aR.w ) * beat, w = mH * .034 * ( .6 + .4 * k ) * ( .75 + .6 * aR.x );
          vec3 p = S.xyz + mH * .026 * vec3( aR.x - .5, -.35, aR.z - .5 ) * ( .6 + k ); mv = modelViewMatrix * vec4( p, 1. );
          vec3 up = normalize( ( modelViewMatrix * vec4( mWind.x * .8, 1., mWind.y * .8, 0. ) ).xyz ), side = normalize( cross( up, vec3( 0., 0., 1. ) ) );
          float y = position.y * .5 + .5; mv.xyz += side * position.x * w + up * y * tall; mv.z += mH * .012;
          vA = vec4( y, clamp( k, 0., 1.4 ), aR.z * 17., mTime * ( .8 + .5 * aR.y ) ); dead += step( mFire, .001 );
        } else {                     // an ember, drawn out along its way
          float u = fract( aR.x + mTime * ( .13 + .2 * aR.w ) ), s = .5 + .75 * aR.z; vec4 a = modelViewMatrix * vec4( rise( S.xyz, u, s, .2 ), 1. ), b = modelViewMatrix * vec4( rise( S.xyz, u + .012, s, .2 ), 1. );
          vec2 d = b.xy - a.xy; float l = length( d ); d = l > 1e-5 ? d / l : vec2( 0., 1. ); float r = max( mH * .0017 * ( .5 + aR.y ), - a.z * mPx * .75 );
          mv = a; mv.xy += d * position.y * ( r + l * .5 ) + vec2( d.y, - d.x ) * position.x * r;
          vA = vec4( u, ( 1. - u ) * ( .55 + .45 * sin( mTime * ( 9. + 9. * aR.y ) + aR.w * 50. ) ), 0., 0. ); dead += step( mEmber, aR.y * .5 + fract( aR.x * 7. ) * .5 + .001 );
        }
        vFar = - mv.z; gl_Position = dead > 0. ? vec4( 2., 2., 2., 1. ) : projectionMatrix * mv; ${LOGV}
      }`, fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      ${GLSL}
      varying vec2 vQ; varying vec4 vA, vB; uniform vec3 mAir; ${FOGF}
      void main() { ${LOGF}
        vec3 c; float a;
        if ( vB.x < .5 ) {
          float r = length( vQ ); vec3 q = vec3( vQ * .16 + vB.yz * 3., vA.x * .3 + vB.z ); float n = texture( rockT, q ).b * .62 + texture( rockT, q * 2.3 + .4 ).a * .38;
          a = smoothstep( 1., .15, r + ( .5 - n ) * 1.5 ) * vA.y * .8; if ( a < .004 ) discard;
          float lit = pow( 1. - vA.x, 9. ) * mGlow;   // the fire under it
          c = ( mAir * ( .35 + .75 * n ) * ( .55 + .5 * vA.z ) + vec3( .9, .17, .025 ) * lit * ( 1. - n ) * .3 ) * a;
        } else if ( vB.x < 1.5 ) {
          float y = vA.x, x = vQ.x; vec3 q = vec3( x * .16 + vA.z, y * .2 - vA.w * .42, vA.z * .37 ); float n = texture( rockT, q ).b, k = texture( rockT, vec3( q.x * 2.1, y * .36 - vA.w * .85, q.z ) ).a;
          x += ( n - .5 ) * 1.7 * y; float w = mix( .6, .08, y * y ) * sqrt( clamp( y * 4.5, 0., 1. ) ), body = 1. - smoothstep( w * .25, w + .1, abs( x ) );
          float d = body * smoothstep( 1., .45, y + ( .5 - k ) * 1.35 ) * smoothstep( .0, .24, y ); if ( d < .01 ) discard;
          float t = d * ( 1.25 - .75 * y ) * ( .7 + .6 * k );
          c = ( vec3( 1.5, .17, .008 ) * d + vec3( 1.7, .62, .05 ) * smoothstep( .4, .95, t ) + vec3( .9, .8, .3 ) * smoothstep( .85, 1.2, t ) ) * vA.y; a = d * .35;
        } else {
          float r = length( vQ ), d = smoothstep( 1., .1, r ); a = 0.; c = blaze( .45 + .85 * ( 1. - vA.x ) ) * d * d * vA.y * 1.5;
        }
        gl_FragColor = vec4( hazed( c, a ), a ); ${K.OUT}
      }` });
    m.name = 'Molten fire'; const p = new T.Mesh(g, m); p.frustumCulled = false; p.renderOrder = 6; p.name = 'Fire, smoke and embers'; p.userData.noContact = p.userData.keep = true; return p;
  }
  // Lava that lets go: a thread at each place, and drops falling from it to the ground.
  function drops(U, H, o) {
    const g = new T.InstancedBufferGeometry(), s = new T.IcosahedronGeometry(1, 1), R = K.rng(41 + o.seed), a = [], r = [], each = LITE() ? 3 : 5; g.setAttribute('position', s.attributes.position); g.setAttribute('normal', s.attributes.normal);
    for (let i = 0; i < MAXD; i++) for (let j = 0; j < each; j++) { a.push(i, j ? 1 : 0); r.push(R(), R(), R()); }
    g.setAttribute('aKind', new T.InstancedBufferAttribute(new Float32Array(a), 2)); g.setAttribute('aR', new T.InstancedBufferAttribute(new Float32Array(r), 3)); g.instanceCount = r.length / 3;
    const m = new T.ShaderMaterial({ fog: true, uniforms: { ...FOG(), ...U }, vertexShader: `#include <common>
      #include <logdepthbuf_pars_vertex>
      attribute vec2 aKind; attribute vec3 aR; uniform vec4 dsrc[ ${MAXD} ]; uniform float mTime, mH, mDrip; varying float vT; varying vec3 vN; ${FOGV}
      void main() {
        vec4 S = dsrc[ int( aKind.x ) ]; vec3 p = position; float k = S.w * step( aR.z * .999, mDrip ), w = mH * .0031 * ( .6 + .8 * aR.y );
        if ( aKind.y < .5 ) {      // the thread: fat at its foot, longer until it breaks
          float u = fract( aR.x + mTime * .23 ), l = mH * ( .012 + .05 * u * u ); float y = p.y * .5 + .5;
          p = S.xyz + vec3( p.x * w * mix( 1.15, .5, y ), ( y - 1. ) * l + .004 * mH, p.z * w * mix( 1.15, .5, y ) ); vT = 1.05;
        } else {                   // a drop, falling as things fall
          float per = 1.4 + 1.8 * aR.y, t = fract( aR.x + mTime / per ) * per, y = S.y - .055 * mH - 4.9 * t * t, tail = 1. + min( t * 1.6, 3. ); k *= step( 0., y );
          p = vec3( S.x, y, S.z ) + p * w * vec3( 1., tail, 1. ) * .85; vT = 1.05 - .3 * t;
        }
        vN = normalize( normalMatrix * normal ); vec4 mv = modelViewMatrix * vec4( p, 1. ); vFar = - mv.z; gl_Position = k > .001 ? projectionMatrix * mv : vec4( 2., 2., 2., 1. ); ${LOGV}
      }`, fragmentShader: `#include <common>
      #include <logdepthbuf_pars_fragment>
      ${GLSL}
      varying float vT; varying vec3 vN; ${FOGF}
      void main() { ${LOGF} gl_FragColor = vec4( hazed( blaze( vT * ( .6 + .5 * clamp( vN.z, 0., 1. ) ) ) * min( mGlow, 1.3 ), 1. ), 1. ); ${K.OUT} }` });
    m.name = 'Molten drops'; const d = new T.Mesh(g, m); d.frustumCulled = false; d.name = 'Lava drops'; d.userData.noContact = d.userData.keep = true; return d;
  }
  // Hot air: a few wide panes over the body that only move what is seen through them (look.js warp).
  function haze(U, H, o, spots) {
    const g = new T.InstancedBufferGeometry(), a = spots.flatMap(s => s); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aAt', new T.InstancedBufferAttribute(new Float32Array(a), 4)); g.instanceCount = spots.length;
    const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { ...U, tDepth: { value: null }, wPx: { value: new T.Vector2() }, wZ: { value: new T.Vector2() } },
      vertexShader: `attribute vec4 aAt; uniform float mH, mTime; varying vec2 vQ; varying vec3 vK;
      void main() { vQ = position.xy; vec4 mv = modelViewMatrix * vec4( aAt.xyz * mH, 1. ); vK = vec3( mH * projectionMatrix[ 1 ][ 1 ] / max( - mv.z, 1e-3 ) * .5, - mv.z, aAt.x * 3. + aAt.y * 5. ); mv.xy += position.xy * aAt.w * mH * vec2( .72, 1.1 ); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `${GLSL}
      varying vec2 vQ; varying vec3 vK; uniform float mHeat, mH; uniform sampler2D tDepth; uniform vec2 wPx, wZ;
      void main() {
        float z = wZ.x / ( wZ.y - texture2D( tDepth, gl_FragCoord.xy * wPx ).x ), r = length( vQ ), a = pow( clamp( 1. - r, 0., 1. ), 1.2 ) * smoothstep( vK.y - .12 * mH, vK.y + .1 * mH, z ) * smoothstep( -1., -.4, vQ.y + 1. - r );
        vec3 q = vec3( vQ.x * .55, vQ.y * .32 - mTime * .16, vK.z ); vec2 n = vec2( texture( rockT, q ).b + .5 * texture( rockT, q * 2.6 + .3 ).a, texture( rockT, q + vec3( .37, .11, .5 ) ).b + .5 * texture( rockT, q * 2.6 + .8 ).a ) - .75;
        gl_FragColor = vec4( n * a * mHeat * vK.x * .021, 0., 0. );
      }` });
    m.name = 'Molten heat'; const h = new T.Mesh(g, m); h.frustumCulled = false; h.name = 'Hot air'; return h;
  }

  // ---------- places on the surface for fire (where it is open and faces up) and for drips (under it), spread out
  function pickSpots(g, H, calm, want, test) {
    const P = g.attributes.position, N = g.attributes.normal, M = g.attributes.aMolt, SI = g.attributes.skinIndex, c = [];
    for (let i = 0; i < P.count; i += 3) { const s = M.getW(i) || SI && calm?.[SI.getX(i)] > .5 ? 0 : test(M.getX(i), N.getY(i), P.getY(i) / H); if (s > 0) c.push([i, s]); }
    const out = [], v = new T.Vector3(), gap = c.map(() => 9);
    while (out.length < want && c.length) {
      let b = -1, best = 0; for (let q = 0; q < c.length; q++) { const s = c[q][1] * Math.min(gap[q], .5); if (s > best) { best = s; b = q; } }
      if (b < 0 || out.length && gap[b] < .045) break;
      const i = c[b][0], p = new T.Vector3().fromBufferAttribute(P, i); out.push({ i: SI ? SI.getX(i) : -1, p: p.clone().divideScalar(H), k: .45 + .55 * Math.min(1, c[b][1]) });
      for (let q = 0; q < c.length; q++) gap[q] = Math.min(gap[q], v.fromBufferAttribute(P, c[q][0]).distanceTo(p) / H);
    }
    return out;
  }

  const KEYS = ['glow', 'cracks', 'flow', 'deform', 'fire', 'embers', 'smoke', 'heat', 'drip', 'light'];
  function options(o, H) {
    const lite = LITE();
    return { ...o, seed: o.seed || 0, seedAt: ((o.seed || 0) * .371) % 1, intensity: o.intensity ?? 1, effects: { ...(o.effects || {}) }, melt: o.melt ?? 1, open: o.open ?? .06, rough: (o.effects?.deform ?? 1), cracks: clamp(o.effects?.cracks ?? 1, .3, 2),
      plate: o.plate ?? clamp(.074 * Math.pow(20 / H, .3), .05, .14), tris: clamp(o.tris ?? (lite ? 34000 : 90000), 6000, 400000), pool: o.pool ?? .4, lights: clamp(o.lights ?? 2, 0, 2) | 0, wind: o.wind || [.22, -.08], idle: o.idle ?? 1 };
  }
  // The rest of it, the same for a made body and a wrapped model: uniforms, fires, drips, heat, light, and the handle.
  function dress(S, group, H, o, B) {
    const u = v => ({ value: v }), U = { rockT: u(B.tex), mTime: u(0), mH: u(H), mFreq: u(1 / (o.plate * CELLS)), mSeed: u(o.seedAt), mGlow: u(1), mCrack: u(1), mFlow: u(1), mAsh: u(.55), mWrap: u(0), mHeave: u(1), mFire: u(1), mSmoke: u(1), mEmber: u(1), mDrip: u(1), mHeat: u(1), mPx: u(.001), mWind: u(new T.Vector2(...o.wind)), mAir: u(new T.Color(.02, .02, .02)),
      src: u(Array.from({ length: MAX }, () => new T.Vector4())), dsrc: u(Array.from({ length: MAXD }, () => new T.Vector4())) };
    const material = rockMaterial(U), fire = plume(U, H, o), drip = drops(U, H, o), lights = []; group.add(fire, drip);
    fire.onBeforeRender = (r, s, cam) => { U.mPx.value = 2 / (cam.projectionMatrix.elements[5] * Math.max(1, r.getDrawingBufferSize(size).y)); };
    for (let i = 0; i < o.lights; i++) { const l = new T.PointLight('#ff6a1e', 1, H * (i ? 1.5 : 2.6), 1.5); group.add(l); lights.push(l); }
    let hot = null;
    const h = { group, material, lights, height: H, options: o, uniforms: U,
      set(p = {}) {
        if (p.intensity != null) o.intensity = Math.max(0, p.intensity); Object.assign(o.effects, p.effects || {});
        const I = o.intensity, f = Object.fromEntries(KEYS.map(k => [k, I * (o.effects[k] ?? 1)]));
        U.mGlow.value = f.glow <= 1 ? f.glow : 1 + (f.glow - 1) * .55; U.mCrack.value = clamp(.72 + .28 * I, .6, 1.4) * clamp(o.effects.cracks ?? 1, .3, 2); U.mFlow.value = f.flow; U.mHeave.value = f.deform; U.mAsh.value = .5 * clamp(1.5 - .5 * I, .4, 1.6);
        U.mFire.value = Math.min(1.7, f.fire); U.mSmoke.value = Math.min(1.5, f.smoke); U.mEmber.value = f.embers * .62; U.mDrip.value = f.drip * .8; U.mHeat.value = f.heat; h.power = f.light; if (hot) hot.visible = f.heat > 0;
        if (h.lamps) h.update(U.mTime.value); window.NYC?.redraw?.(); return h;
      },
      // Fires, drips, light and hot air, put where F says; each { i: joint or -1, p: place in heights, k }.
      place(F) {
        h.fires = F.fire.slice(0, MAX); h.falls = F.drips.slice(0, MAXD); h.lamps = F.lamps;
        if (hot) { hot.parent?.remove(hot); hot.geometry.dispose(); hot.material.dispose(); hot = null; }
        if (window.LOOK?.warp && F.haze.length) { hot = haze(U, H, o, F.haze); hot.matrixAutoUpdate = false; hot.onBeforeRender = () => { hot.matrixWorld.copy(group.matrixWorld); let on = !!group.parent; for (let p = group; p; p = p.parent) on = on && p.visible; U.mHeat.value = on ? o.intensity * (o.effects.heat ?? 1) : 0; }; LOOK.warp(S, hot); hot.visible = o.intensity * (o.effects.heat ?? 1) > 0; }
      },
      where(s, out) { const b = s.i >= 0 && h.bones?.[s.i]; return b && s.local ? out.copy(s.local).multiplyScalar(H).applyMatrix4(b.matrixWorld).applyMatrix4(inv) : out.copy(s.p).multiplyScalar(H); },
      update(t) {
        U.mTime.value = t; h.sway?.(t); group.updateWorldMatrix(true, false); if (h.bones) h.bones[0].updateMatrixWorld(true); inv.copy(group.matrixWorld).invert();
        U.src.value.forEach((v, i) => { const s = h.fires[i % Math.max(1, h.fires.length)]; if (!s) return v.set(0, 0, 0, 0); h.where(s, v1); v.set(v1.x, v1.y, v1.z, s.k); });
        U.dsrc.value.forEach((v, i) => { const s = h.falls[i]; if (!s) return v.set(0, 0, 0, 0); h.where(s, v1); v.set(v1.x, v1.y, v1.z, s.k); });
        const f = 1 + .07 * Math.sin(t * 6.1) + .05 * Math.sin(t * 13.7 + 1); lights.forEach((l, i) => { h.where(h.lamps[i], l.position); l.intensity = h.power * (i ? 1.5 : 2.2) * f; });
        // Smoke shows by the light of the scene it stands in.
        const a = U.mAir.value.setRGB(.009, .0082, .008), hm = S.hemiLight, sn = S.sunLight; if (hm) a.add(air.copy(hm.color).multiplyScalar(hm.intensity * .05)); if (sn) a.add(air.copy(sn.color).multiplyScalar(sn.intensity * .028));
      } };
    return h;
  }
  const size = new T.Vector2(), inv = new T.Matrix4(), air = new T.Color();

  function* creatureParts(S, opts = {}) {
    const H = opts.height || 20, body = typeof opts.body === 'object' ? opts.body : BODIES[opts.body || 'titan']; if (!body) throw new Error('MOLTEN: no body ' + opts.body);
    const t0 = performance.now(), B = yield* rock(), o = options(opts, H);
    const group = new T.Group(); group.name = 'Molten creature'; group.position.set(o.x || 0, o.y || 0, o.z || 0); group.rotation.y = o.ry || 0;
    const h = dress(S, group, H, o, B); let sway = [];
    function* make() {
      const F = build(body, o), G = yield* mesh(F, o, B);
      for (const w of F.own) graft(G, w.geo, w.m.clone().premultiply(F.posed[w.i]), w.i, new T.Matrix4().fromArray(F.back[w.i]), o, B);
      let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (let i = 0; i < G.pos.length; i += 3) if (G.pos[i + 1] < .05) { x0 = Math.min(x0, G.pos[i]); x1 = Math.max(x1, G.pos[i]); z0 = Math.min(z0, G.pos[i + 2]); z1 = Math.max(z1, G.pos[i + 2]); }
      const sunk = F.body.sunk || x0 > x1, cx = sunk ? 0 : (x0 + x1) / 2, cz = sunk ? 0 : (z0 + z1) / 2; if (opts.pool == null) o.pool = sunk ? .5 : clamp(len(x1 - x0, 0, z1 - z0) * .5 + .12, .3, .8);   // under what touches the ground
      if (o.pool > 0) pool(G, o.pool, cx, cz, o, B);
      yield;
      const g = geometry(G, H), bones = F.J.map((j, i) => { const b = new T.Bone(); b.name = j.name; b.position.copy(j.at).multiplyScalar(H); b.quaternion.copy(j.q); return b; });
      F.J.forEach((j, i) => { if (j.up >= 0) bones[j.up].add(bones[i]); });
      // The pool hangs on a bone of its own: the first joint may sway, the ground does not.
      const still = new T.Bone(); still.name = 'ground'; const last = bones.length, M = g.attributes.aMolt, X = g.attributes.skinIndex; for (let i = 0; i < M.count; i++) if (M.getW(i) > .5) X.setX(i, last);
      const roots = bones.filter((b, i) => F.J[i].up < 0), all = [...bones, still]; for (const b of roots) b.updateMatrixWorld(true); still.updateMatrixWorld(true);
      if (h.mesh) { group.remove(h.mesh, h.root); h.mesh.geometry.dispose(); h.mesh.skeleton.dispose(); }
      const m = h.mesh = new T.SkinnedMesh(g, h.material); m.name = 'Molten body'; m.castShadow = m.receiveShadow = true; m.userData.keep = true;
      m.bind(new T.Skeleton(all), new T.Matrix4()); h.root = new T.Group(); h.root.add(...roots, still); group.add(m, h.root); h.bones = bones; h.root.updateWorldMatrix(true, true);
      h.joints = F.at; h.built = F.J.map(j => j.q.clone()); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.06; g.computeBoundingBox();
      const local = s => { if (!s.local) s.local = s.p.clone().applyMatrix4(new T.Matrix4().copy(F.posed[s.i]).invert()); return s; }, lite = LITE(), calm = F.J.map(j => body.calm?.[j.name] || 0);   // no fire in a face but where the body says
      const P = g.attributes.position, sit = s => { let b = -1, near = .09 * H; const p = s.p.clone().multiplyScalar(H); for (let i = 0; i < P.count; i++) { if (M.getW(i) > .5) continue; const d = len(P.getX(i) - p.x, P.getY(i) - p.y, P.getZ(i) - p.z); if (d < near) { near = d; b = i; } } if (b >= 0) { s.p.fromBufferAttribute(P, b).divideScalar(H); s.local = null; } return s; };
      const fire = F.fire.map(sit).concat(pickSpots(g, H, calm, lite ? 5 : 9, (open, ny, y) => open > .4 && ny > .15 && y > .1 ? (open + .3) * (ny + .4) * .6 : 0)).map(local), drips = F.drips.map(sit).concat(pickSpots(g, H, calm, lite ? 4 : 8, (open, ny, y) => open > .34 && ny < -.45 && y > .16 ? open : 0)).map(local);
      const pools = o.pool > 0 ? [0, 1, 2, 3].map(i => { const a = i * 2.4 + o.seed, r = o.pool * (.35 + .12 * (i % 2)); return { i: -1, p: new T.Vector3(cx + Math.cos(a) * r, .012, cz + Math.sin(a) * r), k: .55 }; }) : [];
      const w = F.hi.x - F.lo.x, top = F.hi.y, chest = F.hot.find(s => s.r > .08) || { p: new T.Vector3(cx, top * .6, cz) };
      h.place({ fire: fire.slice(0, MAX - pools.length).concat(pools), drips, lamps: [{ i: -1, p: new T.Vector3(chest.p.x * .5, Math.max(.3, chest.p.y * .92), F.hi.z + .2) }, { i: -1, p: new T.Vector3(cx, .13, F.hi.z * .4 + .12) }],
        haze: [[cx, top * .55, cz, .42 + w * .25], [cx, top * 1.0, cz, .36 + w * .2], [cx + o.wind[0] * .4, top * 1.4, cz + o.wind[1] * .4, .34 + w * .15], [cx, .1, cz, .3 + o.pool * .6]] });
      sway = F.J.map((j, i) => { const n = (i * 2.399 + o.seed) % 6.28, a = /^(leg|shin|foot|paw|hips)/.test(j.name) ? 0 : .02 + .012 * (i % 3); return [bones[i], h.built[i], a, n]; }); h.leans = {};
      h.stats = { tris: g.index.count / 3, verts: g.attributes.position.count, ms: Math.round(performance.now() - t0) };
    }
    const eu = new T.Euler(), qq = new T.Quaternion();
    h.sway = t => { for (const [b, q, a, n] of sway) { const l = h.leans[b.name] || [0, 0, 0], s = a * o.idle; b.quaternion.copy(q).multiply(qq.setFromEuler(eu.set(l[0] + s * Math.sin(t * .9 + n), l[1] + s * .6 * Math.sin(t * .63 + n * 2), l[2] + s * .5 * Math.sin(t * .77 + n * 3)))); } };
    h.lean = l => { Object.assign(h.leans, l); h.update(U0(h)); return h; };
    h.pose = p => { o.pose = p; const it = make(); while (!it.next().done); h.update(U0(h)); S.own(h.mesh.geometry); window.NYC?.redraw?.(); return h; };
    yield* make(); h.set(); h.update(S.t || 0); S.add(group); S.own(h.mesh.skeleton); S.up(t => h.update(t));
    return h;
  }
  const U0 = h => h.uniforms.mTime.value;
  const drain = it => { let r; while (!(r = it.next()).done); return r.value; };

  // A model that is there already: its own meshes, skinned ones too, in this rock. hot: [{ at: [x, y, z], r, k }] in the model's
  // metres opens the crust in places; what is on it for fire and drips is found on the surface, in the pose it has now.
  function wrap(S, object, opts = {}) {
    object.updateWorldMatrix(true, true); const box = new T.Box3().setFromObject(object), rigid = m => { m.decompose(v1, q1, v2); return new T.Matrix4().compose(v1, q1, ONE); }, toObj = rigid(object.matrixWorld).invert(), H = box.max.y - box.min.y, o = { ...options(opts, H), pool: 0 }, B = drain(rock()), group = new T.Group(), h = dress(S, group, H, o, B), found = { fire: [], drips: [] }, done = new Map(), list = [];
    group.name = 'Molten effects'; object.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.geometry && ![].concat(m.material).some(q => !q || q.transparent)) list.push(m); });
    for (const m of list) {
      const toUnit = m.matrixWorld.clone().premultiply(toObj).premultiply(new T.Matrix4().makeScale(1 / H, 1 / H, 1 / H)), id = m.geometry.uuid + toUnit.elements.map(e => e.toFixed(3)).join(); let g = done.get(id);
      if (!g) {
        g = m.geometry.clone(); if (!g.attributes.normal) g.computeVertexNormals(); const P = g.attributes.position, rest = [], molt = [];
        for (let i = 0; i < P.count; i++) { v1.fromBufferAttribute(P, i).applyMatrix4(toUnit); let k = o.open; for (const s of opts.hot || []) k += (s.k ?? 1) * (1 - ss(.35, 1.6, v2.set(...s.at).divideScalar(H).distanceTo(v1) / (s.r / H))); rest.push(v1.x, v1.y, v1.z); molt.push(crust(v1, k, o, B).open, 0, 0, 0); }
        g.setAttribute('aRest', new T.Float32BufferAttribute(rest, 3)); g.setAttribute('aMolt', new T.Float32BufferAttribute(molt, 4)); g.deleteAttribute('color'); done.set(id, g); S.own(g);
        const w = new T.BufferGeometry(), n = new T.Matrix3().getNormalMatrix(toUnit), W = [], N = []; for (let i = 0; i < P.count; i++) { v1.fromBufferAttribute(P, i).applyMatrix4(toUnit).multiplyScalar(H); W.push(v1.x, v1.y, v1.z); v2.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(n).normalize(); N.push(v2.x, v2.y, v2.z); }
        w.setAttribute('position', new T.Float32BufferAttribute(W, 3)); w.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); w.setAttribute('aMolt', g.attributes.aMolt); w.computeBoundingBox(); const small = w.boundingBox.getSize(v1).length() / H < .12, y0 = box.min.y - object.matrixWorld.elements[13];
        if (!small) { found.fire.push(...pickSpots(w, H, null, 3, (open, ny) => ny > .62 ? .3 + open : 0)); found.drips.push(...pickSpots(w, H, null, 2, (open, ny, y) => ny < -.4 && y - y0 / H > .2 ? .3 + open : 0)); }
      }
      m.geometry = g; m.material = h.material; m.castShadow = m.receiveShadow = true;
    }
    const c = box.getCenter(new T.Vector3()).applyMatrix4(toObj).divideScalar(H), z = (box.max.z - box.min.z) / H / 2, spread = l => l.map((s, i) => [s, (i * .618) % 1]).sort((a, b) => a[1] - b[1]).map(q => q[0]);
    h.place({ fire: spread(found.fire), drips: spread(found.drips), lamps: [{ i: -1, p: new T.Vector3(c.x, c.y, c.z + z + .25) }, { i: -1, p: new T.Vector3(c.x, c.y - .35, c.z + z + .1) }], haze: [[c.x, c.y, c.z, .5], [c.x, c.y + .5, c.z, .42]] });
    // The parts have scales of their own, and the swelling is in metres: it stays off unless asked for.
    o.effects.deform = opts.effects?.deform ?? 0; h.uniforms.mWrap.value = 1; group.matrixAutoUpdate = false; S.add(group); h.object = object;
    h.sway = () => { object.updateWorldMatrix(true, false); group.matrix.copy(rigid(object.matrixWorld)); }; h.set(); h.update(S.t || 0); for (const k of [h.material, ...group.children.flatMap(q => q.isMesh ? [q.material, q.geometry] : [])]) S.own(k); S.up(t => h.update(t));
    return h;
  }

  return { creature: (S, o) => drain(creatureParts(S, o)), creatureA: async (S, o) => K.steps ? K.steps(creatureParts(S, o)) : drain(creatureParts(S, o)), creatureParts, wrap, BODIES, flip };
})();
