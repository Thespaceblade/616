// 616 | a blow to the ground, and wind that turns. Load after core/effects.js, which describes the options every effect takes.
//
// EFFECTS.shock(S, { position, direction, scale, ground, ... })      an impact: a ring that runs out, broken and lifted ground,
//                                                                    a wall of dust, thrown pieces that come down and lie there
//   direction  out of the ground: [0, 1, 0] for a street, across the slope for a hillside, [1, 0, 0] for a wall that faces +x
//   scale      how far the ring gets, in metres; the ground is broken out to about .55 of it
//   ground     (x, z) => y in the scene, or an Object3D: everything then lies on that surface. Without it the ground is flat
//   surface    colour of the ground that breaks, or a THREE.Material for its top       soil  colour of what is under it
//   colour     of the light in the ring and the cracks       glow   how much of that there is (0: a plain blow; 1)
//   dust       how much, 0 to 2 (1), dustColour              debris, cracks, ring   0 to 2 (1)
//   age        seconds after the blow, held there (for a still); else `time` as for every effect. every: again each so many seconds
//   floor      height in the scene at which pieces thrown off a wall come to rest
//   The blow runs at the pace of its size: things fall as fast as they would there. h.pace is that unit in seconds, and an
//   effect left to itself is .62 of it old in the still.
//
// EFFECTS.wind(S, { position, direction, scale, form, ... })         a funnel from the ground up, or along any axis
//   direction  its axis          scale  its height or length in metres
//   form       'devil', 'tornado', or numbers of your own: { base, top, curve, body, skirt, core } (see FORMS)
//   colour     of the funnel (default: that of the dust)     dustColour   of what it picks up at its foot
//   spin       how fast, and which way round (1; below 0 the other way)       sway   how far it bends (1)
//   debris     pieces it carries, 0 to 2 (1), debrisColours  streaks  threads of dust drawn out by it, 0 to 2 (1)
//   floor      height in the scene below which there is none of it (for an axis that is not upright)
(() => {
  'use strict';
  const { T, PI, V, UP, clamp, mix, ss, lite, u, OUT, shader, part, quad, ribbon, flares, volume, stone, start, jagged, flat, relief, bend, readNoise, TAIL, LOGV } = EFFECTS.kit;
  const G = 9.81, q = new T.Quaternion(), q2 = new T.Quaternion(), a = V(), b = V(), sc = V(), m4 = new T.Matrix4(), C = new T.Color(), BLACK = new T.Color(0);

  // A chunk of stone, many times over.
  function rocks(h, n, mat) {
    const g = new T.IcosahedronGeometry(1, 1), P = g.attributes.position, R = K.rng(77), seen = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(3)).join(); if (!seen.has(k)) seen.set(k, .62 + .55 * R()); const s = seen.get(k); P.setXYZ(i, P.getX(i) * s, P.getY(i) * s * .8, P.getZ(i) * s); }
    g.computeVertexNormals(); g.setAttribute('aRest', P.clone()); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
    const m = new T.InstancedMesh(g, mat, n); m.name = 'Thrown pieces'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keep = m.userData.noContact = true; h.group.add(m); h.parts.push(m); return m;
  }

  // ------------------------------------------------------------------ the blow
  const DUST = `uniform float fxAge, fxFront, fxTall, fxDust, fxHot; uniform vec3 fxDc;
    float dens( vec3 p, out float hot ) {
      float r = length( p.xz ), y = p.y - groundAt( p.xz ); hot = 0.; if ( y < 0. ) return 0.; vec2 d = p.xz / max( r, 1e-4 );
      float grow = .22 + fxFront; vec3 s = p / grow; vec4 n = n3( s * .62 + vec3( 0., - fxAge * .07, 0. ) + fxSeed ), m = n3( s * 1.75 + vec3( .3, - fxAge * .13, .1 ) ), k = n3( vec3( d * .8, fxSeed ) );
      float lump = n.r * .56 + m.g * .29 + m.a * .13 + ( n3( s * 4.9 + vec3( .1, - fxAge * .2, .7 ) ).a - .5 ) * .2, tall = fxTall * ( .3 + 1.5 * k.r * ( .5 + k.g ) ) , rr = r + ( ( lump - .5 ) * .24 + ( k.a - .5 ) * .1 ) * grow;
      // the wall behind the front: steep outside, thinning toward the middle, its top in heads
      float wall = smoothstep( fxFront + .05, fxFront - .03, rr ) * ( .05 + .95 * smoothstep( fxFront * .68 - .1, fxFront * .93, rr ) ); float f = wall * ( 1. - smoothstep( .25, 1.15, y / max( tall, 1e-3 ) ) );
      // jets thrown up and out of the blow, in spokes
      float spoke = smoothstep( .5, .86, n3( vec3( d * 1.15, fxSeed + .3 ) ).b * .8 + .25 * n.g ), slope = y / max( r - .03, .01 ), jet = spoke * smoothstep( .35, .75, slope ) * smoothstep( 2.6, 1.2, slope ) * smoothstep( fxFront * .85, fxFront * .25, length( p ) ) * exp( - fxAge * 1.5 );
      // and what hangs over the middle
      float mid = smoothstep( .3 + .1 * fxAge, .04, r + ( .5 - lump ) * .2 ) * smoothstep( .1 + .22 * min( fxAge, 1.4 ), .0, y + ( .5 - lump ) * .16 ) * .5;
      hot = exp( - r * 9. - y * 14. ) * exp( - fxAge * 2.2 ); f = max( f, max( jet * .8, mid ) ); f = clamp( ( f * 1.12 + ( lump - .5 ) * 1.5 - .42 ) * 2.6, 0., 1. ) * smoothstep( 0., .1, f ); return f * fxDust; }`;
  const SMOKE = `vec4 field( vec3 p, float far ) {
      float hot, k = dens( p, hot ); if ( k < .004 && hot < .01 ) return vec4( 0. ); float dummy, w = .35 + .65 * fxFront, s1 = dens( p + fxSun * .05 * w, dummy ), s2 = dens( p + fxSun * .13 * w, dummy ), a = k * 34. / w, lit = clamp( .5 + ( k - s1 ) * 1.5 + ( k - s2 ) * .7, .04, 1.4 ) * exp( - .95 * ( s1 + s2 ) );
      vec3 c = fxDc * ( .56 + .5 * lit ) * ( ( fxAmb + fxSunC * .07 ) * ( .42 + .5 * smoothstep( 0., fxTall, p.y ) ) * ( 1. - .35 * k ) + fxSunC * lit ); return vec4( c * a + fxC * hot * fxHot * ( 3. + 30. * k ), a ); }`;

  EFFECTS.shock = (S, opts = {}) => start(S, 'shock', opts, {
    defaults: { colour: '#ffb066', scale: 20, surface: '#77736c', soil: '#2c2622', dust: 1, dustColour: '#837b71', debris: 1, cracks: 1, ring: 1, glow: 1 }, made: ['ground', 'surface', 'soil', 'debris', 'cracks', 'floor', 'direction', 'position', 'to'], byScale: true,
    peak: h => (h.pace || Math.sqrt(h.options.scale / G)) * .62,
    build(h) {
      const o = h.options, s = o.scale, pace = h.pace = Math.sqrt(s / G), g = h.g = G / s, H = h.H = relief(h, o.ground, 1.45), R = K.rng(9100 + o.seed), small = lite();
      const down = h.down = V(0, -1, 0).applyQuaternion(q.copy(h.group.getWorldQuaternion(q2)).invert()), steep = down.y > -.3;
      // --- the lifted plates: a bowl with a raised rim, cut in rings, every plate a little off its place
      const rim = r => { const n = r / .3; return .046 * (r < .3 ? n * n * n : Math.exp(-(((r - .3) / .1) ** 2))) + .004; }, rings = small ? [.045, .1, .17, .25, .34, .45] : [.03, .065, .105, .155, .215, .285, .365, .455, .55], pos = [], rest = [], col = [], idx = [], plates = h.plates = [];
      const top = typeof o.surface === 'object' && o.surface?.isMaterial ? BLACK.clone().setScalar(.35) : new T.Color(o.surface), soil = new T.Color(o.soil);
      const N = rings.map((r, i) => Math.round((7 + i * 3.2) * (small ? .8 : 1))), jit = rings.map((r, i) => Array.from({ length: N[i] }, () => [(R() - .5) * .75, (R() - .5) * .5, R()])), pt = (i, j) => { const k = ((j % N[i]) + N[i]) % N[i], [dt, dr] = jit[i][k], gap = i ? rings[i] - rings[i - 1] : rings[0], t = (j + dt * .6) / N[i] * 2 * PI + i * .7, r = rings[i] + dr * gap * .8; return [Math.cos(t) * r, Math.sin(t) * r, t, r]; };
      const slab = (poly) => {
        // poly: points round it in the plane, counter-clockwise seen from above
        let cx = 0, cz = 0; for (const p of poly) { cx += p[0]; cz += p[1]; } cx /= poly.length; cz /= poly.length; const r = Math.hypot(cx, cz), out = 1 - ss(.34, .56, r); if (R() > .2 + 1.1 * out) return;
        const wide = Math.max(...poly.map(p => Math.hypot(p[0] - cx, p[1] - cz))), thick = Math.min(.03, wide * (.3 + .3 * R())), first = pos.length / 3, shade = .74 + .46 * R(), P = poly.map(p => { const k = .9 + .07 * R(); return [(p[0] - cx) * k, (p[1] - cz) * k]; }), rough = P.map(() => [(R() - .5) * .14, (R() - .5) * .3]);
        const put = (x, y, z, c, k) => { pos.push(x, y, z); rest.push((x + cx) * 5, y * 5 + R() * .02, (z + cz) * 5); col.push(c.r * k, c.g * k, c.b * k); }, n = P.length;
        const c0 = pos.length / 3; put(0, wide * .02, 0, top, shade); P.forEach(p => put(p[0], 0, p[1], top, shade * (.92 + .16 * R()))); for (let i = 0; i < n; i++) idx.push(c0, c0 + 1 + (i + 1) % n, c0 + 1 + i);
        P.forEach((p, i) => { const t = (i + 1) % n, e = pos.length / 3, w = P[t]; put(p[0], 0, p[1], top, shade * .8); put(w[0], 0, w[1], top, shade * .8); put(p[0] * (.9 + rough[i][0]), -thick * (1 + rough[i][1]), p[1] * (.9 + rough[i][0]), soil, 1.5); put(w[0] * (.9 + rough[t][0]), -thick * (1 + rough[t][1]), w[1] * (.9 + rough[t][0]), soil, 1.5); idx.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); });
        const t = Math.atan2(cz, cx), e = .02, up = (rim(r + e) - rim(r - e)) / (2 * e), gx = (H.at(cx + e, cz) - H.at(cx - e, cz)) / (2 * e), gz = (H.at(cx, cz + e) - H.at(cx, cz - e)) / (2 * e);
        const wild = ss(.06, .24, r) * out, lean = V(Math.cos(t), 0, Math.sin(t)), axis = V(lean.z, 0, -lean.x), base = new T.Quaternion().setFromUnitVectors(UP, V(-gx, 1, -gz).normalize());
        const tilt = -Math.atan(up) * 1.1 + (R() - .42) * .62 * wild, turn = new T.Quaternion().setFromAxisAngle(axis, tilt).multiply(new T.Quaternion().setFromAxisAngle(lean, (R() - .5) * .55 * wild)).multiply(new T.Quaternion().setFromAxisAngle(UP, (R() - .5) * .3 * wild));
        plates.push({ first, n: pos.length / 3 - first, at: V(cx, H.at(cx, cz), cz), y: rim(r) + thick * .55 * out + R() * .022 * wild - .004 * (1 - out), hop: (.02 + .05 * R()) * wild, base, turn, r });
      };
      for (let j = 0; j < N[0]; j++) { const A = pt(0, j), B = pt(0, j + 1); slab([[0, 0], A, B].map(p => [p[0], p[1]])); }
      for (let i = 1; i < rings.length; i++) {
        // the cells between two rings: every point of the outer ring belongs to the inner one nearest behind it
        const n = N[i], m = N[i - 1], near = j => { const t = pt(i, j)[2]; return Math.round((t - (i - 1) * .7) / (2 * PI) * m); };
        for (let j = 0; j < n; j++) { const A = pt(i, j), B = pt(i, j + 1), c = near(j), d = near(j + 1), P = [A, B]; for (let k = d; k >= c; k--) P.push(pt(i - 1, k)); slab(P.map(p => [p[0], p[1]])); }
      }
      if (plates.length) {
        const geo = new T.BufferGeometry(); h.p0 = new Float32Array(pos); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3).setUsage(T.DynamicDrawUsage)); geo.setAttribute('aRest', new T.Float32BufferAttribute(rest, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        const own = typeof o.surface === 'object' && o.surface?.isMaterial, mat = own ? [o.surface, stone(h)] : stone(h); if (own) { const uv = []; for (let i = 0; i < rest.length; i += 3) uv.push(rest[i] / 5 * s, rest[i + 2] / 5 * s); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.addGroup(0, idx.length, 0); }
        h.ground = new T.Mesh(geo, own ? o.surface.clone() : mat); if (own) mat[1].dispose(); h.ground.name = 'Lifted ground'; h.ground.castShadow = h.ground.receiveShadow = true; h.ground.frustumCulled = false; h.ground.userData.keep = h.ground.userData.noContact = true; h.group.add(h.ground); h.parts.push(h.ground); h.posed = null;
      }
      // --- the soil the plates came off, scorched toward the middle; it lies just over the old ground
      const nr = small ? 14 : 26, na = small ? 40 : 72, bp = [], bi = []; for (let i = 0; i <= nr; i++) for (let j = 0; j < na; j++) { const t = j / na * 2 * PI, r = i / nr * .66, x = Math.cos(t) * r, z = Math.sin(t) * r; bp.push(x, r, z); if (i) { const A = (i - 1) * na + j, B = (i - 1) * na + (j + 1) % na; bi.push(A, B, A + na, B, B + na, A + na); } }
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); bg.setIndex(bi);
      const heat = h.heat = { fxAge: u(0), fxFront: u(0), fxHot: u(0), ...H.uniforms, fxSoil: u(soil), fxSun: h.sun.dir, fxSunC: h.sun.col, fxAmb: h.sun.amb };
      h.bed = part(h, new T.Mesh(bg, shader(h, 'Impact bed', `${H.glsl} varying vec2 vQ; uniform float fxFront; void main() { vQ = position.xz; vec4 mv = modelViewMatrix * vec4( position.x, groundAt( position.xz ) + .0025, position.z, 1. ); vFar = - mv.z; mv.xyz *= .9985; gl_Position = projectionMatrix * mv; ${LOGV} }`,
        `varying vec2 vQ; uniform float fxFront, fxAge, fxHot; uniform vec3 fxSoil, fxSun, fxSunC, fxAmb; void main() { ${TAIL} float r = length( vQ ); vec4 n = n3( vec3( vQ * 1.9, fxSeed ) ), m = n3( vec3( vQ * 6.3, fxSeed + .5 ) ); float e = r + ( n.r - .5 ) * .3 + ( m.g - .5 ) * .1, a = smoothstep( .5, .2, e ) * .96 * smoothstep( r - .02, r + .02, fxFront );
          if ( a < .01 ) discard; vec3 c = fxSoil * ( .5 + .8 * m.a ) * ( fxAmb + fxSunC * max( fxSun.y, 0. ) * .8 ) * mix( .3, 1., smoothstep( .02, .3, r ) ); c += fxC * fxHot * ( smoothstep( .55, .95, n.b * .55 + m.b * .55 ) * smoothstep( .42, .03, r ) * 2.4 + exp( - r * r * 420. ) * 1.6 ); put( c * a, a * min( fxI * 2., 1. ) ); ${OUT} }`, heat)), 1);
      // --- cracks: bolts drawn in the ground
      const crack = [], nc = Math.round((small ? 9 : 17) * o.cracks), run = (from, t, l, w, d) => {
        const p = jagged(from, V(from.x + Math.cos(t) * l, 0, from.z + Math.sin(t) * l), d ? 16 : 32, .17, R, true); for (const v of p) v.y = 0; const r0 = Math.hypot(from.x, from.z); crack.push({ p: flat(p), w: k => w * (1 - k) ** .7 + .0003, u: [r0, r0 + l], id: R() });
        if (d < 2) for (let i = 0; i < 3 - d; i++) { const k = .2 + .65 * R(); run(p[Math.floor(k * (p.length - 1))], t + (R() < .5 ? -1 : 1) * (.45 + .6 * R()), l * (1 - k) * (.45 + .5 * R()), w * (1 - k) ** .7 * .7, d + 1); }
      };
      for (let i = 0; i < nc; i++) { const t = (i + R() * .8) / nc * 2 * PI, r = .1 + .2 * R(); run(V(Math.cos(t) * r, 0, Math.sin(t) * r), t + (R() - .5) * .5, .32 + .5 * R(), .0046 + .0052 * R(), 0); }
      if (crack.length) {
        // flat on the surface: a ribbon that does not turn to the camera
        h.cracks = ribbon(h, 'Ground cracks', { order: 2, min: .5, uniforms: heat, pars: `${H.glsl} uniform float fxFront, fxAge, fxHot; uniform vec3 fxSoil, fxAmb, fxSunC;`, vert: 'vec2 out2 = normalize( vec2( - dir.z, dir.x ) + 1e-6 ) * aR.x * aR.y; p.xz += out2; p.y = groundAt( p.xz ) + .0035; w = 0.; on = step( aR.z, fxFront + .04 ); vK.y = aR.y;',
          frag: `float d = abs( vR.x ), open = smoothstep( 0., .06, fxFront - vR.z ), e = 1. - smoothstep( open * .75, open + .02, d ); if ( e < .01 ) discard; vec3 c = fxSoil * ( .12 + .5 * d * d ) * ( fxAmb + .3 * fxSunC ); float n = n3( vec3( vR.z * 2.1, vK.y * 60., fxSeed ) ).r, k = fxHot * smoothstep( .85, .05, vR.z + ( .5 - n ) * .5 ) * ( 1. - d ); c += hotC( fxC, .3 * k ) * k * 2.2; put( c * e, e * .97 * min( fxI * 2., 1. ) ); ${OUT}` });
        h.cracks.material.uniforms.fxMin.value = 0; h.cracks.fill(crack);
      }
      // --- pieces in the air: each one's whole way is known at once
      const n = Math.round((small ? 70 : 190) * o.debris); h.pieces = [];
      if (n) {
        h.rock = rocks(h, n, stone(h, null, 1.3)); const floor = o.floor != null ? o.floor : null, wp = V();
        for (let i = 0; i < n; i++) {
          const t = R() * 2 * PI, r0 = .05 + .3 * R() ** .7, big = R() ** 4, size = (.0035 + .021 * big) * (.8 + .5 * R()), high = (.06 + .5 * R() * R()) * (1 - .45 * big), vy = Math.sqrt(2 * g * high), vr = vy * (.22 + .75 * R()), p0 = V(Math.cos(t) * r0, H.at(Math.cos(t) * r0, Math.sin(t) * r0) + size, Math.sin(t) * r0), v = V(Math.cos(t) * vr, vy, Math.sin(t) * vr), spin = V(R() - .5, R() - .5, R() - .5).normalize(), rate = (2 + 9 * R()) / pace, shape = V(.8 + .7 * R(), .6 + .5 * R(), .8 + .6 * R()).multiplyScalar(size), born = (r0 - .05) / 1.6 * pace; let land = 1e9;
          for (let k = 1; k < 240; k++) { const e = k * pace * .025; a.copy(p0).addScaledVector(v, e).addScaledVector(down, .5 * g * e * e); if (steep ? floor != null && wp.copy(a).applyMatrix4(h.group.matrixWorld).y < floor + size * s : a.y < H.at(a.x, a.z) + size * .45) { land = e; break; } }
          h.pieces.push({ p0, v, spin, rate, shape, born, land, q: new T.Quaternion().setFromEuler(new T.Euler(R() * 6, R() * 6, R() * 6)) }); C.copy(R() < .45 ? soil : top).multiplyScalar(R() < .45 ? 1.5 : .6 + .5 * R()); h.rock.setColorAt(i, C);
        }
      }
      // --- the dust, and the ring of pressed air ahead of it
      const D = { fxAge: heat.fxAge, fxFront: heat.fxFront, fxHot: heat.fxHot, fxTall: u(.1), fxDust: u(1), fxDc: u(new T.Color()), ...H.uniforms }; h.D = D;
      h.dust = volume(h, 'Impact dust', { pars: H.glsl + DUST, field: SMOKE, clip: 'if ( d.y < -.004 ) { float g0 = ( groundAt( ( vO + d * t1 ).xz ) - vO.y ) / d.y, g1 = ( groundAt( ( vO + d * g0 ).xz ) - vO.y ) / d.y, g2 = ( groundAt( ( vO + d * g1 ).xz ) - vO.y ) / d.y; if ( abs( g2 - g1 ) < .02 ) t1 = min( t1, g2 + .004 ); }', uniforms: D, steps: small ? 5 : 6 });
      const dome = new T.SphereGeometry(1, small ? 64 : 160, small ? 12 : 20, 0, 2 * PI, 0, PI * .5);
      h.ring = part(h, new T.Mesh(dome, shader(h, 'Impact ring', `${H.glsl} uniform float fxFront; varying vec3 vN, vM, vP; void main() { vec3 p = position * fxFront * vec3( 1., .2, 1. ); p.xz *= 1. + .035 * ( n3( position * .5 + fxSeed ).r - .5 ); vP = position; p.y += groundAt( p.xz ) * ( 1. - position.y ); vN = normalize( ( modelViewMatrix * vec4( position * vec3( 1., 1.6, 1. ), 0. ) ).xyz ); vec4 mv = modelViewMatrix * vec4( p, 1. ); vM = mv.xyz; vFar = - mv.z; gl_Position = projectionMatrix * mv; ${LOGV} }`,
        `varying vec3 vN, vM, vP; uniform float fxRing, fxHot; uniform vec3 fxAmb, fxSunC; void main() { ${TAIL} float n = n3( vP * vec3( 1.1, 2., 1.1 ) + fxSeed ).r, m = n3( vP * vec3( 3.1, 1.2, 3.1 ) + fxSeed ).b, y = vP.y + ( n - .5 ) * .16, foot = exp( - max( y, 0. ) * 17. ) * smoothstep( .1, .8, n + ( m - .5 ) * .3 ), low = exp( - max( y, 0. ) * 5. ) * smoothstep( .2, .9, m ), k = ( low * mix( .55, .3, fxDay ) + foot * .6 ) * fxRing * ( 1. - exp( - vP.y * 45. ) ); if ( k < .003 ) discard;
          vec3 air = ( fxAmb + fxSunC * .6 ) * .95; put( mix( air, fxC * ( 1.1 + fxDay ), .22 + .5 * foot ) * k * .7 + fxC * foot * k * 1.3 * fxHot, k * .55 ); ${OUT} }`, { ...D, fxRing: u(1), fxAmb: h.sun.amb, fxSunC: h.sun.col }, { side: T.DoubleSide })), 6); h.ring.frustumCulled = false;
      const band = new T.TorusGeometry(2, 1, 8, small ? 40 : 90).rotateX(PI / 2);
      h.warp = bend(h, band, `uniform float fxFront; void main() { vec3 o = normalize( vec3( position.x, 0., position.z ) + 1e-5 ), t = normal; vec3 p = o * fxFront + t * .075 * vec3( 1., 1.5, 1. ); vec4 mv = modelViewMatrix * vec4( p, 1. ), m2 = modelViewMatrix * vec4( o, 0. ); vZ = - mv.z; vB = vec4( m2.xy / length( modelViewMatrix[ 0 ].xyz ), dot( normalize( ( modelViewMatrix * vec4( normal, 0. ) ).xyz ), vec3( 0., 0., 1. ) ), projectionMatrix[ 1 ][ 1 ] * length( modelViewMatrix[ 0 ].xyz ) / max( vZ, .1 ) ); gl_Position = projectionMatrix * mv; }`,
        'gl_FragColor = vec4( vB.xy * pow( abs( vB.z ), 2. ) * min( vB.w, 1.2 ) * .006 * fxRing * fxI, 0., 0. );', { ...D, fxRing: h.ring.material.uniforms.fxRing }, 'uniform float fxRing;'); h.flare = flares(h, 1);
    },
    apply(h) { const o = h.options; h.D.fxDc.value.set(o.dustColour); h.keys = {}; },
    run(h, t) {
      const o = h.options, pace = h.pace, I = h.U.fxI.value; if (o.age != null) t = +o.age; else if (o.every > 0) t = ((t % o.every) + o.every) % o.every;
      const on = t >= 0, x = Math.max(0, t) / pace, front = 1.02 * (1 - Math.exp(-x * 1.75)), strong = Math.min(1.35, I ** .7); for (const p of h.parts) p.visible = on; if (!on) return;
      // A weaker blow gets less far: the ring, the plates' lift and the throw all follow it.
      const F = front * mix(.35, 1, Math.min(1, I)), late = Math.exp(-Math.max(0, x - 1.1) * .55); h.heat.fxAge.value = x; h.heat.fxFront.value = F; h.heat.fxHot.value = o.glow * Math.min(I, 1.4) * Math.exp(-x * .8);
      h.D.fxTall.value = (.05 + .2 * (1 - Math.exp(-x * 1.8)) + .035 * x) * strong; h.D.fxDust.value = o.dust * Math.min(1.5, I) * ss(0, .1, x) * late * (1 - ss(4.5, 8, x)); h.dust.visible = h.D.fxDust.value > .004; h.dust.box(Math.min(1.4, Math.max(F + .29, .34 + .1 * x)), h.H.lo - .01, h.H.hi + Math.max(h.D.fxTall.value * 1.75, x < 2.5 ? Math.min(.62, F * .8 + .06) : .3) + .03);
      h.ring.material.uniforms.fxRing.value = o.ring * Math.min(I, 1.4) * Math.exp(-x * 1.7) * ss(0, .06, x); h.ring.visible = h.ring.material.uniforms.fxRing.value > .01; if (h.warp) h.warp.visible = h.ring.visible;
      h.flare.put([{ at: a.set(0, .02 + H0(h), 0).clone(), size: .3 * strong, k: o.glow * I * Math.exp(-x * 5) * ss(0, .04, x), hot: .8, rays: .8 }]); h.light(0, a.set(0, .09, 0), 4.5 * o.glow * I * Math.exp(-x * 1.9), .85);
      const key = Math.min(x, 9).toFixed(4) + I; if (h.keys.at === key) return; h.keys.at = key;
      if (h.ground) {
        const P = h.ground.geometry.attributes.position, A = P.array, p0 = h.p0;
        for (const p of h.plates) {
          const e = (F - p.r) * 9, k = clamp(e), up = k * k * (3 - 2 * k), hop = k > 0 ? p.hop * Math.exp(-Math.max(0, e - .5) * .9) * Math.sin(Math.min(PI, e * 1.1)) : 0, y = p.at.y + (p.y * up * strong + hop * strong) - (1 - up) * .035; q.identity().slerp(p.turn, up * strong > 1 ? 1 : up * strong).premultiply(p.base); m4.compose(a.set(p.at.x, y, p.at.z), q, sc.setScalar(k > 0 ? 1 : 0)); const E = m4.elements;
          for (let i = p.first * 3, n = (p.first + p.n) * 3; i < n; i += 3) { const X = p0[i], Y = p0[i + 1], Z = p0[i + 2]; A[i] = E[0] * X + E[4] * Y + E[8] * Z + E[12]; A[i + 1] = E[1] * X + E[5] * Y + E[9] * Z + E[13]; A[i + 2] = E[2] * X + E[6] * Y + E[10] * Z + E[14]; }
        }
        P.needsUpdate = true;
      }
      if (h.rock) {
        const n = Math.round(h.pieces.length * Math.min(1, I)); h.pieces.forEach((p, i) => {
          const e = Math.min(t - p.born, p.land), show = i < n && e > 0 && !(p.land > 1e8 && x > 6); a.copy(p.p0).addScaledVector(p.v, Math.max(0, e) * (.7 + .3 * strong)).addScaledVector(h.down, .5 * h.g * e * e); if (e === p.land && p.land < 1e8 && h.down.y < -.3) a.y = h.H.at(a.x, a.z) + p.shape.y * .4;
          q.setFromAxisAngle(p.spin, p.rate * e).multiply(p.q); m4.compose(a, q, sc.copy(p.shape).multiplyScalar(show ? 1 : 0)); h.rock.setMatrixAt(i, m4);
        }); h.rock.instanceMatrix.needsUpdate = true;
      }
    },
  });
  const H0 = h => h.H.at(0, 0);

  // ------------------------------------------------------------------ the whirlwind
  // Radii as shares of the height: base at the foot, top at the head, curve how late it opens; body how thick the funnel is,
  // skirt how wide the cloud at its foot, core how hollow it is (0 full, 1 a tube).
  const FORMS = { devil: { base: .035, top: .13, curve: .8, body: .55, skirt: .13, core: .55 }, tornado: { base: .035, top: .3, curve: 2.3, body: 1.25, skirt: .2, core: .35 } };
  const WIND = `uniform float fxFree, fxGo, fxSway, fxBody, fxSkirt, fxCore, fxFloor; uniform vec3 fxShape, fxDc, fxDown;
    float radius( float y ) { return fxShape.x + ( fxShape.y - fxShape.x ) * pow( clamp( y, 0., 1. ), fxShape.z ); }
    vec2 lean( float y ) { float k = fxSway * y * ( .35 + .65 * y ); return ( vec2( n3( vec3( .13 + fxSeed, y * .26 - fxGo * .006, fxGo * .004 ) ).r, n3( vec3( .61, y * .26 - fxGo * .006, fxGo * .004 + fxSeed ) ).g ) - .5 ) * k * .62; }
    vec2 turn( vec2 p, float a ) { float c = cos( a ), s = sin( a ); return vec2( c * p.x - s * p.y, s * p.x + c * p.y ); }`;
  const FUNNEL = `
    float dens( vec3 p, out float low ) {
      low = 0.; if ( p.y < 0. || p.y > 1. || dot( p, fxDown ) > fxFloor ) return 0.;
      vec2 c = p.xz - lean( p.y ); float r = length( c ), R = radius( p.y ), x = r / R, wide = fxSkirt * ( 1. - .45 * smoothstep( 0., .16, p.y ) ); if ( x > 1.7 && r > wide * 1.5 ) return 0.;
      // turned back by how far it has spun: the noise stands still in the turning air; its bands climb as a screw
      vec2 s = turn( c / R, fxGo - p.y * 5.5 - .5 * log( x + .25 ) ); vec4 n = n3( vec3( s * .3, p.y * 1.25 - fxGo * .012 ) + fxSeed ), m = n3( vec3( s * .85, p.y * 2.1 - fxGo * .02 ) );
      float lump = n.r * .6 + m.g * .36 + ( n3( vec3( s * 2.3, p.y * 5.5 - fxGo * .03 ) ).a - .5 ) * .2, edge = x + ( .5 - lump ) * .7, f = smoothstep( 1.08, .7, edge ) * mix( 1., smoothstep( .05, .85, x ), fxCore );
      f *= mix( .32, 1.35, smoothstep( .3, .72, lump ) ) * fxBody * ( 1. - smoothstep( .84, 1., p.y ) ) * smoothstep( 0., .03, p.y + .015 );
      // the cloud at the foot, slower and rough
      vec2 g = turn( p.xz / wide, fxGo * .5 ); vec4 k = n3( vec3( g * .34, p.y * 2.2 - fxGo * .01 ) + fxSeed * 1.7 ), j = n3( vec3( g * .95, p.y * 5. ) ); float l2 = k.g * .58 + j.r * .38 + ( n3( vec3( g * 2.6, p.y * 13. ) ).a - .5 ) * .2, h = fxSkirt * ( .3 + 1.15 * k.r );
      low = smoothstep( 1.12, .35, r / wide + ( .5 - l2 ) * .9 ) * smoothstep( 1., .15, p.y / h + ( .5 - l2 ) * .9 ) * smoothstep( .36, .62, l2 ) * 1.1 * min( fxBody * 1.6, 1.2 ) * mix( 1., smoothstep( 0., fxSkirt * .55, p.y ) * .8, fxFree );
      return max( f, low ); }
    vec4 field( vec3 p, float far ) {
      float low, k = dens( p, low ); if ( k < .004 ) return vec4( 0. ); float d2, R = radius( p.y ), s = dens( p + fxSun * R * .55, d2 ) + .7 * dens( p + fxSun * R * 1.3, d2 ), a = k * 2.4 / max( mix( R, .06, .25 ), .03 ) * min( fxI, 1.4 );
      vec3 c = mix( fxC2, fxDc, clamp( low / max( k, 1e-3 ) + smoothstep( .45, 0., p.y ) * .75, 0., 1. ) ) * ( fxAmb * .82 + fxSunC * exp( - s * 1.5 ) ); return vec4( c * a, a ); }`;

  EFFECTS.wind = (S, opts = {}) => start(S, 'wind', { lights: 0, ...opts }, {
    defaults: { colour: '#b9b4ab', dustColour: '#94836e', scale: 60, form: 'tornado', spin: 1, sway: 1, debris: 1, streaks: 1, debrisColours: ['#5a4a3a', '#6f6a63', '#3d3a37', '#8a7358', '#7c5a44'] }, made: ['form', 'debris', 'streaks', 'debrisColours', 'floor', 'sway'],
    build(h) {
      const o = h.options, F = h.F = { ...FORMS.tornado, ...(typeof o.form === 'string' ? FORMS[o.form] || (console.error('EFFECTS.wind: no form ' + o.form), {}) : o.form) }, R = K.rng(5200 + o.seed), small = lite(), W = h.W = { fxFree: u(0), fxGo: u(0), fxSway: u(o.sway), fxBody: u(F.body), fxSkirt: u(F.skirt), fxCore: u(F.core), fxShape: u(V(F.base, F.top, F.curve)), fxDc: u(new T.Color()), fxDown: u(V(0, -1, 0)), fxFloor: u(1e6) };
      const far = Math.max(F.top * 1.35, F.skirt * 1.4) + .13 * o.sway; h.body = volume(h, 'Whirlwind', { pars: WIND, field: FUNNEL, uniforms: W, steps: small ? 3 : 5 }); h.body.box(far, 0, 1);
      // Threads of dust drawn round the funnel. The way each takes is a screw line, worked out in the shader; aK.y is its number.
      const n = Math.round((small ? 34 : 90) * o.streaks); if (n) {
        h.streaks = ribbon(h, 'Wind streaks', { order: 6, min: 1, uniforms: { ...W, fxAmb: h.sun.amb, fxSunC: h.sun.col }, pars: WIND + ` vec3 way( float id, float back ) { vec3 r = fract( vec3( id * .754877, id * .569841, id * .438579 ) + .13 ); float y = fract( r.x + abs( fxGo ) * ( .006 + .008 * r.y ) ) ; y = y * y * .9 + .012; float R = max( radius( y ), fxSkirt * .55 * ( 1. - smoothstep( 0., .22, y ) ) ) * ( .95 + .45 * r.z ), t = r.y * 6.283 - fxGo * ( 1.12 - .3 * r.z ) + back; return vec3( cos( t ) * R, y + back * .004, sin( t ) * R ) + vec3( lean( y ), 0. ).xzy; }`,
          vert: 'float id = aK.y, back = aR.z * ( .35 + .9 * fract( id * .37 ) ); p = way( id, back ); dir = way( id, back + .03 ) - p; on = step( dot( p, fxDown ), fxFloor ); vK.y = p.y;',
          frag: `float g = ( 1. - abs( vR.x ) ) * sin( vR.z * 3.14 ), k = g * .5 * mix( .55, 1., vK.z ) * ( 1. - smoothstep( .75, .95, vK.y ) ) * min( fxI, 1.2 ); vec3 c = mix( fxDc, fxC2, smoothstep( .1, .6, vK.y ) ) * ( fxAmb * .8 + fxSunC * .75 ); put( c * k, k ); ${OUT}` });
        h.streaks.material.fragmentShader = h.streaks.material.fragmentShader.replace('void main()', 'uniform vec3 fxAmb, fxSunC;\nvoid main()');
        h.streaks.fill(Array.from({ length: n }, (_, i) => ({ p: new Array(small ? 24 : 42).fill(0), w: .0007 + .0016 * R() ** 2, id: i + 1 })));
      }
      const m = Math.round((small ? 60 : 150) * o.debris); h.pieces = []; if (m) {
        h.rock = rocks(h, m, stone(h, null, 1.3)); for (let i = 0; i < m; i++) {
          const flat = R() < .45, s = (.0016 + .0075 * R() ** 3) * (flat ? 1.5 : 1); h.pieces.push({ y: R(), rise: .007 + .012 * R(), out: .9 + .75 * R(), t: R() * 2 * PI, fast: .62 + .3 * R(), spin: V(R() - .5, R() - .5, R() - .5).normalize(), rate: 1.5 + 3 * R(), shape: V(1, flat ? .16 : .7, flat ? 1.7 : .9).multiplyScalar(s), bob: R() * 6 });
          h.rock.setColorAt(i, C.set(o.debrisColours[Math.floor(R() * o.debrisColours.length)]).multiplyScalar(.7 + .5 * R()));
        }
      }
    },
    apply(h) { const o = h.options, W = h.W; h.U.fxC2.value.set(o.colour); W.fxDc.value.set(o.dustColour); W.fxFree.value = 1 - ss(.55, .8, o.direction.y); if (o.floor != null) { W.fxDown.value.set(0, -1, 0).applyQuaternion(q.copy(h.group.getWorldQuaternion(q2)).invert()); W.fxFloor.value = (h.group.getWorldPosition(a).y - o.floor) / o.scale; } else { W.fxDown.value.set(0, -1, 0); W.fxFloor.value = 1e6; } },
    run(h, t) {
      // Bigger ones turn slower, as they do: the speed at the wall grows only with the root of the size.
      const o = h.options, go = t * 5.4 * o.spin * Math.sqrt(G / o.scale) * .62 + o.seed, I = h.U.fxI.value; h.W.fxGo.value = go % 1e4; h.W.fxBody.value = h.F.body * Math.min(1.3, .25 + .75 * I) * Math.min(1, I * 3); const dir = Math.sign(o.spin) || 1;
      if (h.streaks) h.streaks.visible = I > 0;
      if (h.rock) {
        const n = Math.round(h.pieces.length * Math.min(1, I)), F = h.F, g0 = h.W.fxGo.value; h.pieces.forEach((p, i) => {
          const y0 = ((p.y + Math.abs(go) * p.rise) % 1 + 1) % 1, y = y0 ** 1.5 * .8 + .01, r = Math.max(F.base + (F.top - F.base) * y ** F.curve, F.skirt * .6 * (1 - ss(0, .25, y))) * p.out, e = p.t - go * p.fast, show = i < n; { const k = o.sway * y * (.35 + .65 * y) * .62, v = y * .26 - g0 * .006, w = g0 * .004, sd = h.U.fxSeed.value; b.set((readNoise(.13 + sd, v, w, 0) - .5) * k, 0, (readNoise(.61, v, w + sd, 1) - .5) * k); }   // the funnel's own bend (WIND lean)
          a.set(Math.cos(e) * r, y + .012 * Math.sin(go * .9 + p.bob) * ss(0, .06, y), Math.sin(e) * r).add(b); if (a.dot(h.W.fxDown.value) > h.W.fxFloor.value) sc.setScalar(0); else sc.copy(p.shape).multiplyScalar(show ? ss(0, .04, y0) * (1 - ss(.9, 1, y0)) : 0);
          q.setFromAxisAngle(p.spin, go * p.rate * dir); m4.compose(a, q, sc); h.rock.setMatrixAt(i, m4);
        }); h.rock.instanceMatrix.needsUpdate = true;
      }
    },
  });
  EFFECTS.FORMS = FORMS;
})();
