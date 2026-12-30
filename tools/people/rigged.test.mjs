// A rigged .glb goes through core/glb.js and core/rigged.js onto a figure: its joints land on the figure's and its skin stays whole. Our own body stands in for a supplied model.
//   node --test tools/people/rigged.test.mjs
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { env } from './env.mjs';
const { THREE, PEOPLE, CH, GLB, RIGGED, stage } = await env();
function glb() {
  const D = PEOPLE.data, F = D.faces.body, P = PEOPLE.shape(PEOPLE.face('thor').r), tri = [], id = new Map(), V = []; const at = v => { let i = id.get(v); if (i === undefined) { id.set(v, i = V.length); V.push(v); } return i; };
  for (let i = 0; i < F.length; i += 4) { const q = [0, 1, 2, 3].map(k => at(D.corner[F[i + k]])); tri.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  const pos = new Float32Array(V.flatMap(v => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]])), J = new Uint8Array(V.flatMap(v => [...D.bone.slice(v * 4, v * 4 + 4)])), W = new Uint8Array(V.flatMap(v => [...D.weight.slice(v * 4, v * 4 + 4)])), idx = new Uint32Array(tri), head = D.bones.map(b => PEOPLE.jointAt(P, b + '/head')), inv = new Float32Array(D.bones.flatMap((b, i) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -head[i][0], -head[i][1], -head[i][2], 1]));
  const parts = [pos, J, W, idx, inv], views = []; let n = 0; const chunks = parts.map(p => { const b = Buffer.from(p.buffer, p.byteOffset, p.byteLength), pad = Buffer.alloc((4 - b.length % 4) % 4); views.push({ buffer: 0, byteOffset: n, byteLength: b.length }); n += b.length + pad.length; return Buffer.concat([b, pad]); });
  const kids = D.bones.map((b, i) => D.parent.flatMap((p, j) => p === i ? [j + 1] : [])), up = i => D.parent[i] >= 0 ? head[D.parent[i]] : [0, 0, 0];
  const G = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0, ...D.parent.flatMap((p, i) => p < 0 ? [i + 1] : [])] }], nodes: [{ name: 'body', mesh: 0, skin: 0 }, ...D.bones.map((name, i) => ({ name, translation: head[i].map((v, k) => v - up(i)[k]), ...(kids[i].length ? { children: kids[i] } : {}) }))], skins: [{ joints: D.bones.map((_, i) => i + 1), inverseBindMatrices: 4 }], meshes: [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 }, indices: 3 }] }], buffers: [{ byteLength: n }], bufferViews: views,
    accessors: [{ bufferView: 0, componentType: 5126, count: V.length, type: 'VEC3' }, { bufferView: 1, componentType: 5121, count: V.length, type: 'VEC4' }, { bufferView: 2, componentType: 5121, normalized: true, count: V.length, type: 'VEC4' }, { bufferView: 3, componentType: 5125, count: idx.length, type: 'SCALAR' }, { bufferView: 4, componentType: 5126, count: D.bones.length, type: 'MAT4' }] };
  let j = Buffer.from(JSON.stringify(G)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const bin = Buffer.concat(chunks), h = Buffer.alloc(20), c = Buffer.alloc(8); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + bin.length, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4e4f534a, 16); c.writeUInt32LE(bin.length, 0); c.writeUInt32LE(0x004e4942, 4); const o = Buffer.concat([h, j, c, bin]); return o.buffer.slice(o.byteOffset, o.byteOffset + o.length);
}
const model = RIGGED.from(await GLB.read(glb()));
test('the bones of a file are found by their names', () => {
  const m = RIGGED.bones(['mixamorig:Hips', 'mixamorig:Head', 'mixamorig:LeftArm', 'mixamorig:RightArm', 'mixamorig:LeftForeArm', 'mixamorig:LeftUpLeg', 'mixamorig:LeftLeg', 'mixamorig:RightLeg', 'mixamorig:LeftFoot', 'mixamorig:RightHand']);
  assert.deepEqual(m, { hips: 0, head: 1, armL: 2, armR: 3, foreL: 4, thighL: 5, shinL: 6, shinR: 7, footL: 8, handR: 9 });
  const u = RIGGED.bones(['pelvis', 'head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'hand_r', 'thigh_l', 'calf_r', 'foot_l']); assert.deepEqual(u, { hips: 0, head: 1, armL: 2, armR: 3, foreL: 4, handR: 5, thighL: 6, shinR: 7, footL: 8 });
});
for (const pose of ['stand', 'run', 'fly', 'punch']) test('a supplied model takes the pose: ' + pose, () => {
  const S = stage(), f = CH.figure(S, 'thor', 0, 0, { pose, model }); CH.settle(f, 0); S.updateMatrixWorld(true);
  const m = f.rig.trunk.children.find(o => o.name === 'model'); assert.ok(m, 'the model is drawn'); assert.ok(f.rig.own.every(o => !o.visible), 'the figure’s own body is not');
  const P = m.geometry.attributes.position, near = o => { const p = m.worldToLocal(new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)); let d = 9; for (let i = 0; i < P.count; i++) d = Math.min(d, p.distanceTo(new THREE.Vector3().fromBufferAttribute(P, i))); return d; };
  for (const o of [f.rig.arms[0].hand, f.rig.arms[1].hand, f.rig.arms[0].elbow, ...f.rig.knees, ...f.rig.feet]) assert.ok(near(o) < .09, 'skin round every joint: ' + near(o).toFixed(3)); m.geometry.computeBoundingBox(); assert.ok(m.geometry.boundingBox.getSize(new THREE.Vector3()).length() < 3.2);
});
test('the same file with live joints: turning a bone bends the skin', async () => {
  const g = GLB.live(await GLB.read(glb())), m = []; g.traverse(o => { if (o.isSkinnedMesh) m.push(o); }); assert.equal(m.length, 1); const bone = n => m[0].skeleton.bones.find(b => b.name === n), arm = bone('lowerarm01.L'); assert.ok(arm?.isBone);
  const at = i => { g.updateMatrixWorld(true); m[0].skeleton.update(); return m[0].boneTransform(i, new THREE.Vector3().fromBufferAttribute(m[0].geometry.attributes.position, i)).applyMatrix4(m[0].matrixWorld); };
  const P = m[0].geometry.attributes.position, rest = i => new THREE.Vector3().fromBufferAttribute(P, i); let tip = 0, toe = 0; for (let i = 0; i < P.count; i++) { if (P.getX(i) > P.getX(tip)) tip = i; if (P.getY(i) < P.getY(toe)) toe = i; }
  assert.ok(at(tip).distanceTo(rest(tip)) < 1e-3, 'at rest nothing moves'); arm.rotation.y = 1; assert.ok(at(tip).distanceTo(rest(tip)) > .5, 'the hand follows'); assert.ok(at(toe).distanceTo(rest(toe)) < 1e-3, 'the foot does not');
});
