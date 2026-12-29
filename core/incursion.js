// 616 — the incursion: how the map gets from the Earth to Battleworld, and back.
// Worlds cannot share one place. The sky over the glass Earth fails; another universe's Earth, the one that hangs beside
// it, is drawn in, and two more come out of the red behind them. The first two crack from the side they face each other on,
// touch and shatter; the others run into the wreck. The pieces drift. Then green strands reach out from the middle and take
// hold of some of the pieces of each. The pieces are cut along the gaps in Battleworld's own ground (tools/world/pieces.py):
// fragments join into its landmasses, turning into the ground scenes/battleworld.js has there, and the landmasses close in
// until only the real gaps are left between them. So the finished ball is that world, to the pixel, and the scene can change
// unseen; its air, stars and energy come up after (its S.wake).
// The way home is not that played backward: the worlds are given back. Light breaks out along the gaps, the landmasses lift
// off it and fall apart into glass, each fragment goes to the Earth it came from, the cracks close and the sky dawns.
//
// It is one clock, T in seconds, 0 to END: apply() puts the scene at any moment of it and pose() the camera, so it can run
// either way and turn round anywhere. The way home has its own, H, 0 to HOME, and T counts for nothing while H is set. HOLD is where it waits, adrift, for a Battleworld that is not ready (extra).
// Every piece is moved in the vertex shader. All the worlds are cut alike, and each landmass of the finished ball comes from
// one of them. What lay over the gaps is in no landmass: it falls into the middle.
(() => {
  const T = THREE, TOUCH = 3.1, HOLD = 5.0, END = 9.0, HOME = 6.8, SLAB = .055, TURN = -1.5;
  // The other Earths are white and gold as ours is, each a little apart from it: the colour of their sea, land and cames, of the
  // light in their cracks, and of a broken edge. The first is ours; then bronze on ivory, rose gold on pearl, old gold on cream.
  const TONES = [
    { hot: [1, .74, .30], body: [.62, .36, .07] },
    { sea: [.84, .74, .55], land: [.74, .33, .055], lead: [.66, .36, .045], hot: [1, .66, .26], body: [.55, .27, .06] },
    { sea: [.88, .76, .68], land: [.86, .40, .21], lead: [.70, .36, .12], hot: [1, .68, .42], body: [.60, .29, .14] },
    { sea: [.74, .64, .42], land: [.50, .30, .045], lead: [.58, .36, .05], hot: [1, .78, .34], body: [.46, .29, .06] },
  ];
  const tones = k => Object.fromEntries(Object.entries(TONES[k]).map(([n, c]) => [n === 'hot' || n === 'body' ? n : n + 'C', { value: new T.Vector3(...c) }]));

  // ---------- the pieces, from data/earth-pieces.json: each is given its broken edge and its back
  function cut(d) {
    let s = 1610; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296, R4 = () => [r(), r(), r(), r()];
    const bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer, V = new Int16Array(bytes(d.v)), I = new Uint16Array(bytes(d.i));
    const out = { position: [], norm: [], seed: [], rnd: [], plate: [], prnd: [], kind: [] }, idx = [], shards = [], own = d.plates.map(R4), none = [0, 0, 0, -1];
    const c = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), side = new T.Vector3(); let v0 = 0, i0 = 0, n = 0;
    for (const [nv, nt, of] of d.pieces) {
      const top = [], q = R4(), plate = of < 0 ? none : d.plates[of], pr = of < 0 ? q : own[of]; c.set(0, 0, 0);
      for (let i = 0; i < nv; i++) { const p = new T.Vector3(V[v0 + i * 3], V[v0 + i * 3 + 1], V[v0 + i * 3 + 2]).normalize(); top.push(p); c.add(p); } c.normalize();
      const low = top.map(p => p.clone().lerp(c, .10).multiplyScalar(1 - SLAB)), seed = [c.x, c.y, c.z]; shards.push({ seed, rnd: q, plate, prnd: pr });
      const put = (p, m, k) => { out.position.push(p.x, p.y, p.z); out.norm.push(m.x, m.y, m.z); out.seed.push(...seed); out.rnd.push(...q); out.plate.push(...plate); out.prnd.push(...pr); out.kind.push(k); return n++; };
      const T0 = n; for (const p of top) put(p, p, 0); const neg = c.clone().negate(), B0 = n; for (const p of low) put(p, neg, 2);
      const rim = new Map();   // an edge that only one triangle has is on the outline
      for (let t = 0; t < nt; t++) { const k = [0, 1, 2].map(e => I[i0 + t * 3 + e]); idx.push(T0 + k[0], T0 + k[1], T0 + k[2], B0 + k[0], B0 + k[2], B0 + k[1]); for (let e = 0; e < 3; e++) { const x = k[e], y = k[(e + 1) % 3]; if (!rim.delete(y * 65536 + x)) rim.set(x * 65536 + y, [x, y]); } }
      for (const [x, y] of rim.values()) { a.copy(top[x]); b.copy(top[y]); side.copy(b).sub(a).cross(a).normalize(); const A = put(a, side, 1), B = put(b, side, 1), C = put(low[y], side, 1), D = put(low[x], side, 1); idx.push(A, D, C, A, C, B); }
      v0 += nv * 3; i0 += nt * 3;
    }
    const g = new T.BufferGeometry(); for (const k in out) g.setAttribute(k, new T.BufferAttribute(new Float32Array(out[k]), out[k].length / n)); g.setIndex(idx);
    return { g, shards };
  }

  // Battleworld's painted ground, as in scenes/battleworld.js, WORLD_F: at rest a piece is that ground, to the pixel. p is in that world's own frame.
  const GROUND = `
    uniform sampler2D gNear, gBack; uniform vec3 gEye, gX, gY, gSun; uniform vec2 gSpan; uniform float set, swing;
    vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
    vec2 flat_(vec3 p, float side){ return vec2(dot(p, gX) * side, dot(p, gY)) * sqrt(2. / max(1. + side * dot(p, gEye), .02)); }
    vec3 ground(vec3 p, vec3 V){
      float c = cos(-swing), s = sin(-swing); vec3 v = vec3(c * V.x + s * V.z, V.y, c * V.z - s * V.x);
      vec4 t = mix(texture2D(gBack, flat_(p, -1.) / gSpan.y * .5 + .5), texture2D(gNear, flat_(p, 1.) / gSpan.x * .5 + .5), smoothstep(.15, .22, dot(p, gEye))); vec3 g = lin(t.rgb);
      float rim = pow(1. - max(dot(p, v), 0.), 6.); rim *= mix(mix(.2, 1., t.a), 1., smoothstep(.35, .85, rim));
      return mix(g, vec3(.42, .8, 1.) * smoothstep(-.05, .6, dot(p, gSun)) * 1.1, rim * .8 * smoothstep(-.2, .15, dot(p, gSun)) * smoothstep(.6, 1., set));
    }`;

  // Where a piece is. p is a point of it and nn a normal, both on the unit sphere as cut; e comes back as how far the strands have it.
  // plate is the landmass it belongs to: its middle, and the world it is taken from. q is chance for the landmass, r for the piece.
  const PLACE = `
    attribute vec3 seed; attribute vec4 rnd, plate, prnd;
    uniform vec3 ctr, hit, mid; uniform float rad, since, pull, turn, aim, other, shut, loose;
    vec3 ry(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x); }
    vec3 about(vec3 v, vec3 k, float a){ return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1. - cos(a)); }
    float chosen(){ return step(abs(plate.w - other), .5); }
    void place(vec3 p, vec3 nn, out vec3 w, out vec3 n, out float e){
      vec4 r = rnd, q = prnd; e = clamp(pull * 1.75 - q.w * .5 - r.w * .25, 0., 1.); e = e * e * (3. - 2. * e);
      float a0 = mix(turn, aim, e), mine = chosen(); vec3 s = ry(seed, a0);
      float ang = acos(clamp(dot(ry(seed, turn), hit), -1., 1.)), b = max(0., since - ang * .34 - r.x * .12), f = 1. - exp(-b * 1.05);
      vec3 ax = normalize(r.zxy - .497), push = normalize(s * .85 - hit * .42 + (r.yzx - .5) * .95) * (f * (320. + 1080. * r.z * r.z) + b * 22.);
      // the landmass comes in as one, a little proud and a little askew, and closes until the gaps are as wide as they are
      float k = clamp(shut * 1.6 - q.z * .6, 0., 1.); k = 1. - k * k * (3. - 2. * k); vec3 at = ry(plate.xyz, aim), tip = normalize(q.yzx - .497); float lean = .34 * (q.y - .5) * k;
      vec3 seat = 1000. * (at * (1. + (.09 + .20 * q.x) * k) + about(ry(seed, aim) - at, tip, lean));
      vec3 rel = ry(ctr + rad * s + push - mid, .05 * b + 1.5 * e), goal = mix(ry(seed, aim) * 400., seat, mine);
      float size = mix(rad, mix(200., 1000., mine), e), spin = b * (.25 + 1.1 * r.x) * (1. - e); lean *= e * mine;
      // going home there was no blast to throw it: it lifts off, wheels round and comes down where it belongs
      vec3 c = mix(rel, goal, e); float arc = 4. * e * (1. - e) * loose; c = ry(c, arc * (.35 + .55 * r.z)); c += normalize(c + .01) * arc * (260. + 900. * r.x); spin += arc * (r.y - .5) * 5.;
      w = mid + c + size * about(about(ry(p, a0) - s, ax, spin), tip, lean); n = about(about(ry(nn, a0), ax, spin), tip, lean);
    }`;
  const SHARD = `
    attribute vec3 norm; attribute float kind;
    varying vec3 vP, vN, vW; varying float vKind, vAng, vHeld;
    ${PLACE}
    void main(){
      vec3 w, n; float e; place(position, norm, w, n, e); vP = position; vN = n; vW = w; vKind = kind; vHeld = e;
      vAng = acos(clamp(dot(ry(normalize(position), turn), hit), -1., 1.)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
    }`;
  // A strand from the middle to a piece: a ribbon that faces the camera, and shivers.
  const STRAND_V = `
    attribute vec2 along; uniform float reach, time; varying vec2 vU; varying float vA, vR;
    ${PLACE}
    vec3 path(vec3 end, float k){ float q = rnd.x * 40. + time * 2.2; vec3 d = end - mid, a = normalize(cross(d, rnd.yzw - .5)), b = normalize(cross(d, a)); float h = sin(3.14159 * k) * length(d) * .09;
      return mid + d * k + h * (a * (sin(k * 9. + q) + .5 * sin(k * 23. - q * 1.7)) + b * (cos(k * 11. - q * 1.3) + .5 * sin(k * 19. + q * 2.1))); }
    void main(){
      vec3 end, n; float e; place(seed, seed, end, n, e); vec3 p = path(end, along.x), t = path(end, along.x + .02) - p, s = normalize(cross(t, cameraPosition - p));
      float go = clamp(reach * 1.8 - prnd.w * .55 - rnd.w * .25, 0., 1.); vU = vec2(along.x, along.y); vA = smoothstep(go, go - .12, along.x) * step(.001, go) * chosen(); vR = rnd.z;
      gl_Position = projectionMatrix * viewMatrix * vec4(p + s * along.y * (9. + 15. * rnd.z), 1.);
    }`;
  const STRAND_F = `uniform float glow; varying vec2 vU; varying float vA, vR;
    void main(){ float y = abs(vU.y), core = smoothstep(.34, .0, y), a = vA * glow * (core + .35 * pow(1. - y, 2.)); gl_FragColor = vec4(mix(vec3(.06, .85, .12), vec3(.80, 1., .72), core * .8) * a, 1.); }`;
  // Splinters: the glass too small to be a piece.
  const DUST_V = `
    attribute vec4 rnd; uniform vec3 mid, axis; uniform float since, pull, dpr, dawn, spark; varying vec3 vC;
    void main(){
      float b = max(0., since - rnd.w * .5), f = 1. - exp(-b * .9); vec3 d = normalize(position + axis * (rnd.x - .5) * 1.2);
      vec3 p = mid + d * f * (500. + 2900. * rnd.x) * (1. - smoothstep(.1, 1., pull) * .72) + axis * (rnd.y - .5) * 900.;
      float glint = pow(.5 + .5 * sin(b * (3. + 9. * rnd.z) + rnd.y * 40.), 6.); vC = mix(vec3(1., .72, .24), vec3(.30, 1., .42), max(step(.6, rnd.z), smoothstep(.2, .9, pull)) * (1. - dawn)) * spark * (.25 + 1.3 * glint) * smoothstep(0., .15, b) * (1. - smoothstep(.75, 1., pull));
      vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = dpr * clamp((5. + 12. * rnd.w) * 1500. / -v.z, 1., 9.);
    }`;
  const DUST_F = 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * smoothstep(1., .1, d), 1.); }';
  // What shows in the gaps: the dark, with the light that holds it along the edges of the land and in threads across. It cools into what Battleworld has there.
  const CORE_F = `varying vec3 vP, vW; uniform sampler2D cuts; uniform float time, glow, shut, dawn; ${GROUND}
    float w(vec3 p){ return sin(p.x * 5. + sin(p.y * 7. + time) * 1.6) + sin(p.y * 6. + p.z * 5. - time * .7) + .4 * sin(p.x * 17. + p.y * 13.) + .25 * sin(p.z * 31. - p.y * 23. + time * 2.); }
    void main(){ vec3 p = normalize(vP), V = normalize(cameraPosition - vW); float a = abs(w(p)), d = texture2D(cuts, vec2(atan(p.x, p.z) / 6.2831853 + .5, .5 - asin(clamp(p.y, -1., 1.)) / 3.14159265), -8.).g, face = max(dot(p, V), 0.);
      vec3 lit = (vec3(.003, .030, .006) + vec3(.02, .16, .035) * exp(-a * 2.6) + vec3(.07, .52, .12) * exp(-d * 5.) * (.25 + .75 * shut) + vec3(.40, 1., .42) * exp(-a * a * 520.) * (.35 + .65 * exp(-d * 3.))) * (.35 + .65 * face) * glow;
      float y = dot(lit, vec3(.25, .6, .15)); lit = mix(lit, (vec3(1., .60, .16) * (y * 2.6 + .09) + vec3(1., .9, .7) * y * y * 3.) * glow, dawn);
      gl_FragColor = vec4(set > 0. ? mix(lit, ground(p, V), smoothstep(.0, .85, set)) : lit, 1.);
      #include <encodings_fragment>
    }`;

  // S: the globe's scene. o: { earth, other: the two worlds' own meshes, glass(uniforms, other): a material of the globe's glass
  // for pieces, pieces, cuts: how they are cut (data/earth-pieces.json, earth-cuts.webp), dusk(fall, red, axis, rim): the sky's say, beside(position): where the other world hangs for a camera there, tall }
  const INCURSION = window.INCURSION = (S, o) => {
    const { g, shards } = cut(o.pieces), v3 = () => ({ value: new T.Vector3() }), num = v => ({ value: v });
    const all = { mid: v3(), pull: num(0), dusk: num(0), flash: num(0), time: num(0), reach: num(0), glow: num(0), axis: v3(), dpr: num(1), set: num(0), shut: num(0), swing: num(0), dawn: num(0), loose: num(0), cuts: { value: o.cuts } }, spark = num(1), since = num(0), skin = { gNear: num(null), gBack: num(null), gEye: v3(), gX: v3(), gY: v3(), gSun: v3(), gSpan: { value: new T.Vector2(1, 1) } };
    const mark = (m, name, order = 0) => { m.name = name; m.visible = false; m.frustumCulled = false; m.renderOrder = order; m.userData.nycFx = 1; m.userData.keep = true; m.material.userData.nycFx = 1; return S.add(m); };
    const light = { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide };
    const worlds = [0, 1, 2, 3].map(k => {
      const own = { ...all, ...skin, ...tones(k), ctr: v3(), hit: v3(), rad: num(1000), turn: num(0), aim: num(0), since: num(0), crack: num(0), emerge: num(1), other: num(k) };
      const glass = mark(new T.Mesh(g, o.glass(SHARD, own, k)), k ? 'Pieces of another Earth' : 'Pieces of the Earth');
      const N = 26, at = { position: [], seed: [], rnd: [], plate: [], prnd: [], along: [] }, ix = []; let n = 0;
      for (const c of shards) if (c.plate[3] === k) { for (let j = 0; j <= N; j++) for (const y of [-1, 1]) { at.position.push(...c.seed); at.seed.push(...c.seed); at.rnd.push(...c.rnd); at.plate.push(...c.plate); at.prnd.push(...c.prnd); at.along.push(j / N, y); } for (let j = 0; j < N; j++) { const a = n + j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } n += (N + 1) * 2; }
      const sg = new T.BufferGeometry(); for (const a in at) sg.setAttribute(a, new T.BufferAttribute(new Float32Array(at[a]), at[a].length / n)); sg.setIndex(ix);
      return { own, glass, strands: mark(new T.Mesh(sg, new T.ShaderMaterial({ ...light, uniforms: own, vertexShader: STRAND_V, fragmentShader: STRAND_F })), 'Strands', 5) };
    });
    const dust = (() => { let s = 77; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296, N = 1500, P = new Float32Array(N * 3), Q = new Float32Array(N * 4), p = new T.Vector3();
      for (let i = 0; i < N; i++) { do p.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (p.lengthSq() > 1 || p.lengthSq() < .01); p.normalize().toArray(P, i * 3); for (let k = 0; k < 4; k++) Q[i * 4 + k] = r(); }
      const d = new T.BufferGeometry(); d.setAttribute('position', new T.BufferAttribute(P, 3)); d.setAttribute('rnd', new T.BufferAttribute(Q, 4));
      return mark(new T.Points(d, new T.ShaderMaterial({ ...light, uniforms: { ...all, since, spark }, vertexShader: DUST_V, fragmentShader: DUST_F })), 'Splinters', 6); })();
    const core = mark(new T.Mesh(new T.SphereGeometry(1, 160, 100), new T.ShaderMaterial({ uniforms: { ...all, ...skin }, vertexShader: 'varying vec3 vP, vW; void main(){ vP = position; vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: CORE_F, toneMapped: false })), 'What holds it');

    const step = T.MathUtils.smoothstep, mix = T.MathUtils.lerp, axis = all.axis.value, mid = all.mid.value, q = new T.Vector3();
    let from = null, to = null, P0 = 1733;
    const turned = (k, t) => [0, TURN + .22 * t, 3.4 + .25 * t, 5.1 + .25 * t][k];
    // the two that come late: which way from the middle, when they are first seen, and when they strike
    const late = [{ k: 2, at: TOUCH + .75, way: new T.Vector3() }, { k: 3, at: TOUCH + 1.3, way: new T.Vector3() }];
    const show = {
      T: 0, H: null, extra: 0, TOUCH, HOLD, END, HOME, GLOW: .34, flares: [], dark: false,
      // here: the camera's pose as it sets out (looking at the Earth).
      begin(here) {
        from = { ...here, q: here.q.clone() }; to = null; show.extra = 0; o.beside(from, q); P0 = q.length(); axis.copy(q).normalize(); mid.copy(axis).multiplyScalar(930);
        const az = from.az + .3, away = new T.Vector3(-Math.sin(az), 0, -Math.cos(az)), up = new T.Vector3().crossVectors(axis, away).normalize(); if (up.y < 0) up.negate();
        late[0].way.copy(up).multiplyScalar(.40).addScaledVector(axis, -.02).addScaledVector(away, .9).normalize(); late[1].way.copy(up).multiplyScalar(-.50).addScaledVector(axis, .42).addScaledVector(away, .78).normalize();
      },
      // last: Battleworld's opening pose, and lent: its ground (S.skin), once they are there. The ball is that world, swung round to face the way the camera comes.
      end(last, lent) {
        if (to) return; const a = from.az + .62, d = a - last.az, c = Math.cos(d), s = Math.sin(d), t = last.q; to = { q: new T.Vector3(c * t.x + s * t.z, t.y, c * t.z - s * t.x).add(mid), d: last.d, el: last.el, az: a, fov: last.fov }; all.swing.value = core.rotation.y = d;
        // each world is swung to it from where it is, the short way
        worlds.forEach((w, k) => { const t0 = turned(k, HOLD); w.own.aim.value = d + 2 * Math.PI * Math.round((t0 - d) / (2 * Math.PI)); });
        for (const [k, n] of [['gNear', 'near'], ['gBack', 'back'], ['gEye', 'eye'], ['gX', 'ax'], ['gY', 'ay'], ['gSun', 'sun'], ['gSpan', 'span']]) skin[k].value = lent[n].value;
      },
      // From the finished ball, home. What is there already is as it was at END.
      leave() { show.H = 0; show.T = 1; },
      pose() {
        if (show.H != null) {
          const h = show.H, a = step(h, .2, HOME), far = Math.sin(Math.PI * Math.min(1, h / HOME)) ** 2;
          return { q: new T.Vector3().lerpVectors(to.q, from.q, step(h, .6, HOME - .6)), d: Math.exp(mix(Math.log(to.d), Math.log(from.d), a)) * (1 + (o.tall ? .9 : .5) * far), el: mix(to.el, from.el, a), az: mix(to.az, from.az, a), fov: mix(to.fov, from.fov, a) };
        }
        const t = show.T, a = step(t, 0, 3), b = to ? step(t, HOLD, END - .1) : 0, wide = o.tall ? 10800 : 6500;
        const p = { q: new T.Vector3().lerpVectors(from.q, mid, a), d: Math.exp(mix(Math.log(from.d), Math.log(wide), a)) * mix(1, 1.24, step(t, TOUCH, HOLD)), el: mix(from.el, from.el * .45, a), az: from.az + .46 * step(t, .3, 6.4) + .012 * show.extra, fov: mix(from.fov, 36, a) };
        if (b) { p.q.lerp(to.q, b); p.d = Math.exp(mix(Math.log(p.d), Math.log(to.d), b)); p.el = mix(p.el, to.el, b); p.az = mix(p.az, to.az, b); p.fov = mix(p.fov, to.fov, b); }
        return p;
      },
      home() {
        const h = show.H, [E, O] = worlds, un = (a, b) => 1 - step(h, a, b), F = show.flares; F.length = 0;
        all.dawn.value = step(h, .15, 1.5); all.loose.value = 1; all.set.value = un(.1, 1.1); all.shut.value = un(.5, 2.6); all.pull.value = un(1.5, 5); all.dusk.value = un(2.4, 4.9);
        all.glow.value = step(h, .1, .8) * (1 + 1.3 * step(h, .8, 1.9)); all.reach.value = 0; all.time.value = END + h; all.flash.value = .8 * step(h, 1.1, 1.8) * un(1.9, 3.6); all.dpr.value = window.NYC ? NYC.renderer.getPixelRatio() : 1;
        for (const { own } of worlds) { own.since.value = 0; own.crack.value = un(3.8, 5.9); own.emerge.value = 1; }
        E.own.rad.value = 1000; E.own.ctr.value.set(0, 0, 0); E.own.hit.value.copy(axis); E.own.turn.value = 0;
        // the one beside ours draws off until it is where it hangs; the two behind go back where they came from
        const r = 120 * Math.exp(Math.log(620 / 120) * un(3.4, HOME)); O.own.rad.value = r; O.own.ctr.value.copy(axis).multiplyScalar(1000 + r + mix(420, P0 - 1120, step(h, 3.4, HOME))); O.own.hit.value.copy(axis).negate(); O.own.turn.value = TURN + .6 * un(3, HOME);
        for (const { k, way } of late) { const W = worlds[k].own; W.rad.value = 620 * un(3.6, HOME - .3); W.ctr.value.copy(mid).addScaledVector(way, 1900 + 7500 * step(h, 2.4, HOME) ** 1.5); W.hit.value.copy(way).negate(); W.turn.value = turned(k, 3 + h * .4); worlds[k].glass.visible = h < HOME - .3; }
        o.earth.visible = h > 5.05; o.earth.scale.setScalar(.994); o.other.visible = false; E.glass.visible = O.glass.visible = true; for (const w of worlds) w.strands.visible = false;
        since.value = Math.max(0, h - 1.5); spark.value = un(3, 4.6); dust.visible = h > 1.5 && h < 4.6;
        const c = un(2, 4); core.visible = c > .002; core.position.copy(mid); core.scale.setScalar(Math.max(c, .001) * mix(985, 1000, all.set.value));
        S.pinned = step(h, HOME - .7, HOME); show.dark = h < 3.5;
        o.dusk(un(2.2, 5), 0, axis, step(h, 5.3, 6.4), un(2.4, 4.6), 1);
        const s = Math.max(0, h - 1.7), g = show.GLOW * un(0, .9), b = step(h, .3, 1.9) * un(2, 4.4);
        if (g > .01) F.push({ p: mid.clone(), r: 620, a: g, tint: [.16, .85, .22], ring: 0, ringA: 0 });
        if (b > .01 || s && s < 4) F.push({ p: mid.clone(), r: mix(420, 1150, step(h, .3, 2.2)), a: b * .86, tint: [1, .76, .36], ring: s ? 6400 * (1 - Math.exp(-s * .9)) : 0, ringA: s ? .9 * Math.exp(-s * 1.3) : 0 });
      },
      apply() {
        if (show.H != null) return show.home();
        all.dawn.value = all.loose.value = 0; spark.value = 1;
        const t = show.T, on = t > 0, near = Math.min(1, t / TOUCH), whole = t < TOUCH, after = at => t > at ? t - at + show.extra : 0, bump = at => Math.exp(-Math.pow((t - at) / (t < at ? .5 : 1.1), 2));
        // the other Earth: from its small self beside ours, faster and faster, until they touch; then on into it
        const r = 120 * Math.exp(Math.log(930 / 120) * step(near, 0, 1.04) ** 1.15), gap = mix(P0 - 1120, 0, near ** 2.4) - 190 * (1 - Math.exp(-Math.max(0, t - TOUCH) * 1.6));
        const [E, O] = worlds;
        O.own.rad.value = r; O.own.ctr.value.copy(axis).multiplyScalar(1000 + r + gap); O.own.hit.value.copy(axis).negate(); E.own.hit.value.copy(axis); O.own.turn.value = turned(1, t);
        E.own.since.value = O.own.since.value = since.value = after(TOUCH); E.own.crack.value = O.own.crack.value = step(t, 1.4, TOUCH + .1);
        // the two behind: out of the red, small and dark, and into what is left of the first
        for (const { k, at, way } of late) {
          const W = worlds[k].own, n = Math.min(1, Math.max(0, (t - 1.2) / (at - 1.2)));
          W.rad.value = 800 * step(t, 1.2, 2.6); W.ctr.value.copy(mid).addScaledVector(way, 700 + 6200 * (1 - n ** 2.1) - 260 * (1 - Math.exp(-Math.max(0, t - at) * 1.6))); W.hit.value.copy(way).negate(); W.turn.value = turned(k, t);
          W.since.value = after(at); W.crack.value = step(t, at - 1.1, at + .1); W.emerge.value = step(t, 1.6, at - .5); worlds[k].glass.visible = t > 1.2;
        }
        all.pull.value = step(t, HOLD + .1, END - 1.7); all.shut.value = step(t, END - 2.5, END - .4); all.set.value = step(t, END - 1.3, END - .15); all.dusk.value = step(t, .15, 2.5); all.time.value = t + show.extra;
        all.flash.value = Math.max(bump(TOUCH), .7 * bump(late[0].at), .7 * bump(late[1].at)); all.reach.value = step(t, HOLD - .7, HOLD + .9); all.glow.value = step(t, HOLD - .8, HOLD) * (1 - step(t, END - 1.3, END - .3)); all.dpr.value = window.NYC ? NYC.renderer.getPixelRatio() : 1;
        o.earth.visible = whole; o.earth.scale.setScalar(on ? .994 : 1); o.other.visible = !on; E.glass.visible = O.glass.visible = on; dust.visible = !whole; for (const w of worlds) w.strands.visible = all.reach.value > 0 && all.glow.value > 0;
        const c = step(t, HOLD + .6, END - 1.9); core.visible = c > 0; core.position.copy(mid); core.scale.setScalar(Math.max(c, .001) * mix(985, 1000, all.set.value));
        S.pinned = on ? 1 - step(t, 0, .7) : 1; show.dark = t > 1.4;
        o.dusk(step(t, .1, 2.6), step(t, .5, 2.4) * (1 - step(t, HOLD - .4, HOLD + 1.2)), axis, 1 - step(t, TOUCH - .5, TOUCH), step(t, HOLD + .5, END - .6));
        // the light itself is drawn over the picture by the engine (glare); the last of it carries on over the next scene
        const F = show.flares; F.length = 0;
        const strike = (at, p, k, tint) => { const f = bump(at), s = after(at); if (f > .01) F.push({ p, r: (250 + 850 * f) * k, a: f * .95 * k, tint, ring: s ? 5200 * k * (1 - Math.exp(-s * 1.1)) : 0, ringA: s ? k * Math.exp(-s * 1.7) : 0 }); };
        strike(TOUCH, axis.clone().multiplyScalar(1000), 1, [1, .80, .50]); for (const { k, at, way } of late) strike(at, mid.clone().addScaledVector(way, 500), .62, TONES[k].hot);
        const g = step(t, HOLD - .9, HOLD) * .5 * (1 - step(t, HOLD + .5, HOLD + 1.6)) + show.GLOW * step(t, END - 2, END - .4); if (g > .01) F.push({ p: mid.clone(), r: mix(90, 620, step(t, HOLD + .5, END - .4)), a: g, tint: [.16, .85, .22], ring: 0, ringA: 0 });
      },
      reset() { if (show.T || !o.other.visible) { show.T = show.extra = 0; show.H = null; from = from || { q: new T.Vector3(), d: 5000, el: .4, az: 0, fov: 36 }; show.apply(); show.flares.length = 0; } },
    };
    return show;
  };
  INCURSION.tones = tones; INCURSION.TURN = TURN; INCURSION.GROUND = GROUND;
})();
