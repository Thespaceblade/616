// 616 | What things are made of, for every scene, from one place. Change a finish here and it changes everywhere.
//
//   K.surface('concrete')                    a shared-by-name finish in white, for parts that carry their own colour
//   K.surface('concrete', { color, ... })    a finish of its own: any three.js setting, plus grain, dirt, rust, lift
//   K.surface.list                           the names and their numbers
//   K.surface.tame(material, lift)           only the limit on brightness, for a material made elsewhere
//
// Each finish has how rough and how metallic it is, how worn (the grain, soot and rust of the walls round it, city/facades.js),
// and lift: the most light it gives back. Nothing outdoors is paper white: clean white paint returns about .75 of the light,
// old concrete .35. Colours run up to that and no further, so a white truck in the sun keeps its shape.
// Phones draw them without the wear.
(() => {
  'use strict';
  const T = THREE, LIST = {
    //            rough metal lift  grain dirt rust
    concrete:    [.93, 0,    .40, .60, .85, 0],
    rubble:      [.95, 0,    .36, .80, .55, 0],
    stone:       [.84, 0,    .52, .40, .70, 0],
    polished:    [.30, 0,    .58, 0,   0,   0],      // cut stone indoors, terrazzo
    plaster:     [.88, 0,    .68, .12, .15, 0],
    matte:       [.86, 0,    .62, 0,   0,   0],
    paint:       [.50, .04,  .70, .10, .30, 0],
    steelwork:   [.56, .12,  .55, .28, .80, .5],     // painted girders, railings, fire escapes
    iron:        [.62, .55,  .60, .22, .60, .6],
    metal:       [.36, .75,  .85, 0,   0,   0],
    brushed:     [.28, .90,  .90, 0,   0,   0],
    chrome:      [.16, 1,    .92, 0,   0,   0],
    enamel:      [.28, .08,  .72, 0,   0,   0],
    wood:        [.55, 0,    .55, 0,   0,   0],
    leather:     [.55, .03,  .50, 0,   0,   0],
    cloth:       [.95, 0,    .62, 0,   0,   0],
    rubber:      [.92, 0,    .20, 0,   0,   0],
    glass:       [.07, .40,  .90, 0,   0,   0],
  };
  const lite = () => !!window.LOOK && LOOK.state.tier !== 'full';

  // Colours below .6 of the limit are left alone; above, they bend towards it and never pass it.
  function tame(m, lift) {
    if (m.userData.lift) return m; m.userData.lift = lift;
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey, own = prev !== T.Material.prototype.onBeforeCompile;
    const f = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', `{
        float top = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), knee = ${(lift * .6).toFixed(4)}, room = ${(lift * .4).toFixed(4)};
        if ( top > knee ) diffuseColor.rgb *= ( knee + room * ( 1. - exp( ( knee - top ) / room ) ) ) / top;
      }
      #include <roughnessmap_fragment>`); };
    f.batchSafe = true;
    m.onBeforeCompile = function (sh, r) { if (own) prev.call(this, sh, r); f(sh); };
    if (!own || prev.batchSafe) Object.assign(m.onBeforeCompile, { batchSafe: true, prev: own ? prev : undefined });
    m.customProgramCacheKey = () => (own ? key.call(m) : '') + 'lift' + lift;
    return m;
  }

  const kept = {};
  function surface(name, o) {
    const s = LIST[name]; if (!s) throw new Error(`No surface "${name}": ${Object.keys(LIST).join(', ')}`);
    if (!o && kept[name]) return kept[name];
    const { grain = s[3], dirt = s[4], rust = s[5], lift = s[2], ...rest } = o || {};
    const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: s[0], metalness: s[1], ...(name === 'glass' ? { envMapIntensity: 1.4 } : {}), ...rest });
    if (grain && !lite() && K.facades) K.facades.weather(m, { grain, dirt, rust });
    tame(m, lift); m.userData.surface = name;
    return o ? m : kept[name] = K.shared(m);
  }
  K.surface = Object.assign(surface, { list: LIST, tame });
})();
