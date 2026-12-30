// 616 | Many suits in the air at once: streams, arrival times, places to stop, and what each costs to draw. Built on core/flight.js.
//
//   ARMADA.route({ lane, t, to, end, file }, { from, spread, speed, rise })     -> a FLIGHT.path that comes in from afar in a stream and stops at `to`
//       from    [x, y, z] where the streams start                 lane    0, 1, 2 ... which stream: they lie beside and above each other
//       t       the second it stops at `to`                       file    its place in its stream (0 first), which sets it a little aside
//       spread  metres between the streams far out; below zero they lie the other way round, so that they fan out and do not cross
//       end     'hover': it stops upright in the air and holds     'land': it comes down on `to`, which is where its feet will be
//   const A = ARMADA.build(S, slots, o)                           everything that flies, for one scene
//       slots   [{ path, end, face, fill }], face: [x, z] it looks along when it stands or hovers; fill: { fig, jets } as scenes/malibu-armor.js gives, or null for an empty slot
//       o       near: [fade out, gone] metres from the eye for the light of an EMPTY slot ([95, 55]); whole: how many filled slots are drawn whole at
//               most (3), the nearest within `reach` metres of the eye (90); cell: size in metres of the mesh of the far copies (.05);
//               fine: { n: 8, cell: .016, reach: 60 } the next nearest get a finer copy; paint: the material of the copies; ground: (x, z) -> height of the flat
//               surface below, or null, or [height, how far its edge is]; steps: how finely a trail is drawn (34); life: seconds a trail lasts (3.4); glow: thruster light (1)
//     A.at(t)              puts all of it where second t has it; no history, so a still, a loop and a jump in time agree
//     A.eye(camera)        tells it where it is seen from (S.cull does this)
//     A.smoke(emitter)     the same emitter of K.fx.billows, its smoke lit by the thrusters that pass it
//     A.spots              [{ p, k }] where the lights are now and how strong
//     A.stats()            { slots, filled, whole, far, tris } of the suits alone
//   ARMADA.far(fig, pose, cell)     a figure in a pose as one light mesh with its colours in the corners: { geometry, tris, was }
//
// LEVEL OF DETAIL. Four steps, and an empty slot has the last one only:
//   whole   the figure itself with its limbs moved by core/flight.js: one draw for each joint and surface (83 for the Mark II and III of core/armor.js),
//           so only a few of them, and only near the eye. Which ones follows the eye; one is made ready the first time it comes near
//   fine    a copy of it in one mesh, in the pose it needs (flying, hovering, standing), on a grid of 1.6 cm: one draw a suit, and it does not move its limbs
//   far     the same on a coarse grid of `cell` metres: one draw a suit, and few triangles
//   light   one thruster light and a trail. All of them together are two draws, and the light on the ground is a third. Past 260 m a light keeps
//           its size on the screen, as glare in an eye or a lens does, up to 2.6 times its true one
// Suits cast no shadow and are left out of the mirror in the water (their lights are in it): while a scene runs, both are drawn again for every picture,
// which would count each suit two or three times. No suit has a lamp of its own: a real light costs every lit surface on the screen, and there are thirty-odd suits.
//
// THE COLOUR IS NEUTRAL, one for all: what a thruster looks like is part of a suit's design, and an empty slot must not suggest one.
window.ARMADA = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, CORE = '#ffffff', EDGE = '#dfe7f2', UP = V(0, 1, 0);

  // ---------- where
  // A stream runs level far out, then each suit leaves it, sinks, turns to its own place and stops.
  function route(r, { from = [-1500, 330, -620], spread = 46, speed = 105, rise = 20 } = {}) {
    const to = V(...r.to), lane = r.lane || 0, file = r.file || 0, side = V(-from[2], 0, from[0]).normalize(), up = r.end === 'land' ? 1.1 : 0;
    const off = (k, y) => side.clone().multiplyScalar(((lane % 3) - 1) * spread * k + Math.sin(file * 2.4 + lane) * 9 * k).add(V(0, ((lane / 3 | 0) * 40 + Math.cos(file * 1.7 + lane) * 15) * y, 0));
    const start = V(...from).add(off(1, 1)), L = start.distanceTo(to), fly = L / speed, mid = start.clone().lerp(to, .62).add(off(.8, .9)).add(V(0, rise * 1.6, 0)), turn = start.clone().lerp(to, .88).add(off(.35, .4)).add(V(0, rise, 0));
    const over = to.clone().add(V(0, up + (r.end === 'land' ? 5 : 1.5), 0)), hold = to.clone().add(V(0, up, 0)), t = r.t, K = [
      { t: t - fly - 1.6, p: start }, { t: t - fly * .38 - 1.4, p: mid }, { t: t - fly * .12 - 1, p: turn }, { t: t - .35, p: over }, { t: t + (up ? 1.1 : .5), p: hold, still: 1 }, { t: t + 60, p: hold, still: 1 }];
    // its clock starts below zero for the first ones: the path itself runs from 0
    const t0 = K[0].t, p = FLIGHT.path(K.map(k => ({ ...k, t: k.t - t0, p: k.p.toArray() })));
    return { t0, end: t, dur: p.dur, at: (s, o) => p.at(s - t0, o), vel: (s, o) => p.vel(s - t0, o), acc: (s, o) => p.acc(s - t0, o) };
  }

  // ---------- a far copy: every mesh of a posed figure in one, its corners gathered on a grid, what collapses left out
  // The colour of a corner is its material's, times its picture's there. Corners keep their own normals, so a fine copy is as smooth as the figure.
  const pixels = map => { try { const w = 128, c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(map.image, 0, 0, w, w); const d = g.getImageData(0, 0, w, w).data, srgb = map.encoding === T.sRGBEncoding; return (u, v, out) => { u = (u * map.repeat.x + map.offset.x) % 1; v = (v * map.repeat.y + map.offset.y) % 1; if (u < 0) u++; if (v < 0) v++; const i = ((map.flipY ? 1 - v : v) * (w - 1) | 0) * w + (u * (w - 1) | 0); out.setRGB(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255); return srgb ? out.convertSRGBToLinear() : out; }; } catch (e) { return null; } };
  function far(fig, pose, cell = .05) {
    if (pose) FLIGHT.wear(fig, FLIGHT.mix({ [pose]: 1 })); fig.updateMatrixWorld(true); const inv = fig.matrixWorld.clone().invert(), pos = [], nor = [], col = [], c = new T.Color(), px = new T.Color(), p = V(), M = new T.Matrix4(), NM = new T.Matrix3(), I = new T.Matrix4(), seen = new Map(); let was = 0;
    fig.traverseVisible(o => {   // (a part hidden with its parent, like the hands of a suit with claws, is left out)
      if (!o.isMesh || !o.geometry.attributes.position) return; const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, ix = g.index, vc = g.attributes.color, m = Array.isArray(o.material) ? o.material[0] : o.material, n = ix ? ix.count : P.count;
      if (m.transparent) return; const base = (m.color || new T.Color('#888')).clone(); if (m.emissive && m.emissiveIntensity) base.add(m.emissive.clone().multiplyScalar(Math.min(1, m.emissiveIntensity)));
      let pic = null; if (m.map && m.map.image && U) { if (!seen.has(m.map)) seen.set(m.map, pixels(m.map)); pic = seen.get(m.map); }
      const each = o.isInstancedMesh ? o.count : 1; for (let q = 0; q < each; q++) {
        M.copy(inv).multiply(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(q, I); M.multiply(I); } NM.getNormalMatrix(M); was += n / 3;
        for (let i = 0; i < n; i += 3) {
          const tri = []; for (let j = 0; j < 3; j++) { const k = ix ? ix.getX(i + j) : i + j; p.fromBufferAttribute(P, k).applyMatrix4(M); tri.push([Math.round(p.x / cell), Math.round(p.y / cell), Math.round(p.z / cell), k]); }
          const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; if (same(tri[0], tri[1]) || same(tri[1], tri[2]) || same(tri[0], tri[2])) continue;
          for (const [x, y, z, k] of tri) { pos.push(x * cell, y * cell, z * cell); if (N) { p.fromBufferAttribute(N, k).applyMatrix3(NM).normalize(); nor.push(p.x, p.y, p.z); } else nor.push(0, 0, 0); c.copy(base); if (pic) c.multiply(pic(U.getX(k), U.getY(k), px)); if (vc) c.multiply(px.setRGB(vc.getX(k), vc.getY(k), vc.getZ(k))); col.push(c.r, c.g, c.b); }
        }
      }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); if (nor.length && nor.every(v => v === 0)) g.computeVertexNormals(); g.computeBoundingSphere(); return { geometry: g, tris: pos.length / 9, was };
  }
  // what a suit does once it has landed: core/flight.js has only poses for the air
  if (!FLIGHT.POSES.stand) FLIGHT.add('stand', { lean: .02, nod: .06, hip: [[-.05, .12], [.03, .12]], knee: .06, foot: 0, hand: [.36, -.02, .06], pole: [1, 0, -.7], palm: [-.9, -.2, 0], boot: 0, jet: 0 });

  const additive = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
  // light lying on the ground or the water below, all in one draw
  function pools(S, n) {
    const q = new T.PlaneGeometry(2, 2); q.rotateX(-PI / 2); const g = new T.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); const A = new Float32Array(n * 4), at = new T.InstancedBufferAttribute(A, 4).setUsage(T.DynamicDrawUsage), B = new Float32Array(n), bt = new T.InstancedBufferAttribute(B, 1).setUsage(T.DynamicDrawUsage); g.setAttribute('iA', at); g.setAttribute('iB', bt);
    const m = K.mat.shader({ ...additive, uniforms: { col: { value: new T.Color(EDGE) } }, vertexShader: 'attribute vec4 iA; attribute float iB; varying vec2 q; varying float k; void main(){ q = position.xz; k = iB; gl_Position = projectionMatrix * viewMatrix * vec4(iA.x + position.x * iA.w, iA.y, iA.z + position.z * iA.w, 1.); }',
      fragmentShader: 'uniform vec3 col; varying vec2 q; varying float k; void main(){ float r = dot(q, q); gl_FragColor = vec4(col * k * max(0., exp(-r * 5.) - .0067), 1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    const mesh = new T.Mesh(g, m); mesh.name = 'Thruster light on the ground'; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.userData.noContact = mesh.userData.keep = true; S.add(mesh); let i = 0;
    return { mesh, begin() { i = 0; }, add(x, y, z, r, k) { if (i >= n) return; A.set([x, y, z, r], i * 4); B[i++] = k; }, end() { g.instanceCount = i; at.needsUpdate = bt.needsUpdate = true; mesh.visible = i > 0; } };
  }

  function build(S, slots, o = {}) {
    const { near = [95, 55], whole = 3, reach = 90, cell = .05, fine = { n: 8, cell: .016, reach: 60 }, paint: P0 = null, ground = null, steps = 34, life = 3.4, glow = 1 } = o, n = slots.length, eye = V(...(S.cam?.p || [0, 50, 200])), hold = S.still ?? 0;
    const L = slots.map((s, i) => ({ ...s, i, p: V(), v: V(), a: V(), k: 0, show: 0, flier: null, box: null, mesh: null, near: false, face: s.face || [Math.sin(i * 1.7), Math.cos(i * 1.7)] })), filled = L.filter(s => s.fill), copies = new Map();
    const paint = P0 || (filled.length ? K.mat({ vertexColors: true, roughness: .38, metalness: .55 }) : null), POSE = { fly: 'cruise', hang: 'hover', stand: 'stand' }, count = fig => { let k = 0; fig.traverse(m => { if (m.isMesh) k += (m.geometry.index || m.geometry.attributes.position).count / 3; }); return k; };
    for (const s of filled) {
      const { fig, key = fig } = s.fill; let c = copies.get(key); if (!c) { c = { far: {}, fine: {} }; copies.set(key, c); c.of = (step, at) => c[step][at] ||= far(c.fig, POSE[at], step === 'fine' ? fine.cell : cell); } c.fig = fig;   // (each made when it is first seen)
      s.copy = c; s.mesh = new T.Mesh(c.of('far', 'fly').geometry, paint); s.mesh.name = 'Suit, far copy'; s.mesh.castShadow = false; s.mesh.receiveShadow = true; s.mesh.userData.dynamic = s.mesh.userData.keep = s.mesh.userData.noContact = s.mesh.userData.dry = true; s.mesh.rotation.order = 'YXZ'; S.add(s.mesh);
    }
    // the few drawn whole, each in a group of its own so that its flames go with it. One that is whole already stays so a little longer
    function choose(t) {
      if (!filled.length) return; for (const s of filled) s.far = t < s.path.t0 ? 1e9 : s.path.at(t, s.p).distanceTo(eye) * (s.near ? .9 : 1);
      const pick = new Set(filled.filter(s => s.far < reach).sort((a, b) => a.far - b.far).slice(0, whole));
      const next = new Set(filled.filter(s => s.far < fine.reach && !pick.has(s)).sort((a, b) => a.far - b.far).slice(0, fine.n));
      for (const s of filled) { s.near = pick.has(s); s.step = next.has(s) ? 'fine' : 'far'; if (s.near && !s.flier) { const { fig, jets } = s.fill; s.box = new T.Group(); s.box.name = 'Suit, whole'; s.box.userData.dynamic = s.box.userData.keep = true; S.add(s.box); s.flier = FLIGHT.flier(s.box, fig, { path: s.path, ...(jets ? { jets } : {}), core: CORE, edge: EDGE, trail: false, light: false, ground: null, face: s.face, pose: s.end === 'land' ? u => { const k = ss(s.path.end - .2, s.path.end + 1.1, u); return k > 0 ? { hover: 1 - k, stand: k } : null; } : null }); fig.traverse(m => { if (m.isMesh) { m.castShadow = false; m.userData.dry = true; } }); s.tris = count(fig); } if (s.box) s.box.visible = s.near; }
    }
    const fire = FLIGHT.flames(S, { max: n + 2 * fine.n, core: CORE, edge: EDGE, power: glow }), line = FLIGHT.trail(S, { lines: n, steps, hot: EDGE, tint: '#a9b3c2', width: .34, spread: 1.7, glow: 1.15 * glow }), pool = pools(S, n);
    const spots = L.map(() => ({ p: V(), k: 0 })), d = V(), q = V(), e1 = V(), e0 = V(), MID = 1.1; let now = 0;
    const speed = (s, t) => s.path.vel(t, q).length(), gone = s => s.fill ? 1 : ss(near[1], near[0], s.p.distanceTo(eye));
    const A = {
      slots: L, spots,
      eye(cam) { eye.setFromMatrixPosition(cam.matrixWorld); if (A.seen && A.seen.distanceToSquared(eye) > 4) { A.seen.copy(eye); A.at(now); } else A.seen ??= eye.clone(); },
      at(t) {
        now = t; choose(t); fire.begin(t); pool.begin();
        for (const s of L) {
          s.path.at(t, s.p); s.path.vel(t, s.v); s.path.acc(t, s.a); const v = s.v.length(), on = t >= s.path.t0, landed = s.end === 'land' && t > s.path.end + 1, R = FLIGHT.read(s.v, s.a), fast = R.fast, show = on ? gone(s) : 0, throb = 1 + .05 * Math.sin(t * 31 + s.i * 7) + .04 * Math.sin(t * 47 + s.i * 3);
          // the light burns against the way it goes: behind it in flight, below it as it stands in the air
          s.k = landed ? 0 : (.62 + .55 * ss(5, 60, v)) * throb; s.show = show; d.copy(s.v).normalize().multiplyScalar(-fast).addScaledVector(UP, -(1 - fast) - .15).normalize(); q.copy(s.p).addScaledVector(d, MID * .8);
          if (s.near) s.flier.at(t); else if (s.mesh && s.step === 'fine' && s.k > .01) { e1.set(Math.cos(Math.atan2(...s.face)), 0, -Math.sin(Math.atan2(...s.face))); for (const b of [-.13, .13]) fire.add(e0.copy(s.p).addScaledVector(d, MID - .06).addScaledVector(e1, b), d, .7 + 1.6 * ss(10, 70, v), .11, s.k); }   // near enough to see two boots
          else if (s.k * show > .01) { const far = clamp(q.distanceTo(eye) / 260, 1, 2.6); fire.add(q, d, (2.3 + 2.4 * ss(10, 70, v)) * far, .5 * far, s.k * show); }
          if (s.mesh) { const flat = Math.hypot(s.v.x, s.v.z), f = fast > .5; s.mesh.visible = on && !s.near; s.now = s.copy.of(s.step || 'far', f ? 'fly' : landed ? 'stand' : 'hang'); s.mesh.geometry = s.now.geometry; s.mesh.rotation.set(f ? 1.46 - Math.atan2(s.v.y, Math.max(.001, flat)) : .06, flat > 1.5 ? Math.atan2(s.v.x, s.v.z) : Math.atan2(...s.face), f ? -R.turn * 1.1 : 0); d.set(0, -MID, 0).applyEuler(s.mesh.rotation); s.mesh.position.copy(s.p).add(d); }
          const e = spots[s.i]; e.p.copy(q); e.k = s.k * show; const G = ground && e.k > .01 ? ground(q.x, q.z) : null, y = Array.isArray(G) ? G[0] : G; if (y != null) { const h = Math.max(.5, q.y - y); if (h < 45) pool.add(q.x, y + .07, q.z, Math.min(3 + h * .8, G[1] ?? 1e9), e.k * .7 / (1 + h * h / 40)); }
        }
        fire.end(); pool.end();
        // the trails: where each light was a moment ago, thinner where it went slowly. The line asks for a point, then for its strength.
        let l0 = 0, a0 = 0; const w = V();
        line.set((l, age, out) => { const s = L[l], ago = age * life, u = Math.max(s.path.t0, t - ago); s.path.at(u, out); l0 = l; a0 = age; const c = 1 - Math.exp(-ago * 1.2); out.x += Math.sin(u * 1.9 + l) * .5 * c; out.y += (Math.sin(u * 2.6 + l * 2) * .4 - .3) * c; out.z += Math.cos(u * 1.6 + l) * .5 * c; return out; },
          age => { const s = L[l0], u = t - age * life; if (u < s.path.t0) return 0; s.path.at(u, w); return (.05 + .95 * ss(5, 55, speed(s, u))) * (s.fill ? .15 + .85 * ss(25, 130, w.distanceTo(eye)) : s.show * ss(near[1], near[0], w.distanceTo(eye))); });
        return A;
      },
      smoke(e, reach = 26, k = 1) { return { n: e.n, at(o, i, t) { e.at(o, i, t); let g = 0; for (const s of spots) { if (s.k < .02) continue; const x = s.p.x - o.p[0], y = s.p.y - o.p[1], z = s.p.z - o.p[2], r = x * x + y * y + z * z; if (r < reach * reach) g += s.k * Math.pow(1 - r / (reach * reach), 2); } o.glow = Math.min(1, (o.lamp || 0) + g * k); } }; },
      stats: () => { const w = filled.filter(s => s.near), f = filled.filter(s => s.mesh.visible); return { slots: n, filled: filled.length, whole: w.length, fine: f.filter(s => s.step === 'fine').length, far: f.filter(s => s.step !== 'fine').length, tris: Math.round(w.reduce((a, s) => a + s.tris, 0) + f.reduce((a, s) => a + (s.now?.tris || 0), 0)) }; },
    };
    return A;
  }
  return { route, build, far, CORE, EDGE };
})();
