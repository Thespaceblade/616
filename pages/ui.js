// Shared by the front page and the map: the featured scene, film badges and the Earth in glass. The marble, the thrones and the runes are marble.js.
window.UI = (() => {
  const F = window.FILMS || {};

  // ---------- featured event
  // With reduced motion the front page's window shows this event alone. Until its scene builder is registered it shows FALLBACK instead.
  const FEATURED = 'battleworld', FALLBACK = 'sanctumToday';
  const hasScene = k => !!(window.SC && Object.prototype.hasOwnProperty.call(window.SC, k) && window.SC[k] && window.SC[k].build);
  // The front page's window goes through these in turn.
  const REEL = ['newavengers', 'incursion', 'battleworld'];
  const reel = () => { const L = REEL.filter(hasScene); return L.length ? L : [FALLBACK]; };
  const featuredScene = () => hasScene(FEATURED) ? FEATURED : FALLBACK;

  // ---------- film badges
  // A film whose title art could be verified shows its own wordmark, in one colour on the film's plate (FILM_LOGOS, film-logos.js;
  // sources and terms in assets/films/SOURCES.md). It is only ever scaled, never stretched. Every other film has its name in plain
  // lettering of ours, which copies no title. FILMS (data.js) says which.
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const r1 = v => +(+v).toFixed(2);
  const plate = (w, h, body) => `<svg class="film-art" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${body}</svg>`;
  // The wordmark, as large as fits: long titles are held by the width, stacked ones by the height, so that they look alike in size.
  function wordmark([w, h, d], ink, sm) {
    const H = sm ? 22 : 40, pad = sm ? 6 : 10, k = Math.min((sm ? 17 : 31) / h, (sm ? 100 : 150) / w), W = Math.round(w * k + 2 * pad);
    return plate(W, H, `<path transform="translate(${r1((W - w * k) / 2)},${r1((H - h * k) / 2)}) scale(${+k.toFixed(5)})" fill="${ink}" fill-rule="evenodd" d="${d}"/>`);
  }
  // The name in one line, or in two with a rule between them.
  function lettering(f, sm) {
    const W = sm ? 98 : 140, H = sm ? 22 : 40, line = (s, cap, y, w, fill, sp = 1) =>
      `<text x="${W / 2}" y="${y}" text-anchor="middle" font-family="'Jost',sans-serif" font-weight="500" font-size="${r1(cap / .7)}" fill="${fill}" textLength="${r1(w)}" lengthAdjust="${sp === 1 ? 'spacing' : 'spacingAndGlyphs'}">${esc(s.toUpperCase())}</text>`;
    const name = String(f.t || ''), wide = t => Math.min(sm ? 82 : 112, t.length * (sm ? 5.9 : 8));
    if (!f.sub) return plate(W, H, line(name, sm ? 7.4 : 12, sm ? 14.8 : 26, Math.min(sm ? 82 : 116, name.length * (sm ? 8.6 : 12.6)), '#f2efe8'));
    const cap = sm ? 4.6 : 7, small = f.sub.length > 20 ? .8 : 1;
    return plate(W, H, `<path d="M${sm ? 6 : 12},${sm ? 11.2 : 21}H${W - (sm ? 6 : 12)}" stroke="${f.k}" stroke-width="${sm ? .5 : .7}" opacity=".6"/>` +
      line(name, cap, sm ? 8.8 : 16, wide(name), '#f2efe8') + line(f.sub, cap * small, sm ? 18 : 33, wide(f.sub), f.k, small));
  }
  const drawFilm = (f, sm) => { const m = f.logo && (window.FILM_LOGOS || {})[f.logo]; return m ? wordmark(m, f.k, sm) : lettering(f, sm); };

  function badge(e, cls = '') {
    const f = F[e.film] || { t: e.film, c: '#1c2b22', k: '#e6f3ea' }, sm = /\bsm\b/.test(cls);
    return `<span class="film ${cls}" style="--c:${f.c};--k:${f.k}" role="img" aria-label="${esc(e.film)}, ${esc(e.rel)}">` +
      `${drawFilm(f, sm)}<i class="film-y">${esc(e.rel)}</i></span>`;
  }

  // ---------- phases: a row of numbers that keeps only one phase's events in a list. The chosen phase opens to the places its
  // events are in, and one of those narrows it again. Pressing what is already chosen lets it go.
  const whereOf = e => e.where || 'nyc', phaseOf = e => F[e.film]?.phase;
  const ORDINAL = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  function phases(el, onPick) {
    const E = window.EVENTS || [], P = window.PLACES || {}, used = [...new Set(E.map(phaseOf))].filter(Boolean).sort((a, b) => a - b);
    let phase = 0, where = '';
    const keeps = e => (!phase || phaseOf(e) === phase) && (!where || whereOf(e) === where);
    el.innerHTML = `<div class="nums" role="group" aria-label="Show events of"><span aria-hidden="true">Phase</span><button type="button" data-phase="0">All<i>${E.length}</i></button>` +
      used.map(n => `<button type="button" data-phase="${n}" aria-label="Phase ${ORDINAL[n] || n}">${n}</button>`).join('') + '</div><div class="in" role="group" hidden></div>';
    const within = el.querySelector('.in');
    const mark = () => {
      el.querySelectorAll('[data-phase]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.phase === phase));
      within.querySelectorAll('[data-place]').forEach(b => b.setAttribute('aria-pressed', b.dataset.place === where));
    };
    const open = () => {
      const L = E.filter(e => phaseOf(e) === phase), at = Object.keys(P).filter(k => L.some(e => whereOf(e) === k));
      within.hidden = !phase; within.scrollLeft = 0; within.setAttribute('aria-label', `Places in Phase ${ORDINAL[phase] || phase}`);
      // A phase that is all in one place has nothing to narrow: the place is only named.
      within.innerHTML = at.map(k => { const t = `${esc(P[k].name)}<i>${L.filter(e => whereOf(e) === k).length}</i>`; return at.length < 2 ? `<span>${t}</span>` : `<button type="button" data-place="${k}">${t}</button>`; }).join('');
    };
    el.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.place) where = where === b.dataset.place ? '' : b.dataset.place;
      else { const n = +b.dataset.phase; if (!n && !phase) return; phase = n === phase ? 0 : n; where = ''; open(); }
      mark(); onPick();
    });
    mark();
    return { keeps };
  }

  // ---------- stained glass
  // Pearl and ivory panes in gold came, backlit so the bright ones bloom: the field round the Earth, and the window that stands in for the incursion.
  const LEAD = '#cc9716';
  const WARM = ['#ecc75a', '#f1d374', '#f5de92', '#f8e7ae', '#faeec6', '#fcf4da', '#fdf8e8', '#fefaf0', '#fefcf6', '#fffefb', '#ffffff'];
  const COOL = ['#d3d0c8', '#dad7d0', '#e1ded8', '#e7e5df', '#eceae6', '#f1efec', '#f4f3f0', '#f7f6f4', '#faf9f8', '#fcfcfb', '#ffffff'];
  const AMBER = ['#b87400', '#d08c04', '#e6a812', '#f4c231', '#fbd965', '#fff0b0'];
  const SLATE = ['#c4bfb2', '#cbc7bb', '#d3cfc4', '#dad7cd', '#e1ded6', '#e8e5de', '#eeece7', '#f3f2ee', '#f8f7f4', '#fcfbfa'];
  function rng(seed) { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
  const n = v => +v.toFixed(1);
  const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // A colour along a ramp, in 1/36 steps so panes share fills.
  const ramp = (R, t) => { t = Math.round(Math.max(0, Math.min(1, t)) * 36) / 36; const f = t * (R.length - 1), i = Math.min(R.length - 2, f | 0); return mix(R[i], R[i + 1], f - i); };
  const box = (x0, y0, x1, y1) => `M${n(x0)},${n(y0)}H${n(x1)}V${n(y1)}H${n(x0)}Z`;
  const pgon = pts => 'M' + pts.map(p => `${n(p[0])},${n(p[1])}`).join('L') + 'Z';
  // Panes are collected by colour, so a whole window is a handful of paths; each pane is outlined in came.
  function sheet(seed) {
    const r = rng(seed), by = new Map();
    return {
      r,
      add(d, c) { if (!by.has(c)) by.set(c, []); by.get(c).push(d); },
      out(lead = 2.2) { return `<g stroke="${LEAD}" stroke-width="${lead}" stroke-linejoin="round">${[...by].map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join('')}</g>`; },
    };
  }
  // Backlight: a few soft sources; returns 0..1 at a point.
  const lighting = Ls => (x, y) => { let v = .1; for (const l of Ls) v += l.k * Math.exp(-((x - l.x) ** 2 + (y - l.y) ** 2) / (l.r * l.r)); return Math.min(1, v); };
  // Irregular shards over a box (crazy paving), each pane toned by tone(cx, cy).
  function shards(sh, x0, y0, x1, y1, cell, tone, cellY = cell) {
    const r = sh.r, cols = Math.max(1, Math.round((x1 - x0) / cell)), rows = Math.max(1, Math.round((y1 - y0) / cellY)), cw = (x1 - x0) / cols, chh = (y1 - y0) / rows, P = [];
    for (let j = 0; j <= rows; j++) { P.push([]); for (let i = 0; i <= cols; i++) { const e = i === 0 || i === cols, f = j === 0 || j === rows; P[j].push([x0 + i * cw + (e ? 0 : (r() - .5) * cw * .7), y0 + j * chh + (f ? 0 : (r() - .5) * chh * .7)]); } }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i + 1], d = P[j + 1][i], k = r();
      const parts = k < .35 ? [[a, b, c], [a, c, d]] : k < .7 ? [[a, b, d], [b, c, d]] : [[a, b, c, d]];
      for (const q of parts) sh.add(pgon(q), tone(q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length));
    }
  }
  // An arch from (xa, ys) up to an apex h above the middle and down to (xb, ys); k sets how full the two arcs are.
  function arch(xa, xb, ys, h, k = .8) {
    const cx = (xa + xb) / 2, A = [xa, ys], P = [cx, ys - h], dx = P[0] - A[0], dy = P[1] - A[1], q = Math.hypot(dx, dy), R = Math.max(q / 2 + .01, k * q);
    const hh = Math.sqrt(R * R - q * q / 4), C = [(A[0] + P[0]) / 2 - dy / q * hh, (A[1] + P[1]) / 2 + dx / q * hh];
    return { cx, R, C, a0: Math.atan2(A[1] - C[1], A[0] - C[0]), d: `M${n(xa)},${n(ys)}A${n(R)},${n(R)} 0 0 1 ${n(cx)},${n(ys - h)}A${n(R)},${n(R)} 0 0 1 ${n(xb)},${n(ys)}` };
  }
  // The band of voussoirs just outside an arch, from its feet to the apex, as panes (left half; mirror for the right).
  function voussoirs(sh, a, t0, t1, N, tone) {
    const end = R => -Math.acos(Math.max(-1, Math.min(1, (a.cx - a.C[0]) / R)));
    const r0 = a.R + t0, r1 = a.R + t1, e0 = end(r0), e1 = end(r1), p = (r, t) => `${n(a.C[0] + r * Math.cos(t))},${n(a.C[1] + r * Math.sin(t))}`;
    for (let i = 0; i < N; i++) {
      const u = i / N, v = (i + 1) / N, i0 = a.a0 + u * (e0 - a.a0), i1 = a.a0 + v * (e0 - a.a0), o0 = a.a0 + u * (e1 - a.a0), o1 = a.a0 + v * (e1 - a.a0);
      sh.add(`M${p(r0, i0)}L${p(r1, o0)}A${n(r1)},${n(r1)} 0 0 1 ${p(r1, o1)}L${p(r0, i1)}A${n(r0)},${n(r0)} 0 0 0 ${p(r0, i0)}Z`, tone(i, N));
    }
  }
  const sector = (cx, cy, r0, r1, a0, a1) => {
    const p = (r, a) => `${n(cx + r * Math.sin(a))},${n(cy - r * Math.cos(a))}`, big = a1 - a0 > Math.PI ? 1 : 0;
    return r0 < .5 ? `M${n(cx)},${n(cy)}L${p(r1, a0)}A${n(r1)},${n(r1)} 0 ${big} 1 ${p(r1, a1)}Z`
      : `M${p(r0, a0)}L${p(r1, a0)}A${n(r1)},${n(r1)} 0 ${big} 1 ${p(r1, a1)}L${p(r0, a1)}A${n(r0)},${n(r0)} 0 ${big} 0 ${p(r0, a0)}Z`;
  };
  const circ = (x, y, r) => `M${n(x - r)},${n(y)}a${n(r)},${n(r)} 0 1 0 ${n(2 * r)},0a${n(r)},${n(r)} 0 1 0 ${n(-2 * r)},0Z`;
  // A disc of ringed panes. tone(ring, segment, angle) picks each pane's glass.
  function disc(sh, cx, cy, R, rings, tone) {
    let r0 = 0;
    rings.forEach(([k, segs, twist = 0], i) => {
      const r1 = R * k;
      for (let s = 0; s < segs; s++) {
        const a0 = (s + twist) / segs * 2 * Math.PI, a1 = (s + 1 + twist) / segs * 2 * Math.PI;
        sh.add(segs === 1 ? circ(cx, cy, r1) : sector(cx, cy, r0, r1, a0, a1), tone(i, s, (a0 + a1) / 2));
      }
      r0 = r1;
    });
  }
  // Heavy tracery: a stroked path in lead with a faint sheen down the middle of the came.
  const bar = (d, w) => `<path d="${d}" fill="none" stroke="${LEAD}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"/>` +
    (w > 4 ? `<path d="${d}" fill="none" stroke="#fff3cf" stroke-opacity=".6" stroke-width="${n(Math.max(1, w * .18))}" stroke-linecap="round"/>` : '');

  let uid = 0;
  // The glass itself: grime and frosting in the sheet, seeds, light blooming over the lead, dark at the edges.
  function wrap(W, H, glassIds, body, o = {}) {
    const id = 'gl' + (++uid), seed = (o.seed || 7) % 97;
    const defs = `<defs>` +
      `<filter id="${id}g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${o.fine ? '.03 .05' : '.016 .022'}" numOctaves="4" seed="${seed}"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .4 0 0 0 0 .22 -2.6 0 0 0 1.42"/></filter>` +
      `<filter id="${id}s" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${o.fine ? '.25 .03' : '.07 .004'}" numOctaves="2" seed="${seed + 3}"/><feColorMatrix values="0 0 0 0 .93 0 0 0 0 1 0 0 0 0 .78 0 3.2 0 0 -1.65"/></filter>` +
      `<filter id="${id}b" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${o.bloom || 7}"/><feColorMatrix values="1.05 0 0 0 .02 0 1.08 0 0 .03 0 0 .95 0 0 .6 1.3 .2 0 -1.45"/></filter>` +
      `<radialGradient id="${id}v" cx="50%" cy="50%" r="72%"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#b58300" stop-opacity="${(o.vignette ?? .62) * .4}"/></radialGradient></defs>`;
    const all = `width="${n(W)}" height="${n(H)}"`;
    const tex = `<rect ${all} filter="url(#${id}g)" opacity="${(o.grime ?? .62) * .35}"/><rect ${all} filter="url(#${id}s)" opacity="${o.streak ?? .2}"/>`;
    const bloom = glassIds.map(g => `<use href="#${id}${g}" filter="url(#${id}b)" opacity="${o.bloomK ?? .5}"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(W)} ${n(H)}" preserveAspectRatio="${o.fit || 'none'}" width="100%" height="100%" focusable="false">${defs}` +
      body.replace(/%ID%/g, id).replace('%TEX%', tex).replace('%BLOOM%', bloom) + `<rect ${all} fill="url(#${id}v)"/></svg>`;
  }
  // ---------- the Earth in glass
  // The whole medallion in a 200 x 200 box about its centre: the Earth (radius EARTH_R), a corona of short rays, and the
  // marble ring cut with runes, whose inside edge is RING_R.
  // The Earth is a picture of the map's globe as the swoop first shows it (tools/world/medal.mjs), out to the edge of its gilt
  // rim, EARTH_RIM times its radius: the front page can put the globe itself in its place unseen.
  const EARTH_R = 71, RING_R = 84, EARTH_RIM = 1.03, EARTH = new URL('data/earth-medal.webp' + (window.V616?.d ? '?v=' + V616.d : ''), location.href).href;
  function earthRose() {
    const W = EARTH_R * EARTH_RIM, P = (q, a) => [q * Math.sin(a), -q * Math.cos(a)], TAU = 2 * Math.PI, field = sheet(19), rays = sheet(23);
    disc(field, 0, 0, 87, [[.99, 48, .5]], (i, k) => ramp(WARM, .62 + (k % 3) * .16));
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * TAU, big = i % 4 === 0, len = big ? 83.5 : i % 2 ? 77 : 80, w = big ? .058 : .04, tip = P(len, a), foot = P(EARTH_R - 1, a);
      rays.add(pgon([foot, P(EARTH_R - 1, a - w), tip]), ramp(AMBER, .82)); rays.add(pgon([foot, tip, P(EARTH_R - 1, a + w)]), ramp(AMBER, .38));
    }
    return `<g class="rose-field"><circle r="86" fill="${LEAD}"/>${field.out(.7)}${rays.out(.6)}</g>` +
      `<g class="rose-earth"><circle r="${EARTH_R}" fill="#f9f1dc"/><image href="${EARTH}" x="${-W}" y="${-W}" width="${2 * W}" height="${2 * W}"/></g>` +
      `<g class="rose-ring">${MARBLE.ring(RING_R, 100, 'Earth six one six and every story that happened here ')}</g>`;
  }
  const medallion = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-101 -101 202 202" width="100%" height="100%" focusable="false">${earthRose()}</svg>`;

  // Lower Manhattan at night under two other Earths, as a leaded window in a slate arch. Stands in where an event has no scene yet.
  function incursionGlass(w, h) {
    const H = 450, W = Math.max(260, Math.round(H * w / h)), m = Math.min(W, H), side = 22, top = 40;
    const sky = sheet(2026), r = sky.r, L = lighting([{ x: W / 2, y: H * 1.05, r: W * .6, k: .35 }]);
    shards(sky, 0, 0, W, H, 38, (x, y) => ramp(r() < .5 ? COOL : SLATE, L(x, y) * .9 + (r() - .5) * .12 + y / H * .12));
    // Each Earth is mostly in shadow, with a thin lit limb.
    const orbs = sheet(7);
    [[W * .22, H * .4, m * .15, 3.9], [W * .775, H * .31, m * .135, 2.2]].forEach(([x, y, R, lit], k) => disc(orbs, x, y, R, [[.4, 5], [.72, 9, .5], [1, 16]], (i, s, a) => {
      const face = Math.cos(a - lit);
      return i === 2 && face > .55 ? (k ? ramp(AMBER, .6 + (s % 2) * .3) : ramp(WARM, .82 + (s % 2) * .15)) : face > .2 ? ramp(COOL, .32 + (s + i) % 2 * .08) : ramp(COOL, .12 + (s + i) % 3 * .05);
    }));
    // The skyline: slate towers with lit windows, One World Trade Center in pale glass in the middle.
    const town = sheet(11), cx = W / 2; let win = '';
    for (let x = side - 6; x < W - side;) {
      const wd = 22 + r() * 30, mid = 1 - Math.min(1, Math.abs(x + wd / 2 - cx) / Math.max(cx, 200)), ht = 46 + r() * 60 + mid * mid * 150 * (.4 + r() * .6);
      if (Math.abs(x + wd / 2 - cx) > 30) {
        town.add(box(x, H - ht, x + wd, H), ramp(SLATE, .12 + r() * .14));
        for (let wy = H - ht + 8; wy < H - 6; wy += 9) for (let wx = x + 5; wx < x + wd - 5; wx += 6)
          if (r() < .36) win += box(wx, wy, wx + 3, wy + 5);
      }
      x += wd;
    }
    const t = 150, b = H, p = (dx, y) => `${n(cx + dx)},${y}`;
    town.add(`M${p(-20, b)}L${p(-12, t)}L${p(0, t + 150)}Z`, ramp(WARM, .62)); town.add(`M${p(-12, t)}L${p(12, t)}L${p(0, t + 150)}Z`, ramp(WARM, .9));
    town.add(`M${p(20, b)}L${p(12, t)}L${p(0, t + 150)}Z`, ramp(COOL, .55)); town.add(`M${p(-20, b)}L${p(0, t + 150)}L${p(20, b)}Z`, ramp(WARM, .75));
    // The frame: slate columns of stacked panes at the sides and a pointed arch of voussoirs over the top.
    const fr = sheet(29), a = arch(side, W - side, top + 34, 34, 2.4);
    for (const x0 of [0, W - side]) for (let y = 0; y < H; y += 30) fr.add(box(x0, y, x0 + side, y + 30), ramp(SLATE, .2 + r() * .3));
    voussoirs(fr, a, 0, 4, 30, k => ramp(AMBER, .45 + (k % 2) * .35));
    voussoirs(fr, a, 4, 18, 12, () => ramp(SLATE, .22 + r() * .3));
    const id = 'in' + (++uid);
    const body = `<rect width="${W}" height="${H}" fill="${LEAD}"/><g id="%ID%w">${sky.out(2.2)}${orbs.out(2.2)}${town.out(2.2)}<path d="${win}" fill="${AMBER[4]}"/></g>%TEX%` +
      `<path d="M${p(0, t)}L${p(0, 86)}" stroke="${WARM[10]}" stroke-width="3" stroke-linecap="round"/>` +
      `<defs><clipPath id="${id}"><path d="${a.d}L${n(W - side)},0L${side},0Z"/></clipPath></defs><g clip-path="url(#${id})"><rect width="${W}" height="${top + 40}" fill="${LEAD}"/>${(() => { const s2 = sheet(31); shards(s2, 0, 0, W, top + 40, 30, () => ramp(SLATE, .15 + r() * .2)); return s2.out(2); })()}</g>` +
      `<g id="%ID%f">${fr.out(2)}<g transform="matrix(-1 0 0 1 ${W} 0)">${(() => { const s3 = sheet(29); voussoirs(s3, a, 0, 4, 30, k => ramp(AMBER, .45 + (k % 2) * .35)); voussoirs(s3, a, 4, 18, 12, () => ramp(SLATE, .22 + r() * .3)); return s3.out(2); })()}</g></g>` +
      bar(a.d + `M${side},${H}V${n(top + 34)}M${W - side},${H}V${n(top + 34)}`, 6) + '%BLOOM%';
    return wrap(W, H, ['w'], body, { seed: 26, fit: 'xMidYMid slice', bloom: 5 });
  }

  // Elements marked data-glass draw themselves and redraw when their box changes.
  function draw(el) {
    const kind = el.dataset.glass, r = el.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
    if (!W || !H || (el._w === W && el._h === H)) return;
    el._w = W; el._h = H;
    const seed = +el.dataset.seed || 616, light = el.dataset.light ? el.dataset.light.split(',').map(Number) : null;
    el.innerHTML = kind === 'earth' ? medallion() : kind === 'incursion' ? incursionGlass(W, H) : kind === 'arch' ? MARBLE.canopy(W, H)
      : H < 90 ? MARBLE.frieze(W, H) : MARBLE.windowWall(W, H, { seed, light });
  }
  function glass(root = document) {
    const ro = window.ResizeObserver && new ResizeObserver(es => es.forEach(e => draw(e.target)));
    root.querySelectorAll('[data-glass]').forEach(el => { draw(el); if (ro) ro.observe(el); });
  }

  // A band of runes fills its element's width with whole phrases, and is set again when the width changes.
  function bands(root = document) {
    const fill = el => { const w = el.clientWidth, t = el.dataset.script + ' '; if (!w || el._w === w) return; el._w = w; el.innerHTML = MARBLE.script(t.repeat(Math.ceil(w / (t.length * 11)) + 1), 16); };
    const ro = window.ResizeObserver && new ResizeObserver(es => es.forEach(e => fill(e.target)));
    root.querySelectorAll('[data-script]').forEach(el => { fill(el); ro && ro.observe(el); });
  }
  return { FEATURED, FALLBACK, hasScene, featuredScene, reel, badge, glass, draw, EARTH, EARTH_R, EARTH_RIM, script: MARBLE.script, throne: MARBLE.mount, cracks: MARBLE.cracks, bands, phases, whereOf };
})();
