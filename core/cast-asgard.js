// 616 | The people of Asgard, from Thor (2011) and Thor: The Dark World (2013), made from the site's own figure (core/characters.js).
//
//   ASGARDIANS.heimdall(into, x, z, o)   the gatekeeper. o.film: 2013 (worn bronze over red-brown leather; the default) or 2011 (bright gold).
//                                        o.sword: 'down' (upright before him, both hands on the hilt; the default) or false (arms at his sides).
//                                        o.helmet: false shows his hair. o.up: how far he looks up, in radians
//   ASGARDIANS.guard(into, x, z, o)      an Einherjar, one of several men by o.look (a number). o.spear, o.shield: false leaves it off. o.film as above
//   ASGARDIANS.crowd(S, places, o)       many guards at once, light: places is a list of { x, z, y, ry }. One mesh a material for all of them
//   ASGARDIANS.odin(into, x, z, o)       o.film: 2013 (bronze over brown leather) or 2011 (black and gold). o.spear: false leaves Gungnir off; o.helmet: true
//                                        puts on the horned helmet of 2011; o.cloak: false
//   ASGARDIANS.sif(into, x, z, o)        o.film: 2013 (round silver shoulders, loose hair) or 2011 (bare shoulders with mail, hair tied back).
//                                        o.armed: 'rest' (sword low, shield at her side; the default), 'ready' (both raised) or false (the arms of o.pose)
//   ASGARDIANS.volstagg(into, x, z, o), .fandral(...), .hogun(...)   the Warriors Three. o.film: 2011 or 2013 (the default); o.armed as for Sif
//   ASGARDIANS.axe(), .rapier(), .mace() their weapons by themselves: held at the origin, the head or blade towards +y
//   ASGARDIANS.gungnir()                 Odin's spear by itself: upright, held at the origin, its foot 1.12 below. Loki carries it too
//   ASGARDIANS.sifSword(), .sifShield()  the sword held at the origin, its blade towards +y; the shield faces +z
//   ASGARDIANS.hofund()                  Heimdall's sword by itself: the middle of the hilt at the origin, the blade towards -y
//   ASGARDIANS.spear(), .shield()        a guard's, by themselves: the spear upright, held at the origin; the shield faces +z
// o is passed on to CH.figure (pose, ry, y, lod...). Each gives back the figure, its feet at the origin, facing +z; its rig is the usual one, and
// .helm, .sword, .lance and .disc are the parts that can be taken off. No face is a likeness.
//
// Seen in stills of the films: the shapes of both helmets, Heimdall's shoulders, back plate, belt, bracers, mail, skirt and sword; a guard's helmet, high
// collar and yellow cloth, his spear and round shield. Odin's bosses, eyepatch, epaulettes, cloak and helmet; the head of
// Gungnir; Sif's breastplate, collar, shoulders, bracers, maroon skirt and hair. The Warriors Three: Volstagg's long red
// beard, ribbed belly plate and round shoulders, Fandral's stand-up collar, scaled shoulders, green jacket and cloak, Hogun's topknot, brass bands, silver belt,
// scale apron and spiked mace. Judged: every size, what is under the skirts, the guards below the chest, the metal's engraving.
window.ASGARDIANS = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, max, min, sqrt } = Math, GEO = {}, MAT = {}, V = (...a) => new T.Vector3(...a), lerp = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const geo = (k, f) => GEO[k] || (GEO[k] = K.shared(f())), both = { side: T.DoubleSide };
  const mat = (c, r = .8, m = 0, o) => { const k = [c, r, m, JSON.stringify(o || 0)].join(); return MAT[k] || (MAT[k] = K.lend(K.mat({ color: c, roughness: r, metalness: m, ...both, ...o }))); };
  const hex = m => '#' + m.color.getHexString(), each = (o, f) => o.traverse(m => { if (m.isMesh && m.material && m.material.color) f(m, hex(m.material)); });
  const dyed = new Map(), dye = (m, c) => { const k = m.uuid + c; if (!dyed.has(k)) { const n = K.lend(K.twin(m)); n.color.set(c); dyed.set(k, n); } return dyed.get(k); };
  const paint = (o, map) => each(o, (m, c) => { if (map[c]) m.material = dye(m.material, map[c]); });
  const on = (parent, g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; o.userData.fixed = true; parent.add(o); return o; };
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], skin = c => Object.fromEntries(SKINS.map(s => [s, c]));

  // ---------- metal that has been worn: scratches and dull patches, and the world tree cut into the breastplate
  const worn = () => MAT.worn || (MAT.worn = K.shared(K.tex(K.cv(256, 256, (g, W, H) => { const R = K.rng(77); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, W, H); for (let i = 0; i < 90; i++) { const v = 150 + R() * 100 | 0, r = 8 + R() * 34, x = R() * W, y = R() * H, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${v},${v},${v},.35)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } for (let i = 0; i < 150; i++) { g.strokeStyle = R() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(60,50,40,.3)'; g.lineWidth = .4 + R() * .8; const x = R() * W, y = R() * H, a = R() * 6.3, l = 4 + R() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * cos(a), y + l * sin(a)); g.stroke(); } }))));
  const tree = () => MAT.tree || (MAT.tree = K.shared(K.tex(K.cv(512, 512, (g, W) => {
    g.fillStyle = '#6d6a64'; g.fillRect(0, 0, W, W); const R = K.rng(9); g.lineCap = 'round';
    const limb = (x, y, a, l, w, n) => { if (!n || l < 7) return; const x1 = x + l * cos(a), y1 = y + l * sin(a), k = (R() - .5) * l * .5, mx = (x + x1) / 2 - sin(a) * k, my = (y + y1) / 2 + cos(a) * k; for (const [c, d, q] of [['#2a2620', 2.5, 1.5], ['#fff6dc', 0, 1]]) { g.strokeStyle = c; g.lineWidth = w * q; g.beginPath(); g.moveTo(x + d, y + d); g.quadraticCurveTo(mx + d, my + d, x1 + d, y1 + d); g.stroke(); } const m = R() < .75 ? 2 : 3; for (let i = 0; i < m; i++) limb(x1, y1, a + (i - (m - 1) / 2) * .8 + (R() - .5) * .3, l * (.68 + R() * .16), w * .68, n - 1); };
    for (const a of [-1.57, -2.1, -1.05]) limb(256, 300, a, 84, 15, 6); for (const a of [1.57, 2.15, .98]) limb(256, 290, a, 66, 14, 5);
    g.strokeStyle = '#fff6dc'; g.lineWidth = 9; g.beginPath(); g.arc(256, 256, 243, 0, 7); g.stroke();
  }))));
  const mesh = () => MAT.mesh || (MAT.mesh = K.shared(K.tex(K.cv(64, 64, (g, W) => { g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, W, W); g.lineWidth = 3.2; for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = i * 16 + (j & 1) * 8 + 8, y = j * 16 + 8; g.strokeStyle = '#1c1c1c'; g.beginPath(); g.arc(x + 1, y + 1.5, 7, 0, 7); g.stroke(); g.strokeStyle = '#f2f2f2'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); } }))));
  const metal = (c, r = .38, m = .9) => mat(c, r, m, { map: worn(), roughnessMap: null }), mailOf = (c, a = 26, b = 16) => { const k = 'mail' + c + a; if (!MAT[k]) { const t = mesh().clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(a, b); MAT[k] = K.lend(K.mat({ color: c, roughness: .45, metalness: .75, map: t, ...both })); } return MAT[k]; };
  const LOOK = {
    2013: { plate: '#8d7a5c', edge: '#c9ae78', dark: '#4d4337', leather: '#4b271b', skirt: '#3e2016', trews: '#2a1d18', mail: '#8b8476', rough: .4 },
    2011: { plate: '#c9983c', edge: '#eac46a', dark: '#7d5a22', leather: '#4a2119', skirt: '#2f1613', trews: '#241816', mail: '#a88a4c', rough: .27 },
  }, lookOf = o => LOOK[o.film === 2011 ? 2011 : 2013];

  // ---------- shapes
  // a surface by a function of u, v in 0..1; and a bar whose cut changes along a path: [point, width, thickness]
  const sheet = (nu, nv, f, c) => { const P = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...f(i / nu, j / nv)); U.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, c, b, b, c, d); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (c === false) return g;
    const N = g.attributes.normal; let q = 0; for (let i = 0; i < N.count; i++) q += c ? N.getX(i) * (P[3 * i] - c[0]) + N.getY(i) * (P[3 * i + 1] - c[1]) + N.getZ(i) * (P[3 * i + 2] - c[2]) : N.getX(i) * P[3 * i] + N.getZ(i) * P[3 * i + 2]; if (q < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); } return g; };
  // a sheet closed on itself in u: its seam is smoothed
  const ring = (nu, nv, f, c) => { const g = sheet(nu, nv, f, c), N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, n = V().fromBufferAttribute(N, a).add(V().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } return g; };
  // face: where the flat of the bar looks. The cut is a flattened diamond with a ridge down the middle of both sides
  function blade(rows, face = [0, 0, 1], n = 22, m = 8) {
    const c = new T.CatmullRomCurve3(rows.map(r => V(...r[0]))), at = (k, t) => { const q = t * (rows.length - 1), i = min(rows.length - 2, q | 0); return lerp(rows[i][k], rows[i + 1][k], step(0, 1, q - i) * .5 + (q - i) * .5); }, F = V(...face);
    return ring(m, n, (u, v) => { const p = c.getPoint(v), t = c.getTangent(v), w = V().crossVectors(t, F).normalize(), h = V().crossVectors(w, t).normalize(), a = u * 2 * PI, x = cos(a), y = sin(a), k = 1 / (abs(x) ** 1.35 + abs(y) ** 1.35) ** (1 / 1.35); return p.addScaledVector(w, at(1, v) * x * k).addScaledVector(h, at(2, v) * y * k).toArray(); }, false);
  }
  let fine = 1;   // how finely borders are rounded: less for a figure made at a coarser level
  const tube = (pts, r, n = 40, closed = false, m = 5) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p)), closed), max(5, n * fine | 0), r, fine < 1 ? 3 : m, closed);

  // ---------- helmets, in the frame of rig.head: the eyes at y 0, the crown near .155. They are let out to the head they go on.
  const HR = (a, y, out = 0) => { const p = sqrt(max(0, 1 - max(0, (y - .05) / .135) ** 2)), c = cos(a), r = p + out / .13; return [.119 * r * sin(a), y, .012 + (c > 0 ? .162 : .14) * r * c]; };
  // open(y): half the angle of the face's opening at a height; low(u): the height of its lower edge from the front (0) round to the back (1)
  function helm(key, n, open, low, brow) {
    return { dome: geo(key + 'd' + n, () => ring(n, n / 3 | 0, (u, v) => { const a = u * 2 * PI, y0 = brow(a), t = sin(v * PI / 2); return HR(a, lerp(y0, .185, t)); })),
      guard: geo(key + 'g' + n, () => sheet(n, n / 3 | 0, (u, v) => { const w = 1 - abs(2 * u - 1), y1 = .055, y = lerp(low(w), y1, v), a0 = open(y), a = lerp(a0, 2 * PI - a0, u), p = HR(a, y, .006 * (1 - w) ** 3 + .013 * Math.exp(-(((min(a, 2 * PI - a) - 1.72) / .42) ** 2) - ((y + .005) / .05) ** 2)); return p; })),   // fuller over the ears
      edge: geo(key + 'e' + n, () => { const g = []; for (const s of [0, 1]) for (let i = 0; i <= 8; i++) { const v = s ? i / 8 : 1 - i / 8, y = lerp(low(0), .055, v), a = open(y); g.push(HR(s ? a : -a, y, .008)); } const L = g.slice(0, 9), Rr = g.slice(9); return join([tube(L.reverse(), .0048, n), tube(Rr, .0048, n)]); }) };
  }
  function join(list) { const P = [], N = [], U = [], I = []; for (const g of list) { const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i + o); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
  // the pieces that never move against each other become one mesh a material: fewer things to draw
  const weld = (...groups) => { for (const G of groups) { const by = new Map(); for (const m of G.children) if (m.isMesh && m.userData.fixed) by.set(m.material, [...by.get(m.material) || [], m]); for (const [k, list] of by) { if (list.length < 2) continue; const g = join(list.map(m => { m.updateMatrix(); return (m.geometry.index ? m.geometry : flat(m.geometry)).clone().applyMatrix4(m.matrix); })); list.forEach(m => G.remove(m)); const o = on(G, g, k); if (list.some(m => m.userData.keepSmall)) o.userData.keepSmall = true; } } };
  const flat = g => { const c = g.clone(); c.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return c; };
  const pair = f => join([-1, 1].map(s => { const g = f(s); return g; }));
  function wear(f, G) {
    const H = CH.skull(f); let k = 1; if (H) for (const y of [.02, .06, .1, .13]) for (let a = y > .05 ? 0 : .6; a < (y > .05 ? 6.28 : 5.7); a += .15) { const q = H(a, y), r = HR(a, y), l = Math.hypot(r[0], r[2] - .012); k = max(k, (Math.hypot(q[0], q[2] - .012) + .008) / max(.02, l)); }
    G.scale.set(min(1.16, k), 1 + (min(1.16, k) - 1) * .7, min(1.16, k)); G.name = 'helmet'; f.rig.head.add(G); weld(G); G.traverse(m => { m.userData.keepSmall = true; }); f.helm = G; return G;
  }
  // Heimdall's: a crescent that starts in a point over the nose, runs back over the temples and rises in two horns that turn in; two fins under it on
  // either side; long cheek plates with straight front edges.
  function gateHelm(f, L, n) {
    const G = new T.Group(), M = metal(L.plate, L.rough), E = metal(L.edge, L.rough * .8), h = helm('heim', n, y => y > .02 ? lerp(.98, .55, step(.02, .055, y)) : lerp(.4, .98, step(-.165, .0, y) ** .75), w => lerp(-.17, -.055, step(.05, .6, w)), a => .05 - .012 * Math.exp(-((min(a, 2 * PI - a) / .3) ** 2)));
    on(G, h.dome, M); on(G, h.guard, M); on(G, h.edge, E);
    on(G, geo('hhorn' + n, () => pair(s => blade([[[0, .046, .18], .034, .014], [[s * .052, .082, .17], .037, .02], [[s * .122, .112, .122], .047, .03], [[s * .195, .168, .045], .055, .034], [[s * .222, .25, -.005], .044, .03], [[s * .2, .335, -.02], .031, .022], [[s * .15, .405, -.012], .017, .013], [[s * .108, .435, -.002], .004, .004]], [0, .25, 1], n, 10))), M);
    on(G, geo('hridge' + n, () => pair(s => tube([[0, .021, .184], [s * .06, .053, .178], [s * .135, .09, .138], [s * .206, .17, .08], [s * .227, .252, .03], [s * .203, .336, .004]], .0042, n))), E);
    on(G, geo('hfin' + n, () => join([-1, 1].flatMap(s => [blade([[[s * .1, .06, .1], .03, .012], [[s * .16, .068, .05], .034, .012], [[s * .22, .1, -.01], .022, .008], [[s * .262, .142, -.05], .003, .003]], [s, 0, .6], n / 2 | 0), blade([[[s * .108, .0, .085], .034, .012], [[s * .148, .0, .035], .032, .012], [[s * .185, .01, -.015], .02, .008], [[s * .212, .038, -.05], .003, .003]], [s, 0, .6], n / 2 | 0)]))), M);
    return wear(f, G);
  }
  // A guard's: a rounder cap, a nose guard in a V with two bands over the brow, cheek plates that nearly meet at the chin, and two slimmer horns.
  function guardHelm(f, L, n) {
    const G = new T.Group(), M = metal(L.plate, L.rough), E = metal(L.edge, L.rough * .8), D = metal(L.dark, .5), h = helm('ein', n, y => y > .0 ? lerp(.86, .42, step(.0, .055, y)) : lerp(.3, .86, step(-.165, -.02, y) ** .75), w => lerp(-.185, -.1, step(.0, .5, w)), () => .05);
    on(G, h.dome, M); on(G, h.guard, D); on(G, h.edge, E);
    on(G, geo('gnose' + n, () => join([blade([[[0, .165, .115], .002, .002], [[0, .14, .142], .016, .008], [[0, .09, .172], .03, .01], [[0, .045, .19], .03, .012], [[0, .005, .2], .017, .01], [[0, -.028, .202], .005, .005]], [0, 0, 1], n / 2 | 0), ...[-1, 1].map(s => blade([[[0, .03, .19], .012, .01], [[s * .04, .078, .178], .026, .014], [[s * .09, .115, .125], .024, .014], [[s * .128, .138, .062], .002, .002]], [0, .3, 1], n / 2 | 0))])), M);
    for (const k of [0, 1]) on(G, geo('gbrow' + n + k, () => pair(s => tube([[0, .02 + k * .024, .198 - k * .004], [s * .042, .052 + k * .021, .186 - k * .004], [s * .085, .058 + k * .02, .142], [s * .115, .03 + k * .018, .07], [s * .124, -.03 + k * .01, .02]], .0062, n))), k ? E : M);
    on(G, geo('ghorn' + n, () => pair(s => blade([[[s * .055, .125, .1], .016, .012], [[s * .13, .13, .055], .03, .022], [[s * .195, .175, .02], .028, .022], [[s * .222, .25, .01], .022, .018], [[s * .205, .32, .015], .015, .012], [[s * .165, .372, .025], .003, .003]], [0, .2, 1], n * .7 | 0))), E);
    return wear(f, G);
  }

  // ---------- armour of the trunk, in the frame of rig.trunk: the belt near y .1, the shoulders near .5
  // a plate that lies on the body between two heights that may change with the angle (0 in front), and the line of its edge
  const plate = (f, m, a0, a1, y0, y1, off, nu = 28, nv = 8, bulge = 0) => on(f.rig.trunk, sheet(nu, nv, (u, v) => { const a = lerp(a0, a1, u), y = lerp(y0(a), y1(a), v), e = min(1, min(v, 1 - v) * nv); return CH.surface(f, a, y, off * (.55 + .45 * e) + bulge * sin(v * PI)); }), m);
  const hem = (f, m, a0, a1, y, off, r = .005, n = 26, dip) => on(f.rig.trunk, tube(Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return CH.surface(f, a, y(a), off); }), r, n * 2), m);
  const front = a => { const q = ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return abs(q); };   // the angle from the front, 0..PI
  // One shoulder plate: broad, from the neck out past the arm, its outer edge turned up
  const pauldronAt = (s, { x0 = .115, x1 = .4, top = .578, low = .5, lift = .02, drop = .125, deep = .15 }, u, v) => { const p = (v * 2 - 1), a = p * PI / 2, w = lerp(.8, 1.06, step(0, .7, u)), y = lerp(top, low, u ** 1.25) + lift * step(.72, 1, u), d = lerp(drop * .45, drop, step(0, .6, u)); return [s * (lerp(x0, x1, u) - .045 * u * (1 - cos(a))), y - d * (1 - cos(a) ** .8 || 0), deep * w * sin(a) - .004]; }, pauldron = (s, o) => sheet(o.n || 12, o.n || 12, (u, v) => pauldronAt(s, o, u, v), [s * .2, .3, 0]);
  const rimOf = (s, o, r = .0055) => { const g = pauldron(s, { ...o, n: 16 }), P = g.attributes.position, L = []; for (let j = 0; j <= 16; j++) L.push([P.getX(j * 17 + 16), P.getY(j * 17 + 16), P.getZ(j * 17 + 16)]); return tube(L, r, 30); };
  const laid = (f, m, p, parent = f.rig.trunk) => { const o = new T.Mesh(new T.BufferGeometry(), m); o.geometry.setAttribute('position', new T.Float32BufferAttribute([], 3)); o.castShadow = o.receiveShadow = true; o.userData.kit = m; parent.add(o); f.rig.laid.push({ m: o, ...p }); return o; };
  const under = (f, o, C) => {   // the clothes under the armour
    paint(f, { '#39353c': C.leather, '#161922': C.trews }); for (const l of f.rig.laid) { const k = l.k, c = k === 'skirt' ? C.skirt : ['upper', 'fore', 'torso', 'cap', 'band'].includes(k) ? C.leather : C.trews; l.m.material = dye(l.m.material, c); }
  };

  // the top of the skirt, over the end of the coat below the belt
  const hips = (f, c, n, off = .036, low = -.045) => plate(f, dye(f.rig.laid.find(l => l.k === 'skirt').m.material, c), .19, 2 * PI - .19, () => low, () => .1, off, n, 4, .006);

  // his eyes: the painted irises (PEOPLE.paint.eyes, four side by side) stained amber
  const amber = f => f.traverse(m => { const k = m.isMesh && m.material, map = k && k.map, im = map && map.image; if (!im || im.width !== im.height * 4 || k.roughness > .1) return;
    if (!MAT.amber) { const N = im.height; MAT.amber = K.lend(K.twin(k)); MAT.amber.map = K.shared(K.tex(K.cv(N * 4, N, g => { g.drawImage(im, 0, 0); for (let i = 0; i < 4; i++) for (const [how, c] of [['color', '#c8791f'], ['screen', 'rgba(120,56,0,.5)']]) { g.globalCompositeOperation = how; g.fillStyle = c; g.beginPath(); g.arc((i + .5) * N, N / 2, N * .155, 0, 7); g.arc((i + .5) * N, N / 2, N * .07, 0, 7, true); g.fill(); } }))); MAT.amber.map.wrapS = MAT.amber.map.wrapT = T.ClampToEdgeWrapping; } m.material = MAT.amber; });

  // ---------- what they carry
  function hofund(film = 2013) {
    const L = LOOK[film], G = new T.Group(), M = metal(L.edge, .3), D = mat('#2b1712', .7), B = metal('#b9bcc0', .22, .95); G.name = 'Hofund';
    on(G, geo('hof-grip', () => new T.CylinderGeometry(.0165, .019, .34, 12)), D); for (let i = 0; i < 7; i++) on(G, geo('hof-wind', () => new T.TorusGeometry(.0185, .0022, 5, 14).rotateX(PI / 2)), M, [0, -.135 + i * .045, 0]);
    on(G, geo('hof-pommel', () => join([new T.CylinderGeometry(.03, .02, .07, 8), ...[0, 1, 2, 3].map(i => blade([[[.024 * cos(i * PI / 2), .02, .024 * sin(i * PI / 2)], .012, .008], [[.034 * cos(i * PI / 2), .06, .034 * sin(i * PI / 2)], .009, .007], [[.022 * cos(i * PI / 2), .1, .022 * sin(i * PI / 2)], .001, .001]], [cos(i * PI / 2), 0, sin(i * PI / 2)], 6, 6))])), M, [0, .2, 0]);
    // the guard: two wings out and down, and two teeth beside the blade
    on(G, geo('hof-guard', () => join([new T.CylinderGeometry(.03, .036, .09, 8), ...[-1, 1].flatMap(s => [blade([[[0, .0, 0], .03, .02], [[s * .06, .012, 0], .024, .016], [[s * .118, .0, 0], .016, .011], [[s * .158, .014, 0], .002, .002]], [0, 0, 1], 12), blade([[[s * .035, -.005, 0], .02, .015], [[s * .088, -.04, 0], .02, .012], [[s * .1, -.1, 0], .015, .009], [[s * .07, -.16, 0], .002, .002]], [0, 0, 1], 12)])])), M, [0, -.205, 0]);
    on(G, geo('hof-blade', () => blade([[[0, -.22, 0], .03, .009], [[0, -.36, 0], .025, .009], [[0, -.6, 0], .033, .009], [[0, -.9, 0], .036, .008], [[0, -1.06, 0], .026, .006], [[0, -1.13, 0], .002, .002]], [0, 0, 1], 24, 8)), B);
    weld(G); return G;
  }
  function spear(film = 2013, far) {
    const e = far ? 5 : 8, w = far ? 'far' : '', L = LOOK[film], G = new T.Group(), M = metal(L.edge, .35); G.name = 'spear'; on(G, geo('sp-pole' + w, () => new T.CylinderGeometry(.0145, .0145, 2.1, e)), metal(L.dark, .5)); on(G, geo('sp-head' + w, () => blade([[[0, 0, 0], .014, .014], [[0, .05, 0], .034, .012], [[0, .13, 0], .03, .01], [[0, .36, 0], .001, .001]], [0, 0, 1], far ? 4 : 10, far ? 4 : 8)), M, [0, 1.04, 0]);
    for (const [y, h] of [[.98, .09], [.12, .03], [-.12, .03], [-1.03, .07]]) on(G, geo('sp-ring' + h + w, () => new T.CylinderGeometry(.021, .021, h, e)), M, [0, y, 0]); weld(G); return G;
  }
  function shield(film = 2013, far) {
    const w = far ? 'far' : '', L = LOOK[film], G = new T.Group(); G.name = 'shield'; on(G, geo('sh-disc' + w, () => { const g = new T.LatheGeometry([[0, .085], [.07, .078], [.09, .062], [.2, .05], [.31, .022], [.385, -.012], [.392, -.02]].map(p => V(p[0], p[1], 0)), far ? 18 : 36); g.rotateX(PI / 2); return g; }), metal(L.plate, L.rough));
    for (const [r, z, k] of [[.386, -.012, .011], [.215, .05, .006], [.088, .066, .006]]) on(G, geo('sh-r' + r + w, () => new T.TorusGeometry(r, k, far ? 3 : 6, far ? 18 : 40)), metal(L.edge, .3), [0, 0, z]); for (let i = 0; i < 8; i++) on(G, geo('sh-rib' + w, () => blade([[[0, .1, .066], .008, .005], [[0, .24, .047], .014, .006], [[0, .375, -.004], .005, .004]], [0, 0, 1], far ? 3 : 8, far ? 4 : 6)), metal(L.edge, .3), [0, 0, 0], [1, 1, 1], [0, 0, i * PI / 4]); weld(G); return G;
  }

  // ---------- the people
  function heimdall(into, x, z, o = {}) {
    const { film = 2013, sword = 'down', helmet = true, up = 0, ...rest } = o, L = lookOf(o), old = film === 2011, n = rest.lod ? 14 : 30; fine = rest.lod ? .4 : 1;
    const f = CH.figure(into, 'civilian', x, z, { build: 'heroic', scale: 1.05, lod: 0, ...(sword ? { hands: 'grip' } : {}), ...rest, outfit: 'under', sleeves: '', hair: 'crew', beard: 'short', head: 'heimdall', hatted: helmet, coat: { len: .84, open: .17, flare: .13 } }), r = f.rig, B = r.trunk;
    f.name = 'heimdall'; paint(f, skin('#5a3a2b')); each(f, m => { if (m.material.defines?.NYC_HAIR) m.material = dye(m.material, '#14100e'); }); under(f, o, L); amber(f);
    const M = metal(L.plate, L.rough), E = metal(L.edge, L.rough * .8), D = metal(L.dark, .5), hide = mat(L.leather, .62);
    // breast and back plate, each ending in a low point; the tree of the worlds on the chest in 2013, a plain bright shell in 2011
    const lowF = a => { const q = front(a); return q < PI / 2 ? .285 + .07 * step(.1, 1.1, q) : .3 - .035 * step(.5, 0, PI - q) + .03 * step(.4, 1.2, PI - q); };
    plate(f, M, 0, 2 * PI, lowF, () => .57, .024, 44, 9, .004); hem(f, E, 0, 2 * PI, lowF, .025, .0055, 44);
    if (!old) { on(B, geo('h-tree', () => sheet(18, 18, (u, v) => { const X = (u - .5) * .235, Y = .395 + (v - .5) * .235; let a = 0; for (let i = 0; i < 6; i++) { const q = CH.surface(f, a, Y, .036); a += (X - q[0]) / .17; } const d = Math.hypot(u - .5, v - .5) * 2, k = d > 1 ? 1 / d : 1, p = CH.surface(f, a * k, .395 + (Y - .395) * k, .0375 - .008 * min(1, d) ** 6); return p; })), mat(L.edge, .42, .85, { map: tree() })); on(B, geo('ball', () => new T.SphereGeometry(1, 14, 10)), mat('#d98a2c', .2, .2), CH.surface(f, 0, .45, .042), [.01, .013, .007]); }
    else for (const s of [-1, 1]) { on(B, sheet(10, 6, (u, v) => CH.surface(f, s * lerp(.12, 1.05, u), lerp(.33 + .06 * u, .52, v), .031 + .012 * sin(u * PI) * sin(v * PI))), M); }
    // the back: a ridge down the spine, and two chevrons
    for (const [y, k] of [[.40, .5], [.385, .32]]) hem(f, E, PI - k, PI + k, a => y - .028 * (1 - front(a + PI) / k), .03, .004, 12); on(B, sheet(4, 10, (u, v) => { const a = PI + (u - .5) * .22; return CH.surface(f, a, lerp(.29, .52, v), .028 + .008 * (1 - abs(2 * u - 1))); }), M);
    // the yoke over chest and shoulders, a collar that stands at the neck, and mail showing under it
    const yoke = a => { const q = front(a); return .505 - .035 * Math.exp(-((q / .7) ** 2)) - .02 * Math.exp(-(((PI - q) / .6) ** 2)); };
    plate(f, M, 0, 2 * PI, yoke, () => .6, .034, 36, 5); hem(f, E, 0, 2 * PI, yoke, .035, .0045, 40); if (!old) hem(f, mailOf(L.mail), PI, 3 * PI, () => .606, .012, .016, 30);
    on(B, ring(28, 4, (u, v) => { const a = u * 2 * PI, q = CH.surface(f, a, .608, .012 + .012 * v); return [q[0] * 1.02, .6 + (.05 - .022 * cos(a)) * v, q[2] * 1.02 + .004]; }), old ? M : hide); on(B, tube(Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * PI, q = CH.surface(f, a, .608, .024); return [q[0] * 1.02, .65 - .022 * cos(a), q[2] * 1.02 + .004]; }), .0045, 50, true), E);
    // shoulders: a wide plate over a smaller one; mail on the arm below them
    for (const s of [-1, 1]) { const big = old ? { x0: .1, x1: .43, top: .598, low: .55, lift: .04, drop: .135, deep: .16 } : { x0: .1, x1: .425, top: .598, low: .53, lift: .014, drop: .125, deep: .158 }, two = { x0: .15, x1: .35, top: .565, low: .478, lift: 0, drop: .15, deep: .142 }; on(B, pauldron(s, { ...big, n }), M); on(B, rimOf(s, big), E); on(B, pauldron(s, { ...two, n: n / 2 | 0 }), D); on(B, rimOf(s, two, .004), E);
      for (const q of [-1, 1]) on(B, blade([[[s * .15, .555, q * .1], .02, .008], [[s * .185, .51, q * .148], .018, .008], [[s * .2, .455, q * .158], .003, .003]], [0, 0, q], 10), E); }
    for (const i of [0, 1]) { const a = r.arms[i]; if (!old) laid(f, mailOf(L.mail), { k: 'cuff', limb: 'arm', i, s0: .16, s1: .47, off: .011 }, a.upper); for (const [s0, s1] of [[.56, .59], [.72, .75], [.88, .91]]) laid(f, mat(L.trews, .6), { k: 'cuff', limb: 'arm', i, s0, s1, off: .006 }, a.upper);
      laid(f, M, { k: 'cuff', limb: 'arm', i, s0: 1.18, s1: 1.9, off: .013 }, a.fore); laid(f, E, { k: 'cuff', limb: 'arm', i, s0: 1.13, s1: 1.2, off: .018 }, a.fore); laid(f, E, { k: 'cuff', limb: 'arm', i, s0: 1.86, s1: 1.92, off: .017 }, a.fore); laid(f, D, { k: 'cuff', limb: 'arm', i, s0: 1.36, s1: 1.72, off: .018, arc: [.35, .65] }, a.fore); }
    // the belt: three ribs, wider behind; buckles up the belly; plates on the hips in 2011
    const lo = a => .075 - .012 * step(1.6, PI, front(a)), hi = a => .15 + .012 * step(1.6, PI, front(a)); plate(f, D, 0, 2 * PI, lo, hi, .04, 36, 3); for (const t of [0, .5, 1]) hem(f, E, 0, 2 * PI, a => lerp(lo(a), hi(a), t), .043, .0055, 40);
    on(B, geo('box', () => new T.BoxGeometry(1, 1, 1)), E, CH.surface(f, 0, .112, .046), [.07, .075, .014]); on(B, geo('box'), M, CH.surface(f, PI, .112, .048), [.03, .1, .014]); for (const y of [.19, .225, .26]) for (const s of [-1, 1]) on(B, geo('box'), E, CH.surface(f, s * .22, y, .008), [.045, .02, .01], [0, s * .22, 0]);
    if (old) for (const s of [-1, 1]) on(B, blade([[[s * .1, .1, .105], .035, .008], [[s * .15, .04, .12], .045, .008], [[s * .175, -.05, .12], .03, .008], [[s * .18, -.13, .11], .002, .002]], [s * .5, 0, 1], 12), M);
    hips(f, L.skirt, n);
    // the skirt's gold border, and the panel between its two halves
    laid(f, old ? D : E, { k: 'skirt', open: .17, len: .84, flare: .13, trim: true }); if (!old) on(B, sheet(4, 10, (u, v) => [(u - .5) * .15, lerp(.08, -.5 - .05 * (1 - abs(2 * u - 1)), v), .13 + .045 * v]), dye(r.laid.find(l => l.k === 'skirt').m.material, L.leather));
    on(B, sheet(3, 5, (u, v) => { const q = CH.surface(f, PI + (u - .5) * .36, .07, .03); return [q[0], lerp(.07, -.13 - .02 * (1 - abs(2 * u - 1)), v), q[2] - .02 - .06 * v]; }), D);
    for (const q of r.feet) each(q, m => { m.material = mat('#2a1a14', .55); });
    if (helmet) gateHelm(f, L, n); if (up) r.head.rotation.x -= up;
    if (sword === 'down') { const h = hofund(film), k = f.scale.y; h.position.set(0, 1.135 / k, .315); f.add(h); f.sword = h; const y = 1.135 / k - B.getWorldPosition(V()).sub(f.getWorldPosition(V())).y / k; for (const [i, d] of [[1, .072], [0, -.066]]) { const a = r.arms[i], s = i ? 1 : -1; a.reach(0, y + d, .315 / r.body.scale.z, s, -.55, -.1); a.wrist.axis = [0, 1, 0]; a.orient(); } }
    weld(B); return f;
  }

  // ---------- shared by the people below
  // a round boss that lies on the trunk; a cloak from the shoulders; and a thing held in a hand, its +y along dir
  const boss = (f, a, y, k, m, rim, off = .034) => { const p = CH.surface(f, a, y, off); on(f.rig.trunk, geo('ball', () => new T.SphereGeometry(1, 14, 10)), m, p, [k, k, .014], [0, a, 0]); for (const q of rim ? [1, 1.35] : []) on(f.rig.trunk, geo('bossrim' + fine, () => new T.TorusGeometry(1, .1, fine < 1 ? 3 : 6, fine < 1 ? 14 : 30)), rim, p, [k * q, k * q, .05], [0, a, 0]); };
  const cloak = (f, m, { y = .58, w0 = .24, w1 = .34, len = .78, z = -.2, back = .08, folds = 38, turn = 0 } = {}) => on(f.rig.trunk, sheet(fine < 1 ? 16 : 40, fine < 1 ? 8 : 18, (u, v) => { const q = 2 * u - 1, t = max(0, v - .1) / .9, w = lerp(w0, w1, t); return [q * w + turn * t, v < .1 ? lerp(y - .05 * q * q, y - .07, v / .1) : lerp(y - .07, -len, t), z - back * t * t + .02 * sin(min(1, t * 1.6) * PI) + .12 * q * q * (1 - .35 * t) - (.007 + .012 * t) * sin(u * folds + 2 * t) * step(0, .3, t)]; }), m);
  function hold(f, i, h, at, pole, dir, gap = [0, 0, 0]) { const a = f.rig.arms[i], k = f.rig.body.scale, d = V(...dir).normalize(), G = new T.Group(); a.reach(...at, ...pole); a.wrist.axis = d.toArray(); a.orient(); G.position.copy(a.hand.position).add(V(...gap)); G.scale.set(1 / k.x, 1 / k.y, 1 / k.z); h.quaternion.setFromUnitVectors(V(0, 1, 0), d); G.add(h); f.rig.trunk.add(G); return G; }
  // slides a staff through the hand until its foot, so far below the origin, stands on the ground
  const planted = (f, h, foot) => { f.updateMatrixWorld(true); const low = h.localToWorld(V(0, -foot, 0)).y - f.getWorldPosition(V()).y; h.position.y -= low / h.getWorldScale(V()).y; };
  const tint = (f, c) => each(f, m => { if (m.material.defines?.NYC_HAIR) m.material = dye(m.material, c); }), boots = (f, c) => { for (const q of f.rig.feet) each(q, m => { m.material = mat(c, .55); }); };
  const cuffs = (f, limb, list) => { for (const i of [0, 1]) for (const [m, s0, s1, off] of list) laid(f, m, { k: 'cuff', limb, i, s0, s1, off }, limb === 'arm' ? (s0 >= 1 ? f.rig.arms[i].fore : f.rig.arms[i].upper) : (s0 >= 1 ? f.rig.knees[i] : f.rig.legs[i])); };

  // Gungnir: a long leaf of a blade, four prongs that leave the neck, bow out round it and close again, and a shaft with bands
  function gungnir() {
    const G = new T.Group(), M = metal('#c8a352', .28), D = metal('#6e5a30', .45), E = metal('#e6cd8a', .22); G.name = 'Gungnir';
    on(G, geo('gu-pole', () => new T.CylinderGeometry(.0145, .0135, 1.86, 10)), M, [0, -.19, 0]); for (const y of [.7, .62, .3, .24, -.24, -.3, -.8, -.86]) on(G, geo('gu-ring', () => new T.CylinderGeometry(.0185, .0185, .018, 10)), E, [0, y, 0]); for (const [y, h] of [[.46, .26], [-.55, .4]]) on(G, geo('gu-dark' + h, () => new T.CylinderGeometry(.0155, .0155, h, 10)), D, [0, y, 0]);
    on(G, geo('gu-neck', () => blade([[[0, .72, 0], .016, .016], [[0, .8, 0], .028, .026], [[0, .88, 0], .02, .018], [[0, .95, 0], .03, .02]], [0, 0, 1], 14, 10)), M);
    on(G, geo('gu-blade', () => blade([[[0, .9, 0], .02, .015], [[0, 1.02, 0], .043, .015], [[0, 1.12, 0], .04, .013], [[0, 1.24, 0], .027, .011], [[0, 1.4, 0], .02, .008], [[0, 1.5, 0], .001, .001]], [0, 0, 1], 26, 8)), E);
    on(G, geo('gu-prongs', () => join([0, 1, 2, 3].map(i => { const a = i * PI / 2, c = cos(a), n = sin(a), k = i % 2 ? .72 : 1; return blade([[[.012 * c, .82, .012 * n], .008, .007], [[.052 * k * c, .87, .052 * k * n], .013, .008], [[.078 * k * c, .97, .078 * k * n], .015, .008], [[.066 * k * c, 1.09, .066 * k * n], .01, .006], [[.05 * k * c, 1.17, .05 * k * n], .001, .001]], [-n, 0, c], 16, 6); }))), M);
    on(G, geo('gu-foot', () => blade([[[0, -1.05, 0], .017, .017], [[0, -1.09, 0], .02, .02], [[0, -1.12, 0], .003, .003]], [0, 0, 1], 6, 8)), E); weld(G); return G;
  }
  // The helmet he wears on the throne in 2011: a smooth cap with a broad peak between the eyes, two horns in an S from the brow, two tall fins on either side
  function crownHelm(f, n) {
    const G = new T.Group(), M = metal('#c39a45', .26), E = metal('#e3c67c', .2), h = helm('odin', n, y => y > .0 ? lerp(.92, .5, step(.0, .055, y)) : lerp(.5, .92, step(-.15, -.01, y) ** .8), w => lerp(-.16, -.06, step(.05, .6, w)), () => .05);
    on(G, h.dome, M); on(G, h.guard, M); on(G, h.edge, E); on(G, geo('opeak' + n, () => blade([[[0, .15, .14], .03, .008], [[0, .09, .176], .046, .01], [[0, .045, .19], .034, .01], [[0, .0, .198], .012, .007], [[0, -.012, .198], .002, .002]], [0, 0, 1], n / 2 | 0)), E);
    on(G, geo('ohorn' + n, () => pair(s => blade([[[s * .03, .085, .165], .02, .014], [[s * .085, .13, .135], .032, .022], [[s * .125, .2, .1], .03, .022], [[s * .15, .285, .09], .024, .018], [[s * .215, .345, .09], .018, .014], [[s * .235, .4, .085], .012, .01], [[s * .205, .43, .08], .003, .003]], [0, .2, 1], n, 10))), M);
    on(G, geo('ofin' + n, () => join([-1, 1].flatMap(s => [0, 1].map(k => blade([[[s * .125, -.1, .06 - k * .06], .014, .008], [[s * (.16 + k * .02), .0, .03 - k * .07], .02, .01], [[s * (.2 + k * .015), .14, .0 - k * .08], .022, .01], [[s * (.185 + k * .01), .29, -.02 - k * .08], .016, .008], [[s * (.165 + k * .01), .42 - k * .04, -.02 - k * .07], .002, .002]], [s, 0, .3], n / 2 | 0))))), M);
    return wear(f, G);
  }
  function odin(into, x, z, o = {}) {
    const { film = 2013, spear: staff = true, helmet = false, cloak: red = true, ...rest } = o, old = film === 2011, n = rest.lod ? 14 : 30; fine = rest.lod ? .4 : 1;
    const L = old ? { leather: '#1d1b1b', skirt: '#1f1a19', trews: '#171515' } : { leather: '#3b332a', skirt: '#33291f', trews: '#241d17' };
    const f = CH.figure(into, 'civilian', x, z, { build: 'heroic', scale: 1, lod: 0, ...(staff ? { hands: 'grip' } : {}), ...rest, outfit: 'under', sleeves: '', hair: 'long', beard: 'full', head: 'odin', hatted: helmet, coat: { len: .84, open: .2, flare: .14 } }), R = f.rig, B = R.trunk;
    f.name = 'odin'; paint(f, skin('#d3a184')); tint(f, '#c3beb3'); under(f, o, L);
    const M = old ? metal('#35332f', .3) : metal('#5d4b2e', .42), E = old ? metal('#c39a45', .26) : metal('#a98540', .34), D = old ? metal('#23211f', .36) : mat('#40342a', .6), G = old ? metal('#d9c08a', .2) : metal('#b8964e', .3);
    const low = a => { const q = front(a); return q < PI / 2 ? .3 + .05 * step(.05, .8, q) : .33; };
    plate(f, D, 0, 2 * PI, low, () => .585, .022, n + 10, 8, .004); hem(f, E, 0, 2 * PI, low, .024, .0048, 40);
    // the bosses of the breast, with the broad band that curls round each
    for (const s of [-1, 1]) { boss(f, s * .56, .452, .034, G, E, .036); on(B, sheet(18, 3, (u, v) => { const t = -.9 + u * 4.3, k = lerp(.05, .076, v), a = s * (.56 + cos(t) * k / .17), y = .452 + sin(t) * k; return CH.surface(f, a, y, .032 + .006 * sin(v * PI)); }), old ? M : E); }
    if (old) for (const [y, m] of [[.475, E], [.445, G], [.415, E]]) on(B, join([-1, 1].map(s => blade([[CH.surface(f, 0, y - .02, .036), .009, .004], [CH.surface(f, s * .13, y - .004, .037), .009, .004], [CH.surface(f, s * .25, y + .02, .034), .006, .003]], [0, 0, 1], 6, 6))), m);
    else { for (const y of [.36, .4]) plate(f, E, -.2, .2, () => y - .017, () => y + .017, .034, 6, 3); for (const s of [-1, 1]) for (const [a0, y0, a1, y1] of [[.25, .37, 1.35, .31], [.2, .34, 1.3, .27]]) hem(f, D, s * a0, s * a1, a => lerp(y0, y1, (abs(a) - a0) / (a1 - a0)), .03, .008, 8); }
    // the belly in plates, the belt, and a boss on either side of it
    [[.255, .325], [.195, .265], [.135, .205]].forEach(([y0, y1], i) => { plate(f, i % 2 ? D : M, 0, 2 * PI, a => y0 - .012 * (front(a) < 1 ? cos(front(a) * PI / 2) : 0), () => y1, .02 + .003 * i, n, 3); if (old) hem(f, E, -.9, .9, a => y0 - .012 * cos(a * PI / 2 * .9), .024 + .003 * i, .0032, 14); });
    plate(f, M, 0, 2 * PI, () => .06, () => .125, .038, n + 6, 2); for (const y of [.06, .125]) hem(f, E, 0, 2 * PI, () => y, .04, .005, 36); for (const s of [-1, 1]) boss(f, s * .62, .1, .03, G, E, .044); on(B, geo('box', () => new T.BoxGeometry(1, 1, 1)), G, CH.surface(f, 0, .093, .043), [.075, .05, .014]);
    hips(f, L.skirt, n); laid(f, E, { k: 'skirt', open: .2, len: .84, flare: .14, trim: true }); on(B, sheet(4, 8, (u, v) => [(u - .5) * .15, lerp(.06, -.6, v), .13 + .05 * v]), mat(L.leather, .8));
    // shoulders: black plates edged in gold, or strips of gold under a round clasp; mail on the arm in 2013
    for (const s of [-1, 1]) {
      if (old) { for (const [q, m] of [[{ x0: .1, x1: .3, top: .592, low: .53, lift: .008, drop: .12, deep: .15 }, M], [{ x0: .19, x1: .338, top: .555, low: .45, lift: 0, drop: .15, deep: .135 }, D]]) { on(B, pauldron(s, { ...q, n: n / 2 | 0 }), m); on(B, rimOf(s, q, .0048), E); } }
      else { for (let i = 0; i < 3; i++) { const q = { x0: .12 + i * .068, x1: .2 + i * .068, top: .594 - i * .017, low: .582 - i * .03, lift: .004, drop: .11 + i * .012, deep: .15 }; on(B, pauldron(s, { ...q, n: n / 3 | 0 }), i % 2 ? M : E); on(B, rimOf(s, q, .004), M); } on(B, geo('ball'), G, [s * .15, .597, .07], [.046, .014, .046], [.5, 0, s * -.15]); on(B, geo('bossrim' + fine), E, [s * .15, .6, .071], [.047, .047, .05], [PI / 2 + .5, 0, s * -.15]); }
    }
    on(B, ring(n, 3, (u, v) => { const a = u * 2 * PI, q = CH.surface(f, a, .608, .012 + .006 * v); return [q[0], .59 + .045 * v, q[2]]; }), D);
    if (old) cuffs(f, 'arm', [[D, 1.12, 1.9, .009], [E, 1.16, 1.27, .014], [E, 1.34, 1.45, .014], [E, 1.52, 1.63, .014], [E, 1.7, 1.86, .014]]); else cuffs(f, 'arm', [[mailOf('#8d7a55'), .3, .62, .012], [M, 1.2, 1.9, .012], [E, 1.16, 1.24, .016], [E, 1.84, 1.92, .016]]);
    boots(f, '#1f1a17'); if (red) cloak(f, mat(old ? '#480c15' : '#4a1015', .85), { w0: .23, w1: .36, len: .84 });
    // the eyepatch: a plate shaped to the socket of his right eye, with a ridge across, and no strap
    const H = CH.skull(f), eye = H(-.32, .004), P = old ? metal('#cfc7b0', .2) : metal('#a98540', .3), patch = new T.Group(); patch.position.set(eye[0], .004, eye[2] - .003); patch.rotation.set(-.04, -.36, .06); R.head.add(patch);
    on(patch, geo('patch', () => { const g = new T.SphereGeometry(1, 20, 12); g.scale(.034, .029, .012); return g; }), P); on(patch, geo('patchrib', () => blade([[[-.033, .004, .003], .002, .002], [[0, .006, .0118], .003, .002], [[.033, .002, .003], .002, .002]], [0, 0, 1], 8, 6)), P); weld(patch); patch.traverse(m => { m.userData.keepSmall = true; });
    if (helmet) crownHelm(f, n);
    if (staff) { const h = gungnir(); f.staff = hold(f, 0, h, [-.36, .32, .24], [-1, -.7, -.3], [0, 1, 0]); planted(f, h, 1.12); }
    weld(B); return f;
  }

  // ---------- Sif
  function sifSword() { const G = new T.Group(), S = metal('#c3c6c9', .2, .95), M = metal('#8f8a80', .35), H = mat('#2a1c18', .7); G.name = "Sif's sword"; on(G, geo('ss-grip', () => new T.CylinderGeometry(.0125, .0135, .2, 10)), H); on(G, geo('ss-ends', () => join([blade([[[0, -.1, 0], .016, .016], [[0, -.13, 0], .02, .018], [[0, -.17, 0], .002, .002]], [0, 0, 1], 6, 8), ...[-1, 1].map(s => blade([[[0, .11, 0], .016, .014], [[s * .05, .118, 0], .012, .01], [[s * .085, .15, 0], .002, .002]], [0, 0, 1], 8))])), M); on(G, geo('ss-blade', () => blade([[[0, .11, 0], .022, .006], [[0, .3, 0], .02, .006], [[0, .62, 0], .024, .006], [[0, .8, 0], .019, .005], [[0, .92, 0], .001, .001]], [0, 0, 1], 20, 8)), S); weld(G); return G; }
  function sifShield() { const G = new T.Group(), M = metal('#a9a7a0', .28), E = metal('#6f665a', .4), at = (u, v) => { const a = u * 2 * PI, k = .2 * (1 + .12 * cos(2 * a)); return [sin(a) * v * k * .82, cos(a) * v * k * 1.5, .055 * (1 - v * v)]; }; G.name = "Sif's shield"; on(G, geo('sh-sif', () => sheet(32, 8, (u, v) => at(u, v), [0, 0, -1])), M); on(G, geo('sh-sifrim', () => tube(Array.from({ length: 32 }, (_, i) => at(i / 32, 1)), .008, 48, true)), E); on(G, geo('sh-sifrib', () => join([blade([[[0, .29, .008], .004, .004], [[0, 0, .062], .018, .008], [[0, -.29, .008], .004, .004]], [0, 0, 1], 14), ...[-1, 1].map(s => tube([[s * .03, .24, .022], [s * .09, .08, .042], [s * .09, -.08, .042], [s * .03, -.24, .022]], .004, 16))])), E); weld(G); return G; }
  function sif(into, x, z, o = {}) {
    const { film = 2013, armed = 'rest', ...rest } = o, old = film === 2011, n = rest.lod ? 14 : 30; fine = rest.lod ? .4 : 1;
    const f = CH.figure(into, 'civilian', x, z, { scale: .99, lod: 0, ...(armed ? { hands: 'grip' } : {}), ...rest, build: 'female', outfit: 'under', sleeves: 'short', hair: old ? 'ponytail' : 'wavy', beard: '', head: 'sif', coat: { len: .4, open: .34, flare: .12 } }), R = f.rig, B = R.trunk, red = '#43161b';
    f.name = 'sif'; paint(f, skin('#cf9d80')); tint(f, '#1d1310'); under(f, o, { leather: '#6a5a45', skirt: red, trews: '#1e1a1b' });
    const M = metal(old ? '#b5b1a8' : '#9b9890', .28), E = metal('#d2cec4', .22), D = metal('#3d3936', .45), hide = mat('#2c2523', .6), wine = mat(red, .8);
    // the breastplate, shaped to her, its upper edge in two curves; higher behind
    const topF = a => { const q = front(a); return q < 1.25 ? .452 + .03 * sin(min(1, q / .95) * PI) - .012 * step(.95, 1.25, q) : lerp(.44, .53, step(1.25, 2.2, q)); }, lowF = a => { const q = front(a); return .315 - .035 * Math.exp(-((q / .4) ** 2)) + .01 * step(.8, 1.5, q); };
    plate(f, M, 0, 2 * PI, lowF, topF, .024, n + 14, 8, .003); hem(f, E, 0, 2 * PI, topF, .024, .0045, 48); hem(f, E, 0, 2 * PI, lowF, .025, .004, 40);
    // the corset: dark, with ribs of silver
    plate(f, hide, 0, 2 * PI, () => .1, () => .33, .026, n, 4); for (const s of [-1, 1]) for (const a of [.16, .48, .85, 1.3, 1.9, 2.6]) on(B, tube([.12, .17, .23, .3].map(y => CH.surface(f, s * a * (1 + (y - .2) * .5), y, .027)), .0055, 10), a < 1 ? M : D); for (const y of [.17, .235]) plate(f, M, -.13, .13, () => y - .022, () => y + .022, .032, 5, 3);
    plate(f, D, 0, 2 * PI, () => .055, () => .118, .036, n, 2); hem(f, M, 0, 2 * PI, () => .118, .038, .005, 34); on(B, geo('ball', () => new T.SphereGeometry(1, 14, 10)), E, CH.surface(f, 0, .09, .042), [.028, .024, .01]);
    // plates that hang over the skirt from the belt
    hips(f, red, n, .058, -.1); on(B, sheet(5, 8, (u, v) => { const q = CH.surface(f, (u - .5) * .9, .06, .045 + .05 * v); return [q[0], lerp(.075, -.3 - .04 * (1 - abs(2 * u - 1)), v), q[2]]; }), wine); for (const s of [-1, 1]) for (const a of [.62, 1.12, 1.65, 2.3]) { const w = .19; on(B, sheet(4, 5, (u, v) => { const q = CH.surface(f, s * (a + (u - .5) * 2 * w), .06, .078 + .03 * v); return [q[0], lerp(.075, -.15 - .03 * (1 - abs(2 * u - 1)), v), q[2]]; }), a < 1.5 ? M : D); } laid(f, D, { k: 'skirt', open: .34, len: .4, flare: .12, trim: true });
    // collar: stands open in front, wine red with a dark edge
    const col = (u, v) => { const a = lerp(.62, 2 * PI - .62, u), q = CH.surface(f, a, .6, .012 + .02 * v), h = .05 + .02 * step(.6, 1.6, front(a)); return [q[0], .58 + h * v, q[2]]; }; on(B, sheet(n, 3, col), wine); on(B, tube(Array.from({ length: 21 }, (_, i) => col(i / 20, 1)), .0045, 36), D); for (const s of [-1, 1]) on(B, tube([[.62, .6], [.5, .55], [.42, .5], [.36, .47]].map(([a, y]) => CH.surface(f, s * a, y, .014)), .009, 14), D);
    // shoulders: a pale strap with a clasp over red cloth and mail in 2011; round silver plates in 2013
    for (const s of [-1, 1]) {
      if (old) { const q = { x0: .075, x1: .165, top: .588, low: .572, lift: 0, drop: .1, deep: .125 }; on(B, pauldron(s, { ...q, n: n / 2 | 0 }), M); on(B, rimOf(s, q, .004), E); on(B, geo('ball'), E, [s * .115, .586, .055], [.032, .012, .032], [.45, 0, 0]); on(B, geo('bossrim' + fine, () => new T.TorusGeometry(1, .1, fine < 1 ? 3 : 6, fine < 1 ? 14 : 30)), D, [s * .115, .588, .056], [.032, .032, .05], [PI / 2 + .45, 0, 0]); }
      else for (const [q, m] of [[{ x0: .07, x1: .262, top: .612, low: .53, lift: 0, drop: .13, deep: .122 }, M], [{ x0: .17, x1: .282, top: .55, low: .42, lift: 0, drop: .13, deep: .112 }, M]]) { on(B, pauldron(s, { ...q, n: n / 2 | 0 }), m); on(B, rimOf(s, q, .0045), E); }
    }
    cuffs(f, 'arm', [...(old ? [[wine, .0, .22, .014], [mailOf('#a59c8c'), .18, .44, .016]] : [[wine, .1, .4, .01]]), [hide, 1.1, 1.92, .006], [M, 1.14, 1.4, .013], [M, 1.44, 1.64, .012], [M, 1.68, 1.88, .011]]); cuffs(f, 'leg', [[M, 1.2, 1.84, .007], [E, 1.16, 1.22, .011], [D, .9, 1.18, .01], [E, 1.5, 1.53, .009]]); boots(f, '#1c1817');
    if (armed) { const up = armed === 'ready'; f.sword = up ? hold(f, 0, sifSword(), [-.27, .27, .27], [-1, -.8, -.2], [-.15, .8, .55]) : hold(f, 0, sifSword(), [-.27, .02, .14], [-1, -.3, -.8], [-.1, -.32, .94]); const g = new T.Group(), h = sifShield(), a = R.arms[1]; a.reach(...(up ? [.12, .27, .3] : [.29, .04, .13]), 1, -.7, -.4); a.wrist.axis = up ? [0, 1, 0] : [0, .5, .85]; a.orient(); g.add(h); g.position.copy(a.hand.position).add(up ? V(0, 0, .055) : V(.055, .05, 0)); g.rotation.y = up ? .15 : 1.35; B.add(g); f.disc = g; }
    weld(B); return f;
  }

  // ---------- the Warriors Three
  function axe() { const G = new T.Group(), S = metal('#a9aaa8', .3), M = metal('#6e6455', .45), H = mat('#3b2619', .7); G.name = "Volstagg's axe"; on(G, geo('ax-haft', () => new T.CylinderGeometry(.018, .02, 1.18, 10)), H, [0, .02, 0]); for (const [y, h, k] of [[.6, .22, .026], [.2, .03, .023], [-.2, .03, .023], [-.57, .06, .026]]) on(G, geo('ax-band' + h + k, () => new T.CylinderGeometry(k, k, h, 10)), M, [0, y, 0]);
    // two bits, each a crescent that is thick at the eye and thin at the edge
    on(G, geo('ax-head', () => join([-1, 1].flatMap(s => [1, -1].map(q => sheet(8, 14, (u, v) => { const a = (v - .5) * 2, w = lerp(.05, .2, u ** 1.4), x = lerp(.02, .235, u) - .05 * u * a * a; return [s * x, .6 + a * w, q * lerp(.021, .001, u)]; }, [s * .1, .6, -q]))))), S); on(G, geo('ax-tip', () => blade([[[0, .7, 0], .022, .02], [[0, .74, 0], .014, .012], [[0, .82, 0], .001, .001]], [0, 0, 1], 6, 8)), S); weld(G); return G; }
  function rapier() { const G = new T.Group(), S = metal('#c6c9cb', .2, .95), M = metal('#b7a26a', .3), H = mat('#241c18', .7); G.name = "Fandral's rapier"; on(G, geo('ra-grip', () => new T.CylinderGeometry(.011, .0125, .15, 10)), H); on(G, geo('ra-hilt', () => join([new T.SphereGeometry(.021, 10, 8).translate(0, -.09, 0), tube([[0, .085, .02], [.05, .08, .03], [.055, .0, .03], [.03, -.075, .012]], .0045, 20), tube([[-.09, .09, 0], [-.04, .083, 0], [.04, .083, 0], [.09, .09, 0]], .006, 14), tube([[0, .085, -.02], [-.03, .1, -.03], [0, .12, 0], [.03, .1, .03]], .004, 20)])), M); on(G, geo('ra-blade', () => blade([[[0, .08, 0], .012, .005], [[0, .4, 0], .0095, .0045], [[0, .8, 0], .007, .004], [[0, 1.02, 0], .001, .001]], [0, 0, 1], 12, 8)), S); weld(G); return G; }
  function mace() { const G = new T.Group(), S = metal('#84857f', .35), H = mat('#2a211c', .7); G.name = "Hogun's mace"; on(G, geo('ma-haft', () => new T.CylinderGeometry(.015, .017, .52, 10)), H, [0, .15, 0]); on(G, geo('ma-head', () => { const L = [new T.SphereGeometry(.062, 14, 10).translate(0, .46, 0), new T.CylinderGeometry(.024, .024, .05, 10).translate(0, .39, 0), new T.CylinderGeometry(.022, .022, .04, 10).translate(0, -.11, 0)], N = 26; for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, q = sqrt(1 - y * y), a = i * 2.39996; if (y < -.86) continue; const d = V(q * cos(a), y, q * sin(a)), g = new T.ConeGeometry(.0125, .06, 5).translate(0, .085, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); L.push(g.translate(0, .46, 0)); } return join(L); }), S); weld(G); return G; }
  // how they carry them: low at the side, or raised
  function carry(f, h, armed, low = [[-.3, .0, .13], [-.12, -.3, .95]], high = [[-.3, .3, .28], [-.1, .86, .5]]) { const [at, dir] = armed === 'ready' ? high : low; f.weapon = hold(f, 0, h, at, armed === 'ready' ? [-1, -.8, -.2] : [-1, -.3, -.8], dir); }
  const stand = (f, m, rim, a0, y, h, out, n) => { const p = (u, v) => { const a = lerp(a0, 2 * PI - a0, u), q = CH.surface(f, a, .6, .012 + out * v), k = h * (.7 + .3 * step(a0, a0 + 1, front(a))); return [q[0], y + k * v, q[2]]; }; on(f.rig.trunk, sheet(n, 3, p), m); if (rim) on(f.rig.trunk, tube(Array.from({ length: 21 }, (_, i) => p(i / 20, 1)), .004, 36), rim); };
  const gloves = (f, c) => { for (const q of f.rig.hands) each(q, m => { m.material = mat(c, .6); }); };

  function volstagg(into, x, z, o = {}) {
    const { film = 2013, armed = 'rest', ...rest } = o, old = film === 2011, n = rest.lod ? 14 : 30; fine = rest.lod ? .4 : 1; const hair = '#6b2c14', L = { leather: old ? '#40130f' : '#2f1713', skirt: '#2a1d17', trews: '#1f1613' };
    const f = CH.figure(into, 'civilian', x, z, { scale: 1.04, lod: 0, ...(armed ? { hands: 'grip' } : {}), ...rest, build: 'stocky', outfit: 'under', sleeves: '', hair: 'long', beard: 'full', head: 'volstagg', coat: { len: .5, open: .3, flare: .14 } }), R = f.rig, B = R.trunk;
    f.name = 'volstagg'; paint(f, skin('#d49d80')); tint(f, hair); under(f, o, L);
    const M = metal(old ? '#7c6d57' : '#77736b', .38), E = metal(old ? '#a8977a' : '#a39d90', .3), D = metal('#3a332c', .48), hide = mat('#2b1c14', .65);
    const low = a => .34 - .03 * step(.9, 0, front(a)); plate(f, M, 0, 2 * PI, low, () => .57, .034, n + 8, 8, .004); hem(f, E, 0, 2 * PI, low, .036, .0055, 40);
    for (const s of [-1, 1]) { hem(f, D, s * .95, s * .08, a => lerp(.36, .56, step(.05, .95, abs(a))), .04, .009, 12); hem(f, E, s * .8, s * .06, a => lerp(.33, .54, step(.05, .8, abs(a))), .039, .0045, 12); }
    // the belly plate: broad ribs that sag to the middle, with dark grooves between
    [[.29, .345], [.235, .29], [.18, .235], [.125, .18]].forEach(([y0, y1], i) => { const dip = a => .014 * max(0, cos(front(a))); plate(f, M, 0, 2 * PI, a => y0 - dip(a), a => y1 - dip(a) - .003, .03, n, 4, .009); hem(f, D, 0, 2 * PI, a => y0 - dip(a) - .001, .031, .0045, 36); });
    plate(f, hide, 0, 2 * PI, () => .04, () => .125, .036, n, 2); for (const y of [.045, .12]) hem(f, E, 0, 2 * PI, () => y, .038, .005, 36); on(B, geo('box', () => new T.BoxGeometry(1, 1, 1)), E, CH.surface(f, 0, .08, .042), [.1, .085, .016]); on(B, geo('ball', () => new T.SphereGeometry(1, 14, 10)), D, CH.surface(f, 0, .08, .05), [.026, .026, .01]);
    hips(f, L.skirt, n, .062, -.1); laid(f, D, { k: 'skirt', open: .3, len: .5, flare: .14, trim: true });
    for (const s of [-1, 1]) { const Q = old ? [[{ x0: .1, x1: .27, top: .597, low: .57, lift: .004, drop: .11, deep: .155 }, hide]] : [[{ x0: .1, x1: .325, top: .605, low: .525, lift: 0, drop: .15, deep: .165 }, M], [{ x0: .2, x1: .35, top: .56, low: .44, lift: 0, drop: .16, deep: .15 }, D]]; for (const [q, m] of Q) { on(B, pauldron(s, { ...q, n: n / 2 | 0 }), m); on(B, rimOf(s, q, .0055), E); } }
    const red = mat('#4a1512', .85); cuffs(f, 'arm', [...(old ? [[red, .08, .36, .026], [red, .32, .58, .022], [red, .54, .76, .017]] : [[mailOf('#7d776b'), .3, .8, .011]]), [hide, 1.08, 1.9, .012], [M, 1.2, 1.76, .017], [E, 1.16, 1.22, .02], [E, 1.74, 1.8, .02]]); boots(f, '#1f1611');
    // the beard: flat strands of the same hair, from the jaw over the breast, thick in the middle, each with its own fall; a plait hangs before each ear
    let strand = null; f.traverse(m => { if (!strand && m.isMesh && m.material.defines?.NYC_HAIR) strand = m.material; }); const Q = K.rng(41), N = rest.lod ? 70 : 520, G = { P: [], N: [], U: [], C: [], I: [] };
    for (let i = 0; i < N; i++) { const q = Q() * 2 - 1, layer = Q(), k = 1 + (Q() * 7 | 0), end = lerp(.36, .5, abs(q) ** 2) + .1 * Q() * Q() + (layer < .3 ? .03 : 0), x0 = q * .07, w = (rest.lod ? .017 : .0085) * (.7 + .6 * Q()), ph = Q() * 6.3, wave = .004 + .005 * Q(), away = (Q() - .5) * .03, sh = (.95 + .6 * layer) * (.85 + .3 * Q()), n = rest.lod ? 5 : 10, b = G.P.length / 3, y0 = .705 + .035 * q * q - .02 * Q();
      for (let e = 0; e <= n; e++) { const t = e / n, y = lerp(y0, end, t), x = x0 * (1 + .55 * sin(min(1, t * 1.5) * PI * .5) - .5 * t * t) + wave * sin(t * 11 + ph) + away * t, chest = CH.surface(f, x / .17, min(.56, y), .04)[2], z = lerp(.115 - .3 * abs(x0) ** 1.4, chest, step(0, .5, t)) + (.004 + .034 * layer) * (1 - .75 * q * q) * sin(PI * min(1, .18 + t * .75)), h = w * (1 - .55 * t * t), nx = x / .11, nl = Math.hypot(nx, 1);
        for (const d of [-1, 1]) { G.P.push(x + d * h / 2, y, z - abs(nx) * .004 * (d * nx > 0 ? 1 : 0)); G.N.push(nx / nl + d * .25, .1, 1 / nl); G.U.push((k + .5 + d * .46) / 8, t * .97); G.C.push(sh, sh, sh); } if (e) { const a = b + e * 2; G.I.push(a - 2, a, a - 1, a - 1, a, a + 1); } } }
    const long = new T.BufferGeometry(); for (const [k, v, c] of [['position', G.P, 3], ['normal', G.N, 3], ['uv', G.U, 2], ['color', G.C, 3]]) long.setAttribute(k, new T.Float32BufferAttribute(v, c)); long.setIndex(G.I); if (strand) on(B, long, strand);
    on(B, join([-1, 1].flatMap(s => [0, 1].map(k => tube(Array.from({ length: 15 }, (_, i) => { const t = i / 14, y = lerp(.75, .46, t); return [s * (.1 + .012 * t) + .0055 * cos(t * 24 + k * PI), y, (y > .6 ? .1 : .172) + .004 * sin(t * 24 + k * PI)]; }), .0055, 44)))), mat('#4a1b0d', .75));
    if (armed === 'ready') { const a = [-.2, .06, .3], b = [.17, .33, .32], d = b.map((v, i) => v - a[i]); f.weapon = hold(f, 0, axe(), a, [-1, -.7, -.3], d); f.weapon.children[0].translateY(.28); const e = R.arms[1]; e.reach(...b, 1, -.8, -.2); e.wrist.axis = V(...d).normalize().toArray(); e.orient(); } else if (armed) { const h = axe(); f.weapon = hold(f, 0, h, [-.38, .14, .2], [-1, -.4, -.7], [0, 1, 0]); planted(f, h, .6); }
    weld(B); return f;
  }

  function fandral(into, x, z, o = {}) {
    const { film = 2013, armed = 'rest', cloak: caped = true, ...rest } = o, old = film === 2011, n = rest.lod ? 14 : 30; fine = rest.lod ? .4 : 1; const L = old ? { leather: '#1d1d1c', skirt: '#1a1b19', trews: '#171615' } : { leather: '#14261f', skirt: '#13231d', trews: '#1b1916' };
    const f = CH.figure(into, 'civilian', x, z, { scale: 1.01, lod: 0, ...(armed ? { hands: 'grip' } : {}), ...rest, build: 'heroic', outfit: 'under', sleeves: '', hair: 'side', beard: 'goatee', head: 'fandral', coat: { len: old ? .2 : .36, open: .3, flare: .1 } }), R = f.rig, B = R.trunk;
    f.name = 'fandral'; paint(f, skin('#d3a081')); tint(f, '#b78a48'); under(f, o, L); gloves(f, '#1d1917');
    const M = metal(old ? '#aba9a2' : '#85827a', .28), E = metal('#b5b2a8', .25), D = metal('#33332f', .42), hide = mat('#2a221c', .65), pale = mat('#b9b096', .85);
    if (old) {
      // a breastplate cut in a deep V over dark ribs, and a second plate below it
      const low = a => { const q = front(a); return q < 1.3 ? .37 - .05 * step(0, 1.1, q) : .32; }; plate(f, M, 0, 2 * PI, low, () => .57, .024, n + 8, 8, .005); hem(f, E, 0, 2 * PI, low, .026, .005, 40); for (const s of [-1, 1]) { hem(f, D, s * .1, s * .75, a => lerp(.42, .55, (abs(a) - .1) / .65), .031, .006, 8); hem(f, D, s * .12, s * 1.1, a => lerp(.41, .37, (abs(a) - .12)), .031, .005, 8); }
      [[.27, .34], [.21, .28], [.15, .22]].forEach(([y0, y1], i) => { plate(f, i % 2 ? D : M, 0, 2 * PI, a => y0 + .012 * max(0, cos(front(a))), () => y1, .018 + .003 * i, n, 3); hem(f, E, -1.1, 1.1, a => y0 + .012 * cos(a), .021 + .003 * i, .0035, 16); });
    } else {
      // the leather vest under an open jacket: tan bars across it, the jacket's edges on either side
      plate(f, hide, -.62, .62, () => .1, () => .57, .02, n, 8); for (let i = 0; i < 6; i++) hem(f, mat('#8a7450', .7), -.42, .42, a => .17 + i * .055 - .012 * cos(a * 2), .024, .0065, 10); for (const s of [-1, 1]) on(B, sheet(4, 12, (u, v) => CH.surface(f, s * lerp(.6, 1.0, u), lerp(.09, .57, v), .024 + .014 * (1 - u))), dye(R.laid.find(l => l.k === 'skirt').m.material, '#14261f'));
    }
    plate(f, hide, 0, 2 * PI, () => .065, () => .125, .034, n, 2); for (const y of [.068, .122]) hem(f, old ? E : D, 0, 2 * PI, () => y, .036, .004, 36); on(B, geo('box', () => new T.BoxGeometry(1, 1, 1)), E, CH.surface(f, 0, .095, .04), [.055, .05, .012]); hips(f, L.skirt, n, .036, old ? -.05 : -.06);
    // the collar stands up round the jaw, pale inside
    stand(f, old ? M : dye(R.laid.find(l => l.k === 'skirt').m.material, '#14261f'), null, .5, .582, .085, .034, n); stand(f, pale, null, .5, .582, .09, .024, n);
    // overlapping scales down the shoulder in 2011, one plate in 2013
    for (const s of [-1, 1]) if (old) for (let i = 0; i < 4; i++) { const q = { x0: .11 + i * .05, x1: .195 + i * .05, top: .598 - i * .016, low: .585 - i * .036, lift: .006, drop: .12 + i * .01, deep: .15 - i * .006 }; on(B, pauldron(s, { ...q, n: n / 3 | 0 }), i % 2 ? D : M); on(B, rimOf(s, q, .0045), E); } else { const q = { x0: .12, x1: .315, top: .597, low: .53, lift: 0, drop: .12, deep: .145 }; on(B, pauldron(s, { ...q, n: n / 2 | 0 }), M); on(B, rimOf(s, q, .005), E); }
    cuffs(f, 'arm', [[hide, 1.12, 1.95, .008], [old ? M : hide, 1.2, 1.7, .013], [E, 1.16, 1.21, .015], [E, 1.7, 1.75, .015]]); cuffs(f, 'leg', [[hide, 1.0, 1.85, .01], [D, 1.0, 1.05, .014]]); boots(f, '#1e1916');
    if (caped) cloak(f, mat(old ? '#0f1c17' : '#10201a', .88), { w0: .225, w1: .33, len: .72, z: -.2, back: .1 });
    if (armed) carry(f, rapier(), armed); weld(B); return f;
  }

  function hogun(into, x, z, o = {}) {
    const { film = 2013, armed = 'rest', ...rest } = o, old = film === 2011, n = rest.lod ? 14 : 30; fine = rest.lod ? .4 : 1; const L = { leather: '#151a29', skirt: '#17181d', trews: '#17161b' };
    const f = CH.figure(into, 'civilian', x, z, { scale: .985, lod: 0, ...(armed ? { hands: 'grip' } : {}), ...rest, build: 'heroic', outfit: 'under', sleeves: '', hair: old ? 'bun' : 'slick', beard: 'goatee', head: 'hogun', coat: { len: .46, open: .3, flare: .1 } }), R = f.rig, B = R.trunk;
    f.name = 'hogun'; paint(f, skin('#d0a07c')); tint(f, '#0f0d0d'); under(f, o, L);
    const M = metal('#3d4048', .36), E = metal('#8f7440', .35), D = metal('#25272d', .45), S = metal('#a9a69d', .28), hide = mat('#1d1b1e', .65);
    const low = a => .34 + .02 * step(.2, 1.1, front(a)); plate(f, M, 0, 2 * PI, low, () => .57, .022, n + 8, 8, .004); hem(f, S, 0, 2 * PI, low, .024, .0045, 40);
    // the sigil on the breast: a silver blade that branches to either side; brass bands with buckles down the body
    on(B, join([blade([[CH.surface(f, 0, .5, .036), .014, .006], [CH.surface(f, 0, .455, .038), .024, .007], [CH.surface(f, 0, .39, .036), .002, .002]], [0, 0, 1], 8, 8), ...[-1, 1].map(s => blade([[CH.surface(f, 0, .47, .036), .014, .006], [CH.surface(f, s * .22, .5, .036), .014, .006], [CH.surface(f, s * .42, .535, .034), .002, .002]], [0, 0, 1], 8, 8))]), S);
    for (const [y, m] of [[.365, E], [.3, D], [.245, E], [.19, D]]) { plate(f, m === E ? hide : D, 0, 2 * PI, () => y - .032, () => y + .024, .016, n, 2); hem(f, E, m === E ? -1.3 : -.5, m === E ? 1.3 : .5, () => y - .004, .03, .0062, 18); } on(B, geo('box', () => new T.BoxGeometry(1, 1, 1)), E, CH.surface(f, 0, .27, .03), [.05, .11, .01]);
    plate(f, S, 0, 2 * PI, () => .09, () => .14, .034, n + 6, 2, .004); on(B, geo('ball', () => new T.SphereGeometry(1, 14, 10)), S, CH.surface(f, 0, .115, .042), [.038, .032, .012]);
    // the apron of scales, and plates over the thighs below it
    hips(f, L.skirt, n); const scale = mailOf('#8a877f', 9, 1.6); on(B, sheet(n, 6, (u, v) => { const a = lerp(-2.3, 2.3, u), q = CH.surface(f, a, .06, .062 + .035 * v); return [q[0], lerp(.09, -.13 - .02 * abs(sin(a * 5)), v), q[2]]; }), scale); laid(f, S, { k: 'skirt', open: .3, len: .46, flare: .1, trim: true });
    stand(f, dye(R.laid.find(l => l.k === 'skirt').m.material, '#151a29'), null, .45, .585, .05, .02, n);
    for (const s of [-1, 1]) for (const [q, m] of [[{ x0: .11, x1: .295, top: .594, low: .54, lift: .004, drop: .12, deep: .148 }, M], [{ x0: .19, x1: .325, top: .555, low: .45, lift: 0, drop: .14, deep: .136 }, D]]) { on(B, pauldron(s, { ...q, n: n / 2 | 0 }), m); on(B, rimOf(s, q, .0045), S); }
    cuffs(f, 'arm', [[hide, 1.1, 1.92, .007], [D, 1.2, 1.84, .012], [E, 1.3, 1.34, .015], [E, 1.5, 1.54, .015], [E, 1.7, 1.74, .015]]); cuffs(f, 'leg', [[D, 1.15, 1.8, .01], [E, 1.12, 1.17, .014]]); boots(f, '#17151a');
    const tufts = []; if (old) { const Q = K.rng(5); for (let i = 0; i < (rest.lod ? 7 : 22); i++) { const a = Q() * 6.3, k = .02 + Q() * .035; tufts.push(blade([[[cos(a) * .012, .145, -.09 + sin(a) * .012], .006, .005], [[cos(a) * k * .7, .185, -.095 + sin(a) * k * .7], .005, .004], [[cos(a) * k * 1.3, .2 + Q() * .035, -.1 + sin(a) * k * 1.3], .0008, .0008]], [0, 0, 1], 5, 4)); } on(R.head, join(tufts), mat('#0f0d0d', .6)).userData.keepSmall = true; }
    else { const Q = K.rng(8); for (let i = 0; i < (rest.lod ? 40 : 190); i++) { const s = Q() < .5 ? -1 : 1, x1 = .07 + Q() * .2, zz = -.15 + Q() * .16, y = .612 - .32 * max(0, x1 - .16) - .3 * max(0, -zz - .08); tufts.push(blade([[[s * x1, y, zz], .011, .006], [[s * (x1 + .02), y - .012, zz - .02], .009, .005], [[s * (x1 + .034), y - .05 - Q() * .03, zz - .035 - Q() * .02], .001, .001]], [0, 1, .3], 4, 4)); } on(B, join(tufts), mat('#15120f', .95)); }
    if (armed) carry(f, mace(), armed, [[-.3, .0, .13], [-.1, -.4, .9]]); weld(B); return f;
  }

  const MEN = [['m1', '#d9a583', '#4a3323'], ['m0', '#cf9470', '#2b1d15'], ['m5', '#e0b090', '#7a5733'], ['m4', '#b9805c', '#1d1512'], ['m2', '#dca888', '#6d6256']];
  function guard(into, x, z, o = {}) {
    const { film = 2013, look = 0, spear: lance = true, shield: disc = true, ...rest } = o, L = { ...lookOf(o), leather: '#26211f', trews: '#1d1a19', skirt: '#2b2523' }, [face, tone, hair] = MEN[abs(look) % MEN.length], n = rest.lod ? 12 : 24, cloth = film === 2011 ? '#6b4a1b' : '#583c18'; fine = rest.lod ? .3 : 1;
    const f = CH.figure(into, 'civilian', x, z, { build: 'heroic', scale: 1, lod: 0, hands: 'grip', ...rest, outfit: 'under', sleeves: '', hair: 'crew', beard: look % 2 ? 'short' : '', head: face, hatted: true, coat: { len: .52, open: .3, flare: .16 } }), r = f.rig, B = r.trunk;
    f.name = 'einherjar'; paint(f, skin(tone)); each(f, m => { if (m.material.defines?.NYC_HAIR) m.material = dye(m.material, hair); }); under(f, o, L);
    const M = metal(L.plate, L.rough), E = metal(L.edge, L.rough * .8), D = metal(L.dark, .5);
    const low = a => .3 + .05 * step(.1, 1.2, front(a)) * (front(a) < PI / 2 ? 1 : .6); plate(f, M, 0, 2 * PI, low, () => .57, .022, rest.lod ? 18 : 36, 6, .004); hem(f, E, 0, 2 * PI, low, .023, .005, 24);
    for (const [y0, y1] of [[.235, .3], [.175, .24], [.115, .18]]) plate(f, D, 0, 2 * PI, () => y0, () => y1, .034, rest.lod ? 14 : 30, 2); plate(f, D, 0, 2 * PI, () => .06, () => .125, .04, rest.lod ? 14 : 30, 2); hem(f, E, 0, 2 * PI, () => .125, .041, .005, 24); on(B, geo('ball', () => new T.SphereGeometry(1, 14, 10)), E, CH.surface(f, 0, .095, .043), [.036, .036, .012]);
    // the collar, high at the back and sides and open in front; the V of the breastplate's border under it
    on(B, sheet(rest.lod ? 12 : 24, 4, (u, v) => { const a = lerp(.5, 2 * PI - .5, u), h = .03 + .105 * step(.5, 1.5, front(a)), q = CH.surface(f, a, .6, .02 + .03 * v); return [q[0] * 1.05, .585 + h * v, q[2] * 1.05]; }), D); on(B, tube(Array.from({ length: 21 }, (_, i) => { const a = lerp(.5, 2 * PI - .5, i / 20), h = .03 + .105 * step(.5, 1.5, front(a)), q = CH.surface(f, a, .6, .05); return [q[0] * 1.05, .585 + h, q[2] * 1.05]; }), .0045, 36), E);
    for (const s of [-1, 1]) on(B, tube([[.75, .6], [.5, .54], [.24, .46], [0, .39]].map(([a, y]) => CH.surface(f, s * a, y, .03)), .0055, 16), E);
    // a plate on each shoulder, with its rivets, and greaves and bracers
    for (const s of [-1, 1]) { const q = { x0: .1, x1: .29, top: .592, low: .55, lift: .006, drop: .12, deep: .152 }; on(B, pauldron(s, { ...q, n: n / 2 | 0 }), M); on(B, rimOf(s, q, .005), E); for (const v of [.3, .7]) on(B, geo('ball'), E, pauldronAt(s, q, .8, v), [.006, .006, .006]); }
    for (const i of [0, 1]) { laid(f, D, { k: 'cuff', limb: 'arm', i, s0: 1.3, s1: 1.9, off: .011 }, r.arms[i].fore); laid(f, E, { k: 'cuff', limb: 'arm', i, s0: 1.26, s1: 1.32, off: .015 }, r.arms[i].fore); laid(f, D, { k: 'cuff', limb: 'leg', i, s0: 1.12, s1: 1.8, off: .014 }, r.knees[i]); laid(f, E, { k: 'cuff', limb: 'leg', i, s0: 1.06, s1: 1.14, off: .02 }, r.knees[i]); }
    for (const q of r.feet) each(q, m => { m.material = mat('#241d1a', .55); });
    hips(f, L.skirt, n);
    // the ochre cloth: wound over both shoulders and the upper arms, gathered in folds, and hanging behind from there
    const wool = mat(cloth, .92), nu = rest.lod ? 14 : 34; for (const i of [0, 1]) for (const [s0, s1, off] of [[.02, .34, .024], [.26, .5, .03], [.44, .62, .022]]) laid(f, wool, { k: 'cuff', limb: 'arm', i, s0, s1, off }, r.arms[i].upper);
    on(B, sheet(nu, rest.lod ? 8 : 16, (u, v) => { const q = 2 * u - 1, t = max(0, v - .1) / .9, w = lerp(.24, .275, t), fold = .013 * sin(u * 38) * step(0, .3, t); return [q * w, v < .1 ? lerp(.575 - .06 * q * q, .5, v / .1) : lerp(.5, -.6, t), -.2 - .06 * t * t + .05 * sin(min(1, t * 1.6) * PI) * .6 + .1 * q * q * (1 - .35 * t) - fold]; }), wool);
    guardHelm(f, L, n);
    if (lance) { const h = spear(film, !!rest.lod), a = r.arms[0], k = r.body.scale; a.reach(-.33, .2, .2, -1, -.7, -.4); a.wrist.axis = [0, 1, 0]; a.orient(); h.position.copy(a.hand.position); B.add(h); h.scale.set(1 / k.x, 1, 1 / k.z); const foot = B.getWorldPosition(V()).y - f.getWorldPosition(V()).y; h.children.forEach(m => { m.position.y += 1.07 - (foot + a.hand.position.y * f.scale.y) / f.scale.y; }); f.lance = h; }
    if (disc) { const h = shield(film, !!rest.lod), a = r.arms[1]; a.reach(.3, .06, .2, 1, -.6, -.6); a.wrist.axis = [0, .5, .85]; a.orient(); h.position.set(.36, .13, .16); h.rotation.set(-.04, .62, 0); B.add(h); f.disc = h; }
    weld(B); return f;
  }

  // ---------- many guards, far off: two men are made once at the coarsest level, joined, and drawn at every place
  function crowd(S, places, o = {}) {
    const out = new T.Group(); out.name = 'einherjar, many'; const lists = [[], []]; places.forEach((p, i) => lists[i % 2].push(p)); const M4 = new T.Matrix4(), Q = new T.Quaternion(), Y = V(0, 1, 0);
    lists.forEach((list, k) => { if (!list.length) return; const parts = light({ ...o, look: k * 3 }); for (const [m, g] of parts) { const I = new T.InstancedMesh(g, m, list.length); list.forEach((p, i) => I.setMatrixAt(i, M4.compose(V(p.x, p.y || 0, p.z), Q.setFromAxisAngle(Y, p.ry || 0), V(1, 1, 1).multiplyScalar(p.scale || 1)))); I.instanceMatrix.needsUpdate = true; I.castShadow = I.receiveShadow = true; I.computeBoundingSphere?.(); I.frustumCulled = false; I.name = 'einherjar'; out.add(I); } }); S.add(out); return out;
  }
  function light(o) {
    const at = new T.Group(), f = guard({ add: q => at.add(q), up() {}, label() {}, labelObj() {} }, 0, 0, { ...o, lod: 1 }), by = new Map(), v = V(); CH.settle(f, 2); at.updateMatrixWorld(true);
    f.traverseVisible(m => { const P = m.isMesh && m.geometry.attributes.position; if (!P || !P.count) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, N = new T.Matrix3().getNormalMatrix(m.matrixWorld), a = g.attributes, flip = m.matrixWorld.determinant() < 0; if (!by.has(m.material)) by.set(m.material, [[], [], [], []]); const b = by.get(m.material);
      for (let i = 0; i < a.position.count; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i; v.fromBufferAttribute(a.position, j).applyMatrix4(m.matrixWorld); b[0].push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, j).applyMatrix3(N).normalize(); b[1].push(v.x, v.y, v.z); b[2].push(a.uv ? a.uv.getX(j) : 0, a.uv ? a.uv.getY(j) : 0); a.color ? b[3].push(a.color.getX(j), a.color.getY(j), a.color.getZ(j)) : b[3].push(1, 1, 1); } });
    return [...by].map(([m, b]) => { const g = new T.BufferGeometry(); ['position', 'normal', 'uv', 'color'].forEach((k, i) => g.setAttribute(k, new T.Float32BufferAttribute(b[i], i === 2 ? 2 : 3))); return [m, g]; });
  }

  return { heimdall, guard, crowd, light, odin, sif, volstagg, fandral, hogun, axe, rapier, mace, gungnir, sifSword, sifShield, hofund, spear, shield, LOOK };
})();
