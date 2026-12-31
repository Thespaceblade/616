// 616 | The Battle of Xandar, laid over the city (scenes/xandar.js), which knows nothing of it (Guardians of the Galaxy, 2014).
// Every place for a ship or a person is EMPTY until there is a licensed model of it; nothing stands in for them.
// A slot is laid by core/cosmic-cast.js: it names an asset, and fills itself once that asset has a file there. { asset, x, y, z, ry, height or length (metres), pose, holds, waits: what is missing, figure }, as in scenes/morag-event.js. figure: null, or (S, slot) => an
//   Object3D or a promise of one: metres, +y up, front to +z, origin at the feet or the middle of a ship.
//   Before the scene is built:  XANDAR_EVENT.over = { milano: { figure: S => mine } }        After: S.xandar.slots[name] = { frame, filled, ... }
// SOURCED (docs/guardians-2014.md): the fight is in the air over the city, by day; the Dark Aster is about 4 km wide; the Nova Corps' ships join into a net
// under it to keep it off the ground, thousands of them. JUDGED: all positions. The net, the fighting, the crash and its smoke wait for the ships: without
// them they would be an invented event. The systems are there: CRAFT.fleet, .wall, .shield, .wreck (core/spacecraft.js).
window.XANDAR_EVENT = (() => {
  'use strict';
  const PI = Math.PI;
  const SLOTS = () => ({
    darkAster: { asset: 'darkAster', x: 300, y: 1500, z: -2300, ry: .2, length: 4000, pose: 'comes down over the city', waits: 'the Dark Aster: no licensed model found' },
    net: { asset: 'starBlaster', x: 300, y: 1050, z: -2200, ry: .2, length: 3600, pose: 'Star Blasters side by side, wings locked, a wall of thousands (CRAFT.wall)', wall: { cols: 60, rows: 34, bow: .18, colour: '#ffc46b' }, waits: 'the Star Blaster: licence checked, the file is not here yet' },
    blasters: { asset: 'starBlaster', x: -300, y: 620, z: -200, ry: 2.4, length: 14, pose: 'a formation on its way up (CRAFT.fleet)', fleet: { n: 24, formation: 'vee', path: [[-900, 160, 900], [-300, 620, -200], [500, 1050, -1500], [900, 1300, -2400]], speed: 190 }, waits: 'the Star Blaster, as above' },
    necrocraft: { asset: 'necrocraft', x: 900, y: 700, z: -1200, ry: -2, length: 9, pose: 'a swarm (CRAFT.fleet)', fleet: { n: 180, formation: 'swarm' }, waits: 'the Necrocraft: no licensed model found' },
    milano: { asset: 'milano', x: -120, y: 540, z: 300, ry: 2.9, length: 45, pose: 'climbs toward the Dark Aster', waits: 'the Milano: licence checked, the file is not here yet' },
    ravagers: { asset: 'mShip', x: 520, y: 480, z: 200, ry: 2.7, length: 25, pose: 'follow the Milano', fleet: { n: 9, formation: 'finger' }, waits: 'the Ravagers\' ships: no licensed model found' },
    corpsmen: { asset: 'novaOfficer', x: -214, y: 0, z: 262, ry: PI, height: 1.82, pose: 'lead people away from the water', waits: 'Nova Corps officers in uniform', ground: true },
    people: { x: -236, y: 0, z: 240, ry: 2.6, height: 1.75, pose: 'a crowd that hurries inland', waits: 'Xandarians: people of many looks in the city\'s clothes', ground: true },
    five: { x: -224, y: 0, z: 300, ry: PI, height: 1.88, pose: 'after the crash: Quill, Gamora, Drax and Rocket hold the Stone', waits: 'the Guardians', ground: true },
    ronan: { asset: 'ronan', x: -230, y: 0, z: 286, ry: 0, height: 1.96, pose: 'stands over the wreck, his weapon raised', holds: { right: 'his weapon: licence checked, the file is not here yet' }, waits: 'Ronan', ground: true },
  });
  const lay = S => COSMIC.lay(S, SLOTS(), { label: 'Xandar', over: window.XANDAR_EVENT.over, fill: window.XANDAR_FILL });   // core/cosmic-cast.js
  return { SLOTS, lay, over: null };
})();
