// 616 NYC • Avengers: Infinity War (2018). Ebony Maw and Cull Obsidian come down onto Greenwich Village for the
// Time Stone out of the Q-ship, a hand-built model after the owner's references (qship below): a great upright ring
// over the roadway of Thompson Street, north of Bleecker, its front face down the street, with the armoured prow
// and keel that make it a Q, cool white light running round its toothed inner channel, lightning from its keel and
// lower rim to the roofs and a thin beam set down on the asphalt. Late light under broken cloud, dust in the air.
// Maw holds cars in the air, Cull charges with his hammer, Strange and Wong throw up shields, Tony's nanotech
// Mark 50 closes over him and Bruce Banner, who cannot bring out the Hulk, stays back. Spider-Man swings in from
// the north.
(() => {
  'use strict';
  const { T, std, rng, C } = K;
  const { base, cam, P } = SC._h;
  const PI = Math.PI, half = PI / 2, sides = [-1, 1];
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // Clear, bright late morning, sun in the south-east; dust and paper in the air thin the far city.
  P.village18 = { ...P.day, sky: { ...P.day.sky, top: '#4a7db6', mid: '#d6dbd6', bot: '#a59f92', sun: [.5, .62, .6], sunCol: '#fff0d4', fog: '#cfc8b6', near: 220, far: 2300 },
    li: { ...P.day.li, dir: [.5, .66, .56], sun: 2.75, hemi: 1.1, sunCol: '#fff0d6', sky: '#dfe6ee' }, lit: .1, exp: 1 };

  // ---------------------------------------------------------------- the Black Order
  // Both are re-cut from the shared articulated figures, so they move and light like every other figure:
  // Maw from the robed sorcerer rig (bald, long sleeves), Cull from the heavy brute rig (bone through hide).
  function recolor(root, map, hideFx) {
    root.traverse(o => {
      if (hideFx && (o.isSprite || (o.material && o.material.blending === T.AdditiveBlending) || o.geometry?.type === 'TorusGeometry')) { o.visible = false; return; }
      if (!o.isMesh || !o.material || !o.material.color) return;
      const k = o.material.color.getHexString(), to = map[k];
      if (to) { const m = o.material.clone(); m.color.set(to.c || to); if (to.r != null) m.roughness = to.r; if (to.m != null) m.metalness = to.m; o.material = m; }
    });
  }
  function skinOf(root) { let best = null; root.traverse(o => { if (o.isMesh && o.material?.color) { const k = o.material.color.getHexString(); if (k === 'bd805f') best = o.material; } }); return best; }
  // Ebony Maw: tall, narrow, ash-grey and noseless, in a long charcoal robe with a high draped collar.
  function maw(S, x, z, o = {}) {
    const f = CH.figure(S, 'wong', x, z, { ry: o.ry || 0, y: o.y || 0, pose: o.pose || 'cast', scale: 1 });
    recolor(f, { '622d31': { c: '#2a2b30', r: .7 }, '382226': '#18191c', 'bd805f': { c: '#8d9192', r: .55 }, 'e2aa48': { c: '#6d6656', m: .4 }, '613b2b': '#26272b', '15171c': '#141518' }, true);
    f.scale.set(.86, 1.1, .86);
    // high collar and long mantle, hanging from the shoulders
    const robe = std('#26272c', .75), collar = new T.Mesh(new T.CylinderGeometry(.2, .26, .34, 14, 1, true, PI * .15, PI * 1.7), robe);
    collar.position.set(0, 1.5, -.02); collar.rotation.y = PI; collar.material.side = T.DoubleSide; f.add(collar);
    const mantle = new T.Mesh(new T.CylinderGeometry(.21, .33, 1.3, 16, 1, true, PI * .62, PI * .76), robe.clone()); mantle.material.side = T.DoubleSide;
    mantle.position.set(0, .86, -.04); f.add(mantle);
    f.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return f;
  }
  // Cull Obsidian: nearly three metres, a vast torso on a narrow waist and huge thighs, grey-brown hide
  // with bone breaking through, dark plate on the shoulders and belt, a hammer-axe on a long chain.
  function cull(S, x, z, o = {}) {
    const f = CH.figure(S, 'abomination', x, z, { ry: o.ry || 0, y: o.y || 0, pose: o.pose || 'run', scale: .99 });
    recolor(f, { '777348': { c: '#57514b', r: .78 }, '938452': '#6d6458', 'c1ac76': '#c6bba0', '545939': '#2e2b28', '221f12': '#d07a2a' });
    const plate = std('#2c2a29', .45, .55), trimM = std('#6a5634', .4, .6);
    const add = (geo, m, px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const q = new T.Mesh(geo, m); q.position.set(px, py, pz); q.rotation.set(rx, ry, rz); q.scale.set(sx, sy, sz); q.castShadow = true; f.add(q); return q; };
    const shell = new T.SphereGeometry(1, 14, 10, 0, PI * 2, 0, PI / 2);
    for (const s of sides) { add(shell, plate, s * .33, 1.43, -.05, 0, 0, s * -.5, .2, .14, .2); add(shell, trimM, s * .33, 1.44, -.05, 0, 0, s * -.5, .21, .03, .21); }
    add(new T.CylinderGeometry(.24, .22, .16, 16), plate, 0, .88, .02, 0, 0, 0, 1.15, 1, .9);
    add(new T.BoxGeometry(.2, .26, .05), trimM, 0, .8, .2);
    // chest strap
    add(new T.BoxGeometry(.06, .7, .04), plate, 0, 1.2, .2, 0, 0, .7);
    // the hammer-axe: a heavy head on a short haft, chain looping back to the wrist
    const w = new T.Group(); w.position.set(.62, 1.05, .45); w.rotation.set(-.6, 0, -.3); f.add(w);
    const steel = std('#3a3d42', .35, .8), edge = std('#8d9298', .25, .9);
    w.add(Object.assign(new T.Mesh(new T.CylinderGeometry(.04, .045, .9, 8), steel), { castShadow: true }));
    const head = new T.Mesh(new T.BoxGeometry(.5, .26, .24), steel); head.position.y = .5; head.castShadow = true; w.add(head);
    const blade = new T.Mesh(new T.CylinderGeometry(.34, .34, .05, 20, 1, false, -PI / 3, PI * 2 / 3), edge); blade.rotation.set(half, 0, half); blade.position.set(.28, .5, 0); w.add(blade);
    for (let i = 0; i < 9; i++) { const l = new T.Mesh(new T.TorusGeometry(.045, .012, 5, 10), steel); l.position.set(-.05 * i, -.45 - .07 * i, .03 * Math.sin(i)); l.rotation.y = i % 2 ? half : 0; w.add(l); }
    return f;
  }
  // Bruce Banner in borrowed clothes: dark jacket and trousers, the shared civilian rig.
  function banner(S, x, z, o = {}) { return CH.figure(S, 'civilian', x, z, { ry: o.ry || 0, pose: o.pose || 'stand', outfit: 'tailored' }); }

  // ---------------------------------------------------------------- the Q-ship
  // A hand-built model after the owner's references (a painting of the ring over the river, and views of a fan
  // model for the layout). A huge upright ring, about 310 m across, the hole 60% of it. The outer shell is smooth
  // and round like a tyre; each face steps in through concentric bands to a row of window-like housings and then a
  // recessed channel lined all the way round with close-set radial teeth, where cool white light runs. One side
  // thickens into the prow that makes it a Q: flat armoured plates from about 2 o'clock out to a sharp corner at
  // 3 and down a straight edge to a pointed keel near 5, with machinery standing into the hole at 2 and 3 o'clock
  // and struts from the keel to the ring's inner edge. Paired engines sit low on the ring beside the keel and a
  // small paired pod at 9 o'clock. Worn pale steel and gunmetal, dull red panels and stripes, a little bronze.
  // Local frame: ring in the XY plane, axis along Z (the front face looks down +Z); angles from +X toward +Y, so
  // 3 o'clock is 0 and 6 o'clock is -90 degrees. A point of the ring is (Rc + rho) round the axis at angle a.
  // The whole hull is one mesh; the running light is drawn in its shader.
  const lin = (hex, k = 1) => { const c = new T.Color(hex).multiplyScalar(k); return [c.r, c.g, c.b]; };
  const mulc = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, deg = PI / 180;
  const Z2 = [0, 0], Z4 = [Z2, Z2, Z2, Z2];
  const rgba = (r, g, b, o = 1) => `rgba(${r | 0},${g | 0},${b | 0},${o})`;
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

  // Faces gathered into one geometry. A face is given the way it looks (hint), so winding is never the caller's job.
  class Faces {
    constructor() { this.P = []; this.N = []; this.U = []; this.C = []; }
    tri(a, b, c, ca, cb, cc, ua, ub, uc, hint, nrm) {
      const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
      let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
      nx /= l; ny /= l; nz /= l;
      if (hint && nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { let q = b; b = c; c = q; q = cb; cb = cc; cc = q; q = ub; ub = uc; uc = q; nx = -nx; ny = -ny; nz = -nz; if (nrm && nrm.length === 3 && Array.isArray(nrm[0])) nrm = [nrm[0], nrm[2], nrm[1]]; }
      this.P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      if (nrm && Array.isArray(nrm[0])) this.N.push(...nrm[0], ...nrm[1], ...nrm[2]);
      else if (nrm) this.N.push(nrm[0], nrm[1], nrm[2], nrm[0], nrm[1], nrm[2], nrm[0], nrm[1], nrm[2]); else this.N.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      this.C.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]); this.U.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
    }
    // col: one colour or four; uv: four pairs
    quad(a, b, c, d, col, uv = Z4, hint, nrm) { const k = Array.isArray(col[0]) ? col : [col, col, col, col]; this.tri(a, b, c, k[0], k[1], k[2], uv[0], uv[1], uv[2], hint, nrm); this.tri(a, c, d, k[0], k[2], k[3], uv[0], uv[2], uv[3], hint, nrm); }
    // a quad with a normal at each corner, for curved skin
    smooth(a, b, c, d, na, nb, nc, nd, col, uv = Z4) { this.tri(a, b, c, col, col, col, uv[0], uv[1], uv[2], na, [na, nb, nc]); this.tri(a, c, d, col, col, col, uv[0], uv[2], uv[3], na, [na, nc, nd]); }
    // a box from its centre and three half-axes; uv(w, h) gives a face its patch of the sheet; skip: faces left out, as 'x+' 'y-' ...
    box(o, ex, ey, ez, col, uv, skip = '') {
      const ax = [ex, ey, ez], len = ax.map(v => Math.hypot(v[0], v[1], v[2])), nm = 'xyz';
      for (let i = 0; i < 3; i++) for (const s of sides) {
        if (skip.includes(nm[i] + (s > 0 ? '+' : '-'))) continue;
        const n = ax[i], u = ax[(i + 1) % 3], v = ax[(i + 2) % 3], lu = len[(i + 1) % 3], lv = len[(i + 2) % 3];
        const pt = (a, b) => [o[0] + s * n[0] + a * u[0] + b * v[0], o[1] + s * n[1] + a * u[1] + b * v[1], o[2] + s * n[2] + a * u[2] + b * v[2]];
        this.quad(pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1), col, uv ? uv(lu * 2, lv * 2) : Z4, [s * n[0], s * n[1], s * n[2]]);
      }
    }
    // a prism between two points: k sides, radii r0 and r1; ends closed when cap is set (a colour, or true)
    rod(a, b, r0, r1, k, col, cap, uv) {
      const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); d.normalize();
      const e = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), s = e.clone().cross(d).normalize(), w = d.clone().cross(s);
      const dir = (i) => { const q = i / k * 2 * PI; return s.clone().multiplyScalar(Math.cos(q)).addScaledVector(w, Math.sin(q)); };
      const at = (o, r, i) => o.clone().addScaledVector(dir(i), r).toArray(), cc = cap === true ? col : cap;
      for (let i = 0; i < k; i++) {
        const n0 = dir(i).toArray(), n1 = dir(i + 1).toArray(), q = uv ? uv(2 * PI * Math.max(r0, r1) / k, L) : Z4;
        if (k > 8) this.smooth(at(A, r0, i), at(A, r0, i + 1), at(B, r1, i + 1), at(B, r1, i), n0, n1, n1, n0, col, q);
        else this.quad(at(A, r0, i), at(A, r0, i + 1), at(B, r1, i + 1), at(B, r1, i), col, q, dir(i + .5).toArray());
        if (cap) { this.tri(a, at(A, r0, i + 1), at(A, r0, i), cc, cc, cc, Z2, Z2, Z2, d.clone().negate().toArray()); this.tri(b, at(B, r1, i), at(B, r1, i + 1), cc, cc, cc, Z2, Z2, Z2, d.toArray()); }
      }
    }
    get tris() { return this.P.length / 9; }
    mesh(mat) {
      const g = new T.BufferGeometry();
      for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['color', this.C, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n));
      return new T.Mesh(g, mat);
    }
  }

  const QS = { Rc: 126.4, H: 28.6, D: 24, N: 240 }, SR = QS.H / 31;   // the hole is .63 of the outer radius; SR scales the face's bands to the tube
  // Half the section, (rho, z), from the rim round the front face to the wall of the hole; mirrored for the back.
  // The shell is a rounded superellipse as far as the shoulder; then a step, a flat band, a raised rib, the band the
  // housings stand on, the channel (wall, floor, wall), the inner lip, and the rounded edge of the hole.
  const HALF = (() => {
    const { H, D } = QS, n = 2.5, p = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10 * 1.152, c = Math.cos(t), s = Math.sin(t); p.push([H * c ** (2 / n), D * s ** (2 / n)]); }
    for (const [r, z] of [[14.2, 20.6], [6, 20.2], [5.5, 21.6], [3.4, 21.6], [2.9, 19.6], [-7, 19], [-7.5, 12.9], [-23, 12.6], [-23.6, 16.6], [-26.5, 16.3], [-29.4, 13.2], [-31, 7.5], [-31, 0]]) p.push([r * SR, z]);
    return p;
  })();
  const PROF = HALF.concat(HALF.slice(1, -1).reverse().map(([r, z]) => [r, -z]));
  // the hull's colours (albedo; the sheet's panel lines and wear multiply them)
  const HC = { steel: lin('#878c90'), pale: lin('#a3a7a6'), light: lin('#bbbdb9'), gun: lin('#5a6068'), dark: lin('#24272c'), tread: lin('#70757a'), red: lin('#844238'), redD: lin('#6f3a33'), bronze: lin('#96805e'), glass: lin('#3c4650'), tooth: lin('#454a52') };
  const nearDeg = a => ((a % 360) + 540) % 360 - 180;
  // where the worn red paint mostly is: the left and lower-left of the ring, as in the painting
  const redZone = a => { const d = nearDeg(a); return d > 165 || d < -95; };
  // under the prow (degrees): the ring's face is covered there
  const PROW_A = [38, -82], underProw = a => { const d = nearDeg(a); return d < PROW_A[0] + 2 && d > PROW_A[1] - 2; };

  // Sweep the closed section round the axis into F. Normals are smooth round the ring and along the section except
  // at corners sharper than about 35 degrees. Metre UVs, 30 m to the sheet.
  function ringSkin(F) {
    const { Rc, N } = QS, prof = PROF, m = prof.length, L = HALF.length - 1, len = [0], en = [], vn = [];
    for (let i = 1; i <= m; i++) { const a = prof[i - 1], b = prof[i % m]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    let area = 0; for (let i = 0; i < m; i++) { const a = prof[i], b = prof[(i + 1) % m]; area += a[0] * b[1] - b[0] * a[1]; }
    const sg = area > 0 ? 1 : -1;
    for (let i = 0; i < m; i++) { const p = prof[i], q = prof[(i + 1) % m], dr = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dr, dz) || 1; en.push([sg * dz / l, -sg * dr / l]); }
    for (let i = 0; i < m; i++) {
      const e = en[i], pv = en[(i - 1 + m) % m], nx = en[(i + 1) % m], soft = (a, b) => a[0] * b[0] + a[1] * b[1] > .82;
      const avg = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
      vn.push([soft(e, pv) ? avg(e, pv) : e, soft(e, nx) ? avg(e, nx) : e]);
    }
    // the colour of strip e (counted from the rim, the same on both faces) at segment j
    const col = (e, j, face) => {
      const a = (j + .5) / N * 360, red = redZone(a), tone = (g, s) => .88 + .2 * hash(Math.floor(j / g) + face * 91, s);
      if (e < 10) {                                                     // the shell
        if (e < 2) return mulc(HC.tread, tone(8, e));
        if (e >= 5 && e <= 8 && hash(Math.floor(j / 7) + face * 53, 7 + (e > 6)) < (red ? .62 : .14)) return mulc(e === 5 ? HC.redD : HC.red, tone(7, 3));
        if (e === 3 && hash(Math.floor(j / 22), 5) < (red ? .7 : .25)) return mulc(HC.redD, tone(22, 4));
        if (e === 9) return mulc(HC.gun, tone(6, 9));
        return mulc(hash(Math.floor(j / 6) + face * 17, e >> 1) < .2 ? HC.pale : HC.steel, tone(6, e >> 1));
      }
      if (e === 10) return HC.dark;
      if (e === 11) { const h = hash(Math.floor(j / 4) + face * 29, 11); return mulc(h < .1 ? HC.bronze : h < (red ? .46 : .2) ? HC.red : HC.pale, tone(4, 11)); }
      if (e <= 14) return mulc(HC.gun, tone(12, 13));
      if (e === 15) return mulc(hash(Math.floor(j / 5) + face * 7, 15) < .25 ? HC.steel : HC.gun, tone(5, 15));
      if (e <= 18) return HC.dark;
      if (e === 19) return mulc(HC.steel, tone(3, 19));
      if (e === 22) return mulc(HC.gun, tone(9, 22));
      return mulc(hash(Math.floor(j / 9) + face * 3, 20) < (red ? .3 : .1) ? HC.redD : HC.steel, tone(9, 20));
    };
    for (let j = 0; j < N; j++) {
      const aa = j / N * 2 * PI, ab = (j + 1) / N * 2 * PI, ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ab), sb = Math.sin(ab);
      for (let i = 0; i < m; i++) {
        const p = prof[i], q = prof[(i + 1) % m], [n0, n1] = vn[i], e = i < L ? i : 2 * L - 1 - i;
        const A0 = [(Rc + p[0]) * ca, (Rc + p[0]) * sa, p[1]], A1 = [(Rc + q[0]) * ca, (Rc + q[0]) * sa, q[1]];
        const B0 = [(Rc + p[0]) * cb, (Rc + p[0]) * sb, p[1]], B1 = [(Rc + q[0]) * cb, (Rc + q[0]) * sb, q[1]];
        const nA0 = [n0[0] * ca, n0[0] * sa, n0[1]], nB0 = [n0[0] * cb, n0[0] * sb, n0[1]], nA1 = [n1[0] * ca, n1[0] * sa, n1[1]], nB1 = [n1[0] * cb, n1[0] * sb, n1[1]];
        const uA = aa * Rc / 30, uB = ab * Rc / 30, v0 = len[i] / 30, v1 = len[i + 1] / 30;
        F.smooth(A0, B0, B1, A1, nA0, nB0, nB1, nA1, col(e, j, i < L ? 0 : 1), [[uA, v0], [uB, v0], [uB, v1], [uA, v1]]);
      }
    }
  }

  // The sheet: hull plate 30 m to the tile. Long panels in rows about 2 m high, each its own tone, hairline seams
  // with a lit lower edge, louvres, hatches, rivet rows and small boxes, then rain streaks, chips and scratches.
  // It is light grey: the hull's colours multiply it. It also serves as the bump map.
  let plateT = null; const REP = 2.5;   // the sheet repeats every 12 m of hull: plates a storey high at the ship's size
  function hullTex() {
    if (plateT) return plateT;
    const R = rng(1801), N = 1024;
    plateT = K.tex(K.cv(N, N, g => {
      g.fillStyle = '#c6c6c6'; g.fillRect(0, 0, N, N);
      for (let y = 0; y < N; y += 128) {
        let x = -R() * 300;
        while (x < N) {
          const quiet = y < 256, w = quiet ? 200 + R() * 420 : 120 + R() * R() * 520, v = quiet ? 209 + R() * 7 : 204 + R() * 18;
          g.fillStyle = rgba(v, v, v + 2); g.fillRect(x, y, w, 128);
          if (R() < .08) { g.fillStyle = 'rgba(70,56,46,.12)'; g.fillRect(x, y, w, 128); }
          g.strokeStyle = 'rgba(18,20,24,.42)'; g.lineWidth = 1.1; g.strokeRect(x + .5, y + .5, w, 128);
          g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + 2, y + 2, w - 3, 1);
          // lighter seams inside the plate, then what is fixed to it
          g.fillStyle = 'rgba(18,20,24,.2)';
          for (const sy of [32, 64, 96]) if (R() < (quiet ? .8 : .55)) g.fillRect(x, y + sy, w, 1);
          for (let sx = 40 + R() * 60; sx < w; sx += 50 + R() * 120) g.fillRect(x + sx, y + (R() < .5 ? 0 : 64), 1, 64);
          for (let d = 0, nd = quiet ? 0 : 1 + w / 110 | 0; d < nd; d++) {
            const k = R(), dx = x + 8 + R() * Math.max(1, w - 60), dy = y + 8 + R() * 90;
            if (k < .22) { const n = 4 + R() * 5 | 0; g.fillStyle = 'rgba(14,15,18,.7)'; for (let i = 0; i < n; i++) g.fillRect(dx, dy + i * 4, 22 + R() * 12, 1.6); }
            else if (k < .42) { const hw = 14 + R() * 26, hh = 10 + R() * 22; g.fillStyle = 'rgba(20,22,26,.16)'; g.fillRect(dx, dy, hw, hh); g.strokeStyle = 'rgba(14,15,18,.5)'; g.lineWidth = 1; g.strokeRect(dx + .5, dy + .5, hw, hh); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(dx + 1, dy + hh, hw, 1); }
            else if (k < .56) { g.fillStyle = 'rgba(16,18,20,.45)'; for (let i = 0; i < 40; i += 8) g.fillRect(dx + i, dy, 1.6, 1.6); }
            else if (k < .66) { const bw = 8 + R() * 16; g.fillStyle = 'rgba(236,237,240,.45)'; g.fillRect(dx, dy, bw, 6 + R() * 8); g.fillStyle = 'rgba(10,10,12,.5)'; g.fillRect(dx, dy + 8 + R() * 6, bw, 2); }
          }
          x += w;
        }
      }
      for (let i = 0; i < 12; i++) { const x = R() * N, y = R() * N, r = 120 + R() * 240, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, R() < .6 ? 'rgba(40,34,30,.16)' : 'rgba(255,255,255,.08)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
      for (let i = 0; i < 36000; i++) { const v = 120 + R() * 135 | 0; g.fillStyle = rgba(v, v, v, .1); g.fillRect(R() * N, R() * N, 1 + R() * 2, 1); }
      for (let i = 0; i < 70; i++) { const x = R() * N, y = Math.floor(R() * 8) * 128 + 2, h = 30 + R() * 150, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(34,28,24,.22)'); gr.addColorStop(1, 'rgba(34,28,24,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + R() * 9, h); }
      for (let i = 0; i < 500; i++) { g.fillStyle = R() < .5 ? 'rgba(240,240,240,.3)' : 'rgba(30,26,24,.3)'; g.fillRect(R() * N, R() * N, 1 + R() * 3, 1 + R() * 2); }
      g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; for (let i = 0; i < 260; i++) { const x = R() * N, y = R() * N; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 46, y + (R() - .5) * 7); g.stroke(); }
    }));
    plateT.wrapS = plateT.wrapT = T.RepeatWrapping; plateT.anisotropy = 8; plateT.repeat.set(REP, REP);
    return plateT;
  }
  // The hull's material. Its shader adds wide slow stains over the plate, a blue-violet cast on faces turned to the
  // ground, and the light in the channel: bright heads with long tails running one way round the ring and fainter
  // ones the other way, on the channel's floor and up the teeth, with a spill on the lip and housings beside it.
  // u.value.x is the time.
  function hullMat(u) {
    const { Rc } = QS, map = hullTex();
    const m = std('#ffffff', .78, .3, { map, bumpMap: map, bumpScale: .06, vertexColors: true, envMapIntensity: .4 });
    m.onBeforeCompile = sh => {
      sh.uniforms.uQ = u;
      sh.vertexShader = 'varying vec3 vQp; varying vec3 vQn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vQp = position; vQn = normal;');
      sh.fragmentShader = `varying vec3 vQp; varying vec3 vQn; uniform vec4 uQ;
        float qH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float qV( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
          return mix( mix( qH( i ), qH( i + vec2( 1., 0. ) ), f.x ), mix( qH( i + vec2( 0., 1. ) ), qH( i + 1. ), f.x ), f.y ); }
        ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float qR = length( vQp.xy ), qA = atan( vQp.y, vQp.x ), qZ = abs( vQp.z );
        float qS = qV( vec2( qA * 7., qR * .04 + vQp.z * .03 ) ) * .7 + qV( vec2( qA * 23. + 3., qR * .1 + vQp.z * .08 ) ) * .3;
        diffuseColor.rgb *= mix( 1.05, .8, smoothstep( .3, .85, qS ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .8, .84, 1.2 ) + vec3( .004, .003, .012 ), smoothstep( .1, .9, - vQn.y ) * .7 );`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          float inCh = smoothstep( ${(Rc - 24.2 * SR).toFixed(1)}, ${(Rc - 23 * SR).toFixed(1)}, qR ) * ( 1. - smoothstep( ${(Rc - 7.6 * SR).toFixed(1)}, ${(Rc - 6.6 * SR).toFixed(1)}, qR ) ) * ( 1. - smoothstep( 18.6, 19.6, qZ ) ) * step( 11.5, qZ );
          float turn = qA * .1591549;
          float h1 = fract( turn * 5. - uQ.x * .36 ), h2 = fract( - turn * 8. - uQ.x * .2 + .37 );
          float head = pow( h1, 9. ) * ( 1. - smoothstep( .9, 1., h1 ) ) * 2.2 + .3 * pow( h2, 12. ) * ( 1. - smoothstep( .92, 1., h2 ) ) * 2.;
          float run = head * 3.4 + .06 + .03 * sin( qA * 40. + uQ.x * 2.3 );
          float deep = 1. - smoothstep( 12.9, 17.8, qZ );
          totalEmissiveRadiance += vec3( .74, .88, 1. ) * run * inCh * ( .25 + 1.6 * deep * deep );
          float by = max( ${(Rc - 23.6 * SR).toFixed(1)} - qR, qR - ${(Rc - 7 * SR).toFixed(1)} );
          float spill = exp( - max( by, 0. ) / 6. ) * ( 1. - inCh ) * smoothstep( 9., 13., qZ ) * ( 1. - smoothstep( 22.6, 25., qZ ) );
          totalEmissiveRadiance += vec3( .7, .86, 1. ) * diffuseColor.rgb * run * spill * .55;
          // the violet glow low on the keel, streaked along the fan of its plates
          vec2 kq = vQp.xy - vec2( ${PK[0].toFixed(1)}, ${PK[1].toFixed(1)} ); float kd = length( kq );
          float ks = .55 + .45 * qV( vec2( atan( kq.y, kq.x ) * 26., kd * .05 - uQ.x * .25 ) );
          totalEmissiveRadiance += vec3( .3, .24, 1. ) * ( .25 + diffuseColor.g ) * exp( - kd / 24. ) * smoothstep( 20., 60., vQp.x ) * ks * .6;
          // ports: small lit windows in clusters over the whole hull
          vec2 pc = vUv * vec2( 14., 30. ), pi = floor( pc ), pf = fract( pc );
          float port = step( .9, qH( pi ) ) * step( .6, qV( pi * vec2( .13, .09 ) ) ) * step( .25, pf.x ) * step( pf.x, .75 ) * step( .3, pf.y ) * step( pf.y, .7 );
          totalEmissiveRadiance += vec3( 1., .93, .78 ) * port * ( 1. - inCh ) * 1.6;
        }`)
        // the air between: the city's haze takes the far side of the ring behind the prow, but less of it than it
        // takes of a building at that distance, so a hull this size still reads from across town
        .replace('#include <fog_fragment>', T.ShaderChunk.fog_fragment.replace('vec3 skyFogCol = fogColor;', 'fogFactor *= .62; vec3 skyFogCol = fogColor;'));
    };
    m.customProgramCacheKey = () => 'qship-hull';
    return m;
  }

  // where a ray from the centre at angle a (degrees) crosses a polyline given in polar order
  const polar = (a, r) => [Math.cos(a * deg) * r, Math.sin(a * deg) * r];
  function rayHit(a, poly) {
    const c = Math.cos(a * deg), s = Math.sin(a * deg);
    for (let i = 1; i < poly.length; i++) {
      const p = poly[i - 1], q = poly[i], dx = q[0] - p[0], dy = q[1] - p[1], den = c * dy - s * dx; if (Math.abs(den) < 1e-9) continue;
      const t = (p[0] * dy - p[1] * dx) / den, k = Math.abs(dx) > Math.abs(dy) ? (c * t - p[0]) / dx : (s * t - p[1]) / dy;
      if (t > 0 && k >= -1e-6 && k <= 1 + 1e-6) return t;
    }
    return Math.hypot(...poly[poly.length - 1]);
  }
  // The prow in plan: its outer edge (out to the sharp corner, straight down the stem to the keel's point, back
  // along the bottom to the ring), the ridge its armour rises to, and its inner edge inside the hole. It is slim
  // where it leaves the tube at the top and deepest along the stem, the face the street sees.
  const PK = [99, -155], PC = [173, -19];   // the keel's point and the sharp corner: (.64, -1) and (1.12, -.12) outer radii from the centre
  const PROW = (() => {
    const { Rc, H } = QS, Ro = Rc + H, Ri = Rc - H, aC = Math.atan2(PC[1], PC[0]) / deg, aK = Math.atan2(PK[1], PK[0]) / deg;
    const out = [polar(38, Ro - 4), polar(27, Ro + 5), polar(14, Ro + 15), PC, PK, polar(-68, Ro + 9), polar(-76, Ro + 2), polar(-82, Ro - 3)];
    const rid = [polar(38, Rc + 8), polar(27, Rc + 13), polar(14, Rc + 20), [152, -20], [93, -134], polar(-68, Rc + 13), polar(-76, Rc + 6), polar(-82, Rc + 1)];
    const inn = [polar(38, Ri + 6), polar(27, Ri - 5), polar(14, Ri - 13), polar(-4, Ri - 21), polar(-26, Ri - 29), polar(-48, Ri - 27), polar(-62, Ri - 18), polar(-72, Ri - 8), polar(-82, Ri)];
    const ZO = [[38, 5], [27, 7], [14, 10], [aC, 13.5], [-17, 15], [-28, 15], [-39, 14], [-49, 11], [aK, 6.5], [-64, 8], [-70, 8], [-76, 7], [-82, 6]];
    const zo = a => { for (let i = 1; i < ZO.length; i++) if (a >= ZO[i][0]) return lerp(ZO[i - 1][1], ZO[i][1], (ZO[i - 1][0] - a) / (ZO[i - 1][0] - ZO[i][0])); return 6; };
    return [38, 32, 27, 20, 14, 5, aC, -17, -28, -39, -49, aK, -64, -70, -76, -82].map(a => {
      const bump = Math.sin(PI * (38 - a) / 124) ** .6, tip = Math.exp(-(((a - aK) / 9) ** 2));
      return { a, o: rayHit(a, out), r: rayHit(a, rid), i: rayHit(a, inn), zo: zo(a), zr: 24.5 + 9 * bump - 13 * tip, zi: 22.6 + 3 * bump };
    });
  })();
  // the prow's section at angle a: [outer, ridge, inner radius, their heights]
  function prowSt(a) {
    const n = PROW.length; let k = 0; while (k < n - 2 && a < PROW[k + 1].a) k++;
    const A = PROW[k], B = PROW[k + 1], t = clamp((A.a - a) / (A.a - B.a), 0, 1);
    return [lerp(A.o, B.o, t), lerp(A.r, B.r, t), lerp(A.i, B.i, t), lerp(A.zo, B.zo, t), lerp(A.zr, B.zr, t), lerp(A.zi, B.zi, t)];
  }
  // the height of the prow's face over the ring's plane at (x, y), and whether the point is on the prow at all
  function prowAt(x, y) {
    const a = Math.atan2(y, x) / deg, r = Math.hypot(x, y), [o, rr, i, zo, zr, zi] = prowSt(a);
    const z = r >= rr ? lerp(zr, zo, clamp((r - rr) / (o - rr), 0, 1)) : lerp(zr, zi, clamp((rr - r) / (rr - i), 0, 1));
    return [z, a <= PROW[0].a && a >= PROW[PROW.length - 1].a && r <= o && r >= i];
  }

  function qship(S) {
    const { Rc, H, N } = QS, Ro = Rc + H, Ri = Rc - H, g = new T.Group(); g.name = 'Q-ship';
    const F = new Faces(), LT = new Faces(), R = rng(1877), turn = { value: new T.Vector4() };
    const uvR = (w, h) => { const u = R() * 8, v = R() * 8; return [[u, v], [u + w / 30, v], [u + w / 30, v + h / 30], [u, v + h / 30]]; };
    const uvP = p => [p[0] / 52, p[1] / 52];
    // a frame at angle a (degrees): out along the radius, round the ring, along the axis
    const fr = a => { const c = Math.cos(a * deg), s = Math.sin(a * deg); return { er: [c, s, 0], et: [-s, c, 0], at: (r, t = 0, z = 0) => [c * r - s * t, s * r + c * t, z] }; };
    const sc = (v, k) => [v[0] * k, v[1] * k, v[2] * k], EZ = [0, 0, 1];
    const tone = (c, k = .14) => mulc(c, 1 - k + 2 * k * R());

    ringSkin(F);

    // ---- on both faces: machinery blocks of uneven length on the housing band, plates on the band outside it, and
    // the comb of teeth in the channel
    for (const s of sides) {
      const Rh = rng(1890), top = 19.3;
      for (let a = 0; a < 360;) {
        const L = 2.6 + Rh() * Rh() * 14, da = L / (Rc - 2) / deg, gap = (.5 + Rh() * 2.2) / (Rc - 2) / deg, hz = .45 + Rh() * Rh() * 2.3, hr = (2.3 + Rh() * 2.3) * SR, rc = Rc - 2.2 * SR + (Rh() - .5) * 1.4;
        const k = Rh(), k2 = Rh(), k3 = Rh(), k4 = Rh(), k5 = Rh(), f = fr(a + da / 2), col = k < .1 ? HC.bronze : k < .2 ? HC.red : k < .5 ? HC.gun : k < .8 ? HC.steel : HC.pale, bot = s > 0 ? 'z-' : 'z+';
        if (!underProw(a) && !underProw(a + da)) {
          F.box(f.at(rc, 0, s * (top + hz)), sc(f.er, hr), sc(f.et, L / 2), sc(EZ, hz), mulc(col, .88 + .24 * k2), uvR, bot);
          if (L > 6) F.box(f.at(rc + (k3 - .5) * 2, (k4 - .5) * L * .4, s * (top + 2 * hz + .45)), sc(f.er, hr * (.35 + .3 * k5)), sc(f.et, L * (.14 + .22 * k2)), sc(EZ, .45), mulc(k5 < .3 ? HC.dark : HC.gun, .9 + .2 * k4), uvR, bot);
          for (let e = 0, n = Math.floor(L / 2.6); e < n; e++) F.box(f.at(rc, (e + .5) / n * L - L / 2, s * (top + 2 * hz + .04)), sc(f.er, hr * .82), sc(f.et, .14), sc(EZ, .05), HC.dark, null, bot + 'x+x-y+y-');
          if (k3 < .35) F.rod(f.at(rc + hr + .5, -L / 2, s * (top + .5)), f.at(rc + hr + .5, L / 2, s * (top + .5)), .32, .32, 5, mulc(HC.gun, .8 + .3 * k4));
          if (k4 < .22) LT.box(f.at(rc + (k5 - .5) * hr, (k2 - .5) * L * .6, s * (top + 2 * hz + .08)), sc(f.er, .35), sc(f.et, .9), sc(EZ, .02), lin('#dfeaff', .9), null, bot + 'x+x-y+y-');
        }
        a += da + gap;
      }
      for (let k = 0; k < 40; k++) { const a = (k + hash(k, 41) * .7) * 9, f = fr(a); if (underProw(a - 4) || underProw(a + 4)) continue;
        F.box(f.at(Rc + 10.2 * SR, 0, s * 20.9), sc(f.er, 1.6 + 1.4 * hash(k, 42)), sc(f.et, 3 + 6 * hash(k, 43)), sc(EZ, .5 + .6 * hash(k, 44)), tone(hash(k, 45) < .25 ? HC.redD : HC.gun), uvR, s > 0 ? 'z-' : 'z+'); }
      const NT = 660;
      for (let k = 0; k < NT; k++) { const a = (k + .5) / NT * 360; if (underProw(a)) continue; const f = fr(a), tall = k % 11 === 0 ? 1 : 0, sh = hash(k, 46) < .12 ? 1.4 : 0;
        F.box(f.at(Rc - (15.3 + sh) * SR, 0, s * (15.1 + tall * .5)), sc(f.er, (7.4 - sh) * SR), sc(f.et, .27), sc(EZ, 2.4 + tall * .5), tall ? HC.gun : HC.tooth, null, 'x+x-' + (s > 0 ? 'z-' : 'z+')); }
    }

    // ---- the prow. A dark backstop under the armour, the wall facing the hole, and the two ends
    const P3 = (st, r, z) => [Math.cos(st.a * deg) * r, Math.sin(st.a * deg) * r, z];
    const lowCast = (c, y) => { const low = clamp((-y - 30) / 110, 0, 1); return [c[0] * (1 - .22 * low), c[1] * (1 - .2 * low), c[2] * (1 + .04 * low)]; };
    for (let k = 0; k + 1 < PROW.length; k++) {
      const A = PROW[k], B = PROW[k + 1], fm = fr((A.a + B.a) / 2), dn = 1.4;
      for (const s of sides) { const O0 = P3(A, A.o, s * (A.zo - dn)), O1 = P3(B, B.o, s * (B.zo - dn)), R0 = P3(A, A.r, s * (A.zr - dn)), R1 = P3(B, B.r, s * (B.zr - dn)), I0 = P3(A, A.i, s * (A.zi - dn)), I1 = P3(B, B.i, s * (B.zi - dn));
        F.quad(O0, O1, R1, R0, HC.dark, Z4, [0, 0, s]); F.quad(R0, R1, I1, I0, HC.dark, Z4, [0, 0, s]); }
      { const a = P3(A, A.i, A.zi), b = P3(B, B.i, B.zi), c = P3(B, B.i, -B.zi), d = P3(A, A.i, -A.zi); F.quad(a, b, c, d, mulc(HC.gun, .7 + .3 * hash(k, 78)), [[k * .4, 0], [k * .4 + .4, 0], [k * .4 + .4, 1.6], [k * .4, 1.6]], sc(fm.er, -1)); }
    }
    for (const st of [PROW[0], PROW[PROW.length - 1]]) { const f = fr(st.a), h = sc(f.et, st === PROW[0] ? 1 : -1), pts = [P3(st, st.o, st.zo), P3(st, st.r, st.zr), P3(st, st.i, st.zi), P3(st, st.i, -st.zi), P3(st, st.r, -st.zr), P3(st, st.o, -st.zo)];
      for (let i = 1; i + 1 < pts.length; i++) F.tri(pts[0], pts[i], pts[i + 1], HC.gun, HC.gun, HC.gun, Z2, Z2, Z2, h); }

    // ---- its armour: long plates fanned from the keel's point, so every seam rakes down to the keel. Each facet
    // of the fan stands at its own height and tilts across its width, so it laps the next like a scale; along its
    // length it is two or three plates, the one nearer the keel uppermost. Thin red blades run between facets.
    // Plates carry raised panels and slatted vents sunk to the under-skin. The same on both faces.
    {
      const fan = (ph, d) => [PK[0] + Math.cos(ph * deg) * d, PK[1] + Math.sin(ph * deg) * d];
      const DM = new Map(), dmax = ph => { const key = Math.round(ph * 100); if (!DM.has(key)) { let d = 6; if (!prowAt(...fan(ph, d))[1]) d = 0; else while (d < 330 && prowAt(...fan(ph, d + 1))[1]) d += 1; DM.set(key, Math.max(0, d - .5)); } return DM.get(key); };
      // one run of a strip between rays pa and pb (lengths da, db), from t0 to t1 along each, at lifts la and lb over the face
      const piece = (pa, pb, da, db, ta0, tb0, ta1, tb1, la, lb, col, sid) => {
        const uo = sid * .37, va = .012 + (sid % 2) * .115, uvF = (ph, d) => [(d / 11 + uo) / REP, (ph === pa ? va : va + .11) / REP];
        const n = Math.max(1, Math.ceil(Math.max((ta1 - ta0) * da, (tb1 - tb0) * db) / 11)), pm = (pa + pb) / 2 * deg, ca = Math.cos(pa * deg), sa = Math.sin(pa * deg), cb = Math.cos(pb * deg), sb = Math.sin(pb * deg);
        for (const s of sides) {
          const P = (ph, d, l) => { const [x, y] = fan(ph, d); return [x, y, s * (prowAt(x, y)[0] + l)]; };
          for (let q = 0; q < n; q++) {
            const dA0 = lerp(ta0, ta1, q / n) * da, dA1 = lerp(ta0, ta1, (q + 1) / n) * da, dB0 = lerp(tb0, tb1, q / n) * db, dB1 = lerp(tb0, tb1, (q + 1) / n) * db;
            const A0 = P(pa, dA0, la), A1 = P(pa, dA1, la), B0 = P(pb, dB0, lb), B1 = P(pb, dB1, lb), A0d = P(pa, dA0, -1.3), A1d = P(pa, dA1, -1.3), B0d = P(pb, dB0, -1.3), B1d = P(pb, dB1, -1.3);
            const nn = V(B1[0] - A0[0], B1[1] - A0[1], B1[2] - A0[2]).cross(V(A1[0] - B0[0], A1[1] - B0[1], A1[2] - B0[2])).normalize(); if (nn.z * s < 0) nn.negate();
            const c = lowCast(col, A0[1]), wc = mulc(c, .5);
            F.quad(A0, B0, B1, A1, c, [uvF(pa, dA0), uvF(pb, dB0), uvF(pb, dB1), uvF(pa, dA1)], [0, 0, s], nn.toArray());
            F.quad(A0, A1, A1d, A0d, wc, Z4, [sa, -ca, 0]); F.quad(B0, B1, B1d, B0d, wc, Z4, [-sb, cb, 0]);
            if (q === 0) F.quad(A0, B0, B0d, A0d, wc, Z4, [-Math.cos(pm), -Math.sin(pm), 0]);
            if (q === n - 1) F.quad(A1, B1, B1d, A1d, wc, Z4, [Math.cos(pm), Math.sin(pm), 0]);
          }
        }
      };
      // [from, to (degrees round the keel, 63 along the stem to 180 along the bottom), height, tilt, colour]
      const FAC = [[62.4, 70.4, 3, -.9, 'gun'], [70.4, 72, 3.7, 0, 'red'], [72, 85, 2, 1.3, 'steel'], [85, 97.4, .9, 1.1, 'pale'], [97.4, 99.2, 2.5, 0, 'redD'], [99.2, 112, 1.7, 1, 'steel'],
        [112, 127, .7, 1.2, 'gun'], [127, 128.8, 2.3, 0, 'red'], [128.8, 146, 1.5, 1, 'steel'], [146, 162, .6, 1.3, 'pale'], [162, 179.4, 1.9, .8, 'gun']];
      FAC.forEach(([p0, p1, h, tilt, ck], fi) => {
        const thin = p1 - p0 < 3, ns = Math.max(1, Math.round((p1 - p0) / 2.3)), nb = thin ? 0 : 1 + (hash(fi, 1) > .45 ? 1 : 0), sk = thin ? 0 : (hash(fi, 5) - .5) * .14;
        const bt = nb === 0 ? [] : nb === 1 ? [.36 + .24 * hash(fi, 2)] : [.26 + .1 * hash(fi, 2), .58 + .16 * hash(fi, 3)];
        const cut = (j, w) => j < 0 ? .03 : j >= nb ? 1 : bt[j] + sk * (w - .5);
        for (let si = 0; si < ns; si++) {
          const wa = si / ns, wb = (si + 1) / ns, pa = lerp(p0, p1, wa), pb = lerp(p0, p1, wb), da = dmax(pa), db = dmax(pb); if (da < 12 || db < 12) continue;
          for (let j = 0; j <= nb; j++) {
            const ta0 = cut(j - 1, wa), ta1 = cut(j, wa), tb0 = cut(j - 1, wb), tb1 = cut(j, wb), up = .75 * (nb - j), la = h + tilt * wa + up, lb = h + tilt * wb + up, len = (ta1 - ta0) * da;
            const base = mulc(HC[ck], (.9 + .14 * hash(fi * 7 + j, 3)) * (.97 + .06 * hash(fi * 31 + si, j))), hs = hash(fi * 131 + si * 17 + j, 9), u0 = .14 + .5 * hash(fi * 131 + si * 17 + j, 10);
            const run = (a, b, da_, col) => { if (b - a > 1e-4) piece(pa, pb, da, db, lerp(ta0, ta1, a), lerp(tb0, tb1, a), lerp(ta0, ta1, b), lerp(tb0, tb1, b), la + da_, lb + da_, col, fi * 9 + si); };
            if ((fi === 2 || fi === 3) && j === nb) { run(0, .5, 0, base); run(.5, .56, .35, HC.red); run(.56, 1, 0, base); }      // a red band across the two main faces
            else if (!thin && len > 26 && la > 1.3 && hs < .3) {                                                               // a slatted vent
              const lv = 7.2 / len, nsl = 6; run(0, u0, 0, base);
              for (let e = 0; e < nsl; e++) { const a = u0 + lv * e / nsl, b = u0 + lv * (e + .62) / nsl, c = u0 + lv * (e + 1) / nsl; run(a, b, .15 - la, mulc(HC.dark, .6)); run(b, c, -.3, HC.gun); }
              run(u0 + lv, 1, 0, base);
            } else if (!thin && len > 30 && hs < .66) { const lu = (9 + 16 * hash(fi + si, 12)) / len; run(0, u0, 0, base); run(u0, u0 + lu, .4, mulc(hs < .5 ? HC.light : HC.gun, .92 + .1 * hs)); run(u0 + lu, 1, 0, base); }   // a raised panel
            else run(0, 1, 0, base);
          }
        }
      });
    }

    // ---- the stem: the prow's outer edge, the face the street looks up at. Its section is a blade down the middle
    // with a sharp keel line, a dark groove each side with lights sunk in it, and two bands of armour out to the
    // shoulder where the faces begin. Each band is cut into plates of its own lengths, and every plate stands
    // further out at its lower end than the next one's upper end, so they lap like scales. Some are red.
    {
      const n = PROW.length, OP = PROW.map(st => P3(st, st.o, 0)), gn = [], mt = [], cum = [0];
      for (let k = 0; k + 1 < n; k++) { const dx = OP[k + 1][0] - OP[k][0], dy = OP[k + 1][1] - OP[k][1], l = Math.hypot(dx, dy), f = fr((PROW[k].a + PROW[k + 1].a) / 2); let nx = dy / l, ny = -dx / l; if (nx * f.er[0] + ny * f.er[1] < 0) { nx = -nx; ny = -ny; } gn.push([nx, ny]); cum.push(cum[k] + l); }
      for (let k = 0; k < n; k++) { const a = gn[Math.max(0, k - 1)], b = gn[Math.min(n - 2, k)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1, c = Math.max(.6, (x * b[0] + y * b[1]) / l); mt.push([x / l / c, y / l / c]); }
      const ps = a => clamp(Math.min((38 - a) / 20, (a + 80) / 14), .25, 1);
      const SEC = [[0, 1], [3, .8], [1.8, .74], [5, .5], [3.4, .46], [3.4, .3], [5.6, .23], [9.5, 0]], BAND = [0, 0, 1, 1, 2, 3, 3];
      // sub-lengths of about 8 m along the whole edge, then each band's plates as runs of them
      const subs = []; for (let k = 0; k + 1 < n; k++) { const m = Math.max(1, Math.round((cum[k + 1] - cum[k]) / 8)); for (let j = 0; j < m; j++) subs.push([k, j / m, (j + 1) / m]); }
      const plates = [0, 1, 2, 3].map(b => { const out = []; let i = 0, id = 0; while (i < subs.length) { const len = b === 2 ? subs.length : b === 3 ? 4 + Math.floor(hash(id, 20 + b) * 5) : 2 + Math.floor(hash(id, 20 + b) * (b ? 4 : 3)); for (let j = 0; j < len && i < subs.length; j++, i++) out.push([id, j / len, (j + 1) / len]); id++; } return out; });
      const at = (k, u, i, s, es) => { const A = PROW[k], B = PROW[k + 1], a = lerp(A.a, B.a, u), e = SEC[i][0] * ps(a) * es, mx = lerp(mt[k][0], mt[k + 1][0], u), my = lerp(mt[k][1], mt[k + 1][1], u);
        return [lerp(OP[k][0], OP[k + 1][0], u) + mx * e, lerp(OP[k][1], OP[k + 1][1], u) + my * e, s * SEC[i][1] * lerp(A.zo, B.zo, u)]; };
      // how far out a band stands at the start (end = 0) or the end of sub-length g; a few are heavy collars right across the stem
      const collar = g => g % 6 === 2 && hash(Math.floor(g / 6), 77) < .7;
      const esAt = (g, b, end) => { const [, q0, q1] = plates[b][g], lap = b === 2 ? 0 : b === 3 ? .08 : .2; return (1 - lap + 2 * lap * (end ? q1 : q0)) * (collar(g) ? 1.24 : 1); };
      subs.forEach(([k, u0, u1], g) => {
        const A = PROW[k], B = PROW[k + 1], len = cum[k + 1] - cum[k], um = (u0 + u1) / 2, mx = lerp(mt[k][0], mt[k + 1][0], um), my = lerp(mt[k][1], mt[k + 1][1], um), zs = lerp(A.zo, B.zo, um);
        for (const s of sides) for (let i = 0; i < 7; i++) {
          const b = BAND[i], [id] = plates[b][g], e0 = esAt(g, b, 0), e1 = esAt(g, b, 1), en = g + 1 < subs.length ? esAt(g + 1, b, 0) : e1, h = hash(id, 30 + b), tn = (.88 + .22 * hash(id, 40 + b)) * (collar(g) ? .62 : 1);
          const col = i === 0 ? mulc(h < .18 ? HC.red : h < .6 ? HC.steel : HC.pale, tn) : i === 1 ? HC.dark : i === 2 ? mulc(h < .28 ? HC.redD : HC.gun, tn) : i === 3 ? HC.dark : i === 4 ? mulc(HC.dark, .55) : i === 5 ? mulc(HC.gun, tn) : mulc(h < .12 ? HC.red : h < .4 ? HC.light : HC.steel, tn);
          const de = SEC[i + 1][0] - SEC[i][0], dz = (SEC[i + 1][1] - SEC[i][1]) * zs, U0 = (cum[k] + u0 * len) / 12 / REP, U1 = (cum[k] + u1 * len) / 12 / REP, p = at(k, u0, i, s, e0), v0 = (.01 + i * .032) / REP;
          F.quad(p, at(k, u0, i + 1, s, e0), at(k, u1, i + 1, s, e1), at(k, u1, i, s, e1), lowCast(col, p[1]), [[U0, v0], [U0, v0 + .032 / REP], [U1, v0 + .032 / REP], [U1, v0]], [-mx * dz, -my * dz, s * de]);
          // the plate's lower end, standing proud of the next
          if (Math.abs(e1 - en) > 1e-3) { const sg = e1 > en ? 1 : -1, tx = (OP[k + 1][0] - OP[k][0]) * sg, ty = (OP[k + 1][1] - OP[k][1]) * sg; F.quad(at(k, u1, i, s, e1), at(k, u1, i + 1, s, e1), at(k, u1, i + 1, s, en), at(k, u1, i, s, en), lowCast(mulc(col, .5), p[1]), Z4, [tx, ty, 0]); }
        }
        // slatted vents let into some shoulder plates, and lights sunk in the groove: cold white, violet toward the keel
        const L = (i, f, u, lift) => { const a = at(k, u, i, 1, 1), b = at(k, u, i + 1, 1, 1); return s => [lerp(a[0], b[0], f) + mx * lift, lerp(a[1], b[1], f) + my * lift, s * (lerp(a[2], b[2], f) + lift * .6)]; };
        const [pid, pq0] = plates[0][g];
        if (hash(pid, 51) < .4 && pq0 > .2 && pq0 < .7) for (const s of sides) for (let e = 0; e < 4; e++) { const ua = lerp(u0, u1, .12 + e * .2), ub = lerp(u0, u1, .24 + e * .2); F.quad(L(0, .2, ua, .12)(s), L(0, .2, ub, .12)(s), L(0, .8, ub, .12)(s), L(0, .8, ua, .12)(s), mulc(HC.dark, .5), Z4, [mx, my, s]); }
        if (A.a <= 14 && hash(g, 71) < .45 && !collar(g)) for (const s of sides) { const ua = lerp(u0, u1, .44), ub = lerp(u0, u1, .56), low = clamp((-OP[k][1] - 70) / 60, 0, 1), c = lerp3(lin('#cfe0ff', .7), lin('#8f7dff', .95), low);
          LT.quad(L(4, .3, ua, .1)(s), L(4, .3, ub, .1)(s), L(4, .7, ub, .1)(s), L(4, .7, ua, .1)(s), c, Z4, [mx, my, 0]); }
      });
    }

    // ---- machinery at the hole's edge: tiers of thin decks standing into the hole, each over a darker block set
    // back under it, with posts between them and a few masts
    {
      const Rd = rng(1893), edge = []; for (let a = 36; a >= -60; a -= .5) { const [, , i] = prowSt(a); edge.push([Math.cos(a * deg) * i, Math.sin(a * deg) * i]); }
      const xiAt = y => { let b = edge[0]; for (const e of edge) if (Math.abs(e[1] - y) < Math.abs(b[1] - y)) b = e; return b[0]; };
      for (let y = 55, idx = 0; y > -58; idx++) {
        const gap = 2.3 + Rd() * 2, tier = Math.floor(idx / 3), xi = xiAt(y), L = 5 + 15 * hash(tier, 61) + 2 * Rd(), zh = 11 + 10 * hash(tier, 62) - Rd() * 1.5, th = .22 + Rd() * .3;
        F.box([xi - L / 2 + 3, y, 0], [L / 2 + 3, 0, 0], [0, th, 0], [0, 0, zh], tone(idx % 3 === 0 ? HC.pale : idx % 3 === 1 ? HC.steel : HC.gun, .08), uvR);
        F.box([xi - L * .35 + 3, y - gap / 2, 0], [L * .35 + 3, 0, 0], [0, gap / 2, 0], [0, 0, zh - 1.6 - Rd() * 2], tone(HC.dark, .12), uvR, 'y+y-');
        for (let e = 0; e < 6; e++) { const z = (Rd() - .5) * 2 * (zh - .5), x = xi - L + .5 + Rd() * L * .3; F.box([x, y - gap / 2, z], [.22 + Rd() * .5, 0, 0], [0, gap / 2, 0], [0, 0, .22 + Rd() * .6], tone(Rd() < .2 ? HC.red : HC.steel), null, 'y+y-'); }
        if (Rd() < .3) { const z = (Rd() - .5) * 2 * zh; F.rod([xi - L, y + .4, z], [xi - L - 4 - Rd() * 9, y + .4, z], .22, .1, 4, HC.gun); }
        y -= gap + th;
      }
    }

    // ---- machinery standing into the hole at 2 and 3 o'clock: stepped decks, each a block and a wider thin shelf
    const works = (a, r0, steps, dr, ht, hz, barrels) => {
      const f = fr(a);
      for (let k = 0; k < steps; k++) { const rc = r0 - (k + .5) * dr, t = ht * (1 - .14 * k), z = hz * (1 - .15 * k);
        F.box(f.at(rc, 0, 0), sc(f.er, dr / 2 + .4), sc(f.et, t), sc(EZ, z), tone(k % 2 ? HC.gun : HC.steel), uvR, 'x+');
        F.box(f.at(rc - dr / 2 + .5, 0, 0), sc(f.er, .5), sc(f.et, t + 2.6), sc(EZ, z + 2.4), tone(HC.light, .06), uvR);
        for (let e = 0; e < 7; e++) { const sd = R() < .5 ? -1 : 1, w = 1 + R() * 3; F.box(f.at(rc + (R() - .5) * dr * .6, (R() - .5) * 1.6 * t, sd * (z + .5)), sc(f.er, 1 + R() * 2), sc(f.et, w), sc(EZ, .6 + R() * 1.6), tone(R() < .25 ? HC.red : R() < .5 ? HC.pale : HC.gun), uvR, sd > 0 ? 'z-' : 'z+'); }
        for (const sd of sides) F.box(f.at(rc, sd * (t + .4), 0), sc(f.er, dr * .3), sc(f.et, .6), sc(EZ, z * .7), tone(HC.dark, .1), null, sd > 0 ? 'y-' : 'y+'); }
      const rin = r0 - steps * dr;
      for (let e = 0; e < barrels; e++) { const t = (e - (barrels - 1) / 2) * 12.5; F.rod(f.at(rin + 3, t, 0), f.at(rin - 17, t, 0), 5.4, 4.8, 14, tone(HC.steel), HC.dark, uvR); F.rod(f.at(rin - 17, t, 0), f.at(rin - 20, t, 0), 3.4, 3.4, 10, HC.dark, HC.dark); }
      for (let e = 0; e < 4; e++) { const t = (R() - .5) * ht * 1.4, z = (R() - .5) * hz; F.rod(f.at(rin + 2, t, z), f.at(rin - 5 - R() * 9, t, z), .35, .2, 5, HC.gun); }
    };
    works(31, Ri + 8, 5, 7, 15, 23, 0);
    works(3, Ri - 10, 5, 7, 19, 25, 2);
    works(-17, Ri - 22, 2, 6, 9, 20, 0);

    // ---- struts from the keel up to the ring's inner edge, across the lower corner of the hole
    for (const s of sides) for (let k = 0; k < 4; k++) {
      const a = [Math.cos((-55 - k * 3) * deg) * (Ri - 14), Math.sin((-55 - k * 3) * deg) * (Ri - 14), s * (15 - k * 2)], b = [Math.cos((-106 - k * 12) * deg) * (Ri + 1.5), Math.sin((-106 - k * 12) * deg) * (Ri + 1.5), s * (13 - k)];
      F.rod(a, b, 1.25, .9, 6, tone(k % 2 ? HC.steel : HC.gun), false, uvR);
      if (k) { const m0 = lerp3(a, b, .45), pa = [Math.cos((-55 - (k - 1) * 3) * deg) * (Ri - 14), Math.sin((-55 - (k - 1) * 3) * deg) * (Ri - 14), s * (15 - (k - 1) * 2)], pb = [Math.cos((-106 - (k - 1) * 12) * deg) * (Ri + 1.5), Math.sin((-106 - (k - 1) * 12) * deg) * (Ri + 1.5), s * (13 - k + 1)]; F.rod(m0, lerp3(pa, pb, .62), .6, .6, 5, HC.gun); }
    }

    // ---- engines low on the ring beside the keel: a block round the tube, a pair of drums out of each face and
    // a pair slung under it; and the small pod at 9 o'clock with its own pair
    const glow = lin('#7f9fd8', .32);
    { const f = fr(-106);
      F.box(f.at(Rc + 2, 0, 0), sc(f.er, 34.5), sc(f.et, 12), sc(EZ, 26.5), tone(HC.gun, .05), uvR);
      F.box(f.at(Rc + 2, 0, 0), sc(f.er, 36.5), sc(f.et, 6), sc(EZ, 28.5), tone(HC.steel, .05), uvR);
      F.box(f.at(Rc + 2, 0, 0), sc(f.er, 28), sc(f.et, 15), sc(EZ, 22), tone(HC.redD, .05), uvR);
      for (const s of sides) for (const dr of [-11, 11]) { F.rod(f.at(Rc + 2 + dr, 0, s * 26), f.at(Rc + 2 + dr, 0, s * 36), 7.4, 6.6, 18, tone(HC.steel, .05), false, uvR); F.rod(f.at(Rc + 2 + dr, 0, s * 33), f.at(Rc + 2 + dr, 0, s * 36.2), 5.4, 5.4, 16, HC.dark, HC.dark); F.rod(f.at(Rc + 2 + dr, 0, s * 31), f.at(Rc + 2 + dr, 0, s * 33.4), 8.1, 8.1, 18, HC.gun);
        LT.rod(f.at(Rc + 2 + dr, 0, s * 35.2), f.at(Rc + 2 + dr, 0, s * 35.6), 3.6, 3.6, 14, glow, glow); }
      for (const s of sides) { F.rod(f.at(Ro + 4, 6, s * 9.5), f.at(Ro + 4, -30, s * 9.5), 6.4, 5.6, 16, tone(HC.steel, .05), false, uvR); F.rod(f.at(Ro + 4, -27, s * 9.5), f.at(Ro + 4, -30.2, s * 9.5), 4.5, 4.5, 14, HC.dark, HC.dark); F.rod(f.at(Ro + 4, -14, s * 9.5), f.at(Ro + 4, -16.4, s * 9.5), 7, 7, 16, HC.gun);
        LT.rod(f.at(Ro + 4, -29.2, s * 9.5), f.at(Ro + 4, -29.6, s * 9.5), 3, 3, 12, glow, glow); }
      F.box(f.at(Ro + 4, -2, 0), sc(f.er, 7), sc(f.et, 9), sc(EZ, 17.5), tone(HC.gun, .05), uvR); }
    { const f = fr(180);
      F.box(f.at(Rc + 8, 0, 0), sc(f.er, 25), sc(f.et, 6.5), sc(EZ, 25.6), tone(HC.gun, .05), uvR);
      F.box(f.at(Ro + 1.5, 0, 0), sc(f.er, 2.6), sc(f.et, 9.5), sc(EZ, 12), tone(HC.steel, .05), uvR);
      for (const s of sides) { F.rod(f.at(Ro + 3, 0, s * 5.4), f.at(Ro + 10, 0, s * 5.4), 3.4, 3, 14, tone(HC.pale, .05), HC.dark, uvR); F.rod(f.at(Rc + 10, 0, s * 25), f.at(Rc + 10, 0, s * 31), 3.8, 3.4, 14, tone(HC.pale, .05), HC.dark, uvR); } }

    // ---- the emitter, let into the prow's bottom edge just behind the keel's point: a collar and the lens
    const EM = [94, -154.6];
    F.rod([EM[0], EM[1] + 3, 0], [EM[0], EM[1] - 2.2, 0], 5.6, 5, 20, HC.gun, HC.dark); F.rod([EM[0], EM[1] - 2.2, 0], [EM[0], EM[1] - 2.8, 0], 3.8, 3.8, 16, HC.dark);
    LT.rod([EM[0], EM[1] - 2.3, 0], [EM[0], EM[1] - 2.45, 0], 3.2, 3.2, 16, lin('#c9fff0', 1.3), lin('#c9fff0', 1.3));

    const hull = F.mesh(hullMat(turn)); hull.receiveShadow = true; hull.name = 'Q-ship hull';   // its own shadow falls far outside the lit street: the scene lays the shade under it
    const lamps = LT.mesh(new T.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, fog: false }));
    g.add(hull, lamps);
    S.up(t => { turn.value.x = t; });
    g.userData = { bottom: -(Ro + 7), emit: [EM[0], EM[1] - 2.8, 0], outer: Ro, R: Rc, inner: Ri, keel: [PK[0], PK[1], 0], tris: F.tris + LT.tris };
    return g;
  }

  // a soft round sprite with its shape in its alpha, for dust and cloud drawn over the picture (not added to it)
  let softT = null;
  const softTex = () => softT || (softT = K.tex(K.cv(64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })));

  // ---------------------------------------------------------------- lightning under the ship
  // Pale arcs crackle from the keel and the lower rim toward the roofs. Each is a jagged path with a few forks, drawn
  // once as crossed ribbons; they are sorted into six sets and each tick of a twelfth of a second shows at most
  // three of them, so nothing is rebuilt. A turquoise-white glow hangs where they strike. from: [x, y, z, length] in
  // the ship's own frame.
  function arcs(S, q, pairs) {
    const R = rng(1881), ax = V(1, 0, 0), NS = 8, sets = Array.from({ length: NS }, () => []), ends = [];
    const seg = (P, a, b, w, k) => { const d = b.clone().sub(a), s = V().crossVectors(d, ax); if (s.lengthSq() < 1e-6) s.set(0, 0, 1); s.normalize().multiplyScalar(w); const u = V().crossVectors(d, s).normalize().multiplyScalar(w);
      for (const e of k < 1 ? [s] : [s, u]) { const p = [a.clone().sub(e), a.clone().add(e), b.clone().add(e), b.clone().sub(e)]; for (const i of [0, 1, 2, 0, 2, 3]) P.push(p[i].x, p[i].y, p[i].z, k); } };
    // a jagged path from a to b; depth: how many more times it may fork
    const bolt = (P, a, b, n, amp, w, k, depth) => {
      const dir = b.clone().sub(a), L = dir.length(); dir.normalize();
      const e1 = V().crossVectors(dir, Math.abs(dir.x) > .9 ? V(0, 1, 0) : ax).normalize(), e2 = V().crossVectors(dir, e1);
      let pts = [a, b];
      for (let l = 0; l < n; l++) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const d = pts[i - 1].distanceTo(pts[i]), m = pts[i - 1].clone().lerp(pts[i], .35 + R() * .3); m.addScaledVector(e1, (R() - .5) * d * amp).addScaledVector(e2, (R() - .5) * d * amp); o.push(m, pts[i]); } pts = o; }
      for (let i = 1; i < pts.length; i++) { seg(P, pts[i - 1], pts[i], w * (1 - .6 * i / pts.length), k);
        if (depth > 0 && i > 1 && R() < .3) { const fl = L * (.16 + R() * .3), end = pts[i].clone().addScaledVector(dir, fl * .75).addScaledVector(e1, (R() - .5) * fl * 1.5).addScaledVector(e2, (R() - .5) * fl * 1.5); bolt(P, pts[i], end, depth > 1 ? 3 : 2, .5, w * .55, k * .6, depth - 1); } }
    };
    pairs.forEach(([a, b], i) => { ends.push(b.x, b.y, b.z); bolt(sets[i % NS], a, b, 4, .42, .1, 1, 2); });
    // all the sets in one mesh; each vertex knows its set, and the shader throws away the sets that are dark
    const lit = { value: new Float32Array(NS) }, pos = [], col = [], sid = [];
    sets.forEach((P, k) => { for (let i = 0; i < P.length; i += 4) { pos.push(P[i], P[i + 1], P[i + 2]); col.push(P[i + 3], P[i + 3], P[i + 3]); sid.push(k); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('sid', new T.Float32BufferAttribute(sid, 1));
    const mat = new T.MeshBasicMaterial({ color: '#c4ecf8', vertexColors: true, transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    mat.onBeforeCompile = sh => { sh.uniforms.uLit = lit; sh.vertexShader = `attribute float sid; uniform float uLit[ ${NS} ];\n` + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n if ( uLit[ int( sid + .5 ) ] < .5 ) gl_Position = vec4( 2., 2., 2., 1. );'); };
    mat.customProgramCacheKey = () => 'village-arcs';
    const mesh = new T.Mesh(g, mat); mesh.userData.dynamic = true; mesh.renderOrder = 3; mesh.frustumCulled = false; q.add(mesh);
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(ends, 3)); gg.computeBoundingSphere();
    const gm = new T.PointsMaterial({ map: K.dotTex, color: '#8ff2e6', size: 46, transparent: true, opacity: .06, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    const glow = new T.Points(gg, gm); glow.userData.dynamic = true; q.add(glow);
    const lamp = new T.PointLight('#a9fff0', 1, 70, 1.6); lamp.position.copy(pairs[0][0]).lerp(pairs[0][1], .8); q.add(lamp);
    let last = -1;
    S.up(t => {
      const k = Math.floor(t * 6); if (k === last) return; last = k;
      let n = 0;
      for (let i = 0; i < NS; i++) { const on = hash(k, i * 3.1) > .6 && n < 3; lit.value[i] = on ? 1 : 0; if (on) n++; }
      gm.opacity = .03 + .03 * n * (.6 + .4 * hash(k, 9)); lamp.intensity = .4 + .7 * n;
    });
    return mesh;
  }

  // Where the arcs strike, the roofs come apart: dark grit and scraps lift off them and drift up toward the hull,
  // through slow puffs of dust; and a flock wheels far under the ship, for its size. One cloud of points that stand
  // still: the shader carries each one up its own path, or round the flock's centre. birds: [x, y, z] of that centre.
  function roofDebris(S, pts, birds) {
    const R = rng(1883), tm = { value: 0 }, pos = [], seed = [], col = [], grit = lin('#1f1c1a'), dust = lin('#7f7c77'), wing = lin('#15171a');
    for (const p of pts) {
      for (let i = 0; i < 22; i++) { const a = R() * 6.283, r = R() * 8; pos.push(p.x + Math.cos(a) * r, p.y + .3, p.z + Math.sin(a) * r); seed.push(R(), R(), .4 + R(), 0); col.push(...grit); }
      for (let i = 0; i < 3; i++) { const a = R() * 6.283, r = R() * 6; pos.push(p.x + Math.cos(a) * r, p.y + 1, p.z + Math.sin(a) * r); seed.push(R(), R(), .3 + R() * .35, 1); col.push(...dust); }
    }
    for (let i = 0; i < 46; i++) { const a = R() * 6.283, r = 14 + R() * 44; pos.push(birds[0] + Math.cos(a) * r, birds[1] + (R() - .5) * 16, birds[2] + Math.sin(a) * r); seed.push(R(), R(), 1, 2); col.push(...wing); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new T.Float32BufferAttribute(seed, 4)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeBoundingSphere(); g.boundingSphere.radius += 60;
    const m = new T.PointsMaterial({ map: softTex(), size: .7, vertexColors: true, transparent: true, depthWrite: false, fog: false });
    m.onBeforeCompile = sh => { sh.uniforms.uT = tm; sh.uniforms.uC = { value: V(...birds) };
      sh.vertexShader = 'attribute vec4 seed; uniform float uT; uniform vec3 uC; varying float vF;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; float ph = fract( uT * ( .03 + .05 * seed.x ) + seed.y ), vS = 1.; vF = 1.;
        if ( seed.w < 1.5 ) { transformed.y += ph * 36. * seed.z; transformed.xz += vec2( sin( seed.y * 40. + ph * 3. ), cos( seed.x * 40. + ph * 2. ) ) * ph * 8.; vF = sin( ph * 3.1416 ) * mix( 1., .2, seed.w ); vS = mix( 1., 24., seed.w ); }
        else { float a = uT * .11, c = cos( a ), s = sin( a ); vec2 d = transformed.xz - uC.xz; transformed.xz = uC.xz + vec2( c * d.x - s * d.y, s * d.x + c * d.y ); transformed.y += sin( uT * .7 + seed.x * 30. ) * 1.5; vS = 1.4; }`)
        .replace('#include <fog_vertex>', 'gl_PointSize *= vS;\n#include <fog_vertex>');
      sh.fragmentShader = 'varying float vF;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vF;'); };
    m.customProgramCacheKey = () => 'village-roof-debris';
    const pt = new T.Points(g, m); pt.userData.dynamic = true; pt.name = 'Roof debris'; S.add(pt);
    S.up(t => { tm.value = t; });
  }

  // a blue street banner (blank event-style lettering, no real artwork), and a ONE WAY sign
  let bannerT = null, oneWayT = null;
  function bannerTex() {
    return bannerT || (bannerT = K.tex(K.cv(96, 240, g => {
      const gr = g.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, '#3d68b0'); gr.addColorStop(1, '#203e78'); g.fillStyle = gr; g.fillRect(0, 0, 96, 240);
      g.fillStyle = 'rgba(235,242,255,.85)'; g.fillRect(14, 28, 68, 7); g.fillRect(20, 42, 56, 7); g.fillRect(24, 56, 48, 4);
      g.fillStyle = '#9fd0ff'; g.beginPath(); g.arc(48, 150, 26, 0, 2 * Math.PI); g.fill(); g.fillStyle = '#16294f'; g.fillRect(0, 196, 96, 44);
    })));
  }
  function oneWayTex() {
    return oneWayT || (oneWayT = K.tex(K.cv(240, 84, g => {
      g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 240, 84); g.fillStyle = '#111'; g.fillRect(4, 4, 232, 76); g.fillStyle = '#f4f4f0';
      g.beginPath(); g.moveTo(14, 42); g.lineTo(50, 14); g.lineTo(50, 30); g.lineTo(226, 30); g.lineTo(226, 54); g.lineTo(50, 54); g.lineTo(50, 70); g.closePath(); g.fill();
      g.fillStyle = '#111'; g.font = 'bold 22px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ONE WAY', 140, 43);
    })));
  }
  // ---------------------------------------------------------------- the beam
  // A narrow column of cold light from the emitter to the roadway: thin enough to see the street through, thick with
  // motes that sink down it, and a small pool where it lands. level(): 0..1, idle to full (the descent).
  function beam(S, x, y0, z, top) {
    const h = top - y0, grp = new T.Group(); grp.position.set(x, y0, z); grp.name = 'beam'; grp.userData.dynamic = true;
    const add = (col, op) => new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    // the shaft: a core and a sheath in one mesh, each one's strength carried in its vertex colour
    const shaft = new Faces(), seg = 20;
    for (const [r0, r1, col, op] of [[.75, .55, '#dcffee', .095], [2.1, 1.5, '#8fe6c0', .04], [3.6, 2.3, '#6fcfae', .016]])
      for (let i = 0; i < seg; i++) { const p = (j, r, y) => { const q = j / seg * 2 * PI; return [Math.cos(q) * r, y, Math.sin(q) * r]; }; shaft.quad(p(i, r0, 0), p(i + 1, r0, 0), p(i + 1, r1, h), p(i, r1, h), lin(col, op)); }
    // the pool on the road, in the same mesh
    for (let i = 0; i < 24; i++) { const p = (j, r) => { const q = j / 24 * 2 * PI; return [Math.cos(q) * r, .2, Math.sin(q) * r]; }, c0 = lin('#8fe8c2', .16), c1 = lin('#8fe8c2', 0); shaft.tri([0, .2, 0], p(i, 3.6), p(i + 1, 3.6), c0, c1, c1, Z2, Z2, Z2, [0, 1, 0]); }
    const shaftM = add('#ffffff', 1); shaftM.vertexColors = true; grp.add(shaft.mesh(shaftM));
    // motes: one still cloud the height of the beam, drawn twice end to end and slid down, so nothing is moved point by point
    const n = 520, pos = [], R = rng(18);
    for (let i = 0; i < n; i++) { const a = R() * 6.283, r = .15 + R() * R() * 2.3; pos.push(Math.cos(a) * r, R() * h, Math.sin(a) * r); }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); pg.boundingSphere = new T.Sphere(V(0, h / 2, 0), h);
    const pm = new T.PointsMaterial({ map: K.dotTex, color: '#c9f7e2', size: .42, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false });
    const motes = [new T.Points(pg, pm), new T.Points(pg, pm)]; grp.add(...motes);
    const Lg = new T.PointLight('#9ff0cc', 1, 26, 1.6); Lg.position.y = 2.5; grp.add(Lg);
    const Le = new T.PointLight('#a8f2d2', 2, 40, 1.4); Le.position.y = h - 2.5; grp.add(Le);
    S.add(grp);
    let level = .35;
    S.up(t => {
      const f = (.9 + .1 * Math.sin(t * 9) * Math.sin(t * 3.1)) * (.3 + .7 * level), s = (t * (1.5 + 2 * level)) % h;
      shaftM.opacity = f;
      motes[0].position.y = -s; motes[1].position.y = h - s; motes[0].rotation.y = motes[1].rotation.y = t * .5; pm.opacity = .25 + .35 * level;
      Lg.intensity = .5 + 1.3 * level * f; Le.intensity = 1.2 + 1.2 * level;
    });
    grp.userData.level = v => { level = v; };
    return grp;
  }

  // ---------------------------------------------------------------- dust round the ship
  // The ship draws the street's dust and litter up to it: a twisting updraft that climbs between the housefronts to the
  // emitter (H up), low dust banks along the street under it, and haze hanging against its lower rim and keel so they
  // sit back in the air. Every cloud is still points in a turning or sliding group.
  function shipDust(S, q, at, F, H) {
    const R = rng(1804), dust = new T.Color('#cdbfa6'), smoke = K.smokeTex || K.dotTex;
    const cloud = (parent, list, o) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list, 3)); g.computeBoundingSphere(); const m = new T.Points(g, new T.PointsMaterial({ transparent: true, depthWrite: false, ...o })); parent.add(m); return m; };
    const foot = at(F[0], 0, F[1]), col = new T.Group(); col.position.set(foot[0], 0, foot[2]); col.userData.dynamic = true; S.add(col);
    // the updraft: a helix of dust, inside the roadway, drawn twice end to end and slid up; litter rides in it
    const up = [], bits = new Faces(), tones = ['#3e3d3c', '#5b5852', '#8a5644', '#a39d90', '#e8e2d2'].map(c => lin(c));
    for (let i = 0; i < 520; i++) { const u = R(), a = u * 9 + R() * 6.283, r = .4 + R() * (1.2 + 2.4 * u); up.push(Math.cos(a) * r, u * H, Math.sin(a) * r); }
    const upM = { map: K.dotTex, color: dust, size: .8, opacity: .5 }, lifts = [cloud(col, up, upM), cloud(col, up, upM)];
    for (let i = 0; i < 44; i++) { const u = R(), a = u * 7 + R() * 6.283, r = .8 + R() * 2.6, k = .12 + R() * .4, flat = i % 5 === 4, o = [Math.cos(a) * r, 2 + u * (H - 4), Math.sin(a) * r], e = new T.Euler(R() * 6, R() * 6, R() * 6), ax = [[k, 0, 0], [0, k * (flat ? .06 : .45), 0], [0, 0, k * .8]].map(v => V(...v).applyEuler(e).toArray()); bits.box(o, ax[0], ax[1], ax[2], tones[i % 5]); }
    const litter = bits.mesh(std('#ffffff', .9, 0, { vertexColors: true })); col.add(litter);
    // haze against the lower rim and the keel (in the ship's own frame), dust banks in the street below
    const haze = [], bank = [], Ro = q.userData.outer / q.scale.x;
    for (let i = 0; i < 16; i++) { const a = (-165 + R() * 85) * deg, r = Ro - 40 + R() * 70; haze.push(Math.cos(a) * r, Math.sin(a) * r, (R() - .5) * 70); }
    for (let i = 0; i < 14; i++) haze.push((R() - .4) * Ro * 2, Ro * (.25 + R() * .7), (i % 2 ? 1 : -1) * (34 + R() * 40));   // and thin cloud across the upper hull
    cloud(q, haze, { map: softTex(), color: '#8b939c', size: 300, opacity: .08, fog: false });
    for (let i = 0; i < 26; i++) bank.push(...at(F[0] + (R() - .5) * 12, 3 + R() * 10, F[1] - 90 + R() * 150));
    cloud(S, bank, { map: smoke, color: '#8f8c86', size: 48, opacity: .04 });
    S.up(t => { const s = (t * 1.6) % H; lifts[0].position.y = s; lifts[1].position.y = s - H; col.rotation.y = t * .22; litter.position.y = 1.2 * Math.sin(t * .4); });
  }

  // ---------------------------------------------------------------- street trees
  // The trees round the corner, in place of the city's faceted ones (this scene only): a bent trunk, limbs and forks,
  // and a crown of leaf sprays on cards whose normals follow the crown, so it shades as one soft mass. Near ones get
  // the full tree; further ones fewer, larger sprays. Two meshes in all.
  let leafT = null;
  function leafTex() {
    return leafT || (leafT = (() => { const t = K.tex(K.cv(256, 256, g => {
      const R = rng(52); g.clearRect(0, 0, 256, 256);
      // twigs, then leaves in loose sprays, darker ones first
      g.strokeStyle = 'rgba(70,62,50,1)'; g.lineWidth = 2.5; for (let i = 0; i < 7; i++) { const a = R() * 6.283; g.beginPath(); g.moveTo(128, 128); g.quadraticCurveTo(128 + Math.cos(a) * 50 + (R() - .5) * 40, 128 + Math.sin(a) * 50 + (R() - .5) * 40, 128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); g.stroke(); }
      for (let i = 0; i < 300; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, v = (i < 110 ? .52 : i < 220 ? .78 : 1) * (.85 + R() * .3);
        g.fillStyle = rgba(168 * v, 196 * v, 138 * v); g.save(); g.translate(x, y); g.rotate(R() * 6.283); g.beginPath(); g.ellipse(0, 0, 9 + R() * 6, 4.2 + R() * 2.6, 0, 0, 2 * PI); g.fill(); g.restore(); }
    })); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t; })());
  }
  const KIND = { platanus: [1.2, 1.15, '#55703f'], gleditsia: [1.1, 1.03, '#74893f'], pyrus: [.78, 1.02, '#476437'], zelkova: [1.1, .94, '#516b40'], tilia: [.94, 1.09, '#4f6a3c'], ginkgo: [.7, 1.2, '#6f8a42'], styphnolobium: [1.05, .96, '#5b7740'], ulmus: [1.12, 1.03, '#526c3d'], quercus: [1.15, 1.05, '#4c6638'] };
  // list: [x, z, trunk diameter (inches), genus, distance from the opening camera]
  function streetTrees(S, list) {
    const B = new Faces(), L = new Faces(), up = V(0, 1, 0);
    for (const [x, z, dbh, genus, dist] of list) {
      const r = rng(Math.round(x * 31 + z * 17) + 9), [w, hk, leaf] = KIND[genus] || [.92, .98, '#566f44'], near = dist < 70, mid = dist < 135;
      const rad = Math.max(.07, dbh * .0127), span = clamp(.88 + Math.pow(dbh, .75) * .36, 1.3, 6.45) * w, trunk = clamp(1.82 + dbh * .092, 2.1, 5.35), crown = clamp(1.04 + dbh * .262, 1.9, 10.46) * hk * (.91 + .18 * r());
      const bark = mulc(lin(['#4c4138', '#5a4c40', '#3f3832'][r() * 3 | 0]), .8 + r() * .4), tint = lin(leaf);
      // trunk in two lengths with a bend, then a leader, limbs and (near) forks
      const t0 = [x, 0, z], t1 = [x + (r() - .5) * .3, trunk * .55, z + (r() - .5) * .3], t2 = [x + (r() - .5) * .5, trunk, z + (r() - .5) * .5], ks = near ? 7 : mid ? 5 : 4;
      B.rod(t0, t1, rad * 1.35, rad, ks, bark); B.rod(t1, t2, rad, rad * .85, ks, bark);
      const top = [t2[0] + (r() - .5) * span * .3, trunk + crown * .8, t2[2] + (r() - .5) * span * .3]; B.rod(t2, top, rad * .8, rad * .12, near ? 5 : 3, bark);
      const tips = [top], nl = near ? 6 : mid ? 4 : 2, rot = r() * 6.283;
      for (let i = 0; i < nl; i++) { const a = rot + i * 6.283 / nl + r() * .5, reach = (.5 + r() * .3) * span, base = [lerp(t2[0], top[0], .25 * i / nl), trunk + crown * .2 * i / nl, lerp(t2[2], top[2], .25 * i / nl)], end = [x + Math.cos(a) * reach, trunk + crown * (.35 + r() * .35), z + Math.sin(a) * reach];
        if (near) { const m = [lerp(base[0], end[0], .55), lerp(base[1], end[1], .42), lerp(base[2], end[2], .55)]; B.rod(base, m, rad * .55, rad * .36, 5, bark); B.rod(m, end, rad * .36, rad * .1, 4, bark);
          for (const s of sides) { const fk = [end[0] + Math.cos(a + s) * span * .3, end[1] + crown * (.1 + r() * .25), end[2] + Math.sin(a + s) * span * .3]; B.rod(m, fk, rad * .2, rad * .06, 3, bark); tips.push(fk); } }
        else B.rod(base, end, rad * .5, rad * .1, 3, bark);
        tips.push(end); }
      // the crown: sprays at the branch ends and through an egg round them
      const c = V(x, trunk + crown * .52, z), n = near ? 150 : mid ? 58 : 24, size = span * (near ? .36 : mid ? .52 : .78);
      for (let i = 0; i < n; i++) {
        let p, d;
        if (i < tips.length * 2) { const tp = tips[i % tips.length]; p = V(tp[0] + (r() - .5) * span * .3, tp[1] + (r() - .3) * span * .3, tp[2] + (r() - .5) * span * .3); d = p.clone().sub(c).normalize(); }
        else { d = V(r() - .5, r() * 1.25 - .42, r() - .5).normalize(); const k = .5 + .5 * Math.pow(r(), .6); p = c.clone().add(V(d.x * span, d.y * crown * .56, d.z * span).multiplyScalar(k)); }
        const k = clamp(p.clone().sub(c).length() / Math.max(span, crown * .5), 0, 1), nn = V(d.x + (r() - .5) * 1.1, d.y + (r() - .5) * 1.1 + .25, d.z + (r() - .5) * 1.1).normalize();
        const e1 = V().crossVectors(nn, Math.abs(nn.y) > .9 ? V(1, 0, 0) : up).normalize(), e2 = V().crossVectors(nn, e1), s = size * (.75 + r() * .6), ang = r() * 6.283;
        const a1 = e1.clone().multiplyScalar(Math.cos(ang) * s).addScaledVector(e2, Math.sin(ang) * s), a2 = e1.clone().multiplyScalar(-Math.sin(ang) * s).addScaledVector(e2, Math.cos(ang) * s);
        const P = (i, j) => [p.x + a1.x * i + a2.x * j, p.y + a1.y * i + a2.y * j, p.z + a1.z * i + a2.z * j], shade = lerp(.42, 1.08, k) * lerp(.7, 1.12, .5 + .5 * d.y) * (.84 + r() * .32), cl = mulc(tint, shade);
        const nv = V(d.x, d.y * .8 + .45, d.z).normalize().toArray();
        L.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), cl, [[0, 0], [1, 0], [1, 1], [0, 1]], null, nv);
      }
    }
    const leafM = std('#ffffff', .8, 0, { map: leafTex(), alphaTest: .45, side: T.DoubleSide, vertexColors: true });
    // both faces of a spray take the crown's normal (the default turns it over on the back face, which goes black)
    leafM.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );'); };
    leafM.customProgramCacheKey = () => 'village-leaf';
    const bm = B.mesh(std('#ffffff', .95, 0, { vertexColors: true })), lm = L.mesh(leafM);
    for (const m of [bm, lm]) { m.castShadow = m.receiveShadow = true; m.userData.dynamic = true; m.userData.noContact = true; S.add(m); }
    bm.name = 'Street trees (wood)'; lm.name = 'Street trees (leaves)';
    return { wood: B.tris, leaves: L.tris };
  }
  // ---------------------------------------------------------------- the scene
  SC.village.data = 'sanctum';
  SC.village.build = async function (S, D) {
    S.camPlanned = true;
    const Sx = SANCTUM.site(D), st = Sx.st, ry = Math.atan2(-Sx.t[1], Sx.t[0]);
    await SC._h.pause();
    // Thompson Street's centreline (u, measured on the road polygons) and the heroes' line on Bleecker at its corner.
    // The ship hangs over the middle of that roadway (kerbs at u 147.75 and 155.5), up the street
    // at v = RV, far enough back that its whole front reads from the corner: the emitter at the bottom of the ring is over the centreline there.
    const TU = 151.75, RV = 230, FRONT = 150;
    S.streetCut = [[...st(45, 0, Sx.frontN - 2.5).filter((_, i) => i !== 1), 6], [...st(172, 0, 0).filter((_, i) => i !== 1), 34], [...st(TU, 0, 40).filter((_, i) => i !== 1), 26]];
    // The city's own street trees within 210 m of the opening camera are left out (a cut the width of a tree pit
    // each) and planted again below from this scene's own.
    const eye0 = st(TU, 0, 13), ownTrees = [];
    { const cuts = S.streetCut.slice(), tr = D.tr || [];
      for (let i = 0; i < tr.length; i += 4) { const x = tr[i] / 10, z = tr[i + 1] / 10, d = Math.hypot(x - eye0[0], z - eye0[2]);
        if (d < 300 && !cuts.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r)) { S.streetCut.push([x, z, 2.2]); ownTrees.push([x, z, clamp(tr[i + 2] || 5, 1, 72), (D.trg?.[tr[i + 3]] || '').toLowerCase(), d]); } } }
    const B = await SC._h.baseA(S, D, 'village18', { filter: (x, z) => Sx.keepStreet(x, z), shadow: 330, at: st(150, 0, 0) });
    await SC._h.pause();
    // Bleecker Street and Washington Square are the city's own (districts/greenwich.js); the stretch under the ship is left
    // clear for this scene's wrecks. The Sanctum comes from the MCU registry.
    const under = st(172, 0, 0), thom = st(TU, 0, 55), low = st(TU, 0, RV);
    K.districts.use(S, D, 'greenwich', { without: ['traffic', 'crowd'], clear: [[under[0], under[2], 60], [thom[0], thom[2], 50], [low[0], low[2], 45]] });
    Sx.windowDisc = (MCU.sanctum.place(S, D, { glow: .15 }) || {}).windowDisc;
    const A = SANCTUM.kit(S), R = rng(2018);
    // The city's block model leaves one bare party wall facing the opening view (a plain red plane above its lower
    // neighbour, 30 m long and 16 m high): it gets brick courses, four rows of windows and a coping, a hand's width in front.
    { const n = V(.84, 0, .54).normalize(), tt = V(-.54, 0, .84).normalize(), o = V(72.3, 0, 46.5).addScaledVector(n, .14), a0 = -21.3, a1 = 8.3, hh = 16.4;
      const wt = K.tex(K.cv(1024, 512, g => { const Rb = rng(77); g.fillStyle = '#8c4034'; g.fillRect(0, 0, 1024, 512);
        for (let y = 0; y < 512; y += 5) for (let x = (y / 5 % 2) * 8 - 8; x < 1024; x += 16) { const v = .86 + Rb() * .28; g.fillStyle = rgba(140 * v, 64 * v, 52 * v); g.fillRect(x + .5, y + .5, 15, 4); }
        for (let i = 0; i < 40; i++) { const x = Rb() * 1024, w = 4 + Rb() * 14, gr = g.createLinearGradient(0, 0, 0, 200 + Rb() * 300); gr.addColorStop(0, 'rgba(30,22,20,.28)'); gr.addColorStop(1, 'rgba(30,22,20,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, 512); }
        for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { if ((r * 9 + c) % 7 === 3) continue; const x = 60 + c * 106, y = 52 + r * 112;
          g.fillStyle = '#d9d0bd'; g.fillRect(x - 5, y - 9, 50, 8); g.fillRect(x - 6, y + 62, 52, 6); g.fillStyle = '#e4dccb'; g.fillRect(x - 2, y - 2, 44, 66);
          g.fillStyle = Rb() < .2 ? '#6b6250' : '#1c2229'; g.fillRect(x + 1, y + 1, 38, 29); g.fillRect(x + 1, y + 33, 38, 28); g.fillStyle = 'rgba(160,180,200,.12)'; g.fillRect(x + 1, y + 1, 38, 10); }
        g.fillStyle = '#cfc6b3'; g.fillRect(0, 0, 1024, 12); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 12, 1024, 3); }));
      const wf = new Faces(), P = (a, y) => [o.x + tt.x * a, y, o.z + tt.z * a];
      wf.quad(P(a0, 0), P(a1, 0), P(a1, hh), P(a0, hh), [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], n.toArray());
      const wm = wf.mesh(std('#ffffff', .9, 0, { map: wt, vertexColors: true })); wm.receiveShadow = true; wm.name = 'Party wall'; S.add(wm); }

    await SC._h.pause();
    // --- the ship: 590 m across, upright over the middle of the roadway, turned so the prow (its front) points down
    // the street, straight at the corner where Strange and Tony come round and look up; the ring runs back up the
    // street behind it. The emitter, in the prow's bottom edge behind the keel's point, is over the centreline at
    // v = RV, so the ring's centre is far up the street at SV. CLEAR is the height of the hull's lowest point.
    const CLEAR = 85, SCALE = 1.9;
    hullTex(); await SC._h.pause();
    const q = qship(S), EM = q.userData.emit, SV = RV + EM[0] * SCALE; q.scale.setScalar(SCALE); for (const k of ['bottom', 'outer', 'R', 'inner']) q.userData[k] *= SCALE;
    const qc = st(TU, CLEAR - q.userData.bottom, SV), emitY = qc[1] + EM[1] * SCALE;
    q.position.set(...qc); q.rotation.set(0, ry - half, 0, 'YXZ'); S.add(q); q.updateMatrixWorld(true);
    S.up(t => { q.position.y = qc[1] + Math.sin(t * .21) * .5; });
    const bp = st(TU, 0, RV), bm = beam(S, bp[0], 0, bp[2], emitY + .3);
    shipDust(S, q, st, [TU, RV], emitY);
    // arcs from the lowest of the rim, the prow's bottom edge and the foot of the stem, each to a roof it can reach
    { const Ro = q.userData.outer / SCALE, k = q.userData.keel, Rl = rng(1882), src = [], pairs = [], roofs = [], w = V();
      for (let i = 0; i < 18; i++) { const a = (-122 + 38 * (i + Rl()) / 18) * deg; src.push(V(Math.cos(a) * (Ro + 1), Math.sin(a) * (Ro + 1), (Rl() - .5) * 30)); }
      for (let i = 0; i < 12; i++) { const f = (i + Rl()) / 12; src.push(V(lerp(Math.cos(-82 * deg) * Ro, k[0], f), lerp(Math.sin(-82 * deg) * Ro, k[1], f) - 1, (Rl() - .5) * 12)); }
      for (let i = 0; i < 8; i++) { const f = Rl() * .25; src.push(V(lerp(k[0], PC[0], f) + 3, lerp(k[1], PC[1], f) - 2, (Rl() - .5) * 10)); }
      for (const a of src) { w.copy(a); q.localToWorld(w);
        for (let e = 0; e < 12; e++) { const tx = w.x + (Rl() - .5) * 150, tz = w.z + (Rl() - .5) * 150, l = B.ix.inside(tx, tz); if (!l || !(l.h > 9) || l.h > w.y - 10) continue;
          const b = V(tx, l.h, tz); roofs.push(b.clone()); pairs.push([a, q.worldToLocal(b)]); break; } }
      if (pairs.length) { arcs(S, q, pairs); roofDebris(S, roofs, st(TU - 30, 78, 118)); } }
    // the shade under it: one soft dark sheet on the roadway, the length and width of the hull
    { const Ro = q.userData.outer, v0 = SV - PC[0] * SCALE - 30, v1 = SV + Ro + 30, len = v1 - v0, wid = 190, c = st(TU, 0, (v0 + v1) / 2);
      const tx = K.tex(K.cv(128, 128, g => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.55, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
      const sh = new Faces(), cy = Math.cos(ry), sy = Math.sin(ry), P = (a, b, y) => [c[0] + a * cy + b * sy, y, c[2] - a * sy + b * cy];
      for (const [y, k] of [[.22, .46]]) sh.quad(P(-len / 2, -wid / 2, y), P(len / 2, -wid / 2, y), P(len / 2, wid / 2, y), P(-len / 2, wid / 2, y), [k, k, k], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 0]);
      const m = sh.mesh(new T.MeshBasicMaterial({ color: '#04060a', alphaMap: tx, transparent: true, depthWrite: false, vertexColors: false, opacity: .42, fog: false })); m.renderOrder = 1; m.userData.dynamic = true; m.name = 'Ship shade'; S.add(m); }
    await SC._h.pause();
    const b4 = st(TU, 0, RV - 30), b4b = st(TU, 0, 114), inBeat4 = (x, z) => Math.hypot(x - b4[0], z - b4[2]) < 32 || Math.hypot(x - b4b[0], z - b4b[2]) < 14; // keeps beats 1 and 4, under the ship, open
    q.userData.trees = streetTrees(S, ownTrees.filter(([x, z]) => !B.ix.inside(x, z, .3) && !inBeat4(x, z)));
    for (const [x, z] of ownTrees) if (!B.ix.inside(x, z, .3) && !inBeat4(x, z)) A.cyl('#3b3228', x, .1, z, .85, .2, 'matte', 0, 0, 6);

    await SC._h.pause();
    // --- wrecked and thrown cars between the two sides
    const wreck = [[126, -2.6, .5, 0], [131, 2.6, -.9, 0], [158.5, -4.6, 2.6, PI], [171, 5.4, .2, 0], [176, -5.2, .9, 0], [208, 3.6, -.6, 0], [216, -3.6, 1.9, 0]];
    wreck.forEach(([u, v, a, roll], i) => { const [x, , z] = st(u, 0, v); SANCTUM.car(A, ['sedan', 'taxi', 'suv', 'nv200', 'sedan', 'van', 'sedan'][i], x, z, ry + a, SANCTUM.CAR[i % SANCTUM.CAR.length], { rz: roll }); });
    await SC._h.pause();
    // parked cars along the curbs east of Thompson, left where they were
    for (let u = 162; u < 228; u += 6.3) for (const v of [Sx.curbN - 1.15, Sx.curbS + 1.15]) { if (R() < .3) continue; const [x, , z] = st(u, 0, v); SANCTUM.car(A, R() < .2 ? 'taxi' : R() < .3 ? 'suv' : 'sedan', x, z, ry + (R() - .5) * .3, SANCTUM.CAR[Math.floor(R() * 11)]); }
    await SC._h.pause();
    // debris: asphalt slabs, bricks, paper
    for (let i = 0; i < 160; i++) { const u = 146 + R() * 76, v = (R() - .5) * 16, [x, , z] = st(u, 0, v); const s = .06 + R() * .28; A.box(R() < .5 ? '#3c3c3e' : R() < .5 ? '#8a5040' : '#b9b2a4', x, s * .3, z, s * 1.6, s * .5, s, 'matte', R(), R() * 3, R()); }
    for (let i = 0; i < 80; i++) { const u = 100 + R() * 130, v = (R() - .5) * 18, [x, , z] = st(u, 0, v); A.box('#ece8dc', x, .02, z, .3, .005, .22, 'cloth', 0, R() * 3, 0); }
    await SC._h.pause();
    // Thompson Street north of the corner, where they come down: two wrecks, slabs and paper
    [[TU - 2.2, 48, .3, 'taxi'], [TU + 2.3, 63, -.4, 'sedan']].forEach(([u, v, a, k], i) => { const [x, , z] = st(u, 0, v); SANCTUM.car(A, k, x, z, ry + half + a, SANCTUM.CAR[(i + 3) % SANCTUM.CAR.length]); });
    for (let i = 0; i < 120; i++) { const u = TU + (R() - .5) * 7, v = 10 + R() * 90, [x, , z] = st(u, 0, v); const s = .06 + R() * .28; A.box(R() < .5 ? '#3c3c3e' : R() < .5 ? '#8a5040' : '#b9b2a4', x, s * .3, z, s * 1.6, s * .5, s, 'matte', R(), R() * 3, R()); }
    await SC._h.pause();
    // street furniture at the corner, after the film frame: light poles with blue banners, a ONE WAY sign, and the
    // corner's traffic signal on its mast arm (the head swings in the ship's wind, below)
    const pole = (u, v, h) => { const [x, , z] = st(u, 0, v); A.cyl('#3b3f3d', x, h / 2, z, .11, h, 'metal', 0, 0, 10); A.cyl('#3b3f3d', x, .25, z, .2, .5, 'metal', 0, 0, 10); return [x, z]; };
    const banner = (u, v, y) => { const bt = bannerTex(), m = new T.Mesh(new T.PlaneGeometry(.75, 1.9), new T.MeshStandardMaterial({ map: bt, roughness: .8, side: T.DoubleSide }));
      const [x, , z] = st(u + (u < TU ? .45 : -.45), 0, v); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; S.add(m); return m; };
    pole(147.2, 12, 8.5); pole(156.6, 34, 8.5); pole(147.2, 62, 8.5); pole(156.6, 86, 8.5);
    const banners = [banner(147.2, 12, 5.4), banner(156.6, 34, 5.4), banner(147.2, 62, 5.4), banner(156.6, 86, 5.4)];
    { const sg = new T.Mesh(new T.PlaneGeometry(.92, .32), new T.MeshStandardMaterial({ map: oneWayTex(), roughness: .6, side: T.DoubleSide })); const [x, , z] = st(156.6, 0, 33.85); sg.position.set(x, 2.7, z); sg.rotation.y = ry; S.add(sg); }
    const mast = pole(157.2, 11, 6.8); { const c = st(151.4, 6.6, 11); A.box('#3b3f3d', c[0], 6.6, c[2], 11.6, .16, .16, 'metal', 0, ry, 0); }
    const sig = new T.Group(); { const Ak = SANCTUM.kit({ add: m => sig.add(m) });
      for (const a of [0, PI / 2, PI, -PI / 2]) { const dx = Math.sin(a) * .26, dz = Math.cos(a) * .26; Ak.box('#b5672e', dx, -.62, dz, .34, 1.05, .34, 'matte', 0, a, 0); for (let k = 0; k < 3; k++) Ak.cyl(k === 0 ? '#ff3a24' : '#2a1a12', dx * 1.75, -.28 - k * .34, dz * 1.75, .1, .05, k === 0 ? 'lit' : 'matte', PI / 2, 0, 10); }
      Ak.box('#3b3f3d', 0, -.04, 0, .06, .1, .06, 'metal'); Ak.finish(false); }
    { const c = st(153.5, 0, 11); sig.position.set(c[0], 6.52, c[2]); sig.rotation.y = ry; S.add(sig); }
    await SC._h.pause();
    // grey dust and paper blowing down Thompson toward the corner, and banks of dust rolling along it
    const pn = 240, paper = new T.InstancedMesh(new T.PlaneGeometry(.28, .21), new T.MeshStandardMaterial({ color: '#eae6da', roughness: .9, side: T.DoubleSide }), pn), pd = [];
    for (let i = 0; i < pn; i++) pd.push([TU + (R() - .5) * 14, R() * 150, R() * R() * 14, R(), .6 + R() * .8]);
    S.add(paper);
    const gn = 2600, gp = new Float32Array(gn * 3), gd = [];
    for (let i = 0; i < gn; i++) gd.push([TU + (R() - .5) * 18, R() * 160, R() * R() * 22, R()]);
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(gp, 3));
    S.add(new T.Points(gg, new T.PointsMaterial({ color: '#6d6a64', map: K.dotTex, size: .16, transparent: true, opacity: .75, depthWrite: false })));
    const bn = 40, bk = new Float32Array(bn * 3), bd = [];
    for (let i = 0; i < bn; i++) bd.push([TU + (R() - .5) * 12, R() * 170, 2 + R() * 14, R()]);
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(bk, 3));
    S.add(new T.Points(bg, new T.PointsMaterial({ color: '#a9a49b', map: K.smokeTex || K.dotTex, size: 26, transparent: true, opacity: .1, depthWrite: false })));
    // nothing blows across the lens of the opening camera: paper shrinks away and grit drops out within a few metres of it
    const near = (x, z) => T.MathUtils.smoothstep(Math.hypot(x - eye0[0], z - eye0[2]), 4, 10);
    { const pm = new T.Matrix4(), pq = new T.Quaternion(), pe = new T.Euler(), one = V(1, 1, 1);
      S.up(t => {
        for (let i = 0; i < pn; i++) { const [u, v0, y, p, s] = pd[i], v = 150 - ((150 - v0 + t * (5 + p * 7)) % 160), [x, , z] = st(u + Math.sin(t * .7 + p * 20) * 2, 0, v);
          pe.set(t * (2 + p * 3) + p * 9, t * 1.3 + p * 4, t * (1.5 + p) + p); pq.setFromEuler(pe); const k = s * near(x, z) * T.MathUtils.smoothstep(v, 16, 28); paper.setMatrixAt(i, pm.compose(V(x, .1 + y * (.6 + .4 * Math.sin(t * 1.1 + p * 7) ** 2), z), pq, one.set(k, k, k))); }
        paper.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < gn; i++) { const [u, v0, y, p] = gd[i], v = 160 - ((160 - v0 + t * (9 + p * 9)) % 170), [x, , z] = st(u + Math.sin(t + p * 30) * 1.5, 0, v); gp[i * 3] = x; gp[i * 3 + 1] = near(x, z) < .5 ? -4 : .2 + y + Math.sin(t * 1.7 + p * 11) * .8; gp[i * 3 + 2] = z; }
        gg.attributes.position.needsUpdate = true;
        for (let i = 0; i < bn; i++) { const [u, v0, y, p] = bd[i], v = 170 - ((170 - v0 + t * (2 + p * 2)) % 180), [x, , z] = st(u, 0, v); bk[i * 3] = x; bk[i * 3 + 1] = y; bk[i * 3 + 2] = z; }
        bg.attributes.position.needsUpdate = true;
        sig.rotation.z = 1.05 + Math.sin(t * 1.9) * .12 + Math.sin(t * 4.3) * .04; sig.rotation.x = Math.sin(t * 1.3) * .15;
        banners.forEach((b, i) => { b.rotation.x = .25 + Math.sin(t * 3 + i) * .18; });
      });
    }
    A.finish(true);

    await SC._h.pause();
    // --- cars Maw is holding in the air, turning slowly (far enough up the street to stay clear of the opening view)
    const lifted = [];
    for (const [u, v, y, k] of [[TU + 2.4, 32, 6.4, 'sedan'], [TU - 3.4, 34, 9.5, 'taxi'], [TU + 3.6, 27, 3.6, 'suv']]) {
      const g = new T.Group(); const Ak = SANCTUM.kit({ add: m => g.add(m) }); SANCTUM.car(Ak, k, 0, 0, 0, SANCTUM.CAR[Math.floor(R() * 11)]); Ak.finish(true);
      const [x, , z] = st(u, 0, v), r0 = [R() - .5, ry + R() * 2, R() - .5]; g.position.set(x, y, z); g.rotation.set(...r0); S.add(g); lifted.push([g, y, R() * 6, r0]);
    }
    const chunks = new T.InstancedMesh(new T.IcosahedronGeometry(.6, 0), std('#fff', .9), 40), cm = new T.Matrix4(), cq = new T.Quaternion(), ce = new T.Euler();
    const cdat = []; for (let i = 0; i < 40; i++) { cdat.push([TU + (R() - .5) * 10, 14 + R() * 20, 1 + R() * 12, .15 + R() * .5, R() * 6]); chunks.setColorAt(i, C(['#3e3d3c', '#5b5852', '#8a5644', '#a39d90'][i % 4])); }
    chunks.castShadow = true; S.add(chunks);
    await SC._h.pause();
    // --- the arrival, on the camera loop's clock: Maw and Cull come down the beam from the emitter, step out to their
    // places, Maw lifts the cars; at the end of the loop the beam flares and takes them back up. A pinned camera beat
    // (?beat=) holds the moment it shows: 1 the descent, 2 just under the emitter, any other one the fight.
    const LOOP = 9 + 7 * 13, ss = T.MathUtils.smoothstep, mix = T.MathUtils.lerp;
    const pin = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('beat') : null;
    const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = t => pin != null ? ({ 1: 11, 2: 6 }[pin] ?? 55) : still ? 55 : t % LOOP;
    const order = { maw: null, cullDown: null, cull: null };
    await SC._h.pause();
    // a point a fraction f of the way along a polyline of world points (down Thompson from the beam's foot)
    const along = (pts, f) => { const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { L.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2])); tot += L[i - 1]; }
      let d = f * tot, i = 0; while (i < L.length - 1 && d > L[i]) { d -= L[i]; i++; } const k = L[i] ? Math.min(1, d / L[i]) : 1; return [mix(pts[i][0], pts[i + 1][0], k), 0, mix(pts[i][2], pts[i + 1][2], k)]; };
    S.up(t => {
      const u = clock(t), hold = ss(u, 46, 50) * (1 - ss(u, LOOP - 4, LOOP - .5));
      const fall = 1 - ss(u, 3, 23), walk = ss(u, 23, 46), shown = Math.max(.001, ss(u, 0, 2.5) * (1 - ss(u, LOOP - 2.5, LOOP - .2)));
      bm.userData.level(Math.max(.35, 1 - ss(u, 22, 28), ss(u, LOOP - 3.5, LOOP - 1)));
      const yTop = emitY - 4.5;
      if (order.maw) { const [g, path] = order.maw, p = along(path, walk); g.position.set(p[0], mix(.4, yTop, fall) * (1 - walk) + .4 * walk, p[2]); g.scale.set(.86 * shown, 1.1 * shown, .86 * shown); }
      if (order.cullDown) { const [g, s0] = order.cullDown; g.visible = u < 23; g.position.set(s0[0], mix(0, yTop - 1, fall), s0[2]); g.scale.setScalar(.99 * shown); }
      if (order.cull) { const [g, path] = order.cull, p = along(path, walk); g.visible = u >= 23; g.position.set(p[0], 0, p[2]); g.scale.setScalar(.99 * shown); }
      lifted.forEach(([g, y, p, r0], i) => { g.position.y = mix(0, y + Math.sin(t * .8 + p) * .6, hold); g.rotation.set(r0[0] * hold + Math.sin(t * .5 + p) * .4 * hold, r0[1] + t * .12 * (i % 2 ? 1 : -1) * hold, r0[2] * hold); });
      cdat.forEach(([u0, v, y, s, p], i) => { const [x, , z] = st(u0, 0, v); ce.set(t * .3 + p, t * .2 + p, p); cq.setFromEuler(ce); cm.compose(V(x, mix(.2, y + Math.sin(t + p) * .5, hold), z), cq, V(s, s * .6, s * .8).multiplyScalar(.2 + .8 * hold)); chunks.setMatrixAt(i, cm); });
      chunks.instanceMatrix.needsUpdate = true;
    });

    await SC._h.pause();
    // --- the fight: heroes at the Bleecker corner looking north up Thompson; the Black Order come down the street
    const face = (u0, v0, u1, v1) => { const a = st(u0, 0, v0), b = st(u1, 0, v1); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
    const fig = (fn, u, v, y, to, o) => { const [x, , z] = st(u, 0, v); return fn(S, x, z, { y, ry: face(u, v, to[0], to[1]), ...o }); };
    if (window.CH) {
      const at = (k, u, v, y, to, pose, o = {}) => { const [x, , z] = st(u, 0, v); return CH.figure(S, k, x, z, { y, ry: face(u, v, to[0], to[1]), pose, ...o }); };
      order.maw = [fig(maw, TU, 34, .4, [FRONT, 0], { pose: 'cast' }), [st(TU - 1.4, 0, RV), st(TU, 0, 34)]];
      order.cullDown = [fig(cull, TU + 2, RV, 0, [FRONT, 0], { pose: 'stand' }), st(TU + 2, 0, RV)];
      order.cull = [fig(cull, 150.5, 18, 0, [FRONT, 0], { pose: 'run' }), [st(TU + 2, 0, RV), st(150.5, 0, 18)]];
      at('strange', FRONT, -1.6, 0, [TU, 34], 'cast');
      at('wong', FRONT - 1.4, 2.6, 0, [TU, 34], 'cast');
      at('ironman-mk50', 151.75, -.9, .55, [TU, 34], 'hover'); // beside Strange, clear of his shield and the signal pole in the opening view
      fig(banner, FRONT - 4, -5, 0, [150.5, 18], { pose: 'crouch' });
      await SC._h.pause();
      // Spider-Man swinging in over the corner on a line from the cornice
      const sp = at('spiderman', 154, -5.5, 12.5, [TU, 34], 'swing');
      { const a = st(154, 15.3, -5.5), b = st(139, 21.5, -8.6); K.lines(S, [[...a, ...b]], '#eef4ff', .9, false); }
      // people running down Thompson toward the corner (toward the opening camera) and west along Bleecker, away from
      // the ship (the light crowd build where no camera beat comes near)
      await SC._h.pause();
      for (let i = 0; i < 8; i++) { const u = TU + (R() - .5) * 6, v = 12 + R() * 60; at('civilian', u, v, 0, [u + (R() - .5) * 4, v - 30], 'run', { phase: R() * 6, lod: v > 45 ? 1 : 0 }); }
      await SC._h.pause();
      for (let i = 0; i < 8; i++) { const u = 92 + R() * 50, v = (R() - .5) * 15; at('civilian', u, v, 0, [u - 30, v + (R() - .5) * 8], 'run', { phase: R() * 6, lod: u < 120 ? 1 : 0 }); }
      await SC._h.pause();
      for (let i = 0; i < 5; i++) { const u = 60 + R() * 30, v = (R() - .5) * 15; at('civilian', u, v, 0, [u + 20, v], 'watch', { lod: 1 }); }
    }
    await SC._h.pause();
    // shields: Strange's great mandala in front of the group, Wong's beside it
    const sh = (u, v, y, r, col, spin) => { const [x, , z] = st(u, 0, v); K.spell(S, x, y, z, r, { ry, col, spin }); };
    sh(FRONT, 0, 1.6, 1.6, '#ff9a30', .9);
    sh(FRONT - 1.4, 4, 1.5, 1.3, '#ffb042', -.7);

    await SC._h.pause();
    // --- dust and paper blowing west down Bleecker
    const n = 900, dpos = new Float32Array(n * 3), dd = [];
    for (let i = 0; i < n; i++) dd.push([R() * 140, (R() - .5) * 17, R() * R() * 9, R()]);
    const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dpos, 3));
    S.add(new T.Points(dg, new T.PointsMaterial({ color: '#e9e3d4', map: K.dotTex, size: .07, transparent: true, opacity: .8, depthWrite: false })));
    S.up(t => { for (let i = 0; i < n; i++) { const [u0, v, y, p] = dd[i], u = 230 - ((u0 + t * (6 + p * 6)) % 140), [x, , z] = st(u, 0, v + Math.sin(t + p * 9) * .5); dpos[i * 3] = x; dpos[i * 3 + 1] = (y + Math.sin(t * 2 + p * 7)) * (u > 150 ? 1 : .6) + .2; dpos[i * 3 + 2] = z; } dg.attributes.position.needsUpdate = true; });
    K.haze(S, [st(TU, 6, 46), st(TU, 5, 30), st(TU, 8, 75), st(TU + 2, 7, 110), st(TU - 2, 10, 150), st(TU, 9, 200), st(140, 3, 1)], '#8d8a85', 52, .08);

    S.label('177A Bleecker Street', ...Sx.at(0, 22, 0));
    S.label('Q-ship', ...st(TU, emitY + 60, RV - 70));
    S.label('Thompson Street', ...st(151, 14, -12));

    await SC._h.pause();
    // --- camera. The opening stands behind Strange and Wong as they come round the Bleecker corner, and looks up
    // Thompson Street with them at the ring facing them. The orbit pivots on a point 30 m down the line of sight, so the viewer's swing stays
    // in the street.
    const eye = V(...st(148, 1.5, -10)), look = V(...st(TU, 33, 62)).sub(eye).normalize();
    S.cam = cam(eye.toArray(), eye.clone().addScaledVector(look, 30).toArray(), 76); S.swing = .06;
    // Beats framed on the ship itself were composed with the ring turned .62 rad; turn them with it.
    // Beats on the ship are given in its own frame (x toward the prow, y up, z out of the ring's face, in hull metres).
    const sp = (x, y, z) => q.localToWorld(V(x, y, z)).toArray();
    SANCTUM.loop(S, [
      { p: st(TU - 2.6, 3, RV - 30), t: st(TU, 20, RV), fov: 52 },            // 1 Maw and Cull coming down the beam
      { p: sp(-20, -30, 70), t: sp(-112, 40, 12), fov: 46 },                  // 2 the inner ring: light running round the teeth
      { p: st(TU, 1.8, 13), t: sp(150, -75, 0), fov: 66 },                    // 3 past the corner, up the street at the prow
      { p: st(TU - .75, 1.8, 108), t: sp(70, -125, 0), fov: 80 },             // 4 from the roadway under the stem, up at the keel and the ring behind it
      { p: st(TU + 2.5, 2.1, 40), t: st(150.5, 5.2, 18), fov: 54 },           // 5 Maw holding the cars
      { p: sp(255, -70, 120), t: sp(110, -70, 8), fov: 44 },                  // 6 the prow: armour, the corner and the keel
      { p: sp(-200, -158, 660), t: sp(290, 12, 0), fov: 38 },                   // 7 the wide, composed as the painting is
    ]);
    S.near = .3;
    await SC._h.pause();
    // The establishing shot looks up from the street, past the viewer's usual polar limit: each view that shows this
    // scene lets the orbit go that far (as the Incursion does for its flat shot).
    const adopted = new WeakSet();
    S.up(() => { for (const v of (window.NYC && NYC.views) || []) if (v.S === S && v.controls && !adopted.has(v)) { adopted.add(v); v.controls.maxPolarAngle = PI * .8; v.controls.minDistance = Math.min(v.controls.minDistance, 10); if (v.home) v.cam.position.copy(v.home.p); } });
  };
  window.BLACKORDER = { maw, cull, qship, beam, banner };
})();
