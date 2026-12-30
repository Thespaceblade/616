// 616 | Washington, D.C.: the landmarks, built from their published dimensions with the parts of districts/dc.js.
//   K.dc.marks.monument(W)     the Washington Monument close to: courses, windows, plaza, benches, flags
//   K.dc.marks.whiteHouse(W)   the White House: every window, order, stair and balustrade of the south front; plainer round the back
//   K.dc.marks.girders(W)      the Theodore Roosevelt Bridge's girders, bearings, piers, rail and lamps beside Little Island
//   K.dc.marks.distantMonument the Monument as the other places see it
(() => {
  'use strict';
  const T = THREE, { std, C, tex, cv, rng } = K, D = K.dc, { V, kit, buf, quad, meshOf, stone, ashlar, paving, granite, lathe, pediment, solid, once, RIVER } = D, PI = Math.PI, TAU = PI * 2;
  const AT = [38.889484, -77.035242], WH = [38.89768, -77.03655];

  // ------------------------------------------------------------------ the Monument
  // 169.05 m; 16.8 m square at the foot, 10.5 m under the pyramidion, which is 16.8 m high. The marble changes a little at 46 m, where the
  // work stood still from 1854 to 1879, with a few courses of another stone between. Two windows to a face at about 152 m, a red light over each.
  const H = 169.05, S0 = 8.4, S1 = 5.25, HS = 152.3, HM = 46, half = h => S0 + (S1 - S0) * h / HS;
  function shaft(g, near, top = H) {   // top: leave the rest to someone else (scenes/monument.js)
    const part = (h0, h1, a, b) => { const o = buf(); for (let k = 0; k < 4; k++) { const c = Math.cos(k * PI / 2), s = Math.sin(k * PI / 2), P = (u, h, r) => [u * c + r * s, h, -u * s + r * c], t = (a - b) / (h1 - h0), l = Math.hypot(1, t); quad(o, [P(-a, h0, a), P(a, h0, a), P(b, h1, b), P(-b, h1, b)], [s / l, t / l, c / l], [[-a / 4.9, h0 / 4.88], [a / 4.9, h0 / 4.88], [b / 4.9, h1 / 4.88], [-b / 4.9, h1 / 4.88]]); } return o; };
    const t = ashlar('marble', 8, 4, 3, 24, 190), m = c => std(c, .68, 0, near ? { map: t.map, bumpMap: t.bumpMap, bumpScale: .02 } : { map: t.map });
    const all = [[-3, HM, half(-3), half(HM), m('#e6e3dc')], [HM, HM + 7.8, half(HM), half(HM + 7.8), m('#d2ccc0')], [HM + 7.8, HS, half(HM + 7.8), S1, m('#dad4c8')], [HS, H - .23, S1, .12, m('#dcd7cc')], [H - .23, H, .12, .004, std('#c9ccd0', .3, .8)]];
    for (const [h0, h1, a, b, mt] of all) if (h0 < top) { const h = Math.min(h1, top); g.add(meshOf(part(h0, h, a, h < h1 ? half(h) : b), mt, true)); }
  }
  function distantMonument(S, W, o) {
    if (o.place === 'monument') return; const [x, z] = W.ll(...AT), g = new T.Group(); g.name = 'Washington Monument'; g.position.set(x, W.ground(x, z), z); shaft(g, false); S.add(g);
  }
  function monument(W, { top = H } = {}) {
    const { S } = W, y = W.ground(0, 0), g = new T.Group(); g.name = 'Washington Monument'; g.position.set(0, y, 0); shaft(g, true, top); S.add(g);
    const k = kit(), plain = std('#ffffff', .8), t = ashlar('marble', 8, 4, 3, 24, 190), marble = stone('marbleW', '#e6e2d8', .7, 4.9, t, .02), dark = std('#15171a', .25, .3), bronze = std('#5b4a36', .45, .7), glass = std('#a9c2ca', .06, .1, { envMapIntensity: 1.5, transparent: true, opacity: .42, depthWrite: false }), steel = std('#aab0b4', .35, .7), slab = stone('plaza', '#d8d2c6', .85, 2.4, paving(), .015);
    k.at(0, y, 0, 0, () => {
      for (let q = 0; q < 4; q++) k.at(0, 0, 0, q * PI / 2, () => {
        if (top === H) for (const u of [-1.35, 1.35]) { const lean = (S1 - .12) / (H - HS), r = S1 - (153.2 + .35 - HS) * lean; k.box(dark, '#ffffff', u, 153.1, r - .42, .92, .72, .9); k.box(plain, '#cfcac0', u, 152.98, r - .3, 1.1, .12, .86); k.put(k.geo.ball, once('beacon', () => K.shared(std('#a01512', .3, 0, { emissive: C('#ff2a18'), emissiveIntensity: .5 }))), '#ffffff', k.mx(u, 154.25, r - .16, .12, .16, .12)); }
        k.box(marble, '#ffffff', 0, -.6, S0 + .06, S0 * 2 + .5, .92, .5);                                    // the plinth course
      });
      // the way in on the east side: a tall door in a stone surround, and the glass screening room before it
      k.box(marble, '#f4f1ea', 8.4, 0, 0, .7, 5.2, 4.1); k.box(bronze, '#ffffff', 8.62, 0, 0, .4, 4.3, 2.5); k.box(marble, '#ffffff', 8.6, 5.2, 0, 1.1, .45, 4.8);
      k.box(glass, '#ffffff', 13.4, .15, 0, 9.2, 4.1, 8.4); k.box(steel, '#ffffff', 13.6, 4.2, 0, 10.4, .32, 9.4); k.box(slab, '#ffffff', 13.6, -.4, 0, 10.6, .58, 9.6);
      for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) k.box(steel, '#dfe3e6', 8.9 + i * 1.5, .15, s * 4.22, .07, 4.1, .1); for (let i = -4; i <= 4; i++) k.box(steel, '#dfe3e6', 18.02, .15, i * 1.05, .1, 4.1, .07);
      for (let i = 0; i < 7; i++) k.pole(steel, '#b9bec2', 21 + (i % 2) * .01, 0, -3 + i, .055, 1);
    });
    // the round plaza: rings of granite slabs between darker bands, laid to the slope
    const ring = (r0, r1, mat, lift, n = 180) => { const b = buf(), m = Math.max(1, Math.round((r1 - r0) / 2.5)); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const P = [[r0 + (r1 - r0) * j / m, i], [r0 + (r1 - r0) * j / m, i + 1], [r0 + (r1 - r0) * (j + 1) / m, i + 1], [r0 + (r1 - r0) * (j + 1) / m, i]].map(([r, q]) => [Math.cos(q / n * TAU) * r, Math.sin(q / n * TAU) * r, r, q]); quad(b, P.map(([x, z]) => [x, W.ground(x, z) + lift, z]), [0, 1, 0], P.map(([, , r, q]) => [q / n * Math.round(r0 * TAU / 2.4), r / 2.4])); } const o = meshOf(b, mat); o.name = 'Plaza'; S.add(o); };
    const pv = granite(), pave = c => std(c, .84, 0, { map: pv.map, bumpMap: pv.bumpMap, bumpScale: .014 });
    ring(9, 24, pave('#c9c2b5'), .03); ring(24, 25.2, pave('#7d7870'), .035); ring(25.2, 35.4, pave('#bdb6a9'), .03); ring(35.4, 39.6, pave('#98928a'), .035);
    // damp and grit where the shaft meets the paving; slot drains in the dark ring; a stone collar at the foot of each flagpole
    { const b = buf(), o = std('#4a453c', 1, 0, { transparent: true, opacity: .34, depthWrite: false, map: once('fade', () => K.shared(tex(cv(8, 64, c => { const a = c.createLinearGradient(0, 0, 0, 64); a.addColorStop(0, 'rgba(255,255,255,0)'); a.addColorStop(1, 'rgba(255,255,255,1)'); c.fillStyle = a; c.fillRect(0, 0, 8, 64); })))) }), e = S0 + .33; for (let q = 0; q < 4; q++) { const c = Math.cos(q * PI / 2), s = Math.sin(q * PI / 2), P = (u, h, r) => [u * c + r * s, y + h, -u * s + r * c]; quad(b, [P(-e, .3, e + .01), P(e, .3, e + .01), P(half(2.6), 2.6, half(2.6) + .02), P(-half(2.6), 2.6, half(2.6) + .02)], [s, 0, c], [[0, 0], [1, 0], [1, 1], [0, 1]]); } const m = meshOf(b, o); m.castShadow = false; m.renderOrder = 2; m.name = 'Damp'; S.add(m); }
    for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, px = Math.cos(a) * 24.6, pz = Math.sin(a) * 24.6; k.box(dark, '#ffffff', px, W.ground(px, pz) + .02, pz, .16, .03, 1.5, -a); }
    for (const [x, z] of W.ln(W.site.pole)) if (Math.hypot(x, z) < 45) { const h = W.ground(x, z); k.drum(marble, '#ffffff', x, h - .1, z, .46, .22); k.drum(steel, '#c9ccce', x, h + .1, z, .15, .09); for (let i = 0; i < 6; i++) k.pole(steel, '#8f9496', x + Math.cos(i * PI / 3) * .24, h + .12, z + Math.sin(i * PI / 3) * .24, .018, .035); }
    // long curved benches of white marble, where the survey has them
    for (const [x, z] of W.ln(W.site.bench)) { const r = Math.hypot(x, z), a = Math.atan2(z, x); if (r > 36 || r < 25) { if (r > 45) W.benches([[x, z, Math.atan2(-x, -z)]]); continue; } for (let i = -5; i <= 5; i++) { const b = a + i * .0245, px = Math.cos(b) * 32, pz = Math.sin(b) * 32, gy = W.ground(px, pz); k.box(marble, '#ffffff', px, gy - .1, pz, .5, .46, .8, -b); k.box(marble, '#fbf9f4', px, gy + .36, pz, .74, .13, .83, -b); } }
    W.flags(W.ln(W.site.pole).filter(([x, z]) => Math.hypot(x, z) < 45).map(p => [...p, 7.6, 2.4]));
    k.finish(S, { name: 'Monument parts' });
  }

  // ------------------------------------------------------------------ the White House
  // 51.2 m by 28 m without its porticos; 18 m high on the north side and 21 m on the south, where the ground falls a storey. The wings as they
  // stood until 2025, when the East Wing came down. x east, z south, about the middle of the house; y from the south lawn.
  const paneTex = () => once('pane', () => K.shared(tex(cv(128, 256, g => { const a = g.createLinearGradient(0, 0, 0, 256); a.addColorStop(0, '#39444c'); a.addColorStop(1, '#1b2024'); g.fillStyle = a; g.fillRect(0, 0, 128, 256); for (const s of [0, 1]) for (let i = 0; i < 6; i++) { const w = 5, x = s ? 128 - (i + 1) * w : i * w; g.fillStyle = `rgb(${196 - (i % 2) * 34},${186 - (i % 2) * 34},${166 - (i % 2) * 32})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w + (s ? 4 : -4) * (i > 3), 256); g.lineTo(x, 256); g.fill(); } g.fillStyle = '#c9c0ae'; g.fillRect(0, 0, 128, 18); }))));
  function whiteHouse(W) {
    const { S } = W, [x, z] = W.ll(...WH), y = W.ground(x, z + 24) - .1, k = kit(), BX = 25.6, BZ = 14;
    const smooth = stone('wh', '#f3f1ec', .6, 4, ashlar('sand', 9, 4, 1.5, 9), .004), rust = stone('whr', '#f1efe9', .62, 3.3, ashlar('rustic', 6, 3, 14, 7), .05), paint = std('#ffffff', .55), glass = std('#ffffff', .1, .1, { map: paneTex(), envMapIntensity: 1.2 }), iron = std('#1d2522', .45, .5), roof = std('#8e8f8c', .8), wall = '#eceae4', trim = '#e6e3dc', ivory = '#eeece6';
    const F = [0, 4.9, 11, 16.4], top = 18, geo = k.geo;       // ground, state and second floors; the frieze; the cornice
    const tri = once('whTri', () => K.shared(pediment(1, 1, 1))), seg = once('whSeg', () => { const s = new T.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(.5, .12); s.absarc(0, -.47, .775, .867, PI - .867, false); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -.5); return K.shared(g); });
    const scroll = once('whScroll', () => K.shared(new T.CylinderGeometry(1, 1, 1, 14).rotateX(PI / 2))), base = once('whBase', () => K.shared(lathe([[1.36, 0], [1.36, .1], [1.3, .1], [1.34, .2], [1.2, .3], [1.12, .36], [1.18, .44], [1.1, .52], [1, .56]], 24))), shaftG = once('whShaft', () => { const g = new T.CylinderGeometry(.85, 1, 1, 48, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); if (r < .5) continue; const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 - .035 * (Math.round(a / TAU * 48) % 2 ? 1 : 0), t = p.getY(i) + .5, e = 1 + .03 * Math.sin(PI * t); p.setXYZ(i, p.getX(i) * f * e, p.getY(i), p.getZ(i) * f * e); } g.computeVertexNormals(); return K.shared(g); });
    // an Ionic column: moulded base, fluted shaft, scrolled capital
    const column = (px, y0, pz, r, h, ry = 0) => k.at(px, y0, pz, ry, () => { k.put(base, paint, trim, k.mx(0, 0, 0, r, r, r)); k.put(shaftG, paint, ivory, k.mx(0, r * .5 + (h - r * 1.6) / 2, 0, r, h - r * 1.6, r)); const c = h - r * 1.1; k.drum(paint, trim, 0, c - r * .12, 0, r * .95, r * .3); for (const s of [-1, 1]) for (const f of [-1, 1]) { k.put(scroll, paint, trim, k.mx(s * r * .98, c + r * .1, f * r * .72, r * .42, r * .42, r * .34)); k.put(scroll, paint, '#dedad1', k.mx(s * r * .98, c + r * .1, f * r * .92, r * .17, r * .17, r * .1)); } k.box(paint, trim, 0, c + r * .3, 0, r * 2.1, r * .22, r * 1.5); k.box(paint, ivory, 0, c + r * .5, 0, r * 2.5, r * .6 - r * .02, r * 2.3); });
    const balusters = (n, f, h = .85, c = trim) => { for (let i = 0; i < n; i++) { const [px, py, pz] = f((i + .5) / n); k.put(geo.baluster, paint, c, k.mx(px, py, pz, .2, h, .2)); } };
    // a sash window in its frame, on a wall whose outside is +z. hood: 0 none, 1 triangular, 2 round-headed, 3 a flat cornice
    const window_ = (w, h, hood, bars = 1) => {
      k.box(glass, '#ffffff', 0, 0, 0, w, h, .1); for (const s of [-1, 1]) k.box(paint, trim, s * (w / 2 + .11), -.05, .03, .24, h + .1, .2); k.box(paint, trim, 0, h, .03, w + .46, .24, .2); k.box(paint, trim, 0, -.24, .08, w + .7, .2, .36);
      if (bars) { for (const u of [-1 / 6, 1 / 6]) k.box(paint, ivory, u * w, 0, .06, .045, h, .07); const n = h > 3 ? 6 : 4; for (let i = 1; i < n; i++) k.box(paint, ivory, 0, h * i / n - .022, .06 + (i === n / 2 ? .02 : 0), w, i === n / 2 ? .09 : .045, .07); }
      if (hood) { k.box(paint, trim, 0, h + .24, .02, w + .5, .32, .16); for (const s of [-1, 1]) { k.box(paint, trim, s * (w / 2 + .3), h - .32, .14, .2, .86, .28); k.put(scroll, paint, ivory, k.mx(s * (w / 2 + .3), h + .4, .26, .15, .15, .21)); } k.box(paint, trim, 0, h + .56, .2, w + 1.12, .14, .5); if (hood < 3) k.put(hood === 1 ? tri : seg, paint, trim, k.mx(0, h + .7, .16, w + 1.12, hood === 1 ? .7 : 1.75, .42)); }
    };
    const side = (px, pz, ry, L) => k.at(px, 0, pz, ry, () => L());
    k.at(x, y, z, 0, () => {
      k.box(rust, wall, 0, -1.5, 0, BX * 2 + .3, F[1] + 1.3, BZ * 2 + .3); k.box(smooth, wall, 0, F[1] - .2, 0, BX * 2, top - F[1] + .2, BZ * 2); k.box(paint, trim, 0, F[1] - .28, 0, BX * 2 + .7, .32, BZ * 2 + .7);
      // the entablature right round: architrave, frieze, dentils, cornice
      k.box(paint, trim, 0, F[3] - .35, 0, BX * 2 + .3, .35, BZ * 2 + .3); k.box(paint, trim, 0, top - .62, 0, BX * 2 + .5, .14, BZ * 2 + .5); k.box(paint, ivory, 0, top - .26, 0, BX * 2 + 1.5, .2, BZ * 2 + 1.5); k.box(paint, trim, 0, top - .06, 0, BX * 2 + 1.8, .14, BZ * 2 + 1.8);
      for (let i = 0; i < 128; i++) for (const s of [-1, 1]) k.box(paint, ivory, (i / 127 - .5) * 2 * (BX + .3), top - .48, s * (BZ + .36), .22, .22, .26); for (let i = 0; i < 70; i++) for (const s of [-1, 1]) k.box(paint, ivory, s * (BX + .36), top - .48, (i / 69 - .5) * 2 * (BZ + .3), .26, .22, .22);
      // the balustrade, its pedestals and the third floor set back behind it
      for (const s of [-1, 1]) { const Z = s * (BZ + .1), X = s * (BX + .1); k.box(paint, trim, 0, top + .08, Z, BX * 2 + .5, .3, .5); k.box(paint, trim, 0, top + 1.24, Z, BX * 2 + .5, .2, .46); k.box(paint, trim, X, top + .08, 0, .5, .3, BZ * 2 + .5); k.box(paint, trim, X, top + 1.24, 0, .46, .2, BZ * 2 + .5); balusters(108, t => [(t - .5) * BX * 2, top + .38, Z], .87); balusters(58, t => [X, top + .38, (t - .5) * BZ * 2], .87); for (const u of [-1, -.82, -.64, -.46, -.28, .28, .46, .64, .82, 1]) k.box(paint, trim, u * BX, top + .08, Z, .9, 1.5, .62); for (const u of [-1, -.5, 0, .5, 1]) k.box(paint, trim, X, top + .08, u * BZ, .62, 1.5, .9); }
      k.box(paint, '#e9e7e1', 0, top, 0, 43, 3, 19); k.box(roof, '#ffffff', 0, top + 3, 0, 44, .3, 20); k.box(roof, '#ffffff', 0, top + 3.3, 0, 36, .9, 13); for (let i = 0; i < 13; i++) for (const s of [-1, 1]) side((i / 12 - .5) * 39, s * 9.55, s > 0 ? 0 : PI, () => k.at(0, top + 1.1, 0, 0, () => window_(1.1, 1.5, 0, 0)));
      for (const [cx, cz] of [[-13, -7.5], [-7, -7.5], [7, -7.5], [13, -7.5], [-13, 7.5], [-7, 7.5], [7, 7.5], [13, 7.5]]) { k.box(smooth, wall, cx, top, cz, 2.3, 5, 1.3); k.box(paint, trim, cx, top + 5, cz, 2.6, .25, 1.6); for (const u of [-.6, 0, .6]) k.pole(roof, '#a0603e', cx + u, top + 5.2, cz, .2, .55); }
      // fronts: windows, and flat Ionic pilasters between them on the south side and the ends
      const pil = (u, f) => side(...f(u), () => { k.box(paint, trim, 0, F[1] + .1, .1, 1.02, .42, .32); k.box(paint, ivory, 0, F[1] + .5, .06, .82, F[3] - F[1] - 1.5, .24); k.box(paint, trim, 0, F[3] - 1, .1, 1.04, .16, .34); for (const s of [-1, 1]) k.put(scroll, paint, trim, k.mx(s * .46, F[3] - .78, .16, .2, .2, .22)); k.box(paint, trim, 0, F[3] - .56, .1, 1.16, .22, .38); });
      const south = u => [u, BZ, 0], north = u => [u, -BZ, PI], ends = s => u => [s * BX, u, s * PI / 2], bays = [9.9, 14.5, 19.1, 23.4];
      for (const s of [-1, 1]) bays.forEach((b, i) => { const u = b * s; side(u, BZ + .15, 0, () => k.at(0, 1.35, 0, 0, () => window_(1.35, 2.3, 0))); side(...south(u), () => { k.at(0, F[1] + .75, 0, 0, () => window_(1.5, 3.7, i % 2 ? 1 : 2)); k.at(0, F[2] + .85, 0, 0, () => window_(1.45, 2.75, 3)); }); });
      for (const u of [-25.1, -21.25, -16.8, -12.2, 12.2, 16.8, 21.25, 25.1]) pil(u, south);
      for (const u of [-23.4, -19.1, -14.5, -9.9, -4.9, 4.9, 9.9, 14.5, 19.1, 23.4]) side(...north(u), () => { k.at(0, F[1] + .75, 0, 0, () => window_(1.5, 3.7, Math.round(Math.abs(u)) % 2 ? 2 : 1, 0)); k.at(0, F[2] + .85, 0, 0, () => window_(1.45, 2.75, 3, 0)); });
      for (const s of [-1, 1]) { for (const u of [-10.4, -5.2, 0, 5.2, 10.4]) side(...ends(s)(u), () => { k.at(0, F[1] + .75, 0, 0, () => window_(1.5, 3.6, u ? 1 : 2)); k.at(0, F[2] + .85, 0, 0, () => window_(1.45, 2.7, 3)); }); for (const u of [-13.4, -7.8, -2.6, 2.6, 7.8, 13.4]) pil(u, ends(s)); }

      // ---- the south portico: a bow in the wall, six columns round it, the balcony of 1948 behind them, two curving stairs
      const cz = BZ - 2, Rw = 6.9, Rc = 8.7, ang = i => PI * (i + .5) / 6, bow = (r, h0, h1, mt, c) => k.drum(mt, c, 0, h0, cz, r, h1 - h0);
      bow(Rw + .1, -1.5, F[1], rust, wall); bow(Rw, F[1], top, smooth, wall); bow(Rc + .75, F[1] - .55, F[1] - .1, paint, trim); bow(Rc + .55, F[1] - .1, F[1] + .06, paint, '#dcd9d1');
      bow(Rc + .5, F[3] - .35, top - .62, paint, trim); bow(Rc + .66, top - .62, top - .3, paint, ivory); bow(Rc + 1.1, top - .3, top - .08, paint, ivory); bow(Rc + 1.3, top - .08, top + .08, paint, trim); bow(Rc + .1, top + .08, top + .3, roof, '#ffffff');
      for (let i = 0; i < 74; i++) { const a = PI * (i + .5) / 74; k.box(paint, ivory, Math.cos(a) * (Rc + .74), top - .52, cz + Math.sin(a) * (Rc + .74), .26, .2, .2, -a); }
      balusters(52, t => [Math.cos(PI * t) * (Rc + .35), top + .3, cz + Math.sin(PI * t) * (Rc + .35)], .92); for (let i = 0; i < 48; i++) { const a = PI * (i + .5) / 48; k.box(paint, trim, Math.cos(a) * (Rc + .35), top + 1.22, cz + Math.sin(a) * (Rc + .35), .44, .2, (Rc + .6) * PI / 48 + .02, -a); k.box(paint, trim, Math.cos(a) * (Rc + .35), top + .08, cz + Math.sin(a) * (Rc + .35), .44, .24, (Rc + .6) * PI / 48 + .02, -a); }
      for (let i = 0; i < 6; i++) { const a = ang(i), px = Math.cos(a) * Rc, pz = cz + Math.sin(a) * Rc; k.box(rust, wall, px, -1.5, pz, 1.75, F[1] + 1, 1.5, -a); k.box(paint, trim, px, F[1] - .85, pz, 1.95, .32, 1.7, -a); column(px, F[1] + .06, pz, .6, F[3] - .35 - F[1] - .06, PI / 2 - a); k.box(paint, trim, Math.cos(a) * (Rc + .35), top + .08, cz + Math.sin(a) * (Rc + .35), .6, 1.5, 1, -a);
        const n = 11; for (let q = 1; q < n; q++) { const b = PI * (i + .5 + q / n) / 6; if (b > PI - .26) break; for (const [r, h0, h1] of [[Rc + .2, F[1] + .06, 1.05], [Rc - .35, F[2] + .3, 1.05]]) k.pole(iron, '#ffffff', Math.cos(b) * r, h0, cz + Math.sin(b) * r, .018, h1); } }
      for (let i = 0; i < 60; i++) { const a = PI * (i + .5) / 60; for (const [r, h] of [[Rc + .2, F[1] + 1.06], [Rc + .2, F[1] + .2], [Rc - .35, F[2] + 1.32], [Rc - .35, F[2] + .42]]) k.box(iron, '#ffffff', Math.cos(a) * r, h, cz + Math.sin(a) * r, .045, .045, r * PI / 60 + .02, -a); }
      bow(Rc - .2, F[2] - .02, F[2] + .3, paint, trim); bow(Rc - .1, F[2] + .18, F[2] + .26, paint, ivory);          // the balcony
      for (let i = 0; i < 5; i++) { const a = PI * (i + 1) / 6, f = (h, w, hh, hood) => side(Math.cos(a) * (Rw - .02), cz + Math.sin(a) * (Rw - .02), PI / 2 - a, () => k.at(0, h, h < 2 ? .12 : .04, 0, () => window_(w, hh, hood))); f(1.1, 1.3, 2.6, 0); f(F[1] + .3, 1.5, 4.1, i === 2 ? 1 : 3); f(F[2] + .5, 1.45, 3.1, 3); }
      // striped awnings are put out over the balcony in summer; here it stands open
      const Rs = Rc + 2.15, a0 = 1.2, a1 = .06, n = 30; for (const s of [-1, 1]) {
        for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + .5) / n, h = F[1] * (i + 1) / n - .02, d = Rs * (a0 - a1) / n + .06; k.box(rust, wall, s * Math.cos(a) * Rs, -1.5, cz + Math.sin(a) * Rs, 2.1, h + 1.36, d, s > 0 ? -a : a); k.box(paint, '#efece5', s * Math.cos(a) * Rs, h - .14, cz + Math.sin(a) * Rs, 2.24, .14, d + .06, s > 0 ? -a : a);
          for (const r of [Rs - 1.02, Rs + 1.02]) { const px = s * Math.cos(a) * r, pz = cz + Math.sin(a) * r; k.pole(iron, '#ffffff', px, h, pz, .02, .95); if (!(i % 3)) k.pole(iron, '#ffffff', px, h, pz, .035, 1.02); }
          if (i) for (const r of [Rs - 1.02, Rs + 1.02]) { const b = a0 + (a1 - a0) * (i - .5) / n, h0 = F[1] * i / n - .02; k.rod(iron, '#ffffff', [s * Math.cos(b) * r, h0 + .96, cz + Math.sin(b) * r], [s * Math.cos(a) * r, h + .96, cz + Math.sin(a) * r], .036); } }
        const a = a0 + .07; for (const r of [Rs - 1.05, Rs + 1.05]) { k.box(rust, wall, s * Math.cos(a) * r, -1, cz + Math.sin(a) * r, .62, 2, .62, s > 0 ? -a : a); k.put(geo.ball, paint, trim, k.mx(s * Math.cos(a) * r, 1.3, cz + Math.sin(a) * r, .3, .3, .3)); }
        k.box(rust, wall, s * (Rs + .1), -1.5, cz - .5, 2.4, F[1] + 1.4, 3.2); k.box(paint, trim, s * (Rs + .1), F[1] - .1, cz - .5, 2.5, .16, 3.3); }

      // ---- the north portico: columns and pediment over the drive
      const pz = -BZ - 7.6, e = F[1]; k.box(rust, wall, 0, -2, -BZ - 5, 19, e + 2, 11); for (let i = 0; i < 8; i++) k.box(paint, trim, 0, -2, -BZ - 10.6 - i * .36, 17, e + 2 - (i + 1) * .17, .36); k.box(paint, trim, 0, F[3] - .35, -BZ - 4.4, 18.6, top - F[3] + .3, 8.8); k.box(paint, ivory, 0, top - .2, -BZ - 4.4, 20, .3, 10); k.put(tri, paint, trim, k.mx(0, top + .1, -BZ - 4.4, 19.6, 3.5, 9.4));
      for (const u of [-8, -2.8, 2.8, 8]) column(u, e, pz, .66, F[3] - .35 - e); for (const u of [-8, 8]) column(u, e, pz + 4, .66, F[3] - .35 - e); k.box(paint, '#5a4330', 0, e, -BZ - .05, 2.2, 4.4, .3);
      W.flags([[x, z, 9.4, 4, y + top + 4]]);
    });
    // ---- the colonnades and wings
    const low = (dx, dz, w, h, d, n = Math.max(2, Math.round(w / 3.8)), m = Math.max(1, Math.round(d / 3.8))) => {
      const px = x + dx, qz = z + dz, g = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => W.ground(px + a * w / 2, qz + b * d / 2))); k.box(smooth, wall, px, g - 1, qz, w, h + 1, d); k.box(paint, trim, px, g + h - .75, qz, w + .4, .3, d + .4); k.box(paint, ivory, px, g + h - .25, qz, w + 1, .25, d + 1); k.box(paint, trim, px, g + h, qz, w + .2, .8, d + .2); k.box(roof, '#ffffff', px, g + h + .5, qz, w - 1.4, .4, d - 1.4);
      for (let v = .9; v < h - 2.4; v += 3.9) { const hh = h < 6 ? 2.7 : 2.3; for (let i = 0; i < n; i++) for (const s of [-1, 1]) k.at(px + ((i + .5) / n - .5) * w, g + v, qz + s * d / 2, s > 0 ? 0 : PI, () => window_(1.25, hh, 0, s > 0 ? 1 : 0)); for (let i = 0; i < m; i++) for (const s of [-1, 1]) k.at(px + s * w / 2, g + v, qz + ((i + .5) / m - .5) * d, s * PI / 2, () => window_(1.25, hh, 0, 0)); } return g; };
    for (const [s, w] of [[-1, 39], [1, 40]]) { const g = low(s * (BX + .4 + w / 2), 0, w, 4.7, 6.4); k.box(paint, trim, x + s * (BX + .4 + w / 2), g + 3.9, z + 5, w, .8, 4); k.box(paint, ivory, x + s * (BX + .4 + w / 2), g + 4.7, z + 5.1, w + .4, .22, 4.6); k.box(smooth, '#e2ded4', x + s * (BX + .4 + w / 2), g - .7, z + 5.2, w, .86, 4.4); for (let i = 0; i <= 11; i++) { const px = x + s * (BX + 1.1 + i * (w - 1.4) / 11); k.put(shaftG, paint, ivory, k.mx(px, g + 2, z + 6.7, .3, 3.8, .3)); k.box(paint, trim, px, g + 3.66, z + 6.7, .78, .24, .78); k.box(paint, trim, px, g + .14, z + 6.7, .8, .16, .8); } }
    low(-95, 22.5, 32, 8.6, 31); low(-72, 21, 14, 6.4, 26); low(-94.5, 4.6, 9, 5.6, 6.4); low(79, 11.5, 26, 9.4, 42);
    { const ox = x - 73, oz = z + 32, g = W.ground(ox, oz + 4); k.drum(smooth, wall, ox, g - 1, oz, 5.7, 7.6); k.drum(paint, trim, ox, g + 5.9, oz, 5.9, .3); k.drum(paint, ivory, ox, g + 6.4, oz, 6.3, .26); k.drum(paint, trim, ox, g + 6.66, oz, 5.8, .7); for (let i = -1; i < 2; i++) { const a = PI / 2 + i * .55; k.at(ox + Math.cos(a) * 5.68, g + .5, oz + Math.sin(a) * 5.68, PI / 2 - a, () => window_(1.4, 3.9, 0)); } }
    k.finish(S, { name: 'White House' });
    return { x, z, y, h: top };
  }

  // ------------------------------------------------------------------ the Theodore Roosevelt Bridge beside the island
  // Riveted plate girders side by side on concrete piers: stiffeners, cross frames, bearings, parapet, rail and lamps, for the stretch near the eye.
  function girders(W, o = {}) {
    const { S } = W, B = W.D.bridges.filter(b => b.name.startsWith('Theodore')), k = kit(), steel = std('#ffffff', .5, .25), conc = stone('conc', '#cbc5b8', .9, 6, ashlar('formwork', 5, 2, 3, 16, 90), .008), iron = std('#ffffff', .5, .5); let col = '#6f8377';
    for (const b of B) { const g = b.at, w = b.w, deep = b.deep; if (!g) continue; const n = Math.round(b.L / 2.2);
      for (let i = 0; i <= n; i++) { const d = i / n * b.L, a = g(d); if (Math.hypot(a.x - W.eye[0], a.z - W.eye[1]) > (o.r || 190)) continue; const ry = Math.atan2(-a.e[1], a.e[0]), y = b.y(d), step = b.L / n;
        k.at(a.x, y, a.z, ry, () => {
          for (const s of [-1, 1]) { k.box(steel, col, 0, -deep, s * (w / 2 + .02), .09, deep - .2, .34); if (i % 2) k.box(steel, '#64786c', step / 2, -deep, s * (w / 2 + .02), .05, deep - .2, .2); k.box(steel, '#7d9185', step / 2, -deep - .06, s * (w / 2 - .1), step + .02, .1, .74); k.box(steel, '#7d9185', step / 2, -.32, s * (w / 2 - .02), step + .02, .1, .6);
            k.box(conc, '#ffffff', step / 2, -.24, s * (w / 2 + .1), step + .02, .5, .7); k.box(conc, '#f4f1ea', step / 2, .26, s * (w / 2 + .16), step + .02, .62, .34); k.box(iron, '#8d979a', 0, .86, s * (w / 2 + .16), .08, .56, .08); for (const h of [1.14, 1.38]) k.box(iron, '#a8b0b2', step / 2, h, s * (w / 2 + .16), step + .02, .06, .08); }
          for (let q = -3; q <= 3; q++) { k.box(steel, '#5f7267', step / 2, -deep + .05, q * w / 8, step + .02, deep - .3, .06); k.box(steel, '#6a7d72', step / 2, -deep, q * w / 8, step + .02, .07, .5); } if (!(i % 3)) k.box(steel, '#58695f', 0, -deep + .7, 0, .16, .5, w - .6);
          if (!(i % 13)) for (const s of [-1, 1]) { k.pole(iron, '#9aa3a5', 0, .8, s * (w / 2 + .16), .09, 9); k.rod(iron, '#9aa3a5', [0, 9.6, s * (w / 2 + .16)], [0, 10.1, s * (w / 2 - 2.2)], .05); k.box(iron, '#c9cdca', 0, 10, s * (w / 2 - 2.5), .34, .14, .8); }
        }); }
      for (const p of b.piers) { if (Math.hypot(p.x - W.eye[0], p.z - W.eye[1]) > 260) continue; k.at(p.x, 0, p.z, p.ry, () => { const t = p.t, c = 5, ww = w * .74; k.box(conc, '#ffffff', 0, p.g, 0, 2.7, t - p.g - 1.5, ww); for (const s of [-1, 1]) { k.drum(conc, '#ffffff', 0, p.g, s * ww / 2, 1.35, t - p.g - 1.5); } k.box(conc, '#ffffff', 0, t - 1.5, 0, 3.5, 1.1, w * .96); k.box(conc, '#e9e5dc', 0, t - .42, 0, 3.9, .14, w); if (p.wet) { k.box(conc, '#a5a08e', 0, RIVER - 3, 0, 5, 4.3, ww + 2.4); k.box(conc, '#77765c', 0, RIVER - 3, 0, 5.04, 3.45, ww + 2.44); } for (let q = -c; q <= c; q++) k.box(steel, '#4c5a52', 0, t - .3, q * w / (2 * c + .6), .8, .3, .7); }); }
    }
    k.finish(S, { name: 'Bridge steelwork' });
  }

  // ------------------------------------------------------------------ the buildings round about
  // An outline in order, without its repeated last point, the way that puts the outside on the left of each side's normal.
  const tidy = r => { const P = r.filter((p, i) => { const q = r[(i + 1) % r.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .3; }); let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0 ? P.reverse() : P; };
  const sides = P => P.map((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, l, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l, ry: -Math.atan2(b[1] - a[1], b[0] - a[0]) }; });
  // The outline moved out by d (in: below 0), its corners kept square.
  const offset = (P, d) => { const L = sides(P); return P.map((p, i) => { const u = L[(i + P.length - 1) % P.length], v = L[i], k = 1 + u.nx * v.nx + u.nz * v.nz, m = Math.min(2.2, 1 / Math.max(.3, k)); return [p[0] + (u.nx + v.nx) * d * m, p[1] + (u.nz + v.nz) * d * m]; }); };
  const inside = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  // A band between two outlines at two heights: walls (P === Q), sloping roofs, soffits.
  const band = (b, P, y0, Q, y1, m = 1) => P.forEach((p, i) => { const j = (i + 1) % P.length, q = P[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .05) return; const A = V(p[0], y0, p[1]), B = V(q[0], y0, q[1]), C2 = V(Q[j][0], y1, Q[j][1]), E = V(Q[i][0], y1, Q[i][1]), n = V().crossVectors(E.clone().sub(A), B.clone().sub(A)).normalize(), h = E.distanceTo(A); quad(b, [B, A, E, C2].map(v => v.toArray()), n.toArray(), [[l / m, 0], [0, 0], [0, h / m], [l / m, h / m]]); });
  const lid = (b, P, y) => { const s = new T.ShapeGeometry(new T.Shape(P.map(p => new T.Vector2(p[0], -p[1])))), q = b.p.length / 3, a = s.attributes.position; for (let i = 0; i < a.count; i++) { b.p.push(a.getX(i), y, -a.getY(i)); b.n.push(0, 1, 0); b.u.push(a.getX(i) / 4, a.getY(i) / 4); } b.i.push(...[...s.index.array].map(i => i + q)); };
  const faces = (S, b, mat, name, shadow = true) => { if (!b.i.length) return; const m = meshOf(b, mat, shadow); m.name = name; S.add(m); };
  const TILE = () => once('roofTile', () => { const t = tex(cv(256, 256, g => { const R = rng(31); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const v = 176 + R() * 60; g.fillStyle = `rgb(${v | 0},${v * .97 | 0},${v * .93 | 0})`; g.fillRect(i * 16, j * 16, 16, 16); g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(i * 16, j * 16 + 13, 16, 3); g.fillRect(i * 16 + 14, j * 16, 2, 16); } })); t.wrapS = t.wrapT = T.RepeatWrapping; return K.shared(t); });
  // Cornices, parapets and string courses along the walls, plant on the roofs, and tiled roofs on the Federal Triangle.
  function trim(S, W, L) {
    const k = kit(), m = std('#ffffff', .88), tile = buf(), slate = [];
    for (const q of L) {
      const P = tidy(q.P[0]); if (P.length < 3) continue; const R = rng(Math.abs(q.x * 13 + q.z * 7) | 0), stone = ['#cfc7b4', '#d6cfbf', '#c5bba6', '#cbc5b8'][R() * 4 | 0], col = q.k === 1 ? '#a08c78' : q.k === 3 ? '#8d979c' : stone, near = q.d < 700, y = q.top;
      const tiled = q.k === 0 && q.h > 16 && q.x > 130 && q.x < 1500 && q.z > -720 && q.z < -225;
      for (const e of sides(P)) { if (e.l < (near ? 1.5 : 5)) continue;
        if (q.k === 3) { k.box(m, col, e.x, y, e.z, e.l + .3, .9, .3, e.ry); continue; }
        const ry = e.ry + (e.nx * Math.sin(e.ry) + e.nz * Math.cos(e.ry) < 0 ? PI : 0), at = (o, y0, h, d) => k.put(k.geo.lip, m, col, k.mx(e.x + e.nx * (o + d / 2 - .2), y0 + h / 2, e.z + e.nz * (o + d / 2 - .2), e.l + (o + d) * 1.6, h, d + .2, ry));
        at(0, y - 1.5, .55, .5); at(0, y - .95, .4, .85); at(-.3, y - .55, 1.5, .3); if (near && q.h > 11) { at(0, q.lo + 5, .4, .22); at(0, y - 5.2, .3, .16); } }
      if (tiled) { const Q = offset(P, -5.5); band(tile, P, y + .7, Q, y + 4.4, 3); band(tile, Q, y + 4.4, offset(P, -11), y + .7, 3); }
      let A = 0, cx = 0, cz = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], c = a[0] * b[1] - b[0] * a[1]; A += c / 2; cx += (a[0] + b[0]) * c / 6; cz += (a[1] + b[1]) * c / 6; }); cx /= A; cz /= A; A = Math.abs(A); if (A < 260 || q.h < 9 || tiled) continue;
      const long = sides(P).sort((a, b) => b.l - a.l)[0], w = Math.min(34, Math.sqrt(A) * .42), d = w * (.4 + R() * .3), c = Math.cos(long.ry), s = Math.sin(long.ry), ok = (u, v) => inside(cx + u * c + v * s, cz - u * s + v * c, P) && !q.P.slice(1).some(r => inside(cx + u * c + v * s, cz - u * s + v * c, r));
      if ([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0]].every(p => ok(...p))) { k.box(m, q.k === 3 ? '#7d868b' : '#a9a498', cx, y - .1, cz, w, 3.6 + R() * 1.6, d, long.ry); if (near) k.box(m, '#8b8a85', cx, y + 3, cz, w * .7, 2.6, d * .6, long.ry); }
      if (near) for (let i = 0; i < 7; i++) { const u = (R() - .5) * long.l * .8, v = (R() - .5) * Math.sqrt(A) * .8; if (ok(u, v) && (Math.abs(u) > w * .6 || Math.abs(v) > d * .7)) k.box(m, ['#8f9294', '#b4b2ab', '#777b7e'][i % 3], cx + u * c + v * s, y - .1, cz - u * s + v * c, 1.6 + R() * 2.6, 1.2 + R() * 1.2, 1.4 + R() * 1.4, long.ry); }
    }
    k.finish(S, { shadow: false, name: 'Backdrop trim' }); const t = TILE(); faces(S, tile, std('#9a5c46', .95, 0, { map: t, side: T.DoubleSide }), 'Backdrop roofs', false);
  }
  // Four neighbours in their own shapes, on the survey's outlines. x, z: a point within each; ring and h come from the data (districts/dc.js build).
  function outlines(W) {
    const { S, ox, oz } = W, spot = (x, z, build) => ({ x: x - ox, z: z - oz, build }), foot = P => Math.min(...P.map(p => W.ground(...p))), white = () => stone('white', '#e9e6de', .6, 6, ashlar('white', 4, 6, 2, 10, 12), .008), pale = () => std('#ffffff', .85);
    const posts = (P, step, f) => { for (const e of sides(P)) { const n = Math.max(1, Math.round(e.l / step)); for (let i = 0; i < n; i++) f(e.a[0] + (e.b[0] - e.a[0]) * i / n, e.a[1] + (e.b[1] - e.a[1]) * i / n, e); } };
    const L = [
      // The Kennedy Center, 1971: a marble box under a deep flat roof, thin bronze columns all round it.
      spot(-1780, -712, ({ ring }) => { const P = tidy(ring), y = foot(P), I = offset(P, -9), k = kit(), b = buf(), g = buf(), w = white(), top = y + 30; band(b, I, y - 3, I, top - 4); band(b, P, top - 4.2, P, top); band(b, I, top - 4.2, P, top - 4.2); lid(b, P, top); { const e = sides(P).sort((u, v) => v.l - u.l)[0], n = P.length, cx = P.reduce((q, p) => q + p[0], 0) / n, cz = P.reduce((q, p) => q + p[1], 0) / n; k.box(w, '#ffffff', cx, top - .1, cz, 118, 6.5, 34, e.ry); } const base = offset(P, 5); band(b, base, y - 4, base, y + 2.4); lid(b, base, y + 2.4);
        const dark = std('#2a2622', .2, .3); for (const e of sides(I)) for (let i = 1, n = Math.round(e.l / 12); i < n; i++) { const u = i / n; k.box(dark, '#ffffff', e.a[0] + (e.b[0] - e.a[0]) * u + e.nx * .1, y + 2.4, e.a[1] + (e.b[1] - e.a[1]) * u + e.nz * .1, 4.4, 21, .5, e.ry); }
        posts(offset(P, -2), 5.6, (x, z) => k.pole(once('bronzePost', () => std('#ffffff', .4, .55)), '#a08a58', x, y + 2.4, z, .34, 23.6)); k.finish(S, { shadow: false, name: 'Kennedy Center' }); faces(S, b, w, 'Kennedy Center'); }),
      // The National Museum of African American History and Culture, 2016: three bronze tiers leaning outward over a glass floor.
      spot(220, -175, ({ ring }) => { const P = tidy(ring), y = foot(P), b = buf(), g = buf(), I = offset(P, -7), O = offset(P, -4); band(g, I, y - 2, I, y + 6); for (let i = 0; i < 3; i++) { const y0 = y + 5 + i * 7.3; band(b, O, y0, P, y0 + 7.2, 3); lid(b, P, y0 + 7.2); }
        const lace = once('lace', () => { const t = tex(cv(256, 256, c => { const R = rng(2016); c.fillStyle = '#6a5a4a'; c.fillRect(0, 0, 256, 256); c.lineCap = 'round'; for (let i = 0; i < 64; i++) { const x = (i % 8) * 32 + 16, z = (i >> 3) * 32 + 16; c.strokeStyle = `rgb(${182 + R() * 44 | 0},${156 + R() * 38 | 0},${126 + R() * 32 | 0})`; c.lineWidth = 5; for (let j = 0; j < 3; j++) { const a = j * PI / 3 + R() * .2; c.beginPath(); c.moveTo(x - Math.cos(a) * 15, z - Math.sin(a) * 15); c.lineTo(x + Math.cos(a) * 15, z + Math.sin(a) * 15); c.stroke(); } } })); t.wrapS = t.wrapT = T.RepeatWrapping; return K.shared(t); });
        faces(S, b, std('#a8957c', .6, .2, { map: lace }), 'Museum'); faces(S, g, std('#26323a', .12, .4), 'Museum'); }),
      // The Treasury, begun in 1836: granite, a tall colonnade on a basement.
      spot(79, -900, ({ ring, h }) => { const P = tidy(ring), y = foot(P), k = kit(), b = buf(), top = y + Math.max(21, h); band(b, P, y - 3, P, top); lid(b, P, top); const m = pale(), dark = std('#23282d', .25, .2);
        for (const e of sides(P)) { if (e.l < 3) continue; const at = (o, y0, hh, d, c) => k.box(m, c, e.x + e.nx * o, y0, e.z + e.nz * o, e.l + o * 2, hh, d, e.ry); at(.5, y + 5, .7, 1.8, '#cfcabd'); at(.6, top - 3.4, 1.6, 1.9, '#d6d1c4'); at(.9, top - 1.8, .8, 2.6, '#d6d1c4'); at(-.1, top - 1, 1.9, .5, '#cfcabd'); const n = Math.max(1, Math.round(e.l / 3.9)); for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = e.a[0] + (e.b[0] - e.a[0]) * u, z = e.a[1] + (e.b[1] - e.a[1]) * u; for (const [v, hh] of [[1.4, 2.4], [6.8, 3.6], [12, 3]]) k.box(dark, '#ffffff', x + e.nx * .02, y + v, z + e.nz * .02, 1.4, hh, .24, e.ry); if (e.l > 14) { const c = i / n; k.pole(m, '#d9d4c8', e.a[0] + (e.b[0] - e.a[0]) * c + e.nx * .95, y + 5.7, e.a[1] + (e.b[1] - e.a[1]) * c + e.nz * .95, .55, top - y - 9.1); } } }
        k.finish(S, { shadow: false, name: 'Treasury' }); faces(S, b, stone('granitePale', '#c9c4b8', .8, 5, ashlar('white', 4, 6, 2, 10, 12), .01), 'Treasury'); const t = buf(); band(t, P, top, offset(P, -7), top + 3); faces(S, t, std('#7d8482', .7, .1, { side: T.DoubleSide }), 'Treasury', false); }),
      // The Eisenhower building, 1888: grey granite, tier on tier of columns, steep slate roofs and tall chimneys.
      spot(-301, -897, ({ ring, h }) => { const P = tidy(ring), y = foot(P), k = kit(), b = buf(), t = buf(), top = y + 24, m = pale(), dark = std('#1f2429', .25, .2); band(b, P, y - 3, P, top); band(t, offset(P, -.6), top, offset(P, -3.2), top + 7.5, 3); lid(t, offset(P, -3.2), top + 7.5);
        for (const e of sides(P)) { if (e.l < 2) continue; for (const v of [4.6, 9.6, 14.6, 19.4, 23.4]) k.box(m, '#b9b7b0', e.x + e.nx * .4, y + v, e.z + e.nz * .4, e.l + .8, v > 23 ? 1 : .5, v > 23 ? 1.5 : 1, e.ry); const n = Math.max(1, Math.round(e.l / 3.2)); for (let i = 0; i < n; i++) { const u = (i + .5) / n, c = i / n, x = e.a[0] + (e.b[0] - e.a[0]) * u, z = e.a[1] + (e.b[1] - e.a[1]) * u; for (const v of [1.2, 6, 11, 16]) { k.box(dark, '#ffffff', x + e.nx * .02, y + v, z + e.nz * .02, 1.25, 2.7, .24, e.ry); if (v > 5 && e.l > 5) k.pole(m, '#c3c1ba', e.a[0] + (e.b[0] - e.a[0]) * c + e.nx * .55, y + v - .9, e.a[1] + (e.b[1] - e.a[1]) * c + e.nz * .55, .26, 4.5); }
          if (i % 2 && e.l > 9) { k.box(m, '#b9b7b0', x - e.nx * 1.3, top + .8, z - e.nz * 1.3, 1.9, 3.4, 1.9, e.ry); k.box(dark, '#ffffff', x - e.nx * .3, top + 1.4, z - e.nz * .3, 1, 2, .2, e.ry); } if (i % 5 === 2 && e.l > 14) k.box(m, '#a9a69e', x - e.nx * 4.6, top + 5, z - e.nz * 4.6, 1.3, 6.5, 2.2, e.ry); } }
        k.finish(S, { shadow: false, name: 'Eisenhower building' }); faces(S, b, stone('graniteGrey', '#aeaca5', .85, 5, ashlar('white', 4, 6, 2, 10, 12), .01), 'Eisenhower building'); faces(S, t, std('#59616a', .75, .1, { map: TILE(), side: T.DoubleSide }), 'Eisenhower building'); }),
    ];
    return L;
  }
  D.marks = { monument, whiteHouse, girders, distantMonument, trim, outlines, SHAFT: { H, S0, S1, HS, half } };
})();
