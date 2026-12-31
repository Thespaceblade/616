// 616 | The cosmos kit: space, planets seen from orbit, and the way down from space into a scene. One system for every place off the Earth.
// Load after core/sky.js and core/effects.js (whose block of noise it shares). In NEED (engine.js), before the scene's own file:
//   ['core/effects.js', 'core/cosmos.js', 'core/cosmos-land.js', 'core/cosmos-rocks.js', ...]     list only the files the scene uses
// dev/cosmos.html shows all of it. Ships are in core/spacecraft.js.
//
//   cosmos.js        COSMOS.space  COSMOS.planet  COSMOS.approach  COSMOS.stages
//   cosmos-land.js   COSMOS.air  COSMOS.clouds  COSMOS.terrain  COSMOS.geysers     an alien surface: its sky, cloud and ground
//   cosmos-rocks.js  COSMOS.asteroids
//
// Every call gives a handle: update(t), set({ any option }), dispose(), options, and mesh or group. Whatever moves is a function of the scene's
// clock (S.up calls update), so a still repeats. set() may be called at any time and draws the picture again.
//
// Directions. Wherever a direction is asked for (the sun, a nebula, a break in the cloud): [x, y, z] of any length, toward the thing; or
// { bearing, height } in degrees: bearing clockwise from -z (north), seen from above, height over the horizon.
//
// ------------------------------------------------------------------ COSMOS.space(S, o)    the backdrop of a scene in space, and its light
//   seed       1             another number, another sky
//   stars      1             how many: 1 is about 9,000 (3,500 on phones). 0: none
//   band       { axis: [.2, 1, .1], strength: 1 }     the galaxy's own band, its pole along axis. false: none
//   nebula     'gold' | 'teal' | 'violet' | 'red' | false, or a list of clouds, at most four:
//              [{ at: direction, size: .9 (1: a quarter of the sky), colour, colour2 (near its stars; at its rim), density: 1, dust: 1, glow: 1, seed }]
//   sun        { at: direction, colour: '#fff1dc', size: 1.2 (degrees across), power: 1 }     false: none to be seen
//   light      { key: 2.6, fill: .35, sky: '#6f7f9c', ground: '#3a3440', size: 400, at: [0, 0, 0] }     the scene's sun lamp (from `sun.at`) and the
//              light from all round. size: metres of shadow, at: its middle. false: the scene hangs its own
//   exposure   1             gain   1    brightness of nebula and band
//   It sets S.lookOwn, S.skyOwn, S.skyMesh, S.exposure, S.scene.environment and S.scene.fog = null, unless keep: true (a second sky for COSMOS.approach
//   or COSMOS.stages: nothing of the scene is touched and it starts hidden).
//   Handle: .group, .show(on), .sun (Vector3 toward the sun), .env (reflections).
//   Cost: 2 draws, 12 triangles and the stars. The sky is worked out once into a cube of pictures, a strip a frame; while it stands it costs one read.
//     COSMOS.space(S, { nebula: 'teal', sun: { at: [-.6, .3, .5] } });
//
// ------------------------------------------------------------------ COSMOS.planet(S, o)     a planet from orbit, drawn as sky: behind everything, never cut by S.far
//   at, radius   where its middle is and how large it is, in the scene's metres. Any distance will do
//   dir, angle   or: the direction it is seen in and how many degrees across it is (20)
//   surface    'rock' | 'ocean' | 'ice' | 'desert' | 'barren' | 'storm' (flooded rock under grey air) | 'gas', or an object over one of them:
//              { like: 'rock', seaLevel: 0..1 (0: dry), sea, low, mid, high, polar: colours, relief: 1, craters: 0..1, bands: 0..1, scale: 1 }
//   clouds     { cover: .5, colour, speed: .004 (radians a second), storms: 3, swirl: 1 } or a number (the cover), or 0
//   air        { colour: '#5a8fe0', thick: 1, height: .012 (of the radius), haze: .3, hazeColour } or false for a bare one. thick: 1 is the Earth's
//   lights     0             cities on the night side, 0 to 1
//   sun        direction; default: the scene's own (COSMOS.space, S.sunLight)       power  1   strength of its light
//   spin       0             radians a second      turn  [x, y, z]   how it is turned to begin with, radians     seed  1
//   fill       .015          light on the night side
//   solid      false         true: a sphere at its real place hides what flies behind it (one draw more)
//   Handle: .eye (null, or a Vector3 in planet radii from its middle: the camera stands THERE, whatever the scene's camera does. COSMOS.approach uses it)
//   Cost: 1 draw, 1,280 triangles; it is worked out per point of the picture.
//     COSMOS.planet(S, { at: [0, -9e6, -2e7], radius: 6.4e6, surface: 'ocean', lights: .8 });
//
// ------------------------------------------------------------------ COSMOS.approach(S, o)   from space into the scene, for the flight after the jump
//   It sets S.approach = { dur, back, pose(k), show(k) }, which the flight (engine.js) plays: k from 0, in space with the place ahead, to 1, exactly
//   S.cam (read when it is asked for, so what openings.js or an upright screen changes is followed). Both are functions of k alone. Call it last.
//   dur        4             seconds in       back  2.2    seconds out
//   A place with air:
//   body       a COSMOS.planet handle; made with a space of its own when left out, from `planet: {...}` and `space: {...}`
//   from       { alt: 2.4 (planet radii over the ground), el: 1.38, az: -.5 (radians off the opening's bearing), fov: 44 }
//   high       12            how many times further off than at the opening the scene is met     sink  1.2   radians it is met from (elevation)
//   mid        .56           when the scene takes the planet's place, inside the cloud          veil  .15   how long the cloud takes to close, in k
//   cloud      colour of that cloud. Default: from the planet's cloud over to the scene's haze
//   reach      S.far         metres round the opening that are drawn. S.far is raised, once, so that they are also seen from the farthest point of the way
//   A place without air, all in one space (the Kyln, Knowhere):
//   path       [{ p: [x, y, z], t: [x, y, z] looked at (default: along the way), fov, k }, ...]   from the start on; S.cam is added at the end
//   from, eye, to     the short way to the same: start, the opening it goes through, a last point on the way
//   dark       { k: .7, veil: .1 }    optional: it goes dark there for a moment, for a scene that changes over in a passage
//   Both:
//   calls      [{ k: .7, f: inside => {} }]    f(true) when k passes that point on the way in, f(false) on the way out; called again for k = 0 and k = 1,
//              so f must bear being told the same thing twice
//   space      [objects]     more that is drawn only before the change     stay  [objects]    what is drawn on both sides of it
//   whole      false         true: nothing of the scene is hidden in space (default for a path)
//   Handle: S.approach itself, plus .test(k, camera): puts any camera there, for a dev page.
//     COSMOS.approach(S, { planet: { surface: 'storm' }, space: { nebula: 'violet' } });
//     COSMOS.approach(S, { from: [0, 300, 9000], eye: [400, 900, 1900], to: [200, 500, 300], calls: [{ k: .72, f: inside => K.inside(inside) }] });
//
// ------------------------------------------------------------------ COSMOS.stages(S, { name: { ... }, ... })     surface, orbit and interior in one scene
//   Each stage: { show: [objects], exposure, far, near, fog, env, key: strength of the sun lamp, fill: of the light from all round, enter(), leave() }. The first one is on.
//   h.go(name)               changes over at once      h.now     its name
//   h.point(name, { id, name, p, t, fov, ... })        an entry for SC.<key>.points (core/viewpoints.js) that brings its stage with it
//   h.way([{ stage, p, t, fov, k, veil: 'cloud' | 'dark' | 0 }, ...])     -> { at(u, camera) }: one move of the camera through several stages, u from 0 to 1.
//                            Where the stage changes it goes through cloud, or the dark of an airlock, whichever the later entry says
window.COSMOS = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, min, max, abs, sqrt, exp, log, hypot, asin, atan2, pow } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), u = value => ({ value }), C = c => new T.Color(c);
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lite = () => !!window.LOOK && LOOK.state.tier !== 'full', D2 = PI / 180;
  const dirOf = (d, fall = [-.6, .4, .5]) => { d = d ?? fall; if (d.isVector3) return d.clone().normalize(); if (Array.isArray(d)) return V(...d).normalize(); const b = (d.bearing || 0) * D2, h = (d.height || 0) * D2; return V(sin(b) * cos(h), sin(h), -cos(b) * cos(h)); };
  const redraw = () => window.NYC?.redraw?.(3), renderer = () => window.NYC?.renderer || null;

  // ------------------------------------------------------------------ what the shaders share: a repeating block of noise (effects.js), read smoothly
  // r, g: soft, three sizes in one read    b: ridges    a: fine
  const NOISE = `
    precision highp sampler3D; uniform sampler3D cxN; uniform float cxS;
    vec4 n4( vec3 p ) { vec3 q = p * cxS - .5, i = floor( q ), f = q - i; f = f * f * ( 3. - 2. * f ); return textureLod( cxN, ( i + f + .5 ) / cxS, 0. ); }
    const mat3 cxT = mat3( 0., .8, .6, - .8, .36, - .48, - .6, - .48, .64 ); // a turn for the next size, so that the block's own directions do not line up
    float cxIgn( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }
`;
  const noise = () => { const t = EFFECTS.kit.noise(); return { cxN: u(t), cxS: u(t.image.width) }; };
  const OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';

  // The haze as light, for a shader that mixes it in before OUT. The fog's colour is the one it has on screen; with the screen passes look.js has turned
  // it into light by now, without them (phones) it is turned here, by the tone mapping run backward, so that it lands on that same colour.
  const oI = new T.Matrix3().set(1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602).invert(), iI = new T.Matrix3().set(.59719, .35458, .04823, .07600, .90834, .01566, .02840, .13383, .83777).invert(), hv = V();
  const unmap = y => { y = clamp(y, 0, .99); const a = 1 - .983729 * y, b = .0245786 - .432951 * y, c = -(.000090537 + .238081 * y); return (-b + sqrt(max(0, b * b - 4 * a * c))) / (2 * a); };
  const fogOf = (S, out) => { const f = S.scene.fog; if (!f) return out; out.copy(f.color); if (!lite()) return out; hv.set(min(out.r, .985), min(out.g, .985), min(out.b, .985)).applyMatrix3(oI); hv.set(unmap(hv.x), unmap(hv.y), unmap(hv.z)).applyMatrix3(iI).multiplyScalar(.6 / (S.exposure || 1)); return out.setRGB(max(0, hv.x), max(0, hv.y), max(0, hv.z)); };

  // Called before each picture of the scene, with the camera that takes it: before three.js looks over what to draw, so parts may still be changed.
  function before(S, f) {
    let L = S._cosmos; if (!L) {
      L = S._cosmos = []; const was = S.scene.onBeforeRender;
      S.scene.onBeforeRender = function (r, s, cam, to) { was?.call(this, r, s, cam, to); if (cam.isPerspectiveCamera && cam.layers.mask & 1) for (const g of L.slice()) g(cam, r); };
    }
    L.push(f); return () => { const i = L.indexOf(f); if (i >= 0) L.splice(i, 1); };
  }
  // A thing drawn as part of the sky: no depth, before everything solid.
  function asSky(m, order) { m.frustumCulled = false; m.renderOrder = order; m.userData.keep = m.userData.noContact = true; if (m.material) m.material.userData.nycFx = 1; return m; }
  function handle(S, o, h) {
    let dead = false; const run = t => { if (!dead) h.update(t); }; h.options = o; h.update ||= () => {};
    const off = h.dispose; h.dispose = () => { if (dead) return; dead = true; off?.(); for (const L of [S.ups, S.live]) { const i = L ? L.indexOf(run) : -1; if (i >= 0) L.splice(i, 1); } redraw(); };
    const change = h.set; h.set = (p = {}) => { if (dead) return h; Object.assign(o, p); change?.(p); h.update(S.t || 0); redraw(); return h; };
    S.up(run); return h;
  }

  // ------------------------------------------------------------------ pictures on the six sides of a cube, worked out once
  // A strip a call, so no frame waits for all of it. step(all): true when it stands.
  const VS2 = 'varying vec2 vUv; void main() { vUv = position.xy; gl_Position = vec4( position.xy, 0., 1. ); }';
  const FACE = 'uniform int cxF; varying vec2 vUv; vec3 cxDir() { vec2 q = vUv; vec3 v = cxF == 0 ? vec3( 1., -q.y, -q.x ) : cxF == 1 ? vec3( -1., -q.y, q.x ) : cxF == 2 ? vec3( q.x, 1., q.y ) : cxF == 3 ? vec3( q.x, -1., -q.y ) : cxF == 4 ? vec3( q.x, -q.y, 1. ) : vec3( -q.x, -q.y, -1. ); return normalize( v ); }';
  const quad = (() => { let g; return () => g ||= new T.PlaneGeometry(2, 2); })(), flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function cube(size, fragment, uniforms, half = false) {
    const make = n => { const t = new T.WebGLCubeRenderTarget(n, { type: half ? T.HalfFloatType : T.UnsignedByteType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false }); t.texture.encoding = T.LinearEncoding; return t; };
    const m = K.mat.shader({ uniforms: { ...noise(), ...uniforms, cxF: u(0) }, vertexShader: VS2, fragmentShader: NOISE + FACE + '\n' + fragment, depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending });
    const sc = new T.Scene(), q = new T.Mesh(quad(), m); q.frustumCulled = false; sc.add(q);
    const ROWS = 8, out = { texture: null, done: false }; let rt = null, small = null, i = 0;
    const draw = (to, face, y, h) => {
      const r = renderer(), was = r.getRenderTarget(), auto = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false;
      to.viewport.set(0, 0, to.width, to.width); to.scissor.set(0, y, to.width, h); to.scissorTest = true; m.uniforms.cxF.value = face; r.setRenderTarget(to, face); r.render(sc, flatCam); r.setRenderTarget(was); r.autoClear = auto; r.shadowMap.autoUpdate = sh;
    };
    // at once: a small one, so there is a picture from the first frame on
    out.begin = () => { if (!small) small = make(size > 256 ? size / 8 : size / 2); for (let f = 0; f < 6; f++) draw(small, f, 0, small.width); out.texture = small.texture; out.done = false; i = 0; };
    out.step = all => {
      if (out.done) return true; if (!rt) rt = make(size);
      do { draw(rt, i / ROWS | 0, i % ROWS * size / ROWS, size / ROWS); i++; } while (all && i < 6 * ROWS);
      if (i >= 6 * ROWS) { out.done = true; out.texture = rt.texture; small?.dispose(); small = null; } return out.done;
    };
    out.dispose = () => { rt?.dispose(); small?.dispose(); m.dispose(); }; out.uniforms = m.uniforms; return out;
  }
  // The engine keeps drawing a still until S._sky.settle() says true (engine.js late): what is worked out strip by strip hooks in here.
  function settling(S, step) {
    const s = S._sky ||= { dispose() {} }; const was = s.settle?.bind(s), list = s._cosmos; if (list) { list.push(step); return; }
    const L = s._cosmos = [step]; s.settle = () => { let ok = was ? was() : true; for (const f of L) ok = f() && ok; return ok; };
  }

  // ------------------------------------------------------------------ space
  const NEBULAE = {
    gold: [{ at: [-.7, .15, -.7], size: 1.15, colour: '#ffb45e', colour2: '#a8361c', dust: 1.2 }, { at: [.75, -.25, -.6], size: .95, colour: '#ff9a5a', colour2: '#54307e', dust: .8, density: .8 }, { at: [.2, .5, .85], size: 1, colour: '#59b9c4', colour2: '#1c3c7a', density: .55 }],
    teal: [{ at: [.6, .2, -.77], size: 1.2, colour: '#8ff0df', colour2: '#14618c', dust: 1 }, { at: [-.8, -.05, -.45], size: .95, colour: '#ffcf8a', colour2: '#8c3b34', dust: 1.3, density: .8 }, { at: [-.1, -.4, .9], size: 1, colour: '#7f9cf2', colour2: '#2a2468', density: .5 }],
    violet: [{ at: [-.45, .25, -.85], size: 1.2, colour: '#f59ad0', colour2: '#4a2a96', dust: 1.1 }, { at: [.85, .1, -.3], size: .9, colour: '#8fc4ff', colour2: '#2b3a9a', dust: .7 }, { at: [.1, -.35, .9], size: 1, colour: '#ffb37a', colour2: '#7a2a5a', density: .5 }],
    red: [{ at: [.3, .1, -.95], size: 1.2, colour: '#ff8a5a', colour2: '#8e1626', dust: 1.4 }, { at: [-.9, .2, .2], size: .9, colour: '#ffd08a', colour2: '#7a2a18', density: .7 }],
  };
  const SKY_F = `
    uniform vec4 nA[ 4 ], nD[ 4 ]; uniform vec3 nC[ 4 ], nE[ 4 ], axis; uniform float seed, band; 
    void main() {
      vec3 v = cxDir(), L = vec3( 0. ), s0 = vec3( seed * 1.37, seed * 2.11, seed * .73 ); float Tr = 1., j = .5; // every point of the picture at the same depths: scattered ones would stand as a grid when it is drawn larger
      // the galaxy edge on: light of stars too many to tell apart, split by lanes of dust
      vec3 bg = vec3( .0016, .0022, .0042 );
      if ( band > 0. ) { float y = dot( v, axis ); vec4 a = n4( v * .52 + s0 ), b = n4( v * 1.7 + s0 + 5. ), c = n4( v * 4.3 + s0 ); float w = .16 + .13 * a.g, core = exp( - y * y / ( w * w ) ), lane = smoothstep( .40, .66, a.r * .5 + b.g * .35 + c.r * .15 + .10 * exp( - y * y * 90. ) ), k = core * ( .35 + .9 * b.r * b.r + .3 * c.a );
        bg += band * k * mix( vec3( .030, .027, .030 ), vec3( .052, .040, .028 ), core * core ) * ( 1. - .82 * lane * core ); Tr *= 1. - .55 * lane * core * band; }
      for ( int i = 0; i < NSTEP; i ++ ) {
        float r = 1.05 + 1.7 * ( float( i ) + j ) / float( NSTEP ), dt = 1.7 / float( NSTEP ); vec3 p = v * r;
        for ( int k = 0; k < 4; k ++ ) {
          if ( nA[ k ].w <= 0. ) continue; vec3 c = nA[ k ].xyz * 1.9, d3 = p - c; float R = nA[ k ].w, d = length( d3 ) / R; if ( d > 1.25 ) continue;
          vec3 s = s0 + nD[ k ].z; vec4 w = n4( p * .34 + s ); vec3 q = p + ( w.rga - .5 ) * vec3( .95, .95, .4 );
          vec3 q1 = cxT * q, q2 = cxT * q1; vec4 a = n4( q * .47 + s ), b = n4( q1 * 1.21 + s + 3. ), e = n4( q2 * 3.1 + s ), g = n4( q1 * 8.7 + s + 1. ); float edge = 1. - smoothstep( .25, 1.12, d + ( w.g - .5 ) * .9 );
          float body = a.r * .59 + b.r * .25 + e.r * .10 + g.r * .06, wisp = b.b * .48 + e.b * .32 + g.b * .20, den = edge * smoothstep( .40, .68, body + .16 * ( wisp - .5 ) ) * ( .25 + 1.1 * wisp ) * nD[ k ].x;
          float dust = edge * smoothstep( .47, .64, a.g * .58 + b.g * .30 + e.g * .12 + .16 * ( wisp - .5 ) ) * nD[ k ].y;
          // lit from inside by its young stars, which lie off its middle; what is dense between keeps their light off
          vec3 sp = c + R * .30 * normalize( vec3( sin( nD[ k ].z * 3. ), cos( nD[ k ].z * 5. ), sin( nD[ k ].z * 7. + 1. ) ) ), to = sp - p; float ds = length( to ) / R; vec4 m = n4( ( q + to * .28 ) * .47 + s );
          float shade = exp( - 3.2 * smoothstep( .45, .7, m.g ) * nD[ k ].y - 1.2 * smoothstep( .45, .75, m.r ) ), near = 1. / ( 1. + 9. * ds * ds );
          vec3 col = mix( nE[ k ], nC[ k ], clamp( near * 1.9 + .22 + .40 * ( e.r - .3 ), 0., 1. ) ); L += Tr * dt * nD[ k ].w * ( den * col * ( .10 + 1.7 * near ) * ( .25 + .9 * shade ) + dust * nE[ k ] * near * shade * .35 );
          Tr *= exp( - dt * ( den * .8 + dust * 7.5 ) );
        }
      }
      gl_FragColor = vec4( bg * Tr + L, Tr );
    }`;
  const DOME_V = 'varying vec3 vDir; void main() { vDir = position; gl_Position = ( projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ) ).xyww; }';
  const DOME_F = `varying vec3 vDir; uniform samplerCube map; uniform vec3 sd, sc; uniform float gain, sz, env;
    void main() { vec3 v = normalize( vDir ); vec4 n = env > .5 ? vec4( .5 ) : n4( cxT * v * vec3( 5.1, 8.7, 6.9 ) ); // read a little astray and with finer threads laid in, so that the picture's points do not show
      vec3 c = textureCube( map, v + ( n.rga - .5 ) * .006 ).rgb * gain * ( 1. + .5 * ( n.b * .5 + n.a * .5 - .5 ) ); float s = max( dot( v, sd ), 0. ), a = acos( min( s, 1. ) );
      if ( sz > 0. ) c += env > .5 ? sc * smoothstep( .26, .10, a ) * 9. : sc * ( smoothstep( sz * 1.04, sz * .96, a ) * 34. + .55 * exp( - a / ( sz * 1.6 ) ) + .06 * exp( - a * 7. ) );
      gl_FragColor = vec4( c, 1. ); ${OUT} }`;
  const STAR_V = `attribute vec4 aS; attribute vec3 aC; varying vec4 vC; uniform samplerCube map; uniform float px, k;
    void main() { gl_Position = ( projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ) ).xyww; float through = texture( map, position ).a; float f = aS.x * k * 1.7 * mix( .06, 1., through * through ), d = clamp( sqrt( f ) * 1.5, 1.15, 5.5 ); gl_PointSize = d * px + 1.; vC = vec4( aC * f / ( d * d ) * 1.9, d ); if ( f < .004 ) gl_Position = vec4( 2., 2., 2., 1. ); }`;
  const STAR_F = `varying vec4 vC; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = dot( q, q ); if ( r > 1. ) discard; gl_FragColor = vec4( vC.rgb * ( exp( - r * 5. ) * 1.4 ), 1. ); ${OUT} }`;
  function space(S, opts = {}) {
    const o = { seed: 1, stars: 1, band: {}, nebula: 'gold', sun: {}, light: {}, exposure: 1, gain: 1, keep: false, ...opts }, few = lite(), group = new T.Group(); group.name = 'Space'; group.userData.keep = true;
    const nu = { nA: u(Array.from({ length: 4 }, () => new T.Vector4())), nD: u(Array.from({ length: 4 }, () => new T.Vector4())), nC: u(Array.from({ length: 4 }, () => new T.Color())), nE: u(Array.from({ length: 4 }, () => new T.Color())), axis: u(V(0, 1, 0)), seed: u(1), band: u(1) };
    const pic = cube(few ? 512 : 1024, `#define NSTEP ${few ? 30 : 64}\n` + SKY_F, nu, true), sun = V();
    const du = { map: u(null), sd: u(sun), sc: u(C('#fff')), gain: u(1), sz: u(0), env: u(0) }, dm = K.mat.shader({ side: T.BackSide, depthTest: false, depthWrite: false, fog: false, uniforms: { ...du, ...noise() }, vertexShader: DOME_V, fragmentShader: NOISE + DOME_F });
    const dome = asSky(new T.Mesh(new T.BoxGeometry(200, 200, 200), dm), -1000); dome.name = 'Space'; group.add(dome);
    const su = { map: du.map, px: u(1), k: u(1) }; let stars = null;
    function sow() {
      if (stars) { group.remove(stars); stars.geometry.dispose(); stars = null; } const n = Math.round((few ? 3500 : 9000) * o.stars); if (!n) return;
      const R = K.rng(616 + o.seed * 97), P = new Float32Array(n * 3), A = new Float32Array(n * 4), Q = new Float32Array(n * 3), ax = dirOf(o.band?.axis, [.2, 1, .1]), v = V(), c = C(), b = o.band === false ? 0 : o.band?.strength ?? 1;
      for (let i = 0; i < n;) {
        const z = R() * 2 - 1, a = R() * PI * 2, r = sqrt(1 - z * z); v.set(r * cos(a), z, r * sin(a)); const y = v.dot(ax); if (R() > (b ? .32 + .68 * exp(-y * y / .07) : 1)) continue;   // thicker along the band
        const f = min(60, .09 * pow(R() + 1e-6, -.72)), h = R(); c.setRGB(...(h < .12 ? [1, .66, .42] : h < .34 ? [1, .86, .68] : h < .7 ? [1, .97, .93] : [.72, .84, 1]));
        v.multiplyScalar(100).toArray(P, i * 3); A[i * 4] = f; c.toArray(Q, i * 3); i++;
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aS', new T.BufferAttribute(A, 4)); g.setAttribute('aC', new T.BufferAttribute(Q, 3));
      const m = K.mat.shader({ uniforms: su, vertexShader: STAR_V, fragmentShader: STAR_F, transparent: false, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, fog: false });
      stars = asSky(new T.Points(g, m), -998); stars.name = 'Stars'; group.add(stars);
    }
    let env = null; const made = [];
    function reflect() {   // what metal and glass see: the same sky, small, with a broad sun
      const r = renderer(); if (!r) return; const pm = new T.PMREMGenerator(r), sc = new T.Scene(), b = new T.Mesh(dome.geometry, dm), tone = r.toneMapping; sc.add(b); du.env.value = 1; r.toneMapping = T.NoToneMapping; const rt = pm.fromScene(sc, 0, .1, 1000); r.toneMapping = tone; du.env.value = 0; pm.dispose(); sc.remove(b); made.splice(0).forEach(x => x.dispose()); made.push(rt); env = h.env = rt.texture; if (!o.keep) S.scene.environment = env;
    }
    const raw = C(), soft = (out, c) => out.set(c).convertSRGBToLinear().lerp(raw.set(c), .35);   // thin gas is never as pure in colour as paint
    function apply(p) {
      const list = o.nebula ? Array.isArray(o.nebula) ? o.nebula : NEBULAE[o.nebula] || NEBULAE.gold : [];
      for (let i = 0; i < 4; i++) { const c = list[i]; nu.nA.value[i].set(0, 0, 0, 0); if (!c) continue; const d = dirOf(c.at); nu.nA.value[i].set(d.x, d.y, d.z, c.size ?? .9); nu.nD.value[i].set(c.density ?? 1, c.dust ?? 1, (c.seed ?? i * 2.3) + 1.7, (c.glow ?? 1) * 3.4); soft(nu.nC.value[i], c.colour || '#ffb45e'); soft(nu.nE.value[i], c.colour2 || '#8c3b34'); }
      nu.seed.value = o.seed; nu.band.value = o.band === false ? 0 : o.band?.strength ?? 1; nu.axis.value.copy(dirOf(o.band?.axis, [.2, 1, .1]));
      const s = o.sun === false ? null : o.sun || {}; sun.copy(dirOf(s?.at ?? S.sunAt)); du.sc.value.set(s?.colour || '#fff1dc').convertSRGBToLinear().multiplyScalar(s?.power ?? 1); du.sz.value = s ? (s.size ?? 1.2) * D2 / 2 : 0; du.gain.value = o.gain;
      if (!p || ['seed', 'nebula', 'band'].some(k => k in p)) { pic.begin(); du.map.value = pic.texture; reflect(); } else if ('sun' in p) reflect(); if (!p || ['seed', 'stars', 'band'].some(k => k in p)) sow();
    }
    const step = () => { const ok = pic.done || pic.step(false); du.map.value = pic.texture; return ok; };
    const h = handle(S, o, { group, dome, sun, env: null, show(on) { group.visible = !!on; }, set: apply, update() { if (!S.frozen) step(); }, dispose() { undo(); group.removeFromParent(); pic.dispose(); dm.dispose(); dome.geometry.dispose(); stars?.geometry.dispose(); stars?.material.dispose(); made.forEach(x => x.dispose()); } });
    const undo = before(S, (cam, r) => { su.px.value = r.getPixelRatio(); });
    apply(); S.add(group); S.onDrop?.(() => { pic.dispose(); made.forEach(x => x.dispose()); });
    if (o.keep) group.visible = false; else {
      S.lookOwn = S.skyOwn = true; S.lookAs ||= 'incursionOwn'; S.skyMesh = dome; S.skyKey = 'cosmos' + Math.random(); S.scene.fog = null; S.exposure = o.exposure; S.scene.environment = env; S.sunAt = sun;
      if (o.light !== false) { const l = { key: 2.6, fill: .35, sky: '#6f7f9c', ground: '#3a3440', size: 400, at: [0, 0, 0], ...o.light }; K.lights(S, { sky: l.sky, ground: l.ground, hemi: l.fill, sun: l.key, sunCol: o.sun?.colour || '#fff1dc', dir: sun.toArray(), size: l.size, at: l.at }); S.hemiLight.intensity = l.fill; S.hemiLight.color.set(l.sky); S.hemiLight.groundColor.set(l.ground); }
    }
    settling(S, step); return h;
  }

  // ------------------------------------------------------------------ a planet
  const LAND = {
    rock: { seaLevel: 0, sea: '#101820', low: '#3a332d', mid: '#6b5c4e', high: '#94867a', polar: '#a9adb0', relief: 1.2, craters: .25, bands: 0, scale: 1 },
    ocean: { seaLevel: .52, sea: '#0b2c4a', low: '#3f5a2c', mid: '#7c7a4a', high: '#8d8478', polar: '#e6edf2', relief: .8, craters: 0, bands: 0, scale: 1 },
    storm: { seaLevel: .47, sea: '#16242c', low: '#33363a', mid: '#4d4a48', high: '#77726c', polar: '#8d979c', relief: 1.2, craters: 0, bands: 0, scale: 1.2 },
    ice: { seaLevel: .3, sea: '#3f6f8c', low: '#9db6c6', mid: '#c6d6de', high: '#eaf1f4', polar: '#ffffff', relief: .8, craters: .15, bands: 0, scale: 1 },
    desert: { seaLevel: 0, sea: '#201408', low: '#7a4c2b', mid: '#b27a48', high: '#d6aa78', polar: '#e8dccb', relief: .9, craters: .12, bands: .25, scale: 1 },
    barren: { seaLevel: 0, sea: '#101010', low: '#3b3a39', mid: '#6d6a67', high: '#a09c97', polar: '#a09c97', relief: 1.4, craters: 1, bands: 0, scale: 1 },
    gas: { seaLevel: 0, sea: '#201408', low: '#8a5a3c', mid: '#cfa67a', high: '#efe0c6', polar: '#7f8fa0', relief: 0, craters: 0, bands: 1, scale: 1 },
  };
  const PL_BAKE = `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 pA, pB; // pA: sea, craters, bands, scale   pB: seed, cover, storms, swirl
    vec3 h3( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }
    float crater( vec3 v, float s ) { vec3 q = v * s, i = floor( q ); float o = 0.; for ( int a = -1; a < 2; a ++ ) for ( int b = -1; b < 2; b ++ ) for ( int c = -1; c < 2; c ++ ) { vec3 g = i + vec3( a, b, c ), h = h3( g + pB.x ); if ( h.x > .55 ) continue; float r = .12 + .34 * h.y * h.y, d = length( g + .2 + .6 * h.yzx - q ) / r; o += r * ( smoothstep( 1., .75, d ) * ( - 1. + .9 * d * d ) + .55 * exp( - pow( ( d - 1. ) * 4., 2. ) ) ); } return o; }
    // smooth noise worked out on the spot, each size turned against the last: the table's own squares and folds would show as parallel lines
    float h1( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
    float vn( vec3 p ) { vec3 i = floor( p ), f = p - i; f = f * f * f * ( f * ( f * 6. - 15. ) + 10. ); vec2 o = vec2( 0., 1. ); return mix( mix( mix( h1( i ), h1( i + o.yxx ), f.x ), mix( h1( i + o.xyx ), h1( i + o.yyx ), f.x ), f.y ), mix( mix( h1( i + o.xxy ), h1( i + o.yxy ), f.x ), mix( h1( i + o.xyy ), h1( i + o.yyy ), f.x ), f.y ), f.z ); }
    float fb( vec3 p, int n ) { float t = 0., a = .5, w = 0.; for ( int i = 0; i < n; i ++ ) { t += a * vn( p ); w += a; a *= .5; p = cxT * p * 2.03 + 7.1; } return t / w; }
    void main() { vec3 v = cxDir(), s = vec3( pB.x * 1.7, pB.x * .9, pB.x * 2.3 ), p = v * pA.w; 
    #ifdef CLOUD
      // broad systems, broken into smaller cloud, with a front here and there; each storm lays two arms and an eye over them
      vec3 z = s + 20., q = v * vec3( 1., 1.4, 1. ), wp = vec3( fb( q * 1.3 + z, 2 ), fb( q * 1.3 + z + 17., 2 ), fb( q * 1.3 + z + 41., 2 ) ) - .5, w = q + wp * .55;
      float fine = fb( v * 17. + wp * 2. + z, 5 ), mid = fb( w * 3.6 + z + 11., 4 ), big = fb( w * 1.35 + z + 5., 3 ), front = 1. - abs( vn( w * 2.1 + wp * 1.5 + z + 31. ) * 2. - 1. ), add = 0.;
      for ( int i = 0; i < 6; i ++ ) { if ( float( i ) >= pB.z ) break; vec3 h = h3( vec3( float( i ) + 1., pB.x, 7. ) ), c = normalize( vec3( h.x * 2. - 1., ( h.y - .5 ) * 1.1, h.z * 2. - 1. ) + 1e-3 ), e1 = normalize( cross( c, vec3( 0., 1., 0. ) ) ), e2 = cross( c, e1 );
        float r = length( v - c ) / ( .16 + .22 * h.z ); if ( r > 2.8 ) continue; float arm = .5 + .5 * cos( 2. * atan( dot( v, e2 ), dot( v, e1 ) + 1e-6 ) + ( h.x > .5 ? 1. : -1. ) * ( 1.5 + 2.6 * pB.w ) * 1.25 * log( r + .10 ) + ( mid - .5 ) * 7. + ( fine - .5 ) * 4. + float( i ) );
        add += min( 1., pB.w + .3 ) * ( exp( - r * r * .8 ) * ( .34 * arm - .12 ) + .10 * exp( - r * r * 12. ) - .25 * exp( - r * r * 278. ) ); }
      float f = big * .46 + mid * .29 + fine * .25 + .10 * ( front * front * front - .25 ) + add, th = .495 + ( .5 - pB.y ) * .26 - .2 * smoothstep( .8, 1., pB.y ), d = smoothstep( th - .05, th + .27, f ) * ( .40 + .60 * smoothstep( .34, .62, fine * .7 + mid * .3 ) );
      vec4 g = n4( v * 1.1 + s + 21. ), k = n4( v * 6.3 + s ), l = n4( v * 23. + s ); float town = smoothstep( .52, .72, g.r * .5 + k.r * .5 ) * ( .25 * smoothstep( .45, .7, l.r ) + smoothstep( .60, .80, l.b * .6 + l.a * .4 ) );
      gl_FragColor = vec4( d, town, f, 1. );
    #else
      vec4 a = n4( p * .31 + s ); vec3 y = p * .7 + s + 24., q = p + ( vec3( fb( y, 2 ), fb( y + 17., 2 ), fb( y + 41., 2 ) ) - .5 ) * .7; vec4 b = n4( q * .83 + s ), c = n4( q * 2.6 + s ), e = n4( q * 8.3 + s ), f = n4( q * 24. + s );
      float h = a.r * .50 + b.r * .26 + c.r * .13 + e.r * .07 + f.r * .04, rg = b.b * .55 + c.b * .30 + e.b * .15; h += .16 * ( rg - .5 ) * smoothstep( .45, .6, h ); h = clamp( ( h - .5 ) * 1.5 + .5, 0., 1. );
      if ( pA.y > 0. ) h += pA.y * ( crater( v, 5. ) * .16 + crater( v, 13. ) * .09 + crater( v, 34. ) * .05 );
      float t = ( h - pA.x ) / max( .05, 1. - pA.x ), dry = n4( p * .52 + s + 13. ).g, m = t * 1.5 + ( dry - .5 ) * .9 + ( e.g - .5 ) * .25;
      vec3 col = mix( c1, c2, smoothstep( .08, .55, m ) ); col = mix( col, c3, smoothstep( .55, 1.05, m ) ); col *= .72 + .56 * ( e.a * .5 + f.g * .5 );
      if ( pA.z > 0. ) { float y = v.y * 6.5 + ( b.r - .5 ) * 1.5 + ( c.g - .5 ) * .45, x = n4( vec3( y * .21, .37, pB.x ) + vec3( 0., ( e.r - .5 ) * .02, 0. ) ).r, x2 = n4( vec3( y * .63, .71, pB.x ) ).g; vec3 bc = mix( c1, c2, smoothstep( .3, .55, x ) ); bc = mix( bc, c3, smoothstep( .5, .72, x2 ) ); col = mix( col, bc * ( .85 + .3 * c.r ), pA.z ); }
      float cold = smoothstep( .74, .90, abs( v.y ) + ( c.r - .5 ) * .24 + t * .1 ); col = mix( col, c4, cold * step( .001, pA.z + 1. ) );
      if ( h < pA.x ) col = mix( c0 * ( .7 + 1.2 * smoothstep( pA.x - .09, pA.x, h ) ), c4, cold );
      gl_FragColor = vec4( sqrt( col ), clamp( h, 0., 1. ) );
    #endif
    }`;
  const PL_V = `varying vec3 vP; uniform vec3 pc; uniform float grow; void main() { vP = position * grow - pc; vec4 q = projectionMatrix * vec4( mat3( viewMatrix ) * vP, 1. ); gl_Position = vec4( q.xy, q.w * .999999, q.w ); }`;
  const PL_F = `varying vec3 vP; uniform vec3 pc, sd, sc, aB, aM; uniform mat3 rot, crot; uniform samplerCube land, sky; uniform vec4 pK, pQ, aK; uniform vec3 cc; // pK: sea, relief, lights, fill   pQ: cover on, time, texel, detail   aK: height, thick, haze, on
    vec2 ball( vec3 o, vec3 d, float r ) { float b = dot( o, d ); vec3 q = o - b * d; float h = r * r - dot( q, q ); if ( h < 0. ) return vec2( 1e9, -1e9 ); h = sqrt( h ); return vec2( - b - h, - b + h ); }
    // how much air the sun's light has come through at a point: x across the top, and none of it in the planet's shadow
    vec3 lit( vec3 p ) { float r = length( p ), mu = dot( p, sd ) / r, H = aK.x, x = r / H, c = sqrt( 1.5708 * x ), dn = exp( - max( r - 1., 0. ) / H ), ch = c / ( ( c - 1. ) * abs( mu ) + 1. ); if ( mu < 0. ) { float s = sqrt( 1. - mu * mu ); ch = 2. * c * exp( min( x - x * s, 8. ) ) * sqrt( s ) - ch; } float dark = smoothstep( - .004, .012 + H, mu < 0. ? r * sqrt( 1. - mu * mu ) - 1. + H * 1.2 : 1. ); return exp( - ( aB + aM ) * min( dn * ch, 60. ) ) * dark; }
    float hgt( vec3 v ) { return textureCube( land, v ).a; }
    void main() {
      vec3 d = normalize( vP ), o = pc, air = vec3( 0. ); float top = 1. + aK.x * 7. * aK.w; vec2 A = ball( o, d, top ), B = ball( o, d, 1. ); if ( A.y < 0. || A.x > 1e8 ) discard;
      bool hit = B.x > 0. && B.x < 1e8; vec3 col = vec3( 0. ); float al = 0., foot = 0.;
      if ( hit ) {
        vec3 p = o + d * B.x, n = normalize( p ), v = rot * n; foot = B.x * pQ.w; float e = max( pQ.z, foot * 1.5 ), nd = dot( n, sd ); vec4 s = textureCube( land, v ); float h = s.a; bool sea = h < pK.x; vec3 alb = s.rgb * s.rgb;
        // finer ground than the picture holds, each size only while it is larger than a point
        float fine = 0., wsum = 0.; vec3 g = vec3( 0. ); float f = 40.; for ( int i = 0; i < 4; i ++ ) { float k = 1. - smoothstep( .15, .6, foot * f * 9. ); if ( k > .02 ) { vec4 q = n4( v * f + 3. ); fine += ( q.r - .5 + .5 * ( q.b - .5 ) ) * k; vec4 qa = n4( v * f + 3. + vec3( .02, 0., 0. ) ), qb = n4( v * f + 3. + vec3( 0., .02, 0. ) ), qc = n4( v * f + 3. + vec3( 0., 0., .02 ) ); g += k * ( vec3( qa.r, qb.r, qc.r ) - q.r ); } f *= 3.3; }
        vec3 a = normalize( abs( v.y ) < .9 ? cross( v, vec3( 0., 1., 0. ) ) : cross( v, vec3( 1., 0., 0. ) ) ), b = cross( v, a ); float ha = hgt( v + a * e ) - hgt( v - a * e ), hb = hgt( v + b * e ) - hgt( v - b * e );
        vec3 nb = sea ? v : normalize( v - pK.y * .055 * ( a * ha + b * hb ) / e * .5 - pK.y * ( g - v * dot( g, v ) ) * 2.2 ), N = nb * rot; alb *= sea ? 1. : 1. + fine * .9;
        vec3 L = aK.w > .5 ? lit( p * 1.0005 ) : vec3( smoothstep( - .003, .01, nd ) ); float df = max( dot( N, sd ), 0. ) * smoothstep( - .06, .1, nd );
        float cs = 1.; if ( pQ.x > 0. ) { vec3 u1 = crot * normalize( n + sd * min( .012 / max( nd, .15 ), .05 ) ); cs = 1. - .72 * textureCube( sky, u1 ).r; }
        col = alb * ( sc * L * df * cs + pK.w * vec3( .55, .7, 1. ) + sc * aB * .12 * max( nd + .12, 0. ) );
        if ( sea ) { vec3 H = normalize( sd - d ); float ss = pow( max( dot( n, H ), 0. ), 160. ) * 2.4 + pow( max( dot( n, H ), 0. ), 24. ) * .10; float F = .02 + .98 * pow( 1. - max( dot( n, - d ), 0. ), 5. ); col += sc * L * ss * cs * ( .4 + F ) * step( 0., nd ) + F * sc * aB * .5 * max( nd + .05, 0. ); }
        if ( pK.z > 0. && ! sea ) { float town = textureCube( sky, v ).g; col += vec3( 1., .62, .28 ) * town * pK.z * 1.1 * smoothstep( .06, - .10, nd ) * cs; }
        al = 1.;
      }
      if ( pQ.x > 0. ) { vec2 Q = ball( o, d, 1.0035 ); float t = Q.x > 0. ? Q.x : hit ? 1e9 : Q.y; if ( t < 1e8 && t > 0. ) { vec3 p = o + d * t, n = normalize( p ), v = crot * n; float fo = t * pQ.w, nd = dot( n, sd ), f = 34.; vec3 v1 = cxT * v, v2 = cxT * v1; float k0 = 1. - smoothstep( .15, .6, fo * f * 9. ), k1 = 1. - smoothstep( .15, .6, fo * f * 33. ), k2 = 1. - smoothstep( .15, .6, fo * f * 117. ); vec4 q1 = n4( v1 * f * 3.7 + 2. ), q0 = n4( v2 * f + ( q1.rgb - .5 ) * .12 ), q2 = k2 > .01 ? n4( v * f * 13. + 5. ) : vec4( .5 );
          // close to, the picture's points are larger than the screen's: it is read a little astray, so that their straight edges do not show
          vec3 vj = v + ( ( q1.rgb - .5 ) * k1 * 1.1 + ( q2.rgb - .5 ) * k2 * .6 ) * pQ.z; float c = textureCube( sky, vj ).r;
          // and its edges, drawn for the view from far off, are softened as they come near
          float close = 1. - smoothstep( .0004, .0018, fo ); if ( close > .01 ) { vec3 s1 = normalize( cross( v, vec3( .31, .87, .38 ) ) ) * pQ.z * 2.6, s2 = cross( v, s1 ); c = mix( c, ( c + textureCube( sky, vj + s1 ).r + textureCube( sky, vj - .5 * s1 + .87 * s2 ).r + textureCube( sky, vj - .5 * s1 - .87 * s2 ).r ) * .25, close ); }
          c = clamp( c + ( ( q0.r - .5 ) * mix( .9, .5, close ) * k0 + ( q1.r - .5 ) * .4 * k1 + ( q2.r - .5 ) * .25 * k2 ) * smoothstep( .02, mix( .3, .6, close ), c ) * ( 1.2 - c ), 0., 1. ); float up = textureCube( sky, normalize( vj + crot * sd * .012 ) ).r, sh = exp( - max( up - c * .74, 0. ) * 1.6 ) * ( 1. + c * ( ( q0.r - .5 ) * .55 * k0 + ( q1.r - .5 ) * .45 * k1 + ( q2.r - .5 ) * .35 * k2 ) );
          vec3 L = aK.w > .5 ? lit( p ) : vec3( smoothstep( - .003, .01, nd ) ); vec3 w = cc * ( sc * L * ( max( nd, 0. ) * .75 + .12 * smoothstep( - .1, .3, nd ) ) * sh * .92 + sc * aB * .22 * max( nd + .15, 0. ) + pK.w * vec3( .55, .7, 1. ) ); float a = smoothstep( 0., mix( .55, .72, close ), c ) * .97; col = mix( col, w, a ); al = max( al, a ); } }
      if ( aK.w > .5 ) {
        float t0 = max( A.x, 0. ), t1 = hit ? B.x : A.y, dt = ( t1 - t0 ) / 10., mu = dot( d, sd ), ph = .06 * ( 1. + mu * mu ), gm = .78, pm = .08 * ( 1. - gm * gm ) / pow( 1. + gm * gm - 2. * gm * mu, 1.5 ); vec3 od = vec3( 0. ); float j = cxIgn( gl_FragCoord.xy );
        for ( int i = 0; i < 10; i ++ ) { vec3 p = o + d * ( t0 + ( float( i ) + j ) * dt ); float dn = exp( - max( length( p ) - 1., 0. ) / aK.x ) * dt / aK.x; vec3 st = ( aB + aM ) * dn; vec3 L = lit( p ); air += exp( - od - st * .5 ) * dn * L * ( aB * ph + aM * pm ) * 6.5; od += st; }
        vec3 tr = exp( - od ); col = col * tr + sc * air; al = max( al, 1. - dot( tr, vec3( .3333 ) ) );
      }
      gl_FragColor = vec4( col, 1. ); ${OUT} float cover = al; gl_FragColor.rgb += ( cxIgn( gl_FragCoord.xy + 7. ) - .5 ) / 400. * cover; gl_FragColor.a = cover;
    }`;
  const once = {}, ico = () => once.ico ||= new T.IcosahedronGeometry(1, 3);
  function planet(S, opts = {}) {
    const o = { at: null, radius: 1, dir: [0, -.3, -1], angle: 20, surface: 'rock', clouds: opts.surface === 'gas' ? 0 : .5, air: {}, lights: 0, sun: null, power: 1, spin: 0, turn: [0, 0, 0], seed: 1, fill: .015, solid: false, ...opts }, few = lite();
    const bu = { c0: u(C()), c1: u(C()), c2: u(C()), c3: u(C()), c4: u(C()), pA: u(new T.Vector4()), pB: u(new T.Vector4()) };
    const land = cube(few ? 512 : 1024, PL_BAKE, bu), sky = cube(few ? 512 : 1024, '#define CLOUD\n' + PL_BAKE, bu);
    const U = { ...noise(), pc: u(V(0, 0, 3)), sd: u(V(0, 1, 0)), sc: u(C()), aB: u(V()), aM: u(V()), rot: u(new T.Matrix3()), crot: u(new T.Matrix3()), land: u(null), sky: u(null), pK: u(new T.Vector4()), pQ: u(new T.Vector4()), aK: u(new T.Vector4()), cc: u(C('#fff')), grow: u(1.1) };
    const m = K.mat.shader({ uniforms: U, vertexShader: PL_V, fragmentShader: NOISE + PL_F, side: T.BackSide, transparent: true, depthTest: false, depthWrite: false, fog: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
    const mesh = asSky(new T.Mesh(ico(), m), -960); m.transparent = false; mesh.name = 'Planet'; let block = null, clock = 0; const q0 = new T.Quaternion(), q1 = new T.Quaternion(), M = new T.Matrix4(), Y = V(0, 1, 0), at = V(), size = new T.Vector2();
    let cl, ai;
    function apply(p) {
      const s = typeof o.surface === 'string' ? LAND[o.surface] || LAND.rock : { ...(LAND[o.surface.like] || LAND.rock), ...o.surface }; cl = typeof o.clouds === 'number' ? { cover: o.clouds } : o.clouds || { cover: 0 }; cl = { cover: .5, colour: '#ffffff', speed: .004, storms: 3, swirl: 1, ...cl }; ai = o.air === false ? null : { colour: '#5a8fe0', thick: 1, height: .012, haze: .3, hazeColour: '#ffe2c0', ...(o.surface === 'gas' ? { colour: '#c9a878', thick: .7 } : {}), ...o.air };
      for (const [k, n] of [['c0', 'sea'], ['c1', 'low'], ['c2', 'mid'], ['c3', 'high'], ['c4', 'polar']]) bu[k].value.set(s[n]).convertSRGBToLinear(); bu.pA.value.set(s.seaLevel, s.craters, s.bands, s.scale); bu.pB.value.set(o.seed, cl.cover, cl.storms, cl.swirl);
      U.pK.value.set(s.seaLevel, s.relief, o.lights, o.fill); U.cc.value.set(cl.colour).convertSRGBToLinear();
      if (ai) { const c = C(ai.colour).convertSRGBToLinear(), t = max(c.r, c.g, c.b, 1e-3), hz = C(ai.hazeColour).convertSRGBToLinear(); U.aB.value.set(c.r, c.g, c.b).multiplyScalar(.29 * ai.thick / t); U.aM.value.set(hz.r, hz.g, hz.b).multiplyScalar(.10 * ai.haze * ai.thick); U.aK.value.set(ai.height, ai.thick, ai.haze, 1); } else U.aK.value.set(.001, 0, 0, 0);
      U.grow.value = (1 + (ai ? ai.height * 7 : .004)) * 1.03; U.pQ.value.set(cl.cover > 0 ? 1 : 0, 0, 1.5 / land_, 0);
      if (!p || ['surface', 'clouds', 'seed'].some(k => k in p)) { land.begin(); sky.begin(); hand(); }
      if (o.solid && o.at) { if (!block) { block = new T.Mesh(new T.IcosahedronGeometry(1, 5), K.mat.basic({ colorWrite: false, fog: false })); block.name = 'Planet, solid'; block.userData.keep = block.userData.noContact = true; block.renderOrder = -900; S.add(block); } block.position.copy(vec(o.at)); block.scale.setScalar(o.radius * .998); } if (block) block.visible = !!o.solid && mesh.visible;
    }
    const land_ = few ? 512 : 1024, vec = p => p.isVector3 ? p : V(...p), hand = () => { U.land.value = land.texture; U.sky.value = sky.texture; }, step = () => { const ok = land.step(false) && (cl.cover <= 0 && !o.lights || sky.step(false)); hand(); return ok; };
    const undo = before(S, (cam, r) => {
      if (!mesh.visible) return; const e = cam.matrixWorld.elements;
      if (h.eye) U.pc.value.copy(h.eye); else if (o.at) { at.copy(vec(o.at)); U.pc.value.set((e[12] - at.x) / o.radius, (e[13] - at.y) / o.radius, (e[14] - at.z) / o.radius); } else U.pc.value.copy(dirOf(o.dir)).multiplyScalar(-1 / sin(min(179, o.angle) * D2 / 2));
      U.sd.value.copy(o.sun ? dirOf(o.sun) : S.sunAt || (S.sunLight ? at.copy(S.sunLight.position).sub(S.sunLight.target.position).normalize() : dirOf())); U.sc.value.set('#fff6ea').convertSRGBToLinear().multiplyScalar(1.9 * o.power);
      q0.setFromEuler(new T.Euler(...o.turn)).multiply(q1.setFromAxisAngle(Y, o.spin * clock)).invert(); U.rot.value.setFromMatrix4(M.makeRotationFromQuaternion(q0)); q0.premultiply(q1.setFromAxisAngle(Y, -cl.speed * clock)); U.crot.value.setFromMatrix4(M.makeRotationFromQuaternion(q0));
      U.pQ.value.w = 2 / (cam.projectionMatrix.elements[5] * max(1, r.getDrawingBufferSize(size).y));
    });
    const h = handle(S, o, { mesh, eye: null, set: apply, update(t) { clock = t; if (!S.frozen) step(); }, dispose() { undo(); mesh.removeFromParent(); block?.removeFromParent(); land.dispose(); sky.dispose(); m.dispose(); } });
    apply(); S.add(mesh); S.onDrop?.(() => { land.dispose(); sky.dispose(); }); settling(S, step); return h;
  }

  // ------------------------------------------------------------------ cloud or dark over the whole picture
  // Cloud: banks at several depths that come up, grow and pass the eye, the near ones faster; light from where the sun stands; and a closed ground only for the moment of the change
  const VEIL_F = `varying vec2 vUv; uniform float a, z, asp, kind; uniform vec3 col, lit; uniform vec2 sunp;
    void main() { vec2 p = vUv * vec2( asp, 1. ); float r = length( p );
      if ( kind > .5 ) { float al = smoothstep( 0., 1., a * 2.2 - ( 1. - smoothstep( 0., 1.6, r ) ) * 1.2 * ( 1. - a ) ); gl_FragColor = vec4( vec3( .004, .005, .007 ), clamp( al, 0., 1. ) ); }
      else { vec2 ts = sunp - p; float ds = length( ts ), glow = exp( - ds * .75 ); vec2 to = ts / max( ds, .3 ) * .10; vec3 acc = vec3( 0. ); float Tr = 1.;
        for ( int i = 0; i < NL; i ++ ) { float x = 1. - ( float( i ) + fract( z ) ) / float( NL ); x = clamp( x, 0., 1. ); // 1: at the eye, 0: far ahead
          float id = float( i ) - floor( z ), near = x * x, sc = mix( 2.6, .30, pow( x, .7 ) ), life = smoothstep( 0., .25, x ) * smoothstep( 1., .80, x ); float tn = .5 + id * 1.9, tc = cos( tn ), ts1 = sin( tn ); mat2 rt = mat2( tc, ts1, - ts1, tc ); vec3 q = vec3( rt * p * sc, id * .37 ); vec2 off = vec2( fract( id * .618 ), fract( id * .381 ) ) * 4.; q.xy += off;
          vec3 q1 = cxT * q; vec4 n = n4( q * .42 ), m = n4( q1 * 1.15 + .3 ), k = n4( cxT * q1 * 3.3 + .7 ), e = n4( vec3( rt * ( p + to ) * sc + off, id * .37 ) * .42 ); float d = n.r * .50 + m.r * .26 + m.b * .10 + k.r * .14, den = smoothstep( .60 - .26 * a, .78 - .16 * a, d ) * life * min( 1., a * 2.2 ) * mix( .95, .72, near );
          float shade = clamp( .5 + ( n.r - e.r ) * 3.2 + ( .5 - m.r ) * .5 + ( .5 - k.r ) * .45, 0., 1. ); vec3 c = mix( col * .62, mix( col, lit, .55 ) * 1.12, shade ) * mix( 1.06, .80, near ) + lit * glow * ( .10 + .45 * ( 1. - den ) * shade );
          acc += Tr * den * c; Tr *= 1. - den; }
        float shut = smoothstep( .70, .97, a ); vec4 w = n4( vec3( p * .7, z * .21 ) ); vec3 back = mix( col * .80, col * 1.05, smoothstep( .3, .7, w.r ) ) + lit * glow * .42; acc += Tr * shut * back; Tr *= 1. - shut; float al = a >= .97 ? 1. : 1. - Tr; gl_FragColor = vec4( acc / max( al, 1e-3 ), al ); }
      ${OUT} }`;
  function veil(S) {
    const U = { ...noise(), a: u(0), z: u(0), asp: u(1), kind: u(0), col: u(C('#c9d2da')), lit: u(C('#fff')), sunp: u(new T.Vector2(0, 2)) }, m = K.mat.shader({ uniforms: U, defines: { NL: lite() ? 3 : 6 }, vertexShader: VS2, fragmentShader: NOISE + VEIL_F, transparent: true, depthFunc: T.AlwaysDepth, depthWrite: false, fog: false }), d = V();
    const q = asSky(new T.Mesh(quad(), m), 1e6); q.name = 'Veil'; q.visible = false; S.add(q);
    before(S, cam => { if (!q.visible) return; U.asp.value = cam.aspect; if (S.sunAt) d.copy(S.sunAt); else if (S.sunLight) d.copy(S.sunLight.position).sub(S.sunLight.target.position); else return; d.transformDirection(cam.matrixWorldInverse); const s = U.sunp.value.set(d.x, d.y); if (d.z < -.05) s.multiplyScalar(cam.projectionMatrix.elements[5] / -d.z); else s.multiplyScalar(4 / (s.length() || 1)); const l = s.length(); if (l > 4) s.multiplyScalar(4 / l); U.lit.value.copy(U.col.value).lerp(d3.set('#ffffff'), .55); if (S.sunLight) U.lit.value.multiply(d3.copy(S.sunLight.color).lerp(d4.set('#ffffff'), .35)); });
    return { mesh: q, put(a, z = 0, kind = 'cloud', colour) { q.visible = a > .003; m.depthWrite = a > .75; U.a.value = clamp(a); U.z.value = z; U.kind.value = kind === 'dark' ? 1 : 0; if (colour) U.col.value.set(colour).convertSRGBToLinear(); } };
  }
  const d3 = C(), d4 = C();

  // ------------------------------------------------------------------ the way in
  const poseOf = (p, q, fov) => { const e = p.clone().sub(q), d = e.length() || 1; return { q: q.clone(), d, el: asin(clamp(e.y / d, -1, 1)), az: atan2(e.x, e.z), fov }; };
  const eyeOf = (a, out = V()) => out.set(sin(a.az) * cos(a.el), sin(a.el), cos(a.az) * cos(a.el)).multiplyScalar(a.d).add(a.q);
  const turned = (a, b) => atan2(sin(b - a), cos(b - a));
  function approach(S, opts = {}) {
    const o = { dur: 4, back: 2.2, mid: .56, veil: .15, cloud: null, high: 12, sink: 1.2, calls: [], stay: [], ...opts }, end = () => poseOf(V(...S.cam.p), V(...S.cam.t), S.cam.fov), air = !(o.path || Array.isArray(o.from) || o.from?.isVector3);
    const f = air ? { alt: 2.4, el: 1.38, az: -.5, fov: 44, ...o.from } : null; let body = o.body || null, stars = null; const far = [];
    if (air) { if (!body) { const sun = S.sunAt || (S.sunLight ? S.sunLight.position.clone().sub(S.sunLight.target.position).normalize() : null); stars = space(S, { ...(sun ? { sun: { at: sun } } : {}), nebula: 'violet', ...(Array.isArray(o.space) ? {} : o.space), keep: true }); body = planet(S, { surface: 'rock', sun: stars.sun, turn: [.4, .3, 0], ...o.planet }); far.push(stars.group, body.mesh); } else { far.push(body.mesh); } }
    if (Array.isArray(o.space)) far.push(...o.space); const cover = air || o.dark ? veil(S) : null, whole = o.whole ?? !air;
    // what is hidden on the space side: all the scene stands in, but its lamps (their number is part of every program)
    let shut = null; const mine = new Set([...far, ...o.stay, cover?.mesh]);
    const swap = space => { if (whole) return; if (space) { shut ||= []; for (const c of S.scene.children) if (c.visible && !c.isLight && !mine.has(c) && !c.userData.lamp) { c.visible = false; shut.push(c); } } else if (!space && shut) { for (const c of shut) c.visible = true; shut = null; } };
    const dive = k => { const x = clamp(k / o.mid), e = x * x * (1.6 - .6 * x); return f.alt * pow(.0035 / f.alt, e); };
    function descend(k) {
      const b = end(), e = 1 - pow(1 - clamp((k - o.mid * .55) / (1 - o.mid * .55)), 2.6), D = b.d * o.high, g = ss(0, .9, k);
      return { q: b.q, d: D * pow(b.d / D, e), el: k < 1 ? lerp(lerp(f.el, o.sink, ss(0, o.mid, k)), b.el, ss(o.mid * .8, 1, k)) : b.el, az: b.az + f.az * (1 - g), fov: lerp(f.fov, b.fov, ss(o.mid * .8, 1, k)) };
    }
    let keys = null, was = '';
    function route() {
      const c = S.cam, now = JSON.stringify([c.p, c.t, c.fov]); if (keys && was === now) return keys; was = now;
      const L = (o.path || [o.from, o.eye, o.to].filter(Boolean)).map(q => Array.isArray(q) || q.isVector3 ? { p: q } : q).map(q => ({ ...q, p: q.p.isVector3 ? q.p.clone() : V(...q.p), t: q.t && (q.t.isVector3 ? q.t.clone() : V(...q.t)) })); L.push({ p: V(...c.p), t: V(...c.t), fov: c.fov, k: 1 });
      const n = L.length; L.forEach((q, i) => { if (!q.t) { const to = L[min(n - 1, i + 1)].p.clone().sub(i && i < n - 1 ? L[i - 1].p : q.p).normalize(); q.t = q.p.clone().addScaledVector(to, max(5, q.p.distanceTo(L[min(n - 1, i + 1)].p))); } q.fov ??= i ? c.fov : 44; });
      // even steps to the eye: a long leg in the open passes faster than a short one inside
      const w = [0]; for (let i = 1; i < n; i++) w.push(w[i - 1] + pow(max(1, L[i].p.distanceTo(L[i - 1].p)), .55)); L.forEach((q, i) => { q.k ??= w[i] / w[n - 1]; }); L[0].k = 0; return keys = L;
    }
    const spline = (a, b, c, d, ka, kb, kc, kd, k, out) => { const h = kc - kb, x = (k - kb) / h, x2 = x * x, x3 = x2 * x, m0 = v => (c[v] - a[v]) / max(1e-6, kc - ka) * h, m1 = v => (d[v] - b[v]) / max(1e-6, kd - kb) * h; for (const v of ['x', 'y', 'z']) out[v] = (2 * x3 - 3 * x2 + 1) * b[v] + (x3 - 2 * x2 + x) * (a === b ? c[v] - b[v] : m0(v)) + (3 * x2 - 2 * x3) * c[v] + (x3 - x2) * (c === d ? 0 : m1(v)); return out; };
    function fly(k) {
      const L = route(), n = L.length; if (k >= 1) return end(); k = 1 - pow(1 - clamp(k), 1.35); let i = 0; while (i < n - 2 && k > L[i + 1].k) i++;
      const a = L[max(0, i - 1)], b = L[i], c = L[i + 1], d = L[min(n - 1, i + 2)], A = i ? a : b, D = i < n - 2 ? d : c, sp = v => spline(A[v], b[v], c[v], D[v], A.k, b.k, c.k, D.k, k, V());
      return poseOf(sp('p'), sp('t'), lerp(b.fov, c.fov, ss(b.k, c.k, k)));
    }
    // what stands round the opening must not be cut off from the farthest point of the way either
    { const c = V(...S.cam.p), e = V(), was = S.far || 9000, d = air ? max(...[0, .2, .4].map(x => eyeOf(descend(o.mid + x * (1 - o.mid)), e).distanceTo(c))) : max(...route().map(q => q.p.distanceTo(c))); S.far = max(was, hypot(d, o.reach ?? was)); }
    const tone = C(), A0 = C(), B0 = C(), D0 = C(), cloudAt = k => { if (o.cloud) return o.cloud; const f = S.scene.fog; A0.set(body.options.clouds?.colour || '#ffffff').multiplyScalar(.62); if (f) { B0.copy(f.color); if (!lite()) B0.convertLinearToSRGB(); } else B0.copy(A0); if (S.sunLight) A0.lerp(D0.copy(A0).multiply(S.sunLight.color), .6); return tone.copy(A0).lerp(B0, ss(o.mid - o.veil * .8, o.mid + o.veil * .5, k)); };
    const pose = k => k >= 1 ? end() : air ? descend(clamp(k)) : fly(k);
    let sides = o.calls.map(() => null);
    function show(k) {
      const out = air && k < o.mid; if (air) { for (const x of far) x.visible = out; if (out) { const a = 1 + dive(k); (body.eye ||= V()).set(0, a, 0); } else body.eye = null; swap(out); }
      else if (far.length) for (const x of far) x.visible = k < (o.dark?.k ?? 1);
      if (cover) { const m = air ? o.mid : o.dark.k, w = air ? o.veil : o.dark.veil ?? .1, a = k <= 0 || k >= 1 ? 0 : 1 - ss(w * .12, w * (k > m && air ? 1.45 : 1), abs(k - m)); cover.put(a, k * (air ? o.dur * 1.6 : 5), air ? 'cloud' : 'dark', air ? cloudAt(k) : null); }
      o.calls.forEach((c, i) => { const inside = k >= c.k; if (sides[i] !== inside || k <= 0 || k >= 1) { sides[i] = inside; c.f(inside, k); } }); redraw();
    }
    const h = S.approach = { dur: o.dur, back: o.back, pose, show, options: o, body, space: stars, test(k, cam) { const p = pose(k); show(k); eyeOf(p, cam.position); cam.up.set(0, 1, 0); cam.lookAt(p.q); cam.fov = p.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return p; } };
    show(1); return h;
  }

  // ------------------------------------------------------------------ surface, orbit and interior in one scene
  function stages(S, list) {
    const names = Object.keys(list), all = new Set(names.flatMap(n => list[n].show || [])), base = { exposure: S.exposure, far: S.far, near: S.nearest, fog: S.scene.fog, env: S.scene.environment, key: S.sunLight?.intensity, fill: S.hemiLight?.intensity }; let now = null, cover = null;
    const h = { get now() { return now; }, go(name) {
      if (name === now || !list[name]) return h; list[now]?.leave?.(); now = name; const s = { ...base, ...list[name] }, on = new Set(s.show || []); for (const x of all) x.visible = on.has(x);
      S.exposure = s.exposure; S.far = s.far; S.nearest = s.near; S.scene.fog = s.fog; S.scene.environment = s.env; if (S.sunLight && s.key != null) S.sunLight.intensity = s.key; if (S.hemiLight && s.fill != null) S.hemiLight.intensity = s.fill; s.enter?.(); S.stamp = (S.stamp | 0) + 1; redraw(); return h;
    }, point(name, p) { return { ...p, only: [...(p.only || []), { set visible(v) { if (v) h.go(name); else if (now === name) h.go(names[0]); }, get visible() { return now === name; } }] }; },
    way(L) {
      cover ||= veil(S); const K_ = L.map((q, i) => ({ ...q, p: V(...q.p), t: V(...q.t), fov: q.fov ?? 45, k: q.k ?? i / (L.length - 1) })), W = .07;
      return { at(x, cam) { x = clamp(x); let i = 0; while (i < K_.length - 2 && x > K_[i + 1].k) i++; const a = K_[i], b = K_[i + 1], e = ss(a.k, b.k, x), cut = a.stage !== b.stage, m = (a.k + b.k) / 2, late = x >= m; h.go(cut && !late ? a.stage : b.stage);
        // where the stage changes the camera goes on along the first way until it is covered, and comes out on the second
        const p = V(), t = V(); if (cut) { const s = late ? b : a, y = (x - (late ? b.k : a.k)) / (b.k - a.k), d = s.t.clone().sub(s.p); p.copy(s.p).addScaledVector(d, y * .8); t.copy(s.t).addScaledVector(d, y * .8); } else { p.lerpVectors(a.p, b.p, e); t.lerpVectors(a.t, b.t, e); }
        cover.put(cut && b.veil !== 0 ? 1 - ss(W * .3, W, abs(x - m)) : 0, x * 6, b.veil === 'dark' ? 'dark' : 'cloud', b.colour); if (cam) { cam.position.copy(p); cam.lookAt(t); cam.fov = cut ? (late ? b.fov : a.fov) : lerp(a.fov, b.fov, e); cam.updateProjectionMatrix(); } redraw(); return { p, t }; } };
    } };
    return h.go(names[0]);
  }

  return { space, planet, approach, stages, surfaces: LAND, nebulae: NEBULAE, kit: { V, u, C, clamp, lerp, ss, lite, dirOf, redraw, renderer, NOISE, noise, OUT, fogOf, before, asSky, handle, settling, cube, veil, poseOf, eyeOf, D2 } };
})();
