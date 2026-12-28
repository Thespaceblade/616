// Shared by the front page and the map: the featured scene, film badges and the gold-leaded glass.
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
  // Each badge is set after its film's own title treatment: open-licence lettering (assets/fonts/LICENSES.md) with the metal,
  // glow and grit drawn as SVG gradients and filters. No copied artwork. FILMS (data.js) names the look; LOOKS draws it.
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const r1 = v => +(+v).toFixed(2);
  // family, weight, cap height per unit of font size (measured). A face new here goes into tools/fonts.mjs too.
  const FONT = {
    anton: ['Anton', 400, .86], roboto: ['Roboto Condensed', 700, .71],
    archivo: ['Archivo', 900, .69], bangers: ['Bangers', 400, .74], caveat: ['Caveat', 600, .72],
    cinzel: ['Cinzel', 700, .70], jost: ['Jost', 500, .70], jostl: ['Jost', 400, .70],
    krona: ['Krona One', 400, .76], league: ['League Gothic', 400, .74], michroma: ['Michroma', 400, .75],
    saira: ['Saira Condensed', 900, .69], sairab: ['Saira Condensed', 700, .69], teko: ['Teko', 600, .64],
    unb: ['Unbounded', 900, .75],
  };
  let fid = 0;
  // A small SVG canvas with its own gradient and filter ids.
  function art(w, h) {
    const id = 'fb' + (++fid), u = k => `url(#${id}${k})`;
    let defs = '', body = '';
    const stops = s => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
    return {
      w, h,
      lin(k, s, x2 = 0, y2 = 1) { defs += `<linearGradient id="${id}${k}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`; return u(k); },
      rad(k, s, cx = .5, cy = .5, r = .5) { defs += `<radialGradient id="${id}${k}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`; return u(k); },
      fx(k, inner) { defs += `<filter id="${id}${k}" x="-15%" y="-40%" width="130%" height="180%" color-interpolation-filters="sRGB">${inner}</filter>`; return u(k); },
      glow(k, c, sd, o = 1) { return this.fx(k, `<feGaussianBlur in="SourceAlpha" stdDeviation="${sd}" result="b"/><feFlood flood-color="${c}" flood-opacity="${o}"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge>`); },
      // Speckled wear: noise knocks small holes out of whatever it is applied to.
      grit(k, f = .9, cut = 5.8) { return this.fx(k, `<feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 ${cut}" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/>`); },
      plate(fill) { body += `<rect width="${w}" height="${h}" fill="${fill}"/>`; return this; },
      add(s) { body += s; return this; },
      t(str, o) { body += txt(str, o); return this; },
      out() { return `<svg class="film-art" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${defs && `<defs>${defs}</defs>`}${body}</svg>`; },
    };
  }
  // One line of lettering. cap = cap height in px; w = the width it is set to (sp: by spacing only); y = baseline.
  function txt(str, o) {
    const [fam, wt, cap] = FONT[o.f];
    const a = [`font-family="'${fam}',sans-serif"`, `font-weight="${wt}"`, `font-size="${r1(o.size || o.cap / cap)}"`, `fill="${o.fill || '#fff'}"`];
    if (o.w) a.push(`textLength="${r1(o.w)}"`, `lengthAdjust="${o.sp ? 'spacing' : 'spacingAndGlyphs'}"`);
    if (o.anchor) a.push(`text-anchor="${o.anchor}"`);
    if (o.stroke) a.push(`stroke="${o.stroke}"`, `stroke-width="${o.sw || 1}"`, 'stroke-linejoin="round"', 'paint-order="stroke"');
    if (o.filter) a.push(`filter="${o.filter}"`);
    if (o.op) a.push(`opacity="${o.op}"`);
    const tr = `translate(${r1(o.x || 0)},${r1(o.y)})` + (o.skew ? ` skewX(${o.skew})` : '') + (o.rot ? ` rotate(${o.rot})` : '');
    return `<text transform="${tr}" ${a.join(' ')}>${esc(str)}</text>`;
  }
  const poly = (pts, fill, extra = '') => `<path d="M${pts.map(p => p.map(r1).join(',')).join('L')}Z" fill="${fill}"${extra}/>`;
  const star = (cx, cy, r, fill) => poly([...Array(10)].map((_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .4 : r; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; }), fill);

  // Finishes, top to bottom.
  const MCHROME = [[0, '#ffffff'], [.42, '#c9d0d8'], [.5, '#626b75'], [.6, '#9aa4ae'], [1, '#f3f6f8']];
  const MGOLD = [[0, '#fff2c0'], [.4, '#f3c55a'], [.52, '#94600f'], [.64, '#d99c2c'], [1, '#ffe39a']];
  const AV = {
    silver: { plate: [[0, '#1d3049'], [1, '#09111c']], fill: MCHROME, stroke: '#070b12' },
    ultron: { plate: [[0, '#2c3037'], [1, '#0c0d10']], fill: [[0, '#e2564b'], [.45, '#9a1c1f'], [.56, '#560a0d'], [1, '#a8282b']], stroke: '#dfe3e8' },
    gold: { plate: [[0, '#2c1338'], [.6, '#1a0a1f'], [1, '#3b1806']], fill: MGOLD, stroke: '#2a1500' },
    endgame: { plate: [[0, '#2b1b6b'], [1, '#0b0825']], fill: [[0, '#dcd6ff'], [.45, '#7c6df2'], [.56, '#36269a'], [1, '#8d7dff']], stroke: '#f0a14a' },
    doom: { plate: [[0, '#0d2e1b'], [1, '#030c07']], fill: [[0, '#eafff0'], [.42, '#a2c6af'], [.5, '#38553f'], [.6, '#6f9a80'], [1, '#d3f4dd']], stroke: '#04110a' },
  };
  // The ringed A with its arrow, then VENGERS. Drawn freehand from type and circles. Returns the right edge.
  function avMark(b, x, y, ch, fill, stroke, aOnly) {
    const ax = x + ch * .78, cy = y - ch * .48, R = ch * .74, sw = ch * .12, ay = y - ch * .3;
    b.add(`<circle cx="${r1(ax + ch * .04)}" cy="${r1(cy)}" r="${r1(R)}" fill="none" stroke="${stroke}" stroke-width="${r1(sw + ch * .09)}"/>`)
      .add(`<circle cx="${r1(ax + ch * .04)}" cy="${r1(cy)}" r="${r1(R)}" fill="none" stroke="${fill}" stroke-width="${r1(sw)}"/>`)
      .add(poly([[ax - ch * .1, ay - ch * .05], [ax + ch * .62, ay - ch * .05], [ax + ch * .62, ay - ch * .2], [ax + ch * .98, ay], [ax + ch * .62, ay + ch * .2], [ax + ch * .62, ay + ch * .05], [ax - ch * .1, ay + ch * .05]], fill, ` stroke="${stroke}" stroke-width="${r1(ch * .05)}" stroke-linejoin="round"`))
      .t('A', { f: 'saira', cap: ch * 1.34, x: ax, y: y + ch * .2, anchor: 'middle', skew: -12, fill, stroke, sw: ch * .09 });
    if (aOnly) return ax + ch;
    b.t('VENGERS', { f: 'saira', cap: ch, x: ax + ch * .55, y, w: ch * 4.6, skew: -12, fill, stroke, sw: ch * .09 });
    return ax + ch * 5.15;
  }

  const LOOKS = {
    cap(f, sm) {
      const b = art(sm ? 116 : 156, sm ? 22 : 40);
      b.plate(b.lin('p', [[0, '#0c1322'], [.6, '#141a2a'], [1, '#3a190c']])).add(`<rect width="${b.w}" height="${b.h}" fill="${b.rad('r', [[0, '#ff7a2a', .28], [1, '#ff7a2a', 0]], .5, 1.05, .6)}"/>`);
      const fill = b.lin('m', [[0, '#ffffff'], [.46, '#cfd5dc'], [.54, '#4f5863'], [.66, '#9aa4ae'], [1, '#eef1f4']]);
      if (sm) return b.t('CAPTAIN AMERICA', { f: 'sairab', cap: 9.5, x: 58, y: 15.8, w: 106, sp: 1, anchor: 'middle', fill, stroke: '#04060b', sw: 1 }).out();
      return b.t('CAPTAIN AMERICA', { f: 'sairab', cap: 13, x: 78, y: 21, w: 142, sp: 1, anchor: 'middle', fill, stroke: '#04060b', sw: 1.2 })
        .t((f.sub || 'The First Avenger').toUpperCase(), { f: 'roboto', cap: 4.2, x: 78, y: 31, w: 116, sp: 1, anchor: 'middle', fill: '#cdd3db' }).out();
    },
    ironman(f, sm) {
      const b = art(sm ? 84 : 130, sm ? 22 : 40), s = sm ? .62 : 1;
      b.plate(b.lin('p', [[0, '#1d130b'], [1, '#070504']])).add(`<rect width="${b.w}" height="${b.h}" fill="${b.rad('r', [[0, '#7a3a0c', .5], [1, '#7a3a0c', 0]], .5, .9, .6)}"/>`);
      const gold = b.lin('g', [[0, '#fff1b8'], [.35, '#f0b941'], [.55, '#8a5410'], [.75, '#e8ac3a'], [1, '#ffe08a']]);
      const o = { f: 'teko', cap: 20 * s, x: b.w / 2, y: sm ? 17.8 : 31, w: sm ? 74 : 116, anchor: 'middle' };
      return b.t('IRON MAN 2', { ...o, fill: '#000', stroke: '#000', sw: sm ? 1.6 : 3.4 })
        .t('IRON MAN 2', { ...o, fill: sm ? b.lin('d', [[0, '#a8742a'], [.5, '#5a3a12'], [1, '#2a1a08']]) : b.lin('d', [[0, '#3a2610'], [1, '#120b05']]), stroke: gold, sw: sm ? 1.25 : 1.7 })
        .t('IRON MAN 2', { ...o, fill: 'none', stroke: '#fff4c8', sw: .35 * s, op: .7 }).out();
    },
    hulk(f, sm) {
      const b = art(sm ? 76 : 136, sm ? 22 : 40);
      b.plate('#060707').add(`<rect width="${b.w}" height="${b.h}" fill="${b.rad('r', [[0, '#8a8660', .6], [1, '#8a8660', 0]], .5, .6, .55)}"/>`);
      const fill = b.lin('m', [[0, '#2f332c'], [.32, '#cfd3c2'], [.48, '#f7f3da'], [.6, '#7c876a'], [1, '#232820']]);
      if (sm) return b.t('HULK', { f: 'archivo', cap: 13.5, x: 38, y: 17.8, w: 70, anchor: 'middle', fill, stroke: '#000', sw: .9 }).out();
      return b.t('HULK', { f: 'archivo', cap: 23, x: 68, y: 32.5, w: 124, anchor: 'middle', fill, stroke: '#000', sw: 1.2, filter: b.grit('g', .8) })
        .add(`<rect x="8" y="17" width="120" height="6.6" fill="#050605" opacity=".78"/>`)
        .t('THE INCREDIBLE', { f: 'roboto', cap: 4.4, x: 68, y: 22.5, w: 106, sp: 1, anchor: 'middle', fill: '#f4f4ee' }).out();
    },
    avengers(f, sm) {
      const fin = AV[f.finish] || AV.silver, sub = f.sub && f.sub.toUpperCase();
      const W = sub ? (sm ? { AGE: 102, INF: 104, END: 88, DOO: 100 }[sub.slice(0, 3)] : 124) : (sm ? 70 : 118);
      const b = art(W, sm ? 22 : 40);
      b.plate(b.lin('p', fin.plate));
      const fill = b.lin('m', fin.fill);
      if (!sub) { avMark(b, sm ? 3 : 6, sm ? 16.3 : 28.5, sm ? 10.5 : 17.5, fill, fin.stroke); return b.out(); }
      let x0, x1, y, cap;
      if (sm) { x0 = 25; x1 = W - 4; y = 15.6; cap = { gold: 6.6, doom: 6.2, endgame: 7.2 }[f.finish] || 8; avMark(b, 2, 16.6, 9.6, fill, fin.stroke, true); }
      else { const e = avMark(b, (W - 76) / 2, 19.5, 13.2, fill, fin.stroke); x0 = (W - 76) / 2 + 4; x1 = e; y = 35.5; cap = 6.6; }
      const mid = (x0 + x1) / 2, w = x1 - x0;
      if (f.finish === 'ultron') b.t(sub, { f: 'sairab', cap, x: mid, y, w, sp: 1, anchor: 'middle', skew: -12, fill: b.lin('s', MCHROME), stroke: '#05070a', sw: sm ? .8 : .7 });
      else if (f.finish === 'gold') {
        const g = b.lin('s', MGOLD);
        if (!sm) b.add(`<path d="M${r1(x0 - 3)},${r1(y - cap - 2.6)}H${r1(x1 + 3)}M${r1(x0 - 3)},${r1(y + 2.4)}H${r1(x1 + 3)}" stroke="#e8b44c" stroke-width=".7" fill="none"/>`);
        b.t(sub, { f: 'cinzel', cap, x: mid, y, w, sp: 1, anchor: 'middle', fill: g, stroke: '#2a1500', sw: .5 });
      } else if (f.finish === 'endgame') b.t(sub, { f: 'cinzel', cap, x: mid, y, w, sp: 1, anchor: 'middle', fill: '#ebe8ff', stroke: '#140c3a', sw: .5 });
      else {
        const gl = b.glow('gl', '#1fff6a', sm ? .8 : 1.2, .55);
        if (!sm) b.add(`<path d="M${r1(x0 - 2)},${r1(y + 2.6)}H${r1(x1 + 2)}" stroke="#4be27f" stroke-width=".9" filter="${gl}"/>`);
        b.t(sub, { f: 'michroma', cap: cap * .95, x: mid, y, w, sp: 1, anchor: 'middle', skew: -12, fill: '#5cf08c', stroke: '#2fc764', sw: sm ? .45 : .6, filter: gl });
      }
      return b.out();
    },
    strange(f, sm) {
      const b = art(sm ? 76 : 124, sm ? 22 : 40), cx = b.w / 2;
      b.plate(b.lin('p', [[0, '#16204c'], [1, '#070b20']]));
      const R = sm ? 13 : 22;
      b.add(`<g fill="none" stroke="#ff9a2a" opacity=".42"><circle cx="${cx}" cy="${b.h / 2}" r="${R}" stroke-width=".7"/><circle cx="${cx}" cy="${b.h / 2}" r="${R * .82}" stroke-width=".5" stroke-dasharray="1.2 1.6"/></g>`);
      const fill = b.lin('m', [[0, '#fff4c8'], [.45, '#ffc85a'], [.56, '#d47a18'], [1, '#ffb347']]), gl = b.glow('gl', '#ff8a1a', sm ? .9 : 1.5, .7);
      const o = { f: 'cinzel', x: cx, anchor: 'middle', sp: 1, fill, stroke: '#3a1a04', filter: gl };
      return b.t('DOCTOR', { ...o, cap: sm ? 4.6 : 7, y: sm ? 7.4 : 13.5, w: sm ? 40 : 62, sw: .5 })
        .t('STRANGE', { ...o, cap: sm ? 9.6 : 15, y: sm ? 19.4 : 33.5, w: sm ? 70 : 108, sw: sm ? .6 : .9 }).out();
    },
    madness(f, sm) {
      const b = art(sm ? 96 : 150, sm ? 22 : 40), cx = b.w / 2;
      b.plate(b.lin('p', [[0, '#560c15'], [1, '#14030a']]));
      b.add(`<path d="M${r1(b.w * .08)},0L${r1(b.w * .2)},${b.h}M${r1(b.w * .7)},0L${r1(b.w * .62)},${b.h}M${r1(b.w * .86)},0L${r1(b.w * .97)},${r1(b.h * .7)}" stroke="#ff8a8a" stroke-width=".5" opacity=".28"/>`);
      const silver = b.lin('s', [[0, '#ffffff'], [.6, '#dcdce2'], [1, '#9c9ca8']]);
      const chrome = b.lin('m', [[0, '#ffffff'], [.5, '#e8e8ec'], [.62, '#a2a2ac'], [1, '#f2f2f5']]);
      b.t('Doctor Strange', { f: 'cinzel', cap: sm ? 4.9 : 7.2, x: cx, y: sm ? 7.3 : 12.3, w: sm ? 63 : 92, anchor: 'middle', fill: silver, stroke: '#2a0508', sw: .5 });
      if (!sm) b.t('IN THE', { f: 'roboto', cap: 2.6, x: cx, y: 17.6, w: 15, sp: 1, anchor: 'middle', fill: '#eadede' });
      return b.t('MULTIVERSE OF MADNESS', { f: 'league', cap: sm ? 10.5 : 15, x: cx, y: sm ? 19.7 : 36.2, w: sm ? 90 : 138, anchor: 'middle', fill: chrome, stroke: '#1a0306', sw: sm ? .6 : .9, filter: b.glow('gl', '#ff2a3a', sm ? .9 : 1.4, .5) }).out();
    },
    spidey(f, sm) {
      const b = art(sm ? 86 : 150, sm ? 22 : 40), cx = b.w / 2, fin = f.finish;
      const plates = { homecoming: [[0, '#1a4682'], [1, '#081a38']], farfrom: [[0, '#4a92c4'], [.5, '#1b5884'], [1, '#0b2c48']], noway: [[0, '#2b3048'], [1, '#0b0e1b']] };
      b.plate(b.lin('p', plates[fin] || plates.noway));
      if (fin === 'noway') b.add(`<rect width="${b.w}" height="${b.h}" fill="${b.rad('r', [[0, '#ff8a2a', .35], [.6, '#ff8a2a', .08], [1, '#ff8a2a', 0]])}"/>`);
      const o = { f: 'krona', cap: sm ? 7 : 11, x: cx, y: sm ? 9.6 : 18.5, w: sm ? 80 : 130, anchor: 'middle' };
      if (fin === 'homecoming') b.t('SPIDER-MAN', { ...o, fill: b.lin('m', [[0, '#ffe07a'], [.45, '#ffa63a'], [1, '#e2381e']]), stroke: '#3a0a04', sw: sm ? .8 : 1.1 });
      else if (fin === 'farfrom') b.t('SPIDER-MAN', { ...o, fill: '#3a0a04', stroke: '#2a0503', sw: sm ? 2 : 2.8 }).t('SPIDER-MAN', { ...o, fill: b.lin('m', [[0, '#ff5a3a'], [.55, '#d8151f'], [1, '#8f0b14']]), stroke: '#ffb347', sw: sm ? .7 : 1.1 });
      else { const d = sm ? .9 : 1.5; b.t('SPIDER-MAN', { ...o, x: cx + d, y: o.y + d, fill: '#2c5ad8', stroke: '#13236a', sw: .6 }).t('SPIDER-MAN', { ...o, fill: b.lin('m', [[0, '#ff4a3d'], [1, '#b5121b']]), stroke: '#13236a', sw: sm ? .5 : .8 }); }
      const sub = f.sub || '';
      return b.t(sub, { f: 'caveat', size: sm ? 11 : 16, x: sm ? b.w - 4 : cx + 10, y: sm ? 20.2 : 34.5, w: (sm ? 4.4 : 6.6) * sub.length, anchor: sm ? 'end' : 'middle', rot: -3, fill: '#fff', stroke: 'rgba(0,0,0,.35)', sw: .6 }).out();
    },
    bnd(f, sm) {
      const b = art(sm ? 88 : 140, sm ? 22 : 40), cx = b.w / 2;
      b.plate(b.lin('p', [[0, '#15336f'], [1, '#060f22']]));
      const o = { f: 'bangers', cap: sm ? 10.5 : 17.5, x: cx, y: sm ? 12 : 22, w: sm ? 64 : 106, anchor: 'middle', skew: -8, rot: -2.5 };
      for (let i = 3; i > 0; i--) { const d = (sm ? .45 : .7) * i; b.t('SPIDER-MAN', { ...o, x: o.x + d, y: o.y + d, fill: '#1d3c9a', stroke: '#0c1a52', sw: sm ? .6 : .8 }); }
      b.t('SPIDER-MAN', { ...o, fill: b.lin('m', [[0, '#ff5442'], [1, '#c4121c']]), stroke: '#13246a', sw: sm ? .7 : 1.1 });
      return b.t('BRAND NEW DAY', { f: 'krona', cap: sm ? 4.6 : 6.2, x: cx, y: sm ? 20.2 : 35.5, w: sm ? 70 : 104, sp: 1, anchor: 'middle', fill: b.lin('g', [[0, '#ffe56a'], [1, '#e2a015']]), stroke: '#2a1800', sw: .5 }).out();
    },
    thor(f, sm) {
      const b = art(sm ? 120 : 132, sm ? 22 : 40);
      b.plate(b.lin('p', [[0, '#3c0e60'], [.55, '#1d0733'], [1, '#0a0318']]));
      b.add(`<path d="M0,${b.h - 3}H${b.w}" stroke="#ff3fb4" stroke-width=".8" opacity=".7"/><path d="M0,${b.h - 1.6}H${b.w}" stroke="#3fe0ff" stroke-width=".6" opacity=".6"/>`);
      const gold = b.lin('g', [[0, '#fff7a0'], [.5, '#ffc21a'], [1, '#ff6a1a']]);
      const chrome = b.lin('c', [[0, '#5fd0ff'], [.44, '#e9fbff'], [.5, '#ffffff'], [.54, '#7a2a4a'], [.72, '#e8506a'], [1, '#ffd0d8']]);
      if (sm) return b.t('THOR', { f: 'unb', cap: 7.6, x: 4, y: 15, w: 37, fill: gold, stroke: '#6a1606', sw: 1 })
        .t('RAGNAROK', { f: 'unb', cap: 7.6, x: 45, y: 15, w: 71, fill: chrome, stroke: '#14103a', sw: 1.1 }).out();
      return b.t('THOR', { f: 'unb', cap: 10, x: 66, y: 15, w: 46, anchor: 'middle', fill: gold, stroke: '#6a1606', sw: 1.4 })
        .t('RAGNAROK', { f: 'unb', cap: 12, x: 66, y: 33.5, w: 116, anchor: 'middle', fill: chrome, stroke: '#14103a', sw: 1.6 }).out();
    },
    darkworld(f, sm) {
      const b = art(sm ? 92 : 132, sm ? 22 : 40), cx = b.w / 2;
      b.plate(b.lin('p', [[0, '#2b3842'], [.55, '#131a20'], [1, '#06080a']])).add(`<rect width="${b.w}" height="${b.h}" fill="${b.rad('r', [[0, '#b3202a', .34], [1, '#b3202a', 0]], .5, 1.1, .6)}"/>`);
      const steel = b.lin('m', [[0, '#ffffff'], [.42, '#c3ccd2'], [.52, '#59646c'], [.66, '#98a4ac'], [1, '#e9eef1']]);
      if (sm) return b.t('THOR', { f: 'unb', cap: 7.4, x: 4, y: 14.8, w: 36, fill: steel, stroke: '#05070a', sw: 1 })
        .t('THE DARK', { f: 'cinzel', cap: 4.9, x: 66, y: 9.8, w: 42, sp: 1, anchor: 'middle', fill: '#dbe2e6' }).t('WORLD', { f: 'cinzel', cap: 4.9, x: 66, y: 17.4, w: 42, sp: 1, anchor: 'middle', fill: '#dbe2e6' }).out();
      return b.t('THOR', { f: 'unb', cap: 15, x: cx, y: 23, w: 92, anchor: 'middle', fill: steel, stroke: '#05070a', sw: 1.4 })
        .t('THE DARK WORLD', { f: 'cinzel', cap: 5, x: cx, y: 33.5, w: 104, sp: 1, anchor: 'middle', fill: '#dbe2e6' }).out();
    },
    // Our own plain lettering, after no film's title: two even lines, a rule between them.
    lines(f, sm) {
      const b = art(sm ? 98 : 140, sm ? 22 : 40), cx = b.w / 2, o = { f: 'jost', x: cx, anchor: 'middle', fill: '#f2efe8', sp: 1 };
      b.plate(f.c).add(`<path d="M${sm ? 6 : 12},${sm ? 11.2 : 21}H${b.w - (sm ? 6 : 12)}" stroke="${f.k}" stroke-width="${sm ? .5 : .7}" opacity=".6"/>`);
      return b.t('CAPTAIN AMERICA', { ...o, cap: sm ? 4.6 : 7, y: sm ? 8.8 : 16, w: sm ? 82 : 112 }).t(f.sub.toUpperCase(), { ...o, cap: sm ? 4.6 : 7, y: sm ? 18 : 33, w: sm ? 82 : 112, fill: f.k }).out();
    },
    eternals(f, sm) {
      const b = art(sm ? 82 : 132, sm ? 22 : 40), cx = b.w / 2, s = sm ? .56 : 1;
      b.plate(b.lin('p', [[0, '#1c2733'], [1, '#07090d']]));
      b.add(`<g fill="none" stroke="#d9b56a" stroke-width="${r1(.7 * s)}" opacity=".5">${[14, 20, 26].map(r => `<circle cx="${cx}" cy="${b.h / 2}" r="${r1(r * s)}"/>`).join('')}<path d="M0,${b.h / 2}H${b.w}"/></g>`);
      const gold = b.lin('g', [[0, '#fff3cf'], [.5, '#e6c07a'], [1, '#a87832']]);
      return b.t('ETERNALS', { f: 'jost', cap: sm ? 8 : 13, x: cx, y: sm ? 15 : 26.5, w: sm ? 70 : 112, sp: 1, anchor: 'middle', fill: gold, stroke: '#07090d', sw: sm ? 1.6 : 2.4 }).out();
    },
    falcon(f, sm) {
      const b = art(sm ? 56 : 92, sm ? 22 : 40);
      b.plate(b.lin('p', [[0, '#121214'], [1, '#050506']]));
      const white = '#f1f1f1', blue = b.lin('b', [[0, '#5a7ab8'], [.5, '#1f3d7a'], [1, '#13285a']]);
      if (sm) {
        b.t('THE FALCON', { f: 'anton', cap: 7, x: 3, y: 9.6, w: 37, fill: white });
        b.add(`<rect x="42" y="2.6" width="11" height="7" fill="${blue}"/>`).add(star(47.5, 6.3, 3, '#eef0f4'));
        return b.t('WINTER SOLDIER', { f: 'anton', cap: 7, x: 3, y: 19.6, w: 50, fill: white }).out();
      }
      const g = b.grit('g', 1.2), steel = b.lin('st', [[0, '#a52a2d'], [.22, '#8a1e22'], [.22, '#ececee'], [.42, '#bcbcc2'], [.42, '#b02a2e'], [.62, '#861d21'], [.62, '#e4e4e6'], [.8, '#b8b8be'], [.8, '#2a4c8e'], [1, '#1a3570']], 1, 0);
      b.t('THE FALCON', { f: 'anton', cap: 11, x: 6, y: 15, w: 58, fill: white, filter: g });
      b.add(`<rect x="67" y="4" width="19" height="11" fill="${blue}"/>`).add(star(76.5, 9.8, 4.8, '#eef0f4'));
      b.add(`<rect x="26" y="17.4" width="60" height="5.4" fill="${steel}"/>`);
      b.t('AND THE', { f: 'anton', cap: 4.2, x: 6, y: 22.4, w: 15, fill: '#c8262c' });
      return b.t('WINTER SOLDIER', { f: 'anton', cap: 11.5, x: 6, y: 36.6, w: 80, fill: white, filter: g }).out();
    },
    hawkeye(f, sm) {
      const b = art(sm ? 74 : 126, sm ? 22 : 40), s = sm ? .58 : 1, x = sm ? 5 : 9, y = sm ? 16.4 : 29.5, size = 30 * s;
      b.plate(b.lin('p', [[0, '#14111f'], [1, '#07060c']]));
      const ax = x + size * .86, ay = y - size * .23;
      b.add(`<g fill="none" stroke="#5b4790" stroke-width="${r1(.8 * s)}">${[7, 12, 17].map(r => `<circle cx="${r1(ax)}" cy="${r1(ay)}" r="${r1(r * s)}"/>`).join('')}</g><circle cx="${r1(ax)}" cy="${r1(ay)}" r="${r1(2.2 * s)}" fill="#9a86e6"/>`);
      const hx = x + size * .1, top = y - size * .76;
      b.add(poly([[hx, top - 5.2 * s], [hx + 3.6 * s, top + .6 * s], [hx - 3.6 * s, top + .6 * s]], '#f3df3a'));
      return b.t('hawkeye', { f: 'jost', size, x, y, w: 110 * s, fill: '#f3df3a' }).out();
    },
    daredevil(f, sm) {
      const b = art(sm ? 86 : 116, sm ? 22 : 40);
      b.plate('#070607');
      const fill = b.lin('m', [[0, '#ff4a3a'], [.5, '#d1121c'], [1, '#5a0408']]);
      const base = sm ? 17.2 : 29.4, x0 = sm ? 3 : 6, x1 = sm ? 61 : 110;
      b.t('DAREDEVIL', { f: 'league', cap: sm ? 14 : 25, x: x0, y: base, w: x1 - x0, fill, filter: sm ? '' : b.grit('g', 1) });
      // A skyline of invented towers along the foot of the letters.
      const r = rng(1964); let d = `M${x0 - 1},${r1(base + 1.6)}`, x = x0 - 1;
      while (x < x1 + 1) { const tw = (1.2 + r() * 3) * (sm ? .6 : 1), th = (r() < .16 ? 6 + r() * 6 : 1.5 + r() * 3.5) * (sm ? .55 : 1); d += `V${r1(base - th)}H${r1(Math.min(x1 + 1, x + tw))}`; x += tw; }
      b.add(`<path d="${d}V${r1(base + 1.6)}Z" fill="#070607"/>`);
      if (sm) return b.t('BORN', { f: 'jostl', cap: 4, x: 64.5, y: 10.4, w: 18, sp: 1, fill: '#eee' }).t('AGAIN', { f: 'jostl', cap: 4, x: 64.5, y: 17.2, w: 18, sp: 1, fill: '#eee' }).out();
      return b.t('BORN AGAIN', { f: 'jostl', cap: 4.6, x: 58, y: 37.4, w: 72, sp: 1, anchor: 'middle', fill: '#eee' }).out();
    },
    thunderbolts(f, sm) {
      const b = art(sm ? 88 : 146, sm ? 22 : 40);
      b.plate(b.lin('p', [[0, '#171715'], [1, '#050505']]));
      const fill = b.lin('m', [[0, '#fff24a'], [1, '#e9cd10']]), g = sm ? '' : b.grit('g', 1);
      return b.t('THUNDERBOLTS', { f: 'anton', cap: sm ? 12.5 : 21, x: sm ? 3 : 5, y: sm ? 17.3 : 31, w: sm ? 74 : 126, fill, filter: g })
        .t('*', { f: 'anton', size: sm ? 11 : 18, x: sm ? 78.5 : 132, y: sm ? 12.6 : 22.5, fill: '#fff6a8' }).out();
    },
  };
  // A film with no look yet gets a plain plate in the headline face.
  function plain(f, sm) {
    const t = String(f.t || '').toUpperCase(), cap = sm ? 9 : 13, w = Math.max(30, t.length * cap * .52);
    const b = art(Math.round(w + (sm ? 8 : 14)), sm ? 22 : 40);
    return b.plate(f.c || '#1c2b22').t(t, { f: 'anton', cap, x: b.w / 2, y: sm ? 15.5 : 26.5, w, anchor: 'middle', fill: f.ink || f.k || '#e6f3ea' }).out();
  }
  const drawFilm = (f, sm) => (LOOKS[f.look] || plain)(f, sm);

  function badge(e, cls = '') {
    const f = F[e.film] || { t: e.film, c: '#1c2b22', k: '#e6f3ea' }, sm = /\bsm\b/.test(cls);
    return `<span class="film ${cls}" style="--c:${f.c};--k:${f.k}" role="img" aria-label="${esc(e.film)}, ${esc(e.rel)}">` +
      `${drawFilm(f, sm)}<i class="film-y">${esc(e.rel)}</i></span>`;
  }

  // ---------- places: a row of buttons that keeps only one place's events in a list. It is left out while there is one place.
  const whereOf = e => e.where || 'nyc';
  function places(el, onPick) {
    const E = window.EVENTS || [], P = window.PLACES || {}, used = Object.keys(P).filter(k => E.some(e => whereOf(e) === k));
    if (!el || used.length < 2) { el && el.remove(); return { get: () => '', set() {} }; }
    let cur = '';
    el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Show events in');
    el.innerHTML = [['', 'Everywhere', E.length], ...used.map(k => [k, P[k].name, E.filter(e => whereOf(e) === k).length])]
      .map(([k, n, c]) => `<button type="button" data-place="${k}" aria-pressed="${!k}">${esc(n)}<i>${c}</i></button>`).join('');
    const set = (k, quiet) => { if (k === cur) return; cur = k; el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.place === k)); if (!quiet) onPick(k); };
    el.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) set(b.dataset.place); });
    return { get: () => cur, set };
  }

  // ---------- stained glass
  // Pearl and ivory panes in gold tracery (tall lancets, arches inside arches, rounded slot panes, roots of curved
  // bars), backlit so the bright panes bloom; deeper gold only in the narrow jewelled lights and the emblem.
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
  // Seeds: the small bubbles caught in hand-made glass.
  function seeds(r, x0, y0, x1, y1, count) {
    let lit = '', dark = '';
    for (let i = 0; i < count; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), s = .5 + r() * 1.3; lit += circ(x, y, s); dark += circ(x + s * .5, y + s * .5, s * .6); }
    return `<path d="${dark}" fill="#a87600" opacity=".16"/><path d="${lit}" fill="#fff" opacity=".5"/>`;
  }

  // A wall of lancets: bays between heavy mullions, each a transom of small panes,
  // a pointed arch with a second arch inside it over two lights, tall slot panes, and roots of curved bars at the foot.
  // Every other mullion carries a narrow jewelled light in gold.
  function wall(W, H, Ls, seed) {
    const sm = W < 700, sh = sheet(seed), r = sh.r, L = lighting(Ls);
    const nb = Math.max(2, Math.round(W / (sm ? 120 : 186))), bw = W / nb, cyc = bw * (sm ? 2.6 : 2.25);
    const mw = sm ? 7 : 11, tw = sm ? 4 : 6, sw = sm ? 3 : 4.5, cw = sm ? 1.5 : 2;
    const tn = (x, y, up = 0) => ramp(r() < .22 ? COOL : WARM, L(x, y) * (.62 + r() * .62) + up);
    let tr = '', fine = '', slots = sheet(seed + 5), tint = '';
    for (let yB = H; yB > -cyc; yB -= cyc) {
      const yT = yB - cyc, yTr = yT + cyc * .1, ys = yT + cyc * .38, ys2 = ys + cyc * .085, yR = yB - cyc * .17;
      for (let b = 0; b < nb; b++) {
        const x0 = b * bw + mw / 2, x1 = (b + 1) * bw - mw / 2, cx = (x0 + x1) / 2, iw = x1 - x0;
        // Transom: two rows of small panes.
        for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
          const a = x0 + iw * i / 4, c = x0 + iw * (i + 1) / 4, y0 = yT + (yTr - yT) * j / 2, y1 = yT + (yTr - yT) * (j + 1) / 2;
          sh.add(box(a, y0, c, y1), tn((a + c) / 2, (y0 + y1) / 2));
        }
        // Below: two lights split at the centre, in rows of uneven height; some rows split again.
        for (let y = yTr; y < yB - 1;) {
          const zone = y < ys2 ? 0 : y < yR - 2 ? 1 : 2;
          const h = Math.min(yB - y, cyc * (zone === 0 ? .045 + r() * .03 : zone === 1 ? .09 + r() * .07 : .07 + r() * .03)), split = zone === 0 ? 4 : zone === 1 ? (r() < .35 ? 4 : 2) : 3;
          for (let i = 0; i < split; i++) { const a = x0 + iw * i / split, c = x0 + iw * (i + 1) / split; sh.add(box(a, y, c, y + h), tn((a + c) / 2, y + h / 2)); }
          y += h;
        }
        // The big arch, a second arch nested inside it, and the two lights' own heads.
        const big = arch(x0, x1, ys, iw * .78, .82), inner = arch(x0 + iw * .1, x1 - iw * .1, ys + cyc * .03, iw * .62, .82);
        const la = arch(x0, cx, ys2, iw * .42, .78), ra = arch(cx, x1, ys2, iw * .42, .78);
        tint += `${big.d}Z`;
        tr += big.d + inner.d + la.d + ra.d;
        // Ties between the two arches, like the joints of voussoirs.
        for (const t of [.22, .45, .7]) for (const s of [-1, 1]) {
          const ang = big.a0 + t * (-Math.acos((big.cx - big.C[0]) / big.R) - big.a0), ang2 = inner.a0 + t * (-Math.acos((inner.cx - inner.C[0]) / inner.R) - inner.a0);
          const p1 = [big.C[0] + big.R * Math.cos(ang), big.C[1] + big.R * Math.sin(ang)], p2 = [inner.C[0] + inner.R * Math.cos(ang2), inner.C[1] + inner.R * Math.sin(ang2)];
          const m = x => s < 0 ? x : 2 * cx - x;
          fine += `M${n(m(p1[0]))},${n(p1[1])}L${n(m(p2[0]))},${n(p2[1])}`;
        }
        // A gable over the arch, and the transom bar.
        tr += `M${n(x0)},${n(yTr + cyc * .14)}L${n(cx)},${n(yTr + cyc * .015)}L${n(x1)},${n(yTr + cyc * .14)}`;
        // Centre mullion down to the roots.
        tr += `M${n(cx)},${n(ys2)}L${n(cx)},${n(yR)}`;
        // Tall slot panes with rounded ends in each light.
        for (const [a, c] of [[x0, cx], [cx, x1]]) {
          const w = (c - a) * .46, sx = (a + c) / 2 - w / 2, y0 = ys2 + cyc * .05, y1 = yR - cyc * .045;
          slots.add(`M${n(sx)},${n(y0 + w / 2)}A${n(w / 2)},${n(w / 2)} 0 0 1 ${n(sx + w)},${n(y0 + w / 2)}V${n(y1 - w / 2)}A${n(w / 2)},${n(w / 2)} 0 0 1 ${n(sx)},${n(y1 - w / 2)}Z`, tn((a + c) / 2, (y0 + y1) / 2, .12));
          if (r() < .6) fine += `M${n(sx)},${n((y0 + y1) / 2)}H${n(sx + w)}`;
        }
        // Roots: curved bars branching from the mullions to the sill.
        const hr = yB - yR;
        tr += `M${n(cx)},${n(yR)}C${n(cx)},${n(yR + hr * .4)} ${n(x0 + iw * .2)},${n(yR + hr * .45)} ${n(x0 + iw * .1)},${n(yB)}`;
        tr += `M${n(cx)},${n(yR)}C${n(cx)},${n(yR + hr * .4)} ${n(x1 - iw * .2)},${n(yR + hr * .45)} ${n(x1 - iw * .1)},${n(yB)}`;
        tr += `M${n(x0)},${n(yR + hr * .1)}C${n(x0 + iw * .32)},${n(yR + hr * .25)} ${n(cx - iw * .06)},${n(yR + hr * .55)} ${n(cx)},${n(yB)}`;
        tr += `M${n(x1)},${n(yR + hr * .1)}C${n(x1 - iw * .32)},${n(yR + hr * .25)} ${n(cx + iw * .06)},${n(yR + hr * .55)} ${n(cx)},${n(yB)}`;
        tr += `M${n(x0)},${n(yR - hr * .35)}Q${n(x0 + iw * .2)},${n(yR - hr * .1)} ${n(x0 + iw * .12)},${n(yR + hr * .35)}M${n(x1)},${n(yR - hr * .35)}Q${n(x1 - iw * .2)},${n(yR - hr * .1)} ${n(x1 - iw * .12)},${n(yR + hr * .35)}`;
      }
      tr += `M0,${n(yTr)}H${n(W)}`;
    }
    // Mullions, the sills between cycles, and the jewelled lights.
    let heavy = '', jw = sheet(seed + 9), jl = '';
    for (let b = 1; b < nb; b++) heavy += `M${n(b * bw)},0V${n(H)}`;
    for (let yB = H; yB > -cyc; yB -= cyc) heavy += `M0,${n(yB)}H${n(W)}M0,${n(yB - cyc)}H${n(W)}`;
    const jwid = sm ? 12 : 18;
    for (let b = 1; b < nb; b += 2) {
      const x = b * bw, a = x - jwid / 2, c = x + jwid / 2;
      jl += box(a - mw * .6, -2, c + mw * .6, H + 2);
      for (let y = 0, k = 0; y < H; y += jwid * 1.5, k++) {
        const yc = y + jwid * .75, glow = L(x, yc);
        jw.add(box(a, y, c, y + jwid * 1.5), ramp(WARM, glow * .7));
        jw.add(k % 2 ? pgon([[x, yc - jwid * .62], [c - 1.5, yc], [x, yc + jwid * .62], [a + 1.5, yc]]) : circ(x, yc, jwid * .36), ramp(AMBER, .25 + glow * .85 + r() * .1));
      }
    }
    const glass = `<g id="%ID%w">${sh.out(cw)}<path d="${tint}" fill="#fff" opacity=".12"/>${slots.out(sw)}</g>`;
    const tracery = bar(fine, sw * .8) + bar(tr, tw) + bar(heavy, mw);
    const jewels = `<path d="${jl}" fill="${LEAD}"/><g id="%ID%j">${jw.out(cw * 1.2)}</g>`;
    return { glass, tex: seeds(r, 0, 0, W, H, W * H / 2600 | 0), tracery, jewels };
  }

  // ---------- the script
  // An invented alphabet, one sign per letter: a broken circle (five ways to break it) crossed by a seam (six ways to
  // mend it). It is a plain cipher, so every band on the site spells something: titles, places, boroughs.
  const ARCS = ['M8,3.8A4.3,4.3 0 1 0 8,10.2', 'M2,3.8A4.3,4.3 0 1 1 2,10.2', 'M.9,5.6A4.1,4.1 0 0 0 9.1,5.6', 'M.9,8.6A4.1,4.1 0 0 1 9.1,8.6', 'M3.9,2.9A4.2,4.2 0 0 0 3.9,11.1M6.5,4A3.4,3.4 0 0 1 6.5,10'];
  const dot = (x, y) => `M${x},${y}h.01`;
  const SEAMS = ['M5,0V14', 'M5,0V6.4' + dot(5, 12.6), 'M1.8,13.6L5,9V.6', 'M1,13.6H9' + dot(5, 7), 'M2,.6H8' + dot(5, 7), 'M5,7.4V14' + dot(3, .9) + dot(7, .9)];
  const sign = ch => { const i = ch.toUpperCase().charCodeAt(0) - 65; return i >= 0 && i < 26 ? ARCS[i % 5] + SEAMS[i % 6] : null; };
  const SPACE = 'M5,4.6L7.4,7L5,9.4L2.6,7Z';
  const letters = s => [...String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')].map(c => sign(c) || (/\s/.test(c) ? SPACE : null)).filter(Boolean);
  const pen = (w = 1.15, c = 'currentColor') => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  // One line of script, `size` px tall.
  function script(text, size = 14, cls = '') {
    const L = letters(text), w = L.length * 13 - 3;
    return `<svg class="script ${cls}" aria-hidden="true" focusable="false" viewBox="-1 -1 ${w + 2} 16" width="${r1((w + 2) * size / 16)}" height="${size}"><g ${pen()}>${L.map((d, i) => `<path transform="translate(${i * 13},0)" d="${d}"/>`).join('')}</g></svg>`;
  }
  // Script round a circle, spaced to close on itself.
  function scriptRing(text, R, size, colour) {
    const L = letters(text), N = L.length, k = size / 14;
    return `<g ${pen(1.3, colour)}>${L.map((d, i) => `<path transform="rotate(${n(i / N * 360)}) translate(0,${n(-R)}) scale(${k.toFixed(3)}) translate(-5,-7)" d="${d}"/>`).join('')}</g>`;
  }
  // Ornaments the stylesheet uses, handed over as CSS variables: veined marble, the gilt frame, a column of script.
  function ornaments() {
    const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`, set = (k, v) => document.documentElement.style.setProperty(k, v), ns = 'xmlns="http://www.w3.org/2000/svg"';
    // Veins: long jagged walks across the tile, each ending at the height it began so the tile repeats, with short branches.
    const r = rng(616), S = 900; let fine = '', broad = '';
    for (let k = 0; k < 7; k++) {
      const y0 = (k + .2 + r() * .6) * S / 7, steps = 26, P = []; let dy = 0;
      for (let i = 0; i <= steps; i++) { dy += (r() - .5) * 46; P.push([i * S / steps, y0 + (dy + (i / steps) * 150) * Math.sin(i / steps * Math.PI)]); }
      const d = 'M' + P.map(p => `${n(p[0])},${n(p[1])}`).join('L'); if (k % 3 === 0) broad += d; fine += d;
      for (let b = 0; b < 3; b++) { let [x, y] = P[4 + (r() * 17 | 0)]; fine += `M${n(x)},${n(y)}`; const s = r() < .5 ? -1 : 1; for (let i = 0; i < 5; i++) { x += 9 + r() * 20; y += s * (6 + r() * 22); fine += `L${n(x)},${n(y)}`; } }
    }
    set('--marble', uri(`<svg ${ns} width="${S}" height="${S}"><filter id="b"><feGaussianBlur stdDeviation="7"/></filter><path d="${broad}" fill="none" stroke="#a9a39a" stroke-opacity=".2" stroke-width="20" filter="url(#b)"/><path d="${fine}" fill="none" stroke="#9b9184" stroke-opacity=".26" stroke-width="1" stroke-linejoin="round"/></svg>`));
    // The frame: a gilt moulding for border-image, 60-unit corners and a 60-unit run that repeats along each side.
    // Corners carry the broken disc on a stepped boss with scrolls running out of it; the run is beads and script.
    const gold = `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2bd"/><stop offset=".35" stop-color="#efc036"/><stop offset=".6" stop-color="#cc9410"/><stop offset="1" stop-color="#fbdf83"/></linearGradient>`;
    const side = `<rect x="60" y="8" width="60" height="38" fill="#e3ad1c"/><path d="M60,10H120" stroke="#fff2bd" stroke-width="4"/><path d="M60,44.5H120" stroke="#a87600" stroke-width="3"/><rect x="60" y="17" width="60" height="21" fill="#fdf8ea"/><path d="M60,17H120M60,38H120" stroke="#b58300" stroke-width="1.4"/>` +
      `<g transform="translate(69,20.5)" ${pen(1.5, '#b07f00')}><path d="${sign('N')}"/><path transform="translate(16,0)" d="${SPACE}"/><path transform="translate(32,0)" d="${sign('Y')}"/></g><path d="${[66, 78, 90, 102, 114].map(x => circ(x, 50, 2.6)).join('')}" fill="#efc036" stroke="#a87600" stroke-width=".8"/>`;
    const corner = `<path d="M2,2H44V8H60V46H46V60H8V44H2Z" fill="url(#g)" stroke="#a87600" stroke-width="1.6"/><path d="M46,46C58,46 60,56 53,57C48,57.6 48,51 52,51.6M46,46C46,58 56,60 57,53" ${pen(2, '#cc9410')}/>` +
      `<circle cx="27" cy="27" r="18" fill="#fdf8ea" stroke="#a87600" stroke-width="1.6"/><path d="M27,12L30,22L40,14L32,24L42,27L32,30L40,40L30,32L27,42L24,32L14,40L22,30L12,27L22,24L14,14L24,22Z" fill="#efc036" stroke="#b58300" stroke-width=".8"/>` +
      `<circle cx="27" cy="27" r="6.5" fill="#fffdf7" stroke="#a87600" stroke-width="1.4"/><path d="M22,23L27,28L25,33M27,28L33,25" ${pen(1.4, '#a87600')}/><path d="M50,14V40M14,50H40" ${pen(1.6, '#a87600')}/>`;
    const turn = s => [0, 90, 180, 270].map(a => `<g transform="rotate(${a} 90 90)">${s}</g>`).join('');
    set('--frame', uri(`<svg ${ns} width="180" height="180" viewBox="0 0 180 180"><defs>${gold}</defs>${turn(side)}${turn(corner)}</svg>`));
    const L = letters('Brooklyn Queens Manhattan Bronx Harlem ');
    set('--script-v', uri(`<svg ${ns} width="22" height="${L.length * 19}"><g ${pen(1.1, '#b07f00')}>${L.map((d, i) => `<path transform="translate(6,${i * 19 + 3})" d="${d}"/>`).join('')}</g></svg>`));
  }

  // ---------- the Earth in glass
  // The whole medallion in a 200 x 200 box about its centre: the Earth (radius EARTH_R), a corona of short rays, and the
  // marble ring cut with script, whose inside edge is RING_R.
  // The Earth is a picture of the map's globe as the swoop first shows it (tools/world/medal.mjs), out to the edge of its gilt
  // rim, EARTH_RIM times its radius: the front page can put the globe itself in its place unseen.
  const EARTH_R = 71, RING_R = 84, EARTH_RIM = 1.03, EARTH = new URL('data/earth-medal.webp' + (window.V616?.d ? '?v=' + V616.d : ''), location.href).href;
  function earthRose() {
    const W = EARTH_R * EARTH_RIM, P = (q, a) => [q * Math.sin(a), -q * Math.cos(a)], TAU = 2 * Math.PI, field = sheet(19), rays = sheet(23), rings = sheet(43);
    disc(field, 0, 0, 87, [[.99, 48, .5]], (i, k) => ramp(WARM, .62 + (k % 3) * .16));
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * TAU, big = i % 4 === 0, len = big ? 83.5 : i % 2 ? 77 : 80, w = big ? .058 : .04, tip = P(len, a), foot = P(EARTH_R - 1, a);
      rays.add(pgon([foot, P(EARTH_R - 1, a - w), tip]), ramp(AMBER, .82)); rays.add(pgon([foot, tip, P(EARTH_R - 1, a + w)]), ramp(AMBER, .38));
    }
    disc(rings, 0, 0, 100, [[.8, 1], [.83, 48]], (i, k) => i === 0 ? 'none' : ramp(AMBER, .45 + (k % 2) * .4));
    return `<g class="rose-field"><circle r="86" fill="${LEAD}"/>${field.out(.7)}${rays.out(.6)}</g>` +
      `<g class="rose-earth"><circle r="${EARTH_R}" fill="#f9f1dc"/><image href="${EARTH}" x="${-W}" y="${-W}" width="${2 * W}" height="${2 * W}"/></g>` +
      `<g class="rose-ring"><path d="${circ(0, 0, 91.8)}" fill="none" stroke="${ramp(WARM, .9)}" stroke-width="15.5"/>${rings.out(1.2)}<path d="${circ(0, 0, RING_R)}${circ(0, 0, 99)}" fill="none" stroke="${LEAD}" stroke-width="3"/><path d="${circ(0, 0, RING_R)}${circ(0, 0, 99)}" fill="none" stroke="#fff3cf" stroke-opacity=".7" stroke-width=".7"/>${scriptRing('Earth six one six and every story that happened here ', 91.8, 8, '#a87600')}</g>`;
  }
  const medallion = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-101 -101 202 202" width="100%" height="100%" focusable="false">${earthRose()}</svg>`;

  // A whole window: a wall of lancets, with a light { x, y, r } in fractions and, behind a round window set in it, another { x, y, r } in px (rose).
  function windowGlass(W, H, o = {}) {
    const m = Math.max(W, H), lt = o.light || [.6, .3, .75];
    const Ls = [{ x: lt[0] * W, y: lt[1] * H, r: lt[2] * m, k: .92 }], R = o.rose;
    if (R) Ls.push({ x: R.x, y: R.y, r: R.r * 1.7, k: .45 });
    if (W < 700) Ls.push({ x: W * .5, y: H * .12, r: m * .45, k: .5 });
    const w = wall(W, H, Ls, o.seed || 616);
    const body = `<rect width="${n(W)}" height="${n(H)}" fill="${LEAD}"/>${w.glass}%TEX%${w.tex}${w.tracery}${w.jewels}`;
    const ids = ['w', 'j'];
    return wrap(W, H, ids, body + '%BLOOM%', { seed: o.seed, vignette: W < 700 ? .3 : .62 });
  }
  // A frieze of short lancets for the bands between sections, with an amber jewel every fifth light.
  function frieze(W, H, o = {}) {
    const sh = sheet(o.seed || 1943), r = sh.r, cw = Math.max(16, o.cell || H * .62), ph = (o.seed || 0) % 7;
    const L = x => .38 + .34 * Math.sin(x / W * Math.PI * 2.6 + ph) + .18 * Math.sin(x / 97 + ph * 3);
    let tr = '', slot = sheet((o.seed || 1) + 2), jw = sheet((o.seed || 1) + 4);
    const i = Math.max(3, H * .16);
    for (let x = 0, k = 0; x < W; k++) {
      const jewel = k % 5 === 2, w = jewel ? cw * .82 : cw, c = x + w / 2;
      sh.add(box(x, 0, x + w, H), ramp(jewel ? SLATE : WARM, jewel ? .35 : L(c) * (.75 + r() * .4)));
      if (jewel) jw.add(pgon([[c, i], [x + w - i, H / 2], [c, H - i], [x + i, H / 2]]), ramp(AMBER, .6 + r() * .35));
      else {
        const a = x + i, b = x + w - i, sp = Math.min(H * .42, (b - a) * .9);
        slot.add(`M${n(a)},${n(H - i)}V${n(i + sp)}A${n((b - a) * .8)},${n((b - a) * .8)} 0 0 1 ${n(c)},${n(i)}A${n((b - a) * .8)},${n((b - a) * .8)} 0 0 1 ${n(b)},${n(i + sp)}V${n(H - i)}Z`, ramp(r() < .2 ? COOL : WARM, L(c) * (.85 + r() * .4) + .18));
      }
      x += w;
    }
    const body = `<rect width="${n(W)}" height="${n(H)}" fill="${LEAD}"/><g id="%ID%w">${sh.out(2.6)}${slot.out(2)}${jw.out(1.6)}</g>%TEX%` +
      `<path d="M0,1.5H${n(W)}M0,${n(H - 1.5)}H${n(W)}" stroke="${LEAD}" stroke-width="3"/>%BLOOM%`;
    return wrap(W, H, ['w'], body, { seed: o.seed, fine: true, bloom: 3, bloomK: .5, vignette: .15, grime: .45, streak: .16 });
  }
  // The head of the cover's window: a depressed pointed arch with a band of slate voussoirs and a thread of amber,
  // shards of dark glass in the spandrels above, clear below.
  function archGlass(W, H) {
    const sm = W < 700, rise = Math.min(H * .2, W * .07), band = sm ? 9 : 16, gold = sm ? 3 : 5, top = band + gold + 2;
    const a = arch(0, W, rise + top, rise, 1.35), sh = sheet(43), r = sh.r, vs = sheet(47), L = lighting([{ x: W * .5, y: 0, r: W * .55, k: .55 }]);
    shards(sh, 0, 0, W, rise + top + 4, sm ? 22 : 34, (x, y) => ramp(r() < .3 ? COOL : WARM, L(x, y) * (.6 + r() * .5)));
    const N = Math.max(6, Math.round(W / 2 / (sm ? 26 : 44)));
    voussoirs(vs, a, gold, gold + band, N, () => ramp(SLATE, .28 + r() * .32));
    voussoirs(vs, a, 0, gold, N * 2, (k) => ramp(AMBER, .5 + (k % 2) * .35));
    const id = 'ar' + (++uid), clip = `${a.d}L${n(W)},0L0,0Z`;
    const body = `<defs><clipPath id="${id}"><path d="${clip}"/></clipPath></defs>` +
      `<g clip-path="url(#${id})"><rect width="${n(W)}" height="${n(rise + top + 6)}" fill="${LEAD}"/><g id="%ID%w">${sh.out(sm ? 1.6 : 2.2)}</g>%TEX%%BLOOM%</g>` +
      `<g id="%ID%v">${vs.out(sm ? 1.4 : 2)}<g transform="matrix(-1 0 0 1 ${n(W)} 0)">${vs.out(sm ? 1.4 : 2)}</g></g>` +
      bar(a.d, sm ? 4 : 7);
    return wrap(W, H, ['w'], body, { seed: 43, vignette: 0, bloom: 4, bloomK: .45 });
  }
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
    el.innerHTML = kind === 'earth' ? medallion() : kind === 'incursion' ? incursionGlass(W, H) : kind === 'arch' ? archGlass(W, H)
      : H < 90 ? frieze(W, H, { seed, cell: +el.dataset.cell || 0 })
      : windowGlass(W, H, { rose: el.rose ? el.rose(W, H) : null, seed, light });
  }
  function glass(root = document) {
    const ro = window.ResizeObserver && new ResizeObserver(es => es.forEach(e => draw(e.target)));
    root.querySelectorAll('[data-glass]').forEach(el => { draw(el); if (ro) ro.observe(el); });
  }

  // A band of script fills its element's width with whole phrases, and is set again when the width changes.
  function bands(root = document) {
    const fill = el => { const w = el.clientWidth, t = el.dataset.script + ' '; if (!w || el._w === w) return; el._w = w; el.innerHTML = script(t.repeat(Math.ceil(w / (t.length * 13 * 16 / 16)) + 1), 16); };
    const ro = window.ResizeObserver && new ResizeObserver(es => es.forEach(e => fill(e.target)));
    root.querySelectorAll('[data-script]').forEach(el => { fill(el); ro && ro.observe(el); });
  }
  if (typeof document !== 'undefined') ornaments();

  return { FEATURED, FALLBACK, hasScene, featuredScene, reel, badge, glass, draw, EARTH_R, EARTH_RIM, script, bands, letters, places, whereOf };
})();
