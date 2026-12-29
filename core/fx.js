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
  const fx = {
    kinds: FX,
    points: (kind, { even, ...o }) => { const m = tag(new T.PointsMaterial(o), 'fx', named(FX, kind, 'effect')); return SOFT[kind] && o.map && !even ? uneven(m) : m; },
    sprite: (kind, o) => tag(new T.SpriteMaterial(o), 'fx', named(FX, kind, 'effect')),
    line: (kind, o) => tag(new T.LineBasicMaterial(o), 'fx', named(FX, kind, 'effect')),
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
  K.lamp = lamp; K.fx = fx;
})();
