// 616 | the armor library's suits of the House Party Protocol (Iron Man 3, 2013). Load after core/armor.js and core/armor-expo.js, whose plate
// tools they use; it adds entries to ARMOR.SUITS and changes nothing in either:
//
//   mark17   Heartbreaker      red and gold, a chest light twice the usual size
//   mark33   Silver Centurion  red with a silver face, pointed shoulders, chevrons down the belly
//   mark35   Red Snapper       a rescue suit: a heavy red chest, pistons in the flanks, and claws on long arms in place of hands
//   mark39   Starboost         white over dark grey, a gold face
//   mark40   Shotgun           bare blue-grey steel from head to foot
//
//   ARMOR.build(S, 'mark17', { x, y, z, ry, scale, pose })     and everything else core/armor.js does with a suit: pose, ground, figure, nodes
//
// Where they come from: all are the library's Mark III (its joints, limbs, helmet and boots) with their own paint, light and plates.
// Sources. The upper halves: Marvel's own named pictures of the five, from the film's page, reprinted by BuzzFeed on 4 May 2013 ("The Secrets of the
// Iron Man Suits"). SURE. The legs: a uniform set of full-length pictures of all the suits on the Marvel Cinematic Universe fan wiki (IM Armor Mark
// XVII and so on, November 2013), which agrees with Marvel's in the upper halves but does not say where it comes from. LIKELY. The backs are in neither:
// they follow the front's colours. A GUESS.
// Not as in the film: the helmets are the Mark III's shape. The plates are fewer and simpler, and there are no markings. The Red Snapper is not as
// broad as it should be. No suit is damaged or scuffed.
(() => {
  'use strict';
  const PI = Math.PI, SIDES = [-1, 1], T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), { PAINT, start, turn, dresser, lamp, front, box, tube, once, pack } = ARMOR.EXPO.kit, P = c => [c, .37, .74], RY = .45;
  const paint = (suit, o) => { const q = {}; for (const k in o) q[k] = P(o[k]); PAINT[suit] = { seam: P('#0f1114'), dark: P('#2b2e33'), ...q }; };

  // ---------- parts the suits share
  const flat = (key, pts, d, b = .003) => once(key, () => { const s = new T.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1 }); });
  // the light in the chest: a disc, or a plate narrower at its foot, in a frame that reaches back into the breast. off: how far the breast stands out there
  function light(D, fig, suit, { r, w, h, foot = 1, frame = 'dark', c = '#eaf5ff', off = .02, y = RY }) {
    const p = CH.surface(fig, 0, y, off), z = p.z ?? p[2], to = D.r.trunk, L = lamp(suit, c, 3);
    if (r) { D.put(to, tube(r * 1.34, r * 1.26, .07, 32), frame, [0, y, z - .024]); D.put(to, once('party rim' + r, () => new T.TorusGeometry(r * 1.14, r * .09, 8, 36)), 'steel', [0, y, z + .012]); D.put(to, tube(r, r * .96, .014, 32), L, [0, y, z + .011]).castShadow = false; return; }
    const pts = k => { const a = w / 2 + k, b = w * foot / 2 + k, q = h / 2 + k, e = Math.min(w, h) * .2; return [[-b + e, -q], [b - e, -q], [b, -q + e], [a, q - e], [a - e, q], [-a + e, q], [-a, q - e], [-b, -q + e]]; };
    D.put(to, flat(`party frame${[w, h, foot]}`, pts(.014), .06), frame, [0, y, z - .054]); D.put(to, flat(`party light${[w, h, foot]}`, pts(0), .01), L, [0, y, z + .003]).castShadow = false;
  }
  // plates down the belly, each lapping the next, lower in the middle by `dip`
  const belly = (D, tags, { n = 4, top = .31, step = .06, half = .52, dip = -.014, off = .016 } = {}) => { for (let i = 0; i < n; i++) D.trunk(tags[i % tags.length], [-half, half], [top - (i + 1) * step + .008, top - i * step], off, { dip }); };
  const flanks = (D, tag, seam = true) => { if (seam) D.pair('seam', [.54, 1.8], [.08, .325], .003); D.pair(tag, [.66, 1.7, .78, 1.6], [.1, .31], .013); };
  function back(D, tag, spine, low = tag) { D.pair(tag, [1.7, 2.92, 1.66, 2.86], [.34, .555], .02); for (let i = 0; i < 6; i++) D.trunk(i % 2 ? spine : 'dark', [PI - .12, PI + .12], [.1 + i * .074, .162 + i * .074], .022); D.pair(low, [2.0, 2.94], [.1, .32], .013); }
  const each = (D, f, g, h) => { const r = D.r; r.arms.forEach((a, i) => { const s = SIDES[i], U = D.limb(a.shoulder, a.elbow), E = D.limb(a.elbow, a.hand); f(U, E, s, s * PI / 2, U.L, E.L, a); }); r.legs.forEach((l, i) => { const G = D.limb(l, r.knees[i]); g(G, SIDES[i], G.L); }); r.knees.forEach((n, i) => { const G = D.limb(n, r.feet[i]); h(G, SIDES[i], G.L); }); };
  // a shoulder: a shell over the joint, a cap on the top of it, and a point that stands up and out from it
  const shoulder = (D, U, m, tag, trim, point) => { D.wrap(U, tag, m, 1.4, [-.1, .07], [.138, .144], [.108, .114], .02, { narrow: .76, belly: .012, edge: .014 }); D.wrap(U, tag, m, PI * .999, [.045, .125], [.115, .117], [.03, .03], .012, { belly: .014 }); D.wrap(U, trim, m, 1.25, [-.14, -.106], [.116, .122], [.124, .13], .014); if (point) D.put(U, flat('party point', [[-.075, 0], [.075, 0], [.05, .07], [-.05, .07]], .02), tag, [Math.sign(m) * .13, .045, 0], [0, Math.sign(m) * PI / 2, 0]).rotation.z = 0; };

  const make = (suit, colours, table, dress) => { paint(suit, colours); return (S, pose) => { const fig = start(S, pose, suit, turn(table)), D = dresser(fig, suit); dress(D, fig); return pack(fig, true); }; };
  const all = (t, o = {}) => { const q = {}; for (const j of ['body', 'trunk', 'shoulder', 'elbow', 'thigh', 'knee', 'foot']) q[j] = { red: t, gold: t, deep: t, sheet: t, badge: t, trim: t, ...o[j] }; for (const j of ['head', 'hand']) q[j] = { red: t, ...o[j] }; return q; };

  const SUITS = {
    mark17: ['Heartbreaker', { red: '#8c1119', gold: '#b98f45', steel: '#8b9096', silver: '#aeb3b8' }, all('red', { trunk: { red: 'red', gold: 'dark', trim: 'dark' }, head: { gold: 'gold' }, shoulder: { red: 'silver', gold: 'silver', trim: 'silver', badge: 'gold' }, elbow: { gold: 'gold', badge: 'gold', trim: 'silver' }, knee: { badge: 'gold', trim: 'silver' }, foot: { sheet: 'red', badge: 'gold' } }), (D, fig) => {
      // gold from the breast to the belt, narrowing; dark works either side of it and two steel bars from the light up to the shoulders
      D.pair('dark', [.9, 1.5, .8, 1.25], [.35, .55], .012); D.trunk('gold', [-1.0, 1.0, -.86, .86], [.345, .53], .022, { edge: .018 }); D.trunk('gold', [-.6, .6, -.94, .94], [.2, .338], .02, { dip: -.012 }); D.trunk('gold', [-.46, .46, -.58, .58], [.085, .192], .016); D.pair('red', [.62, 1.6, .98, 1.5], [.09, .3], .014);
      D.pair('steel', [.34, .62, .52, .8], [.5, .606], .036, { edge: .008 }); D.pair('seam', [.42, .54, .6, .72], [.51, .598], .04, { edge: .004 }); D.pair('red', [.9, 1.3, .8, 1.15], [.51, .58], .022); back(D, 'red', 'steel', 'dark'); light(D, fig, 'mark17', { r: .078, off: .022, y: .44 });
      each(D, (U, E, s, m, u, L) => { shoulder(D, U, m, 'red', 'silver', true); D.wrap(U, 'dark', m, 1.2, [-u * .84, -.15], [.084, .09], [.1, .106], .01); D.wrap(E, 'red', m, 1.0, [-L * .9, -L * .2], [.1, .098], [.1, .098], .014, { edge: .01 }); for (const y of [.36, .62]) D.wrap(E, 'gold', m, 1.05, [-L * (y + .1), -L * y], [.114, .113], [.114, .112], .008, { edge: .005 }); },
        (G, s, L) => { D.wrap(G, 'red', s * .1, .7, [-L * .84, -L * .2], [.098, .107], [.117, .124], .012, { narrow: 1.1 }); D.wrap(G, 'silver', s * 1.35, .24, [-L * .82, -L * .24], [.1, .108], [.116, .122], .01, { edge: .006 }); },
        (G, s, L) => { D.wrap(G, 'silver', 0, .5, [-L * .22, -L * .04], [.1, .098], [.11, .112], .014, { edge: .008 }); D.wrap(G, 'gold', 0, .62, [-L * .74, -L * .24], [.094, .104], [.104, .112], .014, { narrow: 1.2, edge: .01 }); D.wrap(G, 'gold', 0, .8, [-L * 1.02, -L * .86], [.098, .096], [.112, .108], .012); });
    }],
    mark33: ['Silver Centurion', { red: '#93201a', silver: '#b3b8bd', steel: '#7c8187' }, all('red', { trunk: { gold: 'dark', trim: 'dark' }, head: { gold: 'silver' }, shoulder: { red: 'silver', gold: 'silver' }, elbow: { badge: 'silver' }, thigh: { gold: 'red' }, knee: { badge: 'steel', trim: 'steel' } }), (D, fig) => {
      D.trunk('red', [-1.2, 1.2, -1.0, 1.0], [.35, .54], .02, { edge: .02 }); D.pair('red', [.18, .9, .3, .74], [.545, .604], .03); D.pair('silver', [.3, .5, .34, .5], [.556, .59], .038, { edge: .005 }); belly(D, ['red'], { n: 4, half: .8, dip: -.036, top: .335 }); for (let i = 0; i < 4; i++) D.trunk('seam', [-.82, .82], [.279 - i * .06, .287 - i * .06], .012, { dip: -.036 });
      for (let i = 0; i < 3; i++) D.pair('steel', [.86, 1.5, .8, 1.42], [.13 + i * .066, .158 + i * .066], .016, { edge: .006 }); back(D, 'red', 'steel'); light(D, fig, 'mark33', { w: .1, h: .066, foot: .56, off: .016, frame: 'steel' });
      each(D, (U, E, s, m, u, L) => { shoulder(D, U, m, 'red', 'red', true); D.wrap(U, 'silver', m, .9, [-u * .82, -.15], [.084, .092], [.1, .106], .01); D.wrap(U, 'dark', m, .2, [-u * .8, -.155], [.096, .103], [.11, .116], .006, { edge: .004 }); D.wrap(E, 'red', m, 1.1, [-L * .92, -L * .16], [.1, .1], [.1, .1], .014, { edge: .012 }); D.wrap(E, 'silver', m, .22, [-L * .84, -L * .3], [.114, .114], [.112, .112], .008, { edge: .005 }); },
        (G, s, L) => { D.wrap(G, 'red', s * .1, .66, [-L * .9, -L * .16], [.099, .108], [.118, .125], .012); for (const q of [.5, 1.2]) D.wrap(G, 'steel', s * q, .09, [-L * .8, -L * .24], [.112, .12], [.128, .134], .005, { edge: .003 }); },
        (G, s, L) => { D.wrap(G, 'red', 0, .8, [-L * .94, -L * .08], [.096, .1], [.108, .114], .013); D.wrap(G, 'steel', 0, .1, [-L * .84, -L * .3], [.108, .112], [.12, .126], .006, { edge: .004 }); });
    }],
    mark35: ['Red Snapper', { red: '#861319', gold: '#a67f42', silver: '#aab0b5', steel: '#767b81', brown: '#6f5936' }, all('red', { trunk: { red: 'dark', gold: 'dark', trim: 'dark' }, body: { red: 'red' }, head: { gold: 'gold' }, shoulder: { red: 'dark', gold: 'dark', trim: 'dark', badge: 'gold' }, elbow: { red: 'dark', gold: 'dark', sheet: 'dark', trim: 'dark', badge: 'steel' }, hand: { red: 'dark' }, knee: { badge: 'steel', trim: 'brown' }, foot: { badge: 'brown', trim: 'steel' } }), (D, fig) => {
      const r = D.r; D.trunk('red', [-1.32, 1.32, -1.06, 1.06], [.33, .56], .05, { edge: .03 }); D.trunk('red', [-.4, .4, -.32, .32], [.33, .54], .062, { edge: .016 }); D.pair('red', [.06, 1.1, .06, .84], [.562, .625], .045); D.trunk('red', [-.46, .46, -.56, .56], [.2, .32], .02); D.trunk('red', [-.36, .36, -.44, .44], [.085, .192], .016); back(D, 'red', 'steel', 'dark');
      // pistons from the breast to the hips, three rods at each shoulder
      for (const s of SIDES) { for (const [a, x0, x1] of [[0, .15, .105], [1, .19, .145]]) { const A = V(s * x0, .33, .13 - a * .06), B = V(s * x1, .06, .13 - a * .05), d = B.clone().sub(A), L = d.length(), g = new T.Group(); g.position.copy(A); g.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize()); r.trunk.add(g); D.put(g, tube(.017, .017, L * .55, 12), 'steel', [0, 0, L * .28]); D.put(g, tube(.01, .01, L * .5, 10), 'silver', [0, 0, L * .75]); } for (let i = 0; i < 3; i++) D.put(r.trunk, tube(.013, .013, .09, 10), 'steel', [s * .19, .5 + i * .03, .15 - i * .012], [0, s * 1.15, 0]); }
      light(D, fig, 'mark35', { w: .05, h: .1, off: .056, frame: 'silver', y: .455 });
      r.arms.forEach(a => { for (const h of [a.hand, a.palm]) h?.traverse(o => { if (o.isMesh) o.visible = false; }); });
      each(D, (U, E, s, m, u, L) => { shoulder(D, U, m, 'red', 'steel', false); D.wrap(U, 'gold', m, .32, [-.04, .06], [.162, .156], [.13, .13], .01, { edge: .006 });
        // the arm: a steel drum, a red cuff, three rods, and a red dome with four claws
        D.wrap(E, 'silver', 0, PI * .999, [-L * .62, -L * .02], [.112, .108], [.112, .108], .012); D.wrap(E, 'red', 0, PI * .999, [-L * .84, -L * .62], [.1, .118], [.1, .118], .012); for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; D.put(E, tube(.011, .011, L * .62, 10), 'silver', [Math.sin(a) * .06, -L * 1.13, Math.cos(a) * .06], [PI / 2, 0, 0]); }
        D.put(E, once('party dome', () => new T.SphereGeometry(.098, 22, 10, 0, PI * 2, 0, PI / 2)), 'red', [0, -L * 1.5, 0]); D.put(E, tube(.098, .08, .035, 22), 'steel', [0, -L * 1.5 - .017, 0], [PI / 2, 0, 0]);
        for (let i = 0; i < 4; i++) { const g = new T.Group(); g.rotation.y = PI / 4 + i * PI / 2; g.position.set(0, -L * 1.5 - .02, 0); E.add(g); D.put(g, box(.03, .1, .026, .006), 'silver', [0, -.035, .088], [-.42, 0, 0]); D.put(g, box(.026, .1, .02, .005), 'silver', [0, -.12, .09], [.42, 0, 0]); } },
        (G, s, L) => { D.wrap(G, 'red', s * .15, .95, [-L * .84, -L * .16], [.102, .112], [.12, .128], .022, { edge: .014 }); D.wrap(G, 'steel', s * 1.5, .3, [-L * .8, -L * .3], [.108, .116], [.118, .124], .01, { edge: .006 }); },
        (G, s, L) => { D.wrap(G, 'brown', 0, .6, [-L * .42, -L * .04], [.106, .104], [.116, .12], .018, { narrow: .8, edge: .01 }); D.wrap(G, 'red', 0, 1.0, [-L * .94, -L * .42], [.106, .112], [.118, .124], .018, { edge: .014 }); });
    }],
    mark39: ['Starboost', { white: '#c9c8c2', grey: '#4a4a4b', gold: '#b48a3e', steel: '#8b8e91' }, all('white', { trunk: { red: 'grey', gold: 'white', sheet: 'white', trim: 'grey' }, body: { red: 'white' }, head: { gold: 'gold', red: 'white' }, hand: { red: 'white' }, shoulder: { red: 'dark', gold: 'dark', badge: 'grey', trim: 'white' }, elbow: { badge: 'gold', trim: 'white' }, thigh: { red: 'white', gold: 'white' }, knee: { badge: 'grey', trim: 'grey' }, foot: { sheet: 'grey', badge: 'white' } }), (D, fig) => {
      // a dark breast with white round it like a harness, dark ribs down the belly
      D.trunk('grey', [-.86, .86, -.7, .7], [.36, .535], .02, { edge: .016 }); D.pair('white', [.88, 1.4, .7, 1.24], [.36, .56], .026, { edge: .014 }); D.pair('white', [.12, .84, .16, .66], [.54, .606], .034); D.pair('white', [.0, 1.3], [.325, .358], .022, { dip: -.01, edge: .008 }); belly(D, ['grey', 'dark'], { n: 4, half: .66, dip: -.012 }); D.pair('white', [.74, 1.7, .9, 1.6], [.09, .32], .015);
      for (const s of SIDES) { D.put(D.r.trunk, box(.085, .05, .13, .014), 'white', [s * .14, .625, .06], [.35, 0, -s * .2]); D.put(D.r.trunk, box(.05, .024, .01, .004), 'seam', [s * .142, .605, .124], [.35, 0, -s * .2]); } back(D, 'white', 'steel', 'grey'); light(D, fig, 'mark39', { w: .072, h: .048, foot: .5, off: .016, frame: 'white' });
      each(D, (U, E, s, m, u, L) => { shoulder(D, U, m, 'white', 'white', false); D.wrap(U, 'grey', m, .5, [-.06, .035], [.162, .168], [.146, .152], .008, { belly: .008, edge: .004 }); for (let i = 0; i < 3; i++) D.wrap(U, 'dark', m, 1.4, [-.19 - i * .034, -.162 - i * .034], [.088, .09], [.104, .106], .01, { edge: .006 }); D.wrap(E, 'gold', m, 1.1, [-L * .16, -L * .04], [.09, .088], [.092, .09], .012, { edge: .006 }); D.wrap(E, 'white', m, 1.3, [-L * .96, -L * .18], [.094, .102], [.094, .1], .014, { edge: .012 }); },
        (G, s, L) => { D.wrap(G, 'grey', s * .1, .62, [-L * .86, -L * .16], [.099, .108], [.118, .125], .011, { narrow: 1.15 }); D.wrap(G, 'gold', -s * .5, .07, [-L * .9, -L * .5], [.104, .108], [.122, .126], .01, { edge: .004 }); },
        (G, s, L) => { D.wrap(G, 'white', 0, .8, [-L * .44, -L * .04], [.102, .1], [.112, .114], .016, { edge: .012 }); D.wrap(G, 'seam', 0, .24, [-L * .34, -L * .28], [.118, .117], [.13, .13], .004, { edge: .002 }); D.wrap(G, 'grey', 0, .66, [-L * .94, -L * .47], [.096, .102], [.108, .112], .013, { edge: .01 }); });
    }],
    mark40: ['Shotgun', { steel: '#6d7884', light: '#8e99a5', deep: '#3a424c', grey: '#535d68' }, all('steel', { trunk: { red: 'steel', gold: 'deep', trim: 'deep' }, head: { red: 'steel', gold: 'light' }, hand: { red: 'dark' }, shoulder: { red: 'light', gold: 'light', trim: 'deep', badge: 'light' }, elbow: { badge: 'deep', trim: 'light' }, thigh: { red: 'steel', gold: 'grey' }, knee: { trim: 'light', badge: 'deep' }, foot: { sheet: 'deep', badge: 'steel' } }), (D, fig) => {
      // two long lapels that meet under the light, a collar that stands up beside the neck, ribs under them
      D.pair('light', [.1, .8, .16, .72], [.33, .57], .024, { edge: .014 }); D.pair('grey', [.82, 1.36, .74, 1.2], [.35, .55], .016); D.pair('deep', [.3, 1.1, .3, .86], [.575, .63], .03); belly(D, ['steel', 'grey'], { n: 4, half: .5, dip: -.006 }); D.pair('light', [.6, 1.5, .8, 1.4], [.1, .32], .02, { edge: .014 }); back(D, 'steel', 'deep', 'grey'); light(D, fig, 'mark40', { w: .042, h: .07, foot: .7, off: .022, frame: 'deep' });
      each(D, (U, E, s, m, u, L) => { shoulder(D, U, m, 'steel', 'deep', true); D.wrap(U, 'light', m, 1.0, [-u * .84, -.15], [.084, .092], [.1, .106], .012); D.wrap(E, 'steel', m, 1.3, [-L * .96, -L * .12], [.108, .1], [.106, .1], .016, { edge: .014 }); D.wrap(E, 'light', m, .3, [-L * .88, -L * .24], [.124, .116], [.12, .114], .007, { edge: .005 }); },
        (G, s, L) => { D.wrap(G, 'steel', s * .1, .7, [-L * .88, -L * .16], [.099, .108], [.118, .125], .012, { edge: .01 }); D.wrap(G, 'light', s * .9, .16, [-L * .8, -L * .22], [.112, .12], [.128, .134], .006, { edge: .004 }); },
        (G, s, L) => { D.wrap(G, 'grey', 0, .6, [-L * .4, -L * .04], [.102, .1], [.112, .116], .014); D.wrap(G, 'light', 0, .84, [-L * .96, -L * .4], [.106, .104], [.118, .114], .015, { edge: .012 }); });
    }],
  };
  for (const k in SUITS) { const [name, colours, table, dress] = SUITS[k]; ARMOR.SUITS[k] = { label: `Iron Man, Mark ${k.slice(4)}, ${name}`, family: 'articulated', make: make(k, colours, table, dress), poses: {} }; }
})();
