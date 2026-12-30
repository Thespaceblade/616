// 616 | lightning and plasma beams. Load after core/effects.js, which describes the options every effect takes.
//
// EFFECTS.lightning(S, { position, direction | to, scale, ... })      a branching bolt, arcs over what it strikes, its light
//   colour     of the glow; the core is white
//   mode       'steady' (default): the bolt stands, taking a new way `rate` times a second, the old one fading into the new
//              'strike': it grows down, flashes once and dies away, `rate` times a second (at most 2). It arranges itself so that
//              the still shows the flash
//   rate       steady 3, strike .5       forks  how many side branches, 0 to 2 (1)      jag  how crooked, 0 to 2 (1)
//   width      thickness (1)             glow   the wide glow round it (1)
//   target     an Object3D: arcs crawl over its surface, and without `to` or `direction` the bolt goes to the nearest point of it
//   arcs       how many arcs crawl (8 with a target; without one they spread from where the bolt ends, across `normal`)
//   normal     the way the struck surface faces (default: back along the bolt)
//   bolt       false: only the arcs, for something that is charged      hit  false: it ends in the open, with no flash and no arcs
//
// EFFECTS.plasma(S, { position, direction | to, scale, ... })         a beam with a core, a sheath, a muzzle and a splash
//   colour     of the sheath, colour2 of the outer glow and the sparks (default: the same)
//   radius     of the core in metres (default: scale * .011)            flow   how fast it runs (1)
//   reach      how far of the way it has got, 0 to 1 (1); short of 1 there is no splash
//   hit        false: it ends in the open, thinning out                 normal the way the struck surface faces (default: back along it)
//   splash     size of what happens where it lands (1)                  strands  threads wound round it (3)
//   lights     2 by default: at the end, then at the muzzle
(() => {
  'use strict';
  const { T, PI, V, UP, turn, clamp, mix, ss, lite, u, OUT, shader, part, quad, ribbon, flares, start, jagged, flat, skin, TAIL, LOGV } = EFFECTS.kit;
  const q = new T.Quaternion(), a = V(), b = V(), m4 = new T.Matrix4();

  // One line of light: kind 0 a crooked thread with its own close glow, kind 1 the wide soft glow of a whole bolt.
  const THREAD = {
    fpars: 'uniform float fxK, fxGo, fxGlow;',
    frag: `float d = abs( vR.x ), k = vR.w * fxK * smoothstep( 0., .02, fxGo - vR.z ); if ( k < .002 ) discard; vec3 c; float al;
      if ( vK.x > .5 ) { float g = 1. - d; g = g * g * g; float n = .75 + .5 * n3( vec3( vR.z * 1.7, fxSeed, fxT * .4 ) ).r; k *= n * fxGlow; c = fxC * fxC * g * k * .7 * fxDay + fxC * g * k * .3; al = g * min( k, 1. ) * .75 * fxDay; }
      else { float w = clamp( .2 / max( vK.z, .2 ), .2, .8 ), core = 1. - smoothstep( w * .45, w * 1.05, d ), sh = exp( - d * d * 6.5 ) * ( 1. - d ), e = mix( .75, 1., vK.z );
        c = ( vec3( 1. ) * core * 4.6 + hotC( fxC, .25 ) * core * 2. + fxC * sh * 1.9 ) * k * e; al = ( core + sh * mix( .12, .96, fxDay ) ) * min( k * e, 1. ); }
      put( c, al ); ${OUT}`,
  };
  const thread = (h, name, order) => ribbon(h, name, { ...THREAD, vert: 'w *= 1. + .8 * fxDay;', min: 2.6, order, uniforms: { fxK: u(1), fxGo: u(1.1), fxGlow: u(1) } });

  // ---------- the shape of a bolt from a to b (in the effect's frame, thickness and crookedness against the length 1)
  function shape(o, len, seed) {
    const R = K.rng(seed), out = [], fine = lite() ? 64 : 128, W = .0062 * o.width, J = .15 * o.jag, end = V(0, len, 0), spread = Math.min(len, 1.4);
    const branch = (from, dir, l, depth, k, u0) => {
      const n = depth === 1 ? 32 : 16, to = from.clone().addScaledVector(dir, l), p = jagged(from, to, n, J * 1.15, R), u1 = Math.min(1, u0 + l / Math.max(len, .01));
      out.push({ p: flat(p), w: t => W * (depth === 1 ? .62 : .42) * (1 - .6 * t), k: t => k * (1 - t * t) * (1 - .3 * t), u: [u0, u1] });
      if (depth < 3) { const more = Math.round((depth === 1 ? 2.6 : 1.2) * R() * o.forks); for (let i = 0; i < more; i++) sprout(p, l, depth + 1, k * .62, [u0, u1], .15 + .7 * R()); }
    };
    const sprout = (p, l, depth, k, [u0, u1], t) => {
      const i = clamp(Math.floor(t * (p.length - 1)), 1, p.length - 2), dir = a.copy(p[Math.min(p.length - 1, i + 4)]).sub(p[Math.max(0, i - 4)]).normalize().clone(), side = b.set(R() - .5, R() - .5, R() - .5).cross(dir).normalize().clone(), lean = .3 + .55 * R();
      dir.multiplyScalar(Math.cos(lean)).addScaledVector(side, Math.sin(lean)).normalize(); branch(p[i], dir, l * (1 - t * .75) * (.16 + .36 * R()), depth, k * (.55 + .4 * R()), mix(u0, u1, t));
    };
    const p = jagged(V(), end, fine, J, R), way = flat(p); out.push({ p: way, w: W, k: 1 });
    // the wide glow follows the way loosely, so that it does not fold at every corner
    const soft = []; for (let i = 0, step = fine / 16; i <= 16; i++) { const c = V(); let n = 0; for (let j = -step; j <= step; j++) { const r = p[clamp(Math.round(i * step + j), 0, p.length - 1)]; c.add(r); n++; } c.divideScalar(n); if (i === 0) c.copy(p[0]); if (i === 16) c.copy(p[p.length - 1]); soft.push(c); }
    out.push({ p: flat(soft), w: t => .055 * spread * (.75 + .25 * Math.sin(t * PI)) * Math.sqrt(o.width), k: t => .85 * Math.min(1, 8 * t + .25) * Math.min(1, 8 * (1 - t) + .25), kind: 1 });
    const n = Math.round((lite() ? 7 : 11) * o.forks); for (let i = 0; i < n; i++) sprout(p, spread, 1, .8, [0, 1], .1 + .82 * (i + R()) / n);
    return out;
  }

  // ---------- arcs that crawl: over the points of a skin, or out from a point across a surface
  function crawl(h, gen, i) {
    const o = h.options, R = K.rng(o.seed * 7919 + i * 131 + gen * 17), N = h.skin, k = .55 + .45 * R(), W = .0034 * o.width; let way;
    if (N) {
      const s = N[Math.floor(R() * N.length)], far = h.skinSize * (.22 + .5 * R()); let g = N[0], best = 1e9; for (let j = 0; j < 14; j++) { const c = N[Math.floor(R() * N.length)], d = Math.abs(c.p.distanceTo(s.p) - far) * (1 + .4 * (1 - c.n.dot(s.n))); if (d < best) { best = d; g = c; } }
      way = [s]; let cur = s; for (let j = 1; j < 7; j++) { a.copy(cur.p).lerp(g.p, 1 / (7 - j)); b.set(R() - .5, R() - .5, R() - .5).multiplyScalar(far * .16); a.add(b); let near = cur, d0 = 1e9; for (const c of N) { const d = c.p.distanceToSquared(a) * (1.4 - .4 * c.n.dot(cur.n)); if (d < d0) { d0 = d; near = c; } } if (near !== cur) way.push(near); cur = near; }
      const lift = h.skinSize * .012, pts = []; for (let j = 0; j < way.length - 1; j++) { const A = way[j].p.clone().addScaledVector(way[j].n, lift * (1 + R())), B = way[j + 1].p.clone().addScaledVector(way[j + 1].n, lift * (1 + R())); const seg = jagged(A, B, 8, .16 * o.jag, R); pts.push(...(j ? seg.slice(1) : seg)); }
      return pts.length > 1 ? { p: flat(pts), w: Math.min(W, h.skinSize * .012) * k, k: t => k * Math.sin(PI * clamp(t * .94 + .03)) ** .5 } : null;
    }
    // out from the end of the bolt, across the surface it struck
    const t = (i + R() * .8) / Math.max(1, o.arcs) * 2 * PI, l = (.05 + .13 * R()), e = V(Math.cos(t) * l, .004, Math.sin(t) * l), p = jagged(V(0, .004, 0), e, 16, .2 * o.jag, R).map(v => { v.y = Math.abs(v.y) * .5 + .003; return v.applyQuaternion(h.faceQ).add(h.end); });
    return { p: flat(p), w: W * .8 * k, k: s => k * (1 - s) ** .6 };
  }

  EFFECTS.lightning = (S, opts = {}) => start(S, 'lightning', opts, {
    defaults: { colour: '#7aa8ff', mode: 'steady', forks: 1, jag: 1, width: 1, glow: 1, scale: 30, bolt: true, hit: true }, made: ['forks', 'jag', 'width', 'target', 'arcs', 'normal', 'mode', 'bolt'], byLength: true,
    peak: h => h.options.mode === 'strike' ? .17 : 0,
    build(h) {
      const o = h.options; h.main = o.bolt ? [thread(h, 'Lightning', 7), thread(h, 'Lightning', 7)] : []; h.arcs = thread(h, 'Lightning arcs', 7); h.flare = flares(h, 2);
      h.skin = null; h.count = o.arcs ?? (o.target ? 8 : 6); if (o.arcs == null) o.arcs = h.count;
      if (o.target) {
        const s = skin(o.target, lite() ? 260 : 520, o.seed); if (!s.length) console.error('EFFECTS.lightning: the target has no surface to crawl over');
        else {
          if (!opts.to && !opts.direction && !o.to) { const at = a.copy(o.position), M = o.target.matrixWorld; let best = 1e9, end = null; for (const c of s) { b.copy(c.p).applyMatrix4(M); const d = b.distanceTo(at); if (d < best) { best = d; end = b.clone(); } } h.auto = end; }
          h.skinAt = s; h.skin = s.map(c => ({ p: c.p.clone(), n: c.n.clone() }));
        }
      }
      if (h.auto) { const end = h.auto; h.auto = null; o.to = end; o.direction = end.clone().sub(o.position).normalize(); const l = end.distanceTo(o.position); if (!h.asked) o.scale = l; h.length = l / o.scale; turn(o.direction, h.group.quaternion); h.group.scale.setScalar(o.scale); h.group.updateWorldMatrix(true, true); }
      if (h.skin) {   // into the effect's frame, as the target stands now
        m4.copy(h.group.matrixWorld).invert().multiply(o.target.matrixWorld); const box = new T.Box3(); h.skin.forEach((c, i) => { c.p.copy(h.skinAt[i].p).applyMatrix4(m4); c.n.copy(h.skinAt[i].n).transformDirection(m4); box.expandByPoint(c.p); }); h.skinSize = box.getSize(a).length();
      }
      h.end = V(0, h.length, 0); const n = o.normal ? o.normal.clone().normalize().applyQuaternion(q.copy(h.group.quaternion).invert()) : V(0, -1, 0); h.faceQ = turn(n.lengthSq() > .5 ? n : V(0, -1, 0)); h.face = n;
    },
    run(h, t) {
      const o = h.options, I = h.U.fxI.value, strike = o.mode === 'strike', rate = strike ? clamp(o.rate ?? .5, .02, 2) : clamp(o.rate ?? 3, .05, 8), x = t * rate, g = Math.floor(x), f = x - g; let power;
      const show = (m, gen, k, go) => { if (!m) return; if (m.gen !== gen) { m.fill(shape(o, h.length, o.seed * 1009 + gen * 37)); m.gen = gen; } const U = m.material.uniforms; U.fxK.value = k * Math.min(I, 1.35); U.fxGo.value = go; U.fxGlow.value = o.glow * I; m.visible = k > .004; };
      if (strike) {   // down in .1 s, bright, then dying away over most of a second
        const s = f / rate, go = clamp(s / .1) * 1.03, late = Math.max(0, s - .17); power = t < 0 ? 0 : s < .1 ? .3 : (s < .17 ? mix(.3, 1, (s - .1) / .07) : Math.exp(-late * 5) * .94 + .06 * Math.exp(-late * 1.4)); if (power < .012) power = 0;
        show(h.main[0], g, power, go); if (h.main[1]) h.main[1].visible = false;
      } else {
        // The new way comes up as the last one dies: together about as bright all the time.
        const up = ss(0, .3, f), odd = ((g % 2) + 2) % 2; show(h.main[odd], g, .25 + .75 * up, 1.1); show(h.main[1 - odd], g - 1, .75 * (1 - ss(0, .55, f)), 1.1); power = .9 + .1 * Math.sin(t * 7.3 + o.seed);
      }
      // arcs: each takes a new way in its own time
      const n = o.hit || h.skin ? Math.max(0, Math.round(o.arcs)) : 0, r2 = strike ? rate : rate * 1.1, gens = Array.from({ length: n }, (_, i) => Math.floor(t * r2 + (strike ? 0 : i * .381))), key = gens.join(); if (h.arcs.gen !== key) { h.arcs.fill(gens.map((q, i) => crawl(h, q, i)).filter(Boolean)); h.arcs.gen = key; }
      const A = h.arcs.material.uniforms; A.fxK.value = power * Math.min(I, 1.3); A.fxGlow.value = o.glow * I; h.arcs.visible = n > 0 && power > .004;
      const hit = !o.hit ? 0 : strike ? (power >= .3 && f / rate >= .1 ? power : power < .3 ? power : 0) : power;
      h.flare.put(o.bolt ? [{ at: V(0, 0, 0), size: .055 * Math.sqrt(o.width), k: (strike ? power : .7) * I * .7, hot: .55, rays: .3 }, { at: a.copy(h.end).addScaledVector(h.face, .006).clone(), size: .085 * Math.sqrt(o.width), k: hit * I, hot: .9, rays: .75, seed: 3 }] : []);
      if (!o.bolt && h.skin) { b.set(0, 0, 0); for (const c of h.skin) b.add(c.p); b.divideScalar(h.skin.length).addScaledVector(h.face, 0); h.light(0, b, power * I * 1.6, h.skinSize * 1.6); }
      else { h.light(0, a.copy(h.end).addScaledVector(h.face, o.hit ? .07 : .3), (o.hit ? hit * 5 : power * 2) * I, .85); h.light(1, a.copy(h.end).multiplyScalar(.45), power * I * 2.2, 1); }
    },
  });

  // ------------------------------------------------------------------ plasma
  EFFECTS.plasma = (S, opts = {}) => start(S, 'plasma', { lights: 2, ...opts }, {
    defaults: { colour: '#4cc4ff', scale: 30, flow: 1, reach: 1, hit: true, splash: 1, strands: 3 }, made: ['strands', 'normal', 'radius', 'splash'], byLength: true, byScale: true,
    build(h) {
      const o = h.options, r = h.r = (o.radius ?? o.scale * .011) / o.scale, P = h.P = { fxR: u(r), fxL: u(1), fxGo: u(0), fxOpen: u(0) }, pars = 'uniform float fxR, fxL, fxGo, fxOpen;', tube = new T.CylinderGeometry(1, 1, 1, lite() ? 16 : 24, lite() ? 48 : 96, true).translate(0, .5, 0);
      // How the beam's thickness goes along it: gathering at the muzzle, thinning out if it ends in the open; and it is never thinner than a pixel.
      const girth = `${pars} float girth( float y ) { return smoothstep( - .5, 5., y / fxR ) * ( 1. - fxOpen * smoothstep( .55, 1., y / fxL ) ) * ( 1. + .1 * sin( y / fxR * .23 - fxGo * 5. ) ); }`;
      h.mats = [];
      for (const [name, k, order, frag] of [
        ['Plasma sheath', 2.5, 7, `float f = depthOf(), y = vY / fxR; vec3 q = vec3( vW.x * .22, y * .02 - fxGo * .55, vW.y * .22 ), q2 = vec3( vW.x * .5, y * .055 - fxGo * 1.3, vW.y * .5 ) + fxSeed; vec4 n = n3( q + fxSeed ), m = n3( q2 );
          float streak = smoothstep( .35, .95, n.b * .6 + m.b * .55 ), s = pow( f, 1.5 ) * ( .35 + .45 * n.r + 1.15 * streak ), fade = 1. - fxOpen * smoothstep( .5, 1., vY / fxL );
          put( hotC( fxC, .3 * streak * streak ) * s * .8 * vW.z * fade * fxI, s * mix( .32, .95, fxDay ) * min( fxI, 1. ) * fade );`],
        ['Plasma core', .66, 8, `float f = depthOf(), y = vY / fxR, n = n3( vec3( vW.x * .15, y * .04 - fxGo * 1.6, vW.y * .15 ) ).r, fade = 1. - fxOpen * smoothstep( .6, 1., vY / fxL ), e = smoothstep( 0., .75, f );
          put( hotC( fxC, .2 + .62 * e * e ) * ( .55 + .75 * n ) * e * vW.z * fade * min( fxI, 1.5 ), e * min( fxI, 1. ) * fade );`]]) {
        const m = shader(h, name, `varying vec3 vN, vM, vW, vA; varying float vY; ${girth}
          void main() { float s = length( modelViewMatrix[ 0 ].xyz ), y = position.y * fxL; vec2 d = normalize( position.xz ); vec4 at = modelViewMatrix * vec4( 0., y, 0., 1. );
            float n = n3( vec3( d.x * .2, y / fxR * .03 - fxGo * .9, d.y * .2 ) + fxSeed ).r, w = fxR * ${k.toFixed(2)} * girth( y ) * ( .72 + .56 * n ), thin = fxPx * max( - at.z, 0. ) * ${(k * .62).toFixed(2)}, got = max( w * s, thin * smoothstep( 0., .01, girth( y ) ) );
            vec4 mv = modelViewMatrix * vec4( d.x * got / s, y, d.y * got / s, 1. ); vN = normalize( ( modelViewMatrix * vec4( d.x, 0., d.y, 0. ) ).xyz ); vM = mv.xyz; vA = modelViewMatrix[ 1 ].xyz / s; vW = vec3( d, mix( .8, 1., clamp( w * s / max( got, 1e-6 ), 0., 1. ) ) ); vY = y; vFar = - mv.z; gl_Position = projectionMatrix * mv; ${LOGV} }`,
          `varying vec3 vN, vM, vW, vA; varying float vY; ${pars} float depthOf() { vec3 v = normalize( - vM ); float k = dot( v, vA ); return clamp( dot( vN, v ) / sqrt( max( 1. - k * k, 1e-3 ) ), 0., 1. ); }   // how much of the tube lies behind this point, from any side, along it too
          void main() { ${TAIL} ${frag} ${OUT} }`, P);
        const mesh = part(h, new T.Mesh(tube, m), order); mesh.frustumCulled = false;
      }
      // The wide glow, and the threads wound round it: their way is worked out in the shader.
      h.lines = ribbon(h, 'Plasma threads', { order: 7, min: 1.4, uniforms: P, pars: girth, vert: `float y = aR.z * fxL;
          if ( aK.x > .5 ) { p = vec3( 0., y, 0. ); dir = vec3( 0., 1., 0. ); w = fxR * 11. * ( .3 + .7 * girth( y ) ); }
          else { vec3 q[ 2 ]; for ( int i = 0; i < 2; i++ ) { float yy = y + float( i ) * fxR * .6, t = yy / fxR * .1 * ( aK.y < 1.5 ? 1. : - .8 ) - fxGo * 2.2 + aK.y * 2.3; vec4 n = n3( vec3( yy / fxR * .017 - fxGo * .5, aK.y * .31, fxSeed ) ); t += ( n.r - .5 ) * 5.; q[ i ] = vec3( cos( t ), 0., sin( t ) ) * fxR * girth( yy ) * ( 1.7 + 2.6 * n.g * n.g ); q[ i ].y = yy; } p = q[ 0 ]; dir = q[ 1 ] - q[ 0 ]; w = fxR * .34; }`,
        frag: `float d = abs( vR.x ), g = 1. - d, y = vR.z * fxL, fade = ( 1. - fxOpen * smoothstep( .5, 1., vR.z ) ) * smoothstep( 0., 2., y / fxR ); vec3 c; float al;
          if ( vK.x > .5 ) { g = g * g * g; float n = .7 + .6 * n3( vec3( y / fxR * .011 - fxGo * .3, fxSeed, .4 ) ).r; c = fxC2 * g * n * fade * fxI * mix( .22, .4, fxDay ); al = g * fade * min( fxI, 1. ) * .55 * fxDay; }
          else { float n = n3( vec3( y / fxR * .03 - fxGo * 1.1, vK.y * .7, fxSeed ) ).g, k = smoothstep( .32, .7, n ) * fade * mix( .6, 1., vK.z ); g = smoothstep( 0., .8, g ); c = hotC( fxC, .5 ) * g * k * fxI * 1.2; al = g * k * min( fxI, 1. ); }
          put( c, al ); ${OUT}` });
      const line = (n, c) => ({ p: Array.from({ length: n * 3 }, (_, i) => i % 3 === 1 ? Math.floor(i / 3) / n : 0), w: r, ...c }); h.lines.fill([line(24, { kind: 1 }), ...Array.from({ length: Math.round(o.strands) }, (_, i) => line(lite() ? 90 : 220, { id: i }))]);
      h.flare = flares(h, 3, 9);
      // Where it lands: a sheet running out over the surface, and sparks thrown off, falling as the scene's things fall.
      const n = o.normal ? o.normal.clone().normalize().applyQuaternion(q.copy(h.group.quaternion).invert()) : V(0, -1, 0); h.face = n; const F = turn(n), down = V(0, -9.81 / o.scale, 0).applyQuaternion(q.copy(h.group.quaternion).invert()), z = r * 11 * o.splash;
      const disc = new T.PlaneGeometry(2, 2, 1, 1).rotateX(-PI / 2); h.sheet = part(h, new T.Mesh(disc, shader(h, 'Plasma splash', `varying vec2 vQ; void main() { vQ = position.xz; vec4 mv = modelViewMatrix * vec4( position, 1. ); vFar = - mv.z; mv.xyz *= .996; gl_Position = projectionMatrix * mv; ${LOGV} }`,
        `varying vec2 vQ; uniform float fxGo; void main() { ${TAIL} float r = length( vQ ), a = atan( vQ.y, vQ.x ); if ( r > 1. ) discard; vec2 d = vQ / max( r, 1e-3 ); vec4 n = n3( vec3( d * .62, r * .5 - fxGo * .32 ) + fxSeed ), m = n3( vec3( d * 1.7, r * .8 - fxGo * .7 ) );
          float arm = smoothstep( .3, .9, n.b * .75 + m.b * .4 ), far = .28 + .72 * n.r, hot = exp( - r * r * 34. ), run = arm * smoothstep( far, far * .25, r ), char = smoothstep( .95, .3, r + ( n.g - .5 ) * .5 ) * .82;
          vec3 c = hotC( fxC, .95 ) * hot * 1.5 + hotC( fxC, .3 ) * run * .85 + vec3( 1., .22, .03 ) * smoothstep( .42, .1, r + ( m.r - .5 ) * .25 ) * m.b * .8; put( c * fxI, max( char, max( hot, run * .8 ) ) * min( fxI, 1. ) ); ${OUT} }`, { fxGo: P.fxGo }, { side: T.DoubleSide })), 6);
      h.sheet.quaternion.copy(F); h.sheet.scale.setScalar(z);
      const R = K.rng(300 + o.seed), sparks = [], ns = Math.round((lite() ? 26 : 60) * Math.min(2, o.splash)); h.data = []; const v = V(), throwAt = Math.sqrt(2 * 9.81 / o.scale * z * 2.2);
      for (let i = 0; i < ns; i++) { const t = R() * 2 * PI, up = .25 + .75 * R(); v.set(Math.cos(t) * (1.15 - up), up, Math.sin(t) * (1.15 - up)).normalize().multiplyScalar(throwAt * (.45 + .75 * R())).applyQuaternion(F); const p = []; for (let j = 0; j < 5; j++) p.push(v.x, v.y, v.z); sparks.push({ p, w: r * (.05 + .09 * R()), k: .6 + .5 * R(), id: i + R() * .9 }); }
      h.sparks = ribbon(h, 'Plasma sparks', { order: 8, min: 1.3, uniforms: { ...P, fxDown: u(down), fxEnd: u(V()), fxLife: u(throwAt / (9.81 / o.scale) * 1.7) }, pars: `${pars} uniform vec3 fxDown, fxEnd; uniform float fxLife;`,
        vert: `float id = floor( aK.y ), rnd = fract( aK.y ) / .9, per = fxLife * ( .55 + .6 * rnd ), age = fract( fxGo / 5. / per * .8 + rnd * 7.31 + id * .618 ) * per, back = min( age, .018 + age * .16 ); vec3 v0 = position; float t = age - aR.z * back; p = fxEnd + v0 * t + fxDown * .5 * t * t; dir = v0 + fxDown * t; w *= 1. - .5 * aR.z; vK.x = age / per;`,
        frag: `float g = 1. - abs( vR.x ), k = ( 1. - vK.x ) * ( 1. - vR.z * .8 ) * vR.w * fxI; put( hotC( mix( fxC2, vec3( 1., .45, .12 ), .75 * vK.x ), .5 * ( 1. - vK.x ) ) * g * k * 1.4, g * min( k, 1. ) * .85 ); ${OUT}` }); h.sparks.fill(sparks); h.z = z;
    },
    run(h, t) {
      const o = h.options, I = h.U.fxI.value, reach = clamp(o.reach), L = h.length * reach, lands = o.hit && reach >= .999, P = h.P, r = h.r, end = V(0, L, 0), pulse = 1 + .07 * Math.sin(t * 9.1 + o.seed) + .05 * Math.sin(t * 5.3);
      P.fxL.value = Math.max(L, 1e-4); P.fxGo.value = t * 5 * o.flow; P.fxOpen.value = lands ? 0 : 1; const on = reach > 0; for (const p of h.parts) p.visible = on;
      h.sheet.visible = h.sparks.visible = on && lands && o.splash > 0; h.sheet.position.copy(end).addScaledVector(h.face, r * .25); h.sparks.material.uniforms.fxEnd.value.copy(end);
      h.flare.put(on ? [{ at: V(0, r * 1.5, 0), size: r * 7 * pulse, k: .7 * I, hot: .6, rays: .55 }, ...(lands && o.splash > 0 ? [{ at: end.clone().addScaledVector(h.face, r * 1.6), size: h.z * .95 * pulse, k: 1.05 * I, hot: .95, rays: .9, seed: 4 }] : [])] : []);
      if (!on) return; h.light(0, a.copy(end).addScaledVector(lands ? h.face : UP, lands ? Math.min(.12, h.z * .45) : 0), (lands ? 5.5 : 1.5) * I * pulse, Math.min(.9, r * 60)); h.light(1, a.set(0, Math.min(r * 9, L * .5), 0), 2.6 * I * pulse, Math.min(.7, r * 42));
    },
  });
})();
