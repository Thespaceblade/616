// 616 | the Destroyer of Thor (2011): Odin's empty suit of enchanted armour, for every scene that shows it.
//
//   const f = DESTROYER.figure(S, x, z, { pose, visor, heat, y, ry, scale, phase, lod })
//     into S (or any Object3D). Origin between the feet, facing +z, metres, 3.7 m tall at scale 1.
//     pose    'stand' (default), 'walk' (phase: seconds into the step), 'fire' (leaning into it; visor and heat start at 1 and .8)
//     visor   0 closed to 1 open: the slats of the face sink behind the chin and leave the two windows on the furnace
//     heat    0 cold steel to 1: how much shines through the gaps between the slats (and through the eyes)
//     lod     0 near, 1 middle, 2 far. CH.settleAll picks one by size on the screen, as for every other figure
//   DESTROYER.mouth(f)              { position, direction } of the fire, in the world: the open face, and the way the head looks
//   DESTROYER.aim(f, [x, y, z])     turns the head to a point of the world, as far as the neck goes; gives back mouth(f)
//   DESTROYER.blast(S, f, { to | direction, ... })   the beam, an EFFECTS.plasma from the open face; other options go on to it, and its
//                                   handle comes back. With `to` the head is aimed first. Needs core/effects.js and core/effects-bolt.js.
//                                   Call it once the figure is in its place: the beam does not follow it
//   DESTROYER.set(f, { visor, heat })   changes them before the scene is drawn (afterwards the figure is joined with others: lib.js batch)
//   DESTROYER.lay(f)                lays the slats again after joints were moved; CH.settle does it by itself, once
//   f.rig: the usual one (core/characters.js): head, trunk, body, legs[i], knees[i], feet[i], hands[i],
//          arms[i].{ shoulder, elbow, hand, upper, fore, palm, orient(), reach(x, y, z, elbow hint x, y, z) }; i = 0 is the -x side.
//          Lengths inside the rig are those of a figure of 1.85: reach() takes the same numbers as for anyone else.
//
// How it is made: a dark core with the slats standing clear of it, so the glow is the core seen through real gaps. The slats of a limb
// run along one curve through its joints, and a bend spreads over the slats near it, which is also how the film's own model was rigged.
//
// As in the film (stills of Luma Pictures, Legacy Effects and Marvel, named in the pull request): the body of a couple of hundred separate
// slats; the plain helmet with a nose bar, two slits for eyes and four slats a side below them; the flat angular plate on top, with its
// channel and two raised wings; the ladder of small plates at the throat; the seam down the breast; the riveted strip with spikes over
// the shoulders and down the outside of the arms and legs; dark, worn, slightly bronzed steel; the orange light in the gaps.
// Judged: the height. The full-size figure made for the film stood 9 feet (2.74 m), and the one on screen was "much taller"
// (Luma's Vincent Cirelli to Art of VFX, 2011); beside a car in the street it is at least 3.6 m, so 3.7 is drawn. Also judged: the
// back, the hands close up and the feet (no clear picture found), how many slats there are and where each one lies, how the
// slats of the face get out of the way, and the walk.
// Not as in the film: the dents and scratches are one small painted sheet, nothing slides or gives as it moves, and no flames
// lick out of the gaps.
window.DESTROYER = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sides = [-1, 1], TALL = 3.7, SCALE = TALL / 1.83;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bell = (x, w) => Math.exp(-(x * x) / (w * w));
  // A row of [place, ...numbers] read anywhere between its places, smoothly.
  const rows = L => q => {
    let i = 0; while (i < L.length - 2 && q > L[i + 1][0]) i++; const A = L[i], B = L[i + 1], P = L[i - 1] || A, N = L[i + 2] || B, h = B[0] - A[0], t = clamp((q - A[0]) / h), t2 = t * t, t3 = t2 * t;
    return A.slice(1).map((a, k) => { const b = B[k + 1], ma = P === A ? b - a : (b - P[k + 1]) / (B[0] - P[0]) * h, mb = N === B ? b - a : (N[k + 1] - a) / (N[0] - A[0]) * h; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b + (t3 - t2) * mb; });
  };

  // ------------------------------------------------------------------ the numbers of the body, in a figure of 1.85
  const HIP = .925, UPPER = .30, FORE = .28, THIGH = .432, SHIN = .416, SOLE = .092, SHOULDER = [.264, .54, -.008], HEAD = [0, .818, .014], PELVIS = .1;
  // the trunk by height above the hips: half its width, front and back
  const TRUNK = rows([[-.13, .03, .035, .04], [-.09, .075, .07, .085], [-.03, .138, .098, .122], [.04, .168, .108, .13], [.12, .160, .105, .108], [.2, .164, .110, .1], [.3, .2, .124, .12], [.4, .232, .142, .142], [.47, .23, .144, .14], [.53, .2, .126, .13], [.575, .166, .108, .118], [.615, .134, .093, .106], [.66, .104, .08, .092], [.7, .085, .073, .08], [.76, .076, .069, .073]]);
  // a limb by its joints (whole numbers): outwards, inwards, to the front, to the back
  const ARM = rows([[0, .058, .08, .06, .064], [.5, .09, .085, .122, .122], [1, .104, .08, .116, .112], [1.35, .087, .072, .096, .086], [1.8, .068, .063, .069, .069], [2, .066, .06, .063, .067], [2.25, .075, .065, .068, .07], [2.6, .062, .053, .056, .056], [3, .042, .037, .037, .037]]);
  const LEG = rows([[-.3, .015, .05, .06, .075], [-.12, .066, .07, .088, .104], [0, .098, .086, .108, .12], [.3, .112, .094, .12, .116], [.65, .099, .086, .107, .098], [1, .075, .072, .086, .073], [1.3, .09, .074, .074, .1], [1.65, .071, .063, .064, .078], [2, .05, .048, .053, .056]]);

  // ------------------------------------------------------------------ finishes: kept from scene to scene, as the figures' are (K.lend)
  const kept = new Map(), once = (k, make) => { let v = kept.get(k); if (!v) kept.set(k, v = make()); return v; };
  function sheet(name, size, paint) { return once(name, () => { const c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size, K.rng(size + name.length)); const t = K.tex ? K.tex(c, name !== 'worn-height') : new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }); }
  // Marks of any kind go round the edge of the sheet, so that it repeats without a seam.
  const round = (S, x, y, r, f) => { for (const i of [-S, 0, S]) for (const j of [-S, 0, S]) if (x + i > -r && x + i < S + r && y + j > -r && y + j < S + r) f(x + i, y + j); };
  const cloud = (e, S, x, y, r, c, a) => round(S, x, y, r, (u, v) => { const g = e.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); e.fillStyle = g; e.fillRect(u - r, v - r, 2 * r, 2 * r); });
  const scratch = (e, S, R, n, c, a) => { for (let i = 0; i < n; i++) { const x = R() * S, y = R() * S, l = (.02 + .1 * R() * R()) * S, d = (R() - .5) * 1.4 + (R() > .7 ? PI / 2 : 0); e.lineWidth = .6 + R() * 1.1; e.strokeStyle = `rgba(${c},${a * (.3 + .7 * R())})`; round(S, x, y, l, (u, v) => { e.beginPath(); e.moveTo(u, v); e.lineTo(u + Math.cos(d) * l, v + Math.sin(d) * l); e.stroke(); }); } };
  const worn = () => sheet('worn', 512, (e, S, R) => {
    e.fillStyle = '#c9c7c4'; e.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) cloud(e, S, R() * S, R() * S, S * (.04 + .16 * R()), i % 3 ? i % 2 ? '96,90,84' : '232,230,226' : '176,138,92', .1 + .2 * R());
    for (let i = 0; i < 80; i++) cloud(e, S, R() * S, R() * S, S * (.004 + .012 * R()), '40,34,30', .12 + .25 * R()); scratch(e, S, R, 110, '255,250,240', .16); scratch(e, S, R, 70, '40,36,32', .2);
  });
  const height = () => sheet('worn-height', 512, (e, S, R) => { e.fillStyle = '#808080'; e.fillRect(0, 0, S, S); for (let i = 0; i < 60; i++) cloud(e, S, R() * S, R() * S, S * (.02 + .07 * R()), i % 2 ? '0,0,0' : '255,255,255', .1 + .14 * R()); for (let i = 0; i < 60; i++) cloud(e, S, R() * S, R() * S, S * (.006 + .012 * R()), '0,0,0', .25); scratch(e, S, R, 90, '0,0,0', .16); });
  const flames = () => sheet('flames', 256, (e, S, R) => { e.fillStyle = '#8a8a8a'; e.fillRect(0, 0, S, S); for (let i = 0; i < 70; i++) { const x = R() * S, y = R() * S, r = S * (.03 + .1 * R()), dark = i % 3 === 0; for (let k = 0; k < 4; k++) cloud(e, S, x + (R() - .5) * r, y + (k - 1.5) * r * .8, r * (1 - .15 * k), dark ? '20,20,20' : '255,255,255', dark ? .22 : .2); } });
  const steel = () => once('steel', () => K.lend(K.mat({ color: '#96938e', map: worn(), bumpMap: height(), bumpScale: .004, roughness: .32, metalness: .88, vertexColors: true })));
  // The light within: orange in the gaps, yellower as it gets hotter. Cold, it is soot.
  const glow = (name, k, hot) => once(name + k.toFixed(2) + hot.toFixed(2), () => K.lend(K.mat({ color: k ? '#120a06' : '#0c0b0a', roughness: .8, metalness: .1, side: T.DoubleSide, ...(k ? { emissive: new T.Color('#ff5a0e').lerp(new T.Color('#ffbe5c'), hot), emissiveIntensity: k, emissiveMap: flames() } : {}) })));
  const coreOf = f => { const h = f.rig.look.heat; return glow('core', h ? .4 + 1.6 * h + 3.4 * h * h : 0, h * .6); }, fireOf = f => { const { visor, heat } = f.rig.look, k = Math.max(heat, visor * .28); return glow('fire', k ? .3 + 7 * k * k + .6 * k : 0, k); };

  // ------------------------------------------------------------------ geometry
  function Sheets() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  const v1 = V(), v2 = V(), v3 = V(), v4 = V();
  Sheets.prototype = {
    put(p, n, c, u, v) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c[0], c[1], c[2]); this.u.push(u, v); return this.p.length / 3 - 1; },
    // A slat: the part of a surface f(a, v, to) between two angles and the seams lo(a), hi(a). It is lifted off the surface by `off`, a little fuller in the middle, and its
    // edges turn in towards the core. way: +1 or -1, which side of f is outside. ring: it closes on itself. fine: 0, 1, 2.
    slat(f, a0, a1, lo, hi, nu, o) {
      const { way, fine, tone = [1, 1, 1], off = 0, deep = .008, puff = .0009, shift = 0, ring = false, edge = .0032, tile = .32 } = o, wide = o.wide || .08, E = Math.min(edge / wide, (a1 - a0) * .2);
      const cols = []; if (!ring && fine < 2) cols.push([a0, -deep, -1, .3]); cols.push([a0, ring ? 0 : -.0012, ring ? 0 : -.8, ring ? 1 : .62]); if (!ring && !fine) cols.push([a0 + E, 0, 0, .95]);
      for (let i = 1; i < nu; i++) cols.push([mix(a0, a1, i / nu), 0, 0, 1]); if (!ring && !fine) cols.push([a1 - E, 0, 0, .95]); cols.push([a1, ring ? 0 : -.0012, ring ? 0 : .8, ring ? 1 : .62]); if (!ring && fine < 2) cols.push([a1, -deep, 1, .3]);
      const first = this.p.length / 3, V0 = [], P = V(), N = V();
      for (const [a, ha, ta, ca] of cols) {
        const y0 = lo(a), y1 = hi(a), d = Math.min(edge / Math.max(1e-4, Math.abs(y1 - y0)), .25), R = fine === 0 ? [[0, -deep, -1, .3], [0, -.0012, -.8, .6], [d, puff, -.05, 1], [1 - d, puff, .05, 1], [1, -.0012, .8, .6], [1, -deep, 1, .3]] : fine === 1 ? [[0, -deep, -1, .3], [0, 0, -.2, .75], [1, 0, .2, .75], [1, -deep, 1, .3]] : [[0, 0, -.16, .68], [1, 0, .16, .68]];
        for (const [t, hv, tv, cv] of R) {
          const y = mix(y0, y1, t), e = 1e-3; f(a, y, P); f(a + .02, y, v1).sub(f(a - .02, y, v2)).normalize(); f(a, y + e, v2).sub(f(a, y - e, v3)).normalize(); N.crossVectors(v2, v1).multiplyScalar(way).normalize();
          P.addScaledVector(N, off + Math.min(ha, 0) + (ha < -.002 && hv > 0 ? 0 : hv < -.002 && ha < -.002 ? 0 : hv)); const k = Math.min(1, ca * (cv === 1 ? 1 : cv)), flat = 1 - .7 * Math.max(Math.abs(ta) === 1 ? 1 : 0, Math.abs(tv) === 1 ? 1 : 0); N.multiplyScalar(flat).addScaledVector(v1, ta).addScaledVector(v2, tv).normalize();
          this.put(P, N, [tone[0] * k, tone[1] * k, tone[2] * k], (a * wide + shift) / tile, (y + shift * 1.7) / tile);
        }
        V0.push(R.length);
      }
      const m = V0[0]; for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < m - 1; j++) { const q = first + i * m + j, r = q + m; way > 0 ? this.i.push(q, q + 1, r, r, q + 1, r + 1) : this.i.push(q, r, q + 1, r, r + 1, q + 1); }
    },
    // The plain surface of f, for the core. hold: where its sheet of flames sits.
    skin(f, a0, a1, y0, y1, nu, nv, way, off, tile = .2) {
      const first = this.p.length / 3, P = V(), N = V(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = mix(a0, a1, i / nu), y = mix(y0, y1, j / nv); f(a, y, P); f(a + .02, y, v1).sub(f(a - .02, y, v2)); f(a, y + 1e-3, v2).sub(f(a, y - 1e-3, v3)); N.crossVectors(v2, v1).multiplyScalar(way).normalize(); P.addScaledVector(N, off); this.put(P, N, [1, 1, 1], a * .1 / tile, y / tile); }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = first + i * (nv + 1) + j, r = q + nv + 1; way > 0 ? this.i.push(q, q + 1, r, r, q + 1, r + 1) : this.i.push(q, r, q + 1, r, r + 1, q + 1); }
    },
    // A cone standing on a point (a spike), or a low dome (a rivet).
    spike(at, up, r, h, n, tone, dome) {
      const x = v1.set(up.y, up.z, up.x).cross(up).normalize().clone(), z = V().crossVectors(up, x), first = this.p.length / 3, rings = dome ? [[1, 0, 0], [.72, .7, .7]] : [[1, 0, .25], [.62, .22, .3]];
      for (const [k, y, t] of rings) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, d = v2.copy(x).multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a)); this.put(v3.copy(at).addScaledVector(d, r * k).addScaledVector(up, h * y), v4.copy(d).addScaledVector(up, t).normalize(), tone, i / n * .1, y * .1); }
      const top = this.put(v3.copy(at).addScaledVector(up, h), up, tone, .05, .1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.i.push(first + i, first + j, first + n + i, first + j, first + n + j, first + n + i, first + n + i, first + n + j, top); }
    },
    // Flat faces, each its own: lists of corners, turned so that they look away from `from`.
    faces(list, tone, from) {
      for (const f of list) { const Q = f.map(q => V(...q)), n = V().crossVectors(v1.subVectors(Q[1], Q[0]), v2.subVectors(Q[2], Q[0])).normalize(), m = Q.reduce((a, q) => a.add(q), V()).divideScalar(Q.length), turn = n.dot(v1.copy(m).sub(from)) < 0; if (turn) n.negate(); const L = turn ? Q.reverse() : Q, first = this.p.length / 3; for (const q of L) this.put(q, n, tone, (q.x + q.y * .4) / .32, (q.z + q.y) / .32); for (let i = 1; i < L.length - 1; i++) this.i.push(first, first + i, first + i + 1); }
    },
    done(M) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); if (M) g.applyMatrix4(M); g.computeBoundingSphere(); return g;
    },
  };
  // Every slat has a tone of its own: a little lighter, darker, bluer or browner than the next.
  const toner = seed => { const R = K.rng(seed); return () => { const k = .82 + .26 * R(), w = .07 * (R() - .35); return [k * (1 + w), k, k * (1 - w * 1.3)]; }; };
  const SPIKE = [.42, .4, .38], RIVET = [.8, .77, .72];

  // ------------------------------------------------------------------ the trunk
  // Angle 0 is the front, + towards +x.
  function trunk(a, y, to) {
    const [w, f, b] = TRUNK(y), s = Math.sin(a), c = Math.cos(a), e = .86 - .12 * bell(y - .43, .12), x = Math.sign(s) * Math.pow(Math.abs(s), e) * w; let z = Math.sign(c) * Math.pow(Math.abs(c), e) * (c > 0 ? f : b);
    if (c > 0) z += c * (.03 * bell(Math.abs(x) - .105, .08) * smooth(.325, .375, y) * smooth(.55, .43, y) - .014 * bell(x, .022) * smooth(.3, .38, y) * smooth(.56, .5, y) + .008 * bell(Math.abs(x) - .05, .035) * smooth(.02, .1, y) * smooth(.32, .26, y));
    else z += c * (.012 * bell(Math.abs(x) - .11, .06) * bell(y - .42, .1) - .014 * bell(x, .03) * smooth(.02, .12, y) * smooth(.58, .5, y) + .02 * bell(Math.abs(x) - .075, .06) * bell(y + .01, .06));
    return to.set(x, y, z);
  }
  // How far a seam climbs from the middle to the sides: steep over the groin, level at the waist, up over the collarbones.
  const climb = (y, a) => { const q = smooth(.15, 1.45, Math.abs(a)), low = smooth(.07, -.12, y), high = bell(y - .55, .08), back = smooth(1.7, 2.7, Math.abs(a)); return (q - back) * (.085 * low + .012 + .06 * high) - .008 * bell(a, .2) * smooth(.3, .4, y); };
  function torso(M, C, fine) {
    const tone = toner(11), gap = .0015, step = [.04, .043][+(fine === 2)], way = -1, nu = [18, 11, 7][fine], wide = .16;
    const seams = []; for (let y = -.118; y < .735; y += y > .3 && y < .5 ? step * .95 : y > .56 ? step * .84 : step) seams.push(y);
    const throat = y => Math.asin(Math.pow((.02 + .013 * smooth(.52, .68, y)) / TRUNK(y)[0], 1 / .82));   // half the angle of the ladder of small plates
    seams.forEach((y, i) => {
      if (i === seams.length - 1) return; const top = seams[i + 1], lo = a => y + climb(y, a) + gap, hi = a => top + climb(top, a) - gap, o = { way, fine, wide, shift: i * .137, deep: y > .29 ? .013 : .008 };
      const spiked = y > -.02 && y < .2 && fine < 2, cut = y > .5 ? throat(y) : y > .29 ? .0018 : 0, part = (a0, a1, n) => M.slat(trunk, a0, a1, lo, hi, n, { ...o, tone: tone() });
      for (const s of sides) {
        const A = cut ? s * cut : 0, B = s * (PI - .004), run = (p, q, n) => p < q ? part(p, q, n) : part(q, p, n);
        // from the front to the back in one piece, or in three round the strip with spikes at the waist
        if (spiked) { run(s * 1.36, s * 1.78, 3); run(s * 1.8, B, nu >> 1); if (s > 0) part(-1.34, 1.34, nu); }
        else if (cut) { run(A + s * (y > .5 ? .012 : 0), s * 1.55, Math.ceil(nu * .55)); run(s * 1.57, B, Math.ceil(nu * .5)); } else { run(s * 1.57, B, Math.ceil(nu * .5)); if (s > 0) part(-1.55, 1.55, nu); }
        if (spiked) for (const [a, r, h] of [[1.57, .0085, .027]]) { const m = (lo(s * a) + hi(s * a)) / 2, p = trunk(s * a, m, V()); M.spike(p, V(s, .08, 0).normalize(), r, h, fine ? 4 : 6, SPIKE); }
      }
      if (y > .5) { const a = cut - .012; M.slat(trunk, -a, a, () => y + gap, () => top - gap, [6, 4, 2][fine], { ...o, off: .003, tone: tone().map(v => v * .9) }); }
    });
    C.skin(trunk, -PI, PI, -.12, .74, [28, 18, 12][fine], [26, 16, 10][fine], way, -.0065);
  }

  // ------------------------------------------------------------------ limbs
  // One curve through the joints of a limb, rounded at each of them. pts: [place, point]; `up` is where its outer side starts.
  function curve(pts, bends, up) {
    const line = []; for (let i = 0; i < pts.length - 1; i++) { const [q0, a] = pts[i], [q1, b] = pts[i + 1], n = 4; for (let k = i ? 1 : 0; k <= n; k++) line.push([mix(q0, q1, k / n), a.clone().lerp(b, k / n)]); }
    for (let r = 0; r < bends; r++) { const was = line.map(l => l[1].clone()); for (let i = 1; i < line.length - 1; i++) line[i][1].copy(was[i]).multiplyScalar(2).add(was[i - 1]).add(was[i + 1]).multiplyScalar(.25); }
    const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + line[i][1].distanceTo(line[i - 1][1]));
    const F = line.map(([q, p], i) => ({ q, p, t: V().subVectors(line[Math.min(i + 1, line.length - 1)][1], line[Math.max(i - 1, 0)][1]).normalize(), o: null })); let o = up.clone(); for (const f of F) { o = o.clone().addScaledVector(f.t, -o.dot(f.t)).normalize(); f.o = o; }
    const read = d => { let i = 0; while (i < at.length - 2 && d > at[i + 1]) i++; const t = (d - at[i]) / (at[i + 1] - at[i]), A = F[i], B = F[i + 1]; return { q: mix(A.q, B.q, clamp(t)), p: V().lerpVectors(A.p, B.p, t), t: V().lerpVectors(A.t, B.t, clamp(t)).normalize(), o: V().lerpVectors(A.o, B.o, clamp(t)) }; };
    return { long: at[at.length - 1], read, place: q => { let i = 0; while (i < F.length - 2 && q > F[i + 1].q) i++; return mix(at[i], at[i + 1], (q - F[i].q) / (F[i + 1].q - F[i].q)); } };
  }
  // Its surface: angle 0 is the outer side, + towards the front, whichever side of the body it is on.
  function tube(c, size, s) {
    let last = null, was = NaN; return (a, d, to) => {
      if (d !== was) { const r = c.read(d); last = { ...r, b: V().crossVectors(r.t, r.o).multiplyScalar(s).normalize(), r: size(r.q) }; was = d; } const { p, o, b, r } = last, x = Math.cos(a), y = Math.sin(a);
      return to.copy(p).addScaledVector(o, x * (x > 0 ? r[0] : r[1])).addScaledVector(b, y * (y > 0 ? r[2] : r[3]));
    };
  }
  // The slats of a limb from place q0 to q1: the wide one round the back, front and inside, and the riveted strip of three with the spikes.
  function limb(M, C, f, c, q0, q1, s, fine, step, seed, o = {}) {
    const tone = toner(seed), d0 = c.place(q0), d1 = c.place(q1), n = Math.max(2, Math.round((d1 - d0) / (fine === 2 ? step * 1.35 : step))), gap = .0015, nu = [11, 8, 6][fine], way = -s, wide = .075, lean = o.lean || 0, X = .4, Y = .66;
    for (let i = 0; i < n; i++) {
      const y = mix(d0, d1, i / n), z = mix(d0, d1, (i + 1) / n), bow = (a, k) => lean * (1 - k / n) * (1 - Math.cos(a)) * .5, lo = a => y + bow(a, i) + gap, hi = a => z + bow(a, i + 1) - gap, base = { way, fine, wide, shift: i * .173 + seed };
      if (o.strip === false || fine === 2) M.slat(f, 0, 2 * PI, lo, hi, nu + 4, { ...base, ring: true, tone: tone() });
      else { const B = fine ? X : Y; M.slat(f, B + .012, 2 * PI - B - .012, lo, hi, nu, { ...base, tone: tone() }); M.slat(f, -X, X, lo, hi, 2, { ...base, off: .0025, tone: tone() }); if (!fine) for (const k of sides) M.slat(f, Math.min(k * X, k * Y) + .012 * (k > 0), Math.max(k * X, k * Y) - .012 * (k < 0), lo, hi, 1, { ...base, tone: tone() }); }
      if (o.strip === false) continue; const m = (y + z) / 2, stand = (a, h) => { const p = f(a, m, V()), u = f(a + .02, m, V()).sub(f(a - .02, m, V())).cross(V().subVectors(f(a, m + .002, V()), f(a, m - .002, V()))).multiplyScalar(s).normalize(); return [p.addScaledVector(u, h), u]; };
      for (const a of fine === 2 ? [0] : [-.2, .2]) { const [p, u] = stand(a + (fine === 2 ? 0 : .05 * (i % 2 ? 1 : -1)), .002); M.spike(p, u, .0085, .028 * (o.long || 1), [6, 4, 3][fine], SPIKE); }
      if (!fine) for (const a of [-.53, .53]) { const [p, u] = stand(a, 0); M.spike(p, u, .0052, .0036, 6, RIVET, true); }
    }
    C.skin(f, 0, 2 * PI, Math.max(d0 - .01, 0), Math.min(d1 + .01, c.long), [16, 10, 7][fine], Math.max(3, Math.round(n * [1, .7, .5][fine])), way, -.0065);
  }

  // ------------------------------------------------------------------ hands and feet, in their own frames
  // The hand: wrist at the origin, fingers along -y, palm to +z; the thumb on the side that is in front when the arm hangs.
  function hand(M, C, s, fine) {
    const tone = toner(71 + s), T3 = [7, 5, 4][fine], bar = (a, b, r0, r1, flat, z) => {   // a tapered piece from a to b
      const c = { a: V(...a), t: V(...b).sub(V(...a)) }, L = c.t.length(); c.t.divideScalar(L); const x = V().crossVectors(c.t, V(...z)).normalize(), y = V().crossVectors(x, c.t); return [(u, d, to) => { const k = clamp(d / L), r = mix(r0, r1, k); return to.copy(c.a).addScaledVector(c.t, d).addScaledVector(x, Math.cos(u) * r * flat).addScaledVector(y, Math.sin(u) * r); }, L];
    };
    const piece = (a, b, r0, r1, flat, z, n = 1, nu = T3) => { const [f, L] = bar(a, b, r0, r1, flat, z); for (let i = 0; i < n; i++) M.slat(f, 0, 2 * PI, () => L * i / n + .0014, () => L * (i + 1) / n - .0014, nu, { way: 1, fine: Math.max(1, fine), ring: true, wide: .03, deep: .005, tone: tone(), shift: i * .1 + a[0] }); C.skin(f, 0, 2 * PI, 0, L, Math.min(nu, 8), 1, 1, -.0042); return f; };
    piece([0, .012, 0], [0, -.03, .001], .034, .029, 1.12, [0, 0, 1], fine === 2 ? 1 : 2, T3 + 4); piece([0, -.03, .001], [0, -.098, .004], .026, .023, 1.75, [0, 0, 1], fine === 2 ? 1 : 3, T3 + 4);
    const finger = (at, len, r, turn, curl) => { let p = V(...at), a = curl[0]; const x = V(Math.cos(turn), 0, Math.sin(turn) * .2), dir = q => V(Math.sin(turn) * Math.cos(q), -Math.cos(turn) * Math.cos(q), Math.sin(q)); (fine === 2 ? [1] : [.44, .31, .25]).forEach((k, i) => { const d = dir(a), b = p.clone().addScaledVector(d, len * k), z = V().crossVectors(x, d).negate().toArray(); piece(p.toArray(), b.toArray(), r * (1 - .08 * i), r * (.92 - .1 * i), 1, z); if (i === (fine === 2 ? 0 : 2)) M.spike(b.clone().addScaledVector(d, -.0014), d, r * (.9 - .1 * i), r * .8, T3, tone(), true); p = b; a += curl[i + 1] || 0; }); };
    for (const [i, x, l] of [[0, .032, .082], [1, .011, .09], [2, -.011, .085], [3, -.031, .068]]) finger([s * x, -.099 + .004 * (i === 3), .004], l, .0118 - .0008 * (i === 3), s * (.1 - .085 * i), [.2 + .05 * i, .38 + .04 * i, .32]);
    finger([s * .034, -.036, .012], .088, .0135, s * .62, [.42, .22, .2]);
  }
  // The foot: ankle at the origin, sole at -SOLE, toes to +z.
  const FOOT = rows([[-.088, .02, .03], [-.075, .042, .07], [-.03, .05, .1], [.03, .051, .098], [.09, .058, .068], [.14, .061, .05], [.185, .053, .038], [.21, .036, .024], [.218, .025, .021]]);
  const boot = (a, z, to) => { const [w, h] = FOOT(z), c = Math.cos(a), s = Math.sin(a); return to.set(Math.sign(s) * Math.pow(Math.abs(s), .8) * w, c > 0 ? -SOLE + .012 + (h - .012) * Math.pow(c, .8) : -SOLE + .012 * (1 - Math.pow(-c, .35)), z); };
  function foot(M, C, s, fine) {
    const tone = toner(91 + s), n = [9, 7, 5][fine]; for (let i = 0; i < n; i++) { const z0 = mix(-.088, .218, i / n), z1 = mix(-.088, .218, (i + 1) / n); M.slat(boot, -PI, PI, a => z0 + .002 + .018 * Math.abs(Math.sin(a)) * -smooth(.02, .1, z0) * (i > 0), a => z1 - .002 + .018 * Math.abs(Math.sin(a)) * -smooth(.02, .1, z1) * (i < n - 1), [16, 10, 8][fine], { way: 1, fine, ring: true, wide: .06, tone: tone(), shift: i * .21 }); }
    for (const [z, k] of [[-.088, -1], [.218, 1]]) { const Q = []; for (let i = 0; i < 10; i++) Q.push(boot(i / 10 * 2 * PI - PI, z, V()).toArray()); M.faces([Q], tone(), V(0, -SOLE / 2, .06 * (k > 0) - .02)); } C.skin(boot, -PI, PI, -.08, .2, 14, 6, 1, -.006);
  }

  // ------------------------------------------------------------------ the head: eyes at y = 0, the plate on top from .04
  const CHIN = -.115, BRIM = .04, PLAN = [[0, .124], [.02, .122], [.082, .08], [.0965, .02], [.09, -.056], [.056, -.103], [0, -.118]], ROUND = rows(PLAN.slice(2).map((p, i) => [i + 2, ...p]));
  // Its outline goes round by places: 0 the nose, 1 the edge of the nose bar, 2 the corner of the face, 3 the ear, 6 the back, then on to -2 as 10.
  function helm(u, y, to) {
    const w = u > 6 ? 12 - u : Math.abs(u), side = u > 6 || u < 0 ? -1 : 1, [x, z] = w >= 2 ? ROUND(w) : [0, 1].map(k => { const i = Math.min(1, Math.floor(w)); return mix(PLAN[i][k], PLAN[i + 1][k], w - i); }), t = clamp((BRIM - y) / (BRIM - CHIN)), kx = 1 + .02 * Math.sin(t * PI) - .15 * t, kz = 1 - .1 * t;
    return to.set(side * x * kx, y, z * kz);
  }
  const SLOT = 0, slotTop = u => mix(.019, .032, clamp(Math.abs(u) - 1, 0, 1));
  function head(M, C, F, fine, visor) {
    const tone = toner(31), g = .001, plain = { way: -1, fine, wide: .06, deep: .006, puff: .0005, edge: .0024 };
    const n = fine === 2 ? 5 : 8; for (let i = 0; i < n; i++) { const y0 = mix(CHIN, BRIM, i / n), y1 = mix(CHIN, BRIM, (i + 1) / n), t = tone(), bow = u => -.006 * Math.sin((u - 2.1) / 7.8 * PI) * (i > 0), up = u => -.006 * Math.sin((u - 2.1) / 7.8 * PI) * (i < n - 1); M.slat(helm, 2.1, 9.9, u => y0 + bow(u) + g, u => y1 + up(u) - g, [18, 12, 9][fine], { ...plain, wide: .055, tone: t, shift: i * .19 }); }
    C.skin(helm, 2.02, 9.98, CHIN + .002, BRIM, [20, 14, 9][fine], 2, -1, -.005);
    for (const s of sides) {
      const across = (a, b, lo, hi, o) => s > 0 ? M.slat(helm, a, b, lo, hi, o.nu || 1, { ...plain, ...o }) : M.slat(helm, -b, -a, lo, hi, o.nu || 1, { ...plain, ...o });
      across(1.86, 2.1, () => CHIN, () => BRIM, { off: .0026, deep: .012, nu: 2, tone: [.95, .93, .9] }); across(.98, 1.88, () => CHIN, () => CHIN + .013, { off: .0022, deep: .012, tone: [.95, .93, .9] }); across(.98, 1.88, slotTop, () => BRIM, { off: .0022, deep: .012, nu: 2, tone: [.85, .83, .8] });
      // the four slats of the face: they sink behind the chin, the lowest first, and are gone when it is open
      if (visor < .985) { const y0 = CHIN + .014, n = 4; for (let i = 0; i < n; i++) { const a = mix(y0, SLOT, i / n), b = mix(y0, SLOT, (i + 1) / n), k = clamp(visor * 1.0), down = k * (a - CHIN + .03), inn = smooth(0, .12, k) * .011 + (n - 1 - i) * .0014 * smooth(0, .3, k), slope = u => -.005 * (1 - clamp(Math.abs(u) - 1)) * (1 - k); across(1.03, 1.85, u => a + slope(u) * (i > 0) + g - down, u => b + slope(u) * (i < n - 1) - g - down, { off: -inn, nu: fine === 2 ? 1 : 3, tone: tone(), shift: i * .3 }); } }
    }
    // the nose bar: two raised borders and a sunken middle
    const bar = [[-.0215, .094], [-.0215, .1235], [-.0195, .1275], [-.0125, .1275], [-.0105, .1235], [.0105, .1235], [.0125, .1275], [.0195, .1275], [.0215, .1235], [.0215, .094]], S = y => { const t = (BRIM - y) / (BRIM - CHIN); return [1 - .08 * t, 1 - .1 * t]; }, at = ([x, z], y) => { const [a, b] = S(y); return [x * a, y, z * b]; };
    const strips = bar.slice(1).map((b, i) => [at(bar[i], CHIN - .002), at(b, CHIN - .002), at(b, BRIM), at(bar[i], BRIM)]); strips.forEach((f, i) => M.faces([f], i === 4 ? [.42, .4, .38] : [1, .97, .92], V(0, -.04, .06))); M.faces([bar.map(b => at(b, CHIN - .002))], [.7, .68, .65], V(0, 0, .1));
    // under the chin, so that nobody looks up into it past the neck
    { const Q = [], w = []; for (let i = 0; i <= 14; i++) { const u = mix(-2, 10, i / 14); Q.push(helm(u < 0 ? u : u, CHIN + .003, V()).toArray()); } for (let i = 0; i < 14; i++) w.push([Q[i], Q[i + 1], [0, CHIN + .003, 0]]); M.faces(w, [.4, .38, .36], V(0, 0, 0)); }
    brim(M);
    // the furnace: the inside of the shell, seen through the windows and the eyes
    F.skin(helm, 1.95, 10.05, CHIN + .008, BRIM - .002, [18, 12, 8][fine], 2, 1, .013, .12); const Q = []; for (let i = 0; i < 12; i++) Q.push(helm(1 + i / 11 * 10, CHIN + .009, V()).multiply(V(.97, 1, .97)).toArray()); F.faces([Q], [1, 1, 1], V(0, -1, 0));
  }
  // The plate on top: six sides, a stepped edge, a channel down the middle and a low, four-faced wing on either side of it.
  function brim(M) {
    const H = .061, half = [[.022, .15], [.128, .062], [.122, -.1], [.03, -.15]], rim = [...half, ...half.map(([x, z]) => [-x, z]).reverse()], mid = V(0, .05, 0), ring = (k, y) => rim.map(([x, z]) => [x * k, y, z * k]), wall = (a, b) => a.map((p, i) => { const j = (i + 1) % a.length; return [p, a[j], b[j], b[i]]; });
    const A = ring(.93, BRIM), B = ring(.93, .047), D = ring(1, .0485), E = ring(1, H - .002), G = ring(.985, H); M.faces([A], [.55, .53, .5], mid); M.faces([...wall(A, B), ...wall(B, D)], [.6, .58, .55], mid); M.faces(wall(D, E), [.9, .87, .82], mid); M.faces(wall(E, G), [1.1, 1.06, 1], V(0, 0, 0));
    const [a, b, c, d] = half.map(([x, z]) => [x * .985, H, z * .985]), P = [.107, H + .018, -.045], Q = [.032, H + .014, -.014], q = [.031, H + .002, -.014], m = p => [-p[0], p[1], p[2]];
    for (const f of [p => p, m]) { M.faces([[a, b, P]], [1.08, 1.05, 1].map(v => v * .96), V()); M.faces([[b, c, P], [d, Q, P]], [.95, .92, .88], V()); M.faces([[c, d, P]], [.9, .87, .83], V()); M.faces([[a, Q, P]], [1.04, 1.01, .97], V()); }
    for (const f of [m]) { const [a2, b2, c2, d2, P2, Q2, q2] = [a, b, c, d, P, Q, q].map(f); M.faces([[a2, b2, P2], [a2, Q2, P2]], [1, .97, .93], V()); M.faces([[b2, c2, P2], [d2, Q2, P2], [c2, d2, P2]], [.92, .89, .85], V()); }
    // the channel, and the inner faces of the wings above it
    M.faces([[a, q, m(q), m(a)], [q, d, m(d), m(q)]], [.86, .83, .8], V()); for (const f of [p => p, m]) M.faces([[a, q, Q].map(f), [q, d, Q].map(f)], [.6, .58, .55], V(f === m ? -.2 : .2, H, 0));
  }

  // ------------------------------------------------------------------ the joints
  const group = (to, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); to.add(g); return g; };
  // A joint, and a frame inside it in which things keep the numbers they have in the frame around it.
  const pivot = (to, p) => { const joint = group(to, p.x, p.y, p.z); return { joint, bind: group(joint, -p.x, -p.y, -p.z) }; };
  // Two links from a to b: where the joint between them is, on the side of `pole`.
  function link(a, b, l1, l2, pole) { const d = V().subVectors(b, a), D = clamp(d.length(), .05, l1 + l2 - .0012); d.normalize(); const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), k = (D * D + l1 * l1 - l2 * l2) / (2 * D); return { mid: a.clone().addScaledVector(d, k).addScaledVector(p, Math.sqrt(Math.max(0, l1 * l1 - k * k))), end: a.clone().addScaledVector(d, D) }; }
  function armRig(to, s) {
    const a = V(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]), e = a.clone().add(V(s * .02, -UPPER, 0).setLength(UPPER)), w = e.clone().add(V(0, -FORE, .02).setLength(FORE)), all = group(to), upper = pivot(all, a), fore = pivot(all, e), hold = group(to, w.x, w.y, w.z), palm = group(hold), u = V().subVectors(e, a).normalize(), v = V().subVectors(w, e).normalize();
    const arm = { shoulder: upper.joint, elbow: fore.joint, hand: hold, upper: upper.bind, fore: fore.bind, palm, grip: V(0, -.09, .03), wrist: { hint: [-s * .9, 0, .42], bend: 0, axis: null } };
    arm.orient = () => { const Y = V().subVectors(fore.joint.position, hold.position).normalize(), Z = V(...arm.wrist.hint); Z.addScaledVector(Y, -Z.dot(Y)); if (Z.lengthSq() < .02) Z.set(-s, 0, 0).addScaledVector(Y, s * Y.x); Z.normalize(); palm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(Y, Z), Y, Z)); if (arm.wrist.bend) palm.rotateX(-arm.wrist.bend); };
    arm.reach = (x, y, z, px = s, py = -1, pz = -.48) => { const r = link(a, V(x, y, z), UPPER, FORE, V(px, py, pz)); fore.joint.position.copy(r.mid); hold.position.copy(r.end); upper.joint.quaternion.setFromUnitVectors(u, V().subVectors(r.mid, a).normalize()); fore.joint.quaternion.setFromUnitVectors(v, V().subVectors(r.end, r.mid).normalize()); arm.orient(); };
    return arm;
  }
  // Where the ankles are (in the frame of the body, hips at `hip`), how the feet are turned, and the arms.
  function stance(pose, phase) {
    if (pose === 'walk') {
      // one foot is always down: each ankle goes round a flat loop, heel first and off the toe; long, slow, heavy steps
      const p = 4.2 * phase, L = sides.map(s => { const q = p + (s > 0 ? PI : 0), c = Math.cos(q), air = Math.max(0, -Math.sin(q)), toe = .24 * Math.max(0, c) * (1 - smooth(.2, .75, air)) - .42 * smooth(-.55, -1, c); return { x: s * .125, y: SOLE + .07 * air + .12 * Math.max(0, -toe) + .05 * Math.max(0, toe), z: .27 * c - .02, toe, out: s * .06 }; });
      return { hip: HIP - .02 - .03 * Math.cos(p) ** 2, lean: .06, twist: .06 * Math.cos(p), look: .02, legs: L, arms: sides.map(s => { const c = Math.cos(p + (s > 0 ? PI : 0)); return [s * .37, -.02 + .02 * Math.abs(c), .02 - .2 * c, s * .6, -.3, -1]; }) };
    }
    if (pose === 'fire') return { hip: HIP - .035, lean: .13, twist: 0, look: .02, legs: [{ x: -.17, y: SOLE, z: .17, toe: 0, out: -.1 }, { x: .18, y: SOLE, z: -.2, toe: 0, out: .3 }], arms: sides.map(s => [s * .43, -.005, -.07, s * .7, -.2, -1]) };
    if (pose !== 'stand') throw new RangeError('The Destroyer has no pose "' + pose + '": ' + DESTROYER.poses.join(', '));
    return { hip: HIP + .008, lean: 0, twist: 0, look: 0, legs: sides.map(s => ({ x: s * .172, y: SOLE, z: 0, toe: 0, out: s * .16 })), arms: sides.map(s => [s * .4, -.015, .03, s * .8, -.2, -1]) };
  }

  function figure(into, x = 0, z = 0, { pose = 'stand', visor, heat, y = 0, ry = 0, scale = 1, phase = 0, lod = 0 } = {}) {
    const at = stance(pose, phase), fire = pose === 'fire', root = new T.Group(); root.name = 'destroyer'; root.position.set(x, y, z); root.rotation.y = ry; root.scale.setScalar(scale * SCALE); into.add(root);
    const body = group(root), trunk = group(body, 0, at.hip, 0), head = group(trunk, ...HEAD); trunk.rotation.set(at.lean, at.twist, 0); head.rotation.set(at.look - at.lean * .4, -at.twist, 0);
    const arms = sides.map(s => armRig(trunk, s)), legs = [], knees = [], feet = [], thighs = [], shins = [];
    sides.forEach((s, i) => { const q = at.legs[i], h = V(s * PELVIS, at.hip, 0), r = link(h, V(q.x, q.y, q.z), THIGH, SHIN, V(q.out * .8, 0, 1)), hip = pivot(body, h), knee = pivot(hip.bind, r.mid), ankle = pivot(knee.bind, r.end); ankle.joint.rotation.set(-q.toe, q.out, 0, 'YXZ'); legs.push(hip.joint); knees.push(knee.joint); feet.push(ankle.joint); thighs.push(hip.bind); shins.push(knee.bind); arms[i].reach(...at.arms[i]); });
    const rig = { head, trunk, body, legs, knees, feet, hands: arms.map(a => a.hand), arms, wings: [], lod: +lod || 0, laid: [], plugs: [], levels: [], look: { visor: clamp(visor ?? +fire), heat: clamp(heat ?? .8 * fire) } }; Object.defineProperty(root, 'rig', { value: rig });

    // Every part is drawn from the joints as they stand, in the frame of the trunk, and hung on the joint it follows. CH.settle asks for each again on the final pose
    // (levels, turns), at the level of detail it has picked. made: what was drawn last, so that a part's steel and core come from one drawing.
    const parts = [], I = new T.Matrix4(), place = o => V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(I), begin = () => { root.updateWorldMatrix(true, true); I.copy(trunk.matrixWorld).invert(); };
    const part = (parent, draw, own, names = ['steel', 'core']) => {
      let left = {}; const run = () => { const o = names.map(() => new Sheets()); begin(); draw(...o, rig.lod); const M = own ? null : new T.Matrix4().copy(parent.matrixWorld).invert().multiply(trunk.matrixWorld); left = Object.fromEntries(names.map((n, i) => [n, o[i].done(M)])); };
      for (const n of names) { const m = new T.Mesh(new T.BufferGeometry(), steel()); m.name = n; m.castShadow = n === 'steel'; m.receiveShadow = n === 'steel'; parent.add(m); const make = () => { if (!left[n]) run(); const g = left[n]; delete left[n]; return g; }; parts.push({ m, make, n }); rig.levels.push({ m, make, turns: true }); }
    };
    part(trunk, torso);
    sides.forEach((s, i) => {
      const A = arms[i], seed = 40 + i * 7, arm = () => { const a = place(A.shoulder), e = place(A.elbow), w = place(A.hand), d = V().subVectors(e, a).normalize(), P = V(s * .03, .632, -.022), Q = V(s * .232, .604, .012), B = a.clone().addScaledVector(d, .085), pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push([t, P.clone().multiplyScalar((1 - t) ** 2).addScaledVector(Q, 2 * t * (1 - t)).addScaledVector(B, t * t)]); } pts.push([2, e], [3, w]); const L = [pts[0]]; for (let k = 1; k < pts.length; k++) { const [q0, p0] = pts[k - 1], [q1, p1] = pts[k], n = Math.max(1, Math.round((q1 - q0) * 6)); for (let j = 1; j <= n; j++) L.push([mix(q0, q1, j / n), p0.clone().lerp(p1, j / n)]); } return limbs(L, V(0, 1, 0), ARM, s); };
      part(A.upper, (M, C, fine) => { const [f, c] = arm(); limb(M, C, f, c, .02, 2, s, fine, .041, seed); }); part(A.fore, (M, C, fine) => { const [f, c] = arm(); limb(M, C, f, c, 2, 3, s, fine, .038, seed + 1, { long: .9 }); }); A.palm.scale.setScalar(1.14); part(A.palm, (M, C, fine) => hand(M, C, s, fine), true);
      const leg = () => { const h = place(legs[i]), k = place(knees[i]), f = place(feet[i]), up = V(s, 0, 0).transformDirection(new T.Matrix4().multiplyMatrices(I, legs[i].matrixWorld)), a = h.clone().addScaledVector(V().subVectors(h, k), .3), L = []; [[-.3, a], [1, k], [2, f]].forEach(([q, p], j, all) => { if (!j) return L.push([q, p]); const [q0, p0] = all[j - 1], n = j > 1 ? 7 : 8; for (let g = 1; g <= n; g++) L.push([mix(q0, q, g / n), p0.clone().lerp(p, g / n)]); }); return limbs(L, up, LEG, s); };
      part(thighs[i], (M, C, fine) => { const [f, c] = leg(); limb(M, C, f, c, -.27, 1, s, fine, .039, seed + 2, { lean: -.028 }); }); part(shins[i], (M, C, fine) => { const [f, c] = leg(); limb(M, C, f, c, 1, 1.99, s, fine, .037, seed + 3, { long: .9 }); }); part(feet[i], (M, C, fine) => foot(M, C, s, fine), true);
    });
    part(head, (M, C, F, fine) => DESTROYER_HEAD(M, C, F, fine, rig.look.visor), true, ['steel', 'core', 'fire']);
    rig.parts = parts; for (const p of parts) p.m.geometry = p.make(); dress(root); return root;
  }
  const DESTROYER_HEAD = head;
  const limbs = (L, up, size, s) => { const c = curve(L, 18, up); return [tube(c, size, s), c]; };
  function dress(f) { const of = { steel: steel(), core: coreOf(f), fire: fireOf(f) }; for (const p of f.rig.parts) p.m.material = p.m.userData.kit = of[p.n]; }
  function lay(f) { for (const p of f.rig.parts) { const was = p.m.geometry; p.m.geometry = p.make(); was.dispose(); } return f; }
  function set(f, { visor, heat } = {}) { const L = f.rig.look, was = L.visor; if (visor !== undefined) L.visor = clamp(visor); if (heat !== undefined) L.heat = clamp(heat); if (L.visor !== was) for (const p of f.rig.parts) if (p.m.parent === f.rig.head) { const old = p.m.geometry; p.m.geometry = p.make(); old.dispose(); } dress(f); return f; }

  // ------------------------------------------------------------------ the fire
  const point = p => p.isVector3 ? p.clone() : V(...p);
  function mouth(f) { const h = f.rig.head; h.updateWorldMatrix(true, false); return { position: V(0, -.035, .06).applyMatrix4(h.matrixWorld), direction: V(0, 0, 1).transformDirection(h.matrixWorld) }; }
  function aim(f, to) { const h = f.rig.head; h.parent.updateWorldMatrix(true, false); const d = h.parent.worldToLocal(point(to)).sub(V(...HEAD)); h.rotation.set(clamp(Math.atan2(-d.y, Math.hypot(d.x, d.z)), -.45, .6), clamp(Math.atan2(d.x, d.z), -.9, .9), 0, 'YXZ'); return mouth(f); }
  function blast(S, f, { to, direction, scale, ...o } = {}) {
    if (!window.EFFECTS?.plasma) throw new Error('DESTROYER.blast needs core/effects.js and core/effects-bolt.js'); const k = f.getWorldScale(V()).y / SCALE, m = to ? aim(f, to) : mouth(f), far = to ? point(to).distanceTo(m.position) : scale || 14 * k;
    return EFFECTS.plasma(S, { position: m.position, ...(to ? { to: point(to) } : { direction: direction ? point(direction) : m.direction }), scale: scale || far, radius: .25 * k, colour: '#ff7a1c', colour2: '#ff5210', strands: 0, flow: 1.6, ...(to ? {} : { hit: false }), ...o });
  }
  return { figure, mouth, aim, blast, set, lay, poses: ['stand', 'walk', 'fire'], height: TALL };
})();
