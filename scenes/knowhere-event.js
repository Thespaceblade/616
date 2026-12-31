// 616 | Who and what comes to Knowhere in Guardians of the Galaxy (2014), laid over the place (scenes/knowhere.js), which knows nothing of it: the five walk
// down the street behind Carina to the Collector, and Drax calls Ronan down on them. Every place here is EMPTY: there is no licensed model of these people and
// ships yet, and nothing stands in for them.
//
// A slot is laid by core/cosmic-cast.js: it names an asset, and fills itself once that asset has a file there. As in scenes/morag-event.js:
//   { asset, x, y, z (feet, or the middle of a ship), ry (0 is +z, the figure's own front), height | length (metres), pose, holds: { left, right }, waits, figure }
//   street   [along, across]: where it is in the lane's own measures (scenes/knowhere-street.js); the crowd leaves that spot free
//   side     'in' or 'out' for ships: in the cavern or before the head, and drawn only from there
// To fill or move one, before the scene is built:   KNOWHERE_EVENT.over = { rocket: { figure: S => mine } }       After: S.knowhere.slots[name] = { frame, filled, ... }
// Other films lay their own file over the same place: KNOWHERE_EVENT = null leaves it without one.
//
// JUDGED: all positions, headings and heights, and where the Collector waits. Seen in the film: Carina fetches them from the Boot of Jemiah; Drax sends for Ronan, who lands
// with Nebula in Necrocraft; mining pods are flown against the Necrocraft over the town; Yondu's Ravagers pick Quill up in space; Cosmo and Howard sit in the museum.
// Korath's part here was not confirmed by a source.
window.KNOWHERE_EVENT = (() => {
  'use strict';
  const PI = Math.PI;
  function SLOTS() {
    const { STREET, lane, ahead } = window.KNOWHERE, turn = 58 * PI / 180 + PI;
    const on = (asset, along, across, turn_, o) => { const p = lane(along, across, .03 + (o.up || 0)); return { asset, street: [along, across], x: p[0], y: p[1], z: p[2], ry: STREET.ry + turn_, holds: {}, ...o }; }, fly = (asset, p, ry, length, o) => ({ asset, x: p[0], y: p[1], z: p[2], ry, length, holds: {}, side: 'in', ...o });
    return {
      quill: on('starLord', 4, -.6, PI, { height: 1.88, pose: 'walks up the lane', waits: 'Star-Lord in his red leather, element guns at his sides' }),
      gamora: on('gamora', 5.2, .9, PI, { height: 1.7, pose: 'walks', waits: 'Gamora' }),
      drax: on('drax', 6.6, -1.9, PI, { height: 1.93, pose: 'walks', waits: 'Drax' }),
      rocket: on('rocket', 6.2, .2, PI, { height: .9, pose: 'walks upright', waits: 'Rocket, on a rig of his own' }),
      groot: on('groot', 8.2, .8, PI, { height: 2.6, pose: 'walks', waits: 'Groot, on a rig of his own' }),
      draxCalling: on('drax', -17, 1.9, .06, { height: 1.93, pose: 'arms out and raised, head back; for the later moment when he calls Ronan', holds: { left: 'dagger', right: 'dagger' }, waits: 'Drax and his two daggers' }),
      carina: on('carina', 24, 3.4, -PI / 2, { height: 1.68, pose: 'waits, one arm toward the way', waits: 'Carina, pink skin, white dress' }),
      collector: on('collector', 41, -4.3, PI / 2, { height: 1.88, pose: 'stands at his door', waits: 'the Collector, white hair, fur collar, eyepiece' }),
      cosmo: on('cosmo', 38.6, -4, PI / 2, { height: .6, pose: 'stands on four legs', waits: 'Cosmo in his space suit, on a rig of his own' }),
      howard: on('howard', 43.4, -4, PI / 2, { height: .8, pose: 'sits', holds: { right: 'glass' }, waits: 'Howard, on a rig of his own' }),
      ronan: on('ronan', -34, 0, 0, { height: 1.96, pose: 'stands', holds: { right: 'his weapon' }, waits: 'Ronan, his armour and weapon' }),
      nebula: on('nebula', -36, 2, 0, { height: 1.8, pose: 'stands', waits: 'Nebula' }),
      korath: on('korath', -36.4, -2, 0, { height: 1.88, pose: 'stands', holds: { right: 'gun' }, waits: 'Korath; his place in this event is not confirmed' }),
      yondu: on('yondu', 13, -3.2, PI * .8, { height: 1.78, pose: 'stands', waits: 'Yondu' }),
      miningPod: fly('miningPod', lane(-4, 1.5, 24), STREET.ry + PI, 4, { pose: 'flies low over the lane, arms forward; for a close view', waits: 'a mining pod made to be seen close' }),
      milano: fly('milano', ahead(1050, 330, 120), STREET.ry + PI, 60, { pose: 'comes in from the eye, level', waits: 'the Milano' }),
      necrocraft: fly('necrocraft', ahead(1300, 120, 420), turn, 9, { pose: 'dives on the street', waits: 'a Necrocraft; many fly here (slot.fleet)' }),
      ravagers: fly('mShip', [3100, 500, 5200], PI, 25, { side: 'out', pose: 'stands off the head, level', waits: "the Ravagers' M-ship" }),
    };
  }
  const lay = S => COSMIC.lay(S, SLOTS(), { label: 'Knowhere', over: window.KNOWHERE_EVENT.over, fill: window.KNOWHERE_FILL });   // core/cosmic-cast.js
  return { SLOTS, lay, over: null };
})();
