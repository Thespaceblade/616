// 616 | Nick Fury: the director of S.H.I.E.L.D. in a long black leather coat, a black turtleneck and an eyepatch, his head shaved.
//   FURY.build(S, { x, y, z, ry, pose, lod }) -> the figure, standing at x, z on y and facing +z turned by ry (a CH figure: fig.rig poses it)
//   FURY.dress(fig)                            the clothes, colours and patch, on a 'civilian' of outfit 'tailored' made elsewhere
//   FURY.look(fig, up, turn)                   lifts his chin and turns his head, in radians
// First made for scenes/times.js (Captain America: The First Avenger, 2011), which dresses its own figure with this. The face is the kit's
// plain one.
window.FURY = (() => {
  'use strict';
  const T = THREE, { std } = K, SKIN = '#4b2f22', TONES = ['d6956e', '704634', 'bf805d', 'e7b990', 'dba27e', '774835', 'bd805f', '513227'], DYE = { '323541': '#0d0d0f', '161922': '#0c0c0e' };
  function dress(f) {
    const kept = new Map(); f.traverse(o => { const m = o.material; if (!o.isMesh || !m.color) return; const c = m.color.getHexString(), to = TONES.includes(c) ? SKIN : DYE[c]; if (!to) return; if (!kept.has(m)) { const n = m.clone(); n.color.set(to); kept.set(m, n); } o.material = kept.get(m); });
    const coat = std('#111113', .42, .05, { side: T.DoubleSide }), black = () => std('#050505', .5), { trunk, head } = f.rig, put = (g, m, to, ...p) => { const o = new T.Mesh(g, m); o.position.set(...p); to.add(o); return o; };
    put(new T.CylinderGeometry(.215, .36, .68, 20, 1, true), coat, trunk, 0, -.3, -.01).scale.z = .78; put(new T.CylinderGeometry(.11, .17, .13, 16, 1, true), coat, trunk, 0, .62, 0);
    put(new T.SphereGeometry(.05, 12, 8), black(), head, .052, .01, .128).scale.set(1, .85, .35); put(new T.TorusGeometry(.142, .006, 4, 28), black(), head, 0, .03, -.02).rotation.set(Math.PI / 2 - .35, 0, 0);
    return f;
  }
  function build(S, { x = 0, y = 0, z = 0, ry = 0, pose = 'stand', lod } = {}) {
    const f = dress(CH.figure(S, 'civilian', x, z, { ry, outfit: 'tailored', beard: '', head: 'fury', pose, y, ...(lod === undefined ? {} : { lod }) })); f.name = 'Nick Fury'; f.rig.arms[0].reach(-.3, -.06, -.02); f.rig.arms[1].reach(.3, -.06, .06); return f;
  }
  const look = (f, up = 0, turn = 0) => { f.rig.head.rotation.x = -up; f.rig.head.rotation.y = turn; return f; };
  return { build, dress, look };
})();
