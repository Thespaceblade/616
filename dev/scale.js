// 616 | The test scene of core/scale.js: one workbench by a window, seen by a person, by Ant-Man and by an eye below a millimetre.
// No event, not on the map or the timeline: dev/scale.html opens it and says what the address can ask for. The engine builds it from
// its file list (NEED), as it does any event. Everything is at its true size; the subject stands at the origin, on the bench top (y = 0).
(() => {
  'use strict';
  const { T, rng } = K, PI = Math.PI, Q = new URLSearchParams(location.search), FLOOR = -.76, V = (x, y, z) => new T.Vector3(x, y, z);

  // Where to stand. The first is the main view; the arrows on the page go through the three.
  const VIEWS = {
    bench: { name: 'The workbench, as a person sees it', p: [.34, .58, .92], t: [.03, .02, -.05], fov: 42, scale: { size: 1.7, room: 4, aperture: 0, floor: -.2 } },
    small: { name: 'As Ant-Man sees it', p: [.0255, .0115, .0505], t: [-.0015, .0088, -.004], fov: 44, scale: { size: .015, room: 4, aperture: 22, floor: .0035 } },
    drop: { name: 'Smaller than a millimetre, at the foot of a drop of water', p: [.0142, .00062, .0121], t: [.0122, .00052, .0098], fov: 46, scale: { size: .0005, room: 4, aperture: 40, floor: .00012 } },
  };

  const shade = m => { m.castShadow = m.receiveShadow = true; return m; };
  const mesh = (S, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = shade(new T.Mesh(g, m)); o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); return S.add(o); };
  // A box with its edges rounded off by r: nothing made is sharp when seen from a centimetre away.
  function slab(w, h, d, r, n = 3) {
    const s = new T.Shape(), c = Math.min(r * 3, w / 2, d / 2), a = w / 2 - c, b = d / 2 - c; s.absarc(a, b, c, 0, PI / 2); s.absarc(-a, b, c, PI / 2, PI); s.absarc(-a, -b, c, PI, PI * 1.5); s.absarc(a, -b, c, PI * 1.5, PI * 2);
    const g = new T.ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: n, curveSegments: 6 }); g.rotateX(-PI / 2); g.translate(0, r, 0); return g;
  }
  const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);

  // ---------- the room: walls, ceiling, a window to the east for the morning sun
  function room(S) {
    const M = SCALE.surface, wall = M.paint({ color: '#cfcabd', roughness: .8 }), wood = M.wood({ color: '#8d6a48' }), white = M.paint({ color: '#e6e3da', roughness: .45 }), x0 = -2.6, x1 = 1.25, z0 = -1.1, z1 = 2.6, y1 = 1.75, t = .2;
    const box = (m, a, b, c, d, e, f) => mesh(S, new T.BoxGeometry(d - a, e - b, f - c), m, (a + d) / 2, (b + e) / 2, (c + f) / 2);
    box(wood, x0, FLOOR - .1, z0, x1, FLOOR, z1); box(white, x0, y1, z0, x1, y1 + .15, z1); box(wall, x0, FLOOR, z0 - t, x1, y1, z0); box(wall, x0, FLOOR, z1, x1, y1, z1 + t); box(wall, x0 - t, FLOOR, z0, x0, y1, z1);
    const w = [-.55, .95], s = [.12, 1.35];   // the window: along z, and from sill to head
    box(wall, x1, FLOOR, z0, x1 + t, s[0], z1); box(wall, x1, s[1], z0, x1 + t, y1, z1); box(wall, x1, s[0], z0, x1 + t, s[1], w[0]); box(wall, x1, s[0], w[1], x1 + t, s[1], z1);
    for (const z of [w[0], (w[0] + w[1]) / 2 - .02, w[1] - .04]) box(white, x1 + .06, s[0], z, x1 + .11, s[1], z + .04);
    for (const y of [s[0], .72, s[1] - .04]) box(white, x1 + .06, y, w[0], x1 + .11, y + .04, w[1]);
    box(white, x1 - .05, s[0] - .03, w[0] - .05, x1 + .06, s[0], w[1] + .05);
    // shelves on the far wall, and what stands on them
    const R = rng(12), col = ['#7b2f2a', '#2f4d5e', '#c1a35a', '#3f5b3e', '#8a8578', '#26282d', '#b9b2a0'].map(color => M.paper({ color, roughness: .7 }));
    for (const y of [.42, .86]) { box(wood, -1.6, y, z0, .7, y + .025, z0 + .22); let x = -1.55; while (x < .6) { const bw = .018 + R() * .035, bh = .17 + R() * .1; if (R() < .13) { x += .09; continue; } box(col[(R() * 7) | 0], x, y + .025, z0 + .015, x + bw, y + .025 + bh, z0 + .15 + R() * .04); x += bw + .002; } }
  }

  // ---------- the bench and what lies on it
  function bench(S) {
    const M = SCALE.surface, top = M.wood({ color: '#9b7146', roughness: .5 }), steel = M.chrome({ color: '#b9bdc1', roughness: .28 });
    mesh(S, slab(1.7, .04, .75, .003), top, -.1, -.04, -.12);
    for (const [x, z] of [[-.87, -.42], [.67, -.42], [-.87, .18], [.67, .18]]) mesh(S, new T.BoxGeometry(.07, -FLOOR - .04, .07), top, x, (FLOOR - .04) / 2, z);
    // a mug: 82 mm across, 95 mm tall, 3.5 mm thick, with its handle
    const mug = new T.Group(), glaze = M.ceramic({ color: '#e9e4d8' }); mug.position.set(-.12, 0, -.13); S.add(mug);
    mug.add(shade(new T.Mesh(lathe([[0, .0035], [.026, .0035], [.0275, .0008], [.0285, 0], [.031, 0], [.033, .0012], [.0385, .008], [.041, .018], [.041, .09], [.0406, .0935], [.0394, .0948], [.038, .0935], [.0375, .09], [.0375, .018], [.034, .0095], [0, .008]], 128), glaze)));
    mug.add(shade(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(.0395, .076, 0), V(.055, .079, 0), V(.069, .068, 0), V(.071, .05, 0), V(.062, .033, 0), V(.0395, .026, 0)]), 48, .0048, 16), glaze))); mug.rotation.y = -.7;
    { const c = new T.Mesh(new T.CircleGeometry(.0376, 96).rotateX(-PI / 2), M.ceramic({ color: '#1d0f08', roughness: .06 })); c.position.y = .071; c.receiveShadow = true; mug.add(c); }
    // a pencil: 7 mm across the flats, 175 mm long, sharpened
    const pencil = new T.Group(), P = (g, m, x) => { const o = shade(new T.Mesh(g, m)); o.rotation.z = -PI / 2; o.position.x = x; pencil.add(o); return o; };
    pencil.position.set(-.034, .00352, -.0135); pencil.rotation.set(0, .2, 0); S.add(pencil);
    P(new T.CylinderGeometry(.00404, .00404, .14, 6).rotateY(PI / 6), M.paint({ color: '#d99a1c', roughness: .3 }), 0);
    P(new T.CylinderGeometry(.0011, .0039, .018, 48), M.wood({ color: '#d8b283', roughness: .75 }), .079); P(new T.ConeGeometry(.0011, .006, 24), M.paper({ color: '#2c2c30', roughness: .35 }), .0905);
    P(new T.CylinderGeometry(.0039, .0039, .014, 48), M.brass({}), -.077); P(new T.CylinderGeometry(.0036, .0038, .009, 32), M.plastic({ color: '#c9706c', roughness: .85 }), -.088);
    // a coin: a quarter dollar, 24.26 mm by 1.75 mm, with its 119 reeds
    { const n = 119 * 4, s = new T.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, r = .01213 - (i % 4 > 1 ? .00012 : 0); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      const g = new T.ExtrudeGeometry(s, { depth: .00145, bevelThickness: .00015, bevelSize: .00015, bevelOffset: -.00015, bevelSegments: 1 }); g.rotateX(-PI / 2); mesh(S, g, steel, .031, .00016, -.012, 0, .4);
      mesh(S, new T.TorusGeometry(.0113, .00035, 10, 128).rotateX(PI / 2), steel, .031, .0018, -.012); }
    // a steel rule: 300 by 25 by 1 mm, a line for every millimetre
    { const c = K.cv(4096, 344, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#17181a'; const mm = w / 300; for (let i = 5; i <= 295; i++) { const l = i % 10 === 0 ? 7 : i % 5 === 0 ? 5 : 3.4; g.fillRect((i) * mm - .9, h - l * mm, 1.8, l * mm); if (i % 10 === 0) { g.font = `${3.2 * mm}px sans-serif`; g.textAlign = 'center'; g.fillText(i / 10, i * mm, h - 8.4 * mm); } } });
      const m = M.chrome({ color: '#c3c6c8', roughness: .34, map: K.tex(c) }); mesh(S, new T.BoxGeometry(.3, .001, .025), steel, .06, .0005, .052, 0, -.12); const f = mesh(S, new T.PlaneGeometry(.3, .025).rotateX(-PI / 2), m, .06, .00102, .052, 0, -.12); f.castShadow = false; }
    // screws, M4 by 20 with a slotted head
    const head = lathe([[0, .0024], [.0026, .0024], [.0034, .0019], [.0036, .001], [.0036, 0], [.0014, -.0001]].reverse(), 48), rod = (() => { const p = []; for (let i = 0; i <= 28; i++) for (const [o, r] of [[.1, .0019], [.5, .00157]]) p.push([r, -(i + o) * .0007]); p.push([.0008, -.0205], [0, -.021]); return lathe(p.reverse(), 32); })();
    for (const [x, z, ry, up] of [[-.018, .016, .6, 0], [-.031, .004, 2.75, 0], [.0165, .006, 5.6, 0], [-.06, .03, 5.2, 0], [.0545, -.0305, 1.1, 1]]) { const g = new T.Group(); g.add(shade(new T.Mesh(head, steel)), shade(new T.Mesh(rod, steel))); if (up) { g.rotation.x = PI; g.position.set(x, .0024, z); } else { g.rotation.set(0, ry, PI / 2 - .082, 'YXZ'); g.position.set(x, .0036, z); } S.add(g); }
    // a folded cloth
    { const g = new T.PlaneGeometry(.2, .16, 160, 128).rotateX(-PI / 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setY(i, .004 + .0045 * Math.abs(Math.sin(x * 31 + Math.sin(z * 24) * .9)) * (.5 + .5 * Math.sin(z * 19 + x * 11)) + .0014 * Math.sin(x * 90 + z * 70)); } g.computeVertexNormals(); mesh(S, g, M.cloth({ color: '#7d3b34', side: T.DoubleSide }), .22, 0, -.14, 0, .35); }
    // a book, and a slip of paper
    { const cover = M.cloth({ color: '#263f52' }); mesh(S, slab(.155, .003, .22, .0006), cover, -.36, .031, -.1, 0, .3); mesh(S, slab(.155, .003, .22, .0006), cover, -.36, 0, -.1, 0, .3); mesh(S, new T.BoxGeometry(.148, .028, .212), M.paper({ color: '#e6dcc4' }), -.36, .017, -.1, 0, .3); }
    mesh(S, new T.PlaneGeometry(.105, .148).rotateX(-PI / 2), M.paper({ color: '#efe9da', side: T.DoubleSide }), -.02, .0004, .13, 0, .18);
  }

  SC.scale = {
    at: [37.77, -122.43], r: 60, sky: 0, bare: true, away: true, noClear: true,
    async build(S) {
      LOOK.start(S, 'scale', { size: 60 });
      const main = VIEWS[Q.get('view')] || VIEWS.bench;
      SCALE.use(S, main.scale); S.views = VIEWS; S.maxPolar = PI * .62;
      room(S); await SC._h.pause(); bench(S); await SC._h.pause();
      const o = { pose: Q.get('pose') || 'stand', ry: .35 }, f = S.man = window.ANTMAN ? ANTMAN.antman(S, 0, 0, o) : CIVILWAR.antman(S, 0, 0, o);
      S.shrink = SCALE.resize(S, f, { from: 1.79, to: .015, at: [0, 0, 0] }); S.shrink.set(1);
      S.cam = { p: main.p, t: main.t, fov: main.fov }; S.camPlanned = true; S.swing = 0; S.near = .01; S.far = 9000; S.still = .1; S.opening = false;
      S.orbit = { dist: [.25, 3], polar: [.2, PI * .6] };
    },
  };
  SC.scale.points = S => { const main = VIEWS[Q.get('view')] ? Q.get('view') : 'bench'; return Object.entries(VIEWS).map(([k, v]) => k === main ? { id: '', name: v.name } : { id: k, glide: true, secs: 6, maxPolar: PI * .62, ...v }); };
})();
