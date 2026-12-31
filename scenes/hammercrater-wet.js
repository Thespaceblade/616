// 616 | the hammer crater's wet surfaces and its weather: mud, sheeting, steel, rain, splashes, light in the rain.
// scenes/hammercrater.js builds the place with these. Everything here is worked out from one clock (U.uT) and fixed seeds.
//
//   const U = CRATER.uniforms({ rain, wet, lamps, tubes, shades, top, ... })   what all of the surfaces read
//   CRATER.mud(U, maps)        the ground: ruts and hollows fill with water up to a level set by `wet`
//   CRATER.sheet(U, side)      translucent sheeting, lit from the tubes inside, with the shadows of what stands between
//   CRATER.site(U)             steel, paint, plastic and wood in one material: roughness, metal and glow come with the vertices
//   CRATER.mesh(U)             chain-link
//   CRATER.weather(S, U, o)    rain, splashes, drips off the eaves, beams and halos
//
// lamps: { p, d, cos, col, k, r } the floodlights. tubes: { a, b, k } the lines of light in corridors and labs.
// shades: { a, b, r } upright things inside the sheeting, each a capsule, that throw a soft shadow on it.
window.CRATER = window.CRATER || {};
(() => {
  'use strict';
  const T = THREE, C = c => new T.Color(c), V4 = (...a) => new T.Vector4(...a), PI = Math.PI;
  const LITE = () => !!window.LOOK && LOOK.state.tier !== 'full';
  const TUBE = [.84, .96, 1];             // the colour of the light in the corridors

  function uniforms(o) {
    const L = o.lamps.slice(0, 10), G = o.tubes.slice(0, 24), H = o.shades.slice(0, 20), pad = (a, n) => { while (a.length < n) a.push(V4(0, -999, 0, 0)); return a; };
    const nl = Math.max(1, L.length), ns = Math.max(1, G.length), no = Math.max(1, H.length);
    return {
      n: { NL: nl, NS: ns, NO: no },
      u: {
        uT: { value: 0 }, uRain: { value: o.rain }, uWet: { value: o.wet }, uWind: { value: new T.Vector3(o.wind[0], -9.5, o.wind[1]) },
        uTop: { value: o.top.tex }, uTopR: { value: V4(o.top.x0, o.top.z0, 1 / o.top.size, 1 / o.top.n) },
        uLP: { value: pad(L.map(l => V4(...l.p, l.r)), nl) }, uLD: { value: pad(L.map(l => V4(...l.d, l.cos)), nl) }, uLC: { value: pad(L.map(l => { const c = C(l.col); return V4(c.r * l.k, c.g * l.k, c.b * l.k, l.size || .5); }), nl) },
        uSA: { value: pad(G.map(g => V4(...g.a, g.k)), ns) }, uSB: { value: pad(G.map(g => V4(...g.b, 0)), ns) },
        uOA: { value: pad(H.map(h => V4(...h.a, h.r)), no) }, uOB: { value: pad(H.map(h => V4(...h.b, 0)), no) },
      },
    };
  }
  const defs = U => `#define NL ${U.n.NL}\n#define NS ${U.n.NS}\n#define NO ${U.n.NO}\n`;
  const NOISE = `
    float cH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
    float cV( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
      return mix( mix( cH( i ), cH( i + vec2( 1., 0. ) ), f.x ), mix( cH( i + vec2( 0., 1. ) ), cH( i + 1. ), f.x ), f.y ); }`;
  // The light a lamp throws on something in the air at p, seen along the ray v (towards p): drops carry most of it onward,
  // so rain between the eye and a lamp is far brighter than rain with the lamp behind the eye.
  const LAMPS = `
    uniform vec4 uLP[ NL ], uLD[ NL ], uLC[ NL ], uSA[ NS ], uSB[ NS ];
    vec3 cLine( vec3 p, int i ) { vec3 a = uSA[ i ].xyz, b = uSB[ i ].xyz - a; return a + b * clamp( dot( p - a, b ) / max( dot( b, b ), 1e-4 ), 0., 1. ); }
    vec3 cAir( vec3 p, vec3 v ) {
      vec3 s = vec3( 0. );
      for ( int i = 0; i < NL; i ++ ) { vec3 q = p - uLP[ i ].xyz; float d = length( q ); q /= max( d, .01 );
        float c = smoothstep( uLD[ i ].w, mix( uLD[ i ].w, 1., .45 ), dot( q, uLD[ i ].xyz ) ), far = max( 0., 1. - d / uLP[ i ].w );
        s += uLC[ i ].rgb * c * far * far * ( .1 + .9 * pow( max( 0., dot( q, - v ) * .5 + .5 ), 5. ) ) * ( 1. + 14. / ( 4. + d * d * .25 ) ); }
      return s; }`;

  const patched = (m, key, f) => { m.onBeforeCompile = f; m.customProgramCacheKey = () => key; m.userData.keep = true; m.userData.nycFx = 1; m.userData.nycWet = 1; return m; };
  const WORLDV = sh => { sh.vertexShader = 'varying vec3 cW, cN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n cW = ( modelMatrix * vec4( transformed, 1. ) ).xyz; cN = normalize( mat3( modelMatrix ) * objectNormal );'); };

  // ------------------------------------------------------------------ the ground
  // maps: grain (a tiling height), marks (red: ruts and ridges; green: churned; blue: where water gathers), at: vec4 as uTopR;
  // mirror: the uniforms of K.water.mirror, a picture of the place upside down for the puddles on the flat, or null.
  function mud(U, maps) {
    const M = maps.mirror, m = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: .8, metalness: 0 });
    return patched(m, 'crater-mud' + JSON.stringify(U.n) + !!M, sh => {
      Object.assign(sh.uniforms, U.u, { mudH: { value: maps.grain }, mudM: { value: maps.marks }, mudR: { value: maps.at } }, M ? { natRT: M.natRT, natTM: M.natTM, natOn: M.natOn } : {});
      WORLDV(sh);
      sh.fragmentShader = defs(U) + (M ? '#define MIRROR\nuniform sampler2D natRT; uniform mat4 natTM; uniform float natOn;\n' : '') + `varying vec3 cW, cN; uniform sampler2D mudH, mudM; uniform vec4 mudR; uniform float uT, uRain, uWet;` + NOISE + LAMPS + `
        float gFar;
        vec2 cUV( vec2 p ) { return ( p - mudR.xy ) * mudR.z; }
        float cUp( vec2 p ) {
          return ( texture2D( mudH, p / 1.7 ).r - .5 ) * .034 * smoothstep( 70., 18., gFar ) + ( texture2D( mudH, mat2( .8, .6, -.6, .8 ) * p / 6.1 ).r - .5 ) * .075 + ( texture2D( mudH, mat2( .3, -.954, .954, .3 ) * p / 34. + .37 ).r - .5 ) * .2
            + ( texture2D( mudM, cUV( p ) ).r - .5 ) * .34 + ( texture2D( mudH, mat2( .6, .8, -.8, .6 ) * p / .83 ).r - .5 ) * .03 * smoothstep( 16., 4., gFar ); }
        // rings where drops land in standing water: each cell of a grid has one drop at a time and its ring stays in the cell
        vec2 cRing( vec2 p, float s, float k ) {
          vec2 i = floor( p / s ), f = p / s - i; float w = uT * ( 1.5 + cH( i + k ) ) + cH( i + k + 7. ) * 9., n = floor( w ), a = w - n;
          if ( cH( i + n * 1.7 + k ) > .25 + .7 * uRain ) return vec2( 0. );
          vec2 q = f - ( .34 + .32 * vec2( cH( i + n + k ), cH( i.yx + n * 3.1 + k ) ) ); float d = length( q ), e = ( d - a * .32 ) * 26.;
          return q / max( d, 1e-3 ) * sin( e * 1.7 ) * exp( - e * e * .35 ) * ( 1. - a ) * ( 1. - a ); }
        float gWat, gUp; vec3 gN; vec4 gM;
      ` + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 cP = cW.xz; gFar = length( vViewPosition ); gM = texture2D( mudM, cUV( cP ) );
          float e0 = .035 + gFar * .0012, cy = normalize( cN ).y; gUp = cUp( cP );
          vec2 g = vec2( cUp( cP + vec2( e0, 0. ) ), cUp( cP + vec2( 0., e0 ) ) ) - gUp; g /= e0;
          float broad = texture2D( mudH, cP / 71. + .13 ).r - .5, level = mix( -.17, -.05, uWet ) + gM.b * .085 + broad * .11 * uWet, fl = smoothstep( .955, .993, cy );
          float gap = level - gUp; gWat = smoothstep( -.003, .012, gap ) * fl * step( .02, uWet );
          float shore = smoothstep( -.06, 0., gap ) * fl;
          float churn = gM.g, tone = texture2D( mudH, cP / 11.3 ).r, bits = mix( .5, texture2D( mudH, cP / .53 ).r, smoothstep( 45., 10., gFar ) );
          vec3 soil = diffuseColor.rgb * ( .72 + .56 * tone ), wet = mix( soil * vec3( .36, .31, .27 ), vec3( .046, .031, .021 ) * ( .55 + .5 * tone + .5 * bits ), churn * .85 );
          soil = mix( soil, wet, uWet ); soil *= mix( 1., .62, shore * uWet ); soil *= .82 + .36 * smoothstep( .35, .75, bits ) * ( 1. - .4 * churn );
          diffuseColor.rgb = mix( soil, mix( vec3( .052, .038, .026 ), soil * .5, exp( - max( gap, 0. ) * 26. ) ), gWat );
          vec3 nG = normalize( cN - vec3( g.x, 0., g.y ) * mix( 1.15, .7, smoothstep( 20., 90., gFar ) ) );
          float rk = uRain * smoothstep( 34., 9., gFar ); vec2 rr = rk > 0. ? ( cRing( cP, .42, 1. ) + cRing( cP + 3.3, .31, 5. ) + cRing( cP.yx + 1.7, .57, 9. ) ) * .16 * rk : vec2( 0. );
          rr += ( vec2( cV( cP * 5. + uT * 1.3 ), cV( cP.yx * 5. - uT * 1.1 ) ) - .5 ) * .035 * uRain;
          gN = normalize( mix( nG, normalize( vec3( rr.x, 1., rr.y ) ), gWat ) );`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix( mix( .95, mix( .7, .46, gM.g ) + .3 * ( .5 - bits ), uWet ) - .14 * smoothstep( -.06, 0., level - gUp ) * uWet, .035 + .06 * smoothstep( 20., 120., gFar ), smoothstep( .5, 1., gWat ) );`)
        .replace('#include <normal_fragment_maps>', `normal = normalize( ( viewMatrix * vec4( gN, 0. ) ).xyz );`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec3 s = vec3( 0. ); for ( int i = 0; i < NS; i ++ ) { vec3 q = cLine( cW, i ) - cW; float d2 = dot( q, q ); s += uSA[ i ].w * max( 0., dot( gN, q ) / sqrt( d2 ) * .8 + .2 ) / ( 1.6 + d2 * .3 ); }
            totalEmissiveRadiance += diffuseColor.rgb * s * vec3( ${TUBE} ) * 1.5; }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          { vec3 vw = normalize( cW - cameraPosition ); float e = max( 0., - dot( vw, gN ) ), F = .02 + .98 * pow( 1. - e, 5. ), on = 0., damp = uWet * ( .1 + .22 * gM.g ) * ( 1. - gWat ) * smoothstep( .9, .99, cy );
            #ifdef MIRROR
              on = natOn * smoothstep( 1.1, .35, abs( cW.y ) );
              if ( on > 0. ) { vec4 q = natTM * vec4( cW, 1. ); vec2 uv = q.xy / q.w; vec3 r = vec3( 0. );
                if ( gWat > 0. ) { vec2 o = gN.xz * vec2( .5, 1. ) / ( 1. + gFar * .02 ), st = vec2( 0., .004 + .05 / ( 4. + gFar ) );
                  r = texture2D( natRT, clamp( uv + o, .002, .998 ) ).rgb * .4 + ( texture2D( natRT, clamp( uv + o + st, .002, .998 ) ).rgb + texture2D( natRT, clamp( uv + o - st, .002, .998 ) ).rgb ) * .3;
                  reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, r * F * 1.15, on * gWat ); }
                if ( damp > 0. ) { vec3 b = vec3( 0. ); vec2 o = ( gN.xz - cN.xz ) * .22; for ( int i = 0; i < 5; i ++ ) b += min( texture2D( natRT, clamp( uv + o + vec2( ( float( i ) - 2. ) * .006, ( float( i ) - 1. ) * .022 ), .002, .998 ) ).rgb, vec3( 3. ) ); reflectedLight.indirectSpecular += b * .2 * F * damp * on * 1.6; } }
            #endif
            reflectedLight.directSpecular *= mix( .15, 1., smoothstep( .6, 1., gWat ) );   // broken ground scatters what a sheet of water would throw back
            float own = ( gWat + damp * .22 ) * ( 1. - on );   // water the picture does not hold: lamps and corridors, worked out
            if ( own > .01 ) { vec3 r = reflect( vw, gN ), s = vec3( .006, .009, .014 );
              for ( int i = 0; i < NL; i ++ ) { vec3 q = uLP[ i ].xyz - cW; float t = max( 0., dot( q, r ) ), d = length( q - r * t ), w = uLC[ i ].w + t * .02; s += uLC[ i ].rgb * .55 * w * w / ( d * d + w * w * .35 ) * smoothstep( w * 9., 0., d ) * step( .1, t ); }
              for ( int i = 0; i < NS; i ++ ) { vec3 a = uSA[ i ].xyz, b = uSB[ i ].xyz - a, q = a - cW; float br = dot( b, r ), bb = dot( b, b ), k = clamp( ( br * dot( q, r ) - dot( q, b ) ) / max( bb - br * br, 1e-3 ), 0., 1. ); vec3 c = q + b * k; float t = max( 0., dot( c, r ) ), d = length( c - r * t ); s += vec3( ${TUBE} ) * uSA[ i ].w * .2 * smoothstep( 1.9, .5, d ) * step( .1, t ); }
              reflectedLight.indirectSpecular += s * F * own; } }`);
    });
  }

  // ------------------------------------------------------------------ sheeting
  // Vertices bring uv (metres along, metres round), tA and tB: the ends of the tube that lights them (tA.w its strength, tB.w how clear the sheet is, 0..1).
  function sheet(U, side) {
    const m = new T.MeshStandardMaterial({ color: '#8b979b', roughness: .3, metalness: 0, transparent: true, opacity: 1, side, depthWrite: true });
    return patched(m, 'crater-sheet' + side + JSON.stringify(U.n), sh => {
      Object.assign(sh.uniforms, U.u); WORLDV(sh);
      sh.vertexShader = 'attribute vec4 tA, tB; varying vec4 vA, vB; varying vec2 vS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vA = tA; vB = tB; vS = uv;');
      sh.fragmentShader = defs(U) + (side === T.FrontSide ? '#define OUTSIDE\n' : '') + 'varying vec3 cW, cN; varying vec4 vA, vB; varying vec2 vS; uniform vec4 uOA[ NO ], uOB[ NO ]; uniform float uT, uWet, uRain;' + NOISE + `
        float gRun, gFold;
        // how near the line from the tube to this spot passes to a capsule, and how far the capsule is from the sheet
        float cShade( vec3 L, vec3 P ) {
          float s = 1.; vec3 u = P - L; float a = dot( u, u );
          for ( int i = 0; i < NO; i ++ ) { vec3 A = uOA[ i ].xyz, v = uOB[ i ].xyz - A, w = L - A; float r = uOA[ i ].w; if ( abs( A.x - P.x ) + abs( A.z - P.z ) > 9. ) continue;
            float b = dot( u, v ), c = dot( v, v ), d = dot( u, w ), e = dot( v, w ), k = max( a * c - b * b, 1e-4 ), p = clamp( ( b * e - c * d ) / k, 0., 1. ), q = clamp( ( b * p + e ) / max( c, 1e-4 ), 0., 1. ); p = clamp( ( b * q - d ) / a, 0., 1. );
            float gap = length( w + u * p - v * q ), away = ( 1. - p ) * sqrt( a ), soft = .05 + away * .2; s *= mix( 1., smoothstep( r - soft, r + soft, gap ), .86 / ( 1. + away * .12 ) ); }
          return s; }` + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float fold = cV( vec2( vS.x * 3.1, vS.y * .8 ) ) * .55 + cV( vec2( vS.x * 9.3 + vS.y * 2., vS.y * 2.1 ) ) * .3 + cV( vS * 17. ) * .15; gFold = fold;
          // rain runs down it: thin winding tracks, and beads between them
          float x = vS.x * 11. + cV( vec2( vS.x * 4., vS.y * 1.7 ) ) * 2.2, c = floor( x ); gRun = smoothstep( .36, 0., abs( fract( x ) - .5 ) ) * step( .62, cH( vec2( c, 3. ) ) ) * smoothstep( .25, .8, cV( vec2( c * 7., vS.y * 1.4 + uT * ( .5 + cH( vec2( c, 1. ) ) ) ) ) ) * uWet;
          float e = max( 0., abs( dot( normalize( vViewPosition ), normalize( vNormal ) ) ) );
          diffuseColor.rgb *= .8 + .3 * fold; diffuseColor.a = ( mix( .96, .82, e ) * ( .88 + .24 * fold ) - gRun * .12 ) * ( 1. - vB.w );`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( .42, mix( .2, .07, gRun ), uWet );')
        .replace('#include <normal_fragment_maps>', `{ float s = .012; vec2 q = vec2( vS.x * 3.1, vS.y * .8 ), h = vec2( vS.x * 9.3 + vS.y * 2., vS.y * 2.1 );
            float a = cV( q + vec2( .15, 0. ) ) - cV( q - vec2( .15, 0. ) ) + .5 * ( cV( h + vec2( .2, 0. ) ) - cV( h - vec2( .2, 0. ) ) ), b = cV( q + vec2( 0., .15 ) ) - cV( q - vec2( 0., .15 ) );
            vec3 tx = normalize( cross( normalize( cN ), vec3( 0., 1., 0. ) ) + 1e-4 ), n = normalize( normalize( cN ) + tx * ( a * .32 + gRun * .3 ) + vec3( 0., b * .2, 0. ) ); normal = normalize( ( viewMatrix * vec4( n, 0. ) ).xyz ) * ( gl_FrontFacing ? 1. : -1. ); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec3 ab = vB.xyz - vA.xyz; float k = clamp( dot( cW - vA.xyz, ab ) / max( dot( ab, ab ), 1e-4 ), 0., 1. ); vec3 L = vA.xyz + ab * k; float d2 = dot( cW - L, cW - L );
            float lit = vA.w / ( .5 + d2 * .62 ) * ( .86 + .14 * cos( length( ab ) * k * 2.0944 ) );
            // the sheet lets on most of what meets it square on, and creases hold it back
            #ifdef OUTSIDE
              // from outside, what stands close behind the sheet darkens it, the softer the farther behind it stands
              lit *= mix( 1., cShade( cW + normalize( cW - cameraPosition ) * 2.4, cW ), .8 );
            #endif
            lit *= cShade( L, cW ) * ( .5 + .9 * fold ) * ( 1. + gRun * .3 );
            totalEmissiveRadiance += vec3( ${TUBE} ) * lit * .33; }`);
    });
  }

  // ------------------------------------------------------------------ everything hard: one material
  // Attribute pbr: roughness, metalness, glow (the vertex colour times this is given off).
  function site(U) {
    const m = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1 });
    return patched(m, 'crater-site', sh => {
      Object.assign(sh.uniforms, U.u); WORLDV(sh);
      sh.vertexShader = 'attribute vec3 pbr; varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = pbr;');
      sh.fragmentShader = 'varying vec3 cW, cN, vP; uniform float uWet, uT;' + NOISE + 'float gR;' + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 nw = normalize( cN ); float up = smoothstep( .3, .95, nw.y ), side = 1. - abs( nw.y ), a = cW.x * abs( nw.z ) + cW.z * abs( nw.x );
          float grime = cV( cW.xz * 1.7 + cW.y * 2.3 ) * .5 + cV( cW.xz * 7.1 + cW.y * 5. ) * .3 + cV( vec2( a * 9., cW.y * .7 ) ) * .2, gl = step( .05, vP.z );
          gR = smoothstep( .52, .75, cV( vec2( a * 14., cW.y * .9 + uT * .2 ) ) ) * side * uWet;
          diffuseColor.rgb *= mix( .7 + .5 * grime, 1., gl ); diffuseColor.rgb *= mix( 1., mix( .6, 1., vP.y ), uWet * ( 1. - gl ) * ( .5 + .5 * up ) );`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( mix( vP.x + ( grime - .5 ) * .2, mix( vP.x * .62, .1, max( up * .75, gR * .6 ) ), uWet ), .05, 1. );')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vP.y;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vP.z;');
    });
  }

  // ------------------------------------------------------------------ stones: broken faces and grit, wet on top, muddy where they sit
  function rock(U) {
    const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    return patched(m, 'crater-rock', sh => {
      Object.assign(sh.uniforms, U.u);
      sh.vertexShader = 'varying vec3 cW, cO;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        mat4 mI = modelMatrix;
        #ifdef USE_INSTANCING
          mI = modelMatrix * instanceMatrix;
        #endif
        cW = ( mI * vec4( transformed, 1. ) ).xyz; cO = position;`);
      sh.fragmentShader = 'varying vec3 cW, cO; uniform float uWet, uT;' + NOISE + `
        float cR( vec3 p ) { return cV( p.xy + p.z * .31 ) + cV( p.yz + 7.3 - p.x * .27 ) + cV( p.zx + 3.1 + p.y * .23 ); }
        vec3 cG( vec3 p, float f, float e ) { p *= f; float a = cR( p ); return vec3( cR( p + vec3( e, 0., 0. ) ) - a, cR( p + vec3( 0., e, 0. ) ) - a, cR( p + vec3( 0., 0., e ) ) - a ) / e; }
        ` + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float vd = length( vViewPosition ), far1 = smoothstep( 40., 12., vd ), far2 = smoothstep( 12., 3., vd ), g1 = cR( cW * 9. ) / 3., g2 = cR( cW * 2.3 ) / 3., g3 = cR( cW * 47. ) / 3.;
          float bed = cV( vec2( cW.y * 21. + g2 * 6., g1 * 2. ) ), crack = smoothstep( .07, .0, abs( g2 - .5 ) ) * .6 + smoothstep( .05, .0, abs( g1 - .47 ) ) * .4;
          diffuseColor.rgb *= ( .5 + .5 * g2 + .5 * ( g1 - .5 ) + .5 * ( g3 - .5 ) * far2 + .24 * ( bed - .5 ) ) * ( 1. - .55 * crack * far1 );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .062, .043, .03 ), smoothstep( .15, -.45, cO.y + ( g1 - .5 ) * .8 ) * .85 );`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( .95, .8 - .3 * smoothstep( .4, .62, g2 ) * smoothstep( .1, .7, cO.y ) - .12 * g3, uWet );')
        .replace('#include <normal_fragment_maps>', 'normal = normalize( normal - ( viewMatrix * vec4( cG( cW, 2.6, .2 ) * .28 + cG( cW, 9., .2 ) * .22 + ( cG( cW, 31., .3 ) * .2 + cG( cW, 83., .3 ) * .16 * far2 ) * far1, 0. ) ).xyz );');
    });
  }

  // ------------------------------------------------------------------ chain-link: drawn by coverage, so it needs no sorting
  function mesh(U) {
    const n = 128, c = K.cv(n, n, g => { g.clearRect(0, 0, n, n); g.lineWidth = 7; g.lineCap = 'butt'; for (const [w, s] of [[9, '#4c5254'], [5, '#c9d0d2']]) { g.lineWidth = w; g.strokeStyle = s; for (const d of [-n, 0, n]) { g.beginPath(); g.moveTo(d - 8, -8); g.lineTo(d + n + 8, n + 8); g.stroke(); g.beginPath(); g.moveTo(d + n + 8, -8); g.lineTo(d - 8, n + 8); g.stroke(); } } });
    const m = new T.MeshStandardMaterial({ map: K.tex(c), roughness: .34, metalness: .6, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, alphaToCoverage: true });
    m.userData.keep = true; m.userData.nycFx = 1; m.userData.nycWet = 1; return m;
  }

  // Razor wire: loops of a coil seen from the side, tooth by tooth, drawn as the mesh is.
  function razor() {
    const n = 128, c = K.cv(n * 2, n, g => { g.clearRect(0, 0, n * 2, n); for (const [w, s] of [[6, '#474d4f'], [3.2, '#cfd6d8']]) { g.lineWidth = w; g.strokeStyle = s; for (let i = -2; i < 7; i++) { g.beginPath(); g.ellipse(i * n * .4 + 10, n / 2, n * .3, n * .455, .22, 0, 7); g.stroke(); } } g.fillStyle = '#d5dcde'; for (let i = -2; i < 7; i++) for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2, q = .22, x = Math.cos(a) * n * .3, y = Math.sin(a) * n * .455; g.save(); g.translate(i * n * .4 + 10 + x * Math.cos(q) - y * Math.sin(q), n / 2 + x * Math.sin(q) + y * Math.cos(q)); g.rotate(a + 1.2); g.fillRect(-5, -1.5, 10, 3); g.restore(); } });
    const t = K.tex(c); t.repeat.set(.5, 1); const m = mesh(); m.map = t; return m;
  }

  // ------------------------------------------------------------------ the air
  const rnd = (n, k, s) => { const a = new Float32Array(n * k); for (let i = 0; i < a.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; a[i] = (s >>> 8) / 16777216; } return a; };
  const TOP = 'uniform sampler2D uTop; uniform vec4 uTopR; float cTop( vec2 p ) { return texture2D( uTop, ( p - uTopR.xy ) * uTopR.z ).r; }\n';
  const HEAD = '#include <common>\n#include <logdepthbuf_pars_vertex>\n', TAIL = '\n#include <logdepthbuf_vertex>\n';
  const fragment = body => `#include <common>\n#include <logdepthbuf_pars_fragment>\n${body}`;
  const OUT = `\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n`;
  const air = (U, o) => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, ...o, uniforms: { ...U.u, ...(o.uniforms || {}) } }); m.userData.nycFx = 1; m.userData.keep = true; return m; };
  function quads(n, seed) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('seed', new T.InstancedBufferAttribute(rnd(n, 4, seed), 4)); g.instanceCount = n; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9); return g;
  }
  function weather(S, U, o) {
    const lite = LITE(), put = (g, m, name, order) => { const q = new T.Mesh(g, m); q.name = name; q.frustumCulled = false; q.renderOrder = order; q.castShadow = q.receiveShadow = false; Object.assign(q.userData, { keep: true, noContact: true, dry: true }); S.add(q); return q; };
    const AMB = 'vec3( .045, .054, .07 )';
    // A streak is what a drop draws while a shutter is open. Two boxes of them go with the camera: a close one and a deep one.
    const streaks = (n, range, w, len, k, seed) => put(quads(Math.round(n * o.rain * (lite ? .4 : 1)), seed), air(U, {
      uniforms: { range: { value: range } },
      vertexShader: defs(U) + HEAD + TOP + 'uniform float uT, range; uniform vec3 uWind; attribute vec4 seed; varying vec2 vQ; varying vec3 vC;' + LAMPS + `
        void main() {
          vec3 fwd = - vec3( viewMatrix[ 0 ][ 2 ], viewMatrix[ 1 ][ 2 ], viewMatrix[ 2 ][ 2 ] ), c = cameraPosition + fwd * range * .44;
          vec3 vel = uWind * ( .8 + .4 * seed.w ) + vec3( seed.w - .5, 0., seed.y - .5 ) * .7, p = mod( seed.xyz * range + vel * uT - c + .5 * range, range ) - .5 * range + c;
          vec3 e = abs( p - c ) / ( .5 * range ), ax = normalize( vel ), tc = cameraPosition - p; float d = length( tc );
          vec3 side = normalize( cross( ax, tc ) ); float w = ${w} * ( .6 + .8 * seed.w ), px = d * .00062, L = ${len} * ( .6 + .8 * seed.x );
          vec3 q = p + ax * ( position.y - .5 ) * L + side * position.x * max( w, px ); vQ = position.xy;
          float a = smoothstep( 1., .75, max( e.x, max( e.y, e.z ) ) ) * min( 1., w / px ) * smoothstep( .7, 2.4, d ) * step( cTop( p.xz ), p.y );
          vec3 s = cAir( p, - tc / d ); for ( int i = 0; i < NS; i ++ ) { vec3 z = cLine( p, i ) - p; s += vec3( ${TUBE} ) * uSA[ i ].w * .05 / ( 1. + dot( z, z ) * .25 ); }
          vC = ( ${AMB} + s * .16 ) * a * ${k};
          gl_Position = projectionMatrix * viewMatrix * vec4( q, 1. );${TAIL}
        }`,
      fragmentShader: fragment(`varying vec2 vQ; varying vec3 vC; void main() {
        #include <logdepthbuf_fragment>
        float a = ( 1. - vQ.x * vQ.x ) * smoothstep( 0., .3, vQ.y ) * smoothstep( 1., .55, vQ.y ); if ( vC.g * a < .0008 ) discard; gl_FragColor = vec4( vC * a, 1. );${OUT} }`),
    }), 'Rain', 900);
    if (o.rain > 0) {
      streaks(7000, 24, '.0032', '.42', '1.15', 9781); streaks(26000, 78, '.0045', '.62', '1.5', 4177);
      // Splashes: a crown of droplets where a drop lands, on the ground or on whatever roof is over it.
      put(quads(Math.round(6500 * o.rain * (lite ? .4 : 1)), 6121), air(U, {
        vertexShader: defs(U) + HEAD + TOP + 'uniform float uT; attribute vec4 seed; varying vec2 vQ; varying float vL, vR; varying vec3 vC;' + LAMPS + `
          void main() {
            float R = 34., t = uT * ( 2.6 + 1.6 * seed.w ) + seed.y * 17., n = floor( t ); vL = t - n; vR = seed.w * 31. + n;
            vec3 fwd = - vec3( viewMatrix[ 0 ][ 2 ], 0., viewMatrix[ 2 ][ 2 ] ); vec2 c = cameraPosition.xz + fwd.xz / max( length( fwd.xz ), 1e-3 ) * R * .46;
            vec2 q = fract( seed.xz + n * vec2( .618, .381 ) ) * R; q = mod( q - c + .5 * R, R ) - .5 * R + c;
            float y = cTop( q ), e = .3, flat1 = step( abs( cTop( q + vec2( e, 0. ) ) - y ) + abs( cTop( q + vec2( 0., e ) ) - y ), .5 );
            vec3 p = vec3( q.x, y + .005, q.y ), tc = cameraPosition - p; float d = length( tc ), s = ( .035 + .06 * seed.z ) * ( .6 + vL );
            vec3 side = normalize( cross( vec3( 0., 1., 0. ), tc ) ); vQ = position.xy; vec2 g = abs( q - c ) / ( .5 * R );
            float a = flat1 * smoothstep( 1., .7, max( g.x, g.y ) ) * smoothstep( .5, 1.6, d ) * ( 1. - vL ) * smoothstep( .012, .05, s / d * 22. * .05 + .012 );
            vC = ( ${AMB} * 1.4 + cAir( p, - tc / d ) * .2 ) * a;
            gl_Position = projectionMatrix * viewMatrix * vec4( p + side * position.x * s * 1.3 + vec3( 0., position.y * s * 1.7, 0. ), 1. );${TAIL}
          }`,
        fragmentShader: fragment(NOISE + `varying vec2 vQ; varying float vL, vR; varying vec3 vC; void main() {
          #include <logdepthbuf_fragment>
          float a = 0.; for ( int i = 0; i < 5; i ++ ) { float k = float( i ), x = ( k / 2. - 1. ) * .8 + ( cH( vec2( vR, k ) ) - .5 ) * .3, u = min( 1., vL * 1.15 ); vec2 q = vec2( x * ( .25 + .75 * u ), ( .55 + .45 * cH( vec2( k, vR ) ) ) * 3.6 * u * ( 1. - u ) );
            a += smoothstep( .075, .02, length( ( vQ - q ) * vec2( .8, 1. ) ) ); }
          a += smoothstep( .16, 0., vQ.y ) * smoothstep( 1., .3, abs( vQ.x ) ) * .5 * ( 1. - vL ); if ( a < .01 ) discard; gl_FragColor = vec4( vC * a, 1. );${OUT} }`),
      }), 'Splashes', 901);
      // Water let go along the eaves: [x, y, z] of each spot it drips from.
      if (o.drips.length) {
        const n = Math.min(o.drips.length, lite ? 700 : 2600), g = quads(n, 311), at = new Float32Array(n * 3); for (let i = 0; i < n; i++) at.set(o.drips[Math.floor(i * o.drips.length / n)], i * 3); g.setAttribute('from', new T.InstancedBufferAttribute(at, 3));
        put(g, air(U, {
          vertexShader: defs(U) + HEAD + 'uniform float uT; uniform sampler2D uTop; attribute vec4 seed; attribute vec3 from; varying vec2 vQ; varying vec3 vC;' + LAMPS + `
            void main() {
              float t = fract( uT * ( .8 + .5 * seed.w ) + seed.x ) * 1.1, f = 4.9 * t * t; vec3 p = from - vec3( 0., f, 0. ) + vec3( seed.y - .5, 0., seed.z - .5 ) * .06, tc = cameraPosition - p; float d = length( tc ), w = .0045, px = d * .0007, L = .05 + t * .32;
              vec3 side = normalize( cross( vec3( 0., 1., 0. ), tc ) ); vQ = position.xy; vec3 s = cAir( p, - tc / d ); for ( int i = 0; i < NS; i ++ ) { vec3 z = cLine( p, i ) - p; s += vec3( ${TUBE} ) * uSA[ i ].w * .3 / ( 1. + dot( z, z ) * .3 ); }
              vC = ( ${AMB} + s * .3 ) * min( 1., w / px ) * smoothstep( 70., 25., d );
              gl_Position = projectionMatrix * viewMatrix * vec4( p + vec3( 0., position.y * L, 0. ) + side * position.x * max( w, px ), 1. );${TAIL}
            }`,
          fragmentShader: fragment(`varying vec2 vQ; varying vec3 vC; void main() {
            #include <logdepthbuf_fragment>
            gl_FragColor = vec4( vC * ( 1. - vQ.x * vQ.x ) * smoothstep( 1., .4, vQ.y ), 1. );${OUT} }`),
        }), 'Drips', 902);
      }
    }
    // The beams. A cone from each lamp; what a line of sight gathers in it is judged by how near it passes to the axis.
    const cone = new T.CylinderGeometry(1, 1, 1, 28, 1); cone.translate(0, .5, 0);
    const wetAir = .25 + .75 * Math.min(1.3, o.rain);
    for (const l of o.lamps) {
      const len = Math.min(l.r * .62, l.reach || 30), tan = Math.tan(Math.acos(l.cos)) * .92, r0 = l.size || .5, d = new T.Vector3(...l.d), c = C(l.col), g = cone.clone(), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const y = P.getY(i) * len, r = r0 + y * tan; P.setXYZ(i, P.getX(i) * r, y, P.getZ(i) * r); }
      const m = air(U, { side: T.FrontSide, uniforms: { p0: { value: new T.Vector3(...l.p) }, d0: { value: d }, col: { value: new T.Vector3(c.r, c.g, c.b).multiplyScalar(l.k * wetAir * .055) }, dim: { value: new T.Vector3(len, tan, r0) } },
        vertexShader: HEAD + 'varying vec3 vW; void main() { vW = ( modelMatrix * vec4( position, 1. ) ).xyz; gl_Position = projectionMatrix * viewMatrix * vec4( vW, 1. );' + TAIL + '}',
        fragmentShader: fragment(NOISE + `uniform vec3 p0, d0, col, dim; uniform float uT, uRain; uniform vec3 uWind; varying vec3 vW; void main() {
          #include <logdepthbuf_fragment>
          vec3 v = normalize( vW - cameraPosition ), w = cameraPosition - p0; float b = dot( v, d0 ), den = max( 1. - b * b, .004 ), t = ( b * dot( w, d0 ) - dot( w, v ) ) / den, s = clamp( ( dot( w, d0 ) - b * dot( w, v ) ) / den, 0., dim.x );
          t = max( .3, dot( p0 + d0 * s - cameraPosition, v ) ); vec3 q = cameraPosition + v * t; float r = dim.z + s * dim.y, h = length( q - p0 - d0 * s ) / r, k = 1. - h * h; if ( k <= 0. ) discard;
          float a = k * sqrt( k ) * r / ( r * r * 1.4 + .8 ) * 2.6 * smoothstep( dim.x, dim.x * .35, s ) * ( .35 + 1.5 * pow( max( 0., .5 - .5 * b ), 3. ) ) * min( 2.2, 1. / sqrt( den ) );
          float x = dot( q, normalize( cross( v, vec3( 0., 1., 0. ) ) + 1e-4 ) ), sh = cV( vec2( x * 1.1 + q.y * .22, q.y * .16 + uT * 1.4 ) ) * .6 + cV( vec2( x * 5. + q.y * .9, q.y * .5 + uT * 5. ) ) * .4;
          a *= mix( 1., .55 + .9 * sh, min( 1., uRain ) ) * smoothstep( .4, 5., t );
          if ( dot( w, d0 ) > dim.x ) a *= smoothstep( .985, .9, - b );   // from beyond its end, straight up the beam: its end face would shine before whatever hides the lamp, with a hole in it
          gl_FragColor = vec4( col * a, 1. );${OUT} }`) });
      const q = put(g, m, 'Beam', 910); q.position.set(...l.p); q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d);
      // From inside, the near wall is behind the eye: the far one is drawn instead.
      const inv = new T.Vector3(); q.onBeforeRender = (r, s, cam) => { inv.setFromMatrixPosition(cam.matrixWorld).sub(q.position); const a = inv.dot(d), out = a < -.2 || a > len || inv.addScaledVector(d, -a).length() > r0 + a * tan + .6; m.side = out ? T.FrontSide : T.BackSide; };
    }
    // Halos: the lamp's own light scattered in the wet air round it.
    if (o.lamps.length) {
      const n = o.lamps.length, g = quads(n, 5), at = new Float32Array(n * 4), cl = new Float32Array(n * 4), dr = new Float32Array(n * 3);
      o.lamps.forEach((l, i) => { const c = C(l.col); at.set([...l.p, l.halo || 5], i * 4); cl.set([c.r * l.k, c.g * l.k, c.b * l.k, 1], i * 4); dr.set(l.d, i * 3); });
      g.setAttribute('at', new T.InstancedBufferAttribute(at, 4)); g.setAttribute('cl', new T.InstancedBufferAttribute(cl, 4)); g.setAttribute('dr', new T.InstancedBufferAttribute(dr, 3));
      put(g, air(U, {
        vertexShader: HEAD + `attribute vec4 at, cl; attribute vec3 dr; varying vec2 vQ; varying vec3 vC; void main() { vec3 tc = cameraPosition - at.xyz; float d = length( tc ); tc /= d; vec3 s = normalize( cross( vec3( 0., 1., 0. ), tc ) ), u = cross( tc, s ); vQ = vec2( position.x, position.y * 2. - 1. );
          float f = pow( max( 0., dot( tc, dr ) * .5 + .5 ), 2.5 ); vC = cl.rgb * ( .03 + .16 * f ) * ${wetAir.toFixed(2)} * smoothstep( 1., 6., d );
          gl_Position = projectionMatrix * viewMatrix * vec4( at.xyz + tc * min( 1.2, d * .3 ) + ( s * vQ.x + u * vQ.y ) * at.w, 1. );${TAIL} }`,
        fragmentShader: fragment(`varying vec2 vQ; varying vec3 vC; void main() {
          #include <logdepthbuf_fragment>
          float r = length( vQ ), a = max( 0., 1. - r ); a = a * a * ( .12 + .05 / ( r * r + .03 ) ); if ( a < .001 ) discard; gl_FragColor = vec4( vC * a, 1. );${OUT} }`),
      }), 'Halos', 911);
    }
  }
  Object.assign(CRATER, { rock, uniforms, mud, sheet, site, mesh, razor, weather, TUBE });
})();
