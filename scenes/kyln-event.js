// 616 | The event in the Kyln, laid over the place (scenes/kyln.js), which knows nothing of it: Quill, Gamora, Rocket, Groot and Drax break out
// (Guardians of the Galaxy, 2014). Every place for a person is EMPTY: no model of them is in the repository yet, and nothing stands in for them.
//
// A slot: { x, z, y (0), ry, height (metres), pose, holds: { left, right }, waits: what is missing, figure }, as in scenes/morag-event.js:
//   ry 0 is +z, the figure's front; figure: null, or (S, slot) => an Object3D or a promise of one, metres, +y up, origin at the feet.
//   Before the scene is built:  KYLN_EVENT.over = { rocket: { figure: S => mine } }        After: S.kyln.slots[name] = { frame, filled, ... }
// With KYLN.layout.moment 'escape' the alarm is on and the gravity fails at 2 s: what lies loose in the yard floats, and so does every filled slot with
// floats: true, moved as a whole (core/prison-kit.js, PRISON.gravity).
//
// JUDGED: all positions. SOURCED (docs/guardians-2014.md): the gravity is switched off, and the watchtower's head breaks loose and flies out through a corridor. That flight is
// not made: S.kyln.tower is a group of its own for it. Seen in the film: Groot grows in the yard while Rocket fires from his shoulder; all of them end in the control room.
window.KYLN_EVENT = (() => {
  'use strict';
  const PI = Math.PI, H = 11;
  const SLOTS = () => ({
    groot: { x: 7.5, z: 11, ry: 2.6, height: 2.6, pose: 'grown taller, shields the others', holds: {}, waits: 'Groot, on a rig of his own' },
    rocket: { x: 7.2, z: 11, y: 2.5, ry: 2.6, height: .9, pose: 'on Groot\'s shoulder, fires', holds: { left: null, right: 'a guard\'s gun, held in both hands' }, waits: 'Rocket, on a rig of his own' },
    drax: { x: 11, z: 7, ry: -2, height: 1.93, pose: 'fights', holds: {}, waits: 'Drax: the skin and its marks exist (claude/skin-marks), his face and costume do not' },
    gamora: { x: 3, z: 14, ry: PI, height: 1.7, pose: 'runs to the tower', holds: { left: 'security band', right: null }, waits: 'Gamora' },
    quill: { x: -6, z: 15, ry: 2.7, height: 1.88, pose: 'runs', holds: { left: null, right: 'an inmate\'s metal leg' }, waits: 'Star-Lord in prison clothes' },
    guard1: { x: -9, z: 4, ry: 1.4, height: 1.85, pose: 'aims', holds: { left: 'gun', right: 'gun' }, waits: 'the Kyln\'s guards', floats: true },
    guard2: { x: -11, z: -5, ry: 1, height: 1.85, pose: 'aims', holds: { left: 'gun', right: 'gun' }, waits: 'the Kyln\'s guards', floats: true },
    guard3: { x: 9, z: -10, ry: -.6, height: 1.85, pose: 'aims', holds: { left: 'gun', right: 'gun' }, waits: 'the Kyln\'s guards', floats: true },
    controls: { x: 0, z: -2.6, y: H, ry: PI, height: 1.88, pose: 'at the desk; for a later moment, when the five are in the control room', holds: {}, waits: 'the Guardians' },
    inmates: { x: 0, z: -18, ry: 0, height: 1.85, pose: 'a crowd in yellow prison clothes, about sixty on the floor and the galleries', holds: {}, waits: 'inmates of many peoples' },
  });
  async function lay(S, place, moment) {
    const out = {}, over = window.KYLN_EVENT.over || {}, all = SLOTS(), field = moment === 'escape' ? PRISON.gravity({ off: 2, on: Infinity, every: 0, seed: 5, drift: .55 }) : null;
    for (const k in over) if (!all[k]) console.error(`Kyln: no slot "${k}". It is left out.`);
    for (const [name, def] of Object.entries(all)) {
      const s = { ...def, ...over[name] }, f = new THREE.Group(); f.name = 'slot ' + name; f.position.set(s.x, s.y || 0, s.z); f.rotation.y = s.ry || 0; S.add(f); const q = out[name] = { ...s, y: s.y || 0, frame: f, filled: false };
      if (!s.figure && window.KYLN_FILL) s.figure = window.KYLN_FILL;   // the test page's markers
      if (!s.figure) continue;
      try { const g = await s.figure(S, q); if (!g?.isObject3D) throw new Error('not an Object3D'); f.add(g); q.filled = true; if (field && s.floats) field.add(f, { heavy: .3, spin: .2 }); } catch (e) { console.error(`Kyln: slot "${name}" could not be filled (${e.message}).`); }
    }
    if (field) { for (const o of place.loose) o.isInstancedMesh ? field.instances(o, { spin: 1.1 }) : field.add(o, { heavy: .5 }); S.up(t => field.update(t)); place.light('alarm'); }
    return { slots: out, field };
  }
  return { SLOTS, lay, over: null };
})();
