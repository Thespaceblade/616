// 616 | The Stark Expo's fittings (Iron Man 2), for scenes/expo2010.js: what stands on, in and between the pavilions that file lays out.
//
// Each of these adds plain parts to the scene's own static kit (kit.box, kit.cyl, kit.rod, kit.add, kit.push and kit.pop), so they cost no draws:
//   EXPO_SET.pavilion(kit, M, type, accent, i)     in a pavilion's frame, front at +z: floors, window frames, an entrance, lit rooms, steps
//   EXPO_SET.main(kit, M)                          the same for the main pavilion
//   EXPO_SET.kiosk(kit, M, colour, i)              counter, shutter, striped valance and lit shelves of an avenue stand
//   EXPO_SET.lights(kit, M, spans)                 strings of bulbs, each from [x, y, z] to [x, y, z]
//   EXPO_SET.plaza(kit, M, list)                   [{ x, z, y, ry, kind }]: 'bench' | 'planter' | 'board' | 'flag' | 'bin'
//   EXPO_SET.lamp()                                -> [post, globe]: the plaza's lamp post for close views, 6 m
//   EXPO_SET.paving()                              -> { map, rough }: granite slabs, 4 x 4 m
//   M: { white, conc, metal, dark, neon, glass }, the scene's materials with corner colours
//
// Invented, as the film shows these only in passing: which fittings stand where, and their design. Nothing carries an exhibitor's name.
window.EXPO_SET = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), SIDES = [-1, 1], WARM = ['#ffd9a0', '#ffe9c8', '#ffc98a', '#cfe4ff'];
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const at = (x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(1, 1, 1));

  // a door between two lit posts, a canopy over it, three steps in front
  function entrance(kit, M, z, w, ac, y = 0) {
    for (const s of SIDES) { kit.box(M.white, s * (w / 2 + .3), y + 2.1, z, .5, 4.2, .9, '#e6e9ec'); kit.box(M.neon, s * (w / 2 + .02), y + 2.1, z + .3, .08, 3.8, .1, ac); }
    kit.box(M.white, 0, y + 4.3, z + 1, w + 2.4, .28, 3.2, '#eef0f2'); kit.box(M.neon, 0, y + 4.12, z + 2.5, w + 2, .08, .1, '#fff2dc'); kit.box(M.dark, 0, y + 2, z - .3, w, 4, .1, '#141a22'); kit.box(M.neon, 0, y + 3.2, z - .22, w - .5, .7, .06, '#ffe2b4');
    for (let k = 0; k < 4; k++) kit.box(M.metal, (k - 1.5) * w / 4, y + 1.35, z - .2, .07, 2.7, .1, '#8b9298'); for (let k = 0; k < 3; k++) kit.box(M.conc, 0, .1 + k * .13, z + 3 - k * .42, w + 3 - k * .3, .2, 1.6, '#8f8d88');
  }
  // rooms seen through glass: lit ceilings, stands and counters
  const rooms = (kit, M, xs, y, z, d, i) => xs.forEach((x, k) => { const h = hash(i * 7 + k * 3 + y); if (h < .22) return; kit.box(M.neon, x, y + 3.2, z, 1.7, .07, d * .5, WARM[(h * 9 | 0) % 4]); kit.box(M.dark, x + h - .5, y + .55, z + (h - .5) * d * .4, 1.3 + h, 1.1, .8, ['#3b4450', '#5a4636', '#46505c'][k % 3]); if (h > .6) kit.box(M.neon, x, y + 1.7, z - d * .22, 1.5, 1, .06, ['#6fc4ff', '#ffb36b', '#9fe0c0', '#ff8f8f'][(h * 17 | 0) % 4]); });

  function pavilion(kit, M, type, ac, i) {
    if (type === 0) {          // saucer: ribs under the dish, a ring of windows, a framed drum with two floors
      for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; kit.rod(M.white, V(Math.sin(a) * 6.4, 10.4, Math.cos(a) * 6.4), V(Math.sin(a) * 14.2, 13.1, Math.cos(a) * 14.2), .13, '#cfd5da', 5); kit.box(M.neon, Math.sin(a + .15) * 13.2, 14.4, Math.cos(a + .15) * 13.2, 2.2, .5, .12, WARM[k % 4], a + .15); }
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; kit.box(M.metal, Math.sin(a) * 7.05, 5, Math.cos(a) * 7.05, .09, 10, .16, '#aab1b8', a); } for (const y of [.25, 3.9, 7.4]) kit.cyl(M.dark, 0, y, 0, 6.9, .3, '#343a42', { seg: 24 }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + i; kit.box(M.neon, Math.sin(a) * 4, y0(k), Math.cos(a) * 4, 2, .08, 1.2, WARM[k % 4], a); }
      kit.cyl(M.metal, 0, 17.8, 0, .16, 3.4, '#c8ced3', { seg: 6 }); kit.box(M.neon, 0, 19.6, 0, .4, .4, .4, '#ff4a3a'); entrance(kit, M, 7.4, 4.2, ac);
    } else if (type === 1) {   // vault: a framed back wall, purlins between the ribs, stands inside
      for (let k = -5; k <= 5; k++) kit.box(M.metal, k * 2.2, 6, -11.8, .12, 12, .2, '#aeb5bb'); for (const y of [3, 6, 9]) kit.box(M.metal, 0, y, -11.8, 24, .12, .2, '#aeb5bb'); for (let k = 1; k < 8; k++) { const a = k / 8 * PI; kit.rod(M.white, V(Math.cos(a) * 13, Math.sin(a) * 14.6, -9), V(Math.cos(a) * 7.4, Math.sin(a) * 7.4, 9), .16, '#d6dade', 5); }
      rooms(kit, M, [-8, -5, -2, 2, 5, 8], .2, -8, 6, i); kit.cyl(M.conc, 0, .12, 0, 15, .24, '#8b8984', { seg: 32 }); for (const s of SIDES) { kit.box(M.white, s * 6.4, 1.3, 11.4, .5, 2.6, .5, '#e6e9ec'); kit.box(M.neon, s * 6.4, 2.75, 11.4, .56, .2, .56, ac); }
    } else if (type === 2) {   // cone: a lit band of windows round its foot, a landing, fins up the side
      for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; kit.box(k % 4 ? M.neon : M.metal, Math.sin(a) * 12.02, 3.1, Math.cos(a) * 12.02, k % 4 ? 2.1 : .3, k % 4 ? 1.5 : 4.6, .1, k % 4 ? WARM[(k * 5 + i) % 4] : '#8b9298', a); } kit.cyl(M.white, 0, 5.15, 0, 12.5, .3, '#e6e9ec', { seg: 28 });
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; kit.rod(M.white, V(Math.sin(a) * 7.3, 5.2, Math.cos(a) * 7.3), V(Math.sin(a) * 1.4 - 1.7, 25, Math.cos(a) * 1.4), .16, '#d6dade', 5); } entrance(kit, M, 12.2, 4.4, ac);
    } else if (type === 3) {   // glass box: floors, window frames, columns, people's rooms
      for (const y of [4.6, 9.1, 13.6]) kit.box(M.dark, 0, y, 0, 29.4, .35, 15.4, '#3a4048'); for (let k = -5; k <= 5; k++) for (const z of [-8.05, 7.9]) kit.box(M.metal, k * 2.95, 9, z, .1, 17.4, .14, '#9aa1a8'); for (const s of SIDES) for (let k = -2; k <= 2; k++) kit.box(M.metal, s * 15, 9, k * 3.2, .14, 17.4, .1, '#9aa1a8');
      for (const y of [1, 4.8, 9.3, 13.8]) rooms(kit, M, [-12, -9, -6, -3, 0, 3, 6, 9, 12], y, 1, 10, i + y); for (const s of SIDES) for (const z of [-5, 5]) kit.cyl(M.white, s * 9, 9, z, .3, 17.6, '#dfe3e6', { seg: 8 }); for (let k = 0; k < 5; k++) kit.box(M.metal, -10 + k * 5, 19.5, (k % 2) * 4 - 2, 2.4, 1.5, 2, '#7b8289'); entrance(kit, M, 8.6, 5, ac);
    } else {                   // ribbon arches: rails between them, a glazed hall behind
      for (let k = 1; k < 9; k++) { const a = k / 9 * PI; kit.rod(M.white, V(Math.cos(a) * 10, Math.sin(a) * 15, -10), V(Math.cos(a) * 12.4, Math.sin(a) * 18.6, 10), .13, '#d6dade', 5); } kit.box(M.dark, 0, 3.2, 18.06, 20.6, 4.6, .1, '#141a22'); for (let k = 0; k < 9; k++) { kit.box(M.metal, -10.2 + k * 2.55, 3.2, 18.14, .12, 4.8, .12, '#9aa1a8'); if (k < 8 && hash(k + i) > .25) kit.box(M.neon, -8.9 + k * 2.55, 3.6 + hash(k) * .5, 18.13, 2, 2.4, .04, WARM[(k + i) % 4]); } kit.box(M.white, 0, 6.15, 14.6, 23, .3, 9.6, '#eef0f2'); kit.box(M.neon, 0, 5.92, 19.3, 22, .08, .1, ac);
    }
  }
  const y0 = k => (k % 2 ? 3.6 : 7.1);

  function main(kit, M) {
    const at0 = (a, r, q = .72) => [Math.sin(a) * r, Math.cos(a) * r * q];
    for (const y of [.3, 7.6, 15.4]) kit.cyl(M.dark, 0, y, 0, 45, .5, '#343a42', { seg: 48, sz: .72 }); for (let k = 0; k < 72; k++) { const a = (k + .5) / 72 * TAU, [x, z] = at0(a, 46.2); kit.box(M.metal, x, 12, z, .14, 23.4, .2, '#9aa1a8', a); }
    for (let f = 0; f < 3; f++) for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, h = hash(k * 3 + f * 11); if (h < .3) continue; const [x, z] = at0(a, 42 - h * 3); kit.box(M.neon, x, 5.6 + f * 7.6, z, 3.2, .1, 1.6, WARM[(h * 13 | 0) % 4], a); if (h > .62) kit.box(M.neon, x, 2.6 + f * 7.6, z, 2.4, 1.5, .08, ['#6fc4ff', '#ffb36b', '#ff8f8f'][k % 3], a); }
    for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, [x, z] = at0(a, 51.6, .76), [x1, z1] = at0(a, 20, .76); kit.rod(M.white, V(x, 24.1, z), V(x1, 33.2, z1), .16, '#d3d8dc', 4); kit.box(M.neon, x * 1.004, 22.9, z * 1.004, 1.5, .16, .14, '#fff2dc', a); }
    for (let k = 0; k < 5; k++) kit.box(M.conc, 0, .1 + k * .14, 42 - k * .5, 46 - k * .8, .2, 5, '#8f8d88'); for (let k = -4; k <= 4; k++) { if (!k) continue; kit.cyl(M.metal, k * 6.4, 7, 47, .1, 14, '#c8ced3', { seg: 6 }); kit.box(M.white, k * 6.4 + 1.1, 12.6, 47, 2, 2.6, .05, k % 2 ? '#b3121c' : '#eef0f2', .3); }
  }

  function kiosk(kit, M, col, i) {     // front at +z; the stand is a six-sided booth 2.3 m in radius
    kit.box(M.dark, 0, 1.75, 1.95, 2.3, 1.35, .12, '#1a1512'); kit.box(M.neon, 0, 2.3, 1.99, 2.1, .14, .06, '#ffe2b4'); for (const y of [1.4, 1.85]) for (let k = 0; k < 6; k++) kit.box(M.white, -.85 + k * .34, y, 2.03, .2, .26 + .1 * hash(k + i), .06, ['#c8281e', '#e8e4da', '#2a5fa8', '#d8a447'][(k + i) % 4]);
    kit.box(M.white, 0, 1.02, 2.3, 2.7, .08, .6, '#d9dde0'); kit.box(M.white, 0, .52, 2.06, 2.5, 1, .1, col); for (let k = 0; k < 12; k++) { const a = (k + .5) / 12 * TAU; kit.box(M.white, Math.sin(a) * 2.5, 2.72, Math.cos(a) * 2.5, 1.28, .42, .05, k % 2 ? '#f4f1ea' : col, a); } kit.cyl(M.metal, 0, 4.7, 0, .05, .8, '#c8ced3', { seg: 5 });
  }

  function lights(kit, M, spans) { spans.forEach(([a, b], j) => { const n = 9, p = k => { const t = k / n; return V(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * 1.1, a[2] + (b[2] - a[2]) * t); }; for (let k = 0; k < n; k++) { kit.rod(M.dark, p(k), p(k + 1), .014, '#20242a', 3); if (k) { const q = p(k); kit.box(M.neon, q.x, q.y - .1, q.z, .13, .17, .13, (k + j) % 5 ? '#ffdca8' : '#ff9d7a'); } } }); }

  function plaza(kit, M, list) {
    list.forEach(({ x, z, y = 0, ry = 0, kind }, i) => { kit.push(x, y, z, ry);
      if (kind === 'bench') { for (const s of SIDES) { kit.box(M.metal, s * .8, .22, 0, .07, .44, .46, '#4a4f55'); kit.box(M.metal, s * .8, .66, -.22, .07, .5, .06, '#4a4f55', 0, -.16); } for (let k = 0; k < 4; k++) kit.box(M.conc, 0, .46, -.17 + k * .12, 1.9, .045, .095, '#7d5a3a'); for (let k = 0; k < 3; k++) kit.box(M.conc, 0, .6 + k * .12, -.215 - k * .02, 1.9, .095, .04, '#7d5a3a', 0, -.16); }
      else if (kind === 'planter') { kit.cyl(M.conc, 0, .36, 0, 1.05, .72, '#a9a6a0', { seg: 14, top: 1.12 }); kit.cyl(M.conc, 0, .75, 0, 1.24, .1, '#bdbab3', { seg: 14 }); kit.cyl(M.dark, 0, .8, 0, 1.08, .06, '#241c14', { seg: 12 }); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = .28 * Math.sqrt(k); kit.ball(M.conc, Math.cos(a) * r, 1.02 + .22 * hash(k + i), Math.sin(a) * r, .34, .3, .34, ['#2f4a26', '#3c5a2c', '#27401f'][k % 3]); if (k % 2) kit.ball(M.conc, Math.cos(a) * r * 1.15, 1.3 + .1 * hash(k), Math.sin(a) * r * 1.15, .1, .08, .1, ['#c8374a', '#e8dcc8', '#d8a447'][(k + i) % 3]); } }
      else if (kind === 'board') { for (const s of SIDES) kit.box(M.metal, s * .72, 1.2, 0, .09, 2.4, .12, '#5a6067'); kit.box(M.dark, 0, 1.55, 0, 1.4, 1.5, .14, '#1a1f27'); for (const s of SIDES) { kit.box(M.neon, 0, 1.55, s * .075, 1.26, 1.34, .02, '#24507c'); kit.box(M.neon, 0, 2.05, s * .088, 1.1, .16, .01, '#e8f2ff'); for (let k = 0; k < 5; k++) kit.box(M.neon, -.36 + hash(k + i) * .72, 1.2 + hash(k * 3 + i) * .62, s * .088, .16, .1, .01, ['#ff8f6b', '#8fe0ff', '#ffe08a'][k % 3]); } kit.box(M.white, 0, 2.46, 0, 1.62, .1, .3, '#b3121c'); }
      else if (kind === 'bin') { kit.cyl(M.dark, 0, .45, 0, .28, .9, '#3a4048', { seg: 12 }); kit.cyl(M.metal, 0, .93, 0, .31, .08, '#9aa1a8', { seg: 12 }); }
      else { kit.cyl(M.metal, 0, 5.5, 0, .07, 11, '#c8ced3', { seg: 6 }); kit.cyl(M.conc, 0, .15, 0, .3, .3, '#a9a6a0', { seg: 8 }); const c = ['#b3121c', '#eef0f2', '#1f4f9a', '#d8a447', '#2c7a55'][i % 5]; for (let k = 0; k < 4; k++) kit.box(M.white, .32 + k * .5, 10 - k * .06 + Math.sin(k * 1.7 + i) * .05, Math.sin(k * 1.5 + i) * .16, .52, 1.3, .03, c, Math.cos(k * 1.5 + i) * .4); }
      kit.pop(); });
  }

  function lamp() {
    const L = (p, n) => new T.LatheGeometry(p.map(([r, y]) => new T.Vector2(r, y)), n), post = L([[0, 0], [.25, 0], [.25, .1], [.2, .16], [.17, .5], [.12, .6], [.085, .72], [.065, 2.6], [.075, 2.64], [.075, 2.74], [.06, 2.8], [.05, 5.2], [.1, 5.3], [.17, 5.44], [.18, 5.5], [0, 5.5]], 20);
    const globe = new T.SphereGeometry(.26, 28, 20); globe.translate(0, 5.74, 0); return [post, globe];
  }

  function paving() {
    const N = 1024, R = K.rng(616), S = N / 4, tone = [], cv = f => K.cv(N, N, f); for (let i = 0; i < 64; i++) tone.push(R());
    const slabs = (g, f) => { let i = 0; for (let r = 0; r < 4; r++) for (let c = -1; c < 2; c++) { const t = tone[(r * 2 + ((c + 2) % 2)) % 64]; f(c * S * 2 + (r % 2) * S, r * S, S * 2, S, t, i++); } };
    const map = cv(g => { g.fillStyle = '#1d1c1b'; g.fillRect(0, 0, N, N); slabs(g, (x, y, w, h, t) => { const v = 88 + t * 34 | 0; g.fillStyle = `rgb(${v},${v - 1},${v - 4})`; g.fillRect(x + 3, y + 3, w - 6, h - 6); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 3, y + 3, w - 6, 2); });
      for (let i = 0; i < 26000; i++) { const d = R(); g.fillStyle = d < .5 ? `rgba(0,0,0,${.05 + R() * .16})` : `rgba(235,232,225,${.04 + R() * .13})`; g.fillRect(R() * N, R() * N, 1 + R() * 2, 1 + R() * 2); }
      for (let i = 0; i < 34; i++) { const x = R() * N, y = R() * N, r = 14 + R() * R() * 120; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, `rgba(12,11,10,${.06 + (i % 5) * .035})`); q.addColorStop(1, 'rgba(12,11,10,0)'); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(24,22,20,.5)'; g.beginPath(); g.ellipse(R() * N, R() * N, 2 + R() * 3, 2 + R() * 2, 0, 0, TAU); g.fill(); } });
    const rough = cv(g => { g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, N, N); slabs(g, (x, y, w, h, t) => { const v = 118 + t * 80 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + 4, y + 4, w - 8, h - 8); }); for (let i = 0; i < 90; i++) { const x = R() * N, y = R() * N, r = 20 + R() * 90, q = g.createRadialGradient(x, y, 0, x, y, r), d = R() < .5 ? 40 : 235; q.addColorStop(0, `rgba(${d},${d},${d},.3)`); q.addColorStop(1, `rgba(${d},${d},${d},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } });
    const wrap = (c, srgb) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t; }; return { map: wrap(map, true), rough: wrap(rough) };
  }
  return { pavilion, main, kiosk, lights, plaza, lamp, paving };
})();
