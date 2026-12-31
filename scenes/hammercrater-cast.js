// 616 | who stands in the hammer crater (scenes/hammercrater.js), and what each is doing. The people are in core/cast2011.js, with what is not right
// about each. The place works without this file.
//
//   CRATER.POSES    { name: (ctx, o) => figure }      ctx: { S, into, at, anchors }   into: the slot's group, already in place;
//                                                     anchors: { 'hammer.low': { p }, ... } places on props
//   CRATER.MOMENTS  { name: { slot: 'thor' | { as: 'agent', x?, z?, ry?, on?, o? } } }      who is in which slot. settings.cast of the layout names one ('' for nobody)
//
// THE MOMENT 'attempt'. Thor has got into the cube and has both hands on the handle, and it does not move. Barton has him at the end of an arrow from
// the crane's bucket; Coulson watches from the walkway with a radio; agents stand round. From the film's script, scenes 80 to 86.
// THE MOMENT 'loki'. Later that night Loki, whom nobody else sees, tries it too. Only he is placed.
// Jane Foster (on the ridge), Jasper Sitwell (in the command trailer), the big agent in the mud and the scientists are not placed; their slots stay empty.
(() => {
  'use strict';
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), into = ({ S, into }) => Object.assign(into, { scene: S.scene });
  // both hands, or one, on the handle of the hammer; `top` is the upper one (0 is the right). Thor's left is on top: with the right there, his left arm went through the end of the handle
  const hold = (f, { anchors: A }, both, top = 0) => { const a = A['hammer.low'], b = A['hammer.high']; if (a && b) { const up = b.p.clone().sub(a.p).normalize(); CAST11.grab(f, top, b.p, up); if (both) CAST11.grab(f, 1 - top, a.p, up); } return f; };
  const POSES = {
    // Thor, squatting over the hammer and pulling
    thor(c, o) { const f = CAST11.thor(into(c), 0, 0, { wet: 1, pose: 'crouch', hands: 'grip', face: 'determined', ...o }); f.rig.trunk.rotation.set(1.07, 0, 0); f.rig.head.rotation.set(-.8, .08, 0); return hold(f, c, true, 1); },
    // Barton with the arrow drawn, on whatever is at `target`, `lift` metres over it
    barton(c, { target = 'hammer.top', lift = .5, ...o } = {}) {
      const f = CAST11.barton(into(c), 0, 0, { wet: .6, pose: 'shoot-bow', ...o }), t = c.anchors[target], r = f.rig;
      if (t) { c.into.updateWorldMatrix(true, true); const p = c.into.worldToLocal(t.p.clone().add(V(0, lift, 0))); c.into.rotation.y += Math.atan2(p.x, p.z); r.trunk.rotation.x = Math.atan2(1.35 - p.y, Math.hypot(p.x, p.z)); r.head.rotation.set(0, 0, 0); } return f;
    },
    coulson(c, o) { const f = CAST11.coulson(into(c), 0, 0, { radio: true, wet: .4, ...o }); f.rig.head.rotation.set(.3, 0, 0); return f; },
    agent(c, { nod = .1, turn = 0, ...o } = {}) { const f = CAST11.agent(into(c), 0, 0, { wet: .5, ...o }); f.rig.head.rotation.set(nod, turn, 0); return f; },
    // Loki, one hand on the hammer
    loki(c, o) { const f = CAST11.loki(into(c), 0, 0, { wet: .4, pose: 'crouch', hands: 'grip', face: 'determined', ...o }), r = f.rig; r.trunk.rotation.set(1.02, -.3, 0); r.head.rotation.set(-.35, .2, 0); r.arms[1].reach(.27, .1, .34, 1, .2, -.6); return hold(f, c, false); },
  };
  const guard = (look, o) => ({ as: 'agent', o: { look, ...o } });
  const MOMENTS = {
    attempt: { at_the_hammer: 'thor', crane_bucket: 'barton', cube_walkway: 'coulson', cube_walkway_east: guard(1, { nod: .3 }), cube_door: guard(2), junction_west: guard(3), junction_east: guard(4), entrance_guard: guard(5), gate: guard(6) },
    loki: { at_the_hammer: 'loki' },
  };
  Object.assign(CRATER, { POSES, MOMENTS });
})();
