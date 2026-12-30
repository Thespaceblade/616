// 616 | metal in glowing plates, and energy as large as a building. Load after core/effects.js, which describes the options every
// effect takes.
//
// EFFECTS.metal(S, { object, position, direction, scale, ... })      any mesh, or everything in a group, in plated metal whose seams glow
//   object     what to cover: its meshes (skinned ones too) get the material, and their own back at dispose()
//              Without it nothing is covered: h.material is for a mesh of your own, and places are then in that mesh's frame
//   position   where the glow starts (default: the end of the object that direction comes from)
//   direction  which way it runs        spread  'along' (default) or 'out', from the point to all sides
//   scale      size of a plate in metres (.5)       pattern  'plates', 'bands' (rings across the way) or 'hex'
//   intensity  the heat: 0 plain metal, 1 glowing seams, 2 the plates themselves red hot
//   colour     of the glow                          base     colour of the metal      rough  0 to 1 (.36)    seam  width of the seams (1)
//   flow       plates a second that the light travels (3)     gap  plates from one wave to the next (9)
//   pulse      how much of the glow is in those waves, 0 to 1 (.78)      reach  how many metres it has got (all)
//
// EFFECTS.magic(S, { position, direction, scale, form, pattern, ... })   large energy, of no kind in particular
//   form       'ring'     bands turning round a place, one flat and two tilted
//              'column'   a wall of light round it, from the ground up
//              'field'    a dome over it (whole: true: a ball)
//              'stream'   a current from position along direction or to `to`, or through path: [[x, y, z], ...]
//   pattern    'strands' (fibres), 'lattice' (a net of cells), 'geometric' (circles, triangles, ticks), 'waves'
//   scale      radius in metres (of the stream itself for a stream)     height  metres (column 2.6 radii); length for a stream (12 radii)
//   colour, colour2   of the lines, and of the mist, strands and edges
//   cells      how many cells of the pattern round it (18)              flow   how fast it runs (1)     grow  how much of it is there, 0 to 1 (1)
//   strands, motes, mist, skin    0 to 2 each (1): loose threads, points of light, the haze, the patterned surface
(() => {
  'use strict';
  const { T, PI, V, UP, clamp, mix, ss, lite, u, vec, noise, OUT, shader, part, quad, ribbon, flares, volume, start, flat, TAIL, LOGV } = EFFECTS.kit;
  const a = V(), b = V(), q = new T.Quaternion(), ONE = V(1, 1, 1);

  // ------------------------------------------------------------------ metal
  const PLATES = `
    uniform vec3 fmAt, fmA, fmB, fmC; uniform float fmScale, fmSeam, fmOut, fmFlow, fmGap, fmPulse, fmReach, fmHeat, fmRough; varying vec3 vFx;
    float h1( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
    // Where a point lies in the plates: x how far to the nearest seam along the surface (in plates), y the plate's number, z which one along the way
    vec3 plateAt( vec3 r, vec3 n ) {
      vec3 p = ( r - fmAt ) / fmScale, w = sqrt( max( 1. - n * n, 0. ) ); p = vec3( dot( p, fmA ), dot( p, fmB ), dot( p, fmC ) ); n = abs( vec3( dot( n, fmA ), dot( n, fmB ), dot( n, fmC ) ) ); w = sqrt( max( 1. - n * n, 1e-4 ) );
      #if FM_KIND == 2
        // six-sided, on the plane of the frame the surface lies nearest to
        vec2 g = n.x > n.y && n.x > n.z ? p.yz : n.y > n.z ? p.xz : p.xy; g *= 1.05; vec2 s = vec2( 1., 1.7320508 ), h = s * .5, A = mod( g, s ) - h, B = mod( g - h, s ) - h, c = dot( A, A ) < dot( B, B ) ? A : B, id = g - c; c = abs( c );
        return vec3( .5 - max( dot( c, vec2( .5, .8660254 ) ), c.x ), h1( vec3( floor( id * 4. + .5 ), 3. ) ), floor( p.x + .5 ) );
      #else
        float ia = floor( p.x ), k = h1( vec3( ia, 7., 1. ) ); vec3 L = vec3( 1., 1.9, 1.9 ), f = p; float da = min( fract( p.x ), 1. - fract( p.x ) ) / w.x, d = w.x < .2 ? 9. : da;
        #if FM_KIND == 0
          f.y += ( .5 * mod( ia, 2. ) + .22 * k ) * L.y; f.z += ( .5 * mod( ia + 1., 2. ) + .22 * k ) * L.z; vec2 g = f.yz / L.yz, e = min( fract( g ), 1. - fract( g ) ) * L.yz / w.yz; if ( w.y > .3 ) d = min( d, e.x ); if ( w.z > .3 ) d = min( d, e.y );
          // some plates are cut once more
          vec3 id = vec3( ia, floor( g ) ); if ( h1( id + 5. ) > .62 && w.x > .2 ) { float m = abs( fract( p.x ) - .5 ) / w.x; d = min( d, m ); id.x += step( .5, fract( p.x ) ) * .5; } return vec3( d, h1( id * 2. ), ia );
        #else
          return vec3( d, k, ia );
        #endif
      #endif
    }
    float plateUp( vec3 r, vec3 n ) { vec3 e = plateAt( r, n ); return smoothstep( .012 * fmSeam, .075 * fmSeam, e.x ) + .5 * smoothstep( .1, .16, e.x ) * step( .45, e.y ) * .35; }`;

  function metalMaterial(h, kind, baked) {
    const o = h.options, m = new T.MeshStandardMaterial({ color: o.base, roughness: o.rough, metalness: .92 }); m.name = 'Plated metal'; m.userData.keep = true; m.defines = { ...m.defines, FM_KIND: kind, ...(baked ? { FM_BAKED: 1 } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { fxN: h.U.fxN, fxT: h.U.fxT, fxC: h.U.fxC, ...h.M });
      s.vertexShader = '#ifdef FM_BAKED\nattribute vec3 aRest;\n#endif\nvarying vec3 vFx;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef FM_BAKED
          vFx = aRest;
        #else
          vFx = position;
        #endif`);
      s.fragmentShader = 'precision highp sampler3D; uniform sampler3D fxN; uniform float fxT; uniform vec3 fxC;\n' + PLATES + `
        float fmD, fmId, fmSee; vec3 fmE, fmN;\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          vec3 fmX = dFdx( vFx ), fmY = dFdy( vFx ); fmN = normalize( cross( fmX, fmY ) + 1e-12 ); fmE = plateAt( vFx, fmN ); fmD = fmE.x; fmId = fmE.y;
          float fmPx = max( length( fmX ), length( fmY ) ) / fmScale; fmSee = 1. - smoothstep( .12, .45, fmPx );   // plates to a pixel: far off, seams melt into the metal
          vec3 fmG = ( vFx - fmAt ) / fmScale; vec4 fm1 = texture( fxN, fmG * .21 ), fm2 = texture( fxN, vec3( dot( fmG, fmA ) * .35, dot( fmG, fmB ) * 3.1, dot( fmG, fmC ) * 3.1 ) );
          float fmW = .021 * fmSeam, fmCut = ( 1. - smoothstep( fmW, fmW + max( .035, fmPx ), fmD ) ) * clamp( .06 / max( fmPx, .06 ), .25, 1. );
          diffuseColor.rgb *= ( 1. - .7 * clamp( fmHeat - 1., 0., 1. ) ) * ( .72 + .5 * fmId ) * ( .8 + .4 * fm1.r ) * mix( 1., .5, smoothstep( .16, .0, fmD ) * fmSee ) * ( 1. - .92 * fmCut );`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp( fmRough * ( .7 + .55 * fmId ) + ( fm2.a - .5 ) * .22 + ( fm1.g - .5 ) * .25 + .4 * fmCut, .12, 1. );')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float hx = plateUp( vFx + fmX, fmN ), hy = plateUp( vFx + fmY, fmN ), h0 = plateUp( vFx, fmN ), k = fmScale * .035 * fmSee * length( dFdx( vViewPosition ) ) / max( length( fmX ), 1e-6 );
            vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 ) * faceDirection; vec3 fmV = abs( det ) * normal - sign( det ) * ( clamp( hx - h0, -1., 1. ) * k * r1 + clamp( hy - h0, -1., 1. ) * k * r2 );
            normal = normalize( normalize( fmV + 1e-12 ) + ( vec3( fract( fmId * 13.7 ), fract( fmId * 31.3 ), fract( fmId * 57.1 ) ) - .5 ) * .075 * fmSee ); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          if ( fmHeat > 0. ) {
            // How long ago the light came by: s is the way from the start, in plates; the faces take it a plate at a time.
            float s = fmOut > .5 ? length( fmG ) : dot( fmG, fmA ), sf = fmOut > .5 ? floor( s ) + .5 : fmE.z + .5; s += ( fm1.r - .5 ) * .9; float there = smoothstep( - .6, .2, s ) * smoothstep( fmReach / fmScale + .4, fmReach / fmScale - .4, s ), front = exp( - pow( ( s - fmReach / fmScale ) * .9, 2. ) );
            float x = fract( ( fxT * fmFlow - s ) / fmGap ), y = fract( ( fxT * fmFlow - sf - ( fmId - .5 ) * 1.2 ) / fmGap ), wave = exp( - x * 4.5 ) * smoothstep( 0., .05, x ) + smoothstep( .94, 1., x ) * .6, face = exp( - y * 5. ) * smoothstep( 0., .06, y );
            float g = ( mix( 1., .16 + wave * 2.1, fmPulse ) * ( .72 + .56 * fm1.b ) + front ) * there, hot = clamp( fmHeat * g, 0., 2.2 ), over = max( fmHeat - 1., 0. ), near = exp( - fmD * 8. ), line = ( 1. - smoothstep( fmW * .55, fmW * .55 + max( .028, fmPx ), fmD ) ) * clamp( .06 / max( fmPx, .06 ), .3, 1. );
            vec3 deep = fxC * ( fxC * .3 + .7 ), white = .3 + .7 * sqrt( fxC );
            totalEmissiveRadiance += ( fxC * 2.3 + white * smoothstep( .75, 2., hot ) * 2.4 ) * line * hot * 1.7 + deep * near * hot * .42 * ( .5 + fmRough ) + deep * ( .06 + over * ( .3 + .45 * fmId * fm1.r ) ) * face * there * fmHeat * 1.4 + deep * over * ( .16 + .5 * near ) * ( .2 + 1.3 * fm1.r * fm1.r + .35 * fmId ) * there * .75;
          }`);
    };
    m.customProgramCacheKey = () => 'fx-metal' + kind + (baked ? 'b' : ''); return m;
  }
  const rigid = m => { const p = V(), s = V(), r = new T.Quaternion(); m.decompose(p, r, s); return new T.Matrix4().compose(p, r, ONE); };

  EFFECTS.metal = (S, opts = {}) => start(S, 'metal', { lights: 0, ...opts }, {
    defaults: { colour: '#ff7a1c', base: '#8d9299', rough: .36, scale: .5, flow: 3, gap: 9, pulse: .78, seam: 1, spread: 'along', pattern: 'plates' }, made: ['object', 'pattern'], loose: true, plain: true,
    build(h) {
      const o = h.options, obj = o.object, kind = { plates: 0, bands: 1, hex: 2 }[o.pattern] ?? (console.error('EFFECTS.metal: no pattern ' + o.pattern), 0); h.M = h.M || { fmAt: u(V()), fmA: u(V()), fmB: u(V()), fmC: u(V()), fmScale: u(1), fmSeam: u(1), fmOut: u(0), fmFlow: u(1), fmGap: u(1), fmPulse: u(1), fmReach: u(1e6), fmHeat: u(0), fmRough: u(.4) };
      h.restore?.(); h.material?.dispose(); h.material = metalMaterial(h, kind, !!obj); S.own(h.material); const was = [], made = [];
      if (obj) {
        obj.updateWorldMatrix(true, true); h.toRest = rigid(obj.matrixWorld).invert(); const box = h.box = new T.Box3(), v = V();
        obj.traverse(m => {
          if (!m.isMesh || !m.geometry?.attributes.position || [].concat(m.material).every(k => k?.transparent)) return;
          const M = h.toRest.clone().multiply(m.matrixWorld), g = m.geometry.clone(), P = g.attributes.position, r = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); r.set([v.x, v.y, v.z], i * 3); box.expandByPoint(v); }
          g.setAttribute('aRest', new T.BufferAttribute(r, 3)); if (!g.attributes.normal) g.computeVertexNormals(); was.push([m, m.geometry, m.material]); m.geometry = g; m.material = h.material; S.own(g); made.push(g);
        });
      }
      h.restore = () => { for (const [m, g, k] of was) { m.geometry = g; m.material = k; } for (const g of made) g.dispose(); h.restore = null; };
    },
    done(h) { h.restore?.(); h.material.dispose(); },
    apply(h) {
      const o = h.options, M = h.M, A = M.fmA.value.copy(o.direction); if (o.object) A.transformDirection(h.toRest); M.fmB.value.copy(Math.abs(A.y) < .9 ? UP : a.set(1, 0, 0)).cross(A).normalize(); M.fmC.value.copy(A).cross(M.fmB.value).normalize();
      if (!o.object) M.fmAt.value.copy(o.position); else if (opts.position || h.moved) M.fmAt.value.copy(o.position).applyMatrix4(h.toRest); else { const c = h.box.getCenter(a), e = h.box.getSize(b).multiplyScalar(.5); M.fmAt.value.copy(c); if (o.spread !== 'out') M.fmAt.value.addScaledVector(A, -(Math.abs(A.x) * e.x + Math.abs(A.y) * e.y + Math.abs(A.z) * e.z)); }
      M.fmScale.value = o.scale; M.fmSeam.value = o.seam; M.fmOut.value = o.spread === 'out' ? 1 : 0; M.fmFlow.value = o.flow; M.fmGap.value = Math.max(1, o.gap); M.fmPulse.value = clamp(o.pulse); M.fmReach.value = o.reach ?? 1e5; M.fmHeat.value = h.U.fxI.value * 1.0; M.fmRough.value = o.rough; h.material.color.set(o.base);
    },
    run(h, t) { const l = h.lights[0]; if (l && h.options.object) { l.position.copy(h.M.fmAt.value).applyMatrix4(a.set(0, 0, 0) && h.toRest.clone().invert()); l.intensity = 1.6 * h.U.fxI.value; l.distance = h.box.getSize(b).length() * 1.2; l.color.copy(h.U.fxC.value); } },
  });
  { const f = EFFECTS.metal; EFFECTS.metal = (S, o) => { const h = f(S, o), set = h.set; h.set = p => { if (p?.position) h.moved = true; return set(p); }; return h; }; }

  // ------------------------------------------------------------------ magic
  // The patterned surface. vU: across (once round = 0 to 1) and up, vS: the size of one round in radii. All lines keep a pixel's width.
  const PATTERN = `
    float ln( float d, float w ) { float e = max( fwidth( d ), 1e-5 ); w = max( w, e * .55 ); return 1. - smoothstep( w, w + e * 1.4, abs( d ) ); }
    float tri( vec2 p, float r ) { p.x = abs( p.x ); return max( p.x * .8660254 + p.y * .5, - p.y ) - r; }
    float hs( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
    // x: lines, y: the soft light between them
    vec2 pattern( vec2 p, vec3 bar ) {
      #if FX_PAT == 0
        vec4 a = n3( vec3( p.x * .9, p.y * .07 - fxGo * .06, fxSeed ) ), b = n3( vec3( p.x * 2.7 + a.r * .5, p.y * .16 - fxGo * .13, fxSeed + .5 ) ); float f = pow( clamp( a.b * .62 + b.b * .58 - .28, 0., 1. ), 2.2 ) * 2.4; return vec2( f, a.r * .45 * smoothstep( .3, .8, b.g ) );
      #elif FX_PAT == 1
        float d, id;
        #ifdef FX_BAR
          d = min( bar.x, min( bar.y, bar.z ) ) * .5; id = hs( floor( p * 3. ) );
        #else
          vec2 g = vec2( p.x + p.y * .5773503, p.y * 1.1547005 ), c = floor( g ), f = g - c; float up = step( 1., f.x + f.y ); f = mix( f, 1. - f, up ); d = min( min( f.x, f.y ), 1. - f.x - f.y ) * .866; id = hs( c + up * .37 );
        #endif
        float beat = n3( vec3( p * .07, fxGo * .09 + fxSeed ) ).r, on = smoothstep( .5, .78, beat + ( id - .5 ) * .5 ); return vec2( ln( d, .018 ) * ( .45 + 1.1 * on ) + exp( - d * 22. ) * .2, on * .5 * ( .4 + .6 * id ) );
      #elif FX_PAT == 2
        float row = floor( p.y ), way = mod( row, 2. ) * 2. - 1.; vec2 c = vec2( fract( p.x + way * fxGo * .12 ), fract( p.y ) ) - .5; float id = floor( p.x + way * fxGo * .12 ), s = mod( id + row, 3. ), r = length( c ), e = ln( abs( c.y ) - .47, .006 ) + ln( abs( c.y ) - .435, .004 ) * .6;
        float t = fxGo * .35 * way, cs = cos( t ), sn = sin( t ); vec2 q = mat2( cs, - sn, sn, cs ) * c; e += ln( r - .36, .011 ) + ln( r - .315, .005 ) * .7; e += s < .5 ? ln( tri( q, .157 ), .008 ) + ln( tri( - q, .157 ), .008 ) : s < 1.5 ? ln( max( abs( q.x ), abs( q.y ) ) - .222, .008 ) + ln( abs( q.x ) + abs( q.y ) - .222, .006 ) : ln( tri( q, .157 ), .008 ) + ln( r - .157, .006 );
        float a = atan( c.y, c.x ) / 6.2831853 * 36.; e += step( .37, r ) * step( r, .405 ) * ln( fract( a + .5 ) - .5, .1 ) * .8; return vec2( min( e, 1.5 ), smoothstep( .4, .0, r ) * .16 );
      #else
        float n = n3( vec3( p * .11, fxGo * .05 + fxSeed ) ).r, w = p.y * 1.3 + ( n - .5 ) * 5. + sin( p.x * .8 ) * .25 - fxGo * .35, f = fract( w ); return vec2( pow( f, 7. ) * 1.1 + ln( f - .97, .02 ) * .5, f * f * .3 );
      #endif
    }`;
  const FORM = { ring: {}, column: {}, field: {}, stream: {} };

  // A surface as a grid: at(u, v) => [x, y, z], with how many cells it is across and up.
  function sheet(nu, nv, at, cu, cv, tag) {
    const p = [], c = [], e = [], n = [], idx = [], A = V(), B = V(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const s = i / nu, t = j / nv, P = at(s, t); p.push(...P); c.push(s * cu, t * cv); e.push(t, tag); A.set(...at(s + .001, t)).sub(a.set(...P)); const down = t > .5 ? -1 : 1; B.set(...at(s, t + .001 * down)).sub(a).multiplyScalar(down); A.cross(B).normalize(); n.push(A.x, A.y, A.z); if (i && j) { const k = j * (nu + 1) + i; idx.push(k - nu - 2, k - nu - 1, k, k - nu - 2, k, k - 1); } }
    return { p, c, e, n, idx };
  }
  const join = list => { const g = new T.BufferGeometry(), o = { p: [], c: [], e: [], n: [] }, idx = []; for (const s of list) { const base = o.p.length / 3; for (const k in o) for (const v of s[k]) o[k].push(v); for (const i of s.idx) idx.push(i + base); } g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(o.c, 2)); g.setAttribute('aE', new T.Float32BufferAttribute(o.e, 2)); g.setIndex(idx); return g; };

  EFFECTS.magic = (S, opts = {}) => start(S, 'magic', opts, {
    defaults: { colour: '#ffae3d', colour2: null, scale: 25, form: 'ring', pattern: 'geometric', cells: 18, flow: 1, grow: 1, strands: 1, motes: 1, mist: 1, skin: 1 }, made: ['form', 'pattern', 'cells', 'strands', 'motes', 'mist', 'skin', 'height', 'path', 'whole', 'to', 'position', 'direction'], byScale: true, byLength: true,
    build(h) {
      const o = h.options, s = o.scale, R = K.rng(8800 + o.seed), small = lite(), form = FORM[o.form] ? o.form : (console.error('EFFECTS.magic: no form ' + o.form), 'ring'), pat = { strands: 0, lattice: 1, geometric: 2, waves: 3 }[o.pattern] ?? (console.error('EFFECTS.magic: no pattern ' + o.pattern), 2), G = h.G = { fxGo: u(0), fxGrow: u(1) }, n = Math.max(3, Math.round(o.cells)), cell = 2 * PI / n;
      const nu = small ? 72 : 144, H = form === 'column' ? (o.height || s * 2.6) / s : form === 'stream' ? (o.to ? h.length : (o.height || s * 12) / s) : 1; h.H = H; h.form = form; let geo = null, bar = false; const lines = [], N = Math.round((small ? 14 : 34) * o.strands), curve = h.curve = form === 'stream' ? way(h, H, R) : null, frames = curve && curve.computeFrenetFrames(small ? 60 : 120);
      const line = (f, k, w, id) => { const p = []; for (let i = 0; i <= k; i++) p.push(...f(i / k)); lines.push({ p, w, id, k: .5 + .7 * R() }); }, wide = () => .007 + .02 * R() ** 2;
      if (form === 'ring') {
        const band = (r, tall, tilt, about, tag, flatOne) => { const Q = new T.Quaternion().setFromAxisAngle(V(Math.cos(about), 0, Math.sin(about)), tilt); return sheet(nu, 2, (x, y) => { const t = x * 2 * PI, k = (y - .5) * tall; return a.set(Math.cos(t) * (flatOne ? r + k : r), flatOne ? 0 : k, Math.sin(t) * (flatOne ? r + k : r)).applyQuaternion(Q).toArray(); }, n, tall / cell / r < .8 ? 1 : Math.max(1, Math.round(tall / cell / r)), tag); };
        geo = join([band(1 - cell * .5, cell, 0, 0, 0, true), band(.86, cell * .72, .42, .6 + o.seed, 1), band(.98, cell * .55, -.62, 2.1 + o.seed, 2)]);
        for (let i = 0; i < N; i++) { const r = .82 + .3 * R(), t0 = R() * 2 * PI, l = 1.2 + 3.6 * R(), lift = (R() - .5) * .16, tip = (R() - .5) * .26, w = wide(); line(x => { const t = t0 + x * l; return [Math.cos(t) * r, lift + Math.sin(t * 1 + i) * tip, Math.sin(t) * r]; }, 48, w, i); }
      } else if (form === 'column') {
        geo = join([sheet(nu, 24, (x, y) => [Math.cos(x * 2 * PI), y * H, Math.sin(x * 2 * PI)], n, Math.max(1, Math.round(H / cell)), 0)]);
        for (let i = 0; i < N; i++) { const r = 1 + .16 * R(), t0 = R() * 2 * PI, l = (.8 + 1.8 * R()) * (R() < .25 ? -1 : 1), y0 = R() * .5 * H, y1 = Math.min(H * 1.04, y0 + H * (.3 + .5 * R())), w = wide(); line(x => { const t = t0 + x * l; return [Math.cos(t) * r, mix(y0, y1, x), Math.sin(t) * r]; }, 48, w, i); }
      } else if (form === 'field') {
        if (pat === 1) {   // a net of triangles that has no poles
          const g = new T.IcosahedronGeometry(1, small ? 5 : clamp(Math.round(n / 3), 2, 12)), P = g.attributes.position, c = [], e = [], B = []; for (let i = 0; i < P.count; i++) { const f = i - i % 3, y = (P.getY(f) + P.getY(f + 1) + P.getY(f + 2)) / 3; c.push((P.getX(f) + P.getX(f + 1) + P.getX(f + 2)) * 4.1 + .013, (P.getZ(f) + P.getZ(f + 1) + P.getZ(f + 2)) * 4.1 + y * 7.7); e.push(P.getY(i), 3); B.push(i % 3 === 0 ? 1 : 0, i % 3 === 1 ? 1 : 0, i % 3 === 2 ? 1 : 0); }
          g.setAttribute('aC', new T.Float32BufferAttribute(c, 2)); g.setAttribute('aE', new T.Float32BufferAttribute(e, 2)); g.setAttribute('aB', new T.Float32BufferAttribute(B, 3)); geo = g; bar = true;
        } else geo = join([sheet(nu, small ? 24 : 48, (x, y) => { const f = (o.whole ? mix(-.5, .5, y) : y * .5) * PI, t = x * 2 * PI; return [Math.cos(t) * Math.cos(f), Math.sin(f), Math.sin(t) * Math.cos(f)]; }, n, Math.round(n / (o.whole ? 2 : 4)), 3)]);
        for (let i = 0; i < N; i++) { const A = V(R() - .5, o.whole ? R() - .5 : R() * .5, R() - .5).normalize(), B = V(R() - .5, o.whole ? R() - .5 : R() * .8, R() - .5).normalize(), r = 1.01 + .06 * R(), w = wide(); line(x => a.copy(A).lerp(B, x).normalize().multiplyScalar(r).toArray(), 40, w, i); }
      } else {
        const M = small ? 60 : 120, c = curve.getPoints(M), F = frames, at = (t, ang, r, out) => { const i = clamp(t) * M, k = Math.min(M - 1, Math.floor(i)), f = i - k; out.copy(c[k]).lerp(c[k + 1], f); a.copy(F.normals[k]).lerp(F.normals[k + 1], f); b.copy(F.binormals[k]).lerp(F.binormals[k + 1], f); return out.addScaledVector(a, Math.cos(ang) * r).addScaledVector(b, Math.sin(ang) * r); }; h.at = at; const v = V();
        geo = join([sheet(small ? 24 : 40, small ? 60 : 120, (x, y) => at(clamp(y, 0, 1), x * 2 * PI, .42 + .5 * Math.sin(PI * clamp(y)) ** .6, v).toArray(), Math.max(3, Math.round(n / 3)), Math.max(2, Math.round(curve.getLength() / (2 * PI) * n / 3)), 4)]);
        for (let i = 0; i < Math.round(N * 1.7); i++) { const t0 = R() * 2 * PI, l = (R() - .3) * 7, r = .12 + 1. * R() ** .7, y0 = R() * .35, y1 = 1 - R() * .3, w = wide() * 1.7; line(x => { const y = mix(y0, y1, x); return at(y, t0 + x * l, r * (.45 + .55 * Math.sin(PI * y)), v).toArray(); }, 70, w, i); }
      }
      if (o.skin > 0) {
        const m = shader(h, 'Energy surface', `attribute vec2 aC, aE; varying vec2 vC, vE; varying vec3 vN, vM, vB, vP; uniform float fxGo;
          #ifdef FX_BAR
          attribute vec3 aB;
          #endif
          void main() { vC = aC; vE = aE; vB = vec3( 0. ); vP = position;
          #ifdef FX_BAR
            vB = aB;
          #endif
            vec3 p = position; if ( aE.y < 2.5 && aE.y >= 0. ) { float t = fxGo * ( aE.y < .5 ? .06 : aE.y < 1.5 ? -.11 : .085 ) * ${form === 'ring' ? '1.' : '0.'}, c = cos( t ), s = sin( t ); p.xz = mat2( c, s, - s, c ) * p.xz; }
            vN = normalize( ( modelViewMatrix * vec4( normal, 0. ) ).xyz ); vec4 mv = modelViewMatrix * vec4( p, 1. ); vM = mv.xyz; vFar = - mv.z; gl_Position = projectionMatrix * mv; ${LOGV} }`,
          `varying vec2 vC, vE; varying vec3 vN, vM, vB, vP; uniform float fxGo, fxGrow, fxSkin; ${PATTERN}
          void main() { ${TAIL}
            #if FX_FORM == 2
              if ( vE.x < - .015 && FX_WHOLE == 0 ) discard;
            #endif
            float f = 1. - abs( dot( normalize( vN ), normalize( vM ) ) ), v = vE.x, edge = 1., rim = 0., g = fxGrow * 1.15;
            #if FX_FORM == 0
              edge = 1.; g = 9.; edge *= smoothstep( fract( vC.x / ${n.toFixed(1)} ) - .03, fract( vC.x / ${n.toFixed(1)} ), fxGrow * 1.03 ); rim = ( 1. - smoothstep( 0., .06, min( v, 1. - v ) ) ) * .5;
            #elif FX_FORM == 1
              edge = smoothstep( 1., .45, v ); rim = pow( f, 4. ) * .5 + exp( - v * 34. ) * .9;
            #elif FX_FORM == 2
              edge = mix( .5, 1., smoothstep( 0., .5, f ) ) * ( v > .9 && FX_PAT != 1 ? smoothstep( 1., .93, v ) : 1. ); rim = pow( f, 3.5 ) * .8 + ( FX_WHOLE == 0 ? exp( - max( v, 0. ) * 30. ) * .9 : 0. );
            #else
              edge = smoothstep( 0., .12, v ) * smoothstep( 1., .82, v ) * .6; rim = pow( f, 3. ) * .25 * edge;
            #endif
            float show = smoothstep( g + .001, g - .12, v ), lead = exp( - pow( ( v - g + .06 ) * 22., 2. ) ) * step( fxGrow, .995 ); vec2 k = pattern( vC, vB ) * edge * show; k.x = min( k.x, 1.6 ); float turn = .3 + 1.1 * smoothstep( .25, .75, n3( vP * .24 + vec3( 0., - fxGo * .02, fxSeed ) ).r ); k *= turn * fxSkin; rim = ( rim * show + lead ) * fxSkin;
            vec3 c = hotC( fxC, .3 * k.x * ( 1. - .8 * fxDay ) ) * k.x * mix( .62, .78, fxDay ) + fxC2 * k.y * .4 + fxC2 * rim * mix( .55, .9, fxDay ); put( c * fxI, ( k.x * mix( .3, 1.1, fxDay ) + k.y * mix( .1, .5, fxDay ) + rim * mix( .15, .6, fxDay ) ) * min( fxI, 1. ) ); ${OUT} }`, { ...G, fxSkin: u(o.skin) }, { side: T.DoubleSide });
        m.defines = { FX_PAT: pat, FX_FORM: { ring: 0, column: 1, field: 2, stream: 3 }[form], FX_WHOLE: o.whole ? 1 : 0, ...(bar ? { FX_BAR: 1 } : {}) }; h.sheet = part(h, new T.Mesh(geo, m), 6); h.sheet.frustumCulled = false;
      }
      if (lines.length) {
        h.lines = ribbon(h, 'Energy strands', { order: 7, min: 1.5, uniforms: G, pars: 'uniform float fxGo, fxGrow;', vert: 'float a1 = aR.z * 5.3 + aK.y * 2.4 - fxGo * .31, a2 = aR.z * 11.7 + aK.y * 5.1 - fxGo * .53; p += ( vec3( sin( a1 ), sin( a1 * .83 + 1.7 ), cos( a1 * 1.13 ) ) + .38 * vec3( sin( a2 ), cos( a2 * .91 ), sin( a2 * 1.07 + 2. ) ) ) * .05; vK.x = p.y;',
          frag: `float d = abs( vR.x ), g = 1. - d, ends = smoothstep( 0., .12, vR.z ) * smoothstep( 1., .7, vR.z ), run = n3( vec3( vR.z * .55 - fxGo * .12, vK.y * .273, fxSeed ) ).r, k = smoothstep( .34, .72, run ) * ends * vR.w * mix( .55, 1., vK.z ) * smoothstep( fxGrow + .02, fxGrow - .1, vR.z * .9 ), core = smoothstep( .62, 1., g ); g *= g;
            put( ( hotC( fxC2, .55 * ( 1. - .75 * fxDay ) ) * core * mix( 1.1, .7, fxDay ) + fxC2 * g * mix( .8, .55, fxDay ) ) * k * fxI, ( core * mix( .3, .95, fxDay ) + g * .75 * fxDay ) * k * min( fxI, 1. ) ); ${OUT}` }); h.lines.fill(lines);
      }
      const nm = Math.round((small ? 90 : 260) * o.motes); if (nm) {
        const g = quad(), at = [], r = []; for (let i = 0; i < nm; i++) { const t = R() * 2 * PI, e = 1 + (R() - .5) * .35; if (form === 'stream') h.at(R(), t, .2 + 1.1 * R(), b); else if (form === 'field') b.set(R() - .5, R() * .5, R() - .5).normalize().multiplyScalar(e); else b.set(Math.cos(t) * e, form === 'column' ? R() * H : (R() - .5) * .35, Math.sin(t) * e); at.push(b.x, b.y, b.z); r.push(R(), R(), R(), R()); }
        g.setAttribute('aAt', new T.InstancedBufferAttribute(new Float32Array(at), 3)); g.setAttribute('aM', new T.InstancedBufferAttribute(new Float32Array(r), 4)); g.instanceCount = nm;
        const m = part(h, new T.Mesh(g, shader(h, 'Energy motes', `attribute vec3 aAt; attribute vec4 aM; varying vec2 vQ; varying float vL; uniform float fxGo; void main() { vQ = position.xy; float l = fract( aM.x + fxGo * ( .03 + .05 * aM.y ) ), s = length( modelViewMatrix[ 0 ].xyz ); vec3 p = aAt + vec3( 0., l * .3 - .1, 0. ) + ( vec3( n3( aAt * .7 + fxGo * .01 ).rg, aM.z ) - .5 ) * .25; vL = sin( l * 3.14 ) * ( .5 + .5 * aM.w );
          vec4 mv = modelViewMatrix * vec4( p, 1. ); mv.xy += position.xy * max( s * ( .004 + .011 * aM.z * aM.z ), - mv.z * fxPx * 1.6 ); vFar = - mv.z; gl_Position = projectionMatrix * mv; ${LOGV} }`,
          `varying vec2 vQ; varying float vL; uniform float fxGrow; void main() { ${TAIL} float r = length( vQ ); if ( r > 1. ) discard; float e = 1. - r, k = vL * fxGrow, c = smoothstep( .45, 1., e ); put( ( hotC( fxC, .7 ) * c * 1.4 + fxC * e * e * .5 ) * k * fxI, ( c + e * e * .4 * fxDay ) * k * min( fxI, 1. ) ); ${OUT} }`, G)), 7); m.frustumCulled = false;
      }
      if (o.mist > 0 && form !== 'stream') {
        h.mist = volume(h, 'Energy mist', { steps: small ? 2 : 3, order: 5, uniforms: { ...G, fxMist: u(o.mist) }, pars: 'uniform float fxGo, fxGrow, fxMist;', field: `vec4 field( vec3 p, float far ) {
            float r = length( p.xz ), y = p.y; vec4 n = n3( p * .55 + vec3( 0., - fxGo * .03, 0. ) + fxSeed ), m = n3( p * 1.6 + vec3( fxGo * .02, - fxGo * .05, 0. ) ); float l = smoothstep( .42, .82, n.r * .65 + m.g * .4 ), k;
            ${form === 'ring' ? 'k = exp( - pow( ( r - .93 ) * 6., 2. ) - pow( y * 6.5, 2. ) );' : form === 'column' ? `k = exp( - pow( ( r - 1. ) * 7., 2. ) ) * smoothstep( ${(H * .95).toFixed(3)}, 0., y ) + .7 * exp( - y * 7. ) * smoothstep( 1.25, .9, r ) * smoothstep( .2, .9, r );` : 'float d = length( p ); k = exp( - pow( ( d - .98 ) * 8., 2. ) ) + .5 * exp( - abs( y ) * 9. ) * smoothstep( 1.2, .95, r ) * smoothstep( .4, .95, r );'}
            k *= l * fxMist * fxGrow * fxI; if ( k < .003 ) return vec4( 0. ); return vec4( ( fxC2 * 1.1 + fxC * .5 * l ) * k * mix( .85, 1.9, fxDay ), k * mix( .5, 2.6, fxDay ) ); }` });
        h.mist.box(1.32, form === 'ring' ? -.4 : form === 'column' ? 0 : o.whole ? -1.25 : 0, form === 'ring' ? .4 : form === 'column' ? H : 1.28);
      } else h.mist = null;
      h.flare = form === 'stream' ? flares(h, 2) : null;
    },
    run(h, t) {
      const o = h.options, I = h.U.fxI.value, grow = clamp(o.grow); h.G.fxGo.value = t * 2 * o.flow + 40; h.G.fxGrow.value = grow; const beat = 1 + .06 * Math.sin(t * 2.1 + o.seed);
      if (h.form === 'stream') { const p = h.curve.getPoint(0), e = h.curve.getPoint(1); h.flare.put([{ at: p, size: .95 * beat, k: .55 * I * Math.min(1, grow * 8), hot: .5, rays: .8 }, { at: e, size: 1.25 * beat, k: .7 * I * ss(.9, 1, grow), hot: .6, rays: .9, seed: 5 }]); h.light(0, e, 3 * I * ss(.9, 1, grow) * beat, 9); }
      else h.light(0, a.set(0, h.form === 'column' ? h.H * .3 : h.form === 'field' ? .45 : .12, 0), (h.form === 'ring' ? 2 : 2.4) * I * grow * beat, h.form === 'column' ? 2.6 : 2.2);
    },
  });
  // The way of a stream, in its own frame: the points given, or an easy sway from its start to its end.
  function way(h, L, R) {
    const o = h.options; let p; if (o.path?.length > 1) { h.group.updateWorldMatrix(true, false); const inv = h.group.matrixWorld.clone().invert(), up = o.parent ? o.parent.matrixWorld : new T.Matrix4(); p = o.path.map(q => vec(q).applyMatrix4(up).applyMatrix4(inv)); }
    else { const s = Math.min(1.6, L * .09), t = R() * 6.28; p = [0, .25, .5, .75, 1].map((k, i) => V(Math.cos(t + i * 1.7) * s * Math.sin(PI * k), k * L, Math.sin(t + i * 1.7) * s * Math.sin(PI * k))); }
    return new T.CatmullRomCurve3(p, false, 'centripetal');
  }
})();
