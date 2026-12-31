// 616 | The craft kit: a hull from a model file. Load after core/glb.js and core/spacecraft.js.
//
// await CRAFT.file(name, o)     reads one .glb, turns and scales it, joins its materials into a few draws, makes the lighter levels and registers it: from then
//                               on `name` is a hull like any other (CRAFT.fleet, ship, wall, shield, wreck). Read once for the whole site. -> the hull, or null
//   url        the file (what core/glb.js reads: one .glb, nothing compressed)
//   object     instead of url: an Object3D, or a function that gives one (a model that another file reads)
//   length     20            metres, nose to tail: the file's own units do not matter
//   front, up  '+z', '+y'    where its nose and its top point in the file: '+x', '-x', '+y', '-y', '+z', '-z'
//   centre     true          its 0, 0, 0 is the middle of its box; false: where the file has it
//   engines    [{ at: [x, y, z] in metres after turning and scaling, or node: 'name of a part of the file' (the middle of its rear end), size, colour }]
//   lights, span, levels, shadow     as CRAFT.register (span: from the file)
//   parts      { wings: ['wing_l', /flap/], gear: {...}, hatch, engines }     what later films may move, hide or swap: names or patterns of nodes in the file, or
//              { nodes: [...], pivot: [x, y, z] metres (default: the node's own origin), axis: [1, 0, 0] }
//   finish     { 'material name': 'paint' | 'metal' | 'brushed' | 'glass' | 'rubber' | 'light' | 'enamel' ..., }  or (name, material) => a name of K.surface.
//              Default: from the file's numbers. Materials that carry pictures keep them and are drawn one by one
//   tint       '#ffffff'     over all of it, or { 'material name': '#hex' } in place of the file's colour
//   wear       .5            0 to 1: grime in the hollows, streaks along the flight, worn and duller patches. It lies on the ship, so it moves with it
//   near       0             most triangles of the closest level (0: the file as it is)     middle  3000     far  260
//   credit     { title, author, licence, source, changed }     kept with the hull; CRAFT.credits() lists them all
//   When the file is not there or cannot be read: one warning, nothing is registered, and whatever asks for that hull stays empty (the same for a name in
//   CRAFT.missing(name, why), for ships that have no model yet).
// CRAFT.model(name)             a copy to move about: a Group with .parts { wings, gear, ... } (Groups that turn about their pivot), .open(part, angle, i)
//                               and .swap(part, Object3D, null or (i, group) => Object3D) -> itself. For CRAFT.ship(S, { object: CRAFT.model('...'), hull: '...' }).
//   Cost: one draw for each finish (three or four for most ships) and level; the far level is one draw, whatever the hull.
//     await CRAFT.file('test-file', { url: 'dev/armor-placeholder.glb', length: 14, front: '-z', engines: [{ node: 'reactor', size: 1 }] });
(() => {
  'use strict';
  const T = THREE, { clamp, lite, NOISE, noise } = COSMOS.kit, { V, u, lin, flatten } = CRAFT.kit, { min, max, floor, hypot, abs, sqrt } = Math, READ = new Map(), CREDIT = new Map(), AX = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, axis = s => V(...AX[s.slice(-1)]).multiplyScalar(s[0] === '-' ? -1 : 1);

  // ------------------------------------------------------------------ fewer triangles: corners in one cell become one, at the place that keeps the faces round it where they were
  function lighter(L, goal) { // L: [{ P, N, C }] three corners a triangle -> the same, joined
    const n = L.reduce((s, l) => s + l.P.length / 9, 0), box = new T.Box3(), v = V(); for (const l of L) for (let i = 0; i < l.P.length; i += 3) box.expandByPoint(v.set(l.P[i], l.P[i + 1], l.P[i + 2])); const size = box.getSize(V()), most = max(size.x, size.y, size.z);
    const cut = (m, build) => {
      const c = most / m, W = Math.ceil(size.x / c) + 1, H = Math.ceil(size.y / c) + 1, id = (x, y, z) => floor((x - box.min.x) / c) + W * (floor((y - box.min.y) / c) + H * floor((z - box.min.z) / c)), seen = new Set(), cells = build ? new Map() : null, out = build ? { P: [], N: [], C: [] } : null, keep = []; let count = 0;
      L.forEach((l, li) => { for (let i = 0; i < l.P.length; i += 9) {
        const p = l.P, a = id(p[i], p[i + 1], p[i + 2]), b = id(p[i + 3], p[i + 4], p[i + 5]), d = id(p[i + 6], p[i + 7], p[i + 8]);
        if (build) { const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], wx = p[i + 6] - p[i], wy = p[i + 7] - p[i + 1], wz = p[i + 8] - p[i + 2]; let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const A = hypot(x, y, z); if (A > 0) { x /= A; y /= A; z /= A; } const e = -(x * p[i] + y * p[i + 1] + z * p[i + 2]);
          for (const [k, o] of [[a, 0], [b, 3], [d, 6]]) { let q = cells.get(k); if (!q) cells.set(k, q = new Float64Array(13)); q[0] += A * x * x; q[1] += A * x * y; q[2] += A * x * z; q[3] += A * y * y; q[4] += A * y * z; q[5] += A * z * z; q[6] += A * x * e; q[7] += A * y * e; q[8] += A * z * e; q[9] += p[i + o]; q[10] += p[i + o + 1]; q[11] += p[i + o + 2]; q[12]++; } }
        if (a === b || b === d || a === d) continue; const lo = min(a, b, d), key = a === lo ? a + '_' + b + '_' + d : b === lo ? b + '_' + d + '_' + a : d + '_' + a + '_' + b; if (seen.has(key)) continue; seen.add(key); count++; if (build) keep.push([li, i, a, b, d]);
      } });
      if (!build) return count; const at = new Map(), M = new T.Matrix3();
      for (const [k, q] of cells) { const x = q[9] / q[12], y = q[10] / q[12], z = q[11] / q[12], t = (q[0] + q[3] + q[5]) * .02 + 1e-12; M.set(q[0] + t, q[1], q[2], q[1], q[3] + t, q[4], q[2], q[4], q[5] + t); const r = V(t * x - q[6], t * y - q[7], t * z - q[8]).applyMatrix3(M.invert()); if (!(hypot(r.x - x, r.y - y, r.z - z) < c)) r.set(x, y, z); at.set(k, r); }
      const e1 = V(), e2 = V(), f = V(), nn = V(); for (const [li, i, a, b, d] of keep) { const T3 = [at.get(a), at.get(b), at.get(d)], l = L[li]; f.crossVectors(e1.subVectors(T3[1], T3[0]), e2.subVectors(T3[2], T3[0])); if (f.lengthSq() < 1e-14) continue; f.normalize(); for (let q = 0; q < 3; q++) { T3[q].toArray(out.P, out.P.length); nn.set(l.N[i + q * 3], l.N[i + q * 3 + 1], l.N[i + q * 3 + 2]); (nn.dot(f) > .72 ? nn : f).toArray(out.N, out.N.length); for (let w = 0; w < 3; w++) out.C.push(l.C[i + q * 3 + w]); } } return out;
    };
    if (n <= goal) return cutNone(L); let lo = 2, hi = 160; while (hi - lo > 1) { const m = (lo + hi) >> 1; cut(m) > goal ? hi = m : lo = m; } return cut(lo, true);
  }
  const cutNone = L => { const o = { P: [], N: [], C: [] }; for (const l of L) for (const k of ['P', 'N', 'C']) for (const x of l[k]) o[k].push(x); return o; };

  // ------------------------------------------------------------------ what it is made of
  // The kit's own wear: three sizes of the shared noise in the ship's own metres
  function worn(m, wear, size) {
    if (!(wear > 0) || lite()) return m; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, noise(), { wrW: u(wear), wrS: u(12 / size) }); sh.vertexShader = 'varying vec3 wrP, wrN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wrP = position; wrN = normal;');
      sh.fragmentShader = NOISE + 'varying vec3 wrP, wrN; uniform float wrW, wrS; float wrR;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p = wrP * wrS; vec4 a = n4( p * .16 ), b = n4( p * vec3( 1.1, 1.1, .12 ) + 5. ), c = n4( p * .9 + 2. ); float streak = smoothstep( .48, .74, b.r * .6 + b.b * .4 ), grime = smoothstep( .42, .72, a.r * .55 + c.g * .45 ), under = .55 + .45 * smoothstep( .3, -.6, normalize( wrN ).y ); wrR = grime * .22 + streak * .12 - .10 * smoothstep( .6, .8, c.b );
          diffuseColor.rgb *= 1. - wrW * ( .42 * grime * under + .26 * streak ) ; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .42, .41, .40 ), wrW * .28 * smoothstep( .70, .84, c.b * .6 + b.g * .4 ) ); }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp( roughnessFactor + wrR * wrW, .06, 1. );'); };
    m.customProgramCacheKey = () => 'craft wear'; return m;
  }
  function guess(m) { const e = m.emissive && m.emissiveIntensity * max(m.emissive.r, m.emissive.g, m.emissive.b) > .05; if (e || /emiss|glow|light|lamp|thrust|engine_?fire/i.test(m.name) && e) return 'light'; if (m.transparent || m.opacity < .95 || /glass|window|canopy|cockpit_?glass/i.test(m.name)) return 'glass'; if (/rubber|tyre|tire/i.test(m.name)) return 'rubber'; return m.metalness > .6 ? (m.roughness < .3 ? 'brushed' : 'metal') : m.roughness < .35 ? 'enamel' : 'paint'; }

  // ------------------------------------------------------------------ the file
  const has = (list, name) => [].concat(list || []).some(q => q instanceof RegExp ? q.test(name) : q === name);
  async function read(name, o) {
    const root = o.object ? typeof o.object === 'function' ? await o.object() : o.object : await GLB.load(o.url); root.updateMatrixWorld(true);
    const f = axis(o.front || '+z').normalize(), up = axis(o.up || '+y'); if (abs(f.dot(up)) > .5) throw new Error('front and up point the same way'); const r = V().crossVectors(up, f), turn = new T.Matrix4().makeBasis(r, up, f).transpose(), hold = new T.Group(); hold.add(root); hold.applyMatrix4(turn); hold.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(hold), size = box.getSize(V()), k = (o.length || 20) / (size.z || 1), mid = o.centre === false ? V() : box.getCenter(V()), fit = new T.Matrix4().makeScale(k, k, k).multiply(new T.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z)), outer = new T.Group(); outer.add(hold); outer.applyMatrix4(fit); outer.updateMatrixWorld(true);
    const spec = Object.entries(o.parts || {}).map(([n, p]) => [n, p?.nodes ? p : { nodes: p }]), sets = new Map([['', []]]), pivot = {}; const place = (node, part) => { let mine = part; if (node.name) { const s = spec.find(([, p]) => has(p.nodes, node.name)); if (s) { mine = node; node.userData.part = s[0]; node.userData.turn = s[1]; } } if (node.isMesh) { const key = mine || ''; if (!sets.has(key)) sets.set(key, []); sets.get(key).push(node); } node.children.forEach(c => place(c, mine)); }; place(outer, null);
    for (const [n] of spec) if (![...sets.keys()].some(q => q && q.userData.part === n)) console.warn(`CRAFT.file ${name}: no node of the file is named for the part "${n}"`);
    const tint = typeof o.tint === 'string' ? lin(o.tint) : null, finish = m => (typeof o.finish === 'function' ? o.finish(m.name, m) : o.finish?.[m.name]) || guess(m), groups = [];   // [{ part, pivot, lists: Map finish -> { P, N, C }, own: [parts with pictures] }]
    for (const [node, meshes] of sets) {
      if (!meshes.length) continue; const lists = new Map(), own = [], at = node ? node.userData.turn.pivot ? V(...node.userData.turn.pivot) : V().setFromMatrixPosition(node.matrixWorld) : V();
      const g = new T.Group(); for (const m of meshes) { const c = new T.Mesh(m.geometry, m.material); c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); g.add(c); }
      for (const { geometry, material: m } of flatten(g)) { const fin = finish(m), c = o.tint && !tint && o.tint[m.name] ? lin(o.tint[m.name]) : m.color.clone(); if (tint) c.multiply(tint);
        const P = geometry.attributes.position.array, N = geometry.attributes.normal.array, Q = geometry.attributes.color?.array, C = new Float32Array(P.length), glow = fin === 'light' && m.emissive ? m.emissive.clone().multiplyScalar(m.emissiveIntensity) : null; for (let i = 0; i < P.length; i += 3) for (let w = 0; w < 3; w++) C[i + w] = (glow ? [glow.r, glow.g, glow.b] : [c.r, c.g, c.b])[w] * (Q ? Q[i + w] : 1);
        if ((m.map || m.normalMap || m.emissiveMap) && geometry.attributes.uv) { own.push({ geometry, material: m, P, N, C }); continue; } if (!lists.has(fin)) lists.set(fin, []); lists.get(fin).push({ P, N, C }); }
      groups.push({ part: node ? node.userData.part : '', axis: node ? node.userData.turn.axis : null, pivot: at, lists, own });
    }
    const boxed = new T.Box3().setFromObject(outer), rear = n => { let q = null; outer.traverse(x => { if (x.name === n) q ||= x; }); if (!q) { console.warn(`CRAFT.file ${name}: no node "${n}" for a drive`); return null; } const b = new T.Box3().setFromObject(q), c = b.getCenter(V()); return [c.x, c.y, b.min.z]; };
    return { groups, span: boxed.max.x - boxed.min.x, engines: (o.engines || []).map(e => e.at ? e : { ...e, at: rear(e.node) }).filter(e => e.at) };
  }
  const geo = l => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(l.P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(l.N), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(l.C), 3)); return g; };
  function dress(fin, o) {
    if (fin === 'light') return K.mat.basic({ vertexColors: true, toneMapped: true }); const s = fin in K.surface.list ? fin : 'paint', m = K.surface(s, { own: true, bare: true, vertexColors: true, ...(s === 'glass' ? { transparent: false } : {}) });
    return s === 'glass' ? m : worn(m, o.wear ?? .5, o.length || 20);
  }
  // detail 2: the file, by finish and part. 1: up to `middle` triangles, by finish. 0: one piece
  function make(d, F, o) {
    const piece = (g, fin) => { const m = new T.Mesh(g); m.userData.fin = fin; return m; };
    const g = new T.Group(), all = F.groups; g.name = 'Hull';
    if (d === 2) for (const s of all) { const p = new T.Group(); p.name = s.part || 'body'; p.position.copy(s.pivot); p.userData.axis = s.axis; g.add(p); for (const [fin, L] of s.lists) { const l = o.near ? lighter(L, max(60, o.near * L.reduce((n, q) => n + q.P.length / 9, 0) / F.count)) : cutNone(L), m = piece(geo(l), fin); m.position.copy(s.pivot).negate(); p.add(m); } for (const w of s.own) { const m = piece(w.geometry, w.material); m.position.copy(s.pivot).negate(); p.add(m); } }
    else if (d === 1) { const by = new Map(); for (const s of all) { for (const [fin, L] of s.lists) by.set(fin, [...(by.get(fin) || []), ...L]); for (const w of s.own) by.set('paint', [...(by.get('paint') || []), w]); } for (const [fin, L] of by) g.add(piece(geo(lighter(L, max(40, (o.middle || 3000) * L.reduce((n, q) => n + q.P.length / 9, 0) / F.count))), fin)); }
    else { const L = all.flatMap(s => [...[...s.lists.values()].flat(), ...s.own]); g.add(piece(geo(lighter(L, o.far || 260)), 'paint')); }
    return g;
  }
  async function file(name, o = {}) {
    if (!o.url && !o.object) throw new Error(`CRAFT.file("${name}"): url is missing`); if (!READ.has(name)) READ.set(name, read(name, o)); let F;
    try { F = await READ.get(name); } catch (e) { CRAFT.missing(name, `${o.url}: ${e.message || e}`, o); return null; }
    if (o.credit) CREDIT.set(name, { hull: name, url: o.url, ...o.credit }); F.count ??= F.groups.reduce((n, s) => n + [...s.lists.values()].flat().concat(s.own).reduce((k, q) => k + q.P.length / 9, 0), 0);
    if (CRAFT.has(name)) return CRAFT.hull(name);
    // The shapes are worked out once; the materials belong to one scene, so each reading of the hull gets its own
    const shapes = [], build = d => { const g = (shapes[d] ||= make(d, F, o)).clone(), mats = new Map(); g.traverse(m => { if (!m.isMesh) return; const f = m.userData.fin; if (!mats.has(f)) mats.set(f, f.isMaterial ? f.clone() : dress(f, o)); m.material = mats.get(f); m.userData = {}; m.castShadow = m.receiveShadow = true; }); return g; };
    return CRAFT.register(name, { make: build, length: o.length || 20, span: o.span ?? F.span, engines: F.engines, lights: o.lights || [], ...(o.levels ? { levels: o.levels } : {}), shadow: o.shadow !== false, triangles: F.count, credit: o.credit || null });
  }
  function model(name) {
    const h = CRAFT.hull(name), g = h.make(2), parts = {}; for (const c of g.children) if (c.name && c.name !== 'body' && !c.isMesh) (parts[c.name] ||= []).push(c); g.parts = parts; const rest = new Map();
    g.open = (part, a, i) => { (parts[part] || []).forEach((p, k) => { if (i == null || i === k) p.quaternion.setFromAxisAngle(V(...(p.userData.axis || [1, 0, 0])).normalize(), a); }); COSMOS.kit.redraw(); return g; };
    g.swap = (part, o) => { (parts[part] || []).forEach((p, k) => { if (!rest.has(p)) rest.set(p, p.children.slice()); p.clear(); const q = typeof o === 'function' ? o(k, p) : k || !o ? null : o; if (q) p.add(q); }); COSMOS.kit.redraw(); return g; }; return g;
  }
  Object.assign(CRAFT, { file, model, credits: () => [...CREDIT.values()] });
})();
