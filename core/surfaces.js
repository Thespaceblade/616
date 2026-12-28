// 616 | What things are made of, for every scene, from one place. Change a finish here and it changes everywhere.
//
//   K.surface('concrete')                    the finish in white, for parts that carry their own colour
//   K.surface('concrete', { color, ... })    with settings: any three.js ones, plus grain, dirt, rust, lift
//   K.surface.list                           the names and their numbers
//   K.surface.tame(material, lift)           only the limit on brightness, for a material made elsewhere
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
  let kept = null; const plain = v => v === null || typeof v !== 'object';
  const open = () => { kept = new Map(); }, close = () => { kept = null; };
  function once(key, make) { if (!kept) return make(); let m = kept.get(key); if (!m) kept.set(key, m = make()); return m; }
  function surface(name, o = {}) {
    const s = LIST[name]; if (!s) throw new Error(`No surface "${name}": ${Object.keys(LIST).join(', ')}`);
    return Object.values(o).every(plain) ? once(name + JSON.stringify(Object.entries(o).sort()), () => make(name, s, o)) : make(name, s, o);
  }
  function make(name, s, o) {
    const { grain = s[3], dirt = s[4], rust = s[5], lift = s[2], ...rest } = o;
    const m = tame(new T.MeshStandardMaterial({ color: '#ffffff', roughness: s[0], metalness: s[1], ...(name === 'glass' ? { envMapIntensity: 1.4 } : {}), ...rest }), lift);
    if (grain && !lite() && K.facades) K.facades.weather(m, { grain, dirt, rust });
    m.userData.surface = name;
    return m;
  }
  K.surface = Object.assign(surface, { list: LIST, tame, open, close, once });
})();
