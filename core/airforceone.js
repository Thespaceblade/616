// 616 | Air Force One: the Boeing VC-25A of the U.S. Air Force, in flight with its wheels up, whole or with a hole blown in its side.
//
//   const a = AIRFORCEONE.build(S, { hole: true, dirt: 1 });      a.group is added to S; put it where it flies
//   a.group      Object3D: nose toward -z, +y up, the wearer's right (starboard) toward +x; metres
//   a.hole       { p, n, r }: the middle of the hole, the way out of it (unit vector) and its half length, in the aircraft's own metres
//   a.engines    [Vector3 x 4]: the middle of each jet nozzle, port outer, port inner, starboard inner, starboard outer
//   a.point(s, y, side)   the skin s metres behind the nose at height y: side 1 starboard, -1 port -> Vector3
//   options      hole: false for the whole aircraft     dirt: 0 (as it is kept) to 1 (grimed, as the film's was)     detail: true or false
//
// The parts: one mesh for the fuselage, one for the fin, one for wings, tail and engines, one for the inside of the hole. No outside model
// or texture is used.
//
// Verified
//   length 70.66 m, span 59.94 m, height 19.33 m, a 747-200B with four CF6-80C2B1 engines   https://en.wikipedia.org/wiki/Boeing_VC-25
//   the livery: blue nose and window band, pale blue below it, a gold line between, white above, bare metal behind; the name in roman
//   capitals, the seal below the front door, the star by the tail, flag and 28000 on the fin. Read from two U.S. government photographs:
//   https://commons.wikimedia.org/wiki/File:Air_Force_One_over_Mt._Rushmore.jpg
//   https://commons.wikimedia.org/wiki/File:Air_Force_One_on_the_ground.jpg
//   the film's aircraft was digital, had a gaping hole with smoke and debris (https://www.awn.com/vfxworld/building-better-iron-man-3) and was made
//   dirtier than the real one, with oil streaks (The Verge, 11 May 2013)
// Judged
//   the shape between the published dimensions: cross sections, wing and tail plan, nacelles, doors, how the windows are grouped
//   the hole: low on the starboard side, ahead of the tailplane, about 5 m by 3 m. One source says the rear of the aircraft
//   (https://mculocationscout.com/2020/08/01/barrel-of-monkeys-rescue-mcu-location-scout); the side and the height are read from one published still
//   what is seen inside: frames, lining, a floor and seats. No source shows the room behind the hole
// Simplified: the seal is a plain roundel without its lettering or eagle; no aerials beyond the largest, no flaps or gear doors.
window.AIRFORCEONE = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, L = 68.63, MID = 33, Y0 = -3.5, Y1 = 5, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = c => new T.Color(c);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const BLUE = '#2f6db0', AQUA = '#a6d3e0', GOLD = '#c89a45', WHITE = '#eef0ee', METAL = '#a9adb0';
  // a line through [x, y] points without overshoot
  const curve = P => x => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const [a, b] = [P[i], P[i + 1]], m = j => j <= 0 || j >= P.length - 1 ? (P[clamp(j + 1, 1, P.length - 1)][1] - P[clamp(j, 1, P.length - 1) - 1][1]) / (P[clamp(j + 1, 1, P.length - 1)][0] - P[clamp(j, 1, P.length - 1) - 1][0]) : (() => { const d0 = (P[j][1] - P[j - 1][1]) / (P[j][0] - P[j - 1][0]), d1 = (P[j + 1][1] - P[j][1]) / (P[j + 1][0] - P[j][0]); return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); })(), h = b[0] - a[0], u = clamp((x - a[0]) / h), u2 = u * u, u3 = u2 * u; return a[1] * (2 * u3 - 3 * u2 + 1) + m(i) * h * (u3 - 2 * u2 + u) + b[1] * (3 * u2 - 2 * u3) + m(i + 1) * h * (u3 - u2); };
  // the fuselage, by metres behind the nose: half width, keel, crown, and the height at which it is widest
  const HALF = curve([[0, .02], [.25, .62], [1, 1.28], [2, 1.86], [4, 2.55], [6, 2.96], [9, 3.22], [11, 3.25], [46, 3.25], [52, 3.02], [57, 2.45], [62, 1.62], [66, .82], [L, .3]]);
  const KEEL = curve([[0, -1.0], [.25, -1.5], [1, -2.0], [2, -2.42], [4, -2.9], [7, -3.2], [11, -3.25], [45, -3.25], [50, -2.85], [56, -1.75], [62, -.35], [66, .75], [L, 1.6]]);
  const CROWN = curve([[0, -.96], [.25, -.4], [1, .28], [2, 1.05], [3.4, 2.2], [4.4, 3.05], [5.6, 3.95], [7, 4.5], [9, 4.72], [12, 4.74], [16, 4.62], [20, 4.1], [24, 3.45], [27, 3.27], [46, 3.25], [58, 3.2], [64, 2.95], [L, 2.2]]);
  const WIDE = curve([[0, -.98], [3, -.5], [9, 0], [46, 0], [56, .55], [62, 1.2], [L, 1.9]]);
  const hump = s => clamp((CROWN(s) - 3.25) / 1.5);
  // a: 0 at the keel to 1 at the crown
  const skin = (s, a, side, out = V()) => { const f = (a - .5) * PI, sn = Math.sin(f), c = WIDE(s), up = sn > 0; return out.set(side * HALF(s) * Math.cos(f) * (up ? 1 - .36 * hump(s) * sn * sn : 1), c + sn * (up ? CROWN(s) - c : c - KEEL(s)), s - MID); };
  const point = (s, y, side = 1) => { const c = WIDE(s), sn = clamp(y > c ? (y - c) / (CROWN(s) - c) : (y - c) / (c - KEEL(s)), -1, 1); return skin(s, Math.asin(sn) / PI + .5, side); };
  // the hole's edge, in metres along and up from its middle, by angle: torn, longer than it is high, drawn out aft
  const HOLE = { s: 50.6, y: .1, side: 1 }, jag = (a, k) => { const h = q => { const v = Math.sin(q * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, n = 26, x = a / (2 * PI) * n, i = Math.floor(x), f = x - i; return lerp(h((i % n + n) % n), h(((i + 1) % n + n) % n), f); };
  const edge = a => { const r = .74 + .4 * jag(a, 1) + .12 * Math.sin(a * 3 + 1); return [Math.cos(a) * 2.75 * r * (Math.cos(a) > 0 ? 1.12 : .95), Math.sin(a) * 1.75 * r]; };

  // ---------- the paint: both sides as a side view, one above the other, 60 pixels a metre
  function paint(o) {
    const PX = o.detail ? 60 : 30, W = Math.round(L * PX), H = Math.round((Y1 - Y0) * PX), c = document.createElement('canvas'); c.width = W; c.height = H * 2; const g = c.getContext('2d');
    for (const side of [-1, 1]) {
      const R = K.rng(28000 + side), X = s => (side < 0 ? s : L - s) * PX, Y = y => (Y1 - y) * PX; g.save(); g.setTransform(1, 0, 0, 1, 0, side < 0 ? 0 : H); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      const area = (P, col) => { g.beginPath(); P.forEach(([s, y], i) => i ? g.lineTo(X(s), Y(y)) : g.moveTo(X(s), Y(y))); g.closePath(); g.fillStyle = col; g.fill(); }, run = (f, a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const s = lerp(a, b, i / n); return [s, f(s)]; });
      const line = curve([[0, -.92], [4, -.62], [12, -.42], [46, -.3], [60, -.12], [L, .1]]), top = curve([[9.2, 5], [9.5, 3.9], [10.3, 2.75], [12, 1.95], [15, 1.42], [20, 1.18], [46, 1.06], [L, 1.12]]);
      g.fillStyle = METAL; g.fillRect(0, 0, W, H);
      area([[0, 5], [L, 5], ...run(line, L, 0)], WHITE);                                                              // above the line
      area([...run(line, 0, 17), [19.5, -.9], [21, -2.0], [19, -3.0], [15, -3.5], [0, -3.5]], AQUA);                    // under the nose
      area([[0, 5], ...run(top, 9.2, L, 90), ...run(line, L, 0, 60)], BLUE); area([[53, -.2], ...run(line, 53, L), [L, -3.5], [57, -3.5]], BLUE);   // nose and window band; it runs out under the tail
      g.lineWidth = .1 * PX; g.strokeStyle = WHITE; g.beginPath(); run(line, 0, L, 90).forEach(([s, y], i) => g[i ? 'lineTo' : 'moveTo'](X(s), Y(y - .02))); g.stroke(); g.lineWidth = .085 * PX; g.strokeStyle = GOLD; g.beginPath(); run(line, 0, L, 90).forEach(([s, y], i) => g[i ? 'lineTo' : 'moveTo'](X(s), Y(y - .11))); g.stroke();
      // skin joints
      g.strokeStyle = 'rgba(40,48,58,.17)'; g.lineWidth = 1; for (let s = 6; s < 66; s += 2.54) { g.beginPath(); g.moveTo(X(s), 0); g.lineTo(X(s), H); g.stroke(); } for (const y of [-2.6, -1.5, 1.85, 3.0]) { g.beginPath(); g.moveTo(X(6), Y(y)); g.lineTo(X(64), Y(y)); g.stroke(); }
      // windows, in the groups the photographs show (judged), doors
      const pane = (s, y, w = .25, h = .36) => { g.fillStyle = 'rgba(216,224,230,.55)'; g.beginPath(); g.ellipse(X(s), Y(y), (w / 2 + .035) * PX, (h / 2 + .035) * PX, 0, 0, 2 * PI); g.fill(); g.fillStyle = '#141b22'; g.beginPath(); g.ellipse(X(s), Y(y), w / 2 * PX, h / 2 * PX, 0, 0, 2 * PI); g.fill(); };
      for (const [a, b] of [[3.7, 5.8], [9.2, 9.8], [11.4, 15.0], [18.6, 21.2], [23.4, 25.9], [30.6, 33.2], [35.6, 40.6], [44.0, 54.0], [58.2, 60.2]]) for (let s = a; s <= b + .01; s += .508) pane(s, .5 + (s < 6 ? -.25 : 0)); for (const s of [9.7, 10.2]) pane(s, 3.4, .22, .3);
      g.lineWidth = Math.max(1, .03 * PX); g.strokeStyle = 'rgba(225,232,238,.75)'; for (const s of [7.6, 16.9, 28.4, 42.6, 56.6]) { g.beginPath(); const w = 1.07, h = 1.93, x = X(s) - w / 2 * PX, y = Y(1.05), r = .16 * PX; g.moveTo(x + r, y); g.arcTo(x + w * PX, y, x + w * PX, y + h * PX, r); g.arcTo(x + w * PX, y + h * PX, x, y + h * PX, r); g.arcTo(x, y + h * PX, x, y, r); g.arcTo(x, y, x + w * PX, y, r); g.stroke(); }
      // the flight deck's glass
      for (const P of [[[3.55, 2.32], [4.5, 3.1], [4.95, 3.12], [4.5, 2.42]], [[4.62, 2.44], [5.05, 3.14], [5.6, 3.16], [5.55, 2.5]], [[5.68, 2.52], [5.72, 3.15], [6.25, 3.05], [6.2, 2.56]]]) { area(P, '#0d1318'); g.strokeStyle = '#c4cbd0'; g.lineWidth = .05 * PX; g.stroke(); }
      // the name
      const word = 'UNITED STATES OF AMERICA'; g.font = `${1.62 * PX}px "Times New Roman", Georgia, serif`; g.fillStyle = '#1d2024'; g.textBaseline = 'alphabetic'; const wide = [...word].map(q => g.measureText(q).width), sum = wide.reduce((a, b) => a + b), room = 25.2 * PX, gap = (room - sum) / (word.length - 1); let x = side < 0 ? X(15.8) : X(15.8 + 25.2); [...word].forEach((q, i) => { g.fillText(q, x, Y(1.78)); x += wide[i] + gap; });
      // the seal below the front door, as a plain roundel; the star and bars by the tail
      const disc = (s, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(X(s), Y(y), r * PX, 0, 2 * PI); g.fill(); }; disc(9.4, -1.72, .76, GOLD); disc(9.4, -1.72, .7, '#1c2b4a'); disc(9.4, -1.72, .5, GOLD); disc(9.4, -1.72, .46, '#26375c'); disc(9.4, -1.7, .24, '#c9a05a');
      { const s = 55.2, y = 1.95, r = .52, b = (w, h, col) => { g.fillStyle = col; g.fillRect(X(s) - w / 2 * PX, Y(y) - h / 2 * PX, w * PX, h * PX); }; b(4.2 * r, .62 * r, '#22365e'); b(4 * r, .44 * r, WHITE); b(4 * r, .14 * r, '#a3222e'); disc(s, y, r * 1.08, '#22365e'); g.fillStyle = WHITE; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = (i % 2 ? .38 : 1) * r * PX; g[i ? 'lineTo' : 'moveTo'](X(s) + Math.cos(a) * q, Y(y) + Math.sin(a) * q); } g.fill(); }
      // grime: streaks that run aft, most of it low and behind the wing
      const aft = side < 0 ? 1 : -1, streak = (s, y, l, h, a, col = '34,30,26') => { const x0 = X(s), x1 = X(s) + aft * l * PX, q = g.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(Math.min(x0, x1), Y(y) - h / 2 * PX, l * PX, h * PX); };
      if (o.dirt) for (let i = 0; i < 520; i++) { const low = R() < .72, s = 4 + R() * 60, y = low ? -3.2 + R() * 2.7 : -.2 + R() * 4; streak(s, y, 1 + R() * 7, .015 + R() * R() * .11, o.dirt * (low ? .3 : .13) * R()); }
      // the hole: scorched skin, soot carried aft, then what is gone
      if (o.hole && side === HOLE.side) {
        const x = X(HOLE.s), y = Y(HOLE.y), ring = k => { g.beginPath(); for (let i = 0; i <= 120; i++) { const [u, v] = edge(i / 120 * 2 * PI); g[i ? 'lineTo' : 'moveTo'](x + aft * u * k * PX, y - v * k * PX); } g.closePath(); };
        for (let i = 0; i < 260; i++) { const a = R() * 2 * PI, [u, v] = edge(a); streak(HOLE.s + u * (.9 + R() * .1), HOLE.y + v * (.6 + R() * .5) * R(), 2 + R() * 13, .05 + R() * .3, .5 * R(), '16,14,13'); }
        for (let i = 0; i < 26; i++) { ring(1.62 - i * .024); g.fillStyle = 'rgba(14,12,11,.075)'; g.fill(); } g.globalCompositeOperation = 'destination-out'; ring(1); g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over';
      }
      g.restore();
    }
    const t = K.tex(c, true); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; return t;
  }
  function fuselage(o) {
    const S = [], add = (a, b, n) => { for (let i = 0; i < n; i++) S.push(lerp(a, b, i / n)); }, k = o.detail ? 1 : .6, N = n => Math.max(3, Math.round(n * k)); add(0, 1, N(7)); add(1, 8, N(18)); add(8, 26, N(18)); add(26, 45, N(8)); add(45, L, N(26)); S.push(L); const m = N(30), P = [], U = [], I = [], p = V();
    for (const side of [-1, 1]) { const from = P.length / 3; S.forEach(s => { for (let j = 0; j <= m; j++) { skin(s, j / m, side, p); P.push(p.x, p.y, p.z); const v = (p.y - Y0) / (Y1 - Y0); U.push(side < 0 ? s / L : 1 - s / L, side < 0 ? .5 + v / 2 : v / 2); } }); for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < m; j++) { const a = from + i * (m + 1) + j, b = a + m + 1; side < 0 ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const q = g.attributes.normal, w = m + 1, half = S.length * w; for (let i = 0; i < S.length; i++) for (const j of [0, m]) for (const f of [0, half]) q.setXYZ(f + i * w + j, 0, ...(() => { const y = q.getY(f + i * w + j), z = q.getZ(f + i * w + j), l = Math.hypot(y, z) || 1; return [y / l, z / l]; })());   // no seam along the crown and the keel
    const M = new T.Mesh(g, K.mat({ map: paint(o), roughness: .34, metalness: .12, alphaTest: .5, envMapIntensity: 1 })); M.name = 'Air Force One'; return M;
  }

  // ---------- everything that is one plain colour a part: triangles with their colours
  function soup() {
    const P = [], Q = [], K0 = [], a = V(), b = V(), n = V();
    const tri = (A, B, D, c, N) => { if (!N) { n.crossVectors(a.subVectors(B, A), b.subVectors(D, A)).normalize(); N = [n, n, n]; } [A, B, D].forEach((v, i) => { P.push(v.x, v.y, v.z); Q.push(N[i].x, N[i].y, N[i].z); const q = Array.isArray(c) ? c[i] : c; K0.push(q.r, q.g, q.b); }); };
    // rows of points, each row a closed or open line: a smooth skin over them. col(i, j) -> Color
    const loft = (rows, col, { flip = false, open = false } = {}) => { const g = new T.BufferGeometry(), w = rows[0].length, p = [], I = [], c = []; rows.forEach((r, i) => r.forEach((v, j) => { p.push(v.x, v.y, v.z); c.push(typeof col === 'function' ? col(i, j) : col); })); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < (open ? w - 1 : w); j++) { const A = i * w + j, B = i * w + (j + 1) % w, D = A + w, E = B + w; flip ? I.push(A, B, D, B, E, D) : I.push(A, D, B, B, D, E); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal, v = i => V().fromBufferAttribute(g.attributes.position, i), u = i => V().fromBufferAttribute(N, i); for (let i = 0; i < I.length; i += 3) tri(v(I[i]), v(I[i + 1]), v(I[i + 2]), [c[I[i]], c[I[i + 1]], c[I[i + 2]]], [u(I[i]), u(I[i + 1]), u(I[i + 2])]); g.dispose(); };
    const solid = (g, m, c) => { const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, N = q.attributes.normal, nm = new T.Matrix3().getNormalMatrix(m), v = [0, 1, 2].map(() => V()), u = [0, 1, 2].map(() => V()); for (let i = 0; i < p.count; i += 3) { for (let j = 0; j < 3; j++) { v[j].fromBufferAttribute(p, i + j).applyMatrix4(m); u[j].fromBufferAttribute(N, i + j).applyMatrix3(nm).normalize(); } tri(v[0], v[1], v[2], c, u); } if (q !== g) q.dispose(); };
    const box = (x, y, z, w, h, d, c, r = [0, 0, 0]) => solid(K.kit.shape.cube, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(w, h, d)), c);
    const rod = (A, B, r, c) => { const d = B.clone().sub(A), l = d.length(); if (l > 1e-4) solid(K.kit.shape.drum(6), new T.Matrix4().compose(A.clone().lerp(B, .5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(r, l, r)), c); };
    const mesh = (m, name) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K0, 3)); const o = new T.Mesh(g, m); o.name = name; return o; };
    return { tri, loft, solid, box, rod, mesh };
  }
  // an aerofoil's outline, chord 1 along +z, thickness t: from the trailing edge over the top to the nose and back below
  const foil = (n, t) => { const f = x => 5 * t * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4), P = []; for (let i = 0; i <= n; i++) { const x = .5 + .5 * Math.cos(i / n * PI); P.push([x, f(x) * 1.1]); } for (let i = 1; i < n; i++) { const x = .5 - .5 * Math.cos(i / n * PI); P.push([x, -f(x) * .9]); } return P; };
  // wing and tail stations: x out from the middle, y, leading edge (metres behind the nose), chord, thickness
  const WING = [[2.6, -2.05, 19.4, 17.2, .134], [7, -1.55, 23.4, 14.2, .115], [12.2, -.9, 28.1, 11.0, .1], [18, -.05, 33.3, 8.6, .09], [24, 1.0, 38.7, 6.2, .085], [29.3, 2.05, 43.5, 4.1, .08], [29.97, 2.2, 44.6, 2.6, .06]];
  const TAIL = [[.4, 1.35, 57.4, 9.6, .1], [2.2, 1.55, 58.9, 8.6, .095], [6.5, 2.05, 62.7, 5.9, .09], [10.8, 2.6, 66.5, 3.1, .085], [11.08, 2.63, 67.1, 2.1, .06]];
  const FIN = [[2.6, 52.0, 14.4, .1], [4.2, 55.2, 11.9, .1], [8, 58.9, 9.1, .095], [12.6, 63.4, 5.8, .09], [13.75, 64.6, 4.9, .085], [14.02, 65.4, 3.6, .05]];
  const surface = (A, st, n) => { let i = 0; while (i < st.length - 2 && A > st[i + 1][0]) i++; const k = (A - st[i][0]) / (st[i + 1][0] - st[i][0]); return st[i].map((v, j) => lerp(v, st[i + 1][j], k)); };

  function wings(o) {
    const B = soup(), n = o.detail ? 11 : 7, white = C('#d9dcdc'), lip = C('#c2c6c8'), metal = C('#8d9194'), dark = C('#23262a'), aqua = C(AQUA), engines = [];
    for (const side of [-1, 1]) {
      const plane = st => { const F = foil(n, 1), rows = st.map(([x, y, s, c, t]) => F.map(([u, v]) => V(side * x, y + v * t * c, s - MID + u * c))); B.loft(rows, (i, j) => { const u = F[j][0]; return u < .04 ? lip : white; }, { flip: side > 0 }); const tip = rows[rows.length - 1], m = tip.reduce((a, v) => a.add(v), V()).divideScalar(tip.length); for (let j = 0; j < tip.length; j++) { const a = tip[j], b = tip[(j + 1) % tip.length]; side > 0 ? B.tri(a, m, b, white) : B.tri(a, b, m, white); } };
      plane(WING); plane(TAIL);
      if (o.detail) for (const x of [6.2, 9.6, 15.2, 18.6, 23]) { const [, y, s, c] = surface(x, WING), z = s + c - MID; B.solid(K.kit.shape.ball(10, 6), new T.Matrix4().compose(V(side * x, y - .42, z - .7), new T.Quaternion(), V(.24, .34, 2.3)), white); }   // flap tracks
      for (const x of [11.68, 20.83]) {   // the engines on their pylons
        const [, y, s, c] = surface(x, WING), cy = y - 2.35, z0 = s - MID - 4.3, turn = o.detail ? 28 : 16, ring = (z, r) => Array.from({ length: turn }, (_, i) => { const a = i / turn * 2 * PI; return V(side * x + Math.cos(a) * r, cy + Math.sin(a) * r, z0 + z); }), body = (list) => B.loft(list.map(([z, r]) => ring(z, r)), i => list[i][2]);
        body([[1.15, 1.08, dark], [.3, 1.12, lip], [.06, 1.17, lip], [0, 1.24, lip], [.08, 1.33, lip], [.42, 1.4, lip]]); body([[.42, 1.4, aqua], [1.6, 1.47, aqua], [2.9, 1.42, aqua], [3.9, 1.26, aqua]]); body([[3.9, 1.26, metal], [3.86, 1.1, dark], [3.5, 1.02, dark]]); body([[3.5, .98, metal], [4.6, .84, metal], [5.6, .6, metal], [5.6, .52, dark], [5.2, .5, dark]]); body([[5.2, .36, dark], [6.2, .05, metal]]);
        B.loft([ring(1.15, 1.08), ring(1.16, .3), ring(.7, .02)], (i) => i ? metal : dark); if (o.detail) for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; B.box(side * x + Math.cos(a) * .7, cy + Math.sin(a) * .7, z0 + 1.08, .74, .14, .02, C('#4a4e53'), [0, 0, a]); }
        const p0 = V(side * x, cy + 1.2, z0 + 1.2), p1 = V(side * x, y + .1, s - MID + c * .1), w = .2, side4 = (a, b, h) => [V(a.x - w, a.y, a.z), V(a.x + w, a.y, a.z), V(b.x + w, b.y, b.z), V(b.x - w, b.y, b.z)]; B.loft([side4(p0, V(side * x, cy + .9, z0 + 4.9)), side4(p1, V(side * x, y - .2, s - MID + c * .5))], white, { flip: true }); B.loft([[V(p0.x - w, p0.y, p0.z), V(p0.x + w, p0.y, p0.z)], [V(p1.x - w, p1.y, p1.z), V(p1.x + w, p1.y, p1.z)]], white, { open: true }); engines.push(V(side * x, cy, z0 + 5.6));
      }
    }
    // the bulge where the wings meet the body, the aerial on the back
    B.solid(K.kit.shape.ball(24, 14), new T.Matrix4().compose(V(0, -2.35, 30 - MID), new T.Quaternion(), V(3.55, 1.42, 11.5)), C('#c3c7c8')); B.solid(K.kit.shape.ball(12, 8), new T.Matrix4().compose(V(0, 3.3, 33 - MID), new T.Quaternion(), V(.55, .42, 2.2)), white); for (const [s, y] of [[13, 4.72], [38, 3.25], [44, 3.25], [40, -3.25]]) B.box(0, y + Math.sign(y) * .2, s - MID, .05, .5, .35, white, [y > 0 ? -.4 : .4, 0, 0]);
    const m = B.mesh(K.mat({ vertexColors: true, roughness: .38, metalness: .18, side: T.DoubleSide }), 'Wings and engines'); return { m, engines: [engines[1], engines[0], engines[2], engines[3]] };
  }

  // the fin: its own picture, the flag flying forward on both sides
  function fin(o) {
    const S0 = 51.6, S1 = 70.7, A0 = 2.2, A1 = 14.2, PX = o.detail ? 44 : 24, W = Math.round((S1 - S0) * PX), H = Math.round((A1 - A0) * PX), c = document.createElement('canvas'); c.width = W * 2; c.height = H; const g = c.getContext('2d');
    for (const side of [-1, 1]) {
      const X = s => (side < 0 ? s - S0 : W / PX - (s - S0)) * PX, Y = y => (A1 - y) * PX; g.save(); g.setTransform(1, 0, 0, 1, side < 0 ? 0 : W, 0); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = WHITE; g.fillRect(0, 0, W, H);
      g.fillStyle = BLUE; g.beginPath(); [[51, 2], [61.8, 2], [62.6, 2.9], [62.0, 4.4], [61.9, 6], [63.2, 9], [65.0, 12], [66.0, 14.3], [51, 14.3]].forEach(([s, y], i) => g[i ? 'lineTo' : 'moveTo'](X(s), Y(y))); g.fill(); g.strokeStyle = GOLD; g.lineWidth = .06 * PX; g.beginPath(); [[62.6, 2.9], [62.0, 4.4], [61.9, 6], [63.2, 9], [65.0, 12], [66.0, 14.3]].forEach(([s, y], i) => g[i ? 'lineTo' : 'moveTo'](X(s) + (side < 0 ? 2 : -2), Y(y))); g.stroke();
      // the canton is toward the nose on both sides
      const fw = 3.5, fh = 2.1, s0 = 63.9, y0 = 9.5, x0 = Math.min(X(s0), X(s0 + fw)); for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f1efe9' : '#b0283a'; g.fillRect(x0, Y(y0) + i * fh / 13 * PX, fw * PX, fh / 13 * PX + 1); } const cw = fw * .4, cx = side < 0 ? x0 : x0 + (fw - cw) * PX; g.fillStyle = '#26305c'; g.fillRect(cx, Y(y0), cw * PX, fh * 7 / 13 * PX); g.fillStyle = '#f1efe9'; for (let j = 0; j < 9; j++) for (let i = 0; i < (j % 2 ? 5 : 6); i++) g.fillRect(cx + (i + (j % 2 ? 1 : .5)) * cw / 6 * PX - .6, Y(y0) + (j + .7) * fh * 7 / 13 / 9.6 * PX, 1.6, 1.6);
      g.fillStyle = '#23262a'; g.font = `${.95 * PX}px Arial, sans-serif`; g.textAlign = 'center'; g.fillText('28000', X(65.3), Y(5.3)); g.strokeStyle = 'rgba(40,48,58,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(66.2), Y(3.4)); g.lineTo(X(68.8), Y(13.6)); g.stroke();
      if (o.dirt) { const R = K.rng(9); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(40,36,30,${.1 * R()})`; g.fillRect(R() * W, R() * H, (1 + R() * 4) * PX, 1 + R() * 2); } } g.restore();
    }
    const t = K.tex(c, true); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; const n = o.detail ? 9 : 6, F = foil(n, 1), P = [], U = [], I = [], w = F.length;
    // each side its own half of the picture, so the points along the leading and trailing edge are there twice
    for (const side of [-1, 1]) { const from = P.length / 3; FIN.forEach(([y, s, ch, th]) => { for (let j = 0; j <= n; j++) { const [u, v] = F[j]; P.push(side * v * th * ch, y, s + u * ch - MID); const q = (s + u * ch - S0) / (S1 - S0); U.push(side < 0 ? q / 2 : .5 + (1 - q) / 2, (y - A0) / (A1 - A0)); } }); for (let i = 0; i < FIN.length - 1; i++) for (let j = 0; j < n; j++) { const a = from + i * (n + 1) + j, b = a + n + 1; side < 0 ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); } const top = from + (FIN.length - 1) * (n + 1); for (let j = 1; j < n; j++) side < 0 ? I.push(top, top + j, top + j + 1) : I.push(top, top + j + 1, top + j); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); const M = new T.Mesh(G, K.mat({ map: t, roughness: .36, metalness: .1, side: T.DoubleSide })); M.name = 'Fin'; return M;
  }

  // ---------- what the blast laid bare
  function wound(o) {
    const B = soup(), R = K.rng(1300), a0 = HOLE.s - 5, a1 = HOLE.s + 6, soot = C('#17191b'), grey = C('#5c6064'), foil0 = C('#8b8468'), prime = C('#5e6b4c'), bare = C('#9a9da0'), c = C();
    // the far wall and the roof, with its lining burnt in patches
    const rows = []; for (let s = a0; s <= a1 + .01; s += .5) { const r = []; for (let j = 0; j <= 16; j++) r.push(skin(s, .1 + j / 16 * 1.02 > 1 ? 1 : .1 + j / 16 * .9, -1).multiply(V(.955, .965, 1))); rows.push(r); } const near = rows.map((r, i) => r.map((v, j) => { const d = Math.abs(i / rows.length - .48) * 2, k = clamp(1.25 - d) * (.6 + .5 * R()); return c.copy(C(j > 9 ? '#a9a596' : '#7b7a70')).lerp(soot, clamp(k)).clone(); })); B.loft(rows, (i, j) => near[i][j], { open: true });
    for (const s of [a0, a1]) { const P = Array.from({ length: 24 }, (_, i) => { const a = i / 23, up = a <= .5; return skin(s, up ? a * 2 : 2 - a * 2, up ? -1 : 1).multiply(V(.95, .95, 1)); }), m = V(0, 0, s - MID); for (let i = 0; i < 23; i++) B.tri(m, P[i], P[i + 1], soot); }
    // frames every half metre, all the way round but where the blast went through; stringers between them, broken off
    for (let s = a0 + .3; s < a1; s += .508) for (const side of [-1, 1]) { let was = null; for (let j = 0; j <= 18; j++) { const v = skin(s, .06 + j / 18 * .94, side).multiply(V(.965, .97, 1)), [u, w] = [(s - HOLE.s), v.y - HOLE.y], ang = Math.atan2(w / 1.75, u / 2.75), [eu, ew] = edge(ang < 0 ? ang + 2 * PI : ang), out = side < 0 || Math.hypot(u / 2.75, w / 1.75) > Math.hypot(eu / 2.75, ew / 1.75) * (.8 + .22 * R()); if (was && out) B.box((was.x + v.x) / 2, (was.y + v.y) / 2, s - MID, .1, was.distanceTo(v) * 1.04, .05, side < 0 ? grey : prime, [0, 0, Math.atan2(v.y - was.y, v.x - was.x) - PI / 2]); was = out ? v : null; } }
    for (let j = 0; j < 15; j++) { const y = -1.9 + j * .27, half = Math.sqrt(Math.max(0, 1 - ((y - HOLE.y) / 1.9) ** 2)) * 2.7; if (half < .4) continue; for (const d of [-1, 1]) { const s1 = HOLE.s + d * half * (.5 + .42 * R()), s0 = HOLE.s + d * (half + 1.2), p = point(s0, y).multiply(V(.945, .95, 1)), q = point(s1, y).multiply(V(.955, .97, 1)); q.x += .02 + R() * .34; q.y += (R() - .5) * .3; B.rod(p, q, .022, bare); } }
    // the floor and its torn edge, what is left of the seats, bins
    const fy = -.72; B.box(-.6, fy, (a0 + a1) / 2 - MID, 4.6, .16, a1 - a0, C('#33353a')); for (let i = 0; i < 16; i++) { const s = a0 + (i + .5) / 16 * (a1 - a0), far = Math.abs(s - HOLE.s) > 2.6; B.box(1.7 + (far ? .85 : .1 + R() * .5), fy - .02, s - MID, far ? 1.7 : .7 + R() * .7, .1, .62, C(far ? '#33353a' : '#1b1c1f'), [0, R() * .3 - .15, far ? 0 : -.25 * R()]); }
    for (let i = 0; i < 9; i++) { const s = a0 + 1 + i * 1.1, gone = Math.abs(s - HOLE.s) < 1.7; for (const x of [-2.2, -1.55, .3, ...(gone ? [] : [1.0, 1.65])]) { const q = C('#46536b').lerp(soot, gone ? .55 : .2); B.box(x, fy + .42, s - MID, .5, .14, .5, q); B.box(x, fy + .82, s - MID + .27, .5, .78, .13, q, [-.14, 0, 0]); B.box(x, fy + .2, s - MID, .4, .3, .1, grey); } } B.box(-2.1, 1.55, (a0 + a1) / 2 - MID, .9, .5, a1 - a0, C('#8f8d84'));
    // torn skin round the edge: strips bent out and carried aft by the wind, paint outside, primer within
    const n = o.detail ? 58 : 34, blue = C(BLUE), white = C(WHITE), at = (u, v) => point(HOLE.s + u, clamp(HOLE.y + v, -3, 3)); for (let i = 0; i < n; i++) {
      const t0 = i / n * 2 * PI, t1 = (i + 1.12) / n * 2 * PI, [u0, v0] = edge(t0), [u1, v1] = edge(t1), long = (.25 + 1.15 * R() * R()) * (Math.cos(t0) > -.2 ? 1.1 : .55), bend = .5 + R() * 1.0, um = (u0 + u1) / 2, vm = (v0 + v1) / 2, h = Math.hypot(um, vm), ux = -um / h, vx = -vm / h; let A = at(u0 * 1.02, v0 * 1.02), D = at(u1 * 1.02, v1 * 1.02); const N = V(1, .25 * Math.sign(vm) * Math.min(1, Math.abs(vm)), 0).normalize(), y = HOLE.y + vm, skinCol = (y > 1.06 ? white : y > -.35 ? blue : C(METAL)).clone().lerp(soot, .45 + R() * .5);
      for (let k = 1; k <= 3; k++) { const e = k / 3, th = bend * e * 1.5, d = long / 3, dx = Math.cos(th), nx = Math.sin(th), off = V(0, vx * dx * d, ux * dx * d).addScaledVector(N, nx * d); off.z += d * .35 * e; const w = 1 - .28 * k * (.7 + R() * .5), A2 = A.clone().add(off), D2 = D.clone().add(off), m = A2.clone().lerp(D2, .5); A2.lerp(m, 1 - w); D2.lerp(m, 1 - w); const c0 = R() < .5 ? skinCol : prime.clone().lerp(soot, .5); B.tri(A, D, D2, c0); B.tri(A, D2, A2, c0); A = A2; D = D2; }
    }
    for (let i = 0; i < (o.detail ? 34 : 16); i++) { const [u, v] = edge(R() * 2 * PI); let p = at(u, v).multiply(V(.97, 1, 1)); const col = R() < .35 ? foil0 : R() < .6 ? soot : bare, r = R() < .3 ? .03 : .012; for (let k = 0; k < 4; k++) { const q = p.clone().add(V(.12 + R() * .16, (R() - .55) * .25, .16 + R() * .3)); B.rod(p, q, r, col); p = q; } }   // cables and lining in the wind
    return B.mesh(K.mat({ vertexColors: true, roughness: .8, metalness: .15, side: T.DoubleSide }), 'Inside the hole');
  }

  function build(S, opts = {}) {
    const o = { hole: false, dirt: 0, detail: !window.LOOK || LOOK.state.tier === 'full', ...opts }, group = new T.Group(); group.name = 'Air Force One'; const w = wings(o); group.add(fuselage(o), w.m, fin(o)); if (o.hole) group.add(wound(o));
    group.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.userData.noContact = true; } }); if (S) S.add(group);
    const p = point(HOLE.s, HOLE.y), n = V(p.x, .15, .1).normalize(); return { group, hole: o.hole ? { p, n, r: 2.75 } : null, engines: w.engines, point };
  }
  return { build, point, LENGTH: 70.66, SPAN: 59.94 };
})();
