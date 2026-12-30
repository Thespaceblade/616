// 616 | Face recipes for core/people.js: who has which bones. Numbers only, by hand; none is measured from a photograph or a scan of an actor.
// One line a character: { recipe }, with what is painted on it beside it (stubble, brow, lip). To add a face, copy a line and look at it with
// dev/characters.html?who=<kind>&view=face. A kind of CH.figure takes the recipe of its own name, or the one opts.look names.
(() => {
  'use strict';
  const man = (t = {}, o = {}) => ({ sex: 0, muscle: .3, ...o, t }), woman = (t = {}, o = {}) => ({ sex: 1, ...o, t: { 'mouth-angles': .25, ...t } });
  const F = {
    // Broad, square and heavy-browed, a straight strong nose, a full jaw.
    thor: { r: man({ 'head-square': .35, 'chin-jaw-drop': .15, 'chin-width': .35, 'chin-prominent': .3, 'chin-bones': .35, 'forehead-nubian': .15, 'eyebrows-trans': .35, 'nose-width1': .1, 'nose-point-up': .1, 'nose-scale-vert': -.1, 'cheek-bones': .45, 'cheek-volume': -.2, 'mouth-scale-horiz': .1, 'neck-scale-horiz': .5, 'eye-height2': -.3 }, { muscle: .7 }), brow: .25, lip: .5 },
    // Long and lean: a high forehead, sharp cheekbones, a thin mouth.
    loki: { r: man({ 'head-oval': .5, 'head-scale-horiz': -.25, 'head-fat': -.3, 'forehead-scale-vert': .4, 'cheek-bones': .38, 'cheek-volume': -.12, 'nose-scale-vert': .25, 'nose-scale-horiz': -.25, 'nose-point-width': -.2, 'chin-triangle': .45, 'chin-width': -.2, 'chin-height': .2, 'mouth-scale-horiz': .15, 'mouth-upperlip-height': -.4, 'mouth-lowerlip-height': -.25, 'eye-height2': -.15 }, { muscle: 0, weight: -.3 }), brow: .4, lip: .45 },
    // Open and even: a straight nose, a firm chin, clear eyes.
    cap: { r: man({ 'head-rectangular': .25, 'chin-width': .2, 'chin-prominent': .3, 'chin-bones': .25, 'nose-hump': -.1, 'nose-scale-vert': .1, 'cheek-bones': .3, 'cheek-volume': -.15, 'eye-scale': .1, 'mouth-lowerlip-height': .1, 'neck-scale-horiz': .4 }, { muscle: .7 }), brow: .3 },
    sentry: { r: man({ 'head-rectangular': .3, 'chin-width': .15, 'chin-height': .15, 'cheek-bones': .4, 'cheek-volume': -.25, 'nose-scale-vert': .15, 'nose-curve': -.1, 'mouth-scale-horiz': .1, 'eye-height2': -.2, 'neck-scale-horiz': .4 }, { muscle: .7 }), brow: .25 },
    // Weathered: a short broad nose, a wide mouth, creases round the eyes.
    hawkeye: { r: man({ 'head-round': .25, 'head-square': .15, 'nose-scale-vert': -.2, 'nose-point-width': .35, 'nose-width3': .2, 'nose-volume': .15, 'cheek-volume': .1, 'chin-width': .2, 'chin-cleft': .2, 'mouth-scale-horiz': .2, 'eye-bag': .3, 'eye-height2': -.3, 'eyebrows-trans': -.2 }, { old: .28 }), brow: .35, stubble: .35 },
    // A long face, hollow under strong cheekbones, light eyes set a little aslant.
    strange: { r: man({ 'head-rectangular': .3, 'head-scale-vert': .15, 'head-fat': -.25, 'cheek-bones': .5, 'cheek-volume': -.15, 'eye-corner2': .35, 'eye-trans-out': .15, 'nose-scale-vert': .15, 'nose-point-up': -.1, 'chin-height': .2, 'mouth-cupidsbow': .3, 'mouth-lowerlip-height': .15, 'mouth-scale-horiz': -.05 }, { old: .25, weight: -.2 }), brow: .4, stubble: .2 },
    wong: { r: man({ 'head-round': .55, 'head-scale-horiz': .2, 'cheek-volume': .35, 'chin-width': .3, 'neck-double': .3, 'nose-width3': .3, 'eye-height2': -.2, 'neck-scale-horiz': .5 }, { race: { as: 1 }, old: .2, weight: .45 }), brow: .4, stubble: .1 },
    docock: { r: man({ 'head-round': .35, 'cheek-volume': .3, 'chin-height': -.1, 'neck-double': .4, 'nose-scale-horiz': .2, 'nose-hump': .3, 'nose-point-up': -.15, 'eye-bag': .4, 'mouth-lowerlip-volume': .25, 'neck-scale-horiz': .4 }, { old: .4, weight: .5 }), brow: .45, stubble: .15 },
    falcon: { r: man({ 'head-oval': .3, 'chin-width': .1, 'cheek-bones': .4, 'nose-width3': .1, 'mouth-scale-horiz': .1, 'neck-scale-horiz': .35 }, { race: { af: 1 }, muscle: .5 }), brow: .3, stubble: .45 },
    kingpin: { r: man({ 'head-round': .4, 'head-square': .3, 'head-scale-horiz': .35, 'cheek-volume': .5, 'chin-width': .5, 'neck-double': .7, 'nose-scale-horiz': .25, 'nose-point-width': .3, 'eye-scale': -.25, 'eye-bag': .4, 'mouth-scale-horiz': -.05, 'neck-scale-horiz': 1, 'neck-scale-depth': .6 }, { old: .4, weight: .9, muscle: .4 }), brow: .25, stubble: .15 },
    daredevil: { r: man({ 'head-rectangular': .2, 'chin-prominent': .25, 'chin-cleft': .15, 'cheek-bones': .25, 'nose-point-width': .1, 'mouth-lowerlip-height': .15, 'neck-scale-horiz': .3 }, { muscle: .4 }), brow: .4, stubble: .65 },
    fury: { r: man({ 'head-oval': .3, 'head-square': .15, 'cheek-bones': .3, 'nose-width3': .25, 'nose-point-width': .2, 'eye-bag': .35, 'mouth-scale-horiz': .15, 'neck-scale-horiz': .3 }, { race: { af: 1 }, old: .4 }), brow: .35, stubble: .3 },
    // An oval face, full lips, large eyes set wide.
    blackwidow: { r: woman({ 'head-oval': .35, 'head-diamond': .15, 'cheek-volume': .2, 'cheek-bones': .3, 'eye-scale': .15, 'eye-corner2': .2, 'nose-scale-vert': -.1, 'nose-point-up': .15, 'nose-scale-horiz': -.15, 'mouth-lowerlip-volume': .5, 'mouth-upperlip-volume': .45, 'mouth-scale-horiz': -.05, 'chin-width': -.1 }), brow: .3, lip: 1.2 },
    katebishop: { r: woman({ 'head-square': .25, 'head-oval': .2, 'cheek-bones': .4, 'eyebrows-trans': -.15, 'nose-point-width': .1, 'nose-scale-vert': .05, 'mouth-scale-horiz': .15, 'mouth-lowerlip-volume': .3, 'chin-width': .1, 'eye-scale': .1 }), brow: .6, lip: .8 },
    // A narrow, lively face: strong cheekbones, dark brows, a trimmed beard on a pointed chin.
    tony: { r: man({ 'head-oval': .35, 'head-diamond': .15, 'cheek-bones': .4, 'cheek-volume': -.15, 'eye-scale': .15, 'eye-bag': .25, 'nose-scale-vert': .1, 'nose-hump': .15, 'nose-scale-horiz': -.05, 'chin-triangle': .2, 'chin-prominent': .2, 'mouth-scale-horiz': .05 }, { old: .25, muscle: .4 }), brow: .5, stubble: .25 },
    // A wide jaw with a cleft chin under level brows.
    bucky: { r: man({ 'head-square': .3, 'head-rectangular': .1, 'chin-width': .25, 'chin-cleft': .5, 'chin-prominent': .2, 'cheek-bones': .4, 'cheek-volume': -.2, 'nose-scale-vert': .05, 'mouth-lowerlip-volume': .2, 'neck-scale-horiz': .4 }, { muscle: .6 }), brow: .45, stubble: .35 },
    // Weather-beaten and heavy: a broken broad nose, bags under the eyes.
    vanko: { r: man({ 'head-square': .45, 'head-scale-horiz': .1, 'cheek-bones': .55, 'cheek-volume': -.1, 'nose-hump': .35, 'nose-width3': .3, 'nose-point-width': .3, 'nose-scale-vert': .1, 'eye-bag': .5, 'eye-scale': -.2, 'mouth-scale-horiz': .2, 'neck-scale-horiz': .5 }, { old: .4, muscle: .6 }), brow: .4, stubble: .5 },
    // Thor (2011), for core/cast2011.js. An even, unremarkable face: a high forehead, a straight nose, a soft jaw, lines at the mouth.
    coulson: { r: man({ 'head-oval': .35, 'forehead-scale-vert': .35, 'cheek-volume': .12, 'cheek-bones': .1, 'nose-scale-vert': .15, 'nose-point-width': .1, 'chin-width': .05, 'chin-height': .1, 'eye-bag': .3, 'eye-height2': -.15, 'mouth-scale-horiz': .1, 'mouth-upperlip-height': -.25, 'neck-scale-horiz': .15 }, { old: .38, muscle: .1 }), brow: .22, stubble: .08 },
    // Fine-boned: a narrow jaw, clear cheekbones, full brows.
    jane: { r: woman({ 'head-oval': .4, 'cheek-bones': .35, 'cheek-volume': -.05, 'eye-scale': .12, 'nose-scale-vert': .05, 'nose-scale-horiz': -.15, 'nose-point-up': .1, 'mouth-lowerlip-volume': .2, 'chin-triangle': .3, 'chin-width': -.15 }), brow: .5, lip: .85 },
    // Large and lived-in: a broad forehead, a big nose, heavy lids.
    selvig: { r: man({ 'head-square': .3, 'head-scale-horiz': .1, 'cheek-volume': .25, 'nose-scale-horiz': .2, 'nose-scale-vert': .15, 'nose-point-width': .3, 'eye-bag': .5, 'eye-height2': -.25, 'chin-width': .25, 'neck-double': .3, 'mouth-scale-horiz': .1, 'neck-scale-horiz': .35 }, { old: .6, weight: .25 }), brow: .3, stubble: .3 },
    // Round-cheeked, with a full mouth.
    darcy: { r: woman({ 'head-round': .3, 'cheek-volume': .3, 'eye-scale': .12, 'nose-scale-vert': -.05, 'nose-point-width': .1, 'mouth-lowerlip-volume': .5, 'mouth-upperlip-volume': .4, 'chin-width': .05 }), brow: .5, lip: 1.1 },
    wanda: { r: woman({ 'head-oval': .3, 'cheek-bones': .45, 'cheek-volume': -.05, 'eye-scale': .2, 'eye-corner2': .15, 'nose-scale-vert': .05, 'nose-hump': .1, 'mouth-scale-horiz': .1, 'mouth-lowerlip-volume': .35, 'chin-triangle': .15 }), brow: .45, lip: 1 },
    // The giants: a man's skull under a great deal of muscle, everything low and wide.
    hulk: { r: man({ 'head-square': .8, 'head-scale-horiz': .3, 'forehead-nubian': .9, 'forehead-scale-vert': -.6, 'forehead-trans': -.3, 'eyebrows-trans': -.2, 'eyebrows-angle': -.7, 'eye-scale': -.35, 'eye-trans-in': .2, 'cheek-bones': .8, 'cheek-volume': .25, 'nose-scale-horiz': .7, 'nose-width3': .6, 'nose-width1': .6, 'nose-flaring': .6, 'nose-scale-vert': -.3, 'nose-point-width': .6, 'mouth-scale-horiz': .75, 'mouth-lowerlip-height': .3, 'mouth-lowerlip-volume': .3, 'mouth-angles': -.4, 'mouth-laugh-lines': .4, 'chin-width': .9, 'chin-prominent': .7, 'chin-bones': .8, 'chin-jaw-drop': .5, 'chin-height': .3, 'chin-prognathism': .4, 'ear-scale': -.25, 'neck-scale-horiz': 1, 'neck-scale-depth': 1, 'foot-scale': .4, 'hand-scale': .3, 'hand-fingers-diameter': .9 }, { muscle: 1, weight: 0, old: .12 }), brow: .35 },
    ross: { r: man({ 'head-square': .55, 'head-rectangular': .3, 'head-scale-horiz': .25, 'forehead-nubian': .7, 'forehead-scale-vert': -.2, 'eyebrows-trans': -.25, 'eyebrows-angle': -.6, 'eye-scale': -.35, 'eye-bag': .6, 'cheek-bones': .7, 'nose-scale-horiz': .45, 'nose-width3': .5, 'nose-hump': .3, 'nose-scale-vert': .1, 'nose-point-width': .5, 'mouth-scale-horiz': .55, 'chin-width': .6, 'chin-prominent': .4, 'chin-cleft': .4, 'neck-scale-horiz': 1, 'neck-scale-depth': .6 }, { muscle: 1, weight: .2, old: .45 }), brow: .4 },
    abomination: { r: man({ 'head-square': .7, 'head-scale-vert': -.7, 'head-scale-horiz': .25, 'head-back-scale-depth': .3, 'head-fat': -.6, 'forehead-nubian': .9, 'forehead-scale-vert': -1, 'forehead-trans': -.8, 'forehead-temple': -.8, 'eyebrows-angle': -1, 'eye-scale': -.45, 'cheek-bones': .75, 'cheek-volume': -.15, 'cheek-inner': -.15, 'nose-scale-vert': -.7, 'nose-scale-depth': -.8, 'nose-width3': .5, 'nose-flaring': .8, 'mouth-scale-horiz': 1.1, 'mouth-upperlip-height': -.9, 'mouth-lowerlip-height': -.8, 'mouth-angles': -.5, 'chin-width': .9, 'chin-prominent': .8, 'chin-bones': 1, 'chin-jaw-drop': .7, 'ear-scale': -1, 'neck-scale-horiz': 1, 'neck-scale-depth': 1, 'foot-scale': .6, 'hand-scale': .4, 'hand-fingers-diameter': .7 }, { muscle: 1.05, old: .35, weight: -.1 }) },
    // The crowd: six men, six women, two children. Their colouring picks the rest (see crowd, below).
    m0: { r: man({ 'head-oval': .4, 'nose-hump': .3, 'chin-width': .1 }, { muscle: 0 }), brow: .4, stubble: .12 }, m1: { r: man({ 'head-square': .5, 'nose-point-width': .3, 'cheek-volume': .2, 'chin-cleft': .3, 'eye-bag': .2 }, { old: .15 }), brow: .4, stubble: .6 }, m2: { r: man({ 'head-rectangular': .4, 'nose-scale-vert': .3, 'nose-point-up': -.25, 'eye-bag': .5, 'cheek-volume': -.3 }, { old: .75, muscle: -.2 }), brow: .3, stubble: .3 },
    m3: { r: man({ 'head-round': .5, 'nose-scale-horiz': .3, 'mouth-lowerlip-volume': .3, 'cheek-volume': .4 }, { muscle: 0, weight: .4 }), brow: .45, stubble: .1 }, m4: { r: man({ 'head-diamond': .4, 'cheek-bones': .5, 'eye-scale': .15, 'chin-triangle': .4, 'nose-curve': -.3 }, { muscle: -.2, weight: -.4 }), brow: .5, stubble: .4 }, m5: { r: man({ 'head-square': .2, 'forehead-scale-vert': .3, 'nose-hump': .6, 'nose-scale-depth': .3, 'mouth-upperlip-height': -.3, 'eye-bag': .4 }, { old: .5 }), brow: .35, stubble: .25 },
    f0: { r: woman({ 'head-oval': .4, 'eye-scale': .1, 'mouth-lowerlip-volume': .2 }), brow: .35, lip: .8 }, f1: { r: woman({ 'head-round': .4, 'cheek-volume': .3, 'nose-point-up': .3, 'nose-scale-vert': -.15, 'chin-width': -.1 }), brow: .4, lip: 1.1 }, f2: { r: woman({ 'head-rectangular': .3, 'cheek-volume': -.2, 'eye-bag': .4, 'nose-hump': .25 }, { old: .8 }), brow: .3, lip: .6 },
    f3: { r: woman({ 'head-diamond': .4, 'cheek-bones': .25, 'cheek-volume': .15, 'mouth-scale-horiz': .2, 'eye-corner2': .3 }, { weight: -.3 }), brow: .5, lip: .9 }, f4: { r: woman({ 'head-triangular': .3, 'nose-scale-horiz': .25, 'mouth-upperlip-volume': .4, 'eye-trans-out': .2 }), brow: .4, lip: .9 }, f5: { r: woman({ 'head-square': .35, 'chin-width': .2, 'nose-scale-vert': .2, 'cheek-volume': .1 }, { old: .4 }), brow: .35, lip: .7 },
    c0: { r: { sex: 0, child: .85, t: { 'cheek-volume': .3, 'eye-scale': .2 } }, brow: .3, lip: .7 }, c1: { r: { sex: 1, child: .85, t: { 'head-oval': .3, 'eye-scale': .25, 'nose-point-up': .2 } }, brow: .3, lip: .8 },
  };
  Object.assign(F, { 'thor-street': F.thor, 'loki-muzzled': F.loki, 'loki-suit': F.loki, 'cap-ww2': F.cap, 'hawkeye-2021': F.hawkeye });
  // One of the crowd in a colouring: 'm3/af'. Made once.
  PEOPLE.face = name => F[name] || (() => { const [k, race] = String(name).split('/'), b = F[k]; if (!b) return F.m0; return F[name] = { ...b, r: { ...b.r, race: { [race]: 1 }, key: undefined } }; })();
  PEOPLE.FACES = F;

  // What a face does, in the mesh's own muscle groups (0..1; a little over is allowed). 'both' names the left and right one together.
  const both = (k, w) => { const [a, b] = k.split('*'); return { [a + 'left' + b]: w, [a + 'right' + b]: w }; };
  PEOPLE.EXPRESSIONS = {
    neutral: {},
    calm: { ...both('eye-*-closure', .12) },
    smile: { 'mouth-corner-puller': .7, 'mouth-part-later': .1, ...both('eye-*-slit', .25), ...both('eye-*-closure', .1) },
    grin: { 'mouth-corner-puller': 1, 'mouth-upward-retraction': .5, 'mouth-parling': .35, ...both('eye-*-slit', .45) },
    smirk: { 'mouth-corner-puller': .25, 'mouth-retraction': .2, 'eyebrows-left-extern-up': .5, ...both('eye-*-closure', .15) },
    stern: { ...both('eyebrows-*-down', .55), 'mouth-compression': .45, ...both('eye-*-closure', .15), 'mouth-depression': .15 },
    determined: { ...both('eyebrows-*-down', .75), 'mouth-compression': .6, ...both('nose-*-dilatation', .3), ...both('eye-*-slit', .35) },
    angry: { ...both('eyebrows-*-down', 1), 'nose-compression': .5, 'mouth-depression-retraction': .5, 'mouth-parling': .4, ...both('nose-*-elevation', .4), ...both('eye-*-slit', .4) },
    shout: { ...both('eyebrows-*-down', .9), 'mouth-open': .8, 'mouth-upward-retraction': .4, ...both('nose-*-elevation', .6), ...both('nose-*-dilatation', .6), ...both('eye-*-slit', .4), 'neck-platysma': .6 },
    roar: { ...both('eyebrows-*-down', 1.1), 'mouth-open': 1.15, 'mouth-upward-retraction': .8, 'mouth-depression-retraction': .4, 'nose-compression': .7, ...both('nose-*-elevation', .9), ...both('nose-*-dilatation', .9), ...both('eye-*-slit', .5), 'neck-platysma': 1 },
    fear: { ...both('eyebrows-*-inner-up', .9), ...both('eyebrows-*-up', .3), ...both('eye-*-opened-up', .8), 'mouth-open': .3, 'mouth-retraction': .4 },
    surprise: { ...both('eyebrows-*-up', .9), ...both('eye-*-opened-up', .7), 'mouth-open': .45 },
    sad: { ...both('eyebrows-*-inner-up', .8), 'mouth-depression': .6, ...both('eye-*-closure', .25) },
    pain: { ...both('eyebrows-*-down', .6), ...both('eyebrows-*-inner-up', .5), ...both('eye-*-closure', .65), 'mouth-parling': .5, 'mouth-retraction': .7, 'nose-compression': .5 },
    closed: { ...both('eye-*-closure', 1) },
  };
})();
