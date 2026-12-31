// 616 | People of Thor (2011), adapted from the figures the site already has (core/characters.js). Load after core/army.js.
//
//   CAST11.thor(into, x, z, o)       Thor on Earth, without his powers: a plain dark long-sleeved top and jeans, long fair hair, a short beard
//   CAST11.thorArmour(into, x, z, o) Thor of Asgard: the suit of The Avengers, with the hammer in his right hand
//   CAST11.loki(into, x, z, o)       Loki on Earth: the dark suit, long coat and scarf of The Avengers (Stuttgart)
//   CAST11.barton(into, x, z, o)     Clint Barton with his bow: the sleeveless suit of The Avengers, its purple taken out
//   CAST11.coulson(into, x, z, o)    Phil Coulson, in a dark suit.  o.radio: true, a radio at his mouth
//   CAST11.agent(into, x, z, o)      one of the men on guard: helmet, vest and rifle.  o.look: a number, for another build and height
//   CAST11.jane(into, x, z, o)       Jane Foster          CAST11.selvig  Erik Selvig          CAST11.darcy  Darcy Lewis
// o is passed on to CH.figure (pose, y, ry, face, lod...); o.wet: 0 to 1, rain on cloth and hair. Each returns the figure; its rig is the usual one.
//   CAST11.grab(figure, i, point, axis, pole)   closes hand i (0 is the right) on a point of the scene, round something that runs along axis
//   CAST11.arm(figure)                          a rifle held across the body, its muzzle down
// To use a better model, change the one function: every scene asks here.
//
// Not as in the film: nobody is an actor's likeness; the faces are recipes of core/people-faces.js. All clothes are the kit's, and their cut and
// colour are judged: Thor's top and jeans, Jane's, Selvig's and Darcy's. Darcy's glasses are simple rings; her knitted hat is left out. Barton, Loki and
// Thor in armour wear what they wear in The Avengers, a year later. The agents carry no badge.
// Not made, because nothing in the site comes near: the Destroyer, Heimdall, Odin, Sif, Volstagg, Hogun, Fandral, the Frost Giants.
window.CAST11 = (() => {
  'use strict';
  const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), SKINS = ['#d6956e', '#704634', '#bf805d', '#e7b990', '#dba27e'], TEE = '#e4e0d8', HAIR = '#af8049', BELT = '#2a211c', still = { up() {}, label() {}, labelObj() {} };
  const paint = (f, map, skin) => f.traverse(o => { const m = o.isMesh && o.material; if (!m || !m.color) return; const c = '#' + m.color.getHexString(), to = map[c] || skin && SKINS.includes(c) && skin; if (to) { o.material = K.lend(K.twin(m)); o.material.color.set(to); } });
  // born: two numbers that settle what CH.figure leaves to chance (the crowd's face, height and complexion), wherever the figure stands.
  function make(into, x, z, kind, born, o) {
    const { wet, y = 0, ry = 0, ...r } = o, f = CH.figure({ ...still, add: q => into.add(q), scene: into.scene || into }, kind, born[0], born[1], { lod: 0, ...r }); f.position.set(x, y, z); f.rotation.y = ry; return f;
  }
  // Rain: cloth and hair darker, and they shine. A cuff is seen into from below, so sleeves are drawn from both sides.
  function soak(f, k = 0) {
    const done = new Map(), once = (m, change) => { if (!done.has(m)) { const w = K.lend(K.twin(m)); change(w); done.set(m, w); } return done.get(m); };
    f.traverse(o => {
      const m = o.isMesh && o.material; if (!m || !m.isMeshStandardMaterial || (m.defines || {}).NYC_SKIN || m.metalness > .5) return; const hair = (m.defines || {}).NYC_HAIR;
      o.material = once(m, w => { w.color.multiplyScalar(1 - .4 * k); w.roughness *= 1 - .25 * k; if (!hair) w.side = T.DoubleSide; }); if (o.userData.kit && !hair) o.userData.kit = once(o.userData.kit, w => { w.side = T.DoubleSide; });
    }); return f;
  }
  function grab(f, i, p, axis, pole = [i ? 1 : -1, -.6, -.5]) {
    const r = f.rig, a = r.arms[i]; f.updateWorldMatrix(true, true); const M = r.trunk.matrixWorld.clone().invert(), q = p.clone().applyMatrix4(M); a.wrist.axis = p.clone().add(axis).applyMatrix4(M).sub(q).normalize().toArray(); a.reach(q.x, q.y, q.z, ...pole); return f;
  }
  function arm(f, at = [-.05, .2, .27], turn = [.5, .75, 0]) {
    const g = ARMY.rifle(); g.position.set(...at); g.rotation.set(turn[0], turn[1], turn[2], 'YXZ'); f.rig.trunk.add(g); f.updateWorldMatrix(true, true); const on = (x, y, z) => g.localToWorld(V(x, y, z)), ax = (x, y, z) => V(x, y, z).transformDirection(g.matrixWorld);
    grab(f, 0, on(0, -.07, -.05), ax(0, 1, .36)); grab(f, 1, on(0, .02, .3), ax(0, 0, 1), [1, -.8, -.2]); return g;
  }
  const civil = (into, x, z, born, o, map, skin) => { const f = make(into, x, z, 'civilian', born, { beard: '', ...o }); paint(f, map, skin); return soak(f, o.wet); };
  const untucked = f => { f.rig.laid.forEach(l => { if (l.k === 'band') l.m.visible = false; }); f.rig.trunk.children.forEach(o => { if (o.isMesh && o.material.metalness > .5 && o.position.y < .12) o.visible = false; }); return f; };   // the top hangs over the belt

  const thor = (into, x, z, o = {}) => untucked(civil(into, x, z, [3, 4], { head: 'thor', build: 'heroic', outfit: 'casual', hair: 'mane', beard: 'short', scale: 1.043, ...o }, { [TEE]: '#30343b', [CH.colors.denim]: '#33425a', [HAIR]: '#b98d50' }, '#c99270'));
  const thorArmour = (into, x, z, o = {}) => soak(make(into, x, z, 'thor', [4, 7], o), o.wet);
  const loki = (into, x, z, o = {}) => soak(make(into, x, z, 'loki-suit', [4, 4], o), o.wet);
  function barton(into, x, z, o = {}) {
    const f = make(into, x, z, 'hawkeye', [5, 2], { phase: 1.56, ...o }); paint(f, { '#3a141c': '#1c1d21' });
    f.traverse(q => { if (q.isMesh && q.material.emissive && q.material.emissive.getHex()) { q.material = K.mat({ color: '#3b3f44', roughness: .35, metalness: .8 }); q.scale.multiply(V(.3, .3, .5)); } });   // a plain steel arrowhead, small and not lit
    return soak(f, o.wet);
  }
  function coulson(into, x, z, { radio = false, ...o } = {}) {
    const f = civil(into, x, z, [2, 9], { head: 'coulson', build: 'average', outfit: 'tailored', hair: 'crew', scale: .957, face: 'calm', ...o }, { '#323541': '#24272f', '#161922': '#1c1f26', '#513227': '#3a2a20' }, '#dcaa86'), r = f.rig;
    if (radio) {
      r.arms[1].wrist.axis = [.3, .95, .1]; r.arms[1].reach(.1, .5, .27, 1, -1, -.2); const g = new T.Group(), m = K.mat({ color: '#16181a', roughness: .5 }); g.name = 'radio';
      for (const [w, h, d, y] of [[.055, .13, .034, .01], [.01, .07, .01, .105]]) { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.y = y; q.userData.keepSmall = true; q.castShadow = true; g.add(q); } g.position.copy(r.arms[1].hand.position); g.rotation.z = -.3; r.trunk.add(g);
    } return f;
  }
  function agent(into, x, z, { look = 0, gun = true, ...o } = {}) { const f = soak(make(into, x, z, 'civilian', [11 + look * 7, 5 + look * 3], { outfit: 'tactical', ...o }), o.wet); if (gun) arm(f); return f; }
  const jane = (into, x, z, o = {}) => untucked(civil(into, x, z, [6, 3], { head: 'jane', build: 'female', outfit: 'casual', hair: 'long', scale: .935, ...o }, { [TEE]: '#6d5a50', [CH.colors.denim]: '#39465c', [HAIR]: '#4a3022' }, '#e2b08e'));
  const selvig = (into, x, z, o = {}) => untucked(civil(into, x, z, [8, 5], { head: 'selvig', build: 'stocky', outfit: 'casual', hair: 'short', scale: 1.03, ...o }, { [TEE]: '#5b6552', [CH.colors.denim]: '#5a5347', [HAIR]: '#8d8272' }, '#dca684'));
  function darcy(into, x, z, o = {}) {
    const f = untucked(civil(into, x, z, [9, 2], { head: 'darcy', build: 'female', outfit: 'casual', hair: 'wavy', scale: .935, ...o }, { [TEE]: '#54333c', [CH.colors.denim]: '#2f3546', [HAIR]: '#2b1b16' }, '#ecc3a6')), H = f.rig.skull, m = K.mat({ color: '#17181b', roughness: .35 });
    for (const s of [-1, 1]) { const g = new T.Mesh(new T.TorusGeometry(.0215, .0022, 6, 22), m); g.scale.y = .8; g.position.set(s * .034, -.004, H.front(0, -.004) + .006); g.userData.keepSmall = true; f.rig.head.add(g); const b = new T.Mesh(new T.BoxGeometry(.003, .004, .1), m); b.position.set(s * .064, 0, H.front(0, 0) - .044); b.userData.keepSmall = true; f.rig.head.add(b); }
    const n = new T.Mesh(new T.BoxGeometry(.026, .003, .004), m); n.position.set(0, 0, H.front(0, 0) + .008); n.userData.keepSmall = true; f.rig.head.add(n); return f;
  }
  return { thor, thorArmour, loki, barton, coulson, agent, jane, selvig, darcy, grab, arm, soak, paint };
})();
