// 616 — lettering. In the <head>, before everything else: the fonts (vendor/fonts/) are asked for at once and hold up
// nothing. Until they are here, whatever carries text is not shown; then it fades in, whole (site.css: .type-wait and
// .type-in; the film badges, .film-wait and .film-in). Never kept back longer than WAIT: after that it shows in the
// fallback face, and fades to the real one if that still comes.
(() => {
  const WAIT = 5000, SWIFT = 120, FADE = 700, root = document.documentElement;
  // Family, weights, file. Written by tools/fonts.mjs.
  const FACES = {
    page: [
      ['Anton', '400', 'anton-400.2e308a053b.woff2'],
      ['Bebas Neue', '400', 'bebas-neue-400.c0320a87ee.woff2'],
      ['Cinzel', '500 700', 'cinzel-500-700.97f503ba44.woff2'],
      ['Spectral', '400', 'spectral-400.b68564de2d.woff2'],
      ['Roboto', '400 500', 'roboto-400-500.75be45f9d2.woff2'],
      ['Roboto Condensed', '400 700', 'roboto-condensed-400-700.488932cae9.woff2'],
    ],
    film: [
      ['Archivo', '900', 'archivo-900.2339a36d80.woff2'],
      ['Bangers', '400', 'bangers-400.19fba75cfb.woff2'],
      ['Jost', '400 500', 'jost-400-500.d994eb11c0.woff2'],
      ['Caveat', '600', 'caveat-600.286cb484a6.woff2'],
      ['Krona One', '400', 'krona-one-400.281f623e18.woff2'],
      ['League Gothic', '400', 'league-gothic-400.db216e28bd.woff2'],
      ['Michroma', '400', 'michroma-400.8c560ed251.woff2'],
      ['Saira Condensed', '700', 'saira-condensed-700.d55c444065.woff2'],
      ['Saira Condensed', '900', 'saira-condensed-900.e24bdc51fa.woff2'],
      ['Teko', '600', 'teko-600.603e014f8f.woff2'],
      ['Unbounded', '900', 'unbounded-900.07f5c653df.woff2'],
    ],
  };
  const pause = ms => new Promise(r => setTimeout(r, ms));
  // Settles when every file is here or has failed.
  const load = list => Promise.all(list.map(([family, weight, file]) => {
    const f = new FontFace(family, `url(vendor/fonts/${file}) format("woff2")`, { weight, display: 'swap' });
    document.fonts.add(f); return f.load().catch(() => console.warn('Font not loaded', family));
  }));
  function fade(name) {
    root.classList.remove(name + '-in'); void root.offsetWidth; root.classList.add(name + '-in');
    setTimeout(() => root.classList.remove(name + '-in'), FADE);
  }
  // Keep one kind of text back until its fonts are here. The promise it returns settles when the text shows.
  function hold(name, fonts) {
    const t0 = performance.now(); let shown = false;
    const show = late => {
      if (shown) { if (late) fade(name); return; }
      shown = true; root.classList.remove(name + '-wait');
      if (performance.now() - t0 > SWIFT) fade(name);   // fonts from the cache: nothing to fade
    };
    root.classList.add(name + '-wait');
    return Promise.race([fonts.then(() => show(true)), pause(WAIT).then(() => show(false))]);
  }
  // page: the page's own faces are here. shown: its text is on screen (at most WAIT later, whatever the fonts do).
  const page = load(FACES.page), shown = hold('type', page);
  hold('film', page.then(() => load(FACES.film)));
  window.FONTS = { page, shown };
})();
