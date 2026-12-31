// 616 | Svartalfheim, the dead home world of the Dark Elves (Thor: The Dark World, 2013): a black volcanic plain under a broken storm sky, with lava
// rock, a low ridge and three rows of mountains. Thor, Loki and Jane come down to it to meet Malekith and Algrim, who is Kurse by then.
//
// The event `svartalfheim` in pages/data.js; dev/svartalfheim.html has more views of it. What differs from the film, and why: docs/svartalfheim.md.
// Files: scenes/svartalfheim-land.js (heights, mountains, surfaces, the shape of a rock) and this one (what stands where, air, cameras).
//
// SEEN IN THE FILM'S STILLS, OR SAID BY ITS MAKERS
//   A wide, flat, black plain in blue-green gloom; the Dark Elf ship upright on it, far to the left, like a dark tower, a red glow in a slit at its foot and
//   the ground torn up round it; about ten soldiers in a loose line before it; Malekith walking to the camera; low dark hills and small sharp cones on
//   the horizon, higher jagged mountains to the left; a heavy broken deck of cloud, slate above, dull pink light low down between the clouds. Ragged
//   black lava rock close behind Malekith and Kurse, who are lit from behind. It was filmed in Iceland, in black sand round Landmannalaugar near Hekla: volcanic
//   ash fields and lava-capped mountains, "volcanic, gravelly, windy", with nothing growing (the crew, and fxguide, 18 November 2013). Double Negative
//   added ruins, mountains in the middle distance, the ships and the skies.
// JUDGED HERE
//   Every size and distance (the soldiers and the ship from how large they are in the picture); where the sun is, behind the clouds, low, on the
//   ship's side, since the faces are lit from behind; the wind and how much sand it carries; the ridge, its height and that it lies behind the camera;
//   where the rocks, the lava fields and the cones are; where Kurse, Jane, Thor and Loki stand; the skiff's place; the derelict ships' places, how
//   deep they lie and the shape of the sand on them. There is no eclipse and no dust storm: no source for either was found.
// WHO AND WHAT STANDS HERE
//   Malekith, Kurse, ten soldiers and Jane Foster: core/cast-darkworld.js. The ship and the skiff: core/ships-darkworld.js. Thor and Loki: core/characters.js.
//   The derelicts are the same ship, dark, half as large and sunk in the sand: no picture that is surely of a derelict was found, so their shape is judged too.
//   Thor has his suit of The Avengers (2012), with a darker cape and leather. Loki is bare-headed in dark clothes, as a still of the flight here shows him, but
//   they are the plain black suit he wears in Stuttgart in The Avengers: the long leather coat, its green and its plates are missing.
// MISSING
//   The ruins the film's effects house added, which none of the stills at hand shows.
//
// ---------- the layout
//   SVARTALFHEIM.LAYOUT() gives a fresh copy of the default. Set SVARTALFHEIM.layout, before the scene is built, to what should differ, or to a function
//   that is given the default and returns it changed:
//     SVARTALFHEIM.layout = {
//       set:   { haze: .5, sand: 1.5, seed: 7 },
//       props: [{ id: 'crag-1', scale: 1.4 },  { id: 'crag-2', remove: true },  { id: 'mine', type: 'crag', x: 9, z: -30, options: { height: 4 } }],
//       slots: { malekith: { figure: scene => myObject3D } },
//       ships: { ship: { figure: scene => myShip, size: { height: 210, span: 160, foot: 15 } } },
//     };
//   set    haze 0..2 (banks of haze between the hills), sand 0..2 (sand blown low over the ground), glow 0..2 (the red light at the ship's foot, once there is a
//          ship), wind [x, z] (the way it blows: ripples, drifts and blown sand follow it), seed (the hills, the ranges and what is strewn about)
//   props  [{ id, type, x, z, ry?, scale?, options? }]
//     crag    { width, height, seed, wedges, lean, drift }   one lava rock with sand blown up behind it (drift 0: none)
//     field   { radius, count, size, seed }                  a field of broken lava: rough ground and rocks up to `size` metres
//     stones  { radius, count, size, seed }                  loose stones
//   slots  { name: { x, z, y?, ry?, scale?, figure } }       a place for a figure, on the ground unless y is given. figure: null, or a function (scene) that returns
//          a THREE.Object3D or a promise of one: metres, +y up, front to +z, origin on the ground between its feet
//   ships  { name: { x, z, y?, ry?, pitch?, roll?, scale?, size: { height, span, foot }, ground, figure } }     metres. ground says what the slot does to the plain,
//          filled or not: 'torn' (pushed up and split round a foot `foot` across), 'buried' (sand drifted over something `span` long, `foot` wide and
//          `height` high), 'flat'. The figure's own shade, and the red light, come with the figure only
//   An unknown type or a bad entry is reported once in the console and left out; the rest still builds.
//   Once it is built: S.svartalfheim = { ground(x, z), slots, layout }; slots[name] = { x, y, z, ry, frame, filled }.
window.SVARTALFHEIM = window.SVARTALFHEIM || {};
(() => {
  'use strict';
  const T = THREE, LAND = SVART_LAND, { noise, fbm, ridge, sm, lerp, clamp } = LAND, { PI, sin, cos, hypot, abs, max, min, exp, sqrt, atan2 } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

  // Malekith, Kurse, Jane and the soldiers are from core/cast-darkworld.js, the ships from core/ships-darkworld.js; without those files their places are empty.
  // As fine as they are seen from where the scene is built for, joined into one mesh a material. Soldiers who stand alike share one body.
  const bodies = new WeakMap(), dark = (name, o = {}) => window.CASTDW ? (S, q) => {
    const had = bodies.get(S) || new Map(), key = name + JSON.stringify(o); bodies.set(S, had); if (had.has(key)) return had.get(key).clone();
    const on = new T.Group(), f = CASTDW[name]({ add: m => on.add(m), up() {}, label() {}, labelObj() {} }, 0, 0, o); CH.fit(S, f, { view: S, at: [q.x, q.y + 1.7, q.z], lod: name === 'elf' ? 2 : S.cam && hypot(q.x - S.cam.p[0], q.z - S.cam.p[2]) > 16 ? 1 : 0 }); const out = joined(gloom(on), name); if (name === 'elf') out.userData.shade = false; had.set(key, out); return out.clone();
  } : null;
  const ship = (kind, o, k = .3) => window.SHIPSDW ? S => gloom(SHIPSDW[kind](S, o), {}, k) : null;
  // A wreck: the same ship, dark and half the size (judged: a smaller one of the kind). The place says how it leans; it lies with its middle there,
  // `deep` metres down in the sand. Its metal has gone dull, so that it does not mirror the bright sky, and it stands in a dark haze like the land's, a little lighter so that its shape keeps some depth.
  const old = was => { const key = 'old' + was.uuid; if (dim.has(key)) return dim.get(key);
    const m = was.clone(), own = k => Object.prototype.hasOwnProperty.call(was, k), before = own('onBeforeCompile') ? was.onBeforeCompile : null, name = own('customProgramCacheKey') ? was.customProgramCacheKey() : '';
    m.defines = { ...was.defines }; if (m.metalness > .1) { m.color.multiplyScalar(3.4); m.metalness = .1; m.roughness = .95; m.envMapIntensity = .25; }
    m.onBeforeCompile = (sh, r) => { before?.(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', T.ShaderChunk.fog_fragment.replace(/gl_FragColor\.rgb = mix\( gl_FragColor\.rgb, ([^,]+), fogFactor \)/, 'gl_FragColor.rgb = mix( gl_FragColor.rgb, $1, fogFactor * .8 )').replace('vec3 skyFogCol = fogColor;', `vec3 skyFogCol = fogColor * vec3( ${SVART_LAND.HAZE.map(v => v * 1.9).join(', ')} );`)); };
    m.customProgramCacheKey = () => 'svart old ' + name; dim.set(key, K.shared ? K.shared(m) : m); return m; };
  const wreck = (along, deep) => window.SHIPSDW ? S => { const g = new T.Group(), q = gloom(SHIPSDW.ark(S, { lit: false, detail: 0, shadow: false }), {}, .22); q.traverse(o => { if (o.isMesh && o.material?.color && !o.material.isMeshBasicMaterial) o.material = old(o.material); }); q.scale.setScalar(.5); q.position.set(0, -along, -deep); g.add(q); g.userData.shade = false; return g; } : null;
  function joined(on, name) {
    const by = new Map(), v = V(); on.updateWorldMatrix(true, true);
    on.traverseVisible(m => { if (!m.isMesh || !m.geometry.attributes.position?.count) return; if (!by.has(m.material)) by.set(m.material, [[], [], [], []]); const [P, N, U, C] = by.get(m.material), g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, { position: p, normal: n, uv: u, color: c } = g.attributes, M = m.matrixWorld, NM = new T.Matrix3().getNormalMatrix(M), flip = M.determinant() < 0;
      for (let i = 0; i < p.count; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i; v.fromBufferAttribute(p, j).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, j).applyMatrix3(NM).normalize(); N.push(v.x, v.y, v.z); U.push(u ? u.getX(j) : 0, u ? u.getY(j) : 0); C.push(...(c ? [c.getX(j), c.getY(j), c.getZ(j)] : [1, 1, 1])); } });
    const out = new T.Group(); for (const [m, d] of by) { const g = new T.BufferGeometry(); ['position', 'normal', 'uv', 'color'].forEach((a, i) => g.setAttribute(a, new T.Float32BufferAttribute(d[i], i === 2 ? 2 : 3))); const q = new T.Mesh(g, m); q.name = name; out.add(q); } return out;
  }

  // ------------------------------------------------------------------ the default layout. North is -z, the way the main camera looks.
  const LAYOUT = () => {
    const at = (x, z, ry = 0, figure = null) => ({ x, z, ry, figure }), crag = (id, x, z, width, height, seed, ry = 0, more = {}) => ({ id, type: 'crag', x, z, ry, options: { width, height, seed, ...more } });
    // the line of still 1: where each soldier is in the picture, at the distance his height gives
    const LINE = [[-12.6, -51], [-11.3, -53.4], [-8.2, -52], [-5.1, -52.6], [-4.1, -51.2], [-2.9, -53], [-.2, -52.2], [1.3, -51], [2.7, -53.2], [3.6, -51.8]];
    const slots = { malekith: at(.8, -5.4, 0, dark('malekith')), kurse: at(-1.5, -7.2, .1, dark('kurse')), thor: at(-1.5, 8.2, PI + .06, S => gloom(CH.figure(S, 'thor', 0, 0, { pose: 'stand', beard: 'short' }), { '#971427': '#5e0d18', '#272a31': '#211f20' })), loki: at(1.2, 9.4, PI - .1, S => gloom(CH.figure(S, 'loki-suit', 0, 0, { pose: 'stand' }))), jane: at(.1, 10.6, PI, dark('jane')) };
    LINE.forEach(([x, z], i) => { slots['elf' + (i + 1)] = at(x, z, (noise(i * 3.3, 1, 3) - .5) * .3, dark('elf', { stance: ['ready', 'low', 'ready'][i % 3], look: i % 3, far: true })); });
    return {
      set: { haze: 1, sand: 1, glow: 1, wind: [.92, .38], seed: 616 },
      props: [
        // close by: the ragged rocks of still 2, to both sides of where they meet
        crag('crag-1', -10.6, -25.5, 9, 3.4, 45, .4, { lean: .6 }), crag('crag-2', -15.6, -22.4, 8.6, 5, 12, 1.2, { lean: .75, wedges: 11 }), crag('crag-3', -20.5, -29, 11, 4.4, 13, 0, { lean: .6, wedges: 11 }), crag('crag-4', -6.4, -28.4, 2.2, 1.5, 14),
        crag('crag-5', 13.2, -29, 8, 2.9, 15, .7, { lean: .6 }), crag('crag-6', 19, -24.5, 8, 5, 16, 2, { lean: .75, wedges: 11 }), crag('crag-7', 24.5, -30, 12, 4.6, 17, 0, { lean: .6, wedges: 11 }), crag('crag-8', 11.4, -28.8, 2.1, 1.2, 18), crag('crag-9', 18.4, -35, 5.2, 2.8, 19),
        crag('crag-10', -31, 14, 4.4, 2.8, 20), crag('crag-11', 24, 19, 3.8, 2.4, 21), crag('crag-12', 29, 24, 5.4, 4.2, 22, .9),
        // out on the plain, for scale
        crag('crag-13', 62, -118, 8, 6.5, 23), crag('crag-14', 71, -126, 11, 9.5, 24, 1, { lean: .5 }), crag('crag-15', 84, -119, 9, 5, 25), crag('crag-16', -118, -150, 11, 7.5, 26), crag('crag-17', -131, -160, 13, 11, 27, 2, { lean: .5 }), crag('crag-18', 148, -300, 22, 17, 28), crag('crag-19', 172, -318, 18, 24, 29, 1, { lean: .45 }), crag('crag-20', -205, -330, 24, 19, 30), crag('crag-21', 34, -430, 18, 10, 31),
        // on the ridge
        crag('crag-22', -16, 71, 6, 4.4, 32), crag('crag-23', -24, 78, 9, 7.2, 33, 1.4, { lean: .5 }), crag('crag-24', 38, 74, 7, 5.6, 34), crag('crag-25', 47, 81, 10, 6.4, 35), crag('crag-26', -58, 80, 12, 8.6, 36), crag('crag-27', 92, 88, 14, 10, 37),
        { id: 'field-1', type: 'field', x: 112, z: -150, options: { radius: 56, count: 260, size: 4.6, seed: 1 } }, { id: 'field-2', type: 'field', x: -176, z: -205, options: { radius: 66, count: 280, size: 4.4, seed: 2 } }, { id: 'field-3', type: 'field', x: 92, z: -470, options: { radius: 130, count: 330, size: 8, seed: 3 } }, { id: 'field-4', type: 'field', x: -235, z: -500, options: { radius: 120, count: 280, size: 8, seed: 4 } }, { id: 'field-5', type: 'field', x: -48, z: 52, options: { radius: 26, count: 90, size: 2.4, seed: 5 } }, { id: 'field-6', type: 'field', x: 64, z: 52, options: { radius: 28, count: 110, size: 2.6, seed: 6 } },
        { id: 'stones-1', type: 'stones', x: 0, z: -8, options: { radius: 46, count: 1550, size: .3, seed: 1 } }, { id: 'stones-2', type: 'stones', x: 0, z: 62, options: { radius: 70, count: 760, size: .5, seed: 2 } }, { id: 'stones-3', type: 'stones', x: -10, z: -110, options: { radius: 150, count: 860, size: .8, seed: 3 } },
      ],
      slots,
      ships: {
        // The ship's size is judged from still 1: its foot is about seventeen metres across if it stands as far off as it seems, and this height is what the
        // Greenwich scene gives the same ship
        ship: { x: -55, z: -262, ry: .2, size: { height: 260, span: 195, foot: 17 }, ground: 'torn', figure: ship('ark', { lit: true }) },
        skiff: { x: 13.5, z: 27, ry: 2.5, size: { height: 2.2, span: 10, foot: 3.4 }, ground: 'flat', figure: ship('skiff', { guns: false, lit: false }) },
        derelict1: { x: 176, z: -262, ry: .9, pitch: -1.35, roll: .3, size: { height: 30, span: 120, foot: 34 }, ground: 'buried', figure: wreck(62, 6) },
        derelict2: { x: -330, z: -300, ry: -.5, pitch: -1.2, roll: -.4, size: { height: 38, span: 150, foot: 40 }, ground: 'buried', figure: wreck(66, 4) },
        derelict3: { x: 60, z: -640, ry: 1.7, pitch: -.5, roll: .2, size: { height: 54, span: 120, foot: 36 }, ground: 'buried', figure: wreck(50, 0) },
      },
    };
  };
  const told = new Set(), bad = (what, why) => { const k = what + why; if (!told.has(k)) { told.add(k); console.error(`Svartalfheim layout: ${what} ${why}. It is left out.`); } };
  const num = v => typeof v === 'number' && isFinite(v), nums = (...a) => a.every(v => v === undefined || num(v));
  function layoutOf(over) {
    const D = LAYOUT(); let L = D; if (typeof over === 'function') { L = over(D) || D; } else if (over) {
      Object.assign(L.set, over.set);
      if (over.props) if (!Array.isArray(over.props)) bad('props', 'is not a list'); else for (const q of over.props) { if (!q || typeof q !== 'object' || !q.id) { bad('a prop', 'has no id'); continue; } const i = L.props.findIndex(p => p.id === q.id); if (q.remove) { if (i >= 0) L.props.splice(i, 1); else bad(`prop "${q.id}"`, 'is to be removed but is not there'); } else if (i >= 0) L.props[i] = { ...L.props[i], ...q, options: { ...L.props[i].options, ...q.options } }; else L.props.push(q); }
      for (const kind of ['slots', 'ships']) for (const k in over[kind] || {}) { const s = over[kind][k], was = L[kind][k]; if (s === null) delete L[kind][k]; else L[kind][k] = { figure: null, ...was, ...s, ...(was?.size || s.size ? { size: { ...was?.size, ...s.size } } : {}) }; }
    }
    const set0 = LAYOUT().set; for (const k in set0) { const v = L.set?.[k], ok = k === 'wind' ? Array.isArray(v) && num(v[0]) && num(v[1]) && hypot(...v) > 0 : num(v); if (!ok) { if (v !== undefined) bad(`set.${k}`, 'is not a number that can be used; the usual one is taken'); L.set = { ...L.set, [k]: set0[k] }; } }
    const seen = new Set(); L.props = (Array.isArray(L.props) ? L.props : []).filter(p => { const what = `prop "${p?.id ?? '?'}"`; if (!p || !p.id) { bad('a prop', 'has no id'); return false; } if (seen.has(p.id)) { bad(what, 'has an id that is already taken'); return false; } seen.add(p.id); if (!TYPES[p.type]) { bad(what, `has a type nobody knows, "${p.type}"`); return false; } if (!num(p.x) || !num(p.z) || !nums(p.ry, p.scale, ...Object.values(p.options || {}))) { bad(what, 'has a place or an option that is not a number'); return false; } return true; });
    for (const kind of ['slots', 'ships']) for (const k in L[kind]) { const s = L[kind][k], what = `${kind === 'ships' ? 'ship' : 'slot'} "${k}"`; if (!s || !num(s.x) || !num(s.z) || !nums(s.y, s.ry, s.pitch, s.roll, s.scale)) { bad(what, 'has a place that is not made of numbers'); delete L[kind][k]; continue; } if (kind === 'ships' && !(s.size?.height > 0 && s.size.span > 0 && s.size.foot > 0)) { bad(what, 'needs size: { height, span, foot }'); delete L[kind][k]; continue; } if (s.figure != null && typeof s.figure !== 'function') { bad(what, 'has a figure that is not a function; the place stays empty'); s.figure = null; } }
    return L;
  }

  // ------------------------------------------------------------------ what bends the ground: { x, z, reach, bend(y, dx, dz, x, z) }
  function shapesOf(L) {
    const [wx, wz] = L.set.wind.map((v, i, a) => v / hypot(...a)), out = [];
    for (const p of L.props) { const o = p.options || {}, k = p.scale ?? 1;
      if (p.type === 'crag' && (o.drift ?? 1) > 0) { const w = (o.width || 4) * k / 2, h = (o.height || 3) * k, d = o.drift ?? 1; out.push({ x: p.x, z: p.z, reach: w * 8 + h * 2, bend(y, dx, dz, x, z) { const u = dx * wx + dz * wz, v = (dx * -wz + dz * wx) / (w * (1.05 + max(0, u) * .02 / w)), tail = u > -w ? exp(-max(0, u) / (w * 2 + h * .8)) * sm(-w, w * .5, u) : 0; return y + d * h * (.21 * tail * exp(-v * v * 1.3) * (.8 + .4 * noise(x / 1.7, z / 1.7, 91)) - .09 * exp(-(((u + w * 1.25) / (w * .5)) ** 2) - v * v)) * sm(w * 8 + h * 2, w * 5, hypot(dx, dz)); } }); }
      if (p.type === 'field') { const r = (o.radius || 40) * k, a = min(1.9, (o.size || 3) * .3); out.push({ x: p.x, z: p.z, reach: r * 1.3, bend(y, dx, dz, x, z) { const e = hypot(dx, dz) / r + (fbm(x / (r * .5), z / (r * .5), 93, 2) - .5) * .8, m = sm(1, .62, e); return m <= 0 ? y : y + m * a * (.35 + 1.1 * ridge(x / 13, z / 13, 95, 3) ** 1.5 + .5 * ridge(x / 3.6, z / 3.6, 97, 2)); } }); }
    }
    for (const s of Object.values(L.ships)) { const k = s.scale ?? 1, { height, span, foot } = s.size, c = cos(s.ry || 0), n = sin(s.ry || 0);
      if (s.ground === 'torn') { const big = foot * k / 17, R = foot * k / 2 + 2.5 * big; out.push({ x: s.x, z: s.z, reach: 95 * big, bend(y, dx, dz) { const r = hypot(dx, dz), a = atan2(dx, dz), u = cos(a) * 2.4 + 5, v = sin(a) * 2.4 + 5, jag = .3 + 1.15 * ridge(dx / (15 * big) + 9, dz / (15 * big), 101, 4) + .5 * noise(u * .9, v * .9, 102), split = sm(.7, .95, 1 - abs(noise(u * 3.1 + r / (90 * big), v * 3.1, 103) * 2 - 1)), q = r + (noise(u * 2.2, v * 2.2, 105) - .5) * 9 * big; return y + big * (3.0 * exp(-((r / (30 * big)) ** 2)) + 2.7 * jag * exp(-(((q - R - 4.4 * big) / (4.6 * big)) ** 2)) + .9 * exp(-(((q - R - 21 * big) / (6 * big)) ** 2)) * jag - 2.4 * split * sm(R, R + 6 * big, r) * sm(62 * big, 14 * big, r) - 7.5 * sm(R + .5 * big, R - 3.5 * big, r)); } }); }
      if (s.ground === 'buried') { const A = span * k / 2, B = foot * k / 2, h = height * k; out.push({ x: s.x, z: s.z, reach: A + h * 9 + B, bend(y, dx, dz, x, z) { const lx = dx * c - dz * n, lz = dx * n + dz * c, u = dx * wx + dz * wz, e = hypot(lx / B, lz / A), o = max(0, (e - 1) * min(A, B)), lee = 1 + 1.2 * sm(-B, B, u); const m = exp(-((o / (h * 1.2 * lee)) ** 1.5)) * sm(A + h * 9 + B, (A + h * 9 + B) * .55, hypot(dx, dz)), sag = (fbm(x / 26, z / 26, 107, 3) - .5); return y + h * (.36 * m * (1 + sag * .7) + .10 * m * (fbm(x / 60 + 5, z / 60, 109, 2) - .5) - .05 * sm(B, -B, u) * exp(-(((o - h * 1.3) / (h * .7)) ** 2))); } }); }
    }
    return out;
  }

  // ------------------------------------------------------------------ rocks
  const TYPES = { crag: 1, field: 1, stones: 1 };
  function strew(S, land, L, eye, lite) {
    const rock = LAND.material('rock'), H = land.H, few = lite ? .4 : 1, sets = new Map(), clear = (x, z, s) => s > .22 && (abs(x) < 15.5 && z > -62 && z < 24 || Object.values(L.slots).some(q => hypot(x - q.x, z - q.z) < 1.2 + s) || Object.values(L.ships).some(q => hypot(x - q.x, z - q.z) < q.size.foot * (q.scale ?? 1) * .6)), near = (x, z) => min(...eye.map(e => hypot(x - e[0], z - e[1])));
    const add = (key, geo, e, o) => { let q = sets.get(key); if (!q) sets.set(key, q = { geo, L: [], o }); q.L.push(e); };
    // A shape is drawn at the detail its size on the screen asks for
    const put = (kind, x, z, s, R, { squash = 1, sink = .22, tilt = .5, c = 1, cell = '', big = false, shape, ry } = {}) => {
      const d = max(1, near(x, z)), px = s / d, fine = lite ? (px > .12 ? 14 : px > .03 ? 5 : px > .008 ? 2 : 1) : px > .10 ? 16 : px > .035 ? 9 : px > .014 ? 4 : px > .0045 ? 2 : px > .002 ? 1 : 0, v = shape ?? R() * (big || s < .4 ? 2 : 3) | 0, tall = [.85, .6, 1.15, .55, .75][v % 5], y = H(x, z);
      add(kind + v + '/' + fine + cell, LAND.crag(v + 40, { tall, wedges: 5 + v % 3, fine, lean: .45 }), { x, y: y - s * sink * squash, z, s: [s * (.8 + R() * .5), s * squash * (.75 + R() * .5), s * (.8 + R() * .5)], r: [(R() - .5) * tilt, ry ?? R() * TAU, (R() - .5) * tilt], c: c * (.75 + R() * .5), w: .94 + R() * .08, sun: land.sunAt(x, z) }, { name: kind, cast: s > .2 && d < 60 });
    };
    for (const p of L.props) { const o = p.options || {}, k = p.scale ?? 1, R = K.rng((o.seed || 1) * 613 + L.set.seed);
      if (p.type === 'crag') { const w = (o.width || 4) * k / 2, h = (o.height || 3) * k, d = max(2, near(p.x, p.z)), px = w * 2 / d, fine = lite ? (px > .15 ? 26 : 12) : px > .2 ? 32 : px > .08 ? 21 : px > .03 ? 12 : 8, tall = clamp(h / w, .5, 2.6), geo = LAND.crag(o.seed || 1, { tall, wedges: o.wedges || 8, lean: o.lean ?? .4, fine, spread: .75 }), b = geo.boundingBox, sx = w * 2 / (b.max.x - b.min.x), sy = (h * 1.12) / b.max.y, y = H(p.x, p.z);
        add('crag ' + p.id, geo, { x: p.x, y: y - h * .12, z: p.z, s: [sx, sy, sx], r: [0, p.ry || 0, 0], c: 1, sun: land.sunAt(p.x, p.z) }, { name: 'Lava rock ' + p.id, cast: d < 130 });
        // what has come off it lies at its foot
        for (let i = 0; i < (d > 200 ? 10 : 26) * few; i++) { const a = R() * TAU, r = w * (.85 + 1.1 * R() ** 1.6), s = w * (.05 + .42 * R() ** 4); put('Broken rock', p.x + cos(a) * r, p.z + sin(a) * r, s, R, { cell: d > 200 ? 'far' : d > 60 ? 'mid' : '' }); } }
      if (p.type === 'field') { const r = (o.radius || 40) * k, big = (o.size || 3) * k; for (let i = 0; i < (o.count || 100) * few; i++) { const a = R() * TAU, q = r * 1.05 * sqrt(R()), x = p.x + cos(a) * q, z = p.z + sin(a) * q; if (hypot(x - p.x, z - p.z) / r + (fbm(x / (r * .5), z / (r * .5), 93, 2) - .5) * .8 > 1) continue; const s = big * .5 * (.12 + .88 * R() ** 3.2); if (clear(x, z, s)) continue; put('Lava field', x, z, s, R, { cell: p.id, big: true, tilt: .8, squash: .8 + R() * .6, sink: .25 }); } }
      if (p.type === 'stones') { const r = (o.radius || 30) * k, big = (o.size || .3) * k; for (let i = 0; i < (o.count || 200) * few; i++) { const a = R() * TAU, q = r * sqrt(R()), x = p.x + cos(a) * q, z = p.z + sin(a) * q, s = big * (.09 + .91 * R() ** 7); if (R() > .15 + 1.5 * sm(.42, .66, fbm(x / 9, z / 9, 111, 2)) || clear(x, z, s)) continue; put('Stones', x, z, s, R, { squash: .7, tilt: 1.2, cell: p.id, c: .7 + R() * .5 }); } }
    }
    // round a ship's foot: plates of the crust stood on edge and thrown outward, and what broke off them
    for (const s of Object.values(L.ships)) if (s.ground === 'torn') { const big = s.size.foot * (s.scale ?? 1) / 17, R0 = s.size.foot * (s.scale ?? 1) / 2 + 3 * big, R = K.rng(77);
      for (let i = 0; i < 250 * few; i++) { const a = R() * TAU, u = R() ** 1.7, r = R0 + big * (1 + 44 * u), x = s.x + sin(a) * r, z = s.z + cos(a) * r, q = big * lerp(4.4, .7, sqrt(u)) * (.35 + .9 * R()), v = R() * 5 | 0, y = H(x, z), out = i % 14 === 0;
        add('Torn ground ' + v, LAND.crag(v + 60, { tall: .7, wedges: 4, spread: .5, rough: .8, fine: lite ? 2 : near(s.x, s.z) < 120 ? 8 : 3, lean: .5 }), { x, y: y - q * .22, z, s: out ? [q * .95, q * .75, q * .75] : [q * 1.1, q * .55, q * .9], r: [out ? .3 + R() * .4 : -.15 - R() * .5, a, (R() - .5) * .8], c: .7 + R() * .5, w: 1, sun: land.sunAt(x, z) }, { name: 'Torn ground', cast: near(s.x, s.z) < 160 }); } }
    for (const [, q] of sets) LAND.rocks(S, q.geo, rock, q.L, q.o);
  }

  // ------------------------------------------------------------------ air: sand low over the ground, haze between the hills
  function blown(S, land, set, lite, [ox, oz]) {
    if (!(set.sand > 0)) return; const A = lite ? 60 : 108, rs = []; for (let r = 1; r < 520; r *= lite ? 1.12 : 1.075) rs.push(r); const LAY = lite ? 2 : 3, P = [], I = [], w = A + 1, n = rs.length * w;
    for (let l = 0; l < LAY; l++) { for (const r of rs) for (let i = 0; i <= A; i++) { const a = i / A * TAU, x = ox + cos(a) * r, z = oz + sin(a) * r; P.push(x, land.quick(x, z) + [.07, .24, .6][l] + r * .0016, z, l); } for (let j = 0; j + 1 < rs.length; j++) for (let i = 0; i < A; i++) { const a = l * n + j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } }
    const g = new T.BufferGeometry(), q = new T.InterleavedBuffer(new Float32Array(P), 4); g.setAttribute('position', new T.InterleavedBufferAttribute(q, 3, 0)); g.setAttribute('lay', new T.InterleavedBufferAttribute(q, 1, 3)); g.setIndex(I);
    const u = { map: { value: LAND.pictures().heights }, wind: { value: new T.Vector2(...land.W) }, t: { value: 0 }, amount: { value: set.sand }, light: { value: new T.Color() }, sun: { value: V() }, warm: { value: new T.Color() } };
    const m = K.fx.shader('dust', { uniforms: u, transparent: true, depthWrite: false, side: T.FrontSide, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute float lay; varying vec3 p; varying float l; void main() { p = position; l = lay; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1. ); }',
      fragmentShader: `varying vec3 p; varying float l; uniform sampler2D map; uniform vec2 wind; uniform float t, amount; uniform vec3 light, sun, warm;
        void main() { vec3 e = cameraPosition - p; float d = length( e ); e /= d; vec2 q = vec2( dot( p.xz, wind ), dot( p.xz, vec2( -wind.y, wind.x ) ) ); float v = 6.5 + l * 2.5;
          float a = texture2D( map, vec2( q.x / 74. - t * v / 74., q.y / 9.5 + l * .37 ) ).b, b = texture2D( map, vec2( q.x / 21. - t * v * 1.3 / 21., q.y / 2.3 + l * .61 ) ).b, c = texture2D( map, q / 190. + vec2( -t * v / 190., l * .2 ) ).b, f = texture2D( map, vec2( q.x / 6. - t * v * 1.5 / 6., q.y / .8 ) ).b;
          float n = smoothstep( .47, .78, a * .5 + b * .32 + f * .18 ) * smoothstep( .36, .62, c ), k = ( l < .5 ? .040 : l < 1.5 ? .026 : .015 ) * amount;
          float o = 1. - exp( -n * k / max( abs( e.y ), .035 ) ); o *= smoothstep( .8, 7., d ) * ( 1. - smoothstep( 130., 420., d ) ); o = min( o, .62 );
          vec3 s = light + warm * pow( max( 0., -dot( e, sun ) ), 4. ); gl_FragColor = vec4( s, o );
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          gl_FragColor.rgb *= o; }` });
    const mesh = new T.Mesh(g, m); mesh.name = 'Blown sand'; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.castShadow = mesh.receiveShadow = false; mesh.userData.noContact = mesh.userData.keep = true; S.add(mesh);
    mesh.onBeforeRender = () => { const d = S._sun || S.sunLight, h = S.hemiLight; if (h) u.light.value.copy(h.color).multiplyScalar(h.intensity * .045); if (d) { u.sun.value.copy(d.position).sub(d.target.position).normalize(); u.warm.value.copy(d.color).multiplyScalar(d.intensity * .05); } };
    S.up(t => { u.t.value = t; });
  }
  function haze(S, land, set, lite) {
    if (!(set.haze > 0)) return; const R = K.rng(set.seed + 31), puffs = [], n = lite ? 34 : 84; for (let i = 0; i < n; i++) { const far = R(), a = (R() - .5) * 4.4, r = lerp(420, 2600, far ** 1.3), x = sin(a) * r, z = -120 - cos(a) * r, s = lerp(70, lite ? 260 : 420, far) * (.7 + .6 * R()); puffs.push({ p: [x, land.quick(x, z) * .55 + s * .10 + R() * 12, z], s, c: [.10, .11, .125], a: (.045 + .075 * R()) * min(2, set.haze) * (lite ? .7 : 1), heat: 0, w: [1, .97, 1] }); }
    K.fx.billows(S, puffs, { name: 'Haze', relief: .22, reach: 900, order: 4 });
  }

  // The broken deck. The shared sky gives its light, its colours far up and the haze; its storm clouds are smooth, so the lumps and the torn edges
  // are drawn here, over it: a shell of cloud 1.5 km up, slate where it is thick, dull pink where it is thin and low, where the light comes in under it.
  function clouds(S, land, set) {
    const u = { map: { value: LAND.pictures().heights }, sun: { value: V() }, haze: { value: new T.Color() }, off: { value: new T.Vector2((set.seed % 97) * .137, (set.seed % 89) * .211) }, t: { value: 0 }, wind: { value: new T.Vector2(...land.W) } };
    const m = K.fx.shader('smoke', { uniforms: u, side: T.BackSide, depthWrite: false, depthTest: true, fog: false,
      vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = ( projectionMatrix * vec4( mat3( viewMatrix ) * position, 1. ) ).xyww; }',
      fragmentShader: `varying vec3 v; uniform sampler2D map; uniform vec3 sun, haze; uniform vec2 off, wind; uniform float t;
        vec2 turn( vec2 p, float a ) { float c = cos( a ), s = sin( a ); return vec2( c * p.x - s * p.y, s * p.x + c * p.y ); }
        float n1( vec2 p ) { return texture2D( map, p ).b * 2.2 - .6; }
        // low down a flat deck is seen edge on and would smear to lines: there the clouds are banks with a height of their own, laid out by angle
        float lump( vec2 p ); float bank( vec2 a ) { vec2 q = vec2( a.x / 6.2831853, a.y * .40 ); q.y += ( texture2D( map, q * 3. + .3 ).b - .5 ) * .022; return ( n1( q * 3. + off ) - .5 ) * .95 + ( n1( q * 8. + off.yx ) - .5 ) * .50 + ( lump( q * 17. ) - .5 ) * .20 + ( n1( q * 41. ) - .5 ) * .15 + ( texture2D( map, q * 23. ).a - .5 ) * .10; }
        float lump( vec2 p ) { float a = texture2D( map, p ).b; return 1. - abs( a * 2.4 - 1.2 ) * 1.6; }
        // how thick the cloud is over a place, kilometres
        float deck( vec2 p ) { vec2 w = vec2( n1( turn( p, .4 ) / 31. ), n1( turn( p, 1.3 ) / 27. + .4 ) ) - .5; p += w * 1.1;
          return ( n1( p / 38. + off ) - .5 ) * .8 + ( n1( turn( p, .9 ) / 13.5 + off.yx ) - .5 ) * .55 + ( lump( turn( p, 2.1 ) / 8.3 ) - .5 ) * .26 + ( lump( turn( p, .3 ) / 3.7 ) - .5 ) * .19 + ( n1( turn( p, 1.7 ) / 1.9 ) - .5 ) * .15 + ( texture2D( map, turn( p, .8 ) / 5.3 ).a - .5 ) * .12; }
        void main() { vec3 d = normalize( v ); float y = max( d.y, 0. ), R = 900., h = 1.5, k = R * y, far = sqrt( k * k + 2. * R * h ) - k; vec2 p = d.xz * far + wind * t * .012;
          vec2 s = normalize( sun.xz ); float low = exp( -y * 6.5 ), side = dot( normalize( d.xz + 1e-5 ), s ) * .5 + .5, w = smoothstep( .10, .34, y ), az = atan( d.x, -d.z ), az2 = atan( -d.x, d.z ) + 3.14159265, el = asin( clamp( d.y, 0., 1. ) ), up = sin( az - atan( s.x, -s.y ) ) * -.03;
          // thick cloud hangs lower: look the place up again where the eye meets its underside
          if ( fwidth( az ) > 3. ) az = az2;   // the angle jumps by a whole turn due south: there it is counted from the other side, or a line shows
          float c0 = deck( p ); p -= d.xz / max( y, .12 ) * clamp( c0 + .4, 0., 1. ) * .22; float c = mix( bank( vec2( az, el ) ), deck( p ), w ), c1 = mix( bank( vec2( az + up, el - .012 ) ), deck( p + s * .45 ), w ), c2 = mix( bank( vec2( az + up * 3., el - .04 ) ), deck( p + s * 1.5 ), w );
          float cover = mix( .10 - .16 * side, .62, smoothstep( .10, .36, y ) ) + .22 * smoothstep( .05, .0, y ) * ( 1. - side ), a = smoothstep( -.05, .17, c + cover ), thick = smoothstep( -.02, .60, c + cover );
          // the pale air behind and over it
          vec3 gap = mix( vec3( .060, .078, .102 ), mix( vec3( .165, .128, .140 ), vec3( .32, .222, .215 ), side * side ), low );
          vec3 dark = mix( vec3( .0125, .0185, .0265 ), vec3( .058, .056, .066 ), low ), pale = mix( vec3( .062, .078, .098 ), mix( vec3( .15, .125, .135 ), vec3( .30, .215, .20 ), side ), low );
          float relief = clamp( .5 + ( c - c1 ) * 1.7 + ( c - c2 ) * .8, 0., 1. ); vec3 cloud = mix( pale, dark, thick * .80 + .10 ) * ( .50 + 1.0 * relief );
          cloud += vec3( .36, .235, .20 ) * low * side * ( 1. - thick ) * a * .22; vec3 o = mix( gap, cloud, a );
          o = mix( haze, o, smoothstep( -.004, .055, d.y ) ); gl_FragColor = vec4( o, 1. );
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const mesh = new T.Mesh(new T.SphereGeometry(1, 48, 24), m); mesh.name = 'Cloud deck'; mesh.frustumCulled = false; mesh.renderOrder = -900; mesh.castShadow = mesh.receiveShadow = false; mesh.userData.noContact = mesh.userData.keep = true; S.add(mesh);
    mesh.onBeforeRender = () => { const d = S._sun || S.sunLight; if (d) u.sun.value.copy(d.position).sub(d.target.position).normalize(); if (S.scene.fog) u.haze.value.copy(S.scene.fog.color).multiply(new T.Color(.62, .56, .58)); };
    S.up(t => { u.t.value = t; });
  }

  // The site's figures are made for daylight: here their cloth and gold would shine out of the gloom. Every material is taken down to what the light leaves
  // of it, on copies of its own; `dye` changes a colour first (from: to).
  const dim = new Map(); function gloom(f, dye = {}, k = .2) {
    f.traverse(o => { if (!o.isMesh || !o.material?.color || o.material.isMeshBasicMaterial) return; const was = o.material, c = dye['#' + was.color.getHexString()], key = was.uuid + (c || '') + k; if (!dim.has(key)) { const m = was.clone(); m.defines = { ...was.defines }; if (Object.prototype.hasOwnProperty.call(was, 'onBeforeCompile')) m.onBeforeCompile = was.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(was, 'customProgramCacheKey')) m.customProgramCacheKey = was.customProgramCacheKey; if (c) m.color.set(c); const metal = m.metalness > .4; m.color.multiplyScalar(metal ? k * .32 : k); if (metal) m.envMapIntensity = (m.envMapIntensity ?? 1) * .5; if (m.emissive) m.emissive.multiplyScalar(k); dim.set(key, K.shared ? K.shared(m) : m); } o.material = dim.get(key); if (o.userData.kit) o.userData.kit = o.material; });
    return f;
  }

  // ------------------------------------------------------------------ the empty places
  async function fill(S, land, L) {
    const slots = {}, put = async (name, s, ship) => { const y = s.y ?? land.H(s.x, s.z) - (ship ? 0 : .02), f = new T.Group(); f.name = 'slot ' + name; f.position.set(s.x, y, s.z); f.rotation.set(s.pitch || 0, s.ry || 0, s.roll || 0, 'YXZ'); f.scale.setScalar(s.scale ?? 1); S.add(f); const q = slots[name] = { x: s.x, y, z: s.z, ry: s.ry || 0, ...(ship ? { size: s.size } : {}), frame: f, filled: false }; if (!s.figure) return;
      try { const g = await s.figure(S, q); if (!g?.isObject3D) { bad(`"${name}"`, 'was given something that is not an Object3D'); return; } f.add(g); f.updateMatrixWorld(true); g.traverse(m => { if (m.isMesh && !m.material?.transparent) { m.castShadow = g.userData.shade !== false; m.receiveShadow = true; } }); q.filled = true; } catch (e) { bad(`"${name}"`, `could not be filled (${e.message})`); } };
    for (const [n, s] of Object.entries(L.slots)) await put(n, s); for (const [n, s] of Object.entries(L.ships)) await put(n, s, true); alike(S, Object.values(slots)); return slots;
  }
  // Bodies that share their geometry are drawn together, one draw a material for all of them.
  function alike(S, slots) {
    const by = new Map(); for (const q of slots) q.frame.traverse(m => { if (!m.isMesh || m.isInstancedMesh) return; const k = m.geometry.uuid + m.material.uuid; by.has(k) ? by.get(k).push(m) : by.set(k, [m]); });
    for (const L of by.values()) { if (L.length < 2 || L[0].name.includes('Ark')) continue; /* the wrecks lie far apart: drawn one by one, those out of the picture cost nothing */ const a = L[0], I = new T.InstancedMesh(a.geometry, a.material, L.length); L.forEach((m, i) => { m.updateWorldMatrix(true, false); I.setMatrixAt(i, m.matrixWorld); m.parent.remove(m); }); I.instanceMatrix.needsUpdate = true; I.castShadow = a.castShadow; I.receiveShadow = true; I.frustumCulled = false; I.name = a.name + ', ' + L.length; S.add(I); }
  }

  // ------------------------------------------------------------------ cameras: height above the ground there, unless `up` is given
  // The opening one stands back behind Thor and Loki, with everybody's place, the line and the ship's before them; it can be turned right round, to their
  // faces, the ridge and the skiff's place. `site`: the two others a visitor would get, for what turning cannot show. The rest are for the page in dev/.
  const VIEWS = {
    main: { name: 'The plain', p: [1.1, 2.7, 19], az: -.05, up: .0, fov: 40, turn: 3.05, tall: { p: [.5, 2.7, 19], az: -.05, fov: 56 } },
    phone: { name: 'The plain, phone', p: [.5, 2.7, 19], az: -.05, up: .0, fov: 56, turn: 3.05 },
    film: { name: 'As in the still', p: [0, 1.75, 0], az: -.02, up: .073, fov: 32, tall: { az: -.07, fov: 52, up: .07 } },
    heroes: { name: 'Thor and Loki', p: [-.5, 1.62, 13.4], az: -.03, up: .03, fov: 40, tall: { fov: 56 } },
    ridge: { name: 'From the ridge', p: [16, 2.4, 80], az: -.2, up: -.055, fov: 44, tall: { fov: 62 } },
    rocks: { name: 'The rocks', p: [-6.6, 1.2, -11.6], az: -.86, up: .12, fov: 50 },
    ship: { name: 'Where the ship stands', site: true, p: [-22, 2.2, -196], az: -.47, up: .07, fov: 48, tall: { fov: 66 } },
    derelict: { name: 'A derelict’s place', p: [96, 4, -238], az: 1.2, up: .0, fov: 44, tall: { fov: 68 } },
    air: { name: 'From the air', site: true, p: [150, 118, 170], az: -.42, up: -.21, fov: 50, tall: { fov: 66 } },
  };

  async function build(S) {
    const pause = SC._h.pause, L = layoutOf(window.SVARTALFHEIM.layout), lite = LOOK.state.tier !== 'full', tall = innerWidth < innerHeight * .8, spot = VIEWS[window.SVARTALFHEIM.view] ? window.SVARTALFHEIM.view : 'main', v = { ...VIEWS[spot], ...(tall && VIEWS[spot].tall) };
    S.key = 'svartalfheim'; S.year = 2013; S.anchors = S.anchors || {}; S.shadowSpan = 34; LOOK.start(S, 'svartalfheim', { size: 190 }); LAND.material.wind = L.set.wind.map((q, i, a) => q / hypot(...a));
    const eye = [v.p[0], v.p[2]], land = LAND.make(L.set, shapesOf(L), lite, eye, v.az), lit = S._sun || S.sunLight, sun = lit.position.clone().sub(lit.target.position).normalize(); await pause();
    await land.mesh(S, sun); await pause();
    strew(S, land, L, [[0, 0], [v.p[0], v.p[2]]], lite); await pause(); haze(S, land, L.set, lite); clouds(S, land, L.set); blown(S, land, L.set, lite, eye); await pause();
    // the camera comes first: the engine settles each figure as finely as it is seen from there
    const [x, h, z] = v.p, y = land.H(x, z) + h, far = spot === 'air' ? 320 : v.turn || spot === 'film' ? 14 : 22; S.cam = { p: [x, y, z], t: [x + sin(v.az) * far, y + v.up * far, z - cos(v.az) * far], fov: v.fov }; S.orbit = { az: [-(v.turn || .9), v.turn || .9], dist: [.5, 1.6], polar: [.9, 1.68] };
    const slots = await fill(S, land, L); STK.hold?.(S); await pause(true); SC._h.batchScene(S); await pause();
    // the red light in the slit at the foot of the ship comes with the ship
    if (slots.ship?.filled && L.set.glow > 0) { const s = L.ships.ship, k = s.scale ?? 1, r = s.size.foot * k; const l = K.lamp('tech', '#ff2a12', 1.5 * L.set.glow, r * 4, 1.6); l.position.set(s.x + sin(s.ry || 0) * r * .75, slots.ship.y + r * .5, s.z + cos(s.ry || 0) * r * .75); S.add(l); }
    S.near = .2; S.far = 14000; S.camPlanned = true; S.swing = .09; S.still = 3; S.maxPolar = PI * .58; S.camFloor = -30; S.solid = (x, z) => land.quick(x, z) + .1;
    if (slots.thor?.filled) S.labelObj('Thor', slots.thor.frame, 2.15); if (slots.loki?.filled) S.labelObj('Loki', slots.loki.frame, 2.1);
    S.svartalfheim = { ground: land.H, slots, layout: L };
  }
  Object.assign(window.SVARTALFHEIM, { LAYOUT, views: Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [k, v.name])) });
  SC.svartalfheim = { at: [0, 0], r: 1400, sky: 0, bare: true, away: true, beyond: true, via: 'bifrost', building: 'Building Svartalfheim', still: 3, build };
  // each is built for where it is seen from: the ground is finest there
  SC.svartalfheim.points = () => [{ id: '', name: VIEWS.main.name }, ...Object.entries(VIEWS).filter(([, v]) => v.site).map(([id, v]) => ({ id, name: v.name, stand: k => { window.SVARTALFHEIM.view = k || 'main'; } }))];
})();
