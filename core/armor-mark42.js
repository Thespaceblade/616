// 616 | the armor library's Mark 42, the suit that comes to its wearer in pieces (Iron Man 3, 2013). Load after core/armor.js and
// core/armor-expo.js, whose plate tools it uses; it adds one entry to ARMOR.SUITS and changes nothing in either:
//
//   ARMOR.build(S, 'mark42', { x, y, z, ry, scale, pose })     and everything else core/armor.js does with a suit: pose, ground, figure, nodes
//   ARMOR.SUITS.mark42.own.<name>                              its poses, as objects for ARMOR.pose: guard, chain, sunk
//   ARMOR.MARK42.lights(fig, { eyes, chest, palms, boots })    false puts a light out, true lights it again
//
// Where it comes from: the Mark III of core/armor.js (its joints, limbs, helmet and boots), with the colours turned round part by part and plates
// of its own laid on. Which part is which colour is read from film pictures: the flight over the water and
// the workshop (fxguide, May 2013), the suit on the couch and in the garage (BuzzFeed, May 2013); the finishes are the ones fxguide names: brushed gold, a matte "champagne"
// metal, a slightly matte red, dark metal under them.
// Not as in the film: the helmet is the Mark III's shape. The plates are fewer and simpler, and do not come apart. No shot shows the back, so its
// plates follow the front's colours. There is no battle damage. The hands stay half open.
(() => {
  'use strict';
  const PI = Math.PI, SIDES = [-1, 1], { PAINT, start, dresser, lamp, front, box, tube, once, pack } = ARMOR.EXPO.kit, T = THREE;
  PAINT.mark42 = { gold: ['#cbb27e', .37, .74], champagne: ['#c3b698', .37, .74], red: ['#86101a', .37, .74], deep: ['#5d0a12', .37, .74], steel: ['#7f868d', .37, .74], seam: ['#101216', .37, .74] };

  function mark42(S, pose) {
    let r0; const at = o => { let j = o.parent; while (j && !r0.has(j)) j = j.parent; return r0.get(j); };
    // what each joint's red, gold and dark red become; `laid` is the figure's own surface, the rest are the Mark III's added plates
    const TURN = { body: { red: 'champagne' }, trunk: { red: 'champagne', gold: 'red', sheet: 'red' }, shoulder: { gold: 'champagne', red: 'champagne', sheet: 'gold', trim: 'champagne', badge: 'red' }, elbow: { red: 'red', trim: 'champagne' }, thigh: { gold: 'champagne', red: 'champagne' }, knee: { red: 'champagne', sheet: 'champagne', trim: 'red', gold: 'red', badge: 'gold' }, foot: { red: 'champagne', trim: 'champagne' } };
    const fig = start(S, pose, 'mark42', (o, tag) => { if (!r0) { let f = o; while (!f.rig) f = f.parent; const r = f.rig; r0 = new Map([[r.body, 'body'], [r.trunk, 'trunk'], [r.head, 'head']]); r.arms.forEach(a => { r0.set(a.shoulder, 'shoulder'); r0.set(a.elbow, 'elbow'); r0.set(a.hand, 'hand'); }); r.legs.forEach(l => r0.set(l, 'thigh')); r.knees.forEach(k => r0.set(k, 'knee')); r.feet.forEach(k => r0.set(k, 'foot')); }
      const laid = !/sheet/.test(o.material.name || ''), k = laid ? tag : { red: 'sheet', gold: 'badge', deep: 'trim' }[tag]; return TURN[at(o)]?.[k] || tag; });
    const D = dresser(fig, 'mark42'), r = D.r;
    // breast: one gold plate round the light, red corners and a red collar piece above, a dark line under
    D.trunk('gold', [-1.24, 1.24, -1.02, 1.02], [.352, .54], .016, { edge: .02 }); D.pair('red', [1.0, 1.42, .74, 1.24], [.505, .585], .024); D.trunk('red', [-.46, .46, -.78, .78], [.552, .604], .02, { dip: -.03 }); D.pair('seam', [.0, 1.34], [.334, .352], .004);
    // belly: a champagne plate that hangs from the breast, the red chevron, a smaller one below; ribs with dark metal between them in the flanks
    D.trunk('champagne', [-.52, .52, -.8, .8], [.2, .332], .018, { dip: -.012 }); D.trunk('red', [-.34, .34, -.5, .5], [.158, .192], .021, { dip: -.012 }); D.trunk('champagne', [-.3, .3, -.36, .36], [.085, .15], .016, { dip: -.01 });
    D.pair('seam', [.6, 1.75, .84, 1.75], [.08, .33], .003); for (let i = 0; i < 4; i++) D.pair(i === 1 ? 'red' : 'champagne', [.62 + i * .09, 1.5], [.09 + i * .062, .136 + i * .062], .013, { edge: .008 });
    // back: blades, a spine, the small of the back
    D.pair('gold', [1.7, 2.92, 1.66, 2.86], [.34, .56], .02); for (let i = 0; i < 6; i++) D.trunk(i % 2 ? 'steel' : 'red', [PI - .12, PI + .12], [.1 + i * .074, .162 + i * .074], .024); D.pair('champagne', [2.0, 2.94], [.1, .32], .013);
    // the light: a plain bright disc, level with the plates, in a thin dark ring
    { const z = front(fig, .015); D.put(r.trunk, tube(.066, .064, .02, 32), 'seam', [0, .45, z - .002]); D.put(r.trunk, once('mark42 rim', () => new T.TorusGeometry(.064, .0055, 8, 36)), 'steel', [0, .45, z + .008]); D.put(r.trunk, tube(.052, .05, .012, 32), lamp('mark42', '#e9f6ff', 3.2), [0, .45, z + .006]).castShadow = false; }
    r.arms.forEach((a, i) => { const s = SIDES[i], U = D.limb(a.shoulder, a.elbow), E = D.limb(a.elbow, a.hand), W = D.limb(a.elbow, a.hand), m = s * PI / 2, L = E.L;
      // shoulder: a deep gold shell in two laps with a red panel toward the neck; a champagne arm with red over the elbow
      D.wrap(U, 'gold', m, 1.4, [-.1, .066], [.134, .138], [.106, .112], .018, { narrow: .78, belly: .014 }); D.wrap(U, 'champagne', m, 1.25, [-.142, -.106], [.114, .12], [.122, .128], .014); D.wrap(U, 'red', m * .3, .36, [-.03, .07], [.148, .138], [.138, .126], .012, { edge: .008, narrow: .7 });
      D.wrap(U, 'red', m, .95, [-U.L * .84, -U.L * .62], [.078, .084], [.082, .09], .012, { narrow: .6 });
      // forearm: red, with a gold plate on the outside that narrows to the elbow, then a champagne cuff that covers the wrist
      D.wrap(E, 'gold', m, .62, [-L * .74, -L * .18], [.104, .098], [.102, .098], .014, { narrow: .4 }); D.wrap(E, 'champagne', m + s * .5, 1.5, [-L * .99, -L * .77], [.056, .086], [.058, .088], .013, { edge: .01 });
      D.put(a.palm || a.hand, box(.074, .078, .016, .006), 'champagne', [0, -.052, -.03], [.06, 0, 0]); });
    r.legs.forEach((l, i) => { const s = SIDES[i], G = D.limb(l, r.knees[i]), L = G.L;
      // thigh: one long champagne plate in front, the red diamond outside it
      D.wrap(G, 'champagne', s * .1, .72, [-L * .86, -L * .2], [.094, .102], [.113, .119], .006, { narrow: 1.15, edge: .006 });
      for (const [y0, y1, q] of [[-.6, -.4, 1], [-.8, -.6, -1]]) D.wrap(G, 'red', s * 1.36, q > 0 ? .5 : .1, [L * y0, L * y1], [.098, .104], [.114, .118], .007, { narrow: q > 0 ? .2 : 5, edge: .006 }); });
    r.knees.forEach((n, i) => { const G = D.limb(n, r.feet[i]), L = G.L;
      // red from the knee to the middle of the shin, with a gold tongue in it, champagne from there down and out over the boot
      D.wrap(G, 'red', 0, .78, [-L * .46, -L * .06], [.1, .098], [.108, .112], .011, { narrow: .8, edge: .008 }); D.wrap(G, 'gold', 0, .26, [-L * .4, -L * .16], [.112, .11], [.118, .12], .007, { narrow: .6 }); D.wrap(G, 'champagne', 0, .95, [-L * .94, -L * .49], [.094, .1], [.104, .108], .008, { edge: .008 });
      D.put(r.feet[i].children.find(c => c.name === 'boot') || r.feet[i], box(.104, .034, .1, .01), 'red', [0, .078, .148], [.3, 0, 0]); });
    return pack(fig, true);
  }

  // Lights out, for a suit without power. Each surface that glows is found by what it is.
  const OUT = {}; function lights(fig, o) { fig.traverse(m => { if (!m.isMesh) return; const on = m.userData.lit || m.material, joint = m.parent, r = fig.rig, k = joint === r.head ? 'eyes' : joint === r.trunk ? 'chest' : r.arms.some(a => a.hand === joint || a.palm === joint) ? 'palms' : r.feet.includes(joint) ? 'boots' : null; if (!k || o[k] === undefined) return; const e = on.emissive; if (!e || e.r + e.g + e.b < .5) return; m.userData.lit = on; m.material = o[k] ? on : (OUT.m ||= K.mat({ color: '#3a4247', roughness: .25, metalness: .3 })); }); return fig; }

  // [right, left]
  const own = {
    // on a broken edge: feet apart, one palm up at what is coming, the other arm out for balance
    guard: { bend: .14, twist: -.2, nod: -.1, look: .1, hip: [[.3, .16], [-.46, .16]], knee: [.3, .52], foot: [0, 0], hand: [[.56, .2, -.06], [.26, .66, .54]], pole: [[1, -.2, -.6], [1, -.9, -.2]], palm: [[-.2, -1, .2], [0, .25, 1]] },
    // the top of a chain of people: leaning forward in the air, an arm out and down to each side, legs trailing
    chain: { nod: -.6, hip: [[.06, .08], [-.05, .09]], knee: [.16, .28], foot: .8, hand: [.6, .06, .16], pole: [1, .1, -.6], palm: [-.1, -1, .3] },
    // on the back, one arm reaching up
    sunk: { bend: -.06, nod: -.12, look: .2, hip: [[-.3, .14], [-.08, .1]], knee: [.62, .2], foot: .5, hand: [[.5, .1, -.02], [.24, .6, .6]], pole: [[1, -.2, -.4], [1, -.6, -.2]], palm: [[-.3, 0, 1], [0, 0, 1]] },
  };
  ARMOR.SUITS.mark42 = { label: 'Iron Man, Mark 42', family: 'articulated', make: mark42, poses: {}, own }; ARMOR.MARK42 = { lights };
})();
