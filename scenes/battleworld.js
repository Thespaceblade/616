// 616 — Battleworld: a fan-made epilogue, modelled on a fan edit of the planet.
// One world from space, lit from the upper left, wedged together from pieces of other worlds. It is torn open across the
// middle, down into the dark, and strands of green energy stretched from rock to rock over the hole hold it together;
// they run on over the night side as branching light. Nothing on it is labelled.
//
// The side that faces the opening camera is a drawing (data/s/battleworld.json): brightness as nested contour lines,
// colour as a small soft picture, and the bolts as lines. It is thrown onto the sphere from that camera, so the opening
// shot matches the drawing exactly. The ground there is really raised and sunk (heights()): clouds and land stand up, the
// gashes are deep holes. Every point is moved only along its line of sight from that camera, so the drawing stays put in the
// opening shot and the depth shows as the view turns. The rest of the sphere, which shows only when the view is turned, is worked out
// per pixel: jagged pieces, each with its own ground and weather.
(() => {
  const T = THREE, R = 1000, PI = Math.PI;
  const SUN = new T.Vector3(-.80, .52, .30).normalize();

  // ---------- the pieces: a centre on the sphere and a kind each. Kinds: 0 temperate, 1 desert, 2 ice, 3 red rock, 4 jungle, 5 sea, 6 ash
  const LATTICE = (() => { const n = 64, d = new Uint8Array(n * n * n), rnd = K.rng(2099); for (let i = 0; i < d.length; i++) d[i] = rnd() * 256; const t = new T.Data3DTexture(d, n, n, n); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
  const NOISE = `
    precision highp sampler3D; uniform sampler3D lattice;
    float vn(vec3 x){ vec3 i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return texture(lattice, (i + f + .5) / 64.).r; }
    const mat3 M3 = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
    float fb(vec3 p, int n){ float s = 0., a = .5, k = 0.; for (int i = 0; i < 8; i++) { if (i >= n) break; s += a * vn(p); k += a; a *= .5; p = M3 * p * 2.03 + 3.1; } return s / k; }
    float rg(vec3 p, int n){ float s = 0., a = .5, k = 0., w = 1.; for (int i = 0; i < 7; i++) { if (i >= n) break; float r = 1. - abs(vn(p) * 2. - 1.); r *= r * w; w = min(1., r * 1.8); s += a * r; k += a; a *= .5; p = M3 * p * 2.07 + 1.7; } return s / k; }`;
  // Toward the horizon, wherever the camera is, the ground settles back to level, so the air keeps a clean edge.
  const SETTLE = `vec3 settle(vec3 a){ vec3 b = normalize(a); return mix(b * ${R}., a, smoothstep(.1, .42, dot(b, normalize(cameraPosition - a)))); }`;
  const WORLD_V = SETTLE + 'attribute vec3 base; varying vec3 vP, vB; void main(){ vP = settle(position); vB = base; gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.); }';
  const WORLD_F = `
    precision highp float; uniform vec3 sun; varying vec3 vP, vB;
    uniform sampler2D near, back; uniform vec3 eye, ax, ay; uniform vec2 span;   // the two halves of the globe, each seen from over its own middle
    vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
    vec2 flat_(vec3 p, float side){ return vec2(dot(p, ax) * side, dot(p, ay)) * sqrt(2. / max(1. + side * dot(p, eye), .02)); }
    void main(){
      vec3 p = normalize(vB), V = normalize(cameraPosition - vP); float z = dot(p, eye), k = smoothstep(.15, .22, z);
      // both are read whichever is shown, so that the choice between them leaves no line
      vec4 t = mix(texture2D(back, flat_(p, -1.) / span.y * .5 + .5), texture2D(near, flat_(p, 1.) / span.x * .5 + .5), k); vec3 c = lin(t.rgb);
      // air, thickening toward the limb: the one thing here that depends on where the camera is
      float rim = pow(1. - max(dot(p, V), 0.), 6.);
      rim *= mix(mix(.2, 1., t.a), 1., smoothstep(.35, .85, rim));   // a hole stays dark: the air over it is thin until the very edge
      c = mix(c, vec3(.42, .8, 1.) * smoothstep(-.05, .6, dot(p, sun)) * 1.1, rim * .8 * smoothstep(-.2, .15, dot(p, sun)));
      gl_FragColor = vec4(c, 1.);
      #include <encodings_fragment>
    }`;

  // ---------- the globe, painted once when the scene is built
  // The drawing is small and soft. It says what is where, in what colour, and which way the cloud runs; all the fine
  // detail is made here, at several times its size, and kept as a picture. Two passes: SHAPE works out cloud and hills,
  // LIGHT colours and lights them.
  const GRADS = (() => { const n = 32, d = new Uint8Array(n * n * n * 4), rnd = K.rng(515); for (let i = 0; i < d.length; i += 4) { const z = rnd() * 2 - 1, a = rnd() * PI * 2, s = Math.sqrt(1 - z * z); d[i] = 127.5 + 127 * s * Math.cos(a); d[i + 1] = 127.5 + 127 * s * Math.sin(a); d[i + 2] = 127.5 + 127 * z; d[i + 3] = rnd() * 256; } const t = new T.Data3DTexture(d, n, n, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.NearestFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.needsUpdate = true; return t; })();
  const PAINT = `
    precision highp float; precision highp sampler3D; varying vec2 vU; uniform vec3 sun, eye, ex, ey, look; uniform vec4 frame; uniform float far, texel, reach, side, wide; uniform vec3 ax, ay;
    uniform sampler2D maps, colours, flow, high, shape; uniform sampler3D grads;
    ${NOISE}
    vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
    vec3 unlin(vec3 c){ c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    // gradient noise, about -1..1, weighed by hand: the texture unit's own blending is too coarse for slopes
    float gn(vec3 x){
      vec3 i = floor(x), f = x - i, u = f * f * f * (f * (f * 6. - 15.) + 10.); ivec3 k = ivec3(i);
      #define G(a, b, c) dot(texelFetch(grads, (k + ivec3(a, b, c)) & 31, 0).xyz * 2. - 1., f - vec3(a, b, c))
      return 1.5 * mix(mix(mix(G(0,0,0), G(1,0,0), u.x), mix(G(0,1,0), G(1,1,0), u.x), u.y), mix(mix(G(0,0,1), G(1,0,1), u.x), mix(G(0,1,1), G(1,1,1), u.x), u.y), u.z);
    }
    float gb(vec3 p, int n){ float s = 0., a = .5; for (int i = 0; i < 9; i++) { if (i >= n) break; s += a * gn(p); a *= .54; p = M3 * p * 2.03 + 3.1; } return s; }
    vec2 onto(vec2 q){ return q / (2. * reach) + .5; }
    vec2 plane(vec3 a){ vec3 ray = a - eye * far; return (vec2(dot(ray, ex), dot(ray, ey)) / dot(ray, look) - frame.xy) / frame.zw; }
    // The half being painted, laid out flat with equal areas: from picture to globe and back.
    vec3 ball(vec2 s){ float d = dot(s, s); return normalize((ax * s.x * side + ay * s.y) * sqrt(max(0., 1. - d / 4.)) + eye * side * (1. - d / 2.)); }
    vec2 flat_(vec3 p){ return vec2(dot(p, ax) * side, dot(p, ay)) * sqrt(2. / max(1. + side * dot(p, eye), .02)); }
    // How far the picture is to be believed here: all of it on the side it shows, nothing at its limb and beyond.
    float known(vec3 p){ float z = dot(p, eye), k = sqrt(far * far - 1.) / (far - z); return (1. - smoothstep(.92, .985, k * length(p - eye * z))) * smoothstep(1. / far, 1. / far + .1, z); }
    // the maps, smoothly between their points: x how far inland (radii), y cloud, z the gash's heat, w how surely the ground is torn open there, not under water
    vec4 chart(vec2 u){
      vec2 s = u / texel - .5, f = fract(s), i = floor(s); vec2 a = (1. - f) * (1. - f) * (1. - f) / 6., b = (4. - 6. * f * f + 3. * f * f * f) / 6., d = f * f * f / 6., c = 1. - a - b - d, g0 = a + b, g1 = c + d; vec2 h0 = (i - .5 + b / g0) * texel, h1 = (i + 1.5 + d / g1) * texel;
      vec4 m = (texture2D(maps, h0) * g0.x + texture2D(maps, vec2(h1.x, h0.y)) * g1.x) * g0.y + (texture2D(maps, vec2(h0.x, h1.y)) * g0.x + texture2D(maps, h1) * g1.x) * g1.y; return vec4((m.r - .50196) * .24094, m.gba);
    }
    // The picture is black on the night side and says nothing of what lies there: 1 where the ground has to be made up (heights()).
    float dusk(vec3 p){ return texture2D(high, onto(plane(p))).a; }
    // The same maps for the whole globe: where the picture ends or lies in the night, others take over, and coasts and cloud run on through.
    vec4 atlas(vec3 p){
      float f = known(p), n = f > 0. ? dusk(p) : 0.; vec4 m = f > 0. ? chart(onto(plane(p))) : vec4(0.); if (f >= 1. && n <= 0.) return m;
      vec3 w = vec3(gb(p * 2.1 + 9., 4), gb(p * 2.1 + 23., 4), gb(p * 2.1 + 41., 4)), s = p + w * .34;
      float bank = smoothstep(-.12, .42, gb(s * 3.1 + 60., 5)), front = smoothstep(.02, .42, gb(s * vec3(3.4, 10., 4.6) + 12., 5));
      float gap = abs(gb(p * 1.25 + w * .12 + 90., 5));   // long canyons
      vec4 o = vec4(min((gb(p * 1.75 + w * .25 + 3.3, 5) - .02 + .13 * smoothstep(.05, -.2, dot(p, sun))) * .42, (gap - .03) * .6), clamp(bank * .8 + front * .75 + .04 + .38 * smoothstep(.55, 0., abs(dot(p, eye) - .1)) * smoothstep(.1, .5, dot(p, sun)), 0., .95), 0., smoothstep(.085, .035, gap));
      // the night's land breaks off in a coast of its own before it reaches the gash
      m = vec4(max(m.x, o.x - (1. - n) * .3), mix(m.y, o.y * .7, n), m.z, mix(m.w, o.w, smoothstep(.6, .95, n)));
      return mix(o, m, f);
    }
    float torn(vec3 p, float k){ return smoothstep(.45, .55, k + gb(p * 9. + 45., 7) * .42); }
    vec3 colourOf(float k, vec2 u){ return texture2D(colours, vec2(u.x, (clamp(u.y, .004, .996) + 2. - k) / 3.)).rgb; }
    vec3 huesOf(float k, vec3 p){
      float f = known(p), a = gb(p * 2.6 + 80., 5), b = gb(p * 3.3 + 120., 5); vec3 c = k > 1.5 ? vec3(.96, .975, 1.) : k > .5 ? vec3(.03, .1, .16) : mix(mix(vec3(.55, .44, .29), vec3(.31, .4, .18), smoothstep(-.1, .16, a)), vec3(.5, .3, .22), smoothstep(.1, .3, b));
      return f > 0. ? mix(c, colourOf(k, onto(plane(p))), f * (1. - dusk(p))) : c;
    }
    vec2 way(vec2 q){ vec2 f = texture2D(flow, onto(q)).rg * 2. - 1.; float m = max(length(f), .01); return normalize(vec2(sqrt(max(0., .5 + .5 * f.x / m)), (f.y < 0. ? -1. : 1.) * sqrt(max(0., .5 - .5 * f.x / m))) + 1e-4); }
    // The way the cloud runs over the globe itself, and w how plainly. Beyond the picture it runs round the poles, wavering.
    vec4 run(vec3 p){
      float f = known(p); vec3 z = cross(vec3(gn(p * 2.3) * .8, 1., gn(p * 2.3 + 7.) * .8), p); z = normalize(z + p * 1e-4); if (f > 0.) f *= 1. - dusk(p); if (f <= 0.) return vec4(z, .8);
      vec2 q = plane(p), v = way(q); vec3 d = normalize(p - eye * far), e = ex * v.x + ey * v.y, t = normalize(e - d * dot(e, p) / min(dot(d, p), -.12)); t = normalize(t - p * dot(t, p));
      if (dot(t, z) < 0.) z = -z; return vec4(normalize(mix(z, t, f)), mix(.8, texture2D(flow, onto(q)).b, f));
    }
    // Streaks: noise drawn out along the way the cloud runs, broad, middling and hair-fine. Each about -1..1.
    vec3 streaks(vec3 o, vec3 bend){
      vec3 s = vec3(0.), n = vec3(0.); float jog = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
      for (int i2 = 0; i2 < 2; i2++) {
        vec3 a = o, d = vec3(0.), v = vec3(0.);
        for (int i = 0; i < 44; i++) {
          if (i % 3 == 0) { v = run(a).xyz; if (i == 0) { if (i2 == 1) v = -v; } else if (dot(v, d) < 0.) v = -v; d = v; }
          a = normalize(a + v * .0014 * (i == 0 ? jog : 1.));
          vec3 p = a + bend; float t = float(i) / 44.; vec3 w = vec3(1. - t, max(0., 1. - t * 1.5), max(0., 1. - t * 2.4));
          s += w * vec3(vn(p * 95.), vn(p * 240. + 7.), vn(p * 560. + 3.)); n += w;
        }
      }
      return (s / n - .5) * vec3(5., 6.2, 6.6);
    }
    // What the raised ground does to the light: x, how a slope is lit against level ground; y, shadow thrown by whatever
    // stands between here and the sun; z, how shut in it is; w, green light on slopes that face the gash.
    vec4 raised(vec2 q, vec3 p){
      vec2 u = onto(q); vec4 h = texture2D(high, u); float e = .0032, k = 2. * reach;
      vec2 o = vec2(e, 0.) / k, g = vec2(texture2D(high, u + o).r - texture2D(high, u - o).r, texture2D(high, u + o.yx).r - texture2D(high, u - o.yx).r) / (2. * e);
      vec2 green = vec2(texture2D(high, u + o * 5.).b - texture2D(high, u - o * 5.).b, texture2D(high, u + o.yx * 5.).b - texture2D(high, u - o.yx * 5.).b);
      vec3 s = ex * g.x + ey * g.y; vec3 N = normalize(p - (s - p * dot(s, p)) * 1.15);
      float up = dot(p, sun), day = smoothstep(-.2, .2, up), lit = (max(dot(N, sun), 0.) + .3) / (max(up, 0.) + .3), hid = 0.;
      vec3 a = p * (1. + h.r + .0008); float j = vn(p * 420.);
      for (int i = 0; i < 12; i++) { float t = (float(i) + .4 + j) * .0085; vec3 b = a + sun * t; hid = max(hid, (texture2D(high, onto(plane(b))).r - length(b) + 1.) / (t + .012)); }
      return vec4(mix(1., lit, .35 + .65 * day), smoothstep(.0, .3, hid) * day, clamp((h.g - h.r) * 34., 0., 1.), max(0., dot(g, green)) );
    }
    // Ranges and valleys: x the height, y how the slope faces the sun.
    vec2 terrain(vec3 p, vec3 sd){
      vec3 a = p * 15. + vec3(gn(p * 9.), gn(p * 9. + 5.), gn(p * 9. + 11.)) * .5; float h = 0., s = 0., k = .5, m = 1., b = 1.;
      for (int i = 0; i < 8; i++) { float r = 1. - abs(gn(a)), t = 1. - abs(gn(a + sd * .12)); r *= r; t *= t; h += k * r * b; s += m * (r - t) * (.3 + .7 * b); b = clamp(r * 1.7, 0., 1.); k *= .52; m *= .9; a = M3 * a * 2.05 + 1.7; sd = M3 * sd; }
      return vec2(h, s);
    }`;
  const SHAPE = PAINT + `
    // like gb, but with far more of its weight in the small: ragged, not rounded
    float rag(vec3 p, int n){ float s = 0., a = .5; for (int i = 0; i < 8; i++) { if (i >= n) break; s += a * gn(p); a *= .7; p = M3 * p * 2.07 + 3.1; } return s; }
    // x the cloud, y the height of the ground, z how its slope faces the sun, w how far inland
    void main(){
      vec3 p = ball((vU - .5) * 2. * wide), sd = normalize(sun - p * dot(p, sun));
      vec3 w = vec3(gb(p * 20., 7), gb(p * 20. + 9., 7), gb(p * 20. + 19., 7));
      // bays and headlands, then coves, then rocks
      vec4 m = atlas(normalize(p + w * .02)); float open = torn(p, m.w), shore = m.x + mix(gb(p * 15. + 31., 5) * .036 + rag(p * 46. + 21., 7) * .013,
        // where the ground is torn, no coves: splinters and notches
        (abs(gn(p * 17. + w * .5)) - .28) * .046 + (abs(gn(p * 45. + 3.)) - .28) * .02 + rag(p * 90. + 5., 5) * .005, open);
      // cracks run on from the tear into the land, thinner the further they go
      vec3 z = p * 8. + w * .42 + 70.; float c1 = abs(gn(z)) / 9. - .0088 * smoothstep(.125, .0, m.x), c2 = abs(gn(z * 2.3 + w * .5 + 9.)) / 21. - .0034 * smoothstep(.09, .0, m.x);
      shore = min(shore, min(c1, c2) + (1. - open) * .2 + smoothstep(.07, .12, m.x) * .2);
      vec3 p1 = normalize(p + w * .012); float l = atlas(p1).y, along = run(p1).w; vec3 st = streaks(normalize(p + w * .01), w * .006);
      // where the cloud lies thick and where it is torn: broad bands along its run, then ever finer tears
      float band = (st.x * .55 + st.y * .7) * (.4 + .6 * along), tears = rag(p * 44. + w * 1.6, 6), hair = st.z * .62 * (.3 + .7 * along), n = 1. / (1. + exp(-(band * 1.15 + tears * 2.3 + hair * 1.25) * 1.3));
      // as much of the sky is covered as the map says, and every edge is a real edge
      float c = 1.08 * pow(l, .8) - .03, thick = smoothstep(n - .1, n + .3, c), deep = clamp((c - n) * 1.5, 0., 1.), veil = smoothstep(n - .5, n + .3, c);
      vec2 g = terrain(p, sd); float inland = max(smoothstep(-.002, .05, shore), open * .8);
      gl_FragColor = vec4((thick * (.4 + .6 * deep) + veil * .26 * (1. - thick)) * smoothstep(.02, .16, l), g.x * (.25 + .75 * inland), g.y * (.3 + .7 * inland), shore);
    }`;
  const LIGHT = PAINT + `
    void main(){
      vec2 at = (vU - .5) * 2. * wide; vec3 p = ball(at); float up = dot(p, sun), f = known(p); vec2 q = plane(p); vec3 sd = normalize(sun - p * up), V = normalize(eye * far - p);
      vec2 toSun = (flat_(normalize(p + sd * .01)) - at) / (2. * wide);   // a hundredth of the radius nearer the sun
      vec4 s = texture2D(shape, vU), rz = f > 0. ? mix(vec4(1., 0., 0., 0.), raised(q, p), f) : vec4(1., 0., 0., 0.); float body = s.r, tall = s.g, shore = s.a, made = f > 0. ? dusk(p) * f : 0., day = smoothstep(-.12, .3, up) * (1. - .75 * made), noon = .55 + .45 * smoothstep(0., .6, up);
      vec3 w = vec3(gb(p * 30., 8), gb(p * 30. + 9., 8), gb(p * 30. + 19., 8)), u = normalize(p + w * .02);
      float hot = smoothstep(.1, .62, atlas(normalize(p + w * .016)).z + gb(p * 46. + 5., 7) * .3), land = smoothstep(-.0009, .0009, shore);

      // LAND. Its own colour from the map; wet low ground is forest, dry ground sand, high ground bare rock, the tops snow.
      // Golden ground is marked by being brighter in the map than any other, and stays lit nearer the night.
      vec3 own = lin(huesOf(0., u)); float gold = smoothstep(.62, .74, own.r), green = smoothstep(-.02, .12, own.g - own.r), wet = smoothstep(-.3, .3, gb(p * 27. + 50., 8) + green * .5 - .12 - tall * .35 + .25 * smoothstep(.05, .0, shore) * (1. - torn(p, atlas(u).w))), relief = 1. + 1.5 * s.b / (1. + abs(s.b));
      wet *= 1. - .8 * gold; tall *= 1. - .45 * gold;
      vec3 sand = pow(own, vec3(1.18)) * vec3(1.75, 1.42, 1.05) + vec3(.035, .02, .006), wood = mix(own * vec3(.42, .62, .34), vec3(.018, .055, .014), .55), rock = mix(own, vec3(.17, .12, .085), .4) * .85;
      sand = mix(sand, own * vec3(1.16, 1.12, .98) * (1. + .5 * gb(p * 70. + 27., 6)), gold);
      vec3 soil = mix(sand, wood, wet * mix(.45, .92, green)); soil = mix(soil, rock, smoothstep(.34, .68, tall)); soil = mix(soil, vec3(.72, .75, .8), smoothstep(.8, .98, tall + gb(p * 180., 4) * .2) * .8);
      soil *= 1. + gb(p * 230., 4) * .55; soil = mix(soil, vec3(.3, .25, .15), smoothstep(.004, .0008, shore) * .5 * (1. - wet) * (1. - torn(p, atlas(u).w)));   // a rim of beach
      float open = torn(p, atlas(u).w), lip = open * smoothstep(.0032, .0, shore); soil = mix(soil, rock * (.9 + .9 * gn(p * 260.)), lip * .7);
      // rivers wind through the low ground to the sea
      vec3 rv = p * 13. + w * .55 + vec3(gn(p * 95.), gn(p * 95. + 4.), 0.) * .06; float river = smoothstep(.011, .003, abs(gn(rv))) * smoothstep(.5, .25, tall) * smoothstep(.0, .012, shore); soil = mix(soil, vec3(.008, .03, .038), river * .75);
      vec3 ground = soil * relief * mix(1., clamp(rz.x, .6, 1.3), .5) * noon * 1.15 * mix(day, max(day, .62) * 1.25, gold);

      // By night no sun, only the faint cold light of the stars: enough to tell land from water, and a ridge from a valley.
      float night = (1. - day) * .26; vec3 cold = vec3(.62, .82, 1.12) * night;
      ground += mix(vec3(dot(soil, vec3(.3, .55, .15))), soil, .65) * mix(1., relief, 1.25) * cold * .115;

      // SEA. Black-blue where deep, turquoise over the shelf, and the sun on the swell.
      vec3 tone = lin(huesOf(1., u)); float shelf = smoothstep(-.05, .0, shore + gb(p * 60. + 3., 5) * .008), glint = .35 * pow(max(dot(reflect(-sun, normalize(p + vec3(gn(p * 300.), gn(p * 300. + 5.), gn(p * 300. + 9.)) * .035)), V), 0.), 26.);
      vec3 sea = (vec3(.0014, .0056, .0165) + tone * vec3(.3, .5, .6) + vec3(.004, .034, .044) * pow(shelf, 2.6) + vec3(.05, .07, .09) * glint) * day + vec3(.0001, .0003, .0008) + (vec3(.0004, .0011, .0024) + vec3(.0007, .0024, .0034) * pow(shelf, 2.6)) * night;

      // THE TEAR. Walls of broken rock in ledges, lit where they face the sun, falling away into the black.
      float down = max(-shore, 0.), jag = abs(gn(p * 74. + 12.)) * .0075 + abs(gn(p * 190. + 31.)) * .003, d1 = (down - jag) * .62, bench = .62 * smoothstep(.0052, .0044, d1) + .27 * smoothstep(.0135, .0122, d1) + .11 * smoothstep(.026, .0235, d1 - gb(p * 40., 4) * .008);
      // columns: rock split from the rim straight down, so each point of a wall is told by the point of the rim above it
      vec2 up2 = vec2(texture2D(shape, vU + vec2(.006, 0.)).a - texture2D(shape, vU - vec2(.006, 0.)).a, texture2D(shape, vU + vec2(0., .006)).a - texture2D(shape, vU - vec2(0., .006)).a);
      vec3 brow = ball(at + up2 / max(length(up2), 1e-4) * down) + p * down * .35; float column = clamp(.5 + abs(gn(brow * 120.)) * 1.1 - abs(gn(brow * 47. + 9.)) * 1.3 + gn(brow * 300.) * .35, 0., 1.4);
      float edge = smoothstep(.0011, .0, abs(d1 - .0036)) + .7 * smoothstep(.0014, .0, abs(d1 - .0112)) + .4 * smoothstep(.002, .0, abs(d1 - .022)), face = clamp(.45 - (texture2D(shape, vU + toSun * .3).a - texture2D(shape, vU - toSun * .3).a) * 70., 0., 1.);
      vec2 crag = terrain(p * 3.4, sd); vec3 stone = mix(mix(vec3(.2, .125, .085), vec3(.1, .092, .09), smoothstep(-.2, .3, gb(p * 33. + 71., 5))), own, .25) * (.35 + crag.x * 1.1) * max(.15, 1. + 1.5 * crag.y / (1. + abs(crag.y)));
      float fall = clamp(bench, 0., 1.);
      // further down, ledge under ledge, seen only by the light of the strands
      float strata = smoothstep(.5, .9, abs(fract(d1 * 95. + gb(p * 26., 5) * .9) * 2. - 1.)) * smoothstep(.0, .012, down), sunk = smoothstep(.0, .006, down) * exp(-down * 34.) * smoothstep(.1, .04, down);
      vec3 tear = stone * (bench * bench * (.1 + 1.15 * face) + edge * bench * (.12 + .8 * face) + sunk * column * .16 * (.35 + face)) * noon * day + vec3(.0004, .0008, .0008);
      // a dim blue-green haze where the picture has one
      float haze = smoothstep(.002, .012, min(tone.g, tone.b) - tone.r) * (1.25 + 1.5 * gb(p * vec3(15., 7., 15.) + w * .5 + 25., 6)); tear += tone * vec3(.45, 1., 1.05) * max(haze, 0.) * (1. - .5 * fall) * f * day;
      sea = mix(sea, tear, open);

      // CLOUD floats above both and throws its shadow away from the sun.
      float shade = clamp(texture2D(shape, vU + toSun * .3).r * .6 + texture2D(shape, vU + toSun * .6).r * .5 - body * .25, 0., 1.) * day;
      vec3 under = mix(sea, ground, land) * (1. - .66 * shade);
      float e1 = body - texture2D(shape, vU + toSun * .09).r, e2 = body - texture2D(shape, vU + toSun * .3).r, lit = 1. + .2 * e1 / (.25 + abs(e1)) + .18 * e2 / (.4 + abs(e2));
      vec3 white = lin(clamp(mix(vec3(1.), huesOf(2., p), .72) * (.42 + .62 * body) * lit * mix(1., clamp(rz.x, .7, 1.2), .3), 0., 1.)) * (.0015 + .9985 * day * day + .013 * cold) * noon * 1.08;
      vec3 a = mix(under, white, smoothstep(.0, .8, body));

      // CHIPS of land adrift in the dark, still catching the sun
      vec4 near = atlas(normalize(p + w * .007)); float bit = near.y * f * smoothstep(-.001, -.007, near.x), rough = abs(gn(p * 120. + 63.)) * .5 + abs(gn(p * 290. + 17.)) * .32 + abs(gn(p * 610. + 5.)) * .2;
      float chip = smoothstep(.12, .0, made) * open * (1. - land) * (1. - .8 * day) * smoothstep(.0, .05, bit * 1.15 - .07 - rough);
      a = mix(a, mix(vec3(.22, .21, .18), vec3(.62, .64, .6), smoothstep(-.15, .3, gb(p * 160. + 81., 4))) * (.3 + 1.3 * bit) * max(.25, 1. + 1.3 * crag.y / (1. + abs(crag.y))), chip);

      // THE GASH: cracks of light through dark crust, yellow-white where it is hottest.
      hot *= land; if (hot > .003) {
        float l = atlas(u).z; vec3 b = p * 17. + vec3(gb(p * 21., 6), gb(p * 21. + 7., 6), gb(p * 21. + 13., 6)) * .7; float web = 0., k = 1.; for (int i = 0; i < 6; i++) { float v = abs(gn(b)); web += k * (.026 / (v + .013) + smoothstep(.03, .0, v) * .9); k *= .6; b = M3 * b * 1.97 + 2.3; }
        float crust = smoothstep(-.2, .22, gb(p * 60. + 8., 8)), heat = (.16 + .84 * l) * (.42 + .36 * crust) * (.4 + .72 * web);
        float knot = smoothstep(.1, .5, gb(p * 24. + 40., 6) + l * .5 - .22); vec3 g = mix(mix(vec3(.03, .3, .018), vec3(.13, .6, .045), l), vec3(.42, .72, .07), knot * .5) * heat * 1.3 * mix(1., relief, .4) + mix(vec3(.38, .95, .13), vec3(.95, .95, .38), knot) * pow(max(heat - .36, 0.), 1.25) * 1.25;
        a = mix(a, a * .8 + g * .8, hot * smoothstep(.03, .0, shore));
      }
      // and its light on whatever stands beside it
      a += vec3(.022, .21, .008) * (f > 0. ? texture2D(high, onto(q)).b * f : 0.) * (1. - hot) * (.1 + .6 * land * relief + .5 * body + open * (1. - land) * (1.5 * fall * (.3 + crag.x) + sunk * column * (.55 + .8 * strata) * (.4 + crag.x) * 1.5 + .006)) * .55;
      gl_FragColor = vec4(unlin(a / (1. + .12 * a)), 1. - open * (1. - land));   // alpha: 0 over a hole
    }`;

  // ---------- the drawing
  // The planet, read off the picture part by part (one square under another): maps = how far inland, how much cloud, how
  // hot the gash, where the ground is torn open and not under water; the body of the energy over it; colours = the ground's own, the sea's, the cloud's, each carried on beneath whatever hides it.
  async function load() {
    const v = window.V616 && V616.d ? '?v=' + V616.d : '', res = await fetch('data/s/battleworld.json' + v); if (!res.ok) throw new Error('battleworld HTTP ' + res.status);
    const d = await res.json(), open = async src => { const img = new Image(); img.src = src; await img.decode(); return img; };
    const [maps, colours] = await Promise.all([open(d.maps), open(d.colours)]); return { ...d, maps, colours };
  }
  // one square of the maps at n x n, as canvas
  function square(d, k, n) { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n; x.imageSmoothingQuality = 'high'; x.drawImage(d.maps, 0, k * d.n, d.n, d.n, 0, 0, n, n); return c; }
  const bytes = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  function sheet(d) {
    const n = d.n, a = [0, 1, 2, 3].map(k => bytes(square(d, k, n))), out = new Uint8Array(n * n * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = (j * n + i) * 4, o = ((n - 1 - j) * n + i) * 4; out[o] = a[0][s]; out[o + 1] = a[1][s]; out[o + 2] = a[2][s]; out[o + 3] = a[3][s]; }
    const x = new T.DataTexture(out, n, n, T.RGBAFormat); x.minFilter = x.magFilter = T.LinearFilter; x.needsUpdate = true; return x;
  }
  // Which way the cloud runs at each point, read off its map: r, g the direction (as twice its angle), b how
  // sure that is, a the brightness round about.
  function currents(pic) {
    const n = 384, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n;
    // halved step by step, so nothing is skipped on the way down
    let src = pic; for (let w = pic.width / 2; w > n * 1.5; w = w / 2) { const h = document.createElement('canvas'); h.width = h.height = Math.round(w); h.getContext('2d').drawImage(src, 0, 0, h.width, h.width); src = h; }
    x.drawImage(src, 0, 0, n, n); const px = x.getImageData(0, 0, n, n).data, N = n * n, l = new Float32Array(N), t = new Float32Array(N);
    for (let i = 0; i < N; i++) l[i] = px[i * 4] / 255;
    const blur = (a, r, times) => { for (let k = 0; k < times; k++) for (const [s, o] of [[1, n], [n, 1]]) for (let j = 0; j < n; j++) { let sum = 0; const at = i => a[j * o + Math.min(n - 1, Math.max(0, i)) * s]; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < n; i++) { t[i] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); } for (let i = 0; i < n; i++) a[j * o + i * s] = t[i]; } return a; };
    const g = blur(l.slice(), 1, 1), A = new Float32Array(N), B = new Float32Array(N), E = new Float32Array(N);
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i, gx = g[q + 1] - g[q - 1], gy = g[q - n] - g[q + n]; A[q] = gx * gx - gy * gy; B[q] = 2 * gx * gy; E[q] = gx * gx + gy * gy; }
    blur(A, 3, 2); blur(B, 3, 2); blur(E, 3, 2); const mean = blur(l, 4, 2), out = new Uint8Array(N * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * n + i, o = ((n - 1 - j) * n + i) * 4, m = Math.hypot(A[q], B[q]) || 1e-9; out[o] = 127.5 - 127 * A[q] / m; out[o + 1] = 127.5 - 127 * B[q] / m; out[o + 2] = 255 * Math.min(1, m / (E[q] + 1e-6)); out[o + 3] = 255 * mean[q]; }
    const f = new T.DataTexture(out, n, n, T.RGBAFormat); f.minFilter = f.magFilter = T.LinearFilter; f.needsUpdate = true; return f;
  }
  const picture = (src, mips) => { const t = new T.Texture(src); t.minFilter = mips ? T.LinearMipmapLinearFilter : T.LinearFilter; t.generateMipmaps = mips; t.anisotropy = mips ? 8 : 1; t.needsUpdate = true; return t; };

  // How high the ground stands over the ball at each point of the drawing, as a share of its radius. r the height, g the height round about,
  // b how much green light there is round about, a where the picture is lost in the night and the ground is made up: level, and not torn
  // open, but for the rifts the energy hangs in.
  const TALL = .013, RENT = .085;
  async function heights(d, view, small) {
    const n = small ? 512 : 1024, N = n * n, read = k => bytes(square(d, k, n));
    const step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, tmp = new Float32Array(N), px = n / 1024;
    const blur = (src, r) => { r = Math.max(1, Math.round(r * px)); const a = src.slice(), w = 2 * r + 1; for (let k = 0; k < 2; k++) {
        for (let j = 0; j < n; j++) { const o = j * n; let s = a[o] * (r + 1); for (let i = 0; i < r; i++) s += a[o + i]; for (let i = 0; i < n; i++) { s += a[o + Math.min(n - 1, i + r)] - (i > r ? a[o + i - r - 1] : a[o]); tmp[o + i] = s / w; } }
        const s = new Float32Array(n); for (let i = 0; i < n; i++) { s[i] = tmp[i] * (r + 1); for (let j = 0; j < r; j++) s[i] += tmp[j * n + i]; } for (let j = 0; j < n; j++) { const add = Math.min(n - 1, j + r) * n, sub = Math.max(0, j - r - 1) * n, o = j * n; for (let i = 0; i < n; i++) { s[i] += tmp[add + i] - tmp[sub + i]; a[o + i] = s[i] / w; } } } return a; };
    const A = read(0), B = read(1), C = read(2), D = read(3), rent = new Float32Array(N), cloud = new Float32Array(N), land = new Float32Array(N), hot = new Float32Array(N), dusk = new Float32Array(N), E = read(4), v = new T.Vector3(); await SC._h.pause();
    for (let i = 0; i < N; i++) dusk[i] = step(.03, .3, E[i * 4] / 255);
    const lit = blur(dusk, 14); await SC._h.pause();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, on = sight(view, ((i + .5) / n * 2 - 1) * d.e, (1 - (j + .5) / n * 2) * d.e, 0, v); dusk[o] = on ? step(.2, .02, v.dot(SUN)) * (1 - step(.04, .4, lit[o])) * (1 - step(118, 150, A[o * 4])) : 1; }
    await SC._h.pause();
    for (let i = 0; i < N; i++) { const h = step(.1, .5, C[i * 4] / 255), s = step(118, 150, A[i * 4]); hot[i] = h; rent[i] = step(0, 1, (127 - A[i * 4]) / 52) * step(.4, .6, D[i * 4] / 255) * (1 - dusk[i]); land[i] = s; cloud[i] = B[i * 4] / 255 * (1 - rent[i]); }
    // cloud heaps up toward its middle; land is a table with a clear edge; a gash falls away from its rim, the further the deeper
    const c1 = blur(cloud, 2), c2 = blur(cloud, 6), c3 = blur(cloud, 16), l1 = blur(land, 3), l2 = blur(land, 12); await SC._h.pause();
    const r1 = blur(rent, 2), h3 = blur(hot, 30), out = new Float32Array(N); await SC._h.pause();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, r = Math.hypot((i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1) * 1.03;
      const up = c1[o] * (.24 + .3 * c2[o]) + c2[o] * .24 + c3[o] * .2 + l1[o] * (.3 + .2 * l2[o]);
      out[o] = (up * TALL - r1[o] * RENT) * (1 - step(.8, .93, r)); }
    const round = blur(out, 14), half = T.DataUtils.toHalfFloat, data = new Uint16Array(N * 4); await SC._h.pause();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = j * n + i, o = ((n - 1 - j) * n + i) * 4; data[o] = half(out[s]); data[o + 1] = half(round[s]); data[o + 2] = half(h3[s]); data[o + 3] = half(dusk[s]); }
    const tex = new T.DataTexture(data, n, n, T.RGBAFormat, T.HalfFloatType); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
    return { tex, at(x, y, e) { const u = (x / (2 * e) + .5) * n - .5, v = (.5 - y / (2 * e)) * n - .5, i = Math.min(n - 2, Math.max(0, Math.floor(u))), j = Math.min(n - 2, Math.max(0, Math.floor(v))), a = u - i, b = v - j, o = j * n + i; return (out[o] * (1 - a) + out[o + 1] * a) * (1 - b) + (out[o + n] * (1 - a) + out[o + n + 1] * a) * b; } };
  }
  // The point at height h on the line of sight through (x, y) of the picture plane, or null past the limb.
  function sight(view, x, y, h, out) {
    const m = view.frame, f = view.far; out.copy(view.look).addScaledVector(view.ex, m.x + x * m.z).addScaledVector(view.ey, m.y + y * m.w).normalize(); const b = f * out.dot(view.eye), s = b * b - f * f + (1 + h) ** 2;
    return s < 0 ? null : out.multiplyScalar(-b - Math.sqrt(s)).addScaledVector(view.eye, f);
  }
  // The raised side as a fine sheet, and a plain ball for the rest. They overlap a little near the limb, where both are level.
  function ground(view, high, e, small) {
    const n = small ? 240 : 420, P = [], B = [], I = [], id = new Int32Array((n + 1) ** 2).fill(-1), v = new T.Vector3();
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i / n * 2 - 1, y = j / n * 2 - 1; if (Math.hypot(x, y) > .975 || !sight(view, x, y, 0, v)) continue; id[j * (n + 1) + i] = P.length / 3; B.push(v.x, v.y, v.z); sight(view, x, y, high.at(x, y, e), v); P.push(v.x * R, v.y * R, v.z * R); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = id[j * (n + 1) + i], b = id[j * (n + 1) + i + 1], c = id[(j + 1) * (n + 1) + i], d = id[(j + 1) * (n + 1) + i + 1]; if (a < 0 || b < 0 || c < 0 || d < 0) continue; I.push(a, b, d, a, d, c); }
    const ball = new T.SphereGeometry(1, small ? 128 : 224, small ? 80 : 144), p = ball.attributes.position, o = P.length / 3, under = [], f = view.far;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = v.dot(view.eye); under.push(k > 1 / f && Math.sqrt(f * f - 1) / (f - k) * Math.sqrt(Math.max(0, 1 - k * k)) < .955); B.push(v.x, v.y, v.z); P.push(v.x * R, v.y * R, v.z * R); }
    const x = ball.index.array; for (let i = 0; i < x.length; i += 3) if (!(under[x[i]] && under[x[i + 1]] && under[x[i + 2]])) I.push(x[i] + o, x[i + 1] + o, x[i + 2] + o);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('base', new T.Float32BufferAttribute(B, 3)); g.setIndex(I); return g;
  }

  // Waits until the graphics card has caught up, so that the pieces do not pile up into one long stall.
  async function done(g) {
    const f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush();
    for (let i = 0; i < 200; i++) { await SC._h.pause(); if (!f || g.isContextLost() || g.getSyncParameter(f, g.SYNC_STATUS) === g.SIGNALED) break; await new Promise(r => setTimeout(r, 1)); }
    g.deleteSync(f);
  }
  // Paints each half of the globe in two passes, a tile at a time so the page stays alive, and hands back the two pictures.
  // The opening view shows only the near half, so the scene is up once that is done, with a small picture of the far half to
  // stand in until the full one is ready.
  const SPAN = [1.32, 1.68];   // how much of the globe each half takes in: they overlap by some degrees
  async function surface(S, d, view, small, high, ready) {
    const gl = NYC.renderer, max = gl.capabilities.maxTextureSize, tile = 1024, sizes = small ? [2048, 1536, 512] : [Math.min(4096, max), 3072, 768];
    const outs = sizes.map(n => { const o = new T.WebGLRenderTarget(n, n, { depthBuffer: false, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); o.texture.anisotropy = 8; return o; });
    const uniforms = { sun: { value: SUN }, lattice: { value: LATTICE }, grads: { value: GRADS }, maps: { value: sheet(d) }, colours: { value: picture(d.colours, false) }, flow: { value: currents(square(d, 1, d.n)) }, high: { value: high.tex }, shape: { value: null },
      eye: { value: view.eye }, ex: { value: view.ex }, ey: { value: view.ey }, look: { value: view.look }, frame: { value: view.frame }, far: { value: view.far }, texel: { value: 1 / d.n }, reach: { value: d.e }, ax: { value: view.ax }, ay: { value: view.ay }, side: { value: 1 }, wide: { value: 1 } };
    const scene = new T.Scene(), cam = new T.Camera(), quad = new T.Mesh(new T.PlaneGeometry(2, 2), null), mats = [SHAPE, LIGHT].map(fragmentShader => new T.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, depthTest: false, depthWrite: false, toneMapped: false })); quad.frustumCulled = false; scene.add(quad);
    let gone = false;
    const run = async (h, pause) => {
      const n = sizes[h], out = outs[h], shape = new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); uniforms.side.value = h ? -1 : 1; uniforms.wide.value = SPAN[Math.min(h, 1)];
      for (const [m, to] of [[mats[0], shape], [mats[1], out]]) {
        quad.material = m; uniforms.shape.value = to === out ? shape.texture : null; to.scissorTest = true;
        for (let y = 0; y < n; y += tile / 2) for (let x = 0; x < n; x += tile) {
          if (gone) { shape.dispose(); return; }
          const was = gl.getRenderTarget(), clear = gl.autoClear; to.scissor.set(x, y, tile, tile / 2); gl.autoClear = false; to.texture.generateMipmaps = to === out && y + tile / 2 >= n && x + tile >= n;
          gl.setRenderTarget(to); gl.render(scene, cam); gl.setRenderTarget(was); gl.autoClear = clear; if (pause) await done(gl.getContext());
        }
      }
      uniforms.shape.value = null; shape.dispose();
    };
    await run(0, true); await run(2, true);
    let job = run(1, true).then(() => { if (gone) return; ready(outs[1].texture); outs[2].dispose(); NYC.redraw(3); }); const tidy = () => { mats.forEach(m => m.dispose()); quad.geometry.dispose(); for (const k of ['maps', 'colours', 'flow', 'high']) uniforms[k].value.dispose(); }; job.then(tidy);
    // a phone may drop the graphics memory of a page left in the background: the pictures are painted again when it is back
    const again = () => { job = job.then(async () => { await run(0, false); await run(1, false); NYC.redraw(3); }); }; gl.domElement.addEventListener('webglcontextrestored', again);
    const off = S.dispose; S.dispose = function () { gone = true; gl.domElement.removeEventListener('webglcontextrestored', again); outs.forEach(o => o.dispose()); return off ? off.apply(this, arguments) : undefined; };
    return [outs[0].texture, outs[2].texture];
  }

  async function world(S, d, view, small) {
    view.ax = new T.Vector3(0, 1, 0).cross(view.eye).normalize(); view.ay = view.eye.clone().cross(view.ax);
    const high = view.high = await heights(d, view, small), full = { value: null }, [near, back] = await surface(S, d, view, small, high, x => { full.value = x; }); full.value = full.value || back;
    const m = new T.Mesh(ground(view, high, d.e, small), new T.ShaderMaterial({ uniforms: { sun: { value: SUN }, near: { value: near }, back: full, eye: { value: view.eye }, ax: { value: view.ax }, ay: { value: view.ay }, span: { value: new T.Vector2(...SPAN) } }, vertexShader: WORLD_V, fragmentShader: WORLD_F, toneMapped: false }));
    S.skin = m.material.uniforms;   // the painted ground, for the pieces that make it up on the way here (core/incursion.js)
    m.name = 'The world'; m.frustumCulled = false; m.userData.keep = true; S.add(m);
  }

  function air(S) {
    const m = new T.Mesh(new T.SphereGeometry(R * 1.16, 96, 64), new T.ShaderMaterial({
      uniforms: { sun: { value: SUN }, wake: S.wake }, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      // brightness from how high over the ground each line of sight passes
      fragmentShader: `uniform vec3 sun; uniform float wake; varying vec3 vP; void main(){ vec3 d = normalize(vP - cameraPosition), c = cameraPosition - d * dot(cameraPosition, d); float b = length(c), alt = max(b - ${R}., 0.), s = dot(c / b, sun);
        float k = smoothstep(-.45, .75, s); vec3 near = vec3(.34, .78, 1.) * exp(-alt / 9.) * k * k, wide = vec3(.008, .05, .13) * exp(-alt / 42.) * k;
        gl_FragColor = vec4(wake * (near + wide) * smoothstep(${(R * 1.155).toFixed(1)}, ${(R * 1.08).toFixed(1)}, b), 1.); }`,
    })); m.name = 'Air'; m.userData.keep = true; m.userData.nycFx = 1; m.material.userData.nycFx = 1; S.add(m);
  }

  function stars(S, small) {
    const n = small ? 1600 : 4200, rnd = K.rng(1984), P = [], A = [], v = new T.Vector3();
    for (let i = 0; i < n; i++) { v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); if (v.length() > 1 || v.length() < .1) { i--; continue; } v.normalize(); if (i % 3 === 0) { v.y = v.y * .22 + v.x * .35; v.normalize(); } P.push(v.x * 30000, v.y * 30000, v.z * 30000); A.push(.12 + .9 * rnd() ** 7, rnd()); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('a', new T.Float32BufferAttribute(A, 2));
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: { wake: S.wake }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'attribute vec2 a; varying vec2 vA; void main(){ vA = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = 1.6 + 2.6 * a.x; }',
      fragmentShader: 'uniform float wake; varying vec2 vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(wake * mix(vec3(1., .84, .66), vec3(.72, .84, 1.), vA.y) * vA.x * smoothstep(1., .2, d) * .9, 1.); }' }));
    m.material.userData.nycFx = 1; m.name = 'Stars'; m.frustumCulled = false; S.add(m);
  }

  // The energy: each strand a thin bright ribbon, broken finer than it was drawn, with soft patches of glow laid along it.
  // The bolts lie on the ground and pass level over the holes. The ties hang in the gash, from knot to knot and from knot to
  // rock, each at a depth of its own (z, a share of the radius), and end in the ground on either side.
  function bolts(S, d, view) {
    const rnd = K.rng(3131), kind = [], rib = { p: [], a: [], i: [] }, glow = { p: [], a: [], i: [] }, side = new T.Vector3(), way = new T.Vector3();
    // from the picture plane back onto the ball, and from the ball onto the raised ground
    const land = (x, y) => { const v = new T.Vector3(); for (let k = 1; ; k -= .004) if (Math.hypot(x, y) * k < .998 && sight(view, x * k, y * k, 0, v)) return v.normalize(); };
    const over = (p, z0 = 0) => { const a = p.clone().addScaledVector(view.eye, -view.far), z = a.dot(view.look), m = view.frame, x = (a.dot(view.ex) / z - m.x) / m.z, y = (a.dot(view.ey) / z - m.y) / m.w; return Math.hypot(x, y) < .97 ? sight(view, x, y, Math.max(z0, view.high.at(x, y, d.e)), a).multiplyScalar(R) : a.copy(p).multiplyScalar(R); };
    const patch = (p, r, k, z) => { const t = new T.Vector3(p.y, p.z, p.x).cross(p).normalize(), b = new T.Vector3().crossVectors(p, t), n = glow.p.length / 3, g = over(p, z); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { glow.p.push(g.x + (t.x * x + b.x * y) * r, g.y + (t.y * x + b.y * y) * r, g.z + (t.z * x + b.z * y) * r); glow.a.push(x, y, k); } glow.i.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    const split = (a, b, n) => { if (!n) return [a]; const m = a.p.clone().add(b.p).multiplyScalar(.5), l = a.p.distanceTo(b.p); side.crossVectors(m, way.copy(b.p).sub(a.p)).normalize(); m.addScaledVector(side, (rnd() - .5) * Math.min(.007, l * .34)).normalize(); const c = { p: m, k: (a.k + b.k) / 2 * (.9 + rnd() * .2) }; return [...split(a, c, n - 1), ...split(c, b, n - 1)]; };
    for (const { z, p: line, tie } of [...d.bolts.map(p => ({ z: 0, p })), ...d.ties.map(t => ({ ...t, tie: 1 }))]) {
      const q = line.map(([x, y, k]) => ({ p: land(x / 1000, y / 1000), k: Math.pow(k / 255, 1.25) * (tie ? .82 : 1) })), P = []; for (let i = 0; i + 1 < q.length; i++) P.push(...split(q[i], q[i + 1], (l => tie ? (l > .024 ? 2 : 1) : l > .03 ? 3 : 2)(q[i].p.distanceTo(q[i + 1].p)))); P.push(q[q.length - 1]);
      P.forEach(({ p, k }, i) => {
        const a = P[Math.max(0, i - 1)].p, b = P[Math.min(P.length - 1, i + 1)].p, v = rib.p.length / 3, end = Math.min(1, .35 + Math.min(i, P.length - 1 - i) * .16), w = (tie ? 2.4 + 6.5 * k * k : 3.4 + 8.5 * k * k) * end * (.8 + .4 * rnd()); side.crossVectors(p, way.copy(b).sub(a)).normalize(); const g = over(p, z);
        for (const s of [-1, 1]) { rib.p.push(g.x + side.x * w * s, g.y + side.y * w * s, g.z + side.z * w * s); rib.a.push(s, 0, k * end); kind.push(tie ? 2 : 1); }
        if (i + 1 < P.length) rib.i.push(v, v + 1, v + 3, v, v + 3, v + 2);
        if (i % (tie ? 5 : 3) === 0) { const m = tie ? .5 : 1; patch(p, 18 + 46 * k, k * k * .1 * m, z); patch(p, 40 + 105 * k, k * k * .035 * m, z); }
        // the knots, where strands meet, burn hottest
        if (tie && i === 0) patch(p, 16 + 34 * k, k * k * .3, z);
      });
    }
    // one mesh for both: a = across, along (glow only), strength, and which of the two it is
    const n = glow.p.length / 3, a = [], g = new T.BufferGeometry(); for (const [l, k] of [[glow.a, 0], [rib.a, 1]]) for (let i = 0; i < l.length; i += 3) a.push(l[i], l[i + 1], l[i + 2], k && kind[i / 3]);
    g.setAttribute('position', new T.Float32BufferAttribute(glow.p.concat(rib.p), 3)); g.setAttribute('a', new T.Float32BufferAttribute(a, 4)); g.setIndex(glow.i.concat(rib.i.map(i => i + n)));
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { wake: S.wake, eye: { value: view.eye } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false,
      // tested against the ground as if a little nearer, so a rise beside it does not cut into its glow
      vertexShader: SETTLE + 'attribute vec4 a; uniform float wake; uniform vec3 eye; varying vec4 vA; varying float vOn; void main(){ vA = a; float far = distance(position, eye * 1000.) / 1000.; vOn = smoothstep(far - .02, far + .25, wake * 1.75); vec4 v = modelViewMatrix * vec4(a.w > .5 ? settle(position) : position, 1.); gl_Position = projectionMatrix * v; v.xyz *= 1. - mix(60., 9., min(a.w, 1.)) / length(v.xyz); v = projectionMatrix * v; gl_Position.z = v.z / v.w * gl_Position.w; }',
      fragmentShader: `varying vec4 vA; varying float vOn; void main(){ float d = length(vA.xy), g = max(0., 1. - d), c = vA.w > 1.5 ? smoothstep(.34, .04, d) : smoothstep(.75, .1, d); g = g * g * (.35 + .65 * g);
        vec3 glow = vec3(.13, .55, .06) * g * vA.z, bolt = vec3(.74, .92, .58) * c * (.2 + .95 * vA.z) + vec3(.04, .26, .02) * max(0., 1. - d) * vA.z; gl_FragColor = vec4(vOn * mix(glow, bolt, step(.5, vA.w)), 1.); }` }));
    m.name = 'Bolts'; m.frustumCulled = false; m.userData.keep = true; m.userData.nycFx = 1; m.material.userData.nycFx = 1; S.add(m);
  }

  // The body of the energy: see-through curtains hung over the gash one under another, drawn out from rock to rock, with the
  // dark showing between their folds.
  function curtains(S, d, view) {
    const n = 72, P = [], Q = [], I = [], v = new T.Vector3(), m = bytes(square(d, 4, n)), on = (i, j) => m[(Math.min(n - 1, Math.max(0, n - 1 - j)) * n + Math.min(n - 1, Math.max(0, i))) * 4] > 2;
    [-.05, -.026, -.004].forEach((z, k) => {
      const id = new Map(), at = (i, j) => { const o = j * (n + 1) + i; if (id.has(o)) return id.get(o); const x = (i / n * 2 - 1) * d.e, y = (j / n * 2 - 1) * d.e; if (Math.hypot(x, y) > .97 || !sight(view, x, y, z, v)) return -1; id.set(o, P.length / 3); P.push(v.x * R, v.y * R, v.z * R); Q.push(x, y, k); return id.get(o); };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (!on(i, j) && !on(i - 1, j) && !on(i + 1, j) && !on(i, j - 1) && !on(i, j + 1)) continue; const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), e = at(i + 1, j + 1); if (Math.min(a, b, c, e) < 0) continue; I.push(a, b, e, a, e, c); }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('q', new T.Float32BufferAttribute(Q, 3)); g.setIndex(I);
    const o = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false, uniforms: { wake: S.wake, lattice: { value: LATTICE }, veil: { value: picture(square(d, 4, 512), false) }, reach: { value: d.e } },
      vertexShader: SETTLE + 'attribute vec3 q; varying vec3 vQ; void main(){ vQ = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(settle(position), 1.); }',
      fragmentShader: `precision highp float; varying vec3 vQ; uniform sampler2D veil; uniform float reach, wake; ${NOISE}
        void main(){
          vec2 q = vQ.xy; float k = vQ.z, z = k * 5.3 + 2.; vec2 w = vec2(fb(vec3(q * 6., z), 4), fb(vec3(q * 6. + 9., z), 4)) - .5;
          float v = texture2D(veil, (q + w * .07) / (2. * reach) + .5).r; if (v < .012) discard;
          vec2 s = vec2(dot(q, vec2(.667, -.745)), dot(q, vec2(.745, .667)));   // along the gash, and across it
          vec3 a = vec3(s.x * 15. + w.x * 7., s.y * 4.2 + w.y * 5., z);
          float fold = fb(a + 4., 6), fine = fb(a * vec3(3.4, 1.7, 1.) + 21., 5), body = smoothstep(.47, .72, fold * .72 + fine * .28 + v * .07);
          // threads of light in the folds, sharp on one side and fading off the other
          float r1 = abs(vn(a * vec3(1.1, .9, 1.) + w.xyx * 2.) - .5), r2 = abs(vn(a * vec3(2.6, 1.7, 1.) + w.yxy * 4. + 7.) - .5);
          float l = (.0055 / (r1 + .011) + .0035 / (r2 + .012)) * smoothstep(.1, .75, v) * (.25 + body);
          vec3 c = vec3(.012, .15, .022) * v * (.12 + 1.5 * body * (.4 + fine)) + mix(vec3(.05, .42, .05), vec3(.62, .9, .3), smoothstep(.25, .75, v * (.4 + l))) * l * .62;
          gl_FragColor = vec4(wake * c * (k > 1.5 ? 1.45 : k > .5 ? .85 : .6), 1.);
        }` }));
    o.name = 'Curtains'; o.frustumCulled = false; o.userData.keep = true; o.userData.nycFx = 1; o.material.userData.nycFx = 1; S.add(o);
  }

  async function build(S, D) {
    S.wake = { value: 1 };   // how far the air, the stars and the energy are lit: they come up last on the way here
    S.year = 2027; S.key = 'battleworld'; S.anchors = S.anchors || {};
    const small = innerWidth < 760, tall = innerWidth < innerHeight * .8, black = new T.Color(.0009, .0012, .0022);
    K.sky(S, { top: black, mid: black, bot: black, fog: black, near: 60000, far: 90000 });
    S.exposure = 1; S.near = 20; S.far = 64000; S.lookOwn = true; S.skyOwn = true; S.lookAs = 'incursionOwn'; S.crisp = 1;
    // drawn as for the screen, with only the brightest of the energy able to bloom
    S._look = { name: 'incursionOwn', screen: 1, soft: 0, blob: 0, glow: 0, env: 1, air: 0, ao: 0, bloom: [.18, .9], grade: { sat: 1, con: 1, gain: [1, 1, 1], lift: [0, 0, 0] }, vig: 0 };
    S.cam = tall ? { p: [1080, 487, 6197], t: [0, -70, 0], fov: 36 } : { p: [732, 330, 4200], t: [-320, -30, 82], fov: 36 };
    // the drawing is thrown from the opening camera
    const eye = new T.Vector3(...S.cam.p), view = { far: eye.length() / R, eye: eye.clone().normalize(), look: new T.Vector3(...S.cam.t).sub(eye).normalize() }; view.ex = view.look.clone().cross(new T.Vector3(0, 1, 0)).normalize(); view.ey = view.ex.clone().cross(view.look);
    { // where the globe's outline falls on that camera's picture plane: middle and half size, across and up
      const a = new T.Vector3(0, 1, 0).cross(view.eye).normalize(), b = view.eye.clone().cross(a), s = Math.sqrt(1 - 1 / view.far ** 2), v = new T.Vector3(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (let i = 0; i < 720; i++) { const f = i / 360 * PI; v.copy(view.eye).multiplyScalar(1 / view.far - view.far).addScaledVector(a, Math.cos(f) * s).addScaledVector(b, Math.sin(f) * s); const z = v.dot(view.look), x = v.dot(view.ex) / z, y = v.dot(view.ey) / z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      view.frame = new T.Vector4((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2);
    }
    await SC._h.pause();
    const d = await load();
    await world(S, d, view, small); air(S); stars(S, small); curtains(S, d, view); bolts(S, d, view);

    S.still = 1; S.camPlanned = true; S.swing = 0; S.spin = .2;
    S.maxPolar = PI * .9; S.camFloor = -1e5; S.orbit = { az: [-.7, .7], dist: [.45, 1.6], polar: [.75, 2.3] };
    // the front page's window is a wide strip: the same view, drawn in on the gash
    const mid = view.ex.clone().multiplyScalar(-20).addScaledVector(view.ey, 40);
    // and turning slowly past it while it is on show (engine.js makeReel)
    const up = new T.Vector3(0, 1, 0);
    S.cover = (cam, target, k) => {
      const wide = cam.aspect > 2.2, a = -.42 * Math.sin(k);
      cam.fov = wide ? 15 : 30; if (wide) target.copy(mid).applyAxisAngle(up, a); else target.set(0, 0, 0);
      cam.position.copy(eye).applyAxisAngle(up, a); cam.lookAt(target);
    };
  }

  SC.battleworld = { at: [40.7095, -74.0112], r: 600, sky: 0, build, noClear: true, bare: true, away: true, beyond: true };
})();
