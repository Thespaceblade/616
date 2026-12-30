// 616 | district: Times Square. The bowtie where Broadway crosses Seventh Avenue, 42nd to 47th Street:
// Broadway's pedestrian plazas, Duffy Square with the red TKTS steps and its two bronzes, the signs and LED
// screens that hang on every building face round the square, One Times Square with its news zipper and the
// New Year's ball, theatre marquees on the side streets, subway entrances, yellow cabs and the crowd.
// The buildings themselves are the shared city's (NYC footprints); the district hangs its signs on their faces,
// each for the years that building stood. Survey: OpenStreetMap and those footprints (districts/times-data.js,
// made by tools/districts/osm.py times). Every advertisement,
// show title and shop name is invented. Metres about [40.758, -73.9855]; x east, z south.
// Avenue frame: e across the avenues (east-south-east), u uptown along them.
//
// By year: the plazas open in 2009 (plain paint), wear the blue "Cool Water, Hot Island" pattern in 2010-11,
// plain again to 2015, granite pavers and long benches from 2016. The red steps stand from 2008. The share of
// LED video grows with the years. Night and day share one model: at night the faces carry the light.
(() => {
  'use strict';
  const DATA = (K.districtData || {}).times; if (!DATA || !K.districts) return;
  const T = THREE, { std, rng, cv, tex, C, Batch } = K, pi = Math.PI;
  const GRID = K.GRID, UP = K.UP, EAST = K.EAST;
  const at2 = (e, u) => [EAST[0] * e + UP[0] * u, EAST[1] * e + UP[1] * u];
  const toEU = (x, z) => [x * EAST[0] + z * EAST[1], x * UP[0] + z * UP[1]];
  const pts = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, f[i + 1] / 10]); return o; };
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const eB = u => -43 - .234 * (u - 150);          // Broadway's line through the bowtie
  const HALF = DATA.plazaHalf / 10 + 2;       // kerb to kerb: the survey's carriageway and its gutters
  const DOWN = GRID, UPT = GRID + pi;               // headings: downtown, uptown

  // ---- the surveyed pieces, in district metres
  const PLAZA = DATA.plaza.map(pts), DRIVE = DATA.drive.map(([av, lanes, f]) => ({ av, lanes, pts: pts(f) }));
  const AVE = DRIVE.find(d => d.av), aveEU = AVE.pts.map(p => toEU(...p)).sort((a, b) => a[1] - b[1]);
  const e7 = u => { const l = aveEU; if (u <= l[0][1]) return l[0][0]; for (let i = 1; i < l.length; i++) if (u <= l[i][1]) return l[i - 1][0] + (l[i][0] - l[i - 1][0]) * (u - l[i - 1][1]) / (l[i][1] - l[i - 1][1] || 1); return l[l.length - 1][0]; };
  // each plaza strip as a ring: the survey's centreline, HALF to either side
  const strip = (line, half) => { const L = [], Rr = []; line.forEach((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d; L.push([p[0] + nx * half, p[1] + nz * half]); Rr.push([p[0] - nx * half, p[1] - nz * half]); }); return L.concat(Rr.reverse()); };
  const STRIPS = PLAZA.map(l => strip(l, HALF));
  // Duffy Square: between Broadway's plaza and Seventh Avenue's west kerb, 46th to 47th Street
  const DUFFY = (() => { const W = [], E = []; for (let u = 79; u <= 144; u += 13) { W.push(at2(eB(u) + HALF * .55, u)); E.push(at2(e7(u) - 8.6, u)); } return W.concat(E.reverse()); })();
  const TKR = pts(DATA.tkts), TK = (() => { const p = TKR.map(q => toEU(...q)), es = p.map(q => q[0]), us = p.map(q => q[1]); return { e: (Math.min(...es) + Math.max(...es)) / 2, u: (Math.min(...us) + Math.max(...us)) / 2, w: Math.min(12, Math.max(...es) - Math.min(...es)), l: Math.min(24, Math.max(...us) - Math.min(...us)) }; })();
  const OTS = { h: DATA.ots[0] / 10, ring: pts(DATA.ots[1]) }; OTS.x = OTS.ring.reduce((s, p) => s + p[0], 0) / OTS.ring.length; OTS.z = OTS.ring.reduce((s, p) => s + p[1], 0) / OTS.ring.length;
  const STEPS = 27, RISE = 4.9 / STEPS, TREAD = (TK.l - 3.2) / STEPS;

  // ------------------------------------------------------------------ instanced parts
  function kit(lo) {
    const groups = new Map(); let parent = new T.Matrix4();
    const G = { box: new T.BoxGeometry(), cyl: new T.CylinderGeometry(1, 1, 1, lo ? 6 : 10), ball: new T.IcosahedronGeometry(1, 1) };
    const mat = (x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    function at(x, y, z, ry, fn) { const prev = parent; parent = parent.clone().multiply(mat(x, y, z, 1, 1, 1, 0, ry, 0)); fn(); parent = prev; }
    function part(g, m, col, tr) { const k = g.uuid + m.uuid; if (!groups.has(k)) groups.set(k, { g, m, list: [] }); groups.get(k).list.push([parent.clone().multiply(tr), C(col)]); }
    const box = (m, col, x, y, z, w, h, d, rx, ry, rz) => part(G.box, m, col, mat(x, y, z, w, h, d, rx, ry, rz));
    const cyl = (m, col, x, y, z, r, h, rx, rz) => part(G.cyl, m, col, mat(x, y, z, r, h, r, rx, 0, rz));
    const ball = (m, col, x, y, z, w, h = w, d = w) => part(G.ball, m, col, mat(x, y, z, w, h, d));
    function rod(m, col, a, b, r) { const A = new T.Vector3(...a), B = new T.Vector3(...b), u = B.clone().sub(A); part(G.cyl, m, col, new T.Matrix4().compose(A.lerp(B, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), u.clone().normalize()), new T.Vector3(r, u.length(), r))); }
    function finish(group, name, shadow) {
      for (const { g, m, list } of groups.values()) {
        const im = new T.InstancedMesh(g, m, list.length);
        list.forEach(([a, b], i) => { im.setMatrixAt(i, a); im.setColorAt(i, b); });
        im.castShadow = !!shadow && !m.userData.flat; im.receiveShadow = !m.userData.flat; im.name = name; im.frustumCulled = false; group.add(im);
      }
      groups.clear();
    }
    const any = (g, m, col, x, y, z, w, h, d, ry = 0) => part(g, m, col, mat(x, y, z, w, h, d, 0, ry));   // K.nature.tree's put
    const crown = (col, x, y, z, w, h) => part(K.leaves.clump(true), K.leaves.mat, col, mat(x, y, z, w, h, w, 0, x));
    return { any, at, box, cyl, ball, crown, rod, finish };
  }

  // ------------------------------------------------------------------ signs: one atlas of invented advertisements
  const ADS = [
    ['show', 'SKYLARK', 'THE NEW MUSICAL', '#0c0a0a', '#e6b84a'], ['show', 'THE LANTERN', 'NOW ON BROADWAY', '#3a0508', '#ffe2a0'],
    ['show', 'CROWN STREET', 'BEST MUSICAL', '#0d1830', '#f7f2e8'], ['show', 'MIDNIGHT REVUE', 'TICKETS NOW', '#1b0b2b', '#ff6ad5'],
    ['soda', 'FIZZ', 'OPEN A SMILE', '#d8141c', '#ffffff'], ['soda', 'POLAR', 'ICE COLD', '#0a3c96', '#ffffff'],
    ['tech', 'VANTA 3D', 'SEE IT IN 3D', '#04122e', '#53d2ff'], ['tech', 'KORVA', 'THE NEW SMARTPHONE', '#101010', '#ffffff'],
    ['tech', 'HALCYON HD', 'FULL HD LED TV', '#1a1a1a', '#9cf06b'], ['wireless', 'NOVA', 'MOBILE', '#e2007a', '#ffffff'],
    ['wireless', 'ORBIT 7', 'FASTER', '#ff6a00', '#ffffff'], ['fashion', 'ASTOR & LANE', 'NEW YORK', '#f2f0ec', '#111111'],
    ['fashion', 'DENIM 47', 'NEW SEASON', '#24395e', '#f3e9d2'], ['film', 'IRON TIDE', 'THIS SUMMER', '#0b1c24', '#f28c28'],
    ['film', 'NIGHT HARBOR', 'IN THEATERS FRIDAY', '#161616', '#e9e2cf'], ['film', 'STARFALL', 'ONLY IN THEATERS', '#060b1e', '#9ec4ff'],
    ['bank', 'MERIDIAN BANK', 'BANKING FOR NEW YORK', '#0d6b3a', '#ffffff'], ['bank', 'SUMMIT LIFE', 'PLAN AHEAD', '#003b6f', '#ffd24a'],
    ['news', 'CHANNEL 9', 'LIVE', '#b8000c', '#ffffff'], ['candy', 'CHOCO JOY', 'WORLD', '#ffd200', '#5a2a12'],
    ['watch', 'WESTHOLM', 'GENEVE', '#0a0a0a', '#d9b45a'], ['air', 'BLUE LINE', 'FLY NONSTOP', '#2a8fd6', '#ffffff'],
    ['tv', 'THE PRECINCT', 'TUESDAYS 10/9c', '#2b0f3d', '#ffffff'], ['toy', 'TOYTOWN', 'TIMES SQUARE', '#ffffff', '#e8212b'],
    ['soda', 'GINGER GOLD', 'REFRESH', '#0f5a2a', '#ffe9a6'], ['fashion', 'LUMEN', 'EYEWEAR', '#d9d4cc', '#222222'],
    ['tech', 'PARAGON', 'CAMERAS', '#111111', '#ff2a2a'], ['show', 'BROADWAY BEAT', 'NOW PLAYING', '#000000', '#ffffff'],
  ];
  const shade = (hex, k) => { const c = C(hex); return '#' + (k > 0 ? c.lerp(C('#ffffff'), k) : c.multiplyScalar(1 + k)).getHexString(); };
  // Pictures for the advertisements, each drawn about (x, y) at height h: lit from the upper left, like a studio photograph.
  const lit = (g, x, w, a, b, c) => { const q = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); q.addColorStop(0, a); q.addColorStop(.35, b); q.addColorStop(1, c); return q; };
  function drawBottle(g, x, y, h, col) {
    const w = h * .3, body = () => { g.beginPath(); g.moveTo(x - w * .16, y - h * .5); g.lineTo(x + w * .16, y - h * .5); g.lineTo(x + w * .18, y - h * .3); g.bezierCurveTo(x + w * .22, y - h * .17, x + w * .5, y - h * .16, x + w * .46, y + h * .02); g.bezierCurveTo(x + w * .36, y + h * .14, x + w * .42, y + h * .2, x + w * .46, y + h * .3); g.lineTo(x + w * .42, y + h * .5); g.lineTo(x - w * .42, y + h * .5); g.lineTo(x - w * .46, y + h * .3); g.bezierCurveTo(x - w * .42, y + h * .2, x - w * .36, y + h * .14, x - w * .46, y + h * .02); g.bezierCurveTo(x - w * .5, y - h * .16, x - w * .22, y - h * .17, x - w * .18, y - h * .3); g.closePath(); };
    g.save(); body(); g.fillStyle = lit(g, x, w, '#3a1206', '#a8451c', '#250a03'); g.fill(); g.clip(); g.fillStyle = 'rgba(255,190,120,.5)'; g.fillRect(x - w * .3, y - h * .3, w * .1, h * .8); g.fillStyle = col; g.fillRect(x - w, y - h * .02, w * 2, h * .2); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + w * .1, y - h * .5, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(x + Math.sin(i * 7.1) * w * .45, y - h * .2 + (i * 37 % 70) / 100 * h, h * .006 * (1 + i % 3), 0, 7); g.fill(); } g.restore();
    g.fillStyle = '#d9d9d6'; g.fillRect(x - w * .2, y - h * .54, w * .4, h * .055);
  }
  // head and shoulders, or down to the waist: h is what is seen of them
  function drawModel(g, x, y, h, o) {
    const u = h / 10, sk = o.skin || '#c98e68', dk = o.dark || '#6e4029', hi = o.light || '#efc19a', W = o.wear || '#1c1d22';
    g.save(); g.translate(x, y); if (o.flip) g.scale(-1, 1);
    if (o.long) { g.fillStyle = o.hair; g.beginPath(); g.moveTo(-1.5 * u, -7.8 * u); g.bezierCurveTo(-2.3 * u, -5 * u, -2.4 * u, -3 * u, -1.9 * u, -1.6 * u); g.lineTo(1.8 * u, -1.6 * u); g.bezierCurveTo(2.2 * u, -4 * u, 2 * u, -6 * u, 1.4 * u, -8 * u); g.fill(); }
    g.fillStyle = lit(g, 0, 2 * u, hi, sk, dk); g.beginPath(); g.moveTo(-.75 * u, -5.4 * u); g.lineTo(-.85 * u, -3.5 * u); g.lineTo(.95 * u, -3.5 * u); g.lineTo(.8 * u, -5.4 * u); g.fill();
    g.fillStyle = lit(g, 0, 7 * u, shade(W, .28), W, shade(W, -.45)); g.beginPath(); g.moveTo(-.95 * u, -4 * u); g.bezierCurveTo(-2.2 * u, -3.5 * u, -3.4 * u, -3.4 * u, -3.7 * u, -2 * u); g.lineTo(-4 * u, 0); g.lineTo(4 * u, 0); g.lineTo(3.8 * u, -2 * u); g.bezierCurveTo(3.4 * u, -3.4 * u, 2.2 * u, -3.5 * u, 1.05 * u, -4 * u); g.quadraticCurveTo(0, -2.5 * u, -.95 * u, -4 * u); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = u * .12; g.beginPath(); g.moveTo(-.9 * u, -3.9 * u); g.lineTo(-.2 * u, -1.2 * u); g.lineTo(0, 0); g.moveTo(1 * u, -3.9 * u); g.lineTo(.2 * u, -1.2 * u); g.stroke();
    g.fillStyle = lit(g, 0, 2.7 * u, hi, sk, dk); g.beginPath(); g.moveTo(-1.18 * u, -7.4 * u); g.bezierCurveTo(-1.25 * u, -6 * u, -.95 * u, -5.1 * u, 0, -4.75 * u); g.bezierCurveTo(.95 * u, -5.1 * u, 1.25 * u, -6 * u, 1.18 * u, -7.4 * u); g.bezierCurveTo(1 * u, -8.9 * u, -1 * u, -8.9 * u, -1.18 * u, -7.4 * u); g.fill();
    g.fillStyle = o.hair; g.beginPath(); g.moveTo(-1.32 * u, -6.7 * u); g.bezierCurveTo(-1.7 * u, -9.4 * u, 1.7 * u, -9.6 * u, 1.34 * u, -6.7 * u); g.bezierCurveTo(1.1 * u, -7.7 * u, .5 * u, -8.1 * u, -.5 * u, -7.95 * u); g.bezierCurveTo(-1 * u, -7.8 * u, -1.15 * u, -7.3 * u, -1.32 * u, -6.7 * u); g.fill();
    if (o.shades) { g.fillStyle = '#0c0d10'; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * .52 * u, -6.8 * u, .46 * u, .36 * u, 0, 0, 7); g.fill(); } g.fillRect(-1.2 * u, -6.98 * u, 2.4 * u, .1 * u); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-.75 * u, -7 * u, .25 * u, .12 * u); }
    else { g.fillStyle = '#2a1a14'; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * .5 * u, -6.75 * u, .2 * u, .09 * u, 0, 0, 7); g.fill(); g.fillRect(q * .5 * u - .27 * u, -7.08 * u, .54 * u, .08 * u); } }
    g.fillStyle = 'rgba(90,40,28,.55)'; g.beginPath(); g.moveTo(.04 * u, -6.6 * u); g.lineTo(.24 * u, -6.02 * u); g.lineTo(-.04 * u, -5.98 * u); g.fill(); g.fillStyle = o.lip || '#8e4a3e'; g.beginPath(); g.ellipse(0, -5.55 * u, .34 * u, .1 * u, 0, 0, 7); g.fill();
    g.restore();
  }
  function drawSkyline(g, x, y, w, h, col, R, windows) { for (let q = x; q < x + w;) { const bw = w * (.025 + R() * .05), bh = h * (.3 + R() * .7); g.fillStyle = col; g.fillRect(q, y - bh, bw + 1, bh); if (windows) { g.fillStyle = windows; for (let k = 0; k < bh * bw / 60; k++) if (R() < .4) g.fillRect(q + 2 + R() * (bw - 5), y - bh + 3 + R() * (bh - 6), 2, 2); } q += bw; } }
  const glowAt = (g, x, y, r, c, box) => { const q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(...box); };
  const HUES = [['#c98e68', '#6e4029', '#efc19a', '#2a1a12'], ['#8a5638', '#3c2216', '#b9805a', '#120d0b'], ['#e0ac86', '#8f5a3e', '#f8d5b4', '#7a4a22'], ['#b97d56', '#5d3623', '#dda880', '#1b120e']];
  const model = (g, x, y, h, R, o = {}) => { const q = HUES[R() * 4 | 0]; drawModel(g, x, y, h, { skin: q[0], dark: q[1], light: q[2], hair: q[3], long: R() < .5, flip: R() < .5, ...o }); };
  const PICTURE = {
    soda(g, x, y, w, h, fg, bg, R, wide) { glowAt(g, x + w * (wide ? .84 : .5), y + h * .45, h * .8, 'rgba(255,255,255,.34)', [x, y, w, h]); g.strokeStyle = fg; g.globalAlpha = .92; for (const [d, t] of [[0, .06], [.1, .018]]) { g.lineWidth = h * t; g.beginPath(); g.moveTo(x, y + h * (.8 + d)); g.bezierCurveTo(x + w * .3, y + h * (.55 + d), x + w * .6, y + h * (1.02 + d), x + w, y + h * (.7 + d)); g.stroke(); } g.globalAlpha = 1; if (wide) drawBottle(g, x + w * .85, y + h * .52, h * .84, fg); else drawBottle(g, x + w / 2, y + h * .3, h * .5, fg); },
    tech(g, x, y, w, h, fg, bg, R, wide) {
      const cx = wide ? x + w * .76 : x + w / 2, pw = wide ? Math.min(h * .98, w * .42) : w * .76, ph = pw * .6, py = wide ? y + h * .5 - ph / 2 : y + h * .2; glowAt(g, cx, py + ph / 2, pw, 'rgba(255,255,255,.2)', [x, y, w, h]);
      g.fillStyle = '#050608'; g.fillRect(cx - pw / 2, py, pw, ph); const s = g.createLinearGradient(0, py, 0, py + ph); s.addColorStop(0, '#17305c'); s.addColorStop(.52, '#e8895a'); s.addColorStop(.56, '#f6c987'); s.addColorStop(.6, '#2b4a5c'); s.addColorStop(1, '#0c1a24'); g.fillStyle = s; g.fillRect(cx - pw * .47, py + ph * .05, pw * .94, ph * .88);
      g.save(); g.beginPath(); g.rect(cx - pw * .47, py + ph * .05, pw * .94, ph * .88); g.clip(); drawSkyline(g, cx - pw * .47, py + ph * .58, pw * .94, ph * .36, '#141c2c', R, '#ffd27a'); g.fillStyle = 'rgba(255,220,170,.5)'; for (let i = 0; i < 14; i++) g.fillRect(cx - pw * .4 + R() * pw * .8, py + ph * (.64 + R() * .26), pw * .06, 1.5); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(cx - pw * .47, py); g.lineTo(cx - pw * .1, py); g.lineTo(cx - pw * .35, py + ph); g.lineTo(cx - pw * .47, py + ph); g.fill(); g.restore();
      g.strokeStyle = '#7d8790'; g.lineWidth = Math.max(1, pw * .012); g.strokeRect(cx - pw / 2, py, pw, ph); g.fillStyle = '#3a3f45'; g.fillRect(cx - pw * .05, py + ph, pw * .1, ph * .08); g.fillRect(cx - pw * .2, py + ph * 1.07, pw * .4, ph * .025);
    },
    fashion(g, x, y, w, h, fg, bg, R, wide, title) { const c = C(bg).getHSL({}).l > .5; glowAt(g, x + w * (wide ? .78 : .5), y + h * .35, h * .75, c ? 'rgba(255,255,255,.8)' : 'rgba(150,170,200,.4)', [x, y, w, h]); model(g, wide ? x + w * .79 : x + w / 2, y + h * (wide ? 1.04 : 1), h * (wide ? 1.02 : Math.min(.86, w / h * 1.1)), R, { wear: c ? '#22252c' : '#d8cfbd', shades: title === 'LUMEN' }); if (wide && w / h > 2.4) model(g, x + w * .93, y + h * 1.12, h * .92, R, { wear: c ? '#6d5442' : '#3b5478' }); },
    watch(g, x, y, w, h, fg, bg, R, wide) { const cx = wide ? x + w * .8 : x + w / 2, r = wide ? h * .4 : w * .36, cy = wide ? y + h / 2 : y + h * .3; glowAt(g, cx, cy, r * 2.2, 'rgba(217,180,90,.35)', [x, y, w, h]); g.fillStyle = '#2a211a'; g.fillRect(cx - r * .55, y - 4, r * 1.1, h + 8); g.fillStyle = lit(g, cx, r * 2, '#f7e3ad', '#b98c3c', '#5a3d14'); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(cx, cy, r * .84, 0, 7); g.fill(); g.strokeStyle = '#1c1712'; for (let k = 0; k < 60; k++) { const a = k * PI2 / 60, q = k % 5 ? .78 : .68; g.lineWidth = k % 5 ? r * .012 : r * .04; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * q, cy + Math.sin(a) * r * q); g.lineTo(cx + Math.cos(a) * r * .81, cy + Math.sin(a) * r * .81); g.stroke(); } for (const [a, q, t] of [[-2.6, .42, .06], [-.55, .62, .045]]) { g.lineWidth = r * t; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * q, cy + Math.sin(a) * r * q); g.stroke(); } },
    film(g, x, y, w, h, fg, bg, R, wide, title) {
      const hz = y + h * .74, sx = wide ? x + w * .76 : x + w / 2; const s = g.createLinearGradient(0, y, 0, hz); s.addColorStop(0, bg); s.addColorStop(.7, shade(fg, -.62)); s.addColorStop(1, shade(fg, -.1)); g.fillStyle = s; g.fillRect(x, y, w, h); glowAt(g, sx, hz - h * .1, h * .62, fg + 'cc', [x, y, w, h * .74]);
      if (title === 'STARFALL') { for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${.3 + R() * .7})`; g.fillRect(x + R() * w, y + R() * h * .6, 1.6, 1.6); } g.strokeStyle = '#e6f1ff'; for (let i = 0; i < 5; i++) { const q = x + w * R(), v = y + h * R() * .4; g.lineWidth = 2; g.beginPath(); g.moveTo(q, v); g.lineTo(q - h * .3, v + h * .22); g.stroke(); } drawSkyline(g, x, hz, w, h * .3, '#060a18', R, '#ffd98a'); g.fillStyle = '#04060f'; g.fillRect(x, hz, w, h); }
      else { g.fillStyle = '#071016'; g.fillRect(x, hz, w, h); g.fillStyle = fg; g.globalAlpha = .35; for (let i = 0; i < 40; i++) g.fillRect(sx + (R() - .5) * h * .9, hz + R() * h * .24, h * .12 * R(), 1.6); g.globalAlpha = 1; g.fillStyle = '#05090c'; const L = h * .62; g.beginPath(); g.moveTo(sx - L * .8, hz - L * .16); g.lineTo(sx + L * .75, hz - L * .2); g.lineTo(sx + L * .6, hz + L * .05); g.lineTo(sx - L * .7, hz + L * .05); g.fill(); g.fillRect(sx - L * .1, hz - L * .44, L * .34, L * .3); g.fillRect(sx + L * .02, hz - L * .62, L * .1, L * .2); g.fillRect(sx - L * .45, hz - L * .55, L * .02, L * .4); }
      g.fillStyle = 'rgba(255,255,255,.5)'; g.font = `600 ${Math.max(6, h * .035)}px Arial, sans-serif`; g.textAlign = 'center'; g.fillText('DIRECTED BY  ·  WRITTEN BY  ·  MUSIC BY  ·  PRODUCED BY', wide ? x + w * .42 : x + w / 2, y + h * .95, w * .8);
    },
    wireless(g, x, y, w, h, fg, bg, R, wide) { g.strokeStyle = fg; for (let i = 1; i < 7; i++) { g.globalAlpha = .5 - i * .06; g.lineWidth = h * .035; g.beginPath(); g.arc(x + w * (wide ? .84 : .5), y + h * (wide ? .56 : .3), h * .1 * i, -2.3, .7); g.stroke(); } g.globalAlpha = 1; const px = x + w * (wide ? .84 : .5), py = y + h * (wide ? .54 : .28), ph = h * (wide ? .74 : .42), pw = ph * .5; g.fillStyle = '#0b0c0e'; g.fillRect(px - pw / 2, py - ph / 2, pw, ph); g.fillStyle = lit(g, px, pw, '#5fc6e8', '#2f7fc2', '#1d2f6e'); g.fillRect(px - pw * .42, py - ph * .38, pw * .84, ph * .74); for (let i = 0; i < 12; i++) { g.fillStyle = ['#ffffff', '#ffd24a', '#7ee08a', '#ff7b6b'][i % 4]; g.fillRect(px - pw * .34 + i % 3 * pw * .25, py - ph * .32 + (i / 3 | 0) * ph * .15, pw * .17, ph * .09); } },
    sweets(g, x, y, w, h, fg, bg, R) { const cs = ['#e8212b', '#1f5fd6', '#13a34a', '#ff8a00', '#8a2be2', '#f4c9d6']; for (let i = 0; i < 34; i++) { const a = x + w * R(), v = R() < .5 ? y + h * R() * .24 : y + h * (.84 + R() * .2), r = h * (.045 + R() * .05), c = cs[i % 6]; g.fillStyle = shade(c, -.2); for (const q of [-1, 1]) { g.beginPath(); g.moveTo(a, v); g.lineTo(a + q * r * 1.9, v - r * .7); g.lineTo(a + q * r * 1.9, v + r * .7); g.fill(); } g.fillStyle = c; g.beginPath(); g.arc(a, v, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(a - r * .35, v - r * .4, r * .3, r * .16, -.6, 0, 7); g.fill(); } },
    news(g, x, y, w, h, fg, bg, R, wide) { if (wide) { drawSkyline(g, x, y + h * .74, w, h * .5, 'rgba(60,0,6,.55)', R, 'rgba(255,220,180,.5)'); model(g, x + w * .8, y + h * .76, h * .74, R, { wear: '#232a3c', long: false }); } else { drawSkyline(g, x, y + h * .74, w, h * .3, 'rgba(60,0,6,.55)', R, 'rgba(255,220,180,.5)'); model(g, x + w / 2, y + h * .75, Math.min(h * .6, w * 1.1), R, { wear: '#232a3c' }); } g.fillStyle = '#111'; g.fillRect(x, y + h * .74, w, h * .26); g.fillStyle = '#fff'; g.fillRect(x, y + h * .74, w, h * .02); g.font = `700 ${h * .13}px Arial, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('WEATHER  •  TRAFFIC  •  SPORTS', x + w * .03, y + h * .885, w * .94); },
    tv(g, x, y, w, h, fg, bg, R, wide) { drawSkyline(g, x, y + h, w, h * .72, shade(bg, -.5), R, '#ffcf7a'); const n = wide ? 3 : 2; for (let i = 0; i < n; i++) model(g, x + w * (wide ? .66 + i * .13 : .32 + i * .36), y + h * 1.06, h * (wide ? .92 : .5) * (i === 1 ? 1.06 : .95), R, { wear: ['#20263a', '#3a2a24', '#2b2f33'][i], long: i === 1 }); },
    show(g, x, y, w, h, fg, bg, R, wide) { for (let i = 0; i < 9; i++) for (const s of [0, 1]) { const q = w * .022, a = s ? x + w - (i + 1) * q : x + i * q; g.fillStyle = i % 2 ? 'rgba(150,20,24,.85)' : 'rgba(84,8,12,.85)'; g.beginPath(); g.moveTo(a, y); g.lineTo(a + q + 1, y); g.lineTo(a + q + 1 + (s ? 1 : -1) * i * q * .1, y + h); g.lineTo(a + (s ? 1 : -1) * i * q * .1, y + h); g.fill(); } for (const s of [-1, 1]) { g.fillStyle = 'rgba(255,240,200,.09)'; g.beginPath(); g.moveTo(x + w * (.5 + s * .4), y); g.lineTo(x + w * .3, y + h); g.lineTo(x + w * .7, y + h); g.fill(); } g.strokeStyle = fg; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, w - 12, h - 12); const n = Math.round(w / 22); for (let i = 0; i <= n; i++) for (const v of [13, h - 13]) { g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(x + 14 + i * (w - 28) / n, y + v, 2.8, 0, 7); g.fill(); } },
    bank(g, x, y, w, h, fg, bg, R, wide) { drawSkyline(g, x, y + h, w, h * .5, shade(bg, .12), R); const cx = wide ? x + w * .17 : x + w / 2, cy = wide ? y + h / 2 : y + h * .27, r = Math.min(w * .12, h * .27) * (wide ? 1 : 1.3); g.fillStyle = fg; for (let i = 0; i < 4; i++) g.fillRect(cx - r * .8 + i * r * .45, cy - r * .3, r * .24, r * .9); g.fillRect(cx - r, cy + r * .66, r * 2, r * .2); g.beginPath(); g.moveTo(cx - r, cy - r * .4); g.lineTo(cx, cy - r); g.lineTo(cx + r, cy - r * .4); g.fill(); },
    air(g, x, y, w, h, fg, bg, R, wide) { const s = g.createLinearGradient(0, y, 0, y + h); s.addColorStop(0, '#1b62ad'); s.addColorStop(1, '#bfe0f2'); g.fillStyle = s; g.fillRect(x, y, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(x + R() * w, y + h * (.86 + R() * .16), h * (.12 + R() * .2), h * .08, 0, 0, 7); g.fill(); } const cx = x + w * (wide ? .8 : .5), cy = y + h * .27, L = h * (wide ? .34 : .3); g.fillStyle = '#f4f7fa'; g.save(); g.translate(cx, cy); g.rotate(-.2); g.beginPath(); g.ellipse(0, 0, L, L * .1, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-L * .9, 0); g.lineTo(-L * 1.05, -L * .34); g.lineTo(-L * .8, -L * .34); g.lineTo(-L * .55, 0); g.fill(); g.fillStyle = '#c4d0da'; g.beginPath(); g.moveTo(L * .15, L * .02); g.lineTo(-L * .35, L * .42); g.lineTo(-L * .15, L * .42); g.lineTo(L * .4, L * .02); g.fill(); g.restore(); },
  }, PI2 = pi * 2;
  Object.assign(PICTURE, { candy: PICTURE.sweets, toy: PICTURE.sweets });
  function paintAd(g, x, y, w, h, ad, R) {
    const [type, title, sub, bg, fg] = ad;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const grd = g.createLinearGradient(x, y, x + w, y + h); grd.addColorStop(0, shade(bg, .06)); grd.addColorStop(1, shade(bg, -.35));
    g.fillStyle = grd; g.fillRect(x, y, w, h);
    const wide = w / h > 1.6, tall = h / w > 1.4, serif = type === 'show' || type === 'watch' || type === 'fashion', half = wide && type !== 'show' && type !== 'candy' && type !== 'toy';
    const big = Math.min(h * (wide ? .36 : .2), (half ? w * .56 : w * .84) / Math.max(3, title.length * .66));
    PICTURE[type](g, x, y, w, h, fg, bg, R, wide, title);
    const tx = half ? x + w * (type === 'bank' ? .62 : .34) : x + w / 2, maxW = half ? w * .58 : w * .84, ty = wide ? y + h * (type === 'news' ? .34 : .45) : y + h * (type === 'show' ? .42 : type === 'candy' || type === 'toy' ? .48 : type === 'news' ? .1 : .7), dark = C(bg).getHSL({}).l < .55 || type === 'film';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!wide && !['show', 'candy', 'toy', 'news'].includes(type)) { const q = g.createLinearGradient(0, y + h * .5, 0, y + h); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.3, dark ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.86)'); g.fillStyle = q; g.fillRect(x, y + h * .5, w, h * .5); }
    const font = serif ? `${type === 'show' ? 'italic ' : ''}700 ${big}px Georgia, serif` : type === 'film' || type === 'tv' ? `700 ${big}px 'Trebuchet MS', Arial, sans-serif` : `900 ${big}px 'Arial Black', Impact, sans-serif`;
    g.font = font; if (dark) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(title, tx + big * .035, ty + big * .045, maxW); } g.fillStyle = fg; g.fillText(title, tx, ty, maxW);
    g.font = `600 ${Math.max(9, big * .34)}px Arial, sans-serif`; g.fillText(sub, tx, ty + big * .82, maxW);
    // the seams of the vinyl, and the shade under the light bar
    g.fillStyle = 'rgba(0,0,0,.07)'; for (let q = x + 128; q < x + w - 20; q += 128) g.fillRect(q, y, 1.5, h); const v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, 'rgba(255,255,255,.12)'); v.addColorStop(.3, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = v; g.fillRect(x, y, w, h);
    g.restore();
  }
  // Textures are made once and shared by every build (the map's two levels, each scene).
  const cache = {};
  const once = (key, make) => cache[key] || (cache[key] = make());
  const keepTex = t => { K.shared(t); return t; };
  function adAtlas(small) {
    return once('ads' + (small ? 's' : ''), () => {
      const R = rng(2011), k = small ? .5 : 1, W = 2048 * k, H = 2048 * k, cells = [];
      const rows = [256, 256, 256, 256, 256, 256, 512];
      const c = cv(W, H, g => {
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.scale(k, k);
        let y = 0, n = 0;
        rows.forEach((rh, ri) => {
          let x = 0;
          const widths = ri === 6 ? [256, 256, 192, 192, 256, 384, 512] : ri % 2 ? [512, 256, 768, 512] : [1024, 256, 384, 384];
          for (const w0 of widths) {
            const w = Math.min(w0, 2048 - x); if (w < 96) break;
            const ad = ADS[(n * 7 + ri * 3) % ADS.length]; paintAd(g, x + 2, y + 2, w - 4, rh - 4, ad, R); n++;
            cells.push({ name: ad[1], u0: (x + 3) / 2048, u1: (x + w - 3) / 2048, v0: 1 - (y + rh - 3) / 2048, v1: 1 - (y + 3) / 2048, a: w / rh });
            x += w;
          }
          y += rh;
        });
      });
      const t = keepTex(tex(c)); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8;
      return { t, cells };
    });
  }
  const STORES = ['NYC GIFTS & SOUVENIRS', 'ELECTRONICS • CAMERAS', 'PHARMACY 24 HRS', 'PIZZA • BY THE SLICE', 'BROADWAY STEAKHOUSE', 'TIMES SQ DELI', 'DISCOUNT THEATRE TICKETS',
    'BURGER HOUSE', 'CANDY WORLD', 'SPORTSWEAR', 'BANK • ATM', 'COFFEE • ESPRESSO', 'HOTEL ENTRANCE', 'DENIM OUTLET', 'SUNGLASSES • HATS', 'BROADWAY CAFE', 'NEWS • SNACKS',
    'COSMETICS', 'SHOES', 'BAGELS • SALADS', 'NEW YORK T-SHIRTS', 'FAMILY RESTAURANT', 'MUSIC • DVD', 'WATCHES • JEWELRY', 'CELL PHONES', 'SEAFOOD GRILL', 'FROZEN YOGURT', 'LUGGAGE', 'TOYS', 'GELATO', 'SPORTS BAR', 'GIFTS'];
  const storeAtlas = () => once('stores', () => {
    const pal = [['#c8102e', '#fff'], ['#0f0f10', '#ffd200'], ['#1d4f9c', '#fff'], ['#ffffff', '#c8102e'], ['#0b6b3a', '#fff'], ['#f2c400', '#111'], ['#5b1a6e', '#fff'], ['#222', '#7fd0ff']];
    const cells = [], c = cv(1024, 1024, g => {
      STORES.forEach((t, i) => {
        const x = (i % 2) * 512, y = Math.floor(i / 2) * 64, [bg, fg] = pal[(i * 3) % pal.length];
        g.fillStyle = bg; g.fillRect(x + 1, y + 1, 510, 62); g.strokeStyle = fg; g.globalAlpha = .5; g.strokeRect(x + 5, y + 5, 502, 54); g.globalAlpha = 1;
        g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 1, y + 1, 510, 22); g.fillStyle = fg; g.font = ['800 38px Arial, sans-serif', '700 38px Georgia, serif', "900 34px 'Arial Black', Arial, sans-serif", "italic 700 38px 'Trebuchet MS', sans-serif"][i % 4]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, y + 33, 480);
        cells.push({ u0: (x + 2) / 1024, u1: (x + 510) / 1024, v0: 1 - (y + 63) / 1024, v1: 1 - (y + 1) / 1024 });
      });
    });
    const t = keepTex(tex(c)); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return { t, cells };
  });
  // The shops themselves, behind glass: eight fronts of a door between two windows, 512 by 256.
  const FRONTS = 8;
  const frontAtlas = () => once('fronts', () => {
    const R = rng(4242), c = cv(2048, 512, g => { for (let i = 0; i < FRONTS; i++) {
      g.save(); g.translate(i % 4 * 512, (i >> 2) * 256); g.beginPath(); g.rect(0, 0, 512, 256); g.clip();
      const warm = [['#fff1d0', '#b98a55'], ['#f2f6f8', '#8d9aa3'], ['#ffe2b0', '#8a4b2a'], ['#ffffff', '#c9b9b0']][i % 4], b = g.createLinearGradient(0, 0, 0, 256); b.addColorStop(0, warm[0]); b.addColorStop(1, warm[1]); g.fillStyle = b; g.fillRect(0, 0, 512, 256);
      for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(20 + k * 56, 12, 34, 5); }                     // the ceiling's lamps
      for (const y of [92, 142, 192]) { g.fillStyle = 'rgba(70,48,32,.55)'; g.fillRect(0, y, 512, 4); for (let x = 6; x < 506;) { const w = 7 + R() * 17, h = 14 + R() * 28; g.fillStyle = `hsl(${R() * 360},${14 + R() * 30}%,${28 + R() * 40}%)`; g.fillRect(x, y - h, w, h); x += w + 2 + R() * 7; } }
      for (const s of [0, 1]) for (let k = 0; k < 2; k++) {                                                                             // what stands in the window: dummies, luggage, or posters
        const x = (s ? 344 : 52) + k * 84, col = `hsl(${R() * 360},${25 + R() * 45}%,${24 + R() * 40}%)`;
        if (i % 4 === 1) { g.fillStyle = '#e8e2d6'; g.beginPath(); g.ellipse(x + 18, 84, 8, 11, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(x, 100); g.lineTo(x + 36, 100); g.lineTo(x + 31, 164); g.lineTo(x + 38, 206); g.lineTo(x - 2, 206); g.lineTo(x + 5, 164); g.fill(); g.fillStyle = '#e8e2d6'; g.fillRect(x + 6, 206, 7, 34); g.fillRect(x + 23, 206, 7, 34); }
        else if (i % 4 === 3) { g.fillStyle = col; g.fillRect(x - 12, 60, 62, 88); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = "900 26px 'Arial Black', Arial"; g.textAlign = 'center'; g.fillText(['SALE', 'NEW', '2 FOR 1', '$10'][R() * 4 | 0], x + 19, 112, 56); }
        else { g.fillStyle = col; g.fillRect(x - 6, 186, 50, 46); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - 6, 186, 50, 9); }
      }
      for (let k = 0; k < 3; k++) { const x = 40 + R() * 430; g.fillStyle = 'rgba(28,24,26,.72)'; g.beginPath(); g.ellipse(x, 122, 8, 10, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 17, 142); g.quadraticCurveTo(x, 128, x + 17, 142); g.lineTo(x + 14, 256); g.lineTo(x - 14, 256); g.fill(); }
      g.fillStyle = 'rgba(16,22,28,.3)'; g.fillRect(0, 0, 512, 256); const q = g.createLinearGradient(0, 0, 512, 256); q.addColorStop(0, 'rgba(170,200,220,.34)'); q.addColorStop(.3, 'rgba(170,200,220,.03)'); q.addColorStop(.55, 'rgba(170,200,220,.24)'); q.addColorStop(.75, 'rgba(170,200,220,.03)'); g.fillStyle = q; g.fillRect(0, 0, 512, 256);
      g.fillStyle = ['#2a2c2f', '#9ea4a8', '#3b2a20', '#c4c7c9'][i % 4]; for (const x of [0, 168, 194, 253, 312, 338, 505]) g.fillRect(x, 0, 7, 256); g.fillRect(0, 0, 512, 8); g.fillRect(0, 46, 512, 6); g.fillRect(0, 238, 200, 18); g.fillRect(312, 238, 200, 18); g.fillStyle = '#d7dadb'; for (const x of [240, 266]) g.fillRect(x, 120, 5, 60);
      g.restore(); } });
    const t = keepTex(tex(c)); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; return t;
  });
  // LED video walls: a strip of frames; every wall shows its own frame and all of them step on together.
  const videoTex = () => once('video', () => {
    const R = rng(77), F = 8, N = 512, sky = (g, a, b, c) => { const q = g.createLinearGradient(0, 0, 0, N); q.addColorStop(0, a); q.addColorStop(.6, b); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, N, N); };
    const title = (g, t, y, s, c = '#ffffff') => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${s}px 'Arial Black', Impact, sans-serif`; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillText(t, N / 2 + 3, y + 4, N * .86); g.fillStyle = c; g.fillText(t, N / 2, y, N * .86); };
    const FRAMES = [
      g => { sky(g, '#0a0618', '#3a1268', '#0a0410'); for (let i = 0; i < 9; i++) { const x = 30 + i * 56, h = [300, 200, 60, 330][i % 4]; g.fillStyle = `hsla(${h},95%,65%,.26)`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (R() - .5) * 340 - 50, N); g.lineTo(x + (R() - .5) * 340 + 60, N); g.fill(); } g.fillStyle = '#07040c'; for (let i = 0; i < 70; i++) { const x = R() * N, y = 424 + R() * 70; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.fillRect(x - 17, y + 10, 34, 90); if (i % 4 === 0) g.fillRect(x - 3, y - 48, 7, 60); } title(g, 'LIVE TONIGHT', 170, 58); },
      g => { sky(g, '#2f7fc0', '#7cc0de', '#e6d9b0'); g.fillStyle = '#1d6f93'; g.fillRect(0, 250, N, 150); for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(R() * N, 256 + R() * 140, 20 + R() * 60, 2); } g.fillStyle = '#e8d5a6'; g.beginPath(); g.moveTo(0, 420); g.quadraticCurveTo(250, 360, N, 410); g.lineTo(N, N); g.lineTo(0, N); g.fill(); g.strokeStyle = '#5d4430'; g.lineWidth = 12; g.beginPath(); g.moveTo(420, 440); g.quadraticCurveTo(400, 260, 350, 170); g.stroke(); g.strokeStyle = '#2f6b3a'; g.lineWidth = 11; for (let i = 0; i < 9; i++) { const a = -2.9 + i * .72; g.beginPath(); g.moveTo(350, 170); g.quadraticCurveTo(350 + Math.cos(a) * 70, 130 + Math.sin(a) * 60, 350 + Math.cos(a) * 130, 180 + Math.sin(a) * 80); g.stroke(); } title(g, 'GO SOMEWHERE WARM', 80, 44); },
      g => { sky(g, '#1c0f0a', '#a8642c', '#d99a52'); for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(70,34,12,${.05 + .06 * (i % 3)})`; g.fillRect(0, 240 + i * 16, N, 15); } glowAt(g, 330, 210, 260, 'rgba(255,230,180,.55)', [0, 0, N, N]); const b = g.createRadialGradient(290, 250, 10, 330, 300, 160); b.addColorStop(0, '#f7a552'); b.addColorStop(.6, '#cf6a22'); b.addColorStop(1, '#5a2408'); g.fillStyle = b; g.beginPath(); g.arc(330, 300, 140, 0, 7); g.fill(); g.strokeStyle = '#1d0f08'; g.lineWidth = 7; g.beginPath(); g.arc(330, 300, 140, 0, 7); g.moveTo(330, 160); g.quadraticCurveTo(300, 300, 330, 440); g.moveTo(190, 300); g.quadraticCurveTo(330, 270, 470, 300); g.moveTo(232, 200); g.quadraticCurveTo(320, 300, 232, 400); g.moveTo(428, 200); g.quadraticCurveTo(350, 300, 428, 400); g.stroke(); title(g, 'GAME NIGHT', 72, 58); },
      g => { sky(g, '#0d2a52', '#13467e', '#0a1e3c'); g.fillStyle = '#3f8a5a'; g.beginPath(); g.moveTo(60, 200); g.bezierCurveTo(150, 120, 330, 150, 430, 90); g.bezierCurveTo(470, 180, 400, 280, 440, 350); g.bezierCurveTo(300, 390, 180, 340, 90, 370); g.fill(); for (const [x, y, t] of [[130, 230, '64'], [255, 210, '68'], [360, 170, '61'], [330, 300, '70']]) { g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(x, y - 30, 17, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 38px Arial'; g.textAlign = 'center'; g.fillText(t, x, y + 24); } g.fillStyle = '#b8000c'; g.fillRect(0, 420, N, 92); g.fillStyle = '#fff'; g.font = '800 40px Arial'; g.fillText('WEATHER   SUNNY, 68', N / 2, 478, 470); },
      g => { sky(g, '#f3ece2', '#e3d2c2', '#c9ab94'); model(g, 256, 540, 520, R, { wear: '#a3302c', long: true, shades: false }); title(g, 'SPRING', 60, 58, '#a3302c'); },
      g => { sky(g, '#12203c', '#d66a3c', '#f3b36a'); drawSkyline(g, 0, 400, N, 300, '#141a2c', R, '#ffd98a'); g.fillStyle = '#0a1018'; g.fillRect(0, 398, N, 120); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,190,110,.5)'; g.fillRect(R() * N, 404 + R() * 100, 14 + R() * 30, 2); } title(g, 'NYC', 110, 92, '#fff3dc'); },
      g => { sky(g, '#06070a', '#15253a', '#05070a'); for (let i = 0; i < 46; i++) { const a = i / 46 * pi * 2; g.strokeStyle = `hsla(${190 + i * 2},90%,65%,.55)`; g.lineWidth = 3; g.beginPath(); g.moveTo(256 + Math.cos(a) * 70, 250 + Math.sin(a) * 70); g.lineTo(256 + Math.cos(a) * (150 + R() * 150), 250 + Math.sin(a) * (150 + R() * 150)); g.stroke(); } g.fillStyle = '#0b0d12'; g.fillRect(206, 150, 100, 200); g.fillStyle = '#4fc3ea'; g.fillRect(213, 166, 86, 158); title(g, 'IT IS HERE', 440, 58); },
      g => { sky(g, '#280a10', '#8c1f2c', '#240509'); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#a3202c' : '#64101a'; g.fillRect(i * 22, 0, 22, N); g.fillRect(N - (i + 1) * 22, 0, 22, N); } g.fillStyle = 'rgba(255,236,190,.3)'; g.beginPath(); g.ellipse(256, 420, 180, 46, 0, 0, 7); g.fill(); model(g, 256, 430, 330, R, { wear: '#14141a' }); title(g, 'OPENING SOON', 70, 48, '#ffe2a0'); },
    ];
    const c = cv(N * F, N, g => FRAMES.forEach((f, i) => { g.save(); g.translate(i * N, 0); g.beginPath(); g.rect(0, 0, N, N); g.clip(); f(g); g.fillStyle = 'rgba(0,0,0,.09)'; for (let k = 0; k < N; k += 4) { g.fillRect(0, k, N, 1); g.fillRect(k, 0, 1, N); } g.restore(); }));
    const t = keepTex(tex(c)); t.repeat.set(1 / F, 1); t.wrapS = T.RepeatWrapping; return { t, F };
  });
  const tickerTex = () => once('ticker', () => {
    const c = cv(2048, 64, g => { g.fillStyle = '#050505'; g.fillRect(0, 0, 2048, 64); g.fillStyle = '#ffb21c'; g.font = '700 44px Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('  STOCKS CLOSE HIGHER ON STRONG EARNINGS  •  SUNNY, HIGH OF 68  •  SUBWAY SERVICE CHANGES THIS WEEKEND  •  NEW BRIDGE OPENS UPSTATE  •  CITY PARKS ADD SUMMER HOURS  •', 10, 34); });
    const t = keepTex(tex(c)); t.wrapS = T.RepeatWrapping; return t;
  });
  const SHOWS = ADS.filter(a => a[0] === 'show').concat([['show', 'PAPER MOONS', 'A NEW PLAY'], ['show', 'THE CARTOGRAPHER', 'LIMITED RUN'], ['show', 'HEY, STELLA', 'THE MUSICAL COMEDY'], ['show', 'NORTH OF NOWHERE', 'NOW IN PREVIEWS']]);
  const marqueeAtlas = () => once('marquee', () => {
    const c = cv(1024, 512, g => {
      SHOWS.forEach((s, i) => {
        const x = (i % 2) * 512, y = Math.floor(i / 2) * 128;
        g.fillStyle = '#fff8e2'; g.fillRect(x, y, 512, 128); g.fillStyle = '#161210'; g.fillRect(x + 6, y + 6, 500, 116);
        g.fillStyle = '#ffe9a8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 700 58px Georgia, serif'; g.fillText(s[1], x + 256, y + 52, 470);
        g.font = '700 24px Arial, sans-serif'; g.fillStyle = '#ffcf6a'; g.fillText(s[2], x + 256, y + 100, 470);
      });
    });
    const t = keepTex(tex(c)); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return t;
  });
  const plazaMap = year => once('plaza' + (year >= 2016 ? 'g' : year === 2010 || year === 2011 ? 'b' : year >= 2009 ? 'p' : 'a'), () => {
    const pr = rng(19);
    const t = keepTex(tex(cv(512, 512, g => {
      if (year === 2010 || year === 2011) {     // "Cool Water, Hot Island": a blocky river of blues and pale tones
        const pal = ['#24507e', '#2f659a', '#4581b4', '#6aa0cb', '#9cc3dc', '#c9dde6', '#1b3c63', '#3a72a6'];
        for (let y = 0; y < 512; y += 16) for (let x = 0; x < 512; x += 16) { const n = Math.sin(x * .021 + y * .013) + Math.sin(y * .031 - x * .007) + pr() * 1.2; g.fillStyle = pal[Math.max(0, Math.min(pal.length - 1, Math.floor((n + 2) * 1.9)))]; g.fillRect(x, y, 16, 16); }
      } else if (year >= 2016) {                 // dark granite pavers in long courses, steel discs set in
        g.fillStyle = '#4f4f52'; g.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 512; y += 32) { const o = (y / 32 % 2) * 64; for (let x = -64; x < 512; x += 128) { const v = 70 + pr() * 28 | 0; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(x + o + 1, y + 1, 126, 30); } }
        g.fillStyle = 'rgba(210,214,218,.55)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(pr() * 512, pr() * 512, 3, 0, 7); g.fill(); }
      } else { g.fillStyle = year >= 2009 ? '#8f8b80' : '#3a3b3e'; g.fillRect(0, 0, 512, 512); }
      for (let i = 0; i < 9000; i++) { g.fillStyle = pr() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.07)'; g.fillRect(pr() * 512, pr() * 512, 2, 2); }
    })));
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  });
  const graniteMap = () => once('granite', () => {
    const pr = rng(23), t = keepTex(tex(cv(256, 256, g => { g.fillStyle = '#b9b5ad'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 6000; i++) { const v = 150 + pr() * 60 | 0; g.fillStyle = `rgba(${v},${v - 3},${v - 8},.35)`; g.fillRect(pr() * 256, pr() * 256, 2, 2); } g.strokeStyle = 'rgba(80,78,72,.4)'; for (let k = 0; k <= 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } })));
    t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  });

  // ================================================================== the district
  function build(G, ctx) {
    const near = ctx.lod === 'near', night = ctx.night, year = ctx.year || 2026, R = rng(4711), thin = ctx.detail < 1;
    const keep = () => !thin || R() < ctx.detail;
    const gy = ctx.groundY, anchors = { labels: [] };
    const M = {
      matte: std('#fff', .84), metal: std('#fff', .34, .8), paint: std('#fff', .3, .3),
      glass: std('#fff', .06, .3), lit: new T.MeshBasicMaterial({ color: '#fff' }),
      red: std('#fff', .14, .05, { emissive: '#ff1d22', emissiveIntensity: night ? .9 : .55 }),
      clear: std('#fff', .04, .1, { transparent: true, opacity: .28, depthWrite: false }),
    };
    M.lit.userData.flat = M.clear.userData.flat = true;
    const A = kit(thin), Af = kit(thin);          // A casts shadows; Af does not (small or far things)
    const both = (x, y, z, ry, fn) => A.at(x, y, z, ry, () => Af.at(x, y, z, ry, fn));

    // ---- the ground: Broadway's plaza strips and Duffy Square, laid over the city's roadbed
    {
      const plaza = year >= 2009, map = plazaMap(year), bp = new Batch(), bd = new Batch(), sc = year >= 2016 ? 12 : 48;
      const flat = (b, ring, k) => { for (const f of T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(p[0], p[1])), [])) { const q = f.map(i => ring[i]); if ((q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) < 0) q.reverse(); b.triUV(...q.map(p => [p[0], gy, p[1]]), [0, 1, 0], ...q.map(p => { const [e, u] = toEU(p[0], p[1]); return [e / k, u / k]; })); } };
      STRIPS.forEach(r => flat(bp, r, sc)); flat(bd, DUFFY, 8);
      const off = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
      const mp = bp.mesh(std('#ffffff', .82, 0, { map, ...off }), false); mp.receiveShadow = true; mp.name = plaza ? 'Broadway plaza' : 'Broadway'; G.add(mp);
      const md = bd.mesh(std('#ffffff', .86, 0, { map: graniteMap(), ...off }), false); md.receiveShadow = true; md.name = 'Duffy Square paving'; G.add(md);
    }

    // ---- signs and screens on the faces round the bowtie
    const small = !near, atlas = adAtlas(small), vid = videoTex(), glow = night ? 1.5 : .95;
    const adMat = std('#fff', .5, 0, { map: atlas.t, emissiveMap: atlas.t, emissive: '#ffffff', emissiveIntensity: glow });
    const vidMat = std('#fff', .4, 0, { map: vid.t, emissiveMap: vid.t, emissive: '#ffffff', emissiveIntensity: glow * 1.3 });
    ctx.up(t => { vid.t.offset.x = Math.floor(t / 3.2) / vid.F; });
    const bAd = new Batch(), bVid = new Batch(), bSt = new Batch(), bFr = new Batch(), stores = near ? storeAtlas() : null;
    const led = year < 2005 ? .08 : year < 2015 ? .22 : year < 2020 ? .4 : .58;      // how much of it is video, by year
    let nAds = 0; const up = [];   // the still advertisements so far: x, z, whose
    function quad(batch, c, n, w, h, uv) {   // c centre [x, y, z], n outward normal [nx, nz]
      const r = [n[1], 0, -n[0]], hw = w / 2, hh = h / 2, P = (a, b) => [c[0] + r[0] * a, c[1] + b, c[2] + r[2] * a];
      batch.quad(P(-hw, -hh), P(hw, -hh), P(hw, hh), P(-hw, hh), [n[0], 0, n[1]], uv);
    }
    function sign(c, n, w, h, video) {
      if (video) { const f = (R() * vid.F) | 0; quad(bVid, c, n, w, h, [[f, 0], [f + 1, 0], [f + 1, 1], [f, 1]]); }
      else {
        const a = w / h; let fit = atlas.cells.filter(q => q.a / a < 1.45 && a / q.a < 1.45), q = (fit.length ? fit : atlas.cells)[(R() * (fit.length || atlas.cells.length)) | 0];
        const gap = p => up.reduce((d, u) => u[2] === p.name ? Math.min(d, Math.hypot(u[0] - c[0], u[1] - c[2])) : d, 1e9);
        if (gap(q) < 70 && fit.length) q = fit.reduce((b, p) => gap(p) > gap(b) ? p : b); up.push([c[0], c[2], q.name]);   // whoever is advertised farthest from here, not next door
        quad(bAd, c, n, w, h, [[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1], [q.u0, q.v1]]);
      }
      if (near) Af.at(c[0] - n[0] * .35, c[1], c[2] - n[1] * .35, Math.atan2(n[0], n[1]), () => Af.box(M.metal, '#1b1c1e', 0, 0, 0, w + .4, h + .4, .6));
      nAds++;
    }
    // one face: shop fascias at the pavement, then rows of panels up to the top of its sign zone
    function face(a, b, h, full, theatre) {
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = dz / L, nz = -dx / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      // in a scene the city's own lots have the last word (a ruled-off lot carries no signs)
      const ch = ctx.built(mx - nx * 2.5, mz - nz * 2.5); if (ch === 0) return; if (ch) h = ch;
      if (ctx.built(mx + nx * 4, mz + nz * 4)) return;
      const top = full ? h - 4 : h <= 32 ? h - .4 : h <= 115 ? Math.min(h - 2, 30 + R() * 45) : 28 + R() * 28;
      if (top < 8) return;
      if (!near) { const hh = Math.min(top - 6, 34), w = Math.min(L - 1, 40); if (hh > 4) sign([mx + nx * .7, 6 + hh / 2, mz + nz * .7], [nx, nz], w, hh, R() < led); return; }
      for (let s0 = .6; s0 < L - 4;) {
        const w = Math.min(L - .6 - s0, 6 + R() * 9), q = stores.cells[(R() * stores.cells.length) | 0], hh = Math.min(1.25, w / 7);
        const cx = a[0] + ux * (s0 + w / 2) + nx * .62, cz = a[1] + uz * (s0 + w / 2) + nz * .62;
        quad(bSt, [cx, 3.75, cz], [nx, nz], w, hh, [[q.u0, q.v0], [q.u1, q.v0], [q.u1, q.v1], [q.u0, q.v1]]);
        Af.at(cx - nx * .3, 3.75, cz - nz * .3, Math.atan2(nx, nz), () => Af.box(M.metal, '#202124', 0, 0, 0, w + .2, hh + .2, .5));
        {   // glass and a door under the board, a stainless sill, and now and then an awning (picked by place, so nothing else moves)
          const v = Math.abs(Math.round(cx * 7 + cz * 13)), i = v % FRONTS, u0 = (i % 4) / 4 + .002, u1 = (i % 4 + 1) / 4 - .002, v1 = 1 - (i >> 2) / 2 - .004, v0 = v1 - .492;
          quad(bFr, [cx - nx * .2, 1.68, cz - nz * .2], [nx, nz], w, 2.95, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
          Af.at(cx - nx * .3, 0, cz - nz * .3, Math.atan2(nx, nz), () => { Af.box(M.metal, '#8f9599', 0, .1, .06, w, .2, .26); for (const q of [-1, 1]) Af.box(M.metal, '#3a3d40', q * w / 2, 1.7, .05, .2, 3.1, .3); if (v % 3 === 0 && year >= 1950) { const k = ['#7a1f22', '#1f3f2c', '#20304a'][v % 9 / 3 | 0]; Af.box(M.matte, k, 0, 2.98, .72, w * .9, .04, 1.25, .34); Af.box(M.matte, k, 0, 2.68, 1.3, w * .9, .24, .03); } });
        }
        s0 += w + .4 + R() * 2;
      }
      let y = 5.4 + R() * .8;
      while (y < top - 3) {
        const rh = Math.min(top - y, full ? 8 + R() * 10 : 5 + R() * 11);
        let s = .3;
        while (s < L - 2) {
          const w = Math.min(L - .3 - s, (R() < .3 ? L : 5 + R() * 20)); if (w < 2.5) break;
          const off = .5 + R() * .9, cx = a[0] + ux * (s + w / 2) + nx * off, cz = a[1] + uz * (s + w / 2) + nz * off, video = R() < led, gap = .25;
          if (w / rh > 4.2) { const k = Math.ceil(w / rh / 3.5); for (let j = 0; j < k; j++) { const ww = w / k, o2 = -w / 2 + ww * (j + .5); sign([cx + ux * o2, y + rh / 2, cz + uz * o2], [nx, nz], ww - gap, rh - gap, video); } }
          else if (rh / w > 2.4) { const k = Math.ceil(rh / w / 2); for (let j = 0; j < k; j++) { const hh = rh / k; sign([cx, y + hh * (j + .5), cz], [nx, nz], w - gap, hh - gap, video); } }
          else sign([cx, y + rh / 2, cz], [nx, nz], w - gap, rh - gap, video);
          s += w + .25;
        }
        y += rh + (R() < .2 ? .9 : .25);
      }
      // a billboard on a steel frame over a low roof
      if (!full && h < 30 && L > 16 && R() < .65) {
        const w = Math.min(L - 2, 12 + R() * 14), hh = 7 + R() * 7, cx = mx - nx * 1.5, cz = mz - nz * 1.5;
        sign([cx + nx * .2, h + 1.5 + hh / 2, cz + nz * .2], [nx, nz], w, hh, false);
        for (let k = -1; k <= 1; k += 2) Af.rod(M.metal, '#3a3c3f', [cx + ux * k * w * .35 - nx * 2, h, cz + uz * k * w * .35 - nz * 2], [cx + ux * k * w * .35, h + 1.5 + hh * .7, cz + uz * k * w * .35], .12);
      }
    }
    for (const f of DATA.faces) if (ctx.on(f[6], f[7])) face([f[2] / 10, f[3] / 10], [f[4] / 10, f[5] / 10], f[0] / 10, false, f[1]);
    // One Times Square: screens all the way up, the news zipper round the lower floors, the ball on its mast
    {
      const r = OTS.ring, h = ctx.built(OTS.x, OTS.z) || OTS.h, zb = new Batch(), zt = tickerTex();
      for (let i = 0; i < r.length; i++) {
        let a = r[i], b = r[(i + 1) % r.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2) continue;
        if (pip((a[0] + b[0]) / 2 + (b[1] - a[1]) / L * .5, (a[1] + b[1]) / 2 - (b[0] - a[0]) / L * .5, r)) [a, b] = [b, a];
        const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
        if (L >= 5.5 && ctx.built(OTS.x, OTS.z) !== 0) face(a, b, h, true, false);
        quad(zb, [(a[0] + b[0]) / 2 + nx * 1.3, 13.4, (a[1] + b[1]) / 2 + nz * 1.3], [nx, nz], L + 1.2, 1.3, [[0, 0], [L / 60, 0], [L / 60, 1], [0, 1]]);
      }
      const zm = zb.mesh(std('#fff', .5, 0, { map: zt, emissiveMap: zt, emissive: '#fff', emissiveIntensity: night ? 1.8 : 1.4 }), false); zm.name = 'News zipper'; G.add(zm);
      ctx.up(t => { zt.offset.x = t * .045; });
      const ball = new T.Mesh(new T.IcosahedronGeometry(1.85, 2), std('#e4f1ff', .15, .7, { emissive: '#bcd8ff', emissiveIntensity: night ? .9 : .25, flatShading: true }));
      ball.position.set(OTS.x, h + 9, OTS.z); ball.name = 'Times Square ball'; G.add(ball);
      A.cyl(M.metal, '#6b737a', OTS.x, h + 4, OTS.z, .18, 8);
      anchors.ots = [OTS.x, h, OTS.z]; anchors.labels.push(['One Times Square', OTS.x, h + 14, OTS.z]);
    }
    if (bAd.i.length) { const m = bAd.mesh(adMat, false); m.name = 'Billboards'; G.add(m); }
    if (bVid.i.length) { const m = bVid.mesh(vidMat, false); m.name = 'Video walls'; G.add(m); }
    if (bFr.i.length) { const t = frontAtlas(), m = bFr.mesh(std('#fff', .22, .05, { map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: night ? 1 : .42 }), false); m.name = 'Shop fronts'; G.add(m); }
    if (bSt.i.length) { const m = bSt.mesh(std('#fff', .55, 0, { map: stores.t, emissiveMap: stores.t, emissive: '#fff', emissiveIntensity: night ? .9 : .55 }), false); m.name = 'Store fascias'; G.add(m); }

    // ---- Duffy Square: the red glass steps over the TKTS booth, Father Duffy before them, George M. Cohan at the tip
    const TKc = at2(TK.e, TK.u), art = pts(DATA.art);
    if (ctx.on(2008)) {
      both(TKc[0], 0, TKc[1], UPT, () => {   // local +z = uptown: the steps climb to the north and look south down the square
        const z0 = -TK.l / 2, zt = z0 + STEPS * TREAD;
        if (!near) { A.box(M.red, '#c41018', 0, 1.2, z0 + TK.l * .3, TK.w, 2.4, TK.l * .3, -.32); A.box(M.red, '#b50e16', 0, 2.45, zt - 2, TK.w, 4.9, 7.2); return; }
        for (let i = 0; i < STEPS; i++) {
          const y = (i + 1) * RISE, z = z0 + (i + .5) * TREAD;
          A.box(M.red, '#c41018', 0, y - RISE / 2, z, TK.w, RISE, TREAD);
          Af.box(M.lit, '#ff3a30', 0, y - RISE + .01, z - TREAD / 2 + .01, TK.w - .1, RISE - .02, .02);
        }
        A.box(M.red, '#b50e16', 0, 4.8, zt + 1.6, TK.w, .2, 3.2);
        for (const sx of [-1, 1]) {
          Af.box(M.clear, '#cfe3ea', sx * (TK.w / 2 + .03), 2.9, 0, .05, 1.0, TK.l - .2);
          Af.rod(M.metal, '#c9ced2', [sx * (TK.w / 2 + .03), RISE + 1.05, z0], [sx * (TK.w / 2 + .03), 4.9 + 1.05, zt], .03);
        }
        A.box(M.paint, '#9b0c12', 0, 2.4, zt + 1.5, TK.w - .2, 4.8, 3.0);
        for (let k = -3; k <= 3; k++) Af.box(M.glass, '#14202a', k * 1.35, 1.75, zt + 3.02, 1.05, 1.3, .04);
        Af.box(M.lit, '#ffffff', 0, 3.35, zt + 3.03, 4.2, .55, .03);
      });
      anchors.labels.push(['TKTS red steps', TKc[0], 7.5, TKc[1]]);
    }
    // the two bronzes, where the survey has them
    const bronze = std('#5b4a33', .45, .75);
    art.forEach(([x, z], i) => {
      const cohan = toEU(x, z)[1] < TK.u - TK.l / 2 - 8, y = cohan ? 2.0 : 1.6;
      A.at(x, 0, z, UPT, () => {
        A.box(M.matte, '#7f7a73', 0, y / 2, 0, cohan ? 1.6 : 2.2, y, 1.7);
        if (!cohan) { A.box(M.matte, '#8a857d', 0, 4.4, 1.3, .7, 8.8, .6); A.box(M.matte, '#8a857d', 0, 7.0, 1.3, 2.6, .6, .6); }   // the Celtic cross behind Father Duffy
        // the figure, in bronze: legs, coat, shoulders, head
        for (const sx of [-.13, .13]) A.box(bronze, '#ffffff', sx, y + .5, 0, .2, 1.0, .24);
        A.box(bronze, '#ffffff', 0, y + 1.45, 0, .62, 1.0, .36); A.box(bronze, '#ffffff', 0, y + 1.95, 0, .74, .22, .4);
        for (const sx of [-.4, .4]) A.box(bronze, '#ffffff', sx, y + 1.5, .02, .16, .9, .2, 0, 0, sx * .12);
        A.ball(bronze, '#ffffff', 0, y + 2.26, 0, .16, .2, .17);
      });
    });
    anchors.tkts = { ...TK, steps: STEPS, rise: RISE, tread: TREAD, x: TKc[0], z: TKc[1] };
    anchors.duffy = [TKc[0], 0, TKc[1]];

    if (near) {
      // ---- plaza furniture: café tables with red and grey folding chairs and steel planters (2009-15), long granite benches after
      if (year >= 2009) for (let k = 0; k < 64; k++) {
        const s = PLAZA[k % PLAZA.length], a = s[0], b = s[s.length - 1], u = .12 + R() * .76, off = (R() * 2 - 1) * (HALF - 1.8), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const x = a[0] + (b[0] - a[0]) * u - (b[1] - a[1]) / d * off, z = a[1] + (b[1] - a[1]) * u + (b[0] - a[0]) / d * off;
        if (Math.abs(off) < 2.6 || !keep()) continue;      // a clear walk down the middle
        if (year >= 2016) { if (k % 3 === 0) Af.at(x, gy, z, Math.atan2(b[0] - a[0], b[1] - a[1]), () => { Af.box(M.matte, '#3d3d40', 0, .23, 0, .9, .46, 7 + R() * 5); }); continue; }
        if (k % 5 === 0) { Af.at(x, gy, z, GRID, () => { Af.box(M.metal, '#56595c', 0, .45, 0, 1.3, .9, 3.6); Af.ball(M.matte, '#3e6a2e', 0, 1.05, 0, .75, .45, 1.7); }); continue; }
        Af.at(x, gy, z, R() * 6, () => {
          Af.cyl(M.metal, '#b9bcbe', 0, .72, 0, .38, .03); Af.cyl(M.metal, '#8d9094', 0, .36, 0, .03, .72);
          const chair = k % 3 ? '#c4332b' : '#8f9296';      // the plazas' folding chairs were red, with some grey
          for (let j = 0; j < 3; j++) { const q = j * 2.1; Af.at(Math.sin(q) * .75, 0, Math.cos(q) * .75, q + pi, () => { Af.box(M.paint, chair, 0, .45, 0, .42, .03, .42); Af.box(M.paint, chair, 0, .7, -.2, .42, .5, .03); }); }
        });
      }
      // ---- theatre fronts on the side streets: a canopy with a lit soffit, the title on its fascia, a blade sign
      const mq = marqueeAtlas(), bM = new Batch();
      DATA.marquees.forEach(([x10, z10, nx100, nz100, w10, y0, y1], i) => {
        if (!ctx.on(y0, y1)) return;
        const x = x10 / 10, z = z10 / 10, nx = nx100 / 100, nz = nz100 / 100, w = w10 / 10 * .7, ry = Math.atan2(nx, nz);
        if (ctx.built(x - nx * 2.5, z - nz * 2.5) === 0 || ctx.built(x + nx * 4, z + nz * 4)) return;
        both(x + nx * 1.9, 0, z + nz * 1.9, ry, () => {
          A.box(M.paint, '#1d1a18', 0, 4.9, 0, w, .9, 3.6); Af.box(M.lit, night ? '#fff0c4' : '#e9dcb4', 0, 4.43, 0, w - .3, .04, 3.3);
          Af.box(M.paint, '#8a1c1c', w / 2 - .5, 10.5, -1.2, .5, 8, 1.5); Af.box(M.lit, night ? '#ffe9a8' : '#e2cf96', w / 2 - .5, 10.5, -.42, .34, 7.4, .06);
        });
        const s = i % SHOWS.length, u0 = (s % 2) * .5, v1 = 1 - Math.floor(s / 2) * .25, uv = [[u0, v1 - .25], [u0 + .5, v1 - .25], [u0 + .5, v1], [u0, v1]];
        quad(bM, [x + nx * 3.75, 4.9, z + nz * 3.75], [nx, nz], Math.min(w - .4, 7.2), .8, uv);
        for (const sd of [-1, 1]) quad(bM, [x + nx * 1.9 + nz * sd * (w / 2 + .03), 4.9, z + nz * 1.9 - nx * sd * (w / 2 + .03)], [nz * sd, -nx * sd], 3.2, .8, uv);
      });
      if (bM.i.length) { const m = bM.mesh(std('#fff', .5, 0, { map: mq, emissiveMap: mq, emissive: '#fff', emissiveIntensity: night ? 1.5 : .8 }), false); m.name = 'Theatre marquees'; G.add(m); }
      // ---- subway entrances: green railings round the stair, a globe lamp on a post either side of the way down
      pts(DATA.entrances).forEach(([x, z]) => {
        if (ctx.built(x, z) || STRIPS.some(r => pip(x, z, r)) || !keep()) return;      // (those inside buildings are doors, not stairs)
        Af.at(x, 0, z, GRID, () => {
          for (const sx of [-.95, .95]) { Af.box(M.paint, '#1f5a3a', sx, .62, 0, .07, 1.05, 3.9); }
          Af.box(M.paint, '#1f5a3a', 0, .62, -1.95, 1.9, 1.05, .07); Af.box(M.matte, '#17191b', 0, .2, 0, 1.75, .06, 3.7);
          for (const sx of [-.95, .95]) { Af.cyl(M.paint, '#1f5a3a', sx, 1.35, 1.95, .05, 2.7); Af.ball(M.lit, sx < 0 ? '#3fd06a' : '#f4f4ec', sx, 2.82, 1.95, .2); }
          Af.box(M.paint, '#101214', 0, 2.35, 1.95, 1.9, .3, .06);
        });
      });
      // ---- street trees the survey has
      pts(DATA.trees).forEach(([x, z]) => { if (STRIPS.some(r => pip(x, z, r))) return; K.nature.tree(Af.any, x, 0, z, 6.6, 2, { col: '#5a7440', bare: ctx.season === 'winter', lod: 3 }); });

      // ---- the living street: cabs and cars on Seventh Avenue and the cross streets, people on the plazas
      const life = K.districts.life;
      if (life && ctx.has('traffic')) {
        // Broadway is a plaza below 47th Street from 2009: nothing drives on it there
        const lines = DRIVE.filter(d => d.av ? d === AVE : true).map(d => ({ pts: d.pts, lanes: d.av ? 4 : Math.min(2, d.lanes), cls: d.av, speed: d.av ? 9 : 6, half: d.av ? 8 : 5 }));
        life.traffic(G, ctx, { lines, cars: 110, taxi: .5, buses: 1, y: ctx.map ? .6 : .05 });
      }
      if (life && ctx.has('crowd')) {
        const walk = DATA.paths.map(p => pts(p[1])).filter(l => l.length > 1 && l.every(([x, z]) => Math.abs(toEU(x, z)[0] - eB(toEU(x, z)[1])) < 95)).map(l => ({ pts: l, half: 1.2 }));
        const stand = [];
        if (ctx.on(2008)) for (let i = 2; i < STEPS; i += 3) for (let j = 0; j < 7; j++) { if (R() < .5) continue; const lz = -TK.l / 2 + (i + .5) * TREAD, lx = -TK.w / 2 + .8 + j * (TK.w - 1.6) / 6, [x, z] = at2(TK.e - lx, TK.u + lz); stand.push([x, z, DOWN + (R() - .5) * .5, (i + 1) * RISE]); }
        for (let i = 0; i < 46; i++) { const [x, z] = at2(e7(110) - 12 - R() * 16, 82 + R() * 34); if (pip(x, z, DUFFY)) stand.push([x, z, R() * 6, gy]); }
        life.people(G, ctx, { paths: PLAZA.map(l => ({ pts: l, half: HALF - 1.2 })).concat(walk), walkers: year >= 2009 ? 420 : 300, stand, y: (x, z) => STRIPS.some(r => pip(x, z, r)) ? gy : (ctx.map ? gy : .17) });
      }
      // ---- night: the signs light the street (a few local lamps down the bowtie, no shadows)
      if (night && !ctx.phone) for (const [u, col] of [[120, '#ffd9c0'], [40, '#c0d8ff'], [-40, '#ffe0f0'], [-120, '#d0ffe8'], [-200, '#fff0c8']]) { const [x, z] = at2((eB(u) + e7(u)) / 2, u), l = new T.PointLight(col, 2.2, 150, 1.4); l.position.set(x, 16, z); G.add(l); }
    }
    A.finish(G, 'Times Square', true); Af.finish(G, 'Times Square details', false);
    anchors.signs = nAds; anchors.eB = eB; anchors.e7 = e7; anchors.at2 = at2; anchors.toEU = toEU;
    anchors.plaza = STRIPS; anchors.duffyRing = DUFFY;
    anchors.labels.push(['Duffy Square', ...at2(TK.e, TK.u - 26).reduce((a, v, i) => (i ? [a[0], 3, v] : [v]), [])]);
    return anchors;
  }

  const D0 = K.districts.register('times', { name: 'Times Square', at: DATA.at, r: 340, build });
  const grow = (ring, k) => { const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length; return ring.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / d * k, z + (z - cz) / d * k]; }); };
  K.districts.register('times', {
    name: 'Times Square', at: DATA.at, r: 340, build,
    footprint: [grow(TKR, 1.5).map(([x, z]) => D0.toLL(x, z))],      // the booth under the red steps is the district's own
    ground: STRIPS.concat([DUFFY]),
    budget: { near: 120000, far: 6000, phone: 55000 },
  });
})();
