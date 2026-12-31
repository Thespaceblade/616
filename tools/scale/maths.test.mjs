// The sums of core/scale.js, without a browser:   node --test tools/scale/maths.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import vm from 'node:vm'; import { readFileSync } from 'node:fs';
const load = f => vm.runInThisContext(readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), { filename: f });
globalThis.window = globalThis; globalThis.self = globalThis; load('vendor/three-0.147.0/three.min.js'); globalThis.K = { surface: () => ({}) }; load('core/scale.js'); load('core/scale-fx.js');
const { SCALE, THREE: T } = globalThis, near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} is not ${b}`);
const ROOM = { p: [2, 1.6, 3], t: [0, .8, 0], fov: 45, scale: { size: 1.7 } }, TUB = { p: [-.4, .055, -.52], t: [-.42, .05, -.6], fov: 50, scale: { size: .015 } };
const walk = (f, n = 400) => { const out = []; for (let i = 0; i <= n; i++) { const e = new T.Vector3(), t = new T.Vector3(), r = f(i / n, e, t); out.push({ e, t, ...r }); } return out; };

test('lengths go in ratio', () => { near(SCALE.ratio(1.7, .017, .5), .17); near(SCALE.ratio(3, 3, .3), 3); near(SCALE.ratio(1.7, .015, 1), .015); });
test('a setting is made complete, by size', () => {
  const p = SCALE.full({}), a = SCALE.full({ size: .015 }), m = SCALE.full({ size: .0005 });
  near(p.unit, 1); assert.equal(p.aperture, 0); near(a.unit, .015 / 1.7); near(a.near, .015 / 16); near(a.aperture, 22); assert.ok(m.aperture < 1.5 && m.aperture >= .7);
  assert.equal(SCALE.full({ size: .015, aperture: 0 }).aperture, 0); assert.equal(SCALE.full({ size: 0 }).size, SCALE.MAN);
});
test('put and take off leaves a scene as it was', () => { const S = { key: 'x' }; SCALE.put(S, SCALE.full({ size: .015 })); assert.ok(S.unit < .01 && S.dof); SCALE.put(S, null); assert.deepEqual(S, { key: 'x' }); });
for (const [name, o] of [['straight', {}], ['no rise', { rise: false }], ['over the rim', { via: [{ p: [.4, .75, -.1] }, { p: [-.35, .3, -.45], t: [-.42, .04, -.6] }] }]]) test('a way between scales, ' + name, () => {
  const w = walk(SCALE.path(ROOM, TUB, o)), a = w[0], b = w.at(-1);
  a.e.toArray().forEach((x, i) => near(x, ROOM.p[i], 1e-6)); b.e.toArray().forEach((x, i) => near(x, TUB.p[i], 1e-6)); b.t.toArray().forEach((x, i) => near(x, TUB.t[i], 1e-6)); near(a.fov, 45, 1e-6); near(b.fov, 50, 1e-6);
  for (let i = 1; i < w.length; i++) {
    const p = w[i - 1], q = w[i], step = p.e.distanceTo(q.e) / Math.min(p.d, q.d), turn = p.e.clone().sub(p.t).angleTo(q.e.clone().sub(q.t));
    assert.ok(Number.isFinite(q.d) && q.d > 0); assert.ok(step < .09, `a step of ${step} distances at ${i}`); assert.ok(turn < .08, `a turn of ${turn} at ${i}`); assert.ok(q.k >= 0 && q.k <= 1);
  }
});
test('back is the same way', () => { const f = SCALE.path(ROOM, TUB, { rise: true }), g = SCALE.path(TUB, ROOM, { rise: true }), a = walk(f, 10), b = walk(g, 10); a.forEach((x, i) => assert.ok(x.e.distanceTo(b[10 - i].e) < 1e-6 * 10 + .02 * x.d)); });
test('via passes through its places', () => { const p = [.4, .75, -.1], w = walk(SCALE.path(ROOM, TUB, { via: [{ p }] }), 3000); assert.ok(Math.min(...w.map(x => x.e.distanceTo(new T.Vector3(...p)))) < .01); });
test('settings between two scales', () => {
  const A = SCALE.full({ size: 1.7 }), B = SCALE.full({ size: .015 }); let was = SCALE.blend(A, B, 0); near(was.size, 1.7);
  for (let i = 1; i <= 200; i++) { const c = SCALE.blend(A, B, i / 200); assert.ok(c.size < was.size && c.near < was.near && c.near > 0); assert.ok(was.size / c.size < 1.03 && was.near / c.near < 1.03); if (was.aperture && c.aperture) assert.ok(c.aperture <= was.aperture + 1e-9); was = c; }
  near(was.size, .015); near(was.aperture, 22); near(was.near, .015 / 16);
});
test('a drop at rest: its volume, and how gravity flattens it', () => {
  const vol = o => o.slice(1).reduce((s, q, i) => { const p = o[i]; return s + Math.PI * (p[1] - q[1]) * (p[0] * p[0] + p[0] * q[0] + q[0] * q[0]) / 3; }, 0);
  for (const r of [.0003, .001, .0025, .006]) for (const a of [30, 65, 105]) { const o = SCALE.fx.bead(r, a), want = 4 / 3 * Math.PI * r ** 3; assert.ok(Math.abs(vol(o) / want - 1) < .03, `${r} at ${a}: ${vol(o) / want}`); near(o.at(-1)[1], 0, 1e-9); }
  const tall = r => { const o = SCALE.fx.bead(r, 65); return o[0][1] / o.at(-1)[0]; }; assert.ok(Math.abs(tall(.0002) - Math.tan(65 * Math.PI / 360)) < .02, 'a tiny one is part of a ball'); assert.ok(tall(.006) < tall(.001) * .6, 'a large one lies flat');
});
test('small things fall slowly', () => { assert.ok(SCALE.fx.fall(2e-5) < .03 && SCALE.fx.fall(2e-5) > .005); assert.ok(SCALE.fx.fall(.002) > 3); });
test('three legs down, always', () => { for (let t = 0; t < 1; t += .05) { const down = SCALE.fx.tripod(t).filter(l => l.lift <= 1e-9).length; assert.ok(down >= 3, `${down} at ${t}`); } });
test('a figure shrinks about its feet, and its relief with it', () => {
  const g = new T.Group(), m = new T.MeshStandardMaterial({ bumpMap: new T.Texture(), bumpScale: .008 }), o = new T.Mesh(new T.BoxGeometry(.5, 1.8, .3).translate(0, .9, 0), m); g.add(o); g.position.set(1, .4, 2);
  globalThis.K.twin = x => x.clone(); const r = SCALE.resize({}, g, { from: 1.8, to: .015 });
  for (const k of [0, .3, .7, 1]) { r.set(k); const s = SCALE.measure(g); near(s.h, 1.8 * (.015 / 1.8) ** k, 1e-6); near(s.y, .4, 1e-6); near(o.material.bumpScale, .008 * r.now / 1.8, 1e-6); }
  assert.equal(m.bumpScale, .008, 'the material it was made with is left alone'); r.set(0); near(SCALE.measure(g).h, 1.8, 1e-6);
});
