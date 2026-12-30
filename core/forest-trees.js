// 616 | conifers, broken timber and forest-floor plants: the shapes and finishes core/forest.js plants. Load after
// core/nature.js, whose bark, leaf shading and twig painting it uses; the street and park trees stay there.
//
//   K.nature.conifer.shape(key, lod) -> { wood, leaf, h }    one tree in metres, foot at 0; leaf is null where it has none
//       key   spruce1 to 3 (branches to the ground, drooping)   fir1, fir2 (a column in tiers)    pine1, pine2 (bare, crown on limbs)
//             thin1 to 3 (grown in the shade: a bare trunk with dead twigs, green at the top)     snag1, snag2 (dead)   sapling1
//             and two halves of a broken one, as in thin1:stump and thin1:top (origin at the break)
//       lod   0 within a few steps, 1 across a clearing, 2 behind the first rows; further off a tree is one card (cards)
//   K.nature.conifer.prop(name) -> { wood | leaf | stone }   fern, grass, shrub, rock, rock2, stone, log, branch, shard, bark, rootplate
//   K.nature.conifer.mats(U) -> { wood, needles, far, tuft, fern, grass, stone }   finishes with moss and snow in them, for one
//       forest: U holds its uniforms { frSnow: height of the snow line, frMoss: 0 to 1 }
//   K.nature.conifer.atlas(renderer) -> { tex, list: [{ key, h }], cols }          the far trees, painted from the near ones
(() => {
  'use strict';
  const T = THREE, { rng, cv, tex, std } = K, PI = Math.PI, TAU = PI * 2, N = K.nature;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), cached = {}, once = (k, f) => cached[k] ??= f();
  const rgb = c => { const k = new T.Color(c); return [k.r, k.g, k.b]; };

  // ------------------------------------------------------------------ geometry being written
  const buf = () => ({ p: [], n: [], u: [], c: [], i: [] });
  const geo = b => { if (!b.i.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); g.computeBoundingSphere(); g.computeBoundingBox(); return K.shared(g); };
  const vert = (b, p, n, u, v, c) => { b.p.push(p.x, p.y, p.z); b.n.push(n.x, n.y, n.z); b.u.push(u, v); b.c.push(c[0], c[1], c[2]); return b.p.length / 3 - 1; };
  // A tube along points; r: radius at a share of the way; ragged: how far the last ring is torn along it.
  function tube(b, P, r, sides, col, o = {}) {
    const at = b.p.length / 3, n = P.length; let len = 0; const e = V(), f = V(), d = V(), q = V(), p = V(), c = typeof col === 'function' ? col : () => col;
    for (let i = 0; i < n; i++) {
      d.copy(P[Math.min(n - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); if (i) len += P[i].distanceTo(P[i - 1]);
      e.crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(); f.crossVectors(d, e); const t = i / (n - 1), w = r(t);
      for (let k = 0; k <= sides; k++) { const a = (k % sides) / sides * TAU, lob = o.lobes && i < 2 ? 1 + o.lobes * (i ? .3 : 1) * Math.max(0, Math.sin(a * 5 + 1)) : 1; q.copy(e).multiplyScalar(Math.cos(a)).addScaledVector(f, Math.sin(a)); p.copy(P[i]).addScaledVector(q, w * lob); const tear = o.ragged && (o.tornStart ? i === 0 : i === n - 1) ? o.ragged * (o.tornStart ? -1 : 1) * o.tear[k % sides] : 0; if (tear) p.addScaledVector(d, tear); vert(b, p, q, k / sides * Math.max(1, Math.round(r(0) * 6)), len * .55, c(t, a)); }
    }
    for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) { const a = at + i * (sides + 1) + k, g = a + sides + 1; b.i.push(a, a + 1, g, a + 1, g + 1, g); }
  }
  // A bough: a painted spray folded along its spine, so that it has a depth from the side too.
  // o: len, w, pitch (up from level at the trunk), bend (what is added on the way), fold, segs, sh: shade at the trunk and at the tip
  const UP = V(0, 1, 0);
  function bough(b, p, out, o) {
    const side = V().crossVectors(UP, out).normalize(), q = p.clone(), n = V(), at = b.p.length / 3, cf = Math.cos(o.fold), sf = Math.sin(o.fold), w = o.w / 2, v = V(), dir = V(), nor = V();
    for (let i = 0; i <= o.segs; i++) {
      const t = i / o.segs, ang = o.pitch + o.bend * clamp(t - .5 / o.segs); if (i) q.addScaledVector(dir.copy(out).multiplyScalar(Math.cos(ang)).addScaledVector(UP, Math.sin(ang)), o.len / o.segs);
      nor.copy(UP).multiplyScalar(Math.cos(ang)).addScaledVector(out, -Math.sin(ang)); const s = mix(o.sh[0], o.sh[1], t);
      for (const k of [-1, 0, 1]) { v.copy(q).addScaledVector(side, k * w * cf).addScaledVector(nor, k ? -w * sf : 0); n.copy(out).multiplyScalar(.35 + .5 * t).addScaledVector(UP, .62).addScaledVector(side, k * .5).normalize(); const e = s * (k ? 1.04 : .92); vert(b, v, n, (k + 1) / 2, t, [e, e, e]); }
    }
    for (let i = 0; i < o.segs; i++) for (let k = 0; k < 2; k++) { const a = at + i * 3 + k, g = a + 3; b.i.push(a, a + 1, g, a + 1, g + 1, g); }
  }

  // ------------------------------------------------------------------ how each kind grows
  // h: height, r: trunk radius at the foot, clear: where the green starts (share of the height), wide: longest bough, n: boughs, fall: how the
  // crown narrows upward, p0, p1: pitch of the lowest and the highest boughs, bend: how their tips turn up, dead: bare twigs under the crown
  const KINDS = {
    spruce:  { h: 27, r: .34, clear: .045, wide: 4.5, n: 190, fall: .82, p0: -.34, p1: .62, bend: .42, dead: 6, bark: '#54483e', leaf: '#5b6f52', gaps: .1 },
    fir:     { h: 25, r: .32, clear: .14, wide: 3.5, n: 168, fall: .5, p0: -.12, p1: .5, bend: .2, dead: 10, bark: '#66605a', leaf: '#546d5c', gaps: .16 },
    thin:    { h: 24, r: .21, clear: .52, wide: 2.7, n: 92, fall: .62, p0: -.3, p1: .55, bend: .4, dead: 26, bark: '#5a4c41', leaf: '#5f7053', gaps: .2 },
    pine:    { h: 25, r: .33, clear: .56, wide: 4.6, n: 13, limbs: 1, dead: 9, bark: '#6b4c3a', leaf: '#66775a', gaps: .06 },
    snag:    { h: 17, r: .28, clear: 1, wide: 0, n: 0, dead: 34, bark: '#7a7167', leaf: '#000', gaps: 0 },
    sapling: { h: 4.2, r: .045, clear: .04, wide: 1.25, n: 46, fall: .85, p0: .02, p1: .8, bend: .3, dead: 0, bark: '#5d5044', leaf: '#6f8f5c', gaps: .1 },
  };
  const LODS = [{ sides: 9, seg: 9, every: 1, w: 1, segs: 3, dead: 1 }, { sides: 5, seg: 5, every: 2, w: 1.3, segs: 1, dead: 3 }, { sides: 3, seg: 2, every: 5, w: 1.8, segs: 1, dead: 0 }];
  // Where a broken tree is broken, as a share of its height.
  const CUT = { spruce1: .12, spruce2: .2, thin1: .2, thin2: .1, fir1: .16 };
  const PALE = rgb('#d8b98a'), PALE2 = rgb('#b98d5a'), DIRT = rgb('#3a2c20');
  // Torn wood at a break: pale spikes standing out of the bark, long on the side that held on last.
  function torn(b, p, dir, r, R, long, lite) {
    const e = V().crossVectors(dir, Math.abs(dir.y) > .9 ? V(1, 0, 0) : UP).normalize(), f = V().crossVectors(dir, e), hold = R() * TAU, n = lite ? 6 : 15;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + R() * .4, d = r * (i % 3 ? .82 : .4) * (.8 + R() * .25), l = long * (.22 + .5 * R() + .75 * Math.max(0, Math.cos(a - hold)) ** 2), w = r * (.2 + .22 * R()), q = p.clone().addScaledVector(e, Math.cos(a) * d).addScaledVector(f, Math.sin(a) * d), lean = V().addScaledVector(e, Math.cos(a)).addScaledVector(f, Math.sin(a)), top = q.clone().addScaledVector(dir, l).addScaledVector(lean, l * .12 * (R() - .3)), c = R() < .3 ? PALE2 : PALE;
      const base = [0, 1, 2].map(k => { const g = k / 3 * TAU + a; return q.clone().addScaledVector(e, Math.cos(g) * w).addScaledVector(f, Math.sin(g) * w).addScaledVector(dir, -r * .9); });
      for (let k = 0; k < 3; k++) { const A = base[k], B = base[(k + 1) % 3], m = V().crossVectors(B.clone().sub(A), top.clone().sub(A)).normalize(), t2 = top.clone().addScaledVector(dir, -l * .08 * k), i0 = vert(b, A, m, .1, 0, c), i1 = vert(b, B, m, .3, 0, c), i2 = vert(b, t2, m, .2, l * .5, c); b.i.push(i0, i1, i2); }
    }
    // the broken face itself
    const m = vert(b, p.clone().addScaledVector(dir, r * .1), dir, .5, .5, PALE2), ring = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * TAU; return vert(b, p.clone().addScaledVector(e, Math.cos(a) * r).addScaledVector(f, Math.sin(a) * r), dir, .5 + .3 * Math.cos(a), .5 + .3 * Math.sin(a), PALE); }); for (let k = 0; k < 8; k++) b.i.push(m, ring[k], ring[(k + 1) % 8]);
  }
  function grow(key, lod) {
    const [whole, part] = key.split(':'), kind = whole.replace(/\d+$/, ''), seed = +whole.slice(kind.length), o = KINDS[kind], D = LODS[lod], R = rng(seed * 977 + kind.charCodeAt(0) * 31 + kind.length), wood = buf(), leaf = buf(), bark = rgb(o.bark);
    const H = o.h * (.93 + .14 * R()), cut = part ? CUT[whole] : 0, wob = kind === 'pine' ? .5 : kind === 'snag' ? .3 : .16, pts = [V(0, -.5, 0)]; let dx = (R() - .5) * .05, dz = (R() - .5) * .05;
    for (let i = 1; i <= 12; i++) { const p = pts[i - 1].clone(); dx += (R() - .5) * wob * .07; dz += (R() - .5) * wob * .07; dx *= .9; dz *= .9; p.x += dx * H / 12; p.z += dz * H / 12; p.y = -.5 + (H + .5) * i / 12; pts.push(p); }
    const topR = kind === 'snag' ? .11 : .02, rad = t => mix(o.r, topR, Math.pow(t, kind === 'pine' ? 1.15 : .92)) * (1 + .55 * Math.exp(-t * H / .5)), at = t => { const f = clamp(t) * 12, i = Math.min(11, f | 0); return pts[i].clone().lerp(pts[i + 1], f - i); };
    const from = part === 'top' ? cut : 0, to = part === 'stump' ? cut : 1, seen = t => t >= from && t <= to, shift = part === 'top' ? at(cut) : V();
    const tear = Array.from({ length: 12 }, () => R() - .3), tint = 1 - .1 * R(), red = kind === 'pine';
    const barkAt = t => { const g = from + (to - from) * t, k = tint * (.62 + .38 * clamp(g * H / 2.4)); return red ? [mix(bark[0] * .8, .36, clamp(g * 2 - .5)) * k, mix(bark[1] * .85, .15, clamp(g * 2 - .5)) * k, mix(bark[2] * .9, .07, clamp(g * 2 - .5)) * k] : [bark[0] * k, bark[1] * k, bark[2] * k]; };
    { const n = part === 'stump' ? 3 : D.seg, P = Array.from({ length: n + 1 }, (_, i) => at(from + (to - from) * Math.pow(i / n, part === 'stump' ? 1 : 1.25))); tube(wood, P, t => rad(from + (to - from) * Math.pow(t, part === 'stump' ? 1 : 1.25)), D.sides, barkAt, { lobes: lod < 2 && part !== 'top' ? .3 : 0, ragged: part ? .5 : kind === 'snag' ? .6 : 0, tornStart: part === 'top', tear }); }
    if (part && lod < 2) torn(wood, at(cut), at(cut + .02).sub(at(cut - .02)).normalize().multiplyScalar(part === 'top' ? -1 : 1), rad(cut) * .95, R, part === 'top' ? 1.1 : 1.5, lod);
    if (kind === 'snag' && lod < 2) torn(wood, at(1), at(1).sub(at(.95)).normalize(), topR, R, 1.2, 1);
    // roots running out over the ground from the foot
    if (part !== 'top' && kind !== 'sapling') { const n = 4 + seed % 3; for (let i = 0; i < n; i++) { const a = i / n * TAU + R() * .8, l = o.r * (4 + 4.5 * R()), c = Math.cos(a), s = Math.sin(a), bendy = (R() - .5) * .9, y = .42 * o.r / .3; if (!lod) tube(wood, [V(c * o.r * .5, y, s * o.r * .5), V(c * (o.r + l * .22), y * .28, s * (o.r + l * .22)), V(c * l * .62 - s * bendy * l * .2, -.02, s * l * .62 + c * bendy * l * .2), V(c * l - s * bendy * l * .5, -.3, s * l + c * bendy * l * .5)], t => o.r * mix(.42, .12, t), 5, bark.map(v => v * .72)); } }
    // dead twigs and stubs on the bare part of the trunk
    for (let i = 0; i < o.dead; i++) {
      const t = kind === 'snag' ? .12 + .86 * (i + R()) / o.dead : .07 + (o.clear - .03) * (i + R()) / o.dead, a = i * 2.39996 + R(), l = (kind === 'snag' ? 1.5 * (1 - t) + .25 : .5 + 1.5 * t / Math.max(.2, o.clear)) * (.35 + .9 * R()), sag = R() * .5, bend = (R() - .5) * .8, w = .012 + .022 * R() + (kind === 'snag' ? .018 : 0);
      if (!D.dead || i % D.dead || !seen(t)) continue; const p = at(t), c = Math.cos(a), s = Math.sin(a), q = p.clone().add(V(c * l * .5, -sag * l * .3, s * l * .5)), e = p.clone().add(V(c * l - s * bend * l * .4, -sag * l * .8, s * l + c * bend * l * .4)); tube(wood, [p, q, e], u => w * (lod ? 1.7 : 1) * (1 - .8 * u), 3, bark.map(v => v * 1.15));
    }
    // the green
    const card = (p, out, q, k) => { if (k % D.every) return; bough(leaf, p, out, { ...q, w: q.w * (kind === 'pine' ? 1 + (D.w - 1) * .5 : D.w), len: q.len * (lod ? 1.06 : 1), segs: D.segs === 1 ? 1 : kind === 'pine' ? 2 : D.segs, pitch: lod ? q.pitch + q.bend * .4 : q.pitch, bend: lod ? 0 : q.bend }); };
    if (o.limbs) {
      let k = 0; for (let i = 0; i < o.n; i++) {
        const u = (i + R() * .7) / o.n, t = o.clear + (.985 - o.clear) * u, a = i * 2.39996 + R() * .9, l = o.wide * (.5 + .62 * Math.sin(PI * (.2 + u * .72))) * (.7 + .5 * R()), up = mix(.05, .95, u) + (R() - .5) * .3, out = V(Math.cos(a), 0, Math.sin(a)), p = at(t), mid = p.clone().addScaledVector(out, l * .55).add(V(0, l * .3 * up, 0)), end = p.clone().addScaledVector(out, l * .96).add(V(0, l * (.35 + .7 * up), 0));
        const on = seen(t); if (on && lod < 2) tube(wood, [p, mid, end], q => rad(t) * .42 * (1 - .8 * q), lod ? 3 : 5, barkAt(1)); const m = 15 + (R() * 5 | 0);
        for (let j = 0; j < m; j++) { const v = .32 + .72 * (j + R() * .6) / m, q = v < .55 ? p.clone().lerp(mid, v / .55) : mid.clone().lerp(end, (v - .55) / .45), b = a + (R() - .5) * 3.6, sp = l * .17 * (1 + R()); q.add(V((R() - .5) * sp, (R() - .3) * sp * .7, (R() - .5) * sp)); const gone = R() < o.gaps, len = .95 + .75 * R(), pitch = -.1 + 1.1 * R(), low = .42 + .3 * v + .25 * R(); if (on && !gone) card(q, V(Math.cos(b), 0, Math.sin(b)), { len, w: len * .95, pitch, bend: .3, fold: .5, sh: [low, low + .35] }, k); k++; }
      }
    } else for (let i = 0; i < o.n; i++) {
      // in tiers, as they grow a year at a time, but no two years alike
      const tiers = Math.round(o.n / 5.2), u0 = i / o.n, tier = (Math.floor(u0 * tiers) + .5) / tiers, u = clamp(mix(tier, u0, .45) + (R() - .5) * .018), t = o.clear + (.992 - o.clear) * u, a = i * 2.39996 + R() * .5, lop = 1 + .2 * Math.sin(a + seed * 2.1) + .12 * Math.sin(u * 23 + seed), full = Math.pow(1 - u, o.fall) * (u < .06 ? .72 + u * 4.6 : 1), len = Math.max(.32, o.wide * full * lop * (.74 + .42 * R())), pitch = mix(o.p0, o.p1, Math.pow(u, 1.3)) + (R() - .5) * .22, gone = R() < o.gaps, dark = .42 + .2 * u, r1 = R(), r2 = R(), r3 = R();
      if (gone || !seen(t)) continue; const out = V(Math.cos(a), 0, Math.sin(a)); card(at(t).addScaledVector(out, rad(t) * .5), out, { len, w: Math.min(len * (.6 + .2 * r1) + .22, 2.9), pitch, bend: o.bend * (.7 + .6 * r2), fold: .3 + .34 * r3, sh: [dark, .86 + .26 * r1] }, i);
    }
    if (o.n && !o.limbs && seen(.99)) for (let i = 0; i < 3; i++) card(at(.955), V(Math.cos(i * 2.1), 0, Math.sin(i * 2.1)), { len: H * .058, w: H * .017, pitch: 1.42 + .05 * i, bend: .08, fold: .3, sh: [.8, 1.05] }, i * (lod ? D.every : 1));
    if (part === 'top') for (const b of [wood, leaf]) for (let i = 0; i < b.p.length; i += 3) { b.p[i] -= shift.x; b.p[i + 1] -= shift.y; b.p[i + 2] -= shift.z; }
    return { wood: geo(wood), leaf: geo(leaf), h: part === 'top' ? H * (1 - cut) : part ? H * cut : H, r: o.r, kind, leafCol: o.leaf, wide: o.wide };
  }
  const shape = (key, lod = 0) => once(`tree ${key} ${lod}`, () => grow(key, lod));

  // ------------------------------------------------------------------ things on the ground
  function lump(seed, detail, flat, col, grain = .3) {
    const g = new T.IcosahedronGeometry(1, detail), P = g.attributes.position, R = rng(seed), w = Array.from({ length: 5 }, () => [V(R() - .5, R() - .5, R() - .5).normalize(), .35 + R() * .5]), b = buf(), v = V(), c = rgb(col), seen = new Map();
    // cut by a few planes, as stone breaks, and rounded a little
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const key = [v.x, v.y, v.z].map(q => q.toFixed(3)).join(); let k = seen.get(key); if (!k) { const q = v.clone(); for (const [n, d] of w) { const over = q.dot(n) - d - .15; if (over > 0) q.addScaledVector(n, -over * .85); } q.multiplyScalar(1 + (R() - .5) * grain * .35); q.y *= flat; const s = .8 + R() * .35; seen.set(key, k = [q, s]); } vert(b, k[0], v, k[0].x * .8 + k[0].z * .3, k[0].y * .8 + k[0].z * .5, c.map(q => q * k[1])); b.i.push(i); }
    const out = geo(b); if (detail > 1) { const m = T.BufferGeometry.prototype.computeVertexNormals; m.call(out); } else out.computeVertexNormals(); return out;
  }
  const PROPS = {
    // A shuttlecock of fronds, each a painted card with three bends in it.
    fern() { const b = buf(), R = rng(41); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + (R() - .5) * .5, l = .62 + .4 * R(); bough(b, V(Math.cos(a) * .03, 0, Math.sin(a) * .03), V(Math.cos(a), 0, Math.sin(a)), { len: l, w: l * .36, pitch: 1.12 - .25 * R(), bend: -1.35 - .4 * R(), fold: .18, segs: 3, sh: [.45, 1.05] }); } return { leaf: geo(b) }; },
    // A low bush: young shoots from one root, the outer ones lying nearly flat.
    shrub() { const b = buf(), R = rng(47); for (let i = 0; i < 15; i++) { const a = i * 2.39996 + R() * .4, up = i / 15, l = .5 + .35 * R(); bough(b, V(Math.cos(a) * .05, 0, Math.sin(a) * .05), V(Math.cos(a), 0, Math.sin(a)), { len: l, w: l * .55, pitch: .25 + 1.05 * up, bend: -.25 - .3 * R(), fold: .3, segs: 2, sh: [.5, 1.05] }); } return { leaf: geo(b) }; },
    grass() { const b = buf(), R = rng(43); for (let i = 0; i < 6; i++) { const a = i / 6 * PI + R() * .3, w = .3 + .12 * R(), h = .34 + .26 * R(), c = Math.cos(a), s = Math.sin(a), ox = (R() - .5) * .3, oz = (R() - .5) * .3, lx = (R() - .5) * .16, k = [[-w, 0], [w, 0], [w, h], [-w, h]].map(([x, y], j) => vert(b, V(ox + c * x + (y ? lx : 0), y - .02, oz + s * x + (y ? lx : 0)), V(0, 1, 0), j === 1 || j === 2 ? 1 : 0, y ? 1 : 0, y ? [1, 1, 1] : [.4, .4, .4])); b.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); } return { leaf: geo(b) }; },
    rock: () => ({ stone: lump(5, 3, .72, '#6d6a64') }), rock2: () => ({ stone: lump(12, 3, .55, '#65625e') }), stone: () => ({ stone: lump(8, 1, .7, '#6a645b', .5) }),
    // An old trunk, long down.
    log() { const b = buf(), R = rng(51), P = Array.from({ length: 6 }, (_, i) => V((R() - .5) * .16, .2 + (R() - .5) * .06, i * 1.5 - 3.75)), tear = Array.from({ length: 12 }, () => R() - .4), bark = rgb('#4c4037'); tube(b, P, t => .27 - .09 * t, 9, bark, { ragged: .4, tear }); torn(b, P[0].clone(), V(0, 0, -1), .25, R, .5, 1); torn(b, P[5].clone(), V(0, 0, 1), .17, R, .7, 1); for (let i = 0; i < 7; i++) { const p = P[1 + i % 4], a = R() * PI, l = .25 + .7 * R(); tube(b, [p.clone(), p.clone().add(V(Math.cos(a) * l, Math.sin(a) * l, .3 * l))], t => .035 * (1 - .6 * t), 4, bark); } return { wood: geo(b) }; },
    // A torn-off branch, bare but for its twigs; needles on some come as a second part.
    branch() { const b = buf(), f = buf(), R = rng(57), P = [V(0, .05, -1), V(.12, .1, -.3), V(.06, .07, .4), V(.2, .05, 1)], bark = rgb('#54463b'); tube(b, P, t => .042 * (1 - .75 * t), 5, bark); torn(b, P[0], V(0, .1, -1).normalize(), .035, R, .2, 1); for (let i = 0; i < 6; i++) { const p = P[1 + i % 3].clone(), s = i % 2 ? 1 : -1, l = .3 + .4 * R(), out = V(s * .8, 0, .6).normalize(); tube(b, [p, p.clone().addScaledVector(out, l).add(V(0, .08 * R(), 0))], t => .014 * (1 - .7 * t), 3, bark); if (i > 1) bough(f, p, out, { len: l * 1.5, w: l, pitch: .06, bend: -.1, fold: .12, segs: 1, sh: [.6, 1] }); } bough(f, P[2], V(.2, 0, 1).normalize(), { len: .9, w: .55, pitch: 0, bend: -.05, fold: .15, segs: 1, sh: [.6, 1] }); return { wood: geo(b), leaf: geo(f) }; },
    // A splinter as long as an arm, and a slab of bark.
    shard() { const b = buf(), R = rng(61), P = [V(-.5, .02, 0), V(-.15, .05, .02), V(.5, .015, -.02)]; tube(b, P, t => t < .05 ? .012 : .045 * (1 - .93 * t), 4, (t, a) => (a > 2 && a < 4 ? PALE2 : PALE).map(c => c * (.85 + .2 * R()))); return { wood: geo(b) }; },
    bark() { const b = buf(), R = rng(63), n = 5, dark = rgb('#4d4036'), pale = rgb('#a57c52'); for (const s of [1, -1]) { const at = b.p.length / 3; for (let i = 0; i <= 3; i++) for (let k = 0; k <= n; k++) { const a = (k / n - .5) * 1.7, w = .17 + (s < 0 ? -.012 : 0), z = (i / 3 - .5) * .9 + (i % 3 ? 0 : (R() - .5) * .22); vert(b, V(Math.sin(a) * w, Math.cos(a) * w - .1, z), V(Math.sin(a) * s, Math.cos(a) * s, 0), k / n, i / 3, s > 0 ? dark : pale); } for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const p = at + i * (n + 1) + k, q = p + n + 1; s > 0 ? b.i.push(p, q, p + 1, p + 1, q, q + 1) : b.i.push(p, p + 1, q, p + 1, q + 1, q); } } return { wood: geo(b) }; },
    // What an uprooted tree lifts with it: a plate of earth across +y, its roots torn through the rim. One metre in radius.
    rootplate() {
      const b = buf(), R = rng(67), P = [], n = 18, bark = rgb('#55453a'), earth = q => { const k = .7 + .6 * R(); return DIRT.map(c => c * k * q); };
      for (const s of [1, -1]) { const at = b.p.length / 3, rows = [0, .3, .62, .9, 1.02]; for (const r of rows) for (let k = 0; k < n; k++) { const a = k / n * TAU, w = r * (1 + (r > .5 ? .22 * Math.sin(a * 3 + 1) + .16 * Math.sin(a * 7) : 0)), y = s > 0 ? .1 * (1 - r) + .06 * R() : -(.36 * (1 - r * r) + .1 * R()); vert(b, V(Math.cos(a) * w, r > 1 ? -.05 : y, Math.sin(a) * w), V(Math.cos(a) * r, s * (1.1 - r), Math.sin(a) * r).normalize(), Math.cos(a) * w * .16, Math.sin(a) * w * .16, earth(s > 0 ? .8 : 1)); } for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < n; k++) { const p = at + i * n + k, q = at + i * n + (k + 1) % n; s > 0 ? b.i.push(p, q, p + n, q, q + n, p + n) : b.i.push(p, p + n, q, q, p + n, q + n); } }
      for (let i = 0; i < 17; i++) { const a = i * 2.39996 + R(), c = Math.cos(a), s = Math.sin(a), r0 = .3 + .5 * R(), l = .35 + .75 * R(), dn = -.1 - .5 * R(), tw = (R() - .5) * 1.2; P[0] = V(c * r0, -.12, s * r0); P[1] = V(c * (r0 + l * .5) - s * tw * .2, dn * .6 - .1, s * (r0 + l * .5) + c * tw * .2); P[2] = V(c * (r0 + l) - s * tw * l * .7, dn, s * (r0 + l) + c * tw * l * .7); tube(b, P.slice(), t => (.075 - .04 * R()) * (1 - .85 * t), 5, bark); }
      return { wood: geo(b) };
    },
  };
  const prop = name => once('prop ' + name, PROPS[name]);

  // ------------------------------------------------------------------ painted sprays
  // One bough seen from above, foot at the lower edge: side twigs, twigs on those, needles along all of them and air between. A dark pass first,
  // for the mass of needles beneath, then the needles that catch the light. far: fewer, thicker strokes, for cards seen small.
  const needles = far => once('needles' + far, () => edge(tex(cv(far ? 512 : 1024, far ? 512 : 1024, (g, n) => {
    const R = rng(77 + far), k = n / 1024, twigs = [], M = far ? 12 : 17; g.fillStyle = 'rgba(92,104,76,.02)'; g.fillRect(0, 0, n, n); g.lineCap = 'round';
    const twig = (x, y, a, l, w, depth) => { const bend = (R() - .5) * .35 - Math.sign(Math.cos(a)) * .22 * (depth ? 1 : 0), m = Math.max(3, l / (26 * k) | 0), P = [[x, y, a]]; for (let i = 1; i <= m; i++) { const c = a + bend * i / m + (R() - .5) * .1; x += Math.cos(c) * l / m; y += Math.sin(c) * l / m; P.push([x, y, c]); if (depth === 1 && i < m && i % (far ? 2 : 1) === 0 && R() < .9) { const s = i % 2 ? 1 : -1; twig(x, y, c + s * (.75 + R() * .3), l * .28 * (1.05 - i / m) + 10 * k, w * .6, 2); } } twigs.push([P, w, depth]); };
    for (let i = 0; i < M; i++) for (const s of [-1, 1]) { if (R() < .07) continue; const t = (i + .3 + R() * .5) / M, y = n - 8 * k - t * (n - 70 * k), env = t < .3 ? .42 + t * 1.95 : 1 - ((t - .3) / .7) ** 1.35 * .93; twig(n / 2, y, -PI / 2 + s * (1.02 - .38 * t + (R() - .5) * .14), n * .485 * env * (.74 + .34 * R()), 5 * k, 1); }
    twig(n / 2, n - 2, -PI / 2, n * .975, 9 * k, 0);
    for (const [P, w, d] of twigs) { g.strokeStyle = 'rgb(52,58,42)'; g.lineWidth = (far ? 22 : 11) * k * (d === 2 ? .85 : 1); g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.strokeStyle = '#4a3b2d'; g.lineWidth = w; g.stroke(); }
    for (const [P, , d] of twigs) for (let i = 1; i < P.length; i++) { const [x0, y0] = P[i - 1], [x1, y1, a] = P[i], L = Math.hypot(x1 - x0, y1 - y0), m = Math.max(1, L / ((far ? 9 : 4.6) * k) | 0), tip = i / P.length; for (let j = 0; j < m; j++) for (const s of [-1, 1]) { const u = (j + R()) / m, c = a + s * (.55 + R() * .55), l = (far ? 25 : 14.5) * k * (.75 + .5 * R()) * (1 - .25 * tip), q = (112 + 70 * tip + 58 * R()) * (d === 2 ? 1.08 : 1) | 0, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; g.strokeStyle = `rgb(${q * .93 | 0},${Math.min(255, q)},${q * .78 | 0})`; g.lineWidth = (far ? 5.4 : 2.5) * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(c) * l, y + Math.sin(c) * l); g.stroke(); } }
  }))));
  // Pine: a few forked twigs, each ending in a brush of long needles, sky between them.
  const tufts = () => once('tufts', () => edge(tex(cv(512, 512, (g, n) => {
    const R = rng(83), ends = []; g.fillStyle = 'rgba(88,98,74,.02)'; g.fillRect(0, 0, n, n); g.lineCap = 'round'; g.strokeStyle = '#5c4735';
    const twig = (x, y, a, l, w, d) => { const e = [x + Math.cos(a) * l, y + Math.sin(a) * l]; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(...e); g.stroke(); if (!d) { ends.push([...e, a]); return; } for (const s of [-.75, 0, .8]) twig(...e, a + s + (R() - .5) * .35, l * (.55 + .2 * R()), w * .6, d - 1); };
    twig(n / 2, n - 4, -PI / 2, 150, 8, 2); for (const pass of [0, 1]) for (const [x, y, a] of ends) for (let i = 0; i < (pass ? 34 : 22); i++) { const c = a + (R() - .5) * 3.9, l = 40 + R() * 38, q = pass ? 112 + 100 * R() | 0 : 58, ox = (R() - .5) * 16, oy = (R() - .5) * 16; g.strokeStyle = `rgb(${q * .93 | 0},${q},${q * .8 | 0})`; g.lineWidth = pass ? 2.3 : 5; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(c) * l * .6, y + oy + Math.sin(c) * l * .6, x + ox + Math.cos(c + .18) * l, y + oy + Math.sin(c + .18) * l); g.stroke(); }
  }))));
  const edge = t => { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 4; return K.shared(t); };
  const frond = () => once('frond', () => edge(tex(cv(256, 512, (g, w, h) => {
    const R = rng(91); g.fillStyle = 'rgba(200,214,180,.02)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 34; i++) { const t = i / 34, y = h - 20 - t * (h - 40), l = w * .47 * Math.sin(PI * Math.min(1, .16 + t * .5) + .0) * (1 - t) ** .55 * 1.05; for (const s of [-1, 1]) { const a = -.42 - .25 * t, n = 9; for (let k = 0; k < n; k++) { const u = k / n, px = w / 2 + s * Math.cos(a) * l * u, py = y + Math.sin(a) * l * u, m = 8.5 * (1 - u * .8), q = 165 + 80 * R() | 0; g.fillStyle = `rgb(${q * .86 | 0},${q},${q * .66 | 0})`; g.beginPath(); g.ellipse(px, py, m, m * .55, s * -a - s * .5, 0, TAU); g.fill(); } } }
    g.strokeStyle = '#8a7a4c'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 26); g.stroke();
  }))));
  const blades = () => once('blades', () => edge(tex(cv(256, 256, (g, w, h) => { const R = rng(95); g.fillStyle = 'rgba(150,154,120,.02)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const u = (i + R()) / 46, x = w * (.2 + .6 * u), mid = Math.sin(PI * u), l = h * (.24 + .7 * mid * (.45 + .55 * R())), b = (u - .5) * 130 + (R() - .5) * 60, q = 105 + R() * 115 | 0, dry = R() < .3; g.fillStyle = `rgb(${q * (dry ? 1.05 : .82) | 0},${q * .96 | 0},${q * (dry ? .66 : .58) | 0})`; g.beginPath(); g.moveTo(x - 2.6, h); g.quadraticCurveTo(x + b * .25 - 2, h - l * .6, x + b, h - l); g.quadraticCurveTo(x + b * .25 + 2.2, h - l * .6, x + 2.6, h); g.fill(); } }))));
  // Stone: grain, stains and a few cracks, the same at any turn.
  const stoneTex = () => once('stoneTex', () => { const n = 256, a = cv(n, n, () => {}), b = cv(n, n, () => {}), g = a.getContext('2d'), h = b.getContext('2d'), R = rng(99); g.fillStyle = '#b9b6b0'; g.fillRect(0, 0, n, n); h.fillStyle = '#808080'; h.fillRect(0, 0, n, n); for (let i = 0; i < 260; i++) { const x = R() * n, y = R() * n, r = 5 + R() * 34, d = R() < .5; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) for (const c of [g, h]) { const f = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); f.addColorStop(0, d ? 'rgba(60,58,54,.22)' : 'rgba(236,234,226,.2)'); f.addColorStop(1, 'rgba(128,128,128,0)'); c.fillStyle = f; c.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } } for (let i = 0; i < 4200; i++) { const x = R() * n, y = R() * n, v = R() < .5; g.fillStyle = v ? 'rgba(40,38,36,.3)' : 'rgba(250,248,240,.3)'; g.fillRect(x, y, 1.6, 1.6); h.fillStyle = v ? '#555' : '#aaa'; h.fillRect(x, y, 1.6, 1.6); } for (let i = 0; i < 9; i++) { let x = R() * n, y = R() * n, t = R() * TAU; for (const c of [g, h]) { c.strokeStyle = 'rgba(30,28,26,.55)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); } for (let k = 0; k < 8; k++) { t += (R() - .5) * 1.1; x += Math.cos(t) * 12; y += Math.sin(t) * 12; g.lineTo(x, y); h.lineTo(x, y); } g.stroke(); h.stroke(); } return { map: K.shared(tex(a)), bumpMap: K.shared(tex(b, false)) }; });

  // ------------------------------------------------------------------ finishes
  // Snow and moss lie on what faces up. Both are read in the world, so a fallen trunk is covered on its new upper side.
  function dress(m, U, key, o = {}) {
    const before = m.onBeforeCompile, own = m.customProgramCacheKey();
    m.onBeforeCompile = sh => {
      before?.call(m, sh); Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 frW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w = vec4( transformed, 1. );
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        frW = ( modelMatrix * w ).xyz; }`);
      sh.fragmentShader = 'uniform float frSnow, frMoss; varying vec3 frW;\n' + sh.fragmentShader.replace('#include <lights_physical_fragment>', `{
          float up = dot( normal, normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ) ), k = fract( sin( dot( floor( frW.xz * 9. ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ), n = .5 + .28 * sin( frW.x * 1.7 + 2. * sin( frW.z * .9 ) ) + .22 * sin( frW.z * 3.1 + frW.y * 2.3 );
          ${o.moss ? `float mo = smoothstep( .15, .8, up + .5 * ( n - .5 ) ) * frMoss * smoothstep( .1, .65, n + .15 * k ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .056, .062, .03 ) * ( .7 + .5 * k ), mo * ${o.moss.toFixed(2)} );` : ''}
          float sn = smoothstep( frSnow - 45., frSnow + 45., frW.y + ( n - .5 ) * 34. ) * smoothstep( ${o.leaf ? '.35, .95' : '.28, .72'}, up + .35 * ( n - .5 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .74, .79, .87 ) * ( .92 + .08 * k ), sn * ${o.leaf ? '.7 * smoothstep( .3, .62, n + .3 * k - .1 )' : '.96'} );
        }
        #include <lights_physical_fragment>`);
    };
    m.customProgramCacheKey = () => '616-forest-' + key + own; return m;
  }
  function mats(U) {
    const bark = N.barkTex(), green = (map, thru, key, cut = .36, rough = .82) => dress(N.leafy(new T.MeshStandardMaterial({ color: '#fff', roughness: rough, map, alphaTest: cut, side: T.DoubleSide, vertexColors: true }), thru, 'fr'), U, key, { leaf: 1 });
    // The leaf patch of nature.js lets light through whatever stands before the leaf: in a wood at night almost none.
    return {
      wood: dress(std('#ffffff', .94, 0, { map: bark.map, bumpMap: bark.bumpMap, bumpScale: .035, vertexColors: true, side: T.DoubleSide }), U, 'wood', { moss: .75 }),
      needles: green(needles(0), .025, 'leaf'), far: green(needles(1), .025, 'leaf', .4), tuft: green(tufts(), .03, 'leaf', .34), fern: green(frond(), .05, 'leaf', .4, .7), grass: green(blades(), .06, 'leaf', .4),
      stone: dress(std('#ffffff', .92, 0, { map: stoneTex().map, bumpMap: stoneTex().bumpMap, bumpScale: .02, vertexColors: true }), U, 'stone', { moss: .5 }),
    };
  }

  // ------------------------------------------------------------------ the far trees
  // Each near tree drawn once from the side into a strip of an atlas: colour as it is, before any light.
  const FAR = ['spruce1', 'spruce2', 'spruce3', 'fir1', 'fir2', 'thin1', 'thin2', 'pine1'], TILE = [192, 512], SPAN = TILE[0] / TILE[1];
  const atlas = r => once('atlas', () => {
    const cols = FAR.length, rt = new T.WebGLRenderTarget(TILE[0] * cols, TILE[1], { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }), sc = new T.Scene(), cam = new T.OrthographicCamera(0, 1, 1, 0, -20, 20);
    const flat = map => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: map }, tint: { value: new T.Color() } }, vertexShader: 'attribute vec3 color; varying vec3 c, n; varying vec2 v; void main() { c = color; v = uv; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'uniform sampler2D map; uniform vec3 tint; varying vec3 c, n; varying vec2 v; void main() { vec4 t = texture2D( map, v ); if ( t.a < .36 ) discard; gl_FragColor = vec4( t.rgb * c * tint, 1. ); }' });
    const M = { needles: flat(needles(0)), tuft: flat(tufts()), wood: flat(N.barkTex().map) }, list = [], was = [r.getRenderTarget(), r.toneMapping, r.outputEncoding, r.autoClear, r.getClearAlpha()], col = r.getClearColor(new T.Color()).clone();
    r.toneMapping = T.NoToneMapping; r.outputEncoding = T.LinearEncoding; r.autoClear = false;
    try {
      r.setRenderTarget(rt); r.setClearColor('#0d130b', 0); r.clear();
      FAR.forEach((key, i) => {
        const s = shape(key, 0), high = s.h * 1.02, w = high * SPAN, add = [];
        for (const [g, m, c] of [[s.wood, M.wood, '#ffffff'], [s.leaf, s.kind === 'pine' ? M.tuft : M.needles, s.leafCol]]) if (g) { const mm = m.clone(); mm.uniforms.map.value = m.uniforms.map.value; mm.uniforms.tint.value.set(c); const o = new T.Mesh(g, mm); o.rotation.y = 1.3 * i; sc.add(o); add.push(o); }
        cam.left = -w / 2; cam.right = w / 2; cam.top = high; cam.bottom = 0; cam.updateProjectionMatrix(); rt.viewport.set(i * TILE[0], 0, TILE[0], TILE[1]); rt.scissor.set(i * TILE[0], 0, TILE[0], TILE[1]); rt.scissorTest = true; r.setRenderTarget(rt); r.render(sc, cam);
        for (const o of add) { sc.remove(o); o.material.dispose(); } list.push({ key, h: s.h, high });
      });
      rt.scissorTest = false; rt.viewport.set(0, 0, TILE[0] * cols, TILE[1]); rt.scissor.set(0, 0, TILE[0] * cols, TILE[1]); r.setRenderTarget(null);
    } finally { [, r.toneMapping, r.outputEncoding, r.autoClear] = was; r.setClearColor(col, was[4]); r.setRenderTarget(was[0]); }
    K.shared(rt.texture); K.shared(rt); return { tex: rt.texture, list, cols, span: SPAN };
  });

  N.conifer = { KINDS, CUT, shape, prop, mats, atlas, dress, keys: Object.keys({ spruce1: 1, spruce2: 1, spruce3: 1, fir1: 1, fir2: 1, thin1: 1, thin2: 1, thin3: 1, pine1: 1, pine2: 1, snag1: 1, snag2: 1, sapling1: 1 }), far: FAR };
})();
