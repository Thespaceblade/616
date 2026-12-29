// The site's ornament, after the last scene and the cast credits of Avengers: Doomsday: white marble whose cracks are filled
// with gold, a throne of angular slabs with a gold fretwork back, leaded windows between splayed piers, and runes cut under
// every name. All of it is drawn here from lines and polygons; nothing is copied artwork. ui.js and the pages use it.
window.MARBLE = (() => {
  const NS = 'xmlns="http://www.w3.org/2000/svg"';
  const n = v => +(+v).toFixed(1);
  const pts = P => P.map(p => `${n(p[0])},${n(p[1])}`).join('L');
  const poly = P => `M${pts(P)}Z`;
  const box = (x0, y0, x1, y1) => `M${n(x0)},${n(y0)}H${n(x1)}V${n(y1)}H${n(x0)}Z`;
  const rng = seed => { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
  const hash = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
  let uid = 0;

  // ---------- runes
  // The film sets each name in runes under the English. The shapes are old ones (Futhark, Futhorc, Old Hungarian) given new
  // sounds; the sounds follow the reading worked out from the credits at aerikarkadian.com. Each sign sits in a 10 x 14 box.
  const RUNE = {
    a: 'M1.5,3.6L5.3,.6V13.4L9,10.4', b: 'M1.4,13.4L9,5L5,.6L1,5L8.6,13.4', k: 'M5,.6L9.2,7L5,13.4L.8,7Z', ch: 'M5,13.4V.8M.6,.8L5,7.4L9.4,.8',
    d: 'M1,13.4V.6L9,13.4V.6Z', e: 'M3,13.4V.6L7.6,4.8', f: 'M5,.6Q9.6,3.6 9.4,7Q9.6,10.4 5,13.4Q.4,10.4 .6,7Q.4,3.6 5,.6ZM2.2,3.6L7.8,10.4M7.8,3.6L2.2,10.4',
    g: 'M9,2.6L6.8,.6Q1.4,5.4 2.4,9.6Q3.8,13 8.4,13.4M3,5.4L8,8.6', h: 'M1,.6L9,7L1,13.4M9,.6L1,7L9,13.4', i: 'M3.6,.6V13.4M3.6,5.8L7.8,9',
    j: 'M5,.6V13.4M.8,1.4L5,6.8L9.2,1.4M.6,6.8H9.4', l: 'M.3,13.4L5,.6L9.7,13.4M6.7,5.2L3.5,13.4M8,8.8L6.3,13.4', m: 'M7.8,.6V13.4L2,10.2L7.4,7L2,3.8Z',
    n: 'M1,13.4V.6L5,3.8L9,.6V13.4L5,10.2Z', ng: 'M5,.6L9.2,7L5,13.4L.8,7ZM5,7h.01', o: 'M1.6,2.8L3.8,.8Q8.8,3.4 8.6,7Q8.8,10.6 3.8,13.2L1.6,11.2',
    p: 'M7.8,.6V13.4M7.8,.6L2,4.8M7.8,4.8L2,9M7.8,9L2,13.2', r: 'M8.2,.6V13.4M2,.8Q4.8,3.8 1.8,8.4L8.2,5.6', s: 'M1,13.4V4.2L9,.6V9.8Z',
    sh: 'M.8,.8H9.2V13.2H.8ZM5,.8V13.2M.8,7H9.2', t: 'M5,.6V6.4M1.4,3.8L5,.6L8.6,3.8M5,6.4L8.6,9.9L5,13.4L1.4,9.9Z', th: 'M.8,.6L9.2,13.4M9.2,.6L.8,13.4M3.4,4.4L5.9,.6M6.6,9.6L4.1,13.4',
    u: 'M3,.6Q3,6 8.2,7Q3,8 3,13.4', v: 'M1,13.4V.6L5,4.8L9,.6V13.4M1,5.8L5,10L9,5.8', x: 'M7.8,.6V13.4L1.4,7Z', z: 'M1,13.4V4.2L9,.6V9.8ZM1,8.8L9,5.2',
  };
  const SOUND = { c: 'k', q: 'k', w: 'u', y: 'i' };
  const GAP = 'M5,5.6L6.4,7L5,8.4L3.6,7Z';
  const letters = s => {
    const t = String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ck/g, 'k').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/([a-z])\1/g, '$1'), out = [];
    for (let i = 0; i < t.length; i++) {
      const two = t.slice(i, i + 2);
      if (two.length === 2 && RUNE[two]) { out.push(RUNE[two]); i++; continue; }
      const c = SOUND[t[i]] || t[i];
      if (RUNE[c]) out.push(RUNE[c]); else if (/[\s-]/.test(c) && out.length && out[out.length - 1] !== GAP) out.push(GAP);
    }
    return out;
  };
  const pen = (w, c = 'currentColor') => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="square" stroke-linejoin="miter"`;
  // One line of runes, `size` px tall.
  function script(text, size = 14, cls = '') {
    if (!/[a-z]/i.test(text)) return '';   // "???" has no name to spell
    const L = letters(text), w = L.length * 14 - 4, k = size / 16;
    return `<svg class="script ${cls}" aria-hidden="true" focusable="false" viewBox="-1 -1 ${w + 2} 16" width="${n((w + 2) * k)}" height="${size}"><g ${pen(1.25)}>${L.map((d, i) => `<path transform="translate(${i * 14},0)" d="${d}"/>`).join('')}</g></svg>`;
  }

  // ---------- paint
  // Brushed gold, two marbles (white, and the blue-grey one behind the throne), and the gold in the cracks, which is
  // hammered: a short gradient that repeats along the seam.
  const EDGE = '#6b4a14', AU = '#c0902f';
  const paint = id => `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7e3a9"/><stop offset=".28" stop-color="#d9b058"/><stop offset=".56" stop-color="#b4822a"/><stop offset=".8" stop-color="#d3a850"/><stop offset="1" stop-color="#8f6420"/></linearGradient>` +
    `<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f6420"/><stop offset=".22" stop-color="#e9c878"/><stop offset=".5" stop-color="#bd8c32"/><stop offset=".78" stop-color="#ecd08a"/><stop offset="1" stop-color="#8a5f1c"/></linearGradient>` +
    `<linearGradient id="${id}k" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="61" y2="47" spreadMethod="repeat">${[[0, 'b9862f'], [.07, 'd9b35c'], [.13, 'f4dc98'], [.17, 'c4923a'], [.33, 'a97522'], [.41, 'cfa148'], [.47, 'fff0bd'], [.5, 'd8b158'], [.66, 'b07d28'], [.74, 'e6c574'], [.79, 'c08e36'], [.93, '9c6a1c'], [1, 'b9862f']].map(([o, c]) => `<stop offset="${o}" stop-color="#${c}"/>`).join('')}</linearGradient>` +
    `<linearGradient id="${id}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffefb"/><stop offset=".55" stop-color="#ece8e0"/><stop offset="1" stop-color="#d6d0c5"/></linearGradient>` +
    `<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfd3d5"/><stop offset="1" stop-color="#a5abb0"/></linearGradient>`;
  // A line cut in relief: shadow below, gold, a glint on the lit edge.
  const relief = (d, w, id) => `<g fill="none" stroke-linejoin="miter" stroke-linecap="square"><path d="${d}" stroke="${EDGE}" stroke-opacity=".6" stroke-width="${n(w + .6)}" transform="translate(.7,1)"/><path d="${d}" stroke="${AU}" stroke-width="${n(w)}"/><path d="${d}" stroke="#fbe9b4" stroke-width="${n(Math.max(.5, w * .34))}" transform="translate(-.3,-.4)"/></g>`;

  // ---------- the cracks
  // A fissure walks off in one direction in short jagged steps, thick and thin, and throws branches. Its width is part of the shape.
  function fissure(r, x, y, a, len, w, depth = 2, out = [], at = 0) {
    const P = [[x, y]], Wd = [w]; let head = a, go = 0;
    while (go < len) {
      const s = 3 + r() * 8; head += (r() - .5) * .5; head += (a - head) * .3;
      const t = head + (r() - .5) * 1.7; x += Math.cos(t) * s; y += Math.sin(t) * s; go += s;
      P.push([x, y]); Wd.push(Math.max(.35, w * (1 - go / len * .8) * (.6 + r() * .7)));
      if (depth > 0 && go > len * .12 && go < len * .86 && r() < 8 / len * (depth + .6)) fissure(r, x, y, a + (r() < .5 ? -1 : 1) * (.5 + r() * .8), (len - go) * (.4 + r() * .4), w * .62, depth - 1, out, at + go);
    }
    const L = [], R = [];
    P.forEach((p, i) => { const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], m = Math.hypot(dx, dy) || 1, h = i === P.length - 1 ? 0 : Wd[i] / 2; L.push([p[0] - dy / m * h, p[1] + dx / m * h]); R.push([p[0] + dy / m * h, p[1] - dx / m * h]); });
    out.push({ d: poly(L.concat(R.reverse())), c: 'M' + pts(P), at, len: go, w });
    return out;
  }
  // The same cracks twice: dry and grey first, then the gold running along them (site.css moves it when the box is .mended).
  function seams(list, id) {
    if (!list.length) return '';
    const d = list.map(f => f.d).join(''), run = Math.max(...list.map(f => f.at + f.len));
    return `<g class="seams"><path d="${d}" fill="#fff" transform="translate(1.1,1.3)"/><path d="${d}" fill="#8f877a" stroke="#a39b8d" stroke-width=".7"/>` +
      `<mask id="${id}m" maskUnits="userSpaceOnUse" x="-200" y="-200" width="4000" height="4000"><g class="run" fill="none" stroke="#fff" stroke-linejoin="round">${list.map(f => `<path pathLength="1" d="${f.c}" stroke-width="${n(f.w * 2 + 4)}" style="--at:${(f.at / run).toFixed(2)};--for:${(f.len / run).toFixed(2)}"/>`).join('')}</g></mask>` +
      `<g mask="url(#${id}m)"><path d="${d}" fill="${EDGE}" transform="translate(.6,1)"/><path d="${d}" fill="url(#${id}k)" stroke="#c99a3e" stroke-width=".5"/></g></g>`;
  }

  // ---------- fretwork
  // The tall panel in the throne room's windows: lozenges, arrowheads and barred uprights. One 40 x 60 length of it.
  const FRET = 'M20,-2V5M20,5L33,18L20,31L7,18ZM20,11.5L26.5,18L20,24.5L13.5,18ZM0,18H7M33,18H40M20,31V58M11,40L20,49L29,40M4,30V54H13V46M36,30V54H27V46M4,38H11M36,38H29';
  const fret = (x, y, w, h, down = true) => {
    const run = down ? h : w, thick = down ? w : h, k = thick / 40, N = Math.max(1, Math.round(run / (60 * k))), step = run / N;
    let s = ''; for (let i = 0; i < N; i++) s += `<path transform="${down ? `translate(${n(x)},${n(y + i * step)}) scale(${k.toFixed(3)},${(step / 60).toFixed(3)})` : `translate(${n(x + i * step)},${n(y + h)}) rotate(-90) scale(${k.toFixed(3)},${(step / 60).toFixed(3)})`}" d="${FRET}"/>`;
    return s;
  };
  // The emblem on the throne's back: a long hexagon with a cube of crossed bars in it.
  function emblem(x, y, R, id) {
    const hex = k => poly([[x - R * 1.32 * k, y], [x - R * .66 * k, y - R * k], [x + R * .66 * k, y - R * k], [x + R * 1.32 * k, y], [x + R * .66 * k, y + R * k], [x - R * .66 * k, y + R * k]]);
    const p = (a, b) => `${n(x + a * R)},${n(y + b * R)}`;
    const bars = `M${p(0, -.72)}L${p(.62, -.36)}L${p(.62, .36)}L${p(0, .72)}L${p(-.62, .36)}L${p(-.62, -.36)}ZM${p(0, -.72)}V${n(y + .72 * R)}M${p(-.62, -.36)}L${p(.62, .36)}M${p(.62, -.36)}L${p(-.62, .36)}M${p(-1.06, 0)}L${p(-.62, -.36)}M${p(-1.06, 0)}L${p(-.62, .36)}M${p(1.06, 0)}L${p(.62, -.36)}M${p(1.06, 0)}L${p(.62, .36)}`;
    return `<path d="${hex(1.12)}" fill="url(#${id}g)" stroke="${EDGE}" stroke-width="1"/><path d="${hex(.94)}" fill="url(#${id}s)" stroke="${EDGE}" stroke-width=".8"/>${relief(bars, Math.max(1.2, R * .1), id)}`;
  }

  // ---------- the throne
  // The frame round a box of W x H px, drawn to size. T is how wide its piers are; C how far the throne's back rises over the
  // lintel; steps, how many stand at its foot; reach, how far in the cracks may run, as a share of W. `text` is cut in the lintel, and the seed breaks the face.
  function throne(W, H, o = {}) {
    const id = 'th' + (++uid), T = o.T || 34, C = o.crest ?? 84, steps = o.steps ?? 2, cx = W / 2, seed = o.seed || 616, r = rng(seed), sill = Math.round(T * .72);
    let s = `<defs>${paint(id)}</defs>`;
    // The dais: broad steps with a gold nosing, their ends cut at an angle.
    for (let i = steps - 1; i >= 0; i--) {
      const h = T * .36, y = H - 1 + i * h, e = 7 + i * T * .5;
      s += `<path d="${poly([[-e, y], [W + e, y], [W + e + h * .7, y + h], [-e - h * .7, y + h]])}" fill="url(#${id}w)" stroke="#aaa294" stroke-width=".8"/><path d="${poly([[-e, y], [W + e, y], [W + e + 2.4, y + 3.4], [-e - 2.4, y + 3.4]])}" fill="url(#${id}g)" stroke="${EDGE}" stroke-width=".5"/>`;
    }
    // Behind the lintel: a gold lozenge between slabs of blue-grey marble set in a V, and lower slabs stepping down outwards.
    if (C) {
      const a = Math.min(C * .5, W * .12), m = P => poly(P.map(([x, y]) => [cx - (x - cx), y])), both = (P, f, st = '#8f8a80') => `<path d="${poly(P)}${m(P)}" fill="${f}" stroke="${st}" stroke-width=".9" stroke-linejoin="round"/>`;
      const X = k => cx + a * k, low = [[X(1.5), 4], [X(1.72), -C * .36], [X(2.5), -C * .26], [X(2.86), 4]], low2 = [[X(2.5), 4], [X(2.62), -C * .17], [X(3.4), -C * .1], [X(3.7), 4]];
      if (W > a * 8.4) s += both(low2, `url(#${id}w)`);
      s += both(low, `url(#${id}w)`) + `<path d="M${pts(low.slice(1, 3))}M${pts(low.slice(1, 3).map(([x, y]) => [2 * cx - x, y]))}" stroke="${AU}" stroke-width="2.4" fill="none"/>`;
      s += `<path d="${poly([[cx, -C * 1.14], [X(1.06), -C * .5], [cx, 14], [X(-1.06), -C * .5]])}" fill="url(#${id}h)" stroke="${EDGE}" stroke-width="1"/>`;
      const slab = [[X(.4), 6], [X(1.12), -C * .5], [X(.56), -C * .98], [X(1.2), -C * 1.08], [X(1.84), -C * .6], [X(1.42), 6]];
      s += both(slab, `url(#${id}s)`) + `<path d="${poly([slab[1], slab[2], slab[3]])}${m([slab[1], slab[2], slab[3]])}" fill="#fff" opacity=".42"/>`;
      s += `<path d="M${pts([slab[3], slab[4], slab[5]])}M${pts([slab[3], slab[4], slab[5]].map(([x, y]) => [2 * cx - x, y]))}" stroke="${AU}" stroke-width="1.8" fill="none"/>`;
    }
    // The piers: slabs that lean outward at head and foot, one lit facet and one in shade, with fretwork let into them.
    const lean = T * .22, half = T * .5;
    const pier = (f) => { const x = v => f ? W - v : v; return `<path d="${poly([[x(-lean), -T * .3], [x(0), H * .2], [x(0), H * .82], [x(-lean), H], [x(half), H], [x(half), 0]])}" fill="url(#${id}w)"/><path d="${poly([[x(half), 0], [x(T), 0], [x(T), H], [x(half), H]])}" fill="url(#${id}s)" opacity=".85"/><path d="M${x(-lean)},${n(-T * .3)}L${x(0)},${n(H * .2)}V${n(H * .82)}L${x(-lean)},${n(H)}" fill="none" stroke="${EDGE}" stroke-opacity=".55" stroke-width="1"/>`; };
    s += pier(0) + pier(1);
    const fw = T * .5, fy0 = T * 1.35, fh = H - fy0 - sill - T * .55;
    if (fh > T) for (const x of [T * .22, W - T * .22 - fw]) s += `<path d="${box(x, fy0, x + fw, fy0 + fh)}" fill="#fbf9f4" stroke="${AU}" stroke-width="1.2"/><g fill="none" stroke="${EDGE}" stroke-opacity=".35" stroke-width="3.4" transform="translate(.6,.9)">${fret(x, fy0, fw, fh)}</g><g fill="none" stroke="#b07f28" stroke-width="2.5">${fret(x, fy0, fw, fh)}</g>`;
    // Lintel and sill, each with a gold fillet; the runes are cut into the lintel either side of the throne.
    s += `<path d="${box(0, 0, W, T)}${box(0, H - sill, W, H)}" fill="url(#${id}w)" stroke="#aaa294" stroke-width=".8"/>`;
    s += `<path d="${box(0, 0, W, 3)}${box(T - 4, T - 4, W - T + 4, T)}${box(T - 4, H - sill, W - T + 4, H - sill + 3.6)}${box(0, H - 3, W, H)}${box(T - 4, T, T, H - sill)}${box(W - T, T, W - T + 4, H - sill)}" fill="url(#${id}g)" stroke="${EDGE}" stroke-opacity=".6" stroke-width=".5"/>`;
    const L = letters(o.text || 'New York'), k = T * .4 / 14, adv = 15 * k, keep = C ? Math.min(C * .5, W * .12) * .55 : T * .4, room = cx - keep - T * 1.35, cut = [];
    for (const side of [0, 1]) { const x0 = side ? cx + keep : T * 1.35, N = Math.floor(room / adv), pad = (room - N * adv) / 2; for (let i = 0; i < N; i++) { const g = L[i % (L.length + 1)] || GAP; cut.push(`<path transform="translate(${n(x0 + pad + i * adv + 2.5 * k)},${n(T * .26)}) scale(${k.toFixed(3)})" d="${g}"/>`); } }
    s += `<g ${pen(1.5, '#fff')} transform="translate(.8,1)">${cut.join('')}</g><g ${pen(1.5, '#8a6220')}>${cut.join('')}</g>`;
    // Chevrons along the sill.
    let ch = ''; const cs = sill * 1.15, cn = Math.floor((W - T * 2.8) / cs), cx0 = (W - cn * cs) / 2, cy = H - sill * .44;
    for (let i = 0; i < cn; i++) { const x = cx0 + i * cs + cs / 2, d = x < cx ? 1 : -1; ch += `M${n(x - d * cs * .2)},${n(cy - sill * .2)}L${n(x + d * cs * .12)},${n(cy)}L${n(x - d * cs * .2)},${n(cy + sill * .2)}`; }
    s += `<path d="${ch}" fill="none" stroke="#b07f28" stroke-width="1.5"/>`;
    // Corner blocks: cut-cornered plates with a small hexagon boss.
    const q = T * .62, c = q * .42, bx = T * .5;
    for (const [x, y] of [[bx, T * .5], [W - bx, T * .5], [bx, H - sill * .5], [W - bx, H - sill * .5]]) {
      const pl = k => poly([[x - q * k, y - (q - c) * k], [x - (q - c) * k, y - q * k], [x + (q - c) * k, y - q * k], [x + q * k, y - (q - c) * k], [x + q * k, y + (q - c) * k], [x + (q - c) * k, y + q * k], [x - (q - c) * k, y + q * k], [x - q * k, y + (q - c) * k]]);
      s += `<path d="${pl(1.12)}" fill="url(#${id}g)" stroke="${EDGE}" stroke-width=".9"/><path d="${pl(.9)}" fill="url(#${id}w)" stroke="${EDGE}" stroke-opacity=".6" stroke-width=".7"/>${emblem(x, y, q * .46, id)}`;
    }
    // The back of the throne, in front of the lintel: gold wings, two inlaid strips of marble, fretwork, the emblem.
    if (C) {
      const a = Math.min(C * .5, W * .12), w = a * .44, top = -C * .92, foot = T + 5, em = -C * .46;
      s += `<path d="${poly([[cx - w * 1.18, top + C * .3], [cx - w * .86, top + C * .22], [cx - w * .86, top], [cx + w * .86, top], [cx + w * .86, top + C * .22], [cx + w * 1.18, top + C * .3], [cx + w * 1.6, foot], [cx - w * 1.6, foot]])}" fill="url(#${id}h)" stroke="${EDGE}" stroke-width="1.1" stroke-linejoin="round"/>`;
      s += `<path d="${box(cx - w * .76, top + 3, cx - w * .52, foot - 3)}${box(cx + w * .52, top + 3, cx + w * .76, foot - 3)}" fill="#e9edef" stroke="${EDGE}" stroke-width=".7"/><path d="${box(cx - w * .44, top + 3, cx + w * .44, foot - 3)}" fill="#a57526" stroke="${EDGE}" stroke-width=".7"/>`;
      let zz = ''; for (let y = top + 6; y < foot - 6; y += 6) for (const k of [-1, 1]) zz += `M${n(cx + k * w * .58)},${n(y)}l${n(k * w * .12)},2.4l${n(-k * w * .12)},2.4`;
      s += `<path d="${zz}" fill="none" stroke="#7e8a94" stroke-width=".9"/>`;
      const lad = y => `M${n(cx - w * .34)},${n(y)}L${n(cx)},${n(y + w * .4)}L${n(cx + w * .34)},${n(y)}M${n(cx - w * .34)},${n(y + w * .34)}L${n(cx)},${n(y + w * .74)}L${n(cx + w * .34)},${n(y + w * .34)}`;
      s += relief(lad(top + 5) + lad(foot - w * 1.05) + lad(foot - w * 1.8) + `M${n(cx)},${n(top + 3)}V${n(foot - 4)}`, 1.3, id) + emblem(cx, em, w * .86, id);
      s += `<path d="${poly([[cx - w * 1.7, foot - 1], [cx + w * 1.7, foot - 1], [cx + w * 1.45, foot + 4.5], [cx - w * 1.45, foot + 4.5]])}" fill="url(#${id}g)" stroke="${EDGE}" stroke-width=".7"/>`;
    }
    // The face: broken in from the corners the words stay out of, and mended.
    if (o.cracks !== false) {
      const reach = o.reach || .22, list = [], x0 = T, x1 = W - T, y0 = T, y1 = H - sill, dim = Math.min(W, H);
      fissure(r, x1, y0 + (y1 - y0) * (.1 + r() * .16), Math.PI * (.8 + r() * .1), Math.min(dim * .42, W * reach * .9), 5, 2, list);
      fissure(r, x1, y0 + (y1 - y0) * (.6 + r() * .16), Math.PI * (1.12 + r() * .16), Math.min(dim * .5, W * reach), 5.6, 2, list);
      fissure(r, x0 + (x1 - x0) * (.8 + r() * .1), y1, -Math.PI * (.3 + r() * .12), Math.min(dim * .26, W * reach), 4, 1, list);
      s = s.replace('</defs>', `<clipPath id="${id}c"><path d="${box(x0, y0, x1, y1)}"/></clipPath></defs>`) + `<g clip-path="url(#${id}c)">${seams(list, id)}</g>`;
    }
    // The frame's shadow on the face.
    s += `<path d="${box(T, T, W - T, T + 7)}" fill="#4a3f2c" opacity=".13"/><path d="${box(T, T, T + 5, H - sill)}" fill="#4a3f2c" opacity=".09"/>`;
    return `<svg ${NS} class="throne" aria-hidden="true" focusable="false" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`;
  }

  // Put a throne round an element and keep it to size. The gold runs into the cracks when the box is first seen.
  const seen = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('mended'); seen.unobserve(e.target); } }), { threshold: .2 }) : null;
  const mend = el => { if (!seen || calm()) el.classList.add('mended'); else { el.classList.remove('mended'); seen.unobserve(el); seen.observe(el); } };
  const sized = typeof ResizeObserver === 'function' ? new ResizeObserver(es => es.forEach(e => e.target._draw && e.target._draw())) : null;
  function mount(el, o = {}) {
    if (!el) return;
    el._draw = force => {
      const W = el.offsetWidth, H = el.offsetHeight, T = parseFloat(getComputedStyle(el).getPropertyValue('--fw')) || 0, old = el.querySelector(':scope>.throne');
      if (!W || !H || !T) { old && old.remove(); el._size = ''; return; }
      const C = parseFloat(getComputedStyle(el).getPropertyValue('--crest')) || 0, size = [W, H, T, C].join();
      if (old && size === el._size && force !== true) return;
      el._size = size; old && old.remove();
      el.insertAdjacentHTML('afterbegin', throne(W, H, { T, crest: C, ...o, seed: o.seed || hash(o.text || '') }));
    };
    el._draw(true); mend(el); sized && sized.observe(el);
  }
  // A stretch of broken wall with nothing on it: data-cracks="number of cracks", growing in from the right.
  function cracks(root = document) {
    root.querySelectorAll('[data-cracks]').forEach(el => {
      const N = +el.dataset.cracks || 3, seed = +el.dataset.seed || 616;
      el._draw = () => {
        const W = el.offsetWidth, H = el.offsetHeight; if (!W || !H || el._size === W + ',' + H) return; el._size = W + ',' + H;
        const id = 'ck' + (++uid), r = rng(seed), list = [];
        for (let i = 0; i < N; i++) fissure(r, W + 4, H * (i + .3 + r() * .4) / N, Math.PI * (1 + (r() - .5) * .34), W * (.55 + r() * .4), 9 - i, 3, list);
        el.innerHTML = `<svg ${NS} width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${paint(id)}</defs>${seams(list, id)}</svg>`;
      };
      el._draw(); mend(el); sized && sized.observe(el);
    });
  }

  // ---------- the room
  // Alabaster windows leaded in chevrons between splayed piers, as wide as the page needs. Pieces are gathered by colour.
  const ALA = ['#e9d3b4', '#f0dfc4', '#f6ead6', '#faf2e4', '#fdf9f0', '#fffdf9'];
  function windowWall(W, H, o = {}) {
    const id = 'ww' + (++uid), r = rng(o.seed || 616), sm = W < 700, nb = Math.max(2, 2 * Math.round(W / (sm ? 230 : 380) / 2) || 2), bw = W / nb, pw = bw * (sm ? .26 : .24), by = {};
    const lt = o.light || [.5, .3], L = (x, y) => Math.exp(-(((x / W - lt[0]) / .42) ** 2 + ((y / H - lt[1]) / .7) ** 2)), pane = (P, x, y) => { const i = Math.max(0, Math.min(5, Math.round(1 + L(x, y) * 3.4 + (r() - .5) * 2))); (by[i] = by[i] || []).push(poly(P)); };
    let lead = '', heavy = '', light = '', dark = '', edge = '', panel = '', frets = '';
    for (let b = 0; b < nb; b++) {
      const x0 = b * bw + pw * .3, x1 = (b + 1) * bw - pw * .3, cx = (x0 + x1) / 2, w = x1 - x0, m = w * .1, v = w * .5, rows = Math.max(3, Math.round(H / (w * .95))), rh = H / rows;
      // Panes: each row is a chevron of slanting lights either side of a narrow middle strip.
      for (let j = -1; j <= rows + 1; j++) {
        const y = j * rh, dy = v * .62;
        for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
          const u0 = m / 2 + (v - m / 2) * i / 2, u1 = m / 2 + (v - m / 2) * (i + 1) / 2, f = u => y - dy * (u / v);
          pane([[cx + s * u0, f(u0)], [cx + s * u1, f(u1)], [cx + s * u1, f(u1) + rh], [cx + s * u0, f(u0) + rh]], cx + s * (u0 + u1) / 2, y + rh / 2);
        }
        pane([[cx - m / 2, y], [cx + m / 2, y], [cx + m / 2, y + rh], [cx - m / 2, y + rh]], cx, y);
        for (const k of [0, .1, .2]) lead += `M${n(x0)},${n(y - dy + rh * k)}L${n(cx)},${n(y + rh * k)}L${n(x1)},${n(y - dy + rh * k)}`;
        const ly = y + rh * .62, lr = w * .15; heavy += `M${n(cx)},${n(ly - lr * 1.5)}L${n(cx + lr)},${n(ly)}L${n(cx)},${n(ly + lr * 1.5)}L${n(cx - lr)},${n(ly)}Z`;
        lead += `M${n(cx - lr)},${n(ly)}H${n(x0)}M${n(cx + lr)},${n(ly)}H${n(x1)}M${n(cx)},${n(ly - lr * .8)}L${n(cx + lr * .5)},${n(ly)}L${n(cx)},${n(ly + lr * .8)}L${n(cx - lr * .5)},${n(ly)}Z`;
      }
      heavy += `M${n(cx - m / 2)},0V${n(H)}M${n(cx + m / 2)},0V${n(H)}`; lead += `M${n(x0 + w * .22)},0V${n(H)}M${n(x1 - w * .22)},0V${n(H)}`;
    }
    // Piers: wide at the head, narrow at the waist, a lit and a shaded facet; every other one carries a panel of fretwork.
    for (let b = 0; b <= nb; b++) {
      const x = b * bw, wy = H * .58, hd = pw * .92, ws = pw * .4, ft = pw * .56;
      light += poly([[x - hd, 0], [x - pw * .06, 0], [x - pw * .06, H], [x - ft, H], [x - ws, wy]]); dark += poly([[x - pw * .06, 0], [x + hd, 0], [x + ws, wy], [x + ft, H], [x - pw * .06, H]]);
      edge += `M${n(x - hd)},0L${n(x - ws)},${n(wy)}L${n(x - ft)},${n(H)}M${n(x + hd)},0L${n(x + ws)},${n(wy)}L${n(x + ft)},${n(H)}`;
      if (b % 2 === 0) { const f = pw * .44; panel += box(x - f / 2, 0, x + f / 2, H); frets += fret(x - f / 2, 0, f, H); }
    }
    return `<svg ${NS} viewBox="0 0 ${n(W)} ${n(H)}" preserveAspectRatio="none" focusable="false"><defs>${paint(id)}<linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f6654" stop-opacity=".2"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#6f6654" stop-opacity=".22"/></linearGradient>` +
      `<filter id="${id}f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .02" numOctaves="4" seed="7"/><feColorMatrix values="0 0 0 0 .52 0 0 0 0 .5 0 0 0 0 .47 0 2.6 0 0 -1.12"/></filter></defs>` +
      `<rect width="${n(W)}" height="${n(H)}" fill="${ALA[2]}"/>${Object.entries(by).map(([i, d]) => `<path d="${d.join('')}" fill="${ALA[i]}" stroke="${ALA[i]}" stroke-width=".6"/>`).join('')}` +
      `<path d="${lead}" fill="none" stroke="#c39a48" stroke-width="${sm ? 1.2 : 1.7}"/>${relief(heavy, sm ? 2.2 : 3.4, id)}` +
      `<g stroke="#a39c8f" stroke-width=".6"><path d="${light}" fill="#f1eee8"/><path d="${dark}" fill="#c6cacb"/></g><rect width="${n(W)}" height="${n(H)}" filter="url(#${id}f)" opacity=".42"/>` +
      `${relief(edge, sm ? 2.4 : 4, id)}<path d="${panel}" fill="#fbf8f1" stroke="${AU}" stroke-width="2"/><g fill="none" stroke="#b58a3a" stroke-width="1.9">${frets}</g>` +
      `<rect width="${n(W)}" height="${n(H)}" fill="url(#${id}v)"/></svg>`;
  }
  // A band of the same fretwork laid on its side, between gold fillets.
  function frieze(W, H) {
    const id = 'fz' + (++uid), p = H * .2, h = H - 2 * p;
    return `<svg ${NS} viewBox="0 0 ${n(W)} ${n(H)}" preserveAspectRatio="none" focusable="false"><defs>${paint(id)}</defs><rect width="${n(W)}" height="${n(H)}" fill="#f6f3ec"/><g transform="translate(.8,1.2)" fill="none" stroke="${EDGE}" stroke-opacity=".32" stroke-width="3">${fret(0, p, W, h, false)}</g><g fill="none" stroke="#b58531" stroke-width="2.6">${fret(0, p, W, h, false)}</g><path d="${box(0, 0, W, 4)}${box(0, H - 4, W, H)}" fill="url(#${id}g)"/></svg>`;
  }
  // The head of the cover's opening: two canted slabs that meet over a gold lozenge.
  function canopy(W, H) {
    const id = 'cp' + (++uid), h = Math.min(H * .24, W < 700 ? 44 : 92), cx = W / 2, z = h * .62;
    const under = [[0, h], [W * .1, h * .8], [cx - z * 2.2, h * .3], [cx, h * .56], [cx + z * 2.2, h * .3], [W * .9, h * .8], [W, h]], loz = k => poly([[cx, h * .4 - z * k * 1.15], [cx + z * k * .72, h * .4], [cx, h * .4 + z * k * 1.15], [cx - z * k * .72, h * .4]]);
    return `<svg ${NS} viewBox="0 0 ${n(W)} ${n(H)}" preserveAspectRatio="none" focusable="false"><defs>${paint(id)}</defs><path d="M0,0L${pts(under.slice(0, 4))}V0Z" fill="#efece5"/><path d="M${n(W)},0V${n(h)}L${pts(under.slice(3).reverse())}V0Z" fill="#c8cccd"/>` +
      `<path d="M${pts(under)}" fill="none" stroke="#3d3320" stroke-opacity=".25" stroke-width="9" transform="translate(0,5)"/>${relief('M' + pts(under), W < 700 ? 3 : 5, id)}${relief('M' + pts(under.map(([x, y]) => [x, y - h * .16])), 1.6, id)}<path d="${loz(1)}" fill="url(#${id}h)" stroke="${EDGE}"/>${emblem(cx, h * .4, z * .42, id)}</svg>`;
  }

  // ---------- the ring round the Earth
  // A band of marble between two gold rims, with runes cut round it, centred on 0,0 (ui.js sets the Earth in it).
  function ring(r0, r1, text) {
    const id = 'rg' + (++uid), mid = (r0 + r1) / 2, k = (r1 - r0) * .52 / 14, disc = R => `M${-R},0a${R},${R} 0 1 0 ${2 * R},0a${R},${R} 0 1 0 ${-2 * R},0Z`;
    const L = letters(text), N = Math.max(1, Math.round(2 * Math.PI * mid / (17 * k))), cut = Array.from({ length: N }, (_, i) => `<path transform="rotate(${n(i / N * 360)}) translate(0,${n(-mid)}) scale(${k.toFixed(3)}) translate(-5,-7)" d="${L[i % L.length]}"/>`).join('');
    const rim = (R, w) => `<circle r="${R}" fill="none" stroke="${EDGE}" stroke-width="${n(w + .7)}"/><circle r="${R}" fill="none" stroke="url(#${id}g)" stroke-width="${n(w)}"/>`;
    return `<g><defs>${paint(id)}</defs><path d="${disc(r0)}${disc(r1)}" fill="url(#${id}w)" fill-rule="evenodd"/><g ${pen(1.5, '#fff')} transform="translate(.35,.5)">${cut}</g><g ${pen(1.6, '#8a6220')}>${cut}</g>${rim(r0, 2.6)}${rim(r1 - 1, 3)}</g>`;
  }

  // ---------- what the stylesheet uses
  // Veined marble that tiles, and three nine-slice plates with cut corners: buttons, gold buttons, tablets.
  function ornaments() {
    const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`, set = (k, v) => document.documentElement.style.setProperty(k, v), r = rng(616), S = 900;
    let veins = '';
    for (let k = 0; k < 5; k++) { const y0 = (k + .2 + r() * .6) * S / 5, P = []; let dy = 0; for (let i = 0; i <= 30; i++) { dy += (r() - .5) * 40; P.push([i * S / 30, y0 + (dy + i * 6) * Math.sin(i / 30 * Math.PI)]); } veins += 'M' + pts(P); }
    set('--marble', uri(`<svg ${NS} width="${S}" height="${S}"><filter id="c" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0044 .0078" numOctaves="5" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .6 0 0 0 0 .6 0 0 0 0 .59 0 3 0 0 -1.3"/></filter><rect width="${S}" height="${S}" filter="url(#c)" opacity=".34"/><path d="${veins}" fill="none" stroke="#8f8a82" stroke-opacity=".2" stroke-width=".9"/></svg>`));
    const oct = (i, c, s) => poly([[c + i, i], [s - c - i, i], [s - i, c + i], [s - i, s - c - i], [s - c - i, s - i], [c + i, s - i], [i, s - c - i], [i, c + i]]);
    const plate = (gold, lit) => `<svg ${NS} width="60" height="60"><defs>${paint('p')}<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffefb"/><stop offset="1" stop-color="${lit ? '#f7ebcb' : '#e4dfd5'}"/></linearGradient></defs><path d="${oct(.5, 8, 60)}" fill="${gold ? '#7a5518' : 'url(#pg)'}" stroke="${EDGE}" stroke-width=".8"/><path d="${oct(3, 7, 60)}" fill="${gold ? 'url(#pg)' : 'url(#f)'}"/><path d="M10,3.8H50" stroke="#fff" stroke-opacity="${gold ? .7 : 1}" stroke-width="1.2"/><path d="${oct(6.5, 5.6, 60)}" fill="none" stroke="${gold ? '#fff0bf' : AU}" stroke-opacity="${gold ? .75 : lit ? 1 : .6}" stroke-width=".9"/></svg>`;
    set('--plate', uri(plate(false, false))); set('--plate-lit', uri(plate(false, true))); set('--plate-gold', uri(plate(true)));
    // Tablets for the lists: corners stepped in like the throne's slabs, with a lozenge set in each.
    const stp = (i, s) => { const a = 13 + i * .4, b = 6 + i * .2, e = s - i; return poly([[a, i], [s - a, i], [s - a, b], [s - b, b], [s - b, a], [e, a], [e, s - a], [s - b, s - a], [s - b, s - b], [s - a, s - b], [s - a, e], [a, e], [a, s - b], [b, s - b], [b, s - a], [i, s - a], [i, a], [b, a], [b, b], [a, b]]); };
    const gem = (x, y) => poly([[x, y - 3.6], [x + 3.6, y], [x, y + 3.6], [x - 3.6, y]]);
    const tablet = on => `<svg ${NS} width="96" height="96"><defs>${paint('t')}<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${on ? '#fffaf0' : '#fdfcf9'}"/><stop offset="1" stop-color="${on ? '#f4e3b6' : '#e9e5dc'}"/></linearGradient></defs><path d="${stp(.6, 96)}" fill="${on ? 'url(#tg)' : '#c9b077'}" stroke="${on ? EDGE : '#a08a58'}" stroke-width=".8"/><path d="${stp(on ? 4 : 2.2, 96)}" fill="url(#f)" stroke="${on ? EDGE : '#fff'}" stroke-opacity="${on ? .5 : .9}" stroke-width=".8"/><path d="${stp(on ? 7 : 5.4, 96)}" fill="none" stroke="${AU}" stroke-opacity="${on ? .9 : .45}" stroke-width="${on ? 1.1 : .8}"/><path d="${gem(12.6, 12.6)}${gem(83.4, 12.6)}${gem(12.6, 83.4)}${gem(83.4, 83.4)}" fill="${on ? 'url(#tg)' : '#d9bd7a'}" stroke="${EDGE}" stroke-opacity="${on ? 1 : .5}" stroke-width=".7"/></svg>`;
    set('--tablet', uri(tablet(false))); set('--tablet-on', uri(tablet(true)));
  }
  if (typeof document !== 'undefined') ornaments();

  return { script, mount, cracks, windowWall, frieze, canopy, ring };
})();
