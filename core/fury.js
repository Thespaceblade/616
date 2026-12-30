// 616 | Nick Fury: the director of S.H.I.E.L.D. in a long black leather coat, a black turtleneck and an eyepatch, his head shaved.
//   FURY.build(S, { x, y, z, ry, pose, lod }) -> the figure, standing at x, z on y and facing +z turned by ry (a CH figure: fig.rig poses it)
//   FURY.dress(fig)                            the clothes, colours and patch, on a 'civilian' of outfit 'tailored' made elsewhere
//   FURY.patch(fig)                            the patch and its strap alone, laid on whatever head he has (WEAR.fury in core/streetwear.js)
//   FURY.look(fig, up, turn)                   lifts his chin and turns his head, in radians
// First made for scenes/times.js (Captain America: The First Avenger, 2011), which dresses its own figure with this. The face is the kit's
// plain one.
window.FURY = (() => {
  'use strict';
  const T = THREE, { std } = K, SKIN = '#4b2f22', TONES = ['d6956e', '704634', 'bf805d', 'e7b990', 'dba27e', '774835', 'bd805f', '513227'], DYE = { '323541': '#0d0d0f', '161922': '#0c0c0e' };
  function patch(f) {
    const { head } = f.rig, leather = std('#050505', .5, 0, { side: T.DoubleSide }), put = (g, m, to, ...p) => { const o = new T.Mesh(g, m); o.position.set(...p); o.userData.keepSmall = true; to.add(o); return o; };
    // The patch is a soft cup over his left eye, its strap a band round this head: both follow the skin they lie on.
    const H = CH.skull(f), out = (p, d) => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] + p[0] / l * d, p[1], p[2] + p[2] / l * d]; }, mid = Math.atan2(.036, H.front(.036, 0)), N = 14, M = 5, pos = [], idx = [];
    // It spans the hollow of the eye from rim to rim and stands a little proud in the middle.
    const rim = Array.from({ length: N }, (_, i) => { const a = i / N * 2 * Math.PI, sx = Math.cos(a), sy = Math.sin(a); return out(H(mid + .33 * sx * (1 - .14 * sy), -.001 + .029 * sy * (sy < 0 ? 1.12 : .85)), .004); }), heart = [0, 1, 2].map(c => rim.reduce((s, p) => s + p[c], 0) / N), fwd = [Math.sin(mid), 0, Math.cos(mid)];
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const r = j / M; pos.push(...heart.map((h, c) => h + (rim[i][c] - h) * r + fwd[c] * .016 * (1 - r ** 3))); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, c, b, b, c, d); }
    const cup = new T.BufferGeometry(); cup.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); cup.setIndex(idx); cup.computeVertexNormals(); put(cup, leather, head, 0, 0, 0);
    const band = [], strip = [], R = 48; for (let i = 0; i <= R; i++) { const a = mid + i / R * 2 * Math.PI, y = .012 + .03 * (1 - Math.cos(a - mid - .35)) / 2 + .018 * Math.max(0, Math.sin(-(a - mid))); for (const e of [-.0045, .0045]) band.push(...out(H(Math.atan2(Math.sin(a), Math.cos(a)), y + e), .003)); if (i < R) { const k = i * 2; strip.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const tie = new T.BufferGeometry(); tie.setAttribute('position', new T.Float32BufferAttribute(band, 3)); tie.setIndex(strip); tie.computeVertexNormals(); put(tie, leather, head, 0, 0, 0);
    return f;
  }
  function dress(f) {
    const kept = new Map(); f.traverse(o => { const m = o.material; if (!o.isMesh || !m.color) return; const c = m.color.getHexString(), to = TONES.includes(c) ? SKIN : DYE[c]; if (!to) return; if (!kept.has(m)) { const n = m.clone(); n.color.set(to); kept.set(m, n); } o.material = kept.get(m); });
    const coat = std('#111113', .42, .05, { side: T.DoubleSide }), { trunk } = f.rig, put = (g, m, to, ...p) => { const o = new T.Mesh(g, m); o.position.set(...p); to.add(o); return o; };
    put(new T.CylinderGeometry(.215, .36, .68, 20, 1, true), coat, trunk, 0, -.3, -.01).scale.z = .78; put(new T.CylinderGeometry(.11, .17, .13, 16, 1, true), coat, trunk, 0, .62, 0);
    return patch(f);
  }
  function build(S, { x = 0, y = 0, z = 0, ry = 0, pose = 'stand', lod } = {}) {
    const f = dress(CH.figure(S, 'civilian', x, z, { ry, outfit: 'tailored', beard: '', head: 'fury', pose, y, ...(lod === undefined ? {} : { lod }) })); f.name = 'Nick Fury'; f.rig.arms[0].reach(-.3, -.06, -.02); f.rig.arms[1].reach(.3, -.06, .06); return f;
  }
  const look = (f, up = 0, turn = 0) => { f.rig.head.rotation.x = -up; f.rig.head.rotation.y = turn; return f; };
  return { build, dress, patch, look };
})();
