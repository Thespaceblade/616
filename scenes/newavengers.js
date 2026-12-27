// 616 | New Avengers Tower, 2027: 200 Park Avenue under its third name, seen from the air at night.
// Not an event of its own: one of the scenes that take turns in the front page's window (engine.js makeReel).
// The tower is the city's (towers.js, variant 'newavengers'); this file only gives it Midtown and a camera.
(() => {
  'use strict';
  const { T, ll, GRID } = K, PI = Math.PI;

  async function build(S, D) {
    const H = SC._h, met = ll(D, 40.75352, -73.97653);
    S.year = 2027; S.key = 'newavengers'; S.anchors = S.anchors || {}; S.camPlanned = true;
    const B = await H.baseA(S, D, 'night', { cut: [[met[0], met[1], 48]], shadow: 420, at: [met[0], 0, met[1]] });
    await H.pause();
    L.tower(S, met[0], met[1], { ry: GRID + PI, sign: null, variant: 'newavengers', lit: B.lit + .6 });
    await H.pause();
    K.districts.use(S, D, 'gct', { without: ['crowd'] });
    S.label('New Avengers Tower', met[0], 300, met[1]);

    // The camera goes round the tower, on the side the A is on. k runs from -1 to 1 while the scene is on show, and on
    // if it stays, turning back before the roofs to the north and east get in the way. The tower stands left of the
    // middle, clear of the point of the window's arch.
    S.cover = (cam, target, k) => {
      const a = 2.38 + .7 * Math.sin(k * .95), s = Math.sin(a), c = Math.cos(a), off = cam.aspect > 2.2 ? 45 : 26;
      cam.fov = 46; target.set(met[0] + c * off, 186, met[1] - s * off);
      cam.position.set(met[0] + s * 250, 246, met[1] + c * 250); cam.lookAt(target);
    };
    const c = new T.PerspectiveCamera(30, 3, 1, 10), t = new T.Vector3(); S.cover(c, t, 0);
    S.cam = { p: c.position.toArray(), t: t.toArray(), fov: c.fov };
    S.still = 1; S.swing = 0;
  }

  SC.newavengers = { data: 'battle', build, noClear: true };
  // Static parts drawn merged once built, as scenes.js does for the scenes it lists.
  { const d = SC.newavengers, f = d.build; d.build = async function (S, D) { await f.call(this, S, D); await SC._h?.pause?.(true); SC._h?.batchScene?.(S); }; }
})();
