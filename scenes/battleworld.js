// 616 — Battleworld: a fan-made epilogue, modelled on a fan edit of the planet.
// One world from space, lit from the upper left, wedged together from pieces of other worlds. A gash full of green
// energy is torn across it and runs on over the night side as branching light. Nothing on it is labelled.
//
// The side that faces the opening camera is a drawing (data/s/battleworld.json): brightness as nested contour lines,
// colour as a small soft picture, and the bolts as lines. It is thrown onto the sphere from that camera, so the opening
// shot matches the drawing exactly. The ground there is really raised and sunk (heights()): clouds and land stand up, the
// gash is cut in. Every point is moved only along its line of sight from that camera, so the drawing stays put in the
// opening shot and the depth shows as the view turns. The rest of the sphere, which shows only when the view is turned, is worked out
// per pixel: jagged pieces, each with its own ground and weather.
(() => {
  const T = THREE, R = 1000, PI = Math.PI;
  const SUN = new T.Vector3(-.80, .52, .30).normalize();

  // ---------- the pieces: a centre on the sphere and a kind each. Kinds: 0 temperate, 1 desert, 2 ice, 3 red rock, 4 jungle, 5 sea, 6 ash
  const CELLS = (() => { const rnd = K.rng(4242), out = [], v = new T.Vector3(), kinds = [5, 1, 4, 3, 0, 2, 5, 6, 0, 1, 5, 4, 3, 2, 0, 6, 5, 1, 3]; let gap = .42;
    while (out.length < 72) { v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); const l = v.length(); if (l > 1 || l < .1) continue; v.divideScalar(l); if (out.some(c => Math.hypot(c.x - v.x, c.y - v.y, c.z - v.z) < gap)) { gap *= .9985; continue; } out.push(new T.Vector4(v.x, v.y, v.z, kinds[out.length % kinds.length])); }
    return out; })();

  // Noise for the shaders comes from a small 3D texture: worked out in the shader itself it took some drivers half a
  // minute to compile.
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
    uniform sampler2D painted; uniform vec3 eye, ex, ey, look; uniform vec4 frame; uniform float far, reach;   // the drawn side, and the camera it is thrown from
    ${NOISE}
    #define NC 72
    uniform vec4 cell[NC];
    // Which piece this is (id, kind), how far its nearest seam is, which way the seam lies, and how near a third piece is.
    int id; float kind, edge, knot; vec3 toward;
    void piece(vec3 p){
      vec3 q = p + (vec3(fb(p * 2.6, 3), fb(p * 2.6 + 9., 3), fb(p * 2.6 + 19., 3)) - .5) * .42 + (vec3(rg(p * 6.5, 4), rg(p * 6.5 + 7., 4), rg(p * 6.5 + 15., 4)) - .4) * .26 + (vec3(vn(p * 60.), vn(p * 60. + 5.), vn(p * 60. + 11.)) - .5) * .016;
      float d1 = 9., d2 = 9., d3 = 9.; int a = 0, b = 0;
      for (int i = 0; i < NC; i++) { float d = distance(q, cell[i].xyz); if (d < d1) { d3 = d2; d2 = d1; b = a; d1 = d; a = i; } else if (d < d2) { d3 = d2; d2 = d; b = i; } else if (d < d3) d3 = d; }
      id = a; kind = cell[a].w; edge = (d2 - d1) * .5; knot = d3 - d1; vec3 t = cell[b].xyz - cell[a].xyz; toward = normalize(t - p * dot(t, p));
    }
    // Each piece keeps its own geography: the same noise, read from somewhere else and turned another way.
    vec3 own(vec3 p){ float a = float(id) * 2.4, c = cos(a), s = sin(a); p.xz = mat2(c, -s, s, c) * p.xz; p.xy = mat2(s, c, -c, s) * p.xy; return p + float(id) * 3.7; }
    float landAt(vec3 p){ p = own(p); vec3 q = p + (vec3(fb(p * 2.6 + 5., 3), fb(p * 2.6 + 17., 3), fb(p * 2.6 + 31., 3)) - .5) * .6; float sea = kind > 4.5 && kind < 5.5 ? -.3 : kind < .5 ? -.06 : .05; return (fb(q * 2.6 + 6.9, 6) - .5) * 2.2 + (fb(p * 34., 6) - .5) * .34 + sea; }
    float relief(vec3 p, float land){ return max(min(land, .5), 0.) * .5 + smoothstep(.02, .3, land) * rg(own(p) * 8. + 4., 6) * .5; }
    // Where cloud gathers, x, about -4..4: banks breaking up into ever smaller ones. y, how much more there is toward the sun.
    vec2 weather(vec3 p, vec3 sd){
      // bent only gently: bent so far that it folds over itself, it would look like marble
      vec3 w = vec3(fb(p * 11., 2), fb(p * 11. + 9., 2), fb(p * 11. + 21., 2)) - .5, a = p * 40. + w * 2.2; w = vec3(vn(a * 2.7), vn(a * 2.7 + 5.), vn(a * 2.7 + 13.)) - .5; a += w * .16;
      float big = fb(a, 4); return vec2(big + (fb(a * 15. + 3., 4) - .5) * .085 - .5, fb(a + sd * .16, 4) - big) * 11.;
    }
    // Cloud on the far side: great banks and long fronts, broken up by the weather. x how thick, y as above.
    vec2 cloudAt(vec3 p, vec3 sd){
      vec3 w = vec3(fb(p * 2.2 + 9., 3), fb(p * 2.2 + 23., 3), fb(p * 2.2 + 41., 3)) - .5, s = p + w * .3;
      float bank = smoothstep(.36, .66, fb(s * 3.4 + 60., 6)), front = smoothstep(.45, .68, fb(s * vec3(4., 15., 6.) + 12., 6)), c = clamp(bank * .62 + front * .55 - .08, 0., 1.);
      vec2 k = weather(p, sd); return vec2(clamp(c + (c - 1. / (1. + exp(-k.x))) * 1.1 * smoothstep(0., .3, c), 0., 1.) * smoothstep(.015, .12, c), k.y);
    }
    vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }

    // the far side
    vec3 beyond(vec3 p, vec3 V){
      vec3 N = p; float rough0 = fb(p * 40., 3);
      piece(p); float land = landAt(p), e = .0022, r0 = relief(p, land);
      vec3 t1 = normalize(cross(p, vec3(.3, 1., .2))), t2 = cross(p, t1), p1 = normalize(p + t1 * e), p2 = normalize(p + t2 * e);
      float r1 = relief(p1, landAt(p1)), r2 = relief(p2, landAt(p2)), wet = 1. - smoothstep(-.004, .006, land);
      N = normalize(N - (t1 * (r1 - r0) + t2 * (r2 - r0)) / e * .055 * (1. - wet));
      // the pieces stand at odds: every edge is broken off and tips into the seam
      float lipD = smoothstep(.026, .003, edge), seam = smoothstep(.006, .001, edge);
      N = normalize(N + toward * lipD * (.55 + .5 * rough0));

      // ground
      float lat = abs(p.y), dry = fb(p * 3.1 + 70., 5), rough = fb(p * 26., 5), high = r0;
      vec3 lo, hi; float snow = .46;
      if (kind < .5) { lo = mix(vec3(.07, .115, .035), vec3(.33, .26, .14), smoothstep(.42, .62, dry)); hi = vec3(.24, .2, .16); }
      else if (kind < 1.5) { lo = mix(vec3(.27, .13, .05), vec3(.5, .33, .15), dry); hi = vec3(.38, .23, .12); snow = 2.; }
      else if (kind < 2.5) { lo = mix(vec3(.16, .25, .32), vec3(.5, .58, .64), dry); hi = vec3(.3, .36, .44); snow = .36; }
      else if (kind < 3.5) { lo = mix(vec3(.34, .1, .055), vec3(.5, .2, .11), dry); hi = vec3(.2, .06, .05); snow = 2.; }
      else if (kind < 4.5) { lo = mix(vec3(.02, .07, .018), vec3(.07, .15, .03), dry); hi = vec3(.09, .12, .05); snow = .62; }
      else if (kind < 5.5) { lo = mix(vec3(.1, .14, .05), vec3(.45, .38, .22), dry); hi = vec3(.22, .2, .15); }
      else { lo = mix(vec3(.04, .038, .045), vec3(.13, .115, .125), dry); hi = vec3(.2, .17, .18); snow = 2.; }
      vec3 col = mix(lo, hi, smoothstep(.16, .38, high)); col *= .5 + .95 * rough;
      float vein = fb(own(p) * vec3(5., 15., 8.) + 80., 6) + (rough - .5) * .3, tint = fb(p * 6. + 33., 5) + (rough - .5) * .35;          // minerals and scrub, in streaks
      col = mix(col, vec3(.44, .15, .07), smoothstep(.54, .66, vein) * .6); col = mix(col, vec3(.1, .17, .04), smoothstep(.5, .38, vein) * smoothstep(.42, .56, tint) * .7); col = mix(col, vec3(.55, .4, .12), smoothstep(.58, .7, tint) * .45);
      col = mix(col, vec3(.86, .89, .93), smoothstep(snow, snow + .1, high + (rough - .5) * .16));
      col = mix(col, col.grb * vec3(.8, 1., .8), smoothstep(.5, .66, fb(p * 4.3 + 120., 6) + (rough - .5) * .3) * .5); col = mix(col, vec3(.36, .22, .24) * (.5 + rough), smoothstep(.55, .7, fb(p * 5.1 + 140., 6) + (rough - .5) * .3) * .5);
      vec3 sea = mix(vec3(.001, .005, .013), vec3(.012, .085, .11), smoothstep(-.05, 0., land));
      col = mix(col, sea, wet);
      col = mix(col, vec3(.05, .042, .04) * (.5 + rough), lipD * .75); wet *= 1. - lipD; col *= 1. - seam * .6;
      float up = dot(p, sun), dayN = smoothstep(-.1, .16, up), lit = max(dot(N, sun), 0.) * smoothstep(.0, .3, up);
      vec3 sd = normalize(sun - p * up); vec2 cv = cloudAt(p, sd); float cl = cv.x, sh = cloudAt(normalize(p + sd * .011), sd).x;
      vec3 sunC = mix(vec3(1.35, .85, .6), vec3(2.25, 2.2, 2.12), smoothstep(0., .5, up));
      vec3 c = col * (sunC * lit * (1. - sh * .62) + vec3(.02, .03, .05) * dayN + vec3(.0012, .002, .0015));
      vec3 cloud = vec3(.92, .94, .97) * (sunC * (max(up, 0.) * .85 + .08 * dayN) * mix(.42, .8, smoothstep(.35, 1.1, cl + cv.y * .25)) + vec3(.0015, .002, .002)) * (1. - .42 * cv.y / (1. + abs(cv.y)));
      c = mix(c, cloud * (.5 + .55 * cl), cl * .95);
      return c / (1. + c * .35);
    }
    // the drawing at one point of the picture plane, -1..1 across the globe
    vec2 onto(vec2 q){ return q / (2. * reach) + .5; }
    vec2 plane(vec3 a){ vec3 ray = a - eye * far; return (vec2(dot(ray, ex), dot(ray, ey)) / dot(ray, look) - frame.xy) / frame.zw; }
    void main(){
      vec3 p = normalize(vB), V = normalize(cameraPosition - vP);
      // where this point falls on the picture plane; past the limb there is no drawing
      float k = sqrt(far * far - 1.) / (far - dot(p, eye)); float r = k * length(p - eye * dot(p, eye));
      vec2 q = plane(p);
      float turned = smoothstep(.02, .3, distance(normalize(cameraPosition), eye));
      float front = (1. - smoothstep(mix(.997, .8, turned), mix(1.004, .95, turned), r + (fb(p * 9., 4) - .5) * .16 * turned)) * step(1. / far - .02, dot(p, eye));
      vec3 c = vec3(0.);
      if (front < .999) c = beyond(p, V);
      if (front > .001) {
        vec3 a = lin(texture2D(painted, onto(q)).rgb);
        c = mix(c, a, front);
      }
      // air, thickening toward the limb; the drawing already has its own from where it was drawn
      float rim = pow(1. - max(dot(p, V), 0.), 3.); vec3 airC = vec3(.42, .8, 1.) * smoothstep(-.05, .6, dot(p, sun)) * 1.1;
      c = mix(c, airC, rim * .8 * smoothstep(-.2, .15, dot(p, sun)) * mix(1., turned, front));
      gl_FragColor = vec4(c, 1.);
      #include <encodings_fragment>
    }`;

  // ---------- the drawn side, painted once when the scene is built
  // The drawing is small and soft. It says what is where, in what colour, and which way the cloud runs; all the fine
  // detail is made here, at several times its size, and kept as a picture. Two passes: SHAPE works out cloud and hills,
  // LIGHT colours and lights them.
  const GRADS = (() => { const n = 32, d = new Uint8Array(n * n * n * 4), rnd = K.rng(515); for (let i = 0; i < d.length; i += 4) { const z = rnd() * 2 - 1, a = rnd() * PI * 2, s = Math.sqrt(1 - z * z); d[i] = 127.5 + 127 * s * Math.cos(a); d[i + 1] = 127.5 + 127 * s * Math.sin(a); d[i + 2] = 127.5 + 127 * z; d[i + 3] = rnd() * 256; } const t = new T.Data3DTexture(d, n, n, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.NearestFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.needsUpdate = true; return t; })();
  const PAINT = `
    precision highp float; precision highp sampler3D; varying vec2 vU; uniform vec3 sun, eye, ex, ey, look; uniform vec4 frame; uniform float far, texel, reach;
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
    // the point of the ball seen at q
    vec3 ball(vec2 q){ vec3 d = normalize(look + ex * (frame.x + q.x * frame.z) + ey * (frame.y + q.y * frame.w)); float b = far * dot(d, eye); return normalize(eye * far + d * (-b - sqrt(max(0., b * b - far * far + 1.)))); }
    // the maps, smoothly between their points: x how far inland (radii), y cloud, z the gash's heat
    vec3 chart(vec2 u){
      vec2 s = u / texel - .5, f = fract(s), i = floor(s); vec2 a = (1. - f) * (1. - f) * (1. - f) / 6., b = (4. - 6. * f * f + 3. * f * f * f) / 6., d = f * f * f / 6., c = 1. - a - b - d, g0 = a + b, g1 = c + d; vec2 h0 = (i - .5 + b / g0) * texel, h1 = (i + 1.5 + d / g1) * texel;
      vec3 m = (texture2D(maps, h0).rgb * g0.x + texture2D(maps, vec2(h1.x, h0.y)).rgb * g1.x) * g0.y + (texture2D(maps, vec2(h0.x, h1.y)).rgb * g0.x + texture2D(maps, h1).rgb * g1.x) * g1.y; return vec3((m.r - .50196) * .24094, m.gb);
    }
    vec3 colourOf(float k, vec2 u){ return texture2D(colours, vec2(u.x, (clamp(u.y, .004, .996) + 2. - k) / 3.)).rgb; }
    vec2 way(vec2 q){ vec2 f = texture2D(flow, onto(q)).rg * 2. - 1.; float m = max(length(f), .01); return normalize(vec2(sqrt(max(0., .5 + .5 * f.x / m)), (f.y < 0. ? -1. : 1.) * sqrt(max(0., .5 - .5 * f.x / m))) + 1e-4); }
    // Streaks: noise drawn out along the way the cloud runs, broad, middling and hair-fine. Each about -1..1.
    vec3 streaks(vec2 q, vec3 bend){
      vec3 s = vec3(0.), n = vec3(0.);
      for (int side = 0; side < 2; side++) {
        vec2 a = q, d = vec2(0.); float jog = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
        for (int i = 0; i < 44; i++) {
          vec2 v = way(a); if (i == 0) { if (side == 1) v = -v; } else if (dot(v, d) < 0.) v = -v; d = v; a += v * .00125 * (i == 0 ? jog : 1.);
          vec3 p = ball(a) + bend; float t = float(i) / 44.; vec3 w = vec3(1. - t, max(0., 1. - t * 1.5), max(0., 1. - t * 2.4));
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
      vec2 q = (vU - .5) * 2. * reach; vec3 p = ball(q), sd = normalize(sun - p * dot(p, sun));
      vec3 w = vec3(gb(p * 20., 7), gb(p * 20. + 9., 7), gb(p * 20. + 19., 7));
      // bays and headlands, then coves, then rocks
      float shore = chart(onto(q + w.xy * .02)).x + gb(p * 15. + 31., 5) * .036 + rag(p * 46. + 21., 7) * .013;
      vec2 q1 = q + w.xy * .012; float l = chart(onto(q1)).y, along = texture2D(flow, onto(q1)).b; vec3 st = streaks(q + w.xy * .01, w * .006);
      // where the cloud lies thick and where it is torn: broad bands along its run, then ever finer tears
      float band = (st.x * .55 + st.y * .7) * (.4 + .6 * along), tears = rag(p * 44. + w * 1.6, 6), hair = st.z * .62 * (.3 + .7 * along), n = 1. / (1. + exp(-(band * 1.15 + tears * 2.3 + hair * 1.25) * 1.3));
      // as much of the sky is covered as the map says, and every edge is a real edge
      float c = 1.08 * pow(l, .8) - .03, thick = smoothstep(n - .1, n + .3, c), deep = clamp((c - n) * 1.5, 0., 1.), veil = smoothstep(n - .5, n + .3, c);
      vec2 g = terrain(p, sd); float inland = smoothstep(-.002, .05, shore);
      gl_FragColor = vec4((thick * (.4 + .6 * deep) + veil * .26 * (1. - thick)) * smoothstep(.02, .16, l), g.x * (.25 + .75 * inland), g.y * (.3 + .7 * inland), shore);
    }`;
  const LIGHT = PAINT + `
    void main(){
      vec2 q = (vU - .5) * 2. * reach; vec3 p = ball(q); float up = dot(p, sun), r = length(q); vec3 sd = normalize(sun - p * up), V = normalize(eye * far - p);
      vec2 toSun = (plane(normalize(p + sd * .01)) - q) / (2. * reach);   // a hundredth of the radius nearer the sun
      vec4 s = texture2D(shape, vU), rz = raised(q, p); float body = s.r, tall = s.g, shore = s.a, day = smoothstep(-.12, .3, up), noon = .55 + .45 * smoothstep(0., .6, up);
      vec3 w = vec3(gb(p * 30., 8), gb(p * 30. + 9., 8), 0.); vec2 u = onto(q + w.xy * .02);
      float hot = smoothstep(.1, .62, chart(onto(q + w.xy * .016)).z + gb(p * 46. + 5., 7) * .3), land = smoothstep(-.0009, .0009, shore);

      // LAND. Its own colour from the map; wet low ground is forest, dry ground sand, high ground bare rock, the tops snow.
      vec3 own = lin(colourOf(0., u)); float green = smoothstep(-.02, .12, own.g - own.r), wet = smoothstep(-.3, .3, gb(p * 27. + 50., 8) + green * .5 - .12 - tall * .35 + .25 * smoothstep(.05, .0, shore)), relief = 1. + 1.5 * s.b / (1. + abs(s.b));
      vec3 sand = pow(own, vec3(1.18)) * vec3(1.75, 1.42, 1.05) + vec3(.035, .02, .006), wood = mix(own * vec3(.42, .62, .34), vec3(.018, .055, .014), .55), rock = mix(own, vec3(.17, .12, .085), .4) * .85;
      vec3 soil = mix(sand, wood, wet * mix(.45, .92, green)); soil = mix(soil, rock, smoothstep(.34, .68, tall)); soil = mix(soil, vec3(.72, .75, .8), smoothstep(.8, .98, tall + gb(p * 180., 4) * .2) * .8);
      soil *= 1. + gb(p * 230., 4) * .55; soil = mix(soil, vec3(.3, .25, .15), smoothstep(.004, .0008, shore) * .5 * (1. - wet));   // a rim of beach
      // rivers wind through the low ground to the sea
      vec3 rv = p * 13. + w * .55 + vec3(gn(p * 95.), gn(p * 95. + 4.), 0.) * .06; float river = smoothstep(.011, .003, abs(gn(rv))) * smoothstep(.5, .25, tall) * smoothstep(.0, .012, shore); soil = mix(soil, vec3(.008, .03, .038), river * .75);
      vec3 ground = soil * relief * mix(1., clamp(rz.x, .6, 1.3), .5) * noon * 1.15 * day;

      // SEA. Black-blue where deep, turquoise over the shelf, and the sun on the swell.
      vec3 tone = lin(colourOf(1., u)); float shelf = smoothstep(-.05, .0, shore + gb(p * 60. + 3., 5) * .008), glint = .35 * pow(max(dot(reflect(-sun, normalize(p + vec3(gn(p * 300.), gn(p * 300. + 5.), gn(p * 300. + 9.)) * .035)), V), 0.), 26.);
      vec3 sea = (vec3(.0014, .0056, .0165) + tone * vec3(.3, .5, .6) + vec3(.004, .034, .044) * pow(shelf, 2.6) + vec3(.05, .07, .09) * glint) * day + vec3(.0001, .0003, .0008);

      // CLOUD floats above both and throws its shadow away from the sun.
      float shade = clamp(texture2D(shape, vU + toSun * .3).r * .6 + texture2D(shape, vU + toSun * .6).r * .5 - body * .25, 0., 1.) * day;
      vec3 under = mix(sea, ground, land) * (1. - .66 * shade);
      float e1 = body - texture2D(shape, vU + toSun * .09).r, e2 = body - texture2D(shape, vU + toSun * .3).r, lit = 1. + .2 * e1 / (.25 + abs(e1)) + .18 * e2 / (.4 + abs(e2));
      vec3 white = lin(clamp(mix(vec3(1.), colourOf(2., onto(q)), .72) * (.42 + .62 * body) * lit * mix(1., clamp(rz.x, .7, 1.2), .3), 0., 1.)) * (.12 + .88 * day) * noon * 1.08;
      vec3 a = mix(under, white, smoothstep(.0, .8, body * (1. - hot)));

      // THE GASH: cracks of light through dark crust, yellow-white where it is hottest.
      if (hot > .003) {
        float l = chart(u).z; vec3 b = p * 17. + vec3(gb(p * 21., 6), gb(p * 21. + 7., 6), gb(p * 21. + 13., 6)) * .7; float web = 0., k = 1.; for (int i = 0; i < 6; i++) { float v = abs(gn(b)); web += k * (.026 / (v + .013) + smoothstep(.03, .0, v) * .9); k *= .6; b = M3 * b * 1.97 + 2.3; }
        float crust = smoothstep(-.2, .22, gb(p * 60. + 8., 8)), heat = (.16 + .84 * l) * (.42 + .36 * crust) * (.4 + .72 * web);
        float knot = smoothstep(.1, .5, gb(p * 24. + 40., 6) + l * .5 - .22); vec3 g = mix(mix(vec3(.03, .3, .018), vec3(.13, .6, .045), l), vec3(.42, .72, .07), knot * .5) * heat * 1.3 * mix(1., relief, .4) + mix(vec3(.38, .95, .13), vec3(.95, .95, .38), knot) * pow(max(heat - .36, 0.), 1.25) * 1.25;
        a = mix(a, g + ground * .35 * (1. - l), hot);
      }
      // and its light on whatever stands beside it
      a += vec3(.022, .21, .008) * texture2D(high, vU).b * (1. - hot) * (.1 + .6 * land * relief + .5 * body) * .55;
      gl_FragColor = vec4(unlin(a / (1. + .12 * a)), 1.);
    }`;

  // ---------- the drawing
  // The planet, read off the picture part by part (one square under another): maps = how far inland, how much cloud, how
  // hot the gash; colours = the ground's own, the sea's, the cloud's, each carried on beneath whatever hides it.
  async function load() {
    const v = window.V616 && V616.d ? '?v=' + V616.d : '', res = await fetch('data/s/battleworld.json' + v); if (!res.ok) throw new Error('battleworld HTTP ' + res.status);
    const d = await res.json(), open = async src => { const img = new Image(); img.src = src; await img.decode(); return img; };
    const [maps, colours] = await Promise.all([open(d.maps), open(d.colours)]); return { ...d, maps, colours };
  }
  // one square of the maps at n x n, as canvas
  function square(d, k, n) { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n; x.imageSmoothingQuality = 'high'; x.drawImage(d.maps, 0, k * d.n, d.n, d.n, 0, 0, n, n); return c; }
  const bytes = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  function sheet(d) {
    const n = d.n, a = [0, 1, 2].map(k => bytes(square(d, k, n))), out = new Uint8Array(n * n * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = (j * n + i) * 4, o = ((n - 1 - j) * n + i) * 4; out[o] = a[0][s]; out[o + 1] = a[1][s]; out[o + 2] = a[2][s]; out[o + 3] = 255; }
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
  // b how much green light there is round about.
  const TALL = .013, DEEP = .024;
  async function heights(d, small) {
    const n = small ? 512 : 1024, N = n * n, read = k => bytes(square(d, k, n));
    const step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, tmp = new Float32Array(N), px = n / 1024;
    const blur = (src, r) => { r = Math.max(1, Math.round(r * px)); const a = src.slice(), w = 2 * r + 1; for (let k = 0; k < 2; k++) {
        for (let j = 0; j < n; j++) { const o = j * n; let s = a[o] * (r + 1); for (let i = 0; i < r; i++) s += a[o + i]; for (let i = 0; i < n; i++) { s += a[o + Math.min(n - 1, i + r)] - (i > r ? a[o + i - r - 1] : a[o]); tmp[o + i] = s / w; } }
        const s = new Float32Array(n); for (let i = 0; i < n; i++) { s[i] = tmp[i] * (r + 1); for (let j = 0; j < r; j++) s[i] += tmp[j * n + i]; } for (let j = 0; j < n; j++) { const add = Math.min(n - 1, j + r) * n, sub = Math.max(0, j - r - 1) * n, o = j * n; for (let i = 0; i < n; i++) { s[i] += tmp[add + i] - tmp[sub + i]; a[o + i] = s[i] / w; } } } return a; };
    const A = read(0), B = read(1), C = read(2), cloud = new Float32Array(N), land = new Float32Array(N), hot = new Float32Array(N); await SC._h.pause();
    for (let i = 0; i < N; i++) { const h = step(.1, .5, C[i * 4] / 255), s = step(118, 150, A[i * 4]); hot[i] = h; land[i] = s * (1 - h); cloud[i] = (1 - h) * B[i * 4] / 255; }
    // cloud heaps up toward its middle; land is a table with a clear edge; the gash is deepest along its own middle
    const c1 = blur(cloud, 2), c2 = blur(cloud, 6), c3 = blur(cloud, 16), l1 = blur(land, 3), l2 = blur(land, 12); await SC._h.pause();
    const h1 = blur(hot, 3), h2 = blur(hot, 12), h3 = blur(hot, 30), out = new Float32Array(N); await SC._h.pause();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, r = Math.hypot((i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1) * 1.03, x = (i + .5) / n;
      const up = c1[o] * (.24 + .3 * c2[o]) + c2[o] * .24 + c3[o] * .2 + l1[o] * (.3 + .2 * l2[o]), pit = step(.12, .75, h2[o]), down = pit * (.45 + .75 * h3[o]) * (1 - .6 * step(.6, .7, x));
      out[o] = (up * TALL * (1 - .85 * pit) - down * DEEP) * (1 - step(.8, .93, r)); }
    const round = blur(out, 14), half = T.DataUtils.toHalfFloat, data = new Uint16Array(N * 4); await SC._h.pause();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = j * n + i, o = ((n - 1 - j) * n + i) * 4; data[o] = half(out[s]); data[o + 1] = half(round[s]); data[o + 2] = half(h3[s]); }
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

  // Runs both passes, a tile at a time so the page stays alive, and hands back the finished picture.
  async function surface(S, d, view, small, high) {
    const gl = NYC.renderer, n = Math.min(small ? 2048 : 4096, gl.capabilities.maxTextureSize), half = 1024;
    const shape = new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
    const out = new T.WebGLRenderTarget(n, n, { depthBuffer: false, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); out.texture.anisotropy = 8;
    const uniforms = { sun: { value: SUN }, lattice: { value: LATTICE }, grads: { value: GRADS }, maps: { value: sheet(d) }, colours: { value: picture(d.colours, false) }, flow: { value: currents(square(d, 1, d.n)) }, high: { value: high.tex }, shape: { value: null },
      eye: { value: view.eye }, ex: { value: view.ex }, ey: { value: view.ey }, look: { value: view.look }, frame: { value: view.frame }, far: { value: view.far }, texel: { value: 1 / d.n }, reach: { value: d.e } };
    const scene = new T.Scene(), cam = new T.Camera(), quad = new T.Mesh(new T.PlaneGeometry(2, 2), null), mats = [SHAPE, LIGHT].map(fragmentShader => new T.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, depthTest: false, depthWrite: false, toneMapped: false })); quad.frustumCulled = false; scene.add(quad);
    const run = async pause => { for (const [m, to] of [[mats[0], shape], [mats[1], out]]) { quad.material = m; uniforms.shape.value = m === mats[1] ? shape.texture : null; to.scissorTest = true;
      for (let y = 0; y < n; y += half / 2) for (let x = 0; x < n; x += half) { const was = gl.getRenderTarget(), clear = gl.autoClear, last = to === out && y + half / 2 >= n && x + half >= n; to.scissor.set(x, y, half, half / 2); gl.autoClear = false; to.texture.generateMipmaps = last; gl.setRenderTarget(to); gl.render(scene, cam); gl.setRenderTarget(was); gl.autoClear = clear; if (pause) await SC._h.pause(); } } };
    await run(true); shape.dispose(); mats.forEach(m => m.dispose()); quad.geometry.dispose(); for (const k of ['maps', 'colours', 'flow', 'high']) uniforms[k].value.dispose();
    // a phone may drop the graphics memory of a page left in the background: the picture is painted again when it is back
    const again = () => run(false).then(() => { shape.dispose(); NYC.redraw(3); }); gl.domElement.addEventListener('webglcontextrestored', again);
    const off = S.dispose; S.dispose = function () { gl.domElement.removeEventListener('webglcontextrestored', again); out.dispose(); return off ? off.apply(this, arguments) : undefined; };
    return out.texture;
  }

  async function world(S, d, view, small) {
    const high = view.high = await heights(d, small), painted = await surface(S, d, view, small, high);
    const m = new T.Mesh(ground(view, high, d.e, small), new T.ShaderMaterial({ uniforms: { sun: { value: SUN }, lattice: { value: LATTICE }, cell: { value: CELLS }, painted: { value: painted },
      eye: { value: view.eye }, ex: { value: view.ex }, ey: { value: view.ey }, look: { value: view.look }, frame: { value: view.frame }, far: { value: view.far }, reach: { value: d.e } }, vertexShader: WORLD_V, fragmentShader: WORLD_F, toneMapped: false }));
    m.name = 'The world'; m.frustumCulled = false; m.userData.keep = true; S.add(m);
  }

  function air(S) {
    const m = new T.Mesh(new T.SphereGeometry(R * 1.16, 96, 64), new T.ShaderMaterial({
      uniforms: { sun: { value: SUN } }, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      // brightness from how high over the ground each line of sight passes
      fragmentShader: `uniform vec3 sun; varying vec3 vP; void main(){ vec3 d = normalize(vP - cameraPosition), c = cameraPosition - d * dot(cameraPosition, d); float b = length(c), alt = max(b - ${R}., 0.), s = dot(c / b, sun);
        float k = smoothstep(-.45, .75, s); vec3 near = vec3(.34, .78, 1.) * exp(-alt / 9.) * k * k, wide = vec3(.008, .05, .13) * exp(-alt / 42.) * k;
        gl_FragColor = vec4((near + wide) * smoothstep(${(R * 1.155).toFixed(1)}, ${(R * 1.08).toFixed(1)}, b), 1.); }`,
    })); m.name = 'Air'; m.userData.keep = true; m.userData.nycFx = 1; m.material.userData.nycFx = 1; S.add(m);
  }

  function stars(S, small) {
    const n = small ? 1600 : 4200, rnd = K.rng(1984), P = [], A = [], v = new T.Vector3();
    for (let i = 0; i < n; i++) { v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); if (v.length() > 1 || v.length() < .1) { i--; continue; } v.normalize(); if (i % 3 === 0) { v.y = v.y * .22 + v.x * .35; v.normalize(); } P.push(v.x * 30000, v.y * 30000, v.z * 30000); A.push(.12 + .9 * rnd() ** 7, rnd()); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('a', new T.Float32BufferAttribute(A, 2));
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'attribute vec2 a; varying vec2 vA; void main(){ vA = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = 1.6 + 2.6 * a.x; }',
      fragmentShader: 'varying vec2 vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(1., .84, .66), vec3(.72, .84, 1.), vA.y) * vA.x * smoothstep(1., .2, d) * .9, 1.); }' }));
    m.material.userData.nycFx = 1; m.name = 'Stars'; m.frustumCulled = false; S.add(m);
  }

  // The bolts: each a thin bright ribbon on the ground along its drawn line, broken finer than it was drawn, with soft
  // patches of glow laid along it.
  function bolts(S, d, view) {
    const rnd = K.rng(3131), rib = { p: [], a: [], i: [] }, glow = { p: [], a: [], i: [] }, side = new T.Vector3(), way = new T.Vector3();
    // from the picture plane back onto the ball, and from the ball onto the raised ground
    const land = (x, y) => { const v = new T.Vector3(); for (let k = 1; ; k -= .004) if (Math.hypot(x, y) * k < .998 && sight(view, x * k, y * k, 0, v)) return v.normalize(); };
    const over = p => { const a = p.clone().addScaledVector(view.eye, -view.far), z = a.dot(view.look), m = view.frame, x = (a.dot(view.ex) / z - m.x) / m.z, y = (a.dot(view.ey) / z - m.y) / m.w; return Math.hypot(x, y) < .97 ? sight(view, x, y, view.high.at(x, y, d.e), a).multiplyScalar(R) : a.copy(p).multiplyScalar(R); };
    const patch = (p, r, k) => { const t = new T.Vector3(p.y, p.z, p.x).cross(p).normalize(), b = new T.Vector3().crossVectors(p, t), n = glow.p.length / 3, g = over(p); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { glow.p.push(g.x + (t.x * x + b.x * y) * r, g.y + (t.y * x + b.y * y) * r, g.z + (t.z * x + b.z * y) * r); glow.a.push(x, y, k); } glow.i.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    const split = (a, b, n) => { if (!n) return [a]; const m = a.p.clone().add(b.p).multiplyScalar(.5), l = a.p.distanceTo(b.p); side.crossVectors(m, way.copy(b.p).sub(a.p)).normalize(); m.addScaledVector(side, (rnd() - .5) * Math.min(.007, l * .34)).normalize(); const c = { p: m, k: (a.k + b.k) / 2 * (.9 + rnd() * .2) }; return [...split(a, c, n - 1), ...split(c, b, n - 1)]; };
    for (const line of d.bolts) {
      const q = line.map(([x, y, k]) => ({ p: land(x / 1000, y / 1000), k: Math.pow(k / 255, 1.25) })), P = []; for (let i = 0; i + 1 < q.length; i++) P.push(...split(q[i], q[i + 1], q[i].p.distanceTo(q[i + 1].p) > .03 ? 3 : 2)); P.push(q[q.length - 1]);
      P.forEach(({ p, k }, i) => {
        const a = P[Math.max(0, i - 1)].p, b = P[Math.min(P.length - 1, i + 1)].p, v = rib.p.length / 3, end = Math.min(1, .35 + Math.min(i, P.length - 1 - i) * .16), w = (3.4 + 8.5 * k * k) * end * (.8 + .4 * rnd()); side.crossVectors(p, way.copy(b).sub(a)).normalize(); const g = over(p);
        for (const s of [-1, 1]) { rib.p.push(g.x + side.x * w * s, g.y + side.y * w * s, g.z + side.z * w * s); rib.a.push(s, 0, k * end); }
        if (i + 1 < P.length) rib.i.push(v, v + 1, v + 3, v, v + 3, v + 2);
        if (i % 3 === 0) { patch(p, 18 + 46 * k, k * k * .1); patch(p, 40 + 105 * k, k * k * .035); };
      });
    }
    // one mesh for both: a = across, along (glow only), strength, and which of the two it is
    const n = glow.p.length / 3, a = [], g = new T.BufferGeometry(); for (const [l, k] of [[glow.a, 0], [rib.a, 1]]) for (let i = 0; i < l.length; i += 3) a.push(l[i], l[i + 1], l[i + 2], k);
    g.setAttribute('position', new T.Float32BufferAttribute(glow.p.concat(rib.p), 3)); g.setAttribute('a', new T.Float32BufferAttribute(a, 4)); g.setIndex(glow.i.concat(rib.i.map(i => i + n)));
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false,
      // tested against the ground as if a little nearer, so a rise beside it does not cut into its glow
      vertexShader: SETTLE + 'attribute vec4 a; varying vec4 vA; void main(){ vA = a; vec4 v = modelViewMatrix * vec4(a.w > .5 ? settle(position) : position, 1.); gl_Position = projectionMatrix * v; v.xyz *= 1. - mix(60., 9., a.w) / length(v.xyz); v = projectionMatrix * v; gl_Position.z = v.z / v.w * gl_Position.w; }',
      fragmentShader: `varying vec4 vA; void main(){ float d = length(vA.xy), g = max(0., 1. - d), c = smoothstep(.75, .1, d); g = g * g * (.35 + .65 * g);
        vec3 glow = vec3(.13, .55, .06) * g * vA.z, bolt = vec3(.74, .92, .58) * c * (.2 + .95 * vA.z) + vec3(.04, .26, .02) * max(0., 1. - d) * vA.z; gl_FragColor = vec4(mix(glow, bolt, step(.5, vA.w)), 1.); }` }));
    m.name = 'Bolts'; m.frustumCulled = false; m.userData.keep = true; m.userData.nycFx = 1; m.material.userData.nycFx = 1; S.add(m);
  }

  async function build(S, D) {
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
    await world(S, d, view, small); air(S); stars(S, small); bolts(S, d, view);

    S.still = 1; S.camPlanned = true; S.swing = 0; S.spin = .2;
    S.maxPolar = PI * .9; S.camFloor = -1e5; S.orbit = { az: [-.7, .7], dist: [.45, 1.6], polar: [.75, 2.3] };
    // the front page's window is a wide strip: the same view, drawn in on the gash
    const mid = view.ex.clone().multiplyScalar(-20).addScaledVector(view.ey, 40);
    S.scene.onBeforeRender = (renderer, scene, cam) => {
      const w = window.NYC && NYC.views.find(w => w.cam === cam && w.S === S); if (!w || !w.opts.passive) return;
      const wide = cam.aspect > 2.2, f = wide ? 15 : 30;
      if (Math.abs(cam.fov - f) > 1e-4) { cam.fov = f; cam.updateProjectionMatrix(); }
      cam.position.copy(eye); if (wide) cam.lookAt(mid); else cam.lookAt(0, 0, 0);
      cam.updateMatrixWorld();
    };
  }

  SC.battleworld = { at: [40.7095, -74.0112], r: 600, sky: 0, build, noClear: true, bare: true, away: true, beyond: true, building: 'Building a world' };
})();
