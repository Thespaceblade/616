// 616 | Asgard at war: what Thor: The Dark World (2013) adds to scenes/asgard.js, for any scene that stands on that ground. The film's denser and
// darker city, its guns, and a way to break, scorch and burn whatever is built there. No event is in here: scenes/asgard-attack.js is one.
//
//   ASGARD.layout = ASGARD_WAR.layout({ ... });      or, in a scene of its own: ASGARD.build(S, { key, layout: ASGARD_WAR.layout({ ... }), shots })
//     film    (false is a demonstration that the parts can be used elsewhere: no attack on the evening city of 2011 is an event of any film)
//             true (as it comes): the city of The Dark World. The golden gate walls give way to two blades on round moles; quays, houses, ribbed domes
//             and bullet towers fill the shore and the terraces. false: the city of Thor (2011), with only the war added. Its parts are props, so
//             `props` changes them as in scenes/asgard.js: ids blades-left, blades-right, quarters, infill, citadel-1.., dome-1.., bullet-1..
//     light   as in scenes/asgard.js; { day: 1 } unless given
//     guns    [{ id, x, z, y?, ry, tower, scale, aim: [turn, up], damaged }]   a mount with a gun of six barrels. ry: the way it faces; aim: from there, radians;
//             tower: metres of round tower under it (0: it stands on the ground); damaged 0..1: soot and bent barrels, and from .7 it lies beside its mount
//     damage  [{ kind, at | target, near, severity, seed, fire, smoke, radius, ... }]          severity 0: untouched. All of it is cut from the city's own mesh
//               kind 'breach'  a hole torn in a front; below severity .3 only a dent and scorch. at: [x, y, z], radius: metres, shape: [wide, high, deep], facing: radians, floors: true shows them inside
//               kind 'break'   the top off a tower. near: [x, z] finds the tallest building there, or at: [x, y of its foot, z] with height and radius
//               kind 'scorch'  burnt ground. at: [x, z] or [x, y, z]
//               target         'palace' (a breach in its front; x: metres from its middle, up: metres above its foot) or 'gun:<id>' (that gun is hit)
//               fire, smoke    0..1 for this one; left out, they follow the severity
//     smoke   { amount, drift: [x, z], height, tone }    amount: 0 none, 1 as designed, 2 heavy. drift: how far a column 100 m high leans
//     fire    0..2, over every fire
//     shield  { strength, radius }    0 (as it comes): nothing. A golden dome over the palace. NOT CHECKED: remembered from the film (Heimdall raises it
//             before it fails), no source found
//     air     { name: { x, y, z, heading, pitch, bank, scale, size, what, figure } }   empty places in the air. heading: turn about y, 0 is +z, away from the city;
//             pitch: nose up; bank: right wing down; radians. size: [wide, high, long] in metres, JUDGED, used only by test blocks. figure: null, or as in slots
//     slots, props, bridge, broken, bifrost        go to scenes/asgard.js as they are
//     after(ctx)   called last, with { S, slots, ... }: for what needs to know where the places ended up
//   ASGARD_WAR.along(points, { name, n, spread, side, bank, size, what })     n air places in a line along a path, each turned the way it flies
//   ASGARD_WAR.SMOKE_AT, .floor(x, z)      after a build: where smoke rises
//
// ---------- burning Asgard (Thor: Ragnarok, 2017), a recipe and not an event. Its makers built on this film's city (Framestore, AWN, 8 November 2017), so the
//   same settings carry over: ASGARD_WAR.layout({ guns: [], ...ASGARD_WAR.burning(1) }). burning(k) gives a damage list spread over the whole city, more
//   fire, heavy smoke and a dark red light; k: 0..1 how far gone. dev/asgard-attack.html?test=burning shows that the settings work. For the event itself
//   the giant, the bridge's end and the people would be new, and its own stills have to be looked at first.
//
// ---------- what comes from the film, and what is judged
//   Seen in stills: two tall slender blades with stepped plinths left and right of the bridge at the shore, on round moles with trees, in the water; low quarters
//   packed to the water; dark bronze and stone more than gold; towers in groups; low ribbed domes; ribbed towers shaped like a bullet; planted terraces;
//   quay walls; daylight, white cloud behind the mountains, pink and blue star clouds high up.
//   Said by its makers (fxguide, 18 November 2013): "Gatling-like guns and skiffs"; ships shaped like a blade that "knock out artillery installations"; one goes
//   through the palace into the Throne Room, "a sea of columns with very high ceilings".
//   Judged: every size and place, the number of guns and their whole shape: the makers say no more than "Gatling-like", so there is a ring of barrels, and the
//   rest is dressed in the city's own bronze, gold and stone, where the damage is and how it looks.
(() => {
  'use strict';
  const T = THREE, W = ASGARD_WORLD, A = ASGARD_CITY, { M } = A, { rng } = K, { PI, sin, cos, hypot, atan2, abs, min, max, round, sqrt, exp, asin } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => max(a, min(b, v)), ss = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, n3 = (x, y, z) => W.fb(x + y * .37 + 31, z + y * .61 + 17, 3) - .5;
  const CX = W.CITY[0], CZ = W.CITY[1], TONE = [.45, .385, .33, .84];
  // surfaces of this film beside the city's own: [colour, metal, polish, windows], as in scenes/asgard-city.js
  const S_ = {
    blade: [[.62, .50, .36], .5, .52, 0], blade2: [[.40, .30, .21], .72, .48, 0], plinth: [[.62, .54, .43], .1, .68, .16], plinth2: [[.46, .37, .27], .5, .52, .1], quay: [[.42, .36, .29], 0, .82, 11], low: [[.42, .36, .29], 0, .82, 0], sand: [[.33, .265, .195], 0, .8, .42], umber: [[.24, .185, .14], 0, .78, .5], clay: [[.31, .235, .17], 0, .8, 0],
    roof: [[.17, .11, .07], .75, .5, 0], roof2: [[.115, .10, .085], .4, .55, 0], roof3: [[.36, .22, .10], .92, .4, 0], roof4: [[.10, .125, .115], .3, .6, 0], turf: [[.050, .066, .024], 0, .95, -2], bark: [[.075, .055, .04], 0, .95, 0],
    steel: [[.21, .19, .17], .95, .34, 0], barrel: [[.50, .33, .19], .95, .34, 0], gunmetal: [[.74, .47, .23], .95, .36, 0], brass: [[.98, .68, .31], .96, .28, 0], char: [[.022, .019, .017], .05, .95, 0], ash: [[.16, .145, .13], 0, .95, 0], ember: [[1.01, .15, .015], 0, .8, 0], glow: [[6.5, 2.2, .5], 0, .8, 0],
  };
  const turned = (B, m, f) => { B.push(0, 0, 0); B.m.multiply(m); B.push(0, 0, 0); f(); B.pop(); B.pop(); }, rotX = a => new T.Matrix4().makeRotationX(a), rotZ = a => new T.Matrix4().makeRotationZ(a), moved = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
  const along_z = (B, x, y, z, prof, n, k, o) => turned(B, moved(x, y, z).multiply(rotX(PI / 2)), () => B.lathe(prof, n, k, o));   // a lathe whose axis lies along +z

  // ------------------------------------------------------------------ the city of The Dark World
  // Where a tree stands. They are the site's own trees (core/nature.js), planted together once everything is built.
  const TREE = ['#2f3b21', '#364524', '#2a361e', '#3d482a', '#323d23'];
  const oak = (B, R, h) => { const e = B.m.elements; (B.trees ??= []).push({ x: e[12], y: e[13] - .2, z: e[14], h: h * 1.15 * e[5], r: h * (.50 + .16 * R()), kind: 'oak', col: TREE[R() * TREE.length | 0] }); };
  function plant(ctx, burnt) {
    const { S, B, cam, lite } = ctx, L = (B.trees || []).filter((t, i) => !(lite && i % 2) && !burnt.some(q => q.f(t.x, t.y + t.h * .5, t.z) < q.soot * .9)); if (!L.length) return; for (const t of L) { const d = hypot(t.x - cam.p[0], t.y - cam.p[1], t.z - cam.p[2]) * (lite ? 2 : 1); t.lod = d < 26 ? 1 : d < 95 ? 3 : d < 560 ? 2 : 4; }
    for (const m of K.nature.plant(S, L, { season: 'summer', name: 'Trees' })) m.userData.keep = m.userData.noContact = true;
  }
  // Flat ground with walls down to y0: outline [[x, z], ...] running so that the wall's outside is to the right of a walker with up overhead.
  function slab(B, P, y0, y1, wall, top, rim = M.gold) {
    P.forEach((a, i) => { const c = P[(i + 1) % P.length], e = y1 - .9; B.quad([a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], e, c[1]], [a[0], e, a[1]], wall); B.quad([a[0], e, a[1]], [c[0], e, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], rim); });
    const f = T.ShapeUtils.triangulateShape(P.map(q => new T.Vector2(...q)), []); for (const t of f) { const [a, b, c] = t.map(i => P[i]), up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0; for (const q of up ? [a, b, c] : [a, c, b]) B.vert(q[0], y1, q[1], 0, 1, 0, q[0], q[1], top); }
  }
  const sector = (a0, a1, r0, r1) => { const n = max(2, round((a1 - a0) * r1 / 12)), P = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); P.push([sin(a) * r1, cos(a) * r1]); } for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n); P.push([sin(a) * r0, cos(a) * r0]); } return P; };

  // One of the houses that fill the quarters: w wide, d deep, h to its eaves, front to +z.
  function house(B, R, w, d, h) {
    const wall = [S_.sand, S_.umber, S_.sand, M.stone, [S_.clay[0], 0, .8, 3 + R() * 3], M.bronze][R() * 6 | 0], roof = [S_.roof, S_.roof2, S_.roof3, S_.roof4, S_.roof][R() * 5 | 0], q = R(); B.tint(.7 + .65 * R());
    if (q < .38) {   // a pitched roof with deep eaves
      B.box(0, 0, w, d, -3, h + 3, wall); const e = .7, W_ = w / 2 + e, D = d / 2 + e, y = h - .25, t = h + min(w, d) * (.34 + .3 * R()), swap = w > d;
      const P = (x, yy, z) => swap ? [z * W_ / D, yy, -x * D / W_] : [x, yy, z]; for (const s of [-1, 1]) { s > 0 ? B.quad(P(W_, y, D), P(W_, y, -D), P(0, t, -D), P(0, t, D), roof) : B.quad(P(-W_, y, -D), P(-W_, y, D), P(0, t, D), P(0, t, -D), roof); const a = P(-W_, y, s * D), c = P(W_, y, s * D), o = P(0, t, s * D); s > 0 ? B.quad(a, c, o, o, wall) : B.quad(c, a, o, o, wall); }
      B.quad(P(-W_, y, -D), P(W_, y, -D), P(W_, y, D), P(-W_, y, D), S_.roof2); if (R() < .3) B.box(w * .2, d * .15, 1.4, 1.4, h, min(w, d) * .6 + 1, S_.clay);
    } else if (q < .58) {   // a flat roof with a wall round it, now and then a garden or a second storey
      B.box(0, 0, w, d, -3, h + 3, wall, 1, S_.roof2); for (const s of [-1, 1]) { B.box(s * (w / 2 - .2), 0, .7, d + .6, h - .3, 1.3, wall); B.box(0, s * (d / 2 - .2), w, .7, h - .3, 1.3, wall); } if (R() < .4) B.box(0, 0, w - 1.6, d - 1.6, h - .2, .8, S_.turf); else B.box(w * .14, -d * .14, w * .55, d * .55, h, h * .5, wall, .95, roof);
    } else if (q < .70) {   // a drum with a dome
      const r = min(w, d) * .48, P = [[r, -3], [r, h * .8], [r * 1.06, h * .82, S_.roof3], [r * 1.06, h * .9, S_.roof3]]; for (let i = 0; i <= 5; i++) P.push([r * cos(i / 5 * 1.45), h * .9 + r * .8 * sin(i / 5 * 1.5), roof]); P.push([0, h * .9 + r * 1.25, M.pale]); B.lathe(P, 12, wall);
    } else if (q < .84) {   // steps
      let y = -3, k = 1; for (let i = 0; i < 3; i++) { const t = i ? h * .42 : h * .6 + 3; B.box((R() - .5) * w * .1 * i, (R() - .5) * d * .1 * i, w * k, d * k, y, t, i % 2 ? M.bronze : wall, .97, R() < .3 ? S_.turf : S_.roof2); y += t; k *= .66; }
    } else if (q < .94) {   // a barrel roof
      const n = 6, l = d / 2; B.box(0, 0, w, d, -3, h + 3, wall); for (let i = 0; i < n; i++) { const a = i / n * PI, b = (i + 1) / n * PI, x0 = cos(a) * w * .53, y0 = h + sin(a) * w * .36, x1 = cos(b) * w * .53, y1 = h + sin(b) * w * .36; B.quad([x0, y0, l], [x0, y0, -l], [x1, y1, -l], [x1, y1, l], roof); B.quad([0, h, l], [x0, y0, l], [x1, y1, l], [x1, y1, l], wall); B.quad([0, h, -l], [x1, y1, -l], [x0, y0, -l], [x0, y0, -l], wall); }
    } else { B.box(0, 0, w, d, -3, h * .7 + 3, wall, 1, S_.roof2); const r = min(w, d) * .22; B.lathe([[r, h * .7], [r * .9, h * 1.9], [r * 1.25, h * 1.95, M.bronze], [r * 1.2, h * 2.1, M.bronze], [r * .5, h * 2.6, roof], [0, h * 3.1, M.pale]], 6, wall, { flat: true }); }
    B.tint(1);
  }
  // A slim tower between the houses: a shaft or two cut at a slant, a stepped crown, or a curved horn.
  function slim(B, R, h) { const r = h * (.045 + .03 * R()) + 1.3, q = R(), k = [M.bronze, S_.plinth2, S_.umber, M.copper, S_.blade2][R() * 5 | 0]; B.tint(.7 + .6 * R()); B.box(0, 0, r * 3.4, r * 3.4, -3, h * .12 + 3, S_.umber, .96, S_.roof2);
    if (q < .45) { B.shaft(0, 0, r, 6, 0, h, k, { top: .74, slant: r * .9, dir: R() * 6, lid: S_.roof3 }); B.shaft(r * .9, r * .3, r * .62, 4, 0, h * (.55 + .25 * R()), S_.plinth2, { top: .85, slant: r * .5, dir: R() * 6, lid: S_.roof3 }); }
    else if (q < .72) { B.lathe([[r * 1.1, 0], [r * .9, h * .62], [r * 1.15, h * .64, S_.roof3], [r * 1.15, h * .67, S_.roof3], [r * .66, h * .69], [r * .6, h * .84], [r * .8, h * .85, S_.roof3], [0, h * 1.12, S_.roof]], 8, k, { flat: true }); } else horn(B, h, R() < .5 ? 1 : -1); B.tint(1); }
  // A tower shaped like a bullet, in ribs from foot to point.
  function bullet(B, o = {}) { const h = o.height || 110, r = o.radius || h * .115, n = o.ribs || 14, k = o.stone ? S_.plinth : [[.42, .30, .19], .78, .46, .2], prof = t => r * (1 + .10 * sin(t * PI)) * Math.pow(max(0, 1 - t ** 2.5), .62), P = []; for (let i = 0; i <= 14; i++) { const t = i / 14; P.push([max(prof(t), .01), h * t, i % 4 === 3 ? S_.roof3 : undefined].slice(0, i % 4 === 3 ? 3 : 2)); } B.lathe([[r * 1.35, -4], [r * 1.3, h * .035], [r * 1.02, h * .05]], n, M.stone); B.lathe(P, n * 2, k);
    for (let i = 0; i < n; i++) { const L = [], I = []; for (let j = 0; j <= 9; j++) { const t = j / 9 * .97; L.push([prof(t) + r * .10 * (1 - t * .6), h * t]); I.unshift([max(0, prof(t) - .3), h * t]); } B.push(0, 0, 0, i / n * 2 * PI); B.blade(L.concat(I), r * .085, S_.blade2, S_.roof3); B.pop(); } B.lathe([[r * .2, h * .95], [r * .1, h * 1.05, M.pale], [0, h * 1.14, M.pale]], 6, M.pale); }
  // A low dome in ribs on a round hall, a lantern on top. o: { radius, height }
  function ribdome(B, o = {}) { const r = o.radius || 34, h = o.height || r * .62, wall = h * .36, n = 20, c = i => [r * 1.02 * cos(i / 8 * 1.38), wall + 1.6 + (h - wall) * sin(i / 8 * 1.38)], P = [[r * 1.16, -5], [r * 1.14, wall * .3, M.stone], [r * 1.1, wall * .32, S_.roof3], [r, wall * .34, M.pave], [r, wall], [r * 1.09, wall + .4, S_.roof3], [r * 1.09, wall + 1.5, S_.roof3], [r * 1.02, wall + 1.6]]; for (let i = 1; i <= 8; i++) P.push([...c(i), [[.33, .285, .22], .55, .42, 0]]); B.lathe(P, 48, [M.stone[0], 0, .75, 5]);
    for (let i = 0; i < n; i++) { const L = [], I = []; for (let j = 0; j <= 8; j++) { const [x, y] = c(j); L.push([x + r * .025, y + r * .02]); I.unshift([x - .5, y - .5]); } B.push(0, 0, 0, i / n * 2 * PI); B.blade(L.concat(I), r * .028, S_.blade2, S_.brass); B.pop(); }
    const y = h + 1.2, q = r * .2; B.lathe([[q * 1.25, y - 1.4], [q * 1.2, y, M.bronze], [q, y + .2, M.bronze], [q, y + q * .7, [M.bronze[0], .9, .4, .7]], [q * 1.12, y + q * .75, S_.brass], [q * .5, y + q * 1.2, S_.roof3], [0, y + q * 1.9, M.pale]], 16, S_.brass); }
  // Stepped gardens between walls. o: { width, steps, rise }
  function planter(B, o = {}) { const R = rng(o.seed || 3), w = o.width || 60, n = o.steps || 4, t = o.rise || 7, d = o.depth || 13; for (let i = 0; i < n; i++) { const z = -i * d; B.box(0, z - d * n / 2 + d / 2, w * (1 - i * .08), d * (n - i), i * t - (i ? 0 : 6), t + (i ? 0 : 6), S_.low, 1, S_.turf); B.box(0, z + d / 2 - .6 - 0, w * (1 - i * .08) + .8, 1.2, (i + 1) * t - .8, 1.6, S_.roof3); for (let j = 0; j < w / 9; j++) if (R() < .75) { B.push((R() - .5) * w * .84, (i + 1) * t, z + (R() - .5) * d * .5); oak(B, R, 5 + 5 * R()); B.pop(); } } }
  // The blade beside the bridge: a tall horn, straight toward the bridge and swept out on the other side, with stepped plinths at its foot. o: { height, side }
  function blade(B, o = {}) {
    const h = o.height || 158, s = o.side || 1, k = h / 158, N = 30, rings = [], R = rng(o.seed || 12);
    for (let i = 0; i <= N; i++) for (const lap of i && i < N && i % 5 === 0 ? [1.05, .97] : [1]) { const t = i / N, e = 1 - t, x0 = (3.5 * t ** 1.6 - 2 * e ** 3) * k, w = (.35 + 8.5 * e ** .72 + 25 * e ** 3.4) * k * lap, d = (.3 + 5.4 * e ** .7 + 6.5 * e ** 4) * k * lap; rings.push([[x0, -d * .55], [x0, d * .55], [x0 + w * .42, d], [x0 + w, d * .14], [x0 + w, -d * .14], [x0 + w * .42, -d]].map(([u, v]) => [s * u, h * t, v])); }
    B.skin(s > 0 ? rings : rings.map(r => r.slice().reverse()), j => j < 9 ? S_.blade : j % 7 === 6 ? S_.roof3 : S_.blade2);
    // plinths: slabs shoulder to shoulder, lower the further they stand from the blade
    const st = (x, z, r, y, m) => B.shaft(s * x * k, z * k, r * k, 4, -4, y * k + 4, m, { top: .93, slant: r * .35 * k, dir: atan2(s * (x - 6), z), ry: 0, lid: S_.roof3, sx: .8 });
    for (const z of [-1, 1]) for (const [x, zz, r, y] of [[-1, 9.5, 5, 62], [5.5, 11.5, 5.4, 50], [-6, 7, 4.2, 44], [12, 12.5, 5.2, 36], [-3, 15, 4.6, 32], [4, 17.5, 5, 25], [18.5, 12.5, 4.6, 24], [-9, 12.5, 3.6, 21], [11, 19, 4.4, 16], [25, 11, 4, 14], [-6, 20, 3.6, 12]]) st(x, z * zz, r, y * (.92 + .16 * R()), R() < .6 ? S_.plinth : S_.plinth2);
    st(-7.5, 0, 4.6, 54, S_.plinth); st(-13, 0, 3.8, 30, S_.plinth2); for (const z of [-1, 1]) for (const y of [16, 27]) B.box(s * -9.2 * k, z * 3.4 * k, 1.1 * k, .8 * k, y * k, 5 * k, S_.brass);
    B.push(s * 7 * k, 0, 0); B.lathe([[34 * k, -5], [33 * k, 2.4], [33.6 * k, 2.5, M.gold], [33.6 * k, 3.2, M.gold], [27 * k, 3.2, M.pave], [26.4 * k, 5.4, M.stone], [26.8 * k, 5.5, M.gold], [26.8 * k, 6.1, M.gold], [0, 6.1, M.pave]], 8, M.stone, { flat: true, sz: .9 }); B.pop();
  }
  // The round mole it stands on, with trees on the side away from the bridge. o: { radius, top, side }
  function mole(B, o = {}) {
    const r = o.radius || 58, y = o.top || 9, s = o.side || 1, R = rng(o.seed || 77); B.lathe([[r + 5, -14], [r + 1, y - 1.5], [r + 2.4, y - 1.3, M.gold], [r + 2.4, y + 1, M.gold], [r + 1.2, y + 1, M.gold], [r + 1.2, y, M.pave], [r * .5, y, M.pave], [0, y, M.pave]], 72, S_.quay);
    const mid = s * (PI / 2 + .55), a0 = mid - 1.25, a1 = mid + 1.25; for (const [q0, q1, up] of [[.52, .93, 2.6], [.60, .84, 5]]) slab2(B, a0 + (up > 3 ? .12 : 0), a1 - (up > 3 ? .12 : 0), r * q0, r * q1, y - 1, y + up);
    for (let i = 0; i < 46; i++) { const a = lerp(a0 + .06, a1 - .06, R()), q = r * (.56 + .34 * R()), hi = q > r * .62 && q < r * .82; B.push(sin(a) * q, y + (hi ? 5 : 2.6), cos(a) * q, R() * 6); oak(B, R, 11 + 8 * R()); B.pop(); }
    for (let i = 0; i < 9; i++) { const a = mid + PI + (i - 4) * .27; B.push(sin(a) * r * .95, y, cos(a) * r * .95); B.lathe([[1.1, 0], [.9, 3.4], [1.5, 3.7, S_.brass], [1.5, 4.2, S_.brass], [0, 5.6, S_.brass]], 6, M.stone); B.pop(); }
  }
  const slab2 = (B, a0, a1, r0, r1, y0, y1) => slab(B, sector(a0, a1, r0, r1), y0, y1, S_.low, S_.turf);
  // Quays with canals between them, from the terraces' foot out into the bay, and houses up the slopes behind. Its middle is the city's.
  function quarters(ctx, o) {
    const { B, raised, lite } = ctx, R = rng(o.seed || 2013), F = [], out = [], keep = o.keep || [], clear = (x, z, r) => { for (const q of keep) if (hypot(q[0] - x, q[1] - z) < q[2] + r) return false; return true; }, L = (x, z) => W.land(CX + x, CZ + z);
    B.wash(TONE);
    for (const s of [-1, 1]) { let a = o.from ?? .135; const end = o.to ?? 1.02; while (a < end) {
      const w = .085 + .075 * R(), r1 = 632 + 46 * R() + 90 * ss(.25, .6, a) * R() - 20 * (a < .2), y = 6.5 + 4.5 * R(), g = .016 + .008 * R(), [a0, a1] = s > 0 ? [a, a + w] : [-a - w, -a], y2 = y + 5 + 3 * R(), rm = lerp(568, r1, .42 + .16 * R());
      B.wash(TONE); slab(B, sector(a0, a1, 558, r1), -14, y, S_.quay, M.pave); slab(B, sector(a0 + .006, a1 - .006, 558, rm), y - 1, y2, S_.low, M.pave); F.push([a0, a1, r1, y, rm, y2]);
      // rows of houses, a promenade left free along the water
      for (const [q0, q1, yy, big] of [[rm + 9, r1 - 9, y, 0], [570, rm - 5, y2, 1]]) for (let r = q0; r < q1; ) { const d = 11 + 7 * R(); if (r + d > q1 + 2) break; for (let u = a0 + 5 / r; u < a1 - 5 / r; ) { const wide = 9 + 10 * R(), am = u + wide / 2 / r, x = sin(am) * (r + d / 2), z = cos(am) * (r + d / 2); u += (wide + (R() < .22 ? 6 : 1.2)) / r; if (u > a1 - 2 / r || R() < .1 || !clear(x, z, 8)) continue; if (L(x, z) > yy + 1.5) continue; B.push(x, yy, z, am + (R() - .5) * .12 + (R() < .3 ? PI / 2 : 0)); R() < .09 ? slim(B, R, 24 + 34 * R()) : house(B, R, wide * .96, d * .92, 6 + 8 * R() + big * 5 * R()); B.pop(); } r += d + (R() < .4 ? 6 : 2); }
      // a bridge over the canal, and trees along the water
      if (a + w < end) { const am = s * (a + w + g / 2), rr = lerp(rm, r1, .6), l = g * rr + 6; B.push(sin(am) * rr, y - .4, cos(am) * rr, am); const n = 8, th = 1.3; for (let i = 0; i < n; i++) { const x0 = (i / n - .5) * l, x1 = ((i + 1) / n - .5) * l, f = x => 2.6 * (1 - (2 * x / l) ** 2), b = x => f(x) - th - 2.2 * (2 * x / l) ** 2; B.quad([x0, f(x0), 3], [x1, f(x1), 3], [x1, f(x1), -3], [x0, f(x0), -3], M.pave); for (const e of [1, -1]) { const p = [[x0, b(x0), e * 3], [x1, b(x1), e * 3], [x1, f(x1) + 1, e * 3], [x0, f(x0) + 1, e * 3]]; e > 0 ? B.quad(...p, M.stone) : B.quad(p[1], p[0], p[3], p[2], M.stone); } } B.pop(); }
      B.wash(null); for (let i = 0; i < (lite ? 2 : 6); i++) { const u = lerp(a0 + .008, a1 - .008, R()), rr = r1 - 5 - 3 * R(); if (!clear(sin(u) * rr, cos(u) * rr, 6)) continue; B.push(sin(u) * rr, y, cos(u) * rr); oak(B, R, 6 + 5 * R()); B.pop(); }
      ctx.rocks.push([CX + sin((a0 + a1) / 2) * (r1 + 5), -1.5, CZ + cos((a0 + a1) / 2) * (r1 + 5), 6 + 6 * R(), .6, 40 + a * 90 | 0]); a += w + g; } }
    raised.push((x, z) => { const r = hypot(x - CX, z - CZ); if (r < 562 || r > 800) return; const a = atan2(x - CX, z - CZ); for (const q of F) if (a > q[0] && a < q[1] && r < q[2]) return r < q[4] ? q[5] : q[3]; });
    // up the slopes on both sides
    B.wash(TONE); for (let i = 0, n = 0, m = (o.slope ?? 760) * (lite ? .5 : 1); i < 9000 && n < m; i++) { const a = (R() < .5 ? -1 : 1) * (.46 + 1.0 * R()), r = 612 + 480 * R() ** 1.3, x = sin(a) * r, z = cos(a) * r, y = L(x, z); if (y < 5 || y > 120 || !clear(x, z, 12)) continue; const w = 9 + 10 * R(), low = min(L(x + 7, z), L(x - 7, z), L(x, z + 7), L(x, z - 7)); if (y - low > 8 || low < 2 || !out.every(q => abs(q[0] - x) > 13 || abs(q[1] - z) > 13)) continue; out.push([x, z]); n++; B.push(x, y + .6, z, a + (R() - .5) * .8); B.box(0, 0, w + 3, w + 3, low - y - 3, y - low + 3, S_.low, 1, M.pave); R() < .16 ? slim(B, R, 28 + 60 * R() ** 1.5) : house(B, R, w, 9 + 6 * R(), 6 + 9 * R()); B.pop(); }
    B.wash(null);
  }
  // Houses in what the terraces have left free.
  function infill(ctx, o) {
    const { B, lite } = ctx, R = rng(o.seed || 41), T_ = (ctx.taken || []).map(q => [q[0] - CX, q[1] - CZ, q[2]]), G = new Map(), key = (x, z) => (x >> 5) + ',' + (z >> 5); for (const q of T_) { const e = Math.ceil(q[2] / 32); for (let i = -e; i <= e; i++) for (let j = -e; j <= e; j++) { const k = key(q[0] + i * 32, q[1] + j * 32); G.has(k) || G.set(k, []); G.get(k).push(q); } }
    const free = (x, z, r) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of G.get(key(x + i * 32, z + j * 32)) || []) if (hypot(q[0] - x, q[1] - z) < q[2] * .9 + r) return false; return true; }; B.wash(TONE); let n = 0; const most = (o.count ?? 1500) * (lite ? .4 : 1);
    for (let r = 548; r > 150 && n < most; r -= 15) for (let a = -2.1; a < 2.1 && n < most; a += 15.5 / r) { const u = a + (R() - .5) * 4 / r, q = r + (R() - .5) * 4, x = sin(u) * q, z = cos(u) * q, w = 9 + 7 * R(); if (abs(x) < 34 && z > 0 || hypot(x / 268, z / 176) < 1 || A.TIERS.some(([e]) => abs(q - e) < 11) || hypot(x, z + CZ + 57) < 76) continue; if (R() < .12 || !free(x, z, w * .56)) continue; n++; B.push(x, A.tierY(q), z, u + (R() - .5) * .3 + (R() < .3 ? PI / 2 : 0)); if (R() < .10) { B.wash(null); oak(B, R, 8 + 6 * R()); B.wash(TONE); } else if (R() < .2) slim(B, R, 26 + 62 * R() ** 1.6); else house(B, R, w, 9 + 5 * R(), 7 + 9 * R() * R() + 4 * R()); B.pop(); }
    B.wash(null);
  }
  // Towers in a group on one foot. o: { height, seed, radius }
  function citadel(B, o = {}) { const R = rng(o.seed || 7), h = o.height || 150, r = o.radius || 46, n = o.count || 11; B.wash(TONE); B.lathe([[r * 1.1, -40], [r * 1.06, h * .10], [r * 1.08, h * .105, S_.roof3], [r * .8, h * .11, M.pave], [r * .78, h * .2], [r * .8, h * .205, S_.roof3], [0, h * .21, M.pave]], 22, S_.quay);
    for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * .82 * sqrt(i / n), hh = h * (1 - .62 * q / r) * (.72 + .4 * R()), y = h * (q < r * .7 ? .2 : .1); B.push(sin(a) * q, y, cos(a) * q, a + R()); B.tint(.8 + .4 * R()); const k = R(); k < .3 ? A.single(B, 'spire', { height: hh, seed: 9 + i + (o.seed || 7) }) : k < .55 ? bullet(B, { height: hh, ribs: 9 }) : k < .8 ? horn(B, hh, R() < .5 ? 1 : -1) : A.single(B, 'blades', { height: hh, seed: i + 3 }); B.tint(1); B.pop(); } B.wash(null); }
  function horn(B, h, s) { const N = 12, rings = []; for (let i = 0; i <= N; i++) { const t = i / N, e = 1 - t, w = h * (.012 + .13 * e ** .8), d = h * (.008 + .07 * e ** .7), x = h * .12 * (t * t - .4 * t); rings.push([[x, -d * .5], [x, d * .5], [x + w * .5, d], [x + w, d * .2], [x + w, -d * .2], [x + w * .5, -d]].map(([u, v]) => [s * u, h * t, v])); } B.skin(s > 0 ? rings : rings.map(r => r.slice().reverse()), j => j % 4 === 3 ? S_.roof3 : S_.blade2); }

  // ------------------------------------------------------------------ the guns
  const GUN = { r: 6.4, top: 2.2 };
  // y = 0 is where it stands; the gunners' floor is at tower + GUN.top. o: { tower, aim, damaged, seed }
  function gun(B, o = {}) {
    const t = o.tower || 0, d = clamp(o.damaged || 0, 0, 1), R = rng(o.seed || 21), [turn, up] = o.aim || [0, .3], { r, top } = GUN, soot = 1 - .72 * d;
    if (t) { B.lathe([[r * 1.12, -8], [r * .98, 1], [r * 1.02, 1.2, S_.roof3], [r * 1.02, 2, S_.roof3], [r * .92, 2.2], [r * .84, t * .72], [r * .92, t * .74, S_.roof3], [r * .92, t * .78, S_.roof3], [r * .9, t * .8], [r * 1.12, t, M.bronze]], 20, [M.stone[0], 0, .76, .3]); for (let i = 0; i < 10; i++) { B.push(0, 0, 0, i / 10 * 2 * PI); B.blade([[r * .8, t * .66], [r * 1.2, t], [r * .8, t]], .8, M.bronze, S_.brass); B.pop(); } }
    // the mount: a round floor with a broken wall round it, open at the back
    B.push(0, t, 0); B.tint(lerp(1, .55, d)); B.lathe([[r * 1.16, t ? 0 : -5], [r * 1.12, top - .5], [r * 1.2, top - .4, S_.roof3], [r * 1.2, top, S_.roof3], [0, top, M.pave]], 28, S_.plinth);
    for (let i = 0; i < 14; i++) { const a = -2.35 + i / 13 * 4.7; if (d > .3 && R() < d * .5) continue; B.push(sin(a) * r * 1.08, top, cos(a) * r * 1.08, a); B.box(0, 0, i % 2 ? 2.1 : 2.6, .8, 0, i % 2 ? 1.5 : 1.05, S_.low, .96, S_.roof3); B.pop(); }
    B.lathe([[3.5, top - .1], [3.4, top + .35, S_.steel], [3.05, top + .45, S_.brass], [2.9, top + .8, S_.steel], [0, top + .82, S_.steel]], 24, S_.brass);
    // the gun on its pivot. Hit hard, it is thrown off and lies beside the mount
    const off = ss(.68, .9, d), piv = 3.35, tip = off > .5; let m = tip ? moved(r * 1.35, .5 - (t ? t * .0 : 0), 1).multiply(rotZ(-1.75)).multiply(new T.Matrix4().makeRotationY(turn + 1)) : new T.Matrix4().makeRotationY(turn + d * .9 * (R() - .5)).multiply(rotZ(d * .28)); B.tint(soot);
    turned(B, m, () => {
      for (const s of [-1, 1]) { B.push(s * 1.45, 0, 0); B.blade([[-1.9, top + .7], [1.7, top + .7], [1.0, top + 2.2], [.62, top + piv - .3], [-.62, top + piv - .3], [-1.2, top + 2]], .34, S_.gunmetal, S_.brass); B.pop(); turned(B, moved(s * 1.8, top + piv - .75, 0).multiply(rotZ(PI / 2)), () => B.lathe([[.0, -.35], [.62, -.35, S_.brass], [.62, .35, S_.brass], [0, .35, S_.brass]], 10, S_.brass)); }
      turned(B, moved(0, top + piv - .75, 0).multiply(rotX(-lerp(up, -.32, tip ? 0 : ss(.25, .7, d)))), () => {
        // the housing: a fluted drum with collars, as the palace's pipes have, and a point behind
        along_z(B, 0, 0, -4.3, [[0, 0], [.34, .55, S_.brass], [.95, 1.1, S_.brass], [1.06, 1.3], [1.06, 2.9], [1.34, 3.0, S_.brass], [1.34, 3.4, S_.brass], [1.12, 3.5], [1.12, 5.0], [1.46, 5.15, S_.brass], [1.46, 5.6, S_.brass], [1.0, 5.8, S_.brass], [0, 5.8]], 18, S_.gunmetal);
        for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + PI / 6; B.push(0, 0, 0); turned(B, rotZ(a), () => B.blade([[-2.9, 1.0], [-1.4, 1.5], [.7, 1.62], [.7, 1.0]], .16, S_.brass)); B.pop(); }
        for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + .2, bend = d > .45 && R() < d * .7 ? (R() - .5) * 2.4 * d : 0, l = d > .5 && R() < d * .4 ? 3 + 2 * R() : 7.0, x = cos(a) * .76, y = sin(a) * .76; if (bend) B.tube([[x, y, 1.2], [x, y, 3.2], [x + bend * .25, y - abs(bend) * .2, 5.4], [x + bend, y - abs(bend) * .7, 1.2 + l]], .27, 7, S_.barrel); else along_z(B, x, y, 1.2, [[.30, 0], [.25, l - 1.1], [.36, l - 1.0, S_.brass], [.36, l - .7, S_.brass], [.28, l - .6], [.40, l, S_.brass], [.24, l, S_.brass], [.2, l - .8, S_.char], [0, l - .8, S_.char]], 10, S_.barrel); }
        along_z(B, 0, 0, 1.2, [[.34, 0], [.3, 5.4], [.42, 5.5, S_.brass], [0, 7.4, S_.brass]], 6, S_.gunmetal, { flat: true }); for (const z of d > .6 ? [2.4] : [2.4, 4.6]) along_z(B, 0, 0, z, [[0, 0], [1.02, 0], [1.2, .12, S_.brass], [1.2, .42, S_.brass], [1.02, .54], [0, .54]], 18, S_.gunmetal);
        for (const s of [-1, 1]) turned(B, moved(s * 1.75, .1, -1.9).multiply(rotZ(PI / 2)), () => B.lathe([[0, -.62], [.7, -.62, S_.brass], [1.05, -.5, S_.gunmetal], [1.12, -.4, S_.brass], [1.12, .4, S_.brass], [1.05, .5], [.7, .62, S_.brass], [0, .62]], 16, S_.gunmetal));
        // the shield: upright leaves of bronze edged with gold, tallest beside the barrels, as the city's blades are
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const a = s * (.44 + i * .25), h = 2.7 - i * .42; if (d > .5 && R() < d * .4) continue; B.push(sin(a) * 3.0, -1.35, cos(a) * 3.0 - 1.2, a + PI / 2); B.blade([[-.44, 0], [.44, 0], [.50, h * .62], [s * -.16, h + .7], [-.50, h * .62]], .14, i % 2 ? M.bronze : S_.gunmetal, S_.brass); B.pop(); }
        B.box(0, -3.9, 1.5, 1.2, -1.15, .3, S_.steel); for (const s of [-1, 1]) B.box(s * .55, -3.5, .16, 1.4, -.5, .16, S_.brass);
      });
    });
    B.tint(1); B.pop();
  }

  // ------------------------------------------------------------------ breaking things
  // Everything built is one list of triangles. Near a wound they are cut smaller and smaller, those inside it are left out, and what remains round it is
  // bent, blackened and given a dark inner side, so that the edge has a thickness. The city underneath keeps its own shapes and material.
  const N_ = 14;
  function tear(B, wounds) {
    if (!wounds.length) return; const { p, n, u, c, a } = B.raw, work = [], count = p.length / 9; let w = 0;
    const get = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], n[i * 3], n[i * 3 + 1], n[i * 3 + 2], u[i * 2], u[i * 2 + 1], c[i * 3], c[i * 3 + 1], c[i * 3 + 2], a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
    for (let t = 0; t < count; t++) { const o = t * 9, x = [p[o], p[o + 3], p[o + 6]], y = [p[o + 1], p[o + 4], p[o + 7]], z = [p[o + 2], p[o + 5], p[o + 8]], near = wounds.filter(q => max(...x) > q.box[0] && min(...x) < q.box[3] && max(...y) > q.box[1] && min(...y) < q.box[4] && max(...z) > q.box[2] && min(...z) < q.box[5]);
      if (near.length) { work.push([get(t * 3), get(t * 3 + 1), get(t * 3 + 2), near]); continue; }
      if (w !== t) for (let i = 0; i < 9; i++) { p[w * 9 + i] = p[o + i]; n[w * 9 + i] = n[o + i]; c[w * 9 + i] = c[o + i]; a[w * 9 + i] = a[o + i]; if (i < 6) u[w * 6 + i] = u[t * 6 + i]; } w++; }
    p.length = n.length = c.length = a.length = w * 9; u.length = w * 6;
    const put = v => { p.push(v[0], v[1], v[2]); n.push(v[3], v[4], v[5]); u.push(v[6], v[7]); c.push(v[8], v[9], v[10]); a.push(v[11], v[12], v[13]); }, mid = (A_, C_) => { const o = new Array(N_); for (let i = 0; i < N_; i++) o[i] = (A_[i] + C_[i]) / 2; o[11 + 2] = A_[13]; return o; }, len = (A_, C_) => hypot(A_[0] - C_[0], A_[1] - C_[1], A_[2] - C_[2]);
    const cut = new Set(), kept = [], ek = (A_, C_) => { const f = v => round(v * 8); return f(A_[0] + C_[0]) + '|' + f(A_[1] + C_[1]) + '|' + f(A_[2] + C_[2]); };
    const finish = (v, q, f) => {   // soot, heat and bending at one point
      const o = v.slice(), [x, y, z] = v, high = clamp((y - q.c[1]) / q.reach, -1, 1.4), k = clamp(max(q.dark ? q.dark(x, y, z) : 0, exp(-max(0, f) / (q.soot * (1 + .7 * high))) * (1.02 + 1.0 * n3(x * .07, y * .05, z * .07) + .8 * n3(x * .4, y * .3, z * .4)) * 1.25), 0, 1) * q.black * ss(q.soot * 2.4, q.soot * 1.4, f);
      if (v[8] <= 1) { for (let i = 0; i < 3; i++) o[8 + i] = lerp(v[8 + i], [.020, .017, .015][i], k * .95); o[11] = v[11] * (1 - .8 * k); o[12] = lerp(v[12], .92, k); if (k > .4 && v[13] > 0) o[13] = 0; }
      if (q.dent) { const [sf, cf, deep, r] = q.dent, e = deep * exp(-(((x - q.c[0]) ** 2 + (y - q.c[1]) ** 2 + (z - q.c[2]) ** 2) / (r * r)) * 2.2) * (1 + 1.4 * n3(x * .12, y * .1, z * .12)); o[0] -= sf * e; o[2] -= cf * e; }
      if (q.bend && f < q.bend * 3) { const e = exp(-max(0, f) / q.bend) * q.bend * ss(q.bend * 3, q.bend, f), s = n3(x * .11, y * .09, z * .11) * 2.2; o[0] += e * (q.out[0] * (.35 + s) + n3(x * .13 + 9, y * .1, z * .13) * 1.2); o[1] += e * (n3(x * .1 + 5, y * .1, z * .1 + 3) - .15) * 1.1; o[2] += e * (q.out[1] * (.35 + s) + n3(x * .13 + 3, y * .1, z * .13 + 7) * 1.2); }
      return o; };
    const go = (A_, C_, D_, near, depth) => {
      const x = (A_[0] + C_[0] + D_[0]) / 3, y = (A_[1] + C_[1] + D_[1]) / 3, z = (A_[2] + C_[2] + D_[2]) / 3, l = [len(A_, C_), len(C_, D_), len(D_, A_)], L = max(...l), rr = L * .62; let f = 1e9, q = null; for (const e of near) { const v = e.f(x, y, z); if (v / e.reach < f / (q ? q.reach : 1) || !q) { f = v; q = e; } }
      if (f < -rr - q.rag * .5) return; if (f > rr + q.soot * 2.4) { put(A_); put(C_); put(D_); return; }
      const size = q.cuts && abs(f) < rr * .9 + q.rag * .12 ? q.fine : max(q.fine * 3, abs(f) * .8);
      if (L > size && depth < 18) { const i = l.indexOf(L); if (i === 0) { const m = mid(A_, C_); go(A_, m, D_, near, depth + 1); go(m, C_, D_, near, depth + 1); } else if (i === 1) { const m = mid(C_, D_); go(A_, C_, m, near, depth + 1); go(A_, m, D_, near, depth + 1); } else { const m = mid(D_, A_); go(A_, C_, m, near, depth + 1); go(m, C_, D_, near, depth + 1); } return; }
      const T3 = [A_, C_, D_]; if (f < 0) { for (let i = 0; i < 3; i++) cut.add(ek(T3[i], T3[(i + 1) % 3])); return; }
      const o = T3.map(v => finish(v, q, max(0, q.f(v[0], v[1], v[2])))); o.forEach(put); if (!q.cuts || f > q.inner) return;
      const back = o.map(v => { const e = v.slice(); for (let i = 0; i < 3; i++) { e[i] -= v[3 + i] * q.thick; e[3 + i] = -v[3 + i]; e[8 + i] = [.040, .033, .028][i]; } e[11] = 0; e[12] = .92; e[13] = 0; return e; }); for (const i of [0, 2, 1]) put(back[i]); if (f < q.fine * 2) kept.push([T3, o, back, q]); };
    for (const q of wounds) q.n = 0; for (const [A_, C_, D_, near] of work) { const b = p.length; go(A_, C_, D_, near, 0); near[0].n += (p.length - b) / 9 - 1; }
    window.ASGARD_WAR.cut = wounds.map(q => q.n);   // how many triangles each wound costs
    for (const [T3, o, back, q] of kept) for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (!cut.has(ek(T3[i], T3[j]))) continue; const hot = q.fire > .15 && n3(o[i][0] * .09, o[i][1] * .09, o[i][2] * .09) > .27, k = hot ? S_.ember : [[max(.03, min(1, T3[i][8]) * .45), max(.025, min(1, T3[i][9]) * .42), max(.02, min(1, T3[i][10]) * .4)], T3[i][11] * .6, .6, 0], g = V(o[j][0] - o[i][0], o[j][1] - o[i][1], o[j][2] - o[i][2]).cross(V(back[i][0] - o[i][0], back[i][1] - o[i][1], back[i][2] - o[i][2])).normalize().multiplyScalar(-1);
      for (const v of [o[j], o[i], back[i], o[j], back[i], back[j]]) put([v[0], v[1], v[2], g.x, g.y, g.z, 0, 0, ...k[0], ...k.slice(1)]); }
  }
  // broken stone, bent plates and pieces of pipe
  function chunk(B, R, s, k) { const q = Array.from({ length: 8 }, (_, i) => [((i & 1) - .5) * s * (.7 + .6 * R()), ((i >> 1 & 1) - .5) * s * (.45 + .5 * R()), ((i >> 2) - .5) * s * (.7 + .6 * R())]); turned(B, new T.Matrix4().makeRotationFromEuler(new T.Euler((R() - .5) * 1.3, R() * 6.3, (R() - .5) * 1.3)), () => { for (const [a, b, c, d] of [[4, 5, 7, 6], [1, 0, 2, 3], [5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4]]) B.quad(q[a], q[b], q[c], q[d], k); }); }
  function plate(B, R, s, k) { const n = 4, w = s * (.4 + .4 * R()), c = (.5 + 1.2 * R()) / s, P = i => { const a = (i / n - .5) * s * c; return [sin(a) / c, (1 - cos(a)) / c]; }; turned(B, new T.Matrix4().makeRotationFromEuler(new T.Euler((R() - .5) * 1.1, R() * 6.3, (R() - .5) * 1.4)), () => { for (let i = 0; i < n; i++) { const [x0, y0] = P(i), [x1, y1] = P(i + 1), e0 = w * (1 + .3 * (R() - .5)), e1 = w * (1 + .3 * (R() - .5)); B.quad([x0, y0, e0], [x1, y1, e1], [x1, y1, -e1], [x0, y0, -e0], k); B.quad([x1, y1 - .12, e1], [x0, y0 - .12, e0], [x0, y0 - .12, -e0], [x1, y1 - .12, -e1], S_.char); } }); }
  function tubePiece(B, R, r, l, k) { turned(B, new T.Matrix4().makeRotationFromEuler(new T.Euler(PI / 2 + (R() - .5) * .3, 0, R() * 6.3)).multiply(moved(0, -l / 2, 0)), () => { const arc = [0, 2 * PI * (.7 + .3 * R())]; B.lathe([[r, 0], [r * 1.02, l * .5], [r * .97, l]], 12, k, { arc }); B.lathe([[r * .94, l], [r * .94, 0]], 12, S_.char, { arc }); }); }
  // A heap round x, z: lower the further out. what: the surfaces it is made of; pipe: radius of the tubes among it
  function heap(ctx, x, z, rad, n, { what, pipe = 0, big = 3, pile = 2, seed = 1, dir = null, y = null, burn = 0 }) { const { B, ground } = ctx, R = rng(seed * 71 + 5); for (let i = 0; i < n; i++) { const q = R() ** .75, a = dir == null ? R() * 6.3 : dir + (R() - .5) * 2.4, px = x + sin(a) * q * rad, pz = z + cos(a) * q * rad, s = big * (.18 + .82 * R() ** 2.6) * (1 - .35 * q), g = y ?? ground(px, pz), k = what[R() * what.length | 0]; B.push(px, g + s * .18 + pile * (1 - q) ** 2 * R(), pz); B.tint(.35 + .5 * R()); const t = R(); if (pipe && t < .10) tubePiece(B, R, pipe * (.35 + .5 * R()), big * (1 + 1.4 * R()), k); else if (k[1] > .5 && t < .6) plate(B, R, s * 1.6, k); else burn && R() < burn * .2 ? chunk(B, R, .25 + .35 * R(), S_.ember) : chunk(B, R, s, k); B.tint(1); B.pop(); } }

  // What a list of damage comes to, on the city that is standing: wounds to cut, and what lies, burns and smokes there.
  function wreck(ctx, O) {
    const { B, ground, taken } = ctx, wounds = [], later = [], sources = ctx.sources = [], stone = [M.stone, S_.sand, S_.umber, M.bronze, S_.ash];
    (O.damage || []).forEach((q, i) => { try { wound(q, i); } catch (e) { console.error(`Asgard war: damage ${i + 1} could not be built (${e.message}). It is left out.`); } });
    function wound(q, i) {
      if (!q || typeof q !== 'object') return console.error(`Asgard war: damage ${i + 1} is not a description. It is left out.`);
      const s = clamp(q.severity ?? 1, 0, 1), seed = q.seed ?? i + 3; if (!(s > 0)) return; const fire = q.fire ?? ss(.3, 1, s), smoke = q.smoke ?? s, rag = (x, y, z, k, a) => (n3(x * k + seed * 7, y * k, z * k) * 2 + n3(x * k * 3.1, y * k * 3.1 + seed, z * k * 3.1) * .9) * a;
      const box = (x, y, z, rx, ry = rx, rz = rx) => [x - rx, y - ry, z - rz, x + rx, y + ry, z + rz], say = why => console.error(`Asgard war: damage ${i + 1} ${why}. It is left out.`);
      if (typeof q.target === 'string' && q.target.startsWith('gun:')) { const g = (O.guns || []).find(g => g.id === q.target.slice(4)); if (!g) return say(`has a gun nobody knows, "${q.target}"`); const y = (g.y ?? ctx.gunFoot[g.id]) + (g.tower || 0), k = g.scale || 1; if (s > .25) wounds.push({ c: [g.x, y, g.z], f: (x, yy, z) => hypot(x - g.x, (yy - y) * 1.6, z - g.z) * .6 + 1, reach: 14 * k, soot: 5 * k * s, black: .4 + .6 * s, cuts: false, fine: 1.4, rag: 0, box: box(g.x, y, g.z, 22 * k * s + 4) }); later.push(() => heap(ctx, g.x, g.z, 15 * k * s, 60 * s * k | 0, { what: [S_.plinth, S_.steel, M.bronze, S_.plinth], big: 1.7 * k, pile: .8, seed, burn: fire })); sources.push({ p: [g.x, y + 3 * k, g.z], r: 3.4 * k * (.5 + s), s, fire, smoke: smoke * .62, h: .55 }); return; }
      if (q.kind === 'scorch') { const [x, y, z] = q.at.length > 2 ? q.at : [q.at[0], ground(...q.at), q.at[1]], r = (q.radius || 22) * (.4 + .6 * s); wounds.push({ c: [x, y, z], f: (a, b, c) => max(.1, hypot(a - x, (b - y) * 1.4, c - z) - r * .42), reach: r, soot: r * .5, black: min(1, .35 + .75 * s), cuts: false, fine: 1.7, rag: 0, box: box(x, y, z, r * 1.9) }); later.push(() => heap(ctx, x, z, r * .9, 90 * s | 0, { what: stone, big: 1.7, pile: .4, seed, burn: fire })); if (fire > 0 || q.smoke) sources.push({ p: [x, y + 1, z], r: r * .3, s, fire, smoke: smoke * .5, h: .5 }); return; }
      if (q.kind === 'break') {
        let x, y, z, h, foot; if (q.at) { [x, y, z] = q.at; h = q.height || 80; foot = q.radius || 14; } else if (q.near && taken) { const near = taken.filter(t => t[4] > (q.least ?? 45)).map(t => [hypot(t[0] - q.near[0], t[1] - q.near[1]), t]).sort((a, b) => a[0] - b[0])[0]; if (!near) return say('finds no tower'); [x, z, foot, y, h] = near[1]; foot = max(foot, h * .2); } else return say('has no place');
        const top = y + h * (1.0 - .72 * s), lean = seed * 2.4, amp = h * .07 + 4, R = foot * 1.3; wounds.push({ c: [x, top, z], f: (a, b, c) => max(hypot(a - x, c - z) - R, top + (sin(lean) * (a - x) + cos(lean) * (c - z)) * .55 + rag(a, b * .4, c, .12, amp) - b), reach: h * .3, soot: h * .09 * (.6 + s), black: .9, cuts: true, fine: clamp(h * .014, .8, 2), rag: amp * .5, inner: h * .14, thick: .9, bend: 1.1, out: [sin(lean), cos(lean)], fire, box: [x - R - 1, top - h * .35 - amp, z - R - 1, x + R + 1, y + h * 1.45, z + R + 1] });
        const dir = q.falls ?? lean; later.push(() => { heap(ctx, x + sin(dir) * foot * .9, z + cos(dir) * foot * .9, foot * (1.2 + s), 130 * s | 0, { what: stone, big: clamp(h * .055, 2, 7), pile: h * .05 * s, seed, burn: fire, pipe: h * .03 }); }); sources.push({ p: [x, top - h * .02, z], r: clamp(h * .055, 3, 9) * (.6 + .4 * s), s, fire, smoke, h: 1 }); return; }
      // a breach: an uneven hole, wider than it is high, in the direction it was entered from
      let at = q.at, r = q.radius || 24, shape = q.shape || [1.25, .82, 1.5], face = q.facing ?? 0, pal = q.target === 'palace'; if (pal) { const x = q.x ?? -44; at = [CX + x, 64 + (q.up ?? 74), CZ + 104 * sqrt(max(0, 1 - (x / 214) ** 2 * .96)) - 2]; } if (!at) return say(`has no place${q.target ? ` and a target nobody knows, "${q.target}"` : ''}`); if (at.length < 3) at = [at[0], ground(...at), at[1]];
      const [x, y, z] = at, k = .28 + .72 * s, rx = r * shape[0] * k, ry = r * shape[1] * k, rz = r * shape[2] * k, sf = sin(face), cf = cos(face), mn = min(rx, ry), amp = mn * .30;
      if (q.floors ?? pal) { B.push(x, 0, z, face); for (let l = -2; l <= 2; l++) { const yy = y + l * 9.5 - 3; if (abs(yy - y) < ry * 1.25) B.box(0, -rz * .62 - 6, rx * 2.5, rz * 1.15, yy, 1.1, S_.umber, 1, S_.char); } for (let c = -3; c <= 3; c++) { B.push(c * rx * .36 + 2, y - ry * 1.4, -rz * .52 - (c & 1) * 5); B.lathe([[2.1, 0], [1.9, ry * 2.8]], 10, M.gold); B.pop(); } B.pop(); }
      wounds.push({ c: [x, y, z], f: (a, b, c) => { const dx = a - x, dz = c - z, u = dx * cf - dz * sf, w = dx * sf + dz * cf, e = hypot(u / rx, (b - y) / ry, w / rz); return (e - 1) * mn * (e > 1 ? 1.25 : 1) + rag(a, b, c, 2.4 / mn, amp); }, reach: ry, dark: (a, b, c) => { const dx = a - x, dz = c - z; return abs(dx * cf - dz * sf) < rx * 1.25 && abs(b - y) < ry * 1.3 ? (.62 + .33 * s) * ss(-rz * .2, -rz * .62, dx * sf + dz * cf) : 0; }, soot: mn * (.34 + .22 * s), black: .5 + .5 * s, cuts: true, fine: q.fine || clamp(mn * .085, .7, 2.4), rag: amp * .8, inner: mn * .45, thick: pal ? .7 : 1.1, bend: mn * (pal ? .10 + .07 * s : .06), out: [sf, cf], fire, box: box(x, y, z, max(rx, rz) * 2.6, ry * 3, max(rx, rz) * 2.6) });
      if (s < .3) { const w = wounds[wounds.length - 1], R0 = mn * 1.25; Object.assign(w, { cuts: false, dark: null, bend: 0, f: (a, b, c) => hypot(a - x, b - y, c - z) + .1, soot: mn * .55, fine: 1.0, dent: [sf, cf, mn * (.12 + .7 * s), R0] }); later.push(() => heap(ctx, x + sf * 6, pal ? CZ + 128 : z + cf * r * .4, r * .5, 40 * s | 0, { what: pal ? [M.gold, M.bronze] : stone, big: 2, pile: .3, seed })); if (smoke > .1) sources.push({ p: [x, y, z], r: mn * .3, s, fire: 0, smoke: smoke * .5, h: .6 }); return; }
      const metal = pal ? [M.gold, M.pipe, M.rose, M.bronze, M.pipe, S_.sand] : stone;
      later.push(() => {
        const R = rng(seed * 13 + 1); B.push(x, y, z, face);
        // tubes left hanging into the hole and bent out of the front
        if (pal) for (let j = 0, m = round(8 + 15 * s); j < m; j++) { const a = R() * 2 * PI, e = .92 + .2 * R(), px = cos(a) * rx * e, py = sin(a) * ry * e, up = py > 0 ? -1 : 1, l = ry * (.35 + .55 * R()), o = mn * (.15 + .5 * R()); B.tint(.35 + .5 * R()); B.tube([[px, py - up * 6, 1], [px, py, 2], [px + (R() - .5) * 4, py + up * l * .5, 2 + o * .5], [px + (R() - .5) * 11, py + up * l * .8, 3 + o]], (.7 + 1.6 * R() ** 2) * (.5 + .5 * s), 7, R() < .5 ? M.pipe : M.bronze); B.tint(1); }
        // light of the fire inside, on what is left of its floors
        if (fire > 0) for (let j = 0, m = round(26 * fire); j < m; j++) { B.push((R() - .5) * rx * 1.7, (R() * 4 - 2.4 | 0) * 9.5 - 1.6, -rz * (.25 + .6 * R())); chunk(B, R, .5 + 1.2 * R() ** 2, S_.ember); B.pop(); } B.pop();
        const spill = pal ? CZ + 128 : null; heap(ctx, x + sf * 6, pal ? spill : z + cf * r * .4, r * (pal ? 1.5 : 1.25) * k, (pal ? 330 : 130) * s | 0, { what: metal, pipe: pal ? 7 : 0, big: r * (pal ? .26 : .2) * k, pile: r * .32 * k, seed, dir: face, burn: fire }); });
      sources.push({ p: [x + sf * rz * .1, y + ry * .2, z + cf * rz * .1], r: mn * .5, s, fire, smoke, h: pal ? 1.5 : .9, wide: rx * .7, low: ry * 1.12, face, breach: true });
    }
    ctx.wounds = wounds; if (wounds.length) tear(B, wounds); later.forEach(f => f());
  }

  // ------------------------------------------------------------------ smoke and fire: one draw for all of it, lit by the scene's own sun
  function burn(ctx, O) {
    const { S, sources, lite } = ctx, sm = { amount: 1, drift: [.62, .16], height: 1, tone: .095, ...O.smoke }, heat = O.fire ?? 1; if (!sources || !sources.length) return; const few = lite ? .5 : 1, k = K.fx.billows.maker(rng(88), few), R = rng(5), E = []; let lamps = 0;
    const moving = K.still === false, live = moving && k.moving(91); ctx.S.warSources = sources;
    for (const q of sources) { const [x, y, z] = q.p, a = q.smoke * sm.amount, f = q.fire * heat;
      if (a > .02) { const H = 230 * q.h * sm.height * (.45 + .55 * q.s) * min(1.35, .6 + .4 * sm.amount), n = round((26 + 40 * q.h) * min(1.8, .45 + .55 * a)), o = { tone: sm.tone, pale: sm.tone * 2.9, a: min(.9, .40 * (.5 + .5 * a) + .04), hot: 0, curl: .34, life: 26 }, d = [sm.drift[0] * H, H, sm.drift[1] * H], s0 = q.r * 2.3, s1 = 36 + H * .34; live ? E.push(live.plume(q.p, d, s0, s1, n, o)) : k.plume(q.p, d, s0, s1, n, o); }
      if (f > .03) { const w = q.wide || q.r * 1.2; if (live) E.push(live.flame([x, y - q.r * .5, z], w, w * .6, q.r * 2, round(16 * q.s * f), q.r * .8)); else for (let c = 0, m = max(1, round((q.breach ? 4 : 3) * min(1.8, f))); c < m; c++) {   // a few tongues, each broad at its foot. In a breach they stand on its lower edge
          const bx = x + ((c + .2 + .6 * R()) / m - .5) * 1.8 * w, bz = z + (q.breach ? -q.r * .15 * R() : (R() - .5) * w), by = y - (q.breach ? q.low * (1 - .35 * ((bx - x) / w) ** 2) : q.r * .7), h = q.r * (q.breach ? .9 : 1.5) * (.6 + .7 * R()), v = q.r * (q.breach ? .32 : .72) * (.7 + .5 * R()); for (let i = 0; i < 14; i++) { const u = (i / 13) ** 1.25; k.put([bx + (R() - .5) * v * (1 - .7 * u) + u * u * h * .3, by + u * h * .8, bz + (R() - .5) * v * .8], v * (1.5 - .8 * u) * (.8 + .4 * R()), .06, .9 * (1 - .5 * u), clamp(.84 - u * .55 - R() * .16, .25, 1)); } }
        if (lamps < 4 && f > .5) { lamps++; const l = K.lamp('fire', '#ff9a50', 1.2 * min(1.6, f), 26 + q.r * 5, 1.8); l.position.set(x + (q.face == null ? 0 : sin(q.face) * q.r), y + q.r * .4, z + (q.face == null ? 0 : cos(q.face) * q.r)); S.add(l); } } }
    for (const p of k.puffs) if (p.heat < .2) { p.c = [p.c[0] * 1.08, p.c[1] * .97, p.c[2] * .88]; }   // brown rather than grey
    const hem = S.hemiLight, o = { name: 'Smoke of the attack', sky: hem.color.clone().multiplyScalar(hem.intensity * 1.5), low: hem.groundColor.clone().multiplyScalar(hem.intensity * 1.4), reach: 120, step: 4, near: true, relief: .62, fireGain: 1 }; if (live ? E.length : k.puffs.length) { const m = live ? K.fx.billows.play(S, E, o) : K.fx.billows(S, k.puffs, o); m.userData.keep = true; m.userData.dry = true; }
  }
  // The golden dome. Off unless asked for: see the top of this file.
  function shield(ctx, o) { const { S } = ctx, m = K.mat.shader({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { k: { value: o.strength }, t: { value: 0 }, cxT: { value: CRYSTAL.noise() } }, vertexShader: 'varying vec3 vP, vN, vE; void main() { vP = position; vN = normalize( normalMatrix * normal ); vec4 q = modelViewMatrix * vec4( position, 1. ); vE = normalize( -q.xyz ); gl_Position = projectionMatrix * q; }',
    fragmentShader: `varying vec3 vP, vN, vE; uniform float k, t; ${CRYSTAL.NOISE} void main() { float e = pow( 1. - abs( dot( normalize( vN ), normalize( vE ) ) ), 2.2 ), n = cxF( vP * .02 + vec3( 0., - t * .1, 0. ), 4 ), l = smoothstep( .05, .0, abs( n - .5 ) ); gl_FragColor = vec4( vec3( 1.5, .86, .28 ) * ( .5 + e + l ), clamp( ( .07 + .55 * e + .16 * l ) * k, 0., .9 ) );
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` }); m.userData.nycFx = 1; const g = new T.Mesh(new T.SphereGeometry(o.radius || 330, 64, 24, 0, PI * 2, 0, PI / 2), m); g.position.set(CX, 40, CZ); g.scale.y = (o.height || 720) / (o.radius || 330); g.renderOrder = 7; g.name = 'Golden dome (unverified)'; g.userData.keep = g.userData.dry = true; S.add(g); S.up(t => { m.uniforms.t.value = t; }); }

  // ------------------------------------------------------------------ the types of prop, and the layout
  const ty = ASGARD.types, deck = (ctx, p, r, y) => ctx.raised.push((x, z) => hypot(x - p.x, z - p.z) < r ? y : undefined);
  const inTone = (ctx, f) => { ctx.B.wash(TONE); f(); ctx.B.wash(null); };
  ty.bladeTower = (ctx, o, p, at) => at(() => inTone(ctx, () => blade(ctx.B, o))); ty.mole = (ctx, o, p, at) => { at(() => inTone(ctx, () => mole(ctx.B, o))); deck(ctx, p, (o.radius || 58) * p.scale, p.y + (o.top || 9) * p.scale); const R = rng(o.seed || 77), r = (o.radius || 58) * p.scale; for (let i = 0; i < 7; i++) { const a = R() * 6.3; ctx.rocks.push([p.x + sin(a) * (r + 6), -2, p.z + cos(a) * (r + 6), 4 + 5 * R(), .7, 60 + i]); } };
  ty.quarters = (ctx, o, p, at) => at(() => quarters(ctx, o)); ty.infill = (ctx, o, p, at) => at(() => infill(ctx, o)); ty.citadel = (ctx, o, p, at) => at(() => citadel(ctx.B, o)); ty.bullet = (ctx, o, p, at) => at(() => inTone(ctx, () => bullet(ctx.B, o))); ty.ribdome = (ctx, o, p, at) => at(() => inTone(ctx, () => ribdome(ctx.B, o))); ty.planter = (ctx, o, p, at) => at(() => inTone(ctx, () => planter(ctx.B, o)));
  ty.gun = (ctx, o, p, at) => { (ctx.gunFoot ??= {})[o.id] = p.y; at(() => inTone(ctx, () => gun(ctx.B, o))); deck(ctx, p, GUN.r * p.scale, p.y + ((o.tower || 0) + GUN.top) * p.scale); };

  const polar = (a, r) => [CX + sin(a) * r, CZ + cos(a) * r];
  // The film's city as props over the default ones. keep: places for the guns, left free of houses
  function film(l, keep) {
    const take = new Set(['gate', 'pylon-1', 'floating']), P = l.props = l.props.filter(q => !take.has(q.id)), add = (id, type, x, z, options = {}, more = {}) => P.push({ id, type, x, z, options, ...more }), local = keep.map(([x, z, r]) => [x - CX, z - CZ, r]);
    const domes = [[.27, 520, 27], [-.44, 516, 30], [-.83, 470, 24], [.95, 505, 32], [-.18, 392, 22]].map(([a, r, R]) => [...polar(a, r), R]), bullets = [[-.31, 496, 92], [.40, 480, 118], [.445, 500, 84], [-.60, 440, 134], [-.64, 462, 98], [.13, 512, 58], [-.12, 508, 64], [.74, 420, 126]].map(([a, r, h]) => [...polar(a, r), h]), cits = [[-1.02, 690, 190, 58], [1.0, 712, 215, 64], [-.78, 392, 150, 40], [.60, 372, 165, 42], [1.28, 900, 170, 60], [-1.3, 880, 160, 60]].map(([a, r, h, w]) => [...polar(a, r), h, w]);
    const city = P.find(q => q.id === 'city'); if (city) city.options = { ...city.options, count: 470, tone: TONE, tree: (B, R, s) => oak(B, R, s * 1.5), keep: [...local, ...domes.map(q => [q[0] - CX, q[1] - CZ, q[2] * 1.2]), ...bullets.map(q => [q[0] - CX, q[1] - CZ, q[2] * .17]), ...cits.map(q => [q[0] - CX, q[1] - CZ, q[3] * 1.1])] };
    for (const [s, n] of [[-1, 'left'], [1, 'right']]) { add('mole-' + n, 'mole', s * 84, 86, { side: s, seed: 70 + s }, { y: 0 }); add('blades-' + n, 'bladeTower', s * 52, 98, { side: s, seed: 11 + s }, { y: 9 }); }
    add('quarters', 'quarters', CX, CZ, { keep: [...local, [0, 606, 84], ...cits.map(q => [q[0] - CX, q[1] - CZ, q[3] * 1.12])] }, { y: 0 }); add('infill', 'infill', CX, CZ, {}, { y: 0 });
    domes.forEach(([x, z, r], i) => add('dome-' + (i + 1), 'ribdome', x, z, { radius: r })); bullets.forEach(([x, z, h], i) => add('bullet-' + (i + 1), 'bullet', x, z, { height: h })); cits.forEach(([x, z, h, r], i) => add('citadel-' + (i + 1), 'citadel', x, z, { height: h, radius: r, seed: 5 + i * 3 }));
    for (const [i, [a, r]] of [[-.27, 420], [.22, 414], [.52, 540]].entries()) { const [x, z] = polar(a, r); add('garden-' + (i + 1), 'planter', x, z, { width: 46, steps: 3, rise: 5, depth: 9, seed: 4 + i }, { ry: a }); }
  }
  function layout(O = {}) {
    return l => {
      const guns = (O.guns || []).map(g => ({ ...g })); for (const q of O.damage || []) if (typeof q?.target === 'string' && q.target.startsWith('gun:')) { const g = guns.find(g => g.id === q.target.slice(4)); if (g) g.damaged = max(g.damaged || 0, clamp(q.severity ?? 1, 0, 1)); }
      if (O.film !== false) film(l, guns.map(g => [g.x, g.z, 10 * (g.scale || 1)])); else { const c = l.props.find(q => q.id === 'city'); if (c && guns.length) c.options = { ...c.options, keep: guns.map(g => [g.x - CX, g.z - CZ, 10 * (g.scale || 1)]) }; }
      guns.forEach((g, i) => { g.id ??= 'gun-' + (i + 1); l.props.push({ id: g.id, type: 'gun', x: g.x, z: g.z, ...(g.y == null ? {} : { y: g.y }), ry: g.ry || 0, scale: g.scale || 1, options: { id: g.id, tower: (g.tower || 0) / (g.scale || 1), aim: g.aim, damaged: g.damaged, seed: 20 + i } }); });
      const air = {}; for (const [n, a] of Object.entries(O.air || {})) air[n] = { figure: null, ...a, ry: a.heading || 0 };
      const rest = {}; for (const k of ['props', 'bridge', 'broken', 'bifrost']) if (O[k]) rest[k] = O[k];
      const mixed = Object.keys(rest).length || O.slots ? mix(l, { ...rest, slots: O.slots }) : l; mixed.slots = { ...mixed.slots, ...air }; mixed.light = { ...mixed.light, day: O.film === false ? 0 : 1, ...O.light };
      mixed.before = ctx => wreck(ctx, { ...O, guns }); mixed.after = ctx => { plant(ctx, ctx.wounds || []); burn(ctx, O); if (O.shield?.strength > 0) shield(ctx, O.shield); return O.after?.(ctx); }; mixed.war = { ...O, guns }; return mixed;
    };
  }
  // the same rules as ASGARD.layout, over a layout that is already changed
  function mix(l, o) { for (const k of ['bridge', 'broken', 'bifrost']) if (o[k]) l[k] = { ...l[k], ...o[k] }; for (const q of o.props || []) { const i = l.props.findIndex(p => p.id === q.id); if (q.remove) { if (i >= 0) l.props.splice(i, 1); } else if (i >= 0) l.props[i] = { ...l.props[i], ...q, options: { ...l.props[i].options, ...q.options } }; else l.props.push(q); } for (const k in o.slots || {}) { if (o.slots[k] === null) delete l.slots[k]; else l.slots[k] = { ...(l.slots[k] || { figure: null }), ...o.slots[k] }; } return l; }

  function along(points, o = {}) { const c = new T.CatmullRomCurve3(points.map(q => V(...q))), n = o.n || 3, out = {}; for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5, p = c.getPointAt(t), d = c.getTangentAt(t), e = c.getTangentAt(min(1, t + .04)), s = (i % 2 ? 1 : -1) * (i ? 1 : 0) * (o.side || 0), turn = atan2(d.x * e.z - d.z * e.x, d.x * e.x + d.z * e.z); out[(o.name || 'air') + (i + 1)] = { x: p.x + d.z * s, y: p.y + (o.spread || 0) * ((i * .618) % 1 - .5), z: p.z - d.x * s, heading: atan2(d.x, d.z), pitch: asin(clamp(d.y, -1, 1)), bank: clamp(turn * 6, -1.1, 1.1) + (o.bank || 0), size: o.size, what: o.what, figure: null }; } return out; }
  // Settings for a city on fire from end to end. See the recipe at the top.
  function burning(k = 1) { const R = rng(17), damage = [{ target: 'palace', x: -44, up: 74, severity: k, radius: 28 }, { target: 'palace', x: 92, up: 30, severity: .8 * k, radius: 20 }, { target: 'palace', x: 26, up: 190, severity: .7 * k, radius: 24 }]; for (const [a, r] of [[-.6, 440], [.4, 480], [-.31, 496], [.74, 420], [-.9, 420], [.62, 430], [-.5, 470], [.3, 380], [1.0, 440]]) damage.push({ kind: 'break', near: polar(a, r), severity: k * (.55 + .4 * R()) }); for (let i = 0; i < 9; i++) { const a = (i - 4) * .19 + .05; damage.push({ kind: 'scorch', at: polar(a, 480 - 150 * R()), radius: 30, severity: k, fire: k, smoke: .8 * k }); } for (const a of [-.35, .3, .7]) { const [x, z] = polar(a, 564); damage.push({ kind: 'breach', at: [x, 16, z], facing: a, radius: 15, severity: k }); } return { damage, fire: 1 + .8 * k, smoke: { amount: .8 + .3 * k, tone: .21 }, light: { day: 1, colour: '#ff9a58', strength: 1.9, sky: .34, look: { grade: { sat: 1.05, con: 1.12, gain: [1.04, .95, .88], lift: [.008, .004, .004] } } } }; }

  window.ASGARD_WAR = { layout, along, burning, polar, GUN, SURFACES: S_, parts: { gun, blade, mole, house, bullet, ribdome, planter, citadel, oak, tear } };
})();
