// 616 | The event on Morag, laid over the place (scenes/morag.js), which knows nothing of it: Peter Quill comes for the Orb (Guardians of the Galaxy, 2014).
// Every place here is EMPTY. No model of these people, ships or things is in the repository yet, and nothing stands in for them.
//
// A slot: { layer: 'valley' | 'vault', x, z, y? (else on the ground), ry, height (metres), pose, holds: { left, right }, waits: what is missing, figure }
//   x, z       where the feet are, or the middle of a thing        ry     the way it faces: 0 is +z, and the figure's own front is +z
//   figure     null, or a function (S, slot) that returns a THREE.Object3D or a promise of one: metres, +y up, origin on the ground
// To fill or move one, before the scene is built:   MORAG_EVENT.over = { quill: { figure: S => myFigure }, milano: { figure: S => myShip } }
// After it is built: S.morag.slots[name] = { x, y, z, ry, frame, filled }.
//
// JUDGED: all positions and heights. SOURCED: a geyser lifts the Milano, a craft the size of a Boeing 777 (so about 60 m); rat-like creatures live in the
// ruins (docs/guardians-2014.md). Seen in the film: Quill crosses the land in his helmet, dances through the temple, takes the Orb, and is stopped by Korath and his men.
window.MORAG_EVENT = (() => {
  'use strict';
  const PI = Math.PI;
  const SLOTS = () => ({
    quillOutside: { layer: 'valley', x: 9, z: 22, ry: PI, height: 1.88, pose: 'walks up the valley, seen from behind', holds: { left: 'scanner', right: null }, waits: 'Star-Lord with helmet, long coat, boot jets, tape player' },
    milano: { layer: 'valley', x: -58, z: -118, ry: .9, height: 12, length: 60, pose: 'landed', holds: {}, waits: 'the Milano' },
    quill: { layer: 'vault', x: 1.1, z: -48.2, y: 1, ry: PI - .3, height: 1.88, pose: 'leans to the stand, reaching', holds: { left: null, right: 'magnet device' }, waits: 'Star-Lord, helmet off, tape player on his belt' },
    orb: { layer: 'vault', x: 0, z: -54, y: 2.35, ry: 0, height: .12, pose: 'held in its field', holds: {}, waits: 'the Orb and what holds it' },
    korath: { layer: 'vault', x: -.8, z: -30, y: 0, ry: PI, height: 1.88, pose: 'stands, gun raised', holds: { left: null, right: 'gun' }, waits: 'Korath' },
    soldier1: { layer: 'vault', x: 2.4, z: -28, y: 0, ry: PI + .1, height: 1.9, pose: 'aims', holds: { left: 'gun', right: 'gun' }, waits: 'Sakaaran soldier' },
    soldier2: { layer: 'vault', x: -3.6, z: -27.4, y: 0, ry: PI - .12, height: 1.9, pose: 'aims', holds: { left: 'gun', right: 'gun' }, waits: 'Sakaaran soldier' },
    creature1: { layer: 'vault', x: 3.1, z: -14, y: 0, ry: 2.2, height: .3, pose: 'runs', holds: {}, waits: 'the rat-like creatures of the ruins' },
    creature2: { layer: 'vault', x: -2.5, z: -19, y: 0, ry: .8, height: .3, pose: 'sits up', holds: {}, waits: 'the rat-like creatures of the ruins' },
  });
  async function lay(S, layer, ground) {
    const out = {}, over = window.MORAG_EVENT.over || {}, all = SLOTS();
    for (const k in over) if (!all[k]) console.error(`Morag: no slot "${k}". It is left out.`);
    for (const [name, def] of Object.entries(all)) {
      const s = { ...def, ...over[name] }; if (s.layer !== layer) continue;
      const f = new THREE.Group(), y = s.y ?? ground(s.x, s.z); f.name = 'slot ' + name; f.position.set(s.x, y, s.z); f.rotation.y = s.ry || 0; S.add(f); const q = out[name] = { ...s, y, frame: f, filled: false };
      if (!s.figure && window.MORAG_FILL) s.figure = window.MORAG_FILL;   // the test page's markers
      if (!s.figure) continue;
      try { const g = await s.figure(S, q); if (!g?.isObject3D) throw new Error('not an Object3D'); f.add(g); q.filled = true; } catch (e) { console.error(`Morag: slot "${name}" could not be filled (${e.message}).`); }
    }
    return out;
  }
  return { SLOTS, lay, over: null };
})();
