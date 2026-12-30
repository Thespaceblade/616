// 616 | People in the clothes of their year, made from the site's own civilian (core/characters.js) with hats, coats and cuts it lacks.
//
//   WEAR.steve(into, x, z, o)     Steve Rogers in what he was given to wear: a white T-shirt with short sleeves, high khaki trousers and a
//                                 belt. o.shoes: false leaves him barefoot (1943); brown shoes otherwise (2011). o.badge: the S.S.R.'s mark on the shirt
//   WEAR.fury(into, x, z, o)      Nick Fury: a long black leather coat over a black roll-neck, shaved head, beard and patch
//   WEAR.agent(into, x, z, o)     a S.H.I.E.L.D. agent in a dark suit; o.aim: true has a pistol in both hands
//   WEAR.y43(into, x, z, o)       somebody on a street in 1943, o.look one of WEAR.LOOKS43: 'coat', 'suit', 'braces', 'worker', 'dress', 'frock', 'soldier', 'sailor'
//   WEAR.y11(into, x, z, o)       somebody on a street in 2011, by o.look (a number)
//   WEAR.hat(figure, kind, colour, band)   'fedora', 'flat', 'cloche', 'garrison', 'dixie'
// o is passed on to CH.figure (pose, ry, y, lod...). Each returns the figure; its rig is the usual one. No face is a likeness.
//
// Judged: every colour, the T-shirt's mark, Fury's coat (no buckles, no belt), and everybody without a name.
window.WEAR = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, GEO = {}, MAT = {}, geo = (k, f) => GEO[k] || (GEO[k] = K.shared(f()));
  const mat = (c, r = .85, m = 0, o) => { const k = [c, r, m, JSON.stringify(o || 0)].join(); return MAT[k] || (MAT[k] = K.lend(K.mat({ color: c, roughness: r, metalness: m, ...o }))); };
  const hex = m => '#' + m.color.getHexString(), each = (o, f) => o.traverse(m => { if (m.isMesh && m.material && m.material.color) f(m, hex(m.material)); });
  // another colour on the same cloth, skin or hair (a copy keeps the finish: see refit() in characters.js)
  const dyed = new Map(), dye = (m, c) => { const k = m.uuid + c; if (!dyed.has(k)) { const n = K.lend(K.twin(m)); n.color.set(c); dyed.set(k, n); } return dyed.get(k); };
  const paint = (o, map) => each(o, (m, c) => { if (map[c]) m.material = dye(m.material, map[c]); });
  const on = (parent, g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], skin = c => Object.fromEntries(SKINS.map(s => [s, c]));
  const TONES = ['#e0ad88', '#7a4c38', '#bf805d', '#e7b990', '#d6956e', '#8d5a41'];
  const hair = (f, c) => each(f, m => { if (m.material.defines && m.material.defines.NYC_HAIR) m.material = dye(m.material, c); });
  const legs = (f, c) => { for (const l of f.rig.laid) if (['seat', 'thigh', 'shin'].includes(l.k)) l.m.material = dye(l.m.material, c); };
  const line = (f, pts, r, m, off = .012) => on(f.rig.trunk, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([a, y]) => new T.Vector3(...CH.surface(f, a, y, off)))), 14, r, 5), m);

  // ---------- hats: turned on a lathe, longer than wide, the crown pinched where a hand holds it
  const turned = (k, rows, bend) => geo(k, () => { const g = new T.LatheGeometry(rows.map(p => new T.Vector2(...p)), 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = [p.getX(i) * .93, p.getY(i), p.getZ(i) * 1.13]; if (bend) bend(v); p.setXYZ(i, ...v); } g.computeVertexNormals(); return g; });
  const HATS = {
    fedora: () => [turned('fed', [[0, .118], [.045, .122], [.082, .118], [.1, .102], [.111, .05], [.117, .006], [.122, 0], [.168, .004], [.186, .012], [.187, .008], [.168, -.001], [.118, -.006]].reverse(), v => { const [x, y, z] = v, t = Math.max(0, (y - .05) / .07); v[1] -= .034 * t * Math.exp(-((x / .03) ** 2)) + .012 * t * Math.max(0, z / .1); v[0] *= 1 - .22 * t * Math.max(0, Math.min(1, z / .09)); if (y < .02) v[1] += (Math.abs(x) > .12 ? (Math.abs(x) - .12) * .32 : 0) - Math.max(0, z - .13) * .3; }), turned('fedb', [[.1125, .046], [.119, .034], [.1235, .006]].reverse()), [0, .078, 0], [-.06, 0, 0]],
    flat: () => [turned('flat', [[0, .062], [.07, .058], [.125, .036], [.143, .012], [.138, -.002], [.12, -.008]].reverse(), v => { v[1] -= Math.max(0, v[2]) * .3; if (v[2] < 0) v[1] -= .012; }), geo('peak', () => { const g = new T.CircleGeometry(.115, 16, PI, PI); g.rotateX(PI / 2); g.scale(1, 1, .72); return g; }), [0, .108, .012], [-.16, 0, 0]],
    cloche: () => [turned('clo', [[0, .1], [.06, .094], [.108, .066], [.125, .02], [.132, 0], [.17, .004], [.171, 0], [.13, -.008]].reverse(), v => { v[1] += v[0] * .16; }), turned('clob', [[.119, .042], [.127, .024], [.134, .004]].reverse(), v => { v[1] += v[0] * .16; }), [0, .098, -.012], [-.2, 0, .06]],
    garrison: () => [geo('gar', () => { const g = new T.SphereGeometry(1, 20, 10, 0, PI * 2, 0, PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * .124 * (1 - .75 * y), y * .1, z * .152); } g.computeVertexNormals(); return g; }), null, [.012, .088, .006], [.02, 0, -.16]],
    dixie: () => [turned('dix', [[0, .075], [.06, .072], [.092, .05], [.104, .012], [.126, .052], [.131, .05], [.122, .0], [.112, -.006]].reverse()), null, [0, .11, -.004], [.06, 0, .1]],
  };
  const FIT = { fedora: [.113, .138, .066, 1.12], flat: [.108, .126, .074, 1.75], cloche: [.121, .147, .058, 1.12], garrison: [.1, .132, .07, 1.3], dixie: [.103, .125, .076, 1.25] };
  function hat(f, kind, c = '#4a4038', band = '#231d1a') {
    // It is let out to the head it goes on, with room for the hair: in = half the width and length of its opening, at = how high it sits, up = how much taller it is made.
    const [g, b, p, r] = HATS[kind](), G = new T.Group(), [iw, il, at, up] = FIT[kind], H = f.rig.skull; let wide = iw - .012, front = il - .012, back = -front; if (H) wide = front = back = 0;   // a hat by itself has nobody under it
    if (H) for (let a = 0; a < 6.28; a += .1) { const q = H(a, at); wide = Math.max(wide, q[0]); front = Math.max(front, q[2]); back = Math.min(back, q[2]); }
    const sx = (wide + .012) / iw, sz = ((front - back) / 2 + .012) / il; G.name = 'hat'; G.position.set(p[0], at, (front + back) / 2 + p[2]); G.rotation.set(...r); G.scale.set(sx, up, sz); f.rig.head.add(G);
    on(G, g, mat(c, .92, 0, { side: T.DoubleSide })); if (b) { if (kind === 'flat') on(G, b, mat(c, .92, 0, { side: T.DoubleSide }), [0, -.012, .098], [1, 1, 1], [.28, 0, 0]); else on(G, b, mat(band, .7, 0, { side: T.DoubleSide })); }
    G.children.forEach(m => { m.userData.keepSmall = true; }); return f;
  }

  // ---------- the S.S.R.'s mark: a spread eagle in a ring, printed small on the chest
  const mark = () => MAT.mark || (MAT.mark = K.lend(K.mat({ roughness: .9, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, map: K.tex(K.cv(256, 256, g => {
    g.strokeStyle = g.fillStyle = '#4b5158'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 78, 0, 7); g.stroke();
    g.font = '700 26px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; 'STRATEGIC SCIENTIFIC RESERVE'.split('').forEach((c, i, a) => { g.save(); g.translate(128, 128); g.rotate(-2.75 + 5.5 * i / (a.length - 1)); g.fillText(c, 0, -95); g.restore(); });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(128 + s * 8, 104 + i * 6); g.quadraticCurveTo(128 + s * 44, 78 + i * 12, 128 + s * (66 - i * 7), 96 + i * 13); g.quadraticCurveTo(128 + s * 38, 96 + i * 10, 128 + s * 8, 116 + i * 6); g.fill(); }
    g.beginPath(); g.ellipse(128, 130, 12, 34, 0, 0, 7); g.fill(); g.beginPath(); g.arc(128, 92, 10, 0, 7); g.fill(); g.beginPath(); g.moveTo(118, 158); g.lineTo(138, 158); g.lineTo(148, 186); g.lineTo(108, 186); g.fill();
  })) })));

  function steve(into, x, z, o = {}) {
    const { shoes = true, badge = true, ...rest } = o, f = CH.figure(into, 'civilian', x, z, { build: 'heroic', scale: 1.02, lod: 0, ...rest, outfit: 'casual', sleeves: 'short', hair: 'side', beard: '', head: 'cap' }), r = f.rig;
    f.name = 'steve'; paint(f, { ...skin('#dfab88'), '#3d5577': '#a38e63', '#2a211c': '#4a2e1b' }); hair(f, '#a47a45');
    paint(f, { '#af8049': '#a47a45', '#161922': '#a38e63' }); legs(f, '#a38e63');
    r.feet.forEach(q => each(q, (m, c) => { if (c === '#15171c' || !shoes) m.material = shoes ? mat('#4a2c1a', .45) : dye(m.material, '#dfab88'); }));
    if (badge) { const n = 9, g = new T.PlaneGeometry(1, 1, n, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * .15, v = CH.surface(f, Math.asin(Math.max(-1, Math.min(1, u / .19))), .43 + p.getY(i) * .15, .0135); p.setXYZ(i, ...v); } g.computeVertexNormals(); const m = on(r.trunk, g, mark()); m.castShadow = false; m.userData.keepSmall = true; m.name = 'badge'; }
    return f;
  }

  function fury(into, x, z, o = {}) {
    const f = CH.figure(into, 'civilian', x, z, { build: 'heroic', scale: 1.02, lod: 0, ...o, outfit: 'longcoat', hair: 'bald', beard: 'goatee', head: 'fury' }), tone = '#5d3a2a';
    f.name = 'fury'; paint(f, skin(tone)); hair(f, '#1a1412');
    FURY.patch(f);
    return f;
  }

  function agent(into, x, z, o = {}) {
    const { aim, look = 0, ...rest } = o, f = CH.figure(into, 'civilian', x, z, { scale: 1, ...(aim ? { hands: 'grip' } : {}), ...rest, outfit: 'tailored', hair: ['side', 'crew', 'short', 'bald'][look % 4], beard: '' }), r = f.rig;
    paint(f, { ...skin(TONES[(look * 5 + 3) % 6]), '#323541': ['#1b1d22', '#23262d', '#1d2027'][look % 3], '#161922': ['#17191e', '#1f2229', '#191c22'][look % 3] }); hair(f, ['#2b1c14', '#17120f', '#4a3626', '#17120f'][look % 4]);
    if (aim) {
      r.arms[1].reach(.05, .52, .54, 1, -1, -.2); r.arms[0].reach(-.0, .5, .5, -1, -1, -.2);
      const g = new T.Group(), m = mat('#141518', .4, .6); g.name = 'pistol'; on(g, geo('box', () => new T.BoxGeometry(1, 1, 1)), m, [0, .035, .045], [.026, .032, .18]); on(g, geo('box'), m, [0, -.02, -.02], [.026, .1, .042], [.2, 0, 0]); g.position.set(.028, .53, .6); r.trunk.add(g); each(g, q => { q.userData.keepSmall = true; });
    }
    return f;
  }

  // ---------- 1943: hats on nearly every head, coats to the calf, dresses to the knee
  const LOOKS43 = ['coat', 'suit', 'braces', 'worker', 'dress', 'frock', 'soldier', 'sailor'], WOOL = ['#4b4640', '#5a4a38', '#3b4048', '#6a6152', '#2f3338', '#574d44'], FELT = ['#4a4038', '#6b5a45', '#33363b', '#7a6f5e', '#2b2622'], PRINT = ['#7b3b3a', '#3f5b6b', '#5d6b46', '#8a6a3f', '#6a4a63', '#456059'];
  function y43(into, x, z, o = {}) {
    const { look = 'suit', n = 0, bare = false, ...rest } = o, P = a => a[(n * 7 + 3) % a.length], her = look === 'dress' || look === 'frock';
    const f = CH.figure(into, 'civilian', x, z, { ...rest, beard: '', hatted: !bare, ...(her ? { outfit: 'mj', build: 'female', hair: 'wavy', skirt: { len: .5, color: P(PRINT), flare: .22 } } : look === 'coat' ? { outfit: 'tailored', hair: 'side', coat: { len: .56, open: .08, flare: .16 } } : look === 'suit' ? { outfit: 'tailored', hair: 'side' } : { outfit: 'uniform', hair: look === 'braces' ? 'side' : 'crew' }) });
    paint(f, skin(TONES[(n * 5) % 6])); hair(f, ['#2b1c14', '#5a3d25', '#17120f', '#3d2a1c', '#80603c'][(n * 3) % 5]);
    if (her) { paint(f, { '#282b39': P(PRINT) }); if (look === 'frock') CH.layer(f, mat('#ddd5c4', .9), .52, .622, .012, { open: .28 }); if (!bare) hat(f, 'cloche', P(['#3a3436', '#5b4a3a', '#2f3b46', '#6d3834']), '#d8cdb8'); return f; }
    if (look === 'coat' || look === 'suit') { const c = P(WOOL); paint(f, { '#323541': c, '#161922': look === 'coat' ? '#2c2b2d' : c }); legs(f, look === 'coat' ? '#2c2b2d' : c); if (!bare) hat(f, 'fedora', P(FELT)); return f; }
    const [a, b] = { braces: ['#d8d2c2', '#4a4238'], worker: ['#4d5f74', '#3d4a5a'], soldier: ['#7a6d4a', '#6d6244'], sailor: ['#1e2738', '#1e2738'] }[look];
    paint(f, { '#645e48': a, '#161922': b }); legs(f, b);
    if (look === 'braces') for (const s of [-1, 1]) { const m = mat('#5a2f24', .7); line(f, [[s * .42, .09], [s * .4, .3], [s * .42, .5], [s * .75, .59]], .011, m); line(f, [[PI - s * .3, .09], [PI - s * .35, .35], [PI - s * .6, .56], [PI - s * 1.1, .6]], .011, m); }
    if (!bare) hat(f, { braces: 'flat', worker: 'flat', soldier: 'garrison', sailor: 'dixie' }[look], { braces: '#5b5142', worker: '#3f3a34', soldier: '#7a6d4a', sailor: '#ebe7dc' }[look]);
    return f;
  }

  // ---------- 2011
  const TOPS = ['#2b3442', '#8a3a34', '#c8c1b3', '#48684a', '#5a5f68', '#7c86a0', '#b8763c', '#33507c', '#9aa0a8', '#d9cfb8', '#6d4a3a', '#a84e62'], DENIMS = ['#2f4058', '#23262c', '#54627a', '#6b5b45', '#1d1f24'];
  function y11(into, x, z, o = {}) {
    const { look = 0, ...rest } = o, her = look % 5 === 1 || look % 5 === 3, kind = ['casual', 'mj', 'student', 'mj', 'tailored'][look % 5], short = kind === 'casual';
    const f = CH.figure(into, 'civilian', x, z, { ...rest, outfit: kind, ...(short ? { sleeves: 'short' } : {}), build: her ? 'female' : ['average', 'slim', 'heavy'][look % 3], hair: her ? ['long', 'wavy', 'ponytail', 'bun'][look % 4] : ['short', 'crew', 'messy', 'side', 'curly'][(look * 3) % 5], beard: !her && look % 4 === 2 ? 'stubble' : '' });
    const top = TOPS[(look * 5) % TOPS.length], leg = DENIMS[(look * 3) % DENIMS.length];
    paint(f, { ...skin(TONES[(look * 5 + 2) % 6]), '#e4e0d8': top, '#282b39': top, '#747b89': top, ...(kind === 'tailored' ? { '#323541': WOOL[look % 6] } : {}), '#3d5577': leg, '#161922': leg }); legs(f, leg);
    hair(f, ['#2b1c14', '#17120f', '#6a4a2c', '#3d2a1c', '#9a7448'][(look * 7) % 5]); return f;
  }
  return { steve, fury, agent, y43, y11, hat, LOOKS43, legs, paint, on, mat, TONES };
})();
