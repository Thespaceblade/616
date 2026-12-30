// 616 | Crystal with light moving inside it, and spans of it that can be broken. Nothing here belongs to a scene.
// A scene that uses it lists 'core/crystal.js' before its own file in NEED (engine.js). Test page: dev/asgard.html#crystal.
//
//   const m = CRYSTAL.material({ glow: 1.2, facet: 2, flow: { dir: [0, 0, 1], speed: 9 } });   CRYSTAL.drive(S, m);
//     color      the crystal itself, as on a swatch
//     spectrum   six colours the light inside runs through, across the flow
//     glow       how bright that light is: 0 none, 1 as designed, up to about 3
//     clarity    0 milky, 1 clear: how much of what is behind (the reflections' sky) comes through, bent
//     facet      size of the facets, metres       cut    how far they are tilted against each other, 0 to 1
//     grain      1 facets as wide as they are long; more draws them out along the flow, that many times: a bundle of long bars
//     depth      how deep the eye sees into it, metres        rough   polish of the surface, 0 to 1
//     flow       { dir: [x, y, z] in the object's own frame, speed: metres a second (negative turns it round), scale: how
//                coarse the streaks are, metres, spread: metres across the flow for one run through the spectrum,
//                pulse: 0 to 1, how much of the light travels in surges }
//     crack      0 whole, 1 crazed all through: glowing fracture planes, and the crystal goes milky along them
//     flicker    0 steady, 1 the light stutters
//     flat       true for shapes whose own faces should stay flat
//   m.set({ ... })     any of these again, on the material there is. Then NYC.redraw() if the scene stands still.
//   m.at(t)            the light as it is at second t. It depends on t and nothing else. CRYSTAL.drive(S, ...) calls it with the scene's clock.
//   The material is a MeshStandardMaterial underneath: it takes the scene's lights, shadows, reflections and haze.
//
//   CRYSTAL.cluster({ n, height, spread, seed })     geometry: pointed crystals growing out of one spot, one high unless told
//
//   const b = CRYSTAL.span(S, { length: 1400, width: 14, material: { ... } });   S.add(b.group);
//     A flat deck of crystal along its own +z, top at y = 0. It is built of segments, and every segment of separate pieces, so it can
//     break anywhere without being built again.
//     length, width, depth   metres; depth is how far the points hang below the deck in the middle
//     cell, segment          size of a piece and of a segment, metres        lip     width of the worn edge round a piece        water   height of the water below, in its own frame
//     brink                  how far along the ground ends: what falls beyond that falls on
//   b.break({ at, severity, spread, fall, moment })
//     at        metres along it          spread   metres to each side that shatter at full severity (cracks run on further)
//     severity  0 intact; below about .25 cracks only; then pieces let go, and at 1 there is a gap of about twice the spread
//     fall      0 the far side still stands, 1 all of it has let go, one segment after another from the break on
//     moment    seconds since it broke that a still shows; the loop plays the break from its start and begins again after `every`
//   b.at(along, across, t)   { position, heading, whole, matrix }: a place on the deck. heading: turn about y that faces along +z.
//                            whole: false where the deck is gone. A place on a segment that is falling goes with it.
//   b.carry(object, along)   an object that stands on, or hangs from, the segment there and falls with it
window.CRYSTAL = (() => {
  'use strict';
  const T = THREE, { rng, shared } = K, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = v => new T.Color(v);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const lite = () => !!(window.LOOK && LOOK.state.tier === 'lite');

  // ------------------------------------------------------------------ noise: one block of random numbers, read smoothly as noise and point by point as cells
  let block = null;
  function noise() {
    if (block) return block;
    const n = 32, d = new Uint8Array(n * n * n * 4), R = rng(6161); for (let i = 0; i < d.length; i++) d[i] = R() * 256;
    block = new T.Data3DTexture(d, n, n, n); block.format = T.RGBAFormat; block.type = T.UnsignedByteType; block.wrapS = block.wrapT = block.wrapR = T.RepeatWrapping;
    block.magFilter = block.minFilter = T.LinearFilter; block.unpackAlignment = 1; block.needsUpdate = true;
    return shared(block);
  }
  const NOISE = `
    precision highp sampler3D; uniform sampler3D cxT;
    float cxN( vec3 x ) { vec3 i = floor( x ), f = x - i; f = f * f * ( 3. - 2. * f ); return texture( cxT, ( i + f + .5 ) / 32. ).r; }
    float cxF( vec3 p, int n ) { float s = 0., a = .5, k = 0.; for ( int i = 0; i < 7; i ++ ) { if ( i >= n ) break; s += a * cxN( p ); k += a; a *= .5; p = mat3( 0., .8, .6, -.8, .36, -.48, -.6, -.48, .64 ) * p * 2.03 + 3.1; } return s / k; }`;

  // ------------------------------------------------------------------ the material
  const SPECTRUM = ['#2b5cff', '#12c4ff', '#2ff0a8', '#ffc23d', '#ff4f8b', '#8a3dff'];
  const BASE = { color: '#cfe6f5', spectrum: SPECTRUM, glow: 1, clarity: .7, facet: 1.2, cut: .35, depth: 2.4, rough: .14, grain: 1, crack: 0, flicker: 0, flat: false, flow: { dir: [0, 0, 1], speed: 5, scale: 1, spread: 12, pulse: .5 } };

  const V_PARS = `varying vec3 cxvP, cxvV, cxvW; varying vec4 cxvB;`;
  // The place of a point in the crystal as it was cut, whatever has become of the piece since, and the eye seen from there.
  const V_END = `
    { mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = modelMatrix * instanceMatrix;
      #endif
      vec3 s = vec3( length( M[0].xyz ), length( M[1].xyz ), length( M[2].xyz ) ); mat3 Q = mat3( M[0].xyz / s.x, M[1].xyz / s.y, M[2].xyz / s.z );
      cxvW = ( M * vec4( transformed, 1. ) ).xyz; cxvP = cxRest * s;
      #ifdef USE_INSTANCING
        cxvP += instanceMatrix[3].xyz * .37;
      #endif
      cxvV = transpose( cxR ) * ( transpose( Q ) * ( cameraPosition - cxvW ) ); }`;

  const F_PARS = `
    varying vec3 cxvP, cxvV, cxvW; varying vec4 cxvB;
    uniform vec3 cxCol[6], cxDir; uniform vec4 cxA, cxB, cxFlow; uniform float cxTime, cxGlow; uniform float cxFlick;
    ${NOISE}
    vec3 cxHue( float h ) { h = fract( h ) * 6.; int i = int( h ); return mix( cxCol[ i ], cxCol[ ( i + 1 ) % 6 ], smoothstep( .15, .85, fract( h ) ) ); }
    // the cell a point is in: four numbers of its own, and how near the wall to the next one is
    vec4 cxCell( vec3 x, out float wall ) {
      ivec3 b = ivec3( floor( x - .5 ) ); float d1 = 9., d2 = 9.; vec4 id = vec4( 0. );
      for ( int i = 0; i < 8; i ++ ) { ivec3 k = b + ivec3( i & 1, ( i >> 1 ) & 1, i >> 2 ); vec4 r = texelFetch( cxT, k & 31, 0 ); vec3 q = vec3( k ) + .22 + .56 * r.xyz - x; float d = dot( q, q ); if ( d < d1 ) { d2 = d1; d1 = d; id = r; } else if ( d < d2 ) d2 = d; }
      wall = sqrt( d2 ) - sqrt( d1 ); return id.wxyz;
    }
    // how bright the light is at one moment: a stutter that is the same every time
    float cxStutter( float t, float s ) { float a = cxN( vec3( t * 7.3, s, .5 ) ), b = cxN( vec3( t * 23., s + 9., 2.5 ) ); return smoothstep( .3, .62, a ) * ( .55 + .75 * b ); }`;

  // cxA: clarity, 1 / facet, cut, depth    cxB: crack, 1 / streak size, 1 / spread, pulse    cxFlow: speed, 1 / grain, how much each facet's hue is its own
  const F_MAIN = `
    {
      vec3 P = cxvP, E = normalize( cxvV ), G = cross( dFdx( P ), dFdy( P ) ); G = dot( G, E ) < 0. ? -G : G; G = normalize( G + E * 1e-6 );
      float dist = length( cxvV ), fine = 1. / ( 1. + dist * dist * cxA.y * cxA.y * .000004 );   // far off, facets smaller than a pixel would only shimmer
      float crack = clamp( cxB.x + cxvB.x, 0., 1. ), power = cxvB.y, stut = mix( 1., cxStutter( cxTime, 1.7 ), max( cxFlick, cxvB.z ) );
      vec3 Pg = P - cxDir * dot( P, cxDir ) * ( 1. - cxFlow.y ); float w0, w1; vec4 id = cxCell( Pg * cxA.y, w0 ), id2 = cxCell( Pg * cxA.y * 2.7 + 5.3, w1 );
      vec3 tilt = ( ( id.xyz - .5 ) + ( id2.xyz - .5 ) * .35 ) * cxA.z * fine;
      normal = normalize( normal + ( viewMatrix * vec4( tilt, 0. ) ).xyz );
      vec3 N = normalize( G + tilt ), D = refract( -E, N, 1. / 1.5 ), side = normalize( cross( cxDir, abs( cxDir.y ) > .9 ? vec3( 1., 0., 0. ) : vec3( 0., 1., 0. ) ) ), up = cross( side, cxDir );
      float face = max( dot( N, E ), 0. );

      // fracture planes: the walls of larger cells, let through more and more as it breaks up
      float wc, wd; vec3 wob = ( vec3( cxN( P * 1.9 ), cxN( P * 1.9 + 7. ), cxN( P * 1.9 + 13. ) ) - .5 );
      vec4 ic = cxCell( P * cxA.y * .55 + wob * .35, wc ), idd = cxCell( P * cxA.y * 1.5 + wob * .3 + 3., wd );
      float px = length( fwidth( P ) ) * cxA.y, gate = smoothstep( .0, .25, crack - .75 * cxN( P * cxA.y * .33 + 21. ) );
      float torn = smoothstep( .3, .62, cxN( P * cxA.y * 1.3 + 40. ) ), line = gate * max( smoothstep( .016 + px * .8, .0, wc ), smoothstep( .012 + px * 1.2, .0, wd ) * smoothstep( .35, .8, crack ) * torn * .8 ), frost = gate * ( smoothstep( .30, .0, wc ) * .16 + .22 * torn * smoothstep( .3, 1., crack ) * id2.x ) + line * .4;

      // the light inside, met at a few depths along the bent line of sight
      vec3 sum = vec3( 0. ); float seen = 1.;
      for ( int i = 0; i < CX_LAYERS; i ++ ) {
        float s = ( float( i ) + .35 + .3 * id.w ) / float( CX_LAYERS ), d = cxA.w * s; vec3 q = P + D * d;
        float wq; vec4 iq = cxCell( ( q - cxDir * dot( q, cxDir ) * ( 1. - cxFlow.y ) ) * cxA.y * .8 + float( i ) * 3.7, wq );
        q += ( iq.xyz - .5 ) * .5 / cxA.y;   // every inner facet shows a slightly shifted view of what lies behind it
        float a = dot( q, cxDir ), x = dot( q, side ), y = dot( q, up ), run = a - cxFlow.x * cxTime;
        vec3 f = vec3( x, y, run * .16 ) * cxB.y;
        float n1 = cxN( f * .8 + 11. ), n2 = cxN( f * vec3( 2.7, 2.7, 1.6 ) + 5. ), n3 = cxN( vec3( x, y, ( a - cxFlow.x * 1.9 * cxTime ) * .1 ) * cxB.y * vec3( 5.5, 5.5, 3. ) + 31. );
        float vein = pow( 1. - abs( n1 * 2. - 1. ), 7. ) + .8 * pow( 1. - abs( n2 * 2. - 1. ), 9. ), thread = pow( 1. - abs( n3 * 2. - 1. ), 14. );
        float wave = cxN( vec3( ( a - cxFlow.x * 2.6 * cxTime ) * .045 * cxB.y + iq.y * .3, 3.5, 8.5 ) ), surge = smoothstep( .56, .82, wave ) * cxB.w;
        vec3 hue = cxHue( x * cxB.z + ( n1 - .5 ) * .5 + run * cxB.z * .06 + iq.z * cxFlow.z );
        float lum = .055 + .75 * vein * ( 1. - .5 * cxB.w + 1.6 * surge ) + thread * ( .8 + 2.4 * surge ) + .34 * surge;
        sum += seen * mix( hue, vec3( 1. ), clamp( thread * .34 + surge * vein * .22, 0., .5 ) ) * lum * ( .2 + 1.5 * iq.w * iq.w ) * ( 1. + smoothstep( .07, .0, wq ) * .8 );
        sum += seen * vec3( .7, .92, 1. ) * smoothstep( .05, .0, wq ) * crack * .5;
        seen *= .74;
      }
      sum *= 1.7 / float( CX_LAYERS );

      // what is behind it, bent
      vec3 through = vec3( 0. );
      #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
        vec3 wn = inverseTransformDirection( normal, viewMatrix ), wv = normalize( cxvW - cameraPosition ); vec3 bent = refract( wv, wn, .8 );
        through = textureCubeUV( envMap, bent, .12 + .5 * ( 1. - cxA.x ) ).rgb * envMapIntensity;
      #endif
      vec3 body = diffuseColor.rgb; float clear = cxA.x * ( 1. - .75 * frost );
      diffuseColor.rgb = body * mix( .55, .02, sqrt( clear ) ) + vec3( .34, .45, .52 ) * frost;
      roughnessFactor = clamp( roughnessFactor + frost * .4 + ( id2.w - .5 ) * .1, .04, 1. ); metalnessFactor = 0.;
      float rim = pow( 1. - face, 3. );
      totalEmissiveRadiance += through * body * clear * .8 + sum * cxGlow * power * stut * ( .55 + .75 * face ) * ( 1. - .4 * frost );
      totalEmissiveRadiance += cxHue( dot( P, side ) * cxB.z + .1 ) * rim * .35 * cxGlow * power * stut;
      totalEmissiveRadiance += ( vec3( .75, .93, 1. ) * line * ( .2 + 1.3 * cxGlow * min( 1., .2 + .9 * power ) ) + cxHue( P.x * cxB.z + ic.x * .4 ) * frost * .45 * cxGlow ) * ( .4 + .6 * stut );
      totalEmissiveRadiance += cxHue( P.x * cxB.z + .3 ) * cxvB.w * stut * cxGlow * 1.1;
    }`;

  function patch(m, u, motion, extra) {
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = V_PARS + (motion ? motion.pars : '') + '\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nmat3 cxR = mat3( 1. ); vec3 cxRest = position, cxAt = position; cxvB = vec4( 0., 1., 0., 0. );\n${motion ? 'cxMove( cxAt, cxR, cxvB ); objectNormal = cxR * objectNormal;' : ''}`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = cxAt;')
        .replace('#include <fog_vertex>', '#include <fog_vertex>' + V_END);
      sh.fragmentShader = F_PARS + '\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + F_MAIN);
      if (extra) extra(sh);
    };
  }

  let ids = 0;
  // motion: { pars, key } vertex code with cxMove() (spans use it); air: a patch of the scene's own for the last step (its haze), with a key
  function material(o = {}, motion, air) {
    const cur = { ...BASE, ...o, flow: { ...BASE.flow, ...(o.flow || {}) } }, m = new T.MeshStandardMaterial({ roughness: cur.rough, metalness: 0, flatShading: !!cur.flat });
    const u = { cxT: { value: noise() }, cxCol: { value: Array.from({ length: 6 }, () => new T.Color()) }, cxDir: { value: V(0, 0, 1) }, cxA: { value: new T.Vector4() }, cxB: { value: new T.Vector4() }, cxFlow: { value: new T.Vector4() }, cxTime: { value: 0 }, cxGlow: { value: 1 }, cxFlick: { value: 0 }, ...(motion ? motion.uniforms : {}) };
    m.set = p => {
      Object.assign(cur, p, { flow: { ...cur.flow, ...(p.flow || {}) } }); const f = cur.flow;
      m.color.copy(C(cur.color)); m.roughness = cur.rough; for (let i = 0; i < 6; i++) u.cxCol.value[i].copy(C(cur.spectrum[i % cur.spectrum.length]));
      u.cxDir.value.set(...f.dir).normalize(); u.cxFlow.value.set(f.speed, 1 / Math.max(1, cur.grain), cur.grain > 1 ? .5 : .1, 0);
      u.cxA.value.set(clamp(cur.clarity, 0, 1), 1 / Math.max(.02, cur.facet), cur.cut, cur.depth); u.cxB.value.set(clamp(cur.crack, 0, 1), 1 / Math.max(.02, f.scale), 1 / Math.max(.1, f.spread), clamp(f.pulse, 0, 1));
      u.cxGlow.value = cur.glow; u.cxFlick.value = clamp(cur.flicker, 0, 1); return m;
    };
    m.options = cur; m.cx = u; m.at = t => { u.cxTime.value = t; };
    m.defines = { ...m.defines, CX_LAYERS: lite() ? 3 : 5 };
    patch(m, u, motion, air && air.patch); const key = 'crystal' + (motion ? motion.key : '') + (air ? air.key : ''); m.customProgramCacheKey = () => key; m.userData.keep = true; m.name = 'crystal ' + ids++;
    return m.set({});
  }
  function drive(S, ...list) { S.up(t => { for (const m of list) m.at(t); }); return list[0]; }

  // ------------------------------------------------------------------ shapes
  // Six-sided crystals with a point, leaning out of one spot. Flat faces: each keeps its own normal.
  const build = tris => { const g = new T.BufferGeometry(); for (const [n, k] of Object.entries({ position: 3, normal: 3, ...(tris.extra || {}) })) g.setAttribute(n, new T.Float32BufferAttribute(tris[n], k)); g.computeBoundingSphere(); return g; };
  const nil = extra => { const t = { position: [], normal: [], extra }; for (const n in extra || {}) t[n] = []; return t; };
  const e1 = V(), e2 = V(), nn = V();
  function tri(t, a, b, c) { e1.subVectors(b, a); e2.subVectors(c, a); nn.crossVectors(e1, e2).normalize(); for (const p of [a, b, c]) { t.position.push(p.x, p.y, p.z); t.normal.push(nn.x, nn.y, nn.z); } }
  function prism(t, r, h, tip, sides, M, R) {
    const ring = y => Array.from({ length: sides }, (_, i) => V(Math.cos(i / sides * 2 * PI) * r * w[i], y, Math.sin(i / sides * 2 * PI) * r * w[i])), w = Array.from({ length: sides }, () => .78 + R() * .4);
    const a = ring(-.12 * h).map(p => p.applyMatrix4(M)), b = ring(h * (1 - tip)).map((p, i) => { p.y -= (w[i] - 1) * r * .8; return p.applyMatrix4(M); }), top = V((R() - .5) * r * .7, h, (R() - .5) * r * .7).applyMatrix4(M);
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; tri(t, a[i], b[i], b[j]); tri(t, a[i], b[j], a[j]); tri(t, b[i], top, b[j]); }
  }
  function cluster({ n = 9, height = 1, spread = .5, seed = 3 } = {}) {
    const R = rng(seed), t = nil();
    for (let i = 0; i < n; i++) { const k = i ? .3 + .6 * R() : 1, a = i * 2.4 + R(), lean = i ? .15 + .75 * (1 - k) + R() * .2 : R() * .06, d = i ? spread * height * (.12 + .3 * R()) : 0;
      prism(t, height * (.07 + .07 * R()) * (.5 + .7 * k), height * k, .16 + R() * .16, 6, new T.Matrix4().compose(V(Math.cos(a) * d, 0, Math.sin(a) * d), new T.Quaternion().setFromEuler(new T.Euler(Math.sin(a) * lean, 0, -Math.cos(a) * lean)), V(1, 1, 1)), R); }
    return build(t);
  }

  // ------------------------------------------------------------------ the span
  // Everything that happens to a piece is worked out on the GPU from the break's settings and its clock, so moving the
  // break, or the moment, costs nothing. seg() below is the same sum for whole segments, for what stands on them.
  // cxK: at, severity, spread, fall    cxL: seconds since, length, water, brink    cxM: seconds for the far side to come down, gap half width
  const G = 9.81, SEG_G = 5.2;
  const MOVE = `
    attribute vec3 aPiv; attribute vec4 aRnd; attribute vec2 aSeg; uniform vec4 cxK, cxL, cxM;
    mat3 cxTurn( vec3 a, float w ) { float c = cos( w ), s = sin( w ), k = 1. - c; return mat3( c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s, a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s, a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k ); }
    void cxMove( inout vec3 p, inout mat3 R, inout vec4 B ) {
      float sev = cxK.y; if ( sev <= 0. ) return;
      float d = aPiv.z - cxK.x, near = abs( d ) / cxK.z, let_ = smoothstep( .22, 1., sev ), need = near * .75 + aRnd.x * .35;
      float dp = abs( p.z - cxK.x ) / cxK.z;
      B.x = sev * ( 1.05 * exp( - dp * dp * .32 ) + .18 * exp( - dp * .22 ) );
      B.z = sev * smoothstep( 4.5, .6, dp ); B.y = d > 0. ? mix( 1., .16, smoothstep( .3, .7, sev ) ) : 1. + .8 * sev * exp( - dp * .5 );
      B.w = sev * exp( - max( dp - cxM.y / cxK.z, 0. ) * 5. ) * .5;
      if ( need < let_ ) {   // it has let go
        float T_ = max( 0., cxL.x - need * 1.1 - aRnd.y * .55 ); vec3 v = vec3( ( aRnd.z - .5 ) * 7. + aPiv.x * .35, 2.2 + 6.5 * aRnd.w * aRnd.w, sign( d ) * -1.2 + ( aRnd.y - .5 ) * 7. );
        R = cxTurn( normalize( vec3( aRnd.z - .5, .35 * ( aRnd.x - .5 ), aRnd.w - .5 ) + 1e-3 ), ( .5 + 2.2 * aRnd.x ) * T_ );
        vec3 c = aPiv + v * T_ - vec3( 0., .5 * ${G} * T_ * T_, 0. ); float under = cxL.z - 5. - c.y; if ( aPiv.z < cxL.w && under > 0. ) c.y += under;
        p = c + R * ( p - aPiv ); B.w += .22 * exp( - T_ ); B.y = .55 * exp( - T_ * .4 ); return;
      }
      float shake = sev * ( 1. - smoothstep( .6, 2.4, near ) );
      mat3 J = cxTurn( normalize( vec3( aRnd.x - .5, 0., aRnd.y - .5 ) + 1e-3 ), ( aRnd.z - .3 ) * .16 * shake ); p = aPiv + J * ( p - aPiv ) - vec3( 0., aRnd.w * .42 * shake, 0. ); R = J;
      if ( d > 0. && cxK.w > 0. ) {   // the far side comes down segment by segment
        float T_ = max( 0., cxM.x - ( aSeg.x - cxK.x ) / 95. ); if ( T_ <= 0. ) return;
        float y = - .5 * ${SEG_G} * T_ * T_, stop = cxL.z - 1.2 - 2.6 * aSeg.y, w = min( T_ * T_ * .05, .34 + .22 * aSeg.y ), r = ( aSeg.y - .5 ) * min( T_ * .12, .42 ); if ( aSeg.x < cxL.w ) y = max( y, stop ); else w = T_ * T_ * .05;
        mat3 S = cxTurn( vec3( 0., 0., 1. ), r ) * cxTurn( vec3( 1., 0., 0. ), aSeg.y > .4 ? w : - w ); vec3 c = vec3( 0., 0., aSeg.x ); p = c + vec3( 0., y, 0. ) + S * ( p - c ); R = S * J;
      }
    }`;
  // Small splinters thrown out of the break: they are placed by it, wherever it is.
  const SPLINT = `
    attribute vec3 aPiv; attribute vec4 aRnd; uniform vec4 cxK, cxL, cxM;
    ${MOVE.slice(MOVE.indexOf('mat3 cxTurn'), MOVE.indexOf('void cxMove'))}
    void cxMove( inout vec3 p, inout mat3 R, inout vec4 B ) {
      float T_ = cxL.x - aRnd.x * 1.5, on = step( aRnd.y, smoothstep( .15, .9, cxK.y ) ) * step( 0., T_ ); vec3 v = vec3( aPiv.x * .5 + ( aRnd.z - .5 ) * 9., 1.5 + 12. * aRnd.w * aRnd.w, ( aRnd.x - .5 ) * 12. );
      vec3 c = vec3( aPiv.x, aPiv.y, cxK.x + aPiv.z * cxK.z ) + v * T_ - vec3( 0., .5 * ${G} * T_ * T_ * ( .55 + .45 * aRnd.x ), 0. ); on *= step( cxL.z, c.y );
      R = cxTurn( normalize( aRnd.zwx - .5 + 1e-3 ), ( 1. + 7. * aRnd.w ) * T_ ); p = c + R * p * on; B = vec4( 0., 1.3, .3, .12 );
    }`;

  // Light running out of the broken ends: loose ribbons that reach into the gap and tear.
  const LEAK_V = `
    attribute vec4 aL; uniform vec4 cxK, cxL, cxM; uniform float cxTime; varying vec4 vL; varying float vD;
    ${NOISE}
    void main() {
      float u = position.y, side = aL.y, r = aL.z, x = aL.x, z0 = cxK.x + side * max( cxM.y * ( .82 + .3 * r ), .3 ), reach = ( .5 + 1.1 * r ) * max( cxM.y, 1.5 ), t = cxTime * ( 1.1 + r );
      vec3 w = vec3( cxN( vec3( u * 2.2 - t, r * 31., 1.5 ) ), cxN( vec3( u * 2.6 - t * 1.2, r * 31., 6.5 ) ), cxN( vec3( u * 2. - t, r * 31., 11.5 ) ) ) - .5;
      vec3 c = vec3( x + w.x * 6. * u, -.5 + ( 2.6 * r + 1.4 ) * sin( u * 2.4 ) * ( 1.2 * r + .35 ) * min( 1., cxM.y * .25 ) + w.y * 4.5 * u, z0 - side * reach * u + w.z * 3. * u );
      vec4 mv = modelViewMatrix * vec4( c, 1. ); vec4 ahead = modelViewMatrix * vec4( c + vec3( w.x, .4, -side ), 1. ); vec2 dir = normalize( ahead.xy - mv.xy + 1e-4 );
      mv.xy += vec2( -dir.y, dir.x ) * position.x * ( .1 + .55 * r ) * ( 1. - .5 * u ) * ( .4 + .6 * cxK.y );
      vL = vec4( position.x, u, r, x ); vD = -mv.z; gl_Position = projectionMatrix * mv;
    }`;
  const LEAK_F = `
    uniform vec3 cxCol[6]; uniform vec4 cxK, cxB; uniform float cxTime, cxGlow; varying vec4 vL; varying float vD;
    ${NOISE}
    void main() {
      float t = cxTime, r = vL.z, on = smoothstep( .42, .7, cxN( vec3( t * 5.5, r * 77., .5 ) ) ), n = cxN( vec3( vL.y * 7. - t * 9., r * 41., vL.x * 1.5 ) );
      float core = exp( - vL.x * vL.x * 22. ), halo = exp( - vL.x * vL.x * 4.5 ) * ( 1. - abs( vL.x ) ), h = fract( vL.w * cxB.z + r * .2 ) * 6.; int i = int( h ); vec3 hue = mix( cxCol[ i ], cxCol[ ( i + 1 ) % 6 ], fract( h ) );
      float a = smoothstep( .0, .06, vL.y ) * pow( max( 0., 1. - vL.y ), 1.5 ) * ( .25 + .75 * on ) * smoothstep( .2, .55, n ) * cxK.y;
      gl_FragColor = vec4( ( hue * halo * .9 + vec3( .85, .95, 1. ) * core * 1.8 ) * a * cxGlow, 1. );
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`;

  function clip(poly, nx, nz, d) {   // keep where nx x + nz z <= d
    const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = nx * a[0] + nz * a[1] - d, db = nx * b[0] + nz * b[1] - d; if (da <= 0) out.push(a); if (da * db < 0) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } }
    return out;
  }

  function span(S, o = {}) {
    const L = o.length ?? 100, W = o.width ?? 12, depth = o.depth ?? 4, cell = o.cell ?? 3, count = Math.max(1, Math.round(L / (o.segment ?? 20))), seg = L / count, water = o.water ?? -1e4, brink = o.brink ?? 1e9, R = rng(o.seed || 11);
    const K4 = new T.Vector4(0, 0, 8, 0), L4 = new T.Vector4(0, L, water, brink), M4 = new T.Vector4(0, 0, 0, 0), uniforms = { cxK: { value: K4 }, cxL: { value: L4 }, cxM: { value: M4 } };
    const mat = material(o.material, { pars: MOVE, key: 'span', uniforms }, o.air), group = new T.Group(); group.name = 'Crystal span';

    // the pieces: a net of irregular cells in every segment, each with a flat top, a thin worn edge, walls and a point below
    const tops = [], rs = Array.from({ length: count }, () => R()), nx = Math.max(2, Math.round(W / cell)), nz = Math.max(1, Math.round(seg / cell)), t = nil({ aPiv: 3, aRnd: 4, aSeg: 2 }), lip = o.lip ?? .022;
    for (let s = 0; s < count; s++) {
      const z0 = s * seg, z1 = z0 + seg, zc = z0 + seg / 2, P = [];
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) P.push([(i + .5 + (R() - .5) * .85) / nx * W - W / 2, z0 + (j + .5 + (R() - .5) * .85) / nz * seg]);
      P.forEach((p, k) => {
        let poly = [[-W / 2, z0], [W / 2, z0], [W / 2, z1], [-W / 2, z1]];
        P.forEach((q, l) => { if (l === k || Math.hypot(q[0] - p[0], q[1] - p[1]) > cell * 3.6) return; const ax = q[0] - p[0], az = q[1] - p[1]; poly = clip(poly, ax, az, (q[0] * q[0] + q[1] * q[1] - p[0] * p[0] - p[1] * p[1]) / 2); });
        if (poly.length < 3) return;
        const cx = poly.reduce((a, q) => a + q[0], 0) / poly.length, cz = poly.reduce((a, q) => a + q[1], 0) / poly.length, mid = 1 - Math.pow(Math.abs(cx) / (W / 2), 1.6), h = .28 + depth * .16 * (.5 + R()), low = h + depth * (.18 + .82 * mid) * (.45 + .75 * R());
        const at = (q, k2, y) => V(cx + (q[0] - cx) * k2, y, cz + (q[1] - cz) * k2), size = Math.sqrt(Math.max(.2, poly.reduce((a, q, i) => { const b = poly[(i + 1) % poly.length]; return a + (q[0] * b[1] - b[0] * q[1]) / 2; }, 0))), inset = 1 - lip / size * 1.4;
        const A = poly.map(q => at(q, inset, 0)), B = poly.map(q => at(q, 1, -lip)), D = poly.map(q => at(q, .97, -h * (.8 + .5 * R()))), c = V(cx, 0, cz), tip = V(cx + (R() - .5) * cell * .5, -low, cz + (R() - .5) * cell * .5), n0 = t.position.length / 3;
        for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length; tri(t, c, A[j], A[i]); tri(t, A[i], A[j], B[j]); tri(t, A[i], B[j], B[i]); tri(t, B[i], B[j], D[j]); tri(t, B[i], D[j], D[i]); tri(t, D[i], D[j], tip); }
        const r = [R(), R(), R(), R()]; for (let i = n0; i < t.position.length / 3; i++) { t.aPiv.push(cx, -h * .6, cz); t.aRnd.push(...r); t.aSeg.push(zc, rs[s]); }
        tops.push([cx, cz, r]);
      });
    }
    const deck = new T.Mesh(build(t), mat); deck.name = 'Crystal deck'; deck.receiveShadow = true; deck.castShadow = o.shadow !== false; deck.frustumCulled = false; deck.userData.keep = true;
    const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = sh => { Object.assign(sh.uniforms, uniforms); sh.vertexShader = MOVE + '\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; { mat3 cxR = mat3( 1. ); vec4 b = vec4( 0. ); cxMove( transformed, cxR, b ); }'); }; dm.customProgramCacheKey = () => 'crystal span depth';
    deck.customDepthMaterial = dm; group.add(deck);

    const q = nil({ aPiv: 3, aRnd: 4 }), many = o.splinters ?? (lite() ? 260 : 900);
    for (let i = 0; i < many; i++) { const n0 = q.position.length / 3, s = .07 + .5 * Math.pow(R(), 4), l = s * (1.5 + 2.5 * R()), a = V(0, l, 0), b = V(s, 0, 0), c = V(-s * .5, 0, s * .8), d = V(-s * .5, -l * .4, -s * .8); tri(q, a, c, b); tri(q, a, d, c); tri(q, a, b, d); tri(q, b, c, d); const p = [(R() - .5) * W, -R() * 1.5, (R() - .5) * 2], r = [R(), R(), R(), R()]; for (let k = n0; k < q.position.length / 3; k++) { q.aPiv.push(...p); q.aRnd.push(...r); } }
    const smat = material({ ...(o.material || {}), clarity: .5, facet: .5, depth: .5 }, { pars: SPLINT, key: 'splint', uniforms }, o.air), bits = new T.Mesh(build(q), smat); bits.name = 'Crystal splinters'; bits.frustumCulled = false; bits.userData.keep = true; group.add(bits);

    const lg = new T.BufferGeometry(), lp = [], la = [], li = [], nl = lite() ? 14 : 34; for (let i = 0; i < nl; i++) { const r = R(), x = (R() - .5) * W * .95, side = i % 2 ? 1 : -1, b0 = lp.length / 3; for (let k = 0; k <= 18; k++) for (const e of [-1, 1]) { lp.push(e, k / 18, 0); la.push(x, side, r, 0); } for (let k = 0; k < 18; k++) { const a = b0 + k * 2; li.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setAttribute('aL', new T.Float32BufferAttribute(la, 4)); lg.setIndex(li);
    const leak = new T.Mesh(lg, new T.ShaderMaterial({ uniforms: { cxT: mat.cx.cxT, cxTime: mat.cx.cxTime, cxCol: mat.cx.cxCol, cxB: mat.cx.cxB, cxGlow: mat.cx.cxGlow, ...uniforms }, vertexShader: LEAK_V, fragmentShader: LEAK_F, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }));
    leak.name = 'Leaking light'; leak.frustumCulled = false; leak.userData.keep = true; leak.material.userData.nycFx = 1; group.add(leak);
    const lamp = new T.PointLight('#bfe2ff', 0, Math.min(90, -water * .95), 1.6); group.add(lamp);   // it does not reach the water: it would show there as a spot

    const api = { group, deck, material: mat, length: L, width: W, segments: count, broken: null };
    const st = { at: L * .6, severity: 0, spread: 9, fall: 0, moment: 1.6, every: 9 }, ups = [];
    let clock = 0, base = 0;
    const secs = t => st.severity > 0 ? (((t - base) % st.every) + st.every) % st.every : 0;
    // How a segment has moved, tau seconds after the break: the same sum as in MOVE.
    const coming = tau => st.fall * (tau / Math.max(.1, st.moment)) * (3.2 + (L - st.at) / 95);
    function segment(i, tau, out = new T.Matrix4()) {
      const zc = (i + .5) * seg, r = rs[clamp(i, 0, count - 1)], T_ = Math.max(0, coming(tau) - (zc - st.at) / 95); out.identity();
      if (!(st.severity > 0 && st.fall > 0) || zc <= st.at || T_ <= 0) return out;
      let y = -.5 * SEG_G * T_ * T_, w = Math.min(T_ * T_ * .05, .34 + .22 * r); const roll = (r - .5) * Math.min(T_ * .12, .42); if (zc < brink) y = Math.max(y, water - 1.2 - 2.6 * r); else w = T_ * T_ * .05;
      const m = new T.Matrix4().makeRotationZ(roll).multiply(new T.Matrix4().makeRotationX(r > .4 ? w : -w)); return out.makeTranslation(0, y, zc).multiply(m).multiply(new T.Matrix4().makeTranslation(0, 0, -zc));
    }
    function tick(t) {
      clock = t; const tau = secs(t); mat.at(t); smat.at(t); K4.set(st.at, st.severity, Math.max(.5, st.spread), st.fall); L4.x = tau; const gap = Math.max(0, ss(.22, 1, st.severity) - .17) / .75 * st.spread; M4.set(coming(tau), gap, 0, 0);
      bits.visible = st.severity > .15; leak.visible = st.severity > .04; const f = Math.sin(t * 31) * .5 + Math.sin(t * 47.3 + 1) * .5; lamp.visible = st.severity > .04; lamp.intensity = st.severity * (1.5 + .5 * f) * (mat.options.glow || 0) * 1.4; lamp.position.set(0, 2.2, st.at);
      for (const f2 of ups) f2(tau, t);
    }
    api.break = (p = {}) => { if (p && typeof p === 'object') Object.assign(st, p); st.severity = clamp(st.severity || 0, 0, 1); st.fall = clamp(st.fall || 0, 0, 1); st.at = clamp(st.at, 0, L); api.broken = st.severity > 0 ? { ...st, gap: Math.max(0, ss(.22, 1, st.severity) - .17) / .75 * st.spread } : null; api.hold(); tick(clock); return api; };
    // A still shows the break `moment` seconds old: its clock is set against the scene's so that the two arrive together.
    api.hold = () => { base = K.still && S.still != null ? S.still - st.moment : 0; };
    api.set = p => { mat.set(p); smat.set({ glow: mat.options.glow, spectrum: mat.options.spectrum, color: mat.options.color }); return api; };
    api.after = f => { ups.push(f); return api; };
    api.at = (along, across = 0, t = clock) => {
      const i = clamp(Math.floor(along / seg), 0, count - 1), m = segment(i, secs(t)), p = V(across, 0, along).applyMatrix4(m), gone = api.broken && Math.abs(along - st.at) < api.broken.gap; group.updateWorldMatrix(true, false); const M = group.matrixWorld.clone().multiply(m), f = V(0, 0, 1).transformDirection(group.matrixWorld);
      return { position: p.applyMatrix4(group.matrixWorld), heading: Math.atan2(f.x, f.z), whole: !gone && along >= 0 && along <= L && Math.abs(across) <= W / 2, fallen: m.elements[13] < -.05, matrix: M };
    };
    // The segment's own movement is put on a frame above the object, so the object keeps its place on it.
    api.carry = (obj, along) => { const f = new T.Group(); f.matrixAutoUpdate = false; f.userData.keep = f.userData.dynamic = true; f.add(obj); group.add(f); const i = clamp(Math.floor(along / seg), 0, count - 1); ups.push(tau => { const m = segment(i, tau); if (Math.abs(along - st.at) < (api.broken ? api.broken.gap : 0)) { const T_ = Math.max(0, tau - .5); m.premultiply(new T.Matrix4().makeTranslation(0, Math.max(water - 14, -.5 * G * T_ * T_), 0)); } f.matrix.copy(m); f.matrixWorldNeedsUpdate = true; }); return f; };
    api.segment = (i, t = clock) => segment(i, secs(t)); api.coming = (t = clock) => coming(secs(t)); api.settings = st;
    S.up(tick); if (o.broken) api.break(o.broken); return api;
  }

  return { material, drive, cluster, span, noise, NOISE, SPECTRUM, defaults: BASE };
})();
