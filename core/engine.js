engine: {
  const T = THREE, E = window.EVENTS, cache = {};
  const canvas = document.getElementById('gl');
  // A browser may give no WebGL at all (none on the machine, switched off, or refused after the graphics card was lost and
  // the page opened anew, below). The page is still its words, its timeline and its navigation: the pages get an engine that
  // draws nothing and says so in place of each picture, and nothing below this runs. No reload from here, so no loop.
  let made = null;
  try { made = new T.WebGLRenderer({ canvas, logarithmicDepthBuffer: /[?&]logz=1/.test(location.search), antialias: true, alpha: true, powerPreference: 'high-performance' }); if (made.getContext().isContextLost()) made = null; }
  catch (e) { console.error('No WebGL', e); made = null; }
  if (!made) {
    const views = [], none = () => {}, say = v => { if (v.load) { v.load.hidden = false; v.load.classList.add('failed'); v.load.textContent = 'This picture needs WebGL, which this browser is not giving.'; } };
    const makeView = (el, key, opts = {}) => { const v = { el, key, opts, labels: el.querySelector('.labels'), load: el.querySelector('.load'), ctl: el.querySelector('.ctl'), state: 'error' }; views.push(v); say(v); return v; };
    const go = (v, key) => { if (!v) return; v.key = key; say(v); try { v.opts.onScene?.(key); } catch (e) { console.warn(e); } };
    canvas.style.display = 'none';
    window.NYC = { plain: true, renderer: null, redraw: none, still: true, makeView, makeReel: (el, keys, o = {}) => makeView(el, o.rest ?? keys[0], { passive: true }), show: go, travel: go, warm: none, next: none, need: async () => {}, soon: none,
      has: () => false, fly: none, dolly: none, resetView: none, flyToEvent: none, only: none, swoop: async () => {}, takeOver: none, handBack: none, picture: async () => document.createElement('canvas'), missing: () => '', drawn: () => false,
      held: () => ({ plain: true }), views, EV_LL: {}, events: E };
    break engine;
  }
  const renderer = made;
  // Every render target made from here on is listed until it is disposed, so that what the page holds can be read (NYC.held).
  // (three's own, made inside it, are not: shadow maps are found through their lights, reflection maps through sky.js.)
  const targets = new Set();
  // For leaves, fences and glass, whose shadow has their holes in it, three keeps a copy of its shadow material for each material that
  // ever cast one, and has no way to let one go. The copies are listed here, and dropped with the picture they cut their holes by.
  const cutouts = new Set();
  for (const M of [T.MeshDepthMaterial, T.MeshDistanceMaterial]) { const copy = M.prototype.copy; M.prototype.copy = function (s) { cutouts.add(this); return copy.call(this, s); }; }
  function uncut(gone) { for (const c of cutouts) if (gone(c.map) || gone(c.alphaMap)) { c.dispose(); c.map = c.alphaMap = null; } }   // (three fills it in again if its material casts once more)
  { const Base = T.WebGLRenderTarget;
    try { T.WebGLRenderTarget = class extends Base { constructor(...a) { super(...a); targets.add(this); this.addEventListener('dispose', () => targets.delete(this)); } }; } catch (e) { console.warn(e); } }
  renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setScissorTest(true);
  window.LOOK?.init(renderer);
  // The browser can take the graphics card away (a driver that restarts, too little memory). three.js starts again with what it
  // uploads, but not with what was drawn once and kept (reflections, the painted sky, still shadows): the page is opened anew at the
  // same place. The second time within five minutes it opens in the light look (look.js), and the third time it says so and stops.
  let gone = false;   // for good: a view still being built must not cover the words with an empty picture
  canvas.addEventListener('webglcontextlost', e => {
    console.error('Graphics context lost', e.statusMessage || ''); if (/[?&]bench=/.test(location.search)) return;
    let was = []; try { was = JSON.parse(sessionStorage.getItem('nycLost') || '[]').filter(t => Date.now() - t < 3e5); was.push(Date.now()); sessionStorage.setItem('nycLost', JSON.stringify(was)); if (was.length > 1) sessionStorage.setItem('nycLite', '1'); } catch { was = [0, 0, 0]; }
    if (was.length > 2) { gone = true; for (const v of views) if (v.load) { v.load.hidden = false; v.load.classList.add('failed'); v.load.textContent = 'This view could not load.'; } return; }
    const again = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', again); setTimeout(() => location.reload(), 1000); };
    document.addEventListener('visibilitychange', again); again();
  });
  const pmrem = new T.PMREMGenerator(renderer), environments = new Map();
  let header = document.querySelector('header'), overlay = document.body.dataset.overlay != null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- scene code, fetched when a scene is about to be built
  // The pages load the shared kit (city, landmarks, districts, the scene registry in scenes.js). Each scene's
  // own files, and the figure kit every scene builder uses, are loaded here first, in this order. A scene
  // file must be listed in NEED (with any scene file it borrows from) or it is never loaded; a key only its
  // own file registers (SC.key = {...}) is listed in OWN so the pages know it before the file arrives.
  const KIT = ['core/people.js', 'core/people-faces.js', 'core/people-skin.js', 'core/people-hair.js', 'core/characters.js', 'core/chitauri.js', 'core/stillkit.js'];
  const LDN = ['districts/london.js', 'districts/london-spots.js', 'districts/london-light.js', 'scenes/london.js'];
  const DC = ['districts/dc.js', 'districts/dc-landmarks.js', 'scenes/dc.js'];
  const SFO = ['districts/london.js', 'districts/london-light.js', 'districts/sf.js', 'districts/sf-houses.js', 'districts/sf-street.js', 'districts/sf-places.js', 'scenes/sf.js'];
  const VEN = ['core/waterbody.js', 'core/hydro.js', 'districts/london.js', 'districts/london-light.js', 'districts/venice.js', 'core/mysterio.js', 'scenes/venice-attack.js'];
  const NEED = {
    rebirth: ['core/streetwear.js', 'scenes/rebirth-street.js', 'scenes/rebirth43.js'], liberty: ['scenes/liberty2024.js'], expo: ['core/armor.js', 'core/armor-expo.js', 'core/destruction.js', 'scenes/expo-drones.js', 'scenes/expo-set.js', 'scenes/expo2010.js'],
    sanctum: ['scenes/sanctum.js'], village: ['scenes/village.js'], ferry: ['scenes/ferry.js'], coney: ['scenes/coney.js'],
    reveal: ['scenes/reveal.js'], bridge: ['scenes/bridge.js'], times: ['core/fury.js', 'core/streetwear.js', 'scenes/times.js'], harlem: ['core/army.js', 'scenes/times.js', 'scenes/harlem-set.js', 'scenes/harlem.js'],
    rockefeller: ['scenes/rockefeller.js'], gargantos: ['scenes/gargantos.js'], ultron: ['scenes/ultron.js'], void: ['scenes/void.js'],
    grc: ['scenes/grc.js'], kitchen: ['scenes/kitchen.js'], josie: ['scenes/kitchen.js', 'scenes/josie.js'],
    incursion: ['scenes/incursion.js'], roosevelt: ['scenes/roosevelt.js'], dodc: ['scenes/roosevelt.js', 'scenes/dodc.js'],
    battleworld: ['scenes/battleworld.js'], newavengers: ['scenes/newavengers.js'],
    leipzig: ['core/civilwar.js', 'scenes/leipzig.js'], heist: ['core/civilwar.js', 'scenes/heist-team.js'],
    caveescape: ['core/armor.js', 'scenes/caveescape-armor.js', 'scenes/caveescape.js'],
    londonGreenwich: [...LDN, 'core/waterbody.js', 'core/impacts.js', 'core/portals.js', 'core/cast-darkworld.js', 'core/ships-darkworld.js', 'scenes/greenwich-event.js'], londonBridge: [...LDN, 'core/waterbody.js', 'core/hydro.js', 'core/molten.js', 'core/mysterio.js', 'core/drones.js', 'core/drones-hologram.js', 'scenes/towerbridge-event.js'], londonCamden: [...LDN, 'core/hydro.js', 'core/cast-camden.js', 'scenes/camden-transmute.js', 'scenes/camden-event.js'],
    veniceRialto: VEN,
    monaco: ['core/armor.js', 'core/armor-mark5.js', 'core/effects.js', 'core/effects-bolt.js', 'core/effects-whip.js', 'core/racers.js', 'core/limousine.js', 'core/whiplash.js', 'districts/london.js', 'districts/london-light.js', 'districts/monaco.js', 'districts/monaco-race.js', 'scenes/monaco.js'],
    culver: ['districts/london.js', 'districts/london-light.js', 'core/destruction.js', 'core/impacts.js', 'core/army.js', 'core/cast2008.js', 'districts/culver.js', 'districts/culver-halls.js', 'scenes/culver.js'],
    randys: ['core/armor.js', 'core/armor-mark4.js', 'core/fury.js', 'districts/inglewood.js', 'scenes/randys.js'],
    valkyrie: ['core/valkyrie.js', 'scenes/valkyrie.js'],
    sfCalifornia: SFO, sfLombard: SFO, sfBuenaVista: SFO,
    dcmonument: [...DC, 'scenes/monument.js'], dcwhitehouse: [...DC, 'core/brave.js', 'scenes/hains.js', 'scenes/whitehouse-event.js'], dchains: [...DC, 'core/brave.js', 'scenes/hains.js'],
    triskelion: ['districts/dc.js', 'districts/dc-landmarks.js', 'core/civilwar.js', 'core/pile.js', 'core/smoke.js', 'core/carrier.js', 'scenes/triskelion.js', 'scenes/triskelion-heroes.js'],
    malibuFlight: ['core/flight.js', 'core/glb.js', 'core/armor.js', 'scenes/malibu-armor.js', 'scenes/malibu.js'],
    malibuAttack: ['core/destruction.js', 'core/flight.js', 'core/glb.js', 'core/bell407.js', 'core/armor.js', 'core/armor-expo.js', 'core/armor-mark42.js', 'scenes/malibu-armor.js', 'scenes/malibu.js', 'scenes/cliffhouse.js', 'scenes/malibu-attack.js'],
    airForceOne: ['core/cloudsea.js', 'core/flight.js', 'core/glb.js', 'core/airforceone.js', 'core/armor.js', 'core/armor-expo.js', 'core/armor-mark42.js', 'scenes/malibu-armor.js', 'scenes/air-force-one-armor.js', 'scenes/air-force-one.js'],
    starkroof: ['core/armor.js', 'scenes/starkroof-armor.js', 'scenes/starkroof-works.js', 'scenes/starkroof.js'],
    houseParty: ['core/flight.js', 'core/glb.js', 'core/armor.js', 'core/armor-expo.js', 'core/armor-patriot.js', 'core/armor-party.js', 'core/destruction.js', 'core/port.js', 'core/armada.js', 'scenes/malibu-armor.js', 'scenes/house-party-suits.js', 'scenes/house-party.js'],
    hydraFactory: ['core/destruction.js', 'core/escape.js', 'core/cast1943.js', 'scenes/hydra-factory.js'],
    puenteantiguo: ['core/effects.js', 'core/effects-ground.js', 'core/army.js', 'core/cast2011.js', 'core/cast-asgard.js', 'core/destroyer.js', 'scenes/puenteantiguo-build.js', 'scenes/puenteantiguo-set.js', 'scenes/puenteantiguo-air.js', 'scenes/puenteantiguo-layout.js', 'scenes/puenteantiguo-cast.js', 'scenes/puenteantiguo.js'],
    asgard: ['core/crystal.js', 'core/effects.js', 'core/effects-bolt.js', 'scenes/asgard-world.js', 'scenes/asgard-city.js', 'scenes/asgard.js'],   // an environment without an event: it opens on its page in dev/ only
    asgardBridge: ['core/crossings.js', 'core/crystal.js', 'core/effects.js', 'core/effects-bolt.js', 'scenes/asgard-world.js', 'scenes/asgard-city.js', 'scenes/asgard.js', 'core/cast-asgard.js', 'scenes/asgard-bridge.js'],
    asgardAttack: ['core/crossings.js', 'core/crystal.js', 'core/effects.js', 'core/effects-bolt.js', 'scenes/asgard-world.js', 'scenes/asgard-city.js', 'scenes/asgard.js', 'core/cast-asgard.js', 'core/ships-darkworld.js', 'scenes/asgard-war.js', 'scenes/asgard-attack.js'],
    svartalfheim: ['core/crossings.js', 'core/cast-darkworld.js', 'core/ships-darkworld.js', 'scenes/svartalfheim-land.js', 'scenes/svartalfheim.js'],
    hammercrater: ['core/army.js', 'core/cast2011.js', 'scenes/hammercrater-wet.js', 'scenes/hammercrater-props.js', 'scenes/hammercrater-cast.js', 'scenes/hammercrater.js'],
    knowhere: ['core/effects.js', 'core/flight.js', 'core/cosmos.js', 'core/spacecraft.js', 'core/crystal.js', 'scenes/knowhere-head.js', 'scenes/knowhere-city.js', 'scenes/knowhere-street.js', 'scenes/knowhere.js', 'core/cosmic-cast.js', 'scenes/knowhere-event.js'],   // Guardians of the Galaxy (2014): on its page in dev/ only, for now
    world: ['core/crossings.js', 'core/incursion.js', 'core/world.js'],
    // A scene with a body of water in it (core/hydro.js) lists that file before its own, as this test scene does (dev/hydro.html).
    hydro: ['core/hydro.js', 'dev/hydro.js'],
    // The cosmos and craft kits (Guardians of the Galaxy and after): a scene lists the files it uses before its own.
    cosmos: ['core/effects.js', 'core/cloudsea.js', 'core/cosmos.js', 'core/cosmos-land.js', 'core/cosmos-rocks.js', 'dev/cosmos.js'],
    spacecraft: ['core/effects.js', 'core/flight.js', 'core/glb.js', 'core/cosmos.js', 'core/cosmos-land.js', 'core/spacecraft.js', 'core/spacecraft-shield.js', 'core/spacecraft-wreck.js', 'core/spacecraft-file.js', 'dev/spacecraft.js'],
    hydraTrain: ['core/cast1943.js', 'core/railway.js', 'core/schnellzug.js', 'scenes/hydra-train.js'],
  };
  const OWN = [
    'incursion',
    'roosevelt',
    'dodc',
    'battleworld',
    'newavengers',
    'leipzig',
    'caveescape',
    'hydraFactory',
    'hydraTrain',
    'malibuFlight',
    'airForceOne',
    'houseParty',
    'starkroof',
    'londonGreenwich',
    'londonBridge',
    'londonCamden',
    'dcmonument',
    'dcwhitehouse',
    'dchains',
    'triskelion',
    'sfCalifornia',
    'sfLombard',
    'sfBuenaVista',
    'veniceRialto',
    'monaco',
    'culver',
    'randys',
    'valkyrie',
    'asgardBridge',
    'asgard',
    'asgardAttack',
    'malibuAttack',
    'svartalfheim',
    'hammercrater',
    'puenteantiguo',
    'knowhere',
    'world',
  ];
  // What a flight has to know of a scene before its file is here. away: not in New York, reached over the globe
  // (core/world.js); beyond: not on this world at all; via: how it is reached then (core/crossings.js; without one, by an incursion),
  // and `at` is where on the Earth the way there starts, as in GATES (pages/data.js); [0, 0] for one that starts from no place on it.
  const STUB = { battleworld: { at: [40.7095, -74.0112], r: 600, sky: 0, bare: true, away: true, beyond: true }, leipzig: { at: [51.41856, 12.22113], r: 3000, bare: true, away: true },
    caveescape: { at: [34.85, 71.1], r: 1400, sky: 0, bare: true, away: true },
    hydraTrain: { at: [47.1, 12.7], r: 900, sky: 0, bare: true, away: true },
    londonGreenwich: { at: [51.4829, -.006], r: 600, sky: 0, bare: true, away: true }, londonBridge: { at: [51.5055, -.0754], r: 600, sky: 0, bare: true, away: true }, londonCamden: { at: [51.5413, -.1463], r: 600, sky: 0, bare: true, away: true },
    sfCalifornia: { at: [37.79195, -122.40925], r: 600, sky: 0, bare: true, away: true }, sfLombard: { at: [37.8021, -122.4186], r: 600, sky: 0, bare: true, away: true }, sfBuenaVista: { at: [37.76695, -122.44393], r: 600, sky: 0, bare: true, away: true },
    veniceRialto: { at: [45.438, 12.3359], r: 600, sky: 0, bare: true, away: true },
    monaco: { at: [43.7356, 7.4227], r: 900, sky: 0, bare: true, away: true },
    culver: { at: [43.6615, -79.3956], r: 900, sky: 0, bare: true, away: true },
    randys: { at: [33.9618, -118.37037], r: 900, sky: 0, bare: true, away: true },
    valkyrie: { at: [79, -8], r: 900, sky: 0, bare: true, away: true },
    triskelion: { at: [38.892186, -77.060484], r: 900, sky: 0, bare: true, away: true }, dcmonument: { at: [38.889484, -77.035242], r: 900, sky: 0, bare: true, away: true },
    dcwhitehouse: { at: [38.89768, -77.03655], r: 900, sky: 0, bare: true, away: true }, dchains: { at: [38.857956, -77.022909], r: 900, sky: 0, bare: true, away: true },
    malibuFlight: { at: [34.0031, -118.8068], r: 900, sky: 0, bare: true, away: true },
    puenteantiguo: { at: [35.37, -105.95], r: 1400, sky: 0, bare: true, away: true },
    asgard: { at: [0, 0], r: 2600, sky: 0, bare: true, away: true, beyond: true }, asgardAttack: { at: [0, 0], r: 2600, sky: 0, bare: true, away: true, beyond: true, via: 'bifrost' },
    asgardBridge: { at: [0, 0], r: 2600, sky: 0, bare: true, away: true, beyond: true, via: 'bifrost' },
    knowhere: { at: [0, 0], r: 9000, sky: 0, bare: true, away: true, beyond: true, via: 'jump' },
    malibuAttack: { at: [34.0031, -118.8068], r: 900, sky: 0, bare: true, away: true },
    airForceOne: { at: [25.727, -80.093], r: 900, sky: 0, bare: true, away: true },
    hammercrater: { at: [35.35, -106.0], r: 1400, sky: 0, bare: true, away: true },
    starkroof: { at: [33.77, -118.19], r: 900, sky: 0, bare: true, away: true },
    houseParty: { at: [25.774, -80.17], r: 900, sky: 0, bare: true, away: true },
    hydraFactory: { at: [47.2, 12.6], r: 900, sky: 0, bare: true, away: true },   // Krausberg is made up: a spot in the Austrian Alps stands for it
    svartalfheim: { at: [0, 0], r: 1400, sky: 0, bare: true, away: true, beyond: true, via: 'bifrost' },   // one of the Nine Realms, by the way they share
    world: { at: [0, 0], r: 1000, bare: true } };
  if (window.SC) for (const k of OWN) if (!SC[k]) SC[k] = { lazy: true, ...STUB[k], build() { throw new Error(k + ' is not loaded'); } };
  // Deploys stamp each file's content hash into V616 (tools/stamp.mjs), so cached copies are never stale.
  const ver = p => { const h = window.V616 && V616.f && V616.f[p]; return h ? p + '?v=' + h : p; };
  // A script element says nothing while its file arrives, so one that hangs could not be told from one that is slow. The
  // file is fetched first (lib.js K.data: given up after 30 s without a byte, however long a download that keeps coming
  // takes), which leaves it in the browser's cache; the element then has it from there. Elements go in in the order asked,
  // and run in it. A script that fails is forgotten, so asking again fetches it anew.
  const scripts = new Map(); let row = Promise.resolve();
  function script(src) {
    if (!scripts.has(src)) scripts.set(src, [...document.scripts].some(s => s.getAttribute('src')?.split('?')[0] === src) ? Promise.resolve() : (() => {
      const url = ver(src), file = K.data(url, { as: 'bytes', stamp: false }); file.catch(() => {});
      const put = row.then(() => file).then(() => {
        const s = document.createElement('script'); s.src = url; s.async = false;   // run in the order asked
        const run = new Promise((ok, no) => {
          const fail = () => { clearTimeout(late); s.remove(); no(Object.assign(new Error(src + ' did not load'), { stalled: true })); }, late = setTimeout(fail, 30000);
          s.onload = () => { clearTimeout(late); ok(); }; s.onerror = fail;
        });
        document.head.appendChild(s); return { run };
      });
      row = put.then(() => {}, () => {});
      return put.then(p => p.run).catch(e => { scripts.delete(src); throw e; });
    })());
    return scripts.get(src);
  }
  // Fetched into the cache without running, for a scene that may come next (the next event in line).
  const soon = key => { if (key === 'today' || !SC[key] && !NEED[key]) return; for (const src of KIT.concat(NEED[key] || [])) if (!scripts.has(src) && !document.querySelector(`link[data-src="${src}"]`)) { const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'script'; l.href = ver(src); l.dataset.src = src; document.head.appendChild(l); } };
  // The people's bodies are numbers in a file of their own (core/people.js): a scene is built once they are in, or have failed to come.
  const need = key => key === 'today' ? Promise.resolve() : (!SC[key] && !NEED[key] ? Promise.resolve() : Promise.all((key === 'world' ? [] : KIT).concat(NEED[key] || []).map(script))).then(() => window.PEOPLE && key !== 'world' ? window.PEOPLE.ready : undefined);

  // ---------- stills
  // Every event is one frozen moment. A scene is built as before, its updates are run in small fixed steps up to
  // S.still seconds of its own clock (so whatever grows over time: smoke, debris, particles, is where the loop
  // would have it), S.onStill composes the frame, and then the updates stop: the clock holds, nothing runs per
  // frame, the camera rests on the scene's hero shot until the viewer orbits or zooms. ?still=0 runs the loop,
  // as does a scene whose still has not been composed yet (no S.still).
  const STILL = !/[?&]still=0/.test(location.search), STEP = 1 / 30;
  if (window.K) K.still = STILL;
  async function freeze(S) {
    const def = SC[S.key] || {}, to = Math.max(0, S.still ?? def.still ?? 6);
    // from S.stillFrom on in fine steps (default: all of it); the stretch before, if any, in half-second ones
    const from = Math.min(to, Math.max(0, S.stillFrom ?? 0));
    const run = dt => { S.t += dt; for (const f of S.ups) { try { f(S.t, dt); } catch (e) { if (!S._upErr) { S._upErr = true; console.warn('still', S.key, e); } } } };
    run(0);
    while (S.t < from - 1e-6) { run(Math.min(.5, from - S.t)); await K.slice(); }
    while (S.t < to - 1e-6) { run(Math.min(STEP, to - S.t)); await K.slice(); }
    if (S.onStill) { try { S.onStill(S.t); } catch (e) { console.warn('still', S.key, e); } }
    run(0);   // lets followers (contact shadows, labels on moved parts) catch up with the composed frame
    S.scene.updateMatrixWorld(true);
    // figures of a scene that joins no draws (batchScene does this for the others): laid on their pose, as finely as they are seen
    if (window.CH?.settleAll) { try { CH.settleAll(S, [S.scene, ...(S.inner || [])], null, true); S.scene.updateMatrixWorld(true); } catch (e) { console.warn('settle', S.key, e); } }
    S.frozen = true; S.live = S.ups; S.ups = [];   // S.up() after this is run once, on the next frame drawn (below)
  }
  // The picture is drawn only when it changes (the loop, below). Anything outside the loop that changes it asks here.
  let dirty = 3;
  const redraw = (n = 2) => { if (dirty < n) dirty = n; };
  addEventListener('visibilitychange', () => redraw(3)); addEventListener('pageshow', () => redraw(3)); addEventListener('focus', () => redraw(2));
  canvas.addEventListener('webglcontextrestored', () => redraw(3));
  window.FONTS?.page.then(() => redraw(3));

  // ---------- views
  const views = [];
  const built = new Map(); // key -> finished scene, shared by every view that shows it
  function makeView(el, key, opts = {}) {
    const v = { el, key, opts, labels: el.querySelector('.labels'), load: el.querySelector('.load'), ctl: el.querySelector('.ctl'), state: key ? 'idle' : 'empty' };
    views.push(v);
    if (key && opts.mist !== false && !built.get(key)?.drawn) mist(v, key);
    v.cloak = () => cloak(v); v.part = () => { v.mist.open = true; v.mist.from = v.mist.veil; };
    el.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => dolly(v, +b.dataset.z)));
    const r = el.querySelector('[data-r]'); if (r) r.addEventListener('click', () => resetView(v));
    if (!opts.passive) pointing(v);
    // Buttons inside the stage must not start an orbit drag (OrbitControls captures the pointer, which eats the click).
    el.querySelectorAll('.ctl').forEach(c => c.addEventListener('pointerdown', e => e.stopPropagation()));
    el.addEventListener('wheel', e => {
      if (!v.controls || opts.passive) return; if (!e.ctrlKey && !opts.wheel) return;
      e.preventDefault();
      // Scale by the wheel distance so trackpads (many small events) and mice (few large ones) zoom at the same rate.
      const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      dolly(v, Math.exp(T.MathUtils.clamp(dy, -120, 120) * (e.ctrlKey ? .01 : .0012)));
    }, { passive: false });
    return v;
  }
  // A reel: several scenes taking turns in one stage, each fading into the next (the front page's window). Every
  // scene has a view of its own over the same element and moves its camera itself (S.cover). The second is built
  // once the first is on screen, and so on, so the page opens with the work of one. The reel waits, and builds
  // nothing, while the stage is out of sight; it moves on only with the whole stage in sight, since the fade
  // needs the picture. With reduced motion there is no reel: `rest` alone, standing still.
  const reels = [];
  function makeReel(el, keys, { hold = 11, fade = 1.8, rest = keys[0] } = {}) {
    if (reduce || keys.length < 2) return makeView(el, reduce ? rest : keys[0], { passive: true });
    const R = { i: 0, hold, fade: null, views: [] };
    R.views = keys.map((key, i) => Object.assign(makeView(el, key, { passive: true, reel: R, mist: !i }), { u: 0 }));
    R.after = v => { const n = R.views.length, i = R.views.indexOf(v); for (let k = 1; k < n; k++) { const w = R.views[(i + k) % n]; if (w.state !== 'error') return w; } return null; };
    R.due = v => { const a = R.views[R.i]; return v === a || a.state === 'ready' && a.u > 1.2 && v === R.after(a); };
    R.showing = v => v === R.views[R.i] || !!R.fade && v === R.fade.to;
    R.step = (dt, top) => {
      const a = R.views[R.i], r = el.getBoundingClientRect(), n = R.after(a);
      if (a.state === 'error' && n) { R.i = R.views.indexOf(n); return; }
      if (a.state !== 'ready' || r.bottom <= top || r.top >= innerHeight) return;
      const whole = r.top >= top - 1 && r.bottom <= innerHeight + 1 && r.left >= -.5 && r.right <= innerWidth + .5, F = R.fade;
      a.u += dt;
      if (F) { F.to.u += dt; F.k += dt / fade; if (F.k >= 1 || !whole) { R.fade = null; R.i = R.views.indexOf(F.to); redraw(3); } }
      else if (a.u > hold && whole && n && n.state === 'ready') { n.u = 0; R.fade = { from: a, to: n, k: 0 }; }
    };
    reels.push(R);
    return R;
  }
  // In the scenes, labels stay out of the picture until asked for (the city map keeps its own up): rest the mouse near a spot for a moment, or tap it, and that
  // one label shows (v.hot). The loop keeps each label's place on the stage in v.spots as it draws.
  const DWELL = 350, REACH = 110, PIN_REACH = 44;
  // A scene of large areas can answer for itself: S.pick(ray) returns [label, point to hang it at] or null.
  const finger = new T.Raycaster(), ndc = new T.Vector2();
  function nearest(v, x, y, pins) {
    let hit = -1, best = 1;
    if (v.S?.pick) {
      if (pins) return -1;
      finger.setFromCamera(ndc.set(x / v.r.width * 2 - 1, 1 - y / v.r.height * 2), v.cam);
      const h = v.S.pick(finger.ray); v.hit = h && h[1]; return h ? h[0] : -1;
    }
    (v.spots || []).forEach((s, i) => {
      if (!s || pins && !s[2]) return;
      // a label is hung above its subject, so the ground below the spot counts as nearer than the sky over it
      const dy = y - s[1], d = Math.hypot(x - s[0], dy > 0 && !s[2] ? dy * .55 : dy) / (s[2] ? PIN_REACH : REACH);
      if (d < best) { best = d; hit = i; }
    });
    return hit;
  }
  function pointing(v) {
    let timer = 0, down = null;
    const set = i => { if (v.hot !== i) { v.hot = i; if (i < 0) v.hold = false; else if (v.S?.pick && v.hit) v.S.labels[i].p.copy(v.hit); redraw(2); } };
    const at = e => { const r = v.el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const onUI = e => e.target.closest('.labels span, .ctl, button, a');
    v.el.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      clearTimeout(timer);
      if (e.buttons) return set(-1);
      if (onUI(e)) return;
      const [x, y] = at(e);
      if (v.hot >= 0 && nearest(v, x, y) !== v.hot) timer = setTimeout(() => set(nearest(v, x, y)), 220);   // time to reach a pin's label and click it
      else if (!(v.hot >= 0)) timer = setTimeout(() => set(nearest(v, x, y)), DWELL);
    });
    v.el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') { clearTimeout(timer); set(-1); } });
    v.el.addEventListener('pointerdown', e => { down = onUI(e) ? null : [e.clientX, e.clientY, performance.now()]; });
    // On the window: OrbitControls captures the pointer while it is down.
    addEventListener('pointerup', e => {
      const d = down; down = null; if (!d) return;
      const tap = Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 8 && performance.now() - d[2] < 500, [x, y] = at(e);
      if (e.pointerType === 'touch') return set(tap ? nearest(v, x, y) : -1);
      const pin = tap ? nearest(v, x, y, true) : -1, id = pin >= 0 && v.S?.labels[pin].href;
      if (id) v.opts.onPick ? v.opts.onPick(id) : (location.href = 'map.html#' + id);
    });
  }
  // The page may keep only some events (a phase, on the map): the pins of the others go, on the city and on the globe.
  // A pin stands for an event, or for a place ('@dc') while any event there is kept, or for a way off the Earth ('@bifrost') and every place on it.
  let keeps = null;
  const marked = href => !keeps || E.some(e => (href[0] === '@' ? [e.where || 'nyc', window.PLACES?.[e.where]?.via].includes(href.slice(1)) : e.id === href) && keeps(e));
  function only(f) { keeps = f; views.forEach(v => v.S?.choose?.(marked)); redraw(3); }
  // Point a view at another scene. Built scenes are kept, so going back is instant.
  function show(v, key) {
    if (v.key === key && v.state !== 'error' && !v.trip) { resetView(v); return; }   // a flight comes here when its scene has failed
    const tr = v.trip;
    if (tr) { const cam = tr.cams.get(tr.S); v.past = cam ? { S: tr.S, cam, q: tr.pose.q.clone().sub(tr.S.org) } : null; }
    else if (v.state === 'ready') v.past = { S: v.S, cam: v.cam, q: v.controls.target.clone() };
    mist(v, key, tr || v.mist || v.past && { day: dayOf(v.key) });   // it closes in the light of the scene that leaves
    v.controls?.dispose(); v.controls = null; v.S = null; v.home = null; v.key = key; v.fly = null; v.hold = false; v.trip = null;
    v.labels.innerHTML = ''; v.labelEls = []; v.spots = []; v.hot = -1; v.state = 'idle';
  }
  // Loading is the cloud the flights go through (fog, below), and nothing else. A view that has to wait for its scene is
  // wrapped in it: it gathers over the empty stage, or over the picture that is leaving (v.past). Over a leaving picture the work
  // begins only once there is nothing but cloud; over an empty stage, where there is nothing to keep smooth, at once.
  // When the scene can be drawn the cloud parts, and the camera sinks the last bit in.
  // veil, flow, day: as in a flight. open: the scene is there, k: how far the cloud has parted, 0 to 1.
  const dayOf = key => { const S = built.get(key), L = window.LOOK; return S?._w?.state ? S._w.state.day ?? 1 : SC[key]?.beyond || /night|snow/i.test(L?.nameAt?.(key)) ? 0 : 1; };
  function mist(v, key, from) {
    v.mist = { veil: from?.veil || 0, flow: from?.flow || 0, day: from?.day ?? dayOf(key), open: false, k: 0, n: 0 };
    v.labels.style.opacity = 0; need(key).catch(() => {});   // its files are fetched meanwhile
    if (v.load) { v.load.hidden = false; v.load.classList.remove('failed'); v.load.textContent = 'Loading'; }
  }
  // The same cloud over a scene that stays: it closes (v.mist.veil comes to 1) and holds until v.part(), while the camera is put
  // somewhere else in there (core/viewpoints.js).
  function cloak(v) { mist(v, v.key, v.mist || { day: dayOf(v.key) }); if (v.load) v.load.hidden = true; }
  function unmist(v) { v.mist = null; if (v.cam) v.cam.zoom = 1; v.labels.style.opacity = ''; }
  function misty(v, dt, seen) {
    const m = v.mist;
    if (!seen) { v.past = null; if (m.open) unmist(v); else m.veil = 1; return; }   // out of sight there is nothing to ease
    m.day += (dayOf(v.key) - m.day) * (1 - Math.exp(-dt * 3));
    if (m.open) {
      if (m.n++ > 2) m.k += Math.min(dt, .04) / 1.5;   // the scene's first frames may be slow: under full cloud
      const e = smooth(m.k, 0, 1); m.veil = m.from * (1 - e); if (!reduce) m.flow += dt * (.12 + .5 * e);
      if (m.k > .6) v.labels.style.opacity = '';
      if (m.k >= 1) return unmist(v);
      if (!reduce && !v.opts.passive) v.cam.zoom = 1 - .14 * (1 - e) ** 2;
      return;
    }
    m.veil = Math.min(1, m.veil + dt / .5); if (!reduce) m.flow += dt * .12;
    if (m.veil >= 1 && v.past) { v.past = null; evict(); }   // the scene it left was held for the fade: only now may it go
  }
  function evict(keep) {
    const busy = new Set(views.map(v => v.key).concat(keep));
    for (const v of views) if (v.past) busy.add(v.past.S.key);
    for (const v of views) if (v.trip) { busy.add(v.trip.S.key); if (v.trip.fade) busy.add(v.trip.fade.S.key); }
    const extra = [...built.keys()].filter(k => !busy.has(k) && k !== 'today' && k !== 'world');
    while (extra.length > 4) { const k = extra.shift(), S = built.get(k); built.delete(k); drop(S); }
  }
  // S.dispose (lib.js) lets go of materials and textures; the geometry is let go here, all but what a scene still
  // kept shares (that would only be sent to the GPU again). Left alone, every scene ever visited stayed in memory:
  // its buffers on the GPU, and its arrays through three's attribute cache.
  function drop(S) {
    S.dropped = true;
    // Its sky first (sky.js): the cloud panorama and the reflection map it holds are counted, and freed when no other scene has them.
    try { S._sky?.dispose?.(); } catch (e) { console.warn(e); } S.scene.environment = null;
    const cut = new Set(); S.scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m) for (const t of [m.map, m.alphaMap]) if (t) cut.add(t); });
    if (S.dispose) S.dispose();   // (lib.js: materials, textures, shadow maps, and what the scene asked to have let go, S.onDrop: water's mirrors)
    window.LOOK?.forget?.(S);
    const keep = new Set(); for (const L of built.values()) L.scene.traverse(o => { if (o.geometry) keep.add(o.geometry); for (const m of [].concat(o.material || [])) if (m) { cut.delete(m.map); cut.delete(m.alphaMap); } });
    for (const s of [S.scene, ...(S.inner || [])]) s.traverse(o => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); o.skeleton?.dispose?.(); });
    uncut(t => cut.has(t));
  }
  function dolly(v, k) {
    if (!v.controls) return;
    const c = v.controls, off = v.cam.position.clone().sub(c.target);
    const d = off.length(), want = d * k, to = T.MathUtils.clamp(want, c.minDistance, c.maxDistance);
    // Kept up past the end of its range, a zoom asks the page for the next view out or in.
    v.push = Math.abs(to - d) > d * 1e-3 ? 0 : (v.push || 0) + Math.log(k);
    if (Math.abs(v.push) > .55 && v.opts.onEdge) { const out = v.push > 0; v.push = 0; if (v.opts.onEdge(out) === true) return; }
    off.setLength(to);
    v.cam.position.copy(c.target).add(off); c.autoRotate = false; v.fly = null; v.swing = 0;
  }
  function resetView(v) {
    if (!v.home || !v.controls) return;
    v.slid = null;
    if (v.points) { v.controls.enableDamping = false; v.controls.update(); v.controls.enableDamping = true; }   // what is left of the last drag would carry it off again
    v.cam.position.copy(v.home.p); v.controls.target.copy(v.home.t);
    v.swing = v.S.frozen ? 0 : v.S.swing; v.swingStart = v.S.t;
    v.controls.autoRotate = !reduce && !v.swing && !v.S.frozen; v.fly = null;
    v.cam.fov = v.home.fov;
    if (v.S.flys) fly(v, 'city');
  }

  // One request per file, even when several scenes ask for it at once.
  function getData(id, onBytes) {
    if (!cache[id]) cache[id] = fetchData(id, onBytes).catch(e => { delete cache[id]; throw e; });
    return cache[id];
  }
  async function fetchData(id, onBytes) {
    // (lib.js K.data: stamped, and given up after 30 s without a byte, so a request that hangs fails and can be asked again)
    const url = id.endsWith('.bin') || id.endsWith('.json') ? id : `data/s/${id}.json`;
    const file = await K.data(url, { onBytes: onBytes && ((n, got, total) => onBytes(got, total)) });
    return id.endsWith('.bin') ? file.buffer : file;
  }

  // What a built scene needs before its first frame; safe to repeat (objects streamed in later are caught).
  function dress(S) {
    // Custom event effects must write the same depth as built-in materials.
    S.scene.traverse(obj => {
      const m = obj.material;
      if (!m?.isShaderMaterial || !m.depthTest || m.vertexShader.includes('logdepthbuf_vertex')) return;
      m.vertexShader = '#include <common>\n#include <logdepthbuf_pars_vertex>\n' +
        m.vertexShader.replace(/}\s*$/, '\n#include <logdepthbuf_vertex>\n}');
      m.fragmentShader = '#include <logdepthbuf_pars_fragment>\n' +
        m.fragmentShader.replace(/}\s*$/, '\n#include <logdepthbuf_fragment>\n}');
    });
    // The look first: it puts up the sky that the reflections below are made from.
    window.LOOK?.finish(S, S.key);
    // A sky of sky.js has made its own, clouds and street included. Otherwise reuse one reflection map per sky preset across all event files.
    if (S._sky && S.scene.environment) { steady(S); return; }
    if (!environments.has(S.skyKey)) {
      const env = new T.Scene(), sk = S.skyMesh.clone();
      sk.material = sk.material.clone();
      sk.material.defines.ENV_SKY = 1;
      env.add(sk);
      environments.set(S.skyKey, pmrem.fromScene(env, 0, .1, 5000));
      setTimeout(() => sk.material.dispose(), 10000);   // not at once: a program deleted while the driver still links it is a GL error
    }
    S.scene.environment = environments.get(S.skyKey).texture;
    steady(S);
  }
  function finish(v, S) {
    v.pins = S.pins; S.show?.reset(); if (S.wake) S.wake.value = 1;
    if (S.approach) { S.approach.at = 1; S.approach.show?.(1); }   // also when it is shown without a flight
    // Shown before its out-of-sight first frame finished (prime, below): put back what that had hidden.
    if (S.warm) unprime(S);
    dress(S);
    const cfg = S.cam;
    v.cam = new T.PerspectiveCamera(cfg.fov, 1, S.near || 1, S.far || 9000);
    v.cam.position.set(...cfg.p);
    const c = new T.OrbitControls(v.cam, v.el); c.enabled = !v.opts.passive;
    c.target.set(...cfg.t); c.enableDamping = true; c.dampingFactor = .08; c.enableZoom = false; c.enablePan = false;
    c.autoRotate = !reduce && !S.swing && !S.frozen; c.autoRotateSpeed = S.spin || .35; c.maxPolarAngle = S.maxPolar || Math.PI * .49;   // a still may look up from the street (S.maxPolar); the loop keeps its camera over S.camFloor
    const d = v.cam.position.distanceTo(c.target); c.minDistance = d * .25; c.maxDistance = d * 2.4;
    // A still says how far its hero shot can be left: S.orbit = { az: [left, right] in radians from the hero bearing, dist: [in, out] as factors, polar: [min, max] }.
    if (S.frozen && S.orbit || S.turns) {
      const o = S.turns || S.orbit, a0 = Math.atan2(v.cam.position.x - c.target.x, v.cam.position.z - c.target.z);
      if (o.az) { c.minAzimuthAngle = a0 + o.az[0]; c.maxAzimuthAngle = a0 + o.az[1]; }
      if (o.dist) { c.minDistance = d * o.dist[0]; c.maxDistance = d * o.dist[1]; }
      if (o.polar) { c.minPolarAngle = o.polar[0]; c.maxPolarAngle = o.polar[1]; }
    }
    // Start the swing from the home angle; a cached scene's clock has kept running.
    v.swing = S.frozen ? 0 : S.swing; v.swingStart = S.t;
    v.azimuth = Math.atan2(v.cam.position.x - c.target.x, v.cam.position.z - c.target.z);
    c.addEventListener('start', () => { v.swing = 0; c.autoRotate = false; v.fly = null; });
    v.el.style.touchAction = v.opts.passive ? 'auto' : v.opts.wheel ? 'none' : 'pan-y';
    v.controls = c; v.slid = null; v.home = { fov: cfg.fov, p: v.cam.position.clone(), t: c.target.clone() };
    v.S = S;
    // Hidden until the first frame places them, so they never flash in the corner.
    v.labels.innerHTML = S.labels.map(l => `<span style="visibility:hidden"${l.href ? ` data-href="${l.href}" class="pin"` : ''}>${l.t}</span>`).join('');
    v.labelEls = [...v.labels.children]; v.spots = []; v.hot = -1;
    v.labelEls.forEach(el => {
      if (!el.dataset.href) return;
      el.addEventListener('pointerdown', e => e.stopPropagation());
      // Hold the auto-rotation while the pointer is on a pin, so the target does not slide away.
      el.addEventListener('pointerenter', () => { v.hold = true; });
      el.addEventListener('pointerleave', () => { v.hold = false; });
      el.addEventListener('click', () => v.opts.onPick ? v.opts.onPick(el.dataset.href) : (location.href = 'map.html#' + el.dataset.href));
    });
    // A cached city may have been left mid close-up with its pins hidden.
    v.labels.classList.remove('close'); if (S.pins) S.pins.visible = true;
    S.choose?.(marked);
    if (v.load && !gone) v.load.hidden = true; v.state = 'ready';
    if (v.mist) { v.mist.open = true; v.mist.from = v.mist.veil; }
    if (S.flys) { v.controls.minDistance = 40; v.controls.maxDistance = 40000; }
    if (S.dist) [v.controls.minDistance, v.controls.maxDistance] = S.dist;
    v.opts.onReady?.(v); v.opts.onScene?.(S.key);
    if (!fogWarm && !v.opts.passive) { fogWarm = true; setTimeout(() => idle(() => { renderer.compile(fogS, mixC); renderer.compile(layS, mixC); renderer.compile(glareS, mixC); }), 1500); }
    if (S.flys) soonPaint();
    if (!skyWarm) setTimeout(() => idle(warmSky), 600);
    if (v.pin) { const id = v.pin; v.pin = null; if (S.flys) flyToEvent(v, id); }
  }

  // The facade atlas (facades.js) is painted the first time a scene's buildings need it, a seventh of a second
  // inside the scene's build, and sent to the GPU in its first frame. With the map on screen and idle, do both
  // ahead, in three separate moments, so the flight into the first scene does not carry them.
  let painted = false, fogWarm = false;
  const idle = f => setTimeout(() => hush() ? idle(f) : window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : f(), 400);
  function soonPaint() {
    if (painted || !K.facades?.init) return; painted = true;
    setTimeout(() => idle(() => { const A = K.facades.init(); idle(() => { renderer.initTexture(A.albedo); idle(() => renderer.initTexture(A.data)); }); }), 1200);
  }
  // Scenes in progress, shared so a view that switches away and back never builds the same scene twice.
  const building = new Map();
  function produce(key) {
    if (built.has(key)) return Promise.resolve(built.get(key));
    if (!building.has(key)) building.set(key, (key === 'today' ? buildToday() : buildScene(key))
      .then(async S => { S.key = key; S.org = new T.Vector3(...ground(key, S.at)); if (STILL && key !== 'today' && (S.still ?? SC[key].still) != null) await freeze(S); built.set(key, S); evict(key); redraw(); return S; })
      .finally(() => building.delete(key)));
    return building.get(key);
  }
  async function build(v) {
    v.state = 'loading'; const key = v.key; v.opts.onScene?.(key);
    try {
      // With nothing on screen yet, the sky's and the screen effects' programs start now, beside the download.
      if (!live()) { try { warmSky(); first.push(passes()); } catch (e) { console.warn(e); } }
      const S = await produce(key);
      while (first.length && v.key === key && v.state === 'loading') { if (!first[0] || first[0].done()) { const q = first.shift(); q && q.end(); } else await new Promise(r => setTimeout(r, 30)); }
      if (v.key === key && v.state === 'loading') {
        // Everything the scene will draw, also what its story reveals later, is drawn once behind the
        // cloud: nothing is left to build in the first frame or in the middle of the story.
        try {
          dress(S); let base = await drained();   // how long the GPU takes to answer when it was given nothing
          prime(S, 1);   // starts the programs on the driver's threads, where it can
          // (asked every few milliseconds: the driver links a scene's programs in a fifth of a second when it is given them all)
          while (S.warm && S.warm.kick && !(S.warm.kick.step(12) && S.warm.kick.done()) && v.key === key && v.state === 'loading') await new Promise(r => setTimeout(r, 6));
          // First draws, as many at a time as the GPU keeps up with: twice as many while it answers as fast as when idle,
          // half as many (not one: a busy machine answers late whatever it was given) when it falls behind.
          while (!S.drawn && v.key === key && v.state === 'loading') {
            prime(S, LOAD); const t = await drained(), w = S.warm; base = Math.min(base, t);
            if (w) w.solos = t - base < 14 ? Math.min(32, w.solos * 2) : t - base > 40 ? Math.max(2, w.solos >> 1) : w.solos;
          }
        } catch (e) { console.warn(e); if (S.warm) unprime(S); }
        // the cloud closes first (half a second of frames; if the page draws none, the scene does not wait for them)
        for (const t0 = performance.now(); v.mist && v.mist.veil < 1 && !document.hidden && v.key === key && v.state === 'loading' && performance.now() - t0 < 3000;) await new Promise(r => setTimeout(r, 16));
        if (v.key !== key || v.state !== 'loading') return;
        finish(v, S);
      }
    } catch (e) {
      if (v.key !== key) return;
      console.error(e); lost(v);
    }
  }
  function lost(v) { if (v.load) { v.load.hidden = false; v.load.classList.add('failed'); v.load.textContent = 'This view could not load.'; } v.state = 'error'; redraw(2); }
  // Long work lets a frame through every few milliseconds while a view is drawing.
  const live = () => views.some(v => v.trip || v.state === 'ready');
  // While a view waits in its cloud the page is alive too (the cloud drifts, the timeline scrolls, buttons
  // press): long work then lets it draw every LOAD ms, giving way only for as long as the page needs.
  const waiting = () => views.some(v => v.state === 'loading'), LOAD = 24;
  // (a message, not a timer: nested timers wait 4 ms each, and a second each in a tab left in the background)
  const post = new MessageChannel(), posted = []; post.port1.onmessage = () => { const r = posted.shift(); r && r(); };
  const gap = () => new Promise(r => { posted.push(r); post.port2.postMessage(0); });
  // Resolves, with the milliseconds it took, once the GPU has done what it was given. The first draw with a program
  // can take it a while, and a call made meanwhile (an upload, a new buffer) holds the page until it is through.
  async function drained() {
    const gl = renderer.getContext(), t0 = performance.now(), ms = () => performance.now() - t0;
    if (!gl.fenceSync || document.hidden) { await gap(); return 0; }
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    do await (ms() < 3 ? gap() : new Promise(r => setTimeout(r, 2))); while (!gl.isContextLost() && !document.hidden && ms() < 20000 && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED);
    gl.deleteSync(f); return ms();
  }
  // While the front page opens into the globe (swoop, below), or the cloud parts from a scene, nothing is built behind it:
  // the picture has every frame to itself.
  // On the way from one viewpoint to another of the same finished scene, in the open or in the cloud: no other scene is made or drawn
  // meanwhile. A viewpoint that has to be built is not 'ready' until it is, so its own making is never held up.
  const stroll = v => !!(v.fly?.quiet || v.points && v.mist && v.state === 'ready');
  const hush = () => views.some(v => v.swoop || v.mist?.open || stroll(v)), hushed = async () => { for (const t0 = performance.now(); hush() && performance.now() - t0 < 10000;) await new Promise(r => setTimeout(r, 80)); };   // (a swoop takes 4 s and a parting 2: ten mean the page has stopped drawing)
  // beat: when a builder last gave a sign of life (a slice, a breath, bytes arriving). A wait for someone else's work
  // ends when that work has gone quiet for too long: unless(p, ms, what) is p, or an error after ms without a beat.
  let breath = 0, beat = 0;
  const unless = (p, ms, what) => new Promise((ok, no) => {
    const t0 = performance.now(), id = setInterval(() => { if (performance.now() - Math.max(t0, beat, K.data.beat) > ms) { clearInterval(id); no(Object.assign(new Error(what + ': nothing for ' + ms / 1000 + ' s'), { stalled: true })); } }, 500);
    Promise.resolve(p).then(ok, no).finally(() => clearInterval(id));
  });
  K.breathe = async () => {
    beat = performance.now();
    if (hush()) await hushed();
    if (!live()) { if (waiting() && performance.now() - breath > LOAD) { await gap(); breath = performance.now(); } return; }
    if (performance.now() - breath < 4) return;
    await new Promise(r => { const t = setTimeout(r, 50); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
    breath = performance.now();
  };
  // Builds in slices. A builder that awaits K.slice() at its seams lets a frame through once it has had its share of
  // this one (SLICE ms), whenever something is on screen; with nothing on screen it runs straight through.
  // K.steps(it) runs a generator (lib.js K.realCityParts, scenes.js base) the same way, slicing between its steps.
  const SLICE = 8; let sliceT = 0;
  K.slice = force => {   // force: a frame now, whatever is left of this one's share
    beat = performance.now();
    if (hush()) return hushed().then(() => { sliceT = performance.now(); });
    if (!live()) return waiting() && performance.now() - sliceT > LOAD ? gap().then(() => { sliceT = performance.now(); }) : undefined;
    if (!force && performance.now() - sliceT < SLICE) return;
    return new Promise(r => { const t = setTimeout(go, 50); function go() { clearTimeout(t); sliceT = performance.now(); r(); } requestAnimationFrame(go); });
  };
  K.steps = async it => { let r; while (!(r = it.next()).done) await K.slice(); return r.value; };
  const calm = () => new Promise(r => {
    const t0 = performance.now();
    (function wait() { if (!views.some(v => v.trip && v.trip.leg && v.trip.speed > .15) || performance.now() - t0 > 5000) r(); else setTimeout(wait, 30); })();
  });
  let builder = Promise.resolve();
  // Scenes whose signs are painted, once, in the page's own fonts (pages/fonts.js): they wait for them, a few seconds at most.
  const LETTERED = new Set(['expo', 'coney', 'grc', 'ultron']);
  async function buildScene(key) {
    await Promise.all([need(key), LETTERED.has(key) && window.FONTS?.shown]);
    const def = SC[key];
    if (!def) throw new Error('No scene ' + key);
    // The shared city (city.js): the detail tiles around the scene's origin, cached across scenes.
    // A scene that is not in the city (def.bare) has no tiles to wait for.
    // (tiles that stop arriving for half a minute are not coming: the view says it could not load, instead of waiting for good)
    const D = def.bare ? { b: [], c: def.at, r: def.r } : await unless(K.city.scene(def, key, () => { beat = performance.now(); }), 30000, 'the city round ' + key);
    await new Promise(r => setTimeout(r, 20));
    // A builder that does not slice (a plain function) runs in one piece: hold it until any flight on screen is
    // hovering. The sliced ones (async, scenes.js) start at once and let the flight's frames through.
    if (!(def.sliced ?? def.build.constructor.name === 'AsyncFunction')) await calm();
    // One builder at a time: a sliced one leaves the page between its steps, and builders share state of their own.
    const turn = builder; let done; builder = new Promise(r => { done = r; });
    // (a builder ahead that has not moved for half a minute is taken for lost: this scene does not wait behind it for good)
    beat = performance.now(); await unless(turn, 30000, 'the builder ahead of ' + key).catch(e => console.warn(e.message));
    const S = K.ctx({ seed: key.length * 31, cam: null });
    S.at = D.c; const t0 = performance.now();
    // The city around the scene (city.js) reads what the builder leaves (its fog, its options): it waits for this.
    let built; S.built = new Promise(r => { built = r; });
    K.surface?.open();   // its own set of finishes (surfaces.js)
    try {
      await def.build(S, D);
    } catch (error) {
      // Event details are added after the neighborhood. Keep that usable
      // if a landmark builder fails before the scene supplies its camera.
      // (a scene that will not be shown is let go like one that was: its sky, mirrors and entries in the modules' lists)
      if (!S._ix || !S.skyMesh) { try { drop(S); } catch (e) { console.warn(e); } throw error; }
      console.warn('Incomplete scene', key, error);
      const radius = Math.min(D.r, 450);
      S.cam ??= { p: [-.55 * radius, radius, radius], t: [0, 20, 0], fov: 45 };
    } finally {
      // the street trees round the spot the scene looks from, in the detail of that distance (nature.js)
      try { if (S.cam?.p && S.scene && K.nature?.refine) K.nature.refine(S.scene, S.cam.p); } catch (error) { console.warn('Trees not refined', key, error); }
      K.surface?.close(); window.PEOPLE?.drop?.(); done(); built(); }   // (the heads and hands made for it are in its own meshes now)
    window.OPENINGS?.apply(S, key);   // it opens further back than the shot it was built for (openings.js)
    S.ms = { build: performance.now() - t0 };
    // The far ground closes the horizon before the scene shows; the rest of the city is built
    // tile by tile once the scene is on screen (two frames from now).
    if (S.cityFirst) await Promise.race([S.cityFirst, new Promise(r => setTimeout(r, 500))]);
    if (S.cityGo) { const go = S.cityGo; requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 700); }
    return S;
  }

  // ---------- one world: flights between the whole-city map and the scenes
  // Most scenes are places in the same city. A scene is built around its own origin; S.org is that origin on
  // the map, so one camera pose (kept in map metres) can be handed from the map to a scene and back.
  const MAP0 = { c: [40.7128, -74.0060] };
  const whereIs = key => { const def = SC[key]; return key === 'today' ? MAP0.c : def && (def.at || K.city.SCENES[def.data]) || EV_LL[key]; };
  // New York is one map; every place outside it has a map of its own, with its scene at the middle, and the globe
  // has the world's. A pose belongs to one of them (zone), and is given afresh when a flight changes from one to another.
  const zone = key => key === 'world' ? key : SC[key] && SC[key].away ? key : 'nyc';
  const ground = (key, at) => { at = at || whereIs(key); return key === 'today' || !at || zone(key) !== 'nyc' ? [0, 0, 0] : [K.ll(MAP0, at[0], at[1])[0], 0, K.ll(MAP0, at[0], at[1])[1]]; };
  // A pose is a point looked at (q), and the camera's distance, elevation and bearing from it.
  const pose = (p, q, fov) => { const o = p.clone().sub(q), d = o.length() || 1; return { q: q.clone(), d, el: Math.asin(T.MathUtils.clamp(o.y / d, -1, 1)), az: Math.atan2(o.x, o.z), fov }; };
  const shot = (f, S) => pose(new T.Vector3(...f.p).add(S.org), new T.Vector3(...f.t).add(S.org), f.fov);
  const eye = (a, out) => out.set(Math.sin(a.az) * Math.cos(a.el), Math.sin(a.el), Math.cos(a.az) * Math.cos(a.el)).multiplyScalar(a.d).add(a.q);
  // Above a scene, on the bearing of its opening shot: where the map hands over to it.
  const hover = S => { const h = shot(S.cam, S); h.d = T.MathUtils.clamp(h.d * 2, 600, 1200); h.el = Math.max(h.el, .62); h.fov = 40; return h; };
  const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  // The way to a world that is not this one, if it has one of its own. Two worlds on the same way are reached one from the other, not by the Earth.
  const via = key => SC[key]?.via, incurs = key => !!SC[key]?.beyond && !via(key), straight = (a, b) => a !== b && !!via(a) && via(a) === via(b);
  // Where such a way lets go of the camera: before the scene's own opening view, a little further off.
  const mouth = S => { if (S.approach) return dive(S, S.approach.at = 0); const h = shot(S.cam, S); h.d *= 1.3; return h; };
  // A scene may bring its own way in from there, S.approach = { dur, back, pose(k), show(k) }: from space (k = 0) to its opening view (k = 1), one pose
  // for each k (in the scene's own measures), and what is to be seen at it. Leaving, it is flown backwards in `back` seconds. S.approach.at: where it stands.
  const dive = (S, k) => { const A = S.approach, h = A.pose(k); A.at = k; A.show?.(k); return { ...h, q: h.q.clone().add(S.org) }; };
  function diving(S, here, to) {
    const A = S.approach, k0 = A.at ?? 1;
    return { a: { ...here, q: here.q.clone() }, b: here, k: 0, way: S, k0, k1: to, rise: 0, dur: Math.max(.3, (to ? A.dur : A.back || A.dur * .55) * Math.abs(to - k0)), last: !!to };
  }
  // On the globe: straight above a scene's place (above New York for any scene there). A bearing there is a longitude and
  // an elevation a latitude.
  // (from: the pose a flight is in. A way that starts from no place on the Earth starts from its island, core/world.js.)
  const afar = key => !!via(key) && !window.GATES?.[via(key)]?.at;
  const GLOBE = 1000, above = (key, from) => { if (afar(key)) { const W = built.get('world'); if (W?.island) return W.island(from); } const [la, lo] = zone(key) === 'nyc' ? MAP0.c : whereIs(key); return { q: new T.Vector3(), d: GLOBE * (via(key) === 'jump' ? 1.5 : 1.16), el: la * Math.PI / 180, az: lo * Math.PI / 180, fov: 36 }; };
  // On the ground: where a flight to or from the globe takes hold of a scene or of the map.
  const aloft = S => { if (S.key === 'today') return { ...shot(S.cam, S), d: 36000, el: 1.2 }; const h = hover(S); h.d *= 1.8; return h; };
  function leg(a, b, dur, last) {
    const run = Math.hypot(b.q.x - a.q.x, b.q.z - a.q.z);
    const size = Math.max(Math.abs(Math.log(b.d / a.d)) / 1.6, run / (a.d + b.d) * 1.2, Math.abs(turn(b.az - a.az)) / 1.6, Math.abs(b.el - a.el) / .9);
    // A long crossing climbs on the way, so the city passes under the camera instead of through it.
    return { a: { ...a, q: a.q.clone() }, b, k: 0, last, dur: dur * T.MathUtils.clamp(size, .2, 1) + Math.min(1.2, run / 9000), rise: Math.max(0, .45 * run - Math.max(a.d, b.d)) };
  }
  function along(g, k, out) {
    if (g.way) {   // the scene's own way; from wherever the camera was, it is taken up over the first part
      const p = dive(g.way, g.k0 + (g.k1 - g.k0) * k), w = smooth(k, 0, .35), a = g.a;
      out.q.lerpVectors(a.q, p.q, w); out.d = Math.exp(T.MathUtils.lerp(Math.log(a.d), Math.log(p.d), w)); out.el = T.MathUtils.lerp(a.el, p.el, w); out.az = a.az + turn(p.az - a.az) * w; out.fov = T.MathUtils.lerp(a.fov, p.fov, w); return;
    }
    const a = g.a, b = g.b, hump = Math.sin(Math.PI * k);
    out.q.lerpVectors(a.q, b.q, k);
    // Over the globe it is the height that grows or shrinks evenly, not the distance from the middle of the Earth.
    const base = g.globe ? GLOBE : 0;
    out.d = base + Math.exp(T.MathUtils.lerp(Math.log(a.d - base), Math.log(b.d - base), k)) + g.rise * hump;
    // Coming down, it is over the place well before it reaches the cloud; going up, it leaves the place late.
    const turned = !g.globe || Math.abs(Math.log((a.d - base) / (b.d - base))) < 1 ? k : b.d < a.d ? 1 - (1 - k) ** 2.6 : k ** 2.6;
    out.el = T.MathUtils.lerp(a.el, b.el, turned) + (g.rise && !g.globe ? .12 * hump : 0);
    out.az = a.az + turn(b.az - a.az) * turned;
    out.fov = T.MathUtils.lerp(a.fov, b.fov, k);
  }
  // Between the ground and the globe the camera goes through the cloud: a leg that ends in it (g.into) thickens to
  // white, the picture changes hands in there, and the next leg (g.from) comes out on the other side. If the next
  // scene is not ready, the flight stays in the cloud until it is. veil: 0 clear, 1 nothing but cloud.
  const smooth = T.MathUtils.smoothstep;
  function clouds(tr, dt) {
    const g = tr.leg, want = !g ? (tr.cloud ? 1 : 0) : g.way ? Math.max(g.into ? smooth(g.k, .72, .97) : 0, g.from ? 1 - smooth(g.k, .01, .14) : 0) : g.from && g.into ? Math.max(smooth(g.k, .72, .97), 1 - smooth(g.k, .02, .28)) : Math.max(g.into ? smooth(g.k, .42, .95) : 0, g.from ? 1 - smooth(g.k, .05, .62) : 0);
    const v = tr.veil || 0, most = dt / .4;
    // Which way the picture goes through: settled while nothing of it shows yet.
    if (v < .02 || tr.skin === undefined) tr.skin = zone(tr.S.key) === zone(tr.to) ? null : via(tr.S.key === 'world' ? tr.to : tr.S.key) || null;
    tr.opens = !!g?.from && (!g.into || g.k < .5);
    const way = wayOf(tr);
    if (!way || v < .02) { tr.within = tr.burst = 0; tr.near_ = false; }
    else if (v >= .99 && !tr.opens) { tr.within += dt; if (tr.near_ && tr.within > way.stay[tr.S.key === 'world' || straight(tr.S.key, tr.to) ? 0 : 1]) tr.burst = Math.min(1, tr.burst + dt / way.land); } tr.veil = v + T.MathUtils.clamp(want - v, -most, most);
    // How it streams past: out of the middle on the way down, into it on the way up. By day white, by night slate.
    const up = tr.S.key === 'world' ? !!(g && g.from && tr.to === 'world') || !!(tr.up && !tr.near) : zone(tr.S.key) !== zone(tr.to);
    tr.flow = (tr.flow || 0) + dt * (up && !tr.skin ? -1 : 1) * (g ? .55 : .3);
    const S = built.get(tr.S.key === 'world' ? tr.to : tr.S.key), day = S && S._w && S._w.state ? S._w.state.day ?? 1 : 1;
    tr.day = tr.day == null ? day : tr.day + (day - tr.day) * (1 - Math.exp(-dt * 4));
  }
  // Nothing but cloud: the picture can change hands. Asked only once the next picture can be drawn. A way off the Earth takes its time,
  // and shows its far end first (core/crossings.js).
  const inside = tr => { if (!tr.cloud) return true; if (tr.veil < .99) return false; if (!wayOf(tr)) return true; tr.near_ = true; return tr.burst >= 1; };
  const wayOf = tr => tr.skin ? window.CROSSINGS?.[tr.skin] : null;
  // The map's clock runs to the hour of the scene it is flying to (look.js), and back to its own.
  function clock(M, S, dur) {
    const L = window.LOOK || K.look; if (!L || !L.setTime || !M || !M._w) return;
    M._w0 = M._w0 || { t: M._w.t, wx: { ...M._w.wx }, when: M._w.when };
    const w = S ? S._w : M._w0; if (w) L.setTime(w.t, { ...w.wx }, dur, M, w.when.b || w.when);   // to its hour, under its own place's sky on its own date
  }
  // Fly a view to another scene (or to the map, key 'today'; o.pin: end over that event's pin).
  // Nothing is cut: the camera lifts out of the scene it is in, the map takes over at the same pose,
  // crosses the city, and the destination fades in around the camera as it comes down.
  function travel(v, key, o = {}) {
    const cur = v.trip ? v.trip.S : v.state === 'ready' ? v.S : null;
    if (!cur || !cur.org || reduce || !whereIs(key) || !(key === 'today' || SC[key])) {
      show(v, key); v.pin = null;
      if (o.pin) { if (v.state === 'ready') flyToEvent(v, o.pin); else v.pin = o.pin; }
      return;
    }
    if (!v.trip && cur.key === key) { if (o.pin) flyToEvent(v, o.pin); else resetView(v); return; }
    const at = v.trip ? v.trip.pose : pose(v.cam.position.clone().add(cur.org), v.controls.target.clone().add(cur.org), v.cam.fov);
    const a = ground(cur.key, cur.at), b = ground(key);
    const was = v.trip || v.mist; v.mist = v.past = null; v.labels.style.opacity = '';   // off again before the cloud has parted: it goes on from there
    v.controls?.dispose(); v.controls = null; v.S = null; v.home = null; v.fly = null; v.swing = 0; v.hold = false; v.pin = null;
    v.labels.innerHTML = ''; v.labelEls = []; v.spots = []; v.hot = -1; v.hold = false; v.key = key; v.state = 'trip';
    if (v.load) v.load.hidden = true;
    v.trip = { to: key, pin: o.pin, S: cur, pose: at, leg: null, speed: v.trip ? v.trip.speed : 0, fade: v.trip ? v.trip.fade : null, veil: was ? was.veil : 0, flow: was ? was.flow : 0, day: was ? was.day : null, cams: v.trip ? v.trip.cams : new Map(), wait: 0,
      far: zone(cur.key) !== zone(key), direct: key !== 'today' && cur.key !== 'today' && Math.hypot(a[0] - b[0], a[2] - b[2]) < 1500, clock: cur.key === 'today' && key !== 'today' && zone(key) === 'nyc' };
    // (a scene that failed in flight is tried once more from the cloud; not one whose files stopped arriving, which would wait as long again)
    const fail = e => { if (v.trip && v.trip.to === key) { console.error(e); show(v, key); if (e && e.stalled) lost(v); } };
    if (!built.has(key)) produce(key).catch(fail);
    const by = v.trip.far ? 'world' : 'today';
    if (!straight(cur.key, key) && key !== by && cur.key !== by && (v.trip.far || !v.trip.direct) && !built.has(by)) produce(by).catch(fail);
  }
  // Build a scene ahead of the flight that will need it.
  // With `ready`, its first frames are also drawn out of sight, a few milliseconds a frame, while nothing is
  // flying (map.js asks for this when the pointer rests on an event).
  let eager = null, guessed = false, line = [];   // guessed: from the line below, not from the pointer
  function warm(key, ready, guess) { if (!SC[key]) return; if (ready) { eager = key; guessed = !!guess; } if (!built.has(key)) produce(key).catch(() => {}); }
  // The scenes likely to be asked for next (map.js: the next and previous events), made ready one after the other
  // while a scene is being looked at and nothing else is going on. A new list replaces what is left of the old one.
  // Not for the performance check (?bench=1): it counts what one scene draws, and another one's making would be in the count.
  const ALONE = /[?&]bench=1/.test(location.search);
  function next(keys) { line = ALONE ? [] : keys.filter(k => SC[k]); }
  let touched = 0; for (const e of ['pointerdown', 'pointermove', 'wheel']) addEventListener(e, () => { touched = performance.now(); }, { passive: true });
  function queue() {
    // (not while a view is still coming in either: its cloud parting, the rest of its city on the way. The next scene's
    // files were being run, and its build begun, in the frames the scene on screen was first seen through.)
    if (eager || !line.length || document.hidden || staging.some(w => views.some(v => v.S === w.S)) || building.size || performance.now() - touched < 250 || views.some(v => v.trip || v.state === 'loading' || v.mist || v.on && missing(v))) return;
    const k = line[0], S = built.get(k);
    if (S && (S.drawn || S.costly)) line.shift(); else warm(k, true, true);
  }
  // Hand the picture to another scene at the same pose; the old one fades out over it.
  // Between the globe and the ground the new one is given a pose of its own (to); that is always out of sight.
  function swap(v, S, to) {
    const tr = v.trip, old = tr.S;
    tr.fade = tr.cloud || to ? null : { S: old, k: 0 }; tr.S = S;   // in the cloud, or in the light of an incursion, there is nothing to fade
    tr.out = tr.cloud; tr.cloud = false; v.opts.onScene?.(S.key);
    if (to) tr.pose = to;
    window.LOOK?.finish?.(S, S.key);
    if (S.key === 'today') { clock(S, old, 0); if (tr.to === 'today') clock(S, null, 2.5); else tr.clock = true; }
  }
  // A scene's first frame is its slowest by far: every program compiled, every buffer and texture sent, seconds
  // in all. Do that work out of sight a few objects at a time, a few milliseconds a frame, while the camera
  // is still flying; the scene is handed the picture only once it can be drawn without a stall.
  // A scene's small lights keep their number. three builds every lit program for the exact count of lights
  // in view, so a lamp or a fire switched on in the middle of a story rebuilt them all (seconds, on a cold
  // cache). Each point and spot light is stood in for by one at the scene root that is always counted and
  // follows the original's place, colour and strength: zero while the original or a group above it is hidden.
  function steady(S) {
    const found = [];
    S.scene.traverse(o => { if (o.isLight && (o.isPointLight || o.isSpotLight) && !o.castShadow) found.push(o); });
    if (!found.length) return;
    S.lamps = S.lamps || [];
    for (const o of found) {
      const t = new o.constructor(); t.userData.twin = true; t.matrixAutoUpdate = false; S.scene.add(t);
      if (o.isSpotLight) { t.target.matrixAutoUpdate = false; S.scene.add(t.target); }
      o.isLight = false; S.lamps.push([o, t]);
    }
    lamps(S);
  }
  function lamps(S) {
    if (!S.lamps) return;
    for (const [o, t] of S.lamps) {
      let on = true; for (let p = o; p; p = p.parent) if (!p.visible) { on = false; break; }
      t.intensity = on ? o.intensity : 0;
      if (!on) continue;
      t.color.copy(o.color); t.distance = o.distance; t.decay = o.decay;
      o.updateWorldMatrix(true, false); t.matrix.copy(o.matrixWorld); t.matrixWorldNeedsUpdate = true;
      if (o.isSpotLight) { t.angle = o.angle; t.penumbra = o.penumbra; o.target.updateWorldMatrix(true, false); t.target.matrix.copy(o.target.matrixWorld); t.target.matrixWorldNeedsUpdate = true; }
    }
  }
  let primeRT = null;
  const cam0 = S => { const cam = new T.PerspectiveCamera(50, 1, S.near || 1, S.far || 9000), h = S.flys ? shot(S.cam, S) : hover(S); eye(h, cam.position).sub(S.org); cam.lookAt(aim.copy(h.q).sub(S.org)); cam.updateProjectionMatrix(); return cam; };
  // Compiling a program blocks the page for as long as the driver takes (a quarter second each on Direct3D
  // with a cold cache, a hundred programs a scene). Where the browser can compile on its own threads
  // (KHR_parallel_shader_compile), every program of a new scene is started there first: three is asked to
  // compile the scene while the questions it would block on are answered at once, the driver is polled until
  // all are built, and those stand-in programs are dropped. The real ones, built next by prime(), are then
  // the same sources again and come from the browser's program cache.
  // The programs started here are the real ones, not stand-ins: three r147 waits on a program twice, when it
  // checks it for errors (skipped here) and when it reads its uniforms (answered here with none). Once the
  // driver has linked them all, the materials are told to read their uniforms again when first drawn, which
  // no longer waits. No browser program cache is relied on (it missed for most programs during a flight).
  const NOU = { seq: [], map: {} };
  // quiet(run, roots): run() asks three for programs (renderer.compile) without drawing; they are started on the
  // driver's threads and the materials under roots read their uniforms again when first drawn. Returns
  // { done(), end() } to poll, or null when nothing was started (or the browser cannot compile on its own threads).
  const parallel = () => !/[?&]ahead=0/.test(location.search) && renderer.getContext().getExtension('KHR_parallel_shader_compile');
  // Programs quiet() started whose link may still be running. A later quiet() answers for them too: a material
  // that meets one of them again (another object, another part of the scene) does not wait on it either.
  const pend = new Set();
  // How many of them the driver is still building. Kept low: a frame that needs a program of its own (the flight
  // drawing something new) waits behind every one queued before it.
  const inflight = () => { const gl = renderer.getContext(), ext = parallel(); let n = 0; if (ext) for (const p of pend) if (!p.program || gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)) pend.delete(p); else n++; return n; };
  // With nothing on screen but the cloud no frame can need a program of its own: all of them at once.
  const QUEUE = 4, queued = () => !live() ? 64 : views.some(v => v.trip && !v.trip.leg) ? 12 : views.some(v => v.trip) ? 8 : QUEUE;   // more at once while someone waits
  function quiet(run, roots) {
    const gl = renderer.getContext(), ext = parallel();
    if (!ext) return null;
    for (const p of pend) if (!p.program || gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)) pend.delete(p);
    const list = renderer.info.programs, made = [], check = renderer.debug.checkShaderErrors;
    const held = [...pend].map(p => [p, p.getUniforms]);
    for (const [p] of held) p.getUniforms = () => NOU;
    list.push = function (p) { made.push([p, p.getUniforms]); p.getUniforms = () => NOU; return Array.prototype.push.call(this, p); };
    renderer.debug.checkShaderErrors = false;
    try { run(); } catch (e) { console.warn(e); }
    renderer.debug.checkShaderErrors = check; delete list.push;
    for (const [p, real] of made.concat(held)) p.getUniforms = real;
    for (const [p] of made) pend.add(p);
    const P = renderer.properties, stub = new Set(made.concat(held).map(m => m[0])), seen = new Set();
    for (const r of roots) r.traverse(o => { for (const m of [].concat(o.material || [], o.customDepthMaterial || [], o.customDistanceMaterial || [])) if (m && !seen.has(m)) { seen.add(m); const q = P.get(m); if (stub.has(q.currentProgram)) { q.currentProgram = null; q.uniformsList = null; q.__version = -1; } } });
    if (!made.length) return null;
    const t0 = performance.now();
    return {
      n: made.length, progs: made.map(m => m[0]),
      done: () => performance.now() - t0 > 20000 || made.every(([p]) => !p.program || gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)),
      // The errors three would have reported, now that asking no longer waits.
      end: () => { if (check) for (const [p] of made) if (p.program && gl.getProgramParameter(p.program, gl.LINK_STATUS) === false) console.error('THREE.WebGLProgram: Shader Error', p.name, gl.getProgramInfoLog(p.program)); },
    };
  }
  // Compiles S as drawn (its lights, fog, target and shadow passes) but only for the objects in `objs`: three's
  // compile visits every object with a material, so the others lend theirs out for the moment.
  // Glass that transmits (MeshPhysicalMaterial.transmission) has three draw the opaque objects once more first, into
  // a plain linear target with no tone mapping: in a scene with any, they need that program too.
  let glassRT = null;
  const clear = m => m && !m.transparent && !(m.transmission > 0);
  // Materials clipped by their own planes are left to prime()'s passes: three works out their clipping only as it
  // draws, so a compile would build them a variant no frame uses.
  const clipped = o => [].concat(o.material || []).some(m => m && m.clippingPlanes && m.clippingPlanes.length);
  function compileOnly(S, cam, objs) {
    const keep = new Set(objs.filter(o => !clipped(o))), lent = [];
    S.scene.traverse(o => { if (o.material && !keep.has(o)) { lent.push([o, o.material]); o.material = null; } });
    try {
      const post = aside(S);
      try { renderer.compile(S.scene, cam); } finally { if (post) { renderer.setRenderTarget(null); renderer.toneMapping = post.tone; } }
      if (S._glassy === undefined) { S._glassy = false; for (const [, m] of lent.concat(objs.map(o => [o, o.material]))) if ([].concat(m || []).some(x => x && x.transmission > 0)) S._glassy = true; }
      if (S._glassy) {
        const more = []; for (const o of objs) if (![].concat(o.material || []).every(clear)) { more.push([o, o.material]); o.material = null; }
        if (!glassRT) glassRT = new T.WebGLRenderTarget(1, 1);
        renderer.setRenderTarget(glassRT);
        try { renderer.compile(S.scene, cam); } finally { renderer.setRenderTarget(null); for (const [o, m] of more) o.material = m; }
      }
      shade(S, cam);
    } finally { for (const [o, m] of lent) o.material = m; }
  }
  // ahead(S, cam, objs): the programs for every object of S, started a few objects at a time (step(ms) does a
  // frame's share), then polled. Returns { step, done, end } or null.
  // Then, once linked, each program's uniforms are read (three asks the driver for them on first use, a call per
  // uniform), a few programs a frame, so the first frames that draw with them do not.
  function readUniforms(progs, ms, force) {
    const gl = renderer.getContext(), ext = parallel(), t = performance.now();
    while (progs.length && performance.now() - t < ms) {
      const p = progs[0];
      if (!force && p.program && !gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)) return false;
      progs.shift(); if (p.program && p.usedTimes > 0) try { p.getUniforms(); } catch (e) { console.warn(e); }
    }
    return !progs.length;
  }
  function ahead(S, cam, all) {
    if (!parallel()) return null;
    // One object for each program three would tell apart (WebGLPrograms.getParameters: the material, and what it
    // looks at in the object); the thousands that repeat them have nothing to compile.
    const met = new Set(), objs = all.filter(o => {
      const g = o.geometry, a = g ? g.attributes : {}, mo = g ? g.morphAttributes : {};
      const k = [[].concat(o.material || []).map(m => m && m.uuid).join('+'), o.type, o.isInstancedMesh, !!o.instanceColor, o.isSkinnedMesh, o.receiveShadow, !!a.tangent, a.color ? a.color.itemSize : 0, !!a.uv2, (mo.position || []).length, (mo.normal || []).length, (mo.color || []).length, !!o.customDepthMaterial].join();
      return !met.has(k) && met.add(k);
    });
    let i = 0, n = 16, made = 0; const qs = [], read = [], seen = new Set(), t0 = performance.now();
    return {
      step(ms) {
        const t = performance.now();
        while (i < objs.length && performance.now() - t < ms) {
          const busy = inflight(), room = queued(); if (busy >= room) return false;
          // Objects with materials met before cost little; a new material is a new program or two: only as many
          // of those as the queue has room for.
          let j = i, fresh = 0;
          while (j < objs.length && j - i < n) {
            const ms2 = [].concat(objs[j].material || []), nu = ms2.some(m => m && !seen.has(m));
            if (nu && fresh >= room - busy) break;
            if (nu) fresh++; for (const m of ms2) if (m) seen.add(m); j++;
          }
          if (j === i) j = i + 1;
          const part = objs.slice(i, j), t1 = performance.now(); i = j;
          const q = quiet(() => compileOnly(S, cam, part), [S.scene]);
          if (q) { qs.push(q); made += q.n; read.push(...q.progs); }
          // a step costs much the same for one object as for many: smaller ones only take longer. Under the cloud a step
          // may take as long as any other work there (LOAD).
          const dt = performance.now() - t1, slack = live() ? 1 : 4; n = dt < 2 * slack ? Math.min(2048, n * 2) : dt > 5 * slack ? Math.max(16, n >> 1) : n;
        }
        if (i < objs.length) return false;
        return readUniforms(read, Math.max(1, ms - (performance.now() - t)), performance.now() - t0 > 20000);
      },
      done: () => i >= objs.length && !read.length && qs.every(q => q.done()),
      end: () => { for (const q of qs) q.end(); if (S.ms) { S.ms.ahead = Math.round(performance.now() - t0); S.ms.aheadN = made; } },
    };
  }
  // The sky's own programs (sky.js: the cloud march, long to compile, and the reflection sky) are started while
  // the map is idle, so no flight waits on them; sky.js keeps one material per variant holding each program.
  let skyRT = null, skyWarm = false, first = [];
  // The screen effects' programs (look.js), the same way: those of scene S, or with none the usual set.
  function passes(S) {
    if (!window.LOOK?.warm) return null;
    const roots = [];
    if (!skyRT) skyRT = new T.WebGLRenderTarget(1, 1);
    return quiet(() => LOOK.warm((scene, cam, toCanvas) => {
      roots.push(scene); renderer.setRenderTarget(toCanvas ? null : skyRT);
      try { renderer.compile(scene, cam); } finally { renderer.setRenderTarget(null); }
    }, S), roots);
  }
  function warmSky() {
    if (skyWarm || !K.sky?.warm) return; skyWarm = true;
    const roots = [];
    if (!skyRT) skyRT = new T.WebGLRenderTarget(1, 1);
    // The flight's crossfade (mixM below), drawn on screen.
    first.push(quiet(() => renderer.compile(mixS, mixC), [mixS]), quiet(() => K.sky.warm((scene, cam) => {
      roots.push(scene); renderer.setRenderTarget(skyRT);   // both are drawn into plain linear targets
      try { renderer.compile(scene, cam); } finally { renderer.setRenderTarget(null); }
    }), roots));
  }
  // The shadow passes draw every caster with a depth material of their own choosing (three's WebGLShadowMap
  // getDepthMaterial), which renderer.compile never sees. Stand-ins with the same program parameters are
  // compiled here in the same out-of-sight way; three shares a program among materials with equal parameters.
  // The stand-ins live as long as the scene, so their programs are still there when its shadows first need them.
  let shadeRT = null;
  function shade(S, cam) {
    if (!renderer.shadowMap.enabled) return;
    const kinds = new Set(); S.scene.traverse(o => { if (o.isLight && o.castShadow) kinds.add(o.isPointLight ? 'dist' : 'depth'); });
    if (!kinds.size) return;
    const vsm = renderer.shadowMap.type === T.VSMShadowMap, flip = { [T.FrontSide]: T.BackSide, [T.BackSide]: T.FrontSide, [T.DoubleSide]: T.DoubleSide };
    const mats = S._shade || (S._shade = new Map());
    const stand = (m, kind) => {
      const side = m.shadowSide != null ? m.shadowSide : vsm ? m.side : flip[m.side];
      const key = [kind, side, !!m.map, !!m.alphaMap, m.alphaTest > 0, !!m.displacementMap, (m.clippingPlanes || []).length].join();
      let d = mats.get(key);
      if (!d) {
        d = kind === 'dist' ? new T.MeshDistanceMaterial() : new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
        Object.assign(d, { side, map: m.map, alphaMap: m.alphaMap, alphaTest: m.alphaTest, displacementMap: m.displacementMap, clippingPlanes: m.clippingPlanes, clipShadows: m.clipShadows });
        mats.set(key, d);
      }
      return d;
    };
    const fog = S.scene.fog, keep = [];
    if (!shadeRT) shadeRT = new T.WebGLRenderTarget(1, 1);   // a shadow map is a plain target: linear, no tone mapping
    renderer.setRenderTarget(shadeRT); S.scene.fog = null;   // a shadow pass draws with no scene, so no fog
    try {
      for (const kind of kinds) {
        // Every object that casts a shadow, also one hidden for now (prime() shows each in turn); the others
        // lend their materials out, or three would build them a fogless, untoned variant no frame draws with.
        S.scene.traverse(o => {
          if (!o.material) return;
          if (!o.castShadow || !(o.isMesh || o.isLine || o.isPoints)) { keep.push([o, o.material]); o.material = null; return; }
          const c = kind === 'dist' ? o.customDistanceMaterial : o.customDepthMaterial;
          keep.push([o, o.material]); o.material = c || (Array.isArray(o.material) ? o.material.map(m => stand(m, kind)) : stand(o.material, kind));
        });
        renderer.compile(S.scene, cam);
        for (const [o, m] of keep) o.material = m; keep.length = 0;
      }
    } finally {
      for (const [o, m] of keep) o.material = m;
      S.scene.fog = fog; renderer.setRenderTarget(null);
    }
    if (!S._shadeOff) { const off = S.dispose; S._shadeOff = true; S.dispose = function () { for (const m of mats.values()) m.dispose(); mats.clear(); return off ? off.apply(this, arguments) : S.scene.traverse(o => { o.geometry?.dispose(); }); }; }
  }
  // Draw out of sight the way look.js will draw on screen: same kind of target, same colour state.
  function aside(S) {
    renderer.setViewport(0, 0, 64, 64); renderer.setScissor(0, 0, 1, 1); renderer.toneMappingExposure = S.exposure;
    if (!(window.LOOK && LOOK.state.tier === 'full')) return null;
    const own = !!((S._look && S._look.screen) || S.lookScreen), tone = renderer.toneMapping;
    primeRT = LOOK.proxy(); primeRT.isXRRenderTarget = true;
    primeRT.texture.encoding = own ? T.sRGBEncoding : T.LinearEncoding;
    if (own) renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.setRenderTarget(primeRT);
    return { tone };
  }
  // A model added to a scene that is already on screen (a district's full model on the map) is drawn out of
  // sight first, a few milliseconds a frame, and only then shown: K.stage(S, group, done).
  const staging = [];
  K.stage = (S, group, done) => {
    // A scene that has not been looked over yet (prime) takes it in with the rest.
    if (!S.drawn && !S.warm) { done && done(); return; }
    const seen = new Set(), first = [], rest = [];
    group.traverse(o => {
      if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return;
      const key = [].concat(o.material).map(m => m && m.uuid).join() + (o.isInstancedMesh ? 'i' : '');
      o._vis = o.visible; o._fc = o.frustumCulled; o.visible = false; o.frustumCulled = false;
      if (seen.has(key)) rest.push(o); else { seen.add(key); first.push(o); }
    });
    group.visible = false;
    staging.push({ S, group, done, list: first.concat(rest), solo: first.length, i: 0, n: 1, kick: null });
  };
  // The programs a staged model needs, started on the driver's threads and their uniforms read, before its
  // first pass: () => true once ready (or when they cannot be started off the frame).
  function prep(S, objs) {
    const q = quiet(() => compileOnly(S, cam0(S), objs), [S.scene]);
    if (!q) return () => true;
    const read = q.progs.slice(), t0 = performance.now();
    return () => { if (!q.done() || !readUniforms(read, 4, performance.now() - t0 > 20000)) return false; q.end(); return true; };
  }
  function stage(ms) {
    const w = staging[0], S = w.S, t0 = performance.now(), v = views.find(v => v.S === S || (v.trip && v.trip.S === S));
    const cam = v && (v.cam || (v.trip && v.trip.cams.get(S)));
    const end = () => { staging.shift(); for (const o of w.list) { o.visible = o._vis; o.frustumCulled = o._fc; delete o._vis; delete o._fc; } };
    const later = () => { if (staging.length > 1) staging.push(staging.shift()); };
    if (!w.group.parent || S.dropped) { end(); return; }
    // A scene not on screen yet (still being drawn out of sight, or flown towards): wait for it.
    if (!cam || !S.drawn) return later();
    if (!w.kick) w.kick = prep(S, w.list);
    if (!w.kick()) return later();
    // Only the new model and the lights are drawn in these passes.
    let top = w.group; while (top.parent && top.parent !== S.scene) top = top.parent;
    const others = S.scene.children.filter(o => o !== top && o.visible && !o.isLight);
    // and whatever shares a parent with it on the way up (a city tile sits among the tiles before it)
    for (let p = w.group; p.parent && p.parent !== S.scene; p = p.parent) for (const o of p.parent.children) if (o !== p && o.visible && !o.isLight) others.push(o);
    for (const o of others) o.visible = false;
    const chain = []; for (let p = w.group; p && p !== S.scene; p = p.parent) { chain.push([p, p.visible]); p.visible = true; }
    const post = aside(S);
    while (w.i < w.list.length && performance.now() - t0 < ms) {
      const a = w.i, b = a < w.solo ? a + 1 : Math.min(w.list.length, a + w.n), t = performance.now();
      for (let i = a; i < b; i++) w.list[i].visible = true;
      renderer.render(S.scene, cam);
      for (let i = a; i < b; i++) w.list[i].visible = false;
      const dt = performance.now() - t; w.i = b; w.n = dt < 3 ? Math.min(256, w.n * 2) : dt > 9 ? Math.max(1, w.n >> 1) : w.n;
    }
    if (post) { renderer.setRenderTarget(null); renderer.toneMapping = post.tone; }
    for (const [p, vis] of chain) p.visible = vis; for (const o of others) o.visible = true;
    if (w.i >= w.list.length) { end(); w.group.visible = true; S._skips = false; w.done && w.done(); }
  }
  // Late models of a scene prepared for later wait until it is shown: they are no reason to draw. Brings one that
  // can be worked on now to the front, and says whether there is any.
  function stageable() {
    const i = staging.findIndex(w => !w.group.parent || w.S.dropped || w.S.drawn && views.some(v => v.S === w.S || v.trip && v.trip.S === w.S));
    if (i > 0) staging.unshift(staging.splice(i, 1)[0]);
    return i >= 0;
  }
  // Updates registered after a scene froze (a city tile or district that streamed in): run once, at the held moment.
  function late(S) {
    if (!S.ups.length) return false;
    const fs = S.ups; S.ups = [];
    for (const f of fs) { try { f(S.t, 0); } catch (e) { console.warn(e); } S.live.push(f); }
    return true;
  }
  function unprime(S) {
    const w = S.warm; S.warm = null;
    for (const o of w.list.concat(w.glass)) { o.visible = o._vis; o.frustumCulled = o._fc; delete o._fc; delete o._vis; }
    for (const o of w.shut) o.visible = false; for (const o of w.dark) o.visible = true;
  }
  // The pixels of an object's pictures that the GPU has not been sent yet, each picture counted once (w.tex).
  function unsent(w, o) {
    const seen = w.tex || (w.tex = new Set()), P = renderer.properties; let n = 0;
    const add = t => { if (!t || !t.isTexture || seen.has(t)) return; seen.add(t); const i = t.image, q = P.get(t); if (i && i.width && !(q.__webglTexture && q.__version === t.version)) n += i.width * i.height; };
    for (const m of [].concat(o.material || [])) if (m) { for (const k in m) add(m[k]); if (m.uniforms) for (const k in m.uniforms) add(m.uniforms[k] && m.uniforms[k].value); }
    return n;
  }
  function prime(S, ms) {
    let w = S.warm; const t0 = performance.now();
    if (!w) {
      dress(S);
      // One step of the scene's own motion first: it may light lamps or show effects that the programs depend on.
      try { for (const f of S.ups) f(S.t, 0); } catch (e) { console.warn(e); }
      // What a story keeps hidden until its moment is drawn here too, or its programs are built at that moment.
      const shut = []; S.scene.traverse(o => { if (!o.visible && !o.isLight && o.children.length && !(o.isMesh || o.isLine || o.isPoints || o.isSprite)) shut.push(o); });
      const dark = []; S.scene.traverse(o => { if (o.isLight && o.visible) for (let p = o.parent; p; p = p.parent) if (!p.visible) { dark.push(o); break; } });
      for (const o of shut) o.visible = true; for (const o of dark) o.visible = false;
      // One object of each material first, one to a pass: a pass then holds at most one new program, the slow part.
      const seen = new Set(), first = [], rest = [], glass = [];
      S.scene.traverse(o => {
        if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return;
        o._vis = o.visible;
        const key = [].concat(o.material).map(m => m && m.uuid).join() + (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : '');
        // Glass that transmits has the scene behind it drawn a second way (other programs): keep it in every pass.
        if (o.visible && [].concat(o.material).some(m => m && m.transmission > 0)) { o._fc = o.frustumCulled; o.frustumCulled = false; glass.push(o); return; }
        if (seen.has(key)) rest.push(o); else { seen.add(key); first.push(o); }
      });
      const list = first.concat(rest);
      // Off the frame only when there are frames to keep: with nothing on screen the passes build them at once.
      const kick = ms < 1e6 && (live() || waiting()) ? ahead(S, cam0(S), list.concat(glass)) : null;
      // and the screen effects as this scene uses them, where no scene has yet
      const fx = kick && passes(S);
      if (fx) { const { done, end } = kick; kick.done = () => done() && fx.done(); kick.end = () => { end(); fx.end(); }; }
      for (const o of list) { o.visible = false; o._fc = o.frustumCulled; o.frustumCulled = false; }
      const cam = new T.PerspectiveCamera(50, 1, S.near || 1, S.far || 9000), h = S.flys ? shot(S.cam, S) : hover(S);
      eye(h, cam.position).sub(S.org); cam.lookAt(aim.copy(h.q).sub(S.org)); cam.updateProjectionMatrix();
      w = S.warm = { list, i: 0, n: 1, cam, ms: 0, solos: 1, solo: first.length, glass, shut, dark, kick, clips: list.some(clipped) };
      if (kick) { w.ms += performance.now() - t0; return; }   // this frame's share went on looking the scene over
    }
    renderer.setViewport(0, 0, 64, 64); renderer.setScissor(0, 0, 1, 1); renderer.toneMappingExposure = S.exposure;
    // Programs depend on where the scene is drawn. look.js draws it into a linear target and tone-maps on
    // screen (or, for a scene that finishes its own colour, an sRGB target with tone mapping): match that.
    // Wait (without blocking) for the programs started on the driver's own threads.
    if (w.kick) { const started = w.kick.step(Math.max(2, ms - (performance.now() - t0))); if ((!started || !w.kick.done()) && ms < 1e6) { w.ms += performance.now() - t0; return; } w.kick.end(); w.kick = null; w.linked = true; }
    // Only a guess: built, with its programs compiled on the driver's threads, is as far as it goes without holding
    // up the scene being watched. Its first draws (uploads, pipelines) are the GPU's own time: leave them for the flight.
    if (guessed && eager === S.key && ms < 1e6 && !views.some(v => v.trip)) { S.costly = true; return; }
    // Frames are being shown: hand the GPU its next few first draws only once it is through the last ones, or the
    // frames queue up behind them (over a second, for a scene with many programs). How long it takes to answer when
    // it was given nothing extra (`base`, two to five frames depending on the machine) is what the rest is held to.
    const gl = renderer.getContext(), paced = ms < 1e6 && live() && !!gl.fenceSync && w.i < w.solo;
    const mark = () => { w.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); w.sent = performance.now(); gl.flush(); };
    if (paced && w.fence) {
      const took = performance.now() - w.sent;
      if (gl.getSyncParameter(w.fence, gl.SYNC_STATUS) !== gl.SIGNALED && took < 5000 && !gl.isContextLost()) return;
      gl.deleteSync(w.fence); w.fence = null;
      if (!w.base) w.base = took;
      else {
        // Someone waiting for this scene gets it sooner, at the price of a longer frame now and then.
        const over = took - (w.base = Math.min(w.base, took)), fast = views.some(v => v.trip);
        w.solos = over < (fast ? 40 : 18) ? Math.min(24, fast ? w.solos * 2 : w.solos + 1) : over > (fast ? 120 : 45) ? Math.max(fast ? 2 : 1, w.solos >> 1) : w.solos;
      }
    } else if (paced && !w.base) return mark();
    const post = aside(S), tone = post && post.tone, local = renderer.localClippingEnabled;
    if (w.clips) renderer.localClippingEnabled = true;   // as the scene sets it when drawn (scenes/grc.js cuts its pit so)
    let sent = 0;
    // Nothing moves between these passes: the scene's matrices are worked out once for all of them, not in each.
    const auto = S.scene.matrixWorldAutoUpdate; S.scene.updateMatrixWorld(); S.scene.matrixWorldAutoUpdate = false;
    // A pass in which nothing shown casts a shadow has no depth program to take and nothing to put in the shadow maps:
    // they are left as they are (after the first pass, which makes them). So are they in the passes after the first
    // draws, whose objects wear materials that have had theirs (an object with a depth material of its own excepted):
    // the whole frame at the end draws every caster once. Every pass cleared and filled the maps before, sixty to a
    // hundred and twenty shadow maps an opening, the scene's casters drawn into them twice.
    const sm = renderer.shadowMap, shadows = sm.autoUpdate;
    if (w.casts === undefined) w.casts = w.glass.some(o => o.castShadow);
    try { while (w.i < w.list.length && performance.now() - t0 < ms) {
      const a = w.i, t = performance.now(); let b = ms > 1e6 ? w.list.length : a < w.solo ? a + 1 : Math.min(w.list.length, a + w.n);   // all at once when nothing is on screen to keep moving
      // Programs that are linked already (ahead) no longer hold a pass up: the round's first draws go into one pass, not
      // one pass each (a pass walks the whole scene). Pictures still to be sent are the long part now: one large one to a pass.
      if (w.linked && a < w.solo && ms < 1e6) { const most = Math.min(w.solo, a + Math.max(1, w.solos - sent)); let px = unsent(w, w.list[a]); while (b < most && (px += unsent(w, w.list[b])) < 1.5e6) b++; }
      let cast = w.casts || !w.shaded; for (let i = a; i < b; i++) { const o = w.list[i]; o.visible = true; if (o.castShadow && (a < w.solo || o.customDepthMaterial || o.customDistanceMaterial)) cast = true; }
      sm.autoUpdate = cast && shadows; if (cast) w.shaded = true;
      renderer.render(S.scene, w.cam);
      for (let i = a; i < b; i++) w.list[i].visible = false;
      // A pass costs the walk through the scene whatever it draws (w.walk: the quickest pass so far): more or fewer
      // objects to a pass by what they add to that. Judged by the whole pass, a large scene on a slow machine came down
      // to one object a pass, thousands of walks.
      const dt = performance.now() - t, more = dt - (w.walk = Math.min(w.walk ?? dt, dt)); w.i = b; w.n = more < 3 ? Math.min(512, w.n * 2) : more > 9 ? Math.max(1, w.n >> 1) : w.n;
      // A new program's first draw can be long work for the GPU: few at a time, as many as it keeps up with (build()).
      if (a < w.solo && ms < 1e6 && (paced || !live()) && (sent += b - a) >= w.solos) break;
    } } finally { S.scene.matrixWorldAutoUpdate = auto; sm.autoUpdate = shadows; }   // (put back even if a pass fails: the scene would never move again)
    if (post) { renderer.setRenderTarget(null); renderer.toneMapping = tone; }
    renderer.localClippingEnabled = local;
    w.ms += performance.now() - t0;
    if (paced && sent) mark();
    if (w.i < w.list.length) return;
    if (w.fence) { gl.deleteSync(w.fence); w.fence = null; }
    unprime(S);
    if (S.ms) { S.ms.prime = w.ms; S.ms.programs = renderer.info.programs.length; S.ms.objects = w.list.length; S.ms.materials = w.solo; }
    S.warm = null;
    // The passes above left the shadow maps as some pass with a few objects made them: every one is drawn in full, by the
    // whole frame below and by the first frame on screen (look.js hold() takes a still's sun map for kept otherwise).
    S._held = null; renderer.shadowMap.needsUpdate = true; S.scene.traverse(o => { if (o.isLight && o.castShadow) o.shadow.needsUpdate = true; });
    // One whole frame through the real path, still out of sight: the screen passes, and anything missed.
    renderer.setViewport(0, 0, 64, 64); renderer.setScissor(0, 0, 1, 1);
    w.cam.aspect = 1.6; clip(S, w.cam, aim); w.cam.updateProjectionMatrix();
    paint(S, w.cam, aim, { left: 0, top: 0, width: 64, height: 64 });
    // The shadow passes have taken the depth programs they draw with; let the stand-ins' other variants go.
    if (S._shade) setTimeout(() => { if (S._shade) { for (const m of S._shade.values()) m.dispose(); S._shade.clear(); } }, 10000);
  }
  // More of it a frame while the camera hovers than while it flies, but never past the frame (16 ms: with the
  // frame's own drawing, under 50).
  const set = (key, ms = 9) => { const S = built.get(key); if (S && !S.drawn) prime(S, ms); return S && S.drawn ? S : undefined; };
  function nextLeg(v) {
    const tr = v.trip, cur = tr.S, to = tr.to, here = tr.pose, Sto = set(to, 16);
    // Between the Earth and a world that is not on it: an incursion (core/incursion.js), one way or the other. It starts from
    // the opening view, or as far round as the globe has been turned; one that is under way is turned back first.
    const beyond = incurs(to), show = cur.show;
    if (show && (show.T > 0 ? !beyond || show.T < show.END : beyond && here.d >= GLOBE * 2)) { if (!show.T) show.begin(here); tr.near = false; return { show: beyond ? 1 : -1 }; }
    if (show && beyond && show.T >= show.END) { if (!Sto) return null; if (Sto.wake) Sto.wake.value = 0; swap(v, Sto, shot(Sto.cam, Sto)); tr.light = 1; return nextLeg(v); }
    if (zone(cur.key) !== zone(to)) {
      if (straight(cur.key, to)) {   // on to another world by the way it came
        if (!tr.up) { tr.up = true; const g = cur.approach ? diving(cur, here, 0) : leg(here, mouth(cur), 1.6); if (!g.way) g.dur = Math.max(g.dur, 1.4); g.from = tr.out; tr.out = false; g.into = tr.cloud = true; return g; }
        if (!Sto || !inside(tr)) return null;
        swap(v, Sto, mouth(Sto)); return nextLeg(v);
      }
      if (cur.key !== 'world') {   // up and out, to the globe
        const gone = incurs(cur.key), W = set('world', gone ? 6 : 16);
        if (!tr.up) {
          tr.up = true; if (gone) return Object.assign(leg(here, shot(cur.cam, cur), 1.5), { light: 1, lit: cur.wake?.value ?? 1 });
          const by = via(cur.key) && cur.approach, h = by ? null : via(cur.key) ? mouth(cur) : aloft(cur); if (by) ; else if (cur.key === 'today') h.az = here.az; else if (!via(cur.key)) h.el = Math.max(h.el, 1.05);
          const g = by ? diving(cur, here, 0) : leg(here, h, 2); if (via(cur.key) && !by) g.dur = Math.max(g.dur, 1.4); g.into = tr.cloud = true; return g;
        }
        if (!W || !inside(tr)) return null;
        if (gone) { W.show.begin(shot(W.cam, W)); W.show.end(shot(cur.cam, cur), cur.skin); W.show.leave(); W.show.apply(); swap(v, W, W.show.pose()); tr.light = 0; return nextLeg(v); }
        swap(v, W, above(cur.key)); return nextLeg(v);
      }
      if (beyond) { const g = leg(here, shot(cur.cam, cur), 2.6); g.globe = true; g.rise = 0; g.from = tr.out; tr.out = false; return g; }
      if (here.q.lengthSq() > 1 && !afar(to)) {   // from the island, or on the way to it: back before the Earth first
        const g = leg(here, { q: new T.Vector3(), d: GLOBE * 3.2, el: here.el, az: here.az, fov: 36 }, 1.8); g.from = tr.out; tr.out = false; tr.near = false; return g;
      }
      if (!tr.near && !tr.seen && afar(to)) {   // out towards the island, until it stands clear in the view
        tr.seen = true; const g = leg(here, { ...above(to, here), d: 1900 }, 2.4); g.rise = here.d < GLOBE * 2 ? 700 : 0; g.from = tr.out; tr.out = false; g.dur = Math.max(g.dur, g.from ? 3 : 2.2); return g;
      }
      if (!tr.near && afar(to)) {   // and in to it
        tr.near = true; const g = leg(here, above(to, here), 2); g.rise = 0; g.into = tr.cloud = true; g.dur = Math.max(g.dur, 1.8); return g;
      }
      if (!tr.near) {   // round it, rising with the distance, and down
        tr.near = true; const b = above(to), g = leg(here, b, 3), f = (p, w) => Math.cos(p.el) * Math.cos(w.el) * Math.cos(p.az - w.az) + Math.sin(p.el) * Math.sin(w.el);
        g.rise = GLOBE * Math.max(0, Math.min(1.7, Math.acos(T.MathUtils.clamp(f(here, b), -1, 1)) * 1.5) - Math.max(0, (Math.max(here.d, b.d) / GLOBE - 1.3) * .6));
        g.globe = true; g.from = tr.out; tr.out = false; g.into = tr.cloud = true; if (g.from && g.into) g.dur = Math.max(g.dur, 4.4); return g;
      }
      if (!Sto || !inside(tr)) return null;
      swap(v, Sto, via(to) ? mouth(Sto) : aloft(Sto)); return nextLeg(v);
    }
    if (cur.key === to) {
      if (cur.approach && (cur.approach.at ?? 1) < 1) { const g = diving(cur, here, 1); g.from = tr.out; tr.out = false; return g; }
      const g = leg(here, to !== 'today' ? shot(cur.cam, cur) : shot(tr.pin ? pinShot(EV_LL[tr.pin]) : cur.cam, cur), to === 'today' ? 2.2 : to === 'world' ? 3.2 : 2, true);
      g.globe = to === 'world' && here.d > GLOBE && here.d < GLOBE * 3; g.from = tr.out; tr.out = false; if (g.from) g.dur = Math.max(g.dur, 2.2); return g;
    }
    if (cur.key !== 'today') {
      if (!tr.up) { tr.up = true; return leg(here, hover(cur), 1.3); }
      const S = tr.direct ? Sto : set('today', 16); if (!S || !inside(tr)) return null;
      swap(v, S); return nextLeg(v);
    }
    if (!tr.over) { tr.over = true; const q = ground(to), g = leg(here, Sto ? hover(Sto) : { q: new T.Vector3(...q), d: 1100, el: .7, az: here.az, fov: 40 }, 1.4); g.from = tr.out; tr.out = false; return g; }
    if (!Sto || !inside(tr)) return null;
    swap(v, Sto); return nextLeg(v);
  }
  // The incursion's clock. It stops adrift until Battleworld can be drawn; turned back on the way there, it runs faster. The
  // way home from Battleworld has a clock of its own (show.H), which can be turned back too.
  function incur(v, dt) {
    const tr = v.trip, s = tr.S.show, on = tr.leg.show > 0, Sto = set(tr.to, 4); dt = Math.min(dt, .05);
    if (s.H != null) {
      s.H += on ? -dt * 1.4 : dt; if (s.H <= 0) { s.H = null; s.T = s.END; tr.leg = null; } else if (s.H >= s.HOME) { s.H = null; s.T = 0; tr.leg = null; tr.speed = 0; }
    } else if (on) { if (Sto) s.end(shot(Sto.cam, Sto), Sto.skin); const lim = Sto ? s.END : s.HOLD; if (s.T >= lim && !Sto) s.extra += dt; s.T = Math.min(lim, s.T + dt); if (s.T >= s.END) tr.leg = null; }
    else { s.T = Math.max(0, s.T - dt * 1.55); if (!s.T) { tr.leg = null; tr.speed = 0; } }
    s.apply(); tr.pose = s.pose(); tr.day = s.dark ? 0 : 1; if (s.dark !== tr.dark) v.opts.onSky?.(tr.dark = s.dark);
  }
  function advance(v, dt) {
    const tr = v.trip;
    if (tr.clock && tr.S.key === 'today' && built.has(tr.to)) { tr.clock = false; const S = built.get(tr.to); window.LOOK?.finish?.(S, S.key); clock(tr.S, S, 2); }
    if (!tr.leg) {
      tr.leg = nextLeg(v);
      // The next scene is not ready: keep gliding in and round the place until it is. After a moment the cloud
      // closes round the camera, and the flight comes out of it into the scene.
      if (!tr.leg) {
        const k = Math.min(1, (tr.wait += dt) / .8);
        if (tr.S.key !== 'world') tr.pose.az += dt * .07 * k; if (tr.pose.d > 620 && tr.S.key !== 'world') tr.pose.d *= Math.exp(-dt * .09 * k);
        tr.speed *= Math.exp(-dt * 4); if (tr.wait > 1.6) tr.cloud = true; return;
      }
      tr.wait = 0;
    }
    if (tr.leg.show) return incur(v, dt);
    if (tr.light && !tr.leg.light) { tr.light = Math.max(0, tr.light - dt / 1.6); if (tr.S.wake) tr.S.wake.value = 1 - tr.light; }   // Battleworld comes alight
    const g = tr.leg, ahead = !g.last && !!set(zone(tr.S.key) !== zone(tr.to) ? tr.S.key === 'world' || straight(tr.S.key, tr.to) ? tr.to : 'world' : tr.S.key !== 'today' && !tr.direct ? 'today' : tr.to);
    // Ease to a stop only where the flight has to wait; otherwise run on into the next leg.
    const want = ahead ? 1 : Math.min(1, Math.max(.16, Math.sqrt(Math.max(0, 1 - g.k) / .2)));
    tr.speed += (want - tr.speed) * (1 - Math.exp(-dt * (want < tr.speed ? 14 : 4)));
    g.k = Math.min(1, g.k + dt / g.dur * Math.max(tr.speed, .02));
    along(g, g.k, tr.pose);
    if (g.light) { tr.light = smooth(g.k, .1, .95); if (tr.S.wake) tr.S.wake.value = Math.min(g.lit, 1 - tr.light); }
    if (g.k >= 1 && !(g.last && tr.light)) { tr.leg = null; if (g.last) tr.done = true; }
  }
  // The outgoing scene is drawn first and kept as a picture, then laid over the incoming one as it fades.
  const mixM = new T.ShaderMaterial({ uniforms: { t: { value: null }, a: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float a;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,a);}' });
  const mixS = new T.Scene(), mixC = new T.Camera(), mixAt = new T.Vector2(), aim = new T.Vector3(); let snap = null;
  { const m = new T.Mesh(new T.PlaneGeometry(2, 2), mixM); m.frustumCulled = false; mixS.add(m); }
  function keep(r, y, w, h, dpr) {
    if (!snap || snap.image.width !== w || snap.image.height !== h) { snap?.dispose(); snap = new T.FramebufferTexture(w, h, T.RGBAFormat); mixM.uniforms.t.value = snap; }
    renderer.copyFramebufferToTexture(mixAt.set(Math.floor(r.left * dpr), Math.floor(y * dpr)), snap);
  }
  function layOver(k) {
    k = Math.min(1, k); mixM.uniforms.a.value = 1 - k * k * (3 - 2 * k);
    const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(mixS, mixC); renderer.autoClear = auto;
  }
  // The cloud itself, laid over the picture: three sheets of it at a time, each growing as it comes past the camera.
  const fogM = new T.ShaderMaterial({ uniforms: { a: { value: 0 }, z: { value: 0 }, asp: { value: 1 }, day: { value: 1 } }, blending: T.NoBlending, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform float a, z, asp, day; varying vec2 u;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
      float puff(vec2 p){ return n(p) * .5 + n(p * 2.1 + 7.3) * .28 + n(p * 4.3 + 1.7) * .15 + n(p * 9.1) * .07; }
      void main(){
        vec2 p = u * vec2(asp, 1.); float d = 0., w = 0.;
        for (int i = 0; i < 3; i++) { float k = z + float(i) / 3., f = fract(k), s = sin(f * 3.14159); d += puff(p * mix(3.4, .7, f) + floor(k) * 17.3 + float(i) * 41.7) * s; w += s; }
        d /= w;
        float body = smoothstep(.62 - a * .62, .95 - a * .62, d + a * .22);
        vec3 lit = mix(vec3(.075, .095, .15), vec3(.80, .855, .91), day), top = mix(vec3(.17, .20, .28), vec3(.985, .99, 1.), day);
        gl_FragColor = vec4(mix(lit, top, smoothstep(.32, .66, d + (u.y * .05))), mix(body * smoothstep(0., .25, a), 1., smoothstep(.8, 1., a)));
      }` });
  const fogS = new T.Scene(); { const m = new T.Mesh(new T.PlaneGeometry(2, 2), fogM); m.frustumCulled = false; fogS.add(m); }
  const layM = new T.ShaderMaterial({ uniforms: { t: { value: null } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u;void main(){gl_FragColor=texture2D(t,u);}' });
  const layS = new T.Scene(); let fogT = null; { const m = new T.Mesh(new T.PlaneGeometry(2, 2), layM); m.frustumCulled = false; layS.add(m); }
  function fog(tr, r, ofs) {
    const u = fogM.uniforms, auto = renderer.autoClear, w = Math.ceil(r.width / 2.5), h = Math.ceil(r.height / 2.5); u.a.value = tr.veil; u.z.value = tr.flow + 100; u.asp.value = r.width / r.height; u.day.value = tr.day ?? 1;
    const way = wayOf(tr); if (way) return cross(tr, r, way, ofs);
    // It is soft: worked out small and laid over large, at a tenth of the cost, so it also moves while a scene is being made.
    if (!fogT) { fogT = new T.WebGLRenderTarget(w, h, { depthBuffer: false }); fogT.texture.generateMipmaps = false; layM.uniforms.t.value = fogT.texture; } else if (fogT.width !== w || fogT.height !== h) fogT.setSize(w, h);
    renderer.autoClear = false; renderer.setRenderTarget(fogT); renderer.render(fogS, mixC); renderer.setRenderTarget(null); renderer.render(layS, mixC); renderer.autoClear = auto;
  }
  // One of the ways off the Earth, in the cloud's place (core/crossings.js).
  const crossM = {}; let crossT = null;
  function cross(tr, r, way, ofs) {
    const m = crossM[tr.skin] || (crossM[tr.skin] = new T.ShaderMaterial({ uniforms: { a: { value: 0 }, z: { value: 0 }, asp: { value: 1 }, go: { value: 0 }, t: { value: 0 }, b: { value: 0 }, foot: { value: 0 }, c: { value: new T.Vector2() } }, blending: T.NoBlending, depthTest: false, depthWrite: false, toneMapped: false, extensions: { derivatives: true },
      vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: way.shader }));
    const u = m.uniforms, auto = renderer.autoClear, was = fogS.children[0].material; u.a.value = tr.veil; u.z.value = tr.flow; u.asp.value = r.width / r.height; u.go.value = tr.opens ? 1 : 0;
    u.c.value.set((ofs?.x || 0) * 2 / r.height, -(ofs?.y || 0) * 2 / r.height);   // its middle is the middle of what the page leaves open
    { const x = tr.S.strike?.[tr.skin]; u.foot.value = x === undefined ? u.c.value.x : x * u.asp.value; }   // from the globe it starts at its gate (world.js)
    u.t.value = tr.opens ? 0 : tr.within || 0; u.b.value = tr.opens ? 1 : tr.burst || 0;
    // Worked out at one point to a CSS pixel, however fine the screen is.
    const w = Math.ceil(r.width), h = Math.ceil(r.height); if (!crossT) { crossT = new T.WebGLRenderTarget(w, h, { depthBuffer: false }); crossT.texture.generateMipmaps = false; } else if (crossT.width !== w || crossT.height !== h) crossT.setSize(w, h);
    const lay = layM.uniforms.t, had = lay.value; fogS.children[0].material = m; renderer.autoClear = false; renderer.setRenderTarget(crossT); renderer.render(fogS, mixC); renderer.setRenderTarget(null);
    fogS.children[0].material = was; lay.value = crossT.texture; renderer.render(layS, mixC); lay.value = had; renderer.autoClear = auto;
  }
  // Light too bright to see through, drawn over a finished picture: at p in the scene, r across, a from 0 to 1 (solid in the
  // middle at 1), with a ring running out from it. An incursion's: it hides the change of scene, the same on both sides of it.
  const glareM = new T.ShaderMaterial({ uniforms: { c: { value: new T.Vector2() }, asp: { value: 1 }, r: { value: 1 }, a: { value: 0 }, tint: { value: new T.Vector3() }, ring: { value: 0 }, ringA: { value: 0 }, time: { value: 0 } },
    depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    vertexShader: 'uniform float asp; varying vec2 u; void main(){ u = position.xy * vec2(asp, 1.); gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform vec2 c; uniform float r, a, ring, ringA, time; uniform vec3 tint; varying vec2 u;
      void main(){
        vec2 q = u - c; float d = length(q) / r, w = atan(q.y, q.x);
        float ray = .5 + .5 * sin(w * 7. + time * .7) * sin(w * 13. - time * 1.1 + 2.) , core = smoothstep(1.12 + .10 * ray * a, .62, d), halo = exp(-d * (1.7 - .5 * ray)) * .9;
        float s = ring > 0. ? length(q) / ring - 1. : 9., wave = exp(-s * s * 260.) * ringA + exp(-s * s * 18.) * step(s, 0.) * ringA * .22;
        float body = a * a * core; vec3 lit = mix(tint, vec3(1.), .82 * smoothstep(1., .15, d) * a);
        gl_FragColor = vec4(lit * body + tint * (halo * a * (1. - body) + wave), min(1., body + .35 * wave));
      }` });
  const glareS = new T.Scene(); { const m = new T.Mesh(new T.PlaneGeometry(2, 2), glareM); m.frustumCulled = false; glareS.add(m); }
  function glare(f, cam, r) {
    vp.copy(f.p).applyMatrix4(cam.matrixWorldInverse); const far = -vp.z; if (far <= 0) return;
    vp.applyMatrix4(cam.projectionMatrix); const u = glareM.uniforms, k = 1 / (far * Math.tan(cam.fov * Math.PI / 360)), auto = renderer.autoClear;
    u.asp.value = r.width / r.height; u.c.value.set(vp.x * u.asp.value, vp.y); u.r.value = f.r * k; u.a.value = f.a; u.tint.value.set(...f.tint); u.ring.value = f.ring * k; u.ringA.value = f.ringA; u.time.value = performance.now() / 1000 % 1000;
    renderer.autoClear = false; renderer.render(glareS, mixC); renderer.autoClear = auto;
  }
  function drawTrip(v, r, dt, W, H, top) {
    const tr = v.trip;
    // The flight keeps real time through slow frames (the loop's own step is capped for the scenes' motion).
    const clk = performance.now(), real = Math.min(.12, (clk - (tr.at || clk)) / 1000) || dt; tr.at = clk;
    if (!tr.hold) { advance(v, real); clouds(tr, real); }
    const y = H - r.bottom, sy = Math.max(y, 0), st = Math.min(r.bottom, H) - Math.max(r.top, top);
    renderer.setViewport(r.left, y, r.width, r.height);
    renderer.setScissor(r.left, sy, r.width, Math.max(0, st));
    shift(v, r, dt);
    const see = (S, at = tr.pose) => {
      const t0 = performance.now();
      if (S.frame !== frame) { S.frame = frame; if (S.frozen) late(S); else { S.t += dt; for (const f of S.ups) f(S.t, dt); } }
      const t1 = performance.now();
      let cam = tr.cams.get(S); if (!cam) tr.cams.set(S, cam = new T.PerspectiveCamera(40, 1, S.near || 1, S.far || 9000));
      eye(at, cam.position).sub(S.org); cam.lookAt(aim.copy(at.q).sub(S.org)); cam.fov = at.fov;
      if (S.flys) mapFog(S, at.d, Math.sin(at.el));
      // The pins belong to the overview: up close they are red columns across the picture.
      if (S.pins && S.key !== 'world') S.pins.visible = tr.to === 'today' && at.d > 3000;
      clip(S, cam, aim); lens(v, r, cam); paint(S, cam, aim, r);
      if (S.ms && S.ms.draw1 == null) { S.ms.ups1 = t1 - t0; S.ms.draw1 = performance.now() - t1; S.ms.programs1 = renderer.info.programs.length;  }
    };
    const f = tr.fade, dpr = renderer.getPixelRatio();
    // The picture can only be kept when the whole stage is on the canvas.
    if (f && r.left >= 0 && y >= 0 && r.right <= W + .5 && r.top >= -.5) {
      const w = Math.floor(r.width * dpr), h = Math.floor(r.height * dpr);
      see(f.S);
      keep(r, y, w, h, dpr); see(tr.S); layOver(f.k);
    } else see(tr.S);
    if (f && !tr.hold && (f.k += dt / .9) >= 1) tr.fade = null;
    const cam = tr.cams.get(tr.S);
    if (tr.S.show) for (const g of tr.S.show.flares) glare(g, cam, r);
    else if (tr.light > .003) glare({ p: aim.set(0, 0, 0), r: 620, a: tr.light * .34, tint: [.16, .85, .22], ring: 0, ringA: 0 }, cam, r);
    if (tr.veil > .002) fog(tr, r, v.ofs);
    if (tr.done) {
      const S = tr.S, end = tr.pose; v.trip = null;
      finish(v, S);
      if (S.flys) { eye(end, v.cam.position); v.controls.target.copy(end.q); v.cam.fov = end.fov; if (tr.pin) v.controls.autoRotate = false; }
    }
  }

  // ---------- in from the front page, and back out to it
  // The front page's round window holds a picture of the globe. swoop() starts the globe's view as that very disc, `from`
  // { x, y, r } in window px, and brings it round and in to the opening view: once round the world, low over it and up
  // again. each(k, disc) tells the page where the globe is on screen, from k = 0 to 1, so it can open the window round it;
  // it answers with that opening { x, y, r }, outside which the canvas is left clear, or with nothing once it is wide open.
  // back: the same the other way, k from 1 to 0, from wherever the globe has been turned to. It stays on that disc until handBack().
  function swoop(v, from, { dur = 4.2, each, back = false } = {}) {
    return new Promise(done => { v.mist = v.past = v.fly = null; v.swing = 0; v.controls.enabled = v.controls.autoRotate = false; v.labels.style.opacity = 0; v.swoop = { t0: 0, from, dur, each, done, back }; redraw(3); });
  }
  const orbit = new T.Vector3();
  function swooping(v, r, now) {
    const s = v.swoop, H = v.home, half = Math.tan(H.fov * Math.PI / 360), ins = v.opts.inset?.(r);
    if (!s.t0) { s.t0 = now; s.last = now; s.k = 0; }
    s.k = Math.min(1, s.k + Math.min(.05, (now - s.last) / 1000) / s.dur); s.last = now;   // a slow frame does not skip ahead
    const k = s.back ? 1 - s.k : s.k, e = k * k * k * (k * (k * 6 - 15) + 10), hump = Math.sin(Math.PI * e);
    const home = Math.log(H.p.length() - GLOBE), start = Math.log(GLOBE / Math.sin(Math.atan(s.from.r * 2 * half / r.height)) - GLOBE);
    let d = GLOBE + Math.exp(start + (home - start) * e - 1.15 * Math.sin(Math.PI * e ** 1.35) ** 2);
    let el = Math.asin(H.p.y / H.p.length()) - .42 * hump, az = Math.atan2(H.p.x, H.p.z) - (1 - e) * Math.PI * 2;
    if (s.back) {   // from where the camera was, into that path
      const p = v.cam.position, a0 = Math.atan2(H.p.x, H.p.z), c = s.cur || (s.cur = { d: p.length(), el: Math.asin(p.y / p.length()), az: a0 + Math.atan2(Math.sin(Math.atan2(p.x, p.z) - a0), Math.cos(Math.atan2(p.x, p.z) - a0)), fov: v.cam.fov }), b = smooth(s.k, 0, .42);
      d = Math.exp(Math.log(c.d) + (Math.log(d) - Math.log(c.d)) * b); el = c.el + (el - c.el) * b; az = c.az + (az - c.az) * b;
    }
    v.cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d);
    v.S.pinned = smooth(k, .72, .96);   // its pins come up at the end
    v.controls.target.set(0, 0, 0); v.cam.fov = H.fov; v.cam.lookAt(orbit.set(0, 0, 0)); v.cam.rotateZ(-.34 * hump);
    const ox = ins ? (ins.l - ins.r) / 2 : 0, oy = ins ? (ins.t - ins.b) / 2 : 0, ax = s.from.x - r.left - r.width / 2, ay = s.from.y - r.top - r.height / 2;
    v.ofs = { x: ax + (ox - ax) * e, y: ay + (oy - ay) * e };
    v.iris = s.each?.(k, { x: r.left + r.width / 2 + v.ofs.x, y: r.top + r.height / 2 + v.ofs.y, r: Math.tan(Math.asin(GLOBE / d)) / half * r.height / 2 });
    if (s.back && s.k >= 1 && !s.over) { s.over = true; s.done(); }
    if (s.back || k < 1) return;
    v.swoop = v.iris = null; v.cam.position.copy(H.p); v.cam.up.set(0, 1, 0); v.controls.enabled = true; v.controls.update(); v.labels.style.opacity = '';
    v.swing = reduce ? 0 : v.S.swing; v.swingStart = v.S.t; s.done();
  }
  const irisM = new T.ShaderMaterial({ uniforms: { c: { value: new T.Vector3() }, px: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.SrcAlphaFactor,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform vec3 c;uniform float px;void main(){gl_FragColor=vec4(0.,0.,0.,clamp((c.z-distance(gl_FragCoord.xy/px,c.xy))*px+.5,0.,1.));}' });
  const irisS = new T.Scene(); { const m = new T.Mesh(new T.PlaneGeometry(2, 2), irisM); m.frustumCulled = false; irisS.add(m); }
  function iris(o, H) {
    irisM.uniforms.c.value.set(o.x, H - o.y, o.r); irisM.uniforms.px.value = renderer.getPixelRatio();
    const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(irisS, mixC); renderer.autoClear = auto;
  }
  // The front page becomes the map in place: its views are let go, and the canvas covers the window.
  function takeOver() {
    for (const v of views) { v.controls?.dispose(); v.controls = null; v.S = null; v.trip = v.mist = v.past = null; v.key = null; v.state = 'gone'; }
    views.length = 0; reels.length = 0; overlay = true; scrolls = false; canvas.style.transform = ''; document.body.append(canvas); redraw(3);
  }
  // And the map the front page, whose views are already waiting: the globe's is let go, and the canvas scrolls with the page again.
  function handBack(v) {
    v.controls?.dispose(); v.controls = null; v.S = null; v.trip = v.mist = v.past = v.swoop = v.iris = v.key = null; v.state = 'gone'; views.splice(views.indexOf(v), 1);
    overlay = false; scrolls = true; shiftY = -1; header = document.querySelector('header'); document.querySelector('.gl-clip').append(canvas); redraw(3);
  }
  // A stage's picture as it is on screen now, as a canvas of its own (taken as the next frame is drawn).
  const asked = [];
  const picture = el => new Promise(ok => { asked.push([el, ok]); redraw(3); });
  function hand() {
    const k = renderer.getPixelRatio();
    for (const [el, ok] of asked.splice(0)) {
      const r = el.getBoundingClientRect(), c = document.createElement('canvas'); c.width = Math.max(1, r.width * k); c.height = Math.max(1, r.height * k);
      c.getContext('2d').drawImage(canvas, -r.left * k, -r.top * k); ok(c);
    }
  }

  // ---------- the whole city, today
  const EV_LL = { rebirth: [40.6765, -74.0130], expo: [40.7461, -73.84485], harlem: [40.81002, -73.95005], times: [40.758, -73.9855], battle: [40.75272, -73.97723], sanctum: [40.72906, -74.00057], ferry: [40.684, -74.026], coney: [40.5745, -73.981], village: [40.73082, -73.99754], heist: [40.7535, -73.9765], grc: [40.7115, -74.0155], reveal: [40.7505, -73.9905], liberty: [40.68925, -74.0445], rockefeller: [40.75874, -73.9787], gargantos: [40.72362, -74.0000], kitchen: [40.762, -73.9925], void: [40.7545, -73.9745], incursion: [40.7127, -74.0134], roosevelt: [40.7705, -73.9420], dodc: [40.7154, -74.0044], expo43: [40.7448, -73.8462], centralpark: [40.77404, -73.97086], damage: [40.7518, -73.9780], ultron: [40.7537, -73.9762], queens: [40.718, -73.844], bridge: [40.8466, -73.9286], josie: [40.7618, -73.9922] };
  const pinShot = ll => { const p = K.ll(MAP0, ll[0], ll[1]); return { p: [p[0] - 900, 700, p[1] + 1100], t: [p[0], 0, p[1]], fov: 40 }; };
  function fly(v, key) {
    const S = v.S; if (!S || !S.flys || !S.flys[key]) return;
    v.labels.classList.toggle('close', key !== 'city');
    if (S.pins) S.pins.visible = key === 'city';
    const f = S.flys[key]; v.controls.autoRotate = false; v.swing = 0;
    v.fly = { t0: performance.now(), f0: v.cam.fov, f1: f.fov, p0: v.cam.position.clone(), q0: v.controls.target.clone(), p1: new T.Vector3(...f.p), q1: new T.Vector3(...f.t) };
  }
  // Fly the city view to any event pin.
  function flyToEvent(v, id) {
    const S = v.S, ll = EV_LL[id]; if (!S || !ll) return;
    S.flys['ev:' + id] = pinShot(ll);
    fly(v, 'ev:' + id); v.labels.classList.remove('close'); if (S.pins) S.pins.visible = true;
  }
  // The overview has no live shadow pass. Project the boxes into a single
  // 13 m/texel ground irradiance mask once, while their dimensions are hot.
  // Only modulate ground albedo: these soft footprints can't resolve roofs.
  function groundShade(sun) {
    if (!renderer.capabilities?.isWebGL2 || renderer.capabilities.maxTextureSize < 4096) return null;
    const n = 4096, m = 13, data = new Uint8Array(n*n);
    const texture = new T.DataTexture(data, n, n, T.RedFormat);
    texture.magFilter = T.LinearFilter;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    const dx = -sun.x / sun.y, dz = -sun.z / sun.y;
    return {
      add(x, z, w, d, h, c, s) {
        if (h < 4 || w*d < 30) return;
        // Tests in box coordinates. Expand only the far end of the
        // swept footprint, retaining some skylight under small buildings.
        const a = w*.5, b = d*.5, reach = Math.min(360,h);
        const u = dx*reach, v = dz*reach;
        const rx = Math.abs(c)*a + Math.abs(s)*b, rz = Math.abs(s)*a + Math.abs(c)*b;
        const i0 = Math.max(0, Math.floor((x-rx+Math.min(0,u))/m+n/2));
        const i1 = Math.min(n, Math.ceil((x+rx+Math.max(0,u))/m+n/2));
        const j0 = Math.max(0, Math.floor((z-rz+Math.min(0,v))/m+n/2));
        const j1 = Math.min(n, Math.ceil((z+rz+Math.max(0,v))/m+n/2));
        const du = u*c + v*s, dv = v*c - u*s;
        const shade = Math.min(145, 44 + h*4, w*d*.68) | 0;
        for (let j=j0; j<j1; j++) for (let i=i0; i<i1; i++) {
          const X = (i+.5-n/2)*m-x, Z = (j+.5-n/2)*m-z;
          const A = X*c+Z*s, B = Z*c-X*s;
          // Separating axes of the footprint plus the sweep normal.
          if (Math.abs(A-.5*du) > a+.5*Math.abs(du) ||
              Math.abs(B-.5*dv) > b+.5*Math.abs(dv) ||
              Math.abs(A*dv-B*du) > a*Math.abs(dv)+b*Math.abs(du)) continue;
          const k = j*n+i;
          data[k] = Math.max(data[k], shade);
        }
      },
      apply(mat) {
        const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
        mat.customProgramCacheKey = () => key + '-groundShade';
        mat.onBeforeCompile = function(shader, renderer) {
          compile.call(this, shader, renderer);
          shader.uniforms.groundShade = {value:texture};
          shader.vertexShader = 'varying vec2 shadeUV;\n' + shader.vertexShader.replace(
            '#include <project_vertex>', `#include <project_vertex>
            shadeUV = (modelMatrix*vec4(transformed,1.)).xz / ${(n*m).toFixed(1)} + .5;`);
          shader.fragmentShader = 'uniform sampler2D groundShade; varying vec2 shadeUV;\n' + shader.fragmentShader.replace(
            '#include <color_fragment>', `#include <color_fragment>
            diffuseColor.rgb *= 1.-texture2D(groundShade,shadeUV).r;`);
        };
      }
    };
  }

  // Shared mipmaps on the walls. Roof reflectance is stable per footprint,
  // independent of tile order and the compact view's height cutoff.
  function cityMaterial() {
    const masonry = K.facade('white'), glass = K.facade('glass');
    const membrane = K.overviewRoof();
    const m = K.mat.lambert({ map: masonry.map });
    m.onBeforeCompile = shader => {
      shader.uniforms.curtain = {value:glass.map};
      shader.uniforms.membrane = {value:membrane};
      shader.vertexShader = 'varying vec2 surface; varying vec4 roofEdge;\n' + shader.vertexShader.replace('#include <uv_vertex>', `
        float width = length(instanceMatrix[0].xz);
        float depth = length(instanceMatrix[2].xz);
        float height = instanceMatrix[1].y;
        vec2 block = instanceMatrix[3].xz;
        vec3 seed = fract(vec3(block.xyx)*vec3(.1031,.1030,.0973));
        seed += dot(seed,seed.yxz+33.33);
        vec3 pick = fract((seed.xxy+seed.yxx)*seed.zyx);
        float wall = 1.-abs(normal.y);
        float glazing = step(22.,height)*step(instanceColor.r,instanceColor.b);
        surface = vec2(wall,glazing);
        roofEdge = vec4(uv,1.-uv)*vec4(width,depth,width,depth);
        vec2 size = vec2(mix(width,depth,abs(normal.x)),height);
        vUv = wall>.5 ? uv * max(vec2(1.),floor(size/vec2(3.2,3.6)+.5))/vec2(4.,6.) + floor(pick.xy*vec2(4.,6.))/vec2(4.,6.)
                      : uv * vec2(width,depth)/64. + pick.xy;
      `).replace('#include <color_vertex>', `
        #include <color_vertex>
        // Weathered bitumen, gravel, coated membrane, occasional copper
        // or planted roof. Large newer buildings favour light coatings.
        float age = step(instanceColor.b,instanceColor.r);
        float white = .16+.13*(1.-age)+.09*step(650.,width*depth);
        vec3 roof = mix(vec3(.068,.071,.076),vec3(.221,.224,.218),pick.y);
        if (pick.x<white) roof = vec3(.54,.55,.54);
        else if (pick.x<white+.19) roof = vec3(.042,.045,.049);
        else if (pick.x>.936) roof = vec3(.16,.106,.081);
        else if (pick.x>.918) roof = vec3(.093,.148,.109);
        vec3 facade = mix(vColor.rgb*1.48,vec3(1.2,1.28,1.36),glazing);
        vColor.rgb = mix(roof*(.73+.44*pick.z),facade*(.59+.41*position.y),wall);
      `);
      shader.fragmentShader = 'varying vec2 surface; varying vec4 roofEdge; uniform sampler2D curtain, membrane;\n' + shader.fragmentShader
        .replace('#include <map_fragment>', `
          vec3 wall = mix(texture2D(map,vUv).rgb,texture2D(curtain,vUv).rgb,surface.y);
          vec2 finish = texture2D(membrane,vUv).rg;
          float edge = min(min(roofEdge.x,roofEdge.y),min(roofEdge.z,roofEdge.w));
          float detailWeight = 1.-smoothstep(380.,2400.,vViewPosition.z);
          vec3 roof = vColor.rgb*finish.r + finish.g;
          roof *= 1.-detailWeight*.48*(1.-smoothstep(.28,1.4,edge));
          roof += detailWeight*.13*(1.-smoothstep(.09,.28,edge));
          diffuseColor.rgb *= mix(roof,wall*vColor.rgb,surface.x);
        `).replace('#include <color_fragment>', `
          // Instance colour already applied before mixing in roof equipment.
        `);
    };
    return m;
  }

  async function buildToday() {
    const S = K.ctx({ seed: 5 }), D0 = { c: [40.7128, -74.0060] };
    K.sky(S, { top: '#527598', mid: '#c8d4da', bot: '#94a7b2', sun: [-.8, .66, .5],
      sunCol: '#fff1da', fog: '#b2bfc7', near: 12000, far: 59000 });
    const hemi = new T.HemisphereLight('#dbe7f5', '#938f87', .96);
    const sun = new T.DirectionalLight('#fff0da', 1.88);
    sun.position.set(-.8, .66, .5); S.add(hemi, sun);
    const shade = groundShade(sun.position);
    S.exposure = .83; S.far = 120000; S.near = 1; S.spin = .12;
    const land = await getData('data/land.json'), clip = { value: new T.Vector4() };
    await K.steps(K.landSeaParts(S, { ...land, land: land.ny }, {
      overview: true, shade, rep: 2400, size: 200000, wy: -3, py: .08,
      water: '#2f4954', land: '#72746f', park: '#63754f', clip
    }));
    // Every building in the city: the far tiles of the shared city (city.js), 4 km each.
    const far = await K.city.everyBox();
    await new Promise(r => setTimeout(r, 30));
    const small = innerWidth < 760;
    // MCU buildings on real sites come from the one registry (mcu-sites.js), as they stand today.
    const rule = K.city.ruler(K.city.frame(K.city.LAT0, K.city.LON0), undefined, false, true);
    const sanF = MCU.sanctum.frame(D0), facing = sanF.ry;
    const met = K.ll(D0, ...MCU.tower.at), san = sanF.mid, lib = K.ll(D0, 40.68925, -74.04450);
    const cuts = [[lib, 320]];
    // One mesh per tile, so a landmark flight can cull whole neighborhoods.
    const tiles = [];
    for (const c of far) {
      const keep = [];
      for (let i = 0; i < c.n; i++) {
        if (c.y1[i] || (small && c.h[i] < 48)) continue; // demolished since the survey; low-rise on phones
        if (rule.removed(c.px[i] + c.ti * K.city.XT, c.pz[i] + c.tj * K.city.XT)) continue;
        const x = c.px[i] + c.ti * K.city.XT - K.city.OFF + .5, z = c.pz[i] + c.tj * K.city.XT - K.city.OFF + .5;
        if (cuts.some(([p, r]) => (x - p[0]) ** 2 + (z - p[1]) ** 2 < r * r)) continue;
        keep.push(i);
      }
      if (keep.length) tiles.push({ c, keep });
      await K.breathe();
    }
    const pal = ['#a9725c', '#b59984', '#bdb7aa', '#8da1af'].map(h => new T.Color(h));
    const g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0);
    // No underside is visible from above street level.
    g.setIndex(Array.from(g.index.array).filter((_, i) => i < 18 || i >= 24));
    const material = cityMaterial(), matrix = new T.Matrix4(), color = new T.Color();
    const cells = [];
    for (const { c, keep } of tiles) {
      const im = new T.InstancedMesh(g, material, keep.length);
      const bounds = new T.Box3(), point = new T.Vector3();
      keep.forEach((k, i) => {
        const x = c.px[k] + c.ti * K.city.XT - K.city.OFF + .5, z = c.pz[k] + c.tj * K.city.XT - K.city.OFF + .5;
        const w = c.w[k] / 4, d = c.d[k] / 4, h = c.h[k] / 4, a = c.ang[k] / 255 * Math.PI;
        const y = c.y0[k] ? c.y0[k] + 1799 : 0, age = y && y < 1900 ? 0 : y && y < 1946 ? 1 : y && y < 1980 ? 2 : 3;
        const cs = Math.cos(a), s = Math.sin(a), r = (w + d) / 2;
        matrix.set(cs*w, 0, -s*d, x, 0, h, 0, 0, s*w, 0, cs*d, z, 0, 0, 0, 1);
        shade?.add(x, z, w, d, h, cs, s);
        im.setMatrixAt(i, matrix);
        im.setColorAt(i, color.copy(pal[age]).multiplyScalar(.84 + (i * 137 % 317) / 1000));
        bounds.expandByPoint(point.set(x-r, 0, z-r));
        bounds.expandByPoint(point.set(x+r, h, z+r));
      });
      cells.push({ im, bounds, tall: Uint8Array.from(keep, k => c.tall[k]) }); S.add(im);
      await K.breathe();
    }
    const frustum = new T.Frustum(), viewDir = new T.Vector3();
    S.cull = camera => {
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      // Stop drawing tiles beyond full fog, especially in landmark close-ups.
      const back = camera.getWorldDirection(viewDir).negate();
      frustum.planes[4].set(back, S.scene.fog.far - back.dot(camera.position));
      for (const cell of cells) cell.im.visible = frustum.intersectsBox(cell.bounds);
      // Shadows are drawn from a second pass over the city. From high up one shadow texel is tens of metres
      // (the map covers the whole view), so buildings cast none worth the pass: tiles cast only once a texel
      // is under 8 m, and only those the shadow map reaches.
      const sun = S._sun, fit = S._fit;
      if (sun && fit && fit.r) {
        const fine = 2 * fit.r / sun.shadow.mapSize.x < 8, c = sun.target.position, reach = fit.r * 1.42 + 700;
        for (const cell of cells) {
          const b = cell.bounds, dx = Math.max(b.min.x - c.x, 0, c.x - b.max.x), dz = Math.max(b.min.z - c.z, 0, c.z - b.max.z);
          const cast = fine && dx * dx + dz * dz < reach * reach;
          if (cell.cast === undefined) cell.cast = cell.im.castShadow;
          cell.im.castShadow = cell.cast && cast;
        }
      }
    };
    // today's landmarks (the neighbourhoods among them wear the painted facades: paint those in steps first)
    if (K.facades?.steps) await K.steps(K.facades.steps());
    for (const site of rule.late) {
      await K.slice();
      // Keep the map usable if a decorative pass fails after adding the model.
      const before = S.scene.children.length;
      try { site.place(S, D0, { lit: .8, full: true, reach: 1e9 }); }
      catch (error) { if (S.scene.children.length === before) throw error; console.warn(site.name + ' details incomplete', error); }
    }
    L.liberty(S, lib[0], lib[1], 1, { ry: -2.4, copper: true });
    // Up close, the full buildings and streets the scenes stand in take the boxes' place (city.js).
    S.closeUp = K.city.closeUp(S, { cells, clip, skip: [[...lib, 900]] });
    S.label(MCU.tower.forYear().name, met[0], 330, met[1]);
    S.label('Sanctum Sanctorum', san[0], 25, san[1]);
    S.label('Statue of Liberty, restored copper', lib[0], 97, lib[1]);
    // event pins
    S.pins = S.add(new T.Group()); const stood = [];
    S.choose = f => stood.forEach(([id, ...parts]) => { const on = f(id); parts.forEach(m => { m.visible = on; }); });
    const pinM = K.mat.basic({ color: '#ec1d24', transparent: true, opacity: .85, depthWrite: false });
    E.forEach((e, i) => { if (!EV_LL[e.id]) return; const [la, lo] = EV_LL[e.id], p = K.ll(D0, la, lo), hgt = 420 + (i % 6) * 300; const pin = new T.Mesh(new T.CylinderGeometry(5, 5, hgt, 8, 1, true), pinM); pin.position.set(p[0], hgt / 2, p[1]); const lamp = K.glow(S, '#ff3b3f', 110, p[0], hgt, p[1], .9); S.pins.add(pin, lamp); stood.push([e.id, pin, lamp]); S.labels.push({ t: `<b>${e.year.replace('c. ', '')}</b><i> · ${e.title}</i>`, p: new T.Vector3(p[0], hgt, p[1]), href: e.id, pin: 1 }); });
    const ov = { p: [-7600, 6800, 9200], t: [2600, 0, -5200], fov: 40 };
    S.cam = ov;
    S.flys = {
      city: ov,
      // from over the roofs across Bleecker Street, down onto the front
      sanctum: { p: [sanF.out(38)[0] + 6 * sanF.t[0], 46, sanF.out(38)[1] + 6 * sanF.t[1]], t: [sanF.x, 10, sanF.z], fov: 40 },
      tower: { p: [met[0] - 420, 260, met[1] + 560], t: [met[0], 180, met[1]], fov: 42 },
      liberty: { p: [lib[0] + 60, 62, lib[1] + 235], t: [lib[0] - 25, 38, lib[1] - 30], fov: 42 },
    };
    return S;
  }


  // ---------- render loop
  const vp = new T.Vector3(); let last = performance.now(), frame = 0, sizeW = 0, sizeH = 0, sizeDpr = 0, shiftY = null;
  // On scrolling pages the canvas lives in the document and is moved to the viewport each frame.
  // When the browser scrolls between two of our frames the canvas then moves with the stages instead of lagging behind them.
  let scrolls = !overlay && canvas.parentElement.classList.contains('gl-clip');
  // Label sizes only change with fonts and text, so measure once instead of forcing layout every frame.
  const remeasure = () => views.forEach(v => v.labelEls?.forEach(el => { el._w = el._h = 0; }));
  document.fonts?.addEventListener?.('loadingdone', remeasure); window.FONTS?.page.then(remeasure);
  // The map's haze follows the camera's height. Keep the nadir plane clear at every altitude;
  // oblique views still soften toward the horizon.
  function mapFog(S, d, elevation) {
    S.scene.fog.near = d * (1.3 + .4 * elevation);
    S.scene.fog.far = Math.min(98000, 8500 + d * 4.9);   // the sea ends 100 km out: gone into the haze before that
  }
  // opts.inset(): px of the stage covered by page UI. Move the picture's centre into the open part, easing so it never jumps.
  function shift(v, r, dt) {
    const ins = v.opts.inset?.(r), o = v.ofs || (v.ofs = { x: 0, y: 0 });
    const ox = ins ? (ins.l - ins.r) / 2 : 0, oy = ins ? (ins.t - ins.b) / 2 : 0, ease = reduce ? 1 : 1 - Math.exp(-dt * 8);
    o.x += (ox - o.x) * ease; o.y += (oy - o.y) * ease;
  }
  // The depth buffer is the standard one: a logarithmic buffer writes depth per pixel, which stops the GPU
  // rejecting hidden surfaces before shading them (it cost half to four fifths of the frame rate). Precision
  // comes from the near plane instead: as far out as the view allows, by the camera's distance and height.
  function clip(S, cam, target) {
    const d = cam.position.distanceTo(target), h = Math.abs(cam.position.y);
    cam.near = S.flys ? T.MathUtils.clamp(Math.min(.05 * d, .35 * h), 1, 3000) : T.MathUtils.clamp(.012 * d, S.nearest || .5, 12);   // S.nearest: metres, for a view that stands closer than half a metre to something (it costs precision far off; S.near is only the first guess)
    cam.far = S.far || 9000;
  }
  function lens(v, r, cam) {
    const o = v.ofs;
    cam.aspect = r.width / r.height;
    if (Math.abs(o.x) > .5 || Math.abs(o.y) > .5) cam.setViewOffset(r.width, r.height, -o.x, -o.y, r.width, r.height);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  }
  // One scene into the viewport and scissor already set.
  function paint(S, cam, target, r) {
    renderer.toneMappingExposure = S.exposure;
    if (S.cull) { cam.updateMatrixWorld(); S.cull(cam, views.some(v => v.trip)); }
    lamps(S);
    if (window.LOOK) LOOK.render(renderer, S, cam, target, r); else renderer.render(S.scene, cam);
    S.drawn = true;
  }
  // A still's hero camera stands in the street: an orbit or a zoom out would carry it into the houses. Pull it
  // back toward what it looks at until it is outside every building (and whatever else the scene says is solid).
  function keepOut(v, S) {
    const at = S.solid, p = v.cam.position, t = v.controls.target; if (!at && !S.blocked) return;
    const in1 = (x, z) => at(x, z) + .5 > p.y;
    const hit = () => (at && (in1(p.x, p.z) || in1(p.x + 1, p.z) || in1(p.x - 1, p.z) || in1(p.x, p.z + 1) || in1(p.x, p.z - 1))) || (S.blocked && S.blocked(p.x, p.y, p.z));
    let n = 0; while (n++ < 60 && hit()) p.lerp(t, .04);
    if (n > 1) v.cam.lookAt(t);
  }
  // Draw on demand. A frozen scene's picture only changes when the camera, the stage or the look does: a frame
  // that would be the same as the one on the canvas is not drawn at all (the canvas keeps it). `sig` is what the
  // last drawn frame of a view was made from. Flights, fades, scenes still running (the map, ?still=0), building,
  // staging and priming draw every frame, and a few more after they end. ?bench=1 or ?draw=1 draws always.
  const ALWAYS = /[?&](bench|draw)=1/.test(location.search), NSIG = 24;
  const pendingBatch = S => { const B = S._bt; return !!B && (B.queue.length > 0 || B.roots.some(R => R.t0 != null)); };
  // Is all of a view's picture there? The cloud gone (it holds the zoom back while it parts), the rest of the city in,
  // nothing still being drawn out of sight or joined into fewer draws. A scene shows well before that; the performance
  // check (tools/perf/run.mjs) counts only then. Returns what is still missing, '' when nothing is.
  const missing = v => {
    const S = v.S; if (v.state !== 'ready' || v.trip || !S) return 'scene';
    if (S.cityRest && !S._restSeen) { S._restSeen = true; S.cityRest.then(() => { S._restIn = true; }); }
    return v.mist ? 'cloud' : S.cityRest && !S._restIn ? 'city' : staging.some(w => w.S === S && w.group.parent) ? 'staging' : pendingBatch(S) || S.frozen && (S.ups.length || !S._skips) ? 'batches' : '';
  };
  // An instanced set none of whose copies is in view is skipped, by the camera and by the sun's shadow pass alike. three.js
  // r147 never skips one: it only knows the bounds of a single copy, at the origin. So here a set has bounds of its own round
  // all its copies, worked out again when they change. Left alone: what moves its points by more than its matrices do (its
  // own attributes per copy, a shader's), and all of a scene until it stands still with everything joined (lib.js batch).
  const inFrustum = T.Frustum.prototype.intersectsObject, bb = new T.Box3(), bm = new T.Matrix4(), TINTS = new Set(['wallTint', 'roofTint']);
  function around(o) {
    const g = o.geometry, A = o.instanceMatrix, c = o._round;
    if (c && c.v === A.version && c.n === o.count && c.g === g && c.a === A) return c.box;
    const one = new T.Box3().setFromBufferAttribute(g.attributes.position), box = new T.Box3();   // not g's bounds: a far tile keeps the whole set's there (city.js)
    for (let i = 0; i < o.count; i++) box.union(bb.copy(one).applyMatrix4(bm.fromArray(A.array, i * 16)));
    box.expandByScalar(1);   // leaves in the wind
    o._round = { v: A.version, n: o.count, g, a: A, box }; return box;
  }
  T.Frustum.prototype.intersectsObject = function (o) {
    return o.isInstancedMesh && o._skips ? o.count > 0 && this.intersectsBox(bb.copy(around(o)).applyMatrix4(o.matrixWorld)) : inFrustum.call(this, o);
  };
  function skips(S) {
    if (!S.frozen || !S.drawn || S._skips || pendingBatch(S) || staging.some(w => w.S === S)) return;
    S._skips = true;
    S.scene.traverse(o => {
      if (!o.isInstancedMesh || o.frustumCulled || o.userData.dynamic || o.userData.keep || o.morphTexture || [].concat(o.material).some(m => !m || m.isShaderMaterial)) return;
      const a = o.geometry.attributes; for (const n in a) if (a[n].isInstancedBufferAttribute && !TINTS.has(n)) return;
      o._skips = true; o.frustumCulled = true;
    });
  }
  let sid = 0, drewLast = false, govT = 0, govOK = false;
  function sigOf(v, r, top, out) {
    const c = v.cam, p = c.position, q = c.quaternion, t = v.controls.target, o = v.ofs, S = v.S;
    out[0] = p.x; out[1] = p.y; out[2] = p.z; out[3] = q.x; out[4] = q.y; out[5] = q.z; out[6] = q.w; out[7] = t.x; out[8] = t.y; out[9] = t.z;
    out[10] = c.fov; out[11] = r.left; out[12] = r.top; out[13] = r.width; out[14] = r.height; out[15] = Math.round(o.x * 4) / 4; out[16] = Math.round(o.y * 4) / 4;
    out[17] = top; out[18] = S._sid || (S._sid = ++sid); out[19] = window.LOOK ? LOOK.level : 0; out[20] = v.labelEls.length; out[21] = c.near;
    out[22] = S.exposure; out[23] = S.scene.children.length;
  }
  const TOL = [1e-4, 1e-4, 1e-4, 2e-6, 2e-6, 2e-6, 2e-6, 1e-4, 1e-4, 1e-4, 1e-4, .01, .01, .01, .01, .01, .01, .01, 0, 0, 0, 1e-4, 0, 0];
  const sigSame = (a, b) => { for (let i = 0; i < NSIG; i++) if (Math.abs(a[i] - b[i]) > TOL[i]) return false; return true; };
  function loop(now) {
    requestAnimationFrame(loop); ticked = performance.now();
    const step = (now - last) / 1000, dt = Math.min(.05, step); last = now; frame++;
    const W = innerWidth, H = innerHeight, lone = views.find(v => v.swoop), crisp = overlay && views.length > 0 && (lone ? !!lone.S?.crisp : views.every(v => v.on && v.S?.crisp));
    // A light scene drawn by hand (S.crisp) gets every pixel of the screen; the others stop a little short of it.
    const dpr = Math.min(devicePixelRatio, crisp ? 2 : 1.75) * (window.LOOK?.state.scale || 1);
    // Size the buffer and the element together, in px: 100vh is not innerHeight on mobile.
    if (W !== sizeW || H !== sizeH || dpr !== sizeDpr) { sizeW = W; sizeH = H; sizeDpr = dpr; renderer.setPixelRatio(dpr); renderer.setSize(W, H, true); redraw(); }
    if (scrolls && scrollY !== shiftY) { shiftY = scrollY; canvas.style.transform = `translate3d(0,${shiftY}px,0)`; }
    // The governor (look.js) lowers quality for a machine that cannot hold the frame rate. It judges the steady
    // picture only: frames spent flying, building or drawing a new scene out of sight are not the machine's pace.
    const top = overlay || !header ? 0 : header.getBoundingClientRect().bottom;
    for (const R of reels) R.step(dt, top);
    let busy = reels.some(R => R.fade) || staging.some(w => w.kick && views.some(v => v.S === w.S)) || views.some(v => v.trip || v.mist || v.state === 'loading');
    queue();
    const Se = eager && !views.some(v => v.trip || stroll(v)) ? built.get(eager) : null;
    if (Se && (Se.drawn || Se.costly && guessed)) eager = null;
    const priming = !!Se && !Se.drawn && !!eager;
    // First, move everything to this frame's state and see whether any view's picture changed.
    const late1 = stageable();
    let live = busy || priming || late1 || ALWAYS;
    for (const v of views) {
      const r = v.r = v.el.getBoundingClientRect(); v.on = v.wrapped = false;
      if (lone && v !== lone) { v.shown = false; continue; }   // the page under a swoop waits its turn
      if (v.mist && v.state !== 'error') { misty(v, Math.min(.12, step), r.width > 0 && r.height > 0 && r.bottom > top && r.top < H && v.el.getClientRects().length > 0); live = true; }
      const near = r.bottom > -H * 1.2 && r.top < H * 2.2;
      const R = v.opts.reel;
      // (a picture that is leaving has its frames to itself until the cloud has closed over it; an empty stage has nothing to keep smooth)
      if (near && v.state === 'idle' && !(v.mist?.veil < 1 && v.past) && (!R || R.due(v)) && v.el.getClientRects().length > 0) { build(v); live = true; }
      if (R && !R.showing(v)) { v.shown = false; continue; }
      if (v.trip) { live = true; continue; }
      if (v.mist && v.state !== 'ready') { v.wrapped = r.width > 0 && r.bottom > top && r.top < H; v.shown = false; continue; }
      if (v.state !== 'ready' || !r.width || !r.height || r.bottom <= top || r.top >= H || !v.el.getClientRects().length) { if (v.shown) { v.shown = false; live = true; } continue; }
      const S = v.S; v.on = true; skips(S);
      // What a still keeps from one frame to the next (the water's mirrored picture, core/water.js) is made again each time more
      // of the view is there, and once more when all of it is: a picture taken through the parting cloud or before the rest of
      // the city came in is not the one that stays.
      { const w = missing(v); if (w !== v._miss) { v._miss = w; S.stamp = (S.stamp | 0) + 1; redraw(3); } }
      if (S.frame !== frame) {
        S.frame = frame;
        if (S.frozen) { if (late(S)) redraw(); if (S._sky && S._sky.settle && !S._sky.settle()) { redraw(); live = true; } }   // a still's sky is made after its clock stopped
        else { S.t += reduce ? 0 : dt; for (const f of S.ups) f(S.t, reduce ? 0 : dt); live = true; }
      }
      if (v.fly) {
        const f = v.fly, k = reduce ? 1 : f.quiet ? f.u = Math.min(1, (f.u || 0) + Math.min(dt, .034) / 1.8) : T.MathUtils.clamp((now - f.t0) / 1800, 0, 1);   // quiet: from one viewpoint to another (core/viewpoints.js). Nothing is built meanwhile, and a slow frame slows it down
        const e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
        v.cam.position.lerpVectors(f.p0, f.p1, e);
        v.controls.target.lerpVectors(f.q0, f.q1, e);
        if (f.lift) v.cam.position.y += f.lift * Math.sin(Math.PI * e);   // over what stands between (core/viewpoints.js)
        v.cam.fov = T.MathUtils.lerp(f.f0, f.f1, e);
        if (k === 1) v.fly = null;
      }
      if (v.swing && !reduce) {
        const a = v.azimuth + v.swing * Math.sin((S.t - (v.swingStart || 0)) * .055);
        const p = v.cam.position, t = v.controls.target, radius = Math.hypot(p.x - t.x, p.z - t.z);
        p.x = t.x + radius * Math.sin(a); p.z = t.z + radius * Math.cos(a);
      }
      const spin = v.controls.autoRotate; if (v.hold || v.hot >= 0) v.controls.autoRotate = false;
      v.controls.update(); v.controls.autoRotate = spin; if (S.turn) window.OPENINGS.turn(v);
      if (S.maxPolar && v.cam.position.y < (S.camFloor ?? .8)) { v.cam.position.y = S.camFloor ?? .8; v.cam.lookAt(v.controls.target); }
      if (S.frozen) keepOut(v, S);
      // A passive view's camera is the scene's own: k runs from -1 to 1 over its turn in a reel, 0 when it stands still.
      if (v.opts.passive && S.cover) { v.cam.aspect = r.width / r.height; S.cover(v.cam, v.controls.target, R ? v.u / R.hold * 2 - 1 : 0); v.cam.updateMatrixWorld(); }
      if (S.flys) { const d = v.cam.position.distanceTo(v.controls.target); if (!v.swoop && !v.mist) S.closeUp?.(v.cam.position, v.controls.target, v.fly ? v.fly.p1.distanceTo(v.fly.q1) : d, v.fly?.q1); mapFog(S, d, (v.cam.position.y - v.controls.target.y) / d); }
      if (v.swoop) { swooping(v, r, now); live = true; } else shift(v, r, dt);
      clip(S, v.cam, v.controls.target); lens(v, r, v.cam);
      if (!v.sig) { v.sig = new Float64Array(NSIG); v.sig0 = new Float64Array(NSIG).fill(NaN); }
      sigOf(v, r, top, v.sig);
      if (!v.shown || (S._w && S._w.anim) || pendingBatch(S) || !sigSame(v.sig, v.sig0)) live = true;
    }
    if (live) redraw(2);
    if (dirty <= 0) { drewLast = false; return; }
    dirty--;
    renderer.setScissor(0, 0, W, H); renderer.setClearColor(0, 0); renderer.clear();
    if (late1) stage(6);
    if (priming) { prime(Se, 8); busy = true; }
    // Only on a frame that follows a drawn frame: the gap after frames that drew nothing is not a slow frame.
    if (busy || !drewLast) govOK = false;
    if (!busy && window.LOOK) { const pn = performance.now(); if (govOK || pn - govT > 250) { LOOK.govern(); govT = pn; govOK = true; } }
    drewLast = true;
    for (const v of views) {
      const r = v.r;
      if (v.trip) { if (r.width && r.height && v.el.getClientRects().length) drawTrip(v, r, dt, W, H, top); v.shown = false; continue; }
      if (!v.on && !v.wrapped) continue;
      const S = v.S;
      if (v.on) { v.shown = true; v.sig0.set(v.sig); }
      const y = H - r.bottom, sy = Math.max(y, 0), st = Math.min(r.bottom, H) - Math.max(r.top, top);
      renderer.setViewport(r.left, y, r.width, r.height);
      renderer.setScissor(r.left, sy, r.width, Math.max(0, st));
      if (v.wrapped) { if (v.past) paint(v.past.S, v.past.cam, v.past.q, r); if (v.mist.veil > .002) fog(v.mist, r); continue; }
      const F = v.opts.reel?.fade;
      if (F && v === F.from) continue;   // drawn below, with the one that fades in over it
      if (F && F.from.on) { const p = F.from, dpr = renderer.getPixelRatio(); paint(p.S, p.cam, p.controls.target, r); keep(r, y, Math.floor(r.width * dpr), Math.floor(r.height * dpr), dpr); }
      const o = v.iris;
      if (o) { const x = Math.max(r.left, o.x - o.r - 1), b = Math.max(sy, H - o.y - o.r - 1); renderer.setScissor(x, b, Math.max(0, Math.min(r.right, o.x + o.r + 1) - x), Math.max(0, Math.min(sy + st, H - o.y + o.r + 1) - b)); }
      paint(S, v.cam, v.controls.target, r);
      if (o) iris(o, H);
      if (F && F.from.on) layOver(F.k);
      if (v.mist && v.mist.veil > .002) fog(v.mist, r);
      // No label for a spot under the stage's own buttons. Their box only moves when the stage is resized.
      if (v.ctl && (v.ctlW !== r.width || v.ctlH !== r.height)) {
        v.ctlW = r.width; v.ctlH = r.height; const c = v.ctl;
        v.ctlBox = [c.offsetLeft, c.offsetTop, c.offsetLeft + c.offsetWidth, c.offsetTop + c.offsetHeight];
      }
      const taken = v.ctlBox ? [v.ctlBox] : [], laid = [], kept = !!(S.flys || S.sees);
      // opts.avoid(): page UI drawn over the stage (viewport rects). A spot under it cannot be pointed at.
      v.opts.avoid?.().forEach(b => { if (b && b.width) taken.push([b.left - r.left, b.top - r.top, b.right - r.left, b.bottom - r.top]); });
      // Scenes show the one label being pointed at. The city map and the globe keep their labels up: the one pointed at is placed
      // first, then every other that fits.
      const place = (l, i) => {
        const el = v.labelEls[i]; if (!el) return;
        const hot = v.hot === i; if (el._hot !== hot) { el._hot = hot; el.classList.toggle('hot', hot); el._w = 0; }
        if (l.o) { l.o.getWorldPosition(l.p); l.p.y += l.dy; }
        vp.copy(l.p).project(v.cam);
        let vis = (!l.pin || S.pins?.visible && marked(l.href)) && (!S.sees || S.sees(l, v.cam)) && vp.z >= -1 && vp.z < 1 && Math.abs(vp.x) < 1.02 && Math.abs(vp.y) < 1.02;
        const x = (vp.x + 1) / 2 * r.width, y = (1 - vp.y) / 2 * r.height;
        vis = vis && x >= 0 && x <= r.width && y >= 0 && y <= r.height && !taken.some(t => x > t[0] && x < t[2] && y > t[1] && y < t[3]);
        v.spots[i] = vis ? [x, y, !!l.pin] : null;
        vis = vis && (hot || kept);
        if (vis) {
          const w = el._w || (el._w = el.offsetWidth), h = el._h || (el._h = el.offsetHeight);
          const left = T.MathUtils.clamp(l.left ? x + 1 - w : x - 1, 0, Math.max(0, r.width - w)), up = Math.max(2, y - h - 11);
          if (kept && (y - h - 11 < 0 || taken.concat(laid).some(t => left < t[2] + 4 && left + w > t[0] - 4 && up < t[3] + 3 && up + h > t[1] - 3))) vis = false;
          else {
            if (kept) laid.push([left, up, left + w, up + h]);
            el.style.setProperty('--anchor', (x - left).toFixed(1) + 'px');
            el.style.transform = `translate(${left.toFixed(1)}px,${up.toFixed(1)}px)`;
          }
        }
        if (el._vis !== vis) { el._vis = vis; el.style.visibility = vis ? 'visible' : 'hidden'; }
      };
      if (S.labels[v.hot]) place(S.labels[v.hot], v.hot);
      S.labels.forEach((l, i) => { if (i !== v.hot) place(l, i); });
    }
    if (asked.length) hand();
  }
  requestAnimationFrame(loop);
  // A view's scene is started by the frame loop. A page in sight whose frames do not come (seen once in a hundred openings:
  // 22 s before the first), or whose view is in sight and still not started after 4 s of frames, starts it from a timer.
  // (no frames: none between two turns of the timer and none for a second; one long step of a builder is not that)
  let ticked = performance.now(), tick0 = 0;
  setInterval(() => {
    const dry = ticked === tick0; tick0 = ticked;
    if (document.hidden) return;
    const now = performance.now(), still = dry && now - ticked > 1000, H = innerHeight || document.documentElement.clientHeight || 1e9;
    for (const v of views) {
      if (v.state !== 'idle' || !v.key || v.waits !== v.key) { v.waits = v.state === 'idle' ? v.key : null; v.since = now; continue; }
      const r = v.el.getBoundingClientRect(), R = v.opts.reel;
      if (!v.el.getClientRects().length || r.bottom <= 0 || r.top >= H || R && !R.due(v) || views.some(o => o.swoop && o !== v)) continue;
      if (still) { if (v.mist) v.mist.veil = 1; v.past = null; }
      else if (now - v.since < 4000 || v.mist?.veil < 1 && v.past) continue;
      console.warn('View started by the timer', v.key, still ? 'no frame for ' + Math.round(now - ticked) + ' ms' : 'frames run', [r.top, r.bottom, innerHeight].map(Math.round).join(' '));
      build(v);
    }
  }, 500);
  // What the page holds on the graphics card, for a check from outside: counts, and bytes as calculated from sizes and formats
  // (not read from the driver). scenes: those kept; skies: sky.js's cloud panoramas and reflection maps; mirrors: water's;
  // shadows: the shadow maps of kept scenes' lights; targets: every other render target (the screen passes, the cloud, bakes).
  function held() {
    const px = t => t.width * t.height * (t.depth || 1), bpp = t => (t.texture.type === T.HalfFloatType ? 8 : t.texture.type === T.FloatType ? 16 : 4) * Math.max(1, t.samples ? 1 + t.samples : 1) + (t.depthBuffer || t.depthTexture ? 4 * Math.max(1, t.samples || 1) : 0);
    const sky = K.sky?.held ? K.sky.held() : {}, out = { scenes: built.size, keys: [...built.keys()], building: building.size, ...sky, mirrors: 0, mirrorBytes: 0, shadows: 0, shadowBytes: 0, targets: 0, targetBytes: 0, engineReflections: environments.size, engineReflectionBytes: 0 };
    for (const e of environments.values()) out.engineReflectionBytes += px(e) * 8;
    const mirror = new Set(); for (const S of built.values()) S.scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const u of Object.values(m?.uniforms || {})) if (u && u.value && u.value.isRenderTargetTexture) mirror.add(u.value); if (o.isLight && o.shadow && o.shadow.map) { out.shadows++; out.shadowBytes += px(o.shadow.map) * 8; } });
    for (const t of targets) { const n = px(t) * bpp(t); if (t.texture.userData.mirror || mirror.has(t.texture) && t.texture.type === T.HalfFloatType && t.depthBuffer) { out.mirrors++; out.mirrorBytes += n; } else { out.targets++; out.targetBytes += n; } }
    const m = renderer.info.memory; out.geometries = m.geometries; out.textures = m.textures; out.programs = renderer.info.programs.length;
    out.bytes = (out.panoramaBytes || 0) + (out.reflectionBytes || 0) + out.mirrorBytes + out.shadowBytes + out.targetBytes + out.engineReflectionBytes;
    return out;
  }
  window.NYC = { held, renderer, redraw, still: STILL, makeView, makeReel, show, travel, warm, next, need: key => need(key).catch(() => {}), soon, has: key => built.has(key), fly, dolly, resetView, flyToEvent, only, swoop, takeOver, handBack, picture, missing, drawn: key => !!built.get(key)?.drawn, views, EV_LL, events: E };
}
