// 616 | A supplied character as a rigged .glb, on the rig and the poses of core/characters.js.
//   const m = await RIGGED.load('models/someone.glb')     read once and kept; needs core/glb.js
//   CH.figure(S, 'thor', x, z, { model: m, pose })        the model is drawn in place of the figure's own body, on the same joints; what a scene hangs on the rig stays
//   RIGGED.bones(names) -> which bone of a file is which joint (Mixamo, Unreal, VRM and MakeHuman names; else pass load(url, { bones: { hips: 'name', ... } }))
// The file: one skinned character standing upright, face to +z, arms out or down, in metres or not (its height is fitted), four weights to a vertex, no compression.
// Each pose is worked out once and left in the geometry: a still needs no skeleton at run time, and the model joins the shared draws.
window.RIGGED = (() => {
  'use strict';
  const T = THREE, KEYS = {
    hips: /^(hips?|pelvis|root)$/, spine: /^(spine0?1?|spine05|chest_?lower)$/, chest: /^(spine0?2|spine0?3|upperchest|chest|spine01)$/, neck: /^(neck(0?1)?)$/, head: /^head$/,
    arm: /^(left|l|right|r)?(upperarm(0?1)?|arm)(left|l|right|r)?$/, fore: /^(left|l|right|r)?(lowerarm(0?1)?|forearm)(left|l|right|r)?$/, hand: /^(left|l|right|r)?(hand|wrist)(left|l|right|r)?$/,
    thigh: /^(left|l|right|r)?(upperleg(0?1)?|thigh|upleg)(left|l|right|r)?$/, shin: /^(left|l|right|r)?(lowerleg(0?1)?|calf|leg|shin)(left|l|right|r)?$/, foot: /^(left|l|right|r)?foot(left|l|right|r)?$/
  };
  const plain = n => n.replace(/^.*:/, '').replace(/^(mixamorig|j_bip_[clr]_|bip0?1|def-|org-)/i, '').replace(/[\s_.\-]/g, '').toLowerCase();
  function bones(names) {
    const out = {}; names.forEach((n, i) => { const p = plain(n), left = /(^left|^l(?=upper|lower|arm|fore|hand|wrist|thigh|up|leg|calf|shin|foot))|(left|l)$/.test(p) && !/(right|r)$/.test(p) && !/^r(ight)?(?=upper|lower|arm|fore|hand|thigh|up|leg|calf|foot)/.test(p) || /_L_|\.L$|_l$/.test(n), side = left ? 'L' : 'R'; for (const k in KEYS) if (KEYS[k].test(p)) { const key = /^(arm|fore|hand|thigh|shin|foot)$/.test(k) ? k + side : k; if (out[key] === undefined) out[key] = i; } });
    return out;
  }
  const kept = new Map();
  function load(url, o = {}) { if (!kept.has(url)) kept.set(url, GLB.load(url).then(g => from(g, o)).catch(e => { kept.delete(url); throw e; })); return kept.get(url); }
  // What laying needs from a file: the skin at rest, whose joints are where, and which joint every other bone goes with.
  function from(group, { bones: given = {} } = {}) {
    const skins = []; group.updateMatrixWorld(true); group.traverse(o => { if (o.isMesh && o.userData.skin) skins.push(o); }); if (!skins.length) throw new Error('has no skin: use GLB.load for a solid model');
    const S = skins[0].userData.skin, names = S.joints.map(b => b.name), map = bones(names); for (const k in given) { const i = names.indexOf(given[k]); if (i < 0) throw new Error('has no bone ' + given[k]); map[k] = i; }
    for (const k of ['hips', 'head', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR']) if (map[k] === undefined) throw new Error(`which bone is ${k}? pass { bones: { ${k}: name } }; it has ${names.slice(0, 40).join(', ')}`);
    const key = {}; for (const k in map) key[map[k]] = k; const who = S.joints.map((b, i) => { let o = b; while (o) { const j = S.joints.indexOf(o); if (j >= 0 && key[j]) return key[j]; o = o.parent; } return 'hips'; });
    const at = k => { const i = map[k]; return new T.Vector3().setFromMatrixPosition(new T.Matrix4().copy(S.inverse[i]).invert()); }, rest = {}; for (const k in map) rest[k] = at(k);
    const box = new T.Box3(); for (const m of skins) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
    return { skins, who, rest, low: box.min.y, high: box.max.y, names };
  }
  const V = a => new T.Vector3(a[0], a[1], a[2]);
  // j: { arms: [[shoulder, elbow, wrist] x2], legs: [[hip, knee, ankle] x2], head: Matrix4, palms: [Matrix4 x2], soles: [Matrix4 x2] } in the trunk's frame, the -x side first.
  function lay(M, j) {
    const R = M.rest, mid = (a, b) => V(a).add(V(b)).multiplyScalar(.5), hip = mid(j.legs[0][0], j.legs[1][0]), sho = mid(j.arms[0][0], j.arms[1][0]), hip0 = R.thighL.clone().add(R.thighR).multiplyScalar(.5), sho0 = R.armL.clone().add(R.armR).multiplyScalar(.5), k = hip.distanceTo(sho) / hip0.distanceTo(sho0), X = {};
    // one bone from where it rests to where the figure holds it: turned the shortest way, stretched along itself, as thick as the torso's scale makes it
    const put = (a0, b0, a, b, twist) => { const u = b0.clone().sub(a0), v = b.clone().sub(a), s = v.length() / u.length(), q = new T.Quaternion().setFromUnitVectors(u.clone().normalize(), v.clone().normalize()), dir = u.normalize(); if (twist) q.premultiply(twist); return p => { const w = p.clone().sub(a0), l = w.dot(dir); w.addScaledVector(dir, l * (s / k - 1)).multiplyScalar(k).applyQuaternion(q); return w.add(a); }; };
    X.hips = X.spine = X.chest = put(hip0, sho0, hip, sho); const turn = m => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(m)), solid = (from, m, at) => { const q = turn(m); return p => p.clone().sub(from).multiplyScalar(k).applyQuaternion(q).add(at); };
    const neck = R.neck || sho0; X.head = solid(R.head, j.head, V(new T.Vector3().setFromMatrixPosition(j.head).toArray()).add(new T.Vector3(0, -(M.high - R.head.y) * k * .46, 0))); X.neck = p => X.chest(p).lerp(X.head(p), Math.min(1, Math.max(0, (p.y - neck.y) / Math.max(1e-3, R.head.y - neck.y))));
    [['R', 0], ['L', 1]].forEach(([s, i]) => {
      const A = j.arms[i].map(V), L = j.legs[i].map(V); X['arm' + s] = put(R['arm' + s], R['fore' + s], A[0], A[1]); X['fore' + s] = put(R['fore' + s], R['hand' + s], A[1], A[2]); X['thigh' + s] = put(R['thigh' + s], R['shin' + s], L[0], L[1]); X['shin' + s] = put(R['shin' + s], R['foot' + s], L[1], L[2]);
      const f = X['fore' + s], o = f(R['hand' + s]).sub(A[2]); X['hand' + s] = p => f(p).sub(o); X['foot' + s] = solid(R['foot' + s], j.soles[i], L[2]);
    });
    const fn = M.who.map(k => X[k]), p = new T.Vector3(), q = new T.Vector3();
    return M.skins.map(m => {
      const g = m.geometry.clone(), P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight; g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight');
      for (let v = 0; v < P.count; v++) { p.fromBufferAttribute(m.geometry.attributes.position, v); q.set(0, 0, 0); let all = 0; for (let c = 0; c < 4; c++) { const w = W.array[v * 4 + c] * (W.normalized ? 1 / (W.array instanceof Uint8Array ? 255 : 65535) : 1); if (!w) continue; q.addScaledVector(fn[I.array[v * 4 + c]](p), w); all += w; } P.setXYZ(v, q.x / (all || 1), q.y / (all || 1), q.z / (all || 1)); }
      P.needsUpdate = true; smooth(g); g.computeBoundingSphere(); const o = new T.Mesh(g, m.material); o.name = m.name || 'model'; o.castShadow = o.receiveShadow = true; return o;
    });
  }
  // Normals of the laid surface, the same on both sides of a seam in the texture.
  function smooth(g) { g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, at = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 2e4)).join(); (at.get(k) || at.set(k, []).get(k)).push(i); } const n = new T.Vector3(), t = new T.Vector3(); for (const L of at.values()) if (L.length > 1) { n.set(0, 0, 0); for (const i of L) n.add(t.fromBufferAttribute(N, i)); n.normalize(); for (const i of L) N.setXYZ(i, n.x, n.y, n.z); } }
  return { load, from, lay, bones };
})();
