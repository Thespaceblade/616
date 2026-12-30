// The bodies of core/people.js and the figures drawn from them: everything a recipe asks for exists, and everyone can be made in any pose, whole and without a hole at the neck.
//   node --test tools/people/people.test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { env } from './env.mjs';
const { THREE, PEOPLE, CH, stage } = await env();
const finite = g => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i++) if (!(Math.abs(a[i]) < 20)) return false; return true; };
const ENDS = ['', '-incr', '-decr', '-up', '-down', '-forward', '-backward', '-out', '-in', '-convex', '-concave', '-uncompress', '-compress', '-none'];
test('every name in a face recipe is a shape in the file', () => { const have = new Set(PEOPLE.names); for (const n in PEOPLE.FACES) { const r = PEOPLE.face(n).r; for (const k in r.t || {}) assert.ok(ENDS.some(e => have.has(k + e)), `${n}: ${k}`); } });
test('every name in an expression is a shape in the file', () => { const have = new Set(PEOPLE.names); for (const n in PEOPLE.EXPRESSIONS) for (const k in PEOPLE.EXPRESSIONS[n]) assert.ok(have.has('x-' + k), `${n}: ${k}`); });
test('heads, hair and beards at every distance', () => {
  const r = PEOPLE.face('thor').r; let was = Infinity; for (const lod of [-1, 0, 1, 2]) { const h = PEOPLE.head({ recipe: r, lod }), n = h.skin.index.count / 3; assert.ok(finite(h.skin) && finite(h.eyes)); assert.ok(n < was, 'fewer triangles further off'); was = n; for (const s in PEOPLE.STYLES) assert.ok(finite(PEOPLE.hair({ recipe: r, style: s, lod })), s); for (const s of ['short', 'full', 'goatee', 'moustache']) assert.ok(finite(PEOPLE.beard({ recipe: r, style: s, lod })), s); }
});
test('an expression moves the face and leaves the skull', () => { const r = PEOPLE.face('cap').r, a = PEOPLE.shape(r), b = PEOPLE.shape(r, 'shout'); let moved = 0; for (let v = 0; v < 13380; v++) { const d = Math.hypot(a[v * 3] - b[v * 3], a[v * 3 + 1] - b[v * 3 + 1], a[v * 3 + 2] - b[v * 3 + 2]); if (d > .02) moved++; if (PEOPLE.data.P[v * 3 + 1] > 8.2) assert.ok(d < .1); } assert.ok(moved > 300); });
const make = (kind, o) => { const S = stage(), f = CH.figure(S, kind, 0, 0, o); f.traverse(q => { if (q.rig?.levels) CH.settle(q, 0); }); S.updateMatrixWorld(true); return f; };
const POSES = ['stand', 'walk', 'run', 'fly', 'punch', 'crouch', 'watch', 'gesture', 'swing', 'land'];
for (const kind of CH.kinds.filter(k => !/^(void|shadow-burn)$/.test(k))) test('figure: ' + kind, () => { for (const pose of POSES) { const f = make(kind, { pose }); f.traverse(o => { if (o.isMesh && o.visible) assert.ok(finite(o.geometry), pose + ' ' + o.name); }); } });
test('a giant is one closed skin from the neck to the toes', () => { const f = make('abomination', {}); let n = 0; f.traverse(o => { if (o.name === 'skin' && o.isMesh) n++; }); assert.equal(n, 1); });
test('CH.express puts another expression on a settled figure', () => { const f = make('thor', {}), skin = f.rig.levels.find(l => l.turns).m, was = skin.geometry; CH.express(f, 'grin'); assert.notEqual(skin.geometry, was); });
test('every hand of the crowd hangs from its wrist, a child\'s too', () => {
  for (const k of ['m0', 'f0', 'c0', 'c1']) for (const side of [-1, 1]) for (const lod of [0, 1, 2]) {
    const g = PEOPLE.hand({ recipe: PEOPLE.face(k).r, side, lod, pose: { f: [[.2, .3, .2], [.2, .3, .2], [.2, .3, .2], [.2, .3, .2]], thumb: [[.6, -.7, .4], [.2, -.9, .3], [.1, -.95, .2]], spread: .05 } }), P = g.attributes.position; let near = 9; for (let i = 0; i < P.count; i++) near = Math.min(near, Math.hypot(P.getX(i), P.getY(i), P.getZ(i)));
    assert.ok(near < .05, `${k} ${side} ${lod}: ${near}`);
  }
});
test('a head measures as a head: no shoulder beside it', () => { for (const n in PEOPLE.FACES) { const R = PEOPLE.radial(PEOPLE.face(n).r, [1, 1, 1], [1, 1], 1); for (const y of [.07, .09]) for (let a = 0; a < 6.28; a += .1) if (Math.abs(Math.sin(a)) > .8) assert.ok(R.at(y, a) < .085, `${n} ${y} ${a.toFixed(1)}: ${R.at(y, a)}`); } });
test('a figure that a scene welds is as fine as its view shows it, and no finer', () => {
  const at = (d, o = {}) => { const f = CH.figure(stage(), 'civilian', 0, 0, { pose: 'stand', outfit: 'casual', hair: 'side', lod: 0 }); CH.fit(null, f, { view: d ? { cam: { p: [0, 1.6, d], t: [0, 1.6, 0], fov: 55 }, orbit: { dist: [1, 1] } } : undefined, ...o }); let n = 0; f.traverseVisible(m => { if (m.isMesh && m.geometry.attributes.position) n += (m.geometry.index || m.geometry.attributes.position).count / 3; }); return [f.rig.lod, !!f.rig.mid, n]; };
  const near = at(1.5), some = at(6), far = at(20), crowd = at(90), plain = at(0);
  assert.deepEqual(near, plain, 'close up, or with no camera to go by, nothing is left out'); assert.deepEqual(some.slice(0, 2), [0, true]); assert.equal(far[0], 1); assert.equal(crowd[0], 2);
  assert.ok(some[2] < near[2] * .5 && far[2] < some[2] * .4 && crowd[2] < far[2] * .7, [near, some, far, crowd].join(' | '));
  assert.equal(at(1.5, { lod: 2 })[0], 2, 'never finer than asked');
});
