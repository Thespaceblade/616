// 616 | who stands in Puente Antiguo (scenes/puenteantiguo.js), and where. The people are in core/cast2011.js. The town works without this file.
//
//   PUENTE.MOMENTS  { name: { slot: { x?, z?, y?, ry?, figure } } }     PUENTE_LAYOUT.cast names one; a slot that is not in the layout is made here
//
// THE MOMENT 'stand', for the preset 'heavy'. The Destroyer has come up Main Street. Thor, who has no powers here, walks down the middle of the
// street to it with empty hands; Jane Foster, Erik Selvig and Darcy Lewis look on from the corner by the diner.
// Its two places with nobody in them, because the site has no such models: the Destroyer (street-south), and Sif, Volstagg, Hogun and Fandral
// (plaza). From the film; who stands where on the pavement is judged.
(() => {
  'use strict';
  const PI = Math.PI, who = (name, o) => (s, n, S) => { const g = new THREE.Group(); return CAST11[name](Object.assign(g, { scene: S.scene }), 0, 0, o); };
  PUENTE.MOMENTS = {
    stand: {
      'street-centre': { x: -.4, z: -13.6, ry: 0, figure: who('thor', { pose: 'walk', phase: .25, face: 'stern', hands: 'relaxed' }) },
      'corner-1': { x: 3.6, z: -41.6, ry: -.12, figure: who('jane', { face: 'fear' }) }, 'corner-2': { x: 4.8, z: -42.3, ry: -.2, figure: who('selvig', { face: 'stern' }) }, 'corner-3': { x: 5.7, z: -41.5, ry: -.24, figure: who('darcy', { face: 'surprise' }) },
    },
  };
})();
