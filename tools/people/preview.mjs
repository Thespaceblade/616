// A quick shaded look at a figure in plain Node, no browser and no graphics card: shapes and proportions, not materials.
//   node tools/people/preview.mjs out.png "who=hulk&pose=punch&at=hand0&high=.5&turn=20" "who=thor&at=head&high=.45&lod=-1" ...
//   at: body, head, chest, waist, hand0, hand1, foot0, foot1; high: metres from top to bottom; turn, tilt: degrees; face: an expression; o: more options of CH.figure as JSON
//   js: a file and what it makes, for the libraries built on CH.figure: "js=core/fury.js:FURY.build(S, o)"; several files with commas between
import { env } from './env.mjs'; import { deflateSync, crc32 } from 'node:zlib'; import { readFileSync, writeFileSync } from 'node:fs'; import vm from 'node:vm';
const { THREE: T, CH, stage } = await env(), [out, ...asks] = process.argv.slice(2), N = 460, cols = Math.min(4, asks.length), rows = Math.ceil(asks.length / cols), W = N * cols, H = N * rows, IMG = new Uint8Array(W * H * 3).fill(205);
const read = new Set(), make = q => { const [file, ...x] = q.get('js').split(':'); for (const one of file.split(',')) if (!read.has(one)) { read.add(one); vm.runInThisContext(readFileSync(new URL('../../' + one, import.meta.url), 'utf8'), { filename: one }); } return vm.runInThisContext(`(S, o) => (${x.join(':')})`); };
asks.forEach((ask, n) => {
  const q = new URLSearchParams(ask), S = stage(), o = { ...(q.get('pose') ? { pose: q.get('pose') } : {}), ...(q.get('face') ? { face: q.get('face') } : {}), ...JSON.parse(q.get('o') || '{}') }, f = q.get('js') ? make(q)(S, o) : CH.figure(S, q.get('who') || 'hulk', 0, 0, o), lod = +(q.get('lod') || 0);
  f.traverse(g => { if (g.rig?.levels) g.rig.mid = +q.get('mid') || 0, CH.settle(g, Math.max(0, lod), undefined, lod < 0); }); S.updateMatrixWorld(true);
  const r = f.rig, at = q.get('at') || 'body', c = new T.Vector3(), i = +at.slice(-1), tall = r.head.getWorldPosition(new T.Vector3()).y; if (at === 'body') c.set(0, tall * .54, 0); else if (at === 'chest') c.set(0, tall * .76, 0); else if (at === 'waist') r.trunk.getWorldPosition(c); else (at === 'head' ? r.head : at.startsWith('hand') ? r.hands[i] : r.feet[i]).getWorldPosition(c);
  const high = +(q.get('high') || (at === 'body' ? tall * 1.2 : at === 'chest' ? tall * .5 : at === 'head' ? .4 : .34)), a = +(q.get('turn') || 0) * Math.PI / 180, b = +(q.get('tilt') || 0) * Math.PI / 180, view = new T.Matrix4().makeRotationX(b).multiply(new T.Matrix4().makeRotationY(-a)).multiply(new T.Matrix4().makeTranslation(-c.x, -c.y, -c.z)), k = N / high, X = n % cols * N, Y = (n / cols | 0) * N, Z = new Float32Array(N * N).fill(-1e9), sun = new T.Vector3(.5, .62, .6).normalize(), v = new T.Vector3(), M = new T.Matrix4(), R = new T.Matrix3();
  f.traverse(m => {
    if (!m.isMesh || !m.geometry.attributes.position?.count) return; for (let p = m; p; p = p.parent) if (!p.visible) return;
    const g = m.geometry, P = g.attributes.position, U = g.attributes.normal, C = m.material.vertexColors && g.attributes.color, I = g.index, D = m.material.defines || {}, hair = D.NYC_HAIR, gain = D.NYC_SKIN ? .66 : hair ? .5 : 1, base = m.material.color, one = P.count, sx = new Float32Array(one), sy = new Float32Array(one), sz = new Float32Array(one), sh = new Float32Array(one); M.multiplyMatrices(view, m.matrixWorld); R.getNormalMatrix(M);
    for (let j = 0; j < one; j++) { v.fromBufferAttribute(P, j).applyMatrix4(M); sx[j] = N / 2 + v.x * k; sy[j] = N / 2 - v.y * k; sz[j] = v.z; if (U) { v.fromBufferAttribute(U, j).applyMatrix3(R).normalize(); sh[j] = v.dot(sun); } }
    for (let t = 0, e = I ? I.count : one; t < e; t += 3) {
      const A = I ? I.getX(t) : t, B = I ? I.getX(t + 1) : t + 1, E = I ? I.getX(t + 2) : t + 2, area = (sx[B] - sx[A]) * (sy[E] - sy[A]) - (sx[E] - sx[A]) * (sy[B] - sy[A]); if (!area) continue; const back = area > 0 && m.material.side !== T.DoubleSide && !hair;
      const x0 = Math.max(0, Math.floor(Math.min(sx[A], sx[B], sx[E]))), x1 = Math.min(N - 1, Math.ceil(Math.max(sx[A], sx[B], sx[E]))), y0 = Math.max(0, Math.floor(Math.min(sy[A], sy[B], sy[E]))), y1 = Math.min(N - 1, Math.ceil(Math.max(sy[A], sy[B], sy[E])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const w1 = ((x - sx[A]) * (sy[E] - sy[A]) - (sx[E] - sx[A]) * (y - sy[A])) / area, w2 = ((sx[B] - sx[A]) * (y - sy[A]) - (x - sx[A]) * (sy[B] - sy[A])) / area, w0 = 1 - w1 - w2; if (w0 < 0 || w1 < 0 || w2 < 0) continue; const z = sz[A] * w0 + sz[B] * w1 + sz[E] * w2, p = y * N + x; if (z < Z[p]) continue; Z[p] = z;
        const s = back ? 0 : .28 + .85 * Math.max(0, U ? sh[A] * w0 + sh[B] * w1 + sh[E] * w2 : .5), d = ((Y + y) * W + X + x) * 3; for (let h = 0; h < 3; h++) { const col = (back ? [1, 0, 1][h] * 3 : base.getComponent ? 0 : [base.r, base.g, base.b][h]) * (C ? C.getX(A) * (h === 0) + C.getY(A) * (h === 1) + C.getZ(A) * (h === 2) : 1) * gain; IMG[d + h] = Math.min(255, 255 * Math.pow(Math.max(0, back ? [.9, 0, .9][h] : col * s), .4545)); }
      }
    }
  });
});
const raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) Buffer.from(IMG.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
const part = (t, d) => { const l = Buffer.alloc(4), b = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc32(b)); return Buffer.concat([l, b, c]); }, head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw)), part('IEND', Buffer.alloc(0))])); process.exit(0);
