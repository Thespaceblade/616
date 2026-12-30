// 616 | Randy's Donuts, Inglewood, the morning after the party: Tony Stark lies in the hole of the donut on the roof in his armor, helmet
// off, with a box of donuts. Nick Fury stands in the lot below and asks him to get out of the donut.
//   Iron Man 2 (2010)
//
// The place is districts/inglewood.js, from survey. The armor is core/armor-mark4.js on core/armor.js, Fury is core/fury.js.
// He lies as in the film's picture of him, chest to the street, and looks down at Fury over a donut with a bite out of it (in the picture that
// hand is at his glasses). Where Fury stands is judged.
// Not as in the film: his head is the site's plain one, only a finger and the thumb touch the donut, the box is plain, the sun stands just
// higher than in the picture, and nobody else is in the lot. The PR has the full table.
// SC.randys.points lists the other places to stand (core/viewpoints.js), SC.randys.spots every camera. dev/randys.html#<id> opens at one.
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = INGLEWOOD.donut;
  // Real sun at 33.96 N, 118.37 W, about 9 in the morning (PDT) on 6 April: 103 degrees east of north, 29 degrees up. The film dates
  // the morning nowhere. The picture has a lower sun; 9 was chosen because it gives clear daylight.
  const SUN = [.851, .489, .191], PRE = { tod: 'morning', weather: 'clear', look: 'midday', lit: 0, exp: 1, sky: { top: '#5d8cc0', mid: '#dfe3e2', bot: '#a7a79f', sun: SUN, sunCol: '#fff0d0', fog: '#cfd3d2', near: 400, far: 9000 }, li: { sky: '#d3e0ee', ground: '#7d7463', hemi: 1.1, sunCol: '#ffe2b8', sun: 2.8, dir: SUN } };
  // A place by the donut as he sees it: p metres along its plane to the south-west, q up from its middle, n behind it, away from the street.
  const at = (p, q, n) => D.world([-p, q, -n]).toArray();
  const FURY_AT = [5.4, 7.3], CAMS = {
    main: { p: [7.5, 4, 20.5], t: [1.1, 4.8, -.6], fov: 47 }, mainTall: { p: [8.6, 3.6, 23], t: [.9, 5.1, -.6], fov: 52 },
    donut: { p: at(-1.42, -1.17, -2.15), t: at(-.12, -1.14, 0), fov: 40 }, donutTall: { p: at(-1.35, -1.15, -2.6), t: at(-.2, -1.12, 0), fov: 64 },
    fury: { p: [7.9, 2, 11.2], t: [1.5, 4.7, 1], fov: 54 }, furyTall: { p: [7.9, 2, 11.2], t: [2.1, 4.6, 1], fov: 66 },
    back: { p: [-13, 6.2, -15], t: [0, 5.7, -.8], fov: 46 }, backTall: { p: [-14, 6.4, -16], t: [0, 5.7, -.8], fov: 56 },
    wide: { p: [20, 6, 38], t: [-2, 4.8, -5], fov: 38 }, air: { p: [-46, 34, 44], t: [8, 2, -8], fov: 48 },
  };
  const CLOSE = { site: true, orbit: { az: [-.35, .35], dist: [.75, 1.35], polar: [1.25, 1.72] }, camFloor: 6 }, POINTS = [['donut', 'In the donut', CLOSE], ['fury', 'By Fury', { orbit: { az: [-.5, .5], dist: [.7, 1.3], polar: [1.3, 2.2] }, maxPolar: 2.2 }], ['back', 'Behind the donut'], ['wide', 'Across the junction', { site: true, glide: true }], ['air', 'From above']];
  const upright = () => innerWidth < innerHeight * .8, pick = n => (upright() && CAMS[n + 'Tall']) || CAMS[n], spots = () => [{ id: '', name: 'From the street' }, ...POINTS.map(([id, name, o]) => ({ id, name, ...pick(id), ...o }))], points = () => spots().filter(p => !p.id || p.site);   // the site has these; all of them are on dev/randys.html

  // ------------------------------------------------------------------ how he lies: hips at the bottom of the hole, back against the north-east
  // side, facing the street. tilt: the whole body back; at: the hips, along the plane, up and out. The rest is a pose of core/armor.js.
  // leg: thigh forward, thigh outward, turned about its own length, knee, and the foot down and in; right, then left.
  const LIE = { at: [-.403, -1.545, .036], tilt: -.72, turn: .646, bend: .14, twist: .42, nod: .486, look: .622,
    leg: [[-1.351, -.095, 0, 1.236, .824, 0], [-.8, .54, 1.23, 1.867, .496, 0]],
    hand: [[-.025, .536, .161], [.704, .099, .218]], pole: [[.964, -1.027, .18], [.879, -.634, .628]], palm: [[-.543, .029, -.835], [-.6, -1, .2]] };
  const _y = V(0, 1, 0), _x = V(1, 0, 0), quat = (v, a) => new T.Quaternion().setFromAxisAngle(v, a);
  function place(f, L) {
    const r = f.rig; ARMOR.pose(f, { bend: L.bend, twist: L.twist, nod: L.nod, look: L.look, hand: L.hand, pole: L.pole, palm: L.palm });
    L.leg.forEach(([up, out, roll, knee, toe, turn], i) => { const s = i ? 1 : -1; r.legs[i].quaternion.copy(quat(_y, s * out)).multiply(quat(_x, up)).multiply(quat(_y, s * roll)); r.knees[i].rotation.set(knee, 0, 0); r.feet[i].rotation.set(toe, 0, s * turn); });
    f.position.set(...at(...L.at)); f.rotation.set(0, Math.atan2(-D.along.x, -D.along.z), 0); r.body.rotation.set(L.tilt, L.turn, 0, 'YXZ'); f.updateMatrixWorld(true); const h = r.legs[0].getWorldPosition(V()).add(r.legs[1].getWorldPosition(V())).multiplyScalar(.5); f.position.multiplyScalar(2).sub(h); f.updateMatrixWorld(true); return f;
  }
  function lie(S) { const f = ARMOR.SUITS.mark4.make(S, 'stand'), off = ARMOR.MARK4.bare(f); f.name = 'Tony Stark'; S.add(place(f, LIE)); eat(f); return { f, off }; }
  // The one he is eating, between the thumb and fingers of his right hand.
  // p: its middle in the palm's frame; out: from the hand to the bite, which is what he brings to his mouth; up: from the thumb to the finger.
  const HELD = { p: [-.065, -.127, .067], out: [-.4, -.4, .83], up: [.4, -.9, -.23], arc: 5.1 };
  function eat(f) {
    const d = donut('#c08345', '#5b3320', HELD.arc), h = f.rig.arms[0].palm, o = V(...HELD.out).normalize(), n = V(...HELD.up).cross(o).normalize(); d.name = 'Donut in his hand'; d.position.set(...HELD.p);
    d.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(o, n, o.clone().cross(n))).multiply(quat(_y, (HELD.arc + 2 * PI) / 2)); h.add(d); f.updateMatrixWorld(true); return d;
  }
  const BOX = [-.66, -.52, D.turn - .25];   // the box of donuts, on the donut in front of him: along, out, turned
  // The height of the donut's inner side under a place in the hole.
  function floor(p, n) { let a = -.2, b = -3.2; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; D.gap(D.world([-p, m, -n])) > 0 ? a = m : b = m; } return (a + b) / 2; }
  // Puts a thing on it, leaning with the slope by k.
  function rest(o, p, n, ry = 0, k = .5) { const q = floor(p, n), e = .05, dp = (floor(p + e, n) - floor(p - e, n)) / (2 * e), dn = (floor(p, n + e) - floor(p, n - e)) / (2 * e), up = V(...at(-dp * k, 1, -dn * k)).sub(V(...at(0, 0, 0))).normalize(); o.quaternion.setFromUnitVectors(V(0, 1, 0), up).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry)); o.position.set(...at(p, q, n)); return o; }

  // ------------------------------------------------------------------ an open box of a dozen, and donuts
  const card = () => K.std('#cbc3b2', .9, 0, { side: T.DoubleSide });
  function box() {
    const g = new T.Group(), m = card(), w = .37, d = .27, h = .07, side = (x, y, z, sx, sy, rx, ry, rz = 0) => { const o = new T.Mesh(new T.PlaneGeometry(sx, sy), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    side(0, .002, 0, w, d, -PI / 2, 0); side(0, h / 2, d / 2, w, h, 0, 0); side(0, h / 2, -d / 2, w, h, 0, 0); side(w / 2, h / 2, 0, d, h, 0, PI / 2); side(-w / 2, h / 2, 0, d, h, 0, PI / 2);
    const lid = new T.Group(); lid.position.set(0, h, -d / 2); lid.rotation.x = -.95; g.add(lid); const top = new T.Mesh(new T.PlaneGeometry(w, d), m); top.position.y = d / 2; top.castShadow = true; lid.add(top); for (const s of [-1, 1]) { const f = new T.Mesh(new T.PlaneGeometry(.06, d * .9), m); f.position.set(s * (w / 2 + .026), d / 2, .012); f.rotation.y = -s * .5; f.castShadow = true; lid.add(f); } const tip = new T.Mesh(new T.PlaneGeometry(w * .96, .06), m); tip.position.set(0, d + .026, .013); tip.rotation.x = .5; lid.add(tip);
    for (const s of [-1, 1]) { const f = side(s * (w / 2 + .045), h + .004, 0, .1, d * .86, -PI / 2, 0); f.rotation.set(-PI / 2, s * .22, 0); }
    [['#b87a3e', -.11, .05], ['#6a3d22', .0, .055], ['#c58a4c', .11, .045], ['#d7a45f', -.06, -.06], ['#e6cfae', .06, -.06]].forEach(([c, x, z], i) => { const o = donut(c, i % 2 ? '#5b3320' : null); o.position.set(x, .026, z); o.rotation.y = i; g.add(o); }); return g;
  }
  function donut(c = '#c08345', glaze, arc = 2 * PI) { const g = new T.Group(), o = new T.Mesh(new T.TorusGeometry(.031, .0185, 10, 22, arc), K.std(c, .7)); o.rotation.x = PI / 2; o.scale.z = .85; o.castShadow = o.receiveShadow = true; g.add(o); if (glaze) { const t = new T.Mesh(new T.TorusGeometry(.031, .0188, 8, 22, arc), K.std(glaze, .28)); t.rotation.x = PI / 2; t.scale.set(.985, .985, .8); t.position.y = .0035; g.add(t); }
    if (arc < 6) for (const a of [0, arc]) { const e = new T.Mesh(new T.SphereGeometry(.0182, 10, 8), K.std('#e8c98f', .9)); e.position.set(cos(a) * .031, 0, sin(a) * .031); e.scale.setScalar(.97); g.add(e); } return g; }   // arc: what is left of one with a bite out of it, crumb at both ends

  async function build(S) {
    S.key = 'randys'; S.year = 2010; S.anchors = S.anchors || {}; const c = pick('main');
    LOOK.pick(S, 'randys', { randys: PRE }); S._pre = PRE; K.sky(S, PRE.sky); K.lights(S, { ...PRE.li, size: 190 }); S.exposure = PRE.exp; await K.slice();   // core/look.js then sets the light from the hour
    const W = await INGLEWOOD.build(S); await K.slice();

    const { f: tony, off } = lie(S), stand = new T.Group(); await K.slice();
    off.name = 'Mark IV helmet'; stand.add(off); rest(stand, 0, -.6, D.turn + .25, .3); S.add(stand);
    const b = box(); b.name = 'Box of donuts'; b.scale.setScalar(.85); rest(b, ...BOX, 1); S.add(b); { const d = donut('#c08345'); rest(d, .2, -.56, 0, 1); d.position.y += .016; S.add(d); }
    { const palm = tony.getObjectByName('repulsor_right'), m = new T.Sprite(new T.SpriteMaterial({ map: K.glowTex, color: '#dff3ff', transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false })); m.scale.setScalar(.13); m.position.z = .012; if (palm && K.glowTex) palm.add(m); }

    const [fx, fz] = FURY_AT, fury = FURY.build(S, { x: fx, z: fz, y: W.H(fx, fz), ry: Math.atan2(D.mid.x - fx, D.mid.z - fz), lod: 0 }); FURY.look(fury, .5, 0); fury.rig.trunk.rotation.x = -.06; await K.slice();
    { const o = new T.Object3D(); o.name = 'Under Fury'; o.userData.feet = [new T.Box3(V(fx - .22, W.H(fx, fz), fz - .2), V(fx + .22, W.H(fx, fz) + 1, fz + .2))]; S.add(o); }

    S.anchors.tony = tony; S.anchors.fury = fury; S.labelObj('Tony Stark', tony, 1.25); S.labelObj('Nick Fury', fury, 2.15); S.label("Randy's Donuts", 0, 14, -.8);
    S.cam = { p: c.p, t: c.t, fov: c.fov }; S.camPlanned = true; S.near = .12; S.far = 26000; S.still = 1; S.swing = 0; S.spin = .15; S.maxPolar = 1.72; S.camFloor = .5; S.shadowSoft = .03; S.shadowSpan = 30;
    S.solid = (x, z) => (x > -6 && x < 4.4 && z > -14.8 && z < 3.2 ? 3.6 : 0); S.orbit = { az: [-.8, .8], dist: [.35, 2.2], polar: [.7, 1.66] };
    STK.hold(S); await K.slice();
  }
  SC.randys = { at: [33.9618, -118.37037], r: 900, sky: 0, build, bare: true, away: true, building: "Building Randy's Donuts", points, spots, lie: LIE };
})();
