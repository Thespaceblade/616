// 616 | The Convergence at Greenwich (Thor: The Dark World, 2013), laid over the set londonGreenwich (scenes/london.js).
// The moment: the Dark Elves' ship has come up out of the Thames and stopped in the lower Grand Square, the worlds are lining up
// overhead, and Thor faces Malekith in the upper square between the colonnades.
// londonGreenwich calls LONDON.events.greenwich at the end of its own make, and only if this file is loaded. Without it the place is as it was.
// Everybody but Thor is from core/cast-darkworld.js, the ship from core/ships-darkworld.js; a page without those files has their places empty.
//
// Everything that can be set is in LONDON.greenwichEvent, before the place is built:
//   on       false: leave the place alone
//   set      amounts, 0 for none: ground (torn-up earth and paving), water (what the Thames does), dust, open (the openings, 0 shut to 1),
//            distort (bent air round the openings and the ship), drift (rubble leaving the ground), overcast (true: the film's grey sky; false: the place's own; or weights as in LOOK.WHEN),
//            wet (paving after rain, 0 dry to 1), damage (the hits below),
//            aether (the red vapour round Malekith, only when he is there)
//   slots    who and what stands where, see below. { thor: { x: 10 } } changes one value and keeps the rest
//   sky      the openings overhead, a list for PORTALS.align (core/portals.js); near: the one low in the square, for PORTALS.open
//   hits     where a blow broke the upper square: [{ x, z, r, depth, power, stone }], r in metres to the rim of the hole. power 0 to 1; set.damage scales them all;
//            stone: true breaks paving, false tears turf (left out: whichever lies there)
//   vehicles road vehicles from core/cars.js, thrown about: [{ kind, x, z, y?, ry, rx, rz, wreck, dirt, col }], y above the ground there; a wrong entry is left out
//   cams     places to stand, picked by LONDON.spot; main is the first view, tall the one for a phone held upright
// After it is built: LONDON.greenwichEvent.live.set({ open, distort, drift }) moves those three at once.
//
// Slots: { x, z, y?, ry?, scale?, figure }  metres; y is the ground there when left out; ry 0 faces +z. figure(S, slot) returns an Object3D,
// +y up, facing +z, its origin on the ground between the feet; null leaves the slot empty. Nothing else has to change when one is filled.
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, atan2, floor, exp, sqrt } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const clamp = (x, a, b) => max(a, min(b, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  // The College's own directions: u runs up its axis from the river to the Queen's House, v across it to the east. The axis itself is v = 45.7.
  const EU = [.477, .879], EV = [.879, -.477], AX = 45.7, at = (u, v = AX) => ({ x: u * EU[0] + v * EV[0], z: u * EU[1] + v * EV[1] }), uv = (x, z) => [x * EU[0] + z * EU[1], x * EV[0] + z * EV[1]];
  const UP = atan2(EU[0], EU[1]), DOWN = UP + PI, WALL = -126, pt = (u, v, y) => { const p = at(u, v); return [p.x, y, p.z]; };      // UP: facing the Queen's House; DOWN: facing the river; WALL: the river wall

  const CONF = {
    on: true,
    set: { ground: 1, water: 1, dust: 1, open: 1, distort: 1, drift: 1, wet: 1, damage: 1, aether: 1, overcast: true },
    slots: {
      // The Dark Elves' ship (the film's crew called it the Ark). Upright: a long dark tapering shaft that widens upward, four wide arms like a cross
      // near the top with thin masts on them, red light in slits. It came across the river from the north and stopped here, so +z is the way it was going.
      // size, metres: height; span of the arms over their masts; shaft, the width below the arms; foot, the width and depth where it stands. No size was ever
      // published: these were judged from stills against the College. The trench, the banks, the water, the dust, the shade and the bent air are all worked out
      // from x, z, ry, size and scale here. glow is the red light it throws on the ground (0 none). The shade, the glow and its bent air come with the figure only.
      ship: { ...at(-101), y: -6.6, ry: UP, size: { height: 260, span: 195, shaft: 33, foot: 17 }, glow: 1, figure: null },
      // Thor, armoured, with Mjolnir. The nearest suit 616 has, adapted: see EVENT.thor below, the one place to change him.
      thor: { ...at(65.2, 44.9), ry: DOWN - .42, figure: null },
      // Malekith, king of the Dark Elves: white hair in long braids, pale face burned black down his right side, black and silver plate, a long dark coat. Standing,
      // arms a little out from the sides, about 1.9 m. In the film the Aether, a dark red vapour, comes off his hands here: it belongs with his figure.
      malekith: { ...at(51, 46.3), ry: UP, figure: null },
      // Dark Elf soldiers: white masks with round eyes, black plate, long rifles. They come up from the ship behind him.
      elf1: { ...at(38, 39.5), ry: UP + .1, figure: null }, elf2: { ...at(34.5, 50.5), ry: UP - .12, figure: null }, elf3: { ...at(28, 35), ry: UP + .2, figure: null }, elf4: { ...at(25, 56), ry: UP - .1, figure: null },
      // Jane Foster and Erik Selvig, with the hand-held device that opens and shuts the openings. Both are at the College in this fight and use its buildings and
      // colonnades for cover; that they stand at this bay is a choice made here, not read off a still.
      jane: { ...at(45.2, 64.3), y: 1.75, ry: DOWN + .7, figure: null }, selvig: { ...at(46.4, 65.6), y: 1.75, ry: DOWN + .6, figure: null },
    },
    // The film's makers say Thor comes down here in a short arc, "lands crashing into a car", and the ground breaks under the hammer; and that cars went through the
    // openings with the fighters. Which cars, and where they lie, is judged. The previsualisation of the fight has paving slabs thrown up round the two of them.
    hits: [{ ...at(57.6, 45.9), r: 2.3, depth: .55, power: 1 }, { ...at(48.2, 38.2), r: 2.9, depth: .5, power: 1 }, { ...at(44.2, 53), r: 1.7, depth: .35, power: .8 }],
    vehicles: [
      { kind: 'sedan', ...at(48.2, 38.2), y: .02, ry: UP + .75, rx: .1, rz: -.09, wreck: .72, dirt: .3, col: '#27466e' },              // the one he came down on
      { kind: 'compact', ...at(44.2, 53), y: .72, ry: UP - 1.05, rx: .05, rz: -1.62, wreck: .5, dirt: .25, col: '#8c2420' },         // dropped through the low opening, on its side, roof to the square: the simplest car model has no underside
      { kind: 'van', ...at(6, 33.5), y: .02, ry: DOWN + .5, rx: 0, rz: .05, wreck: .6, dirt: .5, col: '#c9ccca' },
    ],
    // The other worlds, lined up over the ship and turned to face the square: along, side and up are metres from the first of them.
    sky: { at: pt(-153, 206, 200), dir: [.115, .919, -.377], face: pt(40, 46, 0), far: 2.2, bend: 1, edge: { width: .1, rough: .55, wisps: .5 },
      list: [{ view: 'green', radius: 63, air: .08 }, { along: 166, side: 65, up: 72, view: 'fire', radius: 36, air: .08, edge: { col: '#d9d4cf' } }, { along: 263, view: 'night', radius: 31, air: .18 }, { along: 146, side: -82, up: -72, view: 'ice', radius: 57, air: .14 }] },
    // One low in the square, big enough to fall through, with the clear skin the film's openings have.
    near: { ...at(41, 55.2), y: 4.5, ry: UP - .5, radius: 2.5, view: 'waste', level: true, film: .8, push: [.1, -.1, .3], bend: 1, far: 2.4, edge: { width: .09, rough: .7, wisps: .5 }, seed: 5 },
    cams: {
      main: { p: pt(79, 45.3, 2.6), t: pt(21, 48.3, 18), fov: 74 }, tall: { p: pt(79, 45.2, 2.8), t: pt(20, 50, 20), fov: 88 },
      thor: { p: pt(60.2, 46.4, 2.5), t: pt(65.2, 44.9, 2.62), fov: 46 }, ship: { p: pt(-58, 37, 1.5), t: pt(-100, 46.6, 14), fov: 72 }, square: { p: pt(45, 45.6, 3), t: pt(65, 45.5, 3.8), fov: 46 }, colonnade: { p: pt(41.2, 66.6, 3.5), t: pt(46, 64.4, 3.1), fov: 64 },
      wreck: { p: pt(59.6, 43.6, 3.1), t: pt(48.6, 43.8, .9), fov: 66 },
      sky: { p: pt(24, 47, 3), t: pt(-20, 67, 42), fov: 70 }, river: { p: pt(-345, 128, 34), t: pt(-100, 48, 90), fov: 62, eye: 0 }, wake: { p: pt(-196, 86, 14), t: pt(-92, 44, 4), fov: 58, eye: 0 }, air: { p: pt(-8, 45.7, 52), t: pt(-100, 47, 0), fov: 62, eye: 0 },
    },
  };

  const h2 = (i, j, s = 0) => { let n = Math.imul(i + 911 * s, 374761393) ^ Math.imul(j, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
  const nz = (x, z, s = 0) => { const i = floor(x), j = floor(z), f = t => t * t * (3 - 2 * t), a = f(x - i), b = f(z - j); return lerp(lerp(h2(i, j, s), h2(i + 1, j, s), a), lerp(h2(i, j + 1, s), h2(i + 1, j + 1, s), a), b); };

  // ---------------------------------------------------------------- the ground a ship has gone through
  // A trench from the river to the ship, as wide as its foot; a bank thrown up round it, highest ahead of the bow; and past that the lawn and paving pushed into folds.
  function gouge(k, ship, amount) {
    const s = ship.scale || 1, R = ship.size.foot * s / 2 + 3, dir = [sin(ship.ry), cos(ship.ry)], B = [ship.x, ship.z], L = 78, A = [B[0] - dir[0] * L, B[1] - dir[1] * L], big = clamp(ship.size.foot * s / 17, .3, 3) * amount, OUT = R + 13 + 12 * sqrt(big), floorY = k.D.water - 2.6;
    const away = (x, z) => { const t = clamp(((x - A[0]) * dir[0] + (z - A[1]) * dir[1]) / L, 0, 1); return hypot(x - A[0] - dir[0] * L * t, z - A[1] - dir[1] * L * t); }, ahead = (x, z) => ss(-R * .5, R * 1.2, (x - B[0]) * dir[0] + (z - B[1]) * dir[1]);
    const lift = (x, z) => { const d = away(x, z) - R; if (d > OUT - R) return -.2; const b = ahead(x, z), n = nz(x * .23, z * .23, 1), m = nz(x * .8, z * .8, 2), wide = (9 + 6 * b) * sqrt(big), bank = (2.7 + 4 * b) * big * (.45 + .75 * n + .25 * m) * (1 - ss(1.5, wide, d)) * ss(-3, 1.2, d),
      fold = .8 * big * exp(-max(0, d - 6) / (7 + 3 * b)) * ss(3, 8, d) * (.5 + .5 * sin(d * 1.25 + 3.4 * nz(x * .09, z * .09, 3))) ** 3 * (.4 + 1.1 * nz(x * .3, z * .3, 4)); return bank + fold + .06 + .9 * big * (nz(x * 1.5, z * 1.5, 7) - .5) * (1 - ss(2, wide, d)) * ss(-3, 1, d) * ss(.4, 1.6, bank) - .28 * ss(OUT - R - 5, OUT - R, d); };
    const y = (x, z) => { const d = away(x, z) - R, g = k.H(x, z), up = max(g, k.D.water + .9) + lift(x, z); return d < 0 ? lerp(up, floorY, ss(.3, -3.6, d + 1.1 * (nz(x * .5, z * .5, 5) - .5))) : g + lift(x, z); };
    const raw = (x, z) => { const d = away(x, z) - R + 3.4 * (nz(x * .35, z * .35, 6) - .5); return clamp(1 - ss(4 + 3 * ahead(x, z), 9 + 5 * ahead(x, z), d), 0, 1); };
    return { R, A, B, dir, L, OUT, away, ahead, y, raw, big, scale: s };
  }
  const NEAR = `uniform vec4 gwSeg; uniform vec3 gwR; float gwD(vec2 p) { vec2 a = gwSeg.xy, d = gwSeg.zw - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }`;
  // The set's own ground keeps its paint and only loses what lies in the trench; a finer net with the same paint takes its place round it.
  function ground(k, G, has) {
    const S = k.S, old = S.scene.children.find(o => o.name === 'Ground') || find(S.scene, 'Ground'); if (!old) return; const base = old.material, prev = base.onBeforeCompile, key = base.customProgramCacheKey();
    const U = { gwSeg: { value: new T.Vector4(...G.A, ...G.B) }, gwR: { value: V(G.R, has ? .62 : 0, G.R * 2.6) }, gwN: { value: PORTALS.noise() } };
    const shade = `{ float s = gwR.y * exp(-max(0., length(vGW.xz - gwSeg.zw) - gwR.x) / gwR.z); outgoingLight *= 1. - s; }`;
    const patch = (cut) => (sh, r) => { prev(sh, r); Object.assign(sh.uniforms, U); sh.fragmentShader = NEAR + sh.fragmentShader.replace('#include <output_fragment>', shade + '\n#include <output_fragment>');
      if (cut) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'if (gwD(vGW.xz) < gwR.x + 1.) discard;\n#include <map_fragment>');
      else { sh.vertexShader = 'attribute float soil; varying float gwS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ngwS = soil;');
        sh.fragmentShader = 'uniform sampler2D gwN; varying float gwS;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `
          { float steep = 1. - abs(normalize(cross(dFdx(vGW), dFdy(vGW))).y); vec2 gp = vGW.xz + vec2(.6, .8) * vGW.y * 1.1; vec4 a = texture2D(gwN, gp * .06), b = texture2D(gwN, gp * .31 + a.xy * .1), c = texture2D(gwN, gp * 1.3); float cut = gwS + (b.r - .5) * .5 + steep * .35, crack = smoothstep(.74, .86, b.b * .7 + a.b * .3) * smoothstep(.02, .25, gwS);
            vec3 clay = mix(vec3(.052, .036, .023), vec3(.19, .135, .085), clamp(b.g * .7 + c.r * .5 - .1, 0., 1.)) * (.7 + .6 * c.a); clay = mix(clay, vec3(.2, .185, .16), smoothstep(.62, .8, a.g) * .5); float wet = smoothstep(2.4, -.4, vGW.y + 4.4); clay *= 1. - .55 * wet;
            diffuseColor.rgb = mix(diffuseColor.rgb, clay, clamp(smoothstep(.42, .6, cut) + crack * .85, 0., 1.)); }
          #include <alphatest_fragment>`); } };
    base.onBeforeCompile = patch(true); base.customProgramCacheKey = () => key + '-gwcut'; base.needsUpdate = true;
    const m = base.clone(); m.onBeforeCompile = patch(false); m.customProgramCacheKey = () => key + '-gwsoil';
    const [x0, z0, x1, z1] = k.D.win, C = .46, w = [G.dir[1], -G.dir[0]], nu = Math.ceil((G.L + G.OUT) / C), nv = Math.ceil(2 * G.OUT / C), id = new Int32Array((nu + 1) * (nv + 1)).fill(-1), p = [], uvs = [], so = [], ix = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = i * C, b = j * C - G.OUT, x = G.A[0] + G.dir[0] * a + w[0] * b, z = G.A[1] + G.dir[1] * a + w[1] * b; if (G.away(x, z) > G.OUT + C) continue; id[i * (nv + 1) + j] = p.length / 3; p.push(x, G.y(x, z), z); uvs.push((x - x0) / (x1 - x0), 1 - (z - z0) / (z1 - z0)); so.push(G.raw(x, z)); }
    const lone = (a, b, c) => { const q = [a, b, c].every(e => k.water(p[e * 3], p[e * 3 + 2])); if (!q) ix.push(a, b, c); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = id[i * (nv + 1) + j], b = id[(i + 1) * (nv + 1) + j], c = id[i * (nv + 1) + j + 1], d = id[(i + 1) * (nv + 1) + j + 1]; if (a < 0 || b < 0 || c < 0 || d < 0) continue; lone(a, c, b); lone(b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.setAttribute('soil', new T.Float32BufferAttribute(so, 1)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
    const q = new T.Mesh(g, m); q.name = 'Torn ground'; q.receiveShadow = true; q.userData.keep = true; S.add(q);
  }
  const find = (o, n) => { let r = null; o.traverse(q => { if (!r && q.name === n) r = q; }); return r; };

  // What stood there: walls, lamps, benches and railings in the trench are gone; those on the folds move with the ground.
  function clear(k, G) {
    const keys = Object.keys(k).filter(n => k[n] instanceof LONDON.Solid), out = {}, reach = G.OUT;
    for (const n of keys) { const s = k[n], { p, n: N, u, c } = s; if (!p.length) continue; const P = [], Q = [], W = [], X = []; let lost = 0;
      const up = q => G.y(q[0], q[2]) - k.H(q[0], q[2]), vert = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], u[i * 2], u[i * 2 + 1], c[i * 3], c[i * 3 + 1], c[i * 3 + 2]], half = (a, b) => a.map((q, i) => (q + b[i]) / 2);
      const put = t => { for (const q of t) { const v = q.slice(), f = G.y(v[0], v[2]) - k.H(v[0], v[2]); if (f > 0 && G.away(v[0], v[2]) < reach) v[1] += f; P.push(v[0], v[1], v[2]); Q.push(v[3], v[4], v[5]); W.push(v[6], v[7]); X.push(v[8], v[9], v[10]); } };
      const cut = (t, deep) => { const d = t.map(v => G.away(v[0], v[2])), e = [0, 1, 2].map(i => hypot(t[i][0] - t[(i + 1) % 3][0], t[i][2] - t[(i + 1) % 3][2])), l = max(...e); if (min(...d) > reach + l) return put(t);
        if (l > 1.2 && deep < 9) { const i = e.indexOf(l), a = t[i], b = t[(i + 1) % 3], o = t[(i + 2) % 3], m = half(a, b); cut([a, m, o], deep + 1); cut([m, b, o], deep + 1); return; }
        if (min(...d) < G.R + 1.2 || max(...t.map(up)) > 1.3) { lost++; return; } put(t); };
      for (let i = 0; i < p.length / 3; i += 3) cut([vert(i), vert(i + 1), vert(i + 2)], 0);
      s.p = P; s.n = Q; s.u = W; s.c = X; out[n] = lost; }
    return out;
  }

  // Broken paving, sods and clods on the bank and the folds, and blocks of the river wall where the ship came through it.
  function rubble(k, G) {
    const R = K.rng(1313), S = k.S, N = Math.round(360 * min(2, G.big)), side = [G.dir[1], -G.dir[0]], M = new T.Matrix4(), q = new T.Quaternion(), slab = (sol, x, y, z, a, b, c, tilt, col, sh) => { const was = sol.m, e = new T.Euler((R() - .5) * tilt, R() * 6.3, (R() - .5) * tilt); sol.m = new T.Matrix4().compose(V(x, y, z), q.setFromEuler(e), V(1, 1, 1)); sol.tint(col, sh); sol.box(-a / 2, -b / 2, -c / 2, a / 2, b / 2, c / 2, ''); sol.m = was; };
    const spot = f => { for (let i = 0; i < 40; i++) { const a = G.L + G.OUT * (R() * 1.9 - .95) - G.OUT * .1, b = (R() * 2 - 1) * G.OUT, x = G.A[0] + G.dir[0] * a + side[0] * b, z = G.A[1] + G.dir[1] * a + side[1] * b, d = G.away(x, z) - G.R; if (d < -1.5 || d > G.OUT - G.R - 1 || k.water(x, z) || R() > f(d, x, z)) continue; return [x, z, d]; } return null; };
    // paving: thickest where the path up the axis was
    for (let i = 0; i < N; i++) { const p = spot((d, x, z) => (abs(uv(x, z)[1] - AX) < 6 ? 1 : .16) * exp(-d / 13)); if (!p) continue; const a = .5 + .75 * R(), y = G.y(p[0], p[1]); slab(k.plain, p[0], y + .08 + .22 * R(), p[1], a, .1 + .05 * R(), a * (.5 + .5 * R()), p[2] < 9 ? 1.9 : .5, '#8a8375', .62 + .5 * R()); }
    const wall = k.wet && G.big > .05; if (wall) for (let i = 0; i < 90; i++) { const s = R() < .5 ? -1 : 1, off = G.R + (R() * 9 - 3.5), u0 = WALL + 2 + R() * 9 - 2, base = at(u0, 0), v = uv(G.B[0], G.B[1])[1] + s * off, p = pt(u0, v, 0), y = max(k.D.water - .3, G.y(p[0], p[2])), a = .5 + R() * .9; slab(k.stone, p[0], y + .1 + .3 * R(), p[2], a, .38 + .2 * R(), .45 + .3 * R(), 1.6, '#a8a08e', .55 + .5 * R()); }
    // clods with the grass still on them
    const g = PORTALS.lump(4, .5, 1), n = g.attributes.normal, c = []; for (let i = 0; i < n.count; i++) { const f = i - i % 3, t = (n.getY(f) + n.getY(f + 1) + n.getY(f + 2)) / 3 > .55; c.push(...(t ? [.052, .078, .02] : [.085, .06, .038])); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const L = []; for (let i = 0; i < N * 1.2; i++) { const p = spot(d => exp(-max(0, d - 2) / 6)); if (p) L.push(p); } const m = new T.InstancedMesh(g, K.mat({ vertexColors: true, roughness: 1 }), L.length); m.name = 'Clods'; m.receiveShadow = true; m.userData.keep = true;      // too small to be worth a shadow
    L.forEach(([x, z, d], i) => { const s = (.22 + 1.25 * R() ** 3.2) * (d < 7 ? 1 : .55) * sqrt(G.big); m.setMatrixAt(i, M.compose(V(x, G.y(x, z) + s * .08, z), q.setFromEuler(new T.Euler((R() - .5) * 1.4, R() * 6.3, (R() - .5) * 1.4)), V(s * (1 + .5 * R()), s, s))); }); m.frustumCulled = false; if (L.length) S.add(m); return { geo: g, mat: m.material };
  }

  // The Thames: it follows the ship into the trench, and lies in a wake behind it. It is the river's own material, so the two are one water: a copy would lose its reflections.
  function water(k, G, amount) {
    const S = k.S, Y = k.D.water, back = d => [G.B[0] - G.dir[0] * d, G.B[1] - G.dir[1] * d], side = [G.dir[1], -G.dir[0]], off = (d, s) => { const p = back(d); return [p[0] + side[0] * s, p[1] + side[1] * s]; }, f = G.scale * amount, list = [];
    for (const s of [-1, 1]) { const a = off(26, s * (G.R + 1)), b = off(205, s * 66); list.push({ x0: a[0], z0: a[1], x1: b[0], z1: b[1], r: 5 * sqrt(G.scale), h: 1.1 * f, foam: .3 * amount }); }
    // what the hull churned up lies white behind it, widest and thickest where it struck the wall, and drifts apart farther out (the film's view from over the river)
    for (const [d0, s0, d1, s1, r, h, fm] of [[14, 0, 52, 1, G.R * .8, .3, .7], [26, -G.R * .7, 44, -G.R * 1.1, 6, .9, .7], [26, G.R * .7, 46, G.R * 1.2, 6, .8, .7], [46, 0, 96, -4, 8, .2, .5], [90, -4, 142, 5, 9.5, .15, .36], [136, 5, 205, -7, 12, .1, .25], [60, -8, 130, -19, 4, .15, .34], [64, 9, 138, 21, 4, .15, .34]]) { const a = off(d0, s0), b = off(d1, s1); list.push({ x0: a[0], z0: a[1], x1: b[0], z1: b[1], r: r * sqrt(G.scale), h: h * f, foam: fm * amount }); }
    const h = back(0); list.push({ x: h[0], z: h[1], ring: G.R - 1.6, w: 2.6, h: .5 * f, foam: .85 * amount }); const mid = back(92), sh = WATERBODY.swell(list), w = WATERBODY.surface(S, { y: Y + .03, at: mid, r: 230, fine: .6, shape: { h: (x, z) => .34 + max(-.3, sh.h(x, z)), foam: sh.foam }, calm: (x, z) => 1 - ss(170, 224, hypot(x - mid[0], z - mid[1])) });
    const river = find(S.scene, 'Thames'); if (river) { const m = river.material, P = w.mesh.geometry.attributes.position, u = []; for (let i = 0; i < P.count; i++) u.push((P.getX(i) + 4500) / 9000, 1 - (P.getZ(i) + 4500) / 9000); w.mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); w.mesh.material.dispose(); w.mesh.material = m; m.userData.lent = true; w.mesh.userData.dry = !!m.userData.mirrored; } w.mesh.name = 'The Thames, pushed aside'; WATERBODY.froth(w.mesh, { white: [.46, .47, .45], late: true, ...(k.S.when ? { dull: 0 } : {}) });
    const B = []; for (const s of [-1, 1]) { const a = off(26, s * (G.R - .5)), b = off(13, s * (G.R - 2)); B.push({ at: [a[0], Y, a[1]], n: 260 * amount, up: 9, out: 3, r: 3, size: .09, floor: Y }, { at: [b[0], Y, b[1]], n: 160 * amount, up: 6, out: 2, r: 2, size: .07, floor: Y }); } WATERBODY.spray(S, B, { col: '#cdd2cc' });
  }

  // Dust off the bank, low and drifting to the east, and thinner higher up; mist where the river comes in.
  function dust(k, G, amount) {
    const R = K.rng(404), side = [G.dir[1], -G.dir[0]], s = sqrt(G.scale), P = [];
    for (let i = 0; i < 26; i++) { const a = R() * 2 * PI, d = G.R + 2 + 16 * R() ** 1.5, x = G.B[0] + cos(a) * d * s, z = G.B[1] + sin(a) * d * s, up = R() ** 2; P.push([x + up * 14, G.y(x, z) + 1 + 13 * up * s, z - up * 5, (5 + 13 * up + 5 * R()) * s, .42, (.17 - .1 * up) * amount]); }
    for (let i = 0; i < 9; i++) { const a = 16 + R() * 30, b = (R() * 2 - 1) * (G.R + a * .3), x = G.B[0] - G.dir[0] * a + side[0] * b, z = G.B[1] - G.dir[1] * a + side[1] * b; P.push([x, k.D.water + 3.4 + 3 * R(), z, 5 + 5 * R(), .7, .15 * amount]); }
    K.fx.billows(k.S, P.map(([x, y, z, r, g, a]) => ({ p: [x, y, z], s: r * 2, c: g > .5 ? [.62, .65, .66] : [.33, .315, .285], a, heat: 0 })), { name: 'Dust and spray', reach: 40, few: window.LOOK && LOOK.state.tier !== 'full' ? .5 : 1 });
  }

  // Rain has gone over: the stone is dark and shines, water stands in the low places, the grass stays grass. Laid on the set's own ground, before anything is cut out of it.
  function soak(k, amount, dull = k.S.when ? '.92' : '0.') {
    const old = find(k.S.scene, 'Ground'); if (!old) return; const m = old.material, prev = m.onBeforeCompile, key = m.customProgramCacheKey(), U = { gwP: { value: PORTALS.noise() }, gwWet: { value: amount } };
    m.onBeforeCompile = (sh, r) => { prev(sh, r); Object.assign(sh.uniforms, U); sh.fragmentShader = 'uniform sampler2D gwP; uniform float gwWet;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      { vec2 w = vGW.xz; float hard = (1. - smoothstep(-.004, .012, diffuseColor.g - max(diffuseColor.r, diffuseColor.b))) * gwWet, low = texture2D(gwP, w * .021).r * .55 + texture2D(gwP, w * .083 + .3).g * .3 + texture2D(gwP, w * .31).r * .15, pool = smoothstep(.56, .64, low) * hard, damp = hard * (.7 + .3 * smoothstep(.3, .55, low));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.56, .57, .6), damp); diffuseColor.rgb *= 1. - .45 * pool; roughnessFactor = mix(roughnessFactor, .34 + .2 * texture2D(gwP, w * 1.7).a, damp); roughnessFactor = mix(roughnessFactor, .06, pool); gwHard = hard; }`)
      .replace('void main() {', 'float gwHard = 0.;\nvoid main() {').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\nreflectedLight.directSpecular *= 1. - ${dull} * gwHard;`); };      // under a closed sky wet stone shows the sky, not a sun
    m.customProgramCacheKey = () => key + '-gwwet'; if (!window.LOOK || LOOK.state.tier === 'full') m.userData.nycWet = 1; m.needsUpdate = true;      // nycWet: the picture's reflection pass takes it in (core/look.js)
  }
  // Holes in the upper square: earth under the stone, the flags round each one heaved up and leaning away from it, pieces thrown farther.
  function blows(k, G, list, amount) {
    const I = IMPACTS.field({ seed: 53, soil: '#4a3b2c', clay: '#7d6a52', turf: '#3d4e25' }), R = K.rng(2013), q = new T.Quaternion(), tilt = new T.Quaternion(), sol = k.plain; let n = 0;
    const lay = (x, y, z, a, b, c, turn, lean, from, dark) => { const was = sol.m; tilt.setFromAxisAngle(V(-sin(from), 0, cos(from)), -lean); q.setFromAxisAngle(V(0, 1, 0), turn).premultiply(tilt); sol.m = new T.Matrix4().compose(V(x, y, z), q, V(1, 1, 1)); sol.tint('#7f7a70', dark); sol.box(-a / 2, -b / 2, -c / 2, a / 2, b / 2, c / 2, ''); sol.m = was; };
    for (const h of Array.isArray(list) ? list : []) {
      if (!h || ![h.x, h.z, h.r].every(Number.isFinite) || h.r <= 0) { console.error('Greenwich event: a hit needs x, z and r; it is left out'); continue; }
      const p = clamp((h.power ?? 1) * amount, 0, 1.5), r = h.r * sqrt(p); if (p < .05) continue; n++; const v = uv(h.x, h.z)[1], stone = h.stone ?? abs(v - AX) < 3.4; I.crater({ x: h.x, z: h.z, r, depth: (h.depth ?? .5) * p, lip: (stone ? .16 : .3) * p, flaps: stone ? 0 : Math.round(13 * p) }); I.clods({ x: h.x, z: h.z, r: r * 2.6, n: Math.round((stone ? 46 : 90) * p), from: r * .5, size: stone ? .08 : .12 }); if (!stone) continue;      // on the lawn it is turf that is torn up, not flags
      for (let i = 0; i < 30 * p; i++) { const f = (i + R()) / (30 * p) * 2 * PI, d = r * (.82 + .5 * R()), x = h.x + cos(f) * d, z = h.z + sin(f) * d, a = .5 + .5 * R(); lay(x, G.y(x, z) + .1 + .2 * R() * p, z, a, .065, a * (.55 + .4 * R()), R() * 6.3, (.2 + .75 * R()) * p, f, .5 + .3 * R()); }
      for (let i = 0; i < 44 * p; i++) { const f = R() * 2 * PI, d = r * (1.3 + 2.6 * R() ** 1.6), x = h.x + cos(f) * d, z = h.z + sin(f) * d, a = .1 + .42 * R() ** 2; lay(x, G.y(x, z) + .03 + a * .12, z, a, .07 + .03 * R(), a * (.5 + .5 * R()), R() * 6.3, (R() - .5) * .7, f, .5 + .4 * R()); }
    }
    if (n) I.finish(k.S, { ground: G.y, sheet: { y: .01, cell: .16 }, own: t => k.S.own?.(t) });
  }
  function vehicles(k, G, list) {
    if (!Array.isArray(list) || !list.length) return; const F = CARS.of(k.S);
    for (const c of list) { if (!c || !Number.isFinite(c.x) || !Number.isFinite(c.z) || !c.kind) { console.error(`Greenwich event: vehicle '${c?.kind}' needs a kind (core/cars.js), x and z; it is left out`); continue; } const { kind, y = 0, ...o } = c; F.add(kind, { ...o, y: G.y(c.x, c.z) + y }); }
  }

  // ---------------------------------------------------------------- figures
  // One figure in a still, as few meshes as it has materials. The figure is posed at the origin; dress(f) may change it before it is laid.
  function still(kind, o, dress) {
    const on = new T.Group(), ups = [], f = CH.figure({ add: q => on.add(q), up: u => ups.push(u), label() {}, labelObj() {} }, kind, 0, 0, o); f.position.set(0, 0, 0); ups.forEach(u => u(1, 0)); dress && dress(f); CH.fit && o.view ? CH.fit(o.view, f, { view: o.view, at: o.at }) : CH.settle(f, o.lod); return joined(on, kind);
  }
  function joined(on, name) {
    on.updateWorldMatrix(true, true);
    const by = new Map(), N = ['position', 'normal', 'uv', 'color'], v = V();
    on.traverseVisible(m => { if (!m.isMesh || !m.geometry.attributes.position?.count) return; if (!by.has(m.material)) by.set(m.material, { cast: 0, d: N.map(() => []) }); const b = by.get(m.material), g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, M = m.matrixWorld, NM = new T.Matrix3().getNormalMatrix(M), n = g.attributes.position.count, flip = M.determinant() < 0, u = g.attributes.uv, c = g.attributes.color; b.cast ||= m.castShadow;
      for (let i = 0; i < n; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i; v.fromBufferAttribute(g.attributes.position, j).applyMatrix4(M); b.d[0].push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, j).applyMatrix3(NM).normalize(); b.d[1].push(v.x, v.y, v.z); b.d[2].push(u ? u.getX(j) : 0, u ? u.getY(j) : 0); b.d[3].push(...(c ? [c.getX(j), c.getY(j), c.getZ(j)] : [1, 1, 1])); } });
    on.clear(); for (const [m, b] of by) { const g = new T.BufferGeometry(); N.forEach((a, i) => g.setAttribute(a, new T.Float32BufferAttribute(b.d[i], i === 2 ? 2 : 3))); const q = new T.Mesh(g, m); q.name = name; q.castShadow = !!b.cast; q.receiveShadow = true; q.userData.keep = true; if (m.transparent) q.renderOrder = 7; on.add(q); } return on;
  }
  const dyes = new Map(), dye = (f, to) => f.traverse(o => { const c = o.isMesh && o.material.color && to['#' + o.material.color.getHexString()]; if (!c) return; const key = o.material.uuid + c; if (!dyes.has(key)) { const m = o.material.clone(); m.defines = { ...o.material.defines }; m.color.set(c); dyes.set(key, K.shared ? K.shared(m) : m); } o.material = dyes.get(key); if (o.userData.kit) o.userData.kit = o.material; });

  // THOR, the one place to change him. The model is core/characters.js 'thor': the suit of The Avengers (2012), with its round discs, mail sleeves, red cape and Mjolnir.
  // Towards The Dark World: darker, browner leather; duller, darker mail; a deeper red cape;
  // a plate over each shoulder and banded guards on the forearms.
  // Still not right: the film's chest is built of layered plates with worked edges, not smooth leather; mail shows at the thighs too; the guards are engraved; the hair is half up with thin braids.
  const thor = (S, s) => still('thor', { pose: 'stand', lod: 0, phase: .4, ...(S && s ? { view: S, at: [s.x, (s.y ?? 0) + 1.7, s.z] } : {}) }, f => {
    dye(f, { '#272a31': '#211f20', '#929399': '#74767b', '#971427': '#5e0d18' });
    const A = f.rig.arms; A[0].reach(-.47, -.02, .2, -1, -.2, -.7); A[1].reach(.43, -.03, .13, 1, -.2, -.8); f.rig.legs.forEach((l, i) => { l.rotation.z = (i ? 1 : -1) * .13; }); f.rig.head.rotation.y = -.12;
    // this film's heavier armour: a plate over each shoulder, and banded guards to the elbow
    f.traverse(o => { if (o.isMesh && o.material.bumpMap && o.material.metalness > .6) o.material.bumpScale = .03; });
    const dark = K.mat({ color: '#3a3c40', roughness: .42, metalness: .75 }), edge = K.mat({ color: '#8b8d8c', roughness: .36, metalness: .85 }), Y = V(0, 1, 0), put = (on, g, m, p, q) => { const o = new T.Mesh(g, m); o.position.copy(p); o.quaternion.copy(q); o.castShadow = true; o.userData.keepSmall = true; on.add(o); return o; };
    A.forEach((arm, i) => { const s = i ? 1 : -1, a = V(...arm.bindA), e = V(...arm.bindE), w = V(...arm.bindW), fore = w.clone().sub(e), qf = new T.Quaternion().setFromUnitVectors(Y, fore.clone().normalize()), L = fore.length(), up = e.clone().sub(a), qu = new T.Quaternion().setFromUnitVectors(V(0, -1, 0), up.clone().normalize());
      for (const [k, r, h, m] of [[.13, .075, .026, edge], [.33, .0735, .1, dark], [.51, .0685, .022, edge], [.67, .064, .078, dark], [.82, .056, .02, edge]]) put(arm.fore, new T.CylinderGeometry(r * .96, r, h, 28, 1, true), Object.assign(m, { side: T.DoubleSide }), e.clone().addScaledVector(fore, k), qf);
      for (const [k, r, m] of [[.1, .092, dark], [.24, .083, dark]]) { const c = a.clone().addScaledVector(up, k).add(V(s * .004, 0, 0)), o = put(arm.upper, new T.SphereGeometry(r, 28, 12, 0, 2 * PI, 0, PI * .5), m, c, qu); o.scale.set(1, .62, 1.02); put(arm.upper, new T.TorusGeometry(r, .0045, 6, 36), edge, c, qu.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), PI / 2))); } });
  });
  CONF.slots.thor.figure = thor;

  // MALEKITH, HIS SOLDIERS, JANE AND SELVIG, all from core/cast-darkworld.js, and the ship from core/ships-darkworld.js. A page without those files has the places empty.
  // Each figure is as fine as the first view shows it; Jane and Selvig, whom that view hides, as fine as theirs does. Joined, one mesh a material.
  const person = (name, o, view) => (S, s) => { const g = new T.Group(), f = CASTDW[name]({ add: q => g.add(q), up() {}, label() {}, labelObj() {} }, 0, 0, o); CH.fit(S, f, { view: view ? { cam: CONF.cams[view] } : S, at: [s.x, (s.y ?? 0) + 1.7, s.z] }); return joined(g, name); };
  if (window.CASTDW) {
    const L = CONF.slots; L.malekith.figure = person('malekith', { arms: 'wide', face: 'shout' });
    [['ready', false], ['aim', false], ['low', true], ['ready', true]].forEach(([stance, far], i) => { L['elf' + (i + 1)].figure = person('elf', { stance, far, look: i }); });
    L.jane.figure = person('jane', { face: 'fear' }, 'colonnade'); L.selvig.figure = person('selvig', { face: 'determined' }, 'colonnade');
  }
  // The Aether: a dark red vapour that pours from his hands and curls round him. Judged: how much of it, and its curves; the stills at hand show him without it.
  function aether(k, g, amount) {
    const R = K.rng(616), P = [], c = cos(g.rotation.y), n = sin(g.rotation.y), put = (x, y, z, s, a, h) => P.push({ p: [g.position.x + x * c + z * n, g.position.y + y, g.position.z - x * n + z * c], s, c: [.11 + .12 * h, .004, .008], a: a * amount, heat: 0 });
    for (const s of [-1, 1]) for (let arm = 0; arm < 3; arm++) { const f = R() * 6, w = .5 + R() * .5, up = .9 + arm * .7; for (let i = 0; i < 26; i++) { const t = i / 25, a = f + t * (3 + arm) * s, q = .1 + w * t; put(s * (.62 + t * (.5 + arm * .35)) + cos(a) * q * .6 + (R() - .5) * .1, 2.0 + up * t * (arm === 2 ? -1.1 : 1) + sin(a * 1.3) * .22 * t, .1 + sin(a) * q - t * .5, .28 + .75 * t, .5 * (1 - t) ** .7 + .04, R()); } }
    for (let i = 0; i < 22; i++) { const a = R() * 2 * PI, d = .7 + R() * 1.3; put(cos(a) * d, .15 + .5 * R(), sin(a) * d, .7 + .6 * R(), .12, R() * .5); }
    K.fx.billows(k.S, P, { name: 'Aether', reach: 3, few: window.LOOK && LOOK.state.tier !== 'full' ? .5 : 1 });
  }
  if (window.SHIPSDW) CONF.slots.ship.figure = S => SHIPSDW.ark(S, { lit: true });

  // ---------------------------------------------------------------- the whole of it
  const join = (a, b) => { const o = { ...a }; for (const n in b || {}) o[n] = b[n] && typeof b[n] === 'object' && !Array.isArray(b[n]) && a[n] && typeof a[n] === 'object' && !b[n].isObject3D ? join(a[n], b[n]) : b[n]; return o; };
  function placed(k, C, G) {
    const S = k.S, done = {};
    for (const [name, s] of Object.entries(C.slots)) {
      try {
        if (s === null) continue; if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.z)) throw new Error('needs x and z'); if (s.figure == null) continue; if (typeof s.figure !== 'function') throw new Error('figure must be a function that returns an Object3D');
        const o = s.figure(S, s); if (!o || !o.isObject3D) throw new Error('figure returned no Object3D'); const g = new T.Group(); g.name = 'Slot ' + name; g.add(o); g.position.set(s.x, s.y ?? G.y(s.x, s.z), s.z); g.rotation.y = s.ry || 0; g.scale.setScalar(s.scale || 1); S.add(g); done[name] = g;
      } catch (e) { console.error(`Greenwich event: slot '${name}' left out: ${e.message}`); }
    }
    return done;
  }
  async function build(k, step) {
    const C = LONDON.greenwichEvent.used = join(CONF, LONDON.greenwichEvent), S = k.S; if (!C.on) return; const A = C.set, ship = C.slots.ship;
    if (!ship || !(ship.size?.foot > 0) || !Number.isFinite(ship.x) || !Number.isFinite(ship.z)) { console.error('Greenwich event: the ship\'s slot needs x, z and size, filled or not: the ground is torn up to fit it'); return; }
    const tall = innerWidth < innerHeight * .8, spot = LONDON.spot !== 'main' && C.cams[LONDON.spot]; S.cam = spot || tall && C.cams.tall || C.cams.main; S.opening = false; k.eye = S.cam.p;
    // whatever the sky is, the still stops before it has had a frame to draw its clouds in: let it finish them once the picture is up (as scenes/dc.js does)
    let first = true; S.up(() => { if (!first) return; first = false; S.maxPolar = 2.6; if (S.orbit) S.orbit = { ...S.orbit, polar: [S.orbit.polar[0], 2.6] }; const was = S.onStill; S.onStill = t => { was?.(t); let n = 0; const go = () => { const u = S._sky?.sky?.material.uniforms.bake; if (++n > 400 || u && u.value.x >= 1) return; if (u && u.value) { S._sky.update(.06); NYC.redraw(); } requestAnimationFrame(go); }; requestAnimationFrame(go); }; });
    const G = gouge(k, { ...ship, ry: ship.ry || 0 }, A.ground), has = typeof ship.figure === 'function'; let turf = null;
    if (A.wet > 0) await step(() => soak(k, A.wet));
    if (A.ground > 0) { await step(() => clear(k, G)); await step(() => ground(k, G, has)); await step(() => { turf = rubble(k, G); }); const blades = find(S.scene, 'Grass'); if (blades) { blades.parent.remove(blades); blades.geometry.dispose(); } }
    else { G.y = k.H; }
    if (A.water > 0 && A.ground > 0) await step(() => water(k, G, A.water)); if (A.dust > 0) await step(() => dust(k, G, A.dust));
    if (A.damage > 0) await step(() => blows(k, G, C.hits, A.damage)); await step(() => vehicles(k, G, C.vehicles));
    const there = placed(k, C, G), h = ship.size.height * (ship.scale || 1), live = { slots: there, gouge: G, lenses: [] }; if (there.malekith && A.aether > 0) await step(() => aether(k, there.malekith, A.aether));
    // the other worlds, and the air bent round them and the ship
    await step(() => { live.sky = PORTALS.align(S, { ...C.sky, open: A.open, bend: (C.sky.bend ?? 1) * A.distort }); live.near = C.near && PORTALS.open(S, { ...C.near, open: A.open, bend: (C.near.bend ?? 1) * A.distort });
      const lens = (o, s) => live.lenses.push([PORTALS.lens(S, { ...o, strength: s * A.distort }), s]); lens({ x: ship.x, z: ship.z, y: 5, size: [G.R * 2.4, 13 * sqrt(G.scale)], swirl: .1, ripple: .8 }, .5); if (there.ship) { lens({ x: ship.x, z: ship.z, y: h * .52, size: [ship.size.span * .42 * (ship.scale || 1), h * .62], swirl: .12, ripple: .5 }, .55); if (ship.glow > 0) { const l = K.lamp('tech', '#ff3016', ship.glow * 1.6, G.R * 7, 1.6); l.position.set(ship.x + G.dir[0] * G.R, 9 * G.scale, ship.z + G.dir[1] * G.R); S.add(l); } } });
    // where the worlds touch, broken paving and earth go up instead of down
    if (turf && A.drift >= 0) await step(() => { const R = K.rng(88), L = []; for (let i = 0; i < 150; i++) { const a = (R() - .5) * 4.6 + atan2(G.dir[1], G.dir[0]), d = G.R + .5 + 11 * R(); L.push([G.B[0] + cos(a) * d, G.B[1] + sin(a) * d, .2 + 1.5 * R() ** 3]); } const o = { floor: G.y, top: 46 * sqrt(G.scale), to: [ship.x, ship.z], gather: .25, turn: .35, spread: 2.2, amount: A.drift, sink: -.6 };
      live.adrift = [PORTALS.adrift(S, { ...o, geo: turf.geo, mat: turf.mat, list: L.slice(0, 90), seed: 21, name: 'Earth adrift' }), PORTALS.adrift(S, { ...o, geo: new T.BoxGeometry(1, .16, .72), mat: K.mat({ color: '#7d766a', roughness: .92 }), list: L.slice(90), seed: 22, name: 'Paving adrift' })]; });
    live.set = n => { if (n.open != null) { live.sky.set({ open: n.open }); live.near?.set({ open: n.open }); } if (n.distort != null) { live.sky.set({ bend: (C.sky.bend ?? 1) * n.distort }); live.near?.set({ bend: (C.near.bend ?? 1) * n.distort }); for (const [l, s] of live.lenses) l.set({ strength: s * n.distort }); } if (n.drift != null) live.adrift?.forEach(a => a.set({ amount: n.drift })); return live; };
    LONDON.greenwichEvent.live = live;
  }
  LONDON.greenwichEvent = LONDON.greenwichEvent || {}; Object.assign(LONDON.greenwichEvent, { defaults: CONF, thor, at, uv, UP, DOWN });
  (LONDON.events = LONDON.events || {}).greenwich = build;
  // The site's other two views (core/viewpoints.js): the ship from the Thames, which the domes and its own shaft hide from the square; and Jane and Selvig behind the columns.
  const place = SC.londonGreenwich.points; SC.londonGreenwich.points = S => { const C = LONDON.greenwichEvent.used; if (!C || !C.on) return place ? place(S) : []; const at = (id, name) => { const c = C.cams[id]; return { id, name, p: c.p, t: c.t, fov: c.fov, ...(c.eye === 0 ? { orbit: { dist: [.45, 1.5], polar: [.8, 1.9] }, maxPolar: 1.9, camFloor: 4 } : { eye: true }) }; }; return [at('river', 'The ship, from the Thames'), at('colonnade', 'Jane Foster and Erik Selvig')]; };
  // SKY AND LIGHT: all the event does to them is the weather of the place's own row in LOOK.WHEN, and only while set.overcast is on. The quiet morning keeps its clear sky. The light is
  // turned down and flat: there is hardly a shadow in the film's frames.
  // Film: daylight under a closed grey deck, wet paving (frames and a set photograph on fxguide.com, November 2013).
  (LONDON.before = LONDON.before || {}).londonGreenwich = S => { const C = join(CONF, LONDON.greenwichEvent); if (C.on && C.set.overcast) S.when = { ...LOOK.WHEN.londonGreenwich, weather: C.set.overcast === true ? 'overcast' : C.set.overcast, light: { key: .5, fill: 1.05, exposure: .9 } }; };
})();
