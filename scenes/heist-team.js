// 616 | Avengers: Endgame, the time heist: the four who arrive in the New York of 2012, as they stand once the white
// time suits are folded away ("Suits off"): Rogers, Stark, Lang and Banner. scenes/scenes.js (heistStill) places them.
//
//   HEIST.slots              who stands where. One entry a person: { x, z, y?, ry?, scale?, look?, tall?, figure }
//                            x east and z toward Stark Tower, in metres from it; y above the roadway; ry a turn to the left from facing
//                            the tower; look: [up, left], how the head is held; tall: what is different on an upright screen
//   HEIST.place(S, slots, to, o)   puts them in the scene; to(x, z) gives [x, z] of the scene and o.ry the way to the tower.
//                            Returns [{ name, fig, look }]. A bad entry is logged and left out; the others still come
//   HEIST.look(team)         turns the heads; after the last update, as some poses move them
//
// figure is a function of the scene that returns a THREE.Object3D: metres, +y up, facing +z, the origin on the ground between the feet.
// To put a better model in someone's place, change `figure` in their line of `slots`; nothing else knows how they are made. null leaves the
// place empty. The head turns if the object has rig.head, as every figure of CH.figure and CIVILWAR does.
//
// What each wears is taken from the arrival in the film. What the models are, and what is still not as in the film:
//   stark    A navy S.H.I.E.L.D. pullover over a black shirt; he is not in armour here (the Mark 85 forms later, at the tower). Model: the
//            kit's civilian, as scenes/ultron.js has him out of armour. The face is one of the kit's plain ones; no grey at the temples
//   lang     The Ant-Man suit, bareheaded. Model: CIVILWAR.antman, the suit of Civil War (2016), in the darker red and with more black.
//            The suit he had in 2018 and 2023 has other panels and seams and a helmet that folds into its collar, which is a plain stand-in here
//   rogers   The suit of 2012, bareheaded, the shield on his left arm. Model: CIVILWAR.cap without the cowl, a suit fitted to no one film;
//            the straps on its back are not the film's
//   banner   Himself as the Hulk, with his shirt off to pass for the one of 2012. Model: the kit's 'hulk', which has the face and the green of
//            2012: in 2023 he is paler, calmer in the face and going grey
window.HEIST = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, { cv, tex } = K;
  const SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], skinTo = c => Object.fromEntries(SKINS.map(s => [s, c]));
  const MAT = new Map(), mat = (c, rough = .7, metal = 0, o) => { const k = c + rough + metal; if (!MAT.has(k)) MAT.set(k, K.shared(new T.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, ...o }))); return MAT.get(k); };
  function on(parent, g, m, p, s = [1, 1, 1], r = [0, 0, 0]) { const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
  const GEO = {}, geo = (k, f) => GEO[k] || (GEO[k] = K.shared(f())), box = () => geo('box', () => new T.BoxGeometry(1, 1, 1)), ball = () => geo('ball', () => new T.SphereGeometry(1, 14, 10));

  // A bare head from the kit's own people in place of a helmet with nobody in it. born: the kit draws a civilian's face from the spot
  // he is made at, so the spot chooses the face.
  const nowhere = { add() {}, up() {}, label() {} };
  function bareHead(f, born, o, colours) {
    const d = CH.figure(nowhere, 'civilian', born[0], born[1], { outfit: 'tailored', beard: '', lod: 0, ...o }), H = f.rig.head;
    STK.dress(d.rig.head, colours);
    for (const c of [...H.children]) H.remove(c);
    f.rig.levels = f.rig.levels.filter(l => l.m.parent).concat(d.rig.levels.filter(l => l.m.parent === d.rig.head));   // drawn as finely as the rest of him
    for (const c of [...d.rig.head.children]) H.add(c);
    return f;
  }

  // The eagle in its ring on the sleeve, grey on navy.
  const eagle = () => geo('eagle', () => K.shared(new T.MeshStandardMaterial({ roughness: .8, map: tex(cv(128, 128, g => {
    g.fillStyle = '#1b2434'; g.fillRect(0, 0, 128, 128); g.translate(64, 64); g.strokeStyle = g.fillStyle = '#8e98a6';
    g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -18); g.lineTo(s * 15, -30); g.lineTo(s * 45, -24); g.lineTo(s * 49, 6); g.lineTo(s * 36, 0); g.lineTo(s * 35, 16); g.lineTo(s * 24, 9); g.lineTo(s * 22, 25); g.lineTo(s * 11, 17); g.lineTo(0, 46); g.fill(); }
    g.beginPath(); g.moveTo(-9, -22); g.lineTo(-4, -42); g.lineTo(9, -38); g.lineTo(9, -22); g.fill();
  })) })));

  // Tony Stark: a navy pullover with a short zip and the eagle on both sleeves, a black shirt, dark trousers, the beard.
  function stark(S) {
    const navy = '#222a38', f = CH.figure(S, 'civilian', 7, 6, { pose: 'stand', outfit: 'jacket', build: 'average', hair: 'side', beard: 'goatee', scale: .955, lod: 0 }), T0 = f.rig.trunk;
    STK.dress(f, { ...skinTo('#d9a07c'), '#39353c': navy, '#161922': '#1a1c22', '#513227': '#54402f' });
    CH.layer(f, mat('#101114', .85), .585, .63, .005);
    CH.layer(f, mat(navy, .85, 0, { side: T.DoubleSide }), .59, .634, .017, { open: .5, flare: .006 });
    for (let i = 0; i < 7; i++) on(T0, box(), mat('#9aa1ab', .35, .8), CH.surface(f, 0, .47 + i * .02, .009), [.009, .014, .006]);
    on(T0, box(), mat('#9aa1ab', .35, .8), CH.surface(f, 0, .455, .014), [.012, .03, .006]);
    for (const i of [0, 1]) { const s = i ? 1 : -1, A = f.rig.arms[i], a = new T.Vector3(...A.bindA), e = new T.Vector3(...A.bindE), p = a.clone().lerp(e, .36);
      const b = on(A.upper, geo('patch', () => new T.CircleGeometry(.047, 20)), eagle(), [p.x + s * .07, p.y, p.z], [1, 1, 1], [0, s * PI / 2, 0]); b.rotateX(-.12); b.userData.print = true; b.userData.keepSmall = true; }
    return f;
  }
  // Scott Lang: the Ant-Man suit with the helmet folded away. (Built, then taken apart and dyed, all before it is posed.)
  function lang(S) {
    const f = CIVILWAR.antman(S, 0, 0, { pose: 'stand' }), T0 = f.rig.trunk, steel = mat('#8f979e', .34, .75), dark = mat('#1a1b1f', .55);
    bareHead(f, [4, 2], { hair: 'messy' }, { ...skinTo('#dba27e'), '#513227': '#2a1c15' });
    // Towards the later suit: no straps over the chest, red shoulders that run into black sleeves, legs black but for the outside
    // of the thighs, the pack on the back dark.
    const { panels, pack } = f.rig.parts, sees = o => { o.material = o.material.clone(); o.material.side = T.DoubleSide; }, under = (m, list) => { for (let p = m.parent; p && p !== f; p = p.parent) if (list.includes(p)) return true; return false; };
    panels.forEach(sees); CIVILWAR.dye(pack, { '#aab0b6': '#4a4f56' });   // (the panels on his right face inwards)
    const legs = f.rig.legs.concat(f.rig.knees), fore = f.rig.arms.map(a => a.fore), red = [];
    f.traverse(m => {
      if (!m.isMesh || !m.material.color) return; const c = '#' + m.material.color.getHexString(), g = m.geometry;
      if (c === '#a3161f' && !panels.includes(m)) red.push(m);
      if (c === '#1a1b1f' && m.parent === T0 && g.type === 'BufferGeometry') { g.computeBoundingBox(); const y = (g.boundingBox.min.y + g.boundingBox.max.y) / 2; if (y > .2 && y < .5) m.visible = false; }
    });
    for (const m of red) {
      if (m.geometry.type === 'SphereGeometry') { m.scale.x *= .98; m.scale.y *= 1.75; m.scale.z *= .98; m.position.y -= .05; continue; }
      if (under(m, fore)) { m.scale.x *= 1.1; m.scale.z *= 1.1; continue; }
      const { radiusTop: a, radiusBottom: b, height: h } = m.geometry.parameters;
      if (!under(m, legs) || h < .15) { m.visible = false; continue; }
      const d = new T.Vector3(Math.sign(m.position.x), 0, -.35).applyQuaternion(m.quaternion.clone().invert());
      m.geometry = new T.CylinderGeometry(a * 1.1, b * 1.1, h, 8, 1, true, Math.atan2(d.x, d.z) - .75, 1.5);
    }
    CIVILWAR.dye(f, { '#a3161f': '#6c1420' });
    // the collar the helmet folds into, with a hinge either side of the neck
    CH.layer(f, dark, .59, .648, .014); CH.layer(f, steel, .588, .604, .024);
    for (const s of [-1, 1]) { on(T0, ball(), dark, [s * .088, .655, -.05], [.022, .042, .036], [-.35, 0, s * -.2]); on(T0, box(), steel, [s * .102, .655, -.052], [.012, .05, .034], [-.35, 0, s * -.2]); }
    on(T0, box(), steel, CH.surface(f, 0, .5, .022), [.02, .05, .012]);
    return f;
  }
  // Steve Rogers: the suit of 2012, bareheaded, the shield on his left arm.
  function rogers(S) {
    const f = CIVILWAR.cap(S, 0, 0, { pose: 'stand', hair: 'side' }); f.rig.parts.cowl.forEach(o => o.visible = false);
    return CIVILWAR.dye(f, { '#211e22': '#7d6039' }) || f;
  }
  // Bruce Banner, who is the Hulk by now, with his shirt off to pass for the one of 2012: in dark grey trousers.
  function banner(S) { const f = CH.figure(S, 'hulk', 0, 0, { pose: 'stand' }); CIVILWAR.dye(f, { '#392745': '#34333a' }); return f; }

  // Stark has turned to the others; all have their heads up. None nearer than z -348.5: seen from the knee-high camera of the still, a step nearer is cut off at the feet by its near plane.
  const slots = {
    stark: { x: 1.9, z: -348.4, ry: -1, look: [.32, -.35], tall: { x: 3.95, z: -345.6 }, figure: stark },
    rogers: { x: 3.5, z: -348.3, ry: -.05, look: [.5, 0], tall: { x: 3.35 }, figure: rogers },
    lang: { x: 5, z: -348.2, ry: .45, look: [.4, .5], tall: { x: 4.85 }, figure: lang },
    banner: { x: 6.9, z: -346.6, ry: -.3, look: [.42, 0], tall: { x: 6.2, z: -345.4 }, figure: banner },
  };
  function place(S, list, to, o = {}) {
    const out = [], num = v => typeof v === 'number' && isFinite(v);
    for (const [name, e0] of Object.entries(list)) {
      if (!e0 || e0.figure === null) continue;   // an empty slot
      try {
        const e = o.tall && e0.tall ? { ...e0, ...e0.tall } : e0;
        if (!num(e.x) || !num(e.z) || typeof e.figure !== 'function') throw new Error('needs x, z and figure');
        const f = e.figure(S); if (!f || !f.isObject3D) throw new Error('figure gave no Object3D');
        const q = to(e.x, e.z); f.position.set(q[0], (o.y || 0) + (e.y || 0), q[1]); f.rotation.y = (o.ry || 0) + (e.ry || 0); if (e.scale) f.scale.multiplyScalar(e.scale);
        if (!f.parent) S.add(f);
        out.push({ name, fig: f, look: e.look || [0, 0] });
      } catch (err) { console.error(`heist team: ${name} left out:`, err.message); }
    }
    return out;
  }
  const look = team => { for (const { fig, look: [up, left] } of team) if (fig.rig && fig.rig.head) fig.rig.head.rotation.set(-up, left, 0); };
  return { slots, place, look };
})();
