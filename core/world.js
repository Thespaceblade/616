// 616 — the world: the Earth from space, with a pin for every place that has events.
// The engine (engine.js travel) flies through it whenever a flight leaves one place for another, and the map opens on it.
//
// It is stained glass, cut along the real coastlines (data/earth-*.webp, from tools/world/earth.py), in a gilt rim, under an
// ivory ceiling with gold stars. The Earth in the front page's round window is a picture of it (tools/world/medal.mjs).
// Another universe's Earth hangs beside it, in white and gold a little apart from ours; the way beyond is an incursion (core/incursion.js).
// Units: the globe's radius is 1000. Longitude 0 faces +z and east is +x, so a camera bearing is a longitude.
(() => {
  const T = THREE, R = 1000, PI = Math.PI, rad = PI / 180;
  // What the opening view looks down on, and the front page's round window with it.
  const HOME = [27, -42];
  const at = (lat, lon, r = R) => new T.Vector3(Math.sin(lon * rad) * Math.cos(lat * rad), Math.sin(lat * rad), Math.cos(lon * rad) * Math.cos(lat * rad)).multiplyScalar(r);

  // The light keeps to the viewer's upper left, as it does on the front page's glass, whichever side is looked at.
  const LIGHT = `
    vec3 lightFor(vec3 eye){ vec3 e = normalize(eye), east = normalize(cross(vec3(0., 1., 0.), e)), north = cross(e, east); return normalize(e * .74 - east * .50 + north * .46); }
    float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
  const EARTH = `
    precision highp float; uniform sampler2D glass, came; uniform float dusk; varying vec3 vP, vN, vW;
    #ifdef PIECES
    uniform vec3 mid, hot, body; uniform sampler2D cuts; uniform float crack, flash, pull, time, emerge, rad, dawn; varying float vKind, vAng, vHeld;
    ${INCURSION.GROUND}
    #endif
    #ifdef OTHER
    uniform vec3 seaC, landC, leadC;
    #endif
    const float PI = 3.14159265;
    ${LIGHT}
    // Longitude jumps back at the date line: how fast it changes is taken from whichever of two wraps has no jump here, so no seam shows.
    float near0(float a, float b){ return abs(a) < abs(b) ? a : b; }
    void main(){
      vec3 p = normalize(vP), N = normalize(vN), V = normalize(cameraPosition - vW), L = lightFor(cameraPosition);
      float a = atan(p.x, p.z) / (2. * PI) + .5, b = fract(a + .5); vec2 uv = vec2(a, .5 - asin(clamp(p.y, -1., 1.)) / PI);
      vec2 dx = vec2(near0(dFdx(a), dFdx(b)), dFdx(uv.y)), dy = vec2(near0(dFdy(a), dFdy(b)), dFdy(uv.y));
      float face = max(dot(N, V), 0.), alt = length(cameraPosition) / ${R}. - 1.;
      vec3 pane = pow(texture2DGradEXT(glass, uv, dx, dy).rgb, vec3(2.2)), cut = texture2DGradEXT(came, uv, dx, dy).rgb;
      #ifdef OTHER
      pane = mix(seaC, landC * (.45 + .9 * dot(pane, vec3(.4, .5, .1))), cut.b);   // the same Earth, poured from another pot
      #endif
      vec2 d = cut.rg * 2.;                                   // degrees to the coast, and to the nearest cut
      float px = length(fwidth(p)) * 57.3 * .75, thin = mix(.42, 1., smoothstep(.4, 3.2, alt));   // lines draw finer as the camera comes down
      float wc = max(.40 * thin, px * .9), wl = max(.27 * thin, px * .55);
      float coast = smoothstep(wc + px, wc - px, d.x), lead = smoothstep(wl + px, wl - px, d.y), edge = smoothstep(wc * 1.75 + px, wc * 1.75 - px, d.x);
      float near = min(d.x - wc, d.y - wl);                  // into the pane from its came
      #ifdef OTHER
      // small and far off, its cames would hide its colours: they thin out, the glass is stronger, and it has a gilt rim as the Earth has
      #ifdef ORB
      float tiny = 1.;
      #else
      float tiny = 1. - smoothstep(130., 340., rad);
      #endif
      float ring = tiny;
      #ifdef PIECES
      ring *= emerge;
      #endif
      lead *= 1. - .85 * tiny; coast *= 1. - .5 * tiny; edge *= 1. - .8 * tiny; near += 2. * tiny;
      #endif

      // the glass: poured, so it is streaked and seedy, deeper in colour along the came and lighter in the middle
      float pour = noise(p * vec3(9., 26., 9.) + noise(p * 7.) * 3.), fine = noise(p * 70.);
      vec3 c = pane * (.93 + .14 * pour + .06 * (fine - .5)) * mix(vec3(.90, .74, .44), vec3(1.03), smoothstep(-.1, 1.2, near));
      c = mix(c, vec3(1., .97, .90), .07 * smoothstep(.45, .95, pour));
      float up = dot(N, L), lit = .66 + .40 * smoothstep(-.45, .65, up);
      c *= mix(vec3(.95, .80, .55), vec3(1.02, 1.01, 1.), smoothstep(-.3, .55, up)) * lit;
      // light standing on it: one broad sheen and a small bright one, each broken a little from pane to pane
      vec3 n = normalize(N + (vec3(noise(pane * 91.), noise(pane * 57. + 4.), noise(pane * 73. + 9.)) - .5) * .05), H = normalize(L + V);
      float g = max(dot(n, H), 0.);
      c += vec3(1., .97, .90) * (pow(g, 9.) * .05 + pow(g, 160.) * .22);

      // the came: half round and gilt, so it takes the light along its back
      float round_ = max(coast * sqrt(max(0., 1. - pow(min(d.x / wc, 1.), 2.))), lead * .8 * sqrt(max(0., 1. - pow(min(d.y / wl, 1.), 2.))));
      vec3 gilt = mix(vec3(.24, .115, .004), vec3(.72, .42, .045), round_) * (.55 + .55 * smoothstep(-.3, .9, up));
      gilt += vec3(1., .86, .50) * (pow(g, 26.) * .55) * round_;
      c = mix(c, vec3(.20, .095, .004) * (.5 + .6 * lit), edge * .85);
      #ifdef OTHER
      gilt = mix(leadC * .22, leadC, round_) * (.55 + .55 * smoothstep(-.3, .9, up)) + leadC * pow(g, 26.) * .5 * round_;
      #endif
      c = mix(c, gilt, max(coast, lead * .92));
      // as the sky goes, the daylight on it goes too, and the light inside the glass is left
      vec3 inner = pane * (.30 + .34 * face + .22 * pour) * (1. - .8 * max(coast, lead)) + gilt * .10;
      c = mix(c, inner + c * .16, dusk);

      // it turns away into its rim
      c *= mix(vec3(.62, .45, .20), vec3(1.), smoothstep(.0, .45, face));
      #ifdef PIECES
      vec3 to = normalize(mid - vW); float cold = smoothstep(.0, .5, pull), run = crack * 3.7 - vAng, w = .004 + .010 * crack;
      vec2 rift = texture2DGradEXT(cuts, uv, dx, dy).rg * .08;   // to the nearest cut, and to the nearest real gap, in radians
      vec3 seam = mix(hot, vec3(.22, 1., .30), cold * (1. - dawn)), held = mix(vec3(.10, .75, .16), vec3(1., .66, .20), dawn);   // green while it is held, gold when it is let go
      if (vKind > .5) c = mix(body, seam, vKind < 1.5 ? .30 + .5 * pow(1. - face, 2.) : .06) * (.35 + .5 * max(dot(N, to), 0.) + 1.1 * flash) * (1. + 1.5 * (1. - dusk));   // the broken edge, and the back
      float line = exp(-rift.x * rift.x / (w * w)) * smoothstep(0., .25, run) * step(vKind, .5) * (1. - vHeld), live = .7 + .3 * sin(vAng * 30. - time * 9.);
      c += seam * line * (1.5 * live + 2.2 * smoothstep(.45, 0., abs(run - .12)));
      c += hot * flash * 260000. / (260000. + dot(mid - vW, mid - vW)) * (.25 + max(dot(N, to), 0.));
      c = mix(vec3(.022, .002, .003), c, emerge);   // still far off in the red, it is a shape
      // held, it turns into the ground it is to be, a green burn running over it from one side to the other
      float turn_ = vHeld * 1.55 - .55 * noise(p * 6.) - .12 * noise(p * 31.), real = smoothstep(.62, .88, turn_), burn = smoothstep(.45, .74, turn_) * (1. - smoothstep(.74, 1., turn_));
      c = mix(c, mix(c * vec3(.45, .66, .48), c, dawn) + held * .26 * pow(1. - face, 2.), vHeld * .6);
      vec3 was = vKind < .5 ? ground(p, V) + seam * exp(-rift.y * rift.y / .00012) * .7 * (1. - set) : vec3(.012, .016, .013) + held * .2 * (1. + 2. * dawn) * max(dot(N, to), 0.) * (1. - set);
      c = mix(c, was, real) + held * burn * (.35 + .9 * noise(p * 44.)) * step(vKind, .5) * (1. - set);
      #endif
      #ifdef OTHER
      float turned = fwidth(face); c = mix(c, mix(vec3(.45, .24, .02), vec3(.95, .66, .17), smoothstep(.0, .25, face)) * (.6 + .5 * max(up, 0.)), smoothstep(.40 + turned, .40 - turned, face) * ring);
      #endif
      gl_FragColor = vec4(c, 1.);
      #include <encodings_fragment>
    }`;
  // The ceiling: plaster white, with the great circles of the sky ruled on it in worn gold. The globe's gilt rim is drawn here too:
  // it follows the edge of the disc from whatever side it is seen, so it belongs to the line of sight and not to a place.
  const CEILING = `
    varying vec3 vP; uniform float fall, red, rimmed, bare, dawn; uniform vec3 axis;
    ${LIGHT}
    void main(){
      vec3 p = normalize(vP), q = vec3(p.x, p.y * .917 - p.z * .399, p.y * .399 + p.z * .917);
      float m = noise(p * 5.) * .6 + noise(p * 13.) * .4, wear = .35 + .65 * noise(p * 60.);
      vec3 c = mix(vec3(.86, .77, .57), vec3(.96, .92, .82), m) + vec3(.02) * noise(p * 240.);
      float lat = asin(clamp(p.y, -1., 1.)) * 57.2958, lon = atan(p.x, p.z) * 57.2958, el = asin(clamp(q.y, -1., 1.)) * 57.2958, eo = atan(q.x, q.z) * 57.2958;
      float la = abs(mod(lat + 15., 30.) - 15.), lo = abs(mod(lon + 15., 30.) - 15.) * cos(lat / 57.2958), a = fwidth(lat) + 1e-4;
      float grid = max(smoothstep(a * 1.3, a * .3, la), smoothstep(a * 1.3, a * .3, lo) * step(abs(lat), 75.)) * .34;
      float tick = smoothstep(a * 1.3, a * .3, abs(mod(eo + 2.5, 5.) - 2.5)) * step(abs(el), 3.);
      float belt = max(smoothstep(a * 1.4, a * .4, abs(abs(el) - 3.)), tick) * .55;
      c = mix(c, vec3(.52, .28, .02), min(max(grid, belt) * wear * 1.5, 1.));
      vec3 d = normalize(vP - cameraPosition), n = cameraPosition - d * dot(cameraPosition, d); float h = length(n) / ${R}. - 1., px = fwidth(h) * .8;
      float far = smoothstep(.55, 1.5, length(cameraPosition) / ${R}. - 1.) * step(dot(cameraPosition, d), 0.), w = .030, k = clamp(h / w, 0., 1.), up = dot(normalize(n), lightFor(cameraPosition));
      float round_ = sqrt(max(0., 1. - pow(k * 2. - 1., 2.))), bead = smoothstep(.20, .10, abs(k - .5));
      vec3 gilt = mix(vec3(.34, .18, .015), vec3(.95, .66, .17), round_) * (.62 + .42 * up) + vec3(1., .93, .68) * bead * (.30 + .40 * max(up, 0.));
      c *= mix(vec3(1.), vec3(.70, .53, .26), .70 * exp(-max(h - w, 0.) * 20.) * smoothstep(.3, .1, h) * far * rimmed);   // the shade it throws round itself
      // an incursion (core/incursion.js): the sky goes red from the side the other world is on, then out
      vec3 look = normalize(d + 1e-5); float side = dot(look, normalize(axis * 1900. - cameraPosition)), cloud = noise(p * 7. + 3.) * .6 + noise(p * 19.) * .4;
      vec3 night = vec3(.0009, .0012, .0022) + red * (vec3(.20, .014, .006) * pow(smoothstep(.70, 1., side), 2.2) * smoothstep(.12, .85, cloud + .18 * noise(p * 46.)) * 1.25 + vec3(.030, .003, .006) * smoothstep(.2, .9, cloud)) + vec3(.16, .085, .012) * max(grid, belt) * wear * (1. - fall * .75) * (1. - bare);
      float gone = smoothstep(0., 1., clamp(fall * 1.9 - mix(1. - smoothstep(.55, 1., side), smoothstep(.2, 1., side) * 1.1, dawn) * .5 - cloud * .4, 0., 1.)); c = mix(c, night, gone);
      c += dawn * vec3(1., .50, .12) * gone * (1. - gone) * (2.6 + 1.4 * cloud);   // and it comes back from the middle, as a dawn
      c = mix(c, gilt, smoothstep(w + px, w - px, h) * far * rimmed);
      gl_FragColor = vec4(c, 1.);
      #include <encodings_fragment>
    }`;
  const PASS = 'varying vec3 vP, vN, vW; void main(){ vP = position; vN = mat3(modelMatrix) * normalize(position); vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

  const small = () => innerWidth < innerHeight * .8;
  async function picture(name) {
    const img = await K.picture(`data/${name}.webp`);   // (lib.js: stamped, given up after 30 s without a byte)
    const t = new T.Texture(img); t.flipY = false; t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
  }
  // Gold leaf stars, most of them specks, the few large ones cut with points.
  function stars() {
    const N = 1500, P = new Float32Array(N * 3), C = new Float32Array(N * 3), Z = new Float32Array(N), v = new T.Vector3(); let s = 616;
    const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296, band = new T.Vector3(.35, .8, .48).normalize();
    for (let i = 0; i < N; i++) {
      do v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (v.lengthSq() > 1 || v.lengthSq() < .01);
      v.normalize(); if (i % 5 < 2) v.addScaledVector(band, -v.dot(band) * (.75 + r() * .2)).normalize();   // two in five gather along a band: the galaxy
      v.multiplyScalar(30000).toArray(P, i * 3);
      const m = r() ** 9, k = .62 + .16 * r() + .1 * m; C.set([k, k * .66, k * .06], i * 3); Z[i] = 1.5 + r() + 11 * m;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('tint', new T.BufferAttribute(C, 3)); g.setAttribute('size', new T.BufferAttribute(Z, 1));
    const m = new T.Points(g, K.mat.shader({ uniforms: { dpr: { value: 1 }, bare: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'attribute vec3 tint; attribute float size; uniform float dpr; varying vec3 c; varying float z; void main(){ c = tint; z = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); vec3 d = normalize(position - cameraPosition), n = cameraPosition - d * dot(cameraPosition, d); gl_PointSize = length(n) < 1034. ? 0. : size * dpr * 1.5; if (length(n) < 1034.) gl_Position.z = 2. * gl_Position.w; }',
      fragmentShader: 'varying vec3 c; varying float z; uniform float bare; void main(){ vec2 q = abs(gl_PointCoord - .5) * 2.; float d = length(q), ray = smoothstep(1., .55, sqrt(q.x) + sqrt(q.y)), dot_ = smoothstep(1., .25, d); gl_FragColor = vec4(c, mix(dot_, max(ray, smoothstep(.34, .18, d)), smoothstep(3., 5., z)) * (1. - bare)); }' }));
    m.frustumCulled = false; m.name = 'Stars'; return m;
  }

  async function build(S) {
    const tall = small(), space = new T.Color('#f3ead2').convertSRGBToLinear();
    K.sky(S, { top: space, mid: space, bot: space, fog: space, near: 60000, far: 90000 });
    S.exposure = 1; S.near = 5; S.far = 64000; S.lookOwn = true; S.skyOwn = true;
    S._look = { name: 'world', screen: 1, soft: 0, blob: 0, glow: 0, env: 1, air: 0, ao: 0, bloom: [0, 1], grade: { sat: 1, con: 1, gain: [1, 1, 1], lift: [0, 0, 0] }, vig: 0 };

    const cutting = K.data('data/earth-pieces.json'); cutting.catch(() => {});
    const [glass, came, cuts] = await Promise.all(['earth-glass', 'earth-came', 'earth-cuts'].map(picture)), pieces = await cutting;
    const own = (m, name) => { m.name = name; m.userData.nycFx = 1; m.material.userData.nycFx = 1; return S.add(m); };
    const dusk = { value: 0 }, sky_ = { fall: { value: 0 }, red: { value: 0 }, rimmed: { value: 1 }, bare: { value: 0 }, dawn: { value: 0 }, axis: { value: new T.Vector3(1, 0, 0) } };
    const poured = (vertexShader, uniforms, defines, more) => K.mat.shader({ uniforms: { glass: { value: glass }, came: { value: came }, dusk, ...uniforms }, defines: defines || {}, vertexShader, fragmentShader: EARTH, extensions: { derivatives: true, shaderTextureLOD: true }, toneMapped: false, ...more });
    const ceiling = own(new T.Mesh(new T.SphereGeometry(40000, 48, 32), K.mat.shader({ uniforms: sky_, side: T.BackSide, depthWrite: false, toneMapped: false, extensions: { derivatives: true }, vertexShader: PASS, fragmentShader: CEILING })), 'Ceiling'); ceiling.renderOrder = -9;
    const earth = own(new T.Mesh(new T.SphereGeometry(R, 160, 100), poured(PASS)), 'The Earth');
    const sky = own(stars(), 'Stars');

    const home = at(...HOME, tall ? 7200 : 4650);
    // Worlds that are not on this one hang beside it, whichever way it is turned: to the right of the view, above it on a narrow screen.
    const others = [], side = new T.Vector3(), rise = new T.Vector3();
    const spot = (eye, out) => { side.set(0, 1, 0).cross(eye).normalize(); rise.copy(eye).cross(side).normalize(); return out.copy(side).multiplyScalar(tall ? 520 : 1640).addScaledVector(rise, tall ? 1190 : 560); };
    const beside = cam => { for (const [orb, p] of others) { spot(cam.position, orb.position); p.copy(orb.position).addScaledVector(rise, 125); } };

    // ---------- pins: one for each place, all drawn together (a stem, a head and a ring, however many places there are)
    S.pins = S.add(new T.Group());
    const red = K.mat.basic({ color: new T.Color('#f0161f'), toneMapped: false }), dark = K.mat.basic({ color: new T.Color('#a50d14'), toneMapped: false, side: T.DoubleSide });
    const spots = [], held = [];   // held: the places whose pins stand, all of them until the page chooses (engine.js only)
    const Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
    const ways = {}, gates = [];
    for (const [id, P] of Object.entries(window.PLACES || {})) {
      const here = (window.EVENTS || []).filter(e => (e.where || 'nyc') === id); if (!here.length) continue;
      const name = `<b>${P.name}</b>`;
      if (P.via) { (ways[P.via] = ways[P.via] || []).push(P); continue; }   // by a gate, below
      if (!P.at) {   // a world of its own
        const orb = new T.Mesh(new T.SphereGeometry(120, 64, 40), poured(PASS, INCURSION.tones(1), { OTHER: 1, ORB: 1 })); orb.rotation.y = INCURSION.TURN;
        orb.name = P.name; orb.userData.nycFx = 1; orb.material.userData.nycFx = 1; S.add(orb);
        const p = new T.Vector3(); others.push([orb, p]); beside({ position: home });
        S.labels.push({ t: name, p, href: '@' + id, pin: 1, sky: 1 });
        continue;
      }
      const n = at(...P.at).normalize(); n.id = '@' + id; spots.push(n); held.push(true);
      S.labels.push({ t: name, p: n.clone().multiplyScalar(R + 112), href: '@' + id, pin: 1, left: P.left });
    }
    // ---------- gates: where the ways to other worlds start (core/crossings.js), one for each way, whatever number of places is on it
    // The Bifrost comes down in a beam and leaves its ring on the ground, as in Thor. The jump hangs over it: a hexagon, open to the sky.
    const gilt = K.mat.basic({ color: new T.Color('#b8790c'), toneMapped: false, side: T.DoubleSide });
    for (const [way, list] of Object.entries(ways)) {
      const G = window.GATES?.[way]; if (!G) { console.warn(`GATES has no "${way}"`); continue; }
      let foot = null; const n = at(...G.at).normalize(), g = new T.Group(), high = way === 'jump' ? 300 : 460; n.id = '@' + way;
      const piece = (geo, mat) => { const m = new T.Mesh(geo, mat); m.frustumCulled = false; g.add(m); return m; };
      if (way === 'jump') {
        const ring = (a, b, mat, z) => { const m = piece(new T.RingGeometry(a, b, 6, 1, PI / 6), mat); m.position.z = z; return m; };
        ring(0, 74, K.mat.basic({ color: new T.Color('#123a86'), toneMapped: false, transparent: true, opacity: .82, depthWrite: false, side: T.DoubleSide }), 0).renderOrder = 2;
        ['#2f8fd6', '#7fd0f2', '#f2a53a'].forEach((c, i) => ring(20 + i * 17, 25 + i * 17, K.mat.basic({ color: new T.Color(c), toneMapped: false, side: T.DoubleSide }), 1 + i));
        ring(72, 86, gilt, 2);
        g.userData.faces = true;
      } else {
        // light coming down, as in the films: cream and blown out in the middle, its colours only a thread at each edge, wider where it strikes
        const beam = piece(new T.PlaneGeometry(120, high), K.mat.shader({ uniforms: {}, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: 'varying vec2 u; void main(){ float x = abs(u.x * 2. - 1.), w = .24 + .34 * exp(-u.y * 13.), e = x / w, up = smoothstep(1., .45, u.y); vec3 rim = e < .82 ? mix(vec3(1., .74, .30), vec3(.20, .78, .66), smoothstep(.60, .82, e)) : mix(vec3(.30, .42, .95), vec3(.72, .34, .86), smoothstep(.82, 1.05, e)); vec3 c = mix(vec3(1., .985, .92), rim, smoothstep(.50, .72, e)); float glow = exp(-max(e - 1., 0.) * 2.2) * .30 * smoothstep(1., .75, x); gl_FragColor = vec4(mix(vec3(.95, .80, .98), c, step(e, 1.08)), max(smoothstep(1.12, .98, e), glow) * up); }' }));
        beam.position.y = high / 2; beam.renderOrder = 3;
        // and the mark it burns into the ground: rings with a knot of arcs between them
        foot = new T.Group(); const burnt = K.mat.basic({ color: new T.Color('#4a2a08'), toneMapped: false, side: T.DoubleSide }), lay = (geo, x = 0, y = 0) => { const m = new T.Mesh(geo, burnt); m.position.set(x, y, 0); m.frustumCulled = false; foot.add(m); };
        lay(new T.RingGeometry(58, 63, 64)); lay(new T.RingGeometry(50, 52, 64)); lay(new T.RingGeometry(15, 18, 40));
        for (let i = 0; i < 8; i++) lay(new T.RingGeometry(17, 19.5, 32), Math.cos(i * PI / 4) * 32, Math.sin(i * PI / 4) * 32);
        foot.quaternion.setFromUnitVectors(Z, n); foot.position.copy(n).multiplyScalar(R + 3); foot.traverse(o => { o.userData.dynamic = true; }); S.add(foot);
      }
      g.name = 'Gate: ' + way; g.traverse(o => { o.userData.dynamic = true; }); S.add(g);
      const p = new T.Vector3(); gates.push({ n, g, foot, high, p, way }); S.labels.unshift({ t: `<b>${list.length > 1 ? G.name : list[0].name}</b>`, p, href: '@' + way, pin: 1 });
    }
    // They turn to the camera about the line they stand on, and keep much their size on screen as the pins do. Close to, they stay: the flight goes through them.
    S.strike = {};   // where across the screen each stands, -1 to 1: its way opens from there (engine.js cross)
    const gx = new T.Vector3(), gz = new T.Vector3(), gm = new T.Matrix4();
    const gated = cam => { for (const o of gates) {
      const k = Math.min(1, Math.max(.30, (cam.position.length() - R) / 2600)) * (S.pinned ?? 1); o.g.visible = o.on !== false && k > .01;
      if (o.g.userData.faces) { o.g.position.copy(o.n).multiplyScalar(R + o.high * k); o.g.lookAt(cam.position); o.p.copy(o.n).multiplyScalar(R + (o.high + 100) * k); }
      else { gz.copy(cam.position).addScaledVector(o.n, -cam.position.dot(o.n)); if (gz.lengthSq() < 1) gz.set(0, 0, 1); gx.crossVectors(o.n, gz.normalize()); o.g.quaternion.setFromRotationMatrix(gm.makeBasis(gx, o.n, gz)); o.g.position.copy(o.n).multiplyScalar(R - 2); o.p.copy(o.n).multiplyScalar(R + (o.high + 16) * k); }
      if (!o.g.userData.faces) S.strike[o.way] = Math.max(-1, Math.min(1, gx.copy(o.n).multiplyScalar(R).project(cam).x));
      o.g.scale.setScalar(k); if (o.foot) { o.foot.visible = o.g.visible; o.foot.scale.setScalar(k); }
    } };
    // The way to the other world, and back from it.
    const eye = new T.Vector3();
    if (others.length) S.show = INCURSION(S, { tall, pieces, cuts, earth, other: others[0][0],
      glass: (vertexShader, uniforms, other) => poured(vertexShader, { ...uniforms, dusk: uniforms.dusk }, other ? { PIECES: 1, OTHER: 1 } : { PIECES: 1 }, { side: T.DoubleSide }),
      dusk: (fall, red, axis, rimmed, bare, dawn = 0) => { sky_.dawn.value = dawn; sky_.bare.value = sky.material.uniforms.bare.value = bare; dusk.value = fall; sky_.fall.value = fall; sky_.red.value = red; sky_.rimmed.value = rimmed; sky_.axis.value.copy(axis); },
      beside: (p, out) => spot(eye.set(Math.sin(p.az) * Math.cos(p.el), Math.sin(p.el), Math.cos(p.az) * Math.cos(p.el)), out) });
    // Pins keep to much the same size on screen as the camera comes down.
    const all = (geo, mat) => { const m = new T.InstancedMesh(geo, mat, spots.length); m.frustumCulled = false; m.userData.dynamic = true; S.pins.add(m); return m; };
    const stems = all(new T.CylinderGeometry(2.6, 1.2, 92, 10), red), heads = all(new T.SphereGeometry(13, 18, 12), red), rings = all(new T.RingGeometry(12, 17, 40), dark), O = new T.Object3D();
    const put = (mesh, i, up, from, k) => { O.position.copy(spots[i]).multiplyScalar(R + up); if (from) O.quaternion.setFromUnitVectors(from, spots[i]); else O.quaternion.identity(); O.scale.setScalar(k); O.updateMatrix(); mesh.setMatrixAt(i, O.matrix); mesh.instanceMatrix.needsUpdate = true; };
    spots.forEach((n, i) => put(stems, i, 46, Y, 1));
    // Coming down toward the ground they shrink away: up close they would be columns across the picture.
    let size = -1;
    S.choose = f => { spots.forEach((n, i) => { held[i] = f(n.id); }); gates.forEach(o => { o.on = f(o.n.id); }); size = -1; };
    S.cull = cam => {
      const d = cam.position.length(), k = Math.min(1, Math.max(.16, (d - R) / 2600)) * T.MathUtils.smoothstep(d, 1350, 1900) * (S.pinned ?? 1);
      sky.material.uniforms.dpr.value = N616.dpr(); beside(cam); gated(cam);
      if (Math.abs(k - size) < 1e-4) return; size = k; S.pins.visible = k > .01;
      spots.forEach((n, i) => { const q = held[i] ? k : 0; put(stems, i, 46 * Math.max(k, .01), Y, q); put(heads, i, 96 * k, null, q); put(rings, i, 2.5, Z, q); });
    };
    // Is a spot in sight, or behind the globe?
    S.sees = (l, cam) => l.sky ? true : l.p.dot(cam.position) / l.p.length() > R * .97;

    S.cam = { p: home.toArray(), t: [0, 0, 0], fov: 36 };
    S.camPlanned = true; S.swing = .16;   // never quite still: the globe rocks slowly until it is taken hold of
    S.maxPolar = PI * .9; S.camFloor = -1e5; S.dist = [1750, tall ? 11000 : 8000]; S.turns = { polar: [.35, 2.6] };
  }

  const N616 = { dpr: () => window.NYC ? NYC.renderer.getPixelRatio() : 1 };
  SC.world = { at: [0, 0], r: R, bare: true, noClear: true, batch: false, build };
})();
