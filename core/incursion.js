// 616 — the incursion: how the map gets from the Earth to Battleworld, and back.
// Two worlds cannot share one place. The sky over the glass Earth fails; the other world, dark glass with green light in
// its cames, is drawn in from beside it; both crack from the side they face each other on; they touch, and shatter. The
// pieces drift. Then green strands reach out from the middle, take hold of half the pieces of each, and wedge them into
// one ball, whose seams flare until there is only light, and Battleworld (scenes/battleworld.js) stands in it at the
// same size and place. Played backward it is the way home.
//
// It is one clock, T in seconds, 0 to END: apply() puts the scene at any moment of it and pose() the camera, so it can run
// either way and turn round anywhere. HOLD is where it waits, adrift, for a Battleworld that is not ready (extra).
// Every piece is moved in the vertex shader. Both worlds are cut into the same cells, so any choice of pieces from the two
// closes into a whole ball.
(() => {
  const T = THREE, TOUCH = 3.3, HOLD = 5.1, END = 7.7, CELLS = 210, SLAB = .055;

  // ---------- the cut: cells round scattered points on the sphere, each clipped out by its neighbours' halfway planes
  function cut() {
    let s = 1610; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    const seeds = []; for (let i = 0; i < CELLS; i++) {
      const y = 1 - (i + .5) / CELLS * 2, a = i * 2.399963, q = Math.sqrt(1 - y * y), j = .19;
      seeds.push(new T.Vector3(Math.cos(a) * q + (r() - .5) * j, y + (r() - .5) * j, Math.sin(a) * q + (r() - .5) * j).normalize());
    }
    const pos = [], norm = [], seed = [], rnd = [], edge = [], kind = [], idx = [], shards = [];
    const n = new T.Vector3(), u = new T.Vector3(), w = new T.Vector3(), p = new T.Vector3(), q = new T.Vector3();
    for (const c of seeds) {
      const R4 = [r(), r(), r(), r()]; shards.push([c, R4]);
      u.set(Math.abs(c.y) < .9 ? 0 : 1, Math.abs(c.y) < .9 ? 1 : 0, 0).cross(c).normalize(); w.copy(c).cross(u);
      let poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.clone().addScaledVector(u, a * .5).addScaledVector(w, b * .5));
      for (const o of seeds) {
        if (o === c || o.dot(c) < .8) continue; n.copy(c).sub(o);
        const out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], x = a.dot(n), y = b.dot(n); if (x >= 0) out.push(a); if (x * y < 0) out.push(a.clone().lerp(b, x / (x - y))); }); poly = out;
      }
      poly = poly.map(v => v.normalize()).filter((v, i, L) => v.distanceTo(L[(i + 1) % L.length]) > 1e-4);
      const ring = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], m = Math.max(1, Math.ceil(a.distanceTo(b) / .055)); for (let k = 0; k < m; k++) ring.push(a.clone().lerp(b, k / m).normalize()); });
      const put = (v, nn, e, k) => { pos.push(v.x, v.y, v.z); norm.push(nn.x, nn.y, nn.z); seed.push(c.x, c.y, c.z); rnd.push(...R4); edge.push(e); kind.push(k); return pos.length / 3 - 1; };
      const far = ring.map((v, i) => { const a = ring[(i + ring.length - 1) % ring.length]; return Math.max(.02, c.distanceTo(v)); }), M = ring.length, G = 4;
      const mid = put(c, c, Math.min(...far), 0), rows = [];
      for (let g = 1; g <= G; g++) rows.push(ring.map((v, i) => { p.copy(c).lerp(v, g / G).normalize(); return put(p, p, far[i] * (1 - g / G), 0); }));
      for (let i = 0; i < M; i++) { const j = (i + 1) % M; idx.push(mid, rows[0][i], rows[0][j]); for (let g = 1; g < G; g++) idx.push(rows[g - 1][i], rows[g][i], rows[g][j], rows[g - 1][i], rows[g][j], rows[g - 1][j]); }
      // the broken edge, and the back
      const low = v => q.copy(v).lerp(c, .10).multiplyScalar(1 - SLAB), back = put(low(c).clone(), c.clone().negate(), .1, 2);
      for (let i = 0; i < M; i++) {
        const a = ring[i], b = ring[(i + 1) % M], side = b.clone().sub(a).cross(a).normalize(), a1 = low(a).clone(), b1 = low(b).clone(), neg = c.clone().negate();
        const A = put(a, side, 0, 1), B = put(b, side, 0, 1), C = put(b1, side, .05, 1), D = put(a1, side, .05, 1); idx.push(A, D, C, A, C, B);
        idx.push(back, put(b1, neg, 0, 2), put(a1, neg, 0, 2));
      }
    }
    const g = new T.BufferGeometry(), at = (name, a, k) => g.setAttribute(name, new T.BufferAttribute(new Float32Array(a), k));
    at('position', pos, 3); at('norm', norm, 3); at('seed', seed, 3); at('rnd', rnd, 4); at('edge', edge, 1); at('kind', kind, 1); g.setIndex(idx);
    return { g, shards };
  }

  // Where a piece is. p is a point of it and nn a normal, both on the unit sphere as cut; e comes back as how far the strands have it.
  const PLACE = `
    uniform vec3 ctr, hit, mid; uniform float rad, since, pull, turn, other;
    vec3 ry(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x); }
    vec3 about(vec3 v, vec3 k, float a){ return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1. - cos(a)); }
    float chosen(vec4 r){ return abs(other - step(.5, fract(r.y * 7.31 + r.x * 3.7))); }   // every cell is filled from one world or the other
    void place(vec3 p, vec3 nn, vec3 seed, vec4 r, out vec3 w, out vec3 n, out float e){
      e = clamp(pull * 1.75 - r.w * .75, 0., 1.); e = e * e * (3. - 2. * e);
      float a0 = turn * (1. - e), mine = chosen(r); vec3 s = ry(seed, a0);
      float ang = acos(clamp(dot(ry(seed, turn), hit), -1., 1.)), b = max(0., since - ang * .34 - r.x * .12), f = 1. - exp(-b * 1.05);
      vec3 ax = normalize(r.zxy - .497), push = normalize(s * .85 - hit * .42 + (r.yzx - .5) * .95) * (f * (320. + 1080. * r.z * r.z) + b * 22.);
      vec3 rel = ry(ctr + rad * s + push - mid, .05 * b + 1.5 * e), goal = seed * 1000. * mix(.4, 1. + (r.x - .5) * .05, mine);
      float size = mix(rad, 1000. * mix(.2, .965, mine), e), spin = b * (.25 + 1.1 * r.x) * (1. - e) + .13 * (r.z - .5) * e;
      w = mid + mix(rel, goal, e) + size * about(ry(p, a0) - s, ax, spin); n = about(ry(nn, a0), ax, spin);
    }`;
  const SHARD = `
    attribute vec3 seed, norm; attribute vec4 rnd; attribute float edge, kind;
    varying vec3 vP, vN, vW; varying float vEdge, vKind, vAng, vHeld;
    ${PLACE}
    void main(){
      vec3 w, n; float e; place(position, norm, seed, rnd, w, n, e); vP = position; vN = n; vW = w; vEdge = edge; vKind = kind; vHeld = e;
      vAng = acos(clamp(dot(ry(normalize(position), turn), hit), -1., 1.)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
    }`;
  // A strand from the middle to a piece: a ribbon that faces the camera, and shivers.
  const STRAND_V = `
    attribute vec3 seed; attribute vec4 rnd; attribute vec2 along; uniform float reach, time; varying vec2 vU; varying float vA, vR;
    ${PLACE}
    vec3 path(vec3 end, float k){ float q = rnd.x * 40. + time * 2.2; vec3 d = end - mid, a = normalize(cross(d, rnd.yzw - .5)), b = normalize(cross(d, a)); float h = sin(3.14159 * k) * length(d) * .09;
      return mid + d * k + h * (a * (sin(k * 9. + q) + .5 * sin(k * 23. - q * 1.7)) + b * (cos(k * 11. - q * 1.3) + .5 * sin(k * 19. + q * 2.1))); }
    void main(){
      vec3 end, n; float e; place(seed, seed, seed, rnd, end, n, e); vec3 p = path(end, along.x), t = path(end, along.x + .02) - p, s = normalize(cross(t, cameraPosition - p));
      float go = clamp(reach * 1.8 - rnd.w * .8, 0., 1.); vU = vec2(along.x, along.y); vA = smoothstep(go, go - .12, along.x) * step(.001, go) * chosen(rnd); vR = rnd.z;
      gl_Position = projectionMatrix * viewMatrix * vec4(p + s * along.y * (9. + 15. * rnd.z), 1.);
    }`;
  const STRAND_F = `uniform float glow; varying vec2 vU; varying float vA, vR;
    void main(){ float y = abs(vU.y), core = smoothstep(.34, .0, y), a = vA * glow * (core + .35 * pow(1. - y, 2.)); gl_FragColor = vec4(mix(vec3(.06, .85, .12), vec3(.80, 1., .72), core * .8) * a, 1.); }`;
  // Splinters: the glass too small to be a piece.
  const DUST_V = `
    attribute vec4 rnd; uniform vec3 mid, axis; uniform float since, pull, dpr; varying vec3 vC;
    void main(){
      float b = max(0., since - rnd.w * .5), f = 1. - exp(-b * .9); vec3 d = normalize(position + axis * (rnd.x - .5) * 1.2);
      vec3 p = mid + d * f * (500. + 2900. * rnd.x) * (1. - smoothstep(.1, 1., pull) * .72) + axis * (rnd.y - .5) * 900.;
      float glint = pow(.5 + .5 * sin(b * (3. + 9. * rnd.z) + rnd.y * 40.), 6.); vC = mix(vec3(1., .72, .24), vec3(.30, 1., .42), max(step(.6, rnd.z), smoothstep(.2, .9, pull))) * (.25 + 1.3 * glint) * smoothstep(0., .15, b) * (1. - smoothstep(.75, 1., pull));
      vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = dpr * clamp((5. + 12. * rnd.w) * 1500. / -v.z, 1., 9.);
    }`;
  const DUST_F = 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * smoothstep(1., .1, d), 1.); }';
  // What shows between the pieces once they are wedged.
  const CORE_F = `varying vec3 vP; uniform float time, glow; float w(vec3 p){ return sin(p.x * 5. + sin(p.y * 7. + time) * 1.6) + sin(p.y * 6. + p.z * 5. - time * .7) + .4 * sin(p.x * 17. + p.y * 13.); }
    void main(){ vec3 p = normalize(vP); float a = abs(w(p)); gl_FragColor = vec4(vec3(.02, .30, .04) + vec3(.12, .95, .20) * smoothstep(.9, 0., a) + vec3(.6, .8, .5) * smoothstep(.22, 0., a), 1.) * glow; gl_FragColor.a = 1.; }`;

  // S: the globe's scene. o: { earth, other: the two worlds' own meshes, glass(uniforms, other): a material of the globe's glass
  // for pieces, dusk(fall, red, axis, rim): the sky's say, beside(position): where the other world hangs for a camera there, tall }
  window.INCURSION = (S, o) => {
    const { g, shards } = cut(), v3 = () => ({ value: new T.Vector3() }), num = v => ({ value: v });
    const all = { mid: v3(), since: num(0), pull: num(0), dusk: num(0), crack: num(0), flash: num(0), time: num(0), reach: num(0), glow: num(0), axis: v3(), dpr: num(1) };
    const mark = (m, name, order = 0) => { m.name = name; m.visible = false; m.frustumCulled = false; m.renderOrder = order; m.userData.nycFx = 1; m.userData.keep = true; m.material.userData.nycFx = 1; return S.add(m); };
    const light = { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide };
    const worlds = [0, 1].map(k => {
      const own = { ...all, ctr: v3(), hit: v3(), rad: num(1000), turn: num(0), other: num(k) };
      const glass = mark(new T.Mesh(g, o.glass(SHARD, own, k)), k ? 'Pieces of the other world' : 'Pieces of the Earth');
      const N = 26, sd = [], rn = [], al = [], ix = []; let n = 0;
      shards.forEach(([c, r], i) => { if (i % 2) return; for (let j = 0; j <= N; j++) for (const y of [-1, 1]) { sd.push(c.x, c.y, c.z); rn.push(...r); al.push(j / N, y); } for (let j = 0; j < N; j++) { const a = n + j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } n += (N + 1) * 2; });
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(new Float32Array(sd), 3)); sg.setAttribute('seed', new T.BufferAttribute(new Float32Array(sd), 3)); sg.setAttribute('rnd', new T.BufferAttribute(new Float32Array(rn), 4)); sg.setAttribute('along', new T.BufferAttribute(new Float32Array(al), 2)); sg.setIndex(ix);
      return { own, glass, strands: mark(new T.Mesh(sg, new T.ShaderMaterial({ ...light, uniforms: own, vertexShader: STRAND_V, fragmentShader: STRAND_F })), 'Strands', 5) };
    });
    const dust = (() => { let s = 77; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296, N = 1500, P = new Float32Array(N * 3), Q = new Float32Array(N * 4), p = new T.Vector3();
      for (let i = 0; i < N; i++) { do p.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (p.lengthSq() > 1 || p.lengthSq() < .01); p.normalize().toArray(P, i * 3); for (let k = 0; k < 4; k++) Q[i * 4 + k] = r(); }
      const d = new T.BufferGeometry(); d.setAttribute('position', new T.BufferAttribute(P, 3)); d.setAttribute('rnd', new T.BufferAttribute(Q, 4));
      return mark(new T.Points(d, new T.ShaderMaterial({ ...light, uniforms: all, vertexShader: DUST_V, fragmentShader: DUST_F })), 'Splinters', 6); })();
    const core = mark(new T.Mesh(new T.SphereGeometry(1, 64, 40), new T.ShaderMaterial({ uniforms: all, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: CORE_F, toneMapped: false })), 'What holds it');

    const step = T.MathUtils.smoothstep, mix = T.MathUtils.lerp, axis = all.axis.value, mid = all.mid.value, q = new T.Vector3();
    let from = null, to = null, P0 = 1733;
    const show = {
      T: 0, extra: 0, TOUCH, HOLD, END, flares: [], dark: false,
      // here: the camera's pose as it sets out (looking at the Earth). last: Battleworld's opening pose, once it is known.
      begin(here) { from = { ...here, q: here.q.clone() }; to = null; show.extra = 0; o.beside(from, q); P0 = q.length(); axis.copy(q).normalize(); mid.copy(axis).multiplyScalar(930); },
      end(last) { if (to) return; const a = from.az + .62, d = a - last.az, c = Math.cos(d), s = Math.sin(d), t = last.q; to = { q: new T.Vector3(c * t.x + s * t.z, t.y, c * t.z - s * t.x).add(mid), d: last.d * show.NEAR, el: last.el, az: a, fov: last.fov }; },
      NEAR: 1.22,   // the hand-over is made this much farther out than the opening shot: the last bit is flown there
      pose() {
        const t = show.T, a = step(t, 0, 3.1), b = to ? step(t, HOLD, END - .1) : 0, wide = o.tall ? 10800 : 6500;
        const p = { q: new T.Vector3().lerpVectors(from.q, mid, a), d: Math.exp(mix(Math.log(from.d), Math.log(wide), a)) * mix(1, 1.24, step(t, TOUCH, HOLD)), el: mix(from.el, from.el * .45, a), az: from.az + .46 * step(t, .3, 6.4) + .012 * show.extra, fov: mix(from.fov, 36, a) };
        if (b) { p.q.lerp(to.q, b); p.d = Math.exp(mix(Math.log(p.d), Math.log(to.d), b)); p.el = mix(p.el, to.el, b); p.az = mix(p.az, to.az, b); p.fov = mix(p.fov, to.fov, b); }
        return p;
      },
      apply() {
        const t = show.T, on = t > 0, near = Math.min(1, t / TOUCH), since = t > TOUCH ? t - TOUCH + show.extra : 0, whole = t < TOUCH;
        // the other world: from its small self beside the Earth, faster and faster, until they touch; then on into it
        const r = 120 * Math.exp(Math.log(930 / 120) * step(near, 0, 1.04) ** 1.15), gap = mix(P0 - 1120, 0, near ** 2.4) - 190 * (1 - Math.exp(-Math.max(0, t - TOUCH) * 1.6));
        const [E, O] = worlds;
        O.own.rad.value = r; O.own.ctr.value.copy(axis).multiplyScalar(1000 + r + gap); O.own.hit.value.copy(axis).negate(); E.own.hit.value.copy(axis); O.own.turn.value = 2.1 + .22 * t;
        all.since.value = since; all.pull.value = step(t, HOLD + .1, END - .35); all.dusk.value = step(t, .15, 2.5); all.crack.value = step(t, 1.5, TOUCH + .1); all.time.value = t + show.extra;
        all.flash.value = Math.exp(-Math.pow((t - TOUCH) / (t < TOUCH ? .5 : 1.1), 2)); all.reach.value = step(t, HOLD - .7, HOLD + .9); all.glow.value = step(t, HOLD - .8, HOLD) * (1 + .5 * step(t, 6.6, END)); all.dpr.value = window.NYC ? NYC.renderer.getPixelRatio() : 1;
        o.earth.visible = whole; o.earth.scale.setScalar(on ? .994 : 1); o.other.visible = !on; E.glass.visible = O.glass.visible = on; dust.visible = !whole; E.strands.visible = O.strands.visible = all.reach.value > 0;
        const c = step(t, HOLD + .6, END - .5); core.visible = c > 0; core.position.copy(mid); core.scale.setScalar(955 * Math.max(c, .001));
        S.pinned = on ? 1 - step(t, 0, .7) : 1; show.dark = t > 1.4;
        o.dusk(step(t, .1, 2.6), step(t, .5, 2.4) * (1 - step(t, TOUCH + .4, HOLD + .6)), axis, 1 - step(t, TOUCH - .5, TOUCH));
        // the light itself is drawn over the picture by the engine (glare), so it can carry on over the next scene
        const F = show.flares; F.length = 0;
        if (all.flash.value > .01) F.push({ p: axis.clone().multiplyScalar(1000), r: 250 + 850 * all.flash.value, a: all.flash.value * .95, tint: [1, .80, .50], ring: since ? 5200 * (1 - Math.exp(-since * 1.1)) : 0, ringA: since ? Math.exp(-since * 1.7) : 0 });
        if (t > HOLD - .9) F.push({ p: mid.clone(), r: mix(90, 1160, step(t, 6.3, END - .1)), a: Math.max(.5 * step(t, HOLD - .9, HOLD) * (1 - step(t, HOLD + .5, HOLD + 1.6)), step(t, 6.3, END - .15)), tint: [.22, 1, .30], ring: 0, ringA: 0 });
      },
      reset() { if (show.T || !o.other.visible) { show.T = show.extra = 0; from = from || { q: new T.Vector3(), d: 5000, el: .4, az: 0, fov: 36 }; show.apply(); show.flares.length = 0; } },
    };
    return show;
  };
})();
