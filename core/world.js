// 616 — the world: a gilt globe above the map of New York, with a pin for every place that has events.
// The engine (engine.js travel) flies through it whenever a flight leaves one place for another.
//
// Coastlines and borders come from Natural Earth (public domain) as distances, in data/world.webp
// (tools/world/coast.py), so every line stays sharp however close the camera comes.
// Units: the globe's radius is 1000. Longitude 0 faces +z and east is +x, so a camera bearing is a longitude.
(() => {
  const T = THREE, R = 1000, PI = Math.PI, rad = PI / 180;
  const at = (lat, lon, r = R) => new T.Vector3(Math.sin(lon * rad) * Math.cos(lat * rad), Math.sin(lat * rad), Math.cos(lon * rad) * Math.cos(lat * rad)).multiplyScalar(r);

  const GLOBE = `
    precision highp float; uniform sampler2D map; varying vec3 vP;
    const float PI = 3.14159265;
    vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
    // a line this many pixels wide where v passes through zero
    float line(float v, float w, float px){ return 1. - smoothstep(w * .5 - .5, w * .5 + .5, abs(v) / px); }
    void main(){
      vec3 p = normalize(vP), V = normalize(cameraPosition - vP);
      float lat = asin(clamp(p.y, -1., 1.)), lon = atan(p.x, p.z);
      vec4 m = texture2D(map, vec2(lon / (2. * PI) + .5, .5 - lat / PI));
      float raw = m.r * 255. - 128., km = sign(raw) * (abs(raw) < 40. ? abs(raw) * 4. : 160. + pow((abs(raw) - 40.) / 1.8, 2.)), border = m.g * 102.;
      // kilometres to a pixel here: from the position, which has no seam and no steps
      float px = max(length(fwidth(p)) * 6371. * .72, 1e-3), land = smoothstep(-.7, .7, km / px);

      vec3 sun = normalize(vec3(0., 1., 0.) * .55 + normalize(cameraPosition) * .8 + normalize(cross(normalize(cameraPosition), vec3(0., 1., 0.))) * .55);
      float up = dot(p, sun), lit = .5 + .5 * up, face = max(dot(p, V), 0.);

      // the sea: pearl, a little bluer away from the shore, with engraved water-lines along the coast
      vec3 sea = mix(vec3(.925, .94, .915), vec3(.72, .815, .83), smoothstep(-20., -620., km));
      float wl = 0.; for (int i = 1; i < 6; i++) { float d = float(i) * float(i) * 9. + 16.; wl += line(km + d, 1., px) * (1. - float(i) * .16); }
      sea = mix(sea, vec3(.60, .60, .45), wl * .42 * smoothstep(22., 5., px));
      // the land: warm stone, paler inland
      vec3 ground = mix(vec3(.95, .85, .60), vec3(.98, .925, .77), smoothstep(0., 420., km));
      ground = mix(ground, vec3(.70, .50, .13), line(border, 1.1, px) * .5 * smoothstep(26., 8., px));
      vec3 c = mix(sea, ground, land);

      // the graticule: every fifteen degrees, the equator, the tropics and the polar circles
      float g15 = PI / 12., cl = max(cos(lat), .001), ppr = px / 6371.;
      float mer = (fract(lon / g15 + .5) - .5) * g15 * cl, par = (fract(lat / g15 + .5) - .5) * g15;
      float grid = max(line(mer, 1., ppr) * smoothstep(.12, .3, cl), line(par, 1., ppr));
      float circles = max(line(lat, 1.6, ppr), max(line(abs(lat) - .40910, 1., ppr), line(abs(lat) - 1.16170, 1., ppr)) * step(.5, fract(lon * 60. / PI)));
      c = mix(c, vec3(.72, .56, .22), max(grid * .2, circles * .42) * mix(1., .6, land));

      c = lin(c);
      c *= mix(.60, 1.06, smoothstep(.05, .95, lit)) * mix(vec3(.93, .95, 1.), vec3(1.), lit);
      // the coast in gold leaf, brighter where the light catches it
      vec3 H = normalize(sun + V); float shine = pow(max(dot(p, H), 0.), 26.);
      float leaf = line(km, 1.9, px); c = mix(c, lin(mix(vec3(.62, .42, .02), vec3(.93, .71, .20), lit * .75 + shine * .5)), leaf * .95);
      // and an inner shadow that lifts the land off the water
      c *= 1. - .20 * smoothstep(5.5, 0., -km / px) * (1. - land) * step(km, 0.);
      c += vec3(1., .97, .88) * shine * mix(.17, .07, land);
      float rim = pow(1. - face, 3.5); c = mix(c, lin(vec3(.86, .67, .24)), rim * .72);
      gl_FragColor = vec4(c, 1.);
      #include <encodings_fragment>
    }`;
  const PASS = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

  async function picture() {
    const v = window.V616 && V616.d ? '?v=' + V616.d : '', img = new Image(); img.src = 'data/world.webp' + v; await img.decode();
    const t = new T.Texture(img); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return t;
  }

  async function build(S) {
    const small = innerWidth < innerHeight * .8, ivory = new T.Color('#f6efdc').convertSRGBToLinear(), white = new T.Color('#fdfaf1').convertSRGBToLinear();
    K.sky(S, { top: white, mid: white, bot: ivory, fog: white, near: 60000, far: 90000 });
    S.exposure = 1; S.near = 5; S.far = 64000; S.lookOwn = true; S.skyOwn = true;
    S._look = { name: 'world', screen: 1, soft: 0, blob: 0, glow: 0, env: 1, air: 0, ao: 0, bloom: [0, 1], grade: { sat: 1, con: 1, gain: [1, 1, 1], lift: [0, 0, 0] }, vig: 0 };

    const globe = new T.Mesh(new T.SphereGeometry(R, 160, 100), new T.ShaderMaterial({ uniforms: { map: { value: await picture() } }, vertexShader: PASS, fragmentShader: GLOBE, extensions: { derivatives: true }, toneMapped: false }));
    globe.name = 'The globe'; globe.userData.nycFx = 1; globe.material.userData.nycFx = 1; S.add(globe);
    // a breath of gold round it
    const halo = new T.Mesh(new T.SphereGeometry(R * 1.35, 64, 48), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, toneMapped: false, vertexShader: PASS,
      fragmentShader: `varying vec3 vP; void main(){ vec3 d = normalize(vP - cameraPosition), c = cameraPosition - d * dot(cameraPosition, d); float h = max(length(c) / ${R}. - 1., 0.);
        gl_FragColor = vec4(.93, .74, .30, .42 * exp(-h * 17.) * smoothstep(.34, .2, h)); }` }));
    halo.name = 'Halo'; halo.userData.nycFx = 1; halo.material.userData.nycFx = 1; S.add(halo);

    // over the Atlantic, with New York and Europe both in sight
    const home = at(39, -30, small ? 7200 : 4650);
    // Worlds that are not on this one hang beside it: to the right of the opening view, above it on a narrow screen.
    const right = new T.Vector3(0, 1, 0).cross(home).normalize(), rise = home.clone().cross(right).normalize();
    const beyond = right.clone().multiplyScalar(small ? 640 : 1640).addScaledVector(rise, small ? 1330 : 560);

    // ---------- pins: one for each place, all drawn together (a stem, a head and a ring, however many places there are)
    S.pins = S.add(new T.Group());
    const red = new T.MeshBasicMaterial({ color: new T.Color('#d8141b'), toneMapped: false }), gold = new T.MeshBasicMaterial({ color: new T.Color('#b07f00'), toneMapped: false, side: T.DoubleSide });
    const spots = [];
    const Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
    for (const [id, P] of Object.entries(window.PLACES || {})) {
      const here = (window.EVENTS || []).filter(e => (e.where || 'nyc') === id); if (!here.length) continue;
      const name = `<b>${P.name}</b><i> · ${here.length === 1 ? here[0].title : here.length + ' events'}</i>`;
      if (!P.at) {   // a world of its own
        const orb = new T.Mesh(new T.SphereGeometry(120, 48, 32), new T.ShaderMaterial({ vertexShader: PASS, toneMapped: false, extensions: { derivatives: true }, fragmentShader: `varying vec3 vP; void main(){ vec3 p = normalize(vP); float l = max(dot(p, normalize(vec3(-.7, .55, .45))), 0.);
          float a = sin(p.x * 5. + sin(p.y * 7.) * 1.6) + sin(p.y * 6. + p.z * 5.) + .35 * sin(p.x * 17. + p.y * 13.), w = max(fwidth(a), .02), crack = smoothstep(.10 + w, .02, abs(a)), glow = smoothstep(.7, 0., abs(a));
          vec3 land = mix(vec3(.10, .19, .27), vec3(.34, .27, .20), smoothstep(-.4, .8, sin(p.x * 9. + p.z * 7.) + sin(p.y * 12.) * .6)); gl_FragColor = vec4(land * (.10 + 1.1 * l) + vec3(.03, .22, .03) * glow + vec3(.35, .95, .25) * crack, 1.);
          #include <encodings_fragment>
        }` }));
        orb.position.copy(beyond); orb.name = P.name; orb.userData.nycFx = 1; orb.material.userData.nycFx = 1; S.add(orb);
        S.labels.push({ t: name, p: beyond.clone().add(new T.Vector3(0, 125, 0)), href: '@' + id, pin: 1, sky: 1 });
        continue;
      }
      const n = at(...P.at).normalize(); spots.push(n);
      S.labels.push({ t: name, p: n.clone().multiplyScalar(R + 112), href: '@' + id, pin: 1 });
    }
    // Pins keep to much the same size on screen as the camera comes down.
    const all = (geo, mat) => { const m = new T.InstancedMesh(geo, mat, spots.length); m.frustumCulled = false; m.userData.dynamic = true; S.pins.add(m); return m; };
    const stems = all(new T.CylinderGeometry(2.6, 1.2, 92, 10), red), heads = all(new T.SphereGeometry(13, 24, 16), red), rings = all(new T.RingGeometry(12, 16, 40), gold), O = new T.Object3D();
    const put = (mesh, i, up, from, k) => { O.position.copy(spots[i]).multiplyScalar(R + up); if (from) O.quaternion.setFromUnitVectors(from, spots[i]); else O.quaternion.identity(); O.scale.setScalar(k); O.updateMatrix(); mesh.setMatrixAt(i, O.matrix); mesh.instanceMatrix.needsUpdate = true; };
    spots.forEach((n, i) => put(stems, i, 46, Y, 1));
    let size = 0;
    S.cull = cam => { const k = Math.min(1, Math.max(.16, (cam.position.length() - R) / 2600)); if (k === size) return; size = k; spots.forEach((n, i) => { put(heads, i, 96, null, k); put(rings, i, 2.5, Z, k); }); };
    // Is a spot in sight, or behind the globe?
    S.sees = (l, cam) => l.sky ? true : l.p.dot(cam.position) / l.p.length() > R * .97;

    S.cam = { p: home.toArray(), t: [0, 0, 0], fov: 36 };
    S.still = 0; S.camPlanned = true; S.swing = 0;
    S.maxPolar = PI * .9; S.camFloor = -1e5; S.dist = [1500, small ? 11000 : 8000]; S.orbit = { polar: [.35, 2.6] };
  }

  SC.world = { at: [0, 0], r: R, bare: true, noClear: true, batch: false, build, building: 'Turning the globe' };
})();
