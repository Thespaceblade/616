// 616 | a sea of cloud seen from above, with taller banks standing in it. Load after sky.js.
//
//   const c = CLOUDSEA.make(S, { top: -420, density: .7, banks: .5 });
//   c.set({ ... })   c.update(t)   c.dispose()
//
// Options (all have defaults)
//   top      height of the sea's surface in the scene, metres       depth    how deep the layer is, metres
//   density  0 torn and full of holes, 1 closed                     scale    width of its heaps, metres
//   banks    0 to 1: how high the banks around rise                 clear    metres round `about` that the banks leave open
//   light    [x, y, z] toward the light, or null for the scene's    about    [x, z] the middle of what the sea lies round
//   wind     [x, z] metres a second it drifts                       floor    colour of what shows through the holes
//   shade    { m: Matrix4 of a ship, boxes: [[x, z, half length, half width], ...] }: the shadow it lays on the cloud
//   open     true leaves the holes see-through, for a scene that draws its own ground or sea before the cloud; false fills them with floor
//
// How it is made: the same field of heaps as the sky's own clouds (sky.js FIELD), marched for every view into a small picture
// that is drawn right after the sky and before everything else. So it costs the same whatever stands before it, and it is always
// behind: keep the top of it under whatever flies there. Its colours are the sky's (sky.js), so it keeps the hour.
window.CLOUDSEA = (() => {
  'use strict';
  const T = THREE, C = K.C, U = v => ({ value: v }), lum = c => .2126 * c.r + .7152 * c.g + .0722 * c.b, SHARE = () => window.LOOK && LOOK.state.tier !== 'full' ? .3 : .45;
  const MARCH = `
    uniform vec3 eye, lc, ambTop, ambBot, floorC, mist; uniform vec4 lay, bank; uniform vec2 about, blown; uniform float silver, reach, opac; uniform mat4 back, ship; uniform vec4 box[ 5 ]; uniform float shipY, shadeK;
    varying vec2 vUv;
    // how tall the layer stands here: 1 on the open sea, up to 1 + bank.x in the banks
    float tall( vec2 p ) { vec2 q = p * bank.y; float n = .62 * n2( q + 3.3 ) + .38 * n2( q * 2.3 + 9.1 ); return 1. + bank.x * smoothstep( .5, .74, n ) * smoothstep( bank.z, bank.z * 1.8, length( p - about ) ); }
    float dens( vec3 p, int fine ) { float t = tall( p.xz ), hf = ( p.y - lay.x ) / ( lay.y * t ); if ( hf <= 0. || hf >= 1. ) return 0.; return map( vec3( p.x - blown.x, ( p.y - lay.x ), p.z - blown.y ) * cB.x, mix( hf, hf * hf, step( 1.02, t ) * .5 ), fine ); }
    float shadow( vec3 p ) {
      if ( shadeK <= 0. ) return 1.;
      vec3 q = ( ship * vec4( p + ld * ( shipY - p.y ) / max( ld.y, .08 ), 1. ) ).xyz; float d = 1e4;
      for ( int i = 0; i < 5; i ++ ) { vec2 e = abs( q.xz - box[ i ].xy ) - box[ i ].zw; d = min( d, length( max( e, 0. ) ) + min( max( e.x, e.y ), 0. ) ); }
      return 1. - shadeK * smoothstep( 34., - 26., d );
    }
    void main() {
      vec4 f = back * vec4( vUv * 2. - 1., 1., 1. ); vec3 d = normalize( f.xyz / f.w - eye );
      float y1 = lay.x + lay.y * ( 1. + bank.x ), t0 = eye.y > y1 ? ( d.y < 0. ? ( y1 - eye.y ) / d.y : 1e9 ) : 0., t1 = d.y < 0. ? ( lay.x - eye.y ) / d.y : d.y > 0. && eye.y < y1 ? ( y1 - eye.y ) / d.y : 1e9;
      vec4 acc = vec4( 0. ); t1 = min( t1, reach );
      if ( t0 < t1 ) {
        float j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ), t = t0, tr = 1., last = t0; bool air = true; vec3 ln = normalize( vec3( ld.x, max( ld.y, .14 ), ld.z ) );
        float dt0 = lay.y / 13.; t += j * dt0 * .5;
        for ( int i = 0; i < STEPS; i ++ ) {
          if ( t > t1 || tr < .012 ) break;
          vec3 p = eye + d * t; float dt = max( dt0, t * GROW ), over = p.y - lay.x - lay.y * tall( p.xz ), dn = over > 0. ? 0. : dens( p, t < 9000. ? 1 : 0 );   // long strides through clear air
          if ( dn > .002 && air ) {   // come in out of clear air: find the edge, or the strides show as contour lines
            float lo = last, hi = t; for ( int k = 0; k < 4; k ++ ) { float m = .5 * ( lo + hi ); if ( dens( eye + d * m, t < 9000. ? 1 : 0 ) > .002 ) hi = m; else lo = m; } t = hi + j * min( dt, 40. ) * .25; p = eye + d * t; dn = max( dens( p, t < 9000. ? 1 : 0 ), .003 );
          }
          air = dn <= .002; last = t;
          if ( dn > .002 ) {
            float ls = 0.; for ( int k = 1; k <= 4; k ++ ) { float s = float( k * k ) * lay.y * .055; ls += dens( p + ln * s, k < 3 ? 1 : 0 ) * float( k ); }
            float hf = clamp( ( p.y - lay.x ) / ( lay.y * tall( p.xz ) ), 0., 1. ), sun = exp( - .44 * ls ) * ( 1. - exp( - 3. * dn - .25 ) ) * 1.25 * shadow( p ), thin = exp( - .7 * ls ) * ( 1. - dn * .5 ), a = 1. - exp( - dn * opac * dt / 60. ), lf = max( dot( d, ld ), 0. );
            // light through the thin edges, light from the sky above, less of it down between the heaps
            vec3 c = lc * ( sun * mix( .5, 1., hf ) * .8 + thin * silver * ( .3 * pow( lf, 6. ) + 1.4 * pow( lf, 40. ) ) ) + mix( ambBot * vec3( .5, .55, .64 ), ambTop * vec3( .6, .66, .76 ), hf * hf );
            acc.rgb += tr * a * mix( c, mist, 1. - exp( - pow( t / reach * 3.6, 1.7 ) ) ); tr *= 1. - a;
          }
          t += over > 0. ? max( dt, over * .8 ) : dt * ( dn > .002 ? 1. : 1.3 );
        }
        // the ground far below, in the holes
        #ifndef OPEN
        if ( d.y < 0. ) { float g = 1. - exp( - pow( t1 / reach * 5., 1.3 ) ); acc.rgb += tr * mix( floorC, mist, max( g, .25 ) ); tr = 0.; }
        #endif
        acc.a = 1. - tr;
      }
      gl_FragColor = acc;
    }`;
  function make(S, opts = {}) {
    const o = { top: -420, depth: 260, density: .72, scale: 560, banks: .5, clear: 900, light: null, about: [0, 0], wind: [-14, 3], floor: '#5f7d92', shade: null, reach: 30000, open: false, ...opts };
    const u = { nz: U(K.sky.field.noise()), ld: U(new T.Vector3(0, 1, 0)), cA: U(new T.Vector4()), cB: U(new T.Vector4()), cC: U(new T.Vector4()), ragged: U(0), eye: U(new T.Vector3()), lc: U(C('#fff3dc')), ambTop: U(C('#d5dbe6')), ambBot: U(C('#9aa3b4')), floorC: U(C(o.floor)), mist: U(C('#c3ccd3')), lay: U(new T.Vector4()), bank: U(new T.Vector4()), about: U(new T.Vector2()), blown: U(new T.Vector2()), silver: U(.7), reach: U(o.reach), opac: U(1), back: U(new T.Matrix4()), ship: U(new T.Matrix4()), box: U(Array.from({ length: 5 }, () => new T.Vector4(1e6, 1e6, 0, 0))), shipY: U(0), shadeK: U(0) };
    const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 1., 1. ); }', quad = new T.PlaneGeometry(2, 2), STEPS = SHARE() < .4 ? 76 : 128;
    const m = K.mat.shader({ uniforms: u, defines: { STEPS, GROW: STEPS > 100 ? .028 : .04, ...(o.open ? { OPEN: 1 } : {}) }, vertexShader: vs, fragmentShader: K.sky.field.glsl + MARCH, depthTest: false, depthWrite: false, toneMapped: false }), sc = new T.Scene(), cam0 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new T.Mesh(quad, m); q.frustumCulled = false; sc.add(q);
    const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
    // Not marked transparent: it goes with the sky, before what is solid.
    const show = K.mat.shader({ uniforms: { t: U(rt.texture), px: U(new T.Vector2()) }, vertexShader: vs, depthTest: false, depthWrite: false, fog: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
      fragmentShader: `uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main() { vec4 c = .25 * ( texture2D( t, vUv + px * vec2( .5, .25 ) ) + texture2D( t, vUv + px * vec2( - .25, .5 ) ) + texture2D( t, vUv + px * vec2( - .5, - .25 ) ) + texture2D( t, vUv + px * vec2( .25, - .5 ) ) ); float a = c.a; if ( a < .002 ) discard; gl_FragColor = vec4( c.rgb / a, a );
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        gl_FragColor.rgb *= a; }` });
    const sheet = new T.Mesh(quad, show); sheet.name = 'Sea of cloud'; sheet.frustumCulled = false; sheet.renderOrder = -990; sheet.userData.noContact = sheet.userData.keep = true; S.add(sheet);
    let dead = false, was = '', size = new T.Vector2(), old = new T.Vector4(), time = 0;
    function apply() {
      u.cA.value.set(.3 + .72 * o.density, 1, 0, o.depth); u.cB.value.set(1 / o.scale, .11, .3, .26); u.lay.value.set(o.top - o.depth, o.depth, 0, 0); u.bank.value.set(o.banks * 4.4, 1 / (o.scale * 2.6), o.clear, 0); u.about.value.set(...o.about); u.reach.value = o.reach; sheet.visible = o.density > 0; was = '';
      u.box.value.forEach((v, i) => v.set(...(o.shade?.boxes[i] || [1e6, 1e6, 0, 0])));
    }
    const hook = S.scene.onBeforeRender;
    S.scene.onBeforeRender = function (r, s, cam, to) {
      hook?.call(this, r, s, cam, to); if (dead || !sheet.visible || !cam.isPerspectiveCamera || !(cam.layers.mask & 1)) return;
      const k = S.skyMesh?.material.uniforms; if (k?.ambTop) for (const n of ['lc', 'ambTop', 'ambBot', 'mist']) u[n].value.copy(k[n].value); if (k?.cC) u.silver.value = k.cC.value.w;
      u.floorC.value.set(o.floor).multiplyScalar(Math.min(1, lum(u.lc.value) * .42 + lum(u.ambTop.value) * .62));   // what lies below has the hour's light too
      if (o.light) u.ld.value.set(...o.light).normalize(); else if (S.sunLight) u.ld.value.copy(S.sunLight.position).sub(S.sunLight.target.position).normalize(); else if (k?.ld) u.ld.value.copy(k.ld.value);
      if (o.shade) { u.shadeK.value = .6; u.ship.value.copy(o.shade.m).invert(); u.shipY.value = o.shade.m.elements[13]; } else u.shadeK.value = 0;
      if (to) size.set(to.width, to.height); else r.getDrawingBufferSize(size); const w = Math.max(8, Math.round(size.x * SHARE())), h = Math.max(8, Math.round(size.y * SHARE()));
      if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); was = ''; } show.uniforms.px.value.set(1 / w, 1 / h);
      u.eye.value.setFromMatrixPosition(cam.matrixWorld); u.back.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); u.blown.value.set(o.wind[0] * time, o.wind[1] * time);
      const key = u.back.value.elements.join() + time + u.ld.value.toArray() + u.lc.value.getHex() + u.ship.value.elements.join(); if (key === was) return; was = key;   // nothing has moved: the picture still holds
      const keep = r.getRenderTarget(), auto = r.autoClear, xr = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.render(sc, cam0); r.setRenderTarget(keep); r.autoClear = auto; r.shadowMap.autoUpdate = xr;
    };
    apply(); S.own?.(rt); S.own?.(m); S.own?.(quad);
    return { mesh: sheet, options: o, set(p) { Object.assign(o, p); apply(); window.NYC?.redraw?.(); }, update(t) { time = t; }, dispose() { if (dead) return; dead = true; sheet.parent?.remove(sheet); rt.dispose(); m.dispose(); show.dispose(); quad.dispose(); } };
  }
  return { make };
})();
