// 616 | the test scene of core/forest.js, for dev/forest.html only: no event, not on the map, not in engine.js NEED.
// Each set (SETS) is one place in the same kind of wood: the mountain from the air, inside it, a clearing where a storm has been, and
// grey mannequins set down in it. What the page's address asks for goes over the set's own.
(() => {
  'use strict';
  const { T } = K, PI = Math.PI, q = new URLSearchParams(location.search), num = (k, d) => q.get(k) != null && q.get(k) !== '' ? +q.get(k) : d, V = (...a) => new T.Vector3(...a);
  const cam = (p, t, fov = 45) => ({ p, t, fov });

  // A neutral dummy, 1.8 m: rounded limbs on named joints (userData.joints, as core/forest.js describes).
  function mannequin(shade = '#8d9094') {
    const m = K.std(shade, .72), root = new T.Group(), J = {}, joint = (n, p, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return J[n] = g; }, put = (p, g, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const rod = (r, l) => new T.CapsuleGeometry(r, l - 2 * r, 6, 14), ball = r => new T.SphereGeometry(r, 18, 12); root.name = 'Mannequin';
    const body = joint('body', root, 0, .94, 0); put(body, ball(.15), 0, 0, 0, 1.08, .8, .85); const trunk = joint('trunk', body, 0, .08, 0); put(trunk, rod(.135, .5), 0, .22, 0, 1.18, 1, .78); put(trunk, rod(.055, .2), 0, .5, 0); const head = joint('head', trunk, 0, .57, .005); put(head, ball(.115), 0, .11, .01, .86, 1.12, 1);
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      const a = joint('shoulder' + s, trunk, k * .2, .4, 0); put(a, ball(.062), 0, 0, 0); put(a, rod(.047, .31), 0, -.15, 0); const e = joint('elbow' + s, a, 0, -.3, 0); put(e, ball(.044), 0, 0, 0); put(e, rod(.038, .28), 0, -.13, 0); put(e, ball(.05), 0, -.31, 0, .55, 1.35, .85);
      const h = joint('hip' + s, body, k * .092, -.03, 0); put(h, rod(.074, .47), 0, -.2, 0); const n = joint('knee' + s, h, 0, -.43, 0); put(n, ball(.06), 0, 0, 0); put(n, rod(.052, .45), 0, -.2, 0); const f = joint('foot' + s, n, 0, -.42, 0); put(f, new T.CapsuleGeometry(.042, .15, 5, 12).rotateX(PI / 2), 0, -.02, .055, 1, .9, 1);
    }
    root.userData.joints = J; return root;
  }

  const STORM = [{ at: [-4, -10], r: 24, amount: .85, dir: [-.75, -.65], mix: { snap: 1, uproot: .7, lean: .7, strip: .25 } }, { at: [13, -13], r: 12, amount: .9, scorch: .9, mix: { snap: .8, uproot: .2, lean: .5, strip: 1.2 } }];
  const DUG = [{ at: [6.5, -4.5], r: 3.1, depth: 1.05 }, { from: [2.5, 1.5], to: [-13, -11.5], w: 2.6, depth: .75 }, { at: [-6, 5.5], r: 1.5, depth: .5 }];
  const SETS = {
    mountain: { name: 'Mountain', about: 'The whole country from the air: ridge, wood, clearing, peaks. Everything beyond 240 m is one card to a tree.', forest: { moon: { dir: [-.4, .3, -.87], disc: 1.3 }, fog: { height: 4.5 } }, cam: cam([74, 74, 190], [-46, 73, -170], 52), fx: 0,
      spots: { ridge: cam([-190, 72, 60], [120, 70, -420], 42), valley: cam([30, 78, -190], [-60, -40, 420], 50), clearing: cam([10, 58, 74], [-2, 0, -14], 44) } },
    wood: { name: 'In the wood', about: 'At eye height among the trunks: moonlight in shafts, fog on the ground, ferns and fallen timber.', forest: { clearing: { at: [0, -34], r: 11 }, keep: [[0, 12, 3.4], [-3, 2, 2.6]], fog: { density: 1.15, height: 2.8 } }, cam: cam([1.5, 2.1, 14], [-3.5, 3.5, -12], 58), fx: 0,
      spots: { moon: cam([3, 1.7, 13], [-9, 9.5, -6], 62), floor: cam([-1.5, 1.15, 8], [-3.2, .25, 2.4], 48), edge: cam([2, 2.4, -24], [-14, 6, -52], 58), snow: { ...cam([1.5, 2.1, 14], [-3.5, 3.5, -12], 58), forest: { season: 'winter' } } } },
    clearing: { name: 'Damaged clearing', about: 'Broken, leaning and uprooted trees, burnt ground, a trench and craters, and the effects of core/effects.js set on them.', forest: { seed: 4, clearing: { at: [0, 0], r: 15 }, damage: STORM, ground: DUG, keep: [[8, 23, 9], [14, 12, 8]], moon: { power: .8 }, fog: { density: .45 } }, cam: cam([8, 3.6, 21], [-1.5, 3.2, -9], 56), tall: cam([4, 3.2, 21], [7, 13, -12], 76), fx: 1,
      spots: { trench: cam([6, 2.6, 6.5], [-7, -.2, -6.5], 52), crater: cam([11.5, 2.5, 3.4], [5.6, -.2, -6], 50), broken: cam([-5, 2.2, -1], [-14, 1.8, -15], 54), burnt: cam([6, 2.6, -1], [15, 3.4, -17], 54), above: cam([4, 34, 30], [0, 0, -8], 46) } },
    figures: { name: 'Placement and poses', about: 'FOREST.place with plain mannequins: stand, brace, kneel, lunge, thrown back, hover, on uneven ground.', forest: { seed: 2, clearing: { at: [0, 0], r: 15 }, ground: [{ at: [3.4, 2.4], r: 1.6, depth: .55 }], fog: { density: .7 } }, cam: cam([.6, 2.1, 12.4], [0, 1.25, 0], 44), tall: cam([0, 5.6, 13.5], [0, 1.5, 0], 50), fx: 0,
      putTall: [['kneel', -1.2, 4.2, .3], ['stand', 1.1, 4.4, -.2], ['brace', -1.3, .7, .5], ['lunge', 1.2, .4, .9], ['thrown', -1.5, -3.4, .9], ['hover', 1.4, -3.6, -.35]],
      put: [['stand', -4.9, 1.2, .25], ['brace', -3, 2, .5], ['kneel', -1.1, 1.4, .3], ['lunge', 1, 2.1, .9], ['thrown', 3.4, 2, -.9], ['hover', 5.4, .6, -.35]],
      spots: { side: cam([11.5, 1.9, 5.2], [0, 1.2, 1.2], 44), slope: { ...cam([-13.5, 3.4, -26], [-20.5, 1.7, -33], 46), put: [['stand', -19, -31, .7], ['kneel', -20.6, -32.6, 1], ['lunge', -22.4, -31.6, 1.2]], keep: [[-19, -31, 6]] }, own: { ...cam([1.4, 2, 7.4], [0, 1.05, 1.4], 40), about: 'One pose written as data in dev/forest.js, a scaled figure, and an object without joints.', put: [[{ body: [0, 20, 0], trunk: [-6, 24, 0], head: [-10, 10, 0], armL: { raise: 132, out: 14, bend: 28 }, armR: { raise: 30, out: 32, bend: 80 }, legL: { raise: 14, out: 8, bend: 10 }, legR: { raise: -8, out: 10, bend: 6 } }, -1.3, 1.6, .3], ['kneel', .3, 1.2, -.2, 1.25]], box: [1.9, -.4] } } },
  };

  // ------------------------------------------------------------------ the effects of the clearing
  const FX = {
    lightning: F => { const t = F.trees.filter(t => t.tip && t.key.startsWith('snag') && Math.hypot(t.x - 6, t.z + 15) < 20).sort((a, b) => b.h - a.h)[0] || F.trees.find(t => t.tip && Math.hypot(t.x, t.z) > 16 && t.z < -10); return F.effect('lightning', { at: t, from: FOREST_TEST.upright ? [t.x - 7, 50, t.z - 12] : [t.x - 12, 74, t.z - 26], seed: 5 }); },
    beam: F => F.effect('beam', { from: [-11.5, F.heightAt(-11.5, 2) + 1.7, 2], at: [1.8, -7.6], seed: 2 }),
    impact: F => F.effect('impact', { at: [6.5, -4.5], r: 6, seed: 3, dust: .55, ...(q.get('still') === '0' ? { every: 9 } : {}) }),
  };
  const wanted = () => (q.get('fx') ?? (FOREST_TEST.set.fx ? 'all' : 'none')).split(',').flatMap(k => k === 'all' ? Object.keys(FX) : FX[k] ? [k] : []);

  async function build(S) {
    const set = FOREST_TEST.set, one = set.spots[FOREST_TEST.spot] || {}, fo = { ...set.forest, ...one.forest };
    if (one.keep) fo.keep = [...(fo.keep || []), ...one.keep]; for (const [k, n] of [['seed'], ['size'], ['density'], ['snow'], ['undergrowth'], ['litter'], ['relief']]) if (num(k) != null) fo[k] = num(k); if (q.get('season')) fo.season = q.get('season');
    fo.fog = { ...fo.fog, ...(num('fog') != null ? { density: (fo.fog?.density ?? 1) * num('fog') } : {}), ...(num('fogheight') != null ? { height: num('fogheight') } : {}) }; if (num('moon') != null || q.get('moondir')) fo.moon = { ...(num('moon') != null ? { power: num('moon') } : {}), ...(q.get('moondir') ? { dir: q.get('moondir').split(',').map(Number) } : {}) };
    if (num('damage') != null) fo.damage = (fo.damage || []).map(d => ({ ...d, amount: d.amount * num('damage') })); FOREST_TEST.options = fo;
    // Held upright, a view may have a camera and a layout of its own (tall, putTall).
    const upright = innerWidth < innerHeight * .8, tall = upright && (one.p ? one.tall : set.tall); FOREST_TEST.upright = upright;
    const c = S.cam = { ...(tall || (one.p ? one : set.cam)) }; const F = S.forest = await FOREST.build(S, fo);
    // The places in SETS are written over the ground: 2 m is 2 m above it, wherever that is. The air views are heights as they stand.
    if (FOREST_TEST.here !== 'mountain') { const on = ([x, y, z]) => [x, y + (y < 30 ? F.heightAt(x, z) : 0), z]; c.p = on(c.p); c.t = on(c.t); }
    for (const [pose, x, z, face, scale = 1] of one.put || (tall && set.putTall) || set.put || []) F.place(mannequin(), { at: [x, z], face, pose, scale }); if (one.box) F.place(K.box(.7, .7, .7, K.std('#8d9094', .7)), { at: one.box, face: .5, tilt: 1 });
    await K.slice(); for (const k of wanted()) { FX[k](F); await K.slice(); }
    if (upright && !tall) c.fov = Math.min(80, c.fov * (one.phone || set.phone || 1.28));
    S.camPlanned = true; S.still = num('t', 6); S.stillFrom = Math.max(0, S.still - .2); S.swing = 0; S.spin = 0; S.maxPolar = PI * .62; S.camFloor = -400; S.dist = [1.5, 900]; S.near = .3; S.far = 9000;
  }

  // ------------------------------------------------------------------ the check of place(): every pose on every kind of figure given, on rough ground.
  // Each must build, bend at its joints, stand within 3 cm of the ground at its lowest vertex, hover where it should, and say nothing in the console.
  // A flat mark has no joints and lies on the ground instead: it passes as the box does.
  // keys: names CH.figure takes (dev/forest.html?check=civilian). The ordinary people of core/characters.js, in every build and dress, are the default.
  async function check(keys = ['civilian']) {
    const F = NYC.views[0].S.forest, rows = [], said = [], was = console.error; console.error = (...a) => { said.push(a.join(' ')); was(...a); };
    const spots = [[2, 3], [-7, 4], [9, -3], [-20, -22]], one = (name, make, options) => {
      const row = { name, builds: false, joints: false, stands: true, flat: false, poses: 0, worst: 0, errors: '' }; said.length = 0;
      try { let i = 0; for (const pose of Object.keys(FOREST.POSES)) { const at = spots[i++ % spots.length], what = make(), h = F.place(what, { at, face: i, pose, options }), lift = { hover: 1.6, thrown: .9 }[pose] || 0, off = Math.abs(h.gap() - lift); row.builds = true; row.flat = h.flat; if (h.posed) { row.joints = true; row.poses++; } row.worst = Math.max(row.worst, off); if (!(off < .03)) row.stands = false; h.dispose(); } } catch (e) { row.errors = String(e.message || e).slice(0, 120); }
      if (said.length) row.errors = said[0].slice(0, 120); row.pass = row.builds && row.stands && !row.errors && (row.joints || row.flat || name === 'box without joints'); row.worst = +(row.worst * 100).toFixed(2); rows.push(row);
    };
    one('mannequin', () => mannequin()); one('box without joints', () => K.box(.7, .7, .7, K.std('#888', .7))); one('flat mark', () => { const g = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(1.6, 2.4).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#222', transparent: true, opacity: .5, depthWrite: false })); g.add(m); return g; });
    if (window.CH) for (const k of keys) { if (k !== 'civilian') { one(k, () => k); continue; } one('civilian', () => k); for (const build of CH.builds) one('civilian, build ' + build, () => k, { build }); for (const outfit of ['casual', 'suit', 'crew', 'uniform', 'tactical']) one('civilian, dress ' + outfit, () => k, { outfit }); one('civilian, child size', () => k, { scale: .66 }); }
    console.error = was; return rows;
  }
  window.FOREST_TEST = { SETS, FX, set: SETS.mountain, spot: '', here: 'mountain', mannequin, check };
  SC.forestTest = { at: [46.6, 9.8], r: 600, sky: 0, bare: true, away: true, build };
})();
