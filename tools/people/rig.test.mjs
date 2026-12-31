// The joints that scenes use: what is on a figure, where a reach puts a hand, feet on the ground, and the flight poses. The first form of these checks came with #285.
//   node --test tools/people/rig.test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm'; import { readFileSync } from 'node:fs'; import { env } from './env.mjs';
const { THREE, PEOPLE, CH, stage } = await env(), WHO = ['civilian', 'cap', 'thor', 'blackwidow', 'hulk', 'abomination', 'ironman'], V = () => new THREE.Vector3();
const low = f => { let y = 9; const p = V(); f.updateMatrixWorld(true); f.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position || !f.rig.feet.some(k => { for (let q = o; q; q = q.parent) if (q === k) return true; return false; }) && o.name !== 'skin') return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) y = Math.min(y, p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y); }); return y; };
test('the rig has the parts scenes use, the first of a pair on -x', () => { for (const k of WHO) { const f = CH.figure(stage(), k, 0, 0, {}), r = f.rig; f.updateMatrixWorld(true); for (const n of ['trunk', 'head']) assert.ok(r[n].isObject3D, k + ' ' + n); for (const n of ['arms', 'legs', 'knees', 'feet']) assert.equal(r[n].length, 2, k + ' ' + n); assert.ok(r.arms[0].hand.getWorldPosition(V()).x < 0 && r.arms[1].hand.getWorldPosition(V()).x > 0, k); } });
test('a reach puts the wrist where it is asked', () => { for (const k of WHO) { const r = CH.figure(stage(), k, 0, 0, {}).rig; r.arms.forEach((a, i) => { const p = [(i ? 1 : -1) * .3, .4, .34]; a.reach(...p); assert.ok(a.hand.position.distanceTo(V().set(...p)) < 1e-5, k); }); } });
for (const pose of ['stand', 'walk', 'run', 'crouch', 'punch']) test('a foot is on the ground: ' + pose, () => { for (const k of ['civilian', 'cap', 'hulk']) for (const phase of pose === 'walk' ? [0, .15, .3, .45, .6, .75, .9, 1.05] : [0]) { const S = stage(), f = CH.figure(S, k, 0, 0, { pose, phase }); CH.settle(f, 0); const y = low(f); assert.ok(Math.abs(y) < (pose === 'run' ? .16 : .045), `${k} ${pose} ${phase}: ${y.toFixed(3)}`); } });
// Looks in at the neck from the sides and behind, from above a collar down to the shoulders: below the top of the collar there is cloth, not skin.
const throughCollar = f => {
  const T = globalThis.THREE, ray = new T.Raycaster(); ray.far = .3;
  f.updateMatrixWorld(true);
  const skin = [], cloth = [], under = (o, p) => { for (; o; o = o.parent) if (o === p) return true; return false; };
  f.traverse(m => { if (!m.isMesh || !m.visible || !m.geometry.attributes.position?.count) return; for (const q of [].concat(m.material)) q.side = T.DoubleSide; if (m === f.rig.head.children.find(c => c.isMesh)) skin.push(m); else if (!under(m, f.rig.head) && !f.rig.arms.some(a => under(m, a.hand))) cloth.push(m); });
  const at = (x, y, z) => f.rig.trunk.localToWorld(new T.Vector3(x, y, z)), bad = [];
  for (let d = 48; d <= 312; d += 6) { const a = d * Math.PI / 180; let top = 0; for (let y = .67; y > .58; y -= .004) {
    const from = at(Math.sin(a) * .3, y + .02, -.015 + Math.cos(a) * .3); ray.set(from, at(0, y, -.015).sub(from).normalize());
    const c = ray.intersectObjects(cloth, false)[0], s = ray.intersectObjects(skin, false)[0]; if (c && (!s || c.distance <= s.distance)) top = top || y; else if (s && top) bad.push(`${d} degrees at ${y.toFixed(3)}`);
  } }
  return bad;
};
const wearer = (outfit, head) => CH.figure(stage(), 'civilian', 0, 0, { outfit, head, build: 'average', beard: '' });
test('no neck comes through a collar', () => {
  for (const [outfit, head] of [['plain', 'tony'], ['plain', 'thor'], ['casual', 'm0'], ['student', 'thor'], ['tailored', 'thor']]) {
    const f = wearer(outfit, head); CH.settle(f, 0); const bad = throughCollar(f); assert.ok(!bad.length, `${outfit}, ${head}: skin at ${bad.slice(0, 4).join(', ')}`);
  }
});
test('a collar fits the head a scene has put on the figure, and a figure without one still has its collar', () => {
  const empty = H => { for (const c of [...H.children]) H.remove(c); };
  for (const outfit of ['plain', 'casual', 'student', 'tailored']) for (const how of ['swapped', 'in a group', 'removed']) for (const lod of [0, 2]) {
    const f = wearer(outfit, 'm0'), d = wearer('plain', 'thor'), H = f.rig.head; empty(H); if (how !== 'removed') { const to = how === 'swapped' ? H : new globalThis.THREE.Group(); for (const c of [...d.rig.head.children]) to.add(c); if (to !== H) H.add(to); }
    H.rotation.set(-.1, -.1, 0); CH.settle(f, lod); assert.ok(f.rig.settled, `${outfit}, head ${how}: not settled`);
    if (how === 'swapped' && !lod) { H.rotation.set(0, 0, 0); const g = wearer(outfit, 'm0'); empty(g.rig.head); for (const c of [...wearer('plain', 'thor').rig.head.children]) g.rig.head.add(c); CH.settle(g, 0); const bad = throughCollar(g); assert.ok(!bad.length, `${outfit}: skin at ${bad.slice(0, 4).join(', ')}`); }
  }
});
test('Mjolnir is in his fist in every pose, and no further from his forearm than a wrist can turn', () => {
  const T = globalThis.THREE; for (const pose of ['stand', 'walk', 'run', 'fight', 'fly', 'crouch', 'punch', 'throw']) for (const time of [.3, 1.1, 2.4]) {
    const ups = [], f = CH.figure(Object.assign(stage(), { up: u => ups.push(u) }), 'thor', 0, 0, { pose }); ups.forEach(u => u(time, 0)); f.updateMatrixWorld(true);
    const a = f.rig.arms[0], o = a.wrist.tool.o, fist = a.palm.localToWorld(a.grip.clone()), at = o.getWorldPosition(new T.Vector3()), up = new T.Vector3(0, 1, 0).transformDirection(o.matrixWorld), fore = a.hand.getWorldPosition(new T.Vector3()).sub(a.elbow.getWorldPosition(new T.Vector3())).normalize();
    const thrown = pose === 'throw' && time > .86 && time < 1.96, off = fist.clone().sub(at).addScaledVector(up, -fist.clone().sub(at).dot(up)).length(), turn = Math.acos(up.dot(fore)) * 180 / Math.PI;
    if (!thrown) { assert.ok(off < .004, `${pose} at ${time}: the handle is ${(off * 100).toFixed(1)} cm from his fist`); assert.ok(turn > 35 && turn < 100, `${pose} at ${time}: ${turn.toFixed(0)} degrees to the forearm`); }
  }
});
test('Mjolnir is the size of the full-size replicas, about 46 cm by 22 cm', () => {
  const T = globalThis.THREE, f = CH.figure(stage(), 'thor', 0, 0, {}), o = f.rig.arms[0].wrist.tool.o, box = new T.Box3(); o.traverse(m => { if (!m.isMesh) return; m.updateMatrix(); m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix)); });
  const s = box.getSize(new T.Vector3()); assert.ok(s.y > .43 && s.y < .49, `${s.y.toFixed(3)} m in all`); assert.ok(s.x > .2 && s.x < .235, `a head ${s.x.toFixed(3)} m long`); assert.ok(s.z > .13 && s.z < .15, `and ${s.z.toFixed(3)} m deep`);
});
test('the flight poses drive the figures', () => { vm.runInThisContext(readFileSync(new URL('../../core/flight.js', import.meta.url), 'utf8')); const F = globalThis.FLIGHT; for (const k of ['ironman', 'thor']) for (const n of Object.keys(F.POSES)) { const f = CH.figure(stage(), k, 0, 0, {}); F.wear(f, F.POSES[n]); f.updateMatrixWorld(true); for (const o of [...f.rig.arms.map(a => a.hand), ...f.rig.feet, f.rig.head]) assert.ok(o.getWorldPosition(V()).toArray().every(Number.isFinite), k + ' ' + n); } });
test('what was made for one scene is let go, and the next can be made', () => { const skin = () => { const f = CH.figure(stage(), 'thor', 0, 0, {}); CH.settle(f, 0); return new Set(f.rig.head.children.filter(o => o.isMesh).map(o => o.geometry).filter(g => g.attributes.position?.count > 3000)); }, a = skin(); PEOPLE.drop(); const b = skin(); assert.ok(a.size > 1 && b.size === a.size); for (const g of b) assert.ok(!a.has(g)); });
