// 616 | an articulated San Francisco city bus: two sections and the bellows joint between them, with a whole inside
// behind real glass, doors, a destination sign, wheels that steer, and damage as settings. Its surfaces, material
// and wheels are the vehicle library's (core/cars.js, which must be loaded first); the joint, the glass and the
// lettering are its own. No operator's name or badge is on it: a route number, a destination and a fleet number.
//
//   const bus = MUNI.bus({ ... })          everything below is optional
//     route '1', to 'CALIFORNIA'           the sign over the windscreen
//     number '2706'                        fleet number on the front
//     col, band                            body and lower band (hex)
//     lit 0..1                             lamps, sign and the strips of light inside
//     steer                                front wheels, radians, + to the bus's own left
//     doors { front, mid, rear }           0 shut .. 1 folded open
//     seed
//     damage {
//       cut 0..1                           how far round the joint has been cut: from under the floor, up the kerb side and over the roof
//       hot 0..1                           glow left along the cut
//       brakes true                        the air lines through the joint are severed: they hang from both sections
//       panels 0..1                        skirt panels gone, the frame behind them bare
//       windows 0..1                       glass cracked, then gone, one pane after another
//       panes { R4: 'gone', L1: 'cracked' }  single panes by name, whatever `windows` says ('whole' too). R kerb side, L street side,
//                                          numbered from the nose back; RR and RL are the rear section's; F1, F2 the windscreen (F1 the driver's)
//       scrape 0..1                        kerb side dented, scored and scuffed, and the front corner on that side
//     }
//   bus.place(H, { x, z, yaw, bend, roll, dive, hop, gap })   sets it down on the ground H(x, z)
//     x, z      the middle of the front axle        yaw   the way the front section points, as rotation.y (0 = +z)
//     bend      rear section's yaw less the front's roll  [front, rear], radians, + leans to its own left; the wheels stay down
//     dive      nose down, radians                  hop   [rear axle left, right] off the ground, metres
//     gap       metres the rear section has parted from the joint
//     The two sections take their pitch from the ground under their own axles, so the bus bends over a crest as well as round a corner.
//   bus.tick(t, speed)       turns the wheels, m/s
//   bus.group                add this to the scene. bus.front, bus.rear: what stands in or on a section is a child of it and moves with it
//   bus.world('front', [x, y, z])          a point of a section in the scene (after place)
//   MUNI.SPEC                              the measures below, for whoever sets something in, on or beside it
//
// Frames, in metres: +z forward, +y up, +x the bus's own left. The kerb side with the doors is -x.
//   front section: z from 0 (the joint) to 10.9 (the nose), axles at 8.2 and 1.75.   rear section: z from -.6 back to -7.3, axle at -4.6.
//   Floor at y = .8, ceiling 2.7, roof 3.08.
window.MUNI = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, { cos, sin, abs, min, max, floor, hypot } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - floor(s); }, SIDES = [-1, 1];
  const HW = 1.28, Y0 = .36, BAND = 1.26, FL = .8, CE = 2.7, SILL = 1.5, HEAD = 2.46, NOSE = 10.9, WR = .49, IN = 1.2;
  // z0 > z1 of every opening, nose first. win: a window; door: a pair of leaves
  const PLAN = {
    front: { z0: 0, z1: NOSE, axles: [8.2, 1.75],
      [-1]: { win: [[8.85, 7.2], [6.95, 5.3], [3.45, 1.65], [1.4, .5]], door: [[10.3, 9.15, 'front'], [4.95, 3.75, 'mid']] },
      [1]: { win: [[10.3, 9.25], [8.85, 7.2], [6.95, 5.3], [5.05, 3.4], [3.15, 1.65], [1.4, .5]], door: [] } },
    rear: { z0: -7.3, z1: -.6, axles: [-4.6],
      [-1]: { win: [[-.95, -2.15], [-3.9, -5.05], [-5.3, -6.5]], door: [[-2.45, -3.6, 'rear']] },
      [1]: { win: [[-.95, -2.15], [-2.4, -3.65], [-3.9, -5.05], [-5.3, -6.5]], door: [] } },
  };
  const SPEC = { floor: FL, ceiling: CE, roof: 3.08, halfWidth: HW, sill: SILL, head: HEAD, nose: NOSE, wheel: WR, driver: [.62, FL, 9.42], plan: PLAN };

  // ------------------------------------------------------------------ pictures
  const once = {}, keep = (n, f) => once[n] || (once[n] = K.shared(f()));
  // glass: left half clear, right half crazed
  const paneTex = () => keep('pane', () => { const t = K.tex(K.cv(1024, 512, g => {
    const R = K.rng(77); g.clearRect(0, 0, 1024, 512); g.fillStyle = 'rgba(20,27,30,.3)'; g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgba(66,76,80,.42)'; g.fillRect(512, 0, 512, 512);
    const cx = 512 + 170, cy = 300; g.save(); g.beginPath(); g.rect(512, 0, 512, 512); g.clip(); g.strokeStyle = 'rgba(232,240,242,.85)';
    const ray = []; for (let i = 0; i < 27; i++) { const a = i / 27 * 6.28 + R() * .16, p = [[cx, cy]]; let x = cx, y = cy, b = a; for (let j = 0; j < 9; j++) { b += (R() - .5) * .34; const l = 14 + j * 11; x += cos(b) * l; y += sin(b) * l; p.push([x, y]); } ray.push(p); g.lineWidth = .8 + R() * 1.4; g.beginPath(); p.forEach((q, j) => g[j ? 'lineTo' : 'moveTo'](...q)); g.stroke(); }
    for (let j = 1; j < 9; j++) for (let i = 0; i < 27; i++) if (R() < .86 - j * .05) { const a = ray[i][j], b = ray[(i + 1) % 27][j]; g.lineWidth = .7 + R(); g.beginPath(); g.moveTo(...a); g.lineTo((a[0] + b[0]) / 2 + (R() - .5) * 9, (a[1] + b[1]) / 2 + (R() - .5) * 9); g.lineTo(...b); g.stroke(); }
    const q = g.createRadialGradient(cx, cy, 2, cx, cy, 80); q.addColorStop(0, 'rgba(240,246,248,.95)'); q.addColorStop(.25, 'rgba(230,238,240,.4)'); q.addColorStop(1, 'rgba(230,238,240,0)'); g.fillStyle = q; g.fillRect(512, 0, 512, 512); g.restore();
  })); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; });
  // Seen edge on, glass shows more of the sky and less of what is behind it.
  const paneMat = () => keep('paneMat', () => { const m = new T.MeshStandardMaterial({ map: paneTex(), transparent: true, depthWrite: false, side: T.DoubleSide, roughness: .06, metalness: .1, envMapIntensity: 1.5 }); m.name = 'Bus glass';
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', 'diffuseColor.a = clamp( diffuseColor.a + .6 * pow( 1. - abs( dot( normal, normalize( vViewPosition ) ) ), 3. ) + .25 * dot( outgoingLight, vec3( .33 ) ), 0., 1. );\n#include <output_fragment>'); }; m.customProgramCacheKey = () => 'muniGlass'; return m; });
  // scuffs: rows of long scores with bare metal in them. 0..5/8 of the picture; below it the numbers
  function markTex(number) {
    return keep('mark' + number, () => { const t = K.tex(K.cv(2048, 1024, g => {
      const R = K.rng(512); g.clearRect(0, 0, 2048, 1024);
      for (let i = 0; i < 1500; i++) { const y = 40 + 540 * (R() + R()) / 2, l = 30 + R() ** 2 * 900, x = R() * 2048 - l * .3, d = 1 - abs(y - 310) / 310, k = R(), c = k < .5 ? '36,33,32' : k < .78 ? '196,198,196' : '92,86,82'; g.strokeStyle = `rgba(${c},${(.12 + .62 * R()) * d})`; g.lineWidth = .7 + R() ** 4 * 9; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .3, y + (R() - .5) * 8, x + l * .7, y + (R() - .5) * 16, x + l, y + (R() - .5) * 26); g.stroke(); }
      for (let i = 0; i < 26; i++) { const x = R() * 2048, y = 170 + R() * 260, r = 30 + R() * 110, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(150,150,147,${.3 + .4 * R()})`); q.addColorStop(.6, 'rgba(70,66,63,.3)'); q.addColorStop(1, 'rgba(40,38,36,0)'); g.save(); g.translate(x, y); g.scale(2.2, .55); g.translate(-x, -y); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
      for (const [x, s] of [[0, 1], [2048, -1]]) { const q = g.createLinearGradient(x, 0, x + s * 260, 0); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = q; g.fillRect(s > 0 ? 0 : 1788, 0, 260, 620); g.globalCompositeOperation = 'source-over'; }
      g.fillStyle = '#17181b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 190px Arial, sans-serif'; g.fillText(number, 340, 800, 620);
    })); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; });
  }
  // The sign: lamps in a grid, seven high.
  const FONT = { A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011101110001', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111', 0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100110010001000011111', 3: '11110000010000101110000010000111110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100', ' ': '0'.repeat(35) };
  const signTex = (route, to) => keep('sign' + route + '|' + to, () => { const t = K.tex(K.cv(1024, 160, g => {
    const s = `${route} ${to}`.toUpperCase().replace(/[^A-Z0-9 ]/g, ' '), cols = s.length * 6 + 3, d = min(1024 / cols, 160 / 10), x0 = (1024 - (cols - 4) * d) / 2, y0 = (160 - 7 * d) / 2; g.fillStyle = '#070605'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#1b1206'; for (let i = 0; i * d < 1024; i++) for (let j = 0; j * d < 160; j++) g.fillRect(i * d + (x0 % d) + d * .2, j * d + (y0 % d) + d * .2, d * .5, d * .5);
    [...s].forEach((c, i) => { const f = FONT[c] || FONT[' ']; for (let j = 0; j < 35; j++) if (f[j] === '1') { const x = x0 + (i * 6 + j % 5) * d, y = y0 + floor(j / 5) * d; g.fillStyle = 'rgba(255,140,24,.4)'; g.fillRect(x, y, d, d); g.fillStyle = '#ffb545'; g.fillRect(x + d * .14, y + d * .14, d * .72, d * .72); } });
  })); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; });

  // ------------------------------------------------------------------ flat pieces with a picture: glass and marks
  class Flat {
    constructor() { this.p = []; this.n = []; this.u = []; }
    tri(a, b, c, ua, ub, uc) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n) || 1; for (const q of [a, b, c]) { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); } this.u.push(...ua, ...ub, ...uc); }
    fan(P, U) { for (let i = 1; i + 1 < P.length; i++) this.tri(P[0], P[i], P[i + 1], U[0], U[i], U[i + 1]); }
    quad(a, b, c, d, u0, v0, u1, v1) { this.fan([a, b, c, d], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); }
    mesh(mat, name, order = 0) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); const m = new T.Mesh(g, mat); m.name = name; m.renderOrder = order; m.userData.keep = m.userData.noContact = true; m.receiveShadow = !mat.transparent; return m; }
  }
  // a rounded rectangle [u, v], anticlockwise, closed
  const ring = (u0, u1, v0, v1, r, n = 4) => { const o = []; for (const [cu, cv, a] of [[u1 - r, v0 + r, -PI / 2], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, PI / 2], [u0 + r, v0 + r, PI]]) for (let i = 0; i <= n; i++) o.push([cu + cos(a + PI / 2 * i / n) * r, cv + sin(a + PI / 2 * i / n) * r]); o.push(o[0]); return o; };

  // One mesh of the vehicle library's own material: a single vehicle with its colours and condition.
  function piece(geo, c, name, n = 1) {
    const inst = (k, v) => { const a = new Float32Array(v.length * n); for (let i = 0; i < n; i++) a.set(v, i * v.length); geo.setAttribute(k, new T.InstancedBufferAttribute(a, v.length)); }, b = new T.Color(c.band);
    inst('aFx', [0, c.lit, c.wear, c.seed]); inst('aFy', [0, c.dirt, c.brake ? 2 : 0, .35]); inst('aCab', [1.5, 2.5, 1.2, 0]); inst('aCol2', [b.r, b.g, b.b, c.seed]);
    const m = new T.InstancedMesh(geo, CARS.material(), n), id = new T.Matrix4(), col = new T.Color(c.col); for (let i = 0; i < n; i++) { m.setMatrixAt(i, id); m.setColorAt(i, col); }
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = name; m.userData.keep = m.userData.noContact = true; return m;
  }
  // The library's bus wheels, lifted off its 40 ft bus: one at the front, a pair behind. Moved to the axle, facing +x.
  function wheelGeo(pair) {
    const g = CARS.geo('bus', 0), A = ['position', 'normal', 'uv', 'aSurf'].map(k => g.attributes[k]), ix = g.index.array, out = A.map(() => []), zc = pair ? -2.9 : 3.75;
    for (let i = 0; i < ix.length; i += 3) { if (!((A[3].getY(ix[i]) & 2047) >= 1024)) continue; const x = A[0].getX(ix[i]), z = A[0].getZ(ix[i]); if (x < 0 || abs(z - zc) > .7) continue; for (let j = 0; j < 3; j++) A.forEach((a, k) => { for (let c = 0; c < a.itemSize; c++) out[k].push(a.array[ix[i + j] * a.itemSize + c] - (k ? 0 : [HW - .13, WR, zc][c])); }); }
    const o = new T.BufferGeometry(); ['position', 'normal', 'uv', 'aSurf'].forEach((k, j) => o.setAttribute(k, new T.Float32BufferAttribute(out[j], A[j].itemSize))); return o;
  }

  // ------------------------------------------------------------------ one section
  function section(which, o) {
    const P = PLAN[which], fr = which === 'front', D = o.damage, b = CARS.mesh(), glass = new Flat(), marks = new Flat(), sign = new Flat(), S0 = fr ? 0 : 40, sc = D.scrape;
    // where the kerb side has been pushed in: [z, y, half length, half height, depth]
    const dents = [[7.9, 1.0, 1.1, .4, .07], [5.6, .85, .9, .35, .1], [4.2, 1.15, .7, .5, .05], [2.7, 1.0, .8, .4, .08], [-2.0, .95, .9, .4, .09], [-4.2, 1.1, .7, .4, .06], [-6.2, .9, 1.0, .45, .13]];
    const dent = p => { if (!sc) return p; let [x, y, z] = p; if (x < -1.1) { let d = 0; for (const [a, c, rz, ry, k] of dents) d += k * Math.exp(-(((z - a) / rz) ** 2) - ((y - c) / ry) ** 2); d *= 1 + .5 * sin(z * 9 + y * 5) * sin(y * 11 - z * 4); x += d * sc; } if (fr && z > 10 && x < -.55 && y < 1.5) { const k = clamp((z - 10) / .8) * clamp((-.55 - x) / .5) * clamp((1.5 - y) / .5) * sc, w = .75 + .25 * sin(y * 17 + x * 9); z -= .2 * k * w; x += .1 * k * w; } return [x, y, z]; };
    const F = (R, s, to, at) => b.face(R, s, to, at), quad = (a, c, d, e, s, to) => F([[a, c], [e, d]], s, to);

    // openings on a side, and the skirt panels that are gone
    const holes = s => {
      const w = P[s], H = [...w.win.map(q => [q[0], q[1], SILL, HEAD]), ...w.door.map(q => [q[0], q[1], Y0 + .04, 2.52]), ...P.axles.map(z => [z + .64, z - .64, Y0, 1.16])], gone = [];
      const spots = fr ? (s < 0 ? [[7.3, 5.2], [3.5, 2.6]] : [[7.3, 5.6], [5.4, 3.4]]) : (s < 0 ? [[-.75, -2.3], [-5.4, -7.0]] : [[-1, -3], [-5.4, -7.0]]);
      spots.forEach((q, i) => { if (hash(S0 + i * 3 + (s > 0 ? 17 : 0) + o.seed * 50) * .9 + (s > 0 ? .25 : 0) < D.panels) gone.push([q[0], q[1], Y0, .94]); }); return { H, gone };
    };
    const cuts = (a, c, list, step) => { const v = [a, c, ...list].filter(q => q >= min(a, c) - 1e-6 && q <= max(a, c) + 1e-6).sort((x, y) => x - y), u = []; v.forEach((q, i) => { if (i && q - u[u.length - 1] < 1e-4) return; if (i) { const p = u[u.length - 1], n = Math.ceil((q - p) / step); for (let j = 1; j < n; j++) u.push(lerp(p, q, j / n)); } u.push(q); }); return u; };
    const zEnd = fr ? NOSE - .32 : P.z1, inside = (H, z, y) => H.some(h => z < h[0] && z > h[1] && y > h[2] && y < h[3]);

    b.part('wheel', () => {      // (a crash in the vehicle library's shader bends every part but the wheels: this bus is bent here instead)
    b.at(dent, () => {
      for (const s of SIDES) {
        const { H, gone } = holes(s), all = [...H, ...gone], zs = cuts(P.z0, zEnd, all.flatMap(h => [h[0], h[1]]), .3), ys = cuts(Y0, 2.6, [...all.flatMap(h => [h[2], h[3]]), BAND], .3);
        F(ys.map(y => zs.map(z => [s * HW, y, z])), (i, j) => inside(all, (zs[j] + zs[j + 1]) / 2, (ys[i] + ys[i + 1]) / 2) ? null : (ys[i] + ys[i + 1]) / 2 < BAND ? 'paint2' : 'paint', [s, 0, 0]);
        const strip = (z0, z1, y0, y1, sf, off) => { const n = max(1, Math.ceil(abs(z1 - z0) / .3)), A = [], B = []; for (let i = 0; i <= n; i++) { A.push([s * (HW + off), y0, lerp(z0, z1, i / n)]); B.push([s * (HW + off), y1, lerp(z0, z1, i / n)]); } F([A, B], sf, [s, 0, 0]); };
        for (const y of [2.615, 2.685]) { const x = y < 2.62 ? 0 : -.012; strip(P.z0 + .02, zEnd, y - .013, y + .013, 'paint2', .006 + x); } strip(P.z0 + .02, zEnd, 2.545, 2.565, 'steel', .02);
        // windows: a rubber frame with round corners, its depth, a bar two thirds up
        for (const [z0, z1] of P[s].win) { const drv = z0 > 10, A = ring(z1 - .05, z0 + .05, SILL - .05, HEAD + .05, .17), B = ring(z1 + .035, z0 - .035, SILL + .035, HEAD - .035, .12), at = (r, x) => r.map(([z, y]) => [s * x, y, z]), m = [0, (SILL + HEAD) / 2, (z0 + z1) / 2]; F([at(A, HW + .016), at(B, HW + .016)], 'gloss', [s, 0, 0]); F([at(A, HW + .016), at(A, HW - .01)], 'trim', [s * 9, m[1], m[2]], true); F([at(B, HW + .016), at(B, IN - .02)], 'trim', [0, m[1], m[2]], true); if (!drv) b.box(s * (HW - .01), 2.17, m[2], .035, .045, z0 - z1 - .07, 'trim'); }
        // over the wheels: the panel round each arch, a black lip, the dark inside
        for (const z of P.axles) { const cy = WR, r = .62, n = 16, a0 = -.21, pt = (a, k) => [z + cos(a) * k, cy + sin(a) * k], arc = k => { const l = []; for (let i = 0; i <= n; i++) l.push(pt(a0 + (PI - 2 * a0) * i / n, k)); return l; }, box = arc(1).map(([u, v]) => { const du = u - z, dv = v - cy, k = min(.64 / max(1e-6, abs(du)), dv > 0 ? .67 / dv : dv < 0 ? .13 / -dv : 9); return [z + du * k, cy + dv * k]; }), at = (l, x) => l.map(([u, v]) => [s * x, v, u]);
          F([at(box, HW), at(arc(r), HW)], 'paint2', [s, 0, 0]); F([at(arc(r + .075), HW + .03), at(arc(r - .015), HW + .036)], 'trim', [s, 0, 0]); F([at(arc(r + .075), HW + .03), at(arc(r + .08), HW - .01)], 'trim', [s * 3, 9, z], true); F([at(arc(r - .015), HW + .036), at(arc(r - .015), .74)], 'void', [0, cy, z], true); quad([s * .74, Y0, z - r], [s * .74, Y0, z + r], [s * .74, 1.12, z + r], [s * .74, 1.12, z - r], 'void', [s, 0, 0]); }
        // the frame behind a panel that is gone
        for (const [z0, z1] of gone) { quad([s * 1.12, Y0, z1], [s * 1.12, Y0, z0], [s * 1.12, .94, z0], [s * 1.12, .94, z1], 'void', [s, 0, 0]); for (const y of [Y0 + .03, .66, .92]) b.box(s * 1.19, y, (z0 + z1) / 2, .08, .045, z0 - z1, 'steel'); const n = Math.round((z0 - z1) / .42); for (let i = 0; i <= n; i++) b.box(s * 1.2, .65, lerp(z0 - .02, z1 + .02, i / n), .07, .58, .035, i % 3 ? 'steel' : 'hose'); b.rod([s * 1.21, .5, z0], [s * 1.21, .48, z1], .02, 5, 'trim'); b.rod([s * 1.21, .78, z0], [s * 1.18, .74, z1], .014, 5, 'yellow'); }
        for (const z of (fr ? [6.1, .3] : [-3.75, -6.9])) { b.box(s * (HW + .012), 2.74 - .02, z, .03, .05, .12, 'amber', .01, 1); if (s > 0 || !gone.length) b.box(s * (HW + .006), .66, z, .02, .07, .07, 'amber'); }
      }
      // the roof, from edge to edge
      const prof = [[HW, 2.6], [HW - .012, 2.7], [HW - .07, 2.82], [HW - .2, 2.93], [.8, 3.02], [.4, 3.065], [0, 3.08]], full = [...prof.map(q => [-q[0], q[1]]), ...prof.slice(0, -1).reverse()], zs = cuts(P.z0, zEnd, [], .7); F(zs.map(z => full.map(([x, y]) => [x, y, z])), 'paint', [0, 1, 0]);
      for (const z of zs.slice(1, -1)) if (abs(z % 1.4) < .7) b.box(0, 3.076, z, 1.7, .014, .03, 'steel');
      if (fr) nose(); else tail();
    });
    // on the roof: the air conditioner under its louvred cover, a hatch
    { const [a, c] = fr ? [2.2, 6.1] : [-2.4, -6.2], m = (a + c) / 2, L = abs(c - a); b.box(0, 3.14, m, 1.9, .2, L, 'paint', .08, 2); for (const s of SIDES) for (let i = 0; i < 4; i++) b.box(s * .952, 3.105 + i * .026, m, .012, .009, L - .4, 'trim'); for (let i = 0; i < 3; i++) b.cyl([0, 3.235, lerp(a, c, (i + 1) / 4)], 'y', .3, .012, 16, 'trim', 'steel'); b.box(0, 3.1, fr ? 8.4 : -1.5, .8, .07, .7, 'white', .03, 1); }
    under(); doors(); lining(); joint();
    });
    seats();

    function panes(P3, state, U, seed) {      // P3: the pane's outline, first point again at the end; U(p) where on the picture
      const V = P3.slice(0, -1), n = V.length, c = V.reduce((a, q) => [a[0] + q[0] / n, a[1] + q[1] / n, a[2] + q[2] / n], [0, 0, 0]);
      if (state === 'whole' || state === 'cracked') { const k = state === 'cracked' ? .5 : 0; glass.fan([c, ...P3], [c, ...P3].map(p => { const [u, v] = U(p); return [k + .004 + clamp(u) * .492, .004 + clamp(v) * .992]; })); return; }
      for (let i = 0; i < n; i++) { const a = V[i], q = V[(i + 1) % n], l = hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]), m = max(1, Math.round(l / .13)); for (let j = 0; j < m; j++) { const r = hash(seed * 7 + i * 13 + j * 3.1); if (r < .25) continue; const A = a.map((v, k) => lerp(v, q[k], j / m)), B = a.map((v, k) => lerp(v, q[k], (j + .9) / m)), t = .06 + .3 * hash(seed + i * 5 + j * 1.7) ** 2, w = hash(j + i * 2.3), X = A.map((v, k) => lerp(lerp(v, B[k], w), c[k], t)); glass.tri(A, B, X, [.52, .1], [.6, .1], [.56, .2]); } }
    }
    function state(name, i) { const p = D.panes && D.panes[name]; if (p) { if (['whole', 'cracked', 'gone'].includes(p)) return p; console.error(`MUNI: pane ${name}: '${p}' is not whole, cracked or gone`); } const r = hash(i * 5.7 + S0 + o.seed * 31); return r < D.windows * .55 ? 'gone' : r < D.windows * 1.25 ? 'cracked' : 'whole'; }
    for (const s of SIDES) P[s].win.forEach(([z0, z1], i) => { const r = ring(z1 + .03, z0 - .03, SILL + .03, HEAD - .03, .12).map(([z, y]) => dent([s * (HW - .012), y, z])); panes(r, state((fr ? '' : 'R') + (s < 0 ? 'R' : 'L') + (i + 1), i + (s > 0 ? 20 : 0)), p => [(p[2] - z1) / (z0 - z1), (p[1] - SILL) / (HEAD - SILL)], i + s * 9 + S0); });

    // ---------------------------------------------------------------- the front
    // plan and rake of the front: how far forward it is at x, y
    function zf(x, y) { const u = clamp((abs(x) - .8) / .48); return NOSE - .32 * u ** 2.2 - .03 * abs(x) - (y > 1.25 ? (y - 1.25) * .11 : 0) - (y > 2.75 ? (y - 2.75) * .5 : 0); }
    function nose() {
      const W = [[.05, 1.14, 1.36, 2.4], [-1.14, -.05, 1.36, 2.4]], xs = cuts(-HW, HW, [-1.14, -.05, .05, 1.14, -1, 1], .16), ys = cuts(.6, 3.03, [1.36, 2.4, 2.48, 2.86], .22), at = (x, y, d = 0) => [x * (y > 2.75 ? 1 - (y - 2.75) * .25 : 1), y, zf(x, y) + d];
      F(ys.map(y => xs.map(x => at(x, y))), (i, j) => { const x = (xs[j] + xs[j + 1]) / 2, y = (ys[i] + ys[i + 1]) / 2; return W.some(w => x > w[0] && x < w[1] && y > w[2] && y < w[3]) ? null : 'paint'; }, [0, 0, 1]);
      F([xs.map(x => at(x, 3.03)), xs.map(x => [x * .9, 3.075 - .02 * abs(x), NOSE - .5])], 'paint', [0, 1, 0]);      // (over the brow to the roof)
      for (const s of SIDES) { F(cuts(Y0, 2.6, [BAND, 1.36], .3).map(y => [[s * HW, y, zEnd], [s * HW, y, zf(HW, y)]]), 'paint', [s, 0, 0]); }
      // the screens in their rubber, the wipers, the black field round the sign
      W.forEach(([x0, x1, y0, y1], i) => { const A = ring(x0 - .035, x1 + .035, y0 - .035, y1 + .035, .16), B = ring(x0 + .03, x1 - .03, y0 + .03, y1 - .03, .12), P3 = (r, d) => r.map(([x, y]) => at(x, y, d)); F([P3(A, .012), P3(B, .012)], 'gloss', [0, 0, 1]); F([P3(B, .012), P3(B, -.06)], 'trim', [(x0 + x1) / 2, 1.9, NOSE - .1], true); panes(P3(B, -.01).map(dent), state(i ? 'F2' : 'F1', 60 + i), p => [(p[0] - x0) / (x1 - x0), (p[1] - y0) / (y1 - y0)], 70 + i);
        const u = x0 + .16, v = at(u, y0 - .06, .05), e = at(u + .5, y0 + .62, .05); b.rod(v, e, .012, 5, 'trim'); b.rod(at(u + .32, y0 + .22, .035), at(u + .72, y0 + .98, .035), .011, 4, 'void'); b.box(...v, .07, .06, .07, 'trim'); });
      { const A = ring(-1.0, 1.0, 2.49, 2.87, .12), n = 14; F([A.map(([x, y]) => at(x, y, .004)), A.map(([x, y]) => at(x * .975, y > 2.68 ? y - .024 : y + .024, .05))], 'trim', [0, 0, 1]); for (let i = 0; i < n; i++) { const x0 = lerp(-.98, .98, i / n), x1 = lerp(-.98, .98, (i + 1) / n), v = [at(x0, 2.51, .035), at(x1, 2.51, .035), at(x1, 2.85, .035), at(x0, 2.85, .035)]; sign.quad(...v, i / n, 0, (i + 1) / n, 1); } }
      for (let i = -2; i <= 2; i++) b.box(i * .3, 2.945, zf(i * .3, 2.94) + .01, .1, .045, .05, 'amber', .01, 1); for (const s of SIDES) b.box(s * 1.12, 2.93, zf(1.12, 2.93) + .01, .1, .05, .05, 'amber', .01, 1);
      // lamps, bumper, hatches
      for (const s of SIDES) { const smashed = s < 0 && sc > .55; for (const [x, k] of [[.83, 0], [1.02, 1]]) { const c = at(s * x, .86, .012); b.box(c[0], c[1], c[2], .185, .155, .05, 'chrome', .015, 1); b.box(c[0], c[1], c[2] + .02, .15, .12, .03, smashed && k ? 'void' : 'core', .02, 1); } const c = at(s * .93, 1.02, .01); b.box(...c, .22, .055, .03, 'amber', .01, 1); }
      for (const [x0, x1, y0, y1] of [[-.32, .42, .72, 1.2], [.5, .78, 1.0, 1.26]]) { const A = ring(x0, x1, y0, y1, .03, 2), B = ring(x0 + .008, x1 - .008, y0 + .008, y1 - .008, .026, 2); F([A.map(([x, y]) => at(x, y, .003)), B.map(([x, y]) => at(x, y, .003))], 'void', [0, 0, 1]); }
      { const xx = cuts(-HW - .02, HW + .02, [], .2), R = [[.33, -.06], [.33, .07], [.4, .1], [.58, .1], [.64, .07], [.64, -.06]].map(([y, d]) => xx.map(x => [x, y, zf(clamp(x, -HW, HW), .6) + d])); F(R, 'trim', [0, .2, 1]); for (const s of SIDES) F([[.33, 0], [.64, 0]].map(([y]) => [[s * (HW + .02), y, zf(HW, .6) + .08], [s * (HW + .02), y, zEnd - .25]]), 'trim', [s, 0, 0]); b.box(0, .5, NOSE + .1, 1.9, .03, .012, 'void'); }
      for (let i = 0; i < 8; i++) { const x0 = lerp(-1.04, -.5, i / 8), x1 = lerp(-1.04, -.5, (i + 1) / 8); marks.quad(...[[x0, 1.1], [x1, 1.1], [x1, 1.29], [x0, 1.29]].map(([x, y]) => dent(at(x, y, .012))), lerp(.02, .312, i / 8), .11, lerp(.02, .312, (i + 1) / 8), .325); }
      for (const s of SIDES) { const x = s * (HW + .24), z = NOSE - .02; b.box(x, 2.16, z, .24, .5, .13, 'trim', .05, 2); b.box(x, 2.16, z - .07, .19, .43, .01, 'chrome'); b.rod([s * (HW - .1), 2.56, z - .22], [x, 2.42, z], .02, 6, 'trim'); b.rod([s * (HW - .06), 1.9, z - .25], [x, 1.98, z], .016, 6, 'trim'); }
    }
    // ---------------------------------------------------------------- the back
    function tail() {
      const z = P.z0, xs = cuts(-HW, HW, [-.9, .9], .3), ys = cuts(.6, 3.02, [BAND, 1.62, 2.4], .3), at = (x, y) => [x * (y > 2.75 ? 1 - (y - 2.75) * .25 : 1), y, z + (y > 2.7 ? (y - 2.7) * .4 : 0)], win = (x, y) => abs(x) < .9 && y > 1.62 && y < 2.4;
      F(ys.map(y => xs.map(x => at(x, y))), (i, j) => win((xs[j] + xs[j + 1]) / 2, (ys[i] + ys[i + 1]) / 2) ? null : (ys[i] + ys[i + 1]) / 2 < BAND ? 'paint2' : 'paint', [0, 0, -1]); F([xs.map(x => at(x, 3.02)), xs.map(x => [x, 3.075 - .03 * abs(x), z + .3])], 'paint', [0, 1, 0]);
      const A = ring(-.95, .95, 1.57, 2.45, .16), B = ring(-.87, .87, 1.65, 2.37, .12); F([A, B].map(r => r.map(([x, y]) => [x, y, z - .014])), 'gloss', [0, 0, -1]); F([-.014, .08].map(d => B.map(([x, y]) => [x, y, z + d])), 'trim', [0, 2, z + .04], true); panes(B.map(([x, y]) => [x, y, z + .01]), state('B1', 80), p => [(p[0] + .9) / 1.8, (p[1] - 1.6) / .8], 90);
      b.box(0, 1.0, z - .01, 1.7, .62, .03, 'trim', .02, 1); for (let i = 0; i < 9; i++) b.box(0, .74 + i * .064, z - .032, 1.62, .022, .03, 'gloss'); b.box(0, .48, z - .05, 2.54, .28, .16, 'trim', .04, 2);
      for (const s of SIDES) { for (const [y, h, sf] of [[1.5, .2, 'tail'], [1.27, .16, 'amber'], [1.08, .14, 'back']]) { b.box(s * 1.09, y, z - .012, .2, h + .03, .03, 'trim', .01, 1); b.box(s * 1.09, y, z - .024, .16, h, .03, sf, .02, 1); } b.box(s * 1.0, 2.86, z + .05, .12, .06, .05, 'tail'); }
      b.rod([1.02, 2.9, z + .25], [1.02, 3.18, z + .22], .05, 8, 'trim');
    }
    // ---------------------------------------------------------------- underneath
    function under() {
      const m = (P.z0 + P.z1) / 2, L = P.z1 - P.z0; quad([-1.24, Y0 + .02, P.z0], [1.24, Y0 + .02, P.z0], [1.24, Y0 + .02, zEnd], [-1.24, Y0 + .02, zEnd], 'floor', [0, -1, 0]);
      for (const s of SIDES) b.box(s * .45, .46, m, .1, .2, L - .2, 'floor'); for (const z of P.axles) { b.rod([-1, WR, z], [1, WR, z], .07, 8, 'floor'); b.cyl([-.2, WR, z], 'x', .19, .4, 12, 'floor'); for (const s of SIDES) b.cyl([s * .55, .62, z + .3], 'y', .11, .3, 10, 'floor'); }
      b.box(-.5, .4, m + 1.6, .5, .3, 1.2, 'floor'); b.cyl([.3, .42, m - 1.6], 'z', .16, 1.3, 10, 'floor');
    }
    // ---------------------------------------------------------------- doors: two leaves each, folding inward
    function doors() {
      for (const s of SIDES) for (const [z0, z1, id] of P[s].door) {
        const w = (z0 - z1) / 2, open = clamp(o.doors[id] || 0), X = s * HW, y0 = Y0 + .06, y1 = 2.5;
        for (const [z, d] of [[z0 + .02, .05], [z1 - .02, .05]]) b.box(X - s * .02, (y0 + y1) / 2, z, .075, y1 - y0 + .06, d, 'trim'); b.box(X - s * .02, y1 + .02, (z0 + z1) / 2, .08, .05, z0 - z1 + .1, 'trim'); b.box(X - s * .03, y0 - .03, (z0 + z1) / 2, .1, .03, z0 - z1, 'steel');
        for (const [hinge, e] of [[z0, -1], [z1, 1]]) {      // each hung at its own jamb; e: the way it runs from there
          const a = open * 1.35, turn = p => { const u = p[2] * e, v = p[0]; return dent([X - s * (sin(a) * u + cos(a) * (v)) - s * .012, p[1], hinge + e * (cos(a) * u - sin(a) * v)]); };      // p: [depth inward, y, along]
          b.at(turn, () => { const u = q => e * q, m = w / 2, bar = (y, h, sf) => b.box(.02, y, u(m), .04, h, w - .02, sf, 0, 0), post = (q, y0, y1, sf) => b.box(.02, (y0 + y1) / 2, u(q), .04, y1 - y0, .075, sf); for (const q of [.045, w - .045]) { post(q, y0, BAND, 'paint2'); post(q, BAND, y1, 'paint'); } bar(y0 + .06, .12, 'paint2'); bar(1.22, .14, 'paint2'); bar(1.31, .05, 'paint'); bar(y1 - .04, .08, 'paint'); for (const q of [w - .012]) b.box(.018, (y0 + y1) / 2, u(q), .05, y1 - y0, .022, 'trim'); b.rod([.09, .9, u(.1)], [.09, 2.0, u(.1)], .014, 6, 'yellow'); });
          const st = state((fr ? '' : 'R') + 'D' + id, 100 + z0 * 3 + e); for (const [a0, a1] of [[1.335, y1 - .08], [y0 + .12, 1.15]]) { const r = ring(.08, w - .08, a0, a1, .05, 2).map(([q, y]) => turn([.02, y, e * q])); panes(r, st, p => [(p[2] - z1) / (z0 - z1), (p[1] - .4) / 2.1], z0 + e); }
        }
      }
    }
    // ---------------------------------------------------------------- the inside: walls, floor, ceiling
    function lining() {
      const zi0 = P.z0 + (fr ? .02 : .1), zi1 = fr ? NOSE - .5 : P.z1 - .02, X = IN;
      for (const s of SIDES) {
        const { H } = holes(s), W = H.filter(h => h[2] !== Y0).map(h => h[2] < 1 ? [h[0], h[1], 0, 2.52] : h), zs = cuts(zi0, zi1, W.flatMap(h => [h[0], h[1]]), 1.4), ys = cuts(FL, 2.52, [SILL, HEAD], 1); F(ys.map(y => zs.map(z => [s * X, y, z])), (i, j) => inside(W, (zs[j] + zs[j + 1]) / 2, (ys[i] + ys[i + 1]) / 2) ? null : (ys[i] + ys[i + 1]) / 2 < SILL - .1 ? 'steel' : 'white', [-s, 0, 0]);
        // the cove with its row of cards, the strip of light
        quad([s * X, 2.52, zi0], [s * X, 2.52, zi1], [s * .88, CE, zi1], [s * .88, CE, zi0], 'white', [-s, -1, 0]); const n = Math.round((zi1 - zi0) / .75); for (let i = 0; i < n; i++) { const a = lerp(zi0, zi1, i / n) + .04, c = lerp(zi0, zi1, (i + 1) / n) - .04; quad([s * (X - .035), 2.532, a], [s * (X - .035), 2.532, c], [s * .91, CE - .03, c], [s * .91, CE - .03, a], ['blue', 'sign', 'orange', 'white', 'steel', 'sign'][(i * 5 + (s > 0 ? 2 : 0)) % 6], [-s, -1, 0]); }
        b.box(s * .7, CE - .015, (zi0 + zi1) / 2, .16, .035, zi1 - zi0 - .5, 'core'); b.rod([s * (X - .03), 2.4, zi0 + .1], [s * (X - .03), 2.4, zi1 - .4], .005, 4, 'yellow'); b.box(s * (X - .012), SILL - .03, (zi0 + zi1) / 2, .03, .03, (s < 0 ? 0 : 1) * (zi1 - zi0) + .001, 'steel');
        for (const z of P.axles) { const x = s * .72, y = 1.15, a = z - .7, c = z + .7; quad([x, FL, a], [x, FL, c], [x, y, c], [x, y, a], 'white', [-s, 0, 0]); quad([x, y, a], [x, y, c], [s * X, y, c], [s * X, y, a], 'white', [0, 1, 0]); for (const [u, d] of [[a, -1], [c, 1]]) quad([x, FL, u], [s * X, FL, u], [s * X, y, u], [x, y, u], 'white', [0, 0, d]); }
      }
      quad([-.88, CE, zi0], [.88, CE, zi0], [.88, CE, zi1], [-.88, CE, zi1], 'white', [0, -1, 0]);
      // the floor, with a well of two steps at each door
      const D3 = P[-1].door, zs = cuts(zi0, zi1, D3.flatMap(q => [q[0], q[1]]), 2), xs = [-X, -.62, X]; F(zs.map(z => xs.map(x => [x, FL, z])), (i, j) => !j && D3.some(q => (zs[i] + zs[i + 1]) / 2 < q[0] && (zs[i] + zs[i + 1]) / 2 > q[1]) ? null : 'trim', [0, 1, 0]);
      for (const [z0, z1] of D3) { const m = (z0 + z1) / 2, L = z0 - z1; for (const [x0, x1, y] of [[-1.26, -.92, .44], [-.92, -.62, .62]]) { quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], 'trim', [0, 1, 0]); quad([x1, y, z1], [x1, y, z0], [x1, y + .18, z0], [x1, y + .18, z1], 'steel', [-1, 0, 0]); b.box(x1 - .01 + .03, y + .184, m, .06, .012, L, 'yellow'); } for (const [z, d] of [[z0, -1], [z1, 1]]) quad([-1.26, .42, z], [-.62, .42, z], [-.62, FL, z], [-1.26, FL, z], 'steel', [0, 0, d]); }
      if (fr) cab(); else { quad([-X, FL, zi0], [X, FL, zi0], [X, 1.6, zi0], [-X, 1.6, zi0], 'white', [0, 0, 1]); quad([-X, 2.42, zi0], [X, 2.42, zi0], [X, CE, zi0], [-X, CE, zi0], 'white', [0, 0, 1]); for (const s of SIDES) quad([s * X, 1.6, zi0], [s * .88, 1.6, zi0], [s * .88, 2.42, zi0], [s * X, 2.42, zi0], 'white', [0, 0, 1]); }
    }
    // the driver's place
    function cab() {
      quad([-IN, FL, NOSE - .45], [IN, FL, NOSE - .45], [IN, 1.3, NOSE - .4], [-IN, 1.3, NOSE - .4], 'trim', [0, 0, -1]); quad([-IN, 2.42, NOSE - .3], [IN, 2.42, NOSE - .3], [IN, CE, NOSE - .62], [-IN, CE, NOSE - .62], 'trim', [0, -.3, -1]); quad([-IN, CE, NOSE - .62], [IN, CE, NOSE - .62], [IN, CE, NOSE - .3], [-IN, CE, NOSE - .3], 'white', [0, -1, 0]);
      b.box(0, 1.2, NOSE - .36, 2.3, .14, .5, 'trim', .05, 2); b.at(p => [p[0], p[1] + (p[2] - (NOSE - .7)) * .35, p[2]], () => { b.box(.62, 1.24, NOSE - .66, 1.0, .16, .34, 'trim', .05, 2); for (const x of [.42, .62, .82]) b.cyl([x, 1.32, NOSE - .7], 'y', .06, .012, 14, 'void', 'white'); b.box(.98, 1.33, NOSE - .7, .14, .015, .16, 'led'); });
      { const c = [.62, 1.36, 9.86], a = .8, Q = (t, r) => [c[0] + cos(t) * r, c[1] + sin(t) * r * cos(a), c[2] + sin(t) * r * sin(a)]; for (let i = 0; i < 24; i++) b.rod(Q(i / 24 * PI * 2, .25), Q((i + 1) / 24 * PI * 2, .25), .016, 6, 'void'); for (const t of [.4, 2.75, 4.71]) b.rod(c, Q(t, .24), .013, 5, 'void'); b.rod(c, [.62, 1.0, 10.3], .035, 8, 'trim'); b.cyl([c[0], c[1] - .01, c[2]], 'y', .06, .03, 12, 'trim'); }
      b.box(.62, FL + .22, 9.24, .32, .34, .32, 'trim', .03, 1); b.box(.62, FL + .45, 9.28, .5, .12, .5, 'trim', .05, 2); b.box(.62, FL + .86, 9.0, .5, .78, .12, 'trim', .05, 2); b.box(.62, FL + 1.36, 8.98, .28, .2, .09, 'trim', .04, 2);
      b.box(.84, 1.5, 8.72, .7, 1.4, .035, 'steel', .015, 1); b.box(.84, 2.0, 8.7, .56, .34, .02, 'trim'); b.rod([.46, FL, 8.72], [.46, CE, 8.72], .02, 8, 'yellow'); b.box(-.1, FL + .5, 10.02, .28, 1.0, .3, 'steel', .03, 1); b.box(-.1, FL + 1.03, 10.02, .24, .08, .26, 'trim', .02, 1); b.rod([.3, FL, 9.7], [.3, 1.75, 9.7], .017, 8, 'yellow'); b.rod([.3, 1.75, 9.7], [.3, 1.75, 10.2], .017, 8, 'yellow'); b.box(.1, 2.5, NOSE - .75, .34, .13, .05, 'chrome', .02, 1);
    }
    // seats as on the library's bus: a moulded shell with a pad, a grab rail along the top
    function seats() { b.part('wheel', () => {
      const seat = (x, z, y = FL, ry = 0) => { const S = sin(ry), C = cos(ry); b.at(p => [x + p[0] * C + p[2] * S, y + p[1], z - p[0] * S + p[2] * C], () => { b.box(0, .43, .02, .42, .055, .42, 'blue', .025, 2); b.box(0, .462, .03, .35, .02, .33, 'trim', .008, 1); b.at(p => [p[0], p[1], p[2] - (p[1] - .45) * .2], () => { b.box(0, .73, -.19, .42, .6, .05, 'blue', .024, 2); b.box(0, .74, -.158, .34, .46, .02, 'trim', .008, 1); }); }); };
      const pair = (s, z) => { for (const x of [.6, 1.0]) seat(s * x, z); b.rod([s * .4, FL + 1.07, z - .31], [s * 1.16, FL + 1.07, z - .31], .015, 6, 'yellow'); b.box(s * .8, FL + .2, z - .02, .07, .42, .1, 'steel'); };
      const pole = (x, z) => { b.rod([x, FL, z], [x, CE, z], .019, 8, 'yellow'); b.cyl([x, FL, z], 'y', .035, .05, 8, 'trim'); };
      if (fr) { for (const z of [6.9, 6.1, 5.3, 4.5, 3.7, 2.9]) pair(1, z); for (const z of [6.9, 6.1, 5.55]) if (z > 5.6) pair(-1, z); pair(-1, 2.95); for (const s of SIDES) { for (const z of [8.45, 7.95]) if (s < 0) seat(s * .92, z, FL + .27, -s * PI / 2); for (const z of [2.0, 1.5]) seat(s * .92, z, FL + .27, -s * PI / 2); } for (const [s, z] of [[-1, 9.05], [-1, 7.45], [1, 7.45], [1, 5.7], [-1, 5.15], [-1, 3.6], [1, 4.1], [1, 2.4], [-1, 2.4], [1, .7], [-1, .7]]) pole(s * .4, z); for (const s of SIDES) { b.rod([s * .4, 2.36, .5], [s * .4, 2.36, 8.6], .017, 6, 'yellow'); for (let i = 0; i < 10; i++) { const z = 1 + i * .75; b.rod([s * .4, 2.36, z], [s * .4 + .035, 2.17, z + .05], .009, 4, 'trim'); b.box(s * .4 + .035, 2.14, z + .05, .1, .06, .02, 'trim', .008, 1); } } }
      else { for (const z of [-1.45, -2.25, -3.05]) pair(1, z); pair(-1, -1.45); for (const s of SIDES) { for (const z of [-4.35, -4.85]) seat(s * .92, z, FL + .27, -s * PI / 2); pair(s, -5.85); } for (let i = -2; i <= 2; i++) seat(i * .46, -6.85, FL + .1); b.box(0, FL + .05, -6.85, 2.3, .1, .6, 'trim'); for (const [s, z] of [[1, -.95], [-1, -.95], [-1, -2.35], [-1, -3.7], [1, -3.6], [1, -5.4], [-1, -5.4]]) pole(s * .4, z); for (const s of SIDES) { b.rod([s * .4, 2.36, -.8], [s * .4, 2.36, -6.4], .017, 6, 'yellow'); for (let i = 0; i < 7; i++) { const z = -1.2 - i * .75; b.rod([s * .4, 2.36, z], [s * .4 + .035, 2.17, z + .05], .009, 4, 'trim'); b.box(s * .4 + .035, 2.14, z + .05, .1, .06, .02, 'trim', .008, 1); } } }
    }); }
    // ---------------------------------------------------------------- the end that meets the joint: a frame with a way through
    function joint() {
      const z = fr ? 0 : P.z1, e = fr ? -1 : 1, A = LOOP.map(([x, y]) => [x * 1.035, y > 1.7 ? y + .04 : y - .03, z]), B = LOOP.map(([x, y]) => [clamp(x, -.92, .92), clamp(y, FL, 2.5), z]); F([A, B], 'trim', [0, 0, e]); F([B.map(p => [p[0], p[1], z - e * .02]), LOOP.map(([x, y]) => [clamp(x * 1.04, -IN, IN), clamp(y, FL, CE), z - e * .02])], 'white', [0, 0, -e]);
      for (const s of SIDES) b.box(s * .94, 1.65, z + e * .03, .07, 1.7, .06, 'steel', .02, 1); b.box(0, 2.53, z + e * .03, 1.95, .07, .06, 'steel', .02, 1);
      b.box(0, .52, z + e * .12, 1.5, .24, .26, 'floor', .03, 1); b.cyl([0, FL - .06, z + e * .3], 'y', .86, .055, 28, 'steel', 'trim');      // (half of the turntable under the joint's floor)
    }

    // ---------------------------------------------------------------- the scuffed side
    if (sc > .02) for (const [z0, z1, y0, y1, v] of fr ? [[10.6, 5.0, .5, 1.45, 0], [5.6, 0, .55, 1.35, 1], [8.9, 3.9, .85, 1.75, 2]] : [[-.65, -7.25, .5, 1.4, 1], [-2, -7.25, .8, 1.7, 0]]) {
      const n = 26, { H, gone } = holes(-1); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = lerp(z0, z1, i / n), c = lerp(z0, z1, (i + 1) / n), d = lerp(y0, y1, j / 4), e = lerp(y0, y1, (j + 1) / 4), m = (a + c) / 2, h = (d + e) / 2; if ([...H, ...gone].some(q => m < q[0] + .04 && m > q[1] - .04 && h > q[2] - .08 && h < q[3] + .08)) continue; const u = q => v === 2 ? 1 - q : q, V = t => 1 - (v === 1 ? .6 - t * .58 : .02 + t * .58); const X = -(HW + .005), p = (y, z) => dent([X, y, z]); marks.fan([p(d, a), p(d, c), p(e, c), p(e, a)], [[u(i / n), V(1 - j / 4)], [u((i + 1) / n), V(1 - j / 4)], [u((i + 1) / n), V(1 - (j + 1) / 4)], [u(i / n), V(1 - (j + 1) / 4)]]); } }
    const g = new T.Group(); g.name = fr ? 'Bus, front section' : 'Bus, rear section'; const geo = b.done(38); g.add(piece(geo, { col: o.col, band: o.band, lit: o.lit, wear: .1 + .28 * sc, dirt: .5, seed: o.seed }, g.name + ' body'));
    const mm = new T.MeshStandardMaterial({ map: markTex(o.number), transparent: true, depthWrite: false, side: T.DoubleSide, roughness: .55, metalness: .3, opacity: fr ? 1 : clamp(sc * 1.4), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    if (marks.p.length) g.add(marks.mesh(mm, 'Bus marks', 1)); if (sign.p.length) g.add(sign.mesh(new T.MeshBasicMaterial({ map: signTex(o.route, o.to), color: new T.Color(1, 1, 1).multiplyScalar(.35 + 1.15 * o.lit) }), 'Bus sign')); if (glass.p.length) g.add(glass.mesh(paneMat(), 'Bus glass', 3));
    return g;
  }

  // The joint's cross-section, from the middle of its floor to the kerb side, up, over and round: [x, y, 0..1 of the way]
  const LOOP = (() => { const r = ring(-1.2, 1.2, .56, 2.96, .2, 5).slice(0, -1).reverse(), dense = [], k = r.length; for (let i = 0; i < k; i++) { const a = r[i], c = r[(i + 1) % k], n = max(1, Math.round(hypot(c[0] - a[0], c[1] - a[1]) / .14)); for (let j = 0; j < n; j++) dense.push([lerp(a[0], c[0], j / n), lerp(a[1], c[1], j / n)]); } let s = 0; dense.forEach((p, i) => { if (p[1] < .57 && abs(p[0]) < abs(dense[s][1] < .57 ? dense[s][0] : 9)) s = i; }); const o = [...dense.slice(s), ...dense.slice(0, s)]; if (o[6][0] > 0) o.reverse(); o.push(o[0]); let L = 0; const at = o.map((p, i) => i ? L += hypot(p[0] - o[i - 1][0], p[1] - o[i - 1][1]) : 0); return o.map((p, i) => [p[0], p[1], at[i] / L]); })();
  const jointMat = () => keep('joint', () => new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .74, metalness: .12 }));
  const hotMat = () => keep('hot', () => new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));

  // The bellows, pleated from one section to the other as they stand now; where it is cut, what is left on either side, torn and curled.
  function bellows(o, A, B) {
    const D = o.damage, cut = D.cut, n = LOOP.length, rows = 26, v = new T.Vector3(), P = [], C = [], I = [], hp = [], hc = [], col = new T.Color(), N = q => { const a = floor(q), f = q - a, s = f * f * (3 - 2 * f); return lerp(hash(a), hash(a + 1), s); };
    const nor = LOOP.map((p, i) => { const a = LOOP[(i + n - 2) % (n - 1)], c = LOOP[(i + 1) % (n - 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = hypot(dx, dy) || 1; let u = [dy / l, -dx / l]; if (u[0] * p[0] + u[1] * (p[1] - 1.75) < 0) u = [-u[0], -u[1]]; return u; });
    const open = i => { const a = LOOP[i][2]; return cut >= 1 || cut > 0 && a < cut; }, at = (i, t, out) => { const [x, y] = LOOP[i], X = x + nor[i][0] * out, Y = y + nor[i][1] * out, a = v.set(X, Y, 0).applyMatrix4(A).toArray(), b = v.set(X, Y, -.6).applyMatrix4(B).toArray(), s = t; return a.map((q, k) => lerp(q, b[k], s)); };
    // how much is left on each side of the cut, 0..1 of the way over
    const left = i => .1 + .24 * N(i * .55 + 3) + .1 * hash(i * 2.1), right = i => .12 + .3 * N(i * .5 + 40) + .12 * hash(i * 3.3);
    const edge = i => cut <= 0 || cut >= 1 ? 1 : clamp((cut - LOOP[i][2]) * 9);      // (near the end of the cut the two lips still meet)
    const sheet = (from, to, side) => { const base = P.length / 3; for (let i = 0; i < n; i++) for (let j = 0; j <= rows; j++) { const t0 = from(i), t1 = to(i), t = lerp(t0, t1, j / rows), f = j / rows, fold = (j % 2 ? 1 : -1) * .042 * (side ? 1 - .5 * f : 1); let out = fold, sag = 0; if (side) { const e = edge(i), k = side > 0 ? f : 1 - f; out += k * k * e * (.1 + .22 * N(i * .7 + side * 9) - .1); sag = k * k * e * .1 * N(i * .9 + 5) * (LOOP[i][1] > 1.5 ? 1 : .2); } const p = at(i, t, out); P.push(p[0], p[1] - sag, p[2]); const k = side ? (side > 0 ? f : 1 - f) : 0, burn = side ? clamp((k - .62) * 2.6) * (.6 + .4 * hash(i)) : 0, s = (.8 + .2 * hash(i * 1.3 + j)) * (j % 2 ? 1.12 : .74) * (LOOP[i][1] < .7 ? .55 : 1); col.set('#7f8582').multiplyScalar(s * (1 - .85 * burn)); C.push(col.r, col.g, col.b); }
      for (let i = 0; i + 1 < n; i++) { const o1 = open(i) && open(i + 1); if (side ? !o1 : o1) continue; for (let j = 0; j < rows; j++) { const a = base + i * (rows + 1) + j, b = a + rows + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } } };
    if (cut < 1) sheet(() => 0, () => 1, 0);
    if (cut > 0) { sheet(() => 0, i => lerp(.52, left(i), edge(i)), 1); sheet(i => 1 - lerp(.52, right(i), edge(i)), () => 1, -1);
      // the metal frame at each end, cut through and curled outward
      for (const [M, z, e, w] of [[A, 0, -1, .13], [B, -.6, 1, .24]]) { const base = P.length / 3, m = 5; for (let i = 0; i < n; i++) { const [x, y] = LOOP[i], k = edge(i) * (open(i) ? 1 : 0), W = w * (.45 + .9 * N(i * .8 + z * 7 + 2)) * k, tw = N(i * 1.1 + 9 + z * 5); for (let j = 0; j <= m; j++) { const f = j / m, out = .055 + f * f * .13 * (tw - .25) * k + .02 * sin(i * 1.9 + j) * f; v.set(x + nor[i][0] * out, y + nor[i][1] * out, z + e * (f * W - .1 * (1 - f))).applyMatrix4(M); P.push(v.x, v.y, v.z); const s = lerp(.85, .12, clamp((f - .35) * 1.7 * (.6 + .8 * hash(i * 2.7)))) * (.8 + .3 * hash(i + j * 9)); col.set('#8f9a94').multiplyScalar(s); C.push(col.r, col.g, col.b);
          if (j === m && D.hot && k > .2) { const g = D.hot * k * clamp(N(i * .45 + 21 + z * 11) * 2.2 - .75); for (const d of [0, .022]) { hp.push(v.x, v.y, v.z); v.set(x + nor[i][0] * out, y + nor[i][1] * out, z + e * (W + d - .1 * 0)).applyMatrix4(M); hp.splice(hp.length - 3, 3, v.x, v.y, v.z); hc.push(2.6 * g, .85 * g, .2 * g); } } else if (j === m) { for (let q = 0; q < 2; q++) { hp.push(v.x, v.y, v.z); hc.push(0, 0, 0); } } } }
        for (let i = 0; i + 1 < n; i++) if (open(i) && open(i + 1)) for (let j = 0; j < m; j++) { const a = base + i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } }
    }
    // lines through the joint: whole, two loops under the floor; severed, four ends hanging
    const tube = (Q, r, c) => { const base = P.length / 3, m = 6; Q.forEach((q, i) => { const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)], d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new T.Vector3(0, 1, 0).cross(d); if (u.length() < .1) u.set(1, 0, 0); u.normalize(); const w = d.clone().cross(u); for (let k = 0; k < m; k++) { const t = k / m * PI * 2; P.push(q[0] + (u.x * cos(t) + w.x * sin(t)) * r, q[1] + (u.y * cos(t) + w.y * sin(t)) * r, q[2] + (u.z * cos(t) + w.z * sin(t)) * r); col.set(c); C.push(col.r, col.g, col.b); } }); for (let i = 0; i + 1 < Q.length; i++) for (let k = 0; k < m; k++) { const a = base + i * m + k, b = base + i * m + (k + 1) % m; I.push(a, b, a + m, b, b + m, a + m); } };
    [['#17181a', -.72], ['#a8261f', -.5], ['#17181a', .4], ['#2c4f8f', .62]].forEach(([c, x], i) => { const a = v.set(x, .62, .02).applyMatrix4(A).toArray(), b = v.set(x, .62, -.62).applyMatrix4(B).toArray(), Q = []; if (!D.brakes) { for (let j = 0; j <= 10; j++) { const t = j / 10; Q.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - .3 * 4 * t * (1 - t) * .6, lerp(a[2], b[2], t)]); } tube(Q, .022, c); return; }
      for (const [p, q, s] of [[a, b, 1], [b, a, 2]]) { const L = .3 + .16 * hash(i * 3 + s), R = []; for (let j = 0; j <= 8; j++) { const t = j / 8; R.push([p[0] + (q[0] - p[0]) * (.3 * t - .3 * t * t * hash(i + s * 7)), p[1] - L * t ** 1.4 + .04 * sin(t * 5 + i), p[2] + (q[2] - p[2]) * (.3 * t - .3 * t * t * hash(i * 2 + s))]); } tube(R, .022, c); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new T.Mesh(g, jointMat()); m.castShadow = m.receiveShadow = true; m.name = 'Bus joint'; m.userData.keep = m.userData.noContact = true; const out = [m];
    if (hp.length && D.hot) { const h = new T.BufferGeometry(), ix = [], ends = hp.length / 3 / (n * 2); for (let e = 0; e < ends; e++) for (let i = 0; i + 1 < n; i++) { if (!open(i) || !open(i + 1)) continue; const a = (e * n + i) * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } h.setAttribute('position', new T.Float32BufferAttribute(hp, 3)); h.setAttribute('color', new T.Float32BufferAttribute(hc, 3)); h.setIndex(ix); const q = new T.Mesh(h, hotMat()); q.name = 'Bus joint, hot edge'; q.userData.keep = q.userData.noContact = true; out.push(q); }
    return out;
  }

  // ------------------------------------------------------------------ the bus
  const DAMAGE = { cut: 0, hot: 0, brakes: false, panels: 0, windows: 0, scrape: 0, panes: null };
  function bus(opt = {}) {
    const o = { route: '1', to: 'CALIFORNIA', number: '2706', col: '#8d8f8f', band: '#7d0f1c', lit: .6, steer: 0, seed: .37, ...opt, doors: { front: 0, mid: 0, rear: 0, ...opt.doors }, damage: { ...DAMAGE, ...opt.damage } }, D = o.damage;
    for (const k of ['cut', 'hot', 'panels', 'windows', 'scrape']) D[k] = clamp(+D[k] || 0);
    const group = new T.Group(), front = section('front', o), rear = section('rear', o); group.name = 'Articulated bus'; group.userData.keep = true; front.matrixAutoUpdate = rear.matrixAutoUpdate = false; group.add(front, rear);
    const look = { col: '#c9ccd1', band: o.band, lit: 0, wear: 0, dirt: .5, seed: o.seed }, single = piece(wheelGeo(false), look, 'Bus wheels, front', 2), pair = piece(wheelGeo(true), look, 'Bus wheels', 4); group.add(single, pair);
    let skin = [], pose = null; const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), wheels = [];

    function place(H, p = {}) {
      const { x = 0, z = 0, yaw = 0, bend = 0, dive = 0, gap = 0 } = p, roll = p.roll || [0, 0], hop = p.hop || [0, 0]; pose = p; wheels.length = 0;
      const V = (a, b, c) => new T.Vector3(a, b, c), dir = a => [sin(a), cos(a)], side = a => [cos(a), -sin(a)];      // (+x of a section, its own left)
      const ground = (X, Z, a) => { const [sx, sz] = side(a), l = H(X + sx, Z + sz), r = H(X - sx, Z - sz); return { p: V(X, (l + r) / 2, Z), lean: Math.atan2(l - r, 2) }; };
      const basis = (f, a, lean, r, at, off, dv = 0) => { const [sx, sz] = side(a), s = V(sx * cos(lean), sin(lean), sz * cos(lean)), u = f.clone().cross(s).normalize(); s.copy(u).cross(f).normalize(); return new T.Matrix4().makeBasis(s, u, f).setPosition(at).multiply(new T.Matrix4().makeTranslation(0, .45, 0)).multiply(new T.Matrix4().makeRotationZ(r)).multiply(new T.Matrix4().makeRotationX(dv)).multiply(new T.Matrix4().makeTranslation(0, -.45, -off)); };
      const [dx, dz] = dir(yaw), [zF, zM] = PLAN.front.axles, zR = PLAN.rear.axles[0], gF = ground(x, z, yaw), gM = ground(x - dx * (zF - zM), z - dz * (zF - zM), yaw), f = gF.p.clone().sub(gM.p).normalize();
      front.matrix.copy(basis(f, yaw, (gF.lean + gM.lean) / 2, roll[0], gF.p, zF, dive));
      const pin = V(0, .45, -.6).applyMatrix4(front.matrix), a = yaw + bend, [rx, rz] = dir(a), back = -zR + gap, gR = ground(pin.x - rx * back, pin.z - rz * back, a); gR.p.y += (hop[0] + hop[1]) / 2; const fr = pin.clone().sub(gR.p.clone().add(V(0, .45, 0))).normalize();
      rear.matrix.copy(basis(fr, a, gR.lean + Math.atan2(hop[0] - hop[1], 2.3), roll[1], gR.p, zR));
      const axle = (im, i0, g, ang, turn, up = [0, 0]) => SIDES.forEach((s, i) => { const [sx, sz] = side(ang), X = g.p.x + sx * s * (HW - .13), Z = g.p.z + sz * s * (HW - .13); wheels.push({ im, i: i0 + i, p: V(X, H(X, Z) + WR - .012 + up[s > 0 ? 0 : 1], Z), ry: ang + turn + (s < 0 ? PI : 0), lean: s * g.lean, s }); });
      axle(single, 0, gF, yaw, o.steer); axle(pair, 0, gM, yaw, 0); axle(pair, 2, gR, a, 0, hop); tick(0, 0);
      for (const m of skin) { group.remove(m); m.geometry.dispose(); } skin = bellows(o, front.matrix, rear.matrix); group.add(...skin); front.matrixWorldNeedsUpdate = rear.matrixWorldNeedsUpdate = true; group.updateMatrixWorld(true); return api;
    }
    function tick(t, speed = 0) { const a = (t * speed / WR) % (PI * 2); for (const w of wheels) { m4.compose(w.p, q.setFromEuler(e.set(0, w.ry, w.lean, 'YZX')), one).multiply(new T.Matrix4().makeRotationX(w.s * a)); w.im.setMatrixAt(w.i, m4); } single.instanceMatrix.needsUpdate = pair.instanceMatrix.needsUpdate = true; }
    const api = { group, front, rear, options: o, place, tick, wheels, get pose() { return pose; }, world: (which, p) => { group.updateMatrixWorld(true); const s = which === 'rear' ? rear : front; return new T.Vector3(...p).applyMatrix4(s.matrixWorld).toArray(); } };
    return api;
  }
  return { bus, SPEC, DAMAGE };
})();
