// 616 | The cosmos kit, on the ground: the sky of another world, its cloud, its land and its geysers. Load after core/cosmos.js.
//
// ------------------------------------------------------------------ COSMOS.air(S, o)     sky, sun, haze and reflections over an alien surface
//   sun        { at: direction, colour: '#ffd9b0', key: 2.2 }     where it stands and how strong its lamp is
//   fill       { sky: '#8fa3b5', ground: '#3a3733', k: 1.2 }      light from all round
//   top, mid   '#4d5d6c', '#a9b3b8'      colours overhead and near the horizon        art  .75   how far those rule over the worked-out scattering
//   haze       { color: '#8f9a9f', near: 300, far: 6000, haze: .0002, height: 200 }    distance haze; haze thins with height (1 / metres)
//   clouds     { cover: .4, kind: 'cumulus' | 'overcast' | 'storm', cirrus }  the shared sky's own (core/sky.js), or 0 (default: COSMOS.clouds goes over it)
//   weather    'none' | 'rain' | 'snow' | 'ash'                                         exposure  1      size  400: metres of sun shadow     at: its middle
//   look       'overcast' | 'golden' | 'dusk' | 'midday' | 'night' | 'smoke': grade, bloom and contact shade (core/look.js)
//   Anything else core/sky.js knows (turb, ray, mie, gain, stars, night, silver...) is handed on.
//   It wraps K.sky.apply; the scene is not under the Earth's hours then (S.lookOwn), so it needs no row in WHEN. Call it before anything else.
//   Handle: .sun, .sky (K.sky's own handle).      Cost: the sky's 1 draw.
//     COSMOS.air(S, { sun: { at: { bearing: 300, height: 9 }, key: 2.4 }, haze: { near: 200, far: 5000 } });
//
// ------------------------------------------------------------------ COSMOS.clouds(S, o)      a deck of cloud over the land, with real holes in it
//   base       700           metres its underside hangs over y = 0         thick  500
//   cover      1             1 closed, .5 half open, 0 gone                scale  1500    width of its masses, metres
//   breaks     [{ at: direction as seen from the scene's middle, size: 14 (degrees across), soft: .4, ragged: .5 }]     places where the sky and the sun come through
//   colour     '#5d666d' (its light side), dark '#1c2126', lit '#ffd0a0' (edges toward the sun)      sun  strength of that  1
//   wind       [6, 2]        metres a second        depth  .7   how torn and deep the underside looks
//   far        9000          metres at which it is lost in the haze        haze  colour of that (default: the scene's fog)
//   flashes    0             0 to 1: slow lightning inside the cloud, at most one swell of light in 5 seconds
//   scud       0             0 to 1: low torn rags drifting under it
//   sea        false         true or { top, depth, ... }: seen from above instead, core/cloudsea.js with its options (list that file in NEED)
//   shadow     0             0 to 1: patches of cloud shadow on COSMOS.terrain
//   Handle: .mesh, .light(x, z) -> 0 to 1, how much sun comes through over a place
//   Cost: 1 draw, no geometry to speak of; scud 1 more.
//     COSMOS.clouds(S, { breaks: [{ at: { bearing: 300, height: 9 }, size: 22 }], flashes: .4, scud: .6 });
//
// ------------------------------------------------------------------ await COSMOS.terrain(S, o)       the land, worn by water, finest where the eye is
//   size       4000          metres from the middle to where it ends (beyond the haze)
//   height     (x, z) => y   the large shape, metres. It may be plain: erosion and detail are laid on it. Default: rolling hills. It is asked once for each cell of
//              the net (280,000 at most, 65,000 on phones: larger cells for a slow one) and once a point where `keep` is over .6
//   erode      { cell: size / 260, steps: 40, strength: 1, slope: 1.1, keep: (x, z) => 0..1 }     running water cuts valleys and gullies, and what
//              is too steep slips into scree. keep: 1 where the ground is to the millimetre what `height` gives (a building's site). false: none
//   rock       { dark: '#46423f', mid: '#746a61', light: '#a3988a', soil: '#4a453f', scree: '#6b645c', strata: .6 (0 to 1), dip: [.12, .05], band: 14 (metres), wet: 0..1 }
//   detail     1             1: about 330,000 triangles, 2: four times that is the most. Phones get a third
//   eye, look  [0, 0], 0     where the ground is finest, and the bearing (degrees) it is mostly seen toward: columns stand closer there
//   rough      1             small forms laid over the eroded shape: ledges, blocks, gullies                  seed  1
//   water      null          y of standing water: the rock is dark and smooth below and at its edge
//   stones     1             loose stone within 300 metres of eye: 2,600 pieces (600 on phones), 9 draws, about 250,000 triangles; needs core/cosmos-rocks.js. 0: none
//   shade      true          the hills' own shadows far off, beyond the reach of the sun's shadow map (a function of the sun when it is built)
//   -> { heightAt(x, z), normalAt(x, z), mesh (a Group), material, flowAt(x, z) (0 to 1: where water runs), set({ wet, rock }) }
//   Cost: 13 to 25 draws of which about half are in view, 330,000 triangles, 0.6 to 1.5 s to build, given out in slices.
//     const land = await COSMOS.terrain(S, { size: 5000, height: (x, z) => 90 * Math.sin(x / 400) * Math.cos(z / 500), eye: [0, 40] });
//   COSMOS.rockMaterial(o)    the same rock for a scene's own meshes, in world metres, instanced or not. gravel: 1; 0: no soil and no stones on its level faces
//                             (dressed stone, a floor)
//   COSMOS.erode({ n, cell, at: [x, z], height, steps, strength, slope, keep }) -> (x, z) => y, with .flow(x, z)
//
// ------------------------------------------------------------------ COSMOS.geysers(S, o)      water and steam that burst from the ground
//   spots      [{ at: [x, y, z], height: 40, width: 3, every: 11, last: 5, start: 0, lean: [x, z] }]     every: seconds from one burst to the next (0: always on)
//   colour     '#dfe6ea'     wind  [2, 0]     steam  1    how much hangs about afterwards
//   Handle: .on(i, t) -> 0 to 1, how strong spot i blows.      Cost: 1 draw, 2 triangles a puff, 90 puffs a spot (60 on phones).
(() => {
  'use strict';
  const T = THREE, { V, u, C, clamp, lerp, ss, lite, dirOf, redraw, NOISE, noise, OUT, fogOf, before, asSky, handle } = COSMOS.kit, { PI, sin, cos, min, max, abs, sqrt, exp, hypot, floor, atan2, pow } = Math, TAU = PI * 2, lin = c => C(c).convertSRGBToLinear();

  // Laid over the picture without touching the canvas's own alpha: on phones the page, white, would shine through wherever a cloud is half there.
  const OVER = { blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };

  // ------------------------------------------------------------------ air
  function air(S, opts = {}) {
    const o = { top: '#4d5d6c', mid: '#a9b3b8', art: .75, weather: 'none', exposure: 1, size: 400, at: [0, 0, 0], look: 'overcast', clouds: 0, ...opts }; let sky = null, env = null; const dir = V();
    const preset = () => { const { sun, fill, haze, exposure, size, at, look, ...rest } = o, s = { colour: '#ffd9b0', key: 2.2, ...o.sun }, f = { color: '#8f9a9f', near: 300, far: 6000, haze: .0002, height: 200, tint: [1.12, 1.04, .94], ...o.haze }; dir.copy(dirOf(s.at, [-.7, .25, -.6])); return { time: 'day', disc: 26, sc: s.colour, ambTop: '#aab4bc', ambBot: '#5b636a', ...rest, clouds: o.clouds || { cover: 0, cirrus: 0 }, sunDir: dir.toArray(), fog: f }; };
    function apply(p) {
      const q = preset(), s = { colour: '#ffd9b0', key: 2.2, ...o.sun }, f = { sky: '#8fa3b5', ground: '#3a3733', k: 1.2, ...o.fill };
      if (!sky) { S.scene.fog = null; sky = K.sky.apply(S, q); K.lights(S, { sky: f.sky, ground: f.ground, hemi: f.k, sun: s.key, sunCol: s.colour, dir: dir.toArray(), size: o.size, at: o.at }); const own = S._sky; if (own?._cosmos) { const was = sky.settle.bind(sky); sky.settle = () => { let ok = was(); for (const g of own._cosmos) ok = g() && ok; return ok; }; sky._cosmos = own._cosmos; } S._sky = sky; }
      else { sky.set(q, true); S.sunLight.color.set(s.colour); S.sunLight.position.copy(S.sunLight.target.position).addScaledVector(dir, o.size + 500); if (S._fit) S._fit.dir.copy(dir); }
      if (S.scene.fog) { S.scene.fog.color.set(q.fog.color); S.scene.fog.near = q.fog.near; S.scene.fog.far = q.fog.far; sky.sky.material.uniforms.mist.value.copy(S.scene.fog.color); }
      S.sunLight.intensity = s.key; S.hemiLight.intensity = f.k; S.hemiLight.color.set(f.sky); S.hemiLight.groundColor.set(f.ground); S.exposure = o.exposure; S.sunAt = dir;
      if (window.NYC?.renderer) S.scene.environment = env = h.env = sky.env(NYC.renderer);
    }
    S.lookOwn = S.skyOwn = true; S.lookAs = o.look; const h = handle(S, o, { sun: dir, set: apply, get sky() { return sky; }, dispose() { sky.dispose(); if (S._sky === sky) S._sky = null; } }); apply(); return h;
  }

  // ------------------------------------------------------------------ cloud
  // A slab between two heights, walked through from below. It is part of the sky: drawn after it, before the land.
  const DECK_V = 'varying vec3 vDir; void main() { vDir = position; gl_Position = ( projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ) ).xyww; }';
  const DECK_F = `varying vec3 vDir; uniform vec3 eye, sd, cA, cB, cL, hz; uniform vec4 lay, brk[ 4 ], brq[ 4 ]; uniform vec2 blown; uniform float deep, far, time, flash, power;   // lay: base, thick, cover, 1 / scale
    // The breaks are cut as seen from below, their edge torn in all directions alike, so that it does not smear out toward the horizon
    float holes( vec3 v ) { float o = 0.; for ( int i = 0; i < 4; i ++ ) { if ( brk[ i ].w <= 0. ) continue; float w = brk[ i ].w; vec3 q = v * .30 / w + float( i ) * 3.1; q.y *= 1.5; q.z += time * .0016; vec4 n = n4( q ), m = n4( q * 3.1 + .7 ); float a = acos( clamp( dot( v, brk[ i ].xyz ), -1., 1. ) ) + ( n.r * .60 + m.r * .40 - .5 ) * brq[ i ].y * w * 2.6; o = max( o, 1. - smoothstep( w * ( 1. - brq[ i ].x * 1.1 ), w * ( 1. + brq[ i ].x * .7 ), a ) ); } return o; }
    vec4 mass( vec3 p, float fine ) { vec3 q = vec3( p.x - blown.x, p.y * 1.5, p.z - blown.y ) * lay.w + time * vec3( 0., .0012, 0. ); vec3 q1 = cxT * q; vec4 a = n4( q * .40 ), b = n4( q1 * 1.05 + 3. ); float c = fine > .02 ? n4( cxT * q1 * 2.9 ).r - .5 : 0.; return vec4( a.r * .50 + b.r * .36 + .14 * b.b + c * .16 * fine, a.g * .65 + b.g * .35, 0., 0. ); }
    void main() {
      vec3 v = normalize( vDir ); if ( v.y < .0005 ) discard; float t0 = ( lay.x - eye.y ) / v.y; if ( t0 < 0. ) discard; float len = min( lay.y / v.y, 2.2 / lay.w ), fade = exp( - pow( t0 / far, 1.4 ) * 1.6 ), j = cxIgn( gl_FragCoord.xy ), open = holes( v ), fine = exp( - t0 * lay.w * .55 ), dt = len / float( NS ), Tr = 1., got = 0.; vec3 at = vec3( 0. );
      for ( int i = 0; i < NS; i ++ ) {
        vec3 p = eye + v * ( t0 + dt * ( float( i ) + .5 + JIT * ( j - .5 ) ) ); float h = ( p.y - lay.x ) / lay.y; vec4 m = mass( p, fine ); float body = m.x + .5 * ( m.x - .5 );
        float dn = smoothstep( 0., .42, h + ( body - .5 ) * 1.5 * deep + .06 ), cov = lay.z >= 1. ? 1. : smoothstep( 1. - lay.z - .16, 1. - lay.z + .14, m.y * .7 + body * .3 + .02 ); dn *= cov * smoothstep( .95, .25, open + ( .5 - body ) * 2.8 * open * ( 1. - open ) );
        float w = Tr * ( 1. - exp( - dn * 9. * dt / lay.y * mix( v.y, 1., .35 ) ) ); at += p * w; got += w; Tr -= w; if ( Tr < .02 ) break;
      }
      // far off the gaps are filled with haze as well as the cloud: the sky behind them, brighter than the haze, would stand as a band over the horizon
      float veil = smoothstep( .5, .97, 1. - fade ) * ( 1. - open ); if ( got < .004 && veil < .004 ) discard; vec3 p = got < .004 ? eye + v * t0 : at / got; float al = got / ( got + Tr );
      // light at the place the eye comes to rest on: open toward the sun or shut off from it, thin or thick
      vec2 to = normalize( sd.xz + 1e-4 ) * .11 / lay.w; vec4 m = mass( p, fine ), e = mass( p + vec3( to.x, .04 / lay.w, to.y ), 0. ), e2 = mass( p + vec3( to.x, .06 / lay.w, to.y ) * 2.6, 0. ); float s = max( dot( v, sd ), 0. ), slope = clamp( ( m.x - e.x ) * 2.2 + ( m.x - e2.x ) * 1.3, -1., 1. ), under = clamp( ( m.x - .5 ) * 2.4 + .5, 0., 1. );
      vec3 col = mix( cB, cA, clamp( .46 - .52 * under + slope * .55 + .30 * ( 1. - al ), 0., 1. ) ); float thin = 1. - al, near = smoothstep( .02, .55, open );
      col += cL * power * ( thin * ( .05 + .20 * pow( s, 3. ) + .95 * pow( s, 9. ) ) + max( slope, 0. ) * ( .010 + .26 * pow( s, 14. ) ) + near * al * .10 * ( .4 + max( slope, 0. ) * 1.6 ) * pow( s, 3. ) );
      if ( flash > 0. ) { float cell = floor( time / 5.2 ), f = fract( time / 5.2 ), sw = sin( min( f * 3.2, 1. ) * 3.14159 ); vec2 a = ( fract( sin( vec2( cell * 12.9, cell * 78.2 ) ) * 43758.5 ) - .5 ) * far * .9; col += vec3( .55, .66, .95 ) * flash * sw * sw * exp( - length( p.xz - a ) / ( far * .12 ) ) * ( .9 - .6 * under ) * 1.1; }
      gl_FragColor = vec4( mix( hz, col, fade ), mix( al, 1., veil ) * smoothstep( .0005, .003, v.y ) );
      ${OUT}
    }`;
  const SCUD_V = `attribute vec4 aP; attribute vec4 aQ; varying vec2 vUv; varying vec4 vQ; varying float vD; uniform float time, box; uniform vec2 wind; uniform vec3 eye;
    void main() { vec3 c = aP.xyz; c.xz += wind * time * aQ.z; c.xz = mod( c.xz - eye.xz + box, vec2( box * 2. ) ) - box + eye.xz; vec4 mv = viewMatrix * vec4( c, 1. ); vD = length( c - eye ); mv.xy += vec2( position.x * 1.9, position.y * .62 ) * aP.w; vUv = position.xy; vQ = aQ; gl_Position = projectionMatrix * mv; }`;
  const SCUD_F = `varying vec2 vUv; varying vec4 vQ; varying float vD; uniform vec3 cA, cB, hz; uniform float k, box, time, far;
    void main() { float r = length( vUv ); if ( r > 1. ) discard; vec4 a = n4( vec3( vUv * vec2( .62, .30 ) + vQ.x * 7., vQ.y * 5. + time * .006 ) ), b = n4( vec3( vUv * vec2( 1.7, .9 ) + vQ.y * 9., vQ.x * 3. + time * .011 ) ); float d = a.r * .6 + b.g * .28 + b.b * .12, al = smoothstep( .44, .72, d + .20 * ( 1. - r ) - .1 ) * smoothstep( 1., .35, r );
      gl_FragColor = vec4( mix( hz, mix( cB, cA, clamp( .35 + ( vUv.y * .4 + b.r - .5 ) * .9, 0., 1. ) ), exp( - pow( vD / far, 1.4 ) ) ), al * k * vQ.w * smoothstep( box, box * .7, vD ) * smoothstep( 30., 220., vD ) ); ${OUT} }`;
  function clouds(S, opts = {}) {
    if (opts.sea) { if (!window.CLOUDSEA) throw new Error('COSMOS.clouds: sea needs core/cloudsea.js'); const c = CLOUDSEA.make(S, opts.sea === true ? {} : opts.sea), h = handle(S, { ...opts }, { mesh: c.mesh, light: () => 1, set(p) { if (p.sea) c.set(p.sea); }, update: t => c.update(t), dispose: () => c.dispose() }); return h; }
    const o = { base: 700, thick: 500, cover: 1, scale: 1500, breaks: [], colour: '#5d666d', dark: '#1c2126', lit: '#ffd0a0', sun: 1, wind: [6, 2], depth: .7, far: 9000, haze: null, flashes: 0, scud: 0, shadow: 0, ...opts }, few = lite(), v4 = () => u(Array.from({ length: 4 }, () => new T.Vector4()));
    const U = { ...noise(), eye: u(V()), sd: u(V(0, 1, 0)), cA: u(C()), cB: u(C()), cL: u(C()), hz: u(C()), lay: u(new T.Vector4()), brk: v4(), brq: v4(), blown: u(new T.Vector2()), deep: u(.7), far: u(9000), time: u(0), flash: u(0), power: u(1) };
    const m = K.mat.shader({ uniforms: U, defines: { NS: few ? 11 : 20, JIT: few ? '.22' : '.5' }, vertexShader: DECK_V, fragmentShader: NOISE + DECK_F, side: T.BackSide, depthTest: false, depthWrite: false, fog: false, blending: T.CustomBlending, ...OVER });
    const mesh = asSky(new T.Mesh(new T.BoxGeometry(200, 200, 200), m), -970); mesh.name = 'Cloud deck'; let rag = null, ru = null; S.add(mesh);
    function apply() {
      U.lay.value.set(o.base, o.thick, o.cover, 1 / o.scale); U.deep.value = clamp(o.depth, .02, 1); U.far.value = o.far; U.flash.value = o.flashes; U.power.value = o.sun; for (const [k, n] of [['cA', 'colour'], ['cB', 'dark'], ['cL', 'lit']]) U[k].value.copy(lin(o[n]));
      for (let i = 0; i < 4; i++) { const b = o.breaks[i]; if (!b) { U.brk.value[i].set(0, 1, 0, 0); continue; } const d = dirOf(b.at); U.brk.value[i].set(d.x, d.y, d.z, (b.size ?? 14) * PI / 360); U.brq.value[i].set(b.soft ?? .4, b.ragged ?? .5, 0, 0); }
      if (o.scud > 0 && !rag) {
        const n = few ? 26 : 64, R = K.rng(8080), g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); const P = new Float32Array(n * 4), Q = new Float32Array(n * 4), box = o.far * .5;
        for (let i = 0; i < n; i++) { P.set([(R() * 2 - 1) * box, o.base * (.55 + .4 * R()), (R() * 2 - 1) * box, o.scale * (.12 + .22 * R())], i * 4); Q.set([R(), R(), .7 + .6 * R(), .5 + .5 * R()], i * 4); } g.setAttribute('aP', new T.InstancedBufferAttribute(P, 4)); g.setAttribute('aQ', new T.InstancedBufferAttribute(Q, 4)); g.instanceCount = n;
        ru = { ...noise(), time: U.time, wind: u(new T.Vector2()), eye: U.eye, box: u(box), cA: U.cA, cB: U.cB, hz: U.hz, k: u(1), far: U.far }; rag = asSky(new T.Mesh(g, K.mat.shader({ uniforms: ru, vertexShader: SCUD_V, fragmentShader: NOISE + SCUD_F, depthTest: false, depthWrite: false, fog: false, blending: T.CustomBlending, ...OVER })), -965); rag.name = 'Scud'; S.add(rag);
      }
      if (rag) { rag.visible = o.scud > 0; ru.k.value = clamp(o.scud) * .8; ru.wind.value.set(o.wind[0] * 1.6, o.wind[1] * 1.6); }
    }
    const undo = before(S, cam => { U.eye.value.setFromMatrixPosition(cam.matrixWorld); if (S.sunAt) U.sd.value.copy(S.sunAt); else if (S.sunLight) U.sd.value.copy(S.sunLight.position).sub(S.sunLight.target.position).normalize(); if (o.haze) U.hz.value.copy(lin(o.haze)); else fogOf(S, U.hz.value); });
    // The same field on this side, roughly: where the sun gets through
    const rd = (x, y, z, c) => EFFECTS.kit.readNoise(x, y, z, c), h = handle(S, o, { mesh, light(x, z) { const L = U.sd.value, t = (o.base) / max(L.y, .05), X = (x + L.x * t - U.blown.value.x) / o.scale, Z = (z + L.z * t - U.blown.value.y) / o.scale, w = rd(X * .42, Z * .42, 0, 1); let k = o.cover >= 1 ? .06 : ss(1 - o.cover + .14, 1 - o.cover - .1, w); for (const b of o.breaks) { const d = dirOf(b.at), a = Math.acos(clamp(d.dot(L), -1, 1)); k = max(k, 1 - ss((b.size ?? 14) * PI / 360 * .6, (b.size ?? 14) * PI / 360 * 1.3, a)); } return clamp(k); },
      set: apply, update(t) { U.time.value = t; U.blown.value.set(o.wind[0] * t, o.wind[1] * t); }, dispose() { undo(); mesh.removeFromParent(); mesh.geometry.dispose(); m.dispose(); if (rag) { rag.removeFromParent(); rag.geometry.dispose(); rag.material.dispose(); } } });
    apply(); return h;
  }

  // ------------------------------------------------------------------ noise on this side: a table read smoothly, turned from size to size so its squares never line up
  let TAB = null; const tab = () => TAB ||= (() => { const R = K.rng(4096); return Float32Array.from({ length: 65536 }, () => R()); })();
  const at = (i, j, s) => TAB[(Math.imul(i, 7919) ^ Math.imul(j, 104729) ^ Math.imul(s, 15485863)) >>> 3 & 65535];
  function vn(x, y, s) { const i = floor(x), j = floor(y); let a = x - i, b = y - j; a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); const p = at(i, j, s), q = at(i + 1, j, s), r = at(i, j + 1, s); return p + (q - p) * a + (r - p) * b + (p - q - r + at(i + 1, j + 1, s)) * a * b; }
  const fbm = (x, y, s = 0, n = 4) => { let t = 0, a = .5, w = 0; for (let i = 0; i < n; i++) { t += a * vn(x, y, s + i); w += a; a *= .5; const q = x * 1.62 - y * 1.21 + 3.7; y = x * 1.21 + y * 1.62 + 8.1; x = q; } return t / w; };
  const ridged = (x, y, s = 0, n = 4) => { let t = 0, a = .5, w = 0, k = 1; for (let i = 0; i < n; i++) { const v = 1 - abs(vn(x, y, s + i) * 2 - 1), q = v * v; t += a * q * k; w += a; k = clamp(q * 1.6, .2, 1); a *= .5; const X = x * 1.68 - y * 1.24 + 5.2; y = x * 1.24 + y * 1.68 + 1.3; x = X; } return t / w; };

  // ------------------------------------------------------------------ running water
  // Each cell sends its water to its lowest neighbour; what comes from above is added up, and the bed is cut the faster the more of it there
  // is and the steeper it runs. The land rises again toward its first shape, so valleys settle into it. What stands too steep slips.
  // The order is worked out from the lowest cell up, so every step solves the whole net at once, however long the rivers.
  function* carving({ n = 256, cell = 16, at: mid = [0, 0], height, steps = 40, strength = 1, slope = 1.1, keep = null, seed = 1 }) {
    tab(); const N = n * n, h = new Float32Array(N), h0 = new Float32Array(N), k0 = new Float32Array(N), to = new Int32Array(N), run = new Float32Array(N), area = new Float32Array(N), first = new Int32Array(N), next = new Int32Array(N), order = new Int32Array(N), pile = new Int32Array(N);
    const x0 = mid[0] - (n - 1) / 2 * cell, z0 = mid[1] - (n - 1) / 2 * cell, off = [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1], len = off.map((_, i) => (i < 4 ? 1 : Math.SQRT2) * cell);
    for (let j = 0, i = 0; j < n; j++) { for (let k = 0; k < n; k++, i++) { const x = x0 + k * cell, z = z0 + j * cell, e = !j || !k || j === n - 1 || k === n - 1; h0[i] = height(x, z); h[i] = h0[i] + (steps ? (at(k, j, seed) - .5) * cell * .06 : 0); k0[i] = e ? 0 : keep ? 1 - clamp(keep(x, z)) : 1; } yield; }
    for (let s = 0; s < steps; s++) {
      first.fill(-1); let m = 0;
      for (let i = 0; i < N; i++) { area[i] = 1; to[i] = i; if (k0[i] <= 0) continue; let best = 0; for (let q = 0; q < 8; q++) { const d = (h[i] - h[i + off[q]]) / len[q]; if (d > best) { best = d; to[i] = i + off[q]; run[i] = len[q]; } } }
      for (let i = N - 1; i >= 0; i--) if (to[i] !== i) { next[i] = first[to[i]]; first[to[i]] = i; }
      for (let i = 0; i < N; i++) if (to[i] === i) { let p = 0; pile[p++] = i; while (p) { const c = pile[--p]; order[m++] = c; for (let d = first[c]; d >= 0; d = next[d]) pile[p++] = d; } }
      for (let q = N - 1; q >= 0; q--) { const i = order[q]; if (to[i] !== i) area[to[i]] += area[i]; }
      for (let q = 0; q < N; q++) { const i = order[q], r = to[i]; if (k0[i] <= 0) continue; const up = (h0[i] - h[i]) * .10; if (r === i) { h[i] += max(up, 0) + cell * .02; continue; }
        const f = .055 * strength * k0[i] * sqrt(area[i]) * cell / run[i], v = (h[i] + up + f * h[r]) / (1 + f), top = h[r] + slope * run[i]; h[i] = k0[i] < 1 ? lerp(h0[i], min(v, top), k0[i]) : min(v, top); }
      yield;
    }
    // crests a little worn, stream beds left sharp
    const w = Float32Array.from(h); if (steps) for (let i = n; i < N - n; i++) { if (k0[i] <= 0) continue; const m = (w[i - 1] + w[i + 1] + w[i - n] + w[i + n]) / 4; h[i] = w[i] + (m - w[i]) * (m < w[i] ? .4 : .12) * k0[i]; }
    const wet = Float32Array.from(area, a => clamp(Math.log2(a) / 11)), c4 = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    const read = (x, z) => { const p = (x - x0) / cell, q = (z - z0) / cell, i = floor(p), j = floor(q); if (i < 1 || j < 1 || i > n - 3 || j > n - 3) return height(x, z); const s = p - i, t = q - j, o = j * n + i, r = k => c4(h[o + k * n - 1], h[o + k * n], h[o + k * n + 1], h[o + k * n + 2], s), v = c4(r(-1), r(0), r(1), r(2), t), e = min(i, j, n - 1 - i, n - 1 - j); return e < 6 ? lerp(height(x, z), v, clamp((e - 1) / 5)) : v; };
    read.flow = (x, z) => { const p = (x - x0) / cell, q = (z - z0) / cell, i = floor(p), j = floor(q); if (i < 0 || j < 0 || i > n - 2 || j > n - 2) return 0; const s = p - i, t = q - j, o = j * n + i; return (wet[o] * (1 - s) + wet[o + 1] * s) * (1 - t) + (wet[o + n] * (1 - s) + wet[o + n + 1] * s) * t; };
    return read;
  }
  const finish = it => { let r; while (!(r = it.next()).done); return r.value; }, sliced = async it => { let r; while (!(r = it.next()).done) await window.K?.slice?.(); return r.value; };

  // ------------------------------------------------------------------ rock
  const ROCK = { dark: '#46423f', mid: '#746a61', light: '#a3988a', soil: '#4a453f', scree: '#6b645c', strata: .6, dip: [.12, .05], band: 14, wet: 0, size: 1, gravel: 1 };
  function rockMaterial(opts = {}, land = false) {
    const o = { ...ROCK, ...opts }, few = lite(), cu = { rD: u(C()), rM: u(C()), rL: u(C()), rS: u(C()), rG: u(C()), rA: u(new T.Vector4()), rB: u(new T.Vector4()) }, m = K.mat({ color: '#ffffff', roughness: .95, metalness: 0 });
    m.userData.keep = true; m.userData.rock = o;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, noise(), cu);
      sh.vertexShader = `varying vec3 rkP, rkN; ${land ? 'attribute vec4 aSt; varying vec4 vSt;' : ''}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 q = vec4( transformed, 1. ); vec3 n = objectNormal;
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; mat3 im = mat3( instanceMatrix ); n = im * ( n / vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) ) );
        #endif
        rkP = ( modelMatrix * q ).xyz; rkN = normalize( mat3( modelMatrix ) * n ); ${land ? 'vSt = aSt;' : ''} }`);
      sh.fragmentShader = NOISE + `varying vec3 rkP, rkN; ${land ? 'varying vec4 vSt;' : ''} uniform vec3 rD, rM, rL, rS, rG; uniform vec4 rA, rB; vec3 rkG; float rkRough, rkSun; // rA: strata, dip x, dip z, band   rB: wet, water y, size
        // stones in some of the cells of a net, each of its own size and off its middle: xy the lean of its side, z its number, 0 between them
        vec3 pebble( vec2 q, float fill ) { vec2 cell = floor( q ); vec3 got = vec3( 0. ); float best = 1.; for ( int a = -1; a < 2; a ++ ) for ( int b = -1; b < 2; b ++ ) { vec2 w = cell + vec2( a, b ), r = fract( sin( vec2( dot( w, vec2( 127.1, 311.7 ) ), dot( w, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 ), r2 = fract( r * 91.7 + r.yx * 37.3 ); if ( r2.x > fill ) continue; vec2 o = q - w - .1 - .8 * r; float t = r.x * 6.2832, c = cos( t ), s = sin( t ); vec2 m = mat2( c, s, -s, c ) * o * vec2( 1., 1.2 + .8 * r2.y ); float e = length( m ) * ( 1. + .13 * sin( atan( m.y, m.x + 1e-5 ) * 3. + r.y * 6. ) ) / ( .16 + .30 * r.y * r.y ); if ( e < best ) { best = e; got = vec3( - normalize( o + 1e-4 ) * smoothstep( .25, 1., e ), .05 + .95 * r2.y ); } } return got; }
        float ledge( float y ) { float f = fract( y ); return smoothstep( 0., .16, f ) * ( 1. - .55 * smoothstep( .5, 1., f ) ); }\n` + sh.fragmentShader.replace('#include <map_fragment>', `
        { vec3 n = normalize( rkN ), p = rkP / rB.z; float d = length( vViewPosition ) / rB.z, px = d * .0009, up = n.y, st = ${land ? 'vSt.x' : '1.'}; rkSun = st; float ao = ${land ? 'vSt.y' : '1.'}, flow = ${land ? 'vSt.z' : '0.'}, loose = ${land ? 'vSt.w' : 'smoothstep( .80, .95, up ) * rB.w'};
          vec4 A = n4( p / 310. ), B = n4( p / 74. + 3. ), D = n4( p / 17. + 7. );
          // beds of rock, tilted, of uneven thickness, broken and shifted by faults: ledges stand out where it is steep
          float bed = ( p.y + dot( p.xz, rA.yz ) + ( A.r - .5 ) * 34. + ( B.r - .5 ) * 7. ) / rA.w, lay = n4( vec3( bed * .19, .4, A.g * .3 ) ).r, fineBed = n4( vec3( bed * .83, .2, 5. ) ).a; float steep = smoothstep( .93, .62, up ), kB = ( 1. - smoothstep( .15, .6, px / rA.w * 5. ) );
          // four sizes of relief, each only while it is larger than a point of the picture
          vec3 g = vec3( 0. ); float cav = 0.; for ( int i = NR0; i < 5; i ++ ) { float L = i == 0 ? 21. : i == 1 ? 6.4 : i == 2 ? 1.9 : i == 3 ? .52 : .15, k = 1. - smoothstep( .05, .22, px / L * 3.2 ); if ( k < .03 ) continue; vec3 q = p / ( L * 4. ) + float( i ) * 2.3; float e = .018; vec4 a = n4( q ), x = n4( q + vec3( e, 0., 0. ) ), y = n4( q + vec3( 0., e, 0. ) ), z = n4( q + vec3( 0., 0., e ) ); vec4 mixr = i < 2 ? vec4( .18, 0., .62, .30 ) : vec4( .30, 0., .45, .45 ); float ha = dot( a, mixr ); g += k * ( i == 0 ? .30 : i == 1 ? .62 * ( 1. - .7 * loose ) : i == 2 ? .9 * ( 1. - .45 * loose ) : i == 3 ? .7 + .5 * loose : 1.0 * loose + .4 ) * ( vec3( dot( x, mixr ), dot( y, mixr ), dot( z, mixr ) ) - ha ) / e * .05; cav += k * ( ha - .62 ); }
          float lg = ledge( bed ) - ledge( bed + .10 ); g.y += lg * steep * rA.x * kB * 1.1; g -= n * dot( g, n ); rkG = g * mix( 1., .62, loose ) * mix( .30, 1., rB.w );
          vec3 rock = mix( rD, rM, smoothstep( .25, .62, lay * .6 + B.g * .4 ) ); rock = mix( rock, rL, smoothstep( .54, .74, lay * .55 + fineBed * .30 + D.r * .15 ) * ( .35 + .65 * rA.x ) ); rock *= mix( 1., .72 + .5 * fineBed, rA.x * steep * kB ); rock *= .80 + .40 * D.b;
          vec3 drift = mix( rG, rS, smoothstep( .42, .60, B.g * .5 + D.g * .5 ) ) * ( .78 + .44 * D.a ); // loose ground: fine grit, and in uneven patches stones from a thumb's to a head's size, far fewer of the large ones
          float near = ( 1. - smoothstep( .018, .06, px / .3 ) ) * loose * rB.w; if ( near > .02 ) { vec4 pat = n4( p / 5.3 + 11. ); float patchy = smoothstep( .50, .72, pat.r * .55 + D.r * .3 + pat.b * .15 ); vec3 a = pebble( p.xz / .62 + D.rg * 1.3, .05 + .16 * patchy ), b = pebble( p.xz / .21 + D.gb * 1.7 + 7.3, .04 + .34 * patchy ), k = pebble( p.xz / .085 + D.br + 3.1, .05 + .42 * patchy ); float small = 1. - smoothstep( .006, .022, px / .3 ); vec3 w = vec3( step( .001, a.z ), step( .001, b.z ), step( .001, k.z ) * small ) * near;
            drift *= mix( 1., .72 + .55 * fract( k.z * 7.3 ), w.z * .8 ); drift *= mix( 1., .68 + .6 * fract( b.z * 5.1 ), w.y ); drift *= mix( 1., .66 + .6 * fract( a.z * 3.7 ), w.x ); vec2 lean = a.z > 0. ? a.xy : b.z > 0. ? b.xy : k.xy * w.z; rkG.xz += lean * near * .62; }
          vec3 c = mix( rock, drift, loose * ( 1. - .55 * smoothstep( .55, .75, D.b ) ) );
          c *= clamp( 1. + cav * 1.7, .38, 1.5 ) * mix( .42, 1., ao );
          float edge = rB.y > -1e5 ? smoothstep( 1.6 + 2.2 * ( D.r - .3 ), -.4, rkP.y - rB.y ) : 0., wet = clamp( max( rB.x * ( .35 + .65 * smoothstep( .40, .62, B.r * .6 + D.g * .4 + flow * .3 ) ), max( edge, flow * rB.x * 1.4 ) ), 0., 1. );
          c *= mix( 1., .46, wet ); rkRough = mix( .96 - .1 * fineBed, mix( .70, .50, up * up ) + .22 * ( D.a - .5 ), wet ); diffuseColor.rgb = c; }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rkRough;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize( normal - ( viewMatrix * vec4( rkG, 0. ) ).xyz );')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= rkSun; reflectedLight.directSpecular *= rkSun;');
    };
    m.defines = { ...(m.defines || {}), NR0: few ? 1 : 0 }; m.customProgramCacheKey = () => 'cosmos rock ' + land;
    m.setRock = p => { Object.assign(o, p); for (const [k, n] of [['rD', 'dark'], ['rM', 'mid'], ['rL', 'light'], ['rS', 'scree'], ['rG', 'soil']]) cu[k].value.copy(lin(o[n])); cu.rA.value.set(o.strata, o.dip[0], o.dip[1], o.band); cu.rB.value.set(o.wet, o.water ?? -1e6, o.size, clamp(o.gravel)); return m; }; return m.setRock({});
  }

  // ------------------------------------------------------------------ the land
  async function terrain(S, opts = {}) {
    tab(); const o = { size: 4000, height: null, erode: {}, rock: {}, detail: 1, eye: [0, 0], look: 0, rough: 1, seed: 1, water: null, shade: true, stones: 1, ...opts }, few = lite(), [ox, oz] = o.eye, sd = o.seed * 31, rest = () => window.K?.slice?.();
    const first = o.height || ((x, z) => o.size * .05 * (fbm(x / o.size * 2.6, z / o.size * 2.6, sd, 4) - .45) * ss(60, 700, hypot(x - ox, z - oz)));
    const e = { strength: 1, slope: 1.1, steps: few ? 26 : 40, ...o.erode, ...(o.erode === false ? { steps: 0 } : {}) }, dry = !e.steps, n = min(few ? 256 : 560, Math.ceil(2 * o.size / (e.cell || o.size / 260)) + 8), worn = await sliced(carving({ ...e, n, cell: (2 * o.size + 200) / n, at: [ox, oz], height: first, seed: sd })), flow = dry ? () => 0 : worn.flow;
    const keep = e.keep || (() => 0), cellR = 2 * o.size / n;
    // Over the eroded net: ledges, blocks and gullies too small for its cells, the more the steeper it is
    const H = (x, z) => { const kp = dry ? 1 : keep(x, z), own = dry ? 1 : ss(.6, 1, kp), k = o.rough * (1 - keep(x, z)); let y = own < 1 ? worn(x, z) : 0; if (own > 0) y = lerp(y, first(x, z), own); if (k <= 0) return y; const d = max(2, cellR * .5), sl = clamp(hypot(worn(x + d, z) - worn(x - d, z), worn(x, z + d) - worn(x, z - d)) / (2 * d)), s = .12 + .88 * ss(.12, .7, sl); return y + k * ((ridged(x / 61, z / 61, sd + 7, 4) - .38) * 9 * s + (ridged(x / 14.5, z / 14.5, sd + 11, 3) - .4) * 2.2 * s + (fbm(x / 3.7, z / 3.7, sd + 17, 3) - .5) * .5 * (.35 + s)); };

    // rings round the eye, finer the nearer; columns closer where it looks
    const W = Math.round((few ? 300 : 460) * sqrt(o.detail) / 12) * 12, step = (few ? .024 : .0155) / sqrt(o.detail), rs = [0]; for (let r = .7; r < o.size;) { rs.push(r); r += max(few ? .7 : .42, r * step); } rs.push(o.size); const M = rs.length;
    const th = new Float32Array(W + 1), a0 = atan2(-cos(o.look * PI / 180), sin(o.look * PI / 180)); { const F = 4096, sum = [0]; for (let i = 0; i < F; i++) { const a = (i + .5) / F * TAU, q = atan2(sin(a - a0), cos(a - a0)); sum.push(sum[i] + 1 + 1.5 * exp(-((q / .85) ** 2))); } for (let i = 0, k = 0; i <= W; i++) { const w = sum[F] * i / W; while (k < F - 1 && sum[k + 1] < w) k++; th[i] = (k + (w - sum[k]) / (sum[k + 1] - sum[k])) / F * TAU; } th[W] = TAU; }
    const N = M * W, hs = new Float32Array(N), cs = Float32Array.from({ length: W }, (_, i) => cos(th[i])), sn = Float32Array.from({ length: W }, (_, i) => sin(th[i])); let lo = 1e9, hi = -1e9;
    for (let j = 0; j < M; j++) { for (let i = 0; i < W; i++) { const y = hs[j * W + i] = H(ox + cs[i] * rs[j], oz + sn[i] * rs[j]); lo = min(lo, y); hi = max(hi, y); } await rest(); }
    const nor = new Float32Array(N * 3), st = new Uint8Array(N * 4), sun = o.shade && (S.sunAt || (S.sunLight && S.sunLight.position.clone().sub(S.sunLight.target.position).normalize())), DIR = [0, 1, 2, 3, 4, 5].map(q => [cos(q * 1.0472 + .3), sin(q * 1.0472 + .3)]);
    for (let j = 0; j < M; j++) { const r = rs[j], E = max(2.5, r * .03); for (let i = 0; i < W; i++) {
      const q = j * W + i, y = hs[q], x = ox + cs[i] * r, z = oz + sn[i] * r, a = min(M - 1, j + 1), b = max(0, j - 1), dr = (hs[a * W + i] - hs[b * W + i]) / (rs[a] - rs[b]), da = j ? (hs[j * W + (i + 1) % W] - hs[j * W + (i + W - 1) % W]) / ((i ? th[i + 1] - th[i - 1] : th[1] + TAU - th[W - 1]) * r) : 0, gx = dr * cs[i] - da * sn[i], gz = dr * sn[i] + da * cs[i], l = 1 / sqrt(1 + gx * gx + gz * gz); nor[q * 3] = -gx * l; nor[q * 3 + 1] = l; nor[q * 3 + 2] = -gz * l;
      let ao = 0; for (const [c, s] of DIR) ao += clamp(max((worn(x + c * E, z + s * E) - y) / E, (worn(x + c * E * 4, z + s * E * 4) - y) / (E * 4)), 0, 1); ao = 1 - .8 * ao / 6;
      let lit = 1; if (sun) { const f = hypot(sun.x, sun.z) || 1e-3, ux = sun.x / f, uz = sun.z / f, t = sun.y / f; for (let k = 0, d = max(30, r * .03); k < 16 && lit > 0 && d < o.size * 1.4; k++, d *= 1.38) { if (y + d * t > hi) break; lit = min(lit, .5 - (worn(x + ux * d, z + uz * d) - (y + 1 + d * t)) / (d * .05)); } lit = clamp(lit); }
      const f = flow(x, z), loose = ss(.66, .86, l + (fbm(x / 21, z / 21, sd + 23, 2) - .5) * .22 + (f > .35 ? .06 : 0));   // scree and soil lie where it is flat enough to hold them
      st[q * 4] = 255 * lit; st[q * 4 + 1] = 255 * ao; st[q * 4 + 2] = 255 * ss(.25, .75, f); st[q * 4 + 3] = 255 * loose; } if (j % 8 === 7) await rest(); }
    const mat = rockMaterial({ water: o.water, ...o.rock }, true), group = new T.Group(); group.name = 'Land'; const ringAt = r => { let a = 0; while (a < M - 1 && rs[a] < r) a++; return a; };
    for (const [ra, rb, parts] of [[0, 40, 1], [40, 420, 6], [420, 1500, 12], [1500, 1e9, 12]]) { const j0 = ra ? ringAt(ra) : 0, j1 = min(M - 1, ringAt(rb)); if (j1 <= j0) continue; for (let s = 0; s < parts; s++) {
      const per = W / parts, w2 = per + 1, m0 = j1 - j0 + 1, P = new Float32Array(m0 * w2 * 3), Q = new Float32Array(m0 * w2 * 3), A = new Uint8Array(m0 * w2 * 4), I = new Uint32Array((m0 - 1) * per * 6); let k = 0;
      for (let j = 0; j < m0; j++) for (let i = 0; i < w2; i++) { const c = (s * per + i) % W, q = (j + j0) * W + c, d = j * w2 + i; P[d * 3] = ox + cs[c] * rs[j + j0]; P[d * 3 + 1] = hs[q]; P[d * 3 + 2] = oz + sn[c] * rs[j + j0]; for (let v = 0; v < 3; v++) Q[d * 3 + v] = nor[q * 3 + v]; for (let v = 0; v < 4; v++) A[d * 4 + v] = st[q * 4 + v]; }
      for (let j = 0; j < m0 - 1; j++) for (let i = 0; i < per; i++) { const a = j * w2 + i, b = a + 1, c = a + w2, d = c + 1; I[k++] = a; I[k++] = b; I[k++] = c; I[k++] = b; I[k++] = d; I[k++] = c; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setAttribute('aSt', new T.BufferAttribute(A, 4, true)); g.setIndex(new T.BufferAttribute(I, 1)); const x = new T.Mesh(g, mat); x.name = 'Land'; x.receiveShadow = true; x.castShadow = rb <= 1500; x.userData.keep = x.userData.noContact = true; group.add(x); } await rest(); }
    // loose stone round the eye: many small, few large, half in the ground, thicker where it lies at the foot of something steep. Two shapes a form: near and large, or not
    const stoneMat = o.stones > 0 && COSMOS.rock ? rockMaterial({ ...o.rock, strata: (o.rock.strata ?? .6) * .4, water: o.water }) : null; if (stoneMat) {
      const R = K.rng(o.seed * 313 + 5), want = Math.round((few ? 600 : 2600) * o.stones), piles = Array.from({ length: 9 }, () => []), q = new T.Quaternion(), e3 = new T.Euler(), M4 = new T.Matrix4(), s3 = V(); let made = 0;
      for (let i = 0; i < want * 3 && made < want; i++) { const r = 5 + 300 * pow(R(), 1.7), a = o.look * PI / 180 - PI / 2 + (R() < .7 ? (R() - .5) * 2.4 : R() * TAU), x = ox + cos(a) * r, z = oz + sin(a) * r, y = H(x, z), big = min(3.4, .13 * pow(R() + 1e-4, -.62)) * (.7 + r / 160); if (big > r * .11 || keep(x, z) > .3 || (o.water != null && y < o.water - big)) continue; const sl = hypot(H(x + 6, z) - H(x - 6, z), H(x, z + 6) - H(x, z - 6)) / 12; if (sl > .75 || R() > .28 + 1.6 * sl) continue;
        q.setFromEuler(e3.set(R() * TAU, R() * TAU, R() * TAU)); piles[(made % 3) + (big / r > .035 ? 0 : big / r > .012 ? 3 : 6)].push(M4.compose(V(x, y - big * .10, z), q, s3.set(big, big * (.6 + .5 * R()), big)).clone()); made++; if (made % 120 === 0) await rest(); }
      piles.forEach((L, i) => { if (!L.length) return; const m = new T.InstancedMesh(COSMOS.rock(11 + i % 3, max(0, (few ? 1 : 2) - (i / 3 | 0))), stoneMat, L.length); L.forEach((x, k) => m.setMatrixAt(k, x)); m.name = 'Stones'; m.frustumCulled = false; m.castShadow = i < 6; m.receiveShadow = true; m.userData.keep = true; group.add(m); });
    }
    S.add(group);
    return { mesh: group, material: mat, options: o, heightAt: H, flowAt: flow, low: lo, high: hi, normalAt(x, z, e = .6) { return V(H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)).normalize(); }, set(p) { for (const m of [mat, stoneMat]) m?.setRock({ ...(p.rock || {}), ...(p.wet != null ? { wet: p.wet } : {}) }); redraw(); return this; }, dispose() { group.removeFromParent(); for (const x of group.children) { if (x.isInstancedMesh) x.dispose(); else x.geometry.dispose(); } mat.dispose(); stoneMat?.dispose(); redraw(); } };
  }

  // ------------------------------------------------------------------ geysers
  const GEY_V = `attribute vec4 aA, aB; varying vec2 vUv; varying vec4 vK; uniform float time; uniform vec2 wind; attribute vec4 aC; // aA: place, height   aB: phase, every, last, seed   aC: width, lean x, z, kind
    float hs( float n ) { return fract( sin( n * 127.1 ) * 43758.5453 ); }
    void main() { float steam = aC.w > .5 ? 1. : 0., life = steam > .5 ? 5. + 4. * hs( aB.w + 3. ) : 2. * sqrt( 2. * aA.w / 9.81 ) * ( .72 + .4 * hs( aB.w ) ), cyc = aB.y > 0. ? aB.y : life, born, age;
      // a puff leaves at its own moment of the burst, and lives on after it
      if ( aB.y > 0. ) { float b0 = aB.x + ( aB.z + steam * 4.5 ) * hs( aB.w + 9. ), k = floor( ( time - b0 ) / cyc ); born = b0 + k * cyc; } else { float b0 = life * hs( aB.w + 9. ); born = b0 + floor( ( time - b0 ) / life ) * life; } age = time - born; float a = age / life, on = age >= 0. && a < 1. ? 1. : 0.;
      float burst = aB.y > 0. ? smoothstep( 0., .22, ( born - floor( ( born - aB.x ) / cyc ) * cyc - aB.x ) / aB.z ) : 1.; float late = aB.y > 0. ? max( 0., ( born - floor( ( born - aB.x ) / cyc ) * cyc - aB.x ) / aB.z - 1. ) : 0.; burst = mix( .35, 1., burst ) * exp( - late * 2.6 );
      vec3 p = aA.xyz; float sp = 6.2832 * hs( aB.w + 1. ), sq = sqrt( hs( aB.w + 2. ) ), sz;
      if ( steam > .5 ) { float top = .30 + .70 * hs( aB.w + 4. ), up = top * ( 1. - pow( 1. - a, 1.7 ) ); p.y += aA.w * up * burst; p.xz += vec2( cos( sp ), sin( sp ) ) * sq * aC.x * ( .5 + 5.5 * up ) + aC.yz * aA.w * up * .5 + wind * age * ( .35 + up ); sz = aC.x * ( .9 + 5.2 * up + 2. * a ); vK = vec4( .30 * smoothstep( 0., .08, a ) * pow( 1. - a, 2.4 ) * mix( 1., .45, up ) * ( .35 + .65 * exp( - late ) ), .9, aB.w, a ); }
      else { float v0 = sqrt( 2. * 9.81 * aA.w * burst ) * ( .8 + .25 * hs( aB.w + 4. ) ), y = v0 * age - 4.905 * age * age; if ( y < -1. ) on = 0.; p.y += y; p.xz += vec2( cos( sp ), sin( sp ) ) * sq * aC.x * ( .22 + 2.3 * a ) + aC.yz * v0 * age * .35 + wind * age * age * .16; sz = aC.x * ( .42 + 1.5 * a ); vK = vec4( .85 * smoothstep( 1., .55, a ), .35, aB.w, a ); }
      vec4 mv = viewMatrix * vec4( p, 1. ); mv.xy += position.xy * sz; vUv = position.xy; gl_Position = on > .5 ? projectionMatrix * mv : vec4( 2., 2., 2., 1. ); }`;
  const GEY_F = `varying vec2 vUv; varying vec4 vK; uniform vec3 col, sun, amb, up, fogC; uniform vec3 fogR; void main() { float r = length( vUv ); if ( r > 1. ) discard; vec4 a = n4( vec3( vUv * .30 + vK.z * 3.7, vK.z * 9. + vK.w * .25 ) ), b = n4( vec3( vUv * .9 + vK.z * 5., vK.w * .5 ) ); float d = a.r * .55 + b.g * .3 + b.a * .15, al = smoothstep( .30 + .42 * r, .74 + .1 * r, d + .16 ) * smoothstep( 1., .55, r ) * vK.x;
      vec3 c = col * ( amb + sun * ( .35 + .5 * clamp( dot( vUv, up.xy ) * .8 + ( b.r - .5 ) * 1.6, -.4, 1. ) ) ); float f = smoothstep( fogR.x, fogR.y, 1. / gl_FragCoord.w ); gl_FragColor = vec4( mix( c, fogC, f ), al ); ${OUT} }`;
  const grey = C();
  function geysers(S, opts = {}) {
    const o = { spots: [], colour: '#dfe6ea', wind: [2, 0], steam: 1, ...opts }, per = lite() ? 60 : 90, U = { ...noise(), time: u(0), wind: u(new T.Vector2()), col: u(C()), sun: u(C()), amb: u(C()), up: u(V()), fogC: u(C()), fogR: u(V(1e6, 2e6, 0)) }; let mesh = null;
    const m = K.mat.shader({ uniforms: U, vertexShader: GEY_V, fragmentShader: NOISE + GEY_F, transparent: true, depthWrite: false, fog: false });
    function sow() {
      if (mesh) { mesh.geometry.dispose(); mesh.removeFromParent(); } const n = o.spots.length * per, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2), A = new Float32Array(n * 4), B = new Float32Array(n * 4), D = new Float32Array(n * 4); let i = 0; g.index = q.index; g.setAttribute('position', q.attributes.position);
      o.spots.forEach((s, k) => { const ev = s.every ?? 11; for (let j = 0; j < per; j++, i++) { A.set([...s.at, s.height ?? 40], i * 4); B.set([s.start ?? k * 2.7, ev, s.last ?? 5, k * 131 + j + 1], i * 4); D.set([s.width ?? 3, ...(s.lean || [0, 0]), j < per * .36 * o.steam ? 1 : 0], i * 4); } });
      for (const [k, a] of [['aA', A], ['aB', B], ['aC', D]]) g.setAttribute(k, new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n; mesh = h.mesh = new T.Mesh(g, m); mesh.name = 'Geysers'; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.userData.keep = mesh.userData.noContact = true; S.add(mesh);
    }
    const undo = before(S, cam => { const L = S.sunLight, H = S.hemiLight, f = S.scene.fog; if (L) { U.sun.value.copy(L.color).multiplyScalar(L.intensity * .30); const d = V().copy(L.position).sub(L.target.position).normalize().transformDirection(cam.matrixWorldInverse); U.up.value.copy(d); } if (H) { U.amb.value.copy(H.color); const g = (H.color.r + H.color.g + H.color.b) / 3; U.amb.value.lerp(grey.setRGB(g, g, g), .7).multiplyScalar(H.intensity * .34); } if (f) { fogOf(S, U.fogC.value); U.fogR.value.set(f.near, f.far, 0); } });
    const h = handle(S, o, { mesh: null, on(i, t) { const s = o.spots[i]; if (!s) return 0; const ev = s.every ?? 11; if (!ev) return 1; const a = (((t - (s.start ?? i * 2.7)) % ev) + ev) % ev, L = s.last ?? 5; return ss(0, .25 * L, a) * (1 - ss(L * .9, L * 1.25, a)); },
      set(p) { U.wind.value.set(...o.wind); U.col.value.copy(lin(o.colour)); if (!p || p.spots || p.steam != null) sow(); }, update(t) { U.time.value = t; }, dispose() { undo(); mesh?.geometry.dispose(); mesh?.removeFromParent(); m.dispose(); } });
    U.wind.value.set(...o.wind); U.col.value.copy(lin(o.colour)); sow(); return h;
  }

  Object.assign(COSMOS, { air, clouds, terrain, geysers, rockMaterial, erode: o => finish(carving(o)) }); Object.assign(COSMOS.kit, { vn, fbm, ridged, lin, carving, tab });
})();
