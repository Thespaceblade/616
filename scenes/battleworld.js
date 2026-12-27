// 616 — Battleworld: a fan-made epilogue, modelled on a fan edit of the planet.
// One world from space, lit from the upper left, wedged together from pieces of other worlds. A gash full of green
// energy is torn across it and runs on over the night side as branching light. Nothing on it is labelled.
//
// The side that faces the opening camera is a drawing (data/s/battleworld.json): brightness as nested contour lines,
// colour as a small soft picture, and the bolts as lines. It is thrown onto the sphere from that camera, so the opening
// shot matches the drawing exactly. The rest of the sphere, which shows only when the view is turned, is worked out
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
  const WORLD_V = 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const WORLD_F = `
    precision highp float; uniform vec3 sun; varying vec3 vP;
    uniform sampler2D light, tint, flow; uniform vec3 eye, ex, ey, look; uniform vec4 frame; uniform float far, texel, reach;   // the drawing, and the camera it is thrown from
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
    float landAt(vec3 p){ p = own(p); vec3 q = p + (vec3(fb(p * 2.6 + 5., 3), fb(p * 2.6 + 17., 3), fb(p * 2.6 + 31., 3)) - .5) * .6; float sea = kind > 4.5 && kind < 5.5 ? -.3 : kind < .5 ? -.06 : .05; return (fb(q * 2.6 + 6.9, 7) - .5) * 2.2 + sea; }
    float relief(vec3 p, float land){ return max(min(land, .5), 0.) * .5 + smoothstep(.02, .3, land) * rg(own(p) * 8. + 4., 6) * .5; }
    float cloudAt(vec3 p){
      vec3 q = own(p), w = vec3(fb(q * 2.4 + 9., 4), fb(q * 2.4 + 23., 4), fb(q * 2.4 + 41., 4)) - .5;
      q += w * .8; vec3 s = q * vec3(3., 19., 6.);                                       // combed along the wind, which curls
      float big = fb(q * 2.6 + 60., 4), comb = fb(s + w * 3. + 12., 6), fine = fb(s * vec3(1.6, 3.1, 2.4) + 31., 5);
      float body = smoothstep(.34, .56, big + (kind > 4.5 && kind < 5.5 ? -.03 : kind > 5.5 ? -.03 : .09));
      float groove = smoothstep(.36, .56, fb(s * vec3(2.2, 2.6, 2.) + w * 5. + 71., 5));                // dark lines combed through it
      return smoothstep(.47, .74, comb * .6 + fine * .42 + body * .2 - .1) * (.2 + .8 * body) * (.12 + .88 * groove);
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
      float vein = fb(own(p) * vec3(5., 15., 8.) + 80., 5), tint = fb(p * 6. + 33., 4);          // minerals and scrub, in streaks
      col = mix(col, vec3(.44, .15, .07), smoothstep(.54, .66, vein) * .6); col = mix(col, vec3(.1, .17, .04), smoothstep(.5, .38, vein) * smoothstep(.42, .56, tint) * .7); col = mix(col, vec3(.55, .4, .12), smoothstep(.58, .7, tint) * .45);
      col = mix(col, vec3(.86, .89, .93), smoothstep(snow, snow + .1, high + (rough - .5) * .16));
      col = mix(col, col.grb * vec3(.8, 1., .8), smoothstep(.5, .62, fb(p * 4.3 + 120., 4)) * .75); col = mix(col, vec3(.36, .22, .24) * (.5 + rough), smoothstep(.55, .66, fb(p * 5.1 + 140., 5)) * .65);
      vec3 sea = mix(vec3(.001, .005, .013), vec3(.02, .15, .19), smoothstep(-.1, 0., land));
      col = mix(col, sea, wet);
      col = mix(col, vec3(.05, .042, .04) * (.5 + rough), lipD * .75); wet *= 1. - lipD; col *= 1. - seam * .6;
      float up = dot(p, sun), dayN = smoothstep(-.1, .16, up), lit = max(dot(N, sun), 0.) * smoothstep(.0, .3, up);
      float cl = cloudAt(p), sh = cloudAt(normalize(p + (sun - p * up) * .014));
      vec3 sunC = mix(vec3(1.35, .85, .6), vec3(2.25, 2.2, 2.12), smoothstep(0., .5, up));
      vec3 c = col * (sunC * lit * (1. - sh * .62) + vec3(.02, .03, .05) * dayN + vec3(.0012, .002, .0015));
      vec3 cloud = vec3(.92, .94, .97) * (sunC * (max(up, 0.) * .85 + .08 * dayN) + vec3(.0015, .002, .002)); float dens = fb(p * 22. + 3., 4);
      cl *= smoothstep(.004, .05, edge + (fb(p * 34. + 15., 5) - .5) * .11); c = mix(c, cloud * (.42 + .9 * dens) * (.45 + .65 * cl), cl * .94);
      return c / (1. + c * .35);
    }
    // the drawing at one point of the picture plane, -1..1 across the globe
    vec2 onto(vec2 q){ return q / (2. * reach) + .5; }
    float lum(vec2 u){ float t = texel * .6; return texture2D(light, u).r * .4 + (texture2D(light, u + vec2(t, t * .5)).r + texture2D(light, u + vec2(-t * .5, t)).r + texture2D(light, u + vec2(-t, -t * .5)).r + texture2D(light, u + vec2(t * .5, -t)).r) * .15; }
    // Strands: noise smeared along the way the drawing runs at each point, coarse and fine. About -1..1.
    vec2 strands(vec2 q, vec3 p){
      vec2 s = vec2(0.), a = q, b = q, da = vec2(0.), db = vec2(0.); vec3 pa = p, pb = p; float n = 0.;
      for (int i = 0; i < 9; i++) {
        float w = 1. - float(i) / 10.; s += w * (vec2(vn(pa * 118.), vn(pa * 330. + 7.)) + vec2(vn(pb * 118.), vn(pb * 330. + 7.))); n += 2. * w;
        vec2 fa = texture2D(flow, onto(a)).rg * 2. - 1., fb_ = texture2D(flow, onto(b)).rg * 2. - 1.;
        fa = normalize(vec2(sqrt(max(0., .5 + .5 * fa.x / max(length(fa), .01))), sign(fa.y + 1e-4) * sqrt(max(0., .5 - .5 * fa.x / max(length(fa), .01)))) + 1e-4);
        fb_ = normalize(vec2(sqrt(max(0., .5 + .5 * fb_.x / max(length(fb_), .01))), sign(fb_.y + 1e-4) * sqrt(max(0., .5 - .5 * fb_.x / max(length(fb_), .01)))) + 1e-4);
        if (i > 0) { if (dot(fa, da) < 0.) fa = -fa; if (dot(fb_, db) < 0.) fb_ = -fb_; } else fb_ = -fb_;
        da = fa; db = fb_; a += fa * .0029; b += fb_ * .0029; pa = normalize(pa + (ex * fa.x + ey * fa.y) * .0029); pb = normalize(pb + (ex * fb_.x + ey * fb_.y) * .0029);
      }
      return (s / n - .5) * vec2(5.2, 6.6);
    }
    float hills(vec3 p){ return fb(p * 44., 7); }
    vec3 drawn(vec2 q, vec3 p, float r){
      // its edges are frayed, finer than it was drawn, so they stay sharp and uneven when seen close
      vec2 w = vec2(fb(p * 130., 4), fb(p * 130. + 17., 4)) - .5, w2 = vec2(fb(p * 480., 3), fb(p * 480. + 9., 3)) - .5; q += w * .0044 + w2 * .0024;
      vec2 u = onto(q); vec3 c = texture2D(tint, u).rgb; vec4 f = texture2D(flow, u); float l = lum(u), mean = f.a, along = f.b;
      float limb = 1. - smoothstep(.88, .985, r), hue = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
      float hot = smoothstep(.12, .3, c.g * l - max(c.r * .92, c.b) * l) * smoothstep(.22, .5, l), land = smoothstep(.16, .42, hue) * (1. - hot) * (1. - .85 * smoothstep(.02, .2, c.b - c.r));
      // cloud: strands combed along it. They bite at its soft edges first, which breaks them up into fine wisps, then
      // the edges are drawn tighter about the brightness round them.
      vec2 st = strands(q, p); float wisp = st.x * .38 + st.y * .5, soft = smoothstep(.02, .16, mean) * (1. - smoothstep(.62, .95, mean));
      float billow = fb(p * 120. + 40., 6) - .5;
      float d = l - mean + (wisp * mix(.1, .025, max(land, hot)) * (.6 + .4 * along) + billow * .34 * (1. - .6 * hot)) * soft * limb;
      l = max(l * .25, mean + d * mix(1., 1.16, limb));
      l *= 1. + wisp * smoothstep(.05, .3, l) * limb * mix(.13, .03, max(land, hot));
      // land: low hills lit from the sun's side
      float e = .0022; vec3 sd = normalize(sun - p * dot(sun, p)); float slope = (hills(p) - hills(normalize(p + sd * e))) / e;
      l *= 1. + slope * .021 / (1. + abs(slope) * .03) * mix(.14, 1., land) * smoothstep(.04, .2, l) * limb * (1. - .6 * hot);
      vec3 a = lin(clamp(c * l, 0., 1.));
      // the gash: threads of light, finer than the drawing holds, brightest where it is bright
      if (hot > .01) {
        vec3 s = p * 23. + (vec3(fb(p * 26., 4), fb(p * 26. + 7., 4), fb(p * 26. + 13., 4)) - .5) * 2.6; float n1 = abs(vn(s) - .5), n2 = abs(vn(s * 2.3 + 7.) - .5), n3 = abs(vn(s * 5.1 + 3.) - .5);
        float net = smoothstep(.028, .002, n1) + .7 * smoothstep(.036, .003, n2) + .4 * smoothstep(.05, .004, n3), halo = .012 / (n1 + .03) + .008 / (n2 + .035);
        a *= 1. + hot * (halo * .9 - .34 + (fb(p * 210., 4) - .5) * .5); a += vec3(.42, .78, .16) * hot * net * (.03 + .5 * l * l);
      }
      return a;
    }
    void main(){
      vec3 p = normalize(vP), V = normalize(cameraPosition - vP);
      // where this point falls on the picture plane; past the limb there is no drawing
      float k = sqrt(far * far - 1.) / (far - dot(p, eye)); float r = k * length(p - eye * dot(p, eye));
      vec3 ray = p - eye * far; vec2 q = (vec2(dot(ray, ex), dot(ray, ey)) / dot(ray, look) - frame.xy) / frame.zw;
      float turned = smoothstep(.02, .3, distance(normalize(cameraPosition), eye));
      float front = (1. - smoothstep(mix(.997, .8, turned), mix(1.004, .95, turned), r + (fb(p * 9., 4) - .5) * .16 * turned)) * step(1. / far - .02, dot(p, eye));
      vec3 c = vec3(0.);
      if (front < .999) c = beyond(p, V);
      if (front > .001) {
        vec3 a = drawn(q, p, r);
        c = mix(c, a, front);
      }
      // air, thickening toward the limb; the drawing already has its own from where it was drawn
      float rim = pow(1. - max(dot(p, V), 0.), 3.); vec3 airC = vec3(.42, .8, 1.) * smoothstep(-.05, .6, dot(p, sun)) * 1.1;
      c = mix(c, airC, rim * .8 * smoothstep(-.2, .15, dot(p, sun)) * mix(1., turned, front));
      gl_FragColor = vec4(c, 1.);
      #include <encodings_fragment>
    }`;

  // ---------- the drawing
  // Contours are packed one after another: level, count, first point, then steps of one byte each way.
  async function load() {
    const v = window.V616 && V616.d ? '?v=' + V616.d : '', res = await fetch('data/s/battleworld.json' + v); if (!res.ok) throw new Error('battleworld HTTP ' + res.status);
    const d = await res.json(), img = new Image(); img.src = d.colour; await img.decode(); return { ...d, img };
  }
  async function paint(d, small) {
    const N = small ? 1536 : 2560, c = document.createElement('canvas'), k = N / d.n; c.width = c.height = N;
    const x = c.getContext('2d'), raw = atob(d.lum), at = i => raw.charCodeAt(i), i8 = i => at(i) << 24 >> 24, u16 = i => at(i) | at(i + 1) << 8, LV = d.lv;
    x.fillStyle = '#040404'; x.fillRect(0, 0, N, N); x.setTransform(k, 0, 0, k, k / 2, k / 2);
    let level = 0; x.beginPath();
    const fill = () => { const g = Math.round(level === LV.length - 1 ? 251 : (LV[level] + LV[level + 1]) / 2); x.fillStyle = `rgb(${g},${g},${g})`; x.fill('evenodd'); x.beginPath(); };
    for (let o = 0; o < raw.length;) {
      const l = at(o), n = u16(o + 1); let px = u16(o + 3), py = u16(o + 5); o += 7; if (l !== level) { fill(); level = l; await SC._h.pause(); }
      x.moveTo(px, py); for (let i = 0; i < n; i++, o += 2) { px += i8(o); py += i8(o + 1); x.lineTo(px, py); } x.closePath();
    }
    fill(); return c;
  }
  // Which way the drawing runs at each point, read off its own brightness: r, g the direction (as twice its angle), b how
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

  async function world(S, d, view, small) {
    const pic = await paint(d, small);
    const m = new T.Mesh(new T.SphereGeometry(R, small ? 128 : 224, small ? 80 : 144), new T.ShaderMaterial({ uniforms: { sun: { value: SUN }, lattice: { value: LATTICE }, cell: { value: CELLS }, light: { value: picture(pic, true) }, tint: { value: picture(d.img, false) }, flow: { value: currents(pic) },
      eye: { value: view.eye }, ex: { value: view.ex }, ey: { value: view.ey }, look: { value: view.look }, frame: { value: view.frame }, far: { value: view.far }, texel: { value: 1 / pic.width }, reach: { value: d.e } }, vertexShader: WORLD_V, fragmentShader: WORLD_F, toneMapped: false }));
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
    // from the picture plane back onto the ground
    const land = (x, y) => { const f = view.far, m = view.frame; let k = 1; for (;;) { const w = view.look.clone().addScaledVector(view.ex, m.x + x * k * m.z).addScaledVector(view.ey, m.y + y * k * m.w).normalize(), b = f * w.dot(view.eye), h = b * b - f * f + 1; if (h < 1e-4 && k > .5) { k -= .004; continue; } return w.multiplyScalar(-b - Math.sqrt(Math.max(0, h))).addScaledVector(view.eye, f).normalize(); } };
    const patch = (p, r, k) => { const t = new T.Vector3(p.y, p.z, p.x).cross(p).normalize(), b = new T.Vector3().crossVectors(p, t), n = glow.p.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { glow.p.push(p.x * (R + 4) + (t.x * x + b.x * y) * r, p.y * (R + 4) + (t.y * x + b.y * y) * r, p.z * (R + 4) + (t.z * x + b.z * y) * r); glow.a.push(x, y, k); } glow.i.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    const split = (a, b, n) => { if (!n) return [a]; const m = a.p.clone().add(b.p).multiplyScalar(.5), l = a.p.distanceTo(b.p); side.crossVectors(m, way.copy(b.p).sub(a.p)).normalize(); m.addScaledVector(side, (rnd() - .5) * Math.min(.007, l * .34)).normalize(); const c = { p: m, k: (a.k + b.k) / 2 * (.9 + rnd() * .2) }; return [...split(a, c, n - 1), ...split(c, b, n - 1)]; };
    for (const line of d.bolts) {
      const q = line.map(([x, y, k]) => ({ p: land(x / 1000, y / 1000), k: Math.pow(k / 255, 1.25) })), P = []; for (let i = 0; i + 1 < q.length; i++) P.push(...split(q[i], q[i + 1], q[i].p.distanceTo(q[i + 1].p) > .03 ? 3 : 2)); P.push(q[q.length - 1]);
      P.forEach(({ p, k }, i) => {
        const a = P[Math.max(0, i - 1)].p, b = P[Math.min(P.length - 1, i + 1)].p, v = rib.p.length / 3, end = Math.min(1, .35 + Math.min(i, P.length - 1 - i) * .16), w = (3.4 + 8.5 * k * k) * end * (.8 + .4 * rnd()); side.crossVectors(p, way.copy(b).sub(a)).normalize();
        for (const s of [-1, 1]) { rib.p.push(p.x * (R + 3) + side.x * w * s, p.y * (R + 3) + side.y * w * s, p.z * (R + 3) + side.z * w * s); rib.a.push(s, 0, k * end); }
        if (i + 1 < P.length) rib.i.push(v, v + 1, v + 3, v, v + 3, v + 2);
        if (i % 3 === 0) { patch(p, 18 + 46 * k, k * k * .1); patch(p, 40 + 105 * k, k * k * .035); };
      });
    }
    // one mesh for both: a = across, along (glow only), strength, and which of the two it is
    const n = glow.p.length / 3, a = [], g = new T.BufferGeometry(); for (const [l, k] of [[glow.a, 0], [rib.a, 1]]) for (let i = 0; i < l.length; i += 3) a.push(l[i], l[i + 1], l[i + 2], k);
    g.setAttribute('position', new T.Float32BufferAttribute(glow.p.concat(rib.p), 3)); g.setAttribute('a', new T.Float32BufferAttribute(a, 4)); g.setIndex(glow.i.concat(rib.i.map(i => i + n)));
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false,
      vertexShader: 'attribute vec4 a; varying vec4 vA; void main(){ vA = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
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
