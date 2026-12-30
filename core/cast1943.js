// 616 | People of Captain America: The First Avenger (2011) in 1943, adapted from figures the site already has (core/characters.js).
//
//   CAST43.steve(into, x, z, o)      the raid on the factory: the `cap-ww2` body with a brown leather jacket, khaki trousers and the
//                                    stage show's shield. o.shield: false leaves it off. o.helmet: false shows his hair
//   CAST43.bucky(into, x, z, o)      a captured sergeant of the 107th: olive shirt, short hair, both of his own arms
//   CAST43.prisoner(into, x, z, o)   an Allied soldier, one of several khakis and olives by o.look (a number)
//   CAST43.guard(into, x, z, o)      a Hydra soldier: the kit's uniform in black, with a helmet, goggles and mask added here
//   CAST43.rifle(blue = true)        a Hydra gun, as an object that points along +z; CAST43.arm(figure, stance) puts one in the hands
// o is passed on to CH.figure (pose, phase, y, ry, lod...). Each returns the figure; its rig is the usual one.
//
// Not as in the film, as far as can be told: Steve's jacket has no buckles and his webbing is that of the finished suit; his shield is
// drawn from the usual descriptions of the show's; Bucky's clothes are judged; the guards' helmet and mask are simple shapes and their
// uniform is the kit's shirt and trousers, not the film's padded leather; the gun is a plain stand-in for several designs.
// To use a better model, change the one function: every scene asks here.
window.CAST43 = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, GEO = {}, MAT = new Map(), geo = (k, f) => GEO[k] || (GEO[k] = K.shared(f()));
  const mat = (c, rough = .8, metal = 0, o) => { const k = c + rough + metal + JSON.stringify(o || 0); if (!MAT.has(k)) MAT.set(k, K.shared(new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...o }))); return MAT.get(k); };
  // another colour on the same cloth
  const dyed = new Map(), dye = (m, c) => { const k = m.uuid + c; if (!dyed.has(k)) { const n = m.clone(); if (m.defines) n.defines = { ...m.defines }; n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; n.color.set(c); dyed.set(k, n); } return dyed.get(k); };
  const hex = m => '#' + m.color.getHexString(), each = (o, f) => o.traverse(m => { if (m.isMesh && m.material?.color) f(m, hex(m.material)); });
  const paint = (o, map) => each(o, (m, c) => { if (map[c]) m.material = dye(m.material, map[c]); });
  const on = (parent, g, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const ball = () => geo('ball', () => new T.SphereGeometry(1, 16, 12)), box = () => geo('box', () => new T.BoxGeometry(1, 1, 1));
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], skin = c => Object.fromEntries(SKINS.map(s => [s, c]));

  // ---------- the stage show's shield: flat top, pointed foot, stars on blue over red and white bars
  function heater() {
    const w = u => .27 * (u < .45 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - .45) / .55) ** 2) * .98) * .96 + .04), g = new T.PlaneGeometry(1, 1, 16, 22), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = .5 - p.getY(i), x = p.getX(i) * 2 * w(u); p.setXYZ(i, x, .36 - u * .74, .07 - x * x * .95); } g.computeVertexNormals(); return g;
  }
  const heaterArt = () => MAT.get('heater') || (MAT.set('heater', K.shared(K.tex(K.cv(256, 352, (c, W, H) => {
    c.fillStyle = '#d9d2c0'; c.fillRect(0, 0, W, H); c.fillStyle = '#8f2027'; for (let i = 0; i < 7; i += 2) c.fillRect(i * W / 7, 0, W / 7, H); c.fillStyle = '#22375f'; c.fillRect(0, 0, W, H * .3); c.fillStyle = '#d9d2c0'; c.fillRect(0, H * .3, W, 5);
    const star = (x, y, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, q = i % 2 ? r * .4 : r; c[i ? 'lineTo' : 'moveTo'](x + q * Math.sin(a), y - q * Math.cos(a)); } c.fill(); }; c.fillStyle = '#e4ddcb'; star(W * .22, H * .16, 24); star(W * .5, H * .16, 31); star(W * .78, H * .16, 24);
    const R = K.rng(5); for (let i = 0; i < 150; i++) { c.fillStyle = `rgba(${R() < .5 ? '30,24,18' : '150,146,138'},${.05 + R() * .3})`; c.save(); c.translate(R() * W, R() * H); c.rotate(R() * 3); c.fillRect(0, 0, 4 + R() * 40, .8 + R() * 1.6); c.restore(); }
  })))), MAT.get('heater'));

  function steve(into, x, z, o = {}) {
    const { shield = true, helmet = true, ...rest } = o, f = CH.figure(into, 'cap-ww2', x, z, { scale: 1, ...rest }), r = f.rig, leather = '#4a2d1c', khaki = '#8a7a56';
    for (const l of r.laid) { const c = hex(l.m.material); if (['upper', 'fore', 'cap'].includes(l.k)) l.m.material = dye(l.m.material, leather); else if (l.k === 'seat' || (l.k === 'thigh' || l.k === 'shin') && c === '#1a3351') l.m.material = dye(l.m.material, khaki); }
    for (const o of r.trunk.children) if (o.isMesh && Math.abs(o.position.x) > .1 && hex(o.material) === '#1a3351') o.material = dye(o.material, leather);   // the shoulders under the sleeves
    for (const a of r.arms) paint(a.fore, { '#1a3351': leather }); for (const k of r.knees) paint(k, { '#1a3351': khaki }); for (const l of r.legs) paint(l, { '#1a3351': khaki });
    // the jacket: open in front over the show's shirt, with a collar and a knitted hem
    const L = dye(r.laid.find(l => l.k === 'upper').m.material, leather); CH.layer(f, L, .1, .585, .021, { open: .42, rows: 9 }); CH.layer(f, mat('#33221a', .95), .07, .125, .024, { open: .3 });
    { const pts = [], n = 18; for (let i = 0; i <= n; i++) { const a = .62 + (2 * PI - 1.24) * i / n; pts.push(new T.Vector3(...CH.surface(f, a, .615 - .03 * Math.cos(a), .02))); } on(r.trunk, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .021, 7), L); }
    for (const s of [-1, 1]) { on(r.trunk, ball(), L, [s * .18, .488, 0], [.068, .098, .1]); on(r.trunk, ball(), L, [s * .125, .553, -.012], [.075, .042, .072], [0, 0, -s * .5]); on(r.trunk, ball(), L, [s * .183, .385, .018], [.052, .115, .118]); }   // the yoke, over the harness
    const hand = r.hands[1], disc = hand.children.find(c => c.isGroup && Math.abs(c.rotation.y - .38) < .01); if (disc) hand.remove(disc);
    if (shield) {
      const g = new T.Group(); g.name = 'Shield'; const front = new T.MeshStandardMaterial({ map: heaterArt(), roughness: .45, metalness: .35, side: T.FrontSide }), back = mat('#6d6a62', .6, .5, { side: T.BackSide });
      on(g, geo('heater', heater), front); on(g, geo('heater', heater), back, [0, 0, -.012]); on(g, geo('heaterRim', () => { const p = heater().attributes.position, L = []; for (let i = 0; i <= 16; i++) L.push(i); const at = (i, j) => new T.Vector3().fromBufferAttribute(p, j * 17 + i), P = [...L.map(i => at(i, 0)), ...Array.from({ length: 21 }, (_, j) => at(16, j + 1)), ...Array.from({ length: 21 }, (_, j) => at(0, 21 - j))]; return new T.TubeGeometry(new T.CatmullRomCurve3(P, true), 90, .009, 5, true); }), mat('#8d8a80', .4, .7)); hand.add(g); g.position.set(.1, .1, .03); g.rotation.set(0, PI / 2 - .25, 0); f.shield = g;
    }
    if (!helmet) each(r.head, (m, c) => { if (['#182c49', '#eee9dc'].includes(c)) m.visible = false; });
    return f;
  }

  function bucky(into, x, z, o = {}) {
    const f = CH.figure(into, 'civilian', x, z, { scale: .98, ...o, build: 'heroic', outfit: 'uniform', hair: 'side', beard: '' });
    paint(f, { ...skin('#dba27e'), '#645e48': '#4c4f3c', '#161922': '#5a5138', '#af8049': '#2c1d16', '#8a5a34': '#2c1d16' });
    each(f, m => { if (m.material.defines?.NYC_HAIR) m.material = dye(m.material, '#2b1c14'); });
    // identity discs on a cord
    const cord = mat('#8b8f92', .35, .8); for (const s of [-1, 1]) on(f.rig.trunk, new T.TubeGeometry(new T.CatmullRomCurve3([[s * .07, .6], [s * .05, .52], [s * .01, .43]].map(([q, y]) => new T.Vector3(...CH.surface(f, Math.asin(Math.max(-1, Math.min(1, q / .16))), y, .012)))), 8, .0025, 4), cord);
    on(f.rig.trunk, box(), cord, CH.surface(f, 0, .415, .016), [.022, .036, .004]); return f;
  }

  // what is left of their uniforms: American, British and French cloth, no insignia
  const CLOTH = [['#8a7d58', '#6b6143'], ['#666a48', '#7c7049'], ['#9c8a60', '#857450'], ['#746c4e', '#5b573e'], ['#a69778', '#756b4b'], ['#7d6a50', '#6c5b48']], TONES = ['#e0ad88', '#7a4c38', '#bf805d', '#e7b990', '#d6956e'], HAIR = ['crew', 'short', 'side', 'messy', 'crop'];
  function prisoner(into, x, z, o = {}) {
    const { look = 0, vest = look % 5 === 3, ...rest } = o, [a, b] = CLOTH[look % CLOTH.length], f = CH.figure(into, 'civilian', x, z, { outfit: 'uniform', hair: HAIR[(look * 7 + 1) % 5], beard: look % 3 === 1 ? 'stubble' : '', lod: 1, ...rest });
    paint(f, { ...skin(TONES[(look * 3) % 5]), '#645e48': a, '#161922': b, '#af8049': '#4a4030' }); if (vest) CH.layer(f, mat('#4b3f2c', .95), .08, .5, .016, { open: .35, rows: 6 }); return f;
  }

  function guard(into, x, z, o = {}) {
    const { armed = true, ...rest } = o, f = CH.figure(into, 'civilian', x, z, { outfit: 'uniform', hair: 'crew', beard: '', lod: 1, build: 'heroic', ...rest }), H = f.rig.head;
    paint(f, { '#645e48': '#17181b', '#161922': '#141518', '#2a211c': '#0d0e10', ...skin('#dba27e') }); for (const h of f.rig.hands) each(h, m => { m.material = mat('#0e0f11', .5); });
    const shell = mat('#1a1c20', .42, .35), dark = mat('#0c0d0f', .55), lens = mat('#24353f', .12, .7);
    on(H, geo('pot', () => new T.LatheGeometry([[0, .15], [.05, .144], [.095, .118], [.123, .07], [.134, .015], [.15, -.022], [.146, -.028], [.128, .0]].reverse().map(p => new T.Vector2(...p)), 20)), shell, [0, .05, -.012], [1, 1.06, 1.18]);
    on(H, box(), dark, [0, .022, .1], [.2, .055, .05]); for (const s of [-1, 1]) { on(H, geo('disc', () => new T.CylinderGeometry(1, 1, 1, 14)), shell, [s * .036, .022, .128], [.031, .02, .031], [PI / 2, 0, 0]); on(H, geo('disc'), lens, [s * .036, .022, .137], [.024, .008, .024], [PI / 2, 0, 0]); }
    on(H, ball(), dark, [0, -.06, .068], [.068, .06, .068]); on(H, geo('disc'), shell, [0, -.066, .134], [.028, .03, .028], [PI / 2, 0, 0]);
    CH.layer(f, dark, .05, .1, .02); for (const s of [-1, 1]) on(f.rig.trunk, new T.TubeGeometry(new T.CatmullRomCurve3([[s * .4, .1], [s * .45, .35], [s * .7, .54]].map(([a, y]) => new T.Vector3(...CH.surface(f, a, y, .014)))), 10, .011, 5), dark);
    if (armed) arm(f, 'ready'); return f;
  }

  // ---------- the gun: a fat barrel, a stock, and the cell that lights it
  function rifle(blue = true) {
    const g = new T.Group(), m = mat('#1c1e21', .4, .65), wood = mat('#2a211b', .6), cell = MAT.get('cell' + blue) || (MAT.set('cell' + blue, K.shared(new T.MeshStandardMaterial({ color: '#0b1a24', emissive: '#5cc8ff', emissiveIntensity: blue ? 3.2 : 0 }))), MAT.get('cell' + blue)), rod = () => geo('rod', () => { const q = new T.CylinderGeometry(1, 1, 1, 10); q.rotateX(PI / 2); return q; });
    on(g, box(), m, [0, 0, .02], [.05, .085, .34]); on(g, rod(), m, [0, .012, .38], [.024, .024, .4]); on(g, rod(), m, [0, .012, .59], [.036, .036, .07]); on(g, rod(), cell, [0, .012, .3], [.03, .03, .09]); on(g, box(), cell, [0, .052, .04], [.026, .022, .16]);
    on(g, box(), wood, [0, -.035, -.25], [.036, .1, .26], [-.12, 0, 0]); on(g, box(), m, [0, -.09, -.03], [.03, .12, .045], [.25, 0, 0]); on(g, box(), m, [0, -.09, .13], [.03, .1, .05]); return g;
  }
  // stance: 'aim', 'ready' (across the body), 'high' (held up in one fist)
  function arm(f, stance = 'ready', { blue = true } = {}) {
    const r = f.rig, g = rifle(blue); r.trunk.add(g); f.gun = g;
    f.hold = () => {
      if (stance === 'aim') { g.position.set(.09, .5, .2); g.rotation.set(0, -.05, 0); r.arms[0].reach(.04, .42, .17, -1, -1, -.4); r.arms[1].reach(.1, .47, .5, 1, -1, -.2); }
      else if (stance === 'high') { g.position.set(-.34, .98, .1); g.rotation.set(-1.2, .3, 0); r.arms[0].reach(-.34, .92, .1, -1, .2, -.4); }
      else { g.position.set(0, .28, .2); g.rotation.set(.35, .95, .1); r.arms[0].reach(-.12, .2, .19, -1, -1, -.3); r.arms[1].reach(.2, .33, .3, 1, -1, -.3); }
    }; f.hold(); return f;
  }
  return { steve, bucky, prisoner, guard, rifle, arm };
})();
