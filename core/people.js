// 616 | The human body as numbers, and geometry made from it: heads with a face of their own, hands in a grip, whole bodies on a pose.
//
//   PEOPLE.ready                 resolves once data/people/human.bin is in (core/engine.js waits for it); PEOPLE.on: it is
//   PEOPLE.shape(recipe, face)   every vertex of one person, in MakeHuman units (10 cm)
//   PEOPLE.head(o)               a head with its neck: { recipe, face, lod, scale, trunk } -> { skin, eyes, lash, teeth, brow } geometries, in the head's frame
//   PEOPLE.hand(o)               a hand: { recipe, side, pose, lod } -> geometry, wrist at the origin, fingers along -y, palm to +z
//   PEOPLE.body(o)               a whole skin laid on the joints of a posed figure (core/characters.js: the giants, bare arms)
//   PEOPLE.radial(recipe)        how far the skull reaches round each height: what hair, beards, cowls and goggles are cut to
//   PEOPLE.FACES, PEOPLE.EXPRESSIONS   core/people-faces.js: the recipes by name
//
// A recipe is plain numbers: { sex: 0 man .. 1 woman, old: 0..1, child: 0..1, race: { ca, af, as }, muscle: -1..1, weight: -1..1, t: { 'nose-hump': .5, 'chin-width': -.3 } }.
// The names in t are MakeHuman's own (tools/people/pack.py prints them); a minus takes the opposite shape. Nothing here is modelled on a scan of anyone.
// Packed from the MakeHuman assets, CC0: data/people/README.md.
window.PEOPLE = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, API = { on: false, get data() { return D; }, FACES: {}, EXPRESSIONS: {} };
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, gauss = (x, s) => Math.exp(-(x * x) / (s * s)), mix = (a, b, t) => a + (b - a) * t;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // ---------------------------------------------------------------- the data
  let D = null; const kept = new Map(), keep = (k, make) => { let v = kept.get(k); if (v === undefined) kept.set(k, v = make()); return v; };
  function open(buf) {
    const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), B = new Uint8Array(buf, 4 + n);
    const read = ([o, s, k]) => { if (k === 'B') return B.subarray(o, o + s); const a = new Int16Array(s); for (let i = 0; i < s; i++) a[i] = B[o + i] | B[o + s + i] << 8; return a; };
    const sum = a => { const o = new Uint16Array(a.length); let s = 0; for (let i = 0; i < a.length; i++) o[i] = s = s + a[i] & 65535; return o; };
    const A = H.arrays, p = read(A.position), all = p.length / 3, P = new Float32Array(p.length); for (let i = 0; i < all; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = p[k * all + i] / H.step;
    const across = (a, w) => { const m = a.length / w, o = new a.constructor(a.length); for (let i = 0; i < m; i++) for (let k = 0; k < w; k++) o[i * w + k] = a[k * m + i]; return o; };
    const uv0 = read(A.uv), c = uv0.length / 2, uv = new Float32Array(c * 2); for (let i = 0; i < c; i++) { uv[i * 2] = uv0[i] / 32000; uv[i * 2 + 1] = uv0[c + i] / 32000; }
    const faces = {}, level = {}; for (const k in A) { if (k.startsWith('faces/')) faces[k.slice(6)] = sum(read(A[k])); if (k.startsWith('level/')) level[k.slice(6)] = sum(read(A[k])); }
    const shapes = {}; for (const k in H.shapes) { let s; shapes[k] = () => s || (s = { i: sum(read(H.shapes[k][0])), d: read(H.shapes[k][1]) }); }
    const bones = H.bones.map(b => b[0]), joint = {}; H.joints.forEach((k, i) => { joint[k] = H.n + i; });
    D = { n: H.n, all, step: H.step, P, bone: across(read(A.bone), 4), weight: across(read(A.weight), 4), corner: sum(read(A.corner)), uv, faces, level, shapes, bones, parent: H.bones.map(b => b[1]), joint };
    API.on = true; API.names = Object.keys(shapes);
  }
  const fetchIt = () => K.data('data/people/human.bin').then(b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).then(open);
  API.ready = (typeof DecompressionStream === 'undefined' ? Promise.reject(new Error('this browser cannot unpack it')) : fetchIt().catch(fetchIt))
    .catch(e => { console.info('people: the older heads and hands are drawn (' + e.message + ')'); });

  // ---------------------------------------------------------------- one person
  const ENDS = [['-incr', '-decr'], ['-up', '-down'], ['-forward', '-backward'], ['-out', '-in'], ['-convex', '-concave'], ['-uncompress', '-compress'], ['', '-none']];
  // What a recipe asks for, as [shape, amount].
  function asks(r) {
    const L = [], f = r.sex || 0, o = r.old || 0, c = r.child || 0, y = Math.max(0, 1 - o - c), race = r.race || { ca: 1 }, all = Object.values(race).reduce((a, b) => a + b, 0) || 1, put = (k, w) => { if (Math.abs(w) > 1e-3 && D.shapes[k]) L.push([k, w]); };
    const NAME = { ca: 'caucasian', af: 'african', as: 'asian' };
    for (const [sex, s] of [['male', 1 - f], ['female', f]]) for (const [age, a] of [['young', y], ['old', o], ['child', c]]) {
      if (s * a < 1e-3) continue;
      for (const k in race) { const w = s * a * race[k] / all, n = `${NAME[k]}-${sex}-${age}`; put(D.shapes[n] ? n : `caucasian-${sex}-${age}`, w); }
      const u = `universal-${sex}-${age}-`, m = r.muscle || 0, h = r.weight || 0, avg = u + 'averagemuscle-averageweight';
      const M = Math.abs(m), W = Math.abs(h), big = m > 0 ? 'max' : 'min', fat = h > 0 ? 'max' : 'min', corner = `${u}${big}muscle-${fat}weight`, both = D.shapes[corner] ? Math.min(M, W) : 0;
      const one = [[corner, both], [`${u}${big}muscle-averageweight`, M - both], [`${u}averagemuscle-${fat}weight`, W - both]].filter(([k, w]) => w > 0 && D.shapes[k]); let left = 1;
      for (const [k, w] of one) { put(k, s * a * w); left -= w; } put(avg, s * a * left);
    }
    for (const k in r.t || {}) { const v = r.t[k]; if (D.shapes[k]) { put(k, v); continue; } const e = ENDS.find(e => D.shapes[k + e[0]] || D.shapes[k + e[1]]); if (e) put(k + (v < 0 ? e[1] : e[0]), Math.abs(v)); else console.warn('people: no shape ' + k); }
    return L;
  }
  const stamp = r => r.key || (r.key = JSON.stringify(r));
  const faceOf = f => !f ? null : typeof f === 'string' ? API.EXPRESSIONS[f] || null : f;
  // Some shapes (a child's, an old one's, most of the races') are packed for the head and neck alone. The joints below stay with them: a wrist must not leave its hand.
  const headOnly = (k, i) => keep('only' + k, () => { for (let j = 0; j < i.length; j++) if (i[j] < D.n && D.P[i[j] * 3 + 1] < 3.5) return false; return true; });
  function shape(recipe, face) {
    const F = faceOf(face); return keep('shape' + stamp(recipe) + (F ? JSON.stringify(F) : ''), () => {
      const P = new Float32Array(F ? shape(recipe) : D.P), L = F ? Object.entries(F).filter(([k]) => D.shapes['x-' + k]).map(([k, w]) => ['x-' + k, w]) : asks(recipe);
      for (const [k, w] of L) { const { i, d } = D.shapes[k](), n = i.length, q = w / D.step, only = !F && headOnly(k, i); for (let j = 0; j < n; j++) { const o = i[j] * 3; if (only && i[j] >= D.n && D.P[o + 1] < 5.4) continue; P[o] += d[j] * q; P[o + 1] += d[n + j] * q; P[o + 2] += d[2 * n + j] * q; } }
      return P;
    });
  }
  // The same, for a head: the skin under it that those shapes leave out (the top of the chest and the shoulders) goes with the foot of the neck.
  function bust(recipe, face) {
    return keep('shapebust' + stamp(recipe) + (face ? JSON.stringify(faceOf(face)) : ''), () => {
      const P = shape(recipe, face), nk = D.joint['neck01/head'], by = [0, 0, 0], had = new Set(); for (const [k, w] of asks(recipe)) { const { i, d } = D.shapes[k](); if (!headOnly(k, i)) continue; const n = i.length, q = w / D.step; for (let j = 0; j < n; j++) { if (i[j] === nk) for (let c = 0; c < 3; c++) by[c] += d[c * n + j] * q; else if (i[j] < D.n) had.add(i[j]); } }
      if (!had.size) return P; const ok = keep('pickhead', PICK.head), O = new Float32Array(P); for (let v = 0; v < 13380; v++) if (!had.has(v) && ok(v)) for (let c = 0; c < 3; c++) O[v * 3 + c] += by[c]; return O;
    });
  }
  const jointAt = (P, k) => { const o = D.joint[k] * 3; return [P[o], P[o + 1], P[o + 2]]; };

  // ---------------------------------------------------------------- pieces of the mesh, and one step of smoothing
  // A piece is a list of quads (corners) with the vertices they use. fine() splits each quad in four, on Catmull and Clark's surface.
  const share = (v, names) => { let s = 0; for (let k = 0; k < 4; k++) if (names.has(D.bones[D.bone[v * 4 + k]])) s += D.weight[v * 4 + k]; return s / 255; };
  const set = re => new Set(D.bones.filter(b => re.test(b)));
  function piece(name, quads) { return { name, quads, triangles: null }; }
  const PICK = {
    // the head, the neck and the top of the chest that a collar leaves bare
    head: () => { const h = set(/^(head|jaw|neck)/), B = D.P; return v => { const x = Math.abs(B[v * 3]), y = B[v * 3 + 1], z = B[v * 3 + 2]; return share(v, h) > .02 && y > 5.66 + 2.6 * Math.max(0, x - .4 - .1 * smooth(-.1, .3, z)) || y > 5.05 && x < .42 && z > .1; }; },
    // the same without a neck, for a head in a cowl
    face: () => { const h = set(/^(head|jaw)/); return v => share(v, h) > .55; },
    hand1: () => handPick('L'), hand0: () => handPick('R'),
    arm1: () => { const h = set(/^(upperarm|lowerarm|wrist|metacarpal|finger).*L$/); return v => share(v, h) > .35; }, arm0: () => { const h = set(/^(upperarm|lowerarm|wrist|metacarpal|finger).*R$/); return v => share(v, h) > .35; },
    // an arm that goes into a glove: it ends inside the cuff
    cuff1: () => { const a = PICK.arm1(), h = set(/^(wrist|metacarpal|finger).*L$/); return v => a(v) && share(v, h) < .5; }, cuff0: () => { const a = PICK.arm0(), h = set(/^(wrist|metacarpal|finger).*R$/); return v => a(v) && share(v, h) < .5; },
    body: () => () => true,
  };
  function handPick(s) { const h = set(new RegExp('^(wrist|metacarpal|finger).*' + s + '$')); return v => share(v, h) > .04; }
  const region = name => keep('region' + name, () => { const ok = PICK[name](), F = D.faces.body, q = [], C = D.corner; for (let i = 0; i < F.length; i += 4) if (ok(C[F[i]]) && ok(C[F[i + 1]]) && ok(C[F[i + 2]]) && ok(C[F[i + 3]])) q.push(F[i], F[i + 1], F[i + 2], F[i + 3]); return piece(name, q); });
  const coarse = (name, k) => keep('coarse' + name + k, () => { const cut = name.startsWith('cuff'), ok = PICK[cut ? name.replace('cuff', 'arm') : name](), past = cut && PICK[name](), L = D.level[k], t = [], C = D.corner; for (let i = 0; i < L.length; i += 3) if (ok(C[L[i]]) && ok(C[L[i + 1]]) && ok(C[L[i + 2]]) && (!cut || past(C[L[i]]) || past(C[L[i + 1]]) || past(C[L[i + 2]]))) t.push(L[i], L[i + 1], L[i + 2]); return { name: name + k, quads: null, triangles: t }; });
  // Where the finer mesh's points come from: faces, edges, corners of the coarser one.
  const split = p => keep('split' + p.name, () => {
    const C = D.corner, q = p.quads, nq = q.length / 4, vid = new Map(), V = [], at = v => { let i = vid.get(v); if (i === undefined) { vid.set(v, i = V.length); V.push(v); } return i; };
    for (const c of q) at(C[c]); const nv = V.length, E = new Map(), edges = [], quadV = new Int32Array(q.length); for (let i = 0; i < q.length; i++) quadV[i] = at(C[q[i]]);
    const edge = (a, b, f) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let e = E.get(k); if (e === undefined) { E.set(k, e = edges.length); edges.push([a, b, f, -1]); } else edges[e][3] = f; return e; };
    const fe = new Int32Array(q.length); for (let f = 0; f < nq; f++) for (let k = 0; k < 4; k++) fe[f * 4 + k] = edge(quadV[f * 4 + k], quadV[f * 4 + (k + 1) % 4], f);
    // the new corners: old ones, one on each edge of each sheet, one in the middle of each face
    const cid = new Map(), from = [], cv = [], corner = (k, a, v) => { let i = cid.get(k); if (i === undefined) { cid.set(k, i = from.length); from.push(a); cv.push(v); } return i; }, idx = [];
    for (let f = 0; f < nq; f++) {
      const c = [0, 1, 2, 3].map(k => q[f * 4 + k]), m = corner('f' + f, c, nv + edges.length + f), o = c.map((a, k) => corner('c' + a, [a], quadV[f * 4 + k])), e = c.map((a, k) => { const b = c[(k + 1) % 4]; return corner('e' + Math.min(a, b) + '_' + Math.max(a, b), [a, b], nv + fe[f * 4 + k]); });
      for (let k = 0; k < 4; k++) idx.push(o[k], e[k], m, e[(k + 3) % 4]);
    }
    const val = new Uint8Array(nv), rim = new Uint8Array(nv); for (const e of edges) { val[e[0]]++; val[e[1]]++; if (e[3] < 0) { rim[e[0]] = 1; rim[e[1]] = 1; } }
    return { V, nv, nq, quadV, edges, val, rim, idx, from, cv, points: nv + edges.length + nq };
  });
  // hold: the open edge stays where the coarser mesh has it, so that a finer piece fits onto a coarser one.
  function finer(S, P, hold) {
    const { V, nv, nq, quadV, edges, val, rim } = S, ne = edges.length, O = new Float32Array(S.points * 3), fo = nv + ne;
    for (let f = 0; f < nq; f++) for (let k = 0; k < 3; k++) { let s = 0; for (let j = 0; j < 4; j++) s += P[V[quadV[f * 4 + j]] * 3 + k]; O[(fo + f) * 3 + k] = s / 4; }
    const F = new Float32Array(nv * 3), R = new Float32Array(nv * 3), nf = new Uint8Array(nv);
    for (let f = 0; f < nq; f++) for (let j = 0; j < 4; j++) { const v = quadV[f * 4 + j]; nf[v]++; for (let k = 0; k < 3; k++) F[v * 3 + k] += O[(fo + f) * 3 + k]; }
    for (let i = 0; i < ne; i++) {
      const [a, b, f, g] = edges[i]; for (let k = 0; k < 3; k++) {
        const m = (P[V[a] * 3 + k] + P[V[b] * 3 + k]) / 2; O[(nv + i) * 3 + k] = g < 0 ? m : (m * 2 + O[(fo + f) * 3 + k] + O[(fo + g) * 3 + k]) / 4;
        if (g < 0 || !(rim[a])) R[a * 3 + k] += m; if (g < 0 || !(rim[b])) R[b * 3 + k] += m;
      }
    }
    for (let v = 0; v < nv; v++) for (let k = 0; k < 3; k++) { const p = P[V[v] * 3 + k], n = val[v]; O[v * 3 + k] = rim[v] ? hold ? p : p * .75 + R[v * 3 + k] / 8 : (F[v * 3 + k] / nf[v] + 2 * R[v * 3 + k] / n + (n - 3) * p) / n; }
    return O;
  }
  // Geometry of a piece from the points of every vertex: normals over the whole surface, no break at the edges of the sheet. paint(v, c) gives the colour of a vertex.
  function build(p, P, paint, { fine = false, normals, hold } = {}) {
    let idx, uv, pos, nor, col, vert;
    const C = D.corner;
    if (fine && p.quads) {
      const S = split(p), O = finer(S, P, hold), n = S.from.length; idx = []; uv = new Float32Array(n * 2); pos = new Float32Array(n * 3); nor = new Float32Array(n * 3); col = new Float32Array(n * 3);
      const N = facing(S.idx, S.cv, O, S.points, 4); if (hold) { const W = normals || whole(P), set3 = (i, a, b) => { const m = [0, 1, 2].map(k => W[a * 3 + k] + W[b * 3 + k]), l = Math.hypot(...m) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] = m[k] / l; }; for (let v = 0; v < S.nv; v++) if (S.rim[v]) set3(v, S.V[v], S.V[v]); S.edges.forEach(([a, b, , g], i) => { if (g < 0) set3(S.nv + i, S.V[a], S.V[b]); }); }
      const c0 = [0, 0, 0], tone = new Float32Array(D.n * 3).fill(-1), at = v => { const o = v * 3; if (tone[o] < 0) { paint(v, c0); tone[o] = c0[0]; tone[o + 1] = c0[1]; tone[o + 2] = c0[2]; } return o; };
      for (let i = 0; i < n; i++) {
        const v = S.cv[i] * 3, a = S.from[i], w = 1 / a.length; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = O[v + k]; nor[i * 3 + k] = N[v + k]; }
        for (const c of a) { uv[i * 2] += D.uv[c * 2] * w; uv[i * 2 + 1] += D.uv[c * 2 + 1] * w; const o = at(C[c]); for (let k = 0; k < 3; k++) col[i * 3 + k] += tone[o + k] * w; }
      }
      for (let i = 0; i < S.idx.length; i += 4) { const [a, b, c, d] = S.idx.slice(i, i + 4); idx.push(a, b, c, a, c, d); }
    } else {
      const src = p.quads || p.triangles, w = p.quads ? 4 : 3, id = new Map(), L = [], at = c => { let i = id.get(c); if (i === undefined) { id.set(c, i = L.length); L.push(c); } return i; }; idx = [];
      for (let i = 0; i < src.length; i += w) { const a = at(src[i]), b = at(src[i + 1]), c = at(src[i + 2]); idx.push(a, b, c); if (w === 4) idx.push(a, c, at(src[i + 3])); }
      // a coarser mesh keeps the normals of the full one, so its shading does not change with distance
      const N = normals || whole(P), n = L.length, c0 = [0, 0, 0]; uv = new Float32Array(n * 2); pos = new Float32Array(n * 3); nor = new Float32Array(n * 3); col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const c = L[i], v = C[c]; uv[i * 2] = D.uv[c * 2]; uv[i * 2 + 1] = D.uv[c * 2 + 1]; paint(v, c0); for (let k = 0; k < 3; k++) { pos[i * 3 + k] = P[v * 3 + k]; nor[i * 3 + k] = N[v * 3 + k]; col[i * 3 + k] = c0[k]; } }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); return g;
  }
  function facing(F, cv, P, n, w) {
    const N = new Float32Array(n * 3), v = i => (cv ? cv[F[i]] : F[i]) * 3;
    for (let i = 0; i < F.length; i += w) {
      const a = v(i), b = v(i + 1), c = v(i + 2), d = w === 4 ? v(i + 3) : a, ux = P[c] - P[a], uy = P[c + 1] - P[a + 1], uz = P[c + 2] - P[a + 2]; let vx, vy, vz;
      if (w === 4) { vx = P[d] - P[b]; vy = P[d + 1] - P[b + 1]; vz = P[d + 2] - P[b + 2]; } else { vx = P[c] - P[b]; vy = P[c + 1] - P[b + 1]; vz = P[c + 2] - P[b + 2]; }
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const o of w === 4 ? [a, b, c, d] : [a, b, c]) { N[o] += x; N[o + 1] += y; N[o + 2] += z; }
    }
    for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N;
  }
  const bodyV = () => keep('bodyV', () => { const F = D.faces.body, o = new Uint16Array(F.length); for (let i = 0; i < F.length; i++) o[i] = D.corner[F[i]]; return o; });
  const whole = P => facing(bodyV(), null, P, D.all, 4);
  // Who is next to whom, for smoothing.
  const ring = () => keep('ring', () => { const F = bodyV(), S = Array.from({ length: D.n }, () => new Set()); for (let i = 0; i < F.length; i += 4) for (let k = 0; k < 4; k++) { const a = F[i + k], b = F[i + (k + 1) % 4]; S[a].add(b); S[b].add(a); } const at = new Uint32Array(D.n + 1), to = []; S.forEach((s, i) => { to.push(...s); at[i + 1] = to.length; }); return { at, to: new Uint16Array(to) }; });
  function relax(P, times, k = .5) {
    const { at, to } = ring(); let A = P, B = new Float32Array(P);
    for (let q = 0; q < times; q++) { for (let v = 0; v < D.n; v++) { const a = at[v], b = at[v + 1], o = v * 3; if (a === b) continue; let x = 0, y = 0, z = 0; for (let i = a; i < b; i++) { const u = to[i] * 3; x += A[u]; y += A[u + 1]; z += A[u + 2]; } const n = b - a; B[o] = A[o] + (x / n - A[o]) * k; B[o + 1] = A[o + 1] + (y / n - A[o + 1]) * k; B[o + 2] = A[o + 2] + (z / n - A[o + 2]) * k; } const s = A === P ? new Float32Array(P) : A; A = B; B = s; }
    return A;
  }

  // ---------------------------------------------------------------- skin tone, vertex by vertex: what the plain colour of a figure's skin is multiplied by
  // Places are taken from the undistorted mesh, so they sit on the same lips and knuckles whoever wears them.
  const join = (a, b) => { const g = new T.BufferGeometry(), n = a.attributes.position.count; for (const k of ['position', 'normal', 'uv', 'color']) { const A = a.attributes[k], B = b.attributes[k], q = new Float32Array(A.array.length + B.array.length); q.set(A.array); q.set(B.array, A.array.length); g.setAttribute(k, new T.BufferAttribute(q, A.itemSize)); } const i = [...a.index.array, ...Array.from(b.index.array, v => v + n)]; g.setIndex(n + b.attributes.position.count > 65535 ? new T.Uint32BufferAttribute(i, 1) : new T.Uint16BufferAttribute(i, 1)); return g; };
  const LIPS = () => keep('lips', () => { const m = new Float32Array(D.n); for (const k of ['mouth-upperlip-volume-incr', 'mouth-lowerlip-volume-incr']) { const { i, d } = D.shapes[k](), n = i.length; let top = 0; for (let j = 0; j < n; j++) top = Math.max(top, Math.hypot(d[j], d[n + j], d[2 * n + j])); for (let j = 0; j < n; j++) if (i[j] < D.n) m[i[j]] = Math.max(m[i[j]], smooth(.12, .4, Math.hypot(d[j], d[n + j], d[2 * n + j]) / top)); } return m; });
  // Hollows: how much the surface folds in at each vertex, from the smoothed body.
  const hollow = P => { const S = relax(P, 6), N = whole(P), o = new Float32Array(D.n + 1); for (let v = 0; v < D.n; v++) { const i = v * 3; o[v] = (S[i] - P[i]) * N[i] + (S[i + 1] - P[i + 1]) * N[i + 1] + (S[i + 2] - P[i + 2]) * N[i + 2]; } return o; };
  const LIGHT = .92 / .665;
  const tone = (recipe, o = {}) => {
    const L = LIPS(), B = D.P, roots = o.scalp, grown = o.beard, f = recipe.sex || 0, old = recipe.old || 0, hol = hollow(shape(recipe)), beard = o.stubble || 0, lip = o.lip ?? mix(.55, 1, f), brow = o.brow || 0, flush = o.flush ?? 1;
    return (v, c) => {
      const x = Math.abs(B[v * 3]), y = B[v * 3 + 1], z = B[v * 3 + 2], face = z > .35 && y > 6 ? 1 : 0; let r = 1, g = 1, b = 1;
      const put = (a, R, G, Q) => { r *= 1 + (R - 1) * a; g *= 1 + (G - 1) * a; b *= 1 + (Q - 1) * a; };
      const h = clamp(hol[v] * (y > 6 ? 5 : 8), -.5, 1) * (y > 6 ? (1 - .3 * f) * (recipe.muscle >= 1 ? .55 : 1) * (1 - .8 * smooth(.24, .38, x) * smooth(7.14, 7.02, y) * smooth(6.15, 6.4, y) * face) : 1);   // the open cheek is modelled by the light alone: painted as well, it looks like dirt
      if (h > 0) put(h * (y > 6 ? 1 : .5), y > 6 ? .66 : .55, y > 6 ? .54 : .44, y > 6 ? .5 : .4); else put(-h, 1.12, 1.1, 1.08);
      if (y > 6) {
        put(flush * .5 * gauss(x - .42, .2) * gauss(y - 6.98, .19) * face, 1.03, .82, .8); put(flush * .5 * gauss(x, .17) * gauss(y - 6.95, .17) * smooth(1, 1.25, z), 1.03, .82, .79);     // cheeks, nose
        put(.3 * smooth(.68, .76, x) * smooth(6.85, 6.95, y) * smooth(7.45, 7.36, y) * smooth(.26, .34, z) * smooth(.68, .6, z), 1.02, .78, .74);           // ears
        put((.3 - .12 * f + .25 * old) * gauss(x - .31, .19) * gauss(y - 7.27, .15) * face, .86, .74, .76);     // round the eyes
        if (L[v]) put(L[v] * lip, .84 + .05 * f, mix(.62, .5, f), mix(.62, .52, f));
        if (beard) put(beard * smooth(6.98 - .2 * smooth(.3, .7, x), 6.78 - .1 * smooth(.3, .7, x) + .5 * smooth(.6, .72, x), y) * (1 - L[v]) * smooth(5.95, 6.25, y) * smooth(-.15, .2, z), .6, .62, .66);
        if (brow) put(brow * gauss(y - (7.425 + .28 * Math.min(.36, x) - .4 * Math.max(0, x - .43)), .05) * smooth(.1, .17, x) * smooth(.66, .5, x) * face, .3, .27, .26);
      }
      // skin under hair takes the hair's colour: dark, so that a parting or a thin place looks like one
      if (roots && y > 6.3) { const a = API.scalp(v, roots.line) * .8; put(a, ...roots.tint); } if (grown) { const a = API.beardField(v, grown.style) * .74; put(a, ...grown.tint); }
      c[0] = r * LIGHT; c[1] = g * LIGHT; c[2] = b * LIGHT;   // the painted sheet is darker than white by as much
    };
  };

  // ---------------------------------------------------------------- heads
  // The head group of a figure sits between the eyes and is scaled unevenly (its older heads were wider than people are). A head from here keeps its true proportions.
  const UNIT = .1;   // metres to a unit
  // The middle of a head in the mesh: between the eyes, and over the joint it turns on.
  const middle = P => { const V = balls('eyeL'); let y = 0; for (const v of V) y += P[v * 3 + 1]; return [0, y / V.length, jointAt(P, 'head/head')[2] - .12]; };
  const balls = s => keep('ball' + s, () => [...new Set([...D.faces[s]].map(c => D.corner[c]))]);
  // Which of the file's coarser bodies a level is cut from: .5 is between the whole mesh and the middle distance.
  const step = lod => lod > 1 ? 700 : lod >= 1 ? 2200 : 7200;
  function head({ recipe, face, lod = 0, scale = [.8, .73, .76], trunk = null, wide = [1, 1], big = 1, stubble = 0, brow = 0, browTint = 1, lip, flush, neck = true, scalp, beard, collar = 0, tuck = 0 }) {
    const R = recipe, F = faceOf(face), key = ['head', stamp(R), F ? JSON.stringify(F) : '', lod, scale.map(v => v.toFixed(4)), trunk ? trunk.map(v => v.toFixed(4)) : '', wide, big, stubble, brow, browTint, lip, flush, neck, scalp && [scalp.line, scalp.tint], beard && [beard.style, beard.tint], collar, tuck].join('|');
    return keep(key, () => {
      const P0 = bust(R, F), P = new Float32Array(P0), k = UNIT * big, M = middle(shape(R)), E = M[1], BACK = M[2], nk = jointAt(shape(R), 'neck01/head'), sx = k / scale[0] / wide[0], sy = k / scale[1], sz = k / scale[2] / wide[1];
      // trunk: the 12 numbers that take a point of the trunk's frame into the head's; the neck runs from one to the other
      const low = trunk && ((x, y, z) => { const thin = 1 - collar * smooth(nk[1] + 1, nk[1] + .3, y) - tuck * smooth(nk[1] + .1, nk[1] - .16, y), X = x * k * thin / wide[0], Y = .618 + (y - nk[1]) * k * 1.15, Z = ((z - nk[2]) * k * thin - .018) / wide[1]; return [trunk[0] * X + trunk[3] * Y + trunk[6] * Z + trunk[9], trunk[1] * X + trunk[4] * Y + trunk[7] * Z + trunk[10], trunk[2] * X + trunk[5] * Y + trunk[8] * Z + trunk[11]]; });
      const own = w => { for (let i = 0; i < D.all; i++) { const o = i * 3, x = P0[o], y = P0[o + 1], z = P0[o + 2], hx = x * sx, hy = (y - E) * sy, hz = (z - BACK) * sz, t = low ? w(i) : 1; if (t > .999) { P[o] = hx; P[o + 1] = hy; P[o + 2] = hz; } else { const q = low(x, y, z); P[o] = mix(q[0], hx, t); P[o + 1] = mix(q[1], hy, t); P[o + 2] = mix(q[2], hz, t); } } };
      const N = ['neck01', 'neck02', 'neck03'].map(b => D.bones.indexOf(b)), H = D.bones.indexOf('head'), J = D.bones.indexOf('jaw');
      own(i => { if (i >= D.n) return D.P[i * 3 + 1] > 6 ? 1 : 0; let t = 0; for (let j = 0; j < 4; j++) { const b = D.bone[i * 4 + j], w = D.weight[i * 4 + j] / 255; t += w * (b === H || b === J ? 1 : b === N[2] ? .78 : b === N[1] ? .5 : b === N[0] ? .2 : 0); } return t; });
      const paint = tone(R, { stubble, brow, lip, flush, scalp, beard }), part = neck ? 'head' : 'face', piece = lod > 0 ? coarse(part, step(lod)) : region(part);
      const out = { skin: build(piece, P, paint, { fine: lod < 0 }) }; out.P = P; out.eyes = eyes(P, lod); if (lod < 1) out.lash = lashes(P);
      const open = F && (F['mouth-open'] || 0) + (F['mouth-parling'] || 0) + (F['mouth-upward-retraction'] || 0) * .4 > .15; if (lod < 1) out.brow = brows(P, lod < 0 ? 300 : 90, brow || .4, R, browTint); if (open && lod < 2) out.teeth = strips(P, ['teethU', 'teethL', 'tongue'], true);
      return out;
    });
  }
  // How far the skin of a neck stands out: (angle, y) -> metres from the upright line at z = mid. P: the points of a head (head().P); M: the 16 numbers from its frame into the trunk's.
  function neckline(P, M, mid = -.015) {
    const A = 48, Y = 14, Y0 = .57, DY = .01, G = new Float32Array(A * Y), q = region('head').quads, at = v => { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; return [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14] - mid]; };
    for (let n = 0; n < q.length; n += 4) { const C = [0, 1, 2, 3].map(i => at(D.corner[q[n + i]])); if (Math.min(...C.map(p => p[1])) > .72 || Math.max(...C.map(p => p[1])) < .56) continue;
      for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) { const s = i / 5, t = j / 5, p = [0, 1, 2].map(k => mix(mix(C[0][k], C[1][k], s), mix(C[3][k], C[2][k], s), t)), b = Math.round((p[1] - Y0) / DY); if (b < 0 || b >= Y) continue; const a = (Math.round(Math.atan2(p[0], p[2]) / (2 * PI) * A) + A) % A, o = b * A + a; G[o] = Math.max(G[o], Math.hypot(p[0], p[2])); } }
    const W = G.map((r, o) => { const b = o - o % A; return Math.max(r, G[b + (o + 1) % A], G[b + (o + A - 1) % A]); });   // the widest within a step either way, since a collar is drawn with straight pieces
    return (a, y) => { const u = ((a / (2 * PI) * A) % A + A) % A, v = Math.min(Y - 1.001, Math.max(0, (y - Y0) / DY)), i = u | 0, j = v | 0, g = (m, n) => W[n * A + m % A]; return mix(mix(g(i, j), g(i + 1, j), u - i), mix(g(i, j + 1), g(i + 1, j + 1), u - i), v - j); };
  }
  // Something worn on the head, cut from the head itself: the surface where field(x, y, z) > 0 (places on the undistorted mesh, x to the figure's left), a little way out, with a turned edge.
  function shell({ recipe, field, off = .004, rim = .003, lod = 0, scale = [.8, .73, .76], wide = [1, 1], big = 1, name, part = 'face', soft = 0, puff }) {
    return keep(['shell', name, stamp(recipe), lod, scale.map(v => v.toFixed(4)), wide, big, off].join('|'), () => {
      const R0 = shape(recipe), P = soft ? relax(R0, soft, .5) : R0, W = soft && whole(P); if (soft) for (let v = 0; v < D.n; v++) { const i = v * 3, d = (R0[i] - P[i]) * W[i] + (R0[i + 1] - P[i + 1]) * W[i + 1] + (R0[i + 2] - P[i + 2]) * W[i + 2]; if (d > 0 && D.P[i + 1] > 7.45) for (let k = 0; k < 3; k++) P[i + k] += W[i + k] * d; }   // it bridges hollows, and nothing pokes through it
      const M = middle(R0), k = UNIT * big, p = region(part), S = split(p), fine = lod < 1, O = fine ? finer(S, P) : P, B = fine ? finer(S, D.P) : D.P, n = fine ? S.points : D.all;
      const F = fine ? S.idx.map(i => S.cv[i]) : p.quads.map(c => D.corner[c]), N = facing(F, null, O, n, 4), uvOf = new Map(); if (fine) S.cv.forEach((v, i) => { if (!uvOf.has(v)) uvOf.set(v, S.from[i].reduce((s, c) => [s[0] + D.uv[c * 2] / S.from[i].length, s[1] + D.uv[c * 2 + 1] / S.from[i].length], [0, 0])); }); else p.quads.forEach(c => { if (!uvOf.has(D.corner[c])) uvOf.set(D.corner[c], [D.uv[c * 2], D.uv[c * 2 + 1]]); });
      const f = new Map(), val = v => { let q = f.get(v); if (q === undefined) f.set(v, q = field(B[v * 3], B[v * 3 + 1], B[v * 3 + 2])); return q; }, id = new Map(), pos = [], nor = [], uv = [], idx = [], edge = [];
      const put = (key, w) => { let i = id.get(key); if (i !== undefined) return i; id.set(key, i = pos.length / 3); const a = [0, 0, 0], m = [0, 0, 0], u = [0, 0], q0 = [0, 0, 0]; for (const [v, t] of w) { for (let c = 0; c < 3; c++) { a[c] += O[v * 3 + c] * t; m[c] += N[v * 3 + c] * t; q0[c] += B[v * 3 + c] * t; } const q = uvOf.get(v); u[0] += q[0] * t; u[1] += q[1] * t; } const l = len(m) || 1, h = off + (puff ? puff(...q0) : 0); pos.push(...[0, 1, 2].map(c => ((a[c] - M[c]) * k + m[c] / l * h) / scale[c] / (c === 1 ? 1 : wide[c / 2]))); const m2 = unit([m[0] * scale[0] * wide[0], m[1] * scale[1], m[2] * scale[2] * wide[1]]); nor.push(...m2); uv.push(...u); return i; };
      const cross2 = (a, b) => { const x = val(a), y = val(b), t = x / (x - y); return a < b ? put(a * 1e6 + b + .5, [[a, 1 - t], [b, t]]) : put(b * 1e6 + a + .5, [[b, t], [a, 1 - t]]); };
      for (let i = 0; i < F.length; i += 4) for (const T3 of [[F[i], F[i + 1], F[i + 2]], [F[i], F[i + 2], F[i + 3]]]) { const L = []; let e0 = -1, e1 = -1; for (let j = 0; j < 3; j++) { const a = T3[j], b = T3[(j + 1) % 3], x = val(a) > 0, y = val(b) > 0; if (x) L.push(put(a, [[a, 1]])); if (x !== y) { const c = cross2(a, b); L.push(c); if (x) e0 = c; else e1 = c; } } for (let j = 2; j < L.length; j++) idx.push(L[0], L[j - 1], L[j]); if (e0 >= 0 && e1 >= 0 && e0 !== e1) edge.push([e0, e1]); }
      if (rim) { const inn = new Map(), to = i => { let j = inn.get(i); if (j === undefined) { inn.set(i, j = pos.length / 3); for (let c = 0; c < 3; c++) pos.push(pos[i * 3 + c] - nor[i * 3 + c] * (off + rim) / scale[c]); nor.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); uv.push(uv[i * 2], uv[i * 2 + 1]); } return j; }; for (const [a, b] of edge) { const c = to(a), d = to(b); idx.push(a, c, b, b, c, d); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv.map(v => v * 4), 2)); g.setIndex(idx); return g;
    });
  }
  // Two balls with a cornea, looking ahead; u runs over a strip of painted irises (characters.js shifts it to the right one).
  function eyes(P, lod) {
    const n = lod > 1 ? 6 : lod >= 1 ? 8 : lod > 0 ? 14 : 20, m = lod > 1 ? 3 : lod >= 1 ? 4 : lod > 0 ? 7 : 11, pos = [], uv = [], idx = [], nor = [];
    for (const s of ['eyeL', 'eyeR']) {
      const V = balls(s), lo = [9, 9, 9], hi = [-9, -9, -9]; for (const v of V) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[v * 3 + k]); hi[k] = Math.max(hi[k], P[v * 3 + k]); }
      const c = [0, 1, 2].map(k => (lo[k] + hi[k]) / 2), r = [0, 1, 2].map(k => (hi[k] - lo[k]) / 2 * .985), o = pos.length / 3; pos.push(c[0], c[1], c[2] + r[2] * 1.035); nor.push(0, 0, 1); uv.push(.5, .5);
      for (let j = 1; j <= m; j++) for (let i = 0; i < n; i++) { const a = j / m * 1.45, b = i / n * 2 * PI, x = Math.sin(a) * Math.cos(b), y = Math.sin(a) * Math.sin(b), z = Math.cos(a), k = 1 + .035 * smooth(.56, .2, a); pos.push(c[0] + x * r[0] * k, c[1] + y * r[1] * k, c[2] + z * r[2] * k); nor.push(x, y, z); uv.push(.5 + .5 * a / 1.45 * Math.cos(b), .5 + .5 * a / 1.45 * Math.sin(b)); }
      for (let i = 0; i < n; i++) { const q = (i + 1) % n; idx.push(o, o + 1 + i, o + 1 + q); for (let j = 0; j < m - 1; j++) { const a = o + 1 + j * n; idx.push(a + i, a + n + i, a + q, a + q, a + n + i, a + n + q); } }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  // A place on the undistorted face, found again on any face: the triangle over (x, y) and how much of each corner.
  const spot = (x, y) => keep('spot' + x.toFixed(3) + '/' + y.toFixed(3), () => {
    const F = bodyV(), B = D.P; let best = null, top = -9; for (let i = 0; i < F.length; i += 4) { if (B[F[i] * 3 + 2] < .3 || B[F[i] * 3 + 1] < 6) continue; for (const [a, b, c] of [[F[i], F[i + 1], F[i + 2]], [F[i], F[i + 2], F[i + 3]]]) {
      const ax = B[a * 3], ay = B[a * 3 + 1], bx = B[b * 3] - ax, by = B[b * 3 + 1] - ay, cx = B[c * 3] - ax, cy = B[c * 3 + 1] - ay, d = bx * cy - cx * by; if (d < 1e-7) continue; const u = ((x - ax) * cy - cx * (y - ay)) / d, v = (bx * (y - ay) - (x - ax) * by) / d; if (u < -.001 || v < -.001 || u + v > 1.001) continue;
      const z = B[a * 3 + 2] * (1 - u - v) + B[b * 3 + 2] * u + B[c * 3 + 2] * v; if (z > top) { top = z; best = [a, b, c, 1 - u - v, u, v]; } } }
    return best;
  });
  const on = (P, x, y, lift = 0, N) => { const s = spot(x, y); if (!s) return null; const o = [0, 0, 0]; for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) o[k] += (P[s[j] * 3 + k] + (N ? N[s[j] * 3 + k] * lift : 0)) * s[j + 3]; return o; };
  // Brows: single short hairs, each to a point, that rise at the nose, lie back over the arch and thin out towards the temple.
  // tint: how much lighter or darker than the hair of the head they are.
  function brows(P, n, thick, recipe, tint = 1) {
    const warm = tint > 1 ? 1 + .22 * (tint - 1) : 1;
    const N = whole(P), pos = [], nor = [], uv = [], col = [], idx = []; let q = 9; const R = () => (q = q * 16807 % 2147483647) / 2147483647, f = recipe.sex || 0, high = mix(.066, .036, f) * (.55 + .7 * thick), y0 = x => 7.40 + .26 * Math.min(.36, x) + mix(0, .035, f) - .45 * Math.max(0, x - .43);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const t = Math.pow(R(), .85), x = .13 + .43 * t, w = high * (1 - .75 * t * t) * (.55 + .45 * smooth(0, .12, t)), e = (R() + R() - 1) * 1.15, y = y0(x) + e * w * .5, l = (.055 + .035 * R()) * (1 - .2 * t), a = mix(.8, -.14, smooth(0, .28, t)) - e * .45 * smooth(.05, .4, t) + (R() - .5) * .2, o = pos.length / 3, b = (n > 100 ? .005 : .012) * (.75 + .5 * R()), shade = tint * (.8 + .45 * R()), u = .04 + .04 * R();
      for (let k = 0; k <= 2; k++) { const v = k / 2, w = b * (k === 2 ? .12 : 1), p = on(P, s * (x + Math.cos(a) * l * v), y + Math.sin(a) * l * v, .0006 + .0014 * v, N), r = on(P, s * (x + Math.cos(a) * l * v - Math.sin(a) * w), y + Math.sin(a) * l * v + Math.cos(a) * w, .0006 + .0014 * v, N); if (!p || !r) { pos.length = o * 3; nor.length = o * 3; uv.length = o * 2; col.length = o * 3; break; } pos.push(...p, ...r); nor.push(0, .3, .95, 0, .3, .95); uv.push(u, .1 + .88 * v, u + .05, .1 + .88 * v); { const c = [shade * warm, shade, shade / warm]; col.push(...c, ...c); } }
      if (pos.length / 3 === o + 6) for (let k = 0; k < 2; k++) { const c = o + k * 2; s > 0 ? idx.push(c, c + 2, c + 1, c + 1, c + 2, c + 3) : idx.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col.map(v => v / .52), 3)); g.setIndex(idx); return g;
  }
  // The small parts beside the skin: lashes, teeth and tongue, as they are in the mesh.
  function lashes(P) {
    const pos = [], idx = [];
    for (const n of ['lashL1', 'lashL2', 'lashR1', 'lashR2']) {
      const F = D.faces[n], lid = balls(n[4] === 'L' ? 'eyeL' : 'eyeR'), c = [0, 0, 0]; for (const v of lid) for (let k = 0; k < 3; k++) c[k] += P[v * 3 + k] / lid.length;
      const V = [...new Set([...F].map(q => D.corner[q]))], d = v => Math.hypot(P[v * 3] - c[0], P[v * 3 + 1] - c[1], P[v * 3 + 2] - c[2]), E = new Map(); for (let i = 0; i < F.length; i += 4) for (let k = 0; k < 4; k++) { const a = D.corner[F[i + k]], b = D.corner[F[i + (k + 1) % 4]]; for (const [p, q] of [[a, b], [b, a]]) if (d(q) < d(p) - 1e-6) { const w = E.get(p), l = Math.hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]), z = (d(p) - d(q)) / l; if (!w || z > w[1]) E.set(p, [q, z]); } }
      const up = V.reduce((s, v) => s + P[v * 3 + 1], 0) / V.length > c[1], far = .5, id = new Map(); if (!up) continue;   // the lower lashes are too fine to show: their sheet reads as a dark chip under the eye
     
      for (const v of V) { let q = v, g = 0; while (E.get(q) && E.get(q)[1] > .55 && g++ < 6) q = E.get(q)[0]; id.set(v, pos.length / 3); for (let k = 0; k < 3; k++) pos.push(mix(P[q * 3 + k], P[v * 3 + k], far)); }
      for (let i = 0; i < F.length; i += 4) { const q = [0, 1, 2, 3].map(k => id.get(D.corner[F[i + k]])); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function strips(P, names, tinted) {
    const pos = [], idx = [], col = [], uv = [];
    for (const n of names) { const F = D.faces[n], id = new Map(), c0 = n === 'tongue' ? [.62, .2, .18] : [.82, .78, .66]; for (let i = 0; i < F.length; i += 4) { const q = [0, 1, 2, 3].map(k => { const c = F[i + k]; let j = id.get(c); if (j === undefined) { id.set(c, j = pos.length / 3); const v = D.corner[c] * 3; pos.push(P[v], P[v + 1], P[v + 2]); uv.push(D.uv[c * 2], D.uv[c * 2 + 1]); col.push(...c0); } return j; }); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); if (tinted) g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // How far out the head is, by height and angle round its axis, without the ears: in the head group's frame.
  function radial(recipe, scale, wide = [1, 1], big = 1) {
    return keep('radial' + stamp(recipe) + scale.join() + wide + big, () => {
      const { P } = head({ recipe, scale, wide, big, lod: 1 }), F = bodyV(), rows = 120, cols = 180, y0 = -.24, y1 = .2, R = new Float32Array(rows * cols), Z = -.02, B = D.P;
      const ear = v => Math.abs(B[v * 3]) > .66 && B[v * 3 + 1] > 6.7 && B[v * 3 + 1] < 7.6 && B[v * 3 + 2] < .42 && B[v * 3 + 2] > -.32;
      // a child's shoulders are not in its shape and would stand beside the head
      const own = (recipe.child || 0) > .2 && set(/^(head|jaw|neck)/);
      for (let i = 0; i < F.length; i += 4) {
        if (B[F[i] * 3 + 1] < 5.7) continue; const q = [0, 1, 2, 3].map(k => F[i + k]); if (q.some(ear) || own && q.some(v => share(v, own) < .6)) continue;
        const a = q.map(v => { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2] - Z; return [Math.atan2(x, z) / (2 * PI) * cols, (y - y0) / (y1 - y0) * (rows - 1), Math.hypot(x, z)]; }); for (let k = 1; k < 4; k++) { while (a[k][0] - a[0][0] > cols / 2) a[k][0] -= cols; while (a[k][0] - a[0][0] < -cols / 2) a[k][0] += cols; }
        for (const [p, s, t] of [[a[0], a[1], a[2]], [a[0], a[2], a[3]]]) {
          const d = (s[0] - p[0]) * (t[1] - p[1]) - (t[0] - p[0]) * (s[1] - p[1]); if (Math.abs(d) < 1e-9) continue;
          for (let v = Math.max(0, Math.ceil(Math.min(p[1], s[1], t[1]) - .5)); v <= Math.min(rows - 1, Math.floor(Math.max(p[1], s[1], t[1]) + .5)); v++) for (let u = Math.ceil(Math.min(p[0], s[0], t[0]) - .5); u <= Math.floor(Math.max(p[0], s[0], t[0]) + .5); u++) {
            const b = ((u - p[0]) * (t[1] - p[1]) - (t[0] - p[0]) * (v - p[1])) / d, c = ((s[0] - p[0]) * (v - p[1]) - (u - p[0]) * (s[1] - p[1])) / d; if (b < -.3 || c < -.3 || b + c > 1.3) continue;
            const r = p[2] + (s[2] - p[2]) * b + (t[2] - p[2]) * c, o = v * cols + ((u % cols) + cols) % cols; if (r > R[o]) R[o] = r;
          }
        }
      }
      // where the ears were, the skull goes on
      for (let v = 0; v < rows; v++) { const have = []; for (let u = 0; u < cols; u++) if (R[v * cols + u] > 0) have.push(u); if (!have.length) continue; for (let i = 0; i < have.length; i++) { const a = have[i], b = i + 1 < have.length ? have[i + 1] : have[0] + cols; for (let u = a + 1; u < b; u++) { const t = (u - a) / (b - a); R[v * cols + u % cols] = mix(R[v * cols + a], R[v * cols + b % cols], t); } } }
      let top = rows - 1; while (top > 0 && !R[top * cols]) top--; const crown = y0 + (top + .5) / (rows - 1) * (y1 - y0);
      const at = (y, a) => { const v = clamp((y - y0) / (y1 - y0) * (rows - 1), 0, rows - 1.001), u = ((a / (2 * PI) * cols) % cols + cols) % cols, i = v | 0, j = u | 0, fv = v - i, fu = u - j, g = (p, q) => R[p * cols + q % cols]; return (g(i, j) * (1 - fu) + g(i, j + 1) * fu) * (1 - fv) + (g(i + 1, j) * (1 - fu) + g(i + 1, j + 1) * fu) * fv; };
      return { at, z: Z, crown, chin: -.2 };
    });
  }

  // ---------------------------------------------------------------- hands
  // The mesh's own hand is half open; every finger is turned at its joints until it holds what the pose asks (core/characters.js, handPoses).
  const FINGERS = [[2, 1], [3, 2], [4, 3], [5, 4]];
  const turn = (axis, a) => { const [x, y, z] = axis, c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]; };   // columns
  const mul3 = (M, v) => [M[0] * v[0] + M[3] * v[1] + M[6] * v[2], M[1] * v[0] + M[4] * v[1] + M[7] * v[2], M[2] * v[0] + M[5] * v[1] + M[8] * v[2]];
  const mm3 = (A, B) => [...mul3(A, B.slice(0, 3)), ...mul3(A, B.slice(3, 6)), ...mul3(A, B.slice(6, 9))], back3 = M => [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]], ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const between = (a, b) => { const c = cross(a, b), s = len(c), d = dot(a, b); return s < 1e-6 ? ONE : turn(unit(c), Math.atan2(s, d)); };
  // The frame of a hand at rest: columns x (across, to the thumb for a left hand), y (up the arm), z (out of the palm).
  function handFrame(P, S) { const w = jointAt(P, `wrist.${S}/head`), a = jointAt(P, `finger2-1.${S}/head`), b = jointAt(P, `finger5-1.${S}/head`), m = jointAt(P, `finger3-1.${S}/head`), y = unit(sub(w, m)), s = S === 'L' ? 1 : -1; let x = sub(a, b); x = unit(add(x, y, -dot(x, y))).map(v => v * s); return { o: w, M: [...x, ...y, ...cross(x, y)], long: len(sub(w, m)) }; }
  // Where each bone of a hand goes: { bone index: [rotation, from, to] } in the hand's own frame.
  function handBones(P, S, G) {
    const s = S === 'L' ? 1 : -1, F = handFrame(P, S), inv = back3(F.M), loc = p => mul3(inv, sub(p, F.o)), J = k => loc(jointAt(P, k)), out = {}, id = b => D.bones.indexOf(b + '.' + S);
    out[id('wrist')] = [ONE, [0, 0, 0], [0, 0, 0]];
    FINGERS.forEach(([f, m], i) => {
      out[id('metacarpal' + m)] = [ONE, [0, 0, 0], [0, 0, 0]]; const j = [1, 2, 3].map(k => J(`finger${f}-${k}.${S}/head`)), end = J(`finger${f}-3.${S}/tail`), spread = (1.5 - i) * G.spread * s, d0 = [Math.sin(spread), -Math.cos(spread), 0], axis = unit([d0[1], -d0[0], 0]).map(v => -v); let c = 0, at = j[0];
      for (let k = 0; k < 3; k++) { c += G.f[i][k]; const d = add(d0.map(v => v * Math.cos(c)), [0, 0, 1], Math.sin(c)), next = k < 2 ? j[k + 1] : end, was = sub(next, j[k]), n0 = cross(unit(was), [s, 0, 0]), n1 = cross(d, axis.map(v => v * -s * -1));
        // turned so that the bone points along d and the nail keeps to the back of the hand
        const A = basis(unit(was), [1, 0, 0]), B = basis(d, unit(axis[0] < 0 ? axis.map(v => -v) : axis)), M = mm3(B, back3(A)); out[id(`finger${f}-${k + 1}`)] = [M, j[k], at]; at = add(at, mul3(M, was)); }
    });
    const th = (G.wrap || G.thumb).map(d => unit([d[0] * s, d[1], d[2]])), j = [1, 2, 3].map(k => J(`finger1-${k}.${S}/head`)), end = J(`finger1-3.${S}/tail`); let at = j[0];
    for (let k = 0; k < 3; k++) { const was = sub(k < 2 ? j[k + 1] : end, j[k]), M = between(unit(was), th[k]); out[id(`finger1-${k + 1}`)] = [M, j[k], at]; at = add(at, mul3(M, was)); }
    return { bones: out, F, inv };
  }
  const basis = (y, x) => { const X = unit(add(x, y, -dot(x, y))); return [...X, ...y, ...cross(X, y)]; };
  function hand({ recipe, side = 1, pose, name = JSON.stringify(pose), lod = 0, puff = 0, gloved = false }) {
    return keep(['hand', stamp(recipe), side, name, lod, puff, gloved].join('|'), () => {
      const S = side > 0 ? 'L' : 'R', P0 = shape(recipe), H = handBones(P0, S, pose), P = new Float32Array(D.all * 3), p = lod > 0 ? coarse('hand' + +(side > 0), step(lod)) : region('hand' + +(side > 0));
      for (let v = 0; v < D.n; v++) {
        const q = mul3(H.inv, sub([P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]], H.F.o)); let x = 0, y = 0, z = 0;
        for (let j = 0; j < 4; j++) { const w = D.weight[v * 4 + j]; if (!w) continue; const B = H.bones[D.bone[v * 4 + j]]; let a = q; if (B) { a = mul3(B[0], sub(q, B[1])); a = [a[0] + B[2][0], a[1] + B[2][1], a[2] + B[2][2]]; } x += a[0] * w; y += a[1] * w; z += a[2] * w; }
        const k = UNIT / 255; P[v * 3] = x * k; P[v * 3 + 1] = y * k; P[v * 3 + 2] = z * k;
      }
      if (puff) { const N = whole(P); for (let i = 0; i < P.length; i++) P[i] += N[i] * puff; }
      return build(p, P, gloved ? (v, c) => { c[0] = c[1] = c[2] = 1; } : tone(recipe), { fine: lod < 0 });
    });
  }

  // ---------------------------------------------------------------- whole bodies
  // The skin of a figure on its joints. Work is done in the figure's true measure: wide = [x, z] is how the figure is widened as a whole, and is taken out again at the end.
  // j: { arms: [[shoulder, elbow, wrist] x2], legs: [[hip, knee, ankle] x2] } in the trunk's frame, the -x side first; palms, head, soles: matrices into the trunk's frame.
  // girth: metres to a unit across { arm, fore, thigh, shin, hand, foot }; chest: [x, z] at the hips and at the shoulders; gain: how hard the muscles stand out.
  const affine = e => p => [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]];
  const frame = (y, z) => { const Z = unit(add(z, y, -dot(z, y))); return [...cross(y, Z), ...y, ...Z]; };
  // How much of an arm's or leg's fold there is, and which way: the frames of its two bones, front (the biceps, the kneecap) along z.
  function bones2(a, b, c, hint, leg) {
    const Y0 = unit(sub(b, a)), Y1 = unit(sub(c, b)), f = add(Y1, Y0, -dot(Y1, Y0)), s = len(f), t = smooth(.12, .4, s), z = unit(add(hint.map(v => v * (1 - t)), unit(f), leg ? -t : t)), A = frame(Y0, z), R = between(Y0, Y1); return [A, mm3(R, A), len(sub(b, a)), len(sub(c, b))];
  }
  function pose(o) {
    const { recipe, face, j, palms, head: hm, soles, wide, girth, chest, scale, big = 1, gain = 1.4, hands } = o, R = shape(recipe), P0 = face ? shape(recipe, face) : R, B = D.bones, id = b => B.indexOf(b), true3 = p => [p[0] * wide[0], p[1], p[2] * wide[1]], T1 = new Array(B.length);
    const hip = jointAt(R, 'upperleg01.L/head'), sh = jointAt(R, 'upperarm01.L/head'), only = o.only, up = only ? .1 : (j.arms[1][0][1] - j.legs[1][0][1]) / (sh[1] - hip[1]), y0 = only ? j.arms[1][0][1] - (sh[1] - hip[1]) * up : j.legs[1][0][1], lean = o.lean || 0;
    const kx = y => mix(chest[0][0], chest[1][0], smooth(hip[1] + .4, sh[1] - 1.2, y)), kz = y => mix(chest[0][1], chest[1][1], smooth(hip[1] + .4, sh[1] - 1.2, y));
    const torso = p => [p[0] * kx(p[1]), y0 + (p[1] - hip[1]) * up, (p[2] - .12) * kz(p[1]) + lean * smooth(sh[1] - 1, sh[1] + 1, p[1])];
    // the head: upright proportions in the frame of the head group
    const M = middle(R), k = UNIT * big, H = hm && affine(hm), skull = only ? torso : p => true3(H([p[0] * k / scale[0] / wide[0], (p[1] - M[1]) * k / scale[1], (p[2] - M[2]) * k / scale[2] / wide[1]]));
    B.forEach((b, i) => { if (/^(root|pelvis|spine)/.test(b)) T1[i] = torso; if (/^(head|jaw)/.test(b)) T1[i] = skull; }); [['neck01', .25], ['neck02', .55], ['neck03', .85]].forEach(([b, t]) => { T1[id(b)] = p => { const a = torso(p), c = skull(p); return [mix(a[0], c[0], t), mix(a[1], c[1], t), mix(a[2], c[2], t)]; }; });
    B.forEach((b, i) => { if (!T1[i]) T1[i] = torso; });
    for (const s of only ? [only - 1] : [0, 1]) {
      const S = s ? 'L' : 'R', sg = s ? 1 : -1, J = b => jointAt(R, `${b}.${S}/head`), A = [J('upperarm01'), J('lowerarm01'), J('wrist')], Q = j.arms[s].map(true3), bend0 = bones2(...A, [0, 0, 1]), bend1 = bones2(...Q, [-sg * .55, 0, 1]);
      const seg = (F0, F1, from, to, girthX, long, girthZ = girthX) => { const I = back3(F0); return p => { const q = mul3(I, sub(p, from)); q[0] *= girthX; q[1] *= long; q[2] *= girthZ; return add(to, mul3(F1, q)); }; };
      const ka = girth.arm, kf = girth.fore, L0 = bend1[2] / bend0[2], L1 = bend1[3] / bend0[3];
      // the shoulder lifts a little with the arm; near the joint the arm is as broad as the chest it grows from
      const lift = seg(bend0[0], mm3(between(unit(mul3(bend1[0], [0, 1, 0])), unit(add(unit(mul3(bend1[0], [0, 1, 0])), unit(sub(Q[0], [0, Q[0][1] + .12, 0])), .55))), bend1[0]), A[0], Q[0], ka, L0);
      T1[id('upperarm02.' + S)] = seg(bend0[0], bend1[0], A[0], Q[0], ka, L0); T1[id('upperarm01.' + S)] = seg(bend0[0], bend1[0], A[0], Q[0], ka * 1.02, L0 * .97);
      T1[id('shoulder01.' + S)] = p => { const a = torso(p), c = lift(p); return [mix(a[0], c[0], .45), mix(a[1], c[1], .45), mix(a[2], c[2], .45)]; }; T1[id('clavicle.' + S)] = torso;
      // the hand is where the figure holds it; the forearm turns half the way to it
      const HF = handFrame(R, S), PM = palms[s], X = affine(PM), o3 = [PM[12], PM[13], PM[14]], ax = [0, 4, 8].map(c => unit(true3([PM[c], PM[c + 1], PM[c + 2]]))), PF = [...ax[0], ...ax[1], ...ax[2]], HB = handBones(R, S, hands[s]);
      const straight = mm3(mm3(bend1[1], back3(bend0[1])), HF.M), y1 = unit(sub(Q[2], Q[1])), u = unit(add([straight[0], straight[1], straight[2]], y1, -dot([straight[0], straight[1], straight[2]], y1))), v = unit(add(ax[0], y1, -dot(ax[0], y1))), tw = Math.atan2(dot(cross(u, v), y1), dot(u, v));
      T1[id('lowerarm01.' + S)] = seg(bend0[1], mm3(turn(y1, tw * .22), bend1[1]), A[1], Q[1], kf, L1); T1[id('lowerarm02.' + S)] = seg(bend0[1], mm3(turn(y1, tw * .72), bend1[1]), A[1], Q[1], mix(kf, girth.hand, .45), L1);
      const wrist = true3(o3); for (const b in HB.bones) { const [r, from, to] = HB.bones[b]; T1[b] = p => add(wrist, mul3(PF, add(to, mul3(r, sub(mul3(HB.inv, sub(p, HB.F.o)), from))).map(v => v * girth.hand))); }
      if (only) continue;
      const G = [J('upperleg01'), J('lowerleg01'), J('foot')], K = j.legs[s].map(true3), l0 = bones2(...G, [0, 0, 1], true), l1 = bones2(...K, o.front ? true3(o.front[s]) : [0, 0, 1], true), M0 = l1[2] / l0[2], M1 = l1[3] / l0[3];
      T1[id('upperleg01.' + S)] = seg(l0[0], l1[0], G[0], K[0], mix(girth.thigh, chest[0][0], .35), M0, girth.thigh); T1[id('upperleg02.' + S)] = seg(l0[0], l1[0], G[0], K[0], girth.thigh, M0); T1[id('lowerleg01.' + S)] = seg(l0[1], l1[1], G[1], K[1], girth.shin, M1); T1[id('lowerleg02.' + S)] = seg(l0[1], l1[1], G[1], K[1], girth.shin * .97, M1);
      const F = affine(soles[s].m), at = soles[s].at, foot = p => true3(F([at[0] + (p[0] - G[2][0]) * girth.foot / wide[0], at[1] + (p[1] - G[2][1]) * soles[s].high / (G[2][1] + 8.18), at[2] + (p[2] - G[2][2]) * girth.foot / wide[1]]));
      B.forEach((b, i) => { if (/^(foot|toe)/.test(b) && b.endsWith(S)) T1[i] = foot; });
    }
    // every vertex where its bones take it
    const P = new Float32Array(D.all * 3);
    for (let v = 0; v < D.all; v++) {
      const p = [P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]]; if (v >= D.n) continue; let x = 0, y = 0, z = 0; for (let q = 0; q < 4; q++) { const w = D.weight[v * 4 + q]; if (!w) continue; const a = T1[D.bone[v * 4 + q]](p); x += a[0] * w; y += a[1] * w; z += a[2] * w; } P[v * 3] = x / 255; P[v * 3 + 1] = y / 255; P[v * 3 + 2] = z / 255;
    }
    // Joints smooth out, and the muscles come back on top, stronger than they were: what stands out of the resting body, along its normals.
    const soft = keep('soft', () => { const f = new Float32Array(D.n), S = set(/^(root|pelvis|spine|clavicle|shoulder|upperarm|lowerarm|upperleg|lowerleg|neck01)/); for (let v = 0; v < 13380; v++) f[v] = smooth(.35, .95, share(v, S)); return f; });
    const rise = keep('rise' + stamp(recipe), () => { const N = whole(R), S = relax(R, 16, .6), Z = relax(R, 2, .5), h = new Float32Array(D.n); for (let v = 0; v < 13380; v++) { const i = v * 3; h[v] = (Z[i] - S[i]) * N[i] + (Z[i + 1] - S[i + 1]) * N[i + 1] + (Z[i + 2] - S[i + 2]) * N[i + 2]; h[v] = clamp(h[v], -.1, .16) * (1 - smooth(.1, .3, Math.abs(h[v]))); } return h; });
    const Q = relax(P, 14, .6), Q2 = relax(Q, 40, .6), N = whole(Q), pit = keep('pit', () => { const f = new Float32Array(D.n), a = [1.42, 4.5, .02]; for (let v = 0; v < 13380; v++) { const o = v * 3; f[v] = smooth(.85, .3, Math.hypot(Math.abs(D.P[o]) - a[0], (D.P[o + 1] - a[1]) * .9, (D.P[o + 2] - a[2]) * .75)); } return f; }), groin = only ? null : [0, 1].map(s => { const [a, b] = j.legs[s], d = sub(b, a); return smooth(.35, 1, Math.acos(clamp(-d[1] / (len(d) || 1), -1, 1))); }), crease = keep('crease', () => { const f = new Float32Array(D.n); for (let v = 0; v < 13380; v++) { const o = v * 3; f[v] = smooth(1.5, .5, Math.hypot((Math.abs(D.P[o]) - .95) * .8, D.P[o + 1] - .55, (D.P[o + 2] - .5) * .8)); } return f; }), torso2 = only ? null : keep('torso', () => {
      // The front of the body, carved: the two plates of the chest with their lower edge, the row of the belly under them. [how much of the fold is taken out, how far it stands out]
      const f = new Float32Array(D.n), h = new Float32Array(D.n); for (let v = 0; v < 13380; v++) {
        const o = v * 3, x = Math.abs(D.P[o]), y = D.P[o + 1], front = smooth(.2, .6, D.P[o + 2] + .35 * smooth(.7, 1.5, x)), low = 3.42 + .3 * smooth(.6, 1.5, x);
        const plate = smooth(.0, .3, x) * smooth(1.75, 1.2, x) * smooth(low - .2, low + .42, y) * smooth(5.35, 4.3, y), under = smooth(low - .7, low - .15, y) * smooth(low + .1, low - .1, y) * smooth(1.6, 1.1, x);
        const row = Math.abs(Math.sin((y - .95) / .72 * Math.PI)), belly = smooth(.0, .13, x) * smooth(.68, .5, x) * smooth(.9, 1.3, y) * smooth(3.2, 2.9, y) * Math.sqrt(row), hollow1 = smooth(.35, .1, Math.hypot(x, (y - 1.75) * .8));
        f[v] = front * Math.max(smooth(2.7, 3.3, y) * smooth(4.7, 4.1, y) * smooth(1.8, 1.5, x) * .9, smooth(.75, .6, x) * smooth(.7, 1.1, y) * smooth(3.3, 3, y) * .6, hollow1); h[v] = front * (.15 * plate - .09 * smooth(.24, .02, x) * smooth(3.2, 3.6, y) * smooth(5.1, 4.7, y) + .07 * smooth(4, 4.6, y) * smooth(5.4, 4.9, y) * smooth(1.6, 1.1, x) - .06 * under + .075 * belly - .06 * hollow1);
      } return [f, h]; }), carve = smooth(1.4, 1.7, gain), wide1 = (girth.arm + girth.thigh) / 2; for (let v = 0; v < 13380; v++) { const f = soft[v]; if (!f) continue; const i = v * 3, a = Math.max(pit[v], groin ? crease[v] * groin[D.P[i] < 0 ? 0 : 1] : 0, torso2 ? torso2[0][v] * carve : 0), h = rise[v] * wide1 * gain * (1 - a) + (torso2 ? torso2[1][v] * carve * wide1 : 0); for (let q = 0; q < 3; q++) P[i + q] = mix(P[i + q], mix(Q[i + q], Q2[i + q], a) + N[i + q] * h, f); }
    if (o.shape) o.shape(P, N);
    for (let v = 0; v < D.all; v++) { P[v * 3] /= wide[0]; P[v * 3 + 2] /= wide[1]; } return P;
  }
  // One bare arm with its hand, from under the sleeve: o as for pose(), with side -1 or 1.
  function arm(o) { const s = +(o.side > 0), name = (o.gloved ? 'cuff' : 'arm') + s, lod = o.lod || 0, P = pose({ ...o, only: s + 1 }); return build(lod > 0 ? coarse(name, step(lod)) : region(name), P, tone(o.recipe, o), { fine: lod < 0 }); }
  // How far down a leg a vertex is, on the undistorted body: 0 the hip, 1 the knee, 2 the ankle; above the hip it is less than nothing.
  const down = v => { const y = D.P[v * 3 + 1]; return y > -3.7 ? (.49 - y) / 4.19 : 1 + (-3.7 - y) / 3.75; };
  const legs = () => keep('legs', () => { const S = set(/^(root|pelvis|spine05|spine04|upperleg|lowerleg)/), o = new Uint8Array(D.n); for (let v = 0; v < 13380; v++) o[v] = share(v, S) > .5 && D.P[v * 3 + 1] < 1.35 ? 1 : 0; return o; });
  // o as for pose(), and { lod, paint(v, c), trousers: { from, to, off, rag } }: -> { skin, cloth, eyes, lash, teeth }
  function body(o) {
    const P = pose(o), lod = o.lod || 0, L = legs(), t = o.trousers, out = { P }, N = whole(P);
    const cover = t && (v => L[v] && down(v) > t.from + .05 && down(v) < t.to - .22), wear = t && (v => L[v] && down(v) > t.from && down(v) < t.to + .06);
    const cut = (name, all, some) => keep(`cut${name}${lod}${t ? [t.from, t.to] : ''}`, () => {
      const w = lod > 0 ? 3 : 4, F = lod > 0 ? D.level[lod > 1 ? 2200 : 7200] : D.faces.body, q = []; for (let i = 0; i < F.length; i += w) { let n = 0; for (let k = 0; k < w; k++) if (some(D.corner[F[i + k]])) n++; if (all ? n === w : n < w) for (let k = 0; k < w; k++) q.push(F[i + k]); } return { name: `cut${name}${lod}${t ? [t.from, t.to] : ''}`, quads: w === 4 ? q : null, triangles: w === 3 ? q : null };
    });
    const paint = o.paint || tone(o.recipe, o);
    // Near by, the head is twice as fine as the body under it: that is where anyone looks.
    const whole1 = t ? cut('skin', false, cover) : cut('bare', false, () => false);
    if (lod < 0 && whole1.quads) {
      const [top, rest] = keep('halves' + whole1.name, () => { const a = [], b = []; for (let i = 0; i < whole1.quads.length; i += 4) { const q = whole1.quads.slice(i, i + 4); (q.every(c => D.P[D.corner[c] * 3 + 1] > 5.5) ? a : b).push(...q); } return [{ name: whole1.name + 'top', quads: a }, { name: whole1.name + 'rest', quads: b }]; });
      out.skin = join(build(top, P, paint, { fine: true, hold: true, normals: N }), build(rest, P, paint, { normals: N }));
    } else out.skin = build(whole1, P, paint, { normals: N });
    if (t) {
      // Trousers: the legs again, a finger's breadth out, in folds that gather in the crotch, at the knee and over the torn hem.
      const C = new Float32Array(P), white = (v, c) => { const d = down(v), h = 1 - .3 * smooth(t.to - .12, t.to + .05, d); c[0] = c[1] = c[2] = h; };
      for (let v = 0; v < 13380; v++) if (L[v]) {
        const i = v * 3, d = down(v), x = D.P[i], z = D.P[i + 2], a = Math.atan2(Math.abs(x) - 1.35, z), side = x < 0 ? 1.7 : 0, f = .55 * Math.sin(d * 9 + 2.2 * a + side) + .8 * Math.exp(-((d - .06) ** 2) / .02) * Math.sin(a * 5 + d * 34 + side) + 1.1 * Math.exp(-((d - 1) ** 2) / .035) * Math.sin(d * 42 + 1.8 * a + side) + .6 * smooth(t.to - .5, t.to, d) * Math.sin(a * 6 + d * 11 + side);
        const e = t.off * (1 + .5 * smooth(.25, t.to, d)) + t.fold * f; let slip = 0; if (d > t.to - .16) slip = t.rag * smooth(t.to - .16, t.to, d) * (Math.sin(a * 7 + side * 3) * .5 + Math.sin(a * 17 + 1) * .35 + Math.sin(a * 31 + side) * .25); for (let k = 0; k < 3; k++) C[i + k] = P[i + k] + N[i + k] * e; C[i + 1] -= slip;
      }
      out.cloth = build(cut('cloth', true, wear), C, white);
    }
    out.eyes = eyes(P, lod); const F = faceOf(o.face); if (lod < 1) out.lash = lashes(P); if (F && (F['mouth-open'] || 0) + (F['mouth-parling'] || 0) + (F['mouth-upward-retraction'] || 0) * .4 > .15) out.teeth = strips(P, ['teethU', 'teethL', 'tongue'], true); return out;
  }

  Object.assign(API, { shape, pose, body, arm, head, neckline, shell, hand, radial, middle, lips: LIPS, region, spot: on, build, relax, whole, jointAt, tone, keep, drop: () => { for (const k of [...kept.keys()]) if (/^(head|hand|shape|hair|beard|shell|eyesof)/.test(k)) kept.delete(k); } });
  return API;
})();
