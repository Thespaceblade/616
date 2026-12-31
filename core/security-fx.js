// 616 | What guards a place: laser grids, a scanning sheet of light, alarm lamps, camera cones and doors with a lock. Load after core/lib.js and core/fx.js.
//
// Sizes are always metres, so the same grid serves across a corridor or inside a tube seven centimetres wide.
//
//   const L = SECFX.lasers(into, lines, { width, halo, colour, power })     lines: [[[x, y, z], [x, y, z]], ...]. One draw for all of them
//        width .002   the bright core    halo 7   the soft light round it, in widths    L.power(k)   0 off to 1; L.set(i, k) one beam
//   SECFX.grid.tube({ at, r, depth, rows, per, turn, tilt })               lines across a tube that runs down from `at`: rows of `per` beams, each row turned on
//   SECFX.grid.wall({ at, ry, w, h, cols, rows })                          lines across an opening: upright and level
//   SECFX.sockets(into, lines, { r, material })                            the small lens at both ends of each beam
//   const s = SECFX.scan(into, { at, ry, w, h, colour, power })             a sheet of light that sweeps down a space; s.at(k), k 0..1 (top to foot)
//   const a = SECFX.alarm(into, { at, size, colour, power, lamp })          a warning lamp; a.set(on, turn): its reflector turns, no flashing. lamp: true adds a light
//   const c = SECFX.cone(into, { at, to, angle, colour, power })            what a camera sees, as a faint cone; c.aim([x, y, z])
//   const d = SECFX.door({ leaves: [[object, [dx, dy, dz]], ...], lamp })   d.set(k), 0 shut to 1 open; d.state('locked' | 'open' | 'alarm') colours the lamp
//
// Light is additive. Nothing here blinks fast: a warning lamp turns, it does not flash (photosensitive viewers).
window.SECFX = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, { sin, cos, max, min, hypot, tan, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const glow = o => K.mat.shader({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, ...o });

  // A beam is a strip that always turns its face to the eye: bright in the middle, a soft halo to both sides, never thinner than a pixel.
  function lasers(into, lines, { width = .002, halo = 7, colour = '#ff2a1a', power = 1, name = 'Lasers' } = {}) {
    const n = lines.length, A = new Float32Array(n * 12), B = new Float32Array(n * 12), C = new Float32Array(n * 12), ix = [];
    lines.forEach(([a, b], i) => { for (let j = 0; j < 4; j++) { A.set(a, (i * 4 + j) * 3); B.set(b, (i * 4 + j) * 3); C.set([j & 1 ? 1 : -1, j >> 1, 1], (i * 4 + j) * 3); } const q = i * 4; ix.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(A, 3)); g.setAttribute('b', new T.BufferAttribute(B, 3)); g.setAttribute('c', new T.BufferAttribute(C, 3)); g.setIndex(ix);
    const m = glow({ uniforms: { w: { value: width }, h: { value: halo }, col: { value: new T.Color(colour) }, k: { value: power } },
      vertexShader: `attribute vec3 b, c; uniform float w, h; varying vec3 q; varying float thin;
        void main() { vec4 A = modelViewMatrix * vec4( position, 1. ), B = modelViewMatrix * vec4( b, 1. ), P = mix( A, B, c.y );
          float s = length( modelMatrix[0].xyz ), px = 2. * abs( P.z ) / ( projectionMatrix[1][1] * 900. ), W = max( w * s, px * 1.2 ); thin = clamp( w * s / W, .25, 1. );
          vec3 side = normalize( cross( B.xyz - A.xyz, P.xyz ) ); P.xyz += side * c.x * W * h * .5; q = c; gl_Position = projectionMatrix * P; }`,
      fragmentShader: `uniform vec3 col; uniform float k, h; varying vec3 q; varying float thin;
        void main() { float d = abs( q.x ), core = smoothstep( 1.6 / h, .5 / h, d ), soft = pow( 1. - d, 3. ); gl_FragColor = vec4( ( col * soft * .5 + mix( col, vec3( 1. ), .72 ) * core * 2.6 ) * k * q.z * thin, 1. ); }` });
    const o = new T.Mesh(g, m); o.name = name; o.frustumCulled = false; o.renderOrder = 6; o.userData.noContact = true; into.add(o);
    o.power = v => { m.uniforms.k.value = v * power; o.visible = v > 0; }; o.set = (i, v) => { for (let j = 0; j < 4; j++) C[(i * 4 + j) * 3 + 2] = v; g.attributes.c.needsUpdate = true; }; o.lines = lines; return o;
  }
  const grid = {
    tube({ at = [0, 0, 0], r = .035, depth = .2, rows = 6, per = 3, turn = .6, tilt = 0, first = .3 } = {}) {
      const out = []; for (let j = 0; j < rows; j++) for (let i = 0; i < per; i++) { const y = at[1] - depth * (rows > 1 ? first / rows + (1 - first / rows) * j / (rows - 1) : .5), a = j * turn, off = (i - (per - 1) / 2) * 2 * r / (per + .6), half = sqrt(max(0, r * r - off * off)), c = cos(a), s = sin(a), p = u => [at[0] + c * u - s * off, y + tilt * u, at[2] + s * u + c * off]; out.push([p(-half), p(half)]); }
      return out;
    },
    wall({ at = [0, 0, 0], ry = 0, w = 2, h = 2.4, cols = 0, rows = 6 } = {}) {
      const out = [], p = (x, y) => [at[0] + x * cos(ry), at[1] + y, at[2] - x * sin(ry)]; for (let i = 0; i < rows; i++) { const y = h * (i + .5) / rows; out.push([p(-w / 2, y), p(w / 2, y)]); } for (let i = 0; i < cols; i++) { const x = w * ((i + .5) / cols - .5); out.push([p(x, 0), p(x, h)]); } return out;
    },
  };
  function sockets(into, lines, { r = .004, material } = {}) {
    const o = new T.InstancedMesh(K.kit.shape.drum(16), material || K.surface('metal', { color: '#2a2e33' }), lines.length * 2), q = new T.Quaternion(), M = new T.Matrix4(), up = V(0, 1, 0);
    lines.forEach(([a, b], i) => { const A = V(...a), B = V(...b); q.setFromUnitVectors(up, B.clone().sub(A).normalize()); o.setMatrixAt(i * 2, M.compose(A, q, V(r, r * 1.2, r))); o.setMatrixAt(i * 2 + 1, M.compose(B, q, V(r, r * 1.2, r))); });
    o.name = 'Laser sockets'; o.userData.noContact = true; into.add(o); return o;
  }
  function scan(into, { at = [0, 0, 0], ry = 0, w = 2, h = 2, colour = '#6fd0ff', power = .6 } = {}) {
    const m = glow({ uniforms: { col: { value: new T.Color(colour) }, k: { value: power }, e: { value: .5 } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      fragmentShader: 'uniform vec3 col; uniform float k, e; varying vec2 u; void main() { float d = u.y - e, s = exp( - abs( d ) * 160. ) + .16 * exp( - max( d, 0. ) * 9. ) * step( 0., d ), side = smoothstep( 0., .06, u.x ) * smoothstep( 1., .94, u.x ); gl_FragColor = vec4( col * s * side * k, 1. ); }' });
    const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(at[0], at[1] + h / 2, at[2]); o.rotation.y = ry; o.name = 'Scan'; o.renderOrder = 6; o.userData.noContact = true; into.add(o); o.at = k => { m.uniforms.e.value = 1 - clamp(k); }; return o;
  }
  function alarm(into, { at = [0, 0, 0], size = .08, colour = '#ff2a12', power = 3, lamp = false, reach = 6 } = {}) {
    const g = new T.Group(), lit = K.emis(colour, power), dome = new T.Mesh(K.kit.shape.dome(20, 10), lit), foot = new T.Mesh(K.kit.shape.drum(20), K.surface('rubber', { color: '#15171a' })), fan = new T.Group(); lit.userData.noShadow = true;
    dome.scale.set(size * .8, size * 1.3, size * .8); foot.scale.set(size, size * .4, size); foot.position.y = -size * .2; for (const s of [-1, 1]) cone(fan, { at: [0, size * .4, 0], to: [s * size * 22, size * .4, 0], angle: .5, colour, power: .1 });
    g.add(dome, foot, fan); g.position.set(...at); g.name = 'Alarm lamp'; let L = null; if (lamp) { L = K.lamp('flare', colour, 1, reach, 2); L.position.y = size * 2; g.add(L); } into.add(g);
    g.set = (on, turn = 0) => { lit.emissiveIntensity = on ? power : power * .06; fan.visible = !!on; fan.rotation.y = turn; if (L) L.intensity = on ? 1 : 0; }; g.set(false); return g;
  }
  function cone(into, { at = [0, 0, 0], to = [0, 0, 3], angle = .6, colour = '#7fd6ff', power = .16 } = {}) {
    const m = glow({ uniforms: { col: { value: new T.Color(colour) }, k: { value: power } }, vertexShader: 'varying float d; varying vec3 n, v; void main() { d = 1. - uv.y; n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4( position, 1. ); v = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 col; uniform float k; varying float d; varying vec3 n, v; void main() { float f = pow( abs( dot( normalize( n ), normalize( v ) ) ), 1.6 ); gl_FragColor = vec4( col * k * f * pow( 1. - d, 1.5 ), 1. ); }' });
    const g = new T.ConeGeometry(1, 1, 32, 1, true); g.translate(0, -.5, 0); g.rotateX(-PI / 2); const o = new T.Mesh(g, m); o.name = 'Camera cone'; o.renderOrder = 6; o.userData.noContact = true; o.position.set(...at); into.add(o);   // its point at `at`, opening along +z
    o.aim = p => { const d = hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]), r = d * tan(angle / 2); o.scale.set(r, r, d); o.quaternion.setFromUnitVectors(V(0, 0, 1), V(...p).sub(V(...at)).normalize()); }; o.aim(to); return o;
  }
  const STATES = { locked: '#ff3a1c', open: '#4dff9a', alarm: '#ff1d0c', idle: '#5fb4ff' };
  function door({ leaves = [], lamp = null } = {}) {
    const home = leaves.map(([o]) => o.position.clone()), d = { k: 0, is: 'idle', set(k) { d.k = clamp(k); const e = d.k * d.k * (3 - 2 * d.k); leaves.forEach(([o, v], i) => o.position.set(home[i].x + v[0] * e, home[i].y + v[1] * e, home[i].z + v[2] * e)); return d; }, state(s) { if (lamp) lamp.emissive.set(STATES[s] || STATES.idle); d.is = s; return d; } }; return d;
  }
  return { lasers, grid, sockets, scan, alarm, cone, door, STATES };
})();
