// 616 | a flying carrier, 300 m long, and the air it flies in: damage to its engines, smoke, fire, falling pieces, cloud, and
// places to stand on it. Load after look.js, lib.js, sky.js, pile.js, smoke.js and cloudsea.js (the model alone needs only
// lib.js and pile.js). An event scene lists them in its NEED (engine.js). dev/carrier.html shows it.
//
//   const c = CARRIER.make(S, { engines: { forePort: .8 }, clouds: { height: 420 } });      const c = await CARRIER.makeA(S, { ... });   in slices
//   c.group.position.set(...)                     move, pitch and roll c.group as you like: everything follows
//   c.attach('forePort.rim', figure, { turn: 0 })
//
// The ship: bow along +x, deck at y = 0, starboard +z. Its engines are foreStarboard, forePort, aftStarboard, aftPort.
//
// Options (all have defaults)
//   engines   { name: d } or a list of four; d is the damage, 0 whole to 1 wrecked, or { damage, smoke, fire, debris, sparks, size }: what
//             comes out of an engine follows its damage unless given here. More damage slows the blades (they stop at .9), bends and snaps
//             them, burns the engine black, takes armour sectors and pieces of the lip off it, and dims its light
//   lost      [names] engines that are gone altogether, with their part of the hull
//   spots     [{ at: [x, z] or [x, y, z] on the ship, or an anchor's name, size, smoke, fire, debris, sparks, rise, tone }] anywhere else
//   smoke, fire, debris     a factor on all of it, 0 none     wind   [x, z] or [x, y, z], metres a second in the scene
//   spin      how fast whole engines turn, 1 as designed     sway   how far the ship rides up and down and rolls, 0 to 1
//   clouds    { height: metres from the deck down to the sea of cloud, depth, density, scale, banks, light, floor, haze } or false.  core/cloudsea.js;
//             haze: 0 to 1, thin cloud torn past the ship itself
//   scars     [[x, z, radius], ...] burns on the deck        fittings   ledges and control panels at the engines (true)
//   lights    how many point lights the fires share          seed       near   with the railings and small parts that only show close up
// What comes back: { group, body, set({ ...any option but scars, near, fittings and lights }), update(t), dispose(), anchor(name), anchors(),
//   attach(name, object, { offset: [x, y, z], turn }), detach(object), engines, stats }
//   set() with a new damage or seed makes those engines again (some hundredths of a second each); the rest is free at any time.
//   Everything that moves is a function of t alone (but for the blades' angle after a set(), which carries on from where it was).
//
// Anchors: an Object3D each, a child of the ship, +z the way someone there faces, y the floor under the feet. userData: { floor, hold, reach }:
//   what is stood on, what a hand can hold, and that point in the anchor's own frame, or null.
//   each engine:  .rim on the lip of the duct, looking in      .duct on the ledge inside it      .blades out over the blades, looking down
//                 .hub on the cap in the middle   .breach on the lip, looking out at the torn armour   .panel at the control panel   .arm between deck and engine
//   on deck:      bow, stern, portEdge, starboardEdge, runway, shield (behind a blast shield), towerFoot, towerTop, gallery (the walk under the deck's edge)
//
//   CARRIER.hull({ lost, seed, scars, near })   the ship as one Pile, for a scene that only wants to look at it (scenes/triskelion.js)
//   CARRIER.materials()                         what it is painted with
window.CARRIER = (() => {
  'use strict';
  const T = THREE, { std, rng, C, tex, cv } = K, { Pile, fbm, paint, blots, once, V, lerp, clamp, sm } = PILE, PI = Math.PI, TAU = PI * 2, RAD = PI / 180;

  // ------------------------------------------------------------------ surfaces
  // A carrier's plating, 48 m to a tile: plates of many sizes, each its own grey, with seams, rivets, hatches, streaks and grime.
  const plating = bump => (g, n) => {
    const R = rng(2014), e = n / 1024, px = Math.max(1, e); g.fillStyle = bump ? '#808080' : '#c4c7ca'; g.fillRect(0, 0, n, n);
    const cut = (x, y, w, h, d) => { if (d && (w > n / 10 || h > n / 10 || R() < .6) && Math.max(w, h) > n / 40) { const k = .28 + R() * .44; if (w > h) { cut(x, y, w * k, h, d - 1); cut(x + w * k, y, w * (1 - k), h, d - 1); } else { cut(x, y, w, h * k, d - 1); cut(x, y + h * k, w, h * (1 - k), d - 1); } return; }
      const v = R(), t = R(), q = R(); g.fillStyle = bump ? `rgb(${126 + v * 70 | 0},${126 + v * 70 | 0},${126 + v * 70 | 0})` : `rgb(${166 + v * 46 | 0},${170 + v * 46 | 0},${175 + v * 45 | 0})`; g.fillRect(x, y, w, h); g.strokeStyle = bump ? '#262626' : 'rgba(44,48,53,.7)'; g.lineWidth = px; g.strokeRect(x, y, w, h); if (!bump) { g.fillStyle = 'rgba(236,240,243,.35)'; g.fillRect(x + px, y + px, w - 2 * px, px); }
      if (t < .1) { g.fillStyle = bump ? '#3c3c3c' : 'rgba(38,42,47,.7)'; const m = 3 + (q * 4 | 0); for (let i = 0; i < m; i++) g.fillRect(x + w * .2, y + h * (.2 + .6 * i / m), w * .6, h * .3 / m); } else if (t < .22) { g.strokeRect(x + w * .3, y + h * .3, w * .4, h * .4); } else if (t < .5) { g.fillStyle = bump ? '#606060' : 'rgba(50,54,60,.45)'; for (let i = 3 * e; i < w; i += 5 * e) { g.fillRect(x + i, y + 2.5 * e, e, e); g.fillRect(x + i, y + h - 3 * e, e, e); } } };
    cut(0, 0, n, n, 14); if (bump) return; blots(g, R, 130, n, ['40,40,40', '92,82,70', '232,236,240', '46,52,60'], .3, 14 * e, 150 * e);
    for (let i = 0; i < 420; i++) { const x = R() * n, y = R() * n, l = (10 + R() * 70) * e, k = g.createLinearGradient(0, y, 0, y + l), c = R() < .75 ? '34,34,35' : '104,78,56'; k.addColorStop(0, `rgba(${c},${R() * .34})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x, y, (1 + R() * 4) * e, l); }
  };
  // The flight deck from above, bow to the right: 320 m by 200, painted once for the whole plan.
  const deck = (g, w, h) => {
    const R = rng(75), k = w / 320, X = x => (x + 160) * k, Z = z => (z + 100) * k; g.fillStyle = '#6d7276'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) { const a = 1.5 + R() * 8, b = 1.2 + R() * 5, x = R() * w, y = R() * h, v = 82 + R() * 54 | 0; g.fillStyle = `rgba(${v},${v + 3},${v + 6},.42)`; g.fillRect(x, y, a * k, b * k); g.strokeStyle = 'rgba(34,37,40,.42)'; g.lineWidth = 1; g.strokeRect(x, y, a * k, b * k); }
    const lane = (x0, z0, x1, z1, wide, c = '#3d4145') => { const a = Math.atan2(z1 - z0, x1 - x0), l = Math.hypot(x1 - x0, z1 - z0); g.save(); g.translate(X(x0), Z(z0)); g.rotate(a); g.fillStyle = c; g.fillRect(0, -wide / 2 * k, l * k, wide * k); for (let i = 0; i < l; i += 3) for (let j = 0; j < wide; j += 3) { g.fillStyle = `rgba(${R() < .5 ? '18,19,21' : '112,117,122'},${R() * .16})`; g.fillRect(i * k, (j - wide / 2) * k, 3 * k, 3 * k); }
      g.fillStyle = 'rgba(196,199,196,.72)'; for (const s of [-1, 1]) g.fillRect(0, (s * wide * .44 - .16) * k, l * k, .32 * k); for (let i = 3; i < l - 6; i += 7) g.fillRect(i * k, -.16 * k, 3.4 * k, .32 * k); for (let i = -5; i <= 5; i++) g.fillRect((l - 6) * k, (i * wide / 13 - .25) * k, 4 * k, .5 * k); g.fillStyle = 'rgba(12,12,13,1)'; g.fillRect(l * .55 * k, -wide * .2 * k, l * .4 * k, .35 * k); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(10,10,11,${.08 + R() * .22})`; g.fillRect(R() * l * .7 * k, (R() + R() - 1) * wide * .34 * k, (8 + R() * 40) * k, (.2 + R() * .3) * k); } g.restore(); };
    lane(-148, -8, 148, 0, 20); lane(-146, 14, 70, -12, 17); lane(-60, 20, 60, 22, 9, '#53585d');
    for (const [x, z] of [[-120, 14], [-84, -18], [-20, -20], [28, -18], [96, 9]]) { g.fillStyle = '#2b2e31'; g.fillRect(X(x) - 6 * k, Z(z) - 5 * k, 12 * k, 10 * k); g.fillStyle = '#4b5055'; g.fillRect(X(x) - 5.5 * k, Z(z) - 4.5 * k, 11 * k, 9 * k); g.strokeStyle = 'rgba(178,146,58,.75)'; g.lineWidth = .28 * k; g.setLineDash([1.2 * k, .8 * k]); g.strokeRect(X(x) - 6.6 * k, Z(z) - 5.6 * k, 13.2 * k, 11.2 * k); g.setLineDash([]); }
    g.fillStyle = 'rgba(18,19,20,.4)'; for (let x = 0; x < 320; x += 4) for (let z = 40; z < 160; z += 4) g.fillRect(x * k, z * k, 2, 2);
    blots(g, R, 260, w, ['16,16,17', '176,180,184', '52,46,40', '16,16,17'], .3, 12, 130);
  };
  // The light in a lift engine: white round the hub, blue to the rim, streaked where the air is turned.
  const fan = (g, n) => { const R = rng(9), r = n / 2, k = g.createRadialGradient(r, r, r * .1, r, r, r); k.addColorStop(0, '#f4fbff'); k.addColorStop(.45, '#b4dcf4'); k.addColorStop(.8, '#5b9ccb'); k.addColorStop(1, '#1c3f5e'); g.fillStyle = k; g.fillRect(0, 0, n, n); g.translate(r, r); for (let i = 0; i < 160; i++) { g.save(); g.rotate(R() * TAU); g.fillStyle = `rgba(${R() < .5 ? '10,28,48' : '240,250,255'},${R() * .2})`; g.beginPath(); g.moveTo(r * .2, 0); g.lineTo(r, -r * .03 * R()); g.lineTo(r, r * .03); g.fill(); g.restore(); } };
  // The three ships' numbers, one under the other.
  const mark = (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 ${h * .3}px "Arial Narrow", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 3; i++) g.fillText('IN-0' + (i + 1), w / 2, h * (i + .52) / 3, w * .96); };
  const materials = () => {
    const p = once('plate', () => paint(2048, 2048, 48, plating(0))), pb = once('plateB', () => paint(1024, 1024, 48, plating(1), false)), d = once('deck', () => { const t = K.shared(tex(cv(2560, 1600, deck))); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; }), f = once('fan', () => { const t = K.shared(tex(cv(512, 512, fan))); return t; }), num = once('mark', () => K.shared(tex(cv(1024, 768, mark))));
    const m = (col, r, k, o) => std(col, r, k, { vertexColors: true, ...o }), light = (col, i, o) => { const q = std('#000000', 1, 0, { emissive: C(col), emissiveIntensity: i, ...o }); q.userData.light = true; return q; };
    return { dark: m('#24282c', .5, .2), glass: m('#1a2329', .16, .3, { envMapIntensity: 1.2 }), steel: m('#7c8186', .5, .6), white: m('#f0f0ec', .6),
      plate: m('#8d9399', .62, .28, { map: p, bumpMap: pb, bumpScale: .1 }), under: m('#858b92', .62, .15, { map: p, bumpMap: pb, bumpScale: .14 }), deck: m('#c3c6c8', .78, .1, { map: d }), blade: m('#59616a', .4, .5), mark: m('#d4d8da', .7, 0, { map: num, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), craft: m('#31363c', .45, .5), fan: light('#ffffff', 2, { emissiveMap: f }), jet: light('#ffffff', 5, { emissiveMap: f }), lamp: light('#ffd9a0', 3), blaze: light('#ff7a24', 5)  };
  };

  // ------------------------------------------------------------------ the model
  const PODS = [[62, 1], [62, -1], [-66, 1], [-66, -1]], REACH = 64;   // [along, side], and how far out each engine is
  // Shapes the carrier is made of: a block with tapered sides, the slope between two outlines, a gun turret.
  const shapes = P => {
    const block = (m, x, y, z, w, h, d, kx = 1, kz = kx, tint = 1, sx = 0) => { const r = (a, b, o) => [[x + o - a, z + b], [x + o + a, z + b], [x + o + a, z - b], [x + o - a, z - b]], lo = r(w / 2, d / 2, 0), hi = r(w / 2 * kx, d / 2 * kz, sx), f = y + h; for (let i = 0; i < 4; i++) { const a = lo[i], b = lo[(i + 1) % 4], c = hi[(i + 1) % 4], e = hi[i]; P.quad(m, [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], f, c[1]], [e[0], f, e[1]]], tint); } P.quad(m, hi.map(p => [p[0], f, p[1]]), tint); };
    const ringArea = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), about = (r, k) => { const c = r.reduce((t, p) => [t[0] + p[0] / r.length, t[1] + p[1] / r.length], [0, 0]); return r.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); };
    const slope = (m, lo, y0, hi, y1, tint = 1) => { if (ringArea(lo) < 0) { lo = [...lo].reverse(); hi = [...hi].reverse(); } lo.forEach((p, i) => { const k = (i + 1) % lo.length; P.quad(m, [[lo[k][0], y0, lo[k][1]], [p[0], y0, p[1]], [hi[i][0], y1, hi[i][1]], [hi[k][0], y1, hi[k][1]]], tint); }); };
    // two barrels each: on the deck's shoulders and under the hull
    const gun = (x, y, z, ry, s = 1, up = 1) => P.at(x, y, z, ry, () => { P.arc('steel', 0, 3 * s, 0, TAU, up > 0 ? 0 : -.9, up > 0 ? .9 : 0, { step: .42, ends: false, under: true, tint: .7 }); if (up > 0) { block('plate', 0, .9, 0, 5.2 * s, 2 * s, 4.4 * s, .66, .74, .85, -.4 * s); block('steel', -1.2 * s, .9 + 2 * s, 0, 1.4 * s, .5 * s, 1.4 * s, .8, .8, .8); } else block('plate', 0, -.9 - 2.2 * s, 0, 3.4 * s, 2.2 * s, 3.2 * s, 1.45, 1.35, .8, .3 * s); for (const q of [-1, 1]) { const b = up > 0 ? .9 + 1.1 * s : -.9 - 1.1 * s; P.rod('craft', [1.4 * s, b, q * .9 * s], [5 * s, b + up * .4 * s, q * .9 * s], .42 * s, 1, 7); P.rod('craft', [5 * s, b + up * .4 * s, q * .9 * s], [11 * s, b + up * 1.1 * s, q * .9 * s], .2 * s, 1, 6); } });
    return { block, slope, about, gun };
  };

  // What damage d (0 to 1) has done to an engine; the same seed always breaks the same things, and more damage only adds to them.
  // Armour: ten sectors, two to an edge of the wedge (edge * 2 + half). Lip: 24 pieces by bearing. The places people stand are spared.
  const SPARED = side => side > 0 ? [0, 11, 12, 13, 14] : [0, 11, 21, 22, 23];
  function wear(d, seed, side) {
    const H = rng(seed), first = 5, rest = [0, 1, 2, 3, 4, 6, 7, 8, 9].map(k => [H(), k]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
    return { d, sectors: new Set([first, ...rest].slice(0, Math.round(sm(.12, 1, d) * 7))), lip: new Set(Array.from({ length: 24 }, (_, k) => [H(), k]).filter(([h, k]) => h < (d - .2) * .7 && !SPARED(side).includes(k)).map(q => q[1])),
      blades: Array.from({ length: 22 }, () => { const h = H(), b = H(), e = H(), t = H(); return { end: h < (d - .22) * .95 ? lerp(4.6, 13.5, e) : 17.9, bend: b < d * .85 ? (.5 + t * 2.1) * sm(0, .6, d) : 0 }; }), struts: new Set(d > .75 ? [2] : []), H };
  }
  // The four engines: a wedge of the hull with a sharp rim, armour laid on it in sectors, and a turbine in a duct through it.
  // damage: 0 to 1; rotor: a pile for what turns, built about its own axis; fittings: a ledge in the duct with a ladder and a rail, and a control panel.
  function engine(P, R, i, { lost = false, near = true, damage = 0, seed = 1, rotor = null, fittings = false } = {}) {
    const [along, side] = PODS[i], { block, slope, about, gun } = shapes(P), hurt = !lost && damage > 0 ? wear(damage, seed * 41 + i, side) : null, was = P.shade;
    if (hurt) { P.fine = 2.6; P.shade = q => { const x = q.x - along, z = q.z - side * REACH, r = Math.hypot(x, z), n = fbm(q.x * .15 + 40, q.z * .15 + 40, q.y * .2 + seed, 3), k = damage * 1.5 * (1.12 - r / 36) + (n - .5) * 1.5 * Math.min(1, damage * 3); return (was ? was(q) : 1) * (1 - .9 * sm(.06, .82, k)); }; if (rotor) rotor.shade = q => P.shade(V(q.x + along, q.y, q.z + side * REACH)); }
    const f = z => side * z; if (lost) { P.slab('under', [[along - 30, f(24)], [along + 28, f(22)], [along + 13, f(37)], [along + 4, f(33)], [along - 8, f(41)], [along - 21, f(35)]], -9, -.6, { tint: .5 }); for (let q = 0; q < 26; q++) P.rod('steel', [along - 24 + q * 1.8, -1.5 - R() * 6, f(31)], [along - 26 + q * 1.8 + R() * 5, -3 - R() * 7, f(36 + R() * 9)], .12 + R() * .22, .45, 4); return; }
    const c = r => Array.from({ length: 36 }, (_, q) => [along + Math.cos(q / 36 * TAU) * r, f(REACH) + Math.sin(q / 36 * TAU) * r]), hex = [[-36, -25], [-35, 4], [-19, 33], [19, 33], [35, 4], [36, -25]], o = k => hex.map(([a, b]) => [along + a * k, f(REACH + b * k)]);
    // the outline of an armour sector: half q of edge e
    const sector = (e, q) => { const h = hex[e], g = hex[(e + 1) % 6], at = (u, k) => [along + lerp(h[0], g[0], u) * k, f(REACH + lerp(h[1], g[1], u) * k)], a0 = Math.atan2(h[1], h[0]), a1 = Math.atan2(g[1], g[0]), d = a1 - a0 - (a1 - a0 > PI ? TAU : a1 - a0 < -PI ? -TAU : 0), s = Math.sign(d) * .035, b0 = a0 + d * q / 2 + s, b1 = a0 + d * (q + 1) / 2 - s;
      return { inn: Array.from({ length: 5 }, (_, z) => { const a = lerp(b0, b1, z / 4); return [along + Math.cos(a) * 24, f(REACH + Math.sin(a) * 24)]; }), A: at(q / 2 + .02, .87), B: at((q + 1) / 2 - .02, .87) }; };
    const torn = hurt ? [...hurt.sectors].map(k => { const { A, B, inn } = sector(k >> 1, k & 1); return about([A, B, ...inn.reverse()], .95); }) : [];
    // the arm: a deep beam, narrower above and below than in the middle, with ducts and a spar along it
    const arm = [[along - 35, f(22)], [along + 35, f(18)], [along + 29, f(44)], [along - 29, f(44)]]; slope('plate', arm, -3.4, about(arm, .9), -.3); slope('under', about(arm, .82), -9.8, arm, -3.4); P.slab('plate', about(arm, .9), -.6, -.3, { under: false, tint: .9 }); P.slab('under', about(arm, .82), -9.8, -9.6, { tint: .8 });
    for (const q of [-19, -11, 0, 12, 20]) { block('plate', along + q, -.3, f(34), 4 + R() * 3, .5 + R() * .7, 13, .85, .97, .75 + R() * .3); P.rod('steel', [along + q + 3.8, .1, f(25)], [along + q + 3.8, .1, f(41)], .35, .65, 6); P.rod('steel', [along + q, -10, f(24)], [along + q, -10, f(42)], .6, .6, 6); }
    // the wedge: top, slope to the rim, a slot full of machinery round the rim, slope to the underside
    P.slab('plate', o(.9), .6, .9, { holes: [c(18.5), ...torn], under: false, tint: .8 }); slope('plate', o(1), -1.7, o(.9), .6, .95); slope('plate', o(.965), -2, o(1), -1.7, .7); slope('dark', o(.965), -3.9, o(.965), -2, 1); slope('under', o(.99), -4.2, o(.965), -3.9); slope('under', o(.77), -9.4, o(.99), -4.2); P.slab('under', o(.77), -9.6, -9.4, { holes: [c(18.5)], tint: .9 });
    hex.forEach((h, e) => { const g = hex[(e + 1) % 6], l = Math.hypot(g[0] - h[0], g[1] - h[1]), ry = -Math.atan2(f(g[1] - h[1]), g[0] - h[0]), at = (u, k) => [along + lerp(h[0], g[0], u) * k, f(REACH + lerp(h[1], g[1], u) * k)];
      const gap = near ? 1.7 : 2.6; for (let q = 0; q < l / gap; q++) { const [x, z] = at((q + .5) / (l / gap), .975); P.at(x, 0, z, ry, () => { if (q % 5 === 2 && R() < .6) P.box('lamp', 0, -2.9, 0, .6, .22, .9); else P.box(R() < .5 ? 'steel' : 'craft', 0, -3.8 + R() * .5, 0, .6 + R() * 1.1, .7 + R(), .6 + R() * .7, .7 + R() * .5); }); }
      // plates on the slopes, above and below
      for (let q = 0, n = Math.max(3, Math.round(l / 8)); q < n; q++) for (const [k0, y0, k1, y1, m] of [[.99, -1.5, .915, .28, 'plate'], [.79, -9, .97, -4.6, 'under']]) { if (R() < .2) continue; const u = (q + .05) / n, v = (q + .95) / n, up = k0 > k1, L = [at(u, k0), at(v, k0), at(v, k1), at(u, k1)].map((p, z) => [p[0], (z < 2 ? y0 : y1) + (up ? .35 : -.4), p[1]]); const w = side > 0 ? [L[1], L[0], L[3], L[2]] : L; P.quad(m, w, .75 + R() * .4); }
      if (e === 5) return;
      for (let q = 0; q < 2; q++) { const { inn, A, B } = sector(e, q), y = 1.2 + R() * .7, tint = .8 + R() * .3, whole = !hurt?.sectors.has(e * 2 + q); if (whole) P.slab('plate', [A, B, ...[...inn].reverse()], .8, y, { under: false, tint }); const mx = (A[0] + B[0] + inn[2][0]) / 3, mz = (A[1] + B[1] + inn[2][1]) / 3; for (let z = 0; z < 5; z++) P.at(mx + (R() - .5) * 7, y, mz + (R() - .5) * 4, ry, () => (whole ? block : () => {})(R() < .6 ? 'plate' : 'steel', 0, 0, 0, .7 + R() * 2.6, .25 + R() * .7, .6 + R() * 1.4, .85, .85, .55 + R() * .4)); } });
    // where a sector is gone: a bay with ribs, pipes and embers in it, and what is left of the plate bent up round its edge
    for (const [n, r] of torn.entries()) {
      const { H } = hurt, [mx, mz] = r.reduce((t, p) => [t[0] + p[0] / r.length, t[1] + p[1] / r.length], [0, 0]), low = about(r, .94), both = (m, a, b, c, d, t) => { P.quad(m, [a, b, c, d], t); P.quad(m, [d, c, b, a], t); };
      P.slab('dark', low, -3, -2.7, { under: false, tint: .7 }); r.forEach((p, k) => { const j = (k + 1) % r.length, g = r[j]; both('under', [p[0], .9, p[1]], [g[0], .9, g[1]], [low[j][0], -2.8, low[j][1]], [low[k][0], -2.8, low[k][1]], .42); });
      const [a, b] = r, tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz), ry = -Math.atan2(tz, tx); P.at(mx, 0, mz, ry, () => {
        for (let k = -2; k <= 2; k++) block('steel', k * l * .17, -2.7, 0, .28, 2.2 + H() * .7, 4 + H() * 1.4, 1, 1, .62); for (const [z, m, w] of [[-1.5, 'craft', .34], [-.4, 'steel', .2], [.5, 'plate', .42], [1.5, 'steel', .16]]) { const q = l * (.3 + H() * .1), sag = H() * .9; P.rod(m, [-q, -1.5, z], [q * (H() - .35), -1.6 - sag * .4, z], w, .8, 6); if (H() < .6) P.rod(m, [q, -1.4, z], [q * .5, -1.5 - sag, z + H() - .5], w, .8, 6); }
        for (let k = 0; k < 5; k++) block(H() < .5 ? 'craft' : 'steel', (H() - .5) * l * .7, -2.7, (H() - .5) * 3.6, .6 + H() * 1.5, .5 + H() * .9, .5 + H(), .9, .9, .6 + H() * .5); if (damage > .3) for (let k = 0; k < 6 * damage; k++) P.box('blaze', (H() - .5) * l * .66, -2.68, (H() - .5) * 3.4, .1 + H() * .7, .05, .08 + H() * .3); });
      r.forEach((p, k) => { const g = r[(k + 1) % r.length], w = Math.hypot(g[0] - p[0], g[1] - p[1]), m = Math.max(1, Math.round(w / 1.5)); for (let q = 0; q < m; q++) { if (H() < .35) continue; const e = [lerp(p[0], g[0], q / m), lerp(p[1], g[1], q / m)], u = [lerp(p[0], g[0], (q + 1) / m), lerp(p[1], g[1], (q + 1) / m)], v = H(), c2 = [lerp(e[0], u[0], v), lerp(e[1], u[1], v)], d = Math.hypot(c2[0] - mx, c2[1] - mz), h = .25 + H() * H() * 1.7, o2 = H() * 1.1 - .7, tip = y => [c2[0] + (c2[0] - mx) / d * o2, .9 + y, c2[1] + (c2[1] - mz) / d * o2], a2 = [e[0], .88, e[1]], b2 = [u[0], .88, u[1]], t = tip(h); both('plate', a2, b2, t, [lerp(a2[0], t[0], .8), lerp(.88, t[1], .7), lerp(a2[2], t[2], .8)], .62); } });
    }
    P.at(along, 0, f(REACH), 0, () => {
      // the duct and its lip, in rings; the light at the bottom of it
      if (!hurt?.lip.size) { P.arc('plate', 19.4, 22.4, 0, TAU, .8, 1.7, { ends: false, step: TAU / 48 }); P.arc('steel', 18.3, 19.4, 0, TAU, -10.4, 2.3, { ends: false, step: TAU / 48, tint: .75 }); }
      else { P.arc('steel', 18.3, 19.4, 0, TAU, -10.4, .7, { ends: false, step: TAU / 48, tint: .75 }); for (let q = 0; q < 24; q++) { const a = q * TAU / 24, b = a + TAU / 24, { H } = hurt; if (!hurt.lip.has(q)) { P.arc('plate', 19.4, 22.4, a, b, .8, 1.7, { step: TAU / 48 }); P.arc('steel', 18.3, 19.4, a, b, .7, 2.3, { step: TAU / 48, tint: .75 }); continue; } for (let k = 0; k < 4; k++) { const t = lerp(a, b, H()), r = 19 + H() * 2.6, e = t + (H() - .5) * .1; P.rod('steel', [Math.sin(t) * r, .6, Math.cos(t) * r], [Math.sin(e) * (r - H() * 1.6), 1 + H() * 1.6, Math.cos(e) * (r - H() * 1.6)], .06 + H() * .12, .5, 4); } } } P.arc('dark', 22.4, 23.4, 0, TAU, .8, 1, { ends: false, step: TAU / 48 }); P.arc('under', 18.4, 23.4, 0, TAU, -11, -9.5, { ends: false, step: TAU / 48, under: true, tint: .85 }); P.arc('steel', 18.4, 20.4, 0, TAU, -12.3, -11, { ends: false, step: TAU / 48, under: true, tint: .6 });
      for (let q = 0; q < 24; q++) P.at(0, 0, 0, q * TAU / 24, () => { if (!hurt?.lip.has(q) && !hurt?.lip.has((q + 23) % 24)) P.box('steel', 0, 1.7, 20.9, .5, .35, 2.4, .7); P.box('craft', 0, -11.6, 21.8, 1.4, .8, 2.2); });
      const N = 48, disc = (O, mt, y, up) => { for (let q = 0; q < N; q++) { const a = q / N * TAU, b = (q + 1) / N * TAU, A1 = [Math.cos(a) * 18.4, y, Math.sin(a) * 18.4], B1 = [Math.cos(b) * 18.4, y, Math.sin(b) * 18.4], uv = p => [.5 + p[0] / 36.8, .5 + p[2] / 36.8], L = up ? [[0, y, 0], B1, A1] : [[0, y, 0], A1, B1]; O.tri(mt, L, L.map(uv)); } }; disc(rotor || P, 'fan', -5.3, true); disc(P, 'jet', -9, false);
      // blades: each a twisted leaf, steep at the hub and flat at the tip, both faces drawn. Fixed vanes and a ring hold the hub
      for (let q = 0; q < 22; q++) { const a = q / 22 * TAU, { end, bend } = hurt ? hurt.blades[q] : { end: 17.9, bend: 0 }, O = rotor || P, pt = (r, s) => { const w = lerp(.6, 1.25, r / 18), pitch = lerp(.9, .35, r / 18), b = a + s * w * Math.cos(pitch) / r + r * .012 + (bend ? bend * .03 * sm(6, 18, r) : 0); return [Math.cos(b) * r, -3.2 + s * w * Math.sin(pitch) * side - (bend ? bend * sm(5, 18, r) ** 2 : 0), Math.sin(b) * r]; };
        for (const [r0, r1] of [[3.4, 8], [8, 13], [13, 17.9]]) { if (r0 >= end) break; const cut = r1 > end, A = pt(r0, -1), B = pt(cut ? end : r1, -1), D = pt(cut ? Math.max(r0 + .2, end - 1.7) : r1, 1), E = pt(r0, 1); O.quad('blade', [E, D, B, A], 1); O.quad('blade', [A, B, D, E], .7); } }
      P.arc('steel', 0, 3.6, 0, TAU, -5.4, -1.4, { ends: false, step: TAU / 20, tint: .7 }); P.arc('plate', 0, 2.5, 0, TAU, -1.4, -.5, { ends: false, step: TAU / 20 }); P.arc('dark', 0, 1.2, 0, TAU, -.5, 0, { ends: false, step: TAU / 12 }); for (let q = 0; q < 5; q++) P.at(0, 0, 0, q * TAU / 5 + .3, () => { if (hurt?.struts.has(q)) block('steel', .2, -.95, 5.6, .7, 1.2, 6.2, .5, 1, .5); else block('steel', 0, -.9, 10.6, .7, 1.2, 16, .5, 1, .8); block('steel', 0, -10.8, 10.4, .7, 1.2, 16, .7, 1, .5); }); P.arc('steel', 10.4, 10.9, 0, TAU, -1, -.2, { ends: false, step: TAU / 40, under: true, tint: .8 }); P.arc('steel', 0, 4, 0, TAU, -11.4, -9.1, { ends: false, step: TAU / 20, under: true, tint: .5 });
      // embers on what is left at the bottom of the duct
      if (damage > .4) for (let k = 0, { H } = hurt; k < 26 * damage; k++) { const a = H() * TAU, r = 5 + H() * 12; P.at(Math.sin(a) * r, -5.2, Math.cos(a) * r, H() * TAU, () => P.box('blaze', 0, 0, 0, .15 + H() * 1.6, .06, .08 + H() * .3)); }
      if (fittings) fit(P, block, along, side);
    });
    gun(along + (along > 0 ? 27 : -27), .8, f(REACH - 16), along > 0 ? -side * .6 : PI + side * .6, .75);
    P.shade = was; P.fine = 0;
  }
  // The kit's own small additions, in the frame of an engine's axis: somewhere to stand in the duct and something to work at.
  const LEDGE = side => (side > 0 ? 197 : 341) * RAD, DESK = along => along > 0 ? -1 : 1;
  function fit(P, block, along, side) {
    P.at(0, 0, 0, LEDGE(side), () => {
      const w = .235; P.arc('steel', 16.9, 18.35, -w, w, -1.9, -1.7, { under: true, step: w / 4, tint: .8 }); P.arc('craft', 15.1, 16.9, -.075, .075, -2.05, -1.9, { under: true, step: .075, tint: 1.1 });   // the ledge, and a plate out over the blades
      for (const a of [-w, -.075, .075, w]) P.at(0, 0, 0, a, () => { P.rod('steel', [0, -1.75, 17], [0, -.65, 17], .05, .9, 5); P.rod('steel', [0, -1.9, 17.2], [0, -3, 18.3], .07, .7, 4); });
      for (const y of [-.65, -1.15]) { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = s * lerp(.075, w, k / 3), b = s * lerp(.075, w, (k + 1) / 3); P.rod('steel', [Math.sin(a) * 17, y, Math.cos(a) * 17], [Math.sin(b) * 17, y, Math.cos(b) * 17], .045, .95, 5); } for (const s of [-1, 1]) P.rod('steel', [s * 1.27, y, 16.95], [s * 1.13, y, 15.15], .045, .95, 5); P.rod('steel', [-1.13, y, 15.15], [1.13, y, 15.15], .045, .95, 5); }
      for (const s of [-1, 1]) P.rod('steel', [s * 1.13, -1.95, 15.15], [s * 1.13, -.65, 15.15], .05, .9, 5);
      P.at(0, 0, 0, w * .82, () => { for (const s of [-.24, .24]) P.rod('steel', [s, -1.7, 18.2], [s, 2.9, 18.2], .04, .95, 5); for (let y = -1.3; y < 2.8; y += .32) P.rod('steel', [-.24, y, 18.2], [.24, y, 18.2], .028, .95, 4); });
    });
    // the desk: a sloping board of switches with two lit screens, and a locker beside it
    P.at(DESK(along) * 14, .9, -side * 19.9, side > 0 ? 0 : PI, () => { block('craft', 0, 0, .1, 1.7, .95, .6, .94, .85, 1.1); P.at(0, 1.02, -.02, 0, () => { P.box('steel', 0, -.06, 0, 1.75, .12, .7, .9); for (const x of [-.45, .45]) P.box('lamp', x, .06, .12, .6, .015, .24); for (let k = 0; k < 7; k++) P.box(k % 3 ? 'white' : 'lamp', -.6 + k * .2, .06, -.18, .09, .03, .09); }, -.42); block('steel', 1.5, 0, .1, .8, 1.7, .55, 1, 1, .85); P.box('lamp', 1.5, 1.45, -.18, .3, .06, .02); });
  }

  function hull({ lost = [], seed = 1, scars = [], near = true, engines = true } = {}) {
    const P = new Pile(), R = rng(seed * 97), deckUV = p => [(p[0] + 160) / 320, 1 - (p[1] + 100) / 200];
    P.shade = scars.length ? q => { let t = 1; for (const [x, z, r] of scars) t = Math.min(t, .16 + .84 * sm(r * .35, r, Math.hypot(q.x - x, q.z - z) + (fbm(q.x * .12, q.z * .12, x) - .5) * r)); return t; } : null;
    const { block, gun } = shapes(P);
    // the deck in small cells, so that burns can lie on it; the hull under it in stations from stern to bow
    const wide = [[-150, -20, 25], [-112, -24, 28], [-70, -31, 36], [-30, -33, 39], [20, -31, 37], [58, -27, 31], [92, -17, 18], [150, -13, 13]], edge = x => { let i = 0; while (i < wide.length - 2 && x > wide[i + 1][0]) i++; const a = wide[i], b = wide[i + 1], u = (x - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; };
    const n = 75, m = 16; for (let i = 0; i < n; i++) { const x0 = -150 + i * 4, x1 = x0 + 4, e = edge(x0), f = edge(x1); for (let j = 0; j < m; j++) { const c = [[x0, lerp(e[0], e[1], (j + 1) / m)], [x1, lerp(f[0], f[1], (j + 1) / m)], [x1, lerp(f[0], f[1], j / m)], [x0, lerp(e[0], e[1], j / m)]]; P.quad('deck', c.map(p => [p[0], 0, p[1]]), 1, c.map(deckUV)); } }
    const keel = x => -30 * Math.pow(clamp((168 - x) / 130, 0, 1), .6) * (x < -110 ? lerp(.62, 1, (x + 150) / 40) : 1), sec = x => { const [a, b] = edge(x), k = keel(x), c = (a + b) / 2, h = (b - a) / 2; return [[c + h, 0], [c + h + 1.6, -2.4], [c + h, -7], [c + h * .72, k * .55 - 4], [c + h * .4, k - 2], [c - h * .4, k - 2], [c - h * .72, k * .55 - 4], [c - h, -7], [c - h - 1.6, -2.4], [c - h, 0]]; };
    const X = [-150, -132, -112, -90, -70, -50, -30, -5, 20, 40, 58, 75, 92, 110, 130, 150]; for (let i = 0; i + 1 < X.length; i++) { const a = sec(X[i]), b = sec(X[i + 1]); for (let j = 0; j + 1 < a.length; j++) P.quad(j === 0 || j === 8 || j === 1 || j === 7 ? 'plate' : 'under', [[X[i], a[j + 1][1], a[j + 1][0]], [X[i + 1], b[j + 1][1], b[j + 1][0]], [X[i + 1], b[j][1], b[j][0]], [X[i], a[j][1], a[j][0]]], 1, [[X[i], a[j + 1][1] + a[j + 1][0]], [X[i + 1], b[j + 1][1] + b[j + 1][0]], [X[i + 1], b[j][1] + b[j][0]], [X[i], a[j][1] + a[j][0]]]); }
    for (const [x, s] of [[-150, -1], [150, 1]]) { const q = sec(x), c = q.reduce((t, p) => [t[0] + p[0] / q.length, t[1] + p[1] / q.length], [0, 0]); q.forEach((p, i) => { const e = q[(i + 1) % q.length], L = [[x, c[1], c[0]], [x, p[1], p[0]], [x, e[1], e[0]]]; P.tri('under', s > 0 ? L : [L[0], L[2], L[1]], L.map(v => [v[2], v[1]]), .7); }); }
    // the bow's two prongs and the bay between them; the hangar mouth astern
    P.box('dark', 150.4, -8, 0, 1.4, 6.5, 14); P.box('dark', -150.4, -13, 2, 1.4, 10, 32); for (let i = 0; i < 9; i++) P.box('under', -151, -13.2, -14 + i * 4, .9, 10.4, .5); for (const y of [-13.6, -8.4, -3.2]) P.box('under', -151.2, y, 2, 1.2, .6, 33); for (let i = 0; i < 7; i++) P.box('lamp', -151.2, -4, -11 + i * 4.4, .3, .3, 1.2);
    const on = (x, j, v) => { const s = sec(x); return [x, lerp(s[j][1], s[j + 1][1], v), lerp(s[j][0], s[j + 1][0], v)]; };
    const shell = (m, x0, x1, j, v0, v1, t, tint = 1) => { const Q = [on(x0, j, v1), on(x1, j, v1), on(x1, j, v0), on(x0, j, v0)], n = V(...Q[1]).sub(V(...Q[0])).cross(V(...Q[3]).sub(V(...Q[0]))).normalize(), F = Q.map(q => [q[0] + n.x * t, q[1] + n.y * t, q[2] + n.z * t]); P.quad(m, F, tint); Q.forEach((q, i) => { const k = (i + 1) % 4; P.quad(m, [q, Q[k], F[k], F[i]], tint * .8); }); return { F, n }; };
    // the hull's armour: plates of many lengths laid over it in rows, with the seams between them left open
    for (let j = 1; j < 8; j++) for (let x = -148; x < 144;) { const w = Math.min(148 - x, 5 + R() * R() * 22), rows = j === 4 || j === 3 || j === 5 ? 2 + (R() * 2 | 0) : 1 + (R() * 2 | 0); for (let r = 0; r < rows; r++) if (R() < .86 && !(x + w > 92 && x < 126 && (j === 2 || j === 6))) shell(j === 1 || j === 7 ? 'plate' : 'under', x + .25, x + w - .25, j, r / rows + .02, (r + 1) / rows - .02, .2 + R() * (j === 1 || j === 7 ? .5 : .9), .74 + R() * .4); x += w; }
    // the bow's two prongs: tapering, plated, with a trench of machinery and a long aerial each
    for (const s of [-1, 1]) { const z = s * 9.6; block('under', 156, -6.4, z, 13, 3.2, 4, 1.12, 1.5, .9, .6); block('plate', 156.7, -3.2, z, 14.6, 3, 6, .93, .72, 1, -.4); for (let i = 0; i < 5; i++) { block('plate', 151.5 + i * 2.6, -.2, z, 2.3, .25 + R() * .4, 3.4, .9, .9, .75 + R() * .35); for (const q of [-1, 1]) block(R() < .5 ? 'steel' : 'craft', 151.5 + i * 2.6, -3.5, z + q * 3, 1 + R(), .6 + R() * .5, .5, .9, .9, .8); } block('steel', 164.6, -4.2, z, 2.6, 2.6, 2.8, .7, .7, .7, -.3); P.rod('steel', [165, -3, z], [171, -2.8, z], .5, .7, 8); P.rod('steel', [171, -2.8, z], [180, -2.4, z], .16, .7, 6); }
    // the ship's number on both bows
    for (const j of [2, 6]) { const { F, n } = shell('under', 94, 124, j, .04, .96, .7, 1.05), at = (u, v) => { const a = F[0].map((c, i) => lerp(lerp(F[3][i], F[2][i], u), lerp(c, F[1][i], u), v)); return [a[0] + n.x * .12, a[1] + n.y * .12, a[2] + n.z * .12]; }, b = (seed - 1) / 3, t = b + 1 / 3; P.quad('mark', [at(.3, .85), at(.78, .85), at(.78, .15), at(.3, .15)], 1, j === 2 ? [[0, 1 - t], [1, 1 - t], [1, 1 - b], [0, 1 - b]] : [[1, 1 - b], [0, 1 - b], [0, 1 - t], [1, 1 - t]]); }
    // galleries under the deck's edge: a walkway on brackets, machinery behind it, lit ports
    for (const s of [-1, 1]) { const rim = x => { const [a, b] = edge(x); return s > 0 ? b : a; };
      for (let x = -146; x < 146; x += 6) { const z0 = rim(x) + s * 1.2, z1 = rim(x + 6) + s * 1.2, y = -3.6; if (R() < .82) { const a = [x, z0], b = [x + 6, z1]; P.slab('steel', [a, b, [b[0], b[1] + s * 2.6], [a[0], a[1] + s * 2.6]], y, y + .3, { tint: .75 }); if (near) P.rod('steel', [x, y + 1.5, z0 + s * 2.5], [x + 6, y + 1.5, z1 + s * 2.5], .09, .8, 3); if (near) for (const q of [0, 3]) P.rod('steel', [x + q, y - 1.8, lerp(z0, z1, q / 6)], [x + q, y + 1.5, lerp(z0, z1, q / 6) + s * 2.5], .1, .7, 3); }
        for (let q = 0; q < 3; q++) if (R() < .7) P.box(R() < .5 ? 'plate' : 'steel', x + R() * 6, -5.6 + R() * 1.4, lerp(z0, z1, .5) + s * .2, .8 + R() * 2.4, .7 + R() * 1.5, 1 + R() * 1.4, .55 + R() * .4); if (R() < .45) for (let q = 0; q < 3; q++) P.box('lamp', x + 1 + q * 1.5, -6.7, lerp(z0, z1, .5) - s * .3, .4, .24, .9); }
      for (let i = 0; i < 26; i++) { const x = lerp(-140, 134, R()), w = 2 + R() * 7; P.box('plate', x, 0, rim(x) - s * 1.1, w, .35 + R() * .6, .9 + R() * .7, .6 + R() * .3); } }
    // under the keel: a long bay open to its machinery, ducts either side of it, small housings
    { const x0 = 26, x1 = 84, y = x => keel(x) - 2; P.quad('dark', [[x0, y(x0) - .95, 8], [x0, y(x0) - .95, -5], [x1, y(x1) - .95, -5], [x1, y(x1) - .95, 8]], .5); for (let x = x0; x <= x1; x += 5.8) { P.box('steel', x, y(x) - 2.4, 1.5, 1, 1.6, 14, .7); P.box('lamp', x + 2, y(x) - 1.5, -4.6, 1.2, .3, .3); P.box('lamp', x + 2, y(x) - 1.5, 7.6, 1.2, .3, .3); for (const z of [-2, 1.5, 5]) P.box('craft', x + 2.9, y(x) - 1.9, z, 3.2 + R(), .9 + R() * .6, 2 + R(), .8 + R() * .5); } for (const z of [-6.4, 9.4]) P.rod('under', [x0 - 3, y(x0) - 1.4, z], [x1 + 3, y(x1) - 1.4, z], 1.1, .9, 8); }
    for (let i = 0; i < 90; i++) { const x = lerp(-134, 20, R()), k = keel(x) - 2, h = .8 + R() * 1.8; block('under', x, k - h, (R() - .5) * 22 + 2, 2 + R() * 9, h + .4, 1 + R() * 3.4, 1.15, 1.25, .6 + R() * .5); } for (const z of [-7, 1, 9]) P.rod('steel', [-130, keel(-130) - 2.6, z], [18, keel(18) - 2.8, z], .5, .6, 5);
    // the island: sloping tiers up to the bridge, bands of windows, a lattice of masts
    P.at(0, 0, 27.5, 0, () => {
      block('plate', 1, 0, 0, 64, 4.4, 12.6, .95, .9); block('plate', 3, 4.4, 0, 52, 3.6, 10.6, .92, .88, .92); block('under', -14, 8, 0, 20, 3.4, 8, .8, .8, 1.1); block('plate', 9, 8, 0, 34, 2.6, 9, .97, .97); block('glass', 9.5, 10.6, 0, 32, 1.3, 8.8, .97, .95); block('plate', 9, 11.9, 0, 34, 2.8, 9.6, .84, .8, .95); block('plate', 13, 14.7, 0, 20, 1.8, 7.4, .96, .96); block('glass', 13.5, 16.5, 0, 19, 1.3, 7.6, 1.03, 1.05); block('plate', 13, 17.8, 0, 21, 1.5, 8.6, .85, .8);
      for (const y of [1.6, 3, 5.8]) for (let i = 0; i < 24; i++) for (const s of [-1, 1]) if (R() < .5) P.box('lamp', -24 + i * 2.1, y, s * (y > 4 ? 5.05 : 6.1 - y * .06), .7, .4, .3);
      for (const [x, h, r] of [[13, 15, .45], [9.4, 10, .3], [18, 8, .25], [-12, 12, .3], [-18, 7, .2]]) { const y = x > 0 ? 19 : 11; P.rod('steel', [x, y, 0], [x, y + h, 0], r, .8); for (let q = 1; q < 5; q++) P.box('steel', x, y + h * q / 5, 0, .35, .3, (6 - q) * r * 4, .8); } for (const s of [-1, 1]) { P.rod('steel', [10, 19, s * 2.4], [13, 30, 0], .16, .8, 4); P.rod('steel', [17, 19, s * 2.4], [13, 30, 0], .16, .8, 4); block('white', 5, 14.6, s * 2.6, 3, 2.6, .5, .9, 1, .8); }
      P.box('steel', 13, 26, 0, .5, 1.6, 6, .9); P.ball('white', -5, 12.4, 0, 1.5, .85, 12); P.ball('white', -22, 9.4, 1.6, 1.2, .85, 12); P.ball('white', -22, 9.4, -1.8, 1.2, .85, 12); for (let i = 0; i < 120; i++) { const t = R(), y = t < .4 ? 4.4 : t < .7 ? 8 : 0, lx = y === 8 ? 10 : 28, s = R() < .5 ? -1 : 1; block(R() < .6 ? 'plate' : 'steel', y === 8 ? -14 + (R() - .5) * 18 : lerp(-26, 28, R()), y, s * (y ? 4.6 : 6.3) * (y === 8 ? .7 : 1), .5 + R() * 2.2, .4 + R() * 1.7, .5 + R() * 1.2, .9, .9, .55 + R() * .45); }
    });
    // gun turrets on the deck's shoulders and under the hull
    for (const [x, s] of [[122, 1], [122, -1], [84, 1], [84, -1], [-124, 1], [-124, -1], [8, -1], [-34, -1]]) { const e = edge(x); gun(x, .1, s > 0 ? e[1] - 4 : e[0] + 4, x > 0 ? -s * .5 : PI + s * .5, .85); } for (const [x, s] of [[100, 1], [100, -1], [30, 1], [30, -1], [-40, 1], [-40, -1], [-100, 1], [-100, -1]]) { const e = edge(x); gun(x, -8, s > 0 ? e[1] - .5 : e[0] + .5, -s * PI / 2, 1, -1); }
    // aircraft drawn up along the deck: a tapering body, swept wings, two fins, engines in the wings
    const craft = (x, z, ry, s = 1) => P.at(x, .25, z, ry, () => { const t = .8 + R() * .5; block('craft', -.6 * s, .7 * s, 0, 9.4 * s, 1.7 * s, 2.5 * s, .86, .55, t, -.3 * s); block('craft', 5 * s, .9 * s, 0, 3.4 * s, 1.1 * s, 1.9 * s, .35, .45, t, -.9 * s); block('glass', 2.9 * s, 1.7 * s, 0, 2.6 * s, .9 * s, 1.5 * s, .5, .5, 1, -.4 * s); P.slab('craft', [[-4.6 * s, -7.8 * s], [-2.4 * s, -8.2 * s], [2.6 * s, -1 * s], [2.6 * s, 1 * s], [-2.4 * s, 8.2 * s], [-4.6 * s, 7.8 * s], [-3.6 * s, 0]], 1.5 * s, 1.85 * s, { tint: t }); for (const q of [-1, 1]) { P.rod('steel', [-3.6 * s, 1.5 * s, q * 3.6 * s], [.6 * s, 1.5 * s, q * 3.6 * s], .75 * s, .55, 7); block('craft', -4.8 * s, 1.8 * s, q * 1.7 * s, 2.4 * s, 2.5 * s, .28 * s, .45, .6, t, -.8 * s); P.rod('steel', [-1 * s, 0, q * 1.6 * s], [-1 * s, 1 * s, q * 1.2 * s], .14 * s, .6, 4); } P.rod('steel', [4 * s, 0, 0], [4 * s, 1.1 * s, 0], .14 * s, .6, 4); });
    for (let i = 0; i < 9; i++) craft(-128 + i * 11.5, (i % 2 ? 19 : 17) + (i > 5 ? 3 : 0), -1.1 + R() * .2, .6); for (let i = 0; i < 8; i++) craft(-60 + i * 15, -21, 1 + R() * .3, .6); for (let i = 0; i < 4; i++) craft(66 + i * 15, 9 - i, .2, .52);
    // blast shields behind the catapults, and the deck's small gear
    for (const [x, z, r] of [[70, -3, 0], [86, 5, 0], [-20, 4, -.17]]) P.at(x, 0, z, r, () => { for (let q = -2; q <= 2; q++) block('steel', 0, 0, q * 1.7, 1.8, 1.5, 1.6, .15, 1, .7, -.7); }); for (let i = 0; i < 34; i++) { const x = lerp(-130, 120, R()), [a, b] = edge(x), s = R() < .5 ? -1 : 1; block(R() < .3 ? 'white' : 'craft', x, 0, s > 0 ? b - 3.4 - R() * 2 : a + 3.4 + R() * 2, 1 + R() * 1.4, .6 + R() * .6, .8 + R() * .6, .85, .85, .7 + R() * .4); }
    if (engines) PODS.forEach((_, i) => engine(P, R, i, { lost: lost.includes(i), near }));
    return P;
  }

  // ------------------------------------------------------------------ places to stand
  const NAMES = ['foreStarboard', 'forePort', 'aftStarboard', 'aftPort'];
  // [x, z, about how high, which way they face (0: +z, a quarter turn: +x), floor, hold, the hand's place in their frame]
  function places() {
    const L = {
      bow: [142, 0, 0, 90, 'flight deck', null], stern: [-143, 2, 0, -90, 'flight deck', null], runway: [8, -4, 0, 90, 'flight deck, the middle of the main runway', null],
      portEdge: [44, -25.6, 0, 180, 'flight deck, two metres from the edge', null], starboardEdge: [-88, 28.4, 0, 0, 'flight deck, two metres from the edge', null], shield: [68.4, -3, 0, 90, 'flight deck, behind a blast shield', 'the top of the shield', [0, 1.45, .8]],
      towerFoot: [5, 20.5, 0, 0, 'flight deck, at the foot of the tower', 'the tower\'s side', [0, 1.2, .85]], towerTop: [8.4, 27.5, 19.3, 90, 'roof of the tower\'s bridge', 'a mast', [0, 1.2, .7]], gallery: [0, -35, -3.3, 180, 'walk under the edge of the deck', 'the rail', [0, 1.2, .6]],
    };
    PODS.forEach(([along, side], i) => {
      const n = NAMES[i], put = (k, a, r, y, look, ...o) => { L[n + '.' + k] = [along + Math.sin(a) * r, side * REACH + Math.cos(a) * r, y, look, ...o]; }, inner = side > 0 ? 180 : 0, l = LEDGE(side), deg = a => a / RAD;
      put('rim', (side > 0 ? 172.5 : 7.5) * RAD, 21, 1.7, inner + 180 + (side > 0 ? -7.5 : 7.5), 'lip of the duct', null); put('breach', (side > 0 ? 7.5 : 172.5) * RAD, 21.4, 1.7, side > 0 ? 7.5 : 172.5, 'lip of the duct', 'the torn edge of the armour, kneeling', [0, -.8, 2.8]);
      put('duct', l - .15, 17.6, -1.7, deg(l - .15) + 180, 'ledge inside the duct', 'the rail', [0, 1.05, .6]); put('blades', l, 15.75, -1.9, deg(l) + 180, 'plate out over the blades', 'the rail', [0, 1.25, .6]); put('hub', (.3 + TAU / 5) , .35, 0, deg(.3) + 72 + 180, 'cap of the hub', null);
      L[n + '.panel'] = [along + DESK(along) * 14, -side * 20.75 + side * REACH, .9, side > 0 ? 0 : 180, 'top of the engine, between the duct and the arm', 'the edge of the panel', [0, 1.02, .5]];
      L[n + '.arm'] = [along + 4.95, side * 38.5, -.3, side > 0 ? 0 : 180, 'the arm, between two housings', 'a duct, stooping', [-side * .85, .65, 0]];
    });
    return L;
  }

  // ------------------------------------------------------------------ the ship with all of it
  const LITE = () => !!window.LOOK && LOOK.state.tier !== 'full', each = (v, i) => Array.isArray(v) ? v[i] : v?.[NAMES[i]];
  function* build(S, opts) {
    const o = { engines: {}, lost: [], spots: [], smoke: 1, fire: 1, debris: 1, wind: [-16, 3], spin: 1, sway: .5, scars: [], fittings: true, lights: LITE() ? 0 : 2, seed: 1, near: !LITE(), ...opts, clouds: opts.clouds === false ? false : { height: 420, haze: .35, ...opts.clouds } };
    const M = materials(), group = new T.Group(), body = new T.Group(), few = LITE() ? .5 : 1, mine = new Set(Object.values(M)), few4 = [0, 1, 2, 3]; group.name = 'Carrier'; group.add(body); S.add(group); body.userData.dynamic = true;
    const wind = () => o.wind.length > 2 ? o.wind : [o.wind[0], 0, o.wind[1]], state = few4.map(() => null);
    const read = i => { const v = each(o.engines, i), e = typeof v === 'number' ? { damage: v } : { ...v }, d = clamp(e.damage || 0, 0, 1), k = sm(.15, .8, d); return { smoke: k * 1.1, fire: sm(.3, 1, d), debris: sm(.35, 1, d) * .8, sparks: sm(.2, .8, d), size: 5 + 2 * d, ...e, damage: d, lost: o.lost.includes(NAMES[i]) || o.lost.includes(i) }; };

    hull({ seed: o.seed, scars: o.scars, near: o.near, engines: false }).into(body, M, 'Carrier'); yield;
    // ---- the engines, each on its own, so that one can be made again
    const engines = few4.map(i => { const g = new T.Group(), rotor = new T.Group(), [along, side] = PODS[i], light = { fan: M.fan.clone(), jet: M.jet.clone() }; g.name = 'Engine ' + NAMES[i]; rotor.name = 'Rotor'; rotor.position.set(along, 0, side * REACH); rotor.userData.dynamic = true; body.add(g, rotor); for (const k in light) { light[k].userData.light = true; mine.add(light[k]); } return { g, rotor, light, a0: i * .7, t0: 0, rate: 0 }; });
    const angle = (e, t) => e.a0 + e.rate * (t - e.t0);
    function dress(i, t) {
      const e = engines[i], q = read(i), was = state[i]; e.a0 = angle(e, t); e.t0 = t; e.rate = q.lost || q.damage >= .9 ? 0 : (PODS[i][1] > 0 ? 1 : -1) * 6.5 * o.spin * Math.pow(1 - q.damage, 1.4); state[i] = q;
      const k = Math.pow(1 - q.damage, 1.6); e.light.fan.emissiveIntensity = 2 * k + .16 * q.damage; e.light.fan.emissive.set('#ffffff').lerp(C('#ff7a3a'), sm(.35, .9, q.damage)); e.light.jet.emissiveIntensity = 5 * k + .1 * q.damage;
      if (was && was.damage === q.damage && was.lost === q.lost && was.seed === o.seed) { q.seed = o.seed; return false; } q.seed = o.seed;
      for (const g of [e.g, e.rotor]) for (const m of [...g.children]) if (m.userData.made) { g.remove(m); m.geometry.dispose(); }
      const P = new Pile(), Q = new Pile(), kit = { ...M, ...e.light }; engine(P, rng(o.seed * 97 + 13 * (i + 1)), i, { lost: q.lost, near: o.near, damage: q.damage, seed: o.seed, rotor: Q, fittings: o.fittings }); for (const m of [...P.into(e.g, kit, 'Engine'), ...Q.into(e.rotor, kit, 'Rotor')]) { m.userData.made = true; m.frustumCulled = true; } return true;
    }
    for (const i of few4) { dress(i, 0); yield; }

    // ---- places to stand, let down onto what is really there
    const spots = {}, ray = new T.Raycaster(), down = V(0, -1, 0), P0 = places();
    for (const n in P0) { const [, , , , floor, hold = null, reach = null] = P0[n], a = new T.Object3D(); a.name = n; a.userData = { anchor: true, floor, hold, reach: reach && V(...reach) }; body.add(a); spots[n] = a; }
    const hit = (x, y, z, from = 1.2, far = 3) => { ray.set(V(x, y + from, z), down); ray.far = far; const L = []; for (const m of solid) { const g = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox); if (x < g.min.x || x > g.max.x || z < g.min.z || z > g.max.z) continue; m.raycast(ray, L); } return L.length ? L.reduce((p, q) => q.distance < p.distance ? q : p).point.y : null; };
    // The ship is not where the scene put it yet for these rays: they run in its own frame.
    let solid = [];
    function stand() {
      solid = []; const back = []; body.traverse(m => { if (m.isMesh && !m.userData.guest) solid.push(m); }); solid = solid.filter(m => { for (let p = m; p && p !== body; p = p.parent) if (p.userData.anchor || p.name === 'Rotor') return false; return true; }); for (const m of solid) { back.push(m.matrixWorld.clone()); m.matrixWorld.identity(); }
      // the walk is laid in lengths of 6 m and some are left out: the nearest one amidships that is there, between two of its struts and half a metre from its outer edge
      if (!P0.gallery.found) { P0.gallery.found = true; const on = (x, z) => Math.abs((hit(x, -3.3, z) ?? 9) + 3.3) < .02, at = Array.from({ length: 20 }, (_, i) => -75.5 + i * 6).sort((a, b) => Math.abs(a + 20) - Math.abs(b + 20));
        look: for (const x of at) for (let z = -41; z < -26; z += .2) if ([-.6, 0, .6].every(q => [-.5, 0, .5].every(e => on(x + q, z + 1.3 + e)))) { P0.gallery[0] = x; P0.gallery[1] = z + 1.3; break look; } }
      // what lies about on the deck differs with the seed: these step along it to where there is room for a body
      for (const n of ['towerFoot', 'portEdge', 'starboardEdge']) { const p = P0[n], x0 = p.x0 ??= p[0]; for (const s of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) { p[0] = x0 + s * 1.3; if ([-.42, 0, .42].every(a => [-.42, 0, .42].every(b => Math.abs(hit(p[0] + a, 0, p[1] + b, 2.4) ?? 9) < .02))) break; } }
      for (const n in spots) { const [x, z, y, deg] = P0[n], h = hit(x, y, z); spots[n].position.set(x, h ?? y, z); spots[n].rotation.set(0, deg * RAD, 0); spots[n].userData.found = h != null; }
      solid.forEach((m, i) => m.matrixWorld.copy(back[i])); solid = [];
    }
    stand(); yield;

    // ---- smoke, fire and what falls
    const at = s => typeof s.at === 'string' ? { from: spots[s.at] } : { from: body, at: s.at.length > 2 ? s.at : [s.at[0], .3, s.at[1]] };
    function sources() {
      const L = []; few4.forEach(i => { const q = state[i], [along, side] = PODS[i], out = [Math.sign(along) * .25, .2, side]; if (q.lost) { const e = { from: body, at: [along - 4, -4, side * 36], size: 6, smoke: q.smoke || 1, fire: q.fire || .7, debris: q.debris || .4, sparks: q.sparks || .5, rise: 60, out }; L.push(e); return; }
        if (q.damage <= 0 && !each(o.engines, i)?.smoke && !each(o.engines, i)?.fire) return; const k = q.size / 5; L.push({ from: body, at: [along + 3, -2.5, side * (REACH + 2)], size: 5.4 * k, smoke: q.smoke, fire: q.fire * .85, debris: 0, sparks: q.sparks * .5, rise: 62, out }, { from: body, at: [along + 7, 0, side * (REACH + 26)], size: 3.6 * k, smoke: q.smoke * .8, fire: q.fire, debris: q.debris, sparks: q.sparks, rise: 46, out }); });
      for (const s of o.spots) L.push({ size: 4, smoke: 1, fire: .7, debris: 0, sparks: .4, rise: 45, floor: true, ...s, ...at(s) });
      return L.map(e => ({ ...e, smoke: e.smoke * o.smoke, fire: e.fire * o.fire, debris: e.debris * o.debris, sparks: e.sparks * o.debris }));
    }
    const lamps = Array.from({ length: o.lights }, () => { const l = new T.PointLight('#ff8a3a', 0, 70, 1.4); body.add(l); return l; }), haze = () => o.clouds && o.clouds.haze > 0 ? { n: 26, from: group, at: [0, -26, 0], box: [330, 60, 170], gap: 70, size: 95, thick: .34 * o.clouds.haze } : null;
    let fires = [], plumes = null, falling = null, sea = null, last = 0;
    const burn = () => { const L = sources(); fires = L.filter(e => e.fire > .1).sort((a, b) => b.fire * b.size - a.fire * a.size); lamps.forEach((l, i) => { const e = fires[i]; l.userData.k = e ? 1.1 * Math.min(1, e.fire) : 0; if (e) { const p = V(...(e.at || [0, 0, 0])); if (e.from !== body) p.applyMatrix4(e.from.matrix); l.position.copy(p).y += e.size * 1.1; } }); return L; };
    const L0 = burn(); plumes = SMOKE.plumes(S, { spots: L0, wind: wind(), few, seed: o.seed, haze: haze() }); falling = SMOKE.falling(S, { spots: L0, wind: wind(), few, seed: o.seed }); yield;
    // ---- the sea of cloud. It is drawn behind everything, so its top stays under the ship
    const ocean = () => { const { height, light = null, haze: h, ...c } = o.clouds; return { ...c, light, top: group.position.y - Math.max(60, height), about: [group.position.x, group.position.z], wind: [wind()[0] * .8, wind()[2] * .8], shade: { m: body.matrixWorld, boxes: [[0, 2, 150, 30], ...PODS.map(([a, s]) => [a, s * 58, 33, 40])] } }; };
    if (o.clouds) sea = CLOUDSEA.make(S, ocean());

    let dead = false;
    const h = {
      group, body, engines: NAMES, options: o,
      set(p = {}) {
        if (dead) return h; const { clouds, engines: en, ...rest } = p; Object.assign(o, rest); if (en) o.engines = Array.isArray(en) ? en : { ...(Array.isArray(o.engines) ? Object.fromEntries(o.engines.map((v, i) => [NAMES[i], v])) : o.engines), ...en };
        if (clouds === false) { sea?.dispose(); sea = null; o.clouds = false; } else if (clouds) { o.clouds = { height: 420, haze: .35, ...(o.clouds || {}), ...clouds }; }
        let made = false; for (const i of few4) made = dress(i, last) || made; if (made) { stand(); for (const e of engines) for (const m of [...e.g.children, ...e.rotor.children]) S.own?.(m.geometry); }
        const L = burn(); plumes.set({ spots: L, wind: wind(), seed: o.seed, haze: haze() }); falling.set({ spots: L, wind: wind(), seed: o.seed }); if (o.clouds) { if (sea) sea.set(ocean()); else sea = CLOUDSEA.make(S, ocean()); }
        h.update(last); window.NYC?.redraw?.(); return h;
      },
      update(t) {
        if (dead) return; last = t; const s = o.sway; body.position.y = s * 1.6 * Math.sin(t * .37); body.rotation.set(s * .012 * Math.sin(t * .29 + 1), 0, s * .008 * Math.sin(t * .41)); group.updateWorldMatrix(true, false); body.updateMatrixWorld(true);
        engines.forEach(e => { e.rotor.rotation.y = angle(e, t); }); lamps.forEach((l, i) => { l.intensity = l.userData.k * (.78 + .22 * Math.sin(t * 11 + i * 2) * Math.sin(t * 7.3 + i)); }); plumes.update(t); falling.update(t); if (sea) { sea.update(t); const y = group.position.y - Math.max(60, o.clouds.height); if (Math.abs(sea.options.top - y) > .01) sea.set(ocean()); }
      },
      anchor: n => { if (!spots[n]) throw new Error('no anchor "' + n + '" on the carrier: ' + Object.keys(spots).join(', ')); return spots[n]; },
      anchors: () => Object.keys(spots),
      // Stands an object at an anchor, its own origin between its feet, facing the anchor's way; offset is in the anchor's frame.
      attach(n, x, { offset = [0, 0, 0], turn = 0 } = {}) { x.position.set(...offset); x.rotation.set(0, turn, 0); h.anchor(n).add(x); x.traverse(m => { if (m.material) for (const k of [].concat(m.material)) S.own?.(k); }); window.NYC?.redraw?.(); return x; },
      detach(x) { x.parent?.userData.anchor && x.parent.remove(x); return x; },
      get stats() { return { puffs: plumes.puffs, pieces: falling.pieces }; },
      dispose() { if (dead) return; dead = true; plumes.dispose(); falling.dispose(); sea?.dispose(); group.parent?.remove(group); for (const a of Object.values(spots)) a.clear(); group.traverse(m => m.geometry?.dispose()); for (const m of mine) m.dispose(); },
    };
    for (const m of mine) S.own?.(m); h.update(S.t || 0); S.up(t => h.update(t)); return h;
  }
  const make = (S, opts = {}) => { const it = build(S, opts); let r; while (!(r = it.next()).done); return r.value; };
  const makeA = async (S, opts = {}) => { const it = build(S, opts); let r; while (!(r = it.next()).done) if (K.slice) await K.slice(); return r.value; };

  return { make, makeA, hull, materials, NAMES, PODS, REACH };
})();
