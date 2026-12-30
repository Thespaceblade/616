// 616 | The building kit: everything a scene models out of plain parts goes through here, drawn once per shape and finish.
//
//   const k = K.kit({ to: S })                    one per model (or per moving part: each finish() makes its own meshes)
//   k.put(shape, finish, colour, x, y, z, w, h, d, rx, ry, rz)     a unit shape, sized, turned (ry, then rx, then rz) and placed
//   k.rod(shape, finish, colour, a, b, r, d)      the same shape laid between two points (its +y along the line)
//   k.form(shape, finish, [x, y, z], [w, h, d], [rx, ry, rz])      for kits without colours: turned rx, then ry, then rz
//   k.span(shape, finish, a, b, w, d)             likewise, between two points
//   k.at(x, y, z, ry, () => { ... }, rx, rz)      a frame for the parts made inside; k.atM(matrix, fn), k.push(matrix) / k.pop()
//   k.car(type, o)                                a vehicle (core/cars.js) in the current frame
//   k.finish(parent, shadow)                      adds the meshes (to S, or to any object) and returns them
//   K.kit.shape.cube, .drum(14), .ball(14, 10), .cone(10), .taper(.78, 10), .rock, .chunk, .ico, .blob ...   the unit shapes, one of each for the whole site
//
// Options, because the scenes were built by different hands and small things show:
//   to        where finish() adds when not told (S or an object)       origin   the frame it starts in (a Matrix4)
//   tint      false: no colour per part, the finish's own colour (ultron, grc, liberty)
//   cast, receive   (finish, shadow) => whether its mesh throws and takes shadows; default: shadow for both
//             K.kit.marked: a finish with userData.noShadow does neither, the rest always take one
//   cull      false: never left out for being off screen               each     (mesh, finish) => any last touch (a name, a draw order)
//   weld      5: shapes used fewer times than this, of one finish, become one mesh with the colours in its corners
//             (a draw and a shadow draw each otherwise); weldable: which groups may (default: any)
//   bake      2500: likewise, for every shape that comes to no more triangles than this in all; each part's footprint is kept
//             for the contact shadows (look.js), which would otherwise see one large thing
//             feet: false: no contact shadows for what is joined, as for instances (a scene that had none stays as it was).
//             feet: 'each': each joined part's own frame and box are kept (userData.spots: [matrix, box]), for look.js to lay a
//             patch under it exactly as it does under an instance that casts a shadow; until look.js reads them, as false.
//             turn: false: a mirrored part keeps its triangles as they are and normals are turned the way three's shader
//             turns an instance's, so a joined part is lit exactly as the instance was.
//             A shape that brings colours of its own is never joined: they would be lost under the part's colour.
//             K.kit.baked: these together, as the scenes use them.
//             Both work without colours too (tint: false), and keep the texture coordinates of the shapes that have them.
//   merge     true: no instances at all: everything of one finish becomes one mesh, colours in its corners (the finish needs
//             vertexColors), with its texture coordinates; for a model that stands still and whose shapes seldom repeat (expo2010)
//   cars      'own': a fleet of its own, added by finish(); else what CARS.of() takes (S or an object); axis: 'x' for cars that face +x
//   keep      true: finish() may be called again and adds everything again (rebirth43)
// A scene keeps the order of its own arguments in a few lines of its own (box, cyl, oval: all k.put) and its own
// shapes (a blade, a hull); the rest is here. Finishes come from K.surface (surfaces.js).
(() => {
  'use strict';
  const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);

  // ---------- unit shapes: a metre across (cube) or a metre in radius and a metre tall (the round ones)
  const made = new Map(), one = (key, make) => { let g = made.get(key); if (!g) made.set(key, g = make()); return g; };
  const shape = {
    get cube() { return one('cube', () => new T.BoxGeometry()); },
    get plane() { return one('plane', () => new T.PlaneGeometry()); },
    get rock() { return one('rock', () => new T.DodecahedronGeometry(1, 0)); },
    // a broken piece of masonry or road: squarer than a rock, its faces split and its corners knocked off unevenly
    get chunk() { return one('chunk', () => {
      const g = new T.IcosahedronGeometry(1, 1), P = g.attributes.position, v = new T.Vector3(), h = (x, y, z) => { const q = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return q - Math.floor(q); };
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).normalize(); const kx = Math.round(v.x * 8), ky = Math.round(v.y * 8), kz = Math.round(v.z * 8);   // the same push for every copy of a corner
        v.multiplyScalar(Math.pow(Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)), -.75) * (.62 + .3 * h(kx, ky, kz)));
        P.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals(); return g;   // not indexed: every face keeps its own flat side
    }); },
    get ico() { return one('ico', () => new T.IcosahedronGeometry(1, 1)); },
    get blob() { return one('blob', () => new T.IcosahedronGeometry(1, 0)); },
    drum: (n = 14, open = false) => one(`drum${n}${open ? 'o' : ''}`, () => new T.CylinderGeometry(1, 1, 1, n, 1, open)),
    cone: (n = 10, open = false, top = 0) => one(`cone${n}${open ? 'o' : ''}/${top}`, () => new T.CylinderGeometry(top, 1, 1, n, 1, open)),
    taper: (top, n = 10, base = 1) => one(`taper${top}/${base}/${n}`, () => new T.CylinderGeometry(top, base, 1, n)),
    ball: (w = 14, h = 10, r = 1) => one(`ball${w}/${h}/${r}`, () => new T.SphereGeometry(r, w, h)),
    dome: (w = 14, h = 7) => one(`dome${w}/${h}`, () => new T.SphereGeometry(1, w, h, 0, Math.PI * 2, 0, Math.PI / 2)),
    // a shape of the scene's own, made once: K.kit.shape.own('ferry-blade', () => geometry)
    own: one,
  };

  // turned ry, then rx, then rz ('YXZ'), sized, placed
  const mx = (x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(V(w, h, d)).setPosition(x, y, z);
  const between = (a, b, w, d, short) => {
    const A = Array.isArray(a) ? V(...a) : a.clone(), B = Array.isArray(b) ? V(...b) : b.clone(), u = B.clone().sub(A), L = u.length();
    return L < short ? null : new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(UP, u.normalize()), V(w, L, d));
  };

  // Parts [shape, matrix, colour] as one geometry: positions, normals, texture coordinates and a colour at every corner.
  // A mirrored part has its triangles turned back the right way round.
  function join(parts) {
    let n = 0; const items = [];
    for (const [shape, m, c] of parts) {
      const g = (shape.index ? shape.toNonIndexed() : shape.clone()).applyMatrix4(m);
      if (m.determinant() < 0) for (const k of ['position', 'normal', 'uv']) {
        const a = g.attributes[k]; if (!a) continue; const s = a.itemSize, arr = a.array;
        for (let i = 0; i < a.count; i += 3) for (let j = 0; j < s; j++) { const t = arr[(i + 1) * s + j]; arr[(i + 1) * s + j] = arr[(i + 2) * s + j]; arr[(i + 2) * s + j] = t; }
      }
      items.push([g, c]); n += g.attributes.position.count;
    }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3); let at = 0;
    for (const [g, c] of items) {
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      pos.set(P.array, at * 3); if (N) nor.set(N.array, at * 3); if (U) uv.set(U.array, at * 2);
      for (let i = 0; i < P.count; i++) { col[(at + i) * 3] = c.r; col[(at + i) * 3 + 1] = c.g; col[(at + i) * 3 + 2] = c.b; }
      at += P.count; g.dispose();
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
    out.setAttribute('uv', new T.BufferAttribute(uv, 2)); out.setAttribute('color', new T.BufferAttribute(col, 3));
    out.computeBoundingSphere(); out.computeBoundingBox();
    return out;
  }

  function kit(o = {}) {
    const groups = new Map(), tint = o.tint !== false, stack = [], seen = new Map();
    let frame = o.origin ? o.origin.clone() : new T.Matrix4(), fleet = null;
    const cast = o.cast || ((m, shadow) => shadow), receive = o.receive || ((m, shadow) => shadow);

    const flat = new Map();   // merge: finish -> parts, in the order they were made
    function part(g, m, col, tr) {
      if (o.merge) { let L = flat.get(m); if (!L) flat.set(m, L = []); L.push([g, frame.clone().multiply(tr), col && col.isColor ? col : new T.Color(col ?? '#ffffff')]); return; }
      const key = g.uuid + '/' + m.uuid; let G = groups.get(key);
      if (!G) { groups.set(key, G = { g, m, list: [] }); if (!seen.has(m)) seen.set(m, seen.size); }
      G.list.push([frame.clone().multiply(tr), tint ? col && col.isColor ? col : new T.Color(col) : null]);
    }
    const put = (g, m, col, x, y, z, w, h, d, rx, ry, rz) => part(g, m, col, mx(x, y, z, w, h, d, rx, ry, rz));
    function rod(g, m, col, a, b, r, d = r) { const tr = between(a, b, r, d, 1e-4); if (tr) part(g, m, col, tr); }
    function form(g, m, p, s, r = [0, 0, 0]) { part(g, m, null, new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(...s))); }
    function span(g, m, a, b, w, d = w, short = 1e-5) { const tr = between(a, b, w, d, short); if (tr) part(g, m, null, tr); }

    function at(x, y, z, ry, fn, rx = 0, rz = 0) { atM(mx(x, y, z, 1, 1, 1, rx, ry, rz), fn); }
    function atM(m, fn) { const prev = frame; frame = prev.clone().multiply(m); fn(); frame = prev; }
    const push = m => { stack.push(frame); frame = frame.clone().multiply(m); }, pop = () => { frame = stack.pop(); };

    function car(type, c) {
      if (o.cars === 'own') return (fleet || (fleet = new CARS.Fleet())).add(type, { m: frame, ...c });
      return CARS.of(o.cars || o.to).add(type, { m: frame, ...(o.axis ? { axis: o.axis } : {}), ...c });
    }

    // A scene may change a finish after its parts are made (a lamp that comes on, paint that scorches): the welded twin
    // takes over whatever has changed on the finish since, and keeps what the look set on the twin itself otherwise.
    const NUM = ['emissiveIntensity', 'opacity', 'roughness', 'metalness', 'envMapIntensity', 'visible', 'transparent', 'map', 'emissiveMap', 'depthWrite'], COL = ['color', 'emissive'];
    function follow(m, w) {
      if (w.userData.follow) return w.userData.follow;
      const was = {}; for (const k of NUM) was[k] = m[k]; for (const k of COL) if (m[k]) was[k] = m[k].getHex();
      return w.userData.follow = () => {
        for (const k of NUM) if (m[k] !== was[k]) { w[k] = was[k] = m[k]; if (k === 'map' || k === 'emissiveMap' || k === 'transparent') w.needsUpdate = true; }
        for (const k of COL) if (m[k] && m[k].getHex() !== was[k]) { w[k].copy(m[k]); was[k] = m[k].getHex(); }
      };
    }
    // Shapes used a few times each, of one finish: one mesh, the colours in its corners (a kit without colours keeps the
    // finish itself), and the texture coordinates of every shape that has them (one without reads the corner of the
    // texture, as it did as an instance).
    function weld(m, few) {
      const uvs = few.some(({ g }) => g.attributes.uv), feet = [], spots = [], parts = few.flatMap(({ g, list }) => list.filter(([a]) => a.elements.every(isFinite)).map(([a, c]) => {   // a part with no place (a bad number in its frame) was never drawn
        const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(a);
        // as instances: three's shader turns an instance's normal by its matrix over the squared length of each column, which
        // is not the true normal where a frame is sheared or squashed and then turned; the same sum here, so the light falls alike
        if (o.turn === false) { const src = g.index ? g.toNonIndexed() : g, A = src.attributes.normal.array, B = q.attributes.normal.array, e = a.elements,
          l0 = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], l1 = e[4] * e[4] + e[5] * e[5] + e[6] * e[6], l2 = e[8] * e[8] + e[9] * e[9] + e[10] * e[10];
          for (let i = 0; i < A.length; i += 3) { const x = A[i] / l0, y = A[i + 1] / l1, z = A[i + 2] / l2, nx = e[0] * x + e[4] * y + e[8] * z, ny = e[1] * x + e[5] * y + e[9] * z, nz = e[2] * x + e[6] * y + e[10] * z, L = Math.hypot(nx, ny, nz) || 1; B[i] = nx / L; B[i + 1] = ny / L; B[i + 2] = nz / L; }
          if (src !== g) src.dispose(); }
        if (o.turn !== false && a.determinant() < 0) for (const k of ['position', 'normal', 'uv']) { const at = q.attributes[k]; if (!at) continue; const A = at.array, s = at.itemSize; for (let i = 0; i < A.length; i += 3 * s) for (let j = 0; j < s; j++) { const t = A[i + s + j]; A[i + s + j] = A[i + 2 * s + j]; A[i + 2 * s + j] = t; } }   // a mirrored part: its triangles turned back
        if (o.feet === 'each') { if (!g.boundingBox) g.computeBoundingBox(); if (list.length <= 5000) spots.push([a.clone(), g.boundingBox]); }
        else if (o.bake && o.feet !== false) { if (!g.boundingBox) g.computeBoundingBox(); feet.push(g.boundingBox.clone().applyMatrix4(a)); }
        return [q, c]; })), n = parts.reduce((k, [g]) => k + g.attributes.position.count, 0);
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = tint ? new Float32Array(n * 3) : null, U = uvs ? new Float32Array(n * 2) : null; let i = 0;
      for (const [g, c] of parts) { P.set(g.attributes.position.array, i * 3); N.set(g.attributes.normal.array, i * 3); if (U && g.attributes.uv) U.set(g.attributes.uv.array, i * 2); if (C) for (let k = g.attributes.position.count; k--; i++) c.toArray(C, i * 3); else i += g.attributes.position.count; g.dispose(); }
      const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3));
      if (C) out.setAttribute('color', new T.BufferAttribute(C, 3)); if (U) out.setAttribute('uv', new T.BufferAttribute(U, 2));
      // the welded twin is the same finish in everything: its limit on brightness (defines) and its wear (the shader patch) are not
      // copied by clone(), so they are handed over here
      if (tint && !m.userData.welded) { const ud = m.userData; m.userData = {}; const w = m.clone(); m.userData = ud; ud.welded = w; w.userData = { ...m.userData }; delete w.userData.welded; w.weldedFrom = m; w.extensions = m.extensions; w.defines = { ...(m.defines || {}) }; w.onBeforeCompile = m.onBeforeCompile; w.customProgramCacheKey = m.customProgramCacheKey; w.vertexColors = true; }
      const mesh = new T.Mesh(out, tint ? m.userData.welded : m); if (tint) mesh.onBeforeRender = follow(m, m.userData.welded); if (o.feet === false) mesh.userData.noContact = true; else if (o.feet === 'each') { mesh.userData.noContact = true; mesh.userData.spots = spots; } else if (o.bake) mesh.userData.feet = feet; return mesh;
    }

    function finish(parent = o.to, shadow = true) {
      const out = [], add = (mesh, m) => {
        mesh.castShadow = !!cast(m, shadow); mesh.receiveShadow = !!receive(m, shadow);
        if (o.cull === false) mesh.frustumCulled = false;
        if (o.each) o.each(mesh, m);
        parent.add(mesh); out.push(mesh);
      };
      if (o.merge) { for (const [m, L] of flat) add(new T.Mesh(join(L), m), m); if (!o.keep) flat.clear(); return out; }
      const all = new Map(groups);
      if (o.weld || o.bake) {
        const ok = o.weldable || (() => true), few = new Map();
        for (const [key, G] of all) if ((o.bake ? (G.g.index || G.g.attributes.position).count / 3 * G.list.length <= o.bake : G.list.length < o.weld) && G.g.attributes.normal && !(tint && G.g.attributes.color) && ok(G)) few.has(G.m) ? few.get(G.m).push(key) : few.set(G.m, [key]);
        for (const [m, keys] of few) if (keys.length > 1) { add(weld(m, keys.map(k => all.get(k))), m); for (const k of keys) all.delete(k); }
      }
      // by finish (the kits without colours were kept so), else in the order the parts were first made
      const list = [...all.values()]; if (!tint) list.sort((a, b) => seen.get(a.m) - seen.get(b.m));
      for (const { g, m, list: L } of list) {
        const mesh = new T.InstancedMesh(g, m, L.length);
        L.forEach(([a, c], i) => { mesh.setMatrixAt(i, a); if (c) mesh.setColorAt(i, c); });
        add(mesh, m);
      }
      if (!o.keep) { groups.clear(); seen.clear(); }
      if (fleet) { parent.add(fleet); fleet = null; }
      return out;
    }
    // how many parts, and how many triangles they come to
    const count = () => { let n = 0; for (const G of groups.values()) n += G.list.length; return n; };
    const tris = () => { let n = 0; for (const { g, list } of groups.values()) n += (g.index ? g.index.count : g.attributes.position.count) / 3 * list.length; return n; };
    return { part, put, rod, form, span, at, atM, push, pop, car, finish, count, tris, mx, get frame() { return frame; } };
  }
  // The rule most scenes use: a finish marked userData.noShadow (lamps, screens) neither throws nor takes a shadow, and the rest always take one.
  const marked = { cast: (m, shadow) => shadow && !m.userData.noShadow, receive: m => !m.userData.noShadow };
  // What a still model asks for: small lots of one finish joined (the see-through ones keep their own draws and order),
  // and no contact shadows where instances had none.
  const baked = { bake: 8000, feet: false, turn: false, weldable: G => !G.m.transparent };
  K.kit = Object.assign(kit, { shape, mx, marked, baked, join });
})();
