// 616 | Staging a break-out: figures that move along paths in groups, and doors that swing open for them.
//
//   const way = ESCAPE.path([[x, z], ...], { y(x, z) })       a smooth path; way.length in metres, way.at(s) -> { x, y, z, ry }
//   const E = ESCAPE.troupe(S)                                give E.into to CH.figure or CAST43 in place of the scene: its people are
//                                                             then posed by their own clocks, so a slow group can have a slower step
//   E.group({ people, path, speed, gap, start, every, lane, tempo, seed, along })
//        people run the path one behind another, `gap` metres apart and up to `lane` metres to either side of it, the first leaving at
//        second `start`; the whole group sets out again `every` seconds (0: once, and then they are gone). They are hidden before
//        they set out and after they arrive. Each speed is within a tenth of `speed`, and the step follows it (tempo to change it)
//        tuck: false keeps the kit's own running arms. along(figure, i, s, t): a change to the pose on the way, after the kit's own
//   E.lean(a, b)                                              b leans on a: one arm over the shoulders, one round the back
//   E.stay(figure, f(t))                                      someone who stands their ground; f poses them after the kit
//   E.tempo(figure, k)                                        its own clock at k times the usual pace
//   E.doors([{ set(angle), open, time, take, every }])        hinges: set() is given an angle from 0 to `open`, starting at `time`
//   E.at(t)                                                   places everyone for second t; S.up does this by itself
// The same second always gives the same picture, so a still can be taken anywhere in it.
window.ESCAPE = (() => {
  'use strict';
  const T = THREE, STEP = 2.75;      // metres a second that the kit's running step covers at its own pace
  const mod = (a, n) => ((a % n) + n) % n, ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };

  function path(pts, o = {}) {
    const c = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), L = c.getLength(), p = new T.Vector3(), d = new T.Vector3(), y = o.y || (() => 0);
    c.arcLengthDivisions = 400; c.updateArcLengths();
    return { length: L, at(s, lane = 0) { const u = Math.min(1, Math.max(0, s / L)); c.getPointAt(u, p); c.getTangentAt(u, d); const x = p.x + d.z * lane, z = p.z - d.x * lane; return { x, y: y(x, z), z, ry: Math.atan2(d.x, d.z) }; } };
  }

  function troupe(S) {
    const clocks = [], jobs = [], tempo = new Map(), late = new Map(), rise = new Map(); let now = null;
    // what CH.figure is handed: it adds to the scene, and its clock is kept here
    const into = { add: o => S.add(o), scene: S.scene, up: f => clocks.push([f, now]) };
    const clock = (f, t) => t * (tempo.get(f) || 1) + (late.get(f) || 0);
    // the kit's running arms with the elbows in, and a lean into it
    const stride = (f, t) => { const { arms, trunk } = f.rig; trunk.rotation.x = .3; trunk.rotation.y = .1 * Math.sin(7 * t); for (const s of [-1, 1]) { const step = s * Math.sin(7 * t); arms[+(s > 0)].reach(s * (.2 - .05 * step * -1), .2 - .16 * step, -.3 * step + .12, s * .25, -.7, -1.3); } };
    const E = {
      into, jobs,
      // makes one figure and remembers which clock is whose
      person(make, ...a) { now = {}; const me = now, f = make(into, ...a); now = null; me.f = f; return f; },
      group({ people, path: way, speed = 3, gap = 2.4, start = 0, every = 0, lane = 1, tempo: k, seed = 1, tuck = true, along }) {
        const R = K.rng(seed * 977 + 5), L = people.map((f, i) => ({ f, v: speed * (.92 + R() * .16), lane: (R() * 2 - 1) * lane, wait: i * gap / speed + R() * .4, w: R() * 6 }));
        for (const e of L) { tempo.set(e.f, (k || 1) * e.v / STEP); late.set(e.f, e.w); }
        jobs.push(t => { for (let i = 0; i < L.length; i++) { const e = L[i], a = t - start - e.wait, s = (every ? mod(a, every) : a) * e.v, on = s >= 0 && s <= way.length; e.f.visible = on; if (!on) continue; const q = way.at(s, e.lane + .25 * Math.sin(s * .22 + e.w)); e.f.position.set(q.x, q.y + (rise.get(e.f) || 0), q.z); e.f.rotation.y = q.ry; if (tuck) stride(e.f, clock(e.f, t)); along?.(e.f, i, s, t); } });
        return E;
      },
      // b walks at a's side with an arm over his shoulders
      lean(a, b) { jobs.push(() => { b.visible = a.visible; if (!a.visible) return; const c = Math.cos(a.rotation.y), s = Math.sin(a.rotation.y); b.position.set(a.position.x + c * .52, a.position.y, a.position.z - s * .52); b.rotation.y = a.rotation.y + .06;
        b.rig.body.rotation.z = .1; b.rig.trunk.rotation.x = .34; b.rig.head.rotation.x = .3; b.rig.arms[0].reach(-.5, .56, .06, -.4, .3, -1); b.rig.arms[1].reach(.2, .12, .2, 1, -.6, -.6); a.rig.arms[1].reach(.42, .3, -.1, .4, -.6, -1); a.rig.arms[0].reach(-.12, .56, .22, -1, -.6, -.2); }); return E; },
      tempo(f, k) { tempo.set(f, k); return E; },
      stay(f, pose) { jobs.push(t => pose?.(t)); return E; },
      doors(list) { jobs.push(t => { for (const d of list) { const a = (d.every ? mod(t - d.time, d.every) : t - d.time) / (d.take || 1.4); d.set(d.open * ease(a) * (1 + .06 * Math.exp(-3 * Math.max(0, a - 1)) * Math.sin(9 * Math.max(0, a - 1)))); } }); return E; },
      at(t) { for (const [f, w] of clocks) { const o = w?.f; if (o) o.position.y = 0; f(clock(o, t)); if (o) rise.set(o, o.position.y); } for (const j of jobs) j(t); return E; },
    };
    S.up(t => E.at(t)); return E;
  }
  return { path, troupe };
})();
