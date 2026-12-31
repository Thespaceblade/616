// 616 | The Triskelion's glass lift, for the fight in it (scenes/elevator-fight.js): the car, its shaft on the face of the tower, and the
// headquarters round it as they stood a few days before the fall.
//   Captain America: The Winter Soldier (2014)
//
//   ELEVATOR.AT                       the tower's place, as in scenes/triskelion.js
//   ELEVATOR.tower(W)                 the headquarters, whole: the same ground plan and heights as scenes/triskelion.js (the tower, the block over the
//                                     bridge, the wings, the crescent), drawn lightly, with the lift shaft let into the front wall
//   ELEVATOR.shaft(W)                 what is near: the landings with lit offices behind them, rails, cables, counterweights, two more cars
//   ELEVATOR.car(S)                   the car: a group, metres, its floor at y = 0, +z out over the river, the doors at -z, +x to the north
//   ELEVATOR.CAR                      its size: X and Z half across, H the ceiling      ELEVATOR.world([x, y, z])   a point of the car, in the scene
//   ELEVATOR.built(x, z)              whether the headquarters stand there (no trees)
//
// WHAT IS KNOWN. From pictures of the scene: grey-brown stone tiles with pale joints; glazed doors in blue-grey steel frames, panels of fine
// upright metal ribs beside them; opposite, glass from side to side, with two round steel rails before it, and a steel beam with bolted plates at its
// foot. The car runs down the outside of the building; the Watergate and the Kennedy Center are seen from it (the podcast Marvel Movie Minute,
// https://trustory.fm/marvelmovieminute/catws-minutes-46-50-does-anyone-want-to-get-out/). "Glass-box elevator":
// https://uproxx.com/movies/captain-america-winter-soldier-mcu-russo-brothers
// WHAT IS JUDGED. The size (about 2.8 m from door to glass by the men lying in it, 3.4 m across), the glass end walls, the ceiling, the buttons and the
// floor number, how the shaft and the landings look, where on the tower it is and how high.
(() => {
  'use strict';
  const T = THREE, { rng, C, tex, cv } = K, { Pile, noise, paint, blots, V, lerp } = PILE, PI = Math.PI, TAU = PI * 2, RAD = PI / 180, cached = {}, once = (k, f) => cached[k] ??= f();
  const AT = [38.892186, -77.060484], O = [50, 92], A = 28 * RAD, CA = Math.cos(A), SA = Math.sin(A);   // as scenes/triskelion.js
  const out = (x, z) => [O[0] + x * CA + z * SA, O[1] - x * SA + z * CA], into = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * CA - b * SA, a * SA + b * CA]; };
  const FRONT = 45 * RAD, SPAN = 43 * RAD, TOP = 152, RO = 56, RI = 45, YB = 1;
  // The shaft: its bearing on the front wall, the height of the car's floor, half its width, where it ends. FLOOR: from storey to storey
  const B = 17 * RAD, Y = 94, HALF = 7.6, Y0 = 20, Y1 = 119, FLOOR = 4.2, WALL = -1.62, CAR = { X: 1.7, Z: 1.4, H: 2.95 }, PITCH = 5.05;
  const HOME = (() => { const [x, z] = out(Math.sin(B) * (RO - WALL + .05), Math.cos(B) * (RO - WALL + .05)); return { p: [x, Y, z], ry: A + B }; })();
  const M0 = new T.Matrix4().makeRotationY(HOME.ry).setPosition(...HOME.p), world = p => V(...p).applyMatrix4(M0).toArray();

  // ------------------------------------------------------------------ surfaces
  // Cast concrete: metres to a tile, a joint every so many, holes of the formwork's ties.
  const cast = (m, joint, bump) => (g, n) => {
    const R = rng(1969 + m), e = n / m; g.fillStyle = bump ? '#a0a0a0' : '#e4e1da'; g.fillRect(0, 0, n, n); if (!bump) blots(g, R, 130, n, ['120,114,104', '255,253,246', '150,146,138'], .2, 30, 190);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const v = R(); g.fillStyle = bump ? `rgba(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0},.08)` : `rgba(${v < .5 ? '90,86,78' : '255,255,250'},${Math.abs(v - .5) * .08})`; g.fillRect(i * n / 8, j * n / 16, n / 8, n / 16); }
    for (let i = 0; i < 12000; i++) { const v = R() < .5 ? 60 : 255; g.fillStyle = `rgba(${v},${v},${v},${R() * .14})`; g.fillRect(R() * n, R() * n, 1 + R() * 2, 1 + R() * 2); }
    for (let k = 0; k < m / joint; k++) { g.fillStyle = bump ? '#101010' : 'rgba(70,67,61,.7)'; g.fillRect(0, k * joint * e, n, 4); g.fillRect(k * joint * e, 0, 3, n); }
    if (joint < 3) for (let j = 0; j < m / joint; j++) for (let i = 0; i < m / joint; i++) for (const u of [.2, .8]) for (const v of [.2, .8]) { g.fillStyle = bump ? '#000000' : 'rgba(58,55,50,.8)'; g.beginPath(); g.arc((i + u) * joint * e, (j + v) * joint * e, n / 190, 0, TAU); g.fill(); }
    if (!bump) for (let i = 0; i < 200; i++) { const x = R() * n, y = (R() * m / joint | 0) * joint * e, l = (.1 + R() * .5) * joint * e * 1.6, k = g.createLinearGradient(0, y, 0, y + l); k.addColorStop(0, `rgba(72,68,60,${R() * .17})`); k.addColorStop(1, 'rgba(72,68,60,0)'); g.fillStyle = k; g.fillRect(x, y, 2 + R() * 12, l); }
  };
  const star = (g, n) => { const R = rng(77), x = n * .5, y = n * .42, S = 19, dirs = Array.from({ length: S }, (_, i) => (i + R() * .7) / S * TAU); g.clearRect(0, 0, n, n);
    for (const a of dirs) { let px = x, py = y, b = a; g.lineWidth = 2.6; const L = n * (.22 + R() * .34); for (let l = 0; l < L; l += 13) { b += (R() - .5) * .3; const qx = px + Math.cos(b) * 13, qy = py + Math.sin(b) * 13; g.strokeStyle = `rgba(240,250,252,${.95 * (1 - l / L)})`; g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); px = qx; py = qy; g.lineWidth = Math.max(.8, g.lineWidth * .94); } }
    for (let r = 9; r < n * .27; r *= 1.42) { g.strokeStyle = `rgba(235,247,250,${.85 - r / n * 2.4})`; g.lineWidth = 1.5; g.beginPath(); dirs.forEach((a, i) => { const q = r * (.8 + R() * .4), X = x + Math.cos(a) * q, Y2 = y + Math.sin(a) * q; if (R() < .2 || !i) g.moveTo(X, Y2); else g.lineTo(X, Y2); }); g.stroke(); }
    const w = g.createRadialGradient(x, y, 0, x, y, n * .16); w.addColorStop(0, 'rgba(245,252,253,.62)'); w.addColorStop(1, 'rgba(245,252,253,0)'); g.fillStyle = w; g.fillRect(0, 0, n, n); };
  const tiles = bump => (g, n) => { const R = rng(21), k = 4, s = n / k; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const v = 108 + R() * 16 | 0; g.fillStyle = bump ? '#c0c0c0' : `rgb(${v},${v - 5},${v - 15})`; g.fillRect(i * s, j * s, s, s); } if (!bump) blots(g, R, 90, n, ['60,54,46', '170,160,142', '96,90,80'], .2, 20, 130); for (let i = 0; i < 9000; i++) { const v = R() < .5 ? 40 : 230; g.fillStyle = `rgba(${v},${v},${v},${R() * .1})`; g.fillRect(R() * n, R() * n, 2, 1); } g.fillStyle = bump ? '#505050' : '#c9c2b2'; for (let i = 0; i < k; i++) { g.fillRect(i * s - 2, 0, 5, n); g.fillRect(0, i * s - 2, n, 5); } };
  // The number over the doors, and the plate of buttons.
  const number = (g, w, h) => { g.fillStyle = '#07090b'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9f4ff'; g.font = `600 ${h * .74}px Roboto, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('27', w * .62, h * .54); g.beginPath(); g.moveTo(w * .14, h * .36); g.lineTo(w * .34, h * .36); g.lineTo(w * .24, h * .7); g.fill(); };
  const buttons = (g, w, h) => { const R = rng(9); g.fillStyle = '#8d949a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .5 ? 60 : 240},${R() < .5 ? 60 : 240},250,.05)`; g.fillRect(0, R() * h, w, 1); } g.fillStyle = '#0b0e12'; g.fillRect(w * .16, h * .05, w * .68, h * .13); g.fillStyle = '#bfe2ff'; g.font = `600 ${h * .085}px Roboto, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('27', w * .5, h * .118); for (let j = 0; j < 12; j++) for (let i = 0; i < 3; i++) { const x = w * (.24 + i * .26), y = h * (.25 + j * .052); g.fillStyle = '#3a4147'; g.beginPath(); g.arc(x, y, w * .075, 0, TAU); g.fill(); g.fillStyle = '#d9dee2'; g.beginPath(); g.arc(x, y, w * .06, 0, TAU); g.fill(); g.fillStyle = '#20262b'; g.font = `600 ${w * .07}px Roboto, Arial, sans-serif`; g.fillText(String(36 - j * 3 - (2 - i)), x, y + 1); } g.fillStyle = '#a5231d'; g.beginPath(); g.arc(w * .5, h * .92, w * .1, 0, TAU); g.fill(); };
  // An office floor as it is seen from outside, far off: ceiling lights, partitions, desks. 8.4 m across, two storeys to a tile.
  const office = (g, w, h) => { const R = rng(4); for (let k = 0; k < 2; k++) { const y = k * h / 2, H = h / 2; g.fillStyle = '#20262c'; g.fillRect(0, y, w, H); const q = g.createLinearGradient(0, y + H * .2, 0, y + H); q.addColorStop(0, '#8c8f8c'); q.addColorStop(1, '#4a4d4d'); g.fillStyle = q; g.fillRect(0, y + H * .24, w, H * .7); for (let i = 0; i < 9; i++) { g.fillStyle = R() < .8 ? '#f4f1e6' : '#59605f'; g.fillRect(i * w / 9 + 5, y + H * .25, w / 9 - 16, H * .035); } for (let i = 0; i < 7; i++) { const x = R() * w; g.fillStyle = `rgba(${30 + R() * 50},${34 + R() * 50},${40 + R() * 46},.85)`; g.fillRect(x, y + H * (.4 + R() * .2), w * (.03 + R() * .09), H * .54); } g.fillStyle = '#23272b'; for (let i = 0; i < 5; i++) g.fillRect(R() * w, y + H * .74, w * .1, H * .2); g.fillStyle = '#9aa0a2'; g.fillRect(0, y, w, H * .2); g.fillStyle = '#e8edf0'; g.fillRect(0, y + H * .19, w, H * .018); } };

  const T1 = (key, w, h, d, m, srgb = true) => once(key, () => { const t = K.shared(tex(cv(w, h, d), srgb)); if (m) t.repeat.set(1 / m, 1 / m); return t; });
  const mats = () => {
    const v = (name, color, o) => K.surface(name, { color, vertexColors: true, ...o }), s = (c, r, k, o) => K.std(c, r, k, { vertexColors: true, ...o }), glass = (color, opacity, o) => { const m = K.mat({ color, roughness: .04, metalness: 0, transparent: true, opacity, depthWrite: false, envMapIntensity: 2.2, ...o }); m.userData.light = true; return m; }, lit = (c, k) => { const m = K.mat({ color: '#000000', emissive: c, emissiveIntensity: k }); m.userData.light = true; return m; };
    const far = once('far', () => paint(1024, 1024, 32, cast(32, 8, false))), near = once('near', () => paint(1024, 1024, 4.2, cast(4.2, 2.1, false))), nearB = once('nearB', () => paint(1024, 1024, 4.2, cast(4.2, 2.1, true), false));
    const tile = s('#ffffff', .2, 0, { map: T1('tile', 1024, 1024, tiles(false), 3.2), envMapIntensity: .8 }); tile.userData.gloss = .62;
    return {
      wall: s('#b3b1ab', .86, 0, { map: far }), roof: s('#bebcb5', .9, 0, { map: far }), pale: s('#c6c4bd', .75, 0), dark: s('#22272b', .6, 0), slot: s('#4c4f50', .9, 0), pane: s('#3c4a54', .12, .5), white: v('paint', '#e6e6e2'),
      cast: s('#a9a7a1', .84, 0, { map: near, bumpMap: nearB, bumpScale: .012 }), office: K.mat({ color: '#5d6468', emissive: '#ffffff', emissiveIntensity: .55, emissiveMap: T1('office', 1024, 1024, office), map: T1('office', 1024, 1024, office), roughness: .2, metalness: .2 }),
      steel: s('#5f6e79', .5, .35), bright: v('brushed', '#c9cfd3'), rail: v('chrome', '#d5dadd', { roughness: .2 }), rib: s('#6c6d6a', .42, .7), black: s('#15171a', .5, .3), cable: s('#3c4044', .5, .7), brushed: v('brushed', '#9aa2a8', { roughness: .34 }),
      carpet: s('#34383d', .95, 0), plaster: s('#85898b', .9, 0), wood: s('#4a3a2c', .6, 0), tile, ceiling: s('#b9bfc3', .5, .3), glass: glass('#1a2a2e', .07, { side: T.DoubleSide }), landing: glass('#16232a', .16, { side: T.DoubleSide }), edge: s('#7fb3ab', .2, 0, { emissive: C('#2b4a48'), emissiveIntensity: .3 }),
      strip: lit('#f1f6ff', 2.2), lamp: lit('#fff1d8', 1.5), led: lit('#7cc6ff', 2.4), number: K.mat({ color: '#000000', emissive: '#ffffff', emissiveIntensity: 1.5, emissiveMap: T1('number', 256, 128, number), roughness: .2 }), buttons: K.mat({ map: T1('buttons', 256, 768, buttons), roughness: .4, metalness: .5 }),
      star: K.mat({ color: '#f2fbfd', roughness: .3, transparent: true, opacity: .95, side: T.DoubleSide, depthWrite: false, map: T1('star', 1024, 1024, star) }),
    };
  };
  const lay = (P, parent, M, name) => { const L = P.into(parent, M, name); for (const o of L) { const m = o.material; if (m.transparent) { o.castShadow = o.receiveShadow = false; o.renderOrder = 5; } if (m.userData.gloss || m.userData.light) o.castShadow = false; o.userData.noContact = true; } return L; };

  // ------------------------------------------------------------------ the headquarters, in their own frame, as scenes/triskelion.js lays them out
  function tower(W, M) {
    const { S } = W, g = new T.Group(), P = new Pile(), R = rng(41), a0 = FRONT - SPAN, a1 = FRONT + SPAN, w = HALF / RO, at = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; g.name = 'Triskelion'; g.position.set(O[0], 0, O[1]); g.rotation.y = A; S.add(g);
    // the front wall, with the shaft let into it; a finer cast beside the shaft, where one stands close
    const n0 = B - w - 9 * RAD, n1 = B + w + 14 * RAD, front = (m, b0, b1, y0, y1, o) => { if (b1 > b0) P.arc(m, RO - 2.6, RO, b0, b1, y0, y1, { ends: true, inner: false, ...o }); };
    front('wall', n1, a1, YB, TOP, { top: 'roof' }); front('wall', a0, n1, Y1 + 5, TOP, { top: 'roof', under: true }); front('wall', a0, n1, YB, 60);
    for (const [b0, b1] of [[Math.max(a0, n0), B - w], [B + w, n1]]) front('cast', b0, b1, 60, Y1 + 5, { step: 1.5 * RAD }); front('cast', B - w, B + w, Y1, Y1 + 5, { under: true, step: 1.5 * RAD }); P.arc('wall', RI, RO - 2.6, a0, a1, TOP - 1.2, TOP, { top: 'roof', ends: false });
    const louvre = (r, b0, b1, y0, y1, n) => { P.arc('pane', r - .4, r + .12, b0, b1, y0, y1, { ends: false, inner: false }); for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n); P.arc('pale', r, r + .8, b0, b1, y - .22, y + .22, { under: true, inner: false }); } for (const b of [b0, b1]) P.arc('wall', r, r + .8, b - .006, b + .006, y0 - .3, y1 + .3, {}); };
    louvre(RO, 6 * RAD, 38 * RAD, 126.5, 137, 5);
    for (const c of [165, 285]) { const b0 = c * RAD - SPAN, b1 = c * RAD + SPAN; P.arc('wall', RI + 1, RO + 2.5, b0, b1, YB, TOP + 8, { top: 'roof' }); P.arc('pale', RO - 2, RO + 3, b0, b1, TOP + 7, TOP + 9.2, { top: 'roof' }); louvre(RO + 2.5, b0 + .06, b0 + .22, 26, 134, 40); louvre(RO + 2.5, b1 - .22, b1 - .06, 26, 134, 40); }
    for (const c of [105, 225, 345]) { const b0 = (c - 21) * RAD, b1 = (c + 21) * RAD; P.arc('pane', 0, 37, b0, b1, YB, TOP - 5, { ends: false }); for (let y = 10; y < TOP - 8; y += 3.1) P.arc('slot', 36.5, 38.4, b0, b1, y, y + .9, { ends: false, inner: false, under: true }); }
    P.arc('wall', 0, RI + .8, 0, TAU, TOP - 6, TOP + 3, { top: 'roof', ends: false, under: true });
    // the block over the bridge, its roof full of plant, and the wings up the island
    const slots = (x, z, w2, y0, n, ry) => P.at(x, 0, z, ry, () => { P.box('pane', 0, y0, 0, w2, n * 1.7, .5); for (let i = 0; i <= n; i++) P.box('pale', 0, y0 + i * 1.7 - .25, .1, w2 + .4, .5, 1.1); });
    P.box('wall', 4, -2, -72, 88, 64, 70, 1, 'roof'); P.box('wall', 4, -2, -146, 88, 64, 78, 1, 'roof'); P.box('wall', 61, 24, -78, 30, 20, 96, 1, 'roof'); P.box('wall', 57, -2, -42, 20, 26, 22); P.box('pale', 61, 43.6, -78, 30.8, 1.2, 96.8, 1, 'roof'); P.box('wall', 4, -2, -194, 98, 78, 22, 1, 'roof'); P.box('pale', 4, 75.4, -194, 99, 1.4, 23, 1, 'roof');
    for (const [x, z, a, d] of [[4, -37.6, 88, 1.4], [4, -184.4, 88, 1.4], [-39.4, -111, 1.4, 148], [47.4, -111, 1.4, 148]]) P.box('pale', x, 61.8, z, a, 1.6, d); slots(48.4, -154, 40, 46, 5, PI / 2); slots(76.3, -92, 34, 33, 3, PI / 2); slots(76.3, -56, 22, 26, 2, PI / 2); slots(53.4, -194, 16, 58, 6, PI / 2);
    for (let i = 0; i < 7; i++) P.box('wall', 73, -2, -104 - i * 6.4, 2.2, 27, 3); P.at(48.2, 0, -80, 0, () => { P.box('dark', .3, 6, 0, .8, 17, 42); P.box('pale', .8, 22.6, 0, 1.6, 1.6, 46); });
    for (let i = 0; i < 80; i++) { const x = lerp(-36, 44, R()), z = lerp(-44, -178, R()); P.box(R() < .3 ? 'slot' : 'pale', x, 62, z, 2 + R() * 9, .4 + R() * 1.8, 2 + R() * 6, .75 + R() * .25); }
    let px = 4, pz = -205, turn = 0; for (const [len, bend, h] of [[122, .17, 46], [122, .2, 40], [116, .16, 34]]) { turn += bend; P.at(px, 0, pz, turn, () => { P.box('wall', 0, -2, -len / 2, 78, h - 9, len + 8, 1, 'slot'); for (const s of [-1, 0, 1]) { P.box('wall', s * 29, h - 11.5, -len / 2, 18, 11.5, len + 4, 1, 'roof'); P.box('pale', s * 29, h - .2, -len / 2, 18.6, .8, len + 4.4, 1, 'roof'); } slots(39.2, -len * .5, len * .55, 10, 4, PI / 2); }); px -= Math.sin(turn) * len; pz -= Math.cos(turn) * len; }
    P.at(px, 0, pz, turn, () => P.arc('wall', 0, 72, 118 * RAD, 242 * RAD, -2, 40, { top: 'roof' }));
    // the crescent over the water, on legs, and the bridges to it
    const c0 = -66 * RAD, c1 = 84 * RAD; P.arc('wall', 98, 106, c0, c1, 9, 25, { top: 'roof', under: true }); P.arc('wall', 124, 134, c0, c1, 9, 25, { top: 'roof', under: true }); P.arc('wall', 105, 125, c0, c1, 9, 13, { top: 'slot', ends: false }); for (const [u, v] of [[0, .045], [.3, .05], [.56, .04], [.94, .06]]) P.arc('wall', 105.5, 124.5, lerp(c0, c1, u), lerp(c0, c1, u + v), 12, 25, { top: 'roof' }); for (const r of [97.6, 133.4]) P.arc('pale', r, r + 1, c0, c1, 24.6, 26, { ends: false }); louvre(134, c0 + .1, c1 - .1, 15, 21, 3);
    for (let i = 0; i < 9; i++) { const a = lerp(c0 + .05, c1 - .05, i / 8); for (const r of [103, 129]) P.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, () => P.box('wall', 0, -6, 0, 6, 15.5, 5)); } for (const a of [-40 * RAD, 26 * RAD]) P.at(0, 0, 0, a, () => { P.box('wall', 0, 12, 77, 12, 7, 46, 1, 'slot'); for (const s of [-1, 1]) P.box('pale', s * 5.6, 19, 77, .9, 1.4, 46); P.box('wall', 0, -4, 78, 7, 16, 4); });
    lay(P, g, M, 'Triskelion'); return g;
  }
  const built = (x0, z0) => { const [x, z] = into(x0, z0), r = Math.hypot(x, z), a = Math.atan2(x, z); if (r < 63 || r > 93 && r < 139 && a > -70 * RAD && a < 88 * RAD || x > -46 && x < 82 && z < -30 && z > -210) return true; let px = 4, pz = -205, t = 0; for (const [l, b] of [[122, .17], [122, .2], [116, .16]]) { t += b; const u = x - px, v = z - pz, e = u * Math.cos(t) - v * Math.sin(t), f = u * Math.sin(t) + v * Math.cos(t); if (Math.abs(e) < 47 && f < 8 && f > -l - 8) return true; px -= Math.sin(t) * l; pz -= Math.cos(t) * l; } return Math.hypot(x - px, z - pz) < 80; };

  // ------------------------------------------------------------------ the shaft, in the car's frame
  const CARS2 = [[PITCH, -12.8], [-PITCH, 15.4]];   // the lifts beside it: across, up
  function shaft(W, M) {
    const g = new T.Group(), P = new Pile(), R = rng(27), lite = W.lite, back = WALL - .5, L0 = 1.9, near = lite ? 2 : 4; g.name = 'Lift shaft'; g.position.set(...HOME.p); g.rotation.y = HOME.ry; W.S.add(g);
    const lo = Math.ceil((Y0 - Y - L0) / FLOOR), hi = Math.floor((Y1 - Y - L0) / FLOOR), deep = 7.5;
    // the recess: cheeks at both ends
    for (const s of [-1, 1]) P.box('cast', s * (HALF + .1), Y0 - Y, WALL - 1.1, .5, Y1 - Y0, 2.6);
    for (let k = lo; k <= hi; k++) {
      const y = L0 + k * FLOOR, close = Math.abs(k + .4) <= near;   // y: a landing's floor
      // the edge of the storey: a steel band, a line of light under it
      P.box('steel', 0, y - .75, back + .14, HALF * 2, .75, .36, .9 + R() * .1); P.box('strip', 0, y - .8, back + .24, HALF * 2, .045, .1); P.box('bright', 0, y - .04, back + .22, HALF * 2, .04, .3);
      if (!close) { const u = R(), q = (a, b, c, d) => P.quad('office', [[-HALF, a, back], [HALF, a, back], [HALF, b, back], [-HALF, b, back]], 1, [[u, c], [u + 1.8, c], [u + 1.8, d], [u, d]]); q(y, y + FLOOR - .75, 0, .5); }
      else {
        // a lit corridor behind glass: floor, ceiling with lamps, partitions, doors, a rail, a few desks
        P.box('carpet', 0, y - .06, back - deep / 2, HALF * 2, .06, deep); P.quad('ceiling', [[-HALF, y + 3.3, back - deep], [HALF, y + 3.3, back - deep], [HALF, y + 3.3, back], [-HALF, y + 3.3, back]], .8); P.box('plaster', 0, y, back - deep, HALF * 2, 3.3, .1);
        for (const s of [-1, 1]) P.box('plaster', s * HALF, y, back - deep / 2, .1, 3.3, deep, .8); for (let i = 0; i < 6; i++) for (const z of [1.6, 4.6]) if (R() < .9) P.box('strip', -HALF + 1.2 + i * 2.5, y + 3.26, back - z, 1.5, .03, .28);
        for (let i = 0; i < 4; i++) { const x = -HALF + 1.6 + i * 3.8; P.box('wood', x, y, back - deep + .08, 1, 2.3, .06, .7 + R() * .4); P.box('bright', x + .38, y + 1, back - deep + .14, .03, .3, .04); if (R() < .75) P.box('landing', x + 1.9, y + .1, back - deep + 2.2, 2.6, 2.7, .03); }
        for (let i = 0; i < 3; i++) { const x = lerp(-HALF + 1.5, HALF - 1.5, R()), z = back - 3.6 - R() * 2; P.box('white', x, y + .7, z, 1.6, .05, .8); P.box('black', x, y + .95, z - .1, .6, .36, .04); for (const s of [-.7, .7]) P.box('black', x + s, y, z, .05, .7, .7); }
        P.box('landing', 0, y, back + .02, HALF * 2, 3.42, .03);
      }
      // the doors of each landing, one pair for each lift, and posts between
      for (const x of [-PITCH, 0, PITCH]) { for (const s of [-1, 1]) P.box('steel', x + s * .98, y, back + .16, .16, 2.55, .22); P.box('steel', x, y + 2.4, back + .16, 2.1, .3, .24); if (close) { P.box('steel', x, y, back + .12, .07, 2.4, .1); P.box('landing', x, y + .1, back + .12, 1.8, 2.3, .03); P.box('steel', x, y, back + .12, 1.9, .12, .1); P.box('strip', x, y + 2.5, back + .3, .34, .1, .02); } }
      // brackets of the rails
      for (const x of [-PITCH, 0, PITCH]) for (const s of [-1, 1]) for (const u of close ? [0, .5] : [0]) P.box('steel', x + s * 2.06, y - .5 + u * FLOOR, back + .28, .12, .14, .62, .85);
      if (close) P.box('steel', 0, y - .52, back + .5, HALF * 2, .18, .1, .8);
    }
    // guide rails, a lift's own pair; the cables; the counterweight between two shafts
    const y0 = Y0 - Y, y1 = Y1 - Y; for (const x of [-PITCH, 0, PITCH]) for (const s of [-1, 1]) { P.box('bright', x + s * 2.06, y0, back + .62, .016, y1 - y0, .09); P.box('steel', x + s * 2.06, y0, back + .58, .13, y1 - y0, .02); }
    for (const [x, y] of [[0, 0], ...CARS2]) { for (const u of [-.24, -.08, .08, .24]) P.rod('cable', [x + u, y + CAR.H + .5, -.35], [x + u, y1, -.35], .011, 1, 5); const w = [x + 2.5, y - (x ? 9 : 5.2)]; P.box('black', w[0], w[1], back + .5, .56, 3, .24); for (let i = 0; i < 12; i++) P.box('steel', w[0], w[1] + .12 + i * .23, back + .63, .5, .2, .03, .7 + (i % 3) * .12); for (const u of [-.1, .1]) P.rod('cable', [w[0] + u, w[1] + 3, back + .5], [w[0] + u, y1, back + .5], .01, 1, 4); }
    // the machine beam overhead
    P.box('steel', 0, y1 - .7, -.5, HALF * 2, .6, .5); for (const x of [-PITCH, 0, PITCH]) P.rod('black', [x - .4, y1 - 1, -.35], [x + .4, y1 - 1, -.35], .34, 1, 18);
    lay(P, g, M, 'Lift shaft');
    for (const [x, y] of CARS2) { const c = car(W.S, M, { plain: true }); W.S.scene.remove(c); c.position.set(x, y, 0); g.add(c); }
    return g;
  }

  // ------------------------------------------------------------------ the car
  function car(S, M, { plain = false } = {}) {
    const g = new T.Group(), P = new Pile(), { X, Z, H } = CAR, R = rng(12); g.name = plain ? 'Lift' : 'Lift car'; S.add(g); const bolt = (x, y, z, n = [0, 1, 0]) => { if (!plain) P.rod('bright', [x, y, z], [x + n[0] * .012, y + n[1] * .012, z + n[2] * .012], .013, .9, 6); };
    // floor: tiles on a steel tray
    P.quad('tile', [[-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z]], 1, [[-X, -Z], [X, -Z], [X, Z], [-X, Z]].map(p => [p[0] + .1, p[1] + .3])); P.box('steel', 0, -.3, 0, X * 2 + .16, .28, Z * 2 + .16, .85); for (const z of [-.8, 0, .8]) P.box('black', 0, -.46, z, X * 2, .16, .14);
    // corner posts, sills and heads; the beam at the foot of the glass with its bolted plates
    for (const x of [-1, 1]) for (const z of [-1, 1]) if (x < 0 && z > 0) for (const y of [.5, H - .5]) P.box('bright', -X - .02, y, Z + .02, .09, .06, .09); else P.box('steel', x * (X + .02), 0, z * (Z + .02), .1, H + .1, .1);   // the south corner over the river is glass to glass, two clamps for (const z of [1]) { P.box('steel', 0, 0, z * (Z - .02), X * 2 - .06, .16, .1); P.box('steel', 0, H - .1, z * (Z + .02), X * 2, .2, .1); }
    for (const x of [-1, 1]) { P.box('steel', x * (X - .02), 0, 0, .1, .16, Z * 2 - .06); P.box('steel', x * (X + .02), H - .1, 0, .1, .2, Z * 2); }
    for (const x of [-1.2, -.4, .4, 1.2]) { P.box('bright', x, .16, Z - .02, .34, .012, .075, .8); for (let i = 0; i < 6; i++) bolt(x - .13 + i * .052, .172, Z - .02); } for (const x of [-1, 1]) for (const z of [-.7, .7]) { P.box('bright', x * (X - .02), .16, z, .075, .012, .34, .8); for (let i = 0; i < 5; i++) bolt(x * (X - .02), .172, z - .12 + i * .06); }
    // glass: the side over the river in three lights with slim steel joints, an end in two about a broad steel post
    P.box('glass', 0, .16, Z + .035, X * 2 - .1, H - .26, .014); for (const x of [-X / 3 * 1.05, X / 3 * 1.05]) { P.box('black', x, .16, Z + .035, .014, H - .26, .018); for (const y of [.5, H - .5]) P.rod('bright', [x, y, Z], [x, y, Z + .09], .035, 1, 12); }
    for (const x of [-1, 1]) { P.box('glass', x * (X + .035), .16, 0, .014, H - .26, Z * 2 - .1); if (x > 0) { P.box('steel', X + .005, .16, POST, .09, H - .26, .4); P.box('brushed', X - .045, .3, POST, .012, H - .55, .36); for (const y of [.36, H - .33]) for (const z of [-.14, .14]) bolt(X - .05, y, POST + z, [-1, 0, 0]); } else P.box('black', -X - .035, .16, .1, .018, H - .26, .014); }
    // two round rails before the glass, on brackets
    for (const y of [.92, 1.06]) { P.rod('rail', [-X + .1, y, Z - .075], [X - .1, y, Z - .075], .019, 1, 10); for (const x of [-1, 1]) for (const [a, b] of x > 0 ? [[-Z + .1, POST - .24], [POST + .24, Z - .1]] : [[-Z + .1, Z - .1]]) P.rod('rail', [x * (X - .075), y, a], [x * (X - .075), y, b], .019, 1, 10); }
    for (const x of [-1.45, -.58, .58, 1.45]) { P.rod('rail', [x, .92, Z - .075], [x, .92, Z + .03], .012, 1, 6); P.rod('rail', [x, 1.06, Z - .075], [x, 1.06, Z + .03], .012, 1, 6); }
    // the door side: ribbed metal, the glazed doors in their steel frame, the number over them, the buttons beside them
    const D = .86, dz = -Z; for (const s of [-1, 1]) { const a = D + .09, w = X - a; P.box('rib', s * (a + w / 2), 0, dz - .05, w, H, .05, .55); const n = plain ? 10 : 34; for (let i = 0; i < n; i++) P.box('rib', s * (a + (i + .5) * w / n), .14, dz - .025 + (s > 0 ? 0 : -dent(a + (i + .5) * w / n)), w / n * .56, H - .2, .026, .85 + (i % 2) * .12); P.box('bright', s * (a + w / 2), 0, dz, w, .14, .03, .85); P.box('steel', s * (D + .045), 0, dz - .02, .1, 2.45, .16); P.rod('rail', [s * (a + .06), .99, dz + .075], [s * (X - .12), .99, dz + .075], .019, 1, 10); for (const u of [.12, w - .16]) P.rod('rail', [s * (a + u), .99, dz + .075], [s * (a + u), .99, dz], .012, 1, 6); }
    P.box('steel', 0, 2.35, dz - .02, D * 2 + .19, .14, .16); P.box('rib', 0, 2.49, dz - .05, D * 2 + .19, H - 2.49, .05, .7); for (const s of [-1, 1]) { P.box('glass', s * D / 2, .14, dz - .06, D - .12, 2.12, .012); for (const u of [.04, D - .04]) P.box('steel', s * u, .02, dz - .06, .07, 2.33, .045); P.box('steel', s * D / 2, .02, dz - .06, D - .1, .13, .045); P.box('steel', s * D / 2, 2.25, dz - .06, D - .1, .1, .045); } P.box('bright', 0, -.01, dz - .06, D * 2, .02, .12, .8);
    P.box('black', 0, 2.54, dz - .01, .46, .23, .03); const face = (m, x, y, z, w, h) => P.quad(m, [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], 1, [[0, 0], [1, 0], [1, 1], [0, 1]]); face('number', 0, 2.56, dz + .008, .38, .19); P.box('brushed', 1.3, .82, dz + .005, .3, .9, .02); face('buttons', 1.3, .84, dz + .017, .27, .86);
    // ceiling: a steel grid with six lit panels let into it; on the roof the frame, the hitch, a box of gear
    for (let i = 0; i <= 3; i++) P.box('ceiling', lerp(-X, X, i / 3), H - .1, 0, .3, .1, Z * 2, .8); for (const z of [-Z, 0, Z]) P.box('ceiling', 0, H - .1, z, X * 2, .1, .3, .8); P.box('steel', 0, H, 0, X * 2 + .1, .07, Z * 2 + .1); for (let i = 0; i < 3; i++) for (const z of [-Z / 2, Z / 2]) P.box('strip', lerp(-X, X, (i + .5) / 3), H - .035, z, X * 2 / 3 - .32, .02, Z - .32);
    for (const z of [-1.1, -.35, 1.1]) P.box('steel', 0, H + .07, z, X * 2, .16, .1, .8); for (const x of [-1.2, 1.2]) P.box('steel', x, H + .07, 0, .1, .16, Z * 2, .8); P.box('black', 0, H + .23, -.35, .7, .22, .2); P.box('brushed', -1, H + .23, .4, .7, .3, .4); P.box('black', .9, H + .23, .3, .5, .18, .7); for (const s of [-1, 1]) { P.box('black', s * (X + .22), H - .2, -Z - .12, .24, .4, .2); P.box('black', s * (X + .22), -.4, -Z - .12, .24, .3, .2); }
    lay(P, g, M, plain ? 'Lift' : 'Lift car');
    if (!plain) { const [x, y, z] = CRACK, q = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), M.star); q.position.set(x, y, z); q.rotation.y = PI / 2; q.renderOrder = 6; q.name = 'Cracked glass'; q.userData.noContact = true; g.add(q); g.position.set(...HOME.p); g.rotation.y = HOME.ry; }
    g.updateMatrixWorld(true); return g;
  }
  const POST = .42, CRACK = [-CAR.X - .02, 1.62, -.62], dent = x => .035 * Math.exp(-(((x - 1.32) / .16) ** 2));   // the broad post on the north end; where a man has hit the glass; ribs pushed in

  window.ELEVATOR = { AT, CAR, HOME, POST, CRACK, world, built, mats, tower, shaft, car, RAD };
})();
