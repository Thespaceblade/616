// 616 | What is painted on the bodies of core/people.js: one sheet of skin for everyone (its colour, its pores, how it shines) and the eyes.
//   PEOPLE.paint.skin(px)   { color, height, rough } canvases for the mesh's own sheet. The colour multiplies a figure's plain skin colour.
//   PEOPLE.paint.eyes(px)   four irises side by side: brown, hazel, blue, dark
// Tones that follow the shape (lips, cheeks, stubble, hollows) are on the vertices: core/people.js, tone().
(() => {
  'use strict';
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rng = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296);
  // Where a place on the front of the undistorted face lies on the sheet.
  const spots = () => PEOPLE.keep('spots', () => { const { P, corner, uv, n } = PEOPLE.data, L = []; const seen = new Set(); corner.forEach((v, c) => { if (v < 13380 && !seen.has(v) && P[v * 3 + 1] > 5.9 && P[v * 3 + 2] > .3) { seen.add(v); L.push([P[v * 3], P[v * 3 + 1], P[v * 3 + 2], uv[c * 2], uv[c * 2 + 1]]); } }); return L; });
  const at = (x, y) => { let b = null, d = 9; for (const q of spots()) { const e = Math.hypot(q[0] - x, q[1] - y) - q[2] * .05; if (e < d) { d = e; b = q; } } return [b[3], 1 - b[4]]; };
  function skin(N) {
    const R = rng(4021), C = canvas(N, N), M = N, H = canvas(M, M), G = canvas(N / 4, N / 4), g = C.getContext('2d'), h = H.getContext('2d'), r = G.getContext('2d'), S = N / 2048;
    g.fillStyle = 'rgb(212,212,212)'; g.fillRect(0, 0, N, N); h.fillStyle = '#808080'; h.fillRect(0, 0, M, M); r.fillStyle = 'rgb(0,232,0)'; r.fillRect(0, 0, N / 4, N / 4);
    const blot = (c, x, y, rx, ry, col, a) => { c.save(); c.translate(x, y); c.scale(rx, ry); const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.5, `rgba(${col},${a * .5})`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore(); };
    // No skin is one colour: large soft patches, small ones, and the fine red and brown grain between the pores.
    g.globalCompositeOperation = 'multiply'; for (let i = 0; i < 700; i++) blot(g, R() * N, R() * N, (16 + R() * 60) * S, (16 + R() * 60) * S, R() < .5 ? '255,205,192' : R() < .5 ? '226,218,196' : '232,206,214', .05 + R() * .13); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 90000; i++) { const v = R(); g.fillStyle = v < .55 ? `rgba(168,104,86,${.03 + R() * .06})` : v < .9 ? `rgba(255,246,236,${.03 + R() * .06})` : `rgba(120,86,70,${.05 + R() * .08})`; const s = (1 + R() * 2) * S; g.fillRect(R() * N, R() * N, s, s); }
    for (let i = 0; i < 260; i++) blot(g, R() * N, R() * N, (1.6 + R() * 2.4) * S, (1.6 + R() * 2.4) * S, '118,70,54', .05 + R() * .16);
    // Pores and the net of fine lines between them.
    for (let i = 0; i < 260000; i++) { const s = (1 + R()) * S; h.fillStyle = R() < .66 ? `rgba(70,70,70,${.1 + R() * .22})` : `rgba(178,178,178,${.08 + R() * .16})`; h.fillRect(R() * M, R() * M, s, s); }
    h.lineWidth = .8 * S; for (let i = 0; i < 26000; i++) { const x = R() * M, y = R() * M, a = R() * 7, l = (3 + R() * 7) * S; h.strokeStyle = `rgba(92,92,92,${.06 + R() * .1})`; h.beginPath(); h.moveTo(x, y); h.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); h.stroke(); }
    // The face, in places of its own: finer lines over the lips, larger pores on the nose and cheeks, and where it is oily.
    const p = (x, y, k) => { const q = at(x, y); return [q[0] * k, q[1] * k]; };
    for (let i = 0; i < 60; i++) { const x = (i / 59 - .5) * .44; for (const [y0, y1] of [[6.62, 6.7], [6.6, 6.5]]) { const a = p(x, y0, M), b = p(x * 1.04, y1, M); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 40 * S) continue; h.strokeStyle = `rgba(60,60,60,${.2 + R() * .2})`; h.lineWidth = (1 + R()) * S; h.beginPath(); h.moveTo(...a); h.lineTo(...b); h.stroke(); } }
    for (let i = 0; i < 2600; i++) { const x = (R() + R() - 1) * .55, y = 6.75 + R() * .5, q = p(x, y, M); h.fillStyle = `rgba(70,70,70,${.07 + R() * .12})`; h.beginPath(); h.arc(q[0] + (R() - .5) * 9 * S, q[1] + (R() - .5) * 9 * S, (.7 + R() * .7) * S, 0, 7); h.fill(); }
    const oil = (x, y, w, v) => { const q = p(x, y, N / 4); blot(r, q[0], q[1], w * S, w * S, `0,${v},0`, .8); };
    for (const x of [-.2, 0, .2]) oil(x, 7.85, 42, 178); oil(0, 7.1, 20, 160); oil(0, 6.9, 18, 150); for (const s of [-1, 1]) oil(s * .42, 7.05, 22, 190); for (const x of [-.15, 0, .15]) { oil(x, 6.66, 9, 120); oil(x, 6.53, 10, 112); }
    for (let i = 0; i < 9000; i++) { r.fillStyle = `rgba(0,${R() < .5 ? 205 : 255},0,${R() * .16})`; const s = 1 + R() * 2; r.fillRect(R() * N / 4, R() * N / 4, s, s); }
    return { color: C, height: H, rough: G };
  }
  function eyes(N) {
    const C = canvas(N * 4, N), g = C.getContext('2d'), R = rng(88);
    ['96,58,34', '112,94,56', '92,124,146', '52,34,26'].forEach((c, k) => {
      const X = k * N + N / 2, Y = N / 2, r = N * .172, t = c.split(',').map(Number), S = N / 256; g.save(); g.beginPath(); g.rect(k * N, 0, N, N); g.clip();
      const w = g.createRadialGradient(X, Y, r, X, Y, N * .5); w.addColorStop(0, '#e6dfd6'); w.addColorStop(.35, '#dccfc4'); w.addColorStop(.6, '#c9a699'); w.addColorStop(1, '#b07a6c'); g.fillStyle = w; g.fillRect(k * N, 0, N, N);
      for (let i = 0; i < 40; i++) { const a = (R() < .5 ? 0 : Math.PI) + (R() - .5) * 1.3, d = N * .46; g.strokeStyle = `rgba(168,62,52,${.08 + R() * .16})`; g.lineWidth = (.5 + R() * .8) * S; g.beginPath(); g.moveTo(X + Math.cos(a) * d, Y + Math.sin(a) * d); g.quadraticCurveTo(X + Math.cos(a + .15 * (R() - .5)) * d * .8, Y + Math.sin(a + .3 * (R() - .5)) * d * .8, X + Math.cos(a) * d * .56, Y + Math.sin(a + .2 * (R() - .5)) * d * .56); g.stroke(); }
      const q = g.createRadialGradient(X, Y, r * .3, X, Y, r * 1.06); q.addColorStop(0, `rgb(${t.map(v => Math.min(255, v * 1.5) | 0)})`); q.addColorStop(.55, `rgb(${t})`); q.addColorStop(.86, `rgb(${t.map(v => v * .5 | 0)})`); q.addColorStop(.95, 'rgb(30,24,24)'); q.addColorStop(1, 'rgba(60,50,48,0)'); g.fillStyle = q; g.beginPath(); g.arc(X, Y, r * 1.06, 0, 7); g.fill();
      for (let i = 0; i < 150; i++) { const a = R() * 7, b = .4 + R() * .15, e = .72 + R() * .24; g.strokeStyle = R() < .55 ? `rgba(${t.map(v => Math.min(255, v * 2) | 0)},.3)` : 'rgba(14,10,8,.3)'; g.lineWidth = (.6 + R()) * S; g.beginPath(); g.moveTo(X + Math.cos(a) * r * b, Y + Math.sin(a) * r * b); g.lineTo(X + Math.cos(a + .04) * r * e, Y + Math.sin(a + .04) * r * e); g.stroke(); }
      g.fillStyle = '#050404'; g.beginPath(); g.arc(X, Y, r * .4, 0, 7); g.fill(); g.restore();
    }); return C;
  }
  // Eight locks side by side, each a few dozen hairs that thin out to the tip (roots at the bottom); the first is close and whole, for the cap under the strands.
  function hair(W) {
    const H = W / 2, C = canvas(W, H), B = canvas(W, H), g = C.getContext('2d'), h = B.getContext('2d'), R = rng(515), w = W / 8, S = W / 1024; h.fillStyle = '#404040'; h.fillRect(0, 0, W, H); g.lineCap = h.lineCap = 'round';
    g.fillStyle = 'rgb(84,82,79)'; g.fillRect(0, 0, w, H);
    for (let k = 0; k < 8; k++) {
      g.save(); g.beginPath(); g.rect(k * w, 0, w, H); g.clip(); const n = k ? 78 - k * 4 : 170, m = (k + .5) * w;
      for (let i = 0; i < n; i++) {
        const deep = i / n, e = (R() * 2 - 1), x0 = m + e * w * (k ? .43 : .52), gather = k ? .45 + R() * .5 : 0, x1 = mix(x0, m + (R() - .5) * w * .3, gather), top = k ? H * (.02 + .62 * Math.pow(R(), 1.6) * (.4 + Math.abs(e))) : -4, v = (.34 + .26 * deep + .22 * (R() - .5)) * 255 | 0, bow = (R() - .5) * w * .12;
        for (const [c, col, lw] of [[g, `rgb(${v},${v * .985 | 0},${v * .96 | 0})`, 1.1 + R() * 1.5], [h, `rgb(${70 + v},${70 + v},${70 + v})`, 1.6]]) { const seg = 7; const y0 = k ? H * (1 - .16 * Math.pow(R(), 1.5)) + 2 : H + 4; let px = x0, py = y0; for (let j = 1; j <= seg; j++) { const s = j / seg, x = mix(x0, x1, s * s) + bow * Math.sin(s * 3.1), y = mix(y0, top, s); c.strokeStyle = col; c.lineWidth = lw * S * (k ? 1.25 - .75 * s : 1.2); c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke(); px = x; py = y; } }
      }
      g.restore();
    }
    return { color: C, height: B };
  }
  const mix = (a, b, t) => a + (b - a) * t;
  PEOPLE.paint = { skin, eyes, hair, at };
})();
