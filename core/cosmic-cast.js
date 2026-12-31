// 616 | Who and what stands where in the cosmic films: one list of ships, people and things (COSMIC.ASSETS) and one way to place them, for every scene of
// Guardians of the Galaxy and the films after it. A scene's event file gives SLOTS: places that name an asset. As long as an asset has no licensed file its slots
// stay EMPTY; nothing stands in for it. When a file comes in, it is entered here once, and every slot of every scene that names it is filled.
// docs/cosmic-assets.md says what was looked for, what may be used and the credit each file asks for.
//
// COSMIC.ASSETS.<id>   { is: 'ship' | 'prop' | 'human' | 'creature', name, url: null (no file yet), ...what its loader takes }
//   ship       url, length (metres), and the rest as CRAFT.file (core/spacecraft-file.js): front, up, engines, parts, finish, wear, credit
//   prop       url, tall (metres), front, up, credit
//   human      url, bones (as RIGGED.load, core/rigged.js): a file with a human skeleton, on the poses of core/characters.js
//   creature   url, tall, facing, legs, arms, ... (as CREATURE.load, core/creature.js): a file with any other skeleton (Rocket, Groot, Cosmo, Howard)
//   COSMIC.way(kind, async (S, slot, asset) => Object3D, null: stay empty, or true: placed already) adds or replaces a loader
// COSMIC.lay(S, slots, { label, over, fill, ground, only, filled }) -> { name: slot }     puts a frame at every slot, and in it what the slot names, if there is a file
//   slots      { name: { asset: 'milano', x, y, z, ry (0 faces +z), height | length (metres), pose (in words), stance, holds, waits, figure, fleet, wall } }
//     stance   the pose by name or by numbers for a figure from a file (CH.figure's or CREATURE.POSES); default 'stand'
//     figure   (S, slot) => Object3D or a promise of one. It goes before the asset
//     fleet    { n, formation, path, trail, ... } as CRAFT.fleet, or
//     wall     { cols, rows, bow, gather, ... } as CRAFT.wall: the asset many times, flying. Its place and heading come from the slot unless given
//   over       { name: { ... } } changes slots before they are laid; a name that does not exist is reported
//   fill       (S, slot) => Object3D for slots that would stay empty: the test pages' markers, never the site's
//   ground     (x, z) => y where a slot gives no y        only  slot => true: which slots to lay        filled  (name, slot) => {} after each that is filled
//   A slot comes back with frame (a Group: move it, hang things in it), filled, and craft (the handle of a ship, fleet or wall).
// COSMIC.empty(slots) -> [{ slot, asset, waits }]     what is still missing.
// Scripts a scene needs: this file; for ships also core/glb.js, core/effects.js, core/flight.js, core/cosmos.js, core/spacecraft*.js, once a ship has its file;
// for people core/glb.js and core/rigged.js or core/creature.js.
window.COSMIC = (() => {
  'use strict';
  const PI = Math.PI, by = (author, title, source) => ({ title, author, licence: 'CC BY 4.0', source, changed: 'scaled, materials joined, lighter levels made' }), SF = 'https://sketchfab.com/3d-models/';
  const ASSETS = {
    // ships. A length is given only where a source or a neighbour gives one; the others are JUDGED
    milano: { is: 'ship', name: 'the Milano', url: null, length: 60, credit: by('razzie_mbessai', 'Guardians of the Galaxy Milano Mandela spaceship', SF + 'guardians-of-the-galaxy-milano-mandela-spaceship-d41dfa4b160e403db99f1c3bbe06dcfc') },   // "about the size of a Boeing 777" (fxguide)
    starBlaster: { is: 'ship', name: 'the Nova Corps\' Star Blaster', url: null, length: 14, credit: by('razzie_mbessai', 'Guardians of the Galaxy Starblaster spaceship', SF + 'guardians-of-the-galaxy-starblaster-spaceship-17068bdb049c4a958950f2f4101883f1') },
    benatar: { is: 'ship', name: 'the Benatar', url: null, length: 60, credit: by('razzie_mbessai', 'Guardians of the Galaxy Avengers Benatar ship', SF + 'guardians-of-the-galaxy-avengers-benatar-ship-d2237aff8dfc4566b641d576e93fdc87') },
    darkAster: { is: 'ship', name: 'the Dark Aster', url: null, length: 4000 }, necrocraft: { is: 'ship', name: 'a Necrocraft', url: null, length: 9 }, mShip: { is: 'ship', name: 'a Ravager M-ship', url: null, length: 25 },
    eclector: { is: 'ship', name: 'the Eclector', url: null, length: 900 }, miningPod: { is: 'ship', name: 'a mining pod of Knowhere', url: null, length: 4 },
    // things
    ronanWeapon: { is: 'prop', name: 'Ronan\'s weapon', url: null, tall: 1.7, credit: by('shadersingh', 'Ronan The Accuser\'s weapon (Cosmi Rod)', SF + 'ronan-the-accusers-weapon-cosmi-rod-eff299bd60a74016a8931adf5ae6e4f4') }, orb: { is: 'prop', name: 'the Orb', url: null, tall: .12 },
    // people of human shape
    starLord: { is: 'human', name: 'Star-Lord', url: null, tall: 1.88 }, gamora: { is: 'human', name: 'Gamora', url: null, tall: 1.7 }, drax: { is: 'human', name: 'Drax', url: null, tall: 1.93 }, ronan: { is: 'human', name: 'Ronan', url: null, tall: 1.96 }, nebula: { is: 'human', name: 'Nebula', url: null, tall: 1.8 },
    korath: { is: 'human', name: 'Korath', url: null, tall: 1.88 }, yondu: { is: 'human', name: 'Yondu', url: null, tall: 1.78 }, collector: { is: 'human', name: 'the Collector', url: null, tall: 1.88 }, carina: { is: 'human', name: 'Carina', url: null, tall: 1.68 }, novaPrime: { is: 'human', name: 'Nova Prime', url: null, tall: 1.85 },
    novaOfficer: { is: 'human', name: 'a Nova Corps officer', url: null, tall: 1.82 }, sakaaran: { is: 'human', name: 'a Sakaaran soldier', url: null, tall: 1.9 }, kylnGuard: { is: 'human', name: 'a guard of the Kyln', url: null, tall: 1.85 },
    // figures on rigs of their own
    rocket: { is: 'creature', name: 'Rocket', url: null, tall: .9 }, groot: { is: 'creature', name: 'Groot', url: null, tall: 2.6 }, grootSmall: { is: 'creature', name: 'Groot, small', url: null, tall: .25 }, cosmo: { is: 'creature', name: 'Cosmo', url: null, tall: .6 }, howard: { is: 'creature', name: 'Howard', url: null, tall: .8 },
  };
  const AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, axis = s => new THREE.Vector3(...AX[s.slice(-1)]).multiplyScalar(s[0] === '-' ? -1 : 1);
  const heading = ry => (180 - (ry || 0) * 180 / PI + 720) % 360, need = (what, file) => { if (!window[what]) throw new Error(`${file} is not loaded`); return window[what]; };
  // One of a kind stands in its slot's frame and turns with it; many fly by themselves
  const WAYS = {
    async ship(S, s, a) {
      need('CRAFT', 'core/spacecraft.js'); if (!CRAFT.file) throw new Error('core/spacecraft-file.js is not loaded'); if (!await CRAFT.file(s.asset, a)) return null;
      if (s.wall) { s.craft = CRAFT.wall(S, { hull: s.asset, at: [s.x, s.y, s.z], heading: heading(s.ry), ...s.wall }); return true; }
      if (s.fleet) { s.craft = CRAFT.fleet(S, { hull: s.asset, at: [s.x, s.y, s.z], heading: heading(s.ry), ...s.fleet }); return true; }
      const g = CRAFT.model(s.asset); if (s.landed) g.position.y -= new THREE.Box3().setFromObject(g).min.y; return s.craft = g;   // landed: its lowest point on the ground
    },
    async prop(S, s, a) {
      const m = (await need('GLB', 'core/glb.js').load(a.url)).clone(true), up = axis(a.up || '+y'), f = axis(a.front || '+z'), turn = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, f), up, f).transpose(), g = new THREE.Group(), h = new THREE.Group(); h.add(m); h.applyMatrix4(turn); g.add(h); g.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(g), k = (s.height || a.tall) / (b.max.y - b.min.y || 1), c = b.getCenter(new THREE.Vector3()); h.position.sub(new THREE.Vector3(c.x, b.min.y, c.z)); g.scale.setScalar(k); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g;
    },
    // A figure stands in the slot's frame, where CH.settleAll finds it; both makers add it to the scene first, and the frame takes it over
    async human(S, s, a) { const model = await need('RIGGED', 'core/rigged.js').load(a.url, a), g = need('CH', 'core/characters.js').figure(S, 'civilian', 0, 0, { model, pose: s.stance || 'stand', scale: (s.height || a.tall) / a.tall }); g.name = s.asset; return g; },
    async creature(S, s, a) { const model = await need('CREATURE', 'core/creature.js').load(a.url, { ...a, tall: s.height || a.tall }); return CREATURE.figure(null, model, 0, 0, { pose: s.stance || 'stand', name: s.asset, ...(s.parts ? { parts: s.parts } : {}) }); },
  };
  async function lay(S, slots, o = {}) {
    const out = {}, over = o.over || {}, say = m => console.error(`${o.label || 'Cosmic'}: ${m}`); for (const k in over) if (!slots[k]) say(`no slot "${k}". It is left out.`);
    for (const [name, def] of Object.entries(slots)) {
      const s = { ...def, ...over[name] }; if (o.only && !o.only(s, name)) continue; const a = s.asset && ASSETS[s.asset]; if (s.asset && !a) say(`slot "${name}" names "${s.asset}", which is not in COSMIC.ASSETS.`);
      const f = s.frame = new THREE.Group(); s.y = s.y ?? (o.ground ? o.ground(s.x, s.z) : 0); f.name = 'slot ' + name; f.position.set(s.x, s.y, s.z); f.rotation.y = s.ry || 0; S.add(f); s.filled = false; s.craft = null; out[name] = s;
      const own = s.figure || (a?.url && WAYS[a.is] ? () => WAYS[a.is](S, s, a) : null); if (a?.url && !WAYS[a.is] && !own) say(`slot "${name}": nothing loads a ${a.is} yet (COSMIC.way).`); const make = own || o.fill; if (!make) continue;
      try { const g = await make(S, s); if (g === null && own) continue; if (g !== true) { if (!g?.isObject3D) throw new Error('not an Object3D'); f.add(g); } s.filled = true; o.filled?.(name, s); } catch (e) { say(`slot "${name}" could not be filled (${e.message}).`); }
    }
    return out;
  }
  // The test pages' marker: a plain grey box of the slot's size
  const marker = (S, s) => { const l = s.length, h = s.height || (l ? l * .12 : 1.8), w = l || h * .3, g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(l ? w * .8 : w, h, w), new THREE.MeshStandardMaterial({ color: '#7b8087' })); m.position.y = h / 2; g.add(m); return g; };
  const empty = slots => Object.entries(slots).filter(([, s]) => !s.figure && !ASSETS[s.asset]?.url).map(([slot, s]) => ({ slot, asset: s.asset || null, waits: s.waits || ASSETS[s.asset]?.name }));
  return { ASSETS, lay, empty, marker, heading, way: (kind, fn) => { WAYS[kind] = fn; }, credits: () => Object.values(ASSETS).filter(a => a.url && a.credit).map(a => ({ url: a.url, ...a.credit })) };
})();
