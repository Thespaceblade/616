// 616 | Parts and finishes for things that are looked at from a few millimetres away and from across a room, at one true size in metres.
//
//   const b = NEAR.parts();                                      collects parts, one mesh per finish at the end
//     b.add('wood', geometry, { at: [x, y, z], turn: [rx, ry, rz], color, grain: 'x' })
//     b.in(x, y, z, ry, () => { ... })                           a frame for the parts made inside
//     b.mesh(parent)                                             adds the meshes and returns them; a part keeps true metres about its own origin
//   NEAR.box(w, h, d, r, s)   a box with rounded edges, about its middle              NEAR.turned([[r, y], ...], n)   a turned shape
//   NEAR.rod(points, r, n, m) a round bar through points                            NEAR.plate(shape, thick, bevel) a cut-out, lying flat, top at y = thick
//   NEAR.sheet(nu, nv, f)     a bent sheet, f(u, v) -> [x, y, z]
//   NEAR.surface(name, { ... })    wood, painted, plastic, metal, cloth, wool, paper, plaster, glass
//
// A finish is worked out in the shader from the part's own coordinates in metres (attribute aP, x along the grain), so there is no texture
// to run out of pixels: grain, pores, brush marks, scratches, weave. Each layer fades out as it gets finer than a pixel, so the same
// material is calm from across the room. K.surface (surfaces.js) is for what is seen from a metre and more; this is for what is touched.
window.NEAR = (() => {
  'use strict';
  const T = THREE, { max, PI } = Math, seedling = K.rng(4711);

  // ---------- shapes
  function box(w, h, d, r = .001, s = 2) {
    r = Math.min(r, w / 2 - 1e-6, h / 2 - 1e-6, d / 2 - 1e-6);
    const n = 2 * s + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position, N = g.attributes.normal, half = [w / 2 - r, h / 2 - r, d / 2 - r], o = new T.Vector3(), q = [0, 0, 0], edge = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) {
      const c = [P.getX(i), P.getY(i), P.getZ(i)];
      for (let a = 0; a < 3; a++) { const k = Math.round((c[a] + .5) * n), low = k <= s; q[a] = low ? -half[a] : half[a]; o.setComponent(a, low ? k / s - 1 : (k - s - 1) / s); }
      edge[i] = (o.x !== 0) + (o.y !== 0) + (o.z !== 0) > 1 ? 1 : 0; o.normalize(); N.setXYZ(i, o.x, o.y, o.z); P.setXYZ(i, q[0] + o.x * r, q[1] + o.y * r, q[2] + o.z * r);
    }
    g.setAttribute('aE', new T.BufferAttribute(edge, 1)); return g;
  }
  const turned = (pts, n = 24) => new T.LatheGeometry(pts.map(p => new T.Vector2(max(p[0], 1e-6), p[1])), n);
  const rod = (pts, r, n = 24, m = 8, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed), n, r, m, closed);
  const plate = (shape, thick, bevel = .0005, curve = 10) => new T.ExtrudeGeometry(shape, { depth: thick - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: curve }).translate(0, 0, bevel).rotateX(-PI / 2);
  // u to +x and v to +z gives a sheet that faces up
  function sheet(nu, nv, f) {
    const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...f(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }

  // ---------- finishes
  const GLSL = `
varying vec3 vNp; varying float vNe; varying float vNu;
float nH( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float nN( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
  return mix( mix( mix( nH( i ), nH( i + vec3( 1, 0, 0 ) ), f.x ), mix( nH( i + vec3( 0, 1, 0 ) ), nH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
              mix( mix( nH( i + vec3( 0, 0, 1 ) ), nH( i + vec3( 1, 0, 1 ) ), f.x ), mix( nH( i + vec3( 0, 1, 1 ) ), nH( i + 1. ), f.x ), f.y ), f.z ); }
// how much of a layer with this frequency still fits in a pixel
float nK( vec3 q ) { vec3 w = fwidth( q ); return 1. - smoothstep( .25, .8, max( w.x, max( w.y, w.z ) ) ); }
float nL( vec3 q ) { float k = nK( q ); return k > 0. ? mix( .5, nN( q ), k ) : .5; }
vec3 nBump( vec3 P, vec3 n, float h, float face ) { vec3 sx = dFdx( P ), sy = dFdy( P ); vec3 a = cross( sy, n ), b = cross( n, sx ); float det = dot( sx, a ) * face;
  vec3 g = sign( det ) * ( dFdx( h ) * a + dFdy( h ) * b ); float d = abs( det ), l = length( g ), top = .7 * d; if ( l > top ) g *= top / max( l, 1e-20 );
  float turn = clamp( dot( n, normalize( - P ) ) * face * 4., 0., 1. ); return d > 0. ? normalize( d * n - g * turn ) : n; }
float nScr( vec3 p, float f, float cut ) { // fine lines, each a little crooked, in three directions
  float s = 0.; for ( int i = 0; i < 3; i ++ ) { float a = float( i ) * 1.1 + .35, c = cos( a ), d = sin( a ); vec2 q = vec2( c * ( p.x + p.y * .7 ) + d * ( p.z + p.y * .3 ), c * ( p.z + p.y * .3 ) - d * ( p.x + p.y * .7 ) );
    vec3 u = vec3( q.x * f * .05, q.y * f, float( i ) * 7. ); s = max( s, smoothstep( cut, cut + .05, nN( u ) ) * nK( u ) * smoothstep( .5, .66, nN( vec3( q * 95., 3. ) ) ) ); } return s; }
vec2 nTip( vec3 p ) { // x: how greasy, y: the ridges
  vec3 w = abs( cross( dFdx( p ), dFdy( p ) ) ); vec2 q = w.x > w.y && w.x > w.z ? p.zy : w.y > w.z ? p.xz : p.xy; q *= 42.; vec2 c = floor( q ), f = fract( q ) - .5; float r = nH( vec3( c, 5. ) ); if ( r < .5 ) return vec2( 0. );
  float a = r * 40.; f += ( vec2( nH( vec3( c, 1. ) ), nH( vec3( c, 2. ) ) ) - .5 ) * .3; f = vec2( cos( a ) * f.x + sin( a ) * f.y, cos( a ) * f.y - sin( a ) * f.x ); float d = length( f * vec2( 1.25, .95 ) ), g = d * 46. + 1.6 * nN( vec3( f * 5., r * 9. ) ), k = 1. - smoothstep( .3, .8, fwidth( g ) );
  float in1 = ( 1. - smoothstep( .15, .24, d ) ) * ( .45 + .55 * nN( vec3( f * 7., r ) ) ); return vec2( in1, in1 * mix( .5, .5 + .5 * sin( g * 6.283 ), k ) ); }
`;
  // each sets: vec3 c (colour), float h (height, metres), float ro (roughness)
  const KIND = {
    wood: `float wav = nL( p * vec3( 5., 24., 24. ) ), rg = p.y * 150. + p.z * 95. + wav * 5.;
      float ring = mix( .5, .5 + .5 * sin( rg * 6.283 ), 1. - smoothstep( .15, .5, fwidth( rg ) ) );
      float fib = nL( p * vec3( 60., 1900., 1900. ) ), pq = nN( p * vec3( 260., 3600., 3600. ) ), pore = smoothstep( .74, .84, pq ) * nK( p * vec3( 260., 3600., 3600. ) );
      float blotch = nL( p * vec3( 3., 14., 14. ) ), far = smoothstep( .00025, .0022, max( length( dFdx( p ) ), length( dFdy( p ) ) ) ); ring = mix( ring, .62, far * .72 ); fib = mix( fib, .5, far * .6 );
      c *= .80 + .22 * ring + .18 * ( blotch - .5 ) + .20 * ( fib - .5 ); c *= mix( vec3( 1. ), vec3( .93, .84, .72 ), ( 1. - ring ) * .6 ); c *= 1. - .5 * pore;
      float sc = nScr( p, 3200., .80 ); c *= 1. + .05 * sc;
      h = ring * 1.2e-5 + fib * 2.2e-5 - pore * 5.e-5 - sc * 5.e-6; ro += .16 * ( fib - .5 ) + .2 * pore + .15 * sc;`,
    painted: `float br = nL( p * vec3( 40., 900., 900. ) ), soft = nL( p * 60. ), sc = nScr( p, 7000., .80 );
      float worn = smoothstep( .80, .86, nL( p * 210. ) * .55 + nL( p * 900. ) * .25 + nL( p * 45. ) * .28 ) * NWEAR;
      worn = max( worn, smoothstep( .60, .66, vNe * .42 + nL( p * 260. ) * .34 + nL( p * 1300. ) * .16 ) * NWEAR );
      c *= .95 + .1 * soft + .07 * ( br - .5 ); c = mix( c, vec3( .50, .33, .18 ) * ( .8 + .4 * br ), worn );
      h = br * 1.6e-5 - sc * 2.e-6 - worn * 6.e-5; ro += .10 * ( br - .5 ) + .28 * worn + .10 * sc;`,
    plastic: `float peel = nL( p * 1100. ), soft = nL( p * 35. ), sc = nScr( p, 4200., .765 ), sc2 = nScr( p.zxy + 3., 9000., .74 ); vec2 tip = nTip( p );
      float chip = smoothstep( .60, .65, vNe * .40 + nL( p * 420. ) * .34 + nL( p * 1900. ) * .16 );
      float up = smoothstep( .25, .9, vNu ), dust = up * ( .35 * nL( p * 150. ) + .65 * smoothstep( .66, .82, nL( p * 15000. ) ) );
      c *= .97 + .06 * soft; c = mix( c, c * 1.25 + .035, .40 * sc + .20 * sc2 ); c = mix( c, c * .55 + vec3( .16, .15, .14 ), chip * .8 ); c = mix( c, c * 1.12 + .012, tip.y * .5 ); c = mix( c, vec3( .55, .52, .47 ), dust * .20 );
      h = peel * 5.e-6 - sc * 7.e-6 - sc2 * 3.e-6 - chip * 4.e-5; ro += .05 * ( soft - .5 ) + .24 * sc + .12 * sc2 + .30 * dust + .26 * chip + .12 * tip.x + .16 * tip.y;`,
    metal: `float br = nL( p * vec3( 90., 3200., 3200. ) ), soft = nL( p * 80. ), sc = nScr( p, 5000., .77 );
      c *= .88 + .2 * soft; h = br * 6.e-6 - sc * 6.e-6; ro += .16 * ( br - .5 ) + .2 * sc + .14 * ( soft - .5 );`,
    // threads .5 mm apart, over and under
    cloth: `vec3 q = p * 2000.; float a = q.x + q.y, b2 = q.z + q.y * .37; float k = nK( q * .8 );
      float over = step( .5, fract( ( floor( a ) + floor( b2 ) ) * .5 + .25 ) ); vec2 f = fract( vec2( a, b2 ) ) - .5;
      float t1 = sqrt( max( 0., 1. - 4. * f.y * f.y ) ), t2 = sqrt( max( 0., 1. - 4. * f.x * f.x ) ), th = mix( .62, mix( t1, t2, over ), k );
      float ply = nL( p * vec3( 9000., 9000., 3000. ) ), slub = nL( p * vec3( 40., 700., 700. ) ), soft = nL( p * 18. );
      c *= .60 + .40 * th + .12 * ( ply - .5 ) + .12 * ( slub - .5 ) + .08 * ( soft - .5 ); h = th * 1.0e-4 + ply * 2.e-5;`,
    wool: `float f1 = nL( p * 700. ), f2 = nL( p * vec3( 5200., 1500., 5200. ) ), f3 = nL( p * 90. ), tw = p.y * 1150. + ( p.x + p.z ) * 800.;
      float ply = mix( .5, .5 + .5 * sin( tw * 6.283 ), ( 1. - smoothstep( .15, .5, fwidth( tw ) ) ) * ( 1. - NPILE ) );
      float rim = 1. - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ); c *= .60 + .32 * ply + .30 * f2 + .16 * ( f1 - .5 ) + .14 * ( f3 - .5 ); c = mix( c, c * 1.35 + .03, rim * rim * .7 ); h = ply * 1.3e-4 + f2 * 5.e-5 + f1 * 1.2e-4 * NPILE;`,
    paper: `float f1 = nL( p * vec3( 900., 2600., 2600. ) ), f2 = nL( p * vec3( 2400., 800., 800. ) ), s = nL( p * 30. );
      c *= .95 + .06 * ( f1 + f2 - 1. ) + .05 * ( s - .5 ); h = ( f1 + f2 ) * 1.4e-5;`,
    plaster: `float f1 = nL( p * 260. ), f2 = nL( p * 45. ), f3 = nL( p * 4. );
      c *= .96 + .05 * ( f3 - .5 ) + .04 * ( f2 - .5 ); h = f1 * 5.e-5 + f2 * 1.4e-4;`,
    glass: `float sm = nL( p * 22. ), sp = smoothstep( .78, .84, nL( p * 900. ) ); ro += .10 * sm + .3 * sp;`,
  };
  const BASE = { wood: [.52, 0], painted: [.42, 0], plastic: [.30, 0], metal: [.34, .85], cloth: [.94, 0], wool: [.98, 0], paper: [.82, 0], plaster: [.92, 0], glass: [.05, 0] };
  // o.wear 0 to 1 (paint rubbed through), o.pile 1 for wool seen as a flat surface, the rest is three's
  function surface(name, o = {}) {
    const { wear = .6, pile = 0, ...rest } = o, [roughness, metalness] = BASE[name];
    const m = K.mat({ color: '#ffffff', vertexColors: true, roughness, metalness, ...(name === 'glass' ? { transparent: true, opacity: .16, depthWrite: false } : {}), ...rest });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; attribute float aE; varying vec3 vNp; varying float vNe; varying float vNu;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvNp = aP; vNe = aE; vNu = normalize( mat3( modelMatrix ) * objectNormal ).y;\n#ifdef USE_INSTANCING\n vNp += fract( instanceMatrix[ 3 ].xyz * 37. ) * .37;\n#endif`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#define NWEAR ' + wear.toFixed(2) + '\n#define NPILE ' + pile.toFixed(2) + GLSL)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float nHt = 0., nRo = roughness; { vec3 p = vNp, c = diffuseColor.rgb; float h = 0., ro = nRo; ${KIND[name]} diffuseColor.rgb = max( c, 0. ); nHt = h; nRo = ro; }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( nRo, .05, 1. );')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = nBump( - vViewPosition, normal, nHt, faceDirection );');
    };
    m.customProgramCacheKey = () => 'near-' + name + wear.toFixed(2) + pile.toFixed(2); m.userData.surface = 'near-' + name;
    return m;
  }

  // ---------- parts: one mesh per finish. Materials are shared inside one parts() or between those given the same store.
  function parts(store = new Map()) {
    const lots = new Map(), stack = [new T.Matrix4()], e = new T.Euler(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), v = new T.Vector3(), w = new T.Vector3(), n3 = new T.Matrix3(), col = new T.Color();
    const top = () => stack[stack.length - 1];
    const b = {
      store,
      finish(name, settings = {}) { const key = name + '|' + JSON.stringify(settings); if (!store.has(key)) store.set(key, surface(name, settings)); return store.get(key); },
      add(name, g, o = {}) {
        const key = name + '|' + JSON.stringify(o.settings || {}); let lot = lots.get(key); if (!lot) lots.set(key, lot = { name, settings: o.settings || {}, p: [], n: [], a: [], c: [], e: [], ix: [] });
        const m = new T.Matrix4().compose(v.set(...(o.at || [0, 0, 0])), q.setFromEuler(e.set(...(o.turn || [0, 0, 0]), 'YXZ')), one).premultiply(top());
        n3.getNormalMatrix(m); col.set(o.color || '#ffffff');
        const P = g.attributes.position, N = g.attributes.normal, A = g.attributes.aE, base = lot.p.length / 3, gr = o.grain || 'x', ox = seedling() * 3, oy = seedling() * 3, oz = seedling() * 3;
        for (let i = 0; i < P.count; i++) {
          w.fromBufferAttribute(P, i); const { x, y, z } = w;
          gr === 'x' ? lot.a.push(x + ox, y + oy, z + oz) : gr === 'y' ? lot.a.push(y + ox, x + oy, z + oz) : lot.a.push(z + ox, y + oy, x + oz);
          if (o.colors) col.set(o.colors(x, y, z));
          lot.c.push(col.r, col.g, col.b); lot.e.push(A ? A.getX(i) : 0); w.applyMatrix4(m); lot.p.push(w.x, w.y, w.z); w.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); lot.n.push(w.x, w.y, w.z);
        }
        if (g.index) for (let i = 0; i < g.index.count; i++) lot.ix.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) lot.ix.push(base + i);
        g.dispose(); return b;
      },
      in(x, y, z, ry, f, rx = 0, rz = 0) { stack.push(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), one).premultiply(top())); f(); stack.pop(); return b; },
      mesh(parent, shadow = true) {
        const out = [];
        for (const l of lots.values()) {
          const g = new T.BufferGeometry(); for (const [k, a] of [['position', l.p], ['normal', l.n], ['aP', l.a], ['color', l.c]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
          g.setAttribute('aE', new T.Float32BufferAttribute(l.e, 1)); g.setIndex(l.ix); const m = new T.Mesh(g, b.finish(l.name, l.settings)); m.castShadow = shadow && l.name !== 'glass'; m.receiveShadow = shadow; if (parent) parent.add(m); out.push(m);
        }
        lots.clear(); return out;
      },
    };
    return b;
  }
  // a shape of its own for instances: carries aP and plain corners
  function solo(g, color = '#ffffff') { const c = new T.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('aP', g.attributes.position.clone()); g.setAttribute('color', new T.BufferAttribute(a, 3)); if (!g.attributes.aE) g.setAttribute('aE', new T.BufferAttribute(new Float32Array(n), 1)); return g; }
  return { box, turned, rod, plate, sheet, surface, parts, solo };
})();
