// 616 — the world: the Earth from space, with a pin for every place that has events.
// The engine (engine.js travel) flies through it whenever a flight leaves one place for another, and the map opens on it.
//
// It is stained glass, cut along the real coastlines (data/earth-*.webp, from tools/world/earth.py), in a gilt rim, under an
// ivory ceiling with gold stars. The Earth in the front page's round window is a picture of it (tools/world/medal.mjs).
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
    precision highp float; uniform sampler2D glass, came; varying vec3 vP;
    const float PI = 3.14159265;
    ${LIGHT}
    // Longitude jumps back at the date line: how fast it changes is taken from whichever of two wraps has no jump here, so no seam shows.
    float near0(float a, float b){ return abs(a) < abs(b) ? a : b; }
    void main(){
      vec3 p = normalize(vP), V = normalize(cameraPosition - vP), L = lightFor(cameraPosition);
      float a = atan(p.x, p.z) / (2. * PI) + .5, b = fract(a + .5); vec2 uv = vec2(a, .5 - asin(clamp(p.y, -1., 1.)) / PI);
      vec2 dx = vec2(near0(dFdx(a), dFdx(b)), dFdx(uv.y)), dy = vec2(near0(dFdy(a), dFdy(b)), dFdy(uv.y));
      float face = max(dot(p, V), 0.), alt = length(cameraPosition) / ${R}. - 1.;
      vec3 pane = pow(texture2DGradEXT(glass, uv, dx, dy).rgb, vec3(2.2)), cut = texture2DGradEXT(came, uv, dx, dy).rgb;
      vec2 d = cut.rg * 2.;                                   // degrees to the coast, and to the nearest cut
      float px = length(fwidth(p)) * 57.3 * .75, thin = mix(.42, 1., smoothstep(.4, 3.2, alt));   // lines draw finer as the camera comes down
      float wc = max(.40 * thin, px * .9), wl = max(.27 * thin, px * .55);
      float coast = smoothstep(wc + px, wc - px, d.x), lead = smoothstep(wl + px, wl - px, d.y), edge = smoothstep(wc * 1.75 + px, wc * 1.75 - px, d.x);
      float near = min(d.x - wc, d.y - wl);                  // into the pane from its came

      // the glass: poured, so it is streaked and seedy, deeper in colour along the came and lighter in the middle
      float pour = noise(p * vec3(9., 26., 9.) + noise(p * 7.) * 3.), fine = noise(p * 70.);
      vec3 c = pane * (.93 + .14 * pour + .06 * (fine - .5)) * mix(vec3(.90, .74, .44), vec3(1.03), smoothstep(-.1, 1.2, near));
      c = mix(c, vec3(1., .97, .90), .07 * smoothstep(.45, .95, pour));
      float up = dot(p, L), lit = .66 + .40 * smoothstep(-.45, .65, up);
      c *= mix(vec3(.95, .80, .55), vec3(1.02, 1.01, 1.), smoothstep(-.3, .55, up)) * lit;
      // light standing on it: one broad sheen and a small bright one, each broken a little from pane to pane
      vec3 n = normalize(p + (vec3(noise(pane * 91.), noise(pane * 57. + 4.), noise(pane * 73. + 9.)) - .5) * .05), H = normalize(L + V);
      float g = max(dot(n, H), 0.);
      c += vec3(1., .97, .90) * (pow(g, 9.) * .05 + pow(g, 160.) * .22);

      // the came: half round and gilt, so it takes the light along its back
      float round_ = max(coast * sqrt(max(0., 1. - pow(min(d.x / wc, 1.), 2.))), lead * .8 * sqrt(max(0., 1. - pow(min(d.y / wl, 1.), 2.))));
      vec3 gilt = mix(vec3(.24, .115, .004), vec3(.72, .42, .045), round_) * (.55 + .55 * smoothstep(-.3, .9, up));
      gilt += vec3(1., .86, .50) * (pow(g, 26.) * .55) * round_;
      c = mix(c, vec3(.20, .095, .004) * (.5 + .6 * lit), edge * .85);
      c = mix(c, gilt, max(coast, lead * .92));

      // it turns away into its rim
      c *= mix(vec3(.62, .45, .20), vec3(1.), smoothstep(.0, .45, face));
      gl_FragColor = vec4(c, 1.);
      #include <encodings_fragment>
    }`;
  // The ceiling: plaster white, with the great circles of the sky ruled on it in worn gold. The globe's gilt rim is drawn here too:
  // it follows the edge of the disc from whatever side it is seen, so it belongs to the line of sight and not to a place.
  const CEILING = `
    varying vec3 vP;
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
      c *= mix(vec3(1.), vec3(.70, .53, .26), .70 * exp(-max(h - w, 0.) * 20.) * smoothstep(.3, .1, h) * far);   // the shade it throws round itself
      c = mix(c, gilt, smoothstep(w + px, w - px, h) * far);
      gl_FragColor = vec4(c, 1.);
      #include <encodings_fragment>
    }`;
  const PASS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

  const small = () => innerWidth < innerHeight * .8;
  async function picture(name) {
    const v = window.V616 && V616.d ? '?v=' + V616.d : '', img = new Image(); img.src = `data/${name}.webp` + v; await img.decode();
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
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: { dpr: { value: 1 } }, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'attribute vec3 tint; attribute float size; uniform float dpr; varying vec3 c; varying float z; void main(){ c = tint; z = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); vec3 d = normalize(position - cameraPosition), n = cameraPosition - d * dot(cameraPosition, d); gl_PointSize = length(n) < 1034. ? 0. : size * dpr * 1.5; if (length(n) < 1034.) gl_Position.z = 2. * gl_Position.w; }',
      fragmentShader: 'varying vec3 c; varying float z; void main(){ vec2 q = abs(gl_PointCoord - .5) * 2.; float d = length(q), ray = smoothstep(1., .55, sqrt(q.x) + sqrt(q.y)), dot_ = smoothstep(1., .25, d); gl_FragColor = vec4(c, mix(dot_, max(ray, smoothstep(.34, .18, d)), smoothstep(3., 5., z))); }' }));
    m.frustumCulled = false; m.name = 'Stars'; return m;
  }

  async function build(S) {
    const tall = small(), space = new T.Color('#f3ead2').convertSRGBToLinear();
    K.sky(S, { top: space, mid: space, bot: space, fog: space, near: 60000, far: 90000 });
    S.exposure = 1; S.near = 5; S.far = 64000; S.lookOwn = true; S.skyOwn = true;
    S._look = { name: 'world', screen: 1, soft: 0, blob: 0, glow: 0, env: 1, air: 0, ao: 0, bloom: [0, 1], grade: { sat: 1, con: 1, gain: [1, 1, 1], lift: [0, 0, 0] }, vig: 0 };

    const [glass, came] = await Promise.all(['earth-glass', 'earth-came'].map(picture));
    const own = (m, name) => { m.name = name; m.userData.nycFx = 1; m.material.userData.nycFx = 1; return S.add(m); };
    const ceiling = own(new T.Mesh(new T.SphereGeometry(40000, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, extensions: { derivatives: true }, vertexShader: PASS, fragmentShader: CEILING })), 'Ceiling'); ceiling.renderOrder = -9;
    own(new T.Mesh(new T.SphereGeometry(R, 160, 100), new T.ShaderMaterial({ uniforms: { glass: { value: glass }, came: { value: came } }, vertexShader: PASS, fragmentShader: EARTH, extensions: { derivatives: true, shaderTextureLOD: true }, toneMapped: false })), 'The Earth');
    const sky = own(stars(), 'Stars');

    const home = at(...HOME, tall ? 7200 : 4650);
    // Worlds that are not on this one hang beside it, whichever way it is turned: to the right of the view, above it on a narrow screen.
    const others = [], side = new T.Vector3(), rise = new T.Vector3();
    // A flight to or from one holds them where they are (S.moor), or they would keep out of its way; let go, they drift back to their place.
    let held = null, freed = 0;
    const beside = cam => { side.set(0, 1, 0).cross(cam.position).normalize(); rise.copy(cam.position).cross(side).normalize();
      const k = !held ? 0 : freed ? 1 - T.MathUtils.smoothstep((performance.now() - freed) / 1200, 0, 1) : 1; if (!k) held = null;
      others.forEach(([orb, p], i) => { orb.position.copy(side).multiplyScalar(tall ? 520 : 1640).addScaledVector(rise, tall ? 1190 : 560); if (held) orb.position.lerp(held[i], k); p.copy(orb.position).addScaledVector(rise, 125); }); };
    // Holds them, as they are now or (opening) as the opening view has them, and says where the world of a scene is and how large. null lets go.
    S.moor = (key, opening) => {
      if (!key) { if (held && !freed) freed = performance.now(); return null; }
      if (opening) { held = null; beside({ position: home }); }
      held = others.map(([orb]) => orb.position.clone()); freed = 0;
      const where = (window.EVENTS || []).find(e => e.id === key)?.where, i = Math.max(0, others.findIndex(o => o[2] === where)); return { at: held[i].clone(), r: 120 };
    };

    // ---------- pins: one for each place, all drawn together (a stem, a head and a ring, however many places there are)
    S.pins = S.add(new T.Group());
    const red = new T.MeshBasicMaterial({ color: new T.Color('#f0161f'), toneMapped: false }), dark = new T.MeshBasicMaterial({ color: new T.Color('#a50d14'), toneMapped: false, side: T.DoubleSide });
    const spots = [];
    const Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
    for (const [id, P] of Object.entries(window.PLACES || {})) {
      const here = (window.EVENTS || []).filter(e => (e.where || 'nyc') === id); if (!here.length) continue;
      const name = `<b>${P.name}</b>`;
      if (!P.at) {   // a world of its own
        const orb = new T.Mesh(new T.SphereGeometry(120, 48, 32), new T.ShaderMaterial({ vertexShader: PASS, toneMapped: false, extensions: { derivatives: true }, fragmentShader: `uniform mat4 modelMatrix; varying vec3 vP; void main(){ vec3 p = normalize(vP); float l = max(dot(p, normalize(vec3(-.7, .55, .45))), 0.);
          float a = sin(p.x * 5. + sin(p.y * 7.) * 1.6) + sin(p.y * 6. + p.z * 5.) + .35 * sin(p.x * 17. + p.y * 13.), w = max(fwidth(a), .02), crack = smoothstep(.10 + w, .02, abs(a)), glow = smoothstep(.7, 0., abs(a));
          vec3 land = mix(vec3(.10, .19, .27), vec3(.34, .27, .20), smoothstep(-.4, .8, sin(p.x * 9. + p.z * 7.) + sin(p.y * 12.) * .6)); gl_FragColor = vec4(land * (.10 + 1.1 * l) + vec3(.03, .22, .03) * glow + vec3(.35, .95, .25) * crack, 1.);
          float f = dot(p, normalize(cameraPosition - (modelMatrix * vec4(vP, 1.)).xyz)), e = fwidth(f); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(.45, .24, .02), vec3(.95, .66, .17), smoothstep(.0, .25, f)) * (.6 + .5 * l), smoothstep(.42 + e, .42 - e, f));
          #include <encodings_fragment>
        }` }));
        orb.name = P.name; orb.userData.nycFx = 1; orb.material.userData.nycFx = 1; S.add(orb);
        const p = new T.Vector3(); others.push([orb, p, id]); beside({ position: home });
        S.labels.push({ t: name, p, href: '@' + id, pin: 1, sky: 1 });
        continue;
      }
      const n = at(...P.at).normalize(); spots.push(n);
      S.labels.push({ t: name, p: n.clone().multiplyScalar(R + 112), href: '@' + id, pin: 1 });
    }
    // Pins keep to much the same size on screen as the camera comes down.
    const all = (geo, mat) => { const m = new T.InstancedMesh(geo, mat, spots.length); m.frustumCulled = false; m.userData.dynamic = true; S.pins.add(m); return m; };
    const stems = all(new T.CylinderGeometry(2.6, 1.2, 92, 10), red), heads = all(new T.SphereGeometry(13, 24, 16), red), rings = all(new T.RingGeometry(12, 17, 40), dark), O = new T.Object3D();
    const put = (mesh, i, up, from, k) => { O.position.copy(spots[i]).multiplyScalar(R + up); if (from) O.quaternion.setFromUnitVectors(from, spots[i]); else O.quaternion.identity(); O.scale.setScalar(k); O.updateMatrix(); mesh.setMatrixAt(i, O.matrix); mesh.instanceMatrix.needsUpdate = true; };
    spots.forEach((n, i) => put(stems, i, 46, Y, 1));
    // Coming down toward the ground they shrink away: up close they would be columns across the picture.
    let size = -1;
    S.cull = cam => {
      const d = cam.position.length(), k = Math.min(1, Math.max(.16, (d - R) / 2600)) * T.MathUtils.smoothstep(d, 1350, 1900) * (S.pinned ?? 1);
      sky.material.uniforms.dpr.value = N616.dpr(); beside(cam);
      if (Math.abs(k - size) < 1e-4) return; size = k; S.pins.visible = k > .01;
      spots.forEach((n, i) => { put(stems, i, 46 * Math.max(k, .01), Y, k); put(heads, i, 96 * k, null, k); put(rings, i, 2.5, Z, k); });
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
