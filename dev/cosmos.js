// The test scene of the cosmos kit (dev/cosmos.html): core/cosmos.js, cosmos-land.js and cosmos-rocks.js, one part at a time. No place of any film is here;
// the grey blocks marked TEST only give a size. ?way={...}: options of COSMOS.approach for down, ?deck={...}: of COSMOS.clouds for land and day. ?show=land|ground|flood|day|ocean|rock|ice|gas|storm|night|nebula|rocks|down|passage|stages
(() => {
  'use strict';
  const T = THREE, D = Math.PI / 180, q = new URLSearchParams(location.search), one = n => q.get(n) != null, DECK = JSON.parse(q.get('deck') || '{}');
  const cam = (S, p, t, fov = 44, near = .5, far = 12000) => { S.cam = { p, t, fov }; S.camPlanned = true; S.swing = 0; S.near = near; S.far = far; S.camFloor = -1e6; S.maxPolar = 3; S.orbit = { dist: [.05, 4] }; };
  const block = (S, p, s, color = '#454a50') => { const m = new T.Mesh(new T.BoxGeometry(...s), K.mat({ color, roughness: .8 })); m.position.set(...p); m.castShadow = m.receiveShadow = true; S.add(m); return m; };
  const LOW = { bearing: 318, height: 8 }, hills = (x, z) => { const r = Math.hypot(x, z), a = Math.sin(x / 610 + 1) * Math.cos(z / 540), b = Math.sin((x + z) / 270 + 2) * Math.sin((x - z) / 330); return 26 + 120 * a * Math.min(1, r / 700) + 46 * b * Math.min(1, r / 400) + 330 * COSMOS.kit.ss(900, 2600, r) * (.45 + .55 * Math.sin(x / 700 - z / 900)); };
  async function land(S, o = {}) {
    COSMOS.air(S, { sun: { at: LOW, colour: '#ffc792', key: 2.3 }, fill: { sky: '#8295a6', ground: '#34312e', k: 1.3 }, top: '#3d4b58', mid: '#8b979c', haze: { color: '#7f8b91', near: 250, far: 6500, haze: .00022, height: 260 }, look: 'overcast', size: 260, at: [0, 30, 0] });
    COSMOS.clouds(S, { base: 620, breaks: [{ at: LOW, size: 26 }], flashes: .5, scud: .6, shadow: .5, ...o.clouds, ...DECK });
    const T0 = await COSMOS.terrain(S, { size: 4600, height: hills, eye: [0, 60], look: 318, water: o.sea ?? null, rock: { wet: .55 }, ...o.land }); S.land = T0; const y = T0.heightAt(0, 60);
    cam(S, [0, y + 9, 60], [-300, y + 34, -260], 50); const b = [-22, -26]; block(S, [b[0], T0.heightAt(...b) + .9, b[1]], [.6, 1.8, .6], '#c96f2c');
    COSMOS.geysers(S, { spots: [[-70, -70], [-130, -95], [-60, -150]].map(([x, z], i) => ({ at: [x, T0.heightAt(x, z), z], height: 26 + 9 * i, width: 2.4, every: i ? 9 + i : 0, last: 5, start: i * 3 })) }); return T0;
  }
  const world = (S, surface, o = {}) => { COSMOS.space(S, { nebula: o.nebula ?? false, sun: { at: o.sun || [-.75, .28, .5] }, stars: 1, exposure: 1, light: {} }); S.planet = COSMOS.planet(S, { at: [0, 0, -100], radius: 34, surface, seed: 3, spin: .01, ...o }); cam(S, [0, 0, 0], [o.x ?? 0, o.y ?? 0, -100], o.fov ?? 48); };
  const shows = {
    land: S => land(S), ground: async S => { // from standing height, with a floor of dressed stone beside the loose ground
      const L = await land(S), y = L.heightAt(0, 60), m = new T.Mesh(new T.BoxGeometry(6, .5, 6), COSMOS.rockMaterial({ gravel: 0 })); m.position.set(-4.5, y + .1, 54); m.receiveShadow = true; S.add(m); cam(S, [0, y + 1.7, 60], [-2, y + .3, 50], 58, .1); },
    flood: async S => { const L = await land(S, { sea: 14, land: { water: 14 } }), m = new T.Mesh(new T.CircleGeometry(4600, 64), K.mat({ color: '#141a1c', roughness: .06, metalness: 0 })); m.rotation.x = -Math.PI / 2; m.position.y = 14; S.add(m); return L; },
    day: S => { // bright haze under a high broken deck, over a plain: ground, far blocks, deck and sky must all end in one colour
      const at = { bearing: 230, height: 42 }; COSMOS.air(S, { sun: { at, colour: '#fff0d8', key: 3 }, fill: { sky: '#bcd6ea', ground: '#7a7460', k: 1 }, top: '#3a78b4', mid: '#a9cfe0', haze: { color: '#c3d6dc', near: 700, far: 17000, haze: .000085, height: 900 }, look: 'midday', size: 520 });
      COSMOS.clouds(S, { base: 1900, thick: 900, cover: .56, scale: 4200, breaks: [{ at, size: 34, soft: .9 }], colour: '#d9e2e6', dark: '#8397a4', lit: '#fff4e2', wind: [12, 4], far: 26000, ...DECK });
      const m = new T.Mesh(new T.CircleGeometry(30000, 64), K.mat({ color: '#8f9a86', roughness: .95 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; S.add(m); for (let i = 0; i < 40; i++) { const r = 500 + i * 380, a = i * 2.4 % 1.5 - .75, h = 120 + i % 5 * 90; block(S, [r * Math.sin(a), h / 2, -r * Math.cos(a)], [60, h, 60], '#b8b6ae'); }
      cam(S, [0, 420, 300], [0, 330, -1200], 50, 1, 40000); },
    ocean: S => world(S, 'ocean', { clouds: .5 }), rock: S => world(S, 'rock', { clouds: .25, air: { colour: '#b08a68', thick: .7, haze: .5 } }), ice: S => world(S, 'ice', { clouds: .2 }), gas: S => world(S, 'gas'), storm: S => world(S, 'storm', { clouds: .75 }),
    night: S => world(S, 'ocean', { clouds: .35, lights: 1, sun: [-.8, .1, -.75] }),
    limb: S => world(S, 'ocean', { clouds: .5, radius: 88, at: [0, -70, -76], fov: 50, y: 24 }),
    nebula: S => { COSMOS.space(S, { nebula: q.get('sky') || 'teal', sun: { at: [-.6, .35, -.6] } }); cam(S, [0, 0, 0], [.2, .1, -1], 60); },
    rocks: S => { COSMOS.space(S, { nebula: q.get('sky') || 'gold', sun: { at: [-.8, .4, -.1] }, light: { key: 3, fill: .3, size: 600 } }); S.rocks = COSMOS.asteroids(S, { n: 900, shape: { kind: 'shell', r: [160, 4200], flat: .3 }, size: [3, 95], shadow: true, keep: (x, y, z, r) => Math.hypot(x, y, z - 700) > 120 + r }); cam(S, [0, 40, 700], [-60, 0, 0], 52); },
    down: async S => { await land(S); COSMOS.approach(S, { planet: { surface: 'storm', clouds: .8, seed: 5 }, space: { nebula: 'violet' }, cloud: '#aab4ba', ...JSON.parse(q.get('way') || '{}') }); },
    passage: S => { // no air: from far off, through a hole in a block of rock, into a room
      COSMOS.space(S, { nebula: 'gold', sun: { at: [-.7, .4, .6] }, light: { key: 2.6, size: 900 } }); const rock = new T.Mesh(COSMOS.rock(4, 5), COSMOS.rockMaterial({})); rock.scale.setScalar(900); rock.position.z = -900; S.add(rock); const tube = new T.Mesh(new T.CylinderGeometry(120, 160, 900, 40, 1, true), K.mat({ color: '#171615', side: T.DoubleSide, roughness: .9 })); tube.rotation.x = Math.PI / 2; tube.position.z = -260; const room = [tube]; S.add(tube); for (let i = 0; i < 9; i++) room.push(block(S, [(i % 3 - 1) * 70, -70, -420 - 60 * (i / 3 | 0)], [40, 40 + 20 * (i % 4), 40]));
      const lamp = K.lamp?.point ? K.lamp.point(S, { at: [0, 60, -380], color: '#ffb066', power: 3, far: 600 }) : null; cam(S, [30, -10, -240], [0, -40, -520], 54); COSMOS.asteroids(S, { n: 200, shape: { kind: 'shell', r: [1500, 6000], flat: .3 }, size: [8, 120] });
      S.inside = []; COSMOS.approach(S, { from: [700, 500, 9000], eye: [0, 0, 420], to: [10, 0, 60], dur: 4.6, dark: { k: .74, veil: .07 }, calls: [{ k: .74, f: on => { rock.visible = !on; for (const m of room) m.visible = on; S.inside.push(on); } }] }); void lamp; },
    stages: async S => { // one room with a window, the planet below it, and the ground
      const L = await land(S), ground = S.scene.children.filter(o => !o.isLight && !o.target); const sp = COSMOS.space(S, { keep: true, nebula: 'teal', sun: { at: [-.6, .4, .5] } }), pl = COSMOS.planet(S, { dir: [0, -.45, -1], angle: 74, surface: 'storm', clouds: .7, sun: [-.6, .4, .5] }), room = new T.Group(); S.add(room);
      for (const [p, s] of [[[0, -.1, 0], [12, .2, 9]], [[0, 3.3, 0], [12, .2, 9]], [[-6, 1.6, 0], [.2, 3.4, 9]], [[6, 1.6, 0], [.2, 3.4, 9]], [[0, .4, -4.5], [12, .8, .3]], [[0, 3, -4.5], [12, .5, .3]], [[-3, 1.6, -4.5], [.25, 2, .25]], [[3, 1.6, -4.5], [.25, 2, .25]]]) { const m = block(S, p, s); room.add(m); } room.position.y = 6000; const y = L.heightAt(0, 60), hull = block(S, [0, 6000, -60], [30, 6, 18]);
      S.stages = COSMOS.stages(S, { surface: { show: ground }, orbit: { show: [hull, sp.group, pl.mesh], exposure: 1, key: 1.1, fill: .3 }, inside: { show: [room, sp.group, pl.mesh], exposure: 1.25, key: .5, fill: .7, near: .1 } });
      S.move = S.stages.way([{ stage: 'inside', p: [2, 6001.7, 3], t: [0, 6001.3, -8], fov: 56 }, { stage: 'inside', p: [0, 6001.6, -2.6], t: [0, 6000.2, -30], fov: 54 }, { stage: 'orbit', p: [40, 6020, -10], t: [0, 5990, -90], fov: 46, veil: 'dark' }, { stage: 'orbit', p: [60, 5700, -300], t: [0, 5000, -900], fov: 46 }, { stage: 'surface', p: [120, 560, 420], t: [-60, 120, -120], fov: 50, veil: 'cloud' }, { stage: 'surface', p: [0, y + 9, 60], t: [-300, y + 34, -260], fov: 50 }]); },
  };
  async function build(S) {
    const n = q.get('show') || 'land'; S.still = +(q.get('t') || 6); await (shows[n] || shows.land)(S); S.showing = n;
  }
  SC.cosmos = { at: [51.483, -.0055], when: { at: [51.483, -.0055], tz: 'Europe/London', date: '2014-08-01', hour: 12, weather: 'clear' }, r: 4000, sky: 0, bare: true, away: true, build, shows: Object.keys(shows) };
})();
