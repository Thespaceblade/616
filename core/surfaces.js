// 616 | What things are made of, for every scene, from one place. Change a finish here and it changes everywhere.
//
//   K.surface('concrete')                    the finish in white, for parts that carry their own colour
//   K.surface('concrete', { color, ... })    with settings: any three.js ones, plus grain, dirt, rust, lift
//   K.surface('paint', { bare: true, roughness: .55 })   the finish by name only: no wear and no limit, for a scene whose own numbers must stay
//   K.surface('paint', { own: true })         never the one an earlier call got: for code that runs after its scene's build (see once, below)
//   K.surface.list                           the names and their numbers
//   K.surface.tame(material, lift)           only the limit on brightness, for a material made elsewhere
//   K.mat({ ... }), K.std(...)               a material that is one scene's own: see the end of this file
//
// Each finish has how rough and how metallic it is, how worn (the grain, soot and rust of the walls round it, city/facades.js),
// and lift: the most light it gives back (0: no limit, for metal, glass and what is dark anyway). Nothing outdoors is paper white: clean white paint returns about .75 of the light,
// old concrete .35. Colours run up to that and no further, so a white truck in the sun keeps its shape.
// Phones draw them without the wear.
(() => {
  'use strict';
  const T = THREE, LIST = {
    //            rough metal lift  grain dirt rust
    concrete:    [.93, 0,    .38, .60, .85, 0],
    rubble:      [.95, 0,    .38, .80, .55, 0],
    stone:       [.84, 0,    .56, .40, .70, 0],
    polished:    [.30, 0,    .56, 0,   0,   0],      // cut stone indoors, terrazzo
    plaster:     [.88, 0,    .72, .12, .15, 0],
    matte:       [.86, 0,    .56, 0,   0,   0],
    paint:       [.50, .04,  .72, .10, .30, 0],
    steelwork:   [.56, .12,  .56, .28, .80, .5],     // painted girders, railings, fire escapes
    iron:        [.62, .55,  .56, .22, .60, .6],
    metal:       [.36, .75,  0, 0,   0,   0],
    brushed:     [.28, .90,  0, 0,   0,   0],
    chrome:      [.16, 1,    0, 0,   0,   0],
    enamel:      [.28, .08,  .72, 0,   0,   0],
    wood:        [.55, 0,    .56, 0,   0,   0],
    timber:      [.88, 0,    .56, .30, .40, 0],      // rough boards, planks, plywood
    leather:     [.55, .03,  .56, 0,   0,   0],
    cloth:       [.95, 0,    .56, 0,   0,   0],
    rubber:      [.92, 0,    0, 0,   0,   0],
    glass:       [.07, .40,  0, 0,   0,   0],
  };
  const lite = () => !!window.LOOK && LOOK.state.tier !== 'full';

  // The limit is part of three's own shader, switched on by a define, and comes in three steps: materials alike in
  // everything else stay alike, so K.batch (lib.js) can still merge what they are on, and there are few programs to make.
  // Colours below .6 of the limit are left alone; above, they bend towards it and never pass it.
  T.ShaderChunk.alphamap_fragment += `
#ifdef NYC_LIFT
  { float top = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), knee = NYC_LIFT * .6, room = NYC_LIFT * .4;
    if ( top > knee ) diffuseColor.rgb *= ( knee + room * ( 1. - exp( ( knee - top ) / room ) ) ) / top; }
#endif`;
  function tame(m, lift) { if (lift) { m.defines = { ...(m.defines || {}), NYC_LIFT: lift.toFixed(2) }; m.needsUpdate = true; } return m; }

  // Asked for twice by one scene with the same plain settings, a finish is the same material both times: what wears
  // it is drawn together. So never change one afterwards; ask for another, or clone it. Never shared between scenes:
  // look.js sets a material's reflections and rain for the scene it is in. The engine builds one scene at a time and
  // opens a new set for each; asked for outside a build (as a script loads), a finish is always a new material.
  // Code that runs later than its scene's build must not take a kept finish: the city streams in after the scene is up, and
  // may arrive while the next scene is being built, whose set it would then share (and whose reflections and rain it would
  // get). Such code uses K.mat or K.std (city/*.js do), or asks with own: true, which always gives a new material.
  let kept = null; const plain = v => v === null || typeof v !== 'object';
  const open = () => { kept = new Map(); }, close = () => { kept = null; };
  function once(key, make) { if (!kept) return make(); let m = kept.get(key); if (!m) kept.set(key, m = make()); return m; }
  function surface(name, o = {}) {
    const s = LIST[name]; if (!s) throw new Error(`No surface "${name}": ${Object.keys(LIST).join(', ')}`);
    const { own, ...rest } = o;
    return !own && Object.values(rest).every(plain) ? once(name + JSON.stringify(Object.entries(rest).sort()), () => make(name, s, rest)) : make(name, s, rest);
  }
  function make(name, s, o) {
    const { bare, grain = bare ? 0 : s[3], dirt = bare ? 0 : s[4], rust = bare ? 0 : s[5], lift = bare ? 0 : s[2], ...rest } = o;
    const m = tame(new T.MeshStandardMaterial({ color: '#ffffff', roughness: s[0], metalness: s[1], ...(name === 'glass' ? { envMapIntensity: 1.4 } : {}), ...rest }), lift);
    if (grain && !lite() && K.facades) K.facades.weather(m, { grain, dirt, rust });
    m.userData.surface = name;
    return m;
  }
  K.surface = Object.assign(surface, { list: LIST, tame, open, close, once });

  // A material that is one scene's own (a suit, a hero prop, a painted texture) is made here too, with the settings
  // three.js takes and nothing added, so every material of every scene comes through this file and can be found:
  //   K.mat({ ... })          a standard one;   K.mat.physical, .basic, .lambert, .phong, .shader, .depth: the other kinds
  //   K.std(colour, rough, metal, { ... }), K.emis(colour, strength)   the short ways to the same
  //   K.mat.each(root, (material, object, like) => ...)   every material under root: a finish (material.userData.surface names it), or a
  //                                                 scene's own (like: the finish its numbers come nearest, for K.std; else undefined)
  // Never shared: each call is a new material, so one of these may be changed afterwards (faded, lit up, recoloured).
  // Nothing is written on the material itself: the figures (characters.js) join materials that carry no notes, and these must stay as they were.
  const made = new WeakMap(), own = Type => o => { const m = new Type(o); made.set(m, ''); return m; };
  const mat = Object.assign(own(T.MeshStandardMaterial), { physical: own(T.MeshPhysicalMaterial), basic: own(T.MeshBasicMaterial), lambert: own(T.MeshLambertMaterial),
    phong: own(T.MeshPhongMaterial), shader: own(T.ShaderMaterial), depth: own(T.MeshDepthMaterial),
    each(root, f) { const seen = new Set(); root.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) if (m && !seen.has(m)) { seen.add(m); f(m, o, made.get(m) || undefined); } }); },
    own: m => made.has(m) });
  K.mat = mat;
  // K.std keeps its numbers, and which finish they come nearest is noted here, so what is like concrete can be found in every scene.
  const like = (r, m) => { let best, d = 9; for (const n in LIST) { const e = (LIST[n][0] - r) ** 2 + (LIST[n][1] - m) ** 2; if (e < d) { d = e; best = n; } } return best; };
  K.std = (color, rough = .6, metal = 0, extra = {}) => { const m = mat({ color, roughness: rough, metalness: metal, ...extra }); made.set(m, like(rough, metal)); return m; };
  K.emis = (color, k = 2) => mat({ color: '#000', emissive: color, emissiveIntensity: k });
})();
