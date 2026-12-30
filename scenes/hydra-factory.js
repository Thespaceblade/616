// 616 | Out of the Hydra factory, 1943. Captain America: The First Avenger (2011)
//
// THE MOMENT: Bucky crosses a beam over the burning hall while Steve waits on the gallery, and the soldiers Steve has freed run for
// the gate. Johann Schmidt and Arnim Zola have already left by the lift, so they are not here. The view is from inside the hall,
// north of the gallery and a little above it, looking south past the two men and out through the broken front.
// The loop (30 seconds): Bucky comes along the gallery past Steve (0 to 6) and crosses (to 17.6), and the beam parts behind him
// (18.7). Smoke covers the place while it all goes back to the start. The freed men have loops of their own, 40 to 120 seconds.
// In the film Steve then has to jump the gap. That is not staged here: the loop stops with him still waiting.
//
// The place: a flat yard between wooded hills under snowy mountains. The main hall (46 m wide, 136 m deep, 21 m high); beside it the
// cell block, the power house, the fuel tanks, a guardhouse, lorries, watchtowers, the outer wall and its gate.
// Units are metres, +x east, +z south (towards the gate). The hall's front is at z = -22, the gate at z = 66.
//
// JUDGED, OR NOT AS IN THE FILM. No plan of the set is published: the layout, the sizes, the machines and the hour are judged, and
// nothing is copied from a photograph. The beam lies between two galleries at one height, 10 m apart, a guess.
// The sign over the door is modelled on the comics' Hydra emblem, not on the one in the film. The freed men are
// anonymous and their clothes are clean; none of them stands for a named character, and the tank some of them take in the film is not here. What
// differs in the figures themselves is noted in core/cast1943.js. The lorries are generic.
//
// STILL TO DO, OR VISIBLY WRONG:
//   - Steve's jump across the gap (see THE MOMENT).
//   - When the loop starts again, Bucky vanishes from the far side. The opening view does not show it; a view from the side can.
//   - Seen from the door (spot `gallery`), two roof fires burn on bare trusses, where the roof between them has gone.
//   - At full damage the cranes, galleries and machines are left standing.
//   - Steve's jacket has small gaps at the shoulder and no buckles. The guards' uniform and guns are plain stand-ins.
//
// What breaks and burns comes from core/destruction.js, who runs where from core/escape.js, who they are from core/cast1943.js.
//   SC.hydraFactory.options = { spot, eye, moment, damage, power, seed, doors, blasts }   read by build, set by dev/hydra-factory.html
//     spot     one of SPOTS below ('' the beam)          moment   the second of the loop the still shows
//     damage   0 (standing) to 1 (down) for every building at once, instead of the timetable in LEVEL
//     power    0 to 1.5, for every fire, blast and column of smoke        seed   another scatter of the same
//     doors    false: the cells stay shut and nobody runs                  blasts  [{ at, size, time, ... }] in place of BLASTS
//   S.hydra = { fx, buildings: { hall, power, cells, tanks }, troupe, damage(k), power(k) }   the same by hand, once it is built;
//             damage(null) goes back to the timetable. troupe.steve and troupe.bucky are the two figures
(() => {
  'use strict';
  const T = THREE, { rng, C, tex, cv } = K, PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const cached = {}, once = (k, f) => cached[k] ??= K.shared(f()), LOOP = 30, mod = (a, n) => ((a % n) + n) % n;

  // The night's timetable: `time` in seconds of the loop.
  const BLASTS = [
    { at: [58, 3, -34], size: 9, time: 7.6, to: [-.1, .7, .2] }, { at: [-18, 13, -27], size: 9, time: 2.4, to: [-.45, .75, .5] }, { at: [52, 9, -92], size: 8, time: 12, to: [-.3, .7, .3] },
    { at: [24, 8, -84], size: 7, time: 17, to: [.8, .35, 0] }, { at: [71, 3, -21], size: 10, time: 27, to: [0, .8, .1] },
    // the beam: dust where it lands, a burst below, and smoke over the place while it all goes back
    { at: [0, .8, -40], size: 3.4, time: 20.4, to: [0, 1, 0], heat: 0 }, { at: [-2, 2.4, -31], size: 6, time: 23, to: [0, .7, .4] }, { at: [0, 7.5, -40], size: 6, time: 29.2, to: [0, .6, .2], heat: 0 },
  ];
  // How far each building has gone at second t. It only gets worse; the loop starts again behind the last blast's smoke.
  const steps = (t, L) => { let v = L[0][1]; for (let i = 1; i < L.length; i++) v = lerp(v, L[i][1], sm(L[i][0], L[i][0] + 1.6, t)); return v; };
  const LEVEL = { hall: t => steps(t, [[0, .47], [2.4, .53], [17, .55], [22.8, .56]]), power: t => steps(t, [[0, .2], [12, .5], [17.5, .58]]), cells: () => .3, tanks: t => steps(t, [[0, .3], [7.6, .62], [27, .86]]) };

  // ------------------------------------------------------------------ surfaces painted here
  const blot = (c, R, W, H, n, r, f) => { for (let i = 0; i < n; i++) { const x = R() * W, y = R() * H, q = r * (.3 + R()), a = f(R); for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { if (x + dx < -q || x + dx > W + q || y + dy < -q || y + dy > H + q) continue; const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); g.addColorStop(0, a); g.addColorStop(1, a.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); } } };
  // cast concrete, 4 m a repeat: the marks of the boards, their joints, damp and streaks
  const concrete = () => once('concrete', () => tex(cv(512, 512, (c, W, H) => { const R = rng(4); c.fillStyle = '#8b8a84'; c.fillRect(0, 0, W, H); for (let j = 0; j < 8; j++) { const k = 128 + (R() - .5) * 26; c.fillStyle = `rgba(${k},${k},${k - 6},.3)`; c.fillRect(0, j * 64, W, 64); c.fillStyle = 'rgba(38,36,34,.2)'; c.fillRect(0, j * 64, W, 1.6); } for (const x of [0, 256]) { c.fillStyle = 'rgba(30,28,26,.5)'; c.fillRect(x, 0, 2, H); } blot(c, R, W, H, 60, 90, r => r() < .6 ? 'rgba(44,42,38,.16)' : 'rgba(190,186,176,.1)'); for (let i = 0; i < 60; i++) { const x = R() * W, y = R() * H, h = 40 + R() * 190, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(26,24,22,${.1 + R() * .22})`); g.addColorStop(1, 'rgba(26,24,22,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + R() * 9, h); } for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(28,27,25,${.2 + R() * .4})`; c.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 2); } })));
  // dark brick, 2 m a repeat
  const brick = () => once('brick', () => tex(cv(512, 512, (c, W, H) => { const R = rng(9), rows = 26, h = H / rows, w = W / 8; c.fillStyle = '#4c4742'; c.fillRect(0, 0, W, H); for (let j = 0; j < rows; j++) for (let i = -1; i < 9; i++) { const k = .7 + rng(j * 31 + mod(i, 8) * 7 + 3)() * .5; c.fillStyle = `rgb(${92 * k},${62 * k},${50 * k})`; c.fillRect(i * w + (j % 2) * w / 2 + 1.5, j * h + 1.5, w - 3, h - 3); } blot(c, R, W, H, 50, 100, r => r() < .7 ? 'rgba(16,14,13,.25)' : 'rgba(150,130,110,.08)'); })));
  const plate = () => once('plate', () => tex(cv(512, 512, (c, W, H) => { const R = rng(14); c.fillStyle = '#8d8f90'; c.fillRect(0, 0, W, H); for (let i = 0; i < 32; i++) { const x = i * 16, g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); c.fillStyle = g; c.fillRect(x, 0, 16, H); } for (const y of [0, 170, 340]) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, y, W, 3); } blot(c, R, W, H, 70, 60, r => r() < .6 ? 'rgba(74,44,26,.34)' : 'rgba(20,20,22,.25)'); })));
  // one tall steel window: its panes and the fire behind them. Drawn as [colour, light]
  const pane = blue => { const N = 5, M = 8, draw = lit => cv(256, 384, (c, W, H) => { const R = rng(21), w = W / N, h = H / M; c.fillStyle = lit ? '#000' : '#17181a'; c.fillRect(0, 0, W, H); for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const out = R() < .2, k = R(), glow = .72 + .28 * k; if (lit) c.fillStyle = blue ? `rgb(${40 * glow},${130 * glow},${215 * glow})` : `rgb(${232 * glow},${136 * glow},${54 * glow})`; else c.fillStyle = out ? '#050505' : `rgb(${40 + k * 18},${46 + k * 18},${50 + k * 16})`; c.fillRect(i * w + 3, j * h + 3, w - 6, h - 6); if (lit && !out) { const g = c.createLinearGradient(i * w, j * h, i * w + w, j * h + h); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,.05)'); c.fillStyle = g; c.fillRect(i * w + 3, j * h + 3, w - 6, h - 6); } } }); const t = [draw(false), draw(true)].map(q => K.shared(tex(q))); return t; };
  const panes = blue => cached['panes' + blue] ??= pane(blue);
  // mud and cinders, 24 m a repeat, with standing water in the hollows: [colour, roughness]
  const TILE = 24, yard = () => cached.yard ??= (() => {
    const n = 512, R = rng(33), wrap = (x, z, f, s) => { const X = x * f, Z = z * f, i = Math.floor(X), j = Math.floor(Z), e = q => q * q * (3 - 2 * q), u = e(X - i), w = e(Z - j), h = (a, b) => hash(mod(a, f) + s, mod(b, f)); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), w); };
    const water = new Float32Array(n * n), rgb = new ImageData(n, n), ro = new ImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / n, z = j / n, a = wrap(x, z, 5, 0) * .5 + wrap(x, z, 11, 40) * .27 + wrap(x, z, 27, 90) * .15 + wrap(x, z, 61, 7) * .08, b = wrap(x, z, 9, 300) * .5 + wrap(x, z, 33, 500) * .3 + wrap(x, z, 97, 700) * .2, w = water[j * n + i] = sm(.342, .318, a), damp = sm(.5, .34, a), k = (.2 + b * 1.05) * (1 - .34 * damp) * (1 - .35 * w), q = (j * n + i) * 4; rgb.data.set([62 * k, 55 * k, 47 * k, 255], q); const r = lerp(lerp(.97, .84, damp), .17, w) * 255; ro.data.set([0, r, 0, 255], q); }
    const big = (d, f) => cv(1024, 1024, (c, W) => { const s = cv(n, n, q => q.putImageData(d, 0, 0)); c.drawImage(s, 0, 0, W, W); f?.(c, W); });
    const a = big(rgb, (c, W) => { for (let i = 0; i < 15000; i++) { const x = R() * W, y = R() * W; if (water[(y / 2 | 0) * n + (x / 2 | 0)] > .1) continue; const k = 22 + R() * 74, s = 1 + R() * R() * 2.6; c.fillStyle = `rgba(${k * 1.05},${k * .97},${k * .88},${.3 + R() * .5})`; c.fillRect(x, y, s, s); } }), r = big(ro);
    return [K.shared(tex(a)), K.shared(tex(r, false))];
  })();
  // the sign over the door: a skull with six arms, after the comics' emblem, cut out of steel
  const emblem = () => once('emblem', () => tex(cv(512, 512, (c, W) => { c.clearRect(0, 0, W, W); c.translate(256, 256); c.strokeStyle = c.fillStyle = '#c9cbc8'; c.lineWidth = 16; c.beginPath(); c.arc(0, 0, 238, 0, TAU); c.stroke(); c.lineCap = 'round'; for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, k = i % 3, a0 = [.15, .75, 1.3][k]; for (let u = 0; u < 60; u++) { const q = u / 59, r = 62 + q * (118 - k * 6), a = a0 + Math.sin(q * 3.1) * (.5 - k * .12) - q * q * [.55, .3, .1][k], hook = q > .72 ? (q - .72) * 1.9 : 0, x = s * (Math.cos(a - hook) * r), y = Math.sin(a - hook) * r + 26; c.beginPath(); c.arc(x, y, 20 * (1 - q * .72), 0, TAU); c.fill(); } } c.beginPath(); c.ellipse(0, -58, 76, 84, 0, 0, TAU); c.fill(); c.fillRect(-42, 0, 84, 48); c.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 31, -44, 22, 25, s * .3, 0, TAU); c.fill(); } c.beginPath(); c.moveTo(0, -18); c.lineTo(-10, 4); c.lineTo(10, 4); c.fill(); for (const x of [-24, -8, 8, 24]) c.fillRect(x - 2, 16, 4, 30); })));
  // a spruce, seen from the side, and one of its boughs from above
  const needles = (c, x, y, a, L, w, R, k) => { for (let i = 0; i < L / 2.2; i++) { const q = i * 2.2 / L, px = x + Math.cos(a) * q * L, py = y + Math.sin(a) * q * L + q * q * L * .12, s = w * (1 - q * .75), g = k * (.7 + R() * .6); c.strokeStyle = `rgb(${30 * g},${46 * g},${36 * g})`; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a + d * 1.0) * s, py + Math.sin(a + d * 1.0) * s + s * .3); c.stroke(); } } };
  const spruce = () => once('spruce', () => tex(cv(256, 512, (c, W, H) => { const R = rng(71); c.lineWidth = 1.7; c.strokeStyle = '#2a221b'; c.fillStyle = '#2a221b'; c.fillRect(W / 2 - 3, 20, 6, H - 20); for (let y = H - 26; y > 8;) { const u = 1 - y / H, L = (1 - u) * 118 + 5; for (let k = 0; k < 3; k++) for (const s of [-1, 1]) needles(c, W / 2, y + R() * 9, s > 0 ? .3 + R() * .2 : PI - .3 - R() * .2, L * (.62 + R() * .42), 9 + 5 * (1 - u), R, .62 + R() * .7); y -= 10 + (1 - u) * 5; } })));
  const bough = () => once('bough', () => tex(cv(256, 128, (c, W, H) => { const R = rng(17); c.lineWidth = 1.9; for (const [a, L, k] of [[0, 246, 1.1], [.42, 120, .95], [-.42, 120, .95], [.3, 170, 1], [-.3, 170, 1]]) needles(c, a ? 40 : 4, H / 2, a, L, 25, R, k); })));

  // ------------------------------------------------------------------ the land
  const hash = (x, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = q => q * q * (3 - 2 * q), u = f(x - i), w = f(z - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), w); };
  const fbm = (x, z, o = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * noise(x, z); t += a; a *= .5; x = x * 2.03 + 11; z = z * 2.03 + 7; } return s / t; };
  const ridge = (x, z, o = 6) => { let s = 0, a = .5, t = 0, w = 1; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(noise(x, z) * 2 - 1); s += a * n * n * w; t += a; w = Math.min(1, n * 1.6); a *= .52; x = x * 2.07 + 31; z = z * 2.07 + 17; } return s / t; };
  const roadX = z => 10 * Math.sin(Math.max(0, z - 70) / 55) * sm(70, 130, z);
  function land(x, z) {
    const dx = Math.max(0, Math.abs(x) - 96), dz = Math.max(0, z - 74, -184 - z), d = Math.hypot(dx, dz), way = z > 60 ? sm(4, 34, Math.abs(x - roadX(z))) : 1, vale = z > 0 ? lerp(1, sm(60, 700, Math.abs(x)), .75) : 1;
    return way * (sm(0, 140, d) * fbm(x / 60 + 3, z / 60) * 26 + sm(20, 420, d) * fbm(x / 190, z / 190 + 5) * 120 * vale) + d * .015 * way + sm(300, 1500, d) * (90 + ridge(x / 1500 + 2.3, z / 1500 + .7) * 900 + ridge(x / 430 + 9, z / 430 + 4, 5) * 330) * (.35 + .65 * vale);
  }
  function terrain(S) {
    const rings = 120, n = 200, p = [], ix = [], cx = 0, cz = -40; for (let j = 0; j <= rings; j++) { const r = 60 * Math.pow(62, j / rings); for (let i = 0; i < n; i++) { const a = i / n * TAU, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, y = land(x, z); p.push(x, y < .3 ? y - .06 : y, z); } }
    for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    const m = new T.MeshStandardMaterial({ roughness: .97 }); m.customProgramCacheKey = () => 'hydra-land';
    // woods up to the tree line, then rock with snow wherever it is not too steep to lie
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vWn = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vWn; float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); } float fb(vec2 p) { return n2(p) * .5 + n2(p * 2.1 + 5.) * .28 + n2(p * 4.3 + 9.) * .15 + n2(p * 9.1) * .07; }`)
        .replace('#include <color_fragment>', `float sl = normalize(vWn).y, side = smoothstep(.75, .45, sl), q = fb(vW.xz * .02), f = mix(fb(vW.xz * .09), fb(vec2(vW.x + vW.z * .8, vW.y) * .07), side); vec3 floorC = mix(vec3(.052, .044, .032), vec3(.03, .036, .024), f), wood = vec3(.012, .02, .017) * (.45 + 1.3 * f * smoothstep(.2, .7, n2(vW.xz * .22 + vW.y * .1)) * 2.), rock = mix(vec3(.05, .052, .058), vec3(.13, .13, .135), fb(vec2(vW.x + vW.z * .8, vW.y * 1.7) * .04));
          float far = smoothstep(120., 230., length(vW.xz - vec2(0., -40.))), line = 210. + (q - .5) * 190.; vec3 c = mix(floorC, wood, far); c = mix(c, rock, smoothstep(line - 40., line + 60., vW.y)); float snow = smoothstep(line - 30., line + 150., vW.y + f * 60.) * smoothstep(.46, .74, sl + (f - .5) * .55); c = mix(c, vec3(.62, .68, .78), snow * (.8 + .2 * f)); diffuseColor.rgb = c;`); };
    const o = new T.Mesh(g, m); o.name = 'Mountains'; o.receiveShadow = false; o.userData.keep = o.userData.noContact = true; o.frustumCulled = false; S.add(o);
    const [a, r] = yard(), G = new T.PlaneGeometry(210, 350, 1, 1); G.rotateX(-PI / 2); G.translate(0, 0, -15); { const q = G.attributes.position, u = G.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, q.getX(i) / TILE, q.getZ(i) / TILE); }
    const f = new T.Mesh(G, new T.MeshStandardMaterial({ map: a, roughnessMap: r, bumpMap: a, bumpScale: .09, roughness: 1 })); f.name = 'Yard'; f.receiveShadow = true; f.userData.keep = true; S.add(f);
  }
  function forest(S, few) {
    const R = rng(1943), M = new T.Matrix4(), Q = new T.Quaternion(), Y = V(0, 1, 0), near = [], mid = [];
    for (let i = 0; i < 90000 && near.length + mid.length < (few ? 1500 : 3400); i++) { const a = R() * TAU, r = 90 + Math.pow(R(), 1.6) * 640, x = Math.sin(a) * r, z = -40 + Math.cos(a) * r; if (Math.abs(x) < 97 && z < 76 && z > -186 || z > 60 && Math.abs(x - roadX(z)) < (z < 130 ? 17 : 8) || fbm(x / 34, z / 34, 2) < .32) continue; const y = land(x, z); if (y > 260) continue; const h = (10 + R() * 13) * (y > 170 ? .7 : 1), e = [x, y - .2, z, h, R() * 6, .7 + R() * .6]; (Math.hypot(x - 5, z - 52) < (few ? 60 : 105) && near.length < 210 ? near : mid).push(e); }
    const make = (g, map, L, name, cast) => { const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ map, alphaTest: .42, side: T.DoubleSide, roughness: .95 }), L.length); L.forEach(([x, y, z, h, ry, k], i) => { m.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromAxisAngle(Y, ry), V(h, h, h))); m.setColorAt(i, C('#ffffff').multiplyScalar(k)); }); m.name = name; m.castShadow = cast; m.receiveShadow = cast; m.userData.keep = m.userData.noContact = true; m.frustumCulled = false; S.add(m); };
    const cards = L => { const p = [], n = [], u = []; for (const { q, N } of L) for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); n.push(...N); u.push([0, 1, 1, 0][i], [0, 0, 1, 1][i]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); return g; };
    const cross = (k, w = .27) => [...Array(k)].map((_, i) => { const a = i / k * PI, x = Math.cos(a) * w, z = Math.sin(a) * w; return { q: [[-x, 0, -z], [x, 0, z], [x, 1, z], [-x, 1, -z]], N: [-Math.sin(a) * .4, .7, Math.cos(a) * .4] }; });
    make(cards(cross(3)), spruce(), mid, 'Spruces', false);
    // the near ones have whorls of boughs that droop
    const W = cross(2, .2), B = rng(8); const boughs = []; for (let j = 0; j < 13; j++) { const y = .1 + j / 13 * .84, L = (1 - y) * .27 + .015, k = 8; for (let i = 0; i < k; i++) { const a = (i + j * .5 + B() * .5) / k * TAU, dx = Math.sin(a), dz = Math.cos(a), l = L * (.8 + B() * .4), w = l * .27; boughs.push({ q: [[-dz * w * .5, y + .012, dx * w * .5], [dx * l - dz * w, y - l * .42, dz * l + dx * w], [dx * l + dz * w, y - l * .42, dz * l - dx * w], [dz * w * .5, y + .012, -dx * w * .5]], N: [dx * .5, .8, dz * .5] }); } }
    // boughs carry the picture along their length
    const gb = cards(boughs); { const u = gb.attributes.uv; for (let i = 0; i < u.count; i++) { const k = i % 6, c = [0, 1, 2, 0, 2, 3][k]; u.setXY(i, [0, 1, 1, 0][c], [0, 0, 1, 1][c]); } }
    make(cards(W), spruce(), near, 'Near spruces', true); make(gb, bough(), near, 'Boughs', true);
  }

  // ------------------------------------------------------------------ buildings
  const stone = (map, o = {}) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .04, roughness: .92, ...o });
  function glass(blue, k) { const [a, e] = panes(blue), m = new T.MeshStandardMaterial({ map: a, emissiveMap: e, emissive: C('#ffffff'), emissiveIntensity: k, roughness: .25, metalness: .3, side: T.DoubleSide }); m.name = blue ? 'blue windows' : 'windows'; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (!gl_FrontFacing) totalEmissiveRadiance *= .04; totalEmissiveRadiance *= vColor.r;'); }; m.customProgramCacheKey = () => 'hydra-glass'; return m; }
  // straight members welded into one piece: [from, to, width, depth]
  function frame(L) {
    const P = [], N = [], U = [], g = new T.BoxGeometry(1, 1, 1).toNonIndexed(), a = g.attributes, m = new T.Matrix4(), q = new T.Quaternion(), v = V(), Y = V(0, 1, 0);
    for (const [s, e, w = .2, d = w] of L) { const A = V(...s), B = V(...e), D = B.clone().sub(A), l = D.length(); m.compose(A.clone().add(B).multiplyScalar(.5), q.setFromUnitVectors(Y, D.normalize()), V(w, l, d)); for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyQuaternion(q); N.push(v.x, v.y, v.z); U.push(a.uv.getX(i) * w, a.uv.getY(i) * l); } }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return o;
  }
  // A plain building on a rectangle, with windows: [face, along, sill, width, height]. Faces: s, n, e, w; along from the face's left as seen from outside.
  function block(B, M, { x0, x1, z0, z1, h, thick = .5, holes = [], roofMat, hold = .5, cell = 1.9, uv = 4, top = .5, roof = true }) {
    const F = { s: [[x0, z1], [x1, z1]], n: [[x1, z0], [x0, z0]], e: [[x1, z1], [x1, z0]], w: [[x0, z0], [x0, z1]] };
    for (const f in F) { const [a, b] = F[f], L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = s => [lerp(a[0], b[0], s / L), lerp(a[1], b[1], s / L)], H = holes.filter(q => q[0] === f).sort((p, q) => p[1] - q[1]); let s = 0; const wall = (s0, s1, y0, y1, o) => s1 - s0 > .02 && y1 - y0 > .02 && B.wall(M.wall, { a: at(s0), b: at(s1), y0, y1, thick, cell, hold, uv, ...o });
      for (const [, u, y, w, k, kind] of H) { wall(s, u, 0, h + top); wall(u, u + w, 0, y); wall(u, u + w, y + k, h + top); if (kind !== 'open') B.panel(kind || M.glass, (() => { const p = at(u), q = at(u + w), nx = (b[1] - a[1]) / L * -.18 * -1, nz = (b[0] - a[0]) / L * -.18; return [[p[0] - nx * 0 + (f === 'e' ? -.2 : f === 'w' ? .2 : 0), y, p[1] + (f === 's' ? -.2 : f === 'n' ? .2 : 0)], [q[0] + (f === 'e' ? -.2 : f === 'w' ? .2 : 0), y, q[1] + (f === 's' ? -.2 : f === 'n' ? .2 : 0)], [q[0] + (f === 'e' ? -.2 : f === 'w' ? .2 : 0), y + k, q[1] + (f === 's' ? -.2 : f === 'n' ? .2 : 0)], [p[0] + (f === 'e' ? -.2 : f === 'w' ? .2 : 0), y + k, p[1] + (f === 's' ? -.2 : f === 'n' ? .2 : 0)]]; })(), { thick: .06, hold: .02, jag: .12, cell: 1.2, uv: [Math.min(w, 3), k], fall: 'down', dim: .96 }); s = u + w; } wall(s, L, 0, h + top); }
    if (roof) B.panel(roofMat || M.wall, [[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]], { thick: .35, cell: 2.6, hold: .38, fall: 'down', uv });
  }

  const HALL = { w: 23, z0: -22, bay: 8, n: 17, eave: 14, rise: 7.2 }, arc = x => HALL.eave + HALL.rise * (1 - (x / HALL.w) ** 2);
  function hall(S, k) {
    const { w: W, z0: Z, bay, n, eave } = HALL, end = Z - bay * n, conc = stone(concrete()), steel = new T.MeshStandardMaterial({ color: '#3b4043', roughness: .55, metalness: .6 }), roof = stone(plate(), { color: '#6d7072', roughness: .6, metalness: .35 }), hot = glass(false, 1.25), blue = glass(true, 1.1);
    const B = RUIN.structure(S, { name: 'Hall', seed: 11, hits: [{ at: [-18, 8, -24], r: 15 }, { at: [-6, 20, -52], r: 24 }, { at: [22, 9, -80], r: 17 }] });
    // sides: a buttress, a sill, a tall window and a lintel to each bay
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const z1 = Z - i * bay, z2 = z1 - bay, a = z => [s * W, z], ab = (p, q) => s > 0 ? { a: a(p), b: a(q) } : { a: a(q), b: a(p) }, deep = i > 9, pan = (y0, y1, p, q, o) => B.wall(conc, { ...ab(p, q), y0, y1, thick: .5, cell: 2, hold: .5, ...o });
      B.part(conc, frame([[[s * (W + .4), 0, z1], [s * (W + .4), 11, z1], 1.5, 1.1], [[s * (W + .1), 11, z1], [s * (W + .1), eave + .3, z1], .9, 1.1]]), { hold: .82, out: [s, 0], fall: 'out' });
      pan(0, 2.6, z1, z2); pan(12, eave, z1, z2); pan(2.6, 12, z1, z1 - 1.3); pan(2.6, 12, z2 + 1.3, z2);
      const p = ab(z1 - 1.3, z2 + 1.3), x = s * (W - .25); for (let e = 0; e < 2; e++) { const q = f => [x, lerp(p.a[1], p.b[1], f)], [A0, A1] = q(e / 2), [B0, B1] = q((e + 1) / 2); B.panel(deep ? blue : hot, [[A0, 2.6, A1], [B0, 2.6, B1], [B0, 12, B1], [A0, 12, A1]], { thick: .06, nx: 1, ny: 5, jag: .1, hold: .04, uv: [bay / 2 - 1.3, 4.7], fall: 'out', dim: .96, tint: 1.05 - .35 * hash(i, s + e * 3) }); } }
    // roof: strips of plate over curved trusses, glass along the crown
    const m = 10; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const xa = lerp(-W, W, j / m), xb = lerp(-W, W, (j + 1) / m), ya = arc(xa) + .25, yb = arc(xb) + .25, z1 = Z - i * bay, z2 = z1 - bay, top = j === 4 || j === 5; B.panel(top ? (i > 9 ? blue : hot) : roof, [[xa, ya, z1], [xb, yb, z1], [xb, yb, z2], [xa, ya, z2]], top ? { thick: .06, nx: 1, ny: 2, hold: .06, fall: 'down', uv: [4.6, 4], tint: .75, dim: .96 } : { thick: .12, cell: 2.7, hold: .36, fall: 'down', uv: 4 }); }
    for (let i = 0; i <= n; i++) { const z = Z - i * bay - (i ? 0 : .8), L = [], q = 12; for (let j = 0; j < q; j++) { const xa = lerp(-W, W, j / q), xb = lerp(-W, W, (j + 1) / q), low = x => arc(x) - 1.5 * (1 - (x / W) ** 4) - .1; L.push([[xa, arc(xa), z], [xb, arc(xb), z], .22, .26], [[xa, low(xa), z], [xb, low(xb), z], .2, .22], [[xa, low(xa), z], [xb, arc(xb), z], .1], [[xb, arc(xb), z], [xb, low(xb), z], .1]); } L.push([[-W, eave - .2, z], [W, eave - .2, z], .07]); for (const s of [-1, 0, 1]) L.push([[s * 11, eave - .2, z], [s * 11, arc(11 * s) - 1.4, z], .06]); B.part(steel, frame(L), { hold: .8, fall: 'down' });
      for (const s of [-1, 1]) B.part(steel, frame([[[s * 21.2, 0, z], [s * 21.2, 12.4, z], .5, .42], [[s * 21.2, 12.4, z], [s * 22.6, 12.4, z], .4]]), { hold: 1, out: [-s, 0] }); }
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) B.part(steel, frame([[[s * 20.8, 11.6, Z - i * bay], [s * 20.8, 11.6, Z - (i + 1) * bay], .3, .7], [[s * 11, eave + 1.6, Z - i * bay], [s * 11, eave + 1.6, Z - (i + 1) * bay], .14]]), { hold: .9, fall: 'down' });
    // front: the door between two pylons, the arch above it, and a panel each side
    const front = (x0, x1, y0, ya, yb, o) => B.panel(conc, [[x0, y0, Z], [x1, y0, Z], [x1, yb, Z], [x0, ya, Z]], { thick: .6, cell: 2, hold: .5, ...o }), D = 9.5, P = 13.6;
    for (const s of [-1, 1]) { const a = s < 0 ? -W : P, b = s < 0 ? -P : W, wa = s < 0 ? -21.6 : 15.4, wb = wa + 6.2; front(a, wa, 0, eave, eave); front(wb, b, 0, eave, eave); front(wa, wb, 0, 3, 3); front(wa, wb, 11.6, eave, eave); for (const e of [0, 1]) B.panel(hot, [[wa + e * 3.1, 3, Z - .25], [wa + e * 3.1 + 3.1, 3, Z - .25], [wa + e * 3.1 + 3.1, 11.6, Z - .25], [wa + e * 3.1, 11.6, Z - .25]], { thick: .06, nx: 1, ny: 5, jag: .1, hold: .04, uv: [3.1, 4.3], dim: .96 });
      for (let j = 0; j < 4; j++) { const x0 = lerp(a, b, j / 4), x1 = lerp(a, b, (j + 1) / 4); front(x0, x1, eave, Math.max(eave + .1, arc(x0) + 1), Math.max(eave + .1, arc(x1) + 1)); }
      const p0 = s < 0 ? -P : D, p1 = s < 0 ? -D : P, f = -19.4, H = 24.5, pil = (c, y1 = H) => B.panel(conc, c, { thick: .6, cell: 2.1, hold: .74 }); pil([[p0, 0, f], [p1, 0, f], [p1, H, f], [p0, H, f]]); pil([[p1, 0, f], [p1, 0, -26], [p1, H, -26], [p1, H, f]]); pil([[p0, 0, -26], [p0, 0, f], [p0, H, f], [p0, H, -26]]); pil([[p1, 14, -26], [p0, 14, -26], [p0, H, -26], [p1, H, -26]]); pil([[p0, H, f], [p1, H, f], [p1, H, -26], [p0, H, -26]]); }
    for (let j = 0; j < 6; j++) { const x0 = lerp(-D, D, j / 6), x1 = lerp(-D, D, (j + 1) / 6); front(x0, x1, 11, arc(x0) + 1, arc(x1) + 1, { hold: .72, thick: .8 }); } B.part(steel, frame([[[-D, 11, Z + .35], [D, 11, Z + .35], .5, .7]]), { hold: .9 });
    for (let j = 0; j < 12; j++) { const x0 = lerp(W, -W, j / 12), x1 = lerp(W, -W, (j + 1) / 12); B.panel(conc, [[x0, 0, end], [x1, 0, end], [x1, arc(x1) + .3, end], [x0, arc(x0) + .3, end]], { thick: .5, cell: 2.6, hold: .6 }); }
    // the sign comes down with the first piece of the wall it hangs on
    const sign = new T.PlaneGeometry(6.4, 6.4), on = B.parts.filter(e => Math.abs(e.c.x) < 3 && Math.abs(e.c.y - 16.7) < 3 && Math.abs(e.c.z - Z) < 1 && e.m === conc); sign.translate(0, 16.7, Z + .25);
    // the west pylon is down before Bucky sets out; the steel post inside it still carries the arch
    for (const e of B.parts) if (e.m === conc && e.c.x < -9 && e.c.x > -14.5 && e.c.z > -26.8) e.thr = Math.min(e.thr, .5); B.part(steel, frame([[[-10, 0, Z + .35], [-10, 11.2, Z + .35], .42, .5], [[-10, 7.6, Z + .35], [-6.4, 11, Z + .35], .16]]), { hold: .9 });
     B.part(new T.MeshStandardMaterial({ name: 'emblem', map: emblem(), alphaTest: .5, roughness: .4, metalness: .8, side: T.DoubleSide }), sign, { thr: Math.min(...on.map(e => e.thr)), out: [0, 1] }); B.finish();
    // floor
    const g = new T.PlaneGeometry(W * 2, bay * n); g.rotateX(-PI / 2); g.translate(0, .04, (Z + end) / 2); { const q = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, q.getX(i) / 4, q.getZ(i) / 4); }
    const f = new T.Mesh(g, new T.MeshStandardMaterial({ map: concrete(), color: '#6b6863', roughness: .5 })); f.receiveShadow = true; f.name = 'Hall floor'; f.userData.keep = true; S.add(f);
    k.small(); for (const s of [-1, 1]) for (let z = -28; z > end + 4; z -= 5) k.slab('#8f7a2c', s * 3.6, z, .16, 3.4, 0, .06); for (const s of [-1, 1]) k.slab('#7d7a72', s * 3.6, (Z + end) / 2, .05, bay * n - 8, 0, .058); k.big();
    return B;
  }

  // ------------------------------------------------------------------ what the hall makes
  // A finned bomb case with a lit band, drawn once and laid on every cradle of the belts.
  function bombs(S) {
    const pts = [[0, -1.05], [.1, -1.04], [.2, -.8], [.3, -.4], [.34, 0], [.34, .45], [.3, .75], [.2, .98], [.08, 1.1], [0, 1.12]].map(p => new T.Vector2(...p)), body = new T.LatheGeometry(pts, 16).toNonIndexed(), P = [...body.attributes.position.array], N = [...body.attributes.normal.array], fin = frame([0, 1, 2, 3].map(i => { const a = i * PI / 2 + PI / 4; return [[Math.cos(a) * .27, -1.25, Math.sin(a) * .27], [Math.cos(a) * .27, -.62, Math.sin(a) * .27], .32 * Math.abs(Math.cos(a)) + .02, .32 * Math.abs(Math.sin(a)) + .02]; }).map(([s, e]) => [s, e, .05, .34]));
    const all = frame([...[0, 1, 2, 3].map(i => { const a = i * PI / 2; return [[Math.cos(a) * .22, -1.22, Math.sin(a) * .22], [Math.cos(a) * .22, -.62, Math.sin(a) * .22], i % 2 ? .03 : .4, i % 2 ? .4 : .03]; })]); P.push(...all.attributes.position.array); N.push(...all.attributes.normal.array); fin.dispose();
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.rotateX(PI / 2); const band = new T.CylinderGeometry(.352, .352, .1, 16, 1, true); band.rotateX(PI / 2); band.translate(0, 0, .24);
    const L = []; for (const x of [-9, 9]) for (let i = 0; i < 34; i++) L.push([x, i]); const mk = (geo, m, name) => { const o = new T.InstancedMesh(geo, m, L.length); o.name = name; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.keep = o.userData.dynamic = o.userData.noContact = true; S.add(o); return o; };
    const a = mk(g, new T.MeshStandardMaterial({ color: '#4c5355', roughness: .32, metalness: .8 }), 'Bomb cases'), b = mk(band, new T.MeshBasicMaterial({ color: C('#7fd4ff').multiplyScalar(2.2) }), 'Lit bands'), M = new T.Matrix4(), span = 108; b.castShadow = false;
    // the belts creep on through it all, the west one towards the door
    S.up(t => { L.forEach(([x, i], j) => { const u = mod(i / 34 * span + t * .55, span), z = x < 0 ? -146 + u : -38 - u; M.makeTranslation(x, 1.62, z); a.setMatrixAt(j, M); b.setMatrixAt(j, M); }); a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; });
  }
  function works(k, R) {
    const iron = '#2f3437', steel = '#565d60', dark = '#1b1e20', oil = '#24282a';
    for (const x of [-9, 9]) { // belts
      for (const s of [-1, 1]) { k.box('metal', iron, x + s * .62, .92, -92, .14, .24, 110); k.box('metal', steel, x + s * .72, 1.16, -92, .05, .05, 110); } k.box('matte', '#101112', x, 1.06, -92, 1.06, .05, 109.6);
      for (let z = -38; z > -147; z -= 2.75) { for (const s of [-1, 1]) k.box('metal', iron, x + s * .62, 0, z, .12, .94, .12); k.box('metal', iron, x, .4, z, 1.2, .07, .07); }
      k.small(); for (let z = -38; z > -147; z -= .92) k.cyl('metal', '#7a8184', x - .56, 1.0, z, .055, 1.12, 6, 0, -PI / 2); k.big();
      // hoods with lamps over the benches, control posts beside
      for (let z = -46; z > -146; z -= 15) { k.box('metal', oil, x, 3.4, z, 2.2, .1, 5.4); for (const s of [-1, 1]) { k.rod('metal', iron, [x + s * 1, 3.5, z], [x + s * 1, 11, z], .025, 4); k.box('metal', oil, x + s * 1.05, 3.16, z, .06, .26, 5.4); } k.glow('#bfe6ff', x, 3.34, z, .16, .05, 4.6, 2.2); const s = Math.sign(x), X = x - s * 1.7; k.box('paint', '#3d4643', X, 0, z + 4, .5, 1.25, .42); k.box('metal', dark, X, 1.25, z + 4, .56, .3, .5, 0, -.35); k.glow('#ff5a3a', X - .12, 1.5, z + 4.2, .07, .07, .05, 2); k.glow('#7fd4ff', X + .12, 1.5, z + 4.2, .07, .07, .05, 2); } }
    // presses, lathes and furnaces along the walls
    let i = 0; for (const s of [-1, 1]) for (let z = -34; z > -140; z -= 9.5, i++) { const x = s * 17; k.push(x, 0, z, s > 0 ? -PI / 2 : PI / 2); const kind = i % 4;
      if (kind === 0) { for (const q of [-1.35, 1.35]) k.box('paint', '#36413d', q, 0, 0, .7, 5.4, 1.7); k.box('paint', '#2c3532', 0, 4.4, 0, 3.6, 1.5, 1.9); k.box('metal', steel, 0, .9, 0, 2.1, .5, 1.5); k.box('metal', '#767e81', 0, 2.5, 0, 1.7, .55, 1.3); for (const q of [-.5, .5]) k.cyl('metal', '#9aa3a6', q, 3, 0, .15, 1.5, 10); k.box('paint', '#36413d', 0, 0, 0, 2.2, .9, 1.7); k.cyl('metal', iron, 1.95, 3.2, .3, .75, .26, 18, 0, -PI / 2); k.box('paint', '#8f7a2c', 0, 4.5, .97, 3.2, .16, .03); }
      else if (kind === 1) { k.box('paint', '#39443f', 0, 0, 0, 4.4, .95, 1.1); k.box('paint', '#2f3936', -1.7, .95, 0, 1, 1.2, 1.1); k.box('metal', steel, .5, .95, 0, 3.2, .18, .7); k.cyl('metal', '#8b9396', -1.1, 1.5, 0, .3, .28, 14, 0, -PI / 2); k.cyl('metal', '#a2aaad', -.85, 1.5, 0, .13, 2.4, 10, 0, -PI / 2); k.box('metal', steel, .9, 1.1, .1, .7, .4, .9); k.box('paint', '#39443f', 1.75, .95, 0, .5, .85, .8); for (const q of [.7, 1.15]) k.cyl('metal', '#8b9396', q, 1.0, .62, .14, .05, 10, PI / 2); }
      else if (kind === 2) { k.cyl('paint', '#2d3331', 0, .7, 0, 1.25, 3.6, 18); for (const y of [.8, 2.2, 3.9]) k.cyl('metal', steel, 0, y, 0, 1.3, .12, 18); k.cyl('metal', iron, 0, 4.3, 0, .45, 6.6, 12); for (const a of [.8, 2.4, 3.9, 5.5]) k.box('metal', iron, Math.cos(a), 0, Math.sin(a), .2, .75, .2); k.cyl('metal', '#8b9396', 0, 1.7, 1.2, .42, .16, 16, PI / 2); k.glow('#ff8a3a', 0, 1.6, 1.38, .34, .34, .03, 2.4); for (const q of [-.55, .55]) k.cyl('metal', '#c9c4b2', q, 2.95, 1.12, .16, .08, 12, PI / 2); }
      else { for (let q = 0; q < 4; q++) { k.box('paint', '#31393b', q * 1.02 - 1.53, 0, 0, .98, 2.5, .85); k.box('metal', dark, q * 1.02 - 1.53, 1.5, .44, .7, .5, .03); for (const e of [-.2, .2]) k.cyl('metal', '#d2ccba', q * 1.02 - 1.53 + e, 1.75, .44, .11, .05, 10, PI / 2); k.glow(q % 2 ? '#7fd4ff' : '#ffb25a', q * 1.02 - 1.53, 1.3, .44, .3, .05, .03, 2); k.box('metal', '#15181a', q * 1.02 - 1.53, .25, .44, .7, .8, .02); } k.cyl('metal', iron, -1.5, 2.5, 0, .13, 7, 8); k.cyl('metal', iron, 1.2, 2.5, 0, .09, 7, 8); }
      k.pop(); }
    // pipes along the walls and lamps on the trusses
    for (const s of [-1, 1]) for (const [y, r, c] of [[9.4, .2, '#4a4f51'], [8.8, .12, '#5a3d30'], [10.1, .1, '#3d4a4f']]) k.cyl('metal', c, s * 21.7, y, -157, r, 134, 8, PI / 2);
    // racks of cells and crates
    for (let z = -50; z > -140; z -= 19) for (const s of [-1, 1]) { k.push(s * 5.6, 0, z + s * 4); for (const y of [.1, .8, 1.5]) { k.box('metal', iron, 0, y, 0, 1.1, .06, 2.4); for (let q = 0; q < 4; q++) { k.cyl('metal', '#3a4144', 0, y + .06, q * .55 - .83, .16, .46, 10); if (y > .5) k.cyl('lit', C('#6fcaff').multiplyScalar(2), 0, y + .2, q * .55 - .83, .165, .16, 10); } } for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('metal', iron, a * .52, 0, b * 1.16, .06, 2.1, .06); k.pop(); }
  }
  // travelling cranes, each with a load on its hook
  function cranes(k) { for (const [z, tx, c] of [[-70, 5, '#6d5a22'], [-112, -7, '#6d5a22']]) { for (const d of [-1, 1]) { k.box('paint', c, 0, 12.0, z + d * 1.1, 41.4, .9, .4); k.box('metal', '#2b2f31', 0, 12.95, z + d * 1.1, 41.4, .08, .12); } for (const s of [-1, 1]) k.box('paint', c, s * 20.6, 11.95, z, .7, .55, 3.2); k.box('metal', '#33383a', tx, 13.0, z, 2.2, .9, 2.6); k.cyl('metal', '#7c8487', tx - .8, 13.5, z, .32, 1.6, 12, 0, -PI / 2); for (const d of [-.25, .25]) k.rod('metal', '#8a9194', [tx + d, 13, z], [tx + d * .4, 7.6, z], .025, 5); k.box('paint', '#8f7a2c', tx, 7.0, z, .5, .65, .4); for (const d of [-1.3, 1.3]) k.rod('metal', '#6e767a', [tx, 7.05, z], [tx, 5.6, z + d], .02, 4); k.cyl('metal', '#454c4f', tx, 5.1, z - 2.1, .62, 4.2, 18, PI / 2); k.cone('metal', '#454c4f', tx, 5.1, z + 2.1, .62, 1.3, 18, PI / 2); for (const d of [-1.3, 0, 1.3]) k.cyl('metal', '#7c8487', tx, 5.1, z + d, .66, .12, 18, PI / 2); } }

  // Two galleries that face each other across the hall.
  const DECK = 8.2, GZ = -40;
  function gallery(k) {
    const iron = '#33383a', rail = '#5d6467'; for (const s of [-1, 1]) { const x0 = s * 5, x1 = s * 21, cx = (x0 + x1) / 2; k.box('metal', '#3e4447', cx, DECK - .1, GZ, 16, .1, 3); for (const d of [-1, 1]) k.box('metal', iron, cx, DECK - .5, GZ + d * 1.42, 16, .42, .16); for (let q = 0; q <= 8; q++) k.box('metal', iron, x0 + s * q * 2, DECK - .42, GZ, .12, .3, 2.8);
      k.small(); for (let q = 0; q < 53; q++) k.box('metal', '#22272a', x0 + s * (.15 + q * .3), DECK, GZ, .03, .02, 2.9); for (const d of [-1, 1]) { const gone = s < 0 && d < 0 ? 4.8 : 0;   // Steve has torn this end of the rail away
        for (const y of [.55, 1.08]) { k.box('metal', rail, cx + s * gone / 2, DECK + y, GZ + d * 1.44, 16 - gone, .05, .05); if (gone) k.rod('metal', rail, [x0 + s * gone, DECK + y, GZ - 1.44], [x0 + s * (gone - .55), DECK + y - .16, GZ - 1.44 - .5 * y], .025, 6); } k.box('metal', iron, cx, DECK, GZ + d * 1.46, 16, .14, .02); for (let q = gone ? 3 : 0; q <= 10; q++) k.box('metal', rail, x0 + s * q * 1.6, DECK, GZ + d * 1.44, .05, 1.1, .05); } k.big();
      for (const X of [s * 7.2, s * 14.2]) for (const d of [-1, 1]) { k.box('metal', iron, X, 0, GZ + d * 1.2, .28, DECK - .4, .28); k.rod('metal', iron, [X, DECK - 2.4, GZ + d * 1.2], [X + 2, DECK - .4, GZ + d * 1.2], .06, 5); } for (const X of [s * 7.2, s * 14.2]) k.rod('metal', iron, [X, .4, GZ - 1.2], [X, DECK - .6, GZ + 1.2], .05, 5);
      // stairs down along the wall side
      const S0 = [s * 18.6, GZ - 1.5]; for (let q = 0; q < 24; q++) k.box('metal', '#3e4447', S0[0], DECK - .34 - q * .335, S0[1] - .16 - q * .3, 1.3, .05, .3); for (const d of [-.68, .68]) { k.rod('metal', iron, [S0[0] + d, DECK - .1, S0[1]], [S0[0] + d, .1, S0[1] - 7.3], .09, 5); k.rod('metal', rail, [S0[0] + d, DECK + 1, S0[1]], [S0[0] + d, 1.2, S0[1] - 7.3], .03, 5); }
      k.box('metal', '#8f7a2c', x0 + s * .1, DECK + .02, GZ, .16, .02, 2.9); }
    // the lift Schmidt and Zola have left by, at the end of the east gallery
    k.push(19.4, 0, GZ - .2); for (const a of [-1.3, 1.3]) for (const b of [-1.2, 1.2]) k.box('metal', iron, a, 0, b, .18, 13.6, .18); for (let y = 1.6; y < 13; y += 2.2) { for (const b of [-1.2, 1.2]) k.box('metal', iron, 0, y, b, 2.6, .1, .08); k.box('metal', iron, 1.3, y, 0, .08, .1, 2.4); } k.box('metal', '#4a5053', 0, DECK - .1, 0, 2.5, .1, 2.3); k.box('metal', '#3a4043', 0, DECK + 2.6, 0, 2.5, .12, 2.3); k.small(); for (let q = 0; q < 12; q++) k.box('metal', rail, 1.22, DECK, q * .2 - 1.1, .03, 2.6, .03); k.glow('#ffd9a0', 0, DECK + 2.52, 0, .5, .06, .5, 2.4); k.big(); k.pop();
  }

  // The beam between them. It holds until Bucky is over, then parts in the middle: each half swings down on its gallery and drops.
  const PART = 18.7, HALF = 5.35;
  function beam(S) {
    const m = new T.MeshStandardMaterial({ color: '#5b5853', roughness: .6, metalness: .5 }), y = -.2, halves = [-1, 1].map(s => { const L = s < 0 ? 5.6 : 5.12, at = (x, h, z = 0) => [-s * x, h, z];
      const g = frame([[at(0, -.03), at(L, -.03), .42, .06], [at(0, -.37), at(L, -.37), .42, .06], [at(0, y), at(L, y), .05, .3], ...[.2, L - .45].map(x => [at(x, -.2, -.05), at(x + .3, -.2, -.05), .06, .26])]), o = new T.Mesh(g, m); o.name = 'Beam'; o.castShadow = o.receiveShadow = true; o.userData.keep = o.userData.dynamic = true; o.position.set(s * HALF, DECK, GZ); S.add(o); return [o, s, L]; });
    S.up(t => { const a = mod(t, LOOP) - PART; for (const [o, s, L] of halves) { const u = Math.max(0, a - (s > 0 ? .12 : 0)), swing = Math.min(u, 1), drop = Math.max(0, u - 1), h = Math.max(.42, DECK - 4.9 * drop * drop); o.position.y = h; o.rotation.z = s * Math.min(1.1 * swing * swing + 1.6 * drop, Math.asin(Math.min(1, (h - .4) / L))); } });
  }

  // Blue: tall cells that are being filled, and the machine at the end of the hall that fills them.
  const glowMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 w; varying vec3 n, e; void main() { w = uv; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 w; varying vec3 n, e; uniform float t, k; float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float s(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
      void main() { float f = abs(dot(normalize(n), normalize(e))), q = s(vec2(w.x * 14., w.y * 9. - t * .7)) * .6 + s(vec2(w.x * 30., w.y * 21. - t * 1.5)) * .4; gl_FragColor = vec4((vec3(.05, .32, .95) * (.3 + q) + vec3(.55, .9, 1.1) * smoothstep(.55, .95, q * f + .25)) * k * smoothstep(0., .5, f), 1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n }` });
  function machine(S, k) {
    const iron = '#2c3134', steel = '#626a6e', brass = '#7a6a48', add = (g, m, name) => { const o = new T.Mesh(g, m); o.name = name; o.userData.keep = o.userData.noContact = true; S.add(o); return o; }, tubes = [], m = glowMat();
    for (const z of [-92, -104, -116]) for (const x of [-3.9, 3.9]) { k.cyl('metal', iron, x, 0, z, 1.05, .9, 20); k.cyl('metal', iron, x, 6.4, z, 1.05, 1.1, 20); for (let y = .95; y < 6.4; y += .9) k.cyl('metal', steel, x, y, z, .84, .1, 20); for (let a = 0; a < 6; a++) k.box('metal', iron, x + Math.cos(a * PI / 3) * .86, .8, z + Math.sin(a * PI / 3) * .86, .1, 5.8, .1); k.cyl('metal', brass, x, 7.5, z, .3, 5.6, 12); k.rod('metal', '#3a3f42', [x, .5, z], [x * .4, .15, z - 5], .14, 7); const g = new T.CylinderGeometry(.62, .62, 5.5, 24, 1, true); g.translate(x, 3.65, z); tubes.push(g); }
    { const P = [], N = [], U = [], ix = []; for (const g of tubes) { const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) ix.push(i + o); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(ix); add(g, m, 'Cells filling').renderOrder = 4; }
    // the ring
    const Y = 6.6, Z = -146; for (const [r, w, c] of [[5.4, .75, iron], [4.4, .3, steel]]) { const n = 40; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; k.rod('metal', c, [Math.cos(a) * r, Y + Math.sin(a) * r, Z], [Math.cos(b) * r, Y + Math.sin(b) * r, Z], w, 10); } }
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; k.push(Math.cos(a) * 5.4, Y + Math.sin(a) * 5.4, Z, 0, 1, 0, a); k.box('metal', brass, 0, -.42, 0, 2.1, .84, 1.9); k.box('metal', iron, .7, -.55, 0, .3, 1.1, 2.1); k.pop(); k.rod('metal', steel, [Math.cos(a) * 4.3, Y + Math.sin(a) * 4.3, Z], [Math.cos(a) * 2.3, Y + Math.sin(a) * 2.3, Z + .7], .09, 6); k.rod('metal', steel, [Math.cos(a) * 2.3, Y + Math.sin(a) * 2.3, Z + .7], [Math.cos(a + .4) * 2.3, Y + Math.sin(a + .4) * 2.3, Z + .7], .12, 6); }
    for (const s of [-1, 1]) { k.box('metal', iron, s * 5, 0, Z, 2.4, 3.4, 3.4); k.box('metal', '#3a4043', s * 7.6, 0, Z + .6, 2.6, 4.6, 3); for (let q = 0; q < 5; q++) k.box('metal', '#1a1d1f', s * 7.6, .7 + q * .7, Z + 2.12, 2, .4, .04); k.rod('metal', '#2b3033', [s * 8, 4.6, Z], [s * 3.9, 7, -118], .2, 8); k.cyl('metal', brass, s * 10.6, 0, Z + 1, .9, 7.4, 16); for (let y = .8; y < 7; y += 1.1) k.cyl('metal', steel, s * 10.6, y, Z + 1, 1.02, .16, 16); }
    k.box('metal', '#33393c', 0, 0, Z + 5.2, 11, .5, 3.4); k.box('metal', '#33393c', 0, 0, Z + 7.2, 9.6, .25, 1);
    // the desk in front, with its dials
    k.push(0, .5, Z + 5.4); for (const q of [-2.6, 0, 2.6]) { k.box('paint', '#3a4345', q, 0, 0, 2.3, 1, .8); k.box('metal', '#23282a', q, 1, .02, 2.3, .1, .9, 0, .5); k.small(); for (let e = 0; e < 6; e++) k.cyl('metal', '#d8d2c0', q - .85 + e * .34, 1.13, .16, .11, .03, 10, .5); for (let e = 0; e < 8; e++) k.glow(e % 3 ? '#7fd4ff' : '#ff9a4a', q - .9 + e * .25, 1.0, .5, .05, .05, .04, 2); k.big(); } k.pop();
    const core = add((() => { const g = new T.SphereGeometry(2.05, 32, 20); g.translate(0, Y, Z + .4); return g; })(), m, 'Core'); core.renderOrder = 4; const disc = add((() => { const g = new T.CircleGeometry(4.2, 48); g.translate(0, Y, Z - .3); return g; })(), m, 'Disc'); disc.renderOrder = 3;
    const lamps = [[0, Y, Z + 5, 3.6, 46], [0, 4.4, -103, 4, 34]].map(([x, y, z, i, d]) => { const l = new T.PointLight('#6cc4ff', i, d, 1.3); l.position.set(x, y, z); S.add(l); return [l, i]; });
    S.up(t => { m.uniforms.t.value = t; const q = 1 + .08 * Math.sin(t * 2.1) + .04 * Math.sin(t * 5.3); m.uniforms.k.value = .62 * q; for (const [l, i] of lamps) l.intensity = i * q; });
  }

  // ------------------------------------------------------------------ the cells: round cages in two rows under a walkway
  const CELL = { x0: -60, x1: -26, z0: -62, z1: -20, h: 7.2, r: 2.1, at: [] }; for (let j = 0; j < 5; j++) for (const s of [-1, 1]) CELL.at.push([-43 + s * 5.2, -29 - j * 6.4, s]);
  function cells(S, k, open) {
    const conc = stone(concrete(), { color: '#d8d6cf' }), dim = glass(false, .5), B = RUIN.structure(S, { name: 'Cell block', seed: 23, hits: [{ at: [-24, 7, -34], r: 13 }, { at: [-58, 7, -60], r: 9 }] }), hole = [['s', 14.6, 0, 4.8, 4.2, 'open']]; for (let i = 0; i < 6; i++) hole.push(['w', 3 + i * 6.6, 4.8, 2.4, 1.3], ['e', 3 + i * 6.6, 4.8, 2.4, 1.3]); for (const x of [3, 8.6, 23.6, 28.6]) hole.push(['s', x, 4.4, 2.4, 1.5]);
    block(B, { wall: conc, glass: dim }, { ...CELL, holes: hole, hold: .55 }); B.finish();
    const g = new T.PlaneGeometry(33.4, 41.4); g.rotateX(-PI / 2); g.translate(-43, .05, -41); { const q = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, q.getX(i) / 4, q.getZ(i) / 4); } const f = new T.Mesh(g, new T.MeshStandardMaterial({ map: concrete(), color: '#77736b', roughness: .62 })); f.receiveShadow = true; f.name = 'Cell floor'; f.userData.keep = true; S.add(f);
    // bars: everything but the doors in one draw
    const iron = '#3b4144', H = 3.3, N = 30, D = 6, gap = TAU / N, bar = new T.CylinderGeometry(.03, .03, 1, 6), M = new T.Matrix4(), Q = new T.Quaternion(), L = []; const metal = new T.MeshStandardMaterial({ color: iron, roughness: .45, metalness: .75 });
    k.small(); for (const [x, z, s] of CELL.at) { const face = s > 0 ? -PI / 2 : PI / 2; for (let i = 0; i < N; i++) { const a = face + (i - D / 2 + .5) * gap; if (i >= D) L.push([V(x + Math.sin(a) * CELL.r, H / 2, z + Math.cos(a) * CELL.r), null, H]); }
      for (const y of [.06, 1.65, H]) for (let i = y > 3 ? 0 : D; i < N + (y > 3 ? 0 : 0); i++) { const a = face + (i - D / 2) * gap, b = a + gap; k.rod('metal', iron, [x + Math.sin(a) * CELL.r, y, z + Math.cos(a) * CELL.r], [x + Math.sin(b) * CELL.r, y, z + Math.cos(b) * CELL.r], .04, 5); }
      for (let q = -6; q <= 6; q++) { const d = q * .32, l = Math.sqrt(Math.max(0, CELL.r ** 2 - d * d)); L.push([V(x + d, H, z), V(0, 0, 1), l * 2]); } k.cyl('matte', '#5b5852', x, .03, z, CELL.r + .16, .07, 28); k.box('matte', '#4b4234', x + s * 1.15, .1, z, .8, .38, 1.9); k.box('matte', '#6b6350', x + s * 1.15, .48, z, .74, .08, 1.8); }
    const bars = new T.InstancedMesh(bar, metal, L.length); L.forEach(([p, d, l], i) => bars.setMatrixAt(i, M.compose(p, d ? Q.setFromUnitVectors(V(0, 1, 0), d) : Q.identity(), V(1, l, 1)))); bars.name = 'Bars'; bars.castShadow = bars.receiveShadow = true; bars.frustumCulled = false; bars.userData.keep = bars.userData.noContact = true; S.add(bars);
    // walkway over the lids, its rails and stair, lamps on chains
    for (const s of [-1, 1]) { k.big(); k.box('metal', '#41484b', -43 + s * 5.2, H + .5, -42, 1.5, .08, 34); for (let z = -26; z > -59; z -= 6.4) k.box('metal', iron, -43 + s * 5.2, H + .1, z, 1.7, .4, .16); k.small(); for (const d of [-.74, .74]) { for (const y of [.5, 1]) k.box('metal', '#5d6467', -43 + s * 5.2 + d, H + .55 + y, -42, .04, .04, 34); for (let z = -25; z > -59; z -= 2.1) k.box('metal', '#5d6467', -43 + s * 5.2 + d, H + .55, z, .04, 1.02, .04); } }
    k.box('metal', '#41484b', -43, H + .5, -57, 9.2, .08, 1.5); for (let z = -28; z > -60; z -= 10) { k.rod('metal', '#222', [-43, 7.2, z], [-43, 5.4, z], .02, 4); k.cone('paint', '#39443f', -43, 5.2, z, .45, .3, 14); k.glow('#ffd49a', -43, 5.14, z, .2, .08, .2, 3); } k.big();
    // doors, hinged on their left-hand bar
    const G = [], door = (() => { const P = []; for (let i = 0; i < D; i++) { const a = (i + .5) * gap; P.push([[Math.sin(a) * CELL.r, .08, Math.cos(a) * CELL.r], [Math.sin(a) * CELL.r, H - .06, Math.cos(a) * CELL.r], .055]); } for (const y of [.1, 1.65, H - .08]) for (let i = 0; i < D; i++) { const a = i * gap, b = a + gap; P.push([[Math.sin(a) * CELL.r, y, Math.cos(a) * CELL.r], [Math.sin(b) * CELL.r, y, Math.cos(b) * CELL.r], .08]); } const a = (D - .6) * gap; P.push([[Math.sin(a) * CELL.r * 1.01, 1.5, Math.cos(a) * CELL.r * 1.01], [Math.sin(a) * CELL.r * 1.01, 1.85, Math.cos(a) * CELL.r * 1.01], .26, .14]); const g = frame(P); g.translate(0, 0, -CELL.r); return g; })();
    const doors = new T.InstancedMesh(door, metal, CELL.at.length); doors.name = 'Cell doors'; doors.castShadow = doors.receiveShadow = true; doors.frustumCulled = false; doors.userData.keep = doors.userData.dynamic = doors.userData.noContact = true; S.add(doors); const Y = V(0, 1, 0);
    CELL.at.forEach(([x, z, s], i) => { const a = (s > 0 ? -PI / 2 : PI / 2) - D / 2 * gap, hinge = V(x + Math.sin(a) * CELL.r, 0, z + Math.cos(a) * CELL.r); const set = v => { doors.setMatrixAt(i, M.compose(hinge, Q.setFromAxisAngle(Y, a - v), V(1, 1, 1))); doors.instanceMatrix.needsUpdate = true; }; set(0); G.push({ set, open: 1.75 + hash(i, 5) * .5, time: -6 + hash(i, 9) * 3, take: 1.1 }); });
    if (open) for (const [i, t] of [[1, 4.4], [3, 3], [7, .4]]) Object.assign(G[i], { time: t, every: 48 });   // these three open while one watches
    const l = new T.PointLight('#ffc98a', 4.5, 24, 1.3); l.position.set(-43, 4.9, -34); S.add(l); return { B, doors: G };
  }

  // ------------------------------------------------------------------ the rest of the compound
  function power(S, k) {
    const M = { wall: stone(brick()), glass: glass(false, 1.1) }, B = RUIN.structure(S, { name: 'Power house', seed: 31, hits: [{ at: [48, 11, -88], r: 14 }, { at: [64, 6, -108], r: 9 }] }), hole = []; for (let i = 0; i < 6; i++) hole.push(['w', 2.6 + i * 6.3, 2.4, 3.6, 6.6], ['e', 2.6 + i * 6.3, 2.4, 3.6, 6.6]); for (let i = 0; i < 3; i++) hole.push(['s', 2.4 + i * 8, i === 1 ? 0 : 2.4, 4.6, i === 1 ? 5 : 6.6, i === 1 ? 'open' : null], ['n', 2.4 + i * 8, 2.4, 4.6, 6.6]);
    block(B, M, { x0: 40, x1: 66, z0: -110, z1: -70, h: 11, holes: hole, uv: 2, roofMat: stone(concrete()) }); B.finish();
    // steel flues in a lattice, transformers in the yard beside
    for (const x of [46, 53, 60]) { k.cyl('metal', '#3d4245', x, 11, -103, 1.1, 17, 16); for (const y of [15, 20, 25, 27.6]) k.cyl('metal', '#2b2f31', x, y, -103, 1.2, .35, 16); for (const a of [-1.7, 1.7]) for (const b of [-1.7, 1.7]) { k.box('metal', '#33383a', x + a, 11, -103 + b, .18, 13, .18); } for (let y = 11.5; y < 23; y += 3.2) for (const b of [-1.7, 1.7]) { k.rod('metal', '#33383a', [x - 1.7, y, -103 + b], [x + 1.7, y + 3.2, -103 + b], .05, 4); k.box('metal', '#33383a', x, y, -103 + b, 3.4, .1, .1); } }
    for (let i = 0; i < 3; i++) { k.push(35, 0, -80 - i * 8); k.box('matte', '#6d6a64', 0, 0, 0, 3.6, .3, 4); k.box('paint', '#3a4341', 0, .3, 0, 2, 2.5, 2.8); for (const s of [-1, 1]) for (let q = 0; q < 7; q++) k.box('metal', '#2f3634', s * 1.25, .6, q * .38 - 1.14, .5, 1.9, .06); for (const z of [-.8, 0, .8]) { for (let y = 0; y < 5; y++) k.cyl('paint', '#7a5a48', 0, 2.8 + y * .2, z, .17 - y * .012, .1, 10); k.cyl('metal', '#a08a50', 0, 3.8, z, .04, .4, 6); k.rod('metal', '#1d2022', [0, 4.2, z], [5, 9.4, z], .025, 4); } k.pop(); }
    return B;
  }
  const TANKS = [[58, -34, 5.6, 8.5], [71, -21, 5, 7.5], [54, -18, 4, 6.5]];
  function tanks(S, k) {
    const m = stone(plate(), { color: '#8a8f8c', roughness: .5, metalness: .5 }), B = RUIN.structure(S, { name: 'Fuel tanks', seed: 41, hits: [{ at: [58, 5, -34], r: 6 }, { at: [71, 5, -21], r: 4.2 }] }), n = 16;
    for (const [x, z, r, h] of TANKS) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = q => [x + Math.sin(q) * r, z + Math.cos(q) * r]; B.wall(m, { a: p(a), b: p(b), y0: .3, y1: h, thick: .08, nx: 1, ny: 4, jag: .25, hold: .55, uv: 3 }); const [ax, az] = p(a), [bx, bz] = p(b); B.panel(m, [[ax, h, az], [bx, h, bz], [x + .01 * Math.sin(b), h + r * .22, z + .01 * Math.cos(b)], [x + .01 * Math.sin(a), h + r * .22, z + .01 * Math.cos(a)]], { thick: .08, nx: 1, ny: 2, jag: .2, hold: .35, uv: 3 }); }
      k.cyl('matte', '#6b6862', x, 0, z, r + .5, .34, 24); for (const y of [h * .33, h * .66, h]) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU; if (y === h || x < 57) k.rod('metal', '#4a5052', [x + Math.sin(a) * (r + .04), y === h ? h - .1 : y, z + Math.cos(a) * (r + .04)], [x + Math.sin(b) * (r + .04), y === h ? h - .1 : y, z + Math.cos(b) * (r + .04)], .06, 4); } }
    B.finish(); for (let i = 0; i < 4; i++) k.box('matte', '#6b6862', [44.5, 63, 79.5, 63][i], 0, [-26, -9, -26, -43.5][i], i % 2 ? 35 : .5, 1.1, i % 2 ? .5 : 34.5);
    for (const [y, c] of [[.6, '#5a3d30'], [.95, '#4a5052']]) { k.cyl('metal', c, 27, y, -28, .16, 28, 8, 0, -PI / 2); for (let x = 29; x < 54; x += 4) k.box('metal', '#2f3436', x, 0, -28, .16, y, .3); } return B;
  }
  // A lorry of the forties, made up from the kit's shapes: bonnet, cab, bed on two axles, canvas on hoops.
  function lorry(k, x, z, ry, { col = '#3f4238', cover = true, wreck = false } = {}) {
    const d = wreck ? '#191817' : col, blk = '#121314', q = wreck ? .35 : 1; k.push(x, 0, z, ry, 1, 0, wreck ? .05 : 0); k.small(); for (const [wz, dual] of [[2.35, 0], [-1.35, 1], [-2.55, 1]]) for (const s of [-1, 1]) { k.cyl('matte', blk, s * .98 - .16, .5, wz, .5, .32, 16, 0, -PI / 2); k.cyl('metal', '#4c504a', s * .98 + s * .16 - .01, .5, wz, .24, .04, 12, 0, -PI / 2); if (dual) k.cyl('matte', blk, s * .62 - .14, .5, wz, .5, .28, 14, 0, -PI / 2); } k.big();
    for (const s of [-1, 1]) k.box('metal', '#26282a', s * .42, .62, -.5, .14, .2, 6.6); k.box('paint', d, 0, .8, 2.35, .92, .82, 1.6, 0, 0, 0, [.9, .98]); k.box('metal', '#1d1f1f', 0, .82, 3.16, .8, .74, .06); for (let i = -4; i <= 4; i++) k.box('metal', '#5a5f58', i * .085, .84, 3.2, .025, .7, .03);
    for (const s of [-1, 1]) { k.box('paint', d, s * .82, .98, 2.3, .5, .08, 1.5); k.box('paint', d, s * .82, .72, 3.02, .5, .3, .08, 0, -.4); k.box('paint', d, s * .82, .6, 1.4, .5, .08, .8, 0, .5); k.cyl('metal', '#6d7168', s * .62, 1.24, 2.95, .13, .16, 12, PI / 2); k.cyl('lit', C('#ffe2b0').multiplyScalar(wreck ? 0 : .35), s * .62, 1.24, 3.115, .11, .01, 12, PI / 2); }
    k.box('metal', '#26282a', 0, .5, 3.35, 2, .2, .12); k.box('paint', d, 0, .8, 1.05, 1.95, .95, 1.1); if (!wreck) { k.box('paint', d, 0, 2.3, 1.0, 1.9, .1, 1.25); k.box('glass', '#1a2126', 0, 1.75, 1.05, 1.82, .55, 1.0); } for (const s of [-1, 1]) for (const e of [.53, 1.58]) k.box('paint', d, s * .92, 1.7, e, .08, .62, .08);
    k.box('matte', wreck ? '#1c1916' : '#5a4c38', 0, 1.0, -1.75, 2.2, .1, 4.3); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) if (!wreck || i < 1) k.box('matte', wreck ? '#1c1916' : '#4d4a3a', s * 1.1, 1.16 + i * .24, -1.75, .05, .18, 4.3); for (let i = 0; i < 4; i++) k.box('metal', '#2b2d2b', s * 1.13, 1.05, .25 - i * 1.33, .06, .85, .08); k.box('matte', blk, s * .9, .3, -3.75, .5, .5, .03); }
    for (let i = 0; i < 3; i++) if (!wreck || i < 1) k.box('matte', wreck ? '#1c1916' : '#4d4a3a', 0, 1.16 + i * .24, .38, 2.2, .18, .05); const hoop = z0 => { const P = [[-1.1, 1.1], [-1.1, 2.35], [-.85, 2.72], [-.35, 2.9], [.35, 2.9], [.85, 2.72], [1.1, 2.35], [1.1, 1.1]]; for (let i = 0; i < 7; i++) k.rod('metal', '#2b2d2b', [P[i][0], P[i][1], z0], [P[i + 1][0], P[i + 1][1], z0], .025, 5); };
    if (cover && !wreck) { const P = [[-1.13, 1.75], [-1.13, 2.36], [-.87, 2.75], [-.36, 2.94], [.36, 2.94], [.87, 2.75], [1.13, 2.36], [1.13, 1.75]]; for (let i = 0; i < 7; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let e = 0; e < 3; e++) k.box('matte', ['#55543f', '#4d4c39', '#525039'][(i + e) % 3], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .02, -.33 - e * 1.42, L + .03, .035, 1.43, 0, 0, t); } hoop(-3.86); } else for (let i = 0; i < 4; i++) hoop(.35 - i * 1.4);
    k.pop();
  }
  // Watchtowers of angle iron, with a cabin, a ladder and a searchlight. Returns where the lamps hang.
  function tower(k, x, z, ry, h = 10) {
    const iron = '#33393b'; k.push(x, 0, z, ry); const w = 1.7, W = 1.35; for (const a of [-1, 1]) for (const b of [-1, 1]) { k.rod('metal', iron, [a * w, 0, b * w], [a * W, h, b * W], .12, 5); k.box('matte', '#6b6862', a * w, 0, b * w, .7, .3, .7); } const at = (y) => lerp(w, W, y / h); for (let y = 0; y < h - 1; y += h / 4) { const p = at(y), q = at(y + h / 4), Y = y + h / 4; for (const s of [-1, 1]) { k.rod('metal', iron, [-p, y + .2, s * p], [q, Y, s * q], .045, 4); k.rod('metal', iron, [p, y + .2, s * p], [-q, Y, s * q], .045, 4); k.rod('metal', iron, [s * p, y + .2, -p], [s * q, Y, q], .045, 4); k.rod('metal', iron, [s * p, y + .2, p], [s * q, Y, -q], .045, 4); k.box('metal', iron, 0, Y, s * q, q * 2, .1, .1); k.box('metal', iron, s * q, Y, 0, .1, .1, q * 2); } }
    k.box('matte', '#4a4438', 0, h, 0, 4, .16, 4); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { k.box('matte', i % 2 ? '#4b463a' : '#544e41', 0, h + .16 + i * .28, s * 1.6, 3.24, .26, .07); k.box('matte', i % 2 ? '#544e41' : '#4b463a', s * 1.6, h + .16 + i * .28, 0, .07, .26, 3.24); } for (const e of [-1, 1]) k.box('matte', '#3f3a30', s * 1.58, h + .1, e * 1.58, .16, 2.6, .16); k.box('metal', '#4e5558', 0, h + 1.02, s * 1.94, 4, .04, .04); k.box('metal', '#4e5558', s * 1.94, h + 1.02, 0, .04, .04, 4); }
    k.add('metal', 'cone4', '#3a4042', 0, h + 2.65, 0, 6, 1.1, 6, 0, PI / 4); k.small(); for (let y = .3; y < h; y += .36) k.box('metal', '#565d60', 0, y, at(y) + .22, .5, .035, .035); for (const s of [-.26, .26]) k.rod('metal', '#565d60', [s, 0, w + .22], [s, h + 1, W + .22], .025, 4); k.big(); k.pop();
    return V(0, h + 1.75, 1.9).applyAxisAngle(V(0, 1, 0), ry).add(V(x, 0, z));
  }
  function beams(S, L) { // the searchlights: housing, lens and a shaft of light, swinging slowly
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float u; varying vec3 n, e; void main() { u = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float u; varying vec3 n, e; void main() { float f = pow(abs(dot(normalize(n), normalize(e))), 1.6); gl_FragColor = vec4(vec3(.62, .7, .8) * f * pow(1. - u, 2.) * .16, 1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n }' });
    const g = new T.CylinderGeometry(2.3, .32, 58, 28, 1, true); g.rotateX(PI / 2); g.translate(0, 0, 29); const A = L.map(({ p, a0, da, dip, w }) => { const o = new T.Group(); o.position.copy(p); o.rotation.order = 'YXZ'; const c = new T.Mesh(g, m); c.renderOrder = 4; c.userData.keep = c.userData.noContact = true; const h = new T.Mesh(new T.CylinderGeometry(.36, .3, .5, 16), new T.MeshStandardMaterial({ color: '#33393b', roughness: .4, metalness: .7 })); h.rotation.x = PI / 2; h.position.z = -.26; const l = new T.Mesh(new T.CircleGeometry(.32, 20), new T.MeshBasicMaterial({ color: C('#e8f2ff').multiplyScalar(3) })); l.position.z = .01; for (const q of [h, l]) q.userData.keep = true; o.add(c, h, l); S.add(o); return { o, a0, da, dip, w }; });
    S.up(t => { for (const { o, a0, da, dip, w } of A) o.rotation.set(dip, a0 + da * Math.sin(t * TAU / LOOP + w), 0); });
  }
  function compound(S, k, R) {
    const con = '#75726a', iron = '#33393b';
    // outer wall in cast panels, and the gate
    const run = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 4), ry = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = lerp(x0, x1, u), z = lerp(z0, z1, u); k.add('matte', 'box', con, x, 0, z, .22, 3.4, L / n - .06, 0, ry, 0, .85 + R() * .25); if (i % 2 === 0) k.box('matte', '#6a675f', lerp(x0, x1, i / n), 0, lerp(z0, z1, i / n), .5, 3.7, .5, ry); } };
    run(-88, 66, -9, 66); run(9, 66, 88, 66); run(-88, -175, -88, 66); run(88, 66, 88, -175); run(88, -175, -88, -175);
    for (const s of [-1, 1]) { k.box('matte', '#7a776f', s * 8, 0, 66, 2.4, 6.4, 2.4); k.box('matte', '#66635b', s * 8, 6.4, 66, 2.9, .4, 2.9); k.push(s * 6.7, .15, 66, s * -1.25); k.small(); for (let i = 0; i < 14; i++) k.box('metal', iron, -s * (.3 + i * .46), 0, 0, .06, 3.7, .06); for (const y of [.1, 1.9, 3.6]) k.box('metal', iron, -s * 3.2, y, 0, 6.3, .12, .1); k.rod('metal', iron, [-s * .2, .1, 0], [-s * 6.2, 3.6, 0], .05, 4); k.big(); k.pop(); k.box('metal', '#2b2f31', s * 8, 6.8, 66, .5, .5, .5); }
    for (const x of [-3.4, 3.4]) { k.cone('paint', '#39443f', x, 6.35, 65.6, .5, .34, 14); k.glow('#ffe0b0', x, 6.3, 65.6, .24, .08, .24, 3); } k.box('metal', '#383d40', 0, 6.9, 66, 18, .5, .4); k.box('metal', '#383d40', 0, 8.1, 66, 18, .2, .3); for (let x = -8; x < 8; x += 2) k.rod('metal', '#383d40', [x, 7.3, 66], [x + 2, 8.1, 66], .06, 4);
    // guardhouse
    const wall = (x, z, w, d, h, c) => { k.box('matte', c, x, 0, z, w, h, d); k.box('matte', '#5b5850', x, h, z, w + .7, .35, d + .7); }; wall(72, 24, 20, 13, 4.6, '#7b776d'); for (let i = 0; i < 5; i++) { k.box('glass', '#1d2327', 65 + i * 3.6, 1.4, 30.52, 1.7, 1.7, .06); k.box('metal', iron, 65 + i * 3.6, 2.2, 30.56, 1.7, .06, .04); k.box('metal', iron, 65 + i * 3.6, 1.4, 30.56, .06, 1.7, .04); k.box('matte', '#66635b', 65 + i * 3.6, 1.25, 30.6, 2, .12, .3); k.box('glass', '#1d2327', 61.97, 1.4, 18.6 + i * 2.6, .06, 1.7, 1.4); }
    wall(-68, 12, 16, 26, 5, '#726f66'); for (let i = 0; i < 6; i++) { k.box('metal', '#3b4246', -59.96, 0, 2 + i * 4, .1, 3.6, 3.2); for (let y = .3; y < 3.5; y += .4) k.box('metal', '#2b3134', -59.9, y, 2 + i * 4, .04, .06, 3.2); }
    // cases and drums, sandbags, reels
    const stack = (x, z, n, ry) => { k.push(x, 0, z, ry); for (let i = 0; i < n; i++) { const r = i % 3, y = (i / 3 | 0) * .72; k.box('matte', ['#5e5239', '#544a35', '#4b4a38'][i % 3], (r - 1) * 1.35 + (R() - .5) * .1, y, (R() - .5) * .16, 1.25, .7, .8, (R() - .5) * .08); k.box('metal', '#2b2d2b', (r - 1) * 1.35, y + .3, .42, 1.2, .05, .02); } k.pop(); };
    stack(20.5, -4, 8, .3); stack(-20.5, 2, 7, -.5); stack(24, 34, 6, .1); stack(-49, -14.5, 6, .02); stack(31.5, -14, 9, 1.5); stack(-15, 44, 5, .9);
    const drums = (x, z, n, r) => { for (let i = 0; i < n; i++) { const a = R() * TAU, q = Math.sqrt(R()) * r, down = R() < .25; k.push(x + Math.cos(a) * q, down ? .3 : 0, z + Math.sin(a) * q, R() * 6, 1, down ? PI / 2 : 0); const c = ['#4a2f26', '#2e3b38', '#3b3d3a'][R() * 3 | 0]; k.cyl('paint', c, 0, 0, 0, .3, .9, 14); for (const y of [.02, .3, .6, .87]) k.cyl('paint', c, 0, y, 0, .315, .03, 14); k.pop(); } }; drums(17.6, -14, 7, 1.7); drums(43, -4, 9, 2.4); drums(-24, 9, 6, 1.6); drums(29, 44, 5, 1.4);
    for (const [x, z, ry] of [[11.5, 52, 0], [-11.5, 52, 0]]) for (let y = 0; y < 5; y++) for (let i = 0; i < 9; i++) { const a = -1.3 + (i + (y % 2) * .5) * .3; k.add('matte', 'ball', ['#6b6248', '#5d553f', '#746a4f'][R() * 3 | 0], x + Math.sin(a + ry) * 2, y * .19, z - Math.cos(a + ry) * 2, .72, .27, .42, 0, -a, 0); }
    // floodlight masts
    for (const [x, z] of [[-17, 14], [19, 14]]) { k.rod('metal', iron, [x, 0, z], [x, 9, z], .1, 7); k.box('metal', iron, x, 9, z, 2.4, .12, .12); for (const s of [-1, 1]) { k.box('metal', '#2b2f31', x + s * .8, 8.5, z + .1, .7, .5, .35, 0, .5); k.glow('#ffe6bd', x + s * .8, 8.46, z + .32, .56, .36, .03, 2.4); } }
    // tyre tracks to the gate
    k.small(); for (const [x0, z0, x1, z1] of [[-4, -16, -1.5, 66], [1, -14, 2.6, 66], [30, 2, 4, 52]]) for (const s of [-.9, .9]) for (let i = 0; i < 46; i++) { const u = i / 46, w = .8 * Math.sin(u * 9 + x0); k.slab(i % 2 ? '#15120f' : '#191512', lerp(x0, x1, u) + s + w, lerp(z0, z1, u), .24, Math.hypot(x1 - x0, z1 - z0) / 46 + .05, Math.atan2(x1 - x0, z1 - z0) + .8 * 9 / 80 * Math.cos(u * 9 + x0), .02); } k.big();
    // lorries: a row by the east side, one burning, one by the gate
    for (let i = 0; i < 4; i++) lorry(k, 29 + i * 4.4, 14 + (i % 2) * .4, .12 + i * .02, { col: ['#3f4238', '#3a3e3b', '#454536', '#3d4038'][i], cover: i !== 1 }); lorry(k, 23, 1.5, -.9, { wreck: true }); lorry(k, -21, 34, 2.5, { col: '#3a3e3b' }); lorry(k, 33, 34, -1.3, { col: '#42443a', cover: false });
    for (const a of [-40, 40]) k.rod('metal', iron, [a, 0, 58], [a, 8, 58], .08, 6);
  }

  // ------------------------------------------------------------------ the people
  function people(S, { doors, seed }) {
    const E = ESCAPE.troupe(S), R = rng(107 + seed), man = (o = {}) => E.person(CAST43.prisoner, 0, 0, { look: R() * 60 | 0, pose: 'run', phase: R() * 6, ...o }), squad = n => [...Array(n)].map((_, i) => man({ look: i * 7 + (R() * 5 | 0) })), gun = (f, stance) => { CAST43.arm(f, stance); return f; }, hold = f => f.gun && f.hold(), few = innerWidth < 760 ? .6 : 1;
    if (doors) {
      // out of the cell block, across in front of the burning hall, to the gate and down the road
      const yard = [[-43, -14], [-33, -5], [-20, -3], [-8, -1], [0, 8], [2.5, 24], [2, 42], [0, 60], [0, 76], [roadX(104), 104], [roadX(130), 130]], way = (from, dx = 0) => ESCAPE.path([...from, ...yard.map(([x, z], i) => [x + dx * (i > 1 && i < 6), z])]);
      const wave = (n, start, seed, arms) => { const a = squad(seed === 3 ? n : Math.round(n * few)); for (const [i, st] of arms) if (a[i]) gun(a[i], st); E.group({ people: a, path: way([[-43, -26]], seed - 5), speed: 3.7, gap: 1.7, start, every: 40, lane: 2.6, seed, along: hold }); };
      wave(14, few < 1 ? -6 : -7.2, 3, [[1, 'ready'], [6, 'high']]); wave(13, 12.8, 8, [[2, 'ready'], [5, 'ready']]);
      // two who cannot run alone
      const h1 = man({ look: 2 }), h2 = man({ look: 10, pose: 'stand' }); E.group({ people: [h1], path: way([[-43, -26]], 2), speed: 1.5, start: -28, every: 120, lane: 0, tempo: 1, seed: 4 }); E.lean(h1, h2);
      // the last of them, still among the cells
      const C1 = squad(4), C2 = squad(4), C3 = squad(3), late = (people, from, o) => E.group({ people, path: way(from), gap: 2.2, every: 48, ...o }); late(C3, [[-48.2, -29], [-45.6, -29], [-43.6, -27.4], [-43.2, -22]], { speed: 2.4, gap: 2, start: 5.6, lane: .2, seed: 7 }); late(C1, [[-37.8, -35.4], [-40.6, -35.2], [-42.8, -31], [-43, -22]], { speed: 2.7, start: 4.2, lane: .25, seed: 5 }); late(C2, [[-37.8, -48.2], [-40.6, -48], [-42.8, -43], [-43, -30]], { speed: 2.7, start: 1.6, lane: .25, seed: 6 });
    }
    // two at the gate wave the others on
    for (const [x, z, ry, s] of [[-4.6, 61, 3.0, 0], [5, 60, -2.8, 1]]) { const f = E.person(CAST43.prisoner, x, z, { look: s ? 6 : 13, ry, pose: 'stand' }); E.stay(f, t => f.rig.arms[s].reach(s ? .3 : -.3, .82 + .12 * Math.sin(t * 4 + s), .1 + .14 * Math.sin(t * 4 + s), s ? 1 : -1, -.3, -.4)); if (!doors) f.visible = false; }
    // guards fall back to the lorries
    const G = [...Array(3)].map(() => E.person(CAST43.guard, 0, 0, { pose: 'run', phase: R() * 6 })); E.group({ people: G, path: ESCAPE.path([[42, -66], [36, -44], [33, -20], [38, 0], [50, 12], [60, 14]]), speed: 3.6, gap: 3, start: -9, every: 34, lane: .9, seed: 2, along: hold });
    const up = E.person(CAST43.guard, -34, 24, { y: 10.16, ry: 1.2, pose: 'stand' }); E.stay(up, () => up.hold());
    duo(E); return E;
  }
  // Steve and Bucky. Bucky, still weak, goes over first, and the beam parts behind him.
  function duo(E) {
    const steve = E.person(CAST43.steve, 0, GZ, { pose: 'stand' }), bucky = E.person(CAST43.bucky, 0, GZ, { pose: 'stand' });
    const along = (K, u) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < u) i++; return K[i + 1].slice(1).map((b, j) => lerp(K[i][j + 1], b, clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1))); };
    // legs by the ground they cover: `amp` is how far a hip swings, so a foot stays where it is put. Returns how high the hips ride.
    const legs = (f, a, b) => { const { legs: H, knees, feet } = f.rig, h = H[0].position.y, n = knees[0].position.y, q = feet[0].position.y; let y = -9; for (const i of [0, 1]) { H[i].rotation.set(a[i], 0, 0); knees[i].rotation.x = b[i]; feet[i].rotation.x = -a[i] - b[i]; y = Math.max(y, (h - n) * Math.cos(a[i]) + (n - q) * Math.cos(a[i] + b[i]) + q - h); } return y * f.scale.y; };
    const step = (f, x, amp) => { const p = x * PI / (1.72 * Math.sin(amp)), s = Math.sin(p), c = Math.cos(p), A = [], B = []; for (const q of [-1, 1]) { const lift = Math.max(0, q * c); A.push(-amp * q * s - amp * .55 * lift); B.push(.08 + amp * 1.5 * lift); } return [A, B, s]; };
    const mix = (p, q, k) => [0, 1].map(j => [0, 1].map(i => lerp(p[j][i], q[j][i], k))), put = (f, x, y, z, ry) => { f.position.set(x, DECK + y, z); f.rotation.y = ry; };
    const EAST = PI / 2, STAND = [[-.09, .07], [.14, .1]];
    E.stay(bucky, t => {
      const u = mod(t, LOOP), [x, amp, turn] = along([[0, -20.6, .5, 0], [5, -6.4, .5, 0], [5.6, -5.6, .24, 0], [17.6, 5.4, .24, 0], [18.8, 7.4, .3, 0], [19.6, 8.4, .1, 1], [30, 8.4, .1, 1]], u), over = sm(-5.9, -4.6, x) * (1 - sm(5, 6, x)), r = bucky.rig, [a, b, s] = step(bucky, x, amp), w = Math.sin(t * 1.7) * .6 + Math.sin(t * 2.9 + 1) * .4;
      put(bucky, x, legs(bucky, ...mix([a, b], STAND, sm(.6, 1, turn))) + .012, GZ, EAST - PI * .86 * turn); bucky.visible = u > .05 && u < 29.7;
      // over the drop his feet come in to one line, his arms go out and he sways between them
      for (const i of [0, 1]) r.legs[i].rotation.z = (i ? -1 : 1) * .06 * over; r.body.rotation.z = .055 * w * over; r.trunk.rotation.set(lerp(.16, .1, over), .22 * over, -.09 * w * over); r.head.rotation.set(.2 * over, .3 * over, -.04 * w * over);
      const run = (q, k) => [q * .27, .22 - .06 * k, .16 - .2 * k]; for (const q of [-1, 1]) { const A = run(q, q * s), B = q > 0 ? [.58, .3 + .1 * w, -.12] : [-.5, .5 - .1 * w, .36]; r.arms[+(q > 0)].reach(...A.map((v, j) => lerp(v, B[j], over)), q * lerp(.4, .2, over), -1, lerp(-1, -.5, over)); }
    });
    // Steve waits at the end of the gallery, beckoning until Bucky is over; when the beam goes he lowers his arm
    E.stay(steve, t => {
      const u = mod(t, LOOP), urge = .5 + .5 * Math.sin(t * 1.35), on = sm(4.6, 5.8, u) * (1 - sm(PART, PART + .7, u)), r = steve.rig;
      put(steve, -5.75, legs(steve, ...STAND) + .012, GZ - .7, EAST + .28); r.trunk.rotation.set(.08 + .05 * on, .12, 0); r.head.rotation.set(.1 * (1 - on), .12, 0);
      r.arms[0].reach(...[[-.28, -.34], [.08, .46 + .08 * urge], [.12, .6 - .06 * urge]].map(([a, b]) => lerp(a, b, on)), -.4, -1, -.5); r.arms[1].reach(.36, .02, -.08, .4, -.6, -1);
    });
    E.steve = steve; E.bucky = bucky;
    return E;
  }

  // ------------------------------------------------------------------ fire
  function burn(S, { seed, blasts, B }) {
    // a fire up on a roof goes out when that roof has gone
    const over = (n, a) => () => 1 - sm(a, a + .04, B[n].level), after = (n, a) => () => sm(a, a + .04, B[n].level);
    const X = RUIN.effects(S, { seed: 43 + seed, wind: [.42, -.12], cycle: LOOP, keep: [[-61, -63, -25, -19], [39, -111, 67, -69], [-23, -158, 23, -22]], light: { moon: [.36, .72, -.6], key: '#a4b4d6', keyK: 1.5, sky: '#5a6884', skyK: 1.5, low: '#2c2320', fire: '#ffa566', fireK: .7 } });
    const F = (at, size, height, spread, o) => X.fire({ at, size, height, spread, ...o }), Q = (at, size, top, rise, n, o) => X.smoke({ at, size, top, rise, n, life: 16, dark: .07, pale: .24, ...o });
    // the hall: the broken corner, the roof, the floor inside
    F([-17.5, .2, -24], 2.6, 6.5, 8, { light: 34 }); F([-15, 13.8, -30], 2, 4.5, 7, { when: over('hall', .47) }); F([0, .1, -37], 2.2, 4.6, 11, { n: 14, light: 30 }); F([-13, .8, -28], 2.2, 4.6, 8, { when: after('hall', .48) }); F([-7, 19.4, -78], 3.4, 8, 15, { n: 16, light: 46, when: over('hall', .8) }); F([-7, 1, -54], 3.2, 7.5, 15, { n: 14, when: after('hall', .8) }); F([12, 19, -66], 2.4, 5, 8, { when: over('hall', .72) }); F([15.5, .1, -33], 2.2, 5.6, 5, { light: 30 }); F([-13.5, .1, -47], 2.3, 6, 7); F([13, .1, -62], 2.2, 5.5, 7, { light: 34 }); F([-15, .1, -78], 2.4, 6, 8); F([22, 4, -82], 2.6, 6.5, 8, { when: over('hall', .86) });
    // tanks, power house, a lorry, scraps in the yard
    F([58, .4, -34], 3.6, 11, 10, { n: 14, light: 50 }); F([71, 6.6, -21], 2.2, 5, 5, { when: over('tanks', .7) }); F([71, .4, -21], 3, 9, 8, { when: after('tanks', .72) }); F([-28, .1, -37], 1.4, 2.8, 3.4, { light: 20 }); F([50, 10.6, -90], 2.8, 7, 9, { light: 40, when: over('power', .7) }); F([50, .6, -90], 2.8, 6.5, 9, { when: after('power', .72) }); F([22.8, .7, 1.3], 1.2, 2.9, 3.2, { light: 18 }); F([-22.5, .1, -11], 1, 1.8, 2.4); F([9, .05, -10], .7, 1.2, 1.6); F([-15, .05, 14], .6, .9, 1.1);
    Q([-7, 21, -72], 11, 52, 100, 74, { thick: .95, hot: .6, life: 22 }); Q([-18, 8, -26], 5, 27, 60, 40, { hot: .4, thick: .8 }); Q([59, 9, -34], 8, 48, 95, 60, { thick: .95, hot: .7, life: 20 }); Q([50, 15, -92], 6, 38, 76, 40, { thick: .7, hot: .5, life: 18 }); Q([22.8, 2.6, 1.3], 1.6, 12, 26, 24, { thick: .55, hot: .3 }); Q([23, 9, -84], 4, 26, 52, 30, { hot: .4, thick: .65 });
    Q([0, 12.4, -46], 7, 13, 5, 20, { thick: .26, dark: .07, pale: .1, lean: .8, life: 13 }); Q([4, 10.5, -90], 8, 15, 6, 22, { thick: .3, dark: .07, pale: .09, life: 14 });
    X.embers({ at: [-12, 9, -26], spread: 12, rise: 16, n: 170 }); X.embers({ at: [58, 6, -34], spread: 8, rise: 20, n: 90 }); X.embers({ at: [2, 1, -2], spread: 30, rise: 10, n: 260 }); X.embers({ at: [0, 5, -44], spread: 14, rise: 8, n: 130 });
    Q([-13, 1.5, -12], 3.4, 11, 7, 14, { thick: .16, dark: .14, pale: .2, life: 15 });
    for (const b of blasts || BLASTS) X.blast({ every: LOOP, light: .8, ...b }); return X.finish();
  }

  // ------------------------------------------------------------------ places to stand: [eye], [looked at], field of view
  const SPOTS = { '': [[3, 12.3, -58], [-2.65, 9.1, -40], 21], yard: [[7.6, 1.55, 38], [-2.6, 7.0, -20], 50], gate: [[-7, 4.2, 92], [2, 8, 10], 42], cells: [[-41.6, 1.65, -22.6], [-44.2, 1.75, -40], 60], line: [[-5.6, 2.7, -80], [-7.8, 2.3, -122], 56], gallery: [[-3.2, 9.9, -31.8], [-2.9, 9.15, -41], 50], machine: [[-1.6, 2.3, -124], [.4, 6.2, -146], 56], power: [[31, 2.6, -46], [53, 9, -88], 56], air: [[78, 52, 92], [2, 4, -40], 44] };
  const PHONE = { '': [[3, 12.3, -58], [-4.1, 8.9, -40], 31], yard: [[6, 2.6, 46], [-3.5, 10.5, -20], 60], gallery: [[-3.9, 10.3, -29.5], [-4.5, 9.5, -41], 56] };

  // the second each view holds. '' is the opening one, with Bucky on his way over; a phone wants him nearer to Steve
  const STILL = { '': 10.2, yard: 16.4 }, STILL_TALL = { '': 8.7 };

  async function build(S) {
    S.key = 'hydraFactory'; S.year = 1943; S.anchors = S.anchors || {}; const D = SC.hydraFactory, o = { spot: '', moment: NaN, damage: null, power: 1, seed: 0, doors: true, blasts: null, ...D.options }, pause = SC._h.pause, few = innerWidth < 760, tall = innerWidth < innerHeight * .8, R = rng(1943 + o.seed);
    const pre = { look: 'night', tod: 'night', weather: 'clear', sky: { top: '#050a16', mid: '#1b2740', bot: '#131b2a', fog: '#1d2637', stars: 1, near: 220, far: 5200 }, li: { sky: '#6f86b4', ground: '#3b2c22', hemi: .7, sunCol: '#a9bde8', sun: 1.5, dir: [-.42, .62, .52] }, lit: 1, exp: 1.2 };
    const p = LOOK.pick(S, 'hydraFactory', { hydraFactory: pre }); S._pre = pre; K.sky(S, pre.sky); K.lights(S, { ...pre.li, size: 78, at: [4, 0, -8] }); S.exposure = p.exp || 1.2; await pause();
    terrain(S); await pause(); forest(S, few); await pause(); const k = STK.kit(S, { seed: 1943 + o.seed });
    const B = { hall: hall(S, k) }; await pause(); works(k, R); cranes(k); gallery(k); beam(S); bombs(S); await pause(); machine(S, k); await pause(); const jail = cells(S, k, o.doors); B.cells = jail.B; await pause(); B.power = power(S, k); B.tanks = tanks(S, k); await pause(); compound(S, k, R); beams(S, [{ p: tower(k, -34, 24, 1.1), a0: 2.05, da: .34, dip: .17, w: 0 }, { p: tower(k, 48, 46, -2.4), a0: 3.4, da: .32, dip: .15, w: 2 }, { p: tower(k, -74, -80, .8), a0: 1.3, da: .6, dip: .16, w: 4 }]); await pause(); k.finish('Compound'); await pause();
    RUIN.rubble(S, [{ at: [-19, -17], r: 7, n: few ? 160 : 420, h: 1.8, big: .75 }, { at: [-9, -14], r: 6, n: 130, h: .3, big: .3 }, { at: [27, -80], r: 6, n: 200, h: 1.5, big: .7 }, { at: [8, -8], r: 14, n: 150, h: .02, big: .16 }, { at: [-14, -44], r: 7, n: 160, h: .8, big: .5 }], { seed: 5 + o.seed });
    const X = burn(S, { seed: o.seed, blasts: o.blasts, B }); X.power(o.power); await pause();
    // the glare of the hall on the yard, with the shadows of whoever crosses it
    const glare = new T.SpotLight('#ffa060', 9, 95, 1.05, .7, .75); glare.position.set(1, 8.5, -30); glare.target.position.set(1, 0, 24); glare.castShadow = true; glare.shadow.mapSize.setScalar(few ? 1024 : 2048); glare.shadow.camera.near = 6; glare.shadow.camera.far = 95; glare.shadow.bias = -.0006; glare.shadow.normalBias = .05; S.add(glare, glare.target);
    for (const x of [-17, 19]) { const l = new T.PointLight('#ffdcae', 3.2, 36, 1.3); l.position.set(x, 8.2, 15.4); S.add(l); }
    const gate = new T.PointLight('#ffdcb0', 2.2, 46, 1); gate.position.set(0, 6.6, 70); S.add(gate);
    // the masts' lamps are turned on the buildings too
    for (const [x, z, tx, ty, i] of [[15, 16, -4, 9, 3.2], [-19, 18, -44, 3, 1.8]]) { const l = new T.SpotLight('#ffd9ae', i, 80, .72, .8, .9); l.position.set(x, 9, z); l.target.position.set(tx, ty, -22); S.add(l, l.target); }
    S.up(t => { glare.intensity = 4 * X.strength * (1 + .05 * Math.sin(t * 6.3) + .035 * Math.sin(t * 9.7 + 1)); });
    const E = people(S, { doors: o.doors, seed: o.seed }); if (o.doors) E.doors(jail.doors); await pause();
    for (const n in B) { if (o.damage != null) B[n].set(o.damage); else B[n].play(LEVEL[n], LOOP); }
    S.hydra = { fx: X, buildings: B, troupe: E, damage(q) { for (const n in B) B[n].pin(q); X.refresh(); return this; }, power(q) { X.power(q); return this; } };
    const [e, l, f] = tall && PHONE[o.spot] || SPOTS[o.spot] || SPOTS[''], far = Math.hypot(l[0] - e[0], l[1] - e[1], l[2] - e[2]), u = Math.min(1, 15 / far);
    // the camera turns about a point 15 m ahead of it, so that a swing stays clear of the towers and lorries
    S.cam = { p: e, t: o.spot === 'air' ? l : l.map((v, i) => lerp(e[i], v, u)), fov: tall && !PHONE[o.spot] ? Math.min(74, f * 1.35) : f }; if (o.eye) S.cam = { p: o.eye.slice(0, 3), t: o.eye.slice(3, 6), fov: o.eye[6] }; S.near = .15; S.far = 9000; S.camPlanned = true; S.swing = .22; S.camFloor = .7; S.maxPolar = 1.75; S.solid = () => 0; S.orbit = { az: [-.8, .8], dist: [.5, 1.6], polar: [.7, 1.72] };
    S.still = Number.isFinite(o.moment) ? o.moment : (tall && STILL_TALL[o.spot]) || STILL[o.spot] || 8.7; S.stillFrom = S.still; if (!K.still) S.t = S.still;   // the loop starts at the moment too, so that reduced motion, which stops the clock, shows it
    S.label('Hydra weapons factory', 0, 22, -22); S.label('Cell block', -43, 8, -20); S.label('Power house', 52, 13, -70); STK.hold(S); await pause(true); SC._h.batchScene(S);
  }
  SC.hydraFactory = { at: [47.2, 12.6], r: 900, sky: 0, bare: true, away: true, noClear: true, building: 'Building the factory', spots: Object.keys(SPOTS).slice(1), blasts: BLASTS, build };
})();
