// 616 | the armor library's Mark V, the suit that unfolds from a suitcase (Iron Man 2, Monaco). Load after core/armor.js; it adds one entry
// to ARMOR.SUITS and changes nothing in that file:
//
//   ARMOR.build(S, 'mark5', { x, y, z, ry, scale, pose })     and everything else core/armor.js does with a suit: pose, ground, figure, nodes
//
// Where it comes from: the Mark III of core/armor.js (the `articulated` family), slimmer, in a deep red and chrome silver in place of red and
// gold, with silver on the flanks, the upper arms and the thighs, and the seams of its folding plates. The round reactor is the Mark III's.
// Not as in the film: its plates are drawn over the Mark III's outline, not modelled one by one, and which plate is silver is judged from
// descriptions ("deep red with chrome silver", closer to the body than the suits before it). It has no unfolding: this is the finished suit.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, lerp = (a, b, k) => a + (b - a) * k, made = new Map();
  const COL = { red: ['#8f0b14', .2, .74], deep: ['#5f070d', .3, .74], silver: ['#c6ccd2', .17, .9], steel: ['#8d949b', .28, .88], seam: ['#101114', .6, .5] };
  const paint = (m, tag) => { const k = m.uuid + tag; if (!made.has(k)) { const [c, r, s] = COL[tag], q = m.clone(); q.defines = { ...m.defines }; q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; q.color.set(c); q.roughness = r; q.metalness = s; q.envMapIntensity = 1.3; q.name = 'mark5 ' + tag; made.set(k, K.shared ? K.shared(q) : q); } return made.get(k); };
  const plain = tag => { if (!made.has(tag)) { const [c, r, s] = COL[tag], m = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: s }); m.envMapIntensity = 1.3; m.name = 'mark5 ' + tag; made.set(tag, K.shared ? K.shared(m) : m); } return made.get(tag); };

  // A plate that lies on the trunk between two angles (0 the front, + the left) and two heights, with edges turned in.
  function lie(fig, list, mat) {
    const P = [], I = []; for (const { a: [a0, a1, b0 = a0, b1 = a1], y: [y0, y1], off = .012 } of list) { const nu = 6, nv = 6, o = P.length / 3; for (let v = 0; v <= nv; v++) for (let u = 0; u <= nu; u++) { const e = u === 0 || u === nu || v === 0 || v === nv, y = lerp(y0, y1, v / nv), a = lerp(lerp(a0, b0, v / nv), lerp(a1, b1, v / nv), u / nu), p = CH.surface(fig, a, y, e ? .001 : off); P.push(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]); } const w = nu + 1; for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) { const a = o + v * w + u; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal; if (n.getZ(24) * P[24 * 3 + 2] < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); }
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.dynamic = true; m.name = 'mark5 plate'; fig.rig.trunk.add(m); return m;
  }
  function mark5(S, pose) {
    const fig = ARMOR.SUITS.mark3.make(S, pose), r = fig.rig, upper = new Set(r.arms.map(a => a.shoulder)), thigh = new Set(r.legs);
    const shell = new Set(); fig.traverse(o => { if (!o.isMesh || !o.material.color) return; const h = o.material.color.getHexString(), laid = !/sheet/.test(o.material.name || ''), at = o.parent; if (laid && ['a00f17', 'cf963a'].includes(h)) shell.add(o);
      if (h === 'a00f17') o.material = paint(o.material, laid && (upper.has(at) || thigh.has(at)) ? 'silver' : 'red'); else if (h === 'cf963a') o.material = paint(o.material, 'silver'); else if (h === '7e0b12') o.material = paint(o.material, upper.has(at) || r.knees.includes(at) ? 'steel' : 'deep'); });
    // under the shoulder caps, the gauntlets and the hip the surface is drawn in, so that the silver does not come through the red
    fig.updateMatrixWorld(true); const v = new T.Vector3(), d = new T.Vector3(), slim = (joint, to, cover, k) => { d.copy(joint.worldToLocal(to.getWorldPosition(v))).normalize(); for (const o of joint.children) { if (!o.isMesh || !shell.has(o)) continue; const P = (o.geometry = o.geometry.clone()).attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const t = v.dot(d), q = 1 - k * cover(t); P.setXYZ(i, d.x * t + (v.x - d.x * t) * q, d.y * t + (v.y - d.y * t) * q, d.z * t + (v.z - d.z * t) * q); } P.needsUpdate = true; } }, step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    r.arms.forEach(a => { slim(a.shoulder, a.elbow, t => 1 - step(.12, .16, t), .16); slim(a.elbow, a.hand, t => step(.02, .06, t), .14); }); r.legs.forEach((l, i) => slim(l, r.knees[i], t => 1 - step(.06, .12, t), .05));
    // silver flanks and a stack of narrow plates down the belly, red over them, dark seams between
    const side = [], seam = [], belly = []; for (const s of [-1, 1]) { side.push({ a: s < 0 ? [-1.42, -.62, -1.3, -.86] : [.62, 1.42, .86, 1.3], y: [.1, .335], off: .014 }, { a: s < 0 ? [-PI + .5, -1.75] : [1.75, PI - .5], y: [.1, .29], off: .012 }, { a: s < 0 ? [-.66, -.5, -.98, -.9] : [.5, .66, .9, .98], y: [.37, .545], off: .016 }); seam.push({ a: s < 0 ? [-.6, -.575, -.83, -.805] : [.575, .6, .805, .83], y: [.1, .34], off: .013 }, { a: s < 0 ? [-.24, -.215] : [.215, .24], y: [.555, .61], off: .012 }); }
    for (let i = 0; i < 4; i++) { const y = .075 + i * .062; belly.push({ a: [-.5 - i * .02, .5 + i * .02], y: [y, y + .052], off: .017 }); seam.push({ a: [-.52, .52], y: [y + .052, y + .062], off: .004 }); }
    lie(fig, side, plain('silver')); lie(fig, belly, plain('red')); lie(fig, seam, plain('seam'));
    if (r.body !== fig) { r.body.scale.x *= .95; r.body.scale.z *= .96; } return fig;                                  // closer to the body
  }
  ARMOR.SUITS.mark5 = { label: 'Iron Man, Mark V', family: 'articulated', make: mark5, poses: {} };
})();
