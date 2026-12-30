// 616 | Asgard's world, for scenes/asgard.js: the cosmic sky, the land with its mountains, the sea, the water that pours off the edge, mist
// and shafts of light. A flat world in space: a horseshoe of mountains round a bay, the city at its head, open sea in front, and an edge.
// Metres. The bridge starts at the origin and runs along +z; the city stands behind it, round CITY. y = 0 is the sea.
// All movement is a function of the scene's clock.
window.ASGARD_WORLD = (() => {
  'use strict';
  const T = THREE, { rng } = K, { PI, sin, cos, hypot, atan2, abs, min, max, floor, sqrt, exp } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = (v, a, b) => max(a, min(b, v)), ss = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k;
  const lite = () => !!(window.LOOK && LOOK.state.tier === 'lite');
  const CITY = [0, -650], RIM = 2036, SUN = V(-.62, .30, .5).normalize(), glsl = v => `vec3(${v.toArray().map(n => n.toFixed(5)).join()})`;

  // ------------------------------------------------------------------ the lie of the land
  const PERM = (() => { const R = rng(1177), p = new Uint8Array(512); for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { const j = R() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 256; i++) p[i + 256] = p[i]; return p; })();
  const VAL = (() => { const R = rng(90), a = new Float32Array(256); for (let i = 0; i < 256; i++) a[i] = R(); return a; })();
  const N3 = [0, 0, 0];   // noise and its slope, written here: height, d/dx, d/dz
  function nd(x, z) {
    const i = floor(x), j = floor(z), u = x - i, v = z - j, a = i & 255, b = j & 255, A = VAL[PERM[a + PERM[b]]], B = VAL[PERM[(a + 1 & 255) + PERM[b]]], C = VAL[PERM[a + PERM[b + 1 & 255]]], D = VAL[PERM[(a + 1 & 255) + PERM[b + 1 & 255]]];
    const U = u * u * u * (u * (u * 6 - 15) + 10), W = v * v * v * (v * (v * 6 - 15) + 10), dU = 30 * u * u * (u * (u - 2) + 1), dW = 30 * v * v * (v * (v - 2) + 1), k1 = B - A, k2 = C - A, k3 = A - B - C + D;
    N3[0] = A + k1 * U + k2 * W + k3 * U * W; N3[1] = dU * (k1 + k3 * W); N3[2] = dW * (k2 + k3 * U); return N3[0];
  }
  const noise = (x, z) => nd(x, z);
  // Sharp crests, and slopes that smooth out what is laid on them: the look of rock that water has worked on.
  function ridge(x, z, oct = 8) {
    let s = 0, a = .5, dx = 0, dz = 0, k = 0, w = 1;
    for (let o = 0; o < oct; o++) { const n = nd(x, z), e = 1 - abs(n * 2 - 1), g = n > .5 ? -2 : 2; dx += N3[1] * g * .55; dz += N3[2] * g * .55; const v = e * e * w; s += a * v / (1 + .55 * (dx * dx + dz * dz)); k += a; w = clamp(v * 2.1, 0, 1); a *= .5; [x, z] = [(.8 * x - .6 * z) * 2.02 + 7.7, (.6 * x + .8 * z) * 2.02 + 3.1]; }
    return s / k;
  }
  const fb = (x, z, o = 4) => { let s = 0, a = .5, k = 0; for (let i = 0; i < o; i++) { s += a * noise(x, z); k += a; a *= .5; [x, z] = [(.8 * x - .6 * z) * 2.03 + 9.1, (.6 * x + .8 * z) * 2.03 + 4.7]; } return s / k; };
  // How far the ground reaches in one direction (radians from +z, about the city).
  const rim = a => RIM + 46 * sin(a * 5 + 1) + 28 * sin(a * 11 + 2.2) + 15 * sin(a * 23 + .7) + (1 - ss(.0, .06, abs(a))) * 26;
  const polar = (x, z) => [hypot(x - CITY[0], z - CITY[1]), atan2(x - CITY[0], z - CITY[1])];
  function raw(x, z) {
    const [r, a] = polar(x, z), f = abs(a), w = noise(x / 420 + 3, z / 420 + 8) - .5, w2 = noise(x / 90 + 40, z / 90) - .5;
    const isle = 1 - ss(596 + 60 * w2, 668 + 90 * w2, r), A = ss(.50, 1.12, f + .5 * w), end = lerp(640, 2700, A) + 320 * w;
    const on = A * (1 - ss(end - 300, end, r)); if (on <= 0 && isle <= 0) return -24;
    let h = isle * 10;
    if (on > 0) {
      const back = lerp(.34, 1, ss(.05, .75, PI - f)), up = ss(690, 1500, r + 210 * w) * back * on, tall = 1010 * (.62 + .8 * noise(x / 900 + 21, z / 900 + 5)), k = 1 - ss(1420, 2010, r) * .95;
      h = max(h, on * (12 + 70 * fb(x / 260, z / 260, 4) * ss(620, 900, r)) + up * k * (tall * ridge(x / 980 + 1.3, z / 980 + 7.1, 7) + 230 * ridge(x / 430 + 3.3 + w2 * .5, z / 430 + 1.1 - w * .8, 6) + 70 * ridge(x / 130 + 1.3, z / 130 + 4.1, 4)) - (1 - on) * 24);
    }
    return h - (1 - max(isle, on)) * 24;
  }

  // What rain makes of it: drops run down the slopes, cut gullies where they run fast and leave gravel where they slow, and what
  // stands too steep slips. The land the scene uses is the result, kept as a net of heights.
  const GN = 560, GS = 5000, CELL = GS / GN; let grid = null;
  function carve() {
    if (grid) return grid; const H = new Float32Array(GN * GN), R = rng(77), N = GN; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = raw(CITY[0] + (i + .5 - N / 2) * CELL, CITY[1] + (j + .5 - N / 2) * CELL);
    const B = [[0, 0, .3], [1, 0, .12], [-1, 0, .12], [0, 1, .12], [0, -1, .12], [1, 1, .055], [-1, 1, .055], [1, -1, .055], [-1, -1, .055]], drops = lite() ? 14000 : 30000;
    for (let d = 0; d < drops; d++) {
      let x = 3 + R() * (N - 7), z = 3 + R() * (N - 7), dx = 0, dz = 0, v = 1, water = 1, load = 0; if (H[(z | 0) * N + (x | 0)] < 60) continue;
      for (let s = 0; s < 46; s++) {
        const i = x | 0, j = z | 0, u = x - i, w = z - j, o = j * N + i, a = H[o], b = H[o + 1], c = H[o + N], e = H[o + N + 1], h0 = a * (1 - u) * (1 - w) + b * u * (1 - w) + c * (1 - u) * w + e * u * w, gx = (b - a) * (1 - w) + (e - c) * w, gz = (c - a) * (1 - u) + (e - b) * u;
        dx = dx * .12 - gx * .88; dz = dz * .12 - gz * .88; const l = hypot(dx, dz); if (l < 1e-6) break; dx /= l; dz /= l; x += dx; z += dz; if (x < 3 || z < 3 || x > N - 4 || z > N - 4) break;
        const i2 = x | 0, j2 = z | 0, u2 = x - i2, w2 = z - j2, o2 = j2 * N + i2, h1 = H[o2] * (1 - u2) * (1 - w2) + H[o2 + 1] * u2 * (1 - w2) + H[o2 + N] * (1 - u2) * w2 + H[o2 + N + 1] * u2 * w2, dh = h1 - h0, cap = max(-dh / CELL, .02) * v * water * 9;
        if (load > cap || dh > 0) { const put = dh > 0 ? min(dh, load) : (load - cap) * .25; load -= put; H[o] += put * (1 - u) * (1 - w); H[o + 1] += put * u * (1 - w); H[o + N] += put * (1 - u) * w; H[o + N + 1] += put * u * w; }
        else { const cut = min((cap - load) * .32, -dh); for (const [bi, bj, k] of B) H[o + bj * N + bi] -= cut * k; load += cut; }
        v = sqrt(max(0, v * v - dh / CELL * 2)); v = min(v, 5); water *= .975; if (h1 < 2) break;
      }
    }
    const most = CELL * 1.55; for (let k = 0; k < 7; k++) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const o = j * N + i; if (H[o] < 20) continue; for (const e of [1, -1, N, -N]) { const d = H[o] - H[o + e]; if (d > most) { const m = (d - most) * .22; H[o] -= m; H[o + e] += m; } } }
    return grid = H;
  }
  function land(x, z) { const H = carve(), u = clamp((x - CITY[0]) / CELL + GN / 2 - .5, 0, GN - 1.001), v = clamp((z - CITY[1]) / CELL + GN / 2 - .5, 0, GN - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * GN + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - b) + (H[o + GN] * (1 - a) + H[o + GN + 1] * a) * b; }

  // ------------------------------------------------------------------ air: haze that thickens toward the sea and glows toward the sun. Every material here takes it.
  // By day (option light.day of scenes/asgard.js) the haze is blue: DAY holds how much of a day it is for the scene that is being drawn.
  const DAY = { value: 0 };
  const AIR_F = `
    uniform float asDay;    vec3 asAir( vec3 c, vec3 w ) {
      vec3 ray = w - cameraPosition; float d = length( ray ), b = .0042, e0 = exp( - clamp( cameraPosition.y * b, 0., 9. ) - max( 0., - min( w.y + 40., cameraPosition.y ) ) * .008 ), dy = ray.y * b; ray /= max( d, 1e-3 );
      float od = d * .000105 * e0 * ( abs( dy ) > .004 ? ( 1. - exp( - clamp( dy, -4., 30. ) ) ) / dy : 1. ) + d * .000012; od *= 1. + 1.3 * asDay; float k = 1. - exp( - od ), s = max( dot( ray, ${glsl(SUN)} ), 0. );
      vec3 h = mix( vec3( .105, .150, .205 ), vec3( .70, .38, .20 ), s * s * .8 + .08 ); h = mix( h, mix( vec3( .30, .43, .56 ), vec3( .92, .84, .74 ), s * s * .7 ), asDay ); return c * exp( - od * vec3( .8, 1., 1.25 ) ) + h * k;
    }`;
  const AIR = { key: ' asgard-air', patch(sh) {
    sh.uniforms.asDay = DAY;
    sh.vertexShader = 'varying vec3 asvW;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n{ vec4 q = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nasvW = ( modelMatrix * q ).xyz; }');
    sh.fragmentShader = 'varying vec3 asvW;' + AIR_F + '\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = asAir( gl_FragColor.rgb, asvW );\n#include <tonemapping_fragment>');
  } };
  // a standard material with the air on it, and a patch of its own under that
  function std(o, key = '', patch) { const m = K.mat(o); m.onBeforeCompile = sh => { patch?.(sh); AIR.patch(sh); }; m.customProgramCacheKey = () => 'asgard ' + key; m.userData.keep = true; return m; }
  const NZ = CRYSTAL.NOISE, nz = () => ({ cxT: { value: CRYSTAL.noise() } });

  // ------------------------------------------------------------------ the sky
  const SKY_F = `
    varying vec3 vDir; uniform vec3 sd, sc;
    ${NZ}
    float h1( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
    vec3 stars( vec3 v, float s, float keep, float rr ) {
      vec3 q = v * s, i = floor( q ); float n = h1( i ); if ( n > keep ) return vec3( 0. );
      vec3 c = normalize( i + .3 + .4 * vec3( h1( i + 7. ), h1( i + 13. ), h1( i + 29. ) ) ); float d = length( c - v ) * s, m = n / keep, b = .15 + 1.6 * m * m * m * m;
      return mix( vec3( 1., .82, .62 ), vec3( .66, .82, 1. ), h1( i + 3. ) ) * b * smoothstep( rr, rr * .25, d );
    }
    void main() {
      vec3 v = normalize( vDir ); float y = v.y, s = dot( v, sd ), day = pow( max( s * .5 + .5, 0. ), 1.7 ), h = max( y, 0. ), under = smoothstep( .02, -.13, y );
      vec3 zen = vec3( .0052, .0105, .034 ), mid = mix( vec3( .018, .055, .105 ), vec3( .070, .072, .105 ), day ), hor = mix( vec3( .165, .215, .255 ), vec3( .66, .36, .19 ), day );
      vec3 c = mix( zen, mid, exp( - h * 3.4 ) ); c = mix( c, vec3( .0024, .0045, .0135 ), under ); c = mix( c, hor, exp( - abs( y ) * ( y > 0. ? 11.5 : 17. ) ) );
      float dark = max( smoothstep( .03, .34, y ), under * smoothstep( -.02, -.2, y ) );   // where space shows through

      // nebulae, as over the film's bridge: torn cloud lit red and gold on the sun's side, blue-green on the other, with stars thick along its edges
      vec3 q = v * 1.9, w = vec3( cxF( q + 3., 4 ), cxF( q + 17., 4 ), cxF( q + 31., 4 ) ) - .5; float fire = smoothstep( .02, .95, dot( v, normalize( vec3( -.88, .34, -.10 ) ) ) + w.x * .7 ), teal = smoothstep( .05, .95, dot( v, normalize( vec3( .80, .42, -.36 ) ) ) + w.y * .7 ), band = max( fire, teal );
      float n1 = cxF( q * 1.5 + w * 2.8 + 9., 6 ), n2 = cxF( q * 2.6 + w * 3.6 + 41., 6 ), body = smoothstep( .40, .76, n1 ) * ( .06 + 1.1 * band ), thread = pow( 1. - abs( n2 * 2. - 1. ), 9. ) * smoothstep( .38, .62, n1 );
      vec3 hot = mix( vec3( .50, .042, .012 ), vec3( 1.35, .50, .10 ), smoothstep( .46, .74, n1 + .25 * ( n2 - .5 ) ) ), cold = mix( vec3( .012, .085, .13 ), vec3( .16, .46, .47 ), smoothstep( .46, .80, n1 ) ), hue = mix( mix( vec3( .035, .06, .13 ), cold, teal ), hot, fire );
      float dust = smoothstep( .48, .68, cxF( q * 2.2 + w * 2.2 + 77., 5 ) ); vec3 neb = hue * body * .74 + mix( hue, vec3( 1., .86, .66 ), .35 ) * thread * band * .20; neb *= 1. - .8 * dust; c += neb * dark * mix( 1., .8, day );
      #ifndef ENV_SKY
        vec3 st = stars( v, 70., .05, .075 ) * 1.3 + stars( v, 190., .09, .15 ) * .6 + stars( v, 430., min( .5, .08 + .5 * thread + .22 * body ), .30 ) * .42; c += st * dark * ( .35 + .65 * smoothstep( .15, .6, y + under ) ) * ( 1. - .6 * dust );
      #endif

      // the sun, and cloud lit by it
      c += sc * ( pow( max( s, 0. ), 7. ) * .16 + pow( max( s, 0. ), 60. ) * .55 ) * ( 1. - under * .85 );
      #ifndef ENV_SKY
        c += sc * smoothstep( .99935, .9997, s ) * 26.;
      #else
        c += sc * smoothstep( .90, .985, s ) * 9.;   // broader in reflections, so that metal has something bright to catch
        c = mix( c, mix( vec3( .012, .03, .042 ), vec3( .10, .07, .05 ), day ), smoothstep( .0, -.12, y ) );
      #endif
      if ( y > .004 ) {
        vec2 p = v.xz / ( y + .16 ); vec3 u = vec3( p.x * .95 + 4., .5, p.y * .95 + 11. ), ww = vec3( cxF( u * 1.4 + 9., 3 ), 0., cxF( u * 1.4 + 27., 3 ) ) - .5; vec2 to = normalize( sd.xz ) * .16;
        float cover = cxN( vec3( p * .33 + 2., 9.5 ) ), d0 = cxF( u * 1.25 + ww * 1.1, 6 ), d1 = cxF( ( u + vec3( to.x, 0., to.y ) ) * 1.25 + ww * 1.1, 4 ), th = mix( .62, .47, cover ) + .10 * smoothstep( .2, .75, y ), a = smoothstep( th, th + .15, d0 ) * smoothstep( .004, .05, y ) * smoothstep( .95, .45, y );
        float lit = clamp( .5 + ( d0 - d1 ) * 5.5, 0., 1. ), thin = 1. - smoothstep( th, th + .3, d0 );
        vec3 dim = mix( vec3( .085, .10, .145 ), vec3( .23, .15, .13 ), day ), gold = mix( vec3( .88, .52, .29 ), vec3( 1.5, .82, .4 ), day ); vec3 cl = mix( dim, gold, lit * lit * ( .5 + .5 * thin ) + .28 * thin ); cl += sc * pow( max( s, 0. ), 12. ) * thin * .5;
        c = mix( c, mix( cl, hor, exp( - y * 16. ) * .75 ), a * .9 );
      }
      gl_FragColor = vec4( max( c, 0. ), 1. );
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`;
  // The day over Asgard, as in The Dark World (2013): blue sky with thin cloud, white heaps behind the mountains, and clouds of stars that still
  // show, pink and blue, high up. The same drawing with its numbers changed, so that the night of stars stays exactly as it was.
  const DAY_F = SKY_F.replace(/void main\(\) \{[\s\S]*$/, `
    void main() {
      vec3 v = normalize( vDir ); float y = v.y, s = dot( v, sd ), h = max( y, 0. ), under = smoothstep( .02, -.13, y ), day = pow( max( s * .5 + .5, 0. ), 2. );
      vec3 c = mix( vec3( .060, .170, .355 ), vec3( .30, .50, .68 ), exp( - h * 3.6 ) ); c = mix( c, mix( vec3( .56, .70, .78 ), vec3( .95, .88, .76 ), day * .8 ), exp( - h * 9. ) ); c = mix( c, mix( vec3( .46, .60, .69 ), vec3( .05, .11, .18 ), smoothstep( -.02, -.55, y ) ), smoothstep( .01, -.03, y ) );
      vec3 q = v * 1.9, w = vec3( cxF( q + 3., 4 ), cxF( q + 17., 4 ), cxF( q + 31., 4 ) ) - .5; float n1 = cxF( q * 1.5 + w * 2.8 + 9., 6 ), n2 = cxF( q * 2.6 + w * 3.6 + 41., 6 ), up = smoothstep( .16, .60, y ), side = smoothstep( -.5, .6, v.x * .9 + w.x * 1.2 );
      vec3 hue = mix( vec3( .52, .16, .34 ), vec3( .10, .26, .56 ), side ); float body = smoothstep( .42, .78, n1 ), thread = pow( 1. - abs( n2 * 2. - 1. ), 8. ) * smoothstep( .38, .62, n1 );
      c += ( hue * body * .62 + mix( hue, vec3( 1., .9, .95 ), .5 ) * thread * .26 ) * up;
      #ifndef ENV_SKY
        c += ( stars( v, 70., .03, .07 ) + stars( v, 190., .06, .14 ) * .5 + stars( v, 430., clamp( .4 * thread + .12 * body, .01, .4 ), .28 ) * .4 ) * up * .8;
      #endif
      c += sc * ( pow( max( s, 0. ), 9. ) * .10 + pow( max( s, 0. ), 90. ) * .5 ) * ( 1. - under );
      #ifndef ENV_SKY
        c += sc * smoothstep( .99935, .9997, s ) * 26.;
      #else
        c += sc * smoothstep( .90, .985, s ) * 7.; c = mix( c, vec3( .055, .085, .095 ), smoothstep( .0, -.12, y ) );
      #endif
      if ( y > .004 ) {
        // thin cloud high up
        vec2 p = v.xz / ( y + .16 ); vec3 u = vec3( p.x * .8 + 4., .5, p.y * .8 + 11. ), ww = vec3( cxF( u * 1.4 + 9., 3 ), 0., cxF( u * 1.4 + 27., 3 ) ) - .5; float d0 = cxF( u * vec3( 1.6, 1., .8 ) + ww * 1.6, 6 );
        c = mix( c, vec3( .86, .88, .90 ), smoothstep( .50, .86, d0 ) * smoothstep( .02, .2, y ) * .62 );
        // heaps along the horizon: flat below, full above, white on the sun's side
        float az = atan( v.x, v.z ); vec3 k = vec3( cos( az ) * 5. + 9., y * 11., sin( az ) * 5. + 5. ); vec3 kw = vec3( cxF( k * 1.7 + 7., 4 ), cxF( k * 1.7 + 19., 4 ), 0. ) - .5; float hp = cxF( k + kw * .8, 6 ), top = .11 + .20 * cxN( vec3( cos( az ) * 2.3 + 3., 1.5, sin( az ) * 2.3 + 8. ) );
        float a = smoothstep( .44, .50, hp + ( top - y ) * 1.9 - .10 ) * smoothstep( top + .10, top - .02, y ) * smoothstep( .004, .05, y ), lit = clamp( .55 + ( hp - cxF( k + kw * .8 + vec3( -.14, .26, .06 ), 5 ) ) * 6.5, 0., 1. );
        c = mix( c, mix( vec3( .36, .46, .57 ), vec3( 1.25, 1.18, 1.06 ), lit ), a * .92 * mix( .62, 1., smoothstep( .0, .07, y ) ) );
      }
      gl_FragColor = vec4( max( c, 0. ), 1. );
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`);
  function sky(S, set = {}) {
    const day = set.day > 0;
    const m = K.mat.shader({ side: T.BackSide, depthTest: false, depthWrite: false, fog: false, uniforms: { ...nz(), sd: { value: (set.sun || SUN).clone() }, sc: { value: day ? new T.Color(1, .9, .74) : new T.Color(1, .62, .3) } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = ( projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ) ).xyww; }', fragmentShader: day ? DAY_F : SKY_F });
    const o = new T.Mesh(new T.BoxGeometry(200, 200, 200), m); o.name = 'Cosmic sky'; o.frustumCulled = false; o.renderOrder = -1000; o.userData.keep = true; m.userData.nycFx = 1; S.add(o); S.skyMesh = o; S.skyKey = day ? 'asgard day' : 'asgard'; return o;
  }

  // ------------------------------------------------------------------ rock, grass and snow
  const GROUND_F = ground => `
    { vec3 w = asvW; float d = length( w - cameraPosition );
      ${ground ? 'vec4 hm = texture2D( asMap, ( w.xz - asAt.xy ) / asAt.z + .5 ); vec3 n = normalize( vec3( ( hm.x - .5 ) * 6., 1., ( hm.y - .5 ) * 6. ) ); float hollow = hm.z;' : 'vec3 n = inverseTransformDirection( normal, viewMatrix ); float hollow = .5;'}
      float px = d * .0008; vec3 g = vec3( 0. ); float rough_ = 0.;   // bumps of four sizes, each only while it is larger than a pixel
      for ( int i = 0; i < 4; i ++ ) { float L = i == 0 ? 46. : i == 1 ? 15. : i == 2 ? 4.6 : 1.3, k = 1. / ( 1. + 9. * px * px / ( L * L ) ); if ( k < .04 ) continue; vec3 p = w / L + float( i ) * 9.3; float a = 1. - abs( cxF( p, 3 ) * 2. - 1. ); g += ( vec3( 1. - abs( cxF( p + vec3( .2, 0., 0. ), 3 ) * 2. - 1. ), 1. - abs( cxF( p + vec3( 0., .2, 0. ), 3 ) * 2. - 1. ), 1. - abs( cxF( p + vec3( 0., 0., .2 ), 3 ) * 2. - 1. ) ) - a ) * ( i == 0 ? 1.7 : 2.3 ) * k; rough_ += ( a - .7 ) * k; }
      float slope = n.y; vec3 rock = normalize( n - g ); float big = cxF( w * .0045, 4 ), mott = cxF( w * .03 + 9., 4 );
      float strata = cxN( vec3( w.x * .006, w.y * .045 + big * 6. + w.x * .012, w.z * .006 ) );
      vec3 c = mix( vec3( .023, .026, .032 ), vec3( .088, .092, .100 ), strata * .28 + mott * .72 ) * clamp( 1. + rough_ * 1.5, .35, 1.6 ); float fine = clamp( .5 + rough_, 0., 1. );
      float green = smoothstep( .66, .86, slope + ( mott - .5 ) * .35 ) * smoothstep( 420., 170., w.y + 160. * ( big - .5 ) ), snow = smoothstep( .46, .68, slope + ( mott - .5 ) * .5 ) * smoothstep( 230., 450., w.y + 260. * ( big - .5 ) );
      c = mix( c, mix( vec3( .018, .030, .011 ), vec3( .058, .060, .022 ), mott ) * ( .6 + .8 * fine ), green ); c = mix( c, vec3( .72, .76, .82 ), snow );
      float wet = smoothstep( 7., 1., w.y ); c *= 1. - .6 * wet; c *= .55 + .9 * smoothstep( .25, .62, hollow );
      diffuseColor.rgb = c; roughnessFactor = mix( .95, .42, wet );${ground ? '' : ' totalEmissiveRadiance += vec3( .010, .034, .085 ) * smoothstep( -120., -1100., w.y ) * ( .3 + 1.2 * fine ) * ( .4 + 1.2 * mott );'} normal = normalize( ( viewMatrix * vec4( normalize( mix( rock, n, .55 * snow + .25 * green ) ), 0. ) ).xyz ); }`;
  let map = null;
  function heights() {   // the land as a picture: slope in r and g, how hollow it is in b
    if (map) return map; const n = lite() ? 512 : 1024, size = 5000, H = new Float32Array(n * n), d = new Uint8Array(n * n * 4), st = size / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = CITY[0] + (i + .5 - n / 2) * st, z = CITY[1] + (j + .5 - n / 2) * st, h = land(x, z); H[j * n + i] = max(-24, h + ss(20, 160, h) * 26 * (ridge(x / 74, z / 74, 3) - .4)); }
    const at = (i, j) => H[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)], r = max(2, round(26 / st));
    for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) { d[o] = clamp(127.5 - (at(i + 1, j) - at(i - 1, j)) / (2 * st) / 6 * 255, 0, 255); d[o + 1] = clamp(127.5 - (at(i, j + 1) - at(i, j - 1)) / (2 * st) / 6 * 255, 0, 255); const m = (at(i - r, j) + at(i + r, j) + at(i, j - r) + at(i, j + r)) / 4; d[o + 2] = clamp(127.5 + (at(i, j) - m) * 5, 0, 255); d[o + 3] = 255; }
    const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return map = { t: K.shared(t), size };
  }
  const round = Math.round;
  function rockMat(ground) {
    const u = { ...nz(), ...(ground ? { asMap: { value: heights().t }, asAt: { value: V(CITY[0], CITY[1], heights().size) } } : {}) };
    return std({ roughness: .95, metalness: 0 }, 'rock' + (ground ? 1 : 0), sh => { Object.assign(sh.uniforms, u); sh.fragmentShader = NZ + (ground ? 'uniform sampler2D asMap; uniform vec3 asAt;' : '') + '\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', GROUND_F(ground)); });
  }
  function terrain(S) {
    const n = lite() ? 200 : 322, size = 4500, st = size / n, id = new Int32Array((n + 1) * (n + 1)).fill(-1), p = [], ix = [], h = new Float32Array((n + 1) * (n + 1));
    const X = i => CITY[0] + (i - n / 2) * st, Z = j => CITY[1] + (j - n / 2) * st;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const [r, a] = polar(X(i), Z(j)), R = rim(a); h[j * (n + 1) + i] = r > R + st ? NaN : r > R - st * .7 ? -60 : land(X(i), Z(j)); }
    const put = (i, j) => { const o = j * (n + 1) + i; if (id[o] < 0) { id[o] = p.length / 3; p.push(X(i), h[o], Z(j)); } return id[o]; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i, q = [h[o], h[o + 1], h[o + n + 1], h[o + n + 2]]; if (q.some(v => v !== v) || max(...q) < -3) continue; const a = put(i, j), b = put(i + 1, j), c = put(i, j + 1), d = put(i + 1, j + 1); abs(q[0] - q[3]) < abs(q[1] - q[2]) ? ix.push(a, c, d, a, d, b) : ix.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new T.Mesh(g, rockMat(true)); m.name = 'Land'; m.receiveShadow = m.castShadow = true; m.userData.keep = true; S.add(m);
    // The edge: a wall of rock all round, drawing in as it goes down.
    const na = lite() ? 260 : 520, rows = 18, q = [], qi = [];
    for (let k = 0; k <= rows; k++) for (let i = 0; i <= na; i++) { const a = i / na * 2 * PI - PI, t = k / rows, R0 = rim(a), x0 = CITY[0] + sin(a) * R0, z0 = CITY[1] + cos(a) * R0, top = max(-5, land(CITY[0] + sin(a) * (R0 - 26), CITY[1] + cos(a) * (R0 - 26))), q0 = 1 - .97 * t ** 1.7, y = lerp(top, -860, t ** .8) - 380 * sin(t * PI) * (ridge(sin(a) * q0 * 3.1 + 5, cos(a) * q0 * 3.1 + 9, 5) - .25), rr = R0 - 14 - (k < rows ? R0 * .97 * t ** 1.7 : R0 - 14) + ((fb(a * 26 + 50, y / 120 + 60, 4) - .5) * 210 * (1 - t * .5) + (ridge(sin(a) * 2.1 + 5, cos(a) * 2.1 + y / 640 + 9, 6) - .42) * 700 * t * (1 - t)) * ss(0, .1, t) * (k < rows ? 1 : 0); q.push(k ? CITY[0] + sin(a) * rr : lerp(CITY[0], x0, .992), y, k ? CITY[1] + cos(a) * rr : CITY[1] + (z0 - CITY[1]) * .992); }
    for (let k = 0; k < rows; k++) for (let i = 0; i < na; i++) { const a = k * (na + 1) + i, b = a + na + 1; qi.push(a, b, a + 1, a + 1, b, b + 1); }
    const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(q, 3)); g2.setIndex(qi); g2.computeVertexNormals(); const e = new T.Mesh(g2, rockMat(false)); e.name = 'Edge of the world'; e.userData.keep = true; e.userData.dry = true; S.add(e);
    return m;
  }
  // Broken rock: a ball with facets knocked off it. list: [x, y, z, radius, how tall, seed]
  function rocks(S, list) {
    const P = [], I = [], base = new T.IcosahedronGeometry(1, lite() ? 2 : 4), bp = base.attributes.position, key = new Map(), uniq = [], idx = []; for (let i = 0; i < bp.count; i++) { const k = [bp.getX(i), bp.getY(i), bp.getZ(i)].map(v => v.toFixed(4)).join(); if (!key.has(k)) { key.set(k, uniq.length); uniq.push(V().fromBufferAttribute(bp, i)); } idx.push(key.get(k)); }
    for (const [x, y, z, r, tall = 1, seed = 1] of list) {
      const R = rng(seed * 977 + 5), cuts = Array.from({ length: 16 }, () => [V(R() - .5, (R() - .5) * 1.1, R() - .5).normalize(), .55 + .4 * R()]), o = P.length / 3;
      for (const v of uniq) { let k = 1; for (const [n, d] of cuts) { const c = v.dot(n); if (c > d) k = min(k, d / c); } k *= 1 + (fb(v.x * 2.2 + seed * 3.1 + v.y, v.z * 2.2 + v.y * 1.7 + 9, 4) - .5) * .42; P.push(x + v.x * r * k, y + v.y * r * tall * k, z + v.z * r * k); }
      for (const i of idx) I.push(i + o);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, rockMat(false)); m.castShadow = m.receiveShadow = true; m.userData.keep = true; m.name = 'Rocks'; return S.add(m);
  }

  // ------------------------------------------------------------------ the sea, running to the edge
  function sea(S) {
    const nr = lite() ? 34 : 60, na = lite() ? 180 : 360, p = [], e = [], ix = [];
    for (let k = 0; k <= nr; k++) for (let i = 0; i <= na; i++) { const a = i / na * 2 * PI - PI, R = rim(a), t = 1 - (1 - k / nr) ** 1.7, r = R * t; p.push(CITY[0] + sin(a) * r, 0, CITY[1] + cos(a) * r); e.push(R - r); }
    for (let k = 0; k < nr; k++) for (let i = 0; i < na; i++) { const a = k * (na + 1) + i, b = a + na + 1; if (k) ix.push(a, b, a + 1); ix.push(a + 1, b, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aEdge', new T.Float32BufferAttribute(e, 1)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
    const wn = K.water.normals(), u = { ...nz(), asT: { value: 0 } };
    const m = std({ color: '#0a1f2a', roughness: .16, metalness: 0, normalMap: wn, envMapIntensity: .8 }, 'sea', sh => {
      Object.assign(sh.uniforms, u); sh.vertexShader = 'attribute float aEdge; varying float asvE;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nasvE = aEdge;');
      sh.fragmentShader = NZ + 'varying float asvE; uniform float asT;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `
        { vec2 q = asvW.xz; float d = length( asvW - cameraPosition ); vec2 out_ = normalize( q - vec2( ${CITY[0]}., ${CITY[1]}. ) ), side = vec2( -out_.y, out_.x ); float near = smoothstep( 105., 0., asvE );
          vec2 f = vec2( dot( q, side ) / 4.2 + ( cxF( vec3( q * .028, 4.5 ), 3 ) - .5 ) * 3.4, ( asvE + asT * mix( 6., 26., near ) ) / mix( 15., 24., near ) );   // drawn out into streaks as it speeds up toward the drop
          float st = cxF( vec3( f, 1.5 ), 5 ) * .74 + cxF( vec3( q * .42 + out_ * asT * 5., 8.5 ), 3 ) * .26, sw = cxF( vec3( q * .006, asT * .02 ), 4 ), foam = smoothstep( .60 - .16 * near, .78 - .10 * near, st ) * near * .8 + smoothstep( 16., 1., asvE ) * .7 * smoothstep( .3, .6, st );
          
          diffuseColor.rgb = mix( mix( vec3( .004, .021, .030 ), vec3( .010, .050, .060 ), sw ), vec3( .62, .69, .73 ), clamp( foam, 0., .92 ) ); roughnessFactor = mix( .14 + .1 * sw, .8, clamp( foam, 0., 1. ) ); asFoam = foam; }`).replace('void main() {', 'float asFoam = 0.;\nvoid main() {');
    });
    const o = new T.Mesh(g, m); o.name = 'Sea'; o.receiveShadow = true; o.userData.keep = true; S.add(o); S.up(t => { u.asT.value = t; });
    K.water.mirror(S, o, 0, { chop: .15, size: lite() ? 420 : 1100 }); return o;
  }

  // ------------------------------------------------------------------ falling water: sheets with threads and gaps, faster and thinner on the way down
  const FALL_V = 'attribute vec4 aF; varying vec4 vF; varying vec3 asvW; void main() { vF = aF; asvW = ( modelMatrix * vec4( position, 1. ) ).xyz; gl_Position = projectionMatrix * viewMatrix * vec4( asvW, 1. ); }';
  const FALL_F = `
    varying vec4 vF; varying vec3 asvW; uniform float asT; ${NZ} ${AIR_F}
    void main() {   // vF: metres along the lip, metres fallen, metres it falls in all, layer
      float x = vF.x, s = vF.y, H = vF.z, k = clamp( s / H, 0., 1. ), v = sqrt( s + 6. ), run = v * 4.2 - asT * 9.;   // even spacing in time: it stretches as it speeds up
      float w = cxF( vec3( x / 34., run * .05, vF.w * 7. ), 3 ) - .5, big = cxF( vec3( x / 71. + w * .8, run * .045, vF.w ), 4 ), a = cxF( vec3( x / 9.5 + w * 3.4, run * .13, vF.w * 5. + .5 ), 5 ), b = cxF( vec3( x / 2.6 + w * 6. + a * 2., run * .30, vF.w * 3. ), 3 );   // broad sheets first, threads only on them
      float px = fwidth( x ), e = cxF( vec3( x / .95 + w * 9. + b * 1.6, run * .42, vF.w * 9. + 2.5 ), 3 ); e = mix( e, .5, smoothstep( .12, .7, px ) ); float body = a * .44 + b * .20 + big * .50 + e * .10 - .12, thr = mix( .30, .54, pow( k, .55 ) ) + vF.w * .03, al = smoothstep( thr, thr + .24, body ) * ( 1. - smoothstep( .5, 1., k ) ) * mix( 1., .7, k ) * smoothstep( 0., 3., s + 2. );
      float lit = smoothstep( .34, .80, a * .50 + b * .30 + big * .22 + ( e - .5 ) * .5 ); vec3 c = mix( vec3( .15, .20, .26 ), vec3( .80, .72, .65 ), lit * smoothstep( 1.1, .0, k ) * asFace ) * mix( 1., .7, k ) + vec3( .02, .06, .12 ) * k;
      c = mix( c * vec3( .75, .95, 1.05 ), c, smoothstep( 0., 14., s ) ); if ( al < .01 ) discard;
      gl_FragColor = vec4( asAir( c, asvW ), al * .96 );
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`;
  const fallMat = (u, face) => { const m = K.mat.shader({ uniforms: { ...nz(), asT: u, asDay: DAY }, vertexShader: FALL_V, fragmentShader: FALL_F.replace('asFace', face.toFixed(2)), transparent: true, depthWrite: false, side: T.DoubleSide }); m.userData.nycFx = 1; return m; };
  function strips(S, name, parts, face) {   // parts: { n across, rows, at(i, k) -> [x, y, z, along, fallen], H, layer }
    const p = [], f = [], ix = []; for (const q of parts) { const o = p.length / 3; for (let k = 0; k <= q.rows; k++) for (let i = 0; i <= q.n; i++) { const c = q.at(i / q.n, k / q.rows); p.push(c[0], c[1], c[2]); f.push(c[3], c[4], q.H, q.layer); } for (let k = 0; k < q.rows; k++) for (let i = 0; i < q.n; i++) { const a = o + k * (q.n + 1) + i, b = a + q.n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aF', new T.Float32BufferAttribute(f, 4)); g.setIndex(ix); const u = { value: 0 }, m = new T.Mesh(g, fallMat(u, face)); m.name = name; m.renderOrder = 3; m.userData.keep = true; m.frustumCulled = false; S.up(t => { u.value = t; }); return S.add(m);
  }
  // The sea going over the edge, wherever the edge is sea.
  function edgeFalls(S, drop = 620) {
    const parts = [], N = 400; let run = null; const runs = []; for (let i = 0; i <= N; i++) { const a = lerp(-1.75, 1.75, i / N), wet = land(CITY[0] + sin(a) * (rim(a) - 20), CITY[1] + cos(a) * (rim(a) - 20)) < 1; if (wet && !run) run = [a, a]; if (wet) run[1] = a; if ((!wet || i === N) && run) { if (run[1] - run[0] > .02) runs.push(run); run = null; } }
    for (const [a0, a1] of runs) for (const layer of [0, 1, 2]) parts.push({ n: max(3, round((a1 - a0) * RIM / (lite() ? 24 : 12))), rows: lite() ? 12 : 17, H: drop, layer, at(u, k) { const a = lerp(a0, a1, u), t = k * k, s = max(0, t * drop - 0), out = -16 + layer * 3.5 + 7 * sqrt(max(0, s + 1)) * (.55 + .22 * layer) + (noise(a * 46 + layer * 9, k * 3) - .5) * 16 * k, R = rim(a) + min(out, 90 + layer * 20); return [CITY[0] + sin(a) * R, .35 - s - layer * .3 * (k > 0), CITY[1] + cos(a) * R, a * RIM, s]; } });
    return strips(S, 'Sea over the edge', parts, 1);
  }
  // A single fall. x, z, y: the lip; ry: the way it faces; drop, width in metres
  const fallAt = ({ x, z, y, ry = 0, drop = 60, width = 12 }) => [0, 1].map(layer => ({ n: max(3, round(width / 5)), rows: 14, H: drop * 1.25, layer, at(u, k) { const s = k * k * drop, across = (u - .5) * width * (1 + .35 * k), out = layer * 1.2 + sqrt(s + .2) * 1.1; return [x + cos(ry) * across + sin(ry) * out, y - s, z - sin(ry) * across + cos(ry) * out, u * width + x, s]; } }));
  // Water that runs down a mountain: it starts at x, z and goes where the ground falls most, until it reaches the sea or has gone `run` metres.
  function cascadeAt({ x, z, run = 600, width = 8 }) {
    const P = [[x, z]], st = 9; let dx = 0, dz = 0; const up = (a, b) => land(a, b);
    for (let i = 0; i < run / st; i++) { const e = 14, gx = up(x - e, z) - up(x + e, z), gz = up(x, z - e) - up(x, z + e), l = hypot(gx, gz) || 1; dx = dx * .55 + gx / l * .45; dz = dz * .55 + gz / l * .45; const m = hypot(dx, dz) || 1; x += dx / m * st; z += dz / m * st; P.push([x, z]); if (up(x, z) < 1) break; }
    const n = P.length - 1, y0 = up(...P[0]), H = max(20, y0); return n < 3 ? [] : [{ n: 2, rows: n, H: H * 1.9, layer: 0, at(u, k) { const i = round(k * n), a = P[max(0, i - 1)], b = P[min(n, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], m = hypot(tx, tz) || 1, w = width * (.4 + .7 * k + .9 * noise(i * .31 + x * .01, 3.3)) * (u - .5), px = P[i][0] - tz / m * w, pz = P[i][1] + tx / m * w, mid = up(...P[i]); return [px, max(up(px, pz), mid) + 1.6 - abs(u - .5) * 1.6, pz, (u * width + i * .5) * 5, max(0, y0 - mid)]; } }];
  }
  const falls = (S, list) => { const parts = list.flatMap(f => f.run ? cascadeAt(f) : fallAt(f)); return parts.length ? strips(S, 'Waterfalls', parts, .8) : null; };

  // ------------------------------------------------------------------ mist and shafts of light
  // list: [x, y, z, size, strength, how flat (1 round), warmth 0..1]
  function mist(S, list) {
    const n = list.length, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    const a = new Float32Array(n * 4), b = new Float32Array(n * 4), R = rng(812); list.forEach((q, i) => { a.set(q.slice(0, 4), i * 4); b.set([q[4], q[5] ?? .5, q[6] ?? .4, R()], i * 4); }); g.setAttribute('aA', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new T.InstancedBufferAttribute(b, 4));
    const m = K.mat.shader({ transparent: true, depthWrite: false, uniforms: { ...nz(), asT: { value: 0 } }, vertexShader: `
      attribute vec4 aA, aB; varying vec4 vB; varying vec2 vQ; varying vec3 vC; varying float vK; void main() { vB = aB; vQ = position.xy; vec4 c = viewMatrix * vec4( aA.xyz, 1. ); vK = smoothstep( .35, 1.5, -c.z / aA.w ); c.xy += position.xy * aA.w * vec2( 1., aB.y ); vC = aA.xyz; gl_Position = projectionMatrix * c; if ( vK <= 0. ) gl_Position = vec4( 2., 2., 2., 1. ); }`,
      fragmentShader: `varying vec4 vB; varying vec2 vQ; varying vec3 vC; varying float vK; uniform float asT; ${NZ}
      void main() { float r = length( vQ ); if ( r > 1. ) discard; vec3 q = vec3( vQ * vec2( 1.7, 1.7 * mix( .7, 1., vB.y ) ) + vB.w * 41., asT * .035 + vB.w * 17. ); float w = cxF( q * 1.2 + 5., 3 ), d = cxF( q * 1.6 + w * 1.6, 5 ), up = cxF( q * 1.6 + w * 1.6 + vec3( -.22, .3, 0. ), 3 );
        float a = smoothstep( .36, .72, d + .22 * ( 1. - r ) - .06 ) * pow( max( 0., 1. - r * r ), 1.4 ) * vB.x * vK, lit = clamp( .5 + ( d - up ) * 3.4 + vQ.y * .25 - vQ.x * .2, 0., 1. );
        vec3 c = mix( vec3( .19, .245, .31 ), mix( vec3( .62, .68, .74 ), vec3( 1.02, .72, .48 ), vB.z ), lit ); gl_FragColor = vec4( c, a );
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
    m.userData.nycFx = 1; const o = new T.Mesh(g, m); o.name = 'Mist'; o.frustumCulled = false; o.renderOrder = 4; o.userData.keep = o.userData.dry = true; S.up(t => { m.uniforms.asT.value = t; }); return S.add(o);
  }
  // Beams of sunlight in the haze. list: [x, y, z (where it lands), length, width, strength]
  function shafts(S, list) {
    const p = [], q = [], ix = []; list.forEach(([x, y, z, len, w, k], i) => { const o = p.length / 3; for (const [e, s] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x + SUN.x * len * s, y + SUN.y * len * s, z + SUN.z * len * s); q.push(e, s, w * (1 - .35 * s), k + i * 10); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(q, 4)); g.setIndex(ix);
    const m = K.mat.shader({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, uniforms: { ...nz(), asT: { value: 0 } },
      vertexShader: `attribute vec4 aQ; varying vec4 vQ; varying float vN; void main() { vQ = aQ; vec4 c = viewMatrix * vec4( position, 1. ); vec3 a = mat3( viewMatrix ) * ${glsl(SUN)}, e = normalize( cross( a, c.xyz ) ); vN = length( cross( a, normalize( c.xyz ) ) ) * smoothstep( 20., 300., -c.z ); c.xyz += e * aQ.x * aQ.z; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `varying vec4 vQ; varying float vN; uniform float asT; ${NZ} void main() { float id = floor( vQ.w * .1 + .001 ), k = vQ.w - id * 10.; float n = cxN( vec3( vQ.x * 2.4 + id * 7., asT * .05, id ) ) * .65 + cxN( vec3( vQ.x * 7. + id * 3., asT * .08, id + 5. ) ) * .35; float a = pow( max( 0., 1. - vQ.x * vQ.x ), 1.6 ) * smoothstep( .25, .85, n ) * smoothstep( 0., .22, vQ.y ) * smoothstep( 1., .35, vQ.y ) * k * vN * vN; gl_FragColor = vec4( vec3( 1., .68, .38 ) * a, 1. );
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
    m.userData.nycFx = 1; const o = new T.Mesh(g, m); o.name = 'Shafts of light'; o.frustumCulled = false; o.renderOrder = 5; o.userData.keep = o.userData.dry = true; S.up(t => { m.uniforms.asT.value = t; }); return S.add(o);
  }

  return { CITY, RIM, SUN, AIR, AIR_F, DAY, land, rim, polar, noise, fb, std, sky, terrain, rocks, sea, edgeFalls, falls, cascadeAt, mist, shafts, lite };
})();
