// 616 | Ant-Man (2015): draft of the event at the Avengers Compound.
(() => {
  'use strict';
  const cam = (p, t, fov) => ({ p, t, fov });
  const CAMS = { main: cam([-8, .9, -20], [32, 4, 8], 50), tall: cam([-8, .9, -20], [32, 5, 8], 62) };
  const POINTS = [{ id: '', name: 'The fight' }, { id: 'wide', name: 'The compound', ...cam([150, 110, 400], [60, 0, 60], 44) }];
  async function build(S) {
    const D = SC.antmanCompound; S.year = 2015; S.anchors = S.anchors || {}; LOOK.start(S, 'antmanCompound', { size: 160, at: [40, 0, 30] }); S.near = .12; S.far = 12000;
    const tall = innerWidth < innerHeight * .8, m = /^@(.+)/.exec(D.spot || ''), q = m && m[1].split(',').map(Number), spot = D.spot && POINTS.find(p => p.id === D.spot && p.p), c = q ? cam(q.slice(0, 3), q.slice(3, 6), q[6] || 45) : spot || (tall ? CAMS.tall : CAMS.main);
    const k = await COMPOUND.site(S, { film: 'antman', eyes: [[-8, -20], [32, 8]], high: [[150, 110, 400]] }); await COMPOUND.all(k); COMPOUND.grass(k, { eye: [-8, -20], look: [32, 8] });
    S.cam = c; S.camPlanned = true; S.still = 3; S.swing = .2; S.solid = k.solid; S.camFloor = .3; S.maxPolar = 1.66; S.orbit = { az: [-.9, .9], dist: [.4, 2.4], polar: [.7, 1.62] }; LONDON.keepShadow(S); LONDON.sunReach(S, 120); if (window.STK) STK.hold(S); SC._h.batchScene(S);
  }
  SC.antmanCompound = { at: [41.8282, -73.9582], r: 900, sky: 0, build, bare: true, away: true, building: 'Building the Avengers Compound', still: 3 };
  SC.antmanCompound.points = () => []; SC.antmanCompound.spots = POINTS;
})();
