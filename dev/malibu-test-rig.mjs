// Writes dev/malibu-test-rig.glb: a technical rig of plain blocks for checking the armor slot of scenes/malibu-armor.js. Not a character and
// not part of the event; the site never loads it.   node dev/malibu-test-rig.mjs
import { writeFileSync } from 'node:fs';
const nodes = [], meshes = [], acc = [], views = [], bin = []; let at = 0;
const store = (arr, target) => { const b = Buffer.from(arr.buffer); views.push({ buffer: 0, byteOffset: at, byteLength: b.length, target }); bin.push(b); at += b.length; const pad = (4 - at % 4) % 4; bin.push(Buffer.alloc(pad)); at += pad; return views.length - 1; };
function box(w, h, d, x, y, z, material) {   // a block round (x, y, z)
  const p = [], n = [], ix = []; for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const o = p.length / 3, b = (a + 1) % 3, c = (a + 2) % 3, q = [w / 2, h / 2, d / 2]; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = []; v[a] = s * q[a]; v[b] = i * q[b] * s; v[c] = j * q[c]; p.push(v[0] + x, v[1] + y, v[2] + z); const m = [0, 0, 0]; m[a] = s; n.push(...m); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const P = new Float32Array(p), lo = [0, 1, 2].map(k => Math.min(...p.filter((_, i) => i % 3 === k))), hi = [0, 1, 2].map(k => Math.max(...p.filter((_, i) => i % 3 === k)));
  acc.push({ bufferView: store(P, 34962), componentType: 5126, count: p.length / 3, type: 'VEC3', min: lo, max: hi }, { bufferView: store(new Float32Array(n), 34962), componentType: 5126, count: n.length / 3, type: 'VEC3' }, { bufferView: store(new Uint16Array(ix), 34963), componentType: 5123, count: ix.length, type: 'SCALAR' });
  return { attributes: { POSITION: acc.length - 3, NORMAL: acc.length - 2 }, indices: acc.length - 1, material };
}
const part = (name, p, ...blocks) => { const o = { name, translation: p }; if (blocks.length) { meshes.push({ name, primitives: blocks.map(b => box(...b)) }); o.mesh = meshes.length - 1; } nodes.push(o); };
const DOWN = [.7071068, 0, 0, .7071068], IN = s => [0, s * .7071068, 0, .7071068];   // +z turned down; +z turned to +x (s = 1) or -x
part('pelvis', [0, .95, 0], [.3, .16, .2, 0, 0, 0, 1]);
part('trunk', [0, 1, 0], [.36, .5, .22, 0, .32, 0, 0]);
part('head', [0, 1.62, 0], [.2, .24, .22, 0, .14, 0, 1]);
for (const [side, s] of [['right', -1], ['left', 1]]) {
  part('shoulder_' + side, [s * .26, 1.48, 0], [.11, .28, .11, 0, -.14, 0, 0]); part('elbow_' + side, [s * .26, 1.2, 0], [.09, .24, .09, 0, -.12, 0, 1]); part('hand_' + side, [s * .26, .95, 0], [.05, .18, .1, 0, -.08, 0, 0]);
  part('hip_' + side, [s * .1, .93, 0], [.15, .42, .16, 0, -.21, 0, 0]); part('knee_' + side, [s * .1, .5, 0], [.12, .4, .13, 0, -.2, 0, 1]); part('foot_' + side, [s * .1, .09, 0], [.11, .08, .27, 0, -.04, .06, 0]);
}
const child = (up, name, translation, rotation) => { const u = nodes.find(n => n.name === up); (u.children ||= []).push(nodes.length); nodes.push({ name, translation, ...(rotation ? { rotation } : {}) }); };
for (const [side, s] of [['right', -1], ['left', 1]]) { child('foot_' + side, 'thruster_boot_' + side, [0, -.09, .03], DOWN); child('hand_' + side, 'thruster_palm_' + side, [-s * .03, -.07, 0], IN(-s)); }
child('trunk', 'reactor', [0, .38, .14]);
const kids = new Set(nodes.flatMap(n => n.children || [])), J = { asset: { version: '2.0', generator: 'dev/malibu-test-rig.mjs' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i).filter(i => !kids.has(i)) }], nodes, meshes, accessors: acc, bufferViews: views, buffers: [{ byteLength: at }],
  materials: [['#d6c22a', 0], ['#5d6368', 0]].map(([c, metallicFactor]) => { const l = [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2); return { name: c, pbrMetallicRoughness: { baseColorFactor: [...l, 1], metallicFactor, roughnessFactor: .7 } }; }) };
let j = Buffer.from(JSON.stringify(J)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const b = Buffer.concat(bin), head = Buffer.alloc(20), h2 = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + j.length + b.length, 8); head.writeUInt32LE(j.length, 12); head.writeUInt32LE(0x4e4f534a, 16); h2.writeUInt32LE(b.length, 0); h2.writeUInt32LE(0x004e4942, 4);
writeFileSync(new URL('malibu-test-rig.glb', import.meta.url), Buffer.concat([head, j, h2, b]));
