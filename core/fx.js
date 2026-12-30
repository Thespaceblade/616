// 616 | Lamps and effects, for every scene, from one place: the lights a scene hangs by hand, and what glows, burns, smokes and sparks.
//
//   K.lamp('fire', colour, intensity, distance, decay)                       a point light, as three.js takes it; place it and add it yourself
//   K.lamp.spot('search', colour, intensity, distance, angle, penumbra, decay)   a spot light
//   K.lamp.far('fill', colour, intensity), K.lamp.round('fill', sky, ground, intensity)   a far light with parallel rays, and light from all round
//   K.lamp.each(root, (light, kind) => ...)                                   every lamp under root (a scene's: S.scene)
//   K.fx.cloud('ember', n, size, colour, map, add, opacity, { tint })         n loose points to move each frame: { o, pos, col, g, m }
//   K.fx.blooms(parent, points, colour, size, opacity, { fog })               soft blooms of light at fixed points, one draw
//   K.lamp.post(kind, o)                                                    a street lamp's parts, for the scene's kit to draw: cobra, davit, park, mast, fluted, lantern, torn
//   K.lamp.room(i)                                                            a lit window: the room behind the sash (four pictures)
//   K.fx.points('smoke', { ...settings })                                     the material of a cloud of points a scene builds itself
//   K.fx.sprite('glow', { ... }), K.fx.line('beam', { ... })                  likewise for a sprite and for lines
//   K.fx.each(root, (object, kind) => ...)                                    every effect under root
// Also here by name, made in lib.js: K.glow (one bloom), K.fire, K.haze, K.precip, K.rain, K.streak, K.spell.
//
// The kind says what a thing is; its numbers (colour, strength, reach, size) stay with the scene that set them, so
// nothing here changes a picture. What it gives: every lamp and effect of a kind can be found and changed together
// (K.lamp.each, K.fx.each: dim every fire, drop sparks on a phone), and a new kind of thing is added once.
(() => {
  'use strict';
  const T = THREE;
  const LAMPS = {
    fire: 'flames, a burning wreck, an explosion', lamp: 'a street lamp, a house lamp, a lit window', work: 'floodlights and work lights',
    screen: 'a screen or a sign lighting what stands before it', police: 'a light bar', flare: 'a flare or a warning light',
    head: 'headlights and landing lights', search: 'a searchlight, a spotlight', torch: 'a light carried or fixed to a weapon',
    spark: 'welding, arcing, a muzzle', tech: 'an arc reactor, a repulsor, a machine that glows', magic: 'a spell, a portal, a stone',
    fill: 'light with no lamp to see: it lifts a dark corner',
  };
  const FX = {
    fire: 'flames', ember: 'embers and cinders', spark: 'sparks', smoke: 'smoke', steam: 'steam', dust: 'dust and grit in the air', debris: 'flying bits',
    glow: 'a bloom of light', beam: 'a beam or a ray', neon: 'neon and lit tubes', police: 'a light bar flashing', snow: 'snow', rain: 'rain and spray',
    magic: 'spells and portals', tech: 'energy: repulsors, lightning, holograms', wire: 'a rope, a cable, a web line',
  };
  const named = (list, kind, what) => { if (!list[kind]) throw new Error(`No ${what} "${kind}": ${Object.keys(list).join(', ')}`); return kind; };
  // What kind a thing is, is kept here and not written on it: nothing else in the engine sees a difference.
  const kinds = new WeakMap(), tag = (o, key, kind) => { kinds.set(o, kind); return o; };

  // ---------- lamps
  const lamp = (kind, color, intensity, distance, decay) => tag(new T.PointLight(color, intensity, distance, decay), 'lamp', named(LAMPS, kind, 'lamp'));
  lamp.spot = (kind, color, intensity, distance, angle, penumbra, decay) => tag(new T.SpotLight(color, intensity, distance, angle, penumbra, decay), 'lamp', named(LAMPS, kind, 'lamp'));
  // light from far off (a rim, a fill across a whole scene) and from all round, for the few scenes that add to the sun and sky of look.js
  lamp.far = (kind, color, intensity) => tag(new T.DirectionalLight(color, intensity), 'lamp', named(LAMPS, kind, 'lamp'));
  lamp.round = (kind, sky, ground, intensity) => tag(new T.HemisphereLight(sky, ground, intensity), 'lamp', named(LAMPS, kind, 'lamp'));
  lamp.each = (root, f) => root.traverse(o => { if (o.isLight && kinds.has(o)) f(o, kinds.get(o)); });
  lamp.kinds = LAMPS;
  // ---------- lamp posts
  // K.lamp.post(kind, o) lists the parts of a street lamp, foot at the origin, its arm toward +z; the scene's own kit draws
  // them (a few lines: which of its finishes is iron, which is lit), so a post is merged with whatever stands round it.
  // A part: { s: 'cyl' | 'rod' | 'box' | 'ball' | 'lens' | 'lathe' | 'cone' | 'disc', f: 'iron' | 'trim' | 'head' | 'lit' | 'globe',
  //           c: colour, p: its centre, r, h (cyl, cone), top (a taper), n (sides, or a shape's name), d: [w, h, d], a, b (rod), P (lathe) }
  const POSTS = {
    // New York's cobra head on a round steel pole: white LED, as the whole city's have been since about 2018
    cobra: ({ h = 9, col = '#5f6366', lamp: on = '#fff0d8' } = {}) => [
      { s: 'cyl', f: 'iron', c: col, p: [0, .4, 0], r: .2, h: .8 }, { s: 'cyl', f: 'iron', c: col, p: [0, h / 2, 0], r: .1, h },
      { s: 'rod', f: 'iron', c: col, a: [0, h - .3, 0], b: [0, h + .4, .9], r: .07 }, { s: 'rod', f: 'iron', c: col, a: [0, h + .4, .9], b: [0, h + .55, 2.4], r: .06 },
      { s: 'box', f: 'head', c: col, p: [0, h + .55, 2.75], d: [.45, .22, .95] }, { s: 'lens', f: 'lit', c: on, p: [0, h + .42, 2.75], d: [.32, .05, .7] }],
    // a davit arm with a brace and a box lantern: parks, riverside walks, side streets (stillkit's k.lamp)
    davit: ({ h = 7.5, col = '#2b3a33', on = 0 } = {}) => [
      { s: 'cyl', f: 'iron', c: col, p: [0, .45, 0], r: .16, h: .9, n: 8, top: [.6, .6] }, { s: 'cyl', f: 'iron', c: col, p: [0, .9 + (h - .9) / 2, 0], r: .075, h: h - .9, n: 8 },
      { s: 'rod', f: 'iron', c: col, a: [0, h, 0], b: [0, h + .5, 1.2], r: .05 }, { s: 'rod', f: 'iron', c: col, a: [0, h - 1.2, 0], b: [0, h + .4, .9], r: .025 },
      { s: 'box', f: 'iron', c: col, p: [0, h + .38 + .07, 1.5], d: [.34, .14, .8] }, { s: 'lens', f: 'lit', c: on ? '#ffd9a0' : '#8f8a80', p: [0, h + .34 + .025, 1.5], d: [.26, .05, .6], k: on ? 3.5 : .5 }],
    // a park's post with one globe (Washington Square)
    park: ({ night = false } = {}) => [
      { s: 'cyl', f: 'iron', c: '#1f2422', p: [0, 1.9, 0], r: .07, h: 3.8, n: 6 },
      { s: 'ball', f: night ? 'lit' : 'globe', c: night ? '#ffe9c0' : '#f1eee4', p: [0, 4.0, 0], d: [.26, .34, .26], n: 'blob' }],
    // seen from far above (the map): a pole, a cross arm, a globe
    mast: ({ night = false, ry = 0 } = {}) => [
      { s: 'cyl', f: 'iron', c: '#5b6066', p: [0, 4.5, 0], r: .09, h: 9, n: 6 }, { s: 'box', f: 'iron', c: '#5b6066', p: [0, 8.9, 0], d: [1.9, .08, .1], ry },
      { s: 'ball', f: night ? 'lit' : 'globe', c: '#f1eee4', p: [0, 8.75, 0], d: [.28, .16, .28], n: 'globe' }],
    // Washington's own: a fluted iron post with one globe
    fluted: () => [
      { s: 'lathe', f: 'iron', c: '#23302a', p: [0, 0, 0], n: 14, P: [[.26, 0], [.26, .1], [.21, .16], [.2, .5], [.13, .62], [.15, .7], [.085, .8], [.07, 2.6], [.1, 2.66], [.075, 2.74], [.06, 3.05], [.16, 3.16], [.17, 3.24], [0, 3.24]] },
      { s: 'lathe', f: 'globe', c: '#f4efe2', glow: ['#fff0cf', .22], p: [0, 3.24, 0], n: 16, P: [[.1, 0], [.17, .06], [.225, .2], [.215, .34], [.14, .46], [.06, .5], [.045, .56], [0, .6]] }],
    // 1943: a cast-iron post with a four-sided lantern under a cap
    lantern: ({ col = '#292e2d', lamp: on = '#ecd5a4' } = {}) => [
      { s: 'cyl', f: 'iron', c: col, p: [0, 2.51, 0], r: .083, h: 4.85 },
      ...[[.33, .29, .27], [.79, .17, .69], [1.17, .22, .12], [4.43, .17, .17], [4.64, .32, .15], [5.36, .43, .1]].map(([y, r, h]) => ({ s: 'cyl', f: 'iron', c: col, p: [0, y, 0], r, h })),
      { s: 'cyl', f: 'lit', c: on, p: [0, 5.02, 0], r: .265, h: .61 }, { s: 'cone', f: 'iron', c: col, p: [0, 5.57, 0], r: .43, h: .36 },
      { s: 'ball', f: 'trim', c: col, p: [0, 5.78, 0], d: [.075, .11, .075] },
      ...[-1, 1].flatMap(sx => [-1, 1].map(sz => ({ s: 'rod', f: 'trim', c: col, a: [sx * .14, 4.68, sz * .14], b: [sx * .27, 5.31, sz * .27], r: .028 })))],
    // a cobra head torn out of the pavement, its foot jagged steel (what Gargantos throws)
    torn: () => [
      { s: 'cyl', f: 'iron', c: '#7b8084', p: [0, 4.3, 0], r: .15, top: .085, h: 8.6, n: 8 }, { s: 'cyl', f: 'trim', c: '#3d4144', p: [0, .6, 0], r: .22, top: .2, h: .5, n: 8 },
      { s: 'cyl', f: 'iron', c: '#7b8084', p: [0, 8.75, 1.1], r: .07, top: .06, h: 2.4, n: 8, rot: [1.25, 0, 0] },
      { s: 'ball', f: 'trim', c: '#3d4144', p: [0, 9.05, 2.25], d: [.32, .16, .7], n: [14, 8] }, { s: 'disc', f: 'lit', c: '#fff3d0', k: .6, p: [0, 8.88, 2.25], r: .24, n: 12, rot: [Math.PI / 2, 0, 0] },
      ...[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * Math.PI * 2; return { s: 'cone', f: 'iron', c: '#7b8084', p: [Math.cos(a) * .1, -.1, Math.sin(a) * .1], r: .05, h: .35, n: 4, rot: [Math.PI + Math.sin(a) * .4, 0, Math.cos(a) * .4] }; })],
  };
  lamp.post = (kind, o) => { if (!POSTS[kind]) throw new Error(`No lamp post "${kind}": ${Object.keys(POSTS).join(', ')}`); return POSTS[kind](o); };
  lamp.post.kinds = Object.keys(POSTS);
  // A lit window is a room seen through a sash, not a yellow panel: the bars of the window, curtains drawn back or closed,
  // a blind part down, the lamp's pool on the far wall. room(i): one of four pictures on a flat lit material (one program);
  // the colour put on it tints the light. One of each to a scene.
  const roomTex = [];
  function roomPic(i) {
    return roomTex[i] ??= K.shared(K.tex(K.cv(128, 160, g => {
      const R = K.rng(71 + i * 13), W = 128, H = 160;
      g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, W, H);
      { const x = 30 + R() * 68, y = 40 + R() * 50, q = g.createRadialGradient(x, y, 2, x, y, 80); q.addColorStop(0, 'rgba(255,250,232,.95)'); q.addColorStop(.45, 'rgba(255,240,205,.35)'); q.addColorStop(1, 'rgba(150,120,80,.45)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
      g.fillStyle = 'rgba(70,52,34,.5)'; g.fillRect(0, H * .8, W, H * .2);                                     // furniture below the sill line
      if (i === 1) g.fillRect(W * (.2 + R() * .4), H * .58, W * .22, H * .24);
      const pleats = (x0, x1, a) => { for (let x = x0; x < x1; x += 3) { g.fillStyle = `rgba(${x % 6 ? '120,92,60' : '255,246,224'},${a * (.5 + R() * .5)})`; g.fillRect(x, 0, 2, H); } };
      if (i === 2) { g.fillStyle = 'rgba(232,214,180,.8)'; g.fillRect(0, 0, W, H); pleats(0, W, .3); }          // sheers drawn across
      else { const w = W * (.16 + R() * .12); g.fillStyle = 'rgba(150,108,70,.7)'; g.fillRect(0, 0, w, H); g.fillRect(W - w * (.7 + R() * .6), 0, W, H); pleats(0, w, .5); pleats(W - w, W, .5); }
      if (i === 3 || i === 0) { const h = H * (i === 3 ? .46 : .2); g.fillStyle = 'rgba(214,196,160,.92)'; g.fillRect(0, 0, W, h); g.fillStyle = 'rgba(110,90,62,.35)'; for (let y = 3; y < h; y += 5) g.fillRect(0, y, W, 1); g.fillStyle = 'rgba(60,44,30,.7)'; g.fillRect(0, h, W, 2); }
      g.fillStyle = '#2b241d'; g.fillRect(0, 0, W, 5); g.fillRect(0, H - 5, W, 5); g.fillRect(0, 0, 4, H); g.fillRect(W - 4, 0, 4, H); g.fillRect(0, H / 2 - 2, W, 4); g.fillRect(W / 2 - 1.5, 0, 3, H);   // the sash
    })));
  }
  lamp.room = (i = 0) => K.surface.once('lit room ' + (i & 3), () => tag(K.mat.basic({ color: '#fff', map: roomPic(i & 3) }), 'lamp', 'lamp'));

  // ---------- effects
  // Smoke, steam and dust are many copies of one soft picture. Each point turns it its own way, and is a little larger or
  // smaller and thicker or thinner than its neighbour, so a column reads as one uneven body and not as a row of equal discs.
  // even: true keeps every point alike (a veil that must stay flat).
  const SOFT = { smoke: 1, steam: 1, dust: 1 };
  function uneven(m) {
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'varying vec2 vSoft;\n' + sh.vertexShader.replace('#include <logdepthbuf_vertex>', `#include <logdepthbuf_vertex>
        { float h = fract( sin( float( gl_VertexID ) * 12.9898 ) * 43758.5453 ); vSoft = vec2( h * 6.2832, .62 + .38 * fract( h * 7.13 ) ); gl_PointSize *= .72 + .66 * fract( h * 3.7 ); }`);
      sh.fragmentShader = `varying vec2 vSoft;
        float softH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float softN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
          return mix( mix( softH( i ), softH( i + vec2( 1., 0. ) ), f.x ), mix( softH( i + vec2( 0., 1. ) ), softH( i + vec2( 1., 1. ) ), f.x ), f.y ); }
        ` + sh.fragmentShader.replace('#include <map_particle_fragment>', `#ifdef USE_MAP
        { vec2 p = gl_PointCoord - .5; float c = cos( vSoft.x ), s = sin( vSoft.x ); vec2 r = vec2( c * p.x - s * p.y, s * p.x + c * p.y );
          float n = softN( r * 4.5 + vSoft.x * 9. ) * .65 + softN( r * 10. - vSoft.x * 5. ) * .35;   // billows: thicker here, thinner there, a ragged edge
          diffuseColor *= texture2D( map, r + .5 );
          diffuseColor.a *= vSoft.y * mix( .5, 1.3, n ) * smoothstep( .5, .3, length( p ) + ( .5 - n ) * .22 ); }
        #endif`);
    };
    m.customProgramCacheKey = () => '616-uneven';
    return m;
  }
  // ---------- smoke, dust and fire that the sun lights (grown in scenes/triskelion.js)
  // K.fx.billows(S, puffs, o) draws every puff in one draw. A puff is a card that faces the eye with the shape of a billow painted
  // on it: its slope in red and green, a pattern for the heat in blue, how thick it is in alpha. The sun lights it by that slope,
  // less what the puffs between it and the sun take away; the sky lights it from above and the ground from below.
  //   puffs: [{ p: [x, y, z], s: size in metres, c: [r, g, b], a: thickness, heat: 0 (smoke, dust, spray) to 1 (flame),
  //            glow: 0 to 1, how much of a fire's own light falls on it (o.fire: that light's colour) }]
  //   o: sun (a direction; else the scene's), few (the share of the puffs a small screen keeps: each then stands for more),
  //      key, sky, low (the colours of the three lights; else the scene's own sun and sky, followed as they change),
  //      reach (metres over which smoke shades smoke, 170), parent, name, order
  //      Leave sun, key, sky and low out: the smoke is then lit as the scene is, for its date, hour and weather, and the lit side
  //      and the shade move when the sun does. They are for a still that has no scene behind it.
  //      shade: false (each puff brings its own light in .lit: smoke that moves every frame), near: true (a puff the eye is
  //      inside fades), relief (how strongly the painted slope turns the light, .58), flame (how bright the flames, 1), step
  //      A puff may also bring r (its turn, 0..1) and tile (which of the four pictures, 0..3), and a grey c with a tint w.
  //   -> the mesh; mesh.userData.refresh() after moving or changing the puffs (smoke that rises: K.fire): shaded and sorted
  //      again when next drawn, however many times it was asked
  // K.fx.billows.maker(R, few) -> { puffs, put, plume, burst }: the list, and the ways to fill it:
  //   put(p, size, colour, thickness, heat)   one puff; colour: a grey (0..1) or [r, g, b]
  //   plume(p, d, s0, s1, n, { tone, hot, a, curl, pale })   a column that leaves p and leans along d (metres), opening from s0 to s1; hot at its foot
  //   burst(p, r, n, { to, heat, tone })      fire at its heart, soot and dust thrown out round it, more to one side
  //   moving()                                the emitters below, thinned by the same share
  // K.fx.billows.emitters(few) -> { plume, flame, burst, jet, dust }: smoke and fire that move, each { n, at(puff, i, t) };
  // K.fx.billows.play(S, [emitters], o) -> the mesh: all of them in one draw, placed anew on every tick of the scene's clock.
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = c => new T.Color(c), lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, rng = (...a) => K.rng(...a);
  let noise3 = null; const noise = (x, y, z) => (noise3 || (noise3 = (() => { const R = rng(616), P = Float32Array.from({ length: 4096 }, () => R()), h = (x, y, z) => P[(x * 374761 + y * 668265 + z * 1274126 & 0x7fffffff) % 4093]; return (x, y, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w); const e = q => lerp(lerp(h(i, j, q), h(i + 1, j, q), u), lerp(h(i, j + 1, q), h(i + 1, j + 1, q), u), v); return lerp(e(k), e(k + 1), w); }; })()))(x, y, z);
  const fbm = (x, y, z = 0, n = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < n; i++) { s += a * noise(x, y, z); t += a; a *= .5; x = x * 2.03 + 11; y = y * 2.03 + 7; z *= 2.03; } return s / t; };
  let billowTex = null; const billowsA = {}, billowMap = () => billowTex || (billowTex = (() => {
    const n = 256, im = { data: new Uint8ClampedArray(n * n * 16) }, h = new Float32Array(n * n);
    for (let k = 0; k < 4; k++) {
      const ox = (k % 2) * n, oy = (k >> 1) * n, bill = (x, y, z, o = 5) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { const v = noise(x, y, z) * 2 - 1; s += a * Math.sqrt(v * v + .006); t += a; a *= .5; x = x * 2.05 + 3; y = y * 2.05 + 5; z += 7; } return s / t; };
      const den = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1, r = Math.hypot(x, y), b = Math.min(1, bill(x * 2.3 + 9 + k * 17, y * 2.3 + 9, k * 5.3) * 1.9), e = 1 - r * 1.1 - (1 - b) * .6; den[j * n + i] = Math.pow(sm(-.2, .5, e), 1.25) * sm(1, .8, r); h[j * n + i] = Math.sqrt(Math.max(0, 1.05 - r * r)) * .6 + bill(x * 1.9 + 9 + k * 17, y * 1.9 + 9, k * 5.3, 3) * .5; }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = ((j + oy) * n * 2 + i + ox) * 4, a = h[j * n + Math.min(n - 1, i + 1)] - h[j * n + Math.max(0, i - 1)], b = h[Math.min(n - 1, j + 1) * n + i] - h[Math.max(0, j - 1) * n + i]; im.data[q] = clamp(128 - a * n * .5 * 40, 0, 255); im.data[q + 1] = clamp(128 + b * n * .5 * 40, 0, 255); im.data[q + 2] = 255 * clamp(fbm(i / 26 + k * 9, j / 26, k * 3) * 1.9 - .45, 0, 1); im.data[q + 3] = 255; h.d = 0; den[j * n + i] = den[j * n + i]; }
      // alpha goes in a second picture: a canvas would lose the colours where it is clear
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) (billowsA.a ??= new Uint8Array(n * n * 4))[(oy + j) * n * 2 + ox + i] = 255 * den[j * n + i];
    }
    const d = new Uint8Array(n * n * 16); for (let i = 0; i < n * n * 4; i++) { d[i * 4] = im.data[i * 4]; d[i * 4 + 1] = im.data[i * 4 + 1]; d[i * 4 + 2] = im.data[i * 4 + 2]; d[i * 4 + 3] = billowsA.a[i]; }
    const t = new T.DataTexture(d, n * 2, n * 2); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; return K.shared(t);
  })());
  const WARM = [1, .96, .91];
  function billows(S, puffs, o = {}) {
    const few = o.few || 1, lit = S._sun || S.sunLight, sun = o.sun || (lit ? lit.position.clone().sub(lit.target.position).normalize() : V(-.62, .66, .3).normalize()), reach = o.reach || 170, own = o.shade === false, aim = V();
    const n = puffs.length, R = rng(8), q = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    let mesh = null, stale = false, found = null; const inv = new T.Matrix4();
    const sunL = sun.clone(), shade = () => { if (own) { for (const e of puffs) e.lit ??= 1; return; } sunL.copy(sun); if (mesh && mesh.parent !== S.scene) { mesh.updateWorldMatrix(true, false); sunL.transformDirection(inv.copy(mesh.matrixWorld).invert()); } for (const e of puffs) { let t = 0; for (const f of puffs) { if (f === e) continue; const x = f.p[0] - e.p[0], y = f.p[1] - e.p[1], z = f.p[2] - e.p[2], l = x * sunL.x + y * sunL.y + z * sunL.z; if (l <= 0 || l > reach) continue; const d = x * x + y * y + z * z - l * l, r = f.s * .42; if (d < r * r) t += f.a * (1 - f.heat) * (1 - Math.sqrt(d) / r) * Math.min(1, l / (e.s * .4)); } e.lit = Math.exp(-t * .3 / few); } };
    for (const e of puffs) e.k = [R(), R() * 4 | 0]; shade();
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4), D = new Float32Array(n * 4), at = [A, B, D].map(a => new T.InstancedBufferAttribute(a, 4)); ['iP', 'iC', 'iD'].forEach((k, i) => g.setAttribute(k, at[i])); g.instanceCount = n;
    const m = fx.shader('smoke', { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { map: { value: billowMap() }, sun: { value: sun.clone() }, shape: { value: V(o.relief ?? .58, o.near ? 1 : 0, o.flame ?? 1) }, key: { value: C(o.key || '#000000') }, sky: { value: C(o.sky || '#000000') }, low: { value: C(o.low || '#000000') }, fire: { value: C(o.fire || '#ff8a3a').multiplyScalar(o.fireGain ?? 2.4) } },
      vertexShader: `attribute vec4 iP, iC, iD; varying vec2 vUv; varying vec4 vC; varying vec3 vL, vU, vK; uniform vec3 sun, shape;
        void main() { vec4 mv = modelViewMatrix * vec4(iP.xyz, 1.); float far = length(mv.xyz), r = iD.x * 6.2832; mat2 m = mat2(cos(r), sin(r), -sin(r), cos(r)); vec3 l = (viewMatrix * vec4(sun, 0.)).xyz, u = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; vL = vec3(l.xy * m, l.z); vU = vec3(u.xy * m, u.z);
          vec4 near = mv; near.xyz *= 1. - min(.5, iP.w * .34 / max(1., length(mv.xyz))); mv.xy += m * position.xy * iP.w; near = projectionMatrix * near; gl_Position = projectionMatrix * mv; gl_Position.z = near.z / near.w * gl_Position.w;
          float tile = mod(iD.y, 4.); vUv = (uv + vec2(mod(tile, 2.), floor(tile / 2.))) * .5; vC = iC; vC.a *= mix(1., smoothstep(iP.w * .3, iP.w * .9 + .6, far), shape.y); vK = vec3(iD.z, iD.w, floor(iD.y / 4.) / 63.); }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 key, sky, low, fire, shape; varying vec2 vUv; varying vec4 vC; varying vec3 vL, vU, vK;
        void main() { vec4 t = texture2D(map, vUv); vec2 q = (t.xy * 2. - 1.) * shape.x; vec3 n = normalize(vec3(q.x, -q.y, .85)); float a = t.a * vC.a, w = max(0., dot(n, vL) * .62 + .38);
          vec3 c = vC.rgb * (key * w * w * vK.y + mix(low, sky, dot(n, vU) * .5 + .5) * (.35 + .65 * vK.y) + fire * vK.z * (.75 - .25 * dot(n, vU)));
          float h = clamp(vK.x * 1.5 - .75 + t.b * .95 * step(.01, vK.x) - (1. - t.a) * .25, 0., 1.); vec3 f = mix(mix(vec3(.5, .035, .004), vec3(3.4, .75, .07), smoothstep(.08, .45, h)), vec3(9., 4.6, 1.3), smoothstep(.45, .95, h)); float k = smoothstep(.03, .3, h);
          c = mix(c, f * shape.z, k); gl_FragColor = vec4(c, a);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          gl_FragColor.rgb *= a;
        }` });
    mesh = new T.Mesh(g, m); mesh.name = o.name || 'Smoke and fire'; mesh.frustumCulled = false; mesh.renderOrder = o.order ?? 6; mesh.castShadow = mesh.receiveShadow = false; mesh.userData.noContact = true; (o.parent || S).add(mesh);
    // far to near, for wherever the eye is: again when it has moved
    const was = V(1e9), eye = V(), order = puffs.map((e, i) => i), dist = new Float32Array(n), sort = () => { for (let i = 0; i < n; i++) dist[i] = Math.hypot(puffs[i].p[0] - was.x, puffs[i].p[1] - was.y, puffs[i].p[2] - was.z); order.sort((i, j) => dist[j] - dist[i]); order.forEach((e, i) => { const f = puffs[e], c = f.c, w = f.w || WARM; A.set([f.p[0], f.p[1], f.p[2], f.s], i * 4); c.length ? B.set([c[0], c[1], c[2], f.a], i * 4) : B.set([c * w[0], c * w[1], c * w[2], f.a], i * 4); D.set([f.r ?? f.k[0], (f.tile ?? f.k[1]) + 4 * Math.round(Math.min(1, Math.max(0, f.glow || 0)) * 63), f.heat, f.lit], i * 4); }); at.forEach(a => { a.needsUpdate = true; }); };
    // The mesh's own hook, not the scene's (lib.js and water.js each keep that one for themselves). The order then reaches the
    // card one frame after the eye has moved, so another frame is asked for. What water mirrors keeps the order of the eye.
    if (Array.isArray(S.cam?.p)) was.set(...S.cam.p); sort(); was.setScalar(1e9);
    mesh.onBeforeRender = function (r, sc, cam) { if (!cam.isPerspectiveCamera || cam.userData.mirror || !(cam.layers.mask & 1)) return; eye.setFromMatrixPosition(cam.matrixWorld); if (mesh.parent !== S.scene) mesh.worldToLocal(eye); if (stale) { stale = false; const t = performance.now(); shade(); was.copy(eye); sort(); billows.spent += performance.now() - t; billows.calls++; window.NYC?.redraw?.(2); } else if (eye.distanceTo(was) > (o.step || 6)) { was.copy(eye); sort(); billows.sorts++; window.NYC?.redraw?.(2); }
      // the sun (or moon) where the scene's look has it now, for its date, hour and weather: the lit side and the shade follow it
      const sl = !o.sun && (S._sun || S.sunLight || found?.d); if (sl && aim.copy(sl.position).sub(sl.target.position).lengthSq() > 0 && aim.normalize().distanceToSquared(sun) > 1e-5) { sun.copy(aim); m.uniforms.sun.value.copy(sun); shade(); sort(); window.NYC?.redraw?.(2); }
      // without colours of its own it takes the scene's light as it is now: the sun (or moon), the sky above and the ground below
      // (a kit may be given a stand-in for the scene, with no lights of its own named on it: then they are looked for, once)
      if (!found && !(S._sun || S.sunLight) && !S.hemiLight) { found = {}; sc.traverse(q => { if (q.isHemisphereLight && !found.h) found.h = q; if (q.isDirectionalLight && (!found.d || q.castShadow && !found.d.castShadow)) found.d = q; }); if (!found.d && !found.h) found = null; }
      const d = S._sun || S.sunLight || found?.d, h = S.hemiLight || found?.h, u = m.uniforms; if (!o.key) d ? u.key.value.copy(d.color).multiplyScalar(d.intensity * .72) : u.key.value.setScalar(0);
      if (!o.sky && h) u.sky.value.copy(h.color).multiplyScalar(h.intensity * .9); if (!o.low && h) u.low.value.copy(h.groundColor).multiplyScalar(h.intensity * .5); };
    // for smoke that moves: after changing the puffs (p, s, c, a, heat), refresh() shades, sorts and sends them again
    mesh.userData.refresh = () => { stale = true; };   // done once, when it is next drawn: a scene opening runs its clock a thousand ticks ahead without drawing
    mesh.userData.puffs = puffs;
    return mesh;
  }
  billows.sorts = 0; billows.spent = 0; billows.calls = 0;   // milliseconds in refresh() so far, and how often: for a check of what moving smoke costs
  billows.maker = (R, few = 1) => {
    const puffs = [], rnd = a => (R() - .5) * 2 * a, put = (p, s, c, a, heat = 0) => puffs.push({ p, s, c: c.length ? c : [c, c * .97, c * .93], a, heat });
    const plume = (p, d, s0, s1, n, { tone = .13, hot = .1, a = .62, curl = .42, pale = .34 } = {}) => { n = n * few | 0; for (let i = 0; i < n; i++) { const u = Math.pow((i + R()) / n, 1.15), s = lerp(s0, s1, Math.pow(u, .8)), b = s * curl, e = u * 6, q = [p[0] + d[0] * u + rnd(b) + (fbm(e, 1, p[0]) - .5) * d[1] * .3 * u, p[1] + d[1] * Math.pow(u, .85) + rnd(b * .7), p[2] + d[2] * u + rnd(b) + (fbm(e, 5, p[0]) - .5) * d[1] * .3 * u]; put(q, s * (.75 + R() * .6), lerp(tone, pale, u) * (.8 + R() * .5), a * (1 - sm(.4, 1, u) * .88), u < hot ? (1 - u / hot) * (.55 + R() * .45) : 0); } };
    const burst = (p, r, n, { to = [0, 0, 0], heat = 1, tone = .13 } = {}) => { n = n * few | 0; for (let i = 0; i < n; i++) { const v = V(rnd(1), rnd(1), rnd(1)).normalize(), u = Math.pow(R(), .6), q = [0, 1, 2].map(k => p[k] + (v.getComponent(k) + to[k]) * r * u); put(q, r * lerp(.5, .85, u) * (.7 + R() * .6), tone * (.8 + R() * .8), .92, heat * clamp(1.15 - u * .75 - R() * .35, 0, 1)); } };
    return { puffs, put, plume, burst, rnd, moving: (seed = 101) => emitters(few, seed) };
  };
  // Smoke and fire that move (grown in scenes/caveescape.js). An emitter is { n, at(puff, i, t) }: it says where its i-th puff is at
  // the clock t, how large, how dark, how thick, how hot and how lit. billows.play draws any list of them as one set.
  const fr = x => x - Math.floor(x), PI = Math.PI;
  function emitters(few = 1, seed = 101) {
    const pre = (n, f) => { n = Math.max(3, n * few | 0); const R = rng(seed++); return [n, Array.from({ length: n }, (_, i) => f(R, i, n))]; }, r2 = R => (R() - .5) * 2;
    // a column: up from p along d, opening from s0 to s1, hot at its foot
    const plume = (p, d, s0, s1, n0, { life = 9, hot = .12, tone = .1, pale = .3, a = .7, curl = .42 } = {}) => { const [n, q] = pre(n0, (R, i, n) => ({ u: (i + R()) / n, x: r2(R), y: r2(R), z: r2(R), s: .75 + R() * .6, c: .8 + R() * .5, r: R(), k: R() * 4 | 0, h: .55 + R() * .45, w: r2(R) })); return { n, at(o, i, t) { const e = q[i], u = Math.pow(fr(e.u + t / life), 1.12), s = lerp(s0, s1, Math.pow(u, .8)), b = s * curl, m = Math.sin(u * 7 - t * .5 + p[0]) * d[1] * .05 * u; o.p[0] = p[0] + d[0] * u * u ** .3 + e.x * b + m; o.p[1] = p[1] + d[1] * Math.pow(u, .85) + e.y * b * .7; o.p[2] = p[2] + d[2] * u * u ** .3 + e.z * b + m * .6; o.s = s * e.s; o.c = lerp(tone, pale, u) * e.c; o.a = a * sm(0, .03, u) * (1 - sm(.4, 1, u) * .95); o.heat = u < hot ? (1 - u / hot) * e.h : 0; o.lit = clamp(.62 - e.x * .42 + u * .2, .15, 1); o.r = e.r + t * .02 * e.w; o.tile = e.k; } }; };
    // flames: short tongues over something that burns
    const flame = (p, w, d, h, n0, s = 1) => { const [n, q] = pre(n0, R => ({ u: R(), x: r2(R), z: r2(R), s: .7 + R() * .6, r: R(), k: R() * 4 | 0, v: .7 + R() * .6 })); return { n, at(o, i, t) { const e = q[i], u = fr(e.u + t * e.v * .9), tight = 1 - u * .55; o.p[0] = p[0] + e.x * w * tight + Math.sin(t * 3 + e.r * 9) * .12 * u + u * h * .12; o.p[1] = p[1] + u * h * e.s; o.p[2] = p[2] + e.z * d * tight; o.s = s * lerp(1.05, .6, u) * e.s; o.c = .1; o.a = .8 * sm(0, .08, u) * (1 - sm(.55, 1, u)); o.heat = lerp(1, .42, u); o.lit = .7; o.r = e.r + t * .1; o.tile = e.k; } }; };
    // a burst every `every` seconds, first at t0: fire at its heart, soot and dust thrown out round it
    const burst = (p, rad, n0, { every = 7, t0 = 0, to = [0, .35, 0], tone = .1, heat = 1 } = {}) => { const [n, q] = pre(n0, R => { const v = V(r2(R), r2(R), r2(R)).normalize(); return { v: [v.x + to[0], v.y + to[1], v.z + to[2]], u: Math.pow(R(), .55), s: .7 + R() * .6, c: .8 + R() * .8, r: R(), k: R() * 4 | 0, h: R() * .35 }; }); return { n, at(o, i, t) { const e = q[i], g = t < t0 ? -1 : (t - t0) % every, x = Math.max(0, g), grow = 1 - Math.exp(-x * 2.6), u = e.u * grow; for (let j = 0; j < 3; j++) o.p[j] = p[j] + e.v[j] * rad * u; o.p[1] = Math.max(o.s * .2, o.p[1]) + x * x * .35 + x * 1.1 * e.u; o.s = rad * lerp(.42, .8, e.u) * e.s * (.35 + .75 * grow) * (1 + x * .07); o.c = tone * e.c * (1 + x * .3); o.a = g < 0 ? 0 : .93 * sm(0, .05, g) * (1 - sm(every * .35, every * .95, x)); o.heat = heat * clamp(1.2 - e.u * .72 - e.h - x * .42, 0, 1); o.lit = clamp(.5 - e.v[0] * .35 + e.v[1] * .2, .15, 1); o.r = e.r + x * .03; o.tile = e.k; } }; };
    // a flamethrower: burning fuel from a to b, drooping, breaking on what it hits
    const jet = (a, b, n0) => { const [n, q] = pre(n0, (R, i, n) => ({ u: (i + R()) / n, x: r2(R), y: r2(R), z: r2(R), s: .75 + R() * .5, r: R(), k: R() * 4 | 0, h: R() })); return { n, at(o, i, t) { const e = q[i], v = fr(e.u + t * 1.15), u = Math.min(1, v / .84), w = clamp((v - .84) / .16, 0, 1), sp = .04 + .62 * u * u; for (let j = 0; j < 3; j++) o.p[j] = lerp(a[j], b[j], u) + [e.x, e.y, e.z][j] * (sp + w * 1.5); o.p[1] += Math.sin(u * PI) * .42 + w * 1.7 * Math.abs(e.y) + Math.sin(u * 9 - t * 11) * .1 * u; o.p[1] = Math.max(.15, o.p[1]); o.s = (lerp(.24, 1.7, u ** .85) + w * .7) * e.s; o.c = .1; o.a = .92 * (1 - w * .6) * sm(0, .02, u + .02); o.heat = clamp(1.08 - u * .28 - w * .35 - e.h * .2, .2, 1); o.lit = .7; o.r = e.r + t * .3; o.tile = e.k; } }; };
    // dust hanging low over a patch w by d round (x, z), h high, in the colour of dry ground
    const dust = (x, z, w, d, h, s, n0, a = .16, tone = .52) => { const [n, q] = pre(n0, R => ({ x: r2(R), y: R(), z: r2(R), s: .7 + R() * .7, r: R(), k: R() * 4 | 0, c: .85 + R() * .3 })); return { n, at(o, i, t) { const e = q[i]; o.p[0] = x + e.x * w + Math.sin(t * .15 + e.r * 9) * .8; o.p[1] = .3 + e.y * h; o.p[2] = z + e.z * d; o.s = s * e.s; o.c = tone * e.c; o.w = [1, .84, .66]; o.a = a; o.heat = 0; o.lit = .75; o.r = e.r + t * .01; o.tile = e.k; } }; };
    return { plume, flame, burst, jet, dust };
  }
  // E: emitters. Every puff is placed by its emitter on each tick of the scene's clock and brings its own light (no shading of
  // one by another: that is for smoke that stands). Options as for billows; near: true fades a puff the eye is inside.
  billows.emitters = emitters;
  billows.play = (S, E, o = {}) => { const list = []; E.forEach(e => { for (let i = 0; i < e.n; i++) list.push([e, i]); }); const st = list.map(() => ({ p: [0, 0, 0], s: 0, c: 0, a: 0, heat: 0, lit: 1, r: 0, tile: 0, w: null })), mesh = billows(S, st, { shade: false, step: .5, ...o }); S.up(t => { list.forEach(([e, i], j) => e.at(st[j], i, t)); mesh.userData.refresh(); }); mesh.userData.count = st.length; return mesh; };
  const fx = {
    kinds: FX,
    points: (kind, { even, ...o }) => { const m = tag(new T.PointsMaterial(o), 'fx', named(FX, kind, 'effect')); return SOFT[kind] && o.map && !even ? uneven(m) : m; },
    sprite: (kind, o) => tag(new T.SpriteMaterial(o), 'fx', named(FX, kind, 'effect')),
    line: (kind, o) => tag(new T.LineBasicMaterial(o), 'fx', named(FX, kind, 'effect')),
    shader: (kind, o) => tag(K.mat.shader(o), 'fx', named(FX, kind, 'effect')),   // an effect with a program of its own
    // n loose points, moved by the scene each frame (pos, and col when tint: a colour per point)
    // fade: col holds four numbers a point, the last its own thickness (a column that thins as it rises)
    cloud(kind, n, size, color, map, add = true, op = 1, { tint = true, fade = false } = {}) {
      const pos = new Float32Array(n * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
      const w = fade ? 4 : 3, col = tint || fade ? new Float32Array(n * w).fill(1) : null; if (col) g.setAttribute('color', new T.BufferAttribute(col, w));
      const m = fx.points(kind, { map, color, size, ...(col ? { vertexColors: true } : {}), transparent: true, opacity: op, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false });
      const o = new T.Points(g, m); o.frustumCulled = false; return { o, pos, col, g, m };
    },
    // soft blooms at fixed points [[x, y, z], ...]; not dimmed by the fog unless asked
    blooms(parent, pts, color, size, opacity, { fog = false } = {}) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts.flat(), 3));
      const o = new T.Points(g, fx.points('glow', { map: K.glowTex, color, size, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, ...(fog ? {} : { fog: false }) }));
      o.frustumCulled = false; parent.add(o); return o;
    },
    each: (root, f) => root.traverse(o => { const k = o.material && kinds.get(o.material); if (k) f(o, k); }),
  };
  lamp.kind = fx.kind = o => kinds.get(o) || kinds.get(o.material);
  fx.billows = billows;
  K.lamp = lamp; K.fx = fx;
})();
