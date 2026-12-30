// 616 • The shop street in Red Hook, 1943: the fronts of its two main rows, their shop windows, and what stands on the pavement.
//
//   const F = FRONTS43(S, origin);
//   F.at(x, y, z, ry, fn)          move the frame, as in rebirth43.js
//   F.building(w, d, spec)         one building; its street front is on z=0 facing +z, its middle at x=0. Returns its height
//   F.dress(world)                 poles, wires, a pushcart, bins, a letter box
//   F.finish()                     one mesh for each finish
// spec: style (a key of STYLE), col, floors, trade (a key of TRADES; none is a plain ground floor), awning, left/right (that side is on
//   a street and has windows), escape (its x; the fire escape itself is drawn by rebirth43.js), poster (words on the bare side wall).
//
// The film shot this street on Dale Street in Manchester's Northern Quarter: Victorian commercial buildings, no two alike, with shops
// below and dressed stone or patterned brick above, given period signs and American cars. The bicycle shop and the bridal shop stood in
// it too. Judged: every building's design, the order of the other shops, and all their lettering, which names a trade and no owner.
window.FRONTS43 = (() => {
  'use strict';
  const { T, rng, cv, tex, C } = K, PI = Math.PI, half = PI / 2, sides = [-1, 1];
  const IRON = '#2a2c2b', BRASS = '#a97a3c', STONE = '#b3a184', DARK = '#1c1a18', CREAM = '#d9ceb2', OAK = '#6f4a2e';
  const GH = 4.32, SKIN = .3;                  // the ground floor's height; how deep the windows sit in the wall

  // ---------- the buildings: what each front is made of and how its windows are cut
  const STYLE = {
    italianate: { fin: 'brick', col: '#8a6554', bay: 2.35, ww: 1.14, wh: 2.12, fh: 3.3, head: 'seg', trim: '#8c7762', crown: 'bracket', crownCol: '#4b4036', sash: '#cfc4a6' },
    romanesque: { fin: 'brick', col: '#a8906f', bay: 2.95, ww: 1.72, wh: 2.35, fh: 3.55, head: 'flat', topHead: 'arch', trim: '#96553a', crown: 'corbel', crownCol: '#96553a', piers: true, sash: '#4a3a2c' },
    castiron:   { fin: 'paint', col: '#c5bda6', bay: 2.55, ww: 1.9, wh: 2.5, fh: 3.6, head: 'round', trim: '#c5bda6', crown: 'bracket', crownCol: '#b9b098', columns: true, sash: '#6d6a5c' },
    limestone:  { fin: 'stone', col: '#b8a98c', bay: 3.1, ww: 1.02, wh: 2.2, fh: 3.65, head: 'flat', topHead: 'arch', trim: '#c4b698', crown: 'balustrade', crownCol: '#bfb092', pair: true, sash: '#4f4c42' },
    tenement:   { fin: 'brick', col: '#7f584a', bay: 2.62, ww: 1.16, wh: 2.02, fh: 3.24, head: 'flat', trim: '#a99a80', crown: 'dentil', crownCol: '#3f3a34', sash: '#c9bfa2' },
    painted:    { fin: 'brick', col: '#b7a58c', bay: 2.5, ww: 1.14, wh: 2.02, fh: 3.24, head: 'seg', trim: '#7d6f60', crown: 'dentil', crownCol: '#5c4c40', sash: '#59503f' },
    warehouse:  { fin: 'brick', col: '#745a4e', bay: 3.7, ww: 2.15, wh: 2.35, fh: 3.7, head: 'seg', trim: '#6b4a3e', crown: 'corbel', crownCol: '#7a5648', shutters: '#3d4a45', sash: '#3a3d3a' },
  };
  // name on the board, gilt on the glass, the shopfront's paint, its lettering
  const TRADES = {
    antiques:    ['BROOKLYN   ANTIQUES', 'CLOCKS  ·  SILVER', '#21443c', '#e3c37c', 'Georgia'],
    bicycles:    ['BICYCLES', 'REPAIRS', '#2c4456', '#e8dcc0', 'Arial Black, Arial'],
    bridal:      ['BRIDAL  SHOP', 'GOWNS  &  VEILS', '#7d6a66', '#f2e6d2', 'Georgia'],
    tailor:      ['TAILOR', 'ALTERATIONS', '#3e3a34', '#d9b56c', 'Times New Roman, serif'],
    luncheonette:['LUNCHEONETTE', 'COFFEE  5¢', '#8a3529', '#f3e3c0', 'Arial Black, Arial'],
    grocery:     ['GROCERY', 'FRUIT  &  VEGETABLES', '#3f5a3c', '#eddcae', 'Georgia'],
    drugs:       ['DRUGS', 'PRESCRIPTIONS', '#28384e', '#f0dfb4', 'Arial Black, Arial'],
    barber:      ['BARBER', 'SHAVE  15¢', '#6d2c2a', '#f0e6d0', 'Georgia'],
    bakery:      ['BAKERY', 'BREAD  ·  PIES', '#8a6a3c', '#f6e8c8', 'Georgia'],
    hardware:    ['HARDWARE', 'PAINTS  &  TOOLS', '#4a4f45', '#e4d3a4', 'Arial Black, Arial'],
    shoes:       ['SHOE  REPAIR', 'WHILE  YOU  WAIT', '#53372a', '#e8cf98', 'Times New Roman, serif'],
    furniture:   ['FURNITURE', 'BOUGHT  &  SOLD', '#5b4a57', '#ead9b0', 'Georgia'],
  }, NAMES = Object.keys(TRADES);
  const POSTERS = ['STORAGE|FIREPROOF WAREHOUSE', 'COAL · COKE · ICE|DELIVERED DAILY', 'ROPE & CANVAS|SHIP CHANDLERS', 'BUY WAR BONDS|AND STAMPS'];

  // ---------- what is painted
  const roundRect = (g, x, y, w, h) => { g.beginPath(); g.rect(x, y, w, h); g.fill(); };
  // sixteen windows seen from the street: the sky on the glass, and curtains, blinds and rooms behind it
  function windows() {
    const R = rng(431), N = 256;
    return tex(cv(1024, 1024, g => { for (let i = 0; i < 16; i++) {
      g.save(); g.translate(i % 4 * N, (i >> 2) * N); g.beginPath(); g.rect(0, 0, N, N); g.clip();
      const lit = i % 8 === 5, a = g.createLinearGradient(0, 0, 0, N);
      if (lit) { a.addColorStop(0, '#6b4a26'); a.addColorStop(.5, '#a8743a'); a.addColorStop(1, '#4a2f1b'); } else { a.addColorStop(0, '#4d5f66'); a.addColorStop(.45, '#2a3436'); a.addColorStop(1, '#171a1a'); }
      g.fillStyle = a; g.fillRect(0, 0, N, N);
      if (!lit) { g.fillStyle = 'rgba(120,140,145,.28)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(N, 0); g.lineTo(N, 40 + R() * 50); for (let x = N; x > 0; x -= 32) g.lineTo(x - 32, 40 + R() * 70); g.fill(); }
      else { g.fillStyle = '#f3c983'; g.beginPath(); g.moveTo(96, 120); g.lineTo(150, 120); g.lineTo(168, 160); g.lineTo(78, 160); g.fill(); g.fillStyle = '#2c1c10'; g.fillRect(119, 160, 8, 60); }
      const kind = i % 6, tone = ['#cfc4a8', '#b9ab8c', '#d8d2c0', '#a4937a'][(i * 3) % 4];
      if (kind < 3) for (const s of [0, 1]) { const w = 42 + R() * 46; for (let k = 0; k < 9; k++) { g.fillStyle = tone; g.globalAlpha = .72 + .28 * (k % 2); const x = k * w / 9; g.beginPath(); g.moveTo(s ? N - x : x, 0); g.lineTo(s ? N - x - w / 9 : x + w / 9, 0); g.lineTo(s ? N - (x + w / 9) * (kind === 1 ? .6 : 1) : (x + w / 9) * (kind === 1 ? .6 : 1), N); g.lineTo(s ? N - x * (kind === 1 ? .6 : 1) : x * (kind === 1 ? .6 : 1), N); g.fill(); } g.globalAlpha = 1; }
      if (kind > 1 && kind < 5) { const h = 50 + R() * 130; g.fillStyle = ['#c8bb98', '#8f8a70', '#b7a582'][i % 3]; g.fillRect(0, 0, N, h); g.fillStyle = 'rgba(40,30,20,.35)'; g.fillRect(0, h - 7, N, 7); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, N, h * .3); }
      if (kind === 5) { g.fillStyle = '#7b4a30'; g.fillRect(150, 214, 40, 42); g.fillStyle = '#4c6a3c'; for (let k = 0; k < 26; k++) { g.beginPath(); g.ellipse(170 + (R() - .5) * 70, 196 + (R() - .5) * 60, 9, 4, R() * 6, 0, 7); g.fill(); } }
      const s = g.createLinearGradient(0, 0, N, N); s.addColorStop(.2, 'rgba(190,215,225,0)'); s.addColorStop(.36, 'rgba(190,215,225,.2)'); s.addColorStop(.5, 'rgba(190,215,225,.04)'); s.addColorStop(.62, 'rgba(190,215,225,.13)'); s.addColorStop(.8, 'rgba(190,215,225,0)'); g.fillStyle = s; g.fillRect(0, 0, N, N);
      g.restore(); } }));
  }
  // the back of each shop window, 512 by 256, in the order of TRADES
  function displays() {
    const R = rng(97), W = 512, H = 256, pick = a => a[Math.floor(R() * a.length)];
    const shelf = (g, y, c = '#4a3222') => { g.fillStyle = c; g.fillRect(14, y, W - 28, 7); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(14, y + 7, W - 28, 6); };
    const back = (g, a, b) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, W, H); const l = g.createRadialGradient(W / 2, 30, 8, W / 2, 60, 260); l.addColorStop(0, 'rgba(255,214,150,.5)'); l.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H); };
    const row = (g, y, step, f) => { for (let x = 26; x < W - 26 - step * .6; x += step * (.85 + R() * .3)) f(x, y); };
    const bottle = (g, x, y, h, c) => { g.fillStyle = c; g.fillRect(x, y - h, h * .42, h); g.fillRect(x + h * .13, y - h * 1.3, h * .16, h * .32); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 2, y - h + 3, 2, h - 6); };
    const D = {
      antiques: g => { back(g, '#4c3826', '#241a12'); for (const y of [92, 168]) shelf(g, y); row(g, 92, 46, (x, y) => R() < .5 ? bottle(g, x, y, 34 + R() * 14, pick(['#3f6a72', '#a9793c', '#d8cfb8', '#7a3f34'])) : (g.fillStyle = '#b48a48', g.fillRect(x, y - 44, 36, 44), g.fillStyle = pick(['#6b7a62', '#8a6a50', '#4f6472']), g.fillRect(x + 5, y - 39, 26, 34))); row(g, 168, 52, (x, y) => { g.fillStyle = pick(['#c9b27a', '#8b8f92', '#74492c']); g.beginPath(); g.ellipse(x + 16, y - 16, 17, 15, 0, 0, 7); g.fill(); g.fillRect(x + 10, y - 6, 12, 6); }); },
      bicycles: g => { back(g, '#5c5f58', '#2c2d2a'); g.lineWidth = 5; for (let i = 0; i < 6; i++) { const x = 50 + i * 82; g.strokeStyle = '#15120f'; g.beginPath(); g.arc(x, 74, 36, 0, 7); g.stroke(); g.strokeStyle = '#8d9292'; g.lineWidth = 2; g.beginPath(); g.arc(x, 74, 31, 0, 7); g.stroke(); for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(x, 74); g.lineTo(x + 31 * Math.cos(k * .7), 74 + 31 * Math.sin(k * .7)); g.lineWidth = .8; g.stroke(); } g.lineWidth = 5; } shelf(g, 176, '#3b3327'); row(g, 176, 30, (x, y) => { g.fillStyle = pick(['#a33a2c', '#c9a03c', '#3e5c6d', '#d6cdb6']); g.fillRect(x, y - 26, 24, 26); }); },
      bridal: g => { back(g, '#d9cbb8', '#8f7d6d'); for (let x = 0; x < W; x += 15) { g.fillStyle = x % 30 ? 'rgba(255,250,240,.35)' : 'rgba(90,66,54,.22)'; g.fillRect(x, 0, 9, H); } g.fillStyle = '#efe4d2'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(43 + i * 86, 0, 48, 34, 0, 0, 7); g.fill(); } },
      tailor: g => { back(g, '#5a4632', '#271e16'); for (const y of [86, 160]) shelf(g, y); for (const y of [86, 160]) row(g, y, 24, (x, y) => { g.fillStyle = pick(['#39404a', '#6a5a46', '#4b4a48', '#7a6a55', '#2d3440', '#5c3b34']); g.fillRect(x, y - 52, 21, 52); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x + 3, y - 52, 3, 52); }); },
      luncheonette: g => { back(g, '#a89a76', '#5b4632'); g.fillStyle = '#efe6cf'; g.fillRect(150, 22, 212, 66); g.fillStyle = '#5a2a22'; for (let i = 0; i < 5; i++) g.fillRect(162, 32 + i * 11, 90 + R() * 90, 4); g.fillStyle = '#7e2f26'; g.fillRect(0, 176, W, 80); g.fillStyle = '#d9d2c0'; g.fillRect(0, 168, W, 10); for (let i = 0; i < 7; i++) { g.fillStyle = '#9aa0a0'; g.fillRect(38 + i * 72, 190, 5, 66); g.fillStyle = '#b8372a'; g.beginPath(); g.ellipse(40 + i * 72, 190, 21, 8, 0, 0, 7); g.fill(); } for (let i = 0; i < 5; i++) { g.fillStyle = pick(['#c98f4a', '#a7602e']); g.beginPath(); g.ellipse(60 + i * 26, 160, 13, 7, 0, 0, 7); g.fill(); } },
      grocery: g => { back(g, '#6a5a40', '#2f2519'); for (const y of [64, 124, 184]) shelf(g, y); for (const y of [64, 124, 184]) row(g, y, 22, (x, y) => { const c = pick(['#a8352a', '#d5b04a', '#3f6a4a', '#dcd3bb', '#35506e', '#b86a2c']); g.fillStyle = c; g.fillRect(x, y - 34, 18, 34); g.fillStyle = 'rgba(255,250,230,.75)'; g.fillRect(x + 2, y - 24, 14, 11); }); g.fillStyle = '#7d9a3a'; for (let i = 0; i < 60; i++) { g.fillStyle = pick(['#7d9a3a', '#b8321f', '#d08a2a', '#c9b23a']); g.beginPath(); g.arc(20 + i * 8, 240 - (i % 3) * 9, 8, 0, 7); g.fill(); } },
      drugs: g => { back(g, '#b9bfae', '#4f564e'); for (const y of [78, 144, 208]) shelf(g, y, '#e1dcca'); for (const y of [78, 144, 208]) row(g, y, 19, (x, y) => bottle(g, x, y, 26 + R() * 14, pick(['#6b3f1f', '#2f5f7a', '#d9d6c6', '#7a9a6a', '#8c2f2a']))); for (const [x, c] of [[90, '#b3302a'], [420, '#2f7a4a']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, 196, 26, 36, 0, 0, 7); g.fill(); g.fillStyle = '#d8c48a'; g.fillRect(x - 7, 144, 14, 20); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x - 9, 184, 5, 13, .3, 0, 7); g.fill(); } },
      barber: g => { back(g, '#c4b795', '#6a5542'); g.fillStyle = '#4a3222'; g.fillRect(40, 24, 432, 112); g.fillStyle = '#93a7a8'; for (let i = 0; i < 3; i++) g.fillRect(52 + i * 140, 34, 128, 92); shelf(g, 150, '#e6dfcc'); row(g, 150, 26, (x, y) => bottle(g, x, y, 17, pick(['#3f7f6a', '#a93c30', '#d9b04a', '#dfe4e0']))); for (let i = 0; i < 3; i++) { const x = 116 + i * 140; g.fillStyle = '#6d2521'; g.fillRect(x - 26, 158, 52, 50); g.fillRect(x - 32, 200, 64, 18); g.fillStyle = '#d6d4c8'; g.fillRect(x - 5, 218, 10, 38); } },
      bakery: g => { back(g, '#cdb489', '#6d4c2c'); for (const y of [82, 146, 210]) shelf(g, y, '#dfcda6'); for (const y of [82, 146, 210]) row(g, y, 38, (x, y) => { g.fillStyle = pick(['#b8752f', '#8f5220', '#d49c4f', '#ecd9ae']); g.beginPath(); g.ellipse(x + 15, y - 11, 18, 12, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(70,35,10,.5)'; g.lineWidth = 2; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(x + 10 + k * 8, y - 18); g.lineTo(x + 18 + k * 8, y - 8); g.stroke(); } }); },
      hardware: g => { back(g, '#5f6358', '#2b2d28'); for (let i = 0; i < 26; i++) { const x = 22 + i * 19; g.fillStyle = pick(['#8a5c34', '#a8762f']); g.fillRect(x, 26, 5, 60); g.fillStyle = '#8f9696'; g.fillRect(x - 5, 22, 15, 11); } for (const y of [142, 206]) shelf(g, y); for (const y of [142, 206]) row(g, y, 34, (x, y) => { g.fillStyle = pick(['#9aa1a1', '#a33a2c', '#d2c7a6', '#3f5c6a']); g.beginPath(); g.moveTo(x, y - 32); g.lineTo(x + 28, y - 32); g.lineTo(x + 24, y); g.lineTo(x + 4, y); g.fill(); }); },
      shoes: g => { back(g, '#6b5038', '#2c2018'); for (const y of [72, 134, 196]) shelf(g, y); for (const y of [72, 134, 196]) row(g, y, 36, (x, y) => { g.fillStyle = pick(['#2b1a12', '#6a3a20', '#14110f', '#8b5a34']); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 20); g.lineTo(x + 11, y - 20); g.quadraticCurveTo(x + 18, y - 9, x + 31, y - 7); g.lineTo(x + 31, y); g.fill(); }); },
      furniture: g => { back(g, '#8a7a6a', '#3f352d'); for (let x = 0; x < W; x += 34) { g.fillStyle = 'rgba(255,235,200,.09)'; g.fillRect(x, 0, 16, H); } g.fillStyle = '#4a2f1f'; g.fillRect(40, 92, 120, 164); g.fillStyle = '#7f949a'; g.fillRect(52, 104, 96, 90); g.fillStyle = '#7a3a34'; g.fillRect(212, 150, 190, 70); g.fillRect(204, 176, 206, 50); g.fillStyle = '#e8c98a'; g.beginPath(); g.moveTo(434, 84); g.lineTo(470, 84); g.lineTo(484, 122); g.lineTo(420, 122); g.fill(); g.fillStyle = '#8a6a3a'; g.fillRect(449, 122, 6, 130); },
    };
    return tex(cv(2048, 1024, g => NAMES.forEach((n, i) => { g.save(); g.translate(i % 4 * W, (i >> 2) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); D[n](g); const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(.25, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.restore(); })));
  }
  // name boards: one row each, 16 times as long as high
  const boards = () => tex(cv(2048, 1536, g => NAMES.forEach((n, i) => {
    const [name, , bg, ink, face] = TRADES[n], y = i * 128, R = rng(i + 5); g.fillStyle = bg; g.fillRect(0, y, 2048, 128);
    for (let k = 0; k < 500; k++) { g.fillStyle = k % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,240,210,.04)'; g.fillRect(R() * 2048, y + R() * 128, 20 + R() * 90, 1 + R() * 2); }
    g.font = `700 88px ${face}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(name, 1028, y + 72, 1100); g.fillStyle = ink; g.fillText(name, 1024, y + 68, 1100);
  })));
  // gilt letters on the glass (left), whitewashed signs fading off the brick (right)
  const letters = () => tex(cv(2048, 2048, g => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    NAMES.forEach((n, i) => { g.font = `700 70px Georgia`; g.fillStyle = 'rgba(20,12,4,.7)'; g.fillText(TRADES[n][1], 515, i * 128 + 68, 980); g.fillStyle = '#e2b862'; g.fillText(TRADES[n][1], 512, i * 128 + 64, 980); });
    POSTERS.forEach((p, i) => { const [a, b] = p.split('|'), y = i * 512, R = rng(i + 60); g.fillStyle = ['rgba(222,212,186,.62)', 'rgba(34,42,48,.62)', 'rgba(214,200,170,.6)', 'rgba(158,52,42,.66)'][i]; g.fillRect(1044, y + 20, 984, 472); g.fillStyle = ['#2b2f33', '#e4d9bd', '#7b2d22', '#efe3c6'][i]; g.font = '700 150px Arial Black, Arial'; g.fillText(a, 1536, y + 200, 900); g.font = '700 78px Georgia'; g.fillText(b, 1536, y + 370, 860);
      g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 2600; k++) { g.fillStyle = `rgba(0,0,0,${R() * .5})`; g.fillRect(1030 + R() * 1010, y + 8 + R() * 496, 4 + R() * 26, 2 + R() * 5); } for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(1040, y + 14 + k * 12.6, 990, 1.6); } g.globalCompositeOperation = 'source-over'; });
  }));
  const reflect = () => tex(cv(256, 256, g => { const a = g.createLinearGradient(0, 0, 0, 256); a.addColorStop(0, 'rgba(205,224,232,.3)'); a.addColorStop(.4, 'rgba(160,178,182,.08)'); a.addColorStop(1, 'rgba(120,130,130,.05)'); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(235,245,250,.07)'; for (const [x, w] of [[50, 26], [92, 9]]) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x + w, 256); g.lineTo(x + w + 90, 0); g.lineTo(x + 90, 0); g.fill(); } }));
  function brickwork() {
    const R = rng(19), map = tex(cv(512, 512, g => {
      g.fillStyle = '#c9bca8'; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 32; i++) for (let j = -1; j < 8; j++) { const x = (j + .5 * (i % 2)) * 64, l = 66 + R() * 20 - (R() < .07 ? 18 : 0); g.fillStyle = `hsl(${14 + R() * 14},${7 + R() * 9}%,${l}%)`; g.fillRect(x + .8, i * 16 + .8, 62, 13.8); g.fillStyle = 'rgba(30,20,14,.22)'; g.fillRect(x + .8, i * 16 + 13, 62, 1.6); }
      for (let i = 0; i < 16; i++) { const x = R() * 512, a = g.createLinearGradient(0, 0, 0, 512), c = R() < .5 ? '40,30,24' : '240,228,205'; a.addColorStop(0, `rgba(${c},0)`); a.addColorStop(.5, `rgba(${c},.09)`); a.addColorStop(1, `rgba(${c},0)`); g.fillStyle = a; g.fillRect(x, 0, 14 + R() * 60, 512); }
      for (let i = 0; i < 14000; i++) { g.fillStyle = i % 2 ? '#120a0314' : '#fffbe814'; g.fillRect(R() * 512, R() * 512, R() * 3 + 1, R() * 2 + 1); }
    })); return map;
  }
  function ashlar() {
    const R = rng(23); return tex(cv(512, 512, g => { g.fillStyle = '#8d8272'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = -1; j < 4; j++) { const x = (j + .5 * (i % 2)) * 128; g.fillStyle = `hsl(${34 + R() * 8},${8 + R() * 6}%,${80 + R() * 9}%)`; g.fillRect(x + 1.2, i * 64 + 1.2, 125.6, 61.6); } for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(50,40,30,.05)'; g.fillRect(R() * 512, 0, 5 + R() * 40, 512); } for (let i = 0; i < 16000; i++) { g.fillStyle = i % 2 ? '#1a120a12' : '#ffffff14'; g.fillRect(R() * 512, R() * 512, 2, 2); } }));
  }

  return (S, origin) => {
    const R = rng(1887), pick = a => a[Math.floor(R() * a.length)];
    // ---------- geometry is poured into one bin for each finish
    let hush = '';   // '~' while pouring small trim and shop goods: they are seen, but too small to throw a shadow anybody sees
    const softly = fn => { const was = hush; hush = '~'; fn(); hush = was; };
    const bins = {}, bin = k => bins[k] || (bins[k] = { p: [], n: [], u: [], c: [], i: [] });
    let M = new T.Matrix4(); const Nm = new T.Matrix3(), v = new T.Vector3(), mm = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), O = new T.Vector3(), Z = new T.Vector3();
    const place = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => mm.compose(O.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), Z.set(w, h, d));
    function at(x, y, z, ry, fn) { const was = M; M = M.clone().multiply(place(x, y, z, 1, 1, 1, 0, ry)); fn(); M = was; }
    function pour(k, g, tr, col, uv) {
      const b = bin(['brick', 'stone', 'paint', 'cloth', 'metal', 'gloss'].includes(k) ? k + hush : k), m = M.clone().multiply(tr), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = C(col), at0 = b.p.length / 3; Nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(Nm).normalize(); b.n.push(v.x, v.y, v.z); b.c.push(c.r, c.g, c.b); if (uv) b.u.push(...uv(p, n, u, i)); else b.u.push(u.getX(i), u.getY(i)); }
      if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(at0 + g.index.getX(i)); else for (let i = 0; i < p.count; i++) b.i.push(at0 + i);
    }
    const cube = new T.BoxGeometry(), quad = new T.PlaneGeometry(), drum = new T.CylinderGeometry(1, 1, 1, 10), thin = new T.CylinderGeometry(1, 1, 1, 6), egg = new T.SphereGeometry(1, 8, 5), bead = new T.SphereGeometry(1, 5, 4), twig = new T.CylinderGeometry(1, 1, 1, 4), ring = new T.TorusGeometry(1, .055, 5, 26), shade = new T.CylinderGeometry(.55, 1, 1, 12, 1, true);
    const metres = (w, h, d) => (p, n, u, i) => { const X = p.getX(i) * w, Y = p.getY(i) * h, Zz = p.getZ(i) * d, a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)); return a > .5 ? [Zz / 2.55, Y / 2.9] : b > .5 ? [X / 2.55, Zz / 2.9] : [X / 2.55, Y / 2.9]; };
    const box = (col, x, y, z, w, h, d, k = 'paint', rx = 0, ry = 0, rz = 0) => pour(k, cube, place(x, y, z, w, h, d, rx, ry, rz), col, k === 'brick' || k === 'stone' ? metres(w, h, d) : null);
    const cyl = (col, x, y, z, r, h, k = 'paint', rx = 0, rz = 0, g = r < .09 ? thin : drum, rd = r) => pour(k, g, place(x, y, z, r, h, rd, rx, 0, rz), col);
    const oval = (col, x, y, z, a, b, c, k = 'paint') => pour(k, Math.max(a, b, c) < .1 ? bead : egg, place(x, y, z, a, b, c), col);
    function rod(col, a, b, r, k = 'metal') { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); pour(k, r < .03 ? twig : thin, new T.Matrix4().compose(A.lerp(B, .5), q, new T.Vector3(r, d.length(), r)), col); }
    // a picture from an atlas: [u0, v0, u1, v1] with v up
    const card = (k, x, y, z, w, h, [a, b, c, d], flip, col = '#ffffff') => pour(k, quad, place(x, y, z, w, h, 1), col, (p, n, u, i) => { const q = flip ? 1 - u.getX(i) : u.getX(i); return [a + (c - a) * q, b + (d - b) * u.getY(i)]; });
    const cell = (i, nx, ny) => { const x = i % nx, y = Math.floor(i / nx), e = .004; return [x / nx + e, 1 - (y + 1) / ny + e, (x + 1) / nx - e, 1 - y / ny - e]; };
    const LATHE = new Map(), lathe = (key, rows, seg = 14) => LATHE.get(key) || LATHE.set(key, new T.LatheGeometry(rows.map(p => new T.Vector2(...p)), seg)).get(key);

    // ---------- windows: an opening of the right shape, cut through the wall
    const rise = (head, w) => head === 'seg' ? w * .16 : head === 'round' ? w * .2 : head === 'arch' ? w / 2 : 0;
    function outline(P, x, y, w, h, head) {                 // sill at y, springing below the head's rise
      const a = x - w / 2, b = x + w / 2, r = rise(head, w), t = y + h - r; P.moveTo(a, y); P.lineTo(b, y); P.lineTo(b, t);
      if (head === 'arch') P.absarc(x, t, w / 2, 0, PI, false);
      else if (head === 'seg') { const q = (w * w / 4 + r * r) / (2 * r), an = Math.asin(w / 2 / q); P.absarc(x, t + r - q, q, half - an, half + an, false); }
      else if (head === 'round') { P.quadraticCurveTo(b, t + r, b - r, t + r); P.lineTo(a + r, t + r); P.quadraticCurveTo(a, t + r, a, t); }
      else P.lineTo(a, t);
      P.lineTo(a, y); return P;
    }
    const HOOD = new Map();
    function hood(w, head, wide) {
      const k = [w, head, wide].join(); if (!HOOD.has(k)) { const r = rise(head, w), s = new T.Shape(); let q = w / 2, an = half, cy = 0; if (head === 'seg') { q = (w * w / 4 + r * r) / (2 * r); an = Math.asin(w / 2 / q); cy = r - q; } s.absarc(0, cy, q + wide, half - an, half + an, false); s.absarc(0, cy, q, half + an, half - an, true); HOOD.set(k, new T.ExtrudeGeometry(s, { depth: .13, bevelEnabled: false, curveSegments: 5 })); }
      return HOOD.get(k);
    }
    function pane(x, y, w, h, head, sash, o = {}) {        // y is the sill
      const z = -SKIN + .05, t = .065; card('pane', x, y + h / 2, z, w + .02, h + .02, cell(Math.floor(R() * 16), 4, 4), R() < .5);
      if (o.lite) { box(sash, x, y + h * .5, z + .05, w, .075, .09); return; }
      for (const s of sides) box(sash, x + s * (w / 2 - t / 2), y + h / 2, z + .04, t, h, .07); box(sash, x, y + t / 2, z + .04, w, t * 1.3, .07); if (!rise(head, w)) box(sash, x, y + h - t / 2, z + .04, w, t, .07);
      const r = rise(head, w), mid = y + (h - r) * .52; box(sash, x, mid, z + .05, w, .075, .09); const n = o.lights || (w > 1.4 ? 3 : 2);
      for (let i = 1; i < n; i++) box(sash, x - w / 2 + w * i / n, y + h / 2, z + .035, .035, h, .05); if (r > .3) box(sash, x, y + h - r, z + .045, w, .07, .08);
    }
    // the wall from y0 up, with its rows of openings: holes = [[x, y, w, h, head]]
    function skin(st, w, y0, y1, holes) {
      const s = new T.Shape(); s.moveTo(-w / 2, y0); s.lineTo(w / 2, y0); s.lineTo(w / 2, y1); s.lineTo(-w / 2, y1); for (const q of holes) s.holes.push(outline(new T.Path(), ...q));
      const g = new T.ExtrudeGeometry(s, { depth: SKIN, bevelEnabled: false, curveSegments: 7 }); pour(st.fin, g, place(0, 0, -SKIN, 1, 1, 1), st.col, (p, n, u, i) => [u.getX(i) / 2.55, u.getY(i) / 2.9]); g.dispose();
    }

    function front(w, spec, o = {}) {                      // everything above the shop
      const st = spec.st, n = Math.max(1, Math.round(w / st.bay)), pitch = w / n, F = spec.floors, top = GH + F * st.fh + .55, holes = [], wins = [];
      for (let f = 0; f < F; f++) for (let i = 0; i < n; i++) { const x = (i + .5) * pitch - w / 2, y = GH + f * st.fh + .82, head = f === F - 1 && st.topHead || st.head, xs = st.pair ? [-1, 1].map(s => x + s * (st.ww / 2 + .11)) : [x]; for (const q of xs) { const hh = [q, y, st.ww, st.wh, head]; holes.push(hh); wins.push([...hh, f]); } }
      skin(st, w, GH - .05, top, holes);
      for (const [x, y, ww, wh, head, f] of wins) softly(() => {
        pane(x, y, ww, wh, head, st.sash, { lite: spec.lite });
        box(st.trim, x, y - .07, .05, ww + .3, .14, .34); if (st.crown === 'bracket' && !st.columns) for (const s of sides) box(st.trim, x + s * (ww / 2), y - .21, .06, .13, .16, .16);
        const r = rise(head, ww); if (head === 'seg' || head === 'arch') { pour('paint', hood(ww, head, head === 'arch' ? .26 : .2), place(x, y + wh - r, -.01, 1, 1, 1), st.trim); box(st.trim, x, y + wh + .12, .09, .17, .34, .2); for (const s of sides) box(st.trim, x + s * (ww / 2 + .1), y + wh - r - .06, .07, .25, .15, .17); }
        else if (head === 'flat') { box(st.trim, x, y + wh + .13, .03, ww + .34, .27, .12); box(st.trim, x, y + wh + .3, .07, ww + .46, .08, .24); }
        if (st.shutters && R() < .75) for (const s of sides) { box(st.shutters, x + s * (ww / 2 + .46), y + wh * .47, .045, .86, wh * .92, .05); for (const q of [.22, .7]) box(IRON, x + s * (ww / 2 + .46), y + wh * q, .08, .86, .05, .02); }
        if (!st.shutters && !st.columns && R() < .13 && !spec.lite) { box('#6b4a34', x, y + .12, .16, ww * .8, .2, .22); for (let k = 0; k < 7; k++) oval(pick(['#54703f', '#6d8648', '#b8523c', '#d6a03c']), x + (R() - .5) * ww * .7, y + .27 + R() * .06, .16 + R() * .06, .09, .08, .08); }
      });
      for (let f = 0; f <= F; f++) {
        const y = GH + f * st.fh; if (st.columns) { box(st.trim, 0, y + .05, .12, w, .34, .34); box(st.trim, 0, y + .26, .2, w + .06, .1, .5); } else if (st.fin === 'stone') { box(st.trim, 0, y + .18, .05, w, .22, .2); box(st.trim, 0, y + .32, .09, w, .07, .3); } else if (!f || st.piers && f === F - 1) box(st.trim, 0, y + .36, .05, w, .2, .16);
      }
      for (let i = 0; i <= n; i++) {
        const x = i * pitch - w / 2, e = i ? i === n ? -.14 : 0 : .14;
        if (st.columns) for (let f = 0; f < F; f++) { const y = GH + f * st.fh + .32, h = st.fh - .5; cyl(st.trim, x + e, y + h / 2, .1, .13, h, 'paint', 0, 0, drum); box(st.trim, x + e, y + .16, .1, .34, .32, .34); box(st.trim, x + e, y + h - .1, .1, .36, .22, .36); }
        if (st.piers) { box(st.col, x + e, GH + (F * st.fh + .1) / 2, .09, .52, F * st.fh + .1, .2, 'brick'); box(st.trim, x + e, GH + F * st.fh - 1.25, .12, .6, .24, .28); }
        if (st.fin === 'stone') { box(st.col, x + e * .7, GH + F * st.fh / 2 + .3, .06, .46, F * st.fh - .2, .16, 'stone'); box(st.trim, x + e * .7, GH + F * st.fh + .02, .08, .6, .3, .24); }
      }
      // the crown
      const c = st.crownCol, W = w + (o.free ? .1 : 0);
      if (st.crown === 'bracket') { box(c, 0, top - .3, .08, W, .62, .2); box(c, 0, top - .63, .14, W, .09, .32); box(c, 0, top + .1, .42, W, .16, .9); box(c, 0, top + .24, .5, W, .14, 1.06); const k = Math.max(3, Math.round(w / 1.15)); for (let i = 0; i <= k; i++) { const x = (i / k - .5) * (w - .3); box(c, x, top - .2, .34, .17, .44, .5); box(c, x, top - .45, .22, .15, .2, .26); if (i < k) box(c, x + (w - .3) / k / 2, top - .3, .19, (w - .3) / k * .5, .26, .05); } }
      if (st.crown === 'dentil') { box(c, 0, top - .55, .14, W, .12, .28); box(c, 0, top - .02, .34, W, .22, .7); box(c, 0, top + .14, .42, W, .12, .86); const k = Math.round(w / .42); for (let i = 0; i < k; i++) box(c, (i + .5) * w / k - w / 2, top - .3, .18, .2, .34, .3); }
      if (st.crown === 'corbel') { const k = Math.round(w / .62); for (let i = 0; i < k; i++) for (let j = 0; j < 3; j++) box(st.col, (i + .5) * w / k - w / 2, top - .62 + j * .16, .05 + j * .05, .2 + j * .07, .17, .1 + j * .1, 'brick'); box(st.col, 0, top + .02, .12, W, .34, .32, 'brick'); box(c === st.col ? '#a3947c' : c, 0, top + .26, .08, W + .06, .15, .56); }
      if (st.crown === 'balustrade') { box(c, 0, top - .3, .1, W, .5, .24, 'stone'); box(c, 0, top + .02, .36, W, .18, .78); box(c, 0, top + .16, .42, W, .1, .92); const k = n; for (let i = 0; i <= k; i++) box(c, (i / k - .5) * (w - .4), top + .68, .1, .4, 1, .4); for (let i = 0; i < k; i++) for (let j = 1; j < 9; j++) cyl(c, ((i + j / 9) / k - .5) * (w - .4), top + .62, .1, .075, .76); box(c, 0, top + 1.1, .1, W, .16, .44); box(c, 0, top + .27, .1, W, .12, .36); }
      return top;
    }
    // a ground floor with no shop in it: a stone base, windows and a door
    function plain(w, spec, blind) {
      const st = spec.st, n = blind ? 0 : Math.max(1, Math.round(w / Math.max(st.bay, 3))), pitch = w / n, H = [], door = n > 2 ? n >> 1 : -1; for (let i = 0; i < n; i++) H.push([(i + .5) * pitch - w / 2, i === door ? .3 : 1.35, 1.2, i === door ? 2.9 : 2, st.fin === 'paint' ? 'flat' : st.head === 'round' ? 'flat' : st.head]);
      skin(st, w, 0, GH, H); H.forEach(([x, y, ww, wh, head], i) => { if (i === door) { box('#3b2c22', x, y + wh / 2, -SKIN + .06, ww, wh, .08); for (const [q, h] of [[.24, 1], [.7, .9]]) for (const s of sides) box('#4d3a2c', x + s * .27, y + wh * q, -SKIN + .12, .4, h, .04); box(STONE, x, .15, .3, 1.9, .3, .9); } else { pane(x, y, ww, wh, head, st.sash, { lite: spec.lite }); if (!spec.lite) for (let k = -3; k < 4; k++) rod(IRON, [x + k * .16, y + .06, -.06], [x + k * .16, y + wh * .62, -.06], .012); } box(st.trim, x, y + wh + .16, .04, ww + .36, .24, .14); if (i !== door) box(st.trim, x, y - .07, .05, ww + .3, .14, .3); });
      box(STONE, 0, .3, .05, w, .6, .14, 'stone');
    }

    // ---------- what is for sale
    const GOODS = {
      clock(x, y, z, h = 1.75) { box(OAK, x, y + h * .1, z, .46, h * .2, .3); box(OAK, x, y + h * .42, z, .32, h * .5, .22); box(OAK, x, y + h * .79, z, .46, h * .27, .3); box(OAK, x, y + h * .95, z, .54, .07, .36); pour('paint', drum, place(x, y + h * .79, z + .16, .165, .02, .165, half), '#efe6cc'); pour('metal', ring, place(x, y + h * .79, z + .165, .17, .17, .17), BRASS); box(DARK, x, y + h * .79 + .05, z + .18, .014, .11, .01); box(DARK, x + .035, y + h * .79, z + .18, .08, .014, .01); box('#181210', x, y + h * .42, z + .115, .17, h * .36, .01); cyl(BRASS, x, y + h * .36, z + .125, .055, .015, 'metal', half); },
      lamp(x, y, z) { cyl(BRASS, x, y + .03, z, .13, .05, 'metal'); cyl(BRASS, x, y + .3, z, .025, .5, 'metal'); cyl('#ffd89a', x, y + .62, z, .22, .26, 'glow', 0, 0, shade); },
      table(x, y, z) { cyl(OAK, x, y + .62, z, .42, .045); cyl(OAK, x, y + .32, z, .05, .6); for (const s of sides) { box(OAK, x + s * .16, y + .05, z, .36, .05, .06); box(OAK, x, y + .05, z + s * .16, .06, .05, .36); } },
      vase(x, y, z, c = '#4a7480', s = 1) { pour('gloss', lathe('vase', [[0, 0], [.09, 0], [.15, .14], [.16, .26], [.08, .4], [.06, .46], [.1, .52]]), place(x, y, z, s, s, s), c); },
      chair(x, y, z, ry = 0) { at(x, y, z, ry, () => { box('#7a3a34', 0, .45, 0, .46, .08, .44); for (const a of sides) for (const b of sides) box(OAK, a * .2, .22, b * .18, .05, .44, .05); for (const a of sides) box(OAK, a * .2, .75, -.19, .05, .65, .05); box('#7a3a34', 0, .82, -.19, .36, .42, .05); box(OAK, 0, 1.08, -.19, .46, .07, .05); }); },
      picture(x, y, z, w, h, c) { box(BRASS, x, y, z, w, h, .05); box(c, x, y, z + .03, w - .12, h - .12, .01); },
      bike(x, y, z, ry, c) { at(x, y, z, ry, () => { for (const s of sides) { pour('paint', ring, place(s * .52, .34, 0, .33, .33, .33), '#191714'); pour('metal', ring, place(s * .52, .34, 0, .3, .3, .12), '#a9adad'); for (let k = 0; k < 7; k++) box('#a9adad', s * .52, .34, 0, .58, .005, .005, 'metal', 0, 0, k * PI / 7); } const q = [[-.52, .34], [-.12, .32], [-.2, .84], [.4, .82], [.52, .34]]; for (const [a, b] of [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [3, 4]]) rod(c, [...q[a], 0], [...q[b], 0], .02, 'gloss'); rod('#a9adad', [.4, .82, 0], [.36, .98, 0], .014); rod('#a9adad', [.36, .98, -.26], [.36, .98, .26], .013); box(DARK, -.24, .92, 0, .27, .06, .16); pour('metal', ring, place(-.12, .32, .03, .09, .09, .09), '#a9adad'); }); },
      gown(x, y, z, c = '#efe7d8') { pour('cloth', lathe('gown', [[.44, 0], [.4, .16], [.29, .55], [.19, .88], [.125, 1.04], [.155, 1.2], [.17, 1.32], [.12, 1.42], [.05, 1.47], [.045, 1.56], [0, 1.6]], 22), place(x, y, z, 1, 1, .84), c); for (let k = 0; k < 9; k++) { const a = k * PI * 2 / 9; rod(c, [x + Math.cos(a) * .15, y + .98, z + Math.sin(a) * .13], [x + Math.cos(a) * .43, y + .03, z + Math.sin(a) * .36], .022, 'cloth'); } for (const s of sides) oval(c, x + s * .17, y + 1.33, z, .07, .08, .08, 'cloth'); },
      suit(x, y, z, c) { cyl(OAK, x, y + .28, z, .025, .56); cyl(OAK, x, y + .02, z, .17, .03); pour('cloth', lathe('suit', [[.2, .5], [.205, .62], [.165, .85], [.2, 1.08], [.2, 1.2], [.13, 1.29], [.055, 1.32], [.05, 1.4], [0, 1.42]], 18), place(x, y, z, 1.08, 1, .68), c); box('#e8e1d0', x, y + 1.14, z + .125, .1, .26, .03, 'cloth', -.12); box('#7a2f2a', x, y + 1.1, z + .145, .035, .24, .02, 'cloth', -.12); for (const s of sides) { box(c, x + s * .07, y + 1.07, z + .145, .06, .34, .03, 'cloth', -.1, 0, s * .22); rod(c, [x + s * .2, y + 1.18, z], [x + s * .245, y + .62, z + .02], .055, 'cloth'); } },
      cans(x, y, z, c) { for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - j; i++) { cyl(c, x + (i - (4 - j) / 2) * .17, y + .1 + j * .2, z, .078, .19); cyl('#e9e0c6', x + (i - (4 - j) / 2) * .17, y + .1 + j * .2, z, .08, .07); } },
      loaves(x, y, z) { for (let i = 0; i < 9; i++) oval(pick(['#b8752f', '#935422', '#d49c4f']), x + (i % 5 - 2) * .27, y + .08 + (i > 4 ? .13 : 0), z + (i > 4 ? .05 : 0), .15, .085, .1); },
      pails(x, y, z) { for (let i = 0; i < 4; i++) pour('metal', shade, place(x + (i - 1.5) * .36, y + .15, z, .15, .3, .15, PI), pick(['#9aa1a1', '#8c9393'])); },
    };
    const SHOW = {
      antiques: (x, w, y, z, s) => { GOODS.clock(x - w * .36, y, z - .12, 1.8); GOODS.table(x - w * .08, y, z); GOODS.lamp(x - w * .08, y + .64, z); GOODS.vase(x - w * .2, y, z + .2, '#8a3f34', .9); GOODS.clock(x + w * .15, y, z - .14, 1.6); GOODS.chair(x + w * .33, y, z - .05, -.5); GOODS.picture(x + w * .33, y + 1.62, z - .28, .66, .5, s < 0 ? '#5f7466' : '#7a5f48'); GOODS.vase(x + w * .02, y, z + .28, '#c9b27a', .7); },
      bicycles: (x, w, y, z, s) => { GOODS.bike(x - w * .2, y, z + .05, .25, '#8c2f26'); GOODS.bike(x + w * .24, y, z - .02, -.2, s < 0 ? '#2f5570' : '#3f5f42'); for (let i = 0; i < 4; i++) pour('paint', ring, place(x + (i - 1.5) * w * .22, y + 1.72, z - .2, .28, .28, .5), '#1a1815'); },
      bridal: (x, w, y, z, s) => { GOODS.gown(x - w * .24, y, z); GOODS.gown(x + w * .22, y, z - .05, '#e6d8cb'); for (let k = 0; k < 14; k++) oval(pick(['#f1e6e0', '#d9a9a4', '#7d9468']), x + (R() - .5) * .5, y + .08 + R() * .2, z + .22 + R() * .1, .07, .06, .07); },
      tailor: (x, w, y, z, s) => { [-.3, 0, .3].forEach((q, i) => GOODS.suit(x + w * q, y, z, ['#3b4149', '#6b5b47', '#4c4844'][(i + (s > 0)) % 3])); for (let k = 0; k < 4; k++) cyl(pick(['#5c3b34', '#39404a', '#7a6a55']), x + (k - 1.5) * .5, y + .07, z + .27, .07, .42, 'cloth', 0, half); },
      grocery: (x, w, y, z) => { GOODS.cans(x - w * .2, y, z, '#a8352a'); GOODS.cans(x + w * .22, y, z, '#3f6a4a'); }, bakery: (x, w, y, z) => { GOODS.loaves(x - w * .2, y, z); GOODS.loaves(x + w * .22, y, z); }, hardware: (x, w, y, z) => { GOODS.pails(x - w * .1, y, z); }, luncheonette: (x, w, y, z) => { GOODS.loaves(x, y, z); }, furniture: (x, w, y, z) => { GOODS.chair(x - w * .25, y, z, .4); GOODS.table(x + w * .15, y, z); GOODS.lamp(x + w * .15, y + .64, z); },
    };

    // ---------- the shopfront: pilasters, a board under a cornice, plate glass, and a door set back between two windows
    const DEEP = 1.25;
    function shop(w, spec) {
      const n = spec.trade, i = NAMES.indexOf(n), [, , c, , ] = TRADES[n], base = .66, head = 2.86, inner = w / 2 - .5, door = 1.75, pw = inner - door / 2, dk = '#' + C(c).clone().multiplyScalar(.72).getHexString();
      box('#3a3129', 0, .06, -DEEP / 2, w, .12, DEEP); box('#4a4036', 0, head + .72, -DEEP / 2, w, 1.2, DEEP - .05);
      for (const s of sides) {
        const X = s * (w / 2 - .25); box(c, X, 1.75, .02, .42, 3.4, .36); box(dk, X, 1.95, .215, .24, 2.3, .03); box(dk, X, .28, .06, .5, .56, .42); box(c, X, 3.28, .07, .52, .16, .44); box(c, X, 3.4, .1, .58, .1, .52); box(c, X, 3.76, .16, .5, .7, .42); box(dk, X, 3.76, .385, .3, .46, .03);
        const x = s * (door / 2 + pw / 2);
        // stall riser with two panels, sill, plate glass, transom lights
        box(c, x, base / 2, .02, pw, base, .16); for (const q of sides) { box(dk, x + q * pw / 4, base / 2, .105, pw / 2 - .24, base - .26, .02); } box(STONE, x, .06, .06, pw, .12, .24); box(BRASS, x, base + .02, .06, pw, .05, .16, 'metal');
        card('show', x, (base + head) / 2, -.98, pw, head - base, cell(i, 4, 4), s > 0); box('#5a4634', x, base - .02, -.48, pw, .05, 1.04);
        card('glass', x, (base + head) / 2, .055, pw, head - base, [0, 0, 1, 1]); card('gilt', x, head - .33, .062, Math.min(pw * .86, 3.1), Math.min(pw * .86, 3.1) / 8, [.004, 1 - (i + 1) / 16, .496, 1 - i / 16]);
        for (const q of sides) box(BRASS, x + q * (pw / 2 - .02), (base + head) / 2, .06, .05, head - base, .07, 'metal'); box(c, x, head + .04, .06, pw, .09, .14);
        const k = Math.round(pw / .5); card('pane', x, head + .26, .03, pw, .36, cell(3, 4, 4)); for (let j = 0; j <= k; j++) box(c, x - pw / 2 + pw * j / k, head + .26, .05, .035, .36, .05);
        // the lobby's side glass
        at(s * door / 2, 0, -DEEP / 2 + .05, -s * half, () => { box(c, 0, base / 2, 0, DEEP - .15, base, .06); card('glass', 0, (base + head) / 2, .01, DEEP - .15, head - base, [0, 0, 1, 1]); });
        if (!spec.lite) softly(() => (SHOW[n] || (() => {}))(x, pw, base, -.45, s));
      }
      // door, transom, step, floor of small tiles
      at(0, 0, -DEEP + .1, 0, () => { box('#2c2420', 0, 1.5, -.05, door, 3, .06); box(OAK, 0, 1.24, .02, 1.1, 2.3, .07); card('pane', 0, 1.5, .062, .74, 1.42, cell(1, 4, 4)); box(BRASS, .42, 1.12, .08, .05, .26, .06, 'metal'); box(BRASS, 0, .26, .062, .9, .22, .015, 'metal'); card('pane', 0, 2.68, .02, door - .2, .5, cell(3, 4, 4)); box(OAK, 0, 2.42, .03, door, .09, .1); box('#efe5cc', .0, 1.72, .075, .34, .2, .012); });
      if (!spec.lite) for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) box((a + b) % 2 ? '#c9bea4' : '#3a3733', (a - 2.5) * door / 6, .125, -.12 - b * .28, door / 6, .012, .28); box(STONE, 0, .08, .16, door + .1, .16, .42);
      // board and cornice
      const L = w - 1, u = Math.min(1, L / .74 / 16) / 2; box(dk, 0, 3.74, .1, w - .9, .84, .26); card('board', 0, 3.74, .235, L, .74, [.5 - u, 1 - (i + 1) / 12 + .002, .5 + u, 1 - i / 12 - .002]); for (const q of sides) box(BRASS, 0, 3.74 + q * .39, .24, w - .98, .035, .04, 'metal');
      box(c, 0, 4.2, .24, w, .1, .56); box(c, 0, 4.3, .32, w, .11, .74); const k = Math.round(w / .4); for (let j = 0; j < k; j++) box(c, (j + .5) * w / k - w / 2, 4.12, .3, .14, .1, .3);
      if (spec.awning) {
        const [p, q] = spec.awning, N = Math.round((w - .9) / .42), dx = (w - .9) / N, D = 1.55, dy = .85, y0 = 3.32, a = Math.atan2(dy, D), Lh = Math.hypot(D, dy);
        for (let j = 0; j < N; j++) { const x = (j + .5) * dx - (w - .9) / 2, col = j % 2 ? p : q; box(col, x, y0 - dy / 2, .28 + D / 2, dx, .018, Lh, 'cloth', a); box(col, x, y0 - dy - .1, .28 + D, dx, .2, .014, 'cloth'); cyl(col, x, y0 - dy - .2, .28 + D, dx / 2, .014, 'cloth', half); }
        for (const s of sides) { rod(IRON, [s * (w / 2 - .5), 2.2, .24], [s * (w / 2 - .5), y0 - dy, .26 + D], .018); rod(IRON, [s * (w / 2 - .5), y0 - dy, .24], [s * (w / 2 - .5), y0 - dy, .26 + D], .014); }
      } else cyl(pick(['#7a6f5c', '#5f6a58']), 0, 3.24, .28, .085, w - 1, 'cloth', 0, half);
      if (n === 'barber') { const x = w / 2 - .25; for (let j = 0; j < 14; j++) cyl(['#b5342a', '#ece4d0', '#2d4a78'][j % 3], x, 1.6 + j * .075, .42, .1, .078, 'gloss'); oval('#e8e2d0', x, 2.72, .42, .13, .13, .13, 'gloss'); cyl(BRASS, x, 1.53, .42, .13, .08, 'metal'); }
    }

    function building(w, d, spec) {
      const st = { ...STYLE[spec.style], ...(spec.col ? { col: spec.col } : {}) }; spec = { ...spec, st }; const l = spec.left ? SKIN + .03 : 0, r = spec.right ? SKIN + .03 : 0, top = GH + spec.floors * st.fh + .55, wall = st.fin === 'brick' ? st.col : '#8d6250';
      const bx = (l - r) / 2, bw = w - l - r - .02, roof = top - .25;
      box(wall, bx, (GH + roof) / 2, -(d + SKIN) / 2, bw, roof - GH, d - SKIN, 'brick'); box(wall, bx, GH / 2, -(d + DEEP) / 2, bw, GH, d - DEEP, 'brick');
      front(w, spec); if (spec.trade) shop(w, spec); else plain(w, spec);
      for (const [on, s] of [[spec.left, -1], [spec.right, 1]]) if (on) at(s * (w / 2 - .01), 0, -d / 2, s * half, () => { front(d, spec); plain(d, spec, spec.blind); });
      // the roof: felt, a brick parapet all round with a tile coping, a stair house, chimneys
      box(pick(['#4a4642', '#565049', '#5e564d']), bx, roof + .03, -(d + SKIN) / 2, bw, .06, d - SKIN); for (const s of sides) { box(wall, s * (w / 2 - .17), roof + .4, -d / 2 - .1, .3, .8, d - .3, 'brick'); box('#8f7f69', s * (w / 2 - .17), roof + .84, -d / 2 - .1, .4, .09, d - .3); } box(wall, 0, roof + .4, -d + .16, w, .8, .3, 'brick');
      box(wall, -w * .22, roof + 1.3, -d * .7, 2.4, 2.5, 2.8, 'brick'); box('#3d3935', -w * .22, roof + 2.6, -d * .7, 2.7, .12, 3.1); for (let k = 0; k < 3; k++) { const x = w / 2 - .5, z = -d * (.28 + k * .25); box(wall, x, roof + 1.2, z, .6, 2.2, 1.1, 'brick'); box('#8f7f69', x, roof + 2.32, z, .74, .12, 1.24); for (const q of sides) cyl('#a05c3c', x, roof + 2.6, z + q * .28, .11, .5); }
      if (spec.poster != null) { const [side, y, i] = spec.poster; at(side * (w / 2 + .012), 0, -d * .36, side * half, () => card('gilt', 0, y, 0, 9.4, 4.5, [.508, 1 - (i + 1) / 4 + .004, .992, 1 - i / 4 - .004])); }
      return top;
    }

    // ---------- on the pavement and over the street (x along it, z across, as in rebirth43.js)
    function dress(world) {
      const wires = [], pole = (x, z) => { cyl('#5b4534', x, 5.1, z, .15, 10.2); for (const y of [8.7, 9.5]) { box('#5b4534', x, y, z, .14, .16, 2.3); for (const s of [-1, -.45, .45, 1]) { cyl('#4f6f68', x, y + .16, z + s, .05, .16, 'gloss'); } } cyl('#565c5c', x, 7.7, z + .32, .26, .85, 'metal'); for (let k = 0; k < 8; k++) rod(IRON, [x, 2.6 + k * .55, z - .3], [x, 2.6 + k * .55, z + .3], .014); };
      const xs = [131, 97, 74, 52, 28, 5]; xs.forEach((x, i) => { pole(x, 4.85); if (i < xs.length - 1) for (const y of [8.86, 9.66]) for (const s of [-1, -.45, .45, 1]) for (let k = 0; k < 10; k++) { const p = t => [x + (xs[i + 1] - x) * t, y - 2.2 * t * (1 - t) * (1 + s * .12), 4.85 + s]; wires.push([...p(k / 10), ...p((k + 1) / 10)]); } for (const [dx, y] of [[4, 8.2], [-7, 7.6]]) for (let k = 0; k < 8; k++) { const p = t => [x + dx * t, 8.7 + (y - 8.7) * t - 1.5 * t * (1 - t), 4.3 - 11.8 * t]; wires.push([...p(k / 8), ...p((k + 1) / 8)]); } });
      K.lines(S, wires.map(q => [...world(...q.slice(0, 3)), ...world(...q.slice(3))]), '#1f1a17', .8, false);
      // a vendor's pushcart, a letter box, ash cans, a stack of papers, crates, the coal hole covers
      at(106.6, .21, -5.15, .12, () => { box('#6d4b32', 0, .82, 0, 1.9, .1, 1); for (const s of sides) { box('#6d4b32', 0, .95, s * .5, 1.9, .2, .05); box('#7c573b', s * .95, .95, 0, .05, .2, 1); pour('paint', ring, place(-.25, .46, s * .58, .45, .45, .7), '#4a3423'); for (let k = 0; k < 6; k++) box('#5b4029', -.25, .46, s * .58, .84, .035, .03, 'paint', 0, 0, k * PI / 6); box('#6d4b32', 1.35, .85, s * .38, .9, .05, .05); box('#5b4029', .75, .4, s * .4, .06, .8, .06); rod('#5b4029', [-.85, .9, s * .45], [-.85, 2.05, s * .45], .02, 'paint'); rod('#5b4029', [.85, .9, s * .45], [.85, 2.05, s * .45], .02, 'paint'); } for (let k = 0; k < 8; k++) box(k % 2 ? '#cfc2a0' : '#7c3a30', -.84 + k * .24, 2.08, 0, .24, .02, 1.25, 'cloth'); for (let k = 0; k < 110; k++) { const a = k % 4; oval(['#b8321f', '#d08a2a', '#7d9a3a', '#c9b23a'][a], -.7 + a * .46 + (R() - .5) * .36, .93 + R() * .16, (R() - .5) * .8, .058, .055, .058, 'gloss'); } });
      at(101.6, .21, -4.95, 0, () => { const c = '#4a5a3a'; box(c, 0, .72, 0, .5, .86, .44, 'gloss'); cyl(c, 0, 1.15, 0, .22, .5, 'gloss', 0, half, drum, .25); box('#2a3324', 0, 1.2, .235, .36, .05, .03); for (const a of sides) for (const b of sides) box(c, a * .2, .15, b * .17, .06, .3, .06); });
      for (const [x, z] of [[93.3, -7.0], [94, -7.05], [84.2, -7], [113.2, 7], [98, 7.1], [97.3, 6.9]]) { cyl('#868c8a', x, .56, z, .25, .7, 'metal'); cyl('#7b8180', x, .93, z, .275, .06, 'metal'); for (const y of [.4, .7]) pour('metal', ring, place(x, y, z, .255, .255, .4, half), '#6d7372'); }
      at(114.4, .21, -7.05, .2, () => { for (let k = 0; k < 9; k++) box(k % 2 ? '#d8d2c0' : '#cbc4ae', (k % 3) * .008, .03 + k * .045, 0, .42, .042, .3, 'paint', 0, k * .05); });
      for (const [x, z, s] of [[88.4, -6.9, 1], [88.4, -6.9, 2], [89.2, -6.8, 1], [76, -6.9, 1], [108, 6.9, 1], [108.9, 7, 1], [108.3, 6.9, 2]]) at(x, .21 + (s - 1) * .5, z, x * 1.7, () => { for (const q of sides) { for (const y of [.1, .25, .4]) { box('#9a7a52', 0, y, q * .27, .74, .11, .025); box('#8d6e48', q * .37, y, 0, .025, .11, .54); } } box('#7c603e', 0, .03, 0, .72, .03, .52); });
      for (const [x, z] of [[118.5, 6], [99, -6.2], [80, 6.1], [108.4, -6.6]]) { cyl('#4c4a46', x, .215, z, .24, .02, 'metal'); }
    }

    function finish() {
      const M2 = (o) => new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, ...o }), brick = brickwork(), stone = ashlar(), show = displays(), pane = windows(), board = boards();
      const mats = { brick: M2({ map: brick, bumpMap: brick, bumpScale: .02, roughness: .93 }), stone: M2({ map: stone, bumpMap: stone, bumpScale: .015, roughness: .88 }), paint: M2({ roughness: .72 }), cloth: M2({ roughness: .95, side: T.DoubleSide }), metal: M2({ roughness: .4, metalness: .6, side: T.DoubleSide }), gloss: M2({ roughness: .3, side: T.DoubleSide }), glow: M2({ roughness: .8, emissive: '#ffb45a', emissiveIntensity: .9, side: T.DoubleSide }),
        pane: M2({ map: pane, roughness: .24, metalness: .12, envMapIntensity: .8 }), show: M2({ map: show, roughness: .8, emissive: '#ffffff', emissiveMap: show, emissiveIntensity: .34 }), board: M2({ map: board, roughness: .55 }), gilt: M2({ map: letters(), transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }), glass: M2({ map: reflect(), transparent: true, depthWrite: false, roughness: .08, envMapIntensity: 1, side: T.DoubleSide }) };
      for (const k in bins) {
        const b = bins[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); g.applyMatrix4(origin);
        const m = new T.Mesh(g, mats[k.replace('~', '')]); m.name = 'street43 ' + k; m.castShadow = !k.endsWith('~') && !['pane', 'show', 'gilt', 'glass', 'board', 'glow'].includes(k); m.receiveShadow = k !== 'glass'; if (k === 'gilt') m.renderOrder = 3; if (k === 'glass') m.renderOrder = 2; S.add(m); delete bins[k];
      }
    }
    return { at, building, dress, finish, count: () => Object.values(bins).reduce((n, b) => n + b.i.length / 3, 0) };
  };
})();
