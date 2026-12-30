// 616 | effects that stand by themselves in any scene: lightning, ground impacts, whirlwinds, plasma beams, glowing plated
// metal and large magical energy. This file has what they share; the effects are in three files loaded after it:
//   core/effects-bolt.js    EFFECTS.lightning  EFFECTS.plasma
//   core/effects-ground.js  EFFECTS.shock      EFFECTS.wind
//   core/effects-energy.js  EFFECTS.metal      EFFECTS.magic
// An event scene lists 'core/effects.js' and the files it uses before its own in NEED (engine.js). dev/effects.html shows them.
//
//   const e = EFFECTS.lightning(S, { position: [0, 40, 0], to: [6, 0, 2] });
//   const e = EFFECTS.plasma(S, { position: [0, 2, 0], direction: [1, 0, 0], scale: 30, colour: '#58c8ff' });
//   const e = EFFECTS.shock(S, { position: [0, 0, 0], scale: 25, ground: (x, z) => heightAt(x, z) });
//   const e = EFFECTS.wind(S, { position: [0, 0, 0], scale: 120, form: 'tornado' });
//   const e = EFFECTS.magic(S, { position: [0, 0, 0], scale: 40, form: 'column', pattern: 'lattice' });
//   const e = EFFECTS.metal(S, { object: mesh, position: [0, 0, 0], direction: [0, 1, 0], scale: .5 });
//
// Options every effect takes (all have defaults; three numbers or a Vector3 for a place or a direction)
//   position   where it is: the start of a bolt, beam or stream, the point of an impact, the foot of a whirlwind or column
//   direction  which way it goes, any length: along a bolt or a beam, out of the ground for an impact, up the axis of the others
//   to         instead of direction: the point it reaches (lightning, plasma, magic streams)
//   intensity  0 nothing (plain metal for metal), 1 as designed, 2 at its strongest
//   scale      its size in metres: length of a bolt or beam, radius of an impact, height of a whirlwind, radius of magic, size of a
//              metal plate. With `to` the points give the length and scale only the thickness (default: that of its length)
//   seed       another number, another shape of the same thing
//   colour     the light it gives (also spelled color); each effect says what it colours
//   time       seconds added to the scene's clock. Left out, an effect with a beginning (an impact, a strike) sets itself so that
//              the scene's still (S.still) shows it at its best second; any other starts at 0
//   lights     how many real lights it may use. They come from a pool: a scene never has more than EFFECTS.maxLights of them
//   parent     an Object3D to hang it in, instead of the scene (places and directions are then in its frame)
// What comes back: { group, options, stats, set({ any option }), update(t), dispose() }
//   set() may be called at any time, in a still too: the picture is drawn again. What changes the shape (seed, ground, target, ...)
//   makes the parts anew, some milliseconds. dispose() takes everything out and gives its lights back.
//
// Frozen moments. All of it is worked out from t and the seed, never from the frame before: update(6) gives the same picture as
// a hundred small steps up to 6, so a still (engine.js freeze), a loop and a slider agree. Nothing here flashes the whole
// picture more than twice a second (lightning's `rate` is held to that), and with reduced motion the engine's clock stands still.
//
// Daylight. Light added to a bright sky is not seen. Everything here is drawn as light plus cover, in one blend: by day the glow
// also hides some of what is behind it, so its colour stays. How much is read from the scene's own sun and sky.
//
// How it is made. An effect lives in its own frame: +y is its direction, its scale is 1. Lines are ribbons that turn to the
// camera and never get thinner than about a pixel. Dust, wind and mist are fields of density, drawn as slices through the
// field from back to front, each slice adding up its own stretch of the way: so things standing in the dust are half hidden by it.
window.EFFECTS = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lite = () => !!window.LOOK && LOOK.state.tier !== 'full', u = value => ({ value });
  // The turn that takes +y to a direction. Close to straight down the short way round is lost in rounding, so it starts from there.
  const DOWN = V(0, -1, 0), half = new T.Quaternion(1, 0, 0, 0), turn = (d, q = new T.Quaternion()) => d.y > -.99 ? q.setFromUnitVectors(UP, d) : q.setFromUnitVectors(DOWN, d).multiply(half);
  const vec = (a, d) => a == null ? d && d.clone() : a.isVector3 ? a.clone() : Array.isArray(a) ? V(+a[0] || 0, +a[1] || 0, +a[2] || 0) : V(a.x, a.y, a.z);

  // ---------- noise: one repeating block. Red and green soft, two of a kind; blue ridges; alpha fine
  let block = null;
  function noise() {
    if (block) return block;
    const n = lite() ? 48 : 64, data = new Uint8Array(n * n * n * 4), R = K.rng(6160);
    // A lattice of p values a side, read smoothly at n points a side, worked out one axis at a time.
    const field = p => {
      let a = new Float32Array(p * p * p), dims = [p, p, p]; for (let i = 0; i < a.length; i++) a[i] = R();
      for (let axis = 0; axis < 3; axis++) {
        const to = dims.slice(); to[axis] = n; const b = new Float32Array(to[0] * to[1] * to[2]), step = [1, dims[0], dims[0] * dims[1]][axis];
        for (let z = 0, o = 0; z < to[2]; z++) for (let y = 0; y < to[1]; y++) for (let x = 0; x < to[0]; x++, o++) {
          const c = [x, y, z], f = c[axis] / n * p, i = Math.floor(f); let k = f - i; k = k * k * (3 - 2 * k); c[axis] = 0; const base = c[0] + c[1] * dims[0] + c[2] * dims[0] * dims[1];
          b[o] = a[base + i % p * step] * (1 - k) + a[base + (i + 1) % p * step] * k;
        }
        a = b; dims = to;
      }
      return a;
    };
    const sum = (list) => { const f = list.map(([p, k]) => [field(p), k]); return i => { let s = 0; for (const [a, k] of f) s += a[i] * k; return s; }; };
    const r = sum([[4, .52], [8, .3], [16, .18]]), g = sum([[4, .52], [8, .3], [16, .18]]), b1 = field(6), b2 = field(12), a = sum([[12, .5], [24, .5]]);
    for (let i = 0; i < n * n * n; i++) {
      data[i * 4] = clamp((r(i) - .5) * 1.7 + .5) * 255; data[i * 4 + 1] = clamp((g(i) - .5) * 1.7 + .5) * 255;
      data[i * 4 + 2] = clamp(1 - Math.abs(b1[i] - .5) * 2.6 - Math.abs(b2[i] - .5) * .9) * 255; data[i * 4 + 3] = clamp((a(i) - .5) * 1.5 + .5) * 255;
    }
    const t = new T.Data3DTexture(data, n, n, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping;
    t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true;
    return block = K.shared(t);
  }
  // The same block read on this side, as the GPU reads it: channel c at a point in tiles, 0 to 1.
  function readNoise(x, y, z, c) {
    const { data, width: n } = noise().image; x = (x - Math.floor(x)) * n - .5; y = (y - Math.floor(y)) * n - .5; z = (z - Math.floor(z)) * n - .5; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = x - i, t = y - j, r = z - k, w = v => (v + n) % n;
    let sum = 0; for (let q = 0; q < 8; q++) { const a = q & 1, b = q >> 1 & 1, d = q >> 2; sum += data[(w(i + a) + w(j + b) * n + w(k + d) * n * n) * 4 + c] * (a ? s : 1 - s) * (b ? t : 1 - t) * (d ? r : 1 - r); } return sum / 255;
  }

  // ---------- shader parts
  const GLSL = `
    precision highp sampler3D;
    uniform sampler3D fxN; uniform float fxT, fxI, fxDay, fxPx, fxSeed; uniform vec3 fxC, fxC2;
    vec4 n3( vec3 p ) { return textureLod( fxN, p, 0. ); }
    // Light of a colour at a heat: 0 the colour itself, 1 white at the core.
    vec3 hotC( vec3 c, float k ) { return c * ( 1.1 + 1.6 * k ) + vec3( 1. ) * k * k * 3.4; }`;
  // Light in linear scene units, multiplied by its cover, over what is there: one draw can both hide and add.
  const OVER = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true, fog: true };
  const FOG = () => ({ fogColor: u(new T.Color(0)), fogNear: u(1e6), fogFar: u(2e6), fogDensity: u(0) });
  const VS = '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying float vFar;\n' + GLSL, LOGV = '\n#include <logdepthbuf_vertex>\n';
  const FS = `#include <common>
    #include <logdepthbuf_pars_fragment>
    ${GLSL}
    uniform vec3 fogColor; uniform float fogNear, fogFar; varying float vFar;
    void put( vec3 c, float a ) { a = clamp( a, 0., 1. ); gl_FragColor = vec4( mix( c, fogColor * a, smoothstep( fogNear, fogFar, vFar ) ), a ); }`;
  const TAIL = '\n#include <logdepthbuf_fragment>\n';
  const shader = (h, name, vertex, fragment, uniforms = {}, over = {}) => {
    const m = new T.ShaderMaterial({ ...OVER, ...over, uniforms: { ...FOG(), ...h.U, ...uniforms }, vertexShader: VS + vertex, fragmentShader: FS + fragment }); m.name = name; return m;
  };
  const size = new T.Vector2();
  // Every part of an effect: not joined with other meshes (lib.js batch), no contact shadow, its pixel size kept.
  function part(h, m, order = 6) {
    m.name = m.name || m.material.name; m.userData.keep = m.userData.noContact = true; m.renderOrder = order;
    m.onBeforeRender = (r, s, cam) => { h.U.fxPx.value = 2 / (cam.projectionMatrix.elements[5] * Math.max(1, r.getDrawingBufferSize(size).y)); };
    h.group.add(m); h.parts.push(m); return m;
  }
  const quad = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

  // ---------- ribbons: lines with a width, turned to the camera
  // channel: { p: [x, y, z, ...], w: half width or i => width, k: strength or i => strength, u: [from, to] along it, kind, id }
  function ribbon(h, name, o) {
    const g = new T.BufferGeometry(), m = shader(h, name, `
      attribute vec3 aDir; attribute vec4 aR; attribute vec2 aK; varying vec4 vR; varying vec3 vK; uniform float fxMin;
      ${o.pars || ''}
      void main() {
        vec3 p = position, dir = aDir; float w = aR.y, on = 1.; vR = aR; vK = vec3( aK, 1. );
        { ${o.vert || ''} }
        float s = length( modelViewMatrix[ 0 ].xyz ); vec4 mv = modelViewMatrix * vec4( p, 1. ); vec3 t = ( modelViewMatrix * vec4( dir, 0. ) ).xyz, side = cross( t, mv.xyz ); float l = length( side );
        side = l > 1e-4 * length( t ) * length( mv.xyz ) ? side / l : vec3( 1., 0., 0. );
        float full = w * s, thin = fxMin * fxPx * max( - mv.z, 0. ), got = max( full, thin ); vK.z = clamp( full / max( got, 1e-6 ), 0., 1. );
        mv.xyz += side * aR.x * got; vFar = - mv.z; gl_Position = on > 0. ? projectionMatrix * mv : vec4( 2., 2., 2., 1. ); ${LOGV}
      }`, `varying vec4 vR; varying vec3 vK; ${o.pars || ''} ${o.fpars || ''}
      void main() { ${TAIL} ${o.frag} }`, { fxMin: u(o.min ?? 1.5), ...o.uniforms }, { side: T.DoubleSide, ...o.over });
    const mesh = part(h, new T.Mesh(g, m), o.order ?? 7); mesh.frustumCulled = false;
    let cap = 0, A = null;
    mesh.fill = list => {
      let nv = 0, ni = 0; for (const c of list) { nv += c.p.length / 3 * 2; ni += (c.p.length / 3 - 1) * 6; }
      if (nv > cap) {
        cap = Math.ceil(nv * 1.3); A = { p: new Float32Array(cap * 3), d: new Float32Array(cap * 3), r: new Float32Array(cap * 4), k: new Float32Array(cap * 2), i: new Uint32Array(cap * 3) };
        g.dispose(); for (const [n, a, s] of [['position', A.p, 3], ['aDir', A.d, 3], ['aR', A.r, 4], ['aK', A.k, 2]]) g.setAttribute(n, new T.BufferAttribute(a, s).setUsage(T.DynamicDrawUsage)); g.setIndex(new T.BufferAttribute(A.i, 1).setUsage(T.DynamicDrawUsage));
      }
      let v = 0, e = 0;
      for (const c of list) {
        const n = c.p.length / 3, P = c.p, [u0, u1] = c.u || [0, 1];
        for (let i = 0; i < n; i++) {
          const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3; let x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
          const t = n > 1 ? i / (n - 1) : 0, w = typeof c.w === 'function' ? c.w(t) : c.w, k = typeof c.k === 'function' ? c.k(t) : c.k ?? 1;
          for (const s of [-1, 1]) {
            A.p[v * 3] = P[i * 3]; A.p[v * 3 + 1] = P[i * 3 + 1]; A.p[v * 3 + 2] = P[i * 3 + 2]; A.d[v * 3] = x; A.d[v * 3 + 1] = y; A.d[v * 3 + 2] = z;
            A.r[v * 4] = s; A.r[v * 4 + 1] = w; A.r[v * 4 + 2] = mix(u0, u1, t); A.r[v * 4 + 3] = k; A.k[v * 2] = c.kind || 0; A.k[v * 2 + 1] = c.id || 0; v++;
          }
          if (i) { const q = v - 4; A.i[e++] = q; A.i[e++] = q + 1; A.i[e++] = q + 2; A.i[e++] = q + 1; A.i[e++] = q + 3; A.i[e++] = q + 2; }
        }
      }
      for (const n in g.attributes) g.attributes[n].needsUpdate = true; if (g.index) g.index.needsUpdate = true; g.setDrawRange(0, e); mesh.tris = e / 3; mesh.visible = e > 0; return mesh;
    };
    return mesh;
  }

  // ---------- flares: round lights with rays, a few in one draw. list: [{ at, size, k: strength, hot: 0 to 1, rays: 0 to 1 }]
  function flares(h, max, order = 8) {
    const g = quad(), at = new Float32Array(max * 4), k = new Float32Array(max * 4); g.setAttribute('aAt', new T.InstancedBufferAttribute(at, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('aF', new T.InstancedBufferAttribute(k, 4).setUsage(T.DynamicDrawUsage));
    const m = part(h, new T.Mesh(g, shader(h, 'Effect flare', `attribute vec4 aAt, aF; varying vec2 vQ; varying vec4 vF;
      void main() { vQ = position.xy; vF = aF; float s = length( modelViewMatrix[ 0 ].xyz ); vec4 mv = modelViewMatrix * vec4( aAt.xyz, 1. ); float r = max( aAt.w * s, - mv.z * fxPx * 3. );
        mv.xyz *= 1. - min( .5, r * .22 / max( - mv.z, 1e-3 ) ); mv.xy += position.xy * r; vFar = - mv.z; gl_Position = aF.x > 0. ? projectionMatrix * mv : vec4( 2., 2., 2., 1. ); ${LOGV} }`,
      `varying vec2 vQ; varying vec4 vF;
      void main() { ${TAIL}
        float r = length( vQ ), a = atan( vQ.y, vQ.x ); if ( r > 1. ) discard; float e = 1. - r;
        vec2 d = vQ / max( r, 1e-3 ); float n = n3( vec3( d * .55 + vF.w, fxT * .5 + vF.w * 3. ) ).b, fine = n3( vec3( d * 1.7 + vF.w * 2., fxT * .9 ) ).a;
        float ray = pow( clamp( n * .7 + fine * .5, 0., 1. ), 3. ) * vF.z, core = exp( - r * r * 90. ), body = exp( - r * mix( 9., 4.2, ray ) ) * e;
        vec3 c = hotC( fxC, vF.y ) * ( core * 2.2 + body * .95 + e * e * e * .05 ) * vF.x;
        put( c, ( core + body * mix( .15, .8, fxDay ) ) * min( vF.x, 1. ) );
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`)), order); m.frustumCulled = false;
    m.put = list => { list.slice(0, max).forEach((f, i) => { at.set([f.at.x, f.at.y, f.at.z, f.size], i * 4); k.set([f.k, f.hot ?? .8, f.rays ?? .5, (f.seed || i) * .37], i * 4); }); g.instanceCount = Math.min(max, list.length); g.attributes.aAt.needsUpdate = g.attributes.aF.needsUpdate = true; m.visible = list.some(f => f.k > 0); };
    return m;
  }

  // ---------- volumes: a field of density in a cylinder of the effect's frame, seen from anywhere, inside it too
  // clip: GLSL that may shorten the stretch t0 to t1 of the way vO + d * t (to the ground: a slice then spends no sample under it).
  // field: GLSL with  vec4 field( vec3 p, float far )  giving light (rgb, for one unit of way through full density) and density (a, per unit).
  function volume(h, name, o) {
    const K0 = lite() ? 6 : 12, K1 = o.steps || (lite() ? 2 : 3), g = quad(), box = u(new T.Vector3(1, 0, 1)); g.setAttribute('aK', new T.InstancedBufferAttribute(Float32Array.from({ length: K0 }, (_, i) => K0 - 1 - i), 1)); g.instanceCount = K0;
    const m = shader(h, name, `attribute float aK; uniform vec3 fxBox; varying vec3 vP, vO; varying float vZ;
      void main() {
        float s = length( modelViewMatrix[ 0 ].xyz ), L = ( fxBox.z - fxBox.y ) * .5 * s, R = fxBox.x * s; vec3 c = ( modelViewMatrix * vec4( 0., ( fxBox.y + fxBox.z ) * .5, 0., 1. ) ).xyz, a = modelViewMatrix[ 1 ].xyz / s;
        float D = abs( a.z ) * L + R * sqrt( max( 0., 1. - a.z * a.z ) ), near = projectionMatrix[ 3 ][ 2 ] / ( projectionMatrix[ 2 ][ 2 ] - 1. ) * 1.05, z0 = max( - c.z - D, near ), z1 = - c.z + D;
        float n = ${K0.toFixed(1)}, za = mix( z0, z1, aK / n ), zb = mix( z0, z1, ( aK + 1. ) / n ), f = length( a.xy ), more = ( 1. - za / zb ) * ( length( c.xy ) + L + R ); vec2 d = f > 1e-4 ? a.xy / f : vec2( 1., 0. );
        vec2 xy = c.xy + d * position.y * ( L * f + R * abs( a.z ) + more ) + vec2( d.y, - d.x ) * position.x * ( R + more );
        vec4 v = vec4( xy, - za, 1. ); mat4 I = inverse( modelViewMatrix ); vP = ( I * v ).xyz; vO = ( I * vec4( 0., 0., 0., 1. ) ).xyz; vZ = zb / za; vFar = za;
        gl_Position = z1 > near ? projectionMatrix * v : vec4( 2., 2., 2., 1. ); ${LOGV}
      }`, `uniform vec3 fxBox, fxSun, fxSunC, fxAmb; varying vec3 vP, vO; varying float vZ;
      ${o.pars || ''}
      ${o.field}
      void main() { ${TAIL}
        vec3 d = vP - vO; float t0 = length( d ), t1 = t0 * vZ; d /= t0;
        // the stretch of this slice that is in the cylinder
        float A = dot( d.xz, d.xz ), B = dot( vO.xz, d.xz ), C = dot( vO.xz, vO.xz ) - fxBox.x * fxBox.x, q = B * B - A * C; if ( q < 0. ) discard;
        if ( A > 1e-9 ) { q = sqrt( q ); t0 = max( t0, ( - B - q ) / A ); t1 = min( t1, ( - B + q ) / A ); } else if ( C > 0. ) discard;
        if ( abs( d.y ) > 1e-6 ) { float a = ( fxBox.y - vO.y ) / d.y, b = ( fxBox.z - vO.y ) / d.y; t0 = max( t0, min( a, b ) ); t1 = min( t1, max( a, b ) ); }
        ${o.clip || ''}
        if ( t1 <= t0 ) discard;
        float dt = ( t1 - t0 ) / ${K1.toFixed(1)}, left = 1., j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ); vec3 sum = vec3( 0. );
        for ( int i = 0; i < ${K1}; i++ ) { vec4 f = field( vO + d * ( t0 + dt * ( float( i ) + ${lite() ? '.4 + .2 * j' : '.3 + .4 * j'} ) ), t0 ); if ( f.a > 0. || f.r + f.g + f.b > 0. ) { float k = exp( - f.a * dt ); sum += left * f.rgb * ( f.a > 1e-3 ? ( 1. - k ) / f.a : dt ); left *= k; } }
        if ( left > .998 && max( sum.r, max( sum.g, sum.b ) ) < .002 ) discard;
        put( sum, 1. - left );
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`, { fxBox: box, fxSun: h.sun.dir, fxSunC: h.sun.col, fxAmb: h.sun.amb, ...o.uniforms });
    const mesh = part(h, new T.Mesh(g, m), o.order ?? 5); mesh.box = (r, y0, y1) => { box.value.set(r, y0, y1); g.boundingSphere = new T.Sphere(V(0, (y0 + y1) / 2, 0), Math.hypot(r, (y1 - y0) / 2)); }; mesh.box(1, 0, 1); return mesh;
  }

  // ---------- broken stone: the look of thrown rock and lifted ground, colours in the vertices
  function stone(h, colour, k = 1) {
    const m = new T.MeshStandardMaterial({ color: colour || '#ffffff', roughness: .94, metalness: 0, vertexColors: true, flatShading: true }); m.name = 'Broken stone'; m.userData.keep = true;
    m.onBeforeCompile = s => {
      s.uniforms.fxN = h.U.fxN; s.uniforms.fxGrain = { value: k };
      s.vertexShader = 'attribute vec3 aRest; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = aRest;\n #ifdef USE_INSTANCING\n vRest = aRest + instanceMatrix[ 0 ].xyz * 3.;\n #endif');
      s.fragmentShader = 'precision highp sampler3D; uniform sampler3D fxN; uniform float fxGrain; varying vec3 vRest;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec4 g1 = texture( fxN, vRest * fxGrain ), g2 = texture( fxN, vRest * fxGrain * 5.3 + .4 ); diffuseColor.rgb *= ( .72 + .5 * g1.r ) * ( .74 + .52 * g2.a );`);
    };
    m.customProgramCacheKey = () => 'fx-stone'; return m;
  }

  // ---------- real lights: few, and never thrown away, since a change of their number compiles every material again
  const API = { maxLights: 4 };
  function borrow(S, n) {
    const P = S._fxLights || (S._fxLights = []), out = [];
    for (const l of P) if (out.length < n && !l.userData.busy) out.push(l);
    while (out.length < n && P.length < API.maxLights) { const l = new T.PointLight('#fff', 0, 10, 1.6); l.name = 'Effect light'; P.push(l); S.add(l); out.push(l); }
    for (const l of out) l.userData.busy = true; return out;
  }
  // What the scene's own light is: for dust, and for how much a glow must hide by day to be seen.
  const c1 = new T.Color(), q1 = new T.Quaternion(), v1 = V(), v2 = V();
  function readAir(h) {
    const S = h.S; let sun = S.sunLight, sky = S.hemiLight;
    if (!sun && !sky && !h.looked) { h.looked = true; S.scene.traverse(o => { if (o.isDirectionalLight && !(S._fxSun?.intensity > o.intensity)) S._fxSun = o; if (o.isHemisphereLight || o.isAmbientLight) S._fxSky = S._fxSky || o; }); }
    sun = sun || S._fxSun; sky = sky || S._fxSky; const { dir, col, amb } = h.sun; amb.value.setRGB(.012, .012, .014); col.value.setRGB(0, 0, 0);
    if (sky) amb.value.add(c1.copy(sky.color).multiplyScalar(sky.intensity * .62));
    if (sun) { col.value.copy(sun.color).multiplyScalar(sun.intensity * .62); sun.getWorldPosition(v1); sun.target.getWorldPosition(v2); dir.value.copy(v1.sub(v2).normalize()).applyQuaternion(h.group.getWorldQuaternion(q1).invert()); }
    if (lite()) { amb.value.multiplyScalar(.8); col.value.multiplyScalar(.72); }
    const lum = c => c.r * .3 + c.g * .59 + c.b * .11; h.U.fxDay.value = clamp((lum(amb.value) + lum(col.value) - .4) / 1.4);
  }

  // ---------- the handle
  // def: { defaults, peak: the best second of an effect with a beginning (h => s), made: names of options that make the parts anew,
  //        build(h): parts, apply(h): options into uniforms, run(h, t): the effect at second t of its own clock }
  const COMMON = { position: [0, 0, 0], direction: [0, 1, 0], intensity: 1, seed: 1, lights: 1 };
  const own = (p, h) => {
    const q = { ...p }; if (q.color != null) { q.colour = q.color; delete q.color; }
    for (const k of ['position', 'to', 'normal']) if (q[k] != null) q[k] = vec(q[k]);
    if (q.direction != null) { q.direction = vec(q.direction); if (!(q.direction.lengthSq() > 1e-12)) q.direction.copy(UP); q.direction.normalize(); if (h && p.to === undefined) { if (h.options.to && p.normal === undefined) q.normal = null; q.to = null; } }
    for (const k of ['intensity', 'scale']) if (q[k] != null) { q[k] = +q[k]; if (!isFinite(q[k])) { console.error(`EFFECTS: ${k} is not a number`); delete q[k]; } }
    if (q.intensity != null) q.intensity = Math.max(0, q.intensity); if (q.scale != null) q.scale = Math.max(.01, q.scale); return q;
  };
  // A colour with its brightest channel at 1, so that intensity alone says how strong it is.
  const pure = (c, out) => { out.set(c); const m = Math.max(out.r, out.g, out.b, 1e-4); out.multiplyScalar(1 / m); return out; };
  function start(S, name, opts, def) {
    const t0 = performance.now(), o = { ...own({ ...COMMON, ...def.defaults }), ...own(opts || {}) }, group = new T.Group(); group.name = 'Effect: ' + name;
    const U = { fxN: u(noise()), fxT: u(0), fxI: u(1), fxDay: u(0), fxPx: u(.001), fxSeed: u(0), fxC: u(new T.Color()), fxC2: u(new T.Color()) };
    const h = { name, S, group, options: o, U, parts: [], lights: [], sun: { dir: u(V(0, 1, 0)), col: u(new T.Color()), amb: u(new T.Color()) }, asked: opts?.scale != null, length: 1, t: S.t || 0, stats: {} };
    const made = new Set(['seed', ...(def.made || [])]), gone = p => { p.parent?.remove(p); p.geometry?.dispose(); for (const m of [].concat(p.material || [])) m.dispose(); p.dispose?.(); };
    h.gone = gone;
    const place = () => {
      if (o.to) { v1.copy(o.to).sub(o.position); const l = v1.length(); if (l > 1e-6) { o.direction = v1.clone().divideScalar(l); if (!h.asked) o.scale = l; } h.length = Math.max(l, 1e-3) / o.scale; } else h.length = 1;
      if (!def.loose) { group.position.copy(o.position); turn(o.direction, group.quaternion); if (o.roll) group.quaternion.multiply(q1.setFromAxisAngle(UP, o.roll)); group.scale.setScalar(o.scale); }
      group.updateWorldMatrix(true, true);
    };
    const parts = () => { for (const p of h.parts) gone(p); h.parts.length = 0; h.keys = {}; def.build(h); h.stats.tris = 0; group.traverse(m => { const g = m.geometry; if (g) h.stats.tris += (g.index ? Math.min(g.index.count, g.drawRange.count) : g.attributes.position?.count || 0) / 3 * (m.count ?? (isFinite(g.instanceCount) ? g.instanceCount : 1)); }); };
    const apply = () => {
      U.fxI.value = o.intensity <= 1 ? o.intensity : 1 + (o.intensity - 1) * .7; U.fxSeed.value = (o.seed * .6180339) % 1 * 7; pure(o.colour, U.fxC.value); pure(o.colour2 || o.colour, U.fxC2.value); def.apply?.(h);
      group.visible = def.plain || o.intensity > 0;
    };
    // The second of its own clock: the scene's plus `time`; an effect with a beginning, left alone, peaks at the still.
    h.clock = t => t + (o.time ?? (def.peak ? def.peak(h) - (S.still ?? SC?.[S.key]?.still ?? 6) : 0));
    h.update = t => {
      if (h.dead) return h; h.t = t; if (o.parent) place(); const c = h.clock(t); U.fxT.value = c % 3600; readAir(h);
      for (const l of h.lights) l.intensity = 0; if (group.visible) def.run(h, c); return h;
    };
    // A light at a point of the effect's frame, k its strength, reach in the effect's own size.
    h.light = (i, at, k, reach, colour) => { const l = h.lights[i]; if (!l) return; l.position.copy(at).applyMatrix4(group.matrixWorld); l.intensity = Math.max(0, k); l.distance = Math.max(.5, reach * o.scale * group.parent.matrixWorld.getMaxScaleOnAxis()); l.color.copy(colour || U.fxC.value).lerp(c1.setRGB(1, 1, 1), .25); };
    h.set = (p = {}) => {
      if (h.dead) return h; const q = own(p, h); if (q.scale != null) h.asked = true; const again = Object.keys(q).some(k => made.has(k)), was = h.length; Object.assign(o, q); place();
      if (again || def.byLength && Math.abs(was - h.length) > 1e-6 || q.scale != null && def.byScale) { if (q.lights != null) { for (const l of h.lights) { l.intensity = 0; l.userData.busy = false; } h.lights = borrow(S, o.lights | 0); } parts(); }
      apply(); h.update(h.t); window.NYC?.redraw?.(); return h;
    };
    h.dispose = () => {
      if (h.dead) return; h.dead = true; def.done?.(h); for (const p of h.parts) gone(p); h.parts.length = 0; group.parent?.remove(group);
      for (const l of h.lights) { l.intensity = 0; l.userData.busy = false; } for (const list of [S.ups, S.live]) { const i = list ? list.indexOf(h.update) : -1; if (i >= 0) list.splice(i, 1); } window.NYC?.redraw?.();
    };
    made.add('lights'); if (o.parent) o.parent.add(group); else S.add(group);
    place(); h.lights = borrow(S, o.lights | 0); parts(); apply(); h.update(h.t); S.up(h.update); group.traverse(m => { if (m.material) S.own(m.material); if (m.geometry) S.own(m.geometry); });
    h.stats.ms = Math.round((performance.now() - t0) * 10) / 10; return h;
  }

  // ---------- a jagged way between two points, by halving: the shape of a bolt, a fork, a crack
  const n1 = V(), n2 = V();
  function jagged(a, b, steps, jag, R, flat) {
    let p = [a.clone(), b.clone()];
    for (let s = 1; s < steps; s *= 2) {
      const q = [p[0]];
      for (let i = 1; i < p.length; i++) {
        const A = p[i - 1], B = p[i], l = A.distanceTo(B), m = A.clone().lerp(B, .5 + (R() - .5) * .24); n1.copy(B).sub(A);
        n2.set(R() - .5, flat ? 0 : R() - .5, R() - .5); if (flat) { n1.y = 0; } n2.cross(n1); if (flat) n2.set(-n1.z, 0, n1.x).multiplyScalar(R() < .5 ? -1 : 1);
        if (n2.lengthSq() > 1e-12) m.addScaledVector(n2.normalize(), l * jag * (.35 + .9 * R())); q.push(m, B);
      }
      p = q;
    }
    return p;
  }
  const flat = p => { const a = new Array(p.length * 3); p.forEach((v, i) => { a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; }); return a; };

  // Points on the outside of an object, spread by area, in its own frame: { p, n }.
  function skin(object, count, seed) {
    object.updateWorldMatrix(true, true); const inv = object.matrixWorld.clone().invert(), tris = [], sums = [], a = V(), b = V(), c = V(), R = K.rng(4400 + seed), out = []; let sum = 0;
    object.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh || !m.visible || !m.geometry?.attributes.position || [].concat(m.material).every(q => q?.transparent)) return;
      const P = m.geometry.attributes.position, I = m.geometry.index, n = (I ? I.count : P.count) / 3, M = inv.clone().multiply(m.matrixWorld), every = Math.max(1, Math.floor(n / 6000)), get = (i, v) => { if (m.isSkinnedMesh && m.boneTransform) m.boneTransform(i, v); else v.fromBufferAttribute(P, i); return v.applyMatrix4(M); };
      for (let i = 0; i < n; i += every) { get(I ? I.getX(i * 3) : i * 3, a); get(I ? I.getX(i * 3 + 1) : i * 3 + 1, b); get(I ? I.getX(i * 3 + 2) : i * 3 + 2, c); const N = b.clone().sub(a).cross(c.clone().sub(a)), s = N.length(); if (!(s > 0)) continue; sum += s; tris.push([a.clone(), b.clone(), c.clone(), N.divideScalar(s)]); sums.push(sum); }
    });
    for (let i = 0; i < count && tris.length; i++) { const x = R() * sum; let lo = 0, hi = sums.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (sums[m] < x) lo = m + 1; else hi = m; } const [A, B, C, n] = tris[lo]; let s = R(), t = R(); if (s + t > 1) { s = 1 - s; t = 1 - t; } out.push({ p: A.clone().addScaledVector(v1.copy(B).sub(A), s).addScaledVector(v2.copy(C).sub(A), t), n }); }
    return out;
  }

  // ---------- the ground under an effect, as heights along its direction over a square of its frame (-reach to reach)
  // ground: (x, z) => y in the scene, or an Object3D to look for from above, or nothing (flat across the direction)
  function relief(h, ground, reach, n = 41) {
    const a = new Float32Array(n * n), o = h.options, M = h.group.matrixWorld, inv = M.clone().invert(), p = V(), d = o.direction.clone().transformDirection(h.group.parent?.matrixWorld || new T.Matrix4());
    if (ground) {
      const ray = ground.isObject3D ? new T.Raycaster() : null; if (ray) ground.updateWorldMatrix(true, true);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        p.set((i / (n - 1) * 2 - 1) * reach, 0, (j / (n - 1) * 2 - 1) * reach).applyMatrix4(M); let y = 0;
        if (ray) { ray.set(p.clone().addScaledVector(d, o.scale * 1.5), d.clone().negate()); ray.far = o.scale * 3; const t = ray.intersectObject(ground, true)[0]; if (t) y = 1.5 - t.distance / o.scale; }
        else if (d.y > .15) { for (let s = 0; s < 4; s++) { const g = +ground(p.x, p.z), k = (g - p.y) / d.y; if (!isFinite(k)) break; p.addScaledVector(d, clamp(k, -o.scale, o.scale)); } y = p.applyMatrix4(inv).y; }
        a[i + j * n] = clamp(y, -1.2, 1.2);
      }
    }
    const half = new Uint16Array(n * n); for (let i = 0; i < half.length; i++) half[i] = T.DataUtils.toHalfFloat(a[i]);
    const tex = new T.DataTexture(half, n, n, T.RedFormat, T.HalfFloatType); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true; let lo = 0, hi = 0; for (const y of a) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const at = (x, z) => { const u = clamp((x / reach * .5 + .5) * (n - 1), 0, n - 1.001), v = clamp((z / reach * .5 + .5) * (n - 1), 0, n - 1.001), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, q = i + j * n; return (a[q] * (1 - s) + a[q + 1] * s) * (1 - t) + (a[q + n] * (1 - s) + a[q + n + 1] * s) * t; };
    return { at, tex, lo, hi, reach, uniforms: { fxH: u(tex), fxHr: u(new T.Vector2(.5 / reach * (n - 1) / n, .5)) }, glsl: 'uniform sampler2D fxH; uniform vec2 fxHr; float groundAt( vec2 p ) { return texture2D( fxH, p * fxHr.x + fxHr.y ).r; }' };
  }

  // Air that bends what is seen through it (look.js warp; full tier only): a mesh that lives in another scene and follows the effect.
  function bend(h, geometry, vertex, amount, uniforms = {}, pars = '') {
    if (!window.LOOK?.warp || lite()) return null;
    const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { ...h.U, ...uniforms, tDepth: u(null), wPx: u(new T.Vector2()), wZ: u(new T.Vector2()) },
      vertexShader: `${GLSL} varying vec4 vB; varying float vZ; ${vertex}`, fragmentShader: `${GLSL} varying vec4 vB; varying float vZ; uniform sampler2D tDepth; uniform vec2 wPx, wZ; ${pars}
      void main() { float z = wZ.x / ( wZ.y - texture2D( tDepth, gl_FragCoord.xy * wPx ).x ); if ( z < vZ * .985 ) discard; ${amount} }` });
    m.uniforms.fxI = u(1); m.name = 'Effect bent air'; const mesh = new T.Mesh(geometry, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.name = 'Bent air';
    mesh.onBeforeRender = () => { let on = !!h.group.parent; for (let p = h.group; p; p = p.parent) on = on && p.visible; mesh.matrixWorld.copy(h.group.matrixWorld); m.uniforms.fxI.value = on ? h.U.fxI.value : 0; }; LOOK.warp(h.S, mesh); h.parts.push(mesh); return mesh;
  }

  const OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
  return Object.assign(API, { kit: { T, PI, V, UP, turn, clamp, mix, ss, lite, u, vec, noise, readNoise, GLSL, OVER, FOG, VS, FS, LOGV, TAIL, OUT, shader, part, quad, ribbon, flares, volume, stone, start, jagged, flat, skin, relief, bend, pure } });
})();
