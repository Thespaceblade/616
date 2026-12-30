// 616 | A projected picture: an effect that can be laid over any model, so that it looks thrown there by the drones of core/drones.js
// (Spider-Man: Far From Home, 2019) and can come apart. At rest it changes nothing: the film's illusions look real until they fail.
// Load after lib.js; an event scene lists 'core/drones-hologram.js' before its own file in NEED (engine.js).
//
//   const h = HOLOGRAM.lay(S, object, { fail: .3, tear: .5, ... })      object: a model or a list of them (meshes, points, smoke, fire)
//     strength   how solid it is: 1 cannot be told from the real thing, 0 is not there
//     scan       lines running across it, and a bright one passing over: 0 to 1
//     flicker    pieces of it dimming and turning blue for an instant: 0 to 1
//     tear       bands of it slipping sideways: 0 to 1
//     fail       how much of it has gone, 0 to 1: holes with a burning edge, a wire net hanging in them, and what is behind showing through
//     from       [x, y, z, reach]: where the failure starts and how far it spreads from there (default: everywhere alike)
//     cell       the size of the holes, metres (6)         net   the mesh of the net, metres (.9)
//     colour     of the edges, the net and the lines       clock  t => seconds (default: the scene's)
//     seed       another arrangement of holes              clone  true: give the object materials of its own first, for one that shares them
//   h.set({ fail: .6, ... })      any of these again, at once; or a function of t: { fail: t => t / 10 }
//   h.gone(x, y, z)               how far gone it is there: above 0 the picture has failed at that place
//
// How it works. Every material of the model, its own shader or three's, gets a step at the end of each half. The place of a point in
// the world is worked back from where it lands on the screen, so it makes no difference how the model is moved, skinned or instanced.
// Which places have failed is a noise in the world's own space, the same in gone() as on the GPU.
window.HOLOGRAM = (() => {
  'use strict';
  const T = THREE, { floor, sin, min, max } = Math, frac = x => x - floor(x), clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k;
  const KEYS = { strength: 1, scan: .12, flicker: .15, tear: 0, fail: 0, cell: 6, net: .9 };

  // One noise, twice: here and in the shader. A lattice of whole numbers folded into 0..1 without a sine, so both agree.
  const hash = (x, y, z) => { let a = frac(x * .1031), b = frac(y * .1030), c = frac(z * .0973); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return frac((a + b) * c); };
  const noise = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), h = (a, b, c) => hash(i + a + 500, j + b + 500, k + c + 500); return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w); };
  const VERT = `uniform mat4 hoBack; uniform vec4 hoA; uniform vec2 hoPx; varying vec3 vHo;
    float hoRnd( float n ) { return fract( sin( n * 12.9898 ) * 43758.5453 ); }`;
  const FRAG = `uniform vec4 hoA, hoB, hoFrom; uniform vec3 hoCol; uniform float hoT, hoSeed; varying vec3 vHo;
    float hoHash( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yzx + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
    float hoNoise( vec3 p ) { vec3 i = floor( p ) + 500., f = fract( p ); f = f * f * ( 3. - 2. * f ); vec2 e = vec2( 0., 1. );
      return mix( mix( mix( hoHash( i ), hoHash( i + e.yxx ), f.x ), mix( hoHash( i + e.xyx ), hoHash( i + e.yyx ), f.x ), f.y ), mix( mix( hoHash( i + e.xxy ), hoHash( i + e.yxy ), f.x ), mix( hoHash( i + e.xyy ), hoHash( i + e.yyy ), f.x ), f.y ), f.z ); }
    float hoGone( vec3 p ) { vec3 q = p / hoB.y + hoSeed; float n = hoNoise( q ) * .56 + hoNoise( floor( q * 3. ) / 3. * 1.7 + 9. ) * .2 + hoNoise( q * 4.3 + 3. ) * .24;
      float d = hoFrom.w > 0. ? clamp( length( p - hoFrom.xyz ) / hoFrom.w, 0., 1.6 ) : .5; return hoB.x * 1.5 - ( hoFrom.w > 0. ? n * .62 + d * .55 : .06 + n * 1.3 ); }`;

  const back = new T.Matrix4(), px = new T.Vector2();     // from the screen to the world, for the camera that is drawing
  function patch(m, U) {
    if (m.userData.hologram) return; const soft = m.transparent; m.userData.hologram = U; const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
    const main = (src, first, last) => { const i = src.search(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/), a = src.indexOf('{', i) + 1, z = src.lastIndexOf('}'); return i < 0 ? src : src.slice(0, a) + '\n' + first + '\n' + src.slice(a, z) + '\n' + last + '\n' + src.slice(z); };
    m.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, U);
      sh.vertexShader = VERT + '\n' + main(sh.vertexShader, '', `{ vec4 hw = hoBack * gl_Position; vHo = hw.xyz;
        float tick = floor( hoPx.y * 7. ), high = .8 + 2.6 * hoRnd( tick + 3. ), band = floor( vHo.y / high + hoRnd( tick ) ), go = step( 1. - hoA.w * .55, hoRnd( band * 1.7 + tick * .31 ) );
        gl_Position.x += go * ( hoRnd( band + tick * .7 ) - .5 ) * ( 2. + 5. * hoA.w ) * hoA.w * hoPx.x * step( .5, gl_Position.w ); }`);
      const late = `if ( hoOff ) discard;      // last of all: what is thrown away sooner spoils the slopes its neighbours are shaded by
        { float e = - hoLeft; vec3 w = vHo; vec3 lit = hoCol;
        float line = sin( w.y * 9.5 + hoT * 3. ), pass = fract( w.y * .021 - hoT * .11 ); gl_FragColor.rgb *= 1. - hoA.y * ( .28 + .28 * line ); gl_FragColor.rgb += lit * gl_FragColor.a * hoA.y * .8 * smoothstep( .985, 1., pass );
        vec3 b = floor( w / vec3( 4.5, 1.7, 4.5 ) ); float dim = step( 1. - hoA.z * .4, hoHash( b + floor( hoT * 9. ) * 3. + 200. ) ); gl_FragColor.rgb = mix( gl_FragColor.rgb, ( dot( gl_FragColor.rgb, vec3( .3, .5, .2 ) ) * 1.5 + .04 * gl_FragColor.a ) * lit, dim * .75 );
        if ( hoB.x > 0. ) { if ( hoLeft > 0. ) gl_FragColor = vec4( lit * ( .3 + .9 * exp( - hoLeft * 26. ) ), 1. ); else { float g = exp( - e * 34. ); gl_FragColor.rgb += lit * gl_FragColor.a * ( g * 1.7 + .5 * exp( - e * 9. ) * step( .5, fract( w.y * 2.4 ) ) ); } } }`;
      let f = main(sh.fragmentShader, `float hoLeft = hoB.x > 0. ? hoGone( vHo ) : - 1., hoWire = 1.; bool hoOff = false; float hoDots = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) );
        if ( hoLeft > 0. ) { vec3 g = abs( fract( vHo / hoB.z ) - .5 ), a = max( fwidth( vHo / hoB.z ), .001 ); vec3 l = ( 1. - smoothstep( a * .5 + .01, a * 1.3 + .02, .5 - g ) ) * ( 1. - smoothstep( .16, .4, a ) ); hoWire = max( l.x, max( l.y, l.z ) ) * ( 1. - smoothstep( .02, .34, hoLeft ) ); hoOff = ${soft ? 'true' : 'hoWire < .42'}; }
        if ( hoA.x < 1. && hoDots >= hoA.x ) hoOff = true;`, /#include <tonemapping_fragment>/.test(sh.fragmentShader) ? '' : late);
      sh.fragmentShader = FRAG + '\n' + f.replace('#include <tonemapping_fragment>', late + '\n#include <tonemapping_fragment>');
    };
    m.customProgramCacheKey = () => key + '|hologram' + (soft ? 1 : 0); m.needsUpdate = true;
  }

  let count = 0;
  function lay(S, object, o = {}) {
    const cfg = { ...KEYS, from: null, colour: '#7fd4ff', seed: ++count * 3.17, ...o }, U = { hoBack: { value: back }, hoPx: { value: px }, hoA: { value: new T.Vector4() }, hoB: { value: new T.Vector4() }, hoFrom: { value: new T.Vector4() }, hoCol: { value: new T.Color() }, hoT: { value: 0 }, hoSeed: { value: 0 } }, vp = new T.Matrix4(), done = new Map(), clock = o.clock || (t => t);
    const h = { uniforms: U, config: cfg, materials: [] }, val = (k, t) => typeof cfg[k] === 'function' ? cfg[k](t) : cfg[k];
    for (const top of [].concat(object)) top.traverse(m => {
      if (!m.material || m.isLight) return; const own = q => { if (!cfg.clone) return q; if (!done.has(q)) { const c = q.clone(); c.onBeforeCompile = q.onBeforeCompile; c.customProgramCacheKey = q.customProgramCacheKey; done.set(q, c); S.own?.(c); } return done.get(q); };
      m.material = Array.isArray(m.material) ? m.material.map(own) : own(m.material); for (const q of [].concat(m.material)) if (!q.isRawShaderMaterial) { patch(q, U); h.materials.push(q); }
      const prev = m.onBeforeRender; m.onBeforeRender = function (r, scene, cam, ...a) { vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); back.copy(vp).invert(); px.set(cam.projectionMatrix.elements[0], U.hoT.value); prev?.call(this, r, scene, cam, ...a); };
      m.castShadow = false; if (m.userData.noContact == null) m.userData.noContact = true;       // light throws no shadow of a picture
    });
    h.at = t => { h.time = t; U.hoT.value = t; const v = k => val(k, t); U.hoA.value.set(v('strength'), v('scan'), v('flicker'), v('tear')); U.hoB.value.set(v('fail'), v('cell'), v('net'), 0); const f = v('from'); U.hoFrom.value.set(...(f ? [f[0], f[1], f[2], f[3] ?? 40] : [0, 0, 0, 0])); U.hoCol.value.set(v('colour')); U.hoSeed.value = v('seed') % 50; return h; };
    h.set = x => { Object.assign(cfg, x); h.at(h.time || 0); window.NYC?.redraw?.(); return h; };
    h.gone = (x, y, z) => { const c = U.hoB.value.y, s = U.hoSeed.value, fl = U.hoB.value.x, F = U.hoFrom.value, a = x / c + s, b = y / c + s, d = z / c + s, q = v => floor(v * 3) / 3 * 1.7 + 9; if (fl <= 0) return -1; const n = noise(a, b, d) * .56 + noise(q(a), q(b), q(d)) * .2 + noise(a * 4.3 + 3, b * 4.3 + 3, d * 4.3 + 3) * .24, r = F.w > 0 ? clamp(Math.hypot(x - F.x, y - F.y, z - F.z) / F.w, 0, 1.6) : .5; return fl * 1.5 - (F.w > 0 ? n * .62 + r * .55 : .06 + n * 1.3); };
    h.at(clock(S.t || 0)); S.up(t => h.at(clock(t))); return h;
  }
  return { lay };
})();
