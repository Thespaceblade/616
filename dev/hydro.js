// 616 | The test scene of core/hydro.js: a body of water in a harbour, with a quay, houses, boats and people to judge its size by.
// Not on the map or the timeline: dev/hydro.html opens it, and says what the address can ask for. The engine builds it as it does any
// event: from its file list (NEED), into the look's light, and stopped at S.still.
(() => {
  'use strict';
  const { T, rng, std } = K, PI = Math.PI, Q = new URLSearchParams(location.search), num = (n, d) => Q.has(n) ? +Q.get(n) : d;
  const LIGHT = { day: ['afternoon', 'clear'], morning: ['morning', 'clear'], gold: ['golden', 'clear'], grey: ['day', 'overcast'], storm: ['afternoon', 'brooding'], night: ['night', 'clear'] };
  // What each preset of the page shows: the options HYDRO.body is given.
  const SHOWS = {
    roar: { pose: 'roar', moment: 7 },
    wade: { pose: 'wade', moment: 7, sink: .2 },
    reach: { pose: 'reach', moment: 7, sink: .3, proportions: { arms: 1.15, hands: 1.35 } },
    sweep: { pose: 'sweep', moment: 7, base: 'spout' },
    rise: { pose: 'rise', moment: 7, base: 'spout', proportions: { shoulders: 1.12, chest: 1.1, head: .9 } },
    // Both arms come down on the water: told in seconds of its own clock, with a splash where the fists land.
    strike: { pose: [[0, 'stand'], [2.6, 'slam'], [3.4, 'slam'], [4.2, 'strike'], [7, 'strike'], [9, 'stand']], moment: 5.3, sink: .3, splash: [{ hand: 0, start: 4.1, size: 46 }, { hand: 1, start: 4.15, size: 42 }] },
    lean: { pose: { from: 'stand', chest: [.1, .3, 0], arms: [[.3, -1, .3, .1, -.4, 1], [.8, -.5, .1, .5, -1, .3]] }, moment: 7, proportions: { arms: 1.25, armBulk: 1.35, shoulders: 1.2, legs: .8, head: .8 } },
    slight: { pose: 'stand', moment: 7, proportions: { bulk: .72, shoulders: .85, head: 1.12, legs: 1.12, hands: .85 } },
    column: { rig: 'column', pose: 'bend', moment: 7 },
    splash: { only: true, moment: 2.2 },
  };

  function harbour(S, sea) {
    const R = rng(616), walls = {}, roof = new K.Batch(), into = (x, z, w, d, h) => { const n = ['stone', 'brick', 'glass', 'deco', 'red', 'white', 'blue', 'brown'][(R() * 8) | 0]; (walls[n] ||= new K.Batch()).box(x, z, w, d, 0, h, 0, R() * 4, roof); };
    for (let x = -330; x < 330; x += 30 + R() * 4) for (let row = 0; row < 4; row++) into(x + 13, -150 - row * 36, 22 + R() * 5, 24 + R() * 6, (9 + R() * 14) * (1 + row * .4) * (R() < .1 ? 1.7 : 1));
    for (let z = -110; z < 200; z += 32) for (let row = 0; row < 3; row++) into(236 + row * 38, z, 26 + R() * 6, 24 + R() * 5, (9 + R() * 14) * (1 + row * .4));
    for (const n in walls) S.add(walls[n].mesh(K.facadeMat(n, S.dark ? 1.3 : .25))); S.add(roof.mesh(std('#5b5a57', .95)));
    const quay = new T.Mesh(new T.BoxGeometry(1, 1, 1), std('#8b877e', .92)), put = (x, z, w, d) => { const m = quay.clone(); m.scale.set(w, 6, d); m.position.set(x, -3.01, z); m.castShadow = m.receiveShadow = true; S.add(m); };
    put(0, -270, 900, 280); put(330, 40, 220, 400); put(-66, -96, 12, 70);
    const k = STK.kit(S, { seed: 616 }); k.big();
    for (let i = 0; i < 26; i++) k.car(-300 + i * 21 + R() * 6, -134.5 - (i % 2) * 3.4, PI / 2 * (i % 2 ? 1 : -1), { lit: .3 });
    for (let i = 0; i < 9; i++) k.person(-68 + R() * 4, -64.5 - i * 3.1 - R() * 2, R() * .8 - .4, { pose: ['stand', 'point', 'run', 'cower'][i % 4] });
    for (let z = -126; z < -62; z += 6) for (const x of [-71.6, -60.4]) k.cyl('matte', '#4a3d30', x, sea - 2, z, .22, 3.4 - sea, 8);
    // a tug, a launch and a barge, afloat
    const boat = (x, z, ry, L, c, house) => { const y = sea - .5; k.push(x, y, z, ry); k.box('paint', c, 0, 0, 0, L * .27, L * .11, L * .78, 0, 0, 0, [1.12, 1]); k.add('paint', 'box', c, 0, 0, L * .44, L * .24, L * .13, L * .2, 0, 0, 0, 1, [.35, .5, .4]); k.box('matte', '#7b6a52', 0, L * .11, 0, L * .28, .12, L * .8);
      if (house) { k.box('paint', '#e8e4d8', 0, L * .115, -L * .03, L * .17, L * .12, L * .3); k.box('glass', '#1b2a33', 0, L * .18, -L * .03, L * .175, L * .035, L * .305); k.box('paint', '#e8e4d8', 0, L * .235, L * .02, L * .13, L * .08, L * .13); k.cyl('paint', '#b5532a', 0, L * .235, -L * .1, L * .028, L * .14, 10); k.cyl('metal', '#40464a', 0, L * .3, L * .03, .07, L * .2, 6); }
      else for (let i = -3; i < 4; i++) k.box('paint', ['#a5482f', '#2f5d7a', '#c7a24a', '#6a7a4a'][(i + 3) % 4], 0, L * .12, i * L * .1, L * .2, L * .06, L * .09); k.pop(); };
    boat(58, 34, -.7, 24, '#8a2f2a', true); boat(-82, 26, .5, 15, '#24425c', true); boat(104, -52, 1.3, 46, '#3b4146', false);
    k.finish('Harbour');
  }

  SC.hydro = {
    at: [40.7003, -74.0143], r: 600, sky: 0, bare: true, away: true, noClear: true,
    async build(S) {
      const [tod, weather] = LIGHT[Q.get('light')] || LIGHT.day, show = SHOWS[Q.get('show')] || SHOWS.roar, sea = -1.6, H = num('h', 60);
      S.dark = tod === 'night'; if (S.dark) S.lookAs = 'night';
      const pre = { tod, weather, sky: { top: '#4f7fb5', mid: '#cdd8e1', bot: '#9aa4ab', sun: [.5, .55, .35], sunCol: '#fff1d6', fog: '#c3ccd3', near: 700, far: 5200 }, li: { sky: '#d9e4ef', ground: '#4b4439', hemi: 1.1, sunCol: '#fff0d8', sun: S.dark ? .5 : 2.7, dir: [.5, .7, .35] }, lit: .1, exp: 1 };
      LOOK.pick(S, 'hydro', { hydro: pre }); S._pre = pre; K.sky(S, pre.sky); K.lights(S, { ...pre.li, size: 420 }); S.shadowSpan = 90; S.exposure = 1;
      K.water(S, { y: sea, w: 9000, d: 9000, rep: 460, col: '#1b4652', rough: .2, mirror: Q.get('mirror') === '0' ? false : { chop: .42 } }).name = 'Harbour water'; await SC._h.pause();
      harbour(S, sea); await SC._h.pause();
      const i = Q.has('i') ? num('i', 1) : 1, parts = Object.fromEntries(['churn', 'flow', 'foam', 'cascade', 'spray', 'mist', 'splash'].filter(n => Q.has(n)).map(n => [n, num(n, 1)]));
      const o = { water: sea, height: H, ry: num('ry', 0), ...show, intensity: { all: i, ...parts } }; if (Q.has('t')) o.moment = num('t', 7); if (Q.has('pose')) o.pose = Q.get('pose'); if (Q.has('base')) o.base = Q.get('base'); if (Q.has('sink')) o.sink = num('sink', .1); if (Q.has('detail')) o.detail = num('detail', 1);
      for (const s of o.splash || []) s.size *= H / 60;
      S.hydro = show.only ? HYDRO.splash(S, { ...o, x: 0, z: 0, size: H * .7 }) : await HYDRO.body(S, o);
      // the light for a night: the houses' own, and two of the boats' lamps
      if (S.dark) for (const [x, y, z, c] of [[58, 9, 34, '#ffd9a0'], [-60, 14, 40, '#cfe4ff'], [40, 22, 70, '#cfe4ff']]) { const l = new T.PointLight(c, 1.5, 170, 1.4); l.position.set(x, y, z); S.add(l); }
      S.near = .5; S.far = 9000; S.camPlanned = true; S.swing = 0; S.still = 3; S.maxPolar = PI * .6; S.camFloor = sea + .6;
      const back = S.back = show.rig === 'column' ? 1.3 : 1;   // a column is taller and wider at the top than a figure
      S.cam = { p: [H * .28 * back, sea + H * .3, H * 1.75 * back], t: [0, sea + H * .46, 0], fov: 40 }; S.orbit = { dist: [.2, 2.4], polar: [.3, PI * .6] };
      S.shows = SHOWS;
      // The still stops before the sky has had a frame to draw its clouds in: let it finish them once the picture is up (as scenes/dc.js does).
      S.onStill = () => { let n = 0; const go = () => { const u = S._sky?.sky?.material.uniforms.bake; if (++n > 400 || u && u.value.x >= 1) return; if (u) { S._sky.update(.06); NYC.redraw(); } requestAnimationFrame(go); }; requestAnimationFrame(go); };
    },
  };
  { const d = SC.hydro, f = d.build; d.build = async function (S, D) { S.key = 'hydro'; await f.call(this, S, D); await SC._h.pause(true); SC._h.batchScene(S); }; }
})();
