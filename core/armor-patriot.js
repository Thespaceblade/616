// 616 | the armor library's Iron Patriot, the War Machine suit in red, white and blue (Iron Man 3, 2013). Load after core/armor.js and
// core/armor-expo.js, whose plate tools it uses; it adds one entry to ARMOR.SUITS and changes nothing in either:
//
//   ARMOR.build(S, 'patriot', { x, y, z, ry, scale, pose })    and everything else core/armor.js does with a suit: pose, ground, figure, nodes
//   ARMOR.SUITS.patriot.own.<name>                             its poses, as objects for ARMOR.pose: hung, march
//   fig.userData.cannon                                        the shoulder cannon, to turn about its own y and x. Its muzzle is the node gun_shoulder
//
// Where it comes from: the War Machine of core/armor-expo.js, which is the library's Mark III under heavier plates; the build is that one, the plates,
// the paint and the cannon are its own. Which part is which colour is read from film pictures (Luma's close shot in fxguide's article, the portrait in
// BuzzFeed's, both May 2013) and, for the back and the legs, which those do not show, from the licensed Hot Toys figure and bust.
// Not as in the film: the helmet is the Mark III's shape and does not open. The plates are fewer and simpler. No lettering, unit numbers or roundels
// are drawn. The guns on the forearms are closed in their cases. The hands stay half open.
(() => {
  'use strict';
  const PI = Math.PI, SIDES = [-1, 1], name = s => (s < 0 ? 'right' : 'left'), T = THREE, { PAINT, start, dresser, lamp, front, box, tube, once, pack } = ARMOR.EXPO.kit, P = (c) => [c, .37, .74];
  PAINT.patriot = { red: P('#8f1420'), gold: P('#b9bec4'), deep: P('#122a49'), blue: P('#1b3f66'), silver: P('#a4aab1'), steel: P('#6d747b'), seam: P('#0e1014'), gun: P('#2a2d31') };
  // what each joint's red, gold and dark red become. sheet, badge, trim: the same three on the Mark III's added plates
  const TURN = { body: { red: 'blue' }, trunk: { red: 'blue', gold: 'red', sheet: 'blue', trim: 'red' }, head: { red: 'blue', gold: 'silver' }, shoulder: { red: 'red', gold: 'red', sheet: 'blue', trim: 'silver', badge: 'red' }, elbow: { red: 'blue', gold: 'silver', sheet: 'blue', trim: 'silver', badge: 'red' }, thigh: { red: 'blue', gold: 'blue' }, knee: { red: 'blue', gold: 'silver', sheet: 'blue', trim: 'blue', badge: 'silver' }, foot: { red: 'blue', gold: 'blue', sheet: 'blue', badge: 'red', trim: 'deep' } };

  // a five-pointed star, one point up. The light covers its middle
  const star = (R, d) => once('star' + R, () => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, q = i % 2 ? R * .46 : R; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 1 }); });
  const plate = (w, h, c, d) => once(`plate${[w, h, c]}`, () => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.lineTo(x, -y + c); s.lineTo(x, y - c); s.lineTo(x - c, y); s.lineTo(-x + c, y); s.lineTo(-x, y - c); s.lineTo(-x, -y + c); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); });   // corners cut

  function cannon(D) {
    const g = new T.Group(); g.name = 'shoulder cannon'; g.position.set(-.2, .64, -.13); D.r.trunk.add(g);
    D.put(g, box(.07, .16, .06, .01), 'red', [0, -.02, -.02], [-.35, 0, 0]); D.put(g, tube(.036, .036, .09, 18), 'silver', [0, .075, 0], [0, PI / 2, 0]); D.put(g, tube(.022, .022, .1, 14), 'red', [0, .075, 0], [0, PI / 2, 0]);
    const h = new T.Group(); h.name = 'cannon'; h.position.set(0, .155, 0); g.add(h); D.put(h, box(.07, .06, .1, .008), 'steel', [0, -.045, 0]); D.put(h, box(.125, .07, .3, .014), 'gun', [0, .02, .02]); D.put(h, box(.1, .02, .2, .006), 'red', [0, .06, 0]);
    for (const s of SIDES) { D.put(h, tube(.031, .031, .1, 6), 'gun', [s * .033, .02, .2]); D.put(h, tube(.02, .02, .006, 6), 'seam', [s * .033, .02, .2505]); } for (let i = 0; i < 4; i++) D.put(h, box(.13, .006, .014, .002), 'steel', [0, .02 + .02, -.09 + i * .05]);
    D.node('gun_shoulder', h, [0, .02, .26], [0, 0, 1]); return h;
  }

  function patriot(S, pose) {
    let J; const joint = o => { if (!J) { let f = o; while (!f.rig) f = f.parent; const r = f.rig; J = new Map([[r.body, 'body'], [r.trunk, 'trunk'], [r.head, 'head']]); r.arms.forEach(a => { J.set(a.shoulder, 'shoulder'); J.set(a.elbow, 'elbow'); J.set(a.hand, 'hand'); }); r.legs.forEach(l => J.set(l, 'thigh')); r.knees.forEach(k => J.set(k, 'knee')); r.feet.forEach(k => J.set(k, 'foot')); } let j = o.parent; while (j && !J.has(j)) j = j.parent; return J.get(j); };
    const fig = start(S, pose, 'patriot', (o, tag) => TURN[joint(o)]?.[/sheet/.test(o.material.name || '') ? { red: 'sheet', gold: 'badge', deep: 'trim' }[tag] : tag] || tag), D = dresser(fig, 'patriot'), r = D.r;
    // helmet: silver over the crown, a blue stripe down it edged in red
    D.crown('silver', .084, [.98, 2.3], .006); D.crown('red', .046, [.94, 2.36], .011); D.crown('deep', .036, [.98, 2.42], .016);
    // breast: one blue plate, red down its sides, red blocks with silver on them at the collar
    D.trunk('blue', [-1.2, 1.2, -1.0, 1.0], [.33, .545], .024, { edge: .022 }); D.pair('red', [1.18, 1.42, .98, 1.2], [.35, .55], .016); D.pair('red', [.34, .74, .3, .62], [.55, .604], .024); D.pair('silver', [.4, .62, .36, .54], [.56, .597], .032, { edge: .006 }); D.pair('seam', [.0, 1.36], [.312, .332], .004);
    // belly: silver, red, silver, each lapping the next; the ribs behind them blue with a silver vent
    D.trunk('blue', [-.36, .36, -.44, .44], [.286, .33], .022); D.trunk('silver', [-.56, .56, -.62, .62], [.226, .29], .017, { dip: -.008 }); D.trunk('red', [-.54, .54, -.6, .6], [.152, .222], .021, { dip: -.008 }); D.trunk('silver', [-.46, .46], [.085, .148], .016, { dip: -.008 });
    D.pair('blue', [.72, 1.7, .78, 1.6], [.1, .3], .014); D.pair('silver', [.9, 1.3], [.225, .305], .03, { edge: .012 }); D.pair('seam', [1.02, 1.2], [.24, .29], .034, { edge: .004 }); D.pair('red', [.64, .74], [.09, .3], .012, { edge: .004 });
    // back: blue, under a silver yoke with a red edge that comes to a point
    D.pair('blue', [1.6, 3.1, 1.6, 3.1], [.3, .5], .016); D.pair('blue', [1.7, 3.1], [.09, .29], .012); D.pair('red', [2.0, PI, 1.96, PI], [.425, .475], .024, { edge: .006 }); D.pair('silver', [2.0, PI, 1.96, PI], [.478, .55], .028); D.trunk('deep', [PI - .1, PI + .1], [.1, .42], .02);
    // the star, and the light in the middle of it
    { const z = front(fig, .025); D.put(r.trunk, star(.102, .008), 'silver', [0, .45, z - .004]); D.put(r.trunk, plate(.104, .072, .018, .01), 'red', [0, .45, z + .002]); D.put(r.trunk, plate(.09, .058, .015, .01), lamp('patriot', '#f3f8ff', 3), [0, .45, z + .005]).castShadow = false; }
    fig.userData.cannon = cannon(D);
    r.arms.forEach((a, i) => { const s = SIDES[i], U = D.limb(a.shoulder, a.elbow), E = D.limb(a.elbow, a.hand), m = s * PI / 2, L = E.L;
      D.wrap(U, 'blue', m, 1.4, [-.12, .07], [.142, .146], [.112, .118], .024, { narrow: .75, belly: .014, edge: .016 }); D.wrap(U, 'silver', m * .42, .3, [-.07, .05], [.158, .15], [.148, .138], .01, { edge: .006 }); D.wrap(U, 'red', m * .16, .17, [-.06, .05], [.158, .15], [.148, .138], .01, { edge: .006 });
      D.wrap(U, 'red', m, 1.5, [-U.L * .84, -.15], [.09, .096], [.108, .114], .014); D.wrap(U, 'silver', m, 1.5, [-.148, -.128], [.11, .114], [.114, .118], .014, { edge: .005 });
      // the gauntlet: blue, with the silver case of the wrist gun on its outside
      D.wrap(E, 'blue', m, 1.2, [-L * .92, -L * .18], [.104, .1], [.102, .1], .014, { edge: .012 }); D.put(E, box(.034, L * .72, .085, .01), 'silver', [s * .135, -L * .58, 0]); D.put(E, box(.03, .07, .05, .008), 'red', [s * .158, -L * .42, 0]); D.put(E, box(.036, .02, .05, .003), 'seam', [s * .135, -L * .945, 0]); D.node('gun_' + name(s), E, [s * .135, -L, 0], [0, -1, 0]); });
    r.legs.forEach((l, i) => { const s = SIDES[i], G = D.limb(l, r.knees[i]), L = G.L;
      // thigh: blue over the hip, one long silver plate below it, red down its outside
      D.wrap(G, 'silver', s * .12, .72, [-L * .8, -L * .26], [.095, .103], [.114, .12], .012, { edge: .01 }); D.wrap(G, 'blue', s * .3, .95, [-L * .27, -L * .02], [.116, .12], [.122, .126], .014); D.wrap(G, 'red', s * 1.1, .2, [-L * .78, -L * .3], [.098, .106], [.116, .122], .014, { edge: .006 }); D.wrap(G, 'blue', 0, .8, [-L * .97, -L * .81], [.09, .094], [.112, .114], .014, { edge: .01 }); });
    r.knees.forEach((n, i) => { const G = D.limb(n, r.feet[i]), L = G.L;
      // shin: red below the knee with a silver tongue, blue down to the boot
      D.wrap(G, 'red', 0, .92, [-L * .36, -L * .08], [.104, .1], [.112, .114], .014, { edge: .01, narrow: .9 }); D.wrap(G, 'silver', 0, .14, [-L * .38, -L * .1], [.118, .114], [.126, .128], .008, { edge: .005 }); D.wrap(G, 'blue', 0, 1.0, [-L * .94, -L * .38], [.096, .106], [.108, .116], .012); D.wrap(G, 'deep', 0, .7, [-L * 1.02, -L * .9], [.1, .1], [.116, .114], .016, { edge: .008 }); });
    return pack(fig, true);
  }

  // [right, left]
  const own = {
    // held up by both wrists, the legs hanging
    hung: { nod: .22, hip: [[.05, .05], [-.06, .05]], knee: [.1, .22], foot: .5, hand: [.52, .93, .04], pole: [1, .1, -.5], palm: [0, .2, 1] },
    march: { bend: .04, hip: [[-.32, .05], [.26, .05]], knee: [.12, .3], foot: [0, 0], hand: [[.38, .02, -.2], [.38, .06, .26]], pole: [1, -.2, -.8], palm: [-1, 0, 0] },
  };
  ARMOR.SUITS.patriot = { label: 'Iron Patriot', family: 'articulated', make: patriot, poses: {}, own };
})();
