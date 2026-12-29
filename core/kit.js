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

    // Shapes used a few times each, of one finish: one mesh, the colours in its corners.
    function weld(m, few) {
      const feet = [], parts = few.flatMap(({ g, list }) => list.map(([a, c]) => {
        const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(a);
        if (a.determinant() < 0) for (const k of ['position', 'normal']) { const A = q.attributes[k].array; for (let i = 0; i < A.length; i += 9) for (let j = 0; j < 3; j++) { const t = A[i + 3 + j]; A[i + 3 + j] = A[i + 6 + j]; A[i + 6 + j] = t; } }   // a mirrored part: its triangles turned back
        if (o.bake) { if (!g.boundingBox) g.computeBoundingBox(); feet.push(g.boundingBox.clone().applyMatrix4(a)); }
        return [q, c]; })), n = parts.reduce((k, [g]) => k + g.attributes.position.count, 0);
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let i = 0;
      for (const [g, c] of parts) { P.set(g.attributes.position.array, i * 3); N.set(g.attributes.normal.array, i * 3); for (let k = g.attributes.position.count; k--; i++) c.toArray(C, i * 3); g.dispose(); }
      const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('color', new T.BufferAttribute(C, 3));
      if (!m.userData.welded) { const w = m.userData.welded = m.clone(); w.userData = { noShadow: m.userData.noShadow }; w.vertexColors = true; }
      const mesh = new T.Mesh(out, m.userData.welded); if (o.bake) mesh.userData.feet = feet; return mesh;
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
      if ((o.weld || o.bake) && tint) {
        const ok = o.weldable || (() => true), few = new Map();
        for (const [key, G] of all) if ((o.bake ? (G.g.index || G.g.attributes.position).count / 3 * G.list.length <= o.bake : G.list.length < o.weld) && G.g.attributes.normal && ok(G)) few.has(G.m) ? few.get(G.m).push(key) : few.set(G.m, [key]);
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
  K.kit = Object.assign(kit, { shape, mx, marked, join });
})();
