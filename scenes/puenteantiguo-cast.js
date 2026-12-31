// 616 | who stands in Puente Antiguo (scenes/puenteantiguo.js), and where. The town works without this file.
// The people are in core/cast2011.js and core/cast-asgard.js, the Destroyer in core/destroyer.js, with what is not right about each.
//
//   PUENTE.MOMENTS  { name: { slot: { x?, z?, y?, ry?, figure } } }     PUENTE_LAYOUT.cast names one; a slot that is not in the layout is made here
//
// THE MOMENT 'stand', for the preset 'heavy'. The Destroyer has come up Main Street, its face open and the fire showing. Thor, who has no powers
// here, walks to it with empty hands. Sif, Volstagg, Fandral and Hogun, and Jane Foster, Erik Selvig and Darcy Lewis, look on from up the street.
// From the film; the distances, and who stands where behind Thor, are judged.
(() => {
  'use strict';
  const PI = Math.PI, group = S => Object.assign(new THREE.Group(), { scene: S.scene });
  const who = (name, o) => (s, n, S) => CAST11[name](group(S), 0, 0, o), asgard = (name, o) => (s, n, S) => ASGARDIANS[name](group(S), 0, 0, { film: 2011, ...o });
  PUENTE.MOMENTS = {
    stand: {
      'street-centre': { x: .2, z: -5.2, ry: 0, figure: who('thor', { pose: 'walk', phase: .25, face: 'stern', hands: 'relaxed' }) },
      'street-south': { x: .4, z: 8, ry: PI, figure: (s, n, S) => DESTROYER.figure(group(S), 0, 0, { pose: 'stand', visor: 1, heat: .6 }) },
      'sif': { x: 1.5, z: -18.4, ry: .02, figure: asgard('sif') }, 'hogun': { x: 3, z: -20.4, ry: -.08, figure: asgard('hogun') }, 'fandral': { x: 1.7, z: -21, ry: 0, figure: asgard('fandral') }, 'volstagg': { x: 4.9, z: -18.9, ry: -.12, figure: asgard('volstagg') },
      'corner-1': { x: 4.3, z: -21.5, ry: -.14, figure: who('jane', { face: 'fear' }) }, 'corner-2': { x: 5.2, z: -22.8, ry: -.18, figure: who('selvig', { face: 'stern' }) }, 'corner-3': { x: 5.1, z: -21.1, ry: -.17, figure: who('darcy', { face: 'surprise' }) },
    },
  };
})();
