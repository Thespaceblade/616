// 616 | The plan of Xandar's capital: where there is land and where water, which way the streets run, and the one great surface both are painted on.
// The sources and what is judged stand in scenes/xandar.js. Metres, +y up. 0 is where the arms of the star meet; the great canal runs along z through x = 0.
//   XANDAR_PLAN.land(x, z)     metres to the nearest shore: more than 0 on land, less in the water
//   XANDAR_PLAN.cell(x, z)     the block a point lies in: { x, z (its middle), ry (its streets), id }        XANDAR_PLAN.cells(f)   f(block) for every block of the city
//   XANDAR_PLAN.kind(x, z)     'park' | 'old' | 'villas' | 'blocks' | 'towers'          XANDAR_PLAN.HILL    { x, z, r, top } the rock under the headquarters
//   XANDAR_PLAN.surface(S, { lite })   -> the mesh: ground, streets, gardens, beaches and the shallow sea, in one draw
window.XANDAR_PLAN = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, min, max, abs, hypot, floor, atan2, round } = Math, TAU = PI * 2, clamp = (v, a, b) => max(a, min(b, v)), sm = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  // the star: [turn from +z in degrees, length, half its width at the root]. The first is the long double arm the canal splits
  const ARMS = [[0, 9200, 1000], [36, 3900, 520], [-36, 3900, 520], [82, 5900, 640], [-82, 5900, 640]].map(([a, L, w]) => ({ a: a * PI / 180, L, w, c: cos(a * PI / 180), s: sin(a * PI / 180) }));
  const FAN = { r: 5600, from: 84 * PI / 180 }, CANAL = 150, CU = 132, CV = 96, HILL = { x: -560, z: -330, r: 430, top: 92 }, BOX = [-6400, -6400, 12800, 16400];
  const hash = (i, j, s = 0) => { let n = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s = 0) => { const i = floor(x), j = floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const armAt = (q, x, z) => { const u = x * q.s + z * q.c, v = x * q.c - z * q.s, half = q.w * (1 - .86 * clamp(u / q.L, 0, 1)); return [min(half - abs(v), u + 300, q.L - u), u, v]; };
  function land(x, z) {
    let d = -1e9; for (const q of ARMS) d = max(d, armAt(q, x, z)[0]);
    const r = hypot(x, z), a = abs(atan2(x, z)); if (a > FAN.from - .1 || r < 900) {
      let f = min(FAN.r - r, r < 900 ? 900 - r : (a - FAN.from) * r + 60);   // the open fan, cut by ring canals and lagoons, more of them the further out
      for (const [q, w] of [[1720, 70], [2900, 110], [4100, 170]]) f = min(f, abs(r - q + 60 * sin(a * 5 + q)) - w);
      const l = noise(x / 760 + 4, z / 760 + 9, 3) * .65 + noise(x / 270, z / 270, 5) * .35; f = min(f, (.60 - .14 * sm(900, 5000, r) - l) * 900); d = max(d, f);
    }
    // sandy bays along the outer shores, then the canal, straight between its quays
    d += (noise(x / 190, z / 190, 8) - .5) * 46 * sm(30, 120, abs(abs(x) - CANAL)); d = min(d, abs(x) - CANAL); const h = HILL.r * 1.05 - hypot(x - HILL.x, z - HILL.z); return max(d, h);
  }
  // Streets: along and across each arm, in rings and rays in the fan
  function frame(x, z) { let best = 0, k = -1; for (let i = 0; i < ARMS.length; i++) { const d = armAt(ARMS[i], x, z)[0]; if (d > best) { best = d; k = i; } } return k; }
  function cell(x, z) {
    const k = frame(x, z); if (k >= 0) { const q = ARMS[k], [, u, v] = armAt(q, x, z), i = floor(u / CU), j = floor(v / CV), U = (i + .5) * CU, W = (j + .5) * CV; return { x: U * q.s + W * q.c, z: U * q.c - W * q.s, ry: q.a, id: [k, i, j] }; }
    const r = hypot(x, z), i = floor(r / CU), rr = (i + .5) * CU, n = max(8, round(TAU * rr / CV)), a = atan2(x, z), j = floor((a / TAU + .5) * n), A = ((j + .5) / n - .5) * TAU; return { x: sin(A) * rr, z: cos(A) * rr, ry: A, id: [9, i, j] };
  }
  function cells(f) {
    ARMS.forEach((q, k) => { for (let i = -3; i * CU < q.L; i++) for (let j = -Math.ceil(q.w / CV); j <= q.w / CV; j++) { const U = (i + .5) * CU, W = (j + .5) * CV, x = U * q.s + W * q.c, z = U * q.c - W * q.s; if (frame(x, z) === k) f({ x, z, ry: q.a, id: [k, i, j] }); } });
    for (let i = 0; i * CU < FAN.r; i++) { const rr = (i + .5) * CU, n = max(8, round(TAU * rr / CV)); for (let j = 0; j < n; j++) { const A = ((j + .5) / n - .5) * TAU, x = sin(A) * rr, z = cos(A) * rr; if (frame(x, z) < 0) f({ x, z, ry: A, id: [9, i, j] }); } }
  }
  const kind = (x, z) => { const h = hypot(x - HILL.x, z - HILL.z), n = noise(x / 420 + 7, z / 420 + 2, 11), m = noise(x / 900, z / 900, 12); if (h < HILL.r + 170 && h > HILL.r - 40) return n < .45 ? 'park' : 'old'; return n < .31 ? 'park' : m > .62 && n > .5 ? 'towers' : n < .55 ? 'villas' : m < .33 ? 'old' : 'blocks'; };
  const KINDS = ['park', 'old', 'villas', 'blocks', 'towers'];

  function surface(S, { lite = false } = {}) {
    const N = lite ? 512 : 1024, d = new Uint16Array(N * N * 4), H = T.DataUtils.toHalfFloat, [x0, z0, w, h] = BOX;
    for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) { const x = x0 + (i + .5) / N * w, z = z0 + (j + .5) / N * h, l = land(x, z); d[o] = H(clamp(l, -2000, 2000)); d[o + 1] = H(KINDS.indexOf(kind(x, z)) / 4); d[o + 2] = H(frame(x, z)); d[o + 3] = H(1); }
    const map = new T.DataTexture(d, N, N, T.RGBAFormat, T.HalfFloatType); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true; const near = new T.DataTexture(d, N, N, T.RGBAFormat, T.HalfFloatType); near.needsUpdate = true;
    const { NOISE, noise: tex } = COSMOS.kit, U = { ...tex(), pl: { value: map }, pn: { value: near }, bx: { value: new T.Vector4(...BOX) }, arm: { value: ARMS.map(q => new T.Vector4(q.s, q.c, q.L, q.w)) }, time: { value: 0 } }, m = K.mat({ color: '#ffffff', roughness: .9, metalness: 0 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec3 gP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n gP = ( modelMatrix * vec4( transformed, 1. ) ).xyz;');
      sh.fragmentShader = NOISE + `varying vec3 gP; uniform sampler2D pl, pn; uniform vec4 bx; uniform vec4 arm[ 5 ]; uniform float time; float gR; vec3 gN;
        float h2( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }\n` + sh.fragmentShader.replace('#include <map_fragment>', `
        { vec2 p = gP.xz, uv = ( p - bx.xy ) / bx.zw; bool off = uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.; float l = off ? -900. : texture2D( pl, uv ).r; float dist = length( vViewPosition ), px = dist * .0011; vec4 q = n4( vec3( p / 620., .3 ) ), r = n4( vec3( p / 130., 1.7 ) ), s = n4( vec3( p / 27., 3.1 ) ), t = n4( vec3( p / 5.3, 5.1 ) );
          l += ( s.r - .5 ) * 9. * smoothstep( 1., 0., abs( abs( p.x ) - 150. ) < 24. ? 1. : 0. );
          vec3 c; gN = vec3( 0. );
          if ( l < 0. ) {   // the sea: pale over sand, green over weed, violet where the bed is dark, deep blue far out
            float deep = smoothstep( 0., 260., - l + 120. * ( q.r - .5 ) ), far = smoothstep( 150., 900., - l ); vec3 a = mix( vec3( .11, .33, .30 ), vec3( .018, .145, .175 ), deep ); a = mix( a, vec3( .16, .13, .22 ), smoothstep( .50, .66, q.g * .6 + r.g * .4 ) * .55 * ( 1. - .5 * far ) ); a = mix( a, vec3( .05, .30, .20 ), smoothstep( .52, .68, q.b * .6 + r.b * .4 ) * .5 * ( 1. - far ) ); c = mix( a, vec3( .018, .10, .17 ), far );
            if ( abs( p.x ) < 152. ) c = mix( vec3( .015, .105, .125 ), vec3( .028, .165, .165 ), r.r ); else c = mix( c, vec3( .55, .62, .58 ), smoothstep( -7., -1., l ) * ( .35 + .5 * s.b ) );
            float k = 1. - smoothstep( 40., 900., dist ); vec4 w = n4( vec3( p / 21. + time * .03, time * .05 ) ), w2 = n4( vec3( p / 6. - time * .05, time * .09 ) ); gN = ( vec3( w.r - .5, 0., w.g - .5 ) * .20 + vec3( w2.r - .5, 0., w2.b - .5 ) * .22 * k ); gR = mix( .10, .34, smoothstep( 200., 6000., dist ) );
          } else {
            float kd = texture2D( pn, uv ).g * 4., fr = texture2D( pn, uv ).b; vec2 g; vec2 id; float U0, V0;   // the block and its streets, as XANDAR_PLAN.cell has them
            if ( fr > -.5 ) { vec4 a = arm[ int( fr + .5 ) ]; g = vec2( dot( p, a.xy ), p.x * a.y - p.y * a.x ) / vec2( ${CU}., ${CV}. ); id = floor( g ); g = fract( g ); } else { float rr = length( p ) / ${CU}., i = floor( rr ), n = max( 8., floor( 6.2831853 * ( i + .5 ) * ${CU}. / ${CV}. + .5 ) ), A = ( atan( p.x, p.y ) / 6.2831853 + .5 ) * n; g = vec2( rr - i, fract( A ) ); id = vec2( i + 100., floor( A ) ); }
            vec2 e = min( g, 1. - g ) * vec2( ${CU}., ${CV}. ); float road = 1. - smoothstep( 4.2 - px, 4.8 + px, min( e.x, e.y ) ), walk = 1. - smoothstep( 7. - px, 7.6 + px, min( e.x, e.y ) ), H = h2( id );
            vec3 lawn = mix( vec3( .050, .085, .022 ), vec3( .105, .135, .045 ), r.g ) * ( .75 + .5 * s.r ); lawn = mix( lawn, mix( vec3( .20, .07, .09 ), vec3( .24, .19, .05 ), step( .5, H ) ), smoothstep( .62, .72, r.b ) * .35 );
            vec3 pave = mix( vec3( .19, .175, .15 ), vec3( .28, .26, .225 ), H ) * ( .82 + .3 * t.r ); vec3 yard = mix( lawn, pave, kd < .5 ? 0. : kd < 1.5 ? .75 : kd < 2.5 ? .25 : .62 ); yard = mix( yard, mix( pave, lawn, .5 ) * .8, step( .5, kd ) * smoothstep( .48, .60, s.g ) * .6 );
            c = mix( yard, vec3( .27, .25, .215 ) * ( .85 + .25 * t.g ), walk * step( .5, kd ) ); c = mix( c, vec3( .085, .088, .092 ) * ( .85 + .3 * t.b ), road * step( .5, kd ) ); if ( kd < .5 ) { float path = abs( fract( r.r * 5. ) - .5 ); c = mix( c, vec3( .17, .155, .10 ), smoothstep( .05, .02, path ) * smoothstep( 1800., 500., dist ) ); float pond = smoothstep( .60, .625, q.a * .75 + r.a * .25 ) * smoothstep( .42, .5, q.g ); c = mix( c, vec3( .06, .30, .27 ), pond ); }
            float sand = abs( p.x ) < 260. && l < 110. && abs( abs( p.x ) - 150. ) < 26. ? 0. : smoothstep( 34. + 26. * r.r, 12., l ); c = mix( c, vec3( .42, .345, .235 ) * ( .85 + .3 * s.r ), sand ); if ( abs( p.x ) < 172. ) c = vec3( .30, .28, .245 ) * ( .85 + .25 * t.r ) * ( .9 + .2 * step( .5, fract( p.y / 6. ) ) ); gR = .92;
          }
          diffuseColor.rgb = c; }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize( normal + ( viewMatrix * vec4( gN, 0. ) ).xyz );');
    };
    m.customProgramCacheKey = () => 'xandar ground'; const g = new T.CircleGeometry(26000, 96).rotateX(-PI / 2), o = new T.Mesh(g, m); o.name = 'City and sea'; o.receiveShadow = true; o.userData.keep = true; o.frustumCulled = false; S.add(o); S.up(t => { U.time.value = t; }); return o;
  }
  return { ARMS, FAN, CANAL, CU, CV, HILL, land, frame, cell, cells, kind, noise, hash, surface };
})();
