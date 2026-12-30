// 616 — the seventeen event scenes, each built on its real neighborhood
window.SC = (() => {
  const { T, ll, mg, GRID, UP, std, emis, box, cyl, glow, fire, haze, spell, streak, sign, panel, rng, cars, crowd, rain } = K;
  const { V3, rod } = L;

  // ---------- spatial helpers over real footprints
  function pip(x, z, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function index(lots) {
    const G = new Map(), key = (i, j) => i * 100000 + j;
    lots.forEach(l => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of l.ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } l.bb = [x0, x1, z0, z1]; for (let i = Math.floor(x0 / 40); i <= Math.floor(x1 / 40); i++) for (let j = Math.floor(z0 / 40); j <= Math.floor(z1 / 40); j++) { const k = key(i, j); if (!G.has(k)) G.set(k, []); G.get(k).push(l); } });
    const at = (x, z) => G.get(key(Math.floor(x / 40), Math.floor(z / 40))) || [];
    return {
      at, inside(x, z, pad = 0) { for (const l of at(x, z)) { const b = l.bb; if (x < b[0] - pad || x > b[1] + pad || z < b[2] - pad || z > b[3] + pad) continue; if (pip(x, z, l.ring)) return l; if (pad) for (const [dx, dz] of [[pad, 0], [-pad, 0], [0, pad], [0, -pad]]) if (pip(x + dx, z + dz, l.ring)) return l; } return null; },
      near(x, z) { let best = null, bd = 1e18; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const l of at(x + i * 40, z + j * 40)) { const d = (l.x - x) ** 2 + (l.z - z) ** 2; if (d < bd) { bd = d; best = l; } } return best; }
    };
  }
  const edgeAng = ring => { let best = 0, bl = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > bl) { bl = L; best = Math.atan2(b[1] - a[1], b[0] - a[0]); } } return best; };
  function spots(ix, n, cx, cz, rad, R, pad = 3) {
    const out = []; let tries = 0;
    while (out.length < n && tries++ < n * 60) {
      const a = R() * 6.283, r = Math.sqrt(R()) * rad, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (ix.inside(x, z, pad)) continue;
      const nb = ix.near(x, z); if (!nb || Math.hypot(nb.x - x, nb.z - z) > 60) continue;
      out.push([x, z, -edgeAng(nb.ring)]);
    }
    return out;
  }
  function inLand(D, x, z) { for (const p of D.land) { const o = K.toPts(p[0]); if (pip(x, z, o) && !p.slice(1).some(h => pip(x, z, K.toPts(h)))) return true; } return false; }
  function toWater(D, x, z, dx, dz) { for (let s = 0; s < 400; s++) { if (!inLand(D, x + dx * s * 5, z + dz * s * 5)) return [x + dx * s * 5, z + dz * s * 5]; } return [x, z]; }
  function facing(ix, x, z) { let best = 0, bs = 1e9; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, dx = Math.sin(a), dz = Math.cos(a); let s = 1; while (s < 60 && ix.inside(x + dx * s, z + dz * s)) s++; if (s < bs) { bs = s; best = a; } } return best; }

  // The neighbourhood every scene starts from: sky, light, land and water, streets, the real buildings. In steps
  // (a generator): baseA(...) is awaited by builders that slice (engine.js K.steps lets frames through between
  // steps); base(...) runs it at once. Same work either way.
  // The sky and the light are not the scene's to choose: look.js makes them from the scene's row in WHEN (place, date,
  // hour, weather). o: { shadow, at } the sun's shadow box, lit: window light, wet, land, cut, filter, split.
  // (o.own: the Void alone hands over a sky and light of its own.)
  function* baseParts(S, D, o = {}, old) {
    if (typeof o === 'string') o = old || {};   // a scene file from before: it named a light here, which is no longer read
    const p = LOOK.start(S, S.key, { size: o.shadow, at: o.at, own: o.own });
    yield;
    K.landSea(S, D, { night: p.night, rain: !!(o.wet ?? p.wet), ...o.land });
    yield;
    S.streets = K.streetsParts ? yield* K.streetsParts(S, D, { wet: o.wet ?? !!p.wet }) : K.streets(S, D, { wet: o.wet ?? !!p.wet });
    yield;
    const lit = o.lit ?? p.lit;
    const city = K.realCityParts || function* (S, D, q) { return K.realCity(S, D, q); };
    const parts = o.split
      ? [yield* city(S, D, { lit, cut: o.cut, roofTop: o.roofTop, filter: (x, z, h, y) => o.split(x, z) && (!o.filter || o.filter(x, z, h, y)) }), yield* city(S, D, { lit, cut: o.cut, roofTop: o.roofTop, filter: (x, z, h, y) => !o.split(x, z) && (!o.filter || o.filter(x, z, h, y)) })]
      : [yield* city(S, D, { lit, cut: o.cut, roofTop: o.roofTop, filter: o.filter })];
    yield;
    const lots = parts.flatMap(p => p.lots);
    const ix = index(lots); S._ix = ix;
    // The scene is an overlay: the rest of the shared city streams in around it, out to the fog,
    // with the same year filter, cuts and lighting.
    K.city?.around(S, D, { lit, night: o.night, cut: o.cut, filter: o.filter, land: o.land, roofTop: o.roofTop });
    return { lots, ix, parts, lit };
  }
  const drain = it => { let r; while (!(r = it.next()).done); return r.value; };
  const base = (...a) => drain(baseParts(...a));
  const baseA = (...a) => K.steps ? K.steps(baseParts(...a)) : Promise.resolve(base(...a));
  const pause = force => K.slice?.(force);
  const cam = (p, t, fov = 42) => ({ p, t, fov });
  // Lift a camera until its line of sight to the target is clear of buildings, at its start angle
  // and for most of the orbit (the views auto-rotate a full circle).
  function clearCam(S) {
    const ix = S._ix, c = S.cam; if (!ix || !c) return;
    const [tx, ty, tz] = c.t, R0 = Math.hypot(c.p[0] - tx, c.p[2] - tz), a0 = Math.atan2(c.p[0] - tx, c.p[2] - tz);
    const blocked = (a, y, R) => { const px = tx + Math.sin(a) * R, pz = tz + Math.cos(a) * R; for (let k = 2; k <= 40; k++) { const u = k / 40, x = tx + (px - tx) * u, z = tz + (pz - tz) * u, yy = ty + (y - ty) * u; if (u * R < 6) continue; const l = ix.inside(x, z, k === 40 ? 2 : 0); if (l && l.h + 1.5 > yy) return true; } return false; };
    const score = (y, R) => { if (blocked(a0, y, R)) return 99; let n = 0; for (const d of [-.8, -.55, -.3, .3, .55, .8]) n += blocked(a0 + d, y, R) ? 1 : 0; return n; };
    const y0 = c.p[1], cap = S.noLift ? y0 + 40 : Math.max(y0 * 2.2, y0 + 90);
    let best = null;
    for (const f of [1, .85, .7, .55]) for (let y = y0; y <= cap; y += Math.max(5, R0 * .05)) { const sc = score(y, R0 * f); if (sc <= 1) { const cost = (y - y0) + (1 - f) * R0 * 1.4; if (!best || cost < best.cost) best = { y, f, cost }; break; } }
    if (!best) for (let y = cap; y < cap + 600; y += 10) if (!blocked(a0, y, R0)) { best = { y, f: 1 }; break; }
    if (!best) return;
    c.p = [tx + Math.sin(a0) * R0 * best.f, best.y, tz + Math.cos(a0) * R0 * best.f];
    S.swing = .8;
  }

  // =============================================================== 2012 battle / 2023 heist / Void
  // Characters come from characters.js (window.CH) when it is present; scenes still build without it.
  // Seat the Sanctum on the real lot at 177 Bleecker Street: cut exactly that building (and a matching
  // twin lot if the model needs the width), face it onto the nearest real roadbed, and scale it to fit.
  const SANCTUM_LL = [40.72915, -74.00008];
  function fitSanctum(D) {
    // The one Sanctum stands on its real lots through the MCU sites registry (mcu-sites.js): report
    // where, and leave the lots and the model to it.
    if (window.MCU) { const f = MCU.sanctum.frame(D), o = f.out(0); return { x: f.mid[0], z: f.mid[1], ry: f.ry, sx: 1, sy: 1, sz: 1, front: o, ids: new Set(), keep: () => true, H: 19.6, registry: true }; }
    const s0 = ll(D, SANCTUM_LL[0], SANCTUM_LL[1]);
    const L = D.b.map((b, i) => { const r = K.toPts(b[2]); let x = 0, z = 0; r.forEach(p => { x += p[0]; z += p[1]; }); return { i, r, x: x / r.length, z: z / r.length, h: b[0] / 10, y: b[1] }; });
    let l0 = L.find(l => pip(s0[0], s0[1], l.r)) || L.reduce((a, l) => Math.hypot(l.x - s0[0], l.z - s0[1]) < Math.hypot(a.x - s0[0], a.z - s0[1]) ? l : a);
    const onRoad = (x, z) => (D.road || []).some(p => pip(x, z, K.toPts(p[0])) && !p.slice(1).some(h => pip(x, z, K.toPts(h))));
    const dirTo = (x, z) => { let best = null; for (let k = 0; k < 32; k++) { const a = k / 32 * 6.283, dx = Math.sin(a), dz = Math.cos(a); for (let d = 1; d < 45; d += .75) if (onRoad(x + dx * d, z + dz * d)) { if (!best || d < best.d) best = { d, a }; break; } } return best; };
    const share = (a, b) => a.r.filter(p => b.r.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < .6)).length >= 2;
    const proj = (set, ax) => { let lo = 1e9, hi = -1e9; set.forEach(l => l.r.forEach(p => { const v = p[0] * ax[0] + p[1] * ax[1]; lo = Math.min(lo, v); hi = Math.max(hi, v); })); return [lo, hi]; };
    let set = [l0];
    const d0 = dirTo(l0.x, l0.z), a = d0 ? d0.a : 0, n = [Math.sin(a), Math.cos(a)], t = [n[1], -n[0]];
    const w0 = proj(set, t); if (w0[1] - w0[0] < 11) {
      const twin = L.filter(l => l !== l0 && Math.abs(l.h - l0.h) < 1 && share(l, l0)).sort((p, q) => Math.abs(proj([p], n)[1] - proj([l0], n)[1]) - Math.abs(proj([q], n)[1] - proj([l0], n)[1]))[0];
      if (twin) set.push(twin);
    }
    const [wl, wh] = proj(set, t), [dl, dh] = proj(set, n);
    const W = wh - wl, Dp = dh - dl, cw = (wl + wh) / 2, cd = (dl + dh) / 2;
    const x = t[0] * cw + n[0] * cd, z = t[1] * cw + n[1] * cd;
    const H = Math.max(...set.map(l => l.h));
    const ids = new Set(set.map(l => l.i)), keys = new Set(set.map(l => l.x.toFixed(2) + ',' + l.z.toFixed(2)));
    return { x, z, ry: a, sx: Math.min(1.4, Math.max(.7, W / 15)), sz: Math.min(1.6, Math.max(.7, Dp / 20)), sy: Math.min(1.3, Math.max(.85, H / 17)), front: [x + n[0] * Dp / 2, z + n[1] * Dp / 2], ids, keep: (cx, cz) => !keys.has(cx.toFixed(2) + ',' + cz.toFixed(2)), H };
  }
  function placeSanctum(S, F, lit) { if (F.registry) return null; const g = L.sanctum(S, F.x, F.z, F.ry, lit); if (g) g.scale.set(F.sx, F.sy, F.sz); return g; }
  // Default character placements. staging.js (window.STAGE[sceneKey]) can take over a scene's cast:
  // the defaults are then recorded in S.castDefaults / S.rides instead of being built here.
  const staged = S => !!(window.STAGE && STAGE[S.key]);
  function cast(S, list) { if (staged(S)) { (S.castDefaults = S.castDefaults || []).push(...list); return []; } if (!window.CH) return []; return list.map(([kind, x, y, z, o = {}]) => { try { const k = CH.kinds.includes(kind) ? kind : kind.split('-')[0]; return CH.figure(S, k, x, z, { y, ...o }); } catch (e) { console.warn('figure', kind, e); return null; } }).filter(Boolean); }
  function rideAlong(S, obj, kind, o = {}) { if (staged(S)) { (S.rides = S.rides || []).push({ obj, kind, o }); return null; } if (!window.CH || !obj) return null; const S0 = { add: g => obj.add(g), up: f => S.up(f), label: () => {} }; let f; try { f = CH.figure(S0, CH.kinds.includes(kind) ? kind : kind.split('-')[0], 0, 0, o); } catch (e) { return null; } obj.children.forEach(c => { if (c !== f && c.isMesh) c.visible = false; }); return f; }
  async function midtownCore(S, D, o) {
    const gct = ll(D, 40.75272, -73.97723), met = ll(D, 40.75352, -73.97653), chr = ll(D, 40.75162, -73.97546);
    const B = await baseA(S, D, { cut: [[met[0], met[1], 48]], shadow: 600, at: [met[0], 0, met[1]], roofTop: o.fine ? .16 : 0 });
    await pause();
    const tw = L.tower(S, met[0], met[1], { ry: GRID + Math.PI, sign: o.sign, logo: o.logo, variant: o.variant || (o.logo ? 'avengers' : 'stark2012'), lit: B.lit + .6 });
    // Grand Central, the viaduct round it, the Chrysler Building and the streets between are the city's own
    // (districts/gct.js). The scenes here bring their own wrecks and crowds.
    await pause();
    const mid = K.districts.use(S, D, 'gct', { without: o.without || ['traffic', 'crowd'], fine: o.fine });
    await pause();
    return { B, gct, met, chr, tw, mid };
  }
  async function battle(S, D, heist) {
    const { B, gct, met, chr, mid } = await midtownCore(S, D, { sign: 'STARK', fine: true });
    // As in the film: the Tesseract beam fires straight up from the roof into a flat portal directly overhead.
    const top = 268, pc = [met[0], 560, met[1]];
    L.portal(S, pc[0], pc[1], pc[2], 175, { rx: Math.PI / 2 });
    const beam = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, pc[1] - top, 12, 1, true), K.mat.basic({ color: '#bfe2ff', transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false }));
    beam.position.set(met[0], (pc[1] + top) / 2, met[1]); S.add(beam);
    const halo = new T.Mesh(new T.CylinderGeometry(5, 5, pc[1] - top, 16, 1, true), K.mat.basic({ color: '#7fc4ff', transparent: true, opacity: .18, blending: T.AdditiveBlending, depthWrite: false }));
    halo.position.copy(beam.position); S.add(halo);
    S.up(t => { beam.material.opacity = .7 + Math.sin(t * 13) * .15; halo.scale.x = halo.scale.z = 1 + Math.sin(t * 7) * .15; });
    glow(S, '#aee0ff', 40, met[0], top, met[1], 1);
    await pause();
    // Leviathans, skiff swarm and foot soldiers: chitauri.js
    // Real scale: the Avengers stand on the viaduct deck in front of Grand Central, 1.8 m tall among 2 m soldiers.
    // They stand where the bridge from Pershing Square lands on the roadway in front of the terminal (the district's anchor).
    const hp = mid.at('hero'), hero = [hp[0], hp[2]], deckY = mid.anchors.deckY;
    const { lev, divers } = CHI.invasion(S, { met, gct, chr, pc, heist, ix: B.ix, when: K.still ? 28 : null, gc: mid.anchors.terminal, hero: [hero[0], deckY, hero[1]], spots: spots(B.ix, heist ? 30 : 80, gct[0], gct[1], 300, rng(31), 2) });
    // the still's frame: origin at the Avengers on the deck, x to the east side of Park Avenue, z south along it
    const sx = Math.sin(GRID), sz = Math.cos(GRID), fr = (lx, ly, lz) => [hero[0] + lx * sz + lz * sx, deckY + ly, hero[1] - lx * sx + lz * sz];
    S.frameAt = fr; S.maxPolar = Math.PI * .8;
    await pause();
    const R = rng(4);
    // caught where they were: each facing the way its street runs (the district knows the one-way streets round the terminal)
    const wrong = s => { const p = mid.local([s[0], 0, s[1]]); return mid.anchors.way(p[0], p[2], Math.cos(s[2]), -Math.sin(s[2])) < 0; };
    // none on the bridge or its ramp, and none where the still lays out its own (battleStreets)
    const beds = (D.road || []).map(p => { const r = p.map(K.toPts), xs = r[0].map(q => q[0]), zs = r[0].map(q => q[1]); return { r, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; });
    const paved = (x, z) => !beds.length || beds.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pip(x, z, b.r[0]) && !b.r.slice(1).some(h => pip(x, z, h)));
    const clear = s => { if (!paved(s[0], s[1])) return false; const [px, , pz] = mid.local([s[0], 0, s[1]]), [X, Z] = mid.anchors.local(px, pz); return !(Math.abs(X) < (heist ? 11 : 24) && Z > 55 && Z < (heist ? 232 : 330)) && (heist || !(Math.abs(X) < 152 && Z > 62 && Z < 90)); };
    cars(S, spots(B.ix, 260, gct[0], gct[1], 450, R, 2.5).filter(clear).map(s => { const coin = R() < .5, w = wrong(s), w2 = wrong([s[0], s[1], s[2] + Math.PI]); return [s[0], s[1], s[2] + (w ? Math.PI : w2 ? 0 : coin ? Math.PI : 0) + (R() - .5) * .3, R() < .22 ? 1.4 : 0]; }));
    const fires = [mg(gct, -70, 95), mg(gct, 90, 140), mg(gct, -140, -60), mg(chr, -40, 30), mg(gct, 30, 230), mg(met, 120, 120)];
    fires.forEach(([x, z], i) => fire(S, x, 0, z, 1 + (i % 3) * .4));
    haze(S, fires.map(([x, z]) => [x, 40, z]), heist ? '#a9c8c6' : '#b7a891', 160, .28);
    await pause();
    S.label('Stark Tower', met[0], 300, met[1]);
    S.label('Chitauri portal', pc[0], pc[1] + 40, pc[2]);
    if (!(K.still && heist)) for (const [name, x, y, z] of mid.anchors.labels) S.label(name, ...mid.at([x, y, z]));   // (they pile up on the heist still's sight line)
    if (!heist) { S.labelObj('Leviathan', lev, 18); }
    else {
      const lob = mg(met, 0, -30); glow(S, '#5fc8ff', 22, lob[0], 5, lob[1], 1); const pl = K.lamp('tech', '#5fc8ff', 4, 80); pl.position.set(lob[0], 6, lob[1]); S.add(pl);
      S.label('Tesseract case slides to Loki', lob[0], 10, lob[1]);
      const qa = mg(gct, -150, -120);
      for (let k = 0; k < 3; k++) streak(S, (t, v) => { const a = t * 2 + k * 2.1; v.set(qa[0] + Math.cos(a) * (6 + k * 2), ((t * 30 + k * 40) % 120), qa[1] + Math.sin(a) * (6 + k * 2)); }, k === 1 ? '#ff6a5a' : '#f4fbff', 30);
      if (!K.still) S.label('Quantum arrivals, 2023', qa[0], 130, qa[1]);
    }
    if (!heist) {
      // The circle shot: the six Avengers back to back on the viaduct deck in front of the terminal, at real scale,
      // Chitauri closing in (chitauri.js puts the troops round them). Loki watches from the tower.
      const ring = [['cap', 0, 'fight'], ['blackwidow', 1, 'fight'], ['thor', 2, 'fight'], ['hulk', 3, 'fight'], ['hawkeye', 4, 'shoot-bow'], ['ironman', 5, 'hover']];
      // (one at a time, with a frame between when it is due: the seven together were the longest frame of this scene, four tenths of a second)
      for (const one of ring.map(([k, i, pose]) => { const a = GRID + i * Math.PI / 3, r = k === 'hulk' ? 2.3 : 1.7, x = hero[0] + Math.sin(a) * r, z = hero[1] + Math.cos(a) * r; return [k, x, deckY + (k === 'ironman' ? .35 : 0), z, { pose, ry: a }]; })
        .concat([['loki', met[0], 205, met[1] - 20, { pose: 'stand' }]])) { cast(S, [one]); await pause(); }
    }
    else { const lob = mg(met, 0, -30); cast(S, [['loki-muzzled', lob[0] + 4, 0, lob[1] + 4, { pose: 'run' }]]); }
    await pause();
    const p = mg(met, -330, -700), t = mg(met, 0, 0);
    S.cam = cam([p[0], 170, p[1]], [t[0], 400, t[1]], 56); S.noLift = true;
    if (heist) { const q = mg(met, 210, -330); S.cam = cam([q[0], 70, q[1]], [t[0], 120, t[1]], 46); }
    else battleBeats(S, S.cam, [hero[0], deckY, hero[1]], [[...mg(gct, -60, -760), 175], [...mg(gct, 1, -430), 70], [...mg(gct, 1, -200), 24]]);   // swoop in over Murray Hill and down the Park Ave canyon
    // The still: the circle on the viaduct seen from the terminal's side, looking south down the Pershing Square
    // bridge as a Leviathan comes over Park Avenue low enough to fill the sky. (The swoop and the circle shot of
    // the animated version are battleBeats above.)
    if (K.still && !heist) {
      // On a wide screen it stands clear of the Vanderbilt statue's pedestal, whose bare side would fill the left of the view.
      S.still = 28; S.cam = innerWidth < innerHeight * .8 ? cam(fr(-2.5, 2.4, -7.5), fr(2, 7, 30), 60) : cam(fr(-3, 2.5, -5.3), fr(8.5, 7, 30), 60); S.orbit = { az: [-.5, .5], dist: [.45, 1.05], polar: [1.05, Math.PI * .62] };
      // The other viewpoint (core/viewpoints.js): the portal over Stark Tower and the Leviathans on their way down, from over Murray Hill.
      const tall = innerWidth < innerHeight * .8, w = tall ? [mg(met, 330, -760), 190, 350, 74] : [mg(met, 330, -620), 150, 370, 62];
      // Those two are behind the camera of the main view, and drawn from here alone.
      divers.forEach(o => { o.visible = false; });
      S.viewpoints = [{ id: '', name: 'The team' }, { id: 'portal', name: 'The portal', p: [w[0][0], w[1], w[0][1]], t: [met[0], w[2], met[1]], fov: w[3], orbit: { az: [-.3, .3], dist: [.8, 1.15], polar: [1.6, 2] }, only: divers }];
      if (window.STK) { await pause(); const k = battleStill(S, fr, deckY); await pause(); battleStreets(S, k, paved, fr, deckY, mid.anchors); k.finish('Park Avenue viaduct, still'); STK.hold(S); }
    }
    if (K.still && heist) {
      const hf = (x, y, z) => { const q = mg(met, x, z); return [q[0], y, q[1]]; };
      // The still: the four from 2023 have just arrived on Park Avenue below 42nd Street and are looking up it,
      // past Grand Central, at Stark Tower with the portal open over the roof and a Leviathan coming round the tower.
      S.frameAt = hf; S.still = 6; S.swing = 0; S.maxPolar = Math.PI * .86; S.camPlanned = true;
      { const so = S.solid; if (so) S.solid = (x, z) => { const h = so(x, z); return h < 3 ? 0 : h; }; S.camFloor = .4; }   // the camera is at knee height on the roadway
      const tall = innerWidth < innerHeight * .8;
      S.cam = tall ? cam(hf(4.3, .6, -351.6), hf(2.2, 96, -176), 86) : cam(hf(3.4, .55, -351.6), hf(1.7, 95.3, -175.8), 76);   // aimed at the tower's roof; the target is half way there
      S.orbit = { az: [-.25, .25], dist: [.97, 1.04], polar: [1.75, 2.3] };
      if (window.STK && window.CH) { await pause(); heistStill(S, hf, mid.anchors); }
    }
    const h = mg(met, -700, -900); S.hero = cam([h[0], 260, h[1]], [t[0], 220, t[1]], 40);
  }
  // Park Avenue at 40th Street for the heist's still. Frame: x east, z north toward the tower (metres from it), y up.
  function heistStill(S, hf, an) {
    const o = hf(0, 0, 0), n = hf(0, 0, 1), ry = Math.atan2(n[0] - o[0], n[2] - o[2]), PI = Math.PI;
    // Rogers, Stark, Lang and Banner as they arrive: scenes/heist-team.js.
    const team = window.HEIST ? HEIST.place(S, HEIST.slots, (x, z) => { const q = hf(x, 0, z); return [q[0], q[2]]; }, { y: .12, ry, tall: innerWidth < innerHeight * .8 }) : [];
    const p = hf(1.2, 2.5, -348.6); S.label('Arrived from 2023', ...p);
    const k = STK.kit(S, { seed: 2023 }), rnd = k.rnd;
    k.push(o[0], .1, o[2], ry);
    // the viaduct's ramp starts just uptown of them: what lies on it lies on its slope
    const Z0 = an.tower.x, gy = (x, z) => { const X = Z0 + x, Z = -z + an.towerZ; return X > an.bridge.x0 && X < an.bridge.x1 ? an.rampY(Z) : 0; }, on = (x, z, fn) => { k.push(0, gy(x, z), 0); fn(); k.pop(); };
    // the avenue as the invasion has left it: scorched and cracked, glass and masonry down from the towers
    for (const [x, z, r] of [[-6, -338, 3], [9, -330, 2.4], [-2, -322, 2.8], [5, -343, 1.4], [-12, -350, 2.2], [3, -306, 3.2]]) on(x, z, () => { k.disc('#151517', x, z, r * .5, .03); for (let i = 0; i < 7; i++) k.crack(x, z, r * 1.3 + rnd(2.5), i * .9 + rnd(.4)); k.rubble(x, z, r, 26, undefined, { heap: .2, big: 1, bars: 3 }); });
    k.rubble(11.5, -345, 2.4, 40, undefined, { big: 1.4, bars: 4 }); k.rubble(-9.5, -344, 2, 30, undefined, { big: 1.1 });
    k.shards(2, -345, 6, 120, '#bfd6e2', .6); k.shards(-6, -336, 5, 80, '#bfd6e2', .6); k.papers(2, -342, 10, 60, .7); k.papers(0, -325, 12, 50, .7);
    k.car(-4.6, -343.5, .5, { type: 'taxi', wreck: 1 }); k.car(-9.5, -335, 2.2, { type: 'sedan', wreck: 1, col: '#3a4658' }); k.car(10.8, -338.5, -.35, { type: 'police', wreck: 1 });
    on(-3.4, -330, () => k.car(-3.4, -330, 1.3, { type: 'suv', wreck: 1, col: '#1d1e20' })); k.car(7.5, -327, .1, { type: 'bus', wreck: 1 }); on(-11, -324, () => k.car(-11, -324, 3.3, { type: 'taxi', wreck: 1 })); k.car(1.5, -312, 1.9, { type: 'van', wreck: 1, col: '#d9d6cc' });
    k.hydrant(13.2, -349, '#1b1c1e'); k.signpost(13.4, -346.5, PI / 2, '#1f6a3a'); k.bin(13.3, -343.8); k.newsbox(13.4, -341.5, -PI / 2, '#b3261e'); k.mailbox(-14.2, -347, PI / 2);
    k.push(8.5, 0, -349.8, .4, 1, 0, 1.45); k.lamp(0, 0, 0, 7.5, '#2b3a33'); k.pop();
    k.jersey(-13, -340, .2); k.barrier(12.4, -334, .3, 'nypd'); k.trafficCone(6.4, -345.6); k.trafficCone(0.4, -346.4);
    k.pop();
    for (const [x, z, h] of [[-8, -334, 26], [9, -326, 34], [-2, -300, 40]]) { const q = hf(x, 1, z); k.plume(q[0], q[1], q[2], h, { n: 14, size: 2.6, shade: .16, wind: [.25, .12] }); }
    const d = hf(0, 0, -335); k.dust(d[0], d[2], 14, 16, { y: .8, h: 3, size: 5, shade: .6, alpha: .14 });
    // New Yorkers getting off the avenue, two officers waving them on
    const P = (x, z, a, o2) => { const q = hf(x, 0, z); return k.person(q[0], q[2], ry + a, { y: .12 + gy(x, z), lod: 1, ...o2 }); };
    P(-3.2, -346.2, 2.6, { pose: 'run' }); P(-7.4, -347.5, 2.9, { pose: 'run' }); P(11.6, -347.2, 3.4, { pose: 'run' }); P(9.4, -343, 2.2, { pose: 'crouch' });
    P(-11.8, -342.6, 1.4, { pose: 'crouch' }); P(-6.2, -340.4, 3.1, { pose: 'run' }); P(12.6, -340, -1.4, { pose: 'gesture', role: 'cop' }); P(-12.8, -337, 1.6, { pose: 'gesture', role: 'cop' });
    P(4, -335, 3, { pose: 'run' }); P(-2, -328, 2.8, { pose: 'run' }); P(7, -320, 3.3, { pose: 'run' });
    k.finish('Heist street, still');
    const was = S.onStill; S.onStill = t => { was && was(t); if (team.length) HEIST.look(team); };
    STK.hold(S);
  }
  // The bridge deck at the frozen moment: what the invasion has left on it, and who is still there.
  // Frame: x across the deck (east +), y above the deck, z south along the bridge from the Avengers.
  function battleStill(S, fr, deckY) {
    const k = STK.kit(S, { seed: 2012, fleet: CARS.of(S), smoke: 'billows', thin: .3, haze: 'veil' }), rnd = k.rnd, PI = Math.PI, o = fr(0, 0, 0), ry = Math.atan2(fr(1, 0, 0)[0] - o[0], fr(1, 0, 0)[2] - o[2]) - PI / 2;
    k.push(o[0], o[1], o[2], ry);
    // the deck itself: patched asphalt, expansion joints and tyre-dark lanes
    for (let z = -6; z < 100; z += 11.5) k.slab('#26282c', 0, z, z > 9 ? 9.6 : 16, .16, 0, .024);
    for (let i = 0; i < 26; i++) { const z = rnd(-8, 98); k.pick([0]); const x = rnd(-3.6, 3.6), w = rnd(1.2, 3.4), d = rnd(1.5, 6), a = rnd(-.06, .06), c = Math.cos(a), n = Math.sin(a);
      if (i % 3 === 0) for (const [u, v, l, t] of [[-w / 2, 0, .035, d], [w / 2, 0, .035, d], [0, -d / 2, w, .035], [0, d / 2, w, .035]]) k.slab('#2b2c2e', x + u * c + v * n, z - u * n + v * c, l, t, a, .022); }   // cuts in the road, sealed with tar round the edge
    // blast scars, cracks and what fell from the towers either side
    for (const [x, z, r] of [[3.2, 7.5, 2.2], [-2.7, 15, 3], [0.9, 24, 1.8], [3.2, 33, 2.6], [-1.4, 44, 2.2], [1.4, 60, 3], [-2.9, 73, 2.4], [6, -3.5, 1.6]]) {
      for (let i = 0; i < 5; i++) k.disc(i ? '#19191b' : '#0e0e0f', x + (i ? rnd(-.6, .6) * r : 0), z + (i ? rnd(-.6, .6) * r : 0), r * (i ? rnd(.25, .5) : .5), .03 + i * .001);
      for (let i = 0; i < 7; i++) k.crack(x, z, r * 1.2 + rnd(2.5), i * .9 + rnd(.4));
      k.rubble(x, z, r * .8, 14, ['#3d3f42', '#4a4c4f', '#2c2d2f'], { heap: .15, dust: false });
    }
    k.rubble(7.4, 9, 2.6, 46, undefined, { bars: 5, big: 1.3, dust: false }); k.rubble(-4.2, 28, 3.2, 60, undefined, { bars: 7, big: 1.5, dust: false }); k.rubble(3.9, 49, 2.8, 44, undefined, { bars: 4, dust: false }); k.rubble(-3.8, 62, 2.4, 36, undefined, { dust: false });
    k.rubble(5.2, -5.5, 2, 34, undefined, { bars: 3, big: 1.2, dust: false }); k.rubble(-7.5, -2, 1.6, 22, undefined, { dust: false });
    for (let i = 0; i < 46; i++) { const z = rnd(-8, 95), x = rnd(-7.5, 7.5) * (z > 9 ? .58 : 1), sz = rnd(.2, .7); k.rock('matte', k.pick(['#77736c', '#86817a', '#5f5c57', '#8b8478']), x, 0, z, sz * rnd(.8, 1.6), sz * .7, sz, rnd(6), rnd(-.3, .3)); }
    k.shards(0, 20, 4.5, 420, '#bfd6e2', .6); k.shards(2.6, 14, 3, 160, '#bfd6e2', .6); k.shards(-2.9, 20, 3, 160, '#bfd6e2', .6); k.shards(2, -4, 5, 150, '#bfd6e2', .6); k.shards(0, 55, 4.5, 300, '#bfd6e2', .6);
    k.papers(0, 18, 4.5, 30, .7); k.papers(0, 50, 4.5, 26, .7);
    for (const [x, z, a, L] of [[2.2, 9, .35, 9], [1.7, 9.4, .33, 8], [-2, 30, -.2, 12], [-1.6, 30, -.22, 11]]) k.slab('#101011', x + Math.sin(a) * L / 2, z + Math.cos(a) * L / 2, .22, L, a, .028);
    // traffic caught on the bridge: cabs and cars left where they stopped, some thrown, one burning; a bus across two lanes.
    // The bridge is two-way: downtown on its west side, uptown on its east (those not thrown keep to their side).
    k.car(3.1, 13.5, .5, { type: 'taxi', wreck: .5 }); k.car(-3.1, 19, 2.9, { type: 'sedan', col: '#2a2c30', wreck: 1 });
    k.car(1.3, 33.5, 3.3, { type: 'taxi' }); k.car(-0.9, 39.5, .25, { type: 'bus', wreck: .25 }); k.car(3.2, 41, 3.0, { type: 'sedan', col: '#c9ccd1' }); k.car(2.8, 47.5, 2.6, { type: 'taxi', wreck: .4 });
    k.car(-3.2, 52, .1, { type: 'suv', col: '#1d1f23' }); k.car(0.6, 57, 1.2, { type: 'van', col: '#e8e6e0', wreck: .6 }); k.car(3.2, 63, 3.2, { type: 'taxi' }); k.car(-1.3, 66, .05, { type: 'sedan', col: '#6b0f14' });
    k.car(-3.1, 72, -.05, { type: 'taxi' }); k.car(1.4, 76, 3.3, { type: 'truck', col: '#3d5a7a' }); k.car(3.4, 84, 3.1, { type: 'sedan', col: '#22344f' }); k.car(-1.2, 88, 0, { type: 'taxi' }); k.car(-3.2, 93, .06, { type: 'suv', col: '#7a8087' });
    k.car(6.1, -2.2, 1.9, { type: 'taxi', wreck: .8, roll: .5, y: .35 });
    k.car(-1.9, 15.2, 1.2, { type: 'taxi', wreck: 1, roll: PI, y: 1.55 });   // on its roof
    // NYPD: two cruisers angled across the deck, lights on, officers behind the doors; sawhorses knocked aside
    k.car(2.4, 24.5, -2.2, { type: 'police', lit: 1 }); k.car(-2.1, 26.5, 2.4, { type: 'police', lit: 1 });
    k.barrier(0.3, 21.6, .3); k.barrier(-3.5, 23.2, 1.3); k.barrier(3.7, 29, -.4); k.trafficCone(1, 22.6); k.trafficCone(-0.3, 23.4, 1); k.trafficCone(1.7, 28.6); k.trafficCone(-0.9, 29.4, 1);
    // the fire brigade further down, an ambulance behind it
    k.car(-2, 80.5, 3.05, { type: 'fire', lit: 1 }); k.car(2.1, 69.5, 3.3, { type: 'ambulance', lit: 1 });
    k.pop();
    const P = (x, z, r, opt) => { const q = fr(x, 0, z); return k.person(q[0], q[2], ry + r, { y: deckY, ...opt }); };
    P(3.1, 25.6, 2.6, { role: 'cop', pose: 'crouch' }); P(1.8, 25.9, 3.4, { role: 'cop', pose: 'crouch' }); P(-2.8, 27.4, 3.0, { role: 'cop', pose: 'fight' }); P(-1.4, 28.2, 3.3, { role: 'cop', pose: 'crouch' }); P(0.2, 31, 3.1, { role: 'cop', pose: 'gesture', lod: 1 });
    for (const [x, z] of [[0.9, 45], [-1.7, 49], [2, 53], [-0.6, 60], [2.6, 58], [-2.4, 64], [0.3, 70], [1.4, 74], [-1.4, 77], [2.9, 79]]) P(x, z, rnd(-.4, .4), { pose: 'run', lod: 1 });
    P(-3, 82.5, 3.1, { role: 'fire', pose: 'gesture', lod: 1 }); P(-0.7, 82, 2.8, { role: 'fire', pose: 'stand', lod: 1 }); P(-1.2, 85, .2, { role: 'fire', pose: 'run', lod: 1 }); P(1.4, 71.5, 3.1, { role: 'fire', coat: '#22324a', pose: 'crouch', lod: 1 });
    // fire and smoke: the burning car, the cab on its roof, and columns from the streets either side of the bridge
    const w = fr(-3.1, 0, 19), w2 = fr(-1.9, 0, 15.2);
    K.fire(S, w[0], deckY + .9, w[2], .32, { smoke: false, n: 160 });
    k.plume(w[0], deckY + 1.5, w[2], 46, { size: 2.2, n: 18, wind: [-0.25, .3], shade: .07, alpha: .62 });
    k.plume(w2[0], deckY + 1.5, w2[2], 22, { size: 1.4, n: 10, wind: [-0.25, .3], shade: .1, alpha: .4 });
    for (const [x, z, h, sz] of [[-11, 34, 90, 7], [10.4, 58, 120, 9], [-12.2, 96, 150, 11], [11.6, 128, 110, 9], [-9.9, 170, 170, 13], [12.8, 210, 140, 12], [16, 6, 60, 5]]) { const q = fr(x, -deckY, z); k.plume(q[0], 2, q[2], h, { size: sz, n: 16, wind: [-0.3, .32], shade: .13, alpha: .5, spread: 2.6 }); }
    { const q = fr(0, 0, 60); k.dust(q[0], q[2], 34, 26, { y: deckY + .5, h: 5, size: 7, alpha: .13 }); const q2 = fr(0, 0, 125); k.dust(q2[0], q2[2], 60, 30, { y: deckY, h: 14, size: 16, alpha: .12, shade: .66 }); }
    return k;   // (battleStreets goes on with the same kit)
  }
  // The streets round and under the bridge at the same moment: 42nd Street, the service roads of Pershing Square, 41st
  // Street, the ramp and Park Avenue below 40th, jammed with what was driving there when the sky opened.
  // Frame: the district's own (gct.js): x across the avenue (east +), z downtown from the middle of the terminal, y from the street.
  function battleStreets(S, k, roadway, fr, deckY, an) {
    const rnd = k.rnd, PI = Math.PI, f = (x, y, z) => fr(x + 1, y - deckY, z - 57), o = f(0, 0, 0), e = f(1, 0, 0), ry = Math.atan2(e[0] - o[0], e[2] - o[2]) - PI / 2;
    const fleet = CARS.of(S), Y = .06, COL = ['#1d1f23', '#c9ccd1', '#6b0f14', '#22344f', '#e8e6e0', '#3d4246', '#7a8087', '#2f4a3a'], KINDS = ['taxi', 'sedan', 'taxi', 'suv', 'taxi', 'sedan', 'suv', 'taxi', 'sedan', 'van'], taken = [];
    // a = 0 faces downtown, PI / 2 east
    const car = (x, z, a, q = {}) => {
      const type = q.type || k.pick(KINDS), p = f(x, (q.y || 0) + Y, z), over = q.over; taken.push([x, z]);
      fleet.add(type, { x: p[0], y: p[1] + (over ? CARS.SHAPE[CARS.kind(type)].H * .8 : 0), z: p[2], ry: ry + a, rx: q.rx || 0, rz: over ? PI : q.wreck ? rnd(-.07, .07) : 0, col: q.col || (type === 'taxi' ? '#e9b616' : type === 'police' ? '#eef0f1' : type === 'bus' ? '#dfe3e6' : type === 'ambulance' ? '#eceeee' : type === 'fire' ? '#b01e1a' : k.pick(COL)), wreck: q.wreck || 0, burnt: q.burnt || 0, lit: q.lit ?? (q.wreck ? 0 : 1), brake: 1 });
    };
    // where something came down: nothing is parked in it
    const hits = [[-34, 72, 4.2], [15, 81, 3.4], [-72, 80, 4.6], [46, 71, 4], [88, 80, 4.8], [-112, 73, 4.4], [-14, 118, 2.8], [12.6, 143, 2.6], [-13, 205, 3], [13, 183, 2.6], [-15, 262, 3.6], [12, 292, 3.4]];
    const free = (x, z, r = 2.6) => hits.every(h => Math.hypot(h[0] - x, h[1] - z) > h[2] * .75 + r) && taken.every(t => Math.hypot(t[0] - x, t[1] - z) > r + 2.6);
    // some things are where the story has them
    car(-25, 80.5, 1.9, { type: 'bus', wreck: .3 }); car(33, 73.5, -1.2, { type: 'bus' }); car(-2.5, 79.6, 1.2, { type: 'taxi', wreck: .7 }); car(-9.5, 71, -1.9, { type: 'police', lit: 1 }); car(9.5, 71.3, -1.1, { type: 'police', lit: 1 });
    car(1.5, 70.5, -1.57, { type: 'ambulance', lit: 1 }); car(20, 76, .5, { type: 'taxi', wreck: 1, over: 1 }); car(-40, 77, 2.4, { type: 'sedan', wreck: 1, burnt: 1 }); car(52, 77, .7, { type: 'taxi', wreck: 1 }); car(-66, 75, 2.7, { type: 'taxi', wreck: 1, over: 1 });
    car(82, 75, -.6, { type: 'suv', wreck: 1, burnt: 1 }); car(-13.5, 113, .3, { type: 'taxi', wreck: .9 }); car(12.4, 138.5, 2.7, { type: 'van', wreck: .8, col: '#e8e6e0' }); car(-1, 158, 1.45, { type: 'fire', lit: 1 }); car(-16.5, 268, .8, { type: 'sedan', wreck: 1 });
    // 42nd Street: uptown side west, downtown side east. 41st runs east. The service roads and the avenue: downtown on the west, uptown on the east.
    // (each stands wholly on the surveyed roadway, unless it is on the bridge)
    const paved = (x, z) => { const p = f(x, 0, z); return roadway(p[0], p[2]); };
    const onRoad = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [[0, 0], [1.05, 2.4], [-1.05, 2.4], [1.05, -2.4], [-1.05, -2.4]].every(([u, v]) => paved(x + u * c + v * s, z - u * s + v * c)); };
    const lane = (n0, n1, at, a, gap, q = {}) => { for (let s = n0 + rnd(gap); s < n1; s += 6.6 + rnd(gap)) { const [x, z] = at(s); if (!free(x, z) || !(q.up || onRoad(x, z, a))) continue; const w = k.R() < (q.w ?? .2) ? rnd(.35, 1) : 0; car(x + rnd(-.2, .2), z + rnd(-.2, .2), a + (w ? rnd(-.7, .7) : rnd(-.07, .07)), { wreck: w, burnt: w > .85 ? 1 : 0, ...(q.up ? { y: q.up(z), rx: q.rx(z) } : null) }); } };
    for (const [z, a, g] of [[68.4, -PI / 2, 9], [71.7, -PI / 2, 5], [75, -PI / 2, 8], [78.3, PI / 2, 8], [81.6, PI / 2, 5], [84.8, PI / 2, 10]]) lane(-150, 150, x => [x, z], a, g);
    for (const z of [156, 159.4, 162.8]) { lane(-90, -18, x => [x, z], PI / 2, 12); lane(18, 90, x => [x, z], PI / 2, 12); }
    for (const [x, a] of [[-15.6, 0], [-12, 0], [10.2, PI], [13.8, PI]]) { lane(92, 150, z => [x, z], a, 6); lane(170, 226, z => [x, z], a, 6); }
    for (const z of [234.4, 238, 241.4]) lane(-90, 90, x => [x, z], PI / 2, 11);      // 40th Street
    const sl = Math.atan2(deckY, an.bridge.z1 - an.bridge.flat);
    for (const [x, a] of [[-7, 0], [-3.4, 0], [1.4, PI], [5, PI]]) lane(155, 226, z => [x, z], a, 7, { w: .12, up: z => an.rampY(z), rx: z => z > an.bridge.flat + 1 ? (a ? -sl : sl) : 0 });
    for (const [x, a] of [[-17.8, 0], [-14.2, 0], [-10.6, 0], [5.8, PI], [9.4, PI], [13.4, PI]]) lane(248, 335, z => [x, z], a, 9);
    // what fell on them
    k.push(o[0], Y, o[2], ry);
    for (const [x, z, r] of hits) {
      for (let i = 0; i < 4; i++) k.disc(i ? '#19191b' : '#0d0d0e', x + (i ? rnd(-.5, .5) * r : 0), z + (i ? rnd(-.5, .5) * r : 0), r * (i ? rnd(.3, .5) : .55), .03 + i * .001);
      for (let i = 0; i < 8; i++) k.crack(x, z, r * 1.2 + rnd(3), i * .78 + rnd(.4));
      k.rubble(x, z, r, 30, undefined, { heap: .3, big: 1.5, bars: 4, dust: false }); k.rubble(x, z, r * 1.7, 12, undefined, { heap: .05, dust: false }); k.shards(x, z, r * 1.9, 40, '#bfd6e2', .6); k.papers(x, z, r * 2.6, 22, .7);
    }
    for (let i = 0; i < 30; i++) { const x = rnd(-90, 90), z = rnd(67, 86); k.rubble(x, z, rnd(.6, 1.5), 5, undefined, { heap: .1, dust: false }); }
    for (let i = 0; i < 26; i++) { const w = k.R() < .5, z = rnd(92, 226); if (z > 151 && z < 167) continue; k.rubble(w ? rnd(-18, -11) : rnd(9, 16), z, rnd(.5, 1.3), 5, undefined, { heap: .1, dust: false }); }
    k.papers(0, 76, 26, 130, .7); k.papers(-14, 120, 14, 40, .7); k.papers(12, 125, 14, 40, .7); k.shards(0, 89.6, 6, 160, '#bfd6e2', .6); k.shards(-1, 64, 8, 120, '#bfd6e2', .6);      // the cafe's front is out over the pavement
    for (const [x, z, t] of [[-6, 89.2, 0], [-3.6, 88.6, 1], [2.4, 89.4, 1], [5.2, 88.8, 0]]) k.cafe(x, z, rnd(6), t);
    // the police line under the bridge
    for (const [x, z, a] of [[-6.5, 67.6, .15], [-2.8, 67.3, -.1], [5.4, 67.5, .1]]) k.barrier(x, z, a, 'nypd'); for (const [x, z, t] of [[-12.6, 74, 0], [-11.8, 76.8, 1], [11.6, 74.6, 0], [12.4, 77.6, 1], [-4.5, 73.8, 0], [6.4, 74.8, 0]]) k.trafficCone(x, z, t);
    for (const [x, z, a] of [[-19.8, 90.4, 0], [18.4, 91.6, 0], [-20.2, 150, 0], [18.8, 169, 0]]) { k.bin(x, z); k.newsbox(x + .9, z + .8, a, '#b3261e'); k.newsbox(x + .9, z + 1.4, a, '#24427c'); }
    k.pop();
    // who is still down there: officers sending people in through the terminal's doors, off the street
    const P = (x, z, a, q) => { const p = f(x, 0, z); return k.person(p[0], p[2], ry + a, { y: Y + .02, lod: 1, outfit: k.pick(['casual', 'tailored', 'student', 'crew']), ...q }); };
    P(-4.6, 66, 2.6, { role: 'cop', pose: 'gesture' }); P(4.2, 66.2, 3.6, { role: 'cop', pose: 'gesture' });
    for (const [x, z] of [[-1.5, 65.2], [-3, 74.2], [7.4, 78.6]]) P(x, z, PI + rnd(-.5, .5) + (Math.abs(x) > 6 ? -Math.sign(x) * .6 : 0), { pose: 'run' });
    // smoke off the burning ones
    for (const [x, z, h, s] of [[-40, 77, 44, 2.6], [82, 75, 60, 4], [-112, 73, 70, 5], [-15, 262, 60, 4.5]]) { const p = f(x, 1, z); k.plume(p[0], p[1], p[2], h, { size: s, n: 12, wind: [-.28, .3], shade: .1, alpha: .45 }); }
    { const p = f(-40, .8, 77), q = f(82, .8, 75); K.fire(S, p[0], p[1], p[2], .34, { smoke: false, n: 120 }); K.fire(S, q[0], q[1], q[2], .4, { smoke: false, n: 120 }); }
  }
  // Camera beats for the battle: the wide view of the portal over Stark Tower, a swoop down Park Avenue to the
  // Avengers on the viaduct, one slow circle round them at chest height (as in the film), and back up. Any drag,
  // zoom or fly hands the camera to the viewer; the reset button starts the beats again. S.beatT pins the clock.
  function battleBeats(S, wide, c, via) {
    S.camPlanned = true; S.swing = 1e-6;   // keeps the viewer's own swing and auto-rotate out of the way
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const V = (a) => new T.Vector3(a[0], a[1], a[2]), W0 = V(wide.p), WT = V(wide.t), C0 = V(c), A0 = GRID, RC = 6.6, sm = x => x * x * (3 - 2 * x);
    const D = { wide: 16, down: 8, circle: 18, up: 7 }, per = D.wide + D.down + D.circle + D.up;
    const ringAt = (a, P, Q) => { P.set(C0.x + Math.sin(a) * RC, C0.y + 1.75, C0.z + Math.cos(a) * RC); Q.set(C0.x, C0.y + 1.9, C0.z); };
    const P = new T.Vector3(), Q = new T.Vector3(), P1 = new T.Vector3(), Q1 = new T.Vector3(), Pw = new T.Vector3();
    const swayed = (k, out) => { const a = Math.sin(k * Math.PI * 2) * .3, d = W0.clone().sub(WT); out.set(WT.x + d.x * Math.cos(a) + d.z * Math.sin(a), W0.y, WT.z - d.x * Math.sin(a) + d.z * Math.cos(a)); };
    // the swoop: from the wide view, over the rooftops and down the canyon to chest height beside the group
    swayed(.5, Pw); ringAt(A0, P1, Q1);
    const dive = new T.CatmullRomCurve3([Pw.clone(), ...via.map(q => V([q[0], q[2], q[1]])), P1.clone()], false, 'centripetal');
    const back = new T.CatmullRomCurve3([P1.clone(), ...via.slice().reverse().map(q => V([q[0], q[2], q[1]])), (swayed(0, Pw), Pw.clone())], false, 'centripetal');
    const look = (u, out) => { const k = sm(Math.min(1, u * 1.5)); out.copy(WT).lerp(Q1, k); };
    function pose(t) {   // -> fov; sets P (camera) and Q (target)
      if (t < D.wide) { swayed(t / D.wide * .5, P); Q.copy(WT); return wide.fov; }
      t -= D.wide;
      if (t < D.down) { const u = sm(t / D.down); dive.getPointAt(u, P); look(u, Q); return wide.fov + (50 - wide.fov) * u; }
      t -= D.down;
      if (t < D.circle) { ringAt(A0 + sm(t / D.circle) * Math.PI * 2, P, Q); return 50; }
      t -= D.circle; const u = sm(t / D.up); back.getPointAt(u, P); look(1 - u, Q); return 50 + (wide.fov - 50) * u;
    }
    S.beatPose = t => { const f = pose(((t % per) + per) % per); return { p: P.toArray(), t: Q.toArray(), fov: f }; };
    const st = new WeakMap();
    S.scene.onBeforeRender = (r, sc, cam) => {
      const v = window.NYC && NYC.views.find(v => v.cam === cam && v.S === S); if (!v || !v.controls) return;
      let s = st.get(v); if (!s) { s = { on: false }; st.set(v, s); }
      if (!v.swing) { s.on = false; return; }
      if (!s.on) { s.on = true; s.t0 = S.t; v.controls.minDistance = 3; }
      const f = pose(S.beatT != null ? S.beatT : (S.t - s.t0) % per);
      v.controls.target.copy(Q); cam.position.copy(P); cam.lookAt(Q); cam.updateMatrixWorld(); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
    };
  }

  // =============================================================== Sanctum + Mirror Dimension
  function sanctum(S, D, today) {
    const F = fitSanctum(D), s0 = [F.x, F.z], ry = F.ry;
    const near = (x, z) => Math.hypot(x - s0[0], z - s0[1]) < 260;
    const B = base(S, D, { filter: (x, z) => F.keep(x, z), split: near });
    placeSanctum(S, F, today ? .8 : 1.4);
    if (!today) {
      const pivot = new T.Group(); pivot.position.set(s0[0], 130, s0[1]); pivot.rotation.y = ry; pivot.updateMatrix();
      const inv = pivot.matrix.clone().invert();
      for (const k of [2, 3, 4]) { const mid = new T.Group(); mid.rotation.x = k * Math.PI / 3; mid.userData.k = k; const cl = B.parts[0].group.clone(); cl.applyMatrix4(inv); mid.add(cl); pivot.add(mid); }
      S.add(pivot); S.up(t => { pivot.children.forEach(m => { m.rotation.x = m.userData.k * Math.PI / 3 + Math.sin(t * .2) * .1; }); pivot.rotation.z = Math.sin(t * .1) * .05; });
      spell(S, s0[0] + Math.sin(ry) * 16, 3.5, s0[1] + Math.cos(ry) * 16, 3.2, { ry, col: '#ffa53a' });
      spell(S, s0[0] + Math.sin(ry) * 30 + 8, 6, s0[1] + Math.cos(ry) * 30, 5, { ry: ry + .8, col: '#ff8a2a', spin: -.6 });
      S.label('Mirror Dimension: Manhattan folding', s0[0], 230, s0[1]);
    }
    S.label('177A Bleecker Street', s0[0], 26, s0[1]);
    S.label('The Window of Worlds', s0[0] + Math.sin(ry) * 11, 13.2, s0[1] + Math.cos(ry) * 11);
    const fd = today ? 70 : 150, cp = [s0[0] + Math.sin(ry + .5) * fd, s0[1] + Math.cos(ry + .5) * fd];
    S.cam = cam([cp[0], today ? 16 : 34, cp[1]], [s0[0], today ? 10 : 60, s0[1]], today ? 44 : 54);
    // Today the street wall is the Greenwich Village district's, which the camera lift does not know: stand on Bleecker itself,
    // by the far kerb and up the street, looking back at the door.
    if (today && F.registry && K.districts && K.districts.get('greenwich')) { const o = 11.5, a = 40; S.cam = cam([s0[0] + Math.sin(ry) * (o + 7) + Math.cos(ry) * a, 6.5, s0[1] + Math.cos(ry) * (o + 7) - Math.sin(ry) * a], [s0[0], 10, s0[1]], 48); S.camPlanned = true; }
  }

  // =============================================================== Stark Expo, 1943
  function expo43(S, D) {
    const B = base(S, D, { filter: (x, z, h, y) => y > 0 && y <= 1943, land: { park: '#22301c' } });
    const u = ll(D, 40.74610, -73.84485), R = rng(19);
    const cream = K.surface('paint', { color: '#e8e0cc' }), red = emis('#ff4a3a', 2.4), gold = emis('#ffd28a', 2.4);
    const hall = new T.Group(); hall.position.set(u[0], 0, u[1] - 40); S.add(hall);
    hall.add(box(70, 16, 30, cream, 0, 8, 0));
    const archS = new T.Shape(); archS.moveTo(-14, 0); archS.lineTo(14, 0); archS.lineTo(14, 30); archS.lineTo(-14, 30); archS.lineTo(-14, 0);
    const hole = new T.Path(); hole.moveTo(-9, 0.01); hole.lineTo(9, .01); hole.lineTo(9, 16); hole.absarc(0, 16, 9, 0, Math.PI, false); hole.lineTo(-9, .01); archS.holes.push(hole);
    const front = new T.Mesh(new T.ExtrudeGeometry(archS, { depth: 3, bevelEnabled: false, curveSegments: 24 }), cream); front.position.z = 15; front.castShadow = true; hall.add(front);
    for (let k = 0; k < 9; k++) hall.add(box(.4, .4, 3.2, k % 2 ? red : gold, -12 + k * 3, 29, 16.5));
    panel(S, sign('STARK EXPO', { w: 1024, h: 160, col: '#fff', size: 120 }), 26, 4, u[0], 34, u[1] - 23.5, 0, 1.8);
    const stage = box(30, 1.4, 16, std('#3a2a20', .6), u[0], .7, u[1] - 12); S.add(stage);
    const car = L.oldCar('#b3121b', u[0], u[1] - 12, 0); car.scale.setScalar(1.3); S.add(car);
    for (const s of [-1, 1]) { const g = glow(S, '#bfe4ff', 4, 0, 0, 0, .9); car.add(g); g.position.set(s * 1.5, .1, 0); }
    S.up(t => { const k = (t * .2) % 1; car.position.y = k < .6 ? 1.4 + Math.sin(k / .6 * Math.PI) * 3.5 : 1.4; car.rotation.z = Math.sin(t * 2) * .04; });
    const beams = [];
    for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.ConeGeometry(9, 220, 20, 1, true), K.mat.basic({ color: '#fff4dc', transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); b.geometry.translate(0, -110, 0); b.rotation.x = Math.PI; const g = new T.Group(); g.position.set(u[0] - 60 + i * 24, 0, u[1] - 70); g.add(b); S.add(g); beams.push(g); }
    S.up(t => beams.forEach((g, i) => { g.rotation.z = Math.sin(t * .3 + i) * .35; g.rotation.x = Math.cos(t * .25 + i * 1.3) * .2; }));
    const booth = new T.Group(); booth.position.set(u[0] + 40, 0, u[1] + 10); booth.add(box(8, 4, 5, std('#2d3b52', .6), 0, 2, 0), box(9, .6, 6, cream, 0, 4.3, 0)); S.add(booth);
    panel(S, sign('ENLIST', { w: 256, h: 64, col: '#fff', bg: '#b3121b', size: 48 }), 6, 1.5, u[0] + 40, 5.4, u[1] + 13.1, 0, 1);
    crowd(S, Array.from({ length: 360 }, () => [u[0] + (R() - .5) * 120, u[1] + 5 + R() * 60]), { pal: ['#2a2622', '#4a3f35', '#6b5a45', '#22303d', '#5b2a26', '#c9c0ad'] });
    S.label("Howard Stark's flying car", u[0], 10, u[1] - 12);
    S.label('Recruiting booth', u[0] + 40, 9, u[1] + 10);
    S.label('Stark Expo hall', u[0], 40, u[1] - 40);
    S.label('Searchlights', u[0] + 60, 120, u[1] - 120);
    S.cam = cam([u[0] + 70, 26, u[1] + 95], [u[0], 12, u[1] - 15], 46);
  }

  // =============================================================== Central Park farewell
  function centralpark(S, D) {
    const B = base(S, D, { land: { park: '#4a6a36' } });
    const f = ll(D, 40.77404, -73.97086), R = rng(29), tp = [];
    for (const p of D.parks) { const o = K.toPts(p[0]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; o.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); for (let i = 0; i < 2500 && tp.length < 1400; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (Math.hypot(x - f[0], z - f[1]) > 45 && pip(x, z, o)) tp.push([x, z, 1.1 + R() * .4]); } }
    K.trees(S, tp);
    const lake = toWater(D, f[0], f[1], -UP[0], -UP[1]);
    const stone = K.surface('stone', { color: '#c9b99b' }), bronze = K.surface('metal', { color: '#4f6b5a' });
    const plaza = new T.Mesh(new T.CircleGeometry(40, 48), std('#b8a88c', .9)); plaza.rotation.x = -Math.PI / 2; plaza.position.set(f[0], .12, f[1]); S.add(plaza);
    const basin = new T.Mesh(new T.CylinderGeometry(16, 16, 1, 48, 1, true), stone); basin.position.set(f[0], .6, f[1]); S.add(basin);
    const wtr = new T.Mesh(new T.CircleGeometry(16, 48), K.mat.physical({ color: '#2f4f55', roughness: .05, clearcoat: 1 })); wtr.rotation.x = -Math.PI / 2; wtr.position.set(f[0], .8, f[1]); S.add(wtr);
    const ped = cyl(2, 3, 5, stone, 20); ped.position.set(f[0], 2.5, f[1]); S.add(ped);
    const bowl = cyl(5, 1.5, 1.2, stone, 24); bowl.position.set(f[0], 5.4, f[1]); S.add(bowl);
    const angel = new T.Mesh(new T.CapsuleGeometry(.8, 3, 4, 10), bronze); angel.position.set(f[0], 8.4, f[1]); S.add(angel);
    for (const s of [-1, 1]) { const w = box(3.4, .2, 1.4, bronze, f[0] + s * 1.6, 9.6, f[1]); w.rotation.z = s * .5; S.add(w); }
    const ter = new T.Group(); ter.position.set(f[0] + UP[0] * 40, 0, f[1] + UP[1] * 40); ter.rotation.y = GRID; S.add(ter);
    ter.add(box(60, 7, 10, stone, 0, 3.5, 0)); for (let i = -2; i <= 2; i++) ter.add(box(6, 4.6, .4, std('#3a3226', .9), i * 11, 2.3, 5.1));
    for (let i = 0; i < 8; i++) ter.add(box(18, .4, 1.6, stone, 0, .2 + i * .45, -6 - i * 1.6));
    const beam = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 900, 24, 1, true), K.mat.basic({ color: '#8fd6ff', transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false })); const bp = [f[0] + 22, f[1] + 10]; beam.position.set(bp[0], 450, bp[1]); S.add(beam);
    glow(S, '#8fd6ff', 30, bp[0], 2, bp[1], 1); glow(S, '#cfeeff', 70, bp[0], 30, bp[1], .4);
    S.up(t => { beam.material.opacity = .35 + Math.sin(t * 4) * .1; });
    cast(S, [['thor', bp[0] - 1.2, 0, bp[1], { scale: 2 }], ['loki-muzzled', bp[0] + 1.2, 0, bp[1], { scale: 2 }]]);
    S.label('Bethesda Fountain', f[0], 13, f[1]);
    S.label('Tesseract: Thor and Loki leave for Asgard', bp[0], 60, bp[1]);
    S.label('Bethesda Terrace', ter.position.x, 10, ter.position.z);
    S.label('The Lake', lake[0], 3, lake[1]);
    const p = mg(f, 120, -130); S.cam = cam([p[0], 50, p[1]], [f[0], 10, f[1]], 46);
  }

  // =============================================================== The cleanup, 2012
  async function damage(S, D) {
    const { B, gct, met } = await midtownCore(S, D, { sign: 'A' });
    const lp = [[-6, 260, 7], [-10, 200, 7], [-4, 140, 7], [6, 110, 7], [10, 90, 7]].map(([e, u, y]) => { const q = mg(gct, e, u + 100); return [q[0], y, q[1]]; });
    lp.push(...[[14, 40, 7], [10, 0, 7]].map(([e, u, y]) => { const q = mg(gct, e, u + 100); return [q[0], y, q[1]]; }));
    L.leviathan(S, lp, { speed: 0, dead: true });
    const R = rng(77), sp = spots(B.ix, 60, gct[0], gct[1], 300, R, 3);
    sp.slice(0, 8).forEach(([x, z, a], i) => { const tg = new T.Group(); tg.position.set(x, 0, z); tg.rotation.y = a; tg.add(box(8, 3.4, 2.6, std(i % 2 ? '#d8d2c4' : '#f0f0f0', .7), -1, 2, 0), box(2.6, 2.6, 2.5, std(i % 2 ? '#6b5a3a' : '#1b4f9c', .4, .3), 4, 1.6, 0)); S.add(tg); });
    for (let i = 0; i < 3; i++) { const s = sp[8 + i]; if (!s) break; const base0 = V3(s[0], 0, s[1]), tip = V3(s[0] + Math.cos(i) * 22, 30, s[1] + Math.sin(i) * 22); S.add(rod(base0, tip, .6, std('#e8b400', .5, .4), 6)); S.add(box(3, 3, 5, std('#e8b400', .5, .4), s[0], 1.6, s[1])); }
    for (let i = 0; i < 24; i++) { const s = sp[12 + i]; if (!s) break; const w = box(1.2 + R() * 2, .7, 3.4, std('#5b5f5a', .4, .7), s[0], .4, s[1]); w.rotation.set(R(), R() * 6, R()); S.add(w); }
    haze(S, sp.slice(0, 12).map(([x, z]) => [x, 18, z]), '#b9b3a8', 110, .3);
    S.label('Leviathan carcass on Park Avenue', lp[2][0], 22, lp[2][2]);
    S.label('Stark Tower, down to its A', met[0], 300, met[1]);
    if (sp[0]) S.label('Salvage and Damage Control trucks', sp[0][0], 8, sp[0][1]);
    if (sp[8]) S.label('Cranes clearing wreckage', sp[8][0], 34, sp[8][1]);
    const p = mg(gct, -170, 330); S.cam = cam([p[0], 70, p[1]], [lp[2][0], 20, lp[2][2]], 46);
  }

  // =============================================================== Queens, 2016
  function queens(S, D) {
    const B = base(S, D);
    const home = B.lots.filter(l => l.h > 14 && l.h < 32).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
    const ry = facing(B.ix, home.x, home.z), fr = [home.x + Math.sin(ry) * 14, home.z + Math.cos(ry) * 14];
    glow(S, '#ffd7a0', 30, home.x, home.h * .6, home.z, .35);
    const R = rng(16);
    cars(S, [[fr[0], fr[1], -ry + Math.PI / 2, 0]], { color: '#0d0e10' });
    S.add(box(4.2, .05, 1.8, emis('#ffffff', 1.5), fr[0], 1.2, fr[1]));
    cars(S, spots(B.ix, 40, home.x, home.z, 220, R, 3).map(s => [s[0], s[1], s[2], 0]));
    K.trees(S, spots(B.ix, 80, home.x, home.z, 200, R, 4).map(s => [s[0], s[1], .8]));
    streetlightsAuto(S, B, home.x, home.z, 200, R);
    S.label("The Parkers' building", home.x, home.h + 6, home.z);
    S.label("Tony Stark's car", fr[0], 5, fr[1]);
    S.cam = cam([fr[0] + Math.sin(ry + .8) * 60, 22, fr[1] + Math.cos(ry + .8) * 60], [home.x, 10, home.z], 46);
  }

  function streetlightsAuto(S, B, cx, cz, rad, R) { const pts = spots(B.ix, 50, cx, cz, rad, R, 2); K.streetlights(S, pts.map(([x, z, a]) => [x, z, a])); pts.slice(0, 10).forEach(([x, z]) => { const p = K.lamp('lamp', '#ffcf8a', 1.6, 30, 1.6); p.position.set(x, 8, z); S.add(p); }); }

  // A scene with a file of its own (engine.js NEED) is built by that file, which sets SC.key.build before the scene is asked for:
  // the engine waits for the file and does not build without it. What stands here for such a key only says so.
  const own = k => Object.assign(() => { throw new Error('Scene "' + k + '" is built by its own file (core/engine.js NEED), which has not been loaded'); }, { own: true });
  const REG = {
    battle: { data: 'battle', build: async (S, D) => battle(S, D, false), points: S => S.viewpoints || [] },   // none while the scene runs (?still=0): its beats drive the camera
    heist: { data: 'battle', build: async (S, D) => battle(S, D, true) },
    void: { data: 'battle', build: own('void') },
    rebirth: { data: 'rebirth', build: own('rebirth'), batch: false },   // few draws to save; merged, its walls lost their front-to-back order (+0.9 ms)
    expo: { data: 'expo', build: own('expo') },
    harlem: { data: 'harlem', build: own('harlem') },
    times: { data: 'times', build: own('times') },
    sanctum: { data: 'sanctum', build: (S, D) => sanctum(S, D, false) },
    sanctumToday: { data: 'sanctum', build: (S, D) => sanctum(S, D, true) },
    ferry: { data: 'ferry', build: own('ferry') },
    coney: { data: 'coney', build: own('coney') },
    village: { data: 'village', build: own('village') },
    grc: { data: 'grc', build: own('grc') },
    reveal: { data: 'reveal', build: own('reveal') },
    liberty: { data: 'liberty', build: own('liberty') },
    rockefeller: { data: 'rockefeller', build: own('rockefeller') },
    gargantos: { data: 'gargantos', build: own('gargantos') },
    kitchen: { data: 'kitchen', build: own('kitchen') },
    expo43: { data: 'expo43', build: expo43 },
    centralpark: { data: 'centralpark', build: centralpark },
    damage: { data: 'battle', build: damage },
    ultron: { data: 'battle', build: own('ultron') },
    queens: { data: 'queens', build: queens },
    bridge: { data: 'bridge', build: own('bridge') },
    josie: { data: 'kitchen', build: own('josie') },
  };
  // Helpers for scene builders that live in their own files (e.g. rebirth43.js).
  Object.defineProperty(REG, '_h', { value: { batchScene: S => batchScene(S), fitSanctum, placeSanctum, SANCTUM_LL, base, baseA, pause, cam, clearCam, cast, rideAlong, index, spots, facing, inLand, toWater, pip, edgeAng, streetlightsAuto }, enumerable: false });
  const YEAR = {battle: 2012, heist: 2012, void: 2027, rebirth: 1943, expo: 2010, harlem: 2008, times: 2011, sanctum: 2016, sanctumToday: 2026, ferry: 2016, coney: 2016, village: 2018, grc: 2024, reveal: 2024, liberty: 2024, rockefeller: 2024, gargantos: 2025, kitchen: 2026, expo43: 1943, centralpark: 2012, damage: 2012, ultron: 2015, queens: 2016, bridge: 2024, josie: 2025};
  // Scene files (the others in this folder) replace a builder with `SC.key.build = fn`.
  // The accessor keeps the shared steps (year, staging, camera check) around whatever builder is set.
  // Static meshes are merged per material once a scene is built (lib.js K.batch); ?batch=0 turns it off, and
  // `batch: false` on an entry for that scene.
  const BATCH = !/[?&]batch=0/.test(location.search) && !!K.batch;
  function batchScene(S) { if (BATCH) { try { K.batch(S); } catch (e) { console.warn('batch', S.key, e); } } }
  function solidOf(D) {
    let at = null;
    return (x, z) => {
      if (!at) {
        const cell = 40, grid = new Map();
        (D.b || []).forEach((b, i) => {
          if (D.nearCount != null && i >= D.nearCount) return;
          const r = K.toPts(b[2]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
          for (const [px, pz] of r) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); }
          const lot = { r, h: b[0] / 10, x0, x1, z0, z1 };
          for (let u = Math.floor(x0 / cell); u <= Math.floor(x1 / cell); u++) for (let v = Math.floor(z0 / cell); v <= Math.floor(z1 / cell); v++) { const key = u * 4096 + v; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(lot); }
        });
        at = (px, pz) => { let h = 0; for (const l of grid.get(Math.floor(px / cell) * 4096 + Math.floor(pz / cell)) || []) if (px >= l.x0 && px <= l.x1 && pz >= l.z0 && pz <= l.z1 && l.h > h && pip(px, pz, l.r)) h = l.h; return h; };
      }
      return at(x, z);
    };
  }
  const RAW = {}; Object.defineProperty(REG, '_raw', { value: RAW, enumerable: false });
  Object.defineProperty(REG, '_year', { value: YEAR, enumerable: false });
  for (const k in REG) {
    let raw = REG[k].build; RAW[k] = raw;
    // Async: a builder may slice itself (async, awaiting baseA and pause); between the shared steps the flight's
    // frames go through too. The batching (lib.js K.batch) runs last, on the finished scene.
    const wrapped = async (S, D) => {
      S.year = YEAR[k]; S.key = k; S.anchors = S.anchors || {}; S.noBatch = REG[k].batch === false;
      S.solid = S.solid || solidOf(D);   // roof height of the real building at a point (0 in the open): keeps a still's camera out of the houses (engine.js)
      await raw(S, D); await pause();
      if (staged(S)) { try { STAGE[k](S, D, { cast: S.castDefaults || [], rides: S.rides || [], anchors: S.anchors, lots: S._ix }); } catch (e) { console.warn('staging', k, e); } await pause(); }
      if (!REG[k].noClear && !S.camPlanned) clearCam(S);
      await pause(true);   // the batching gets a frame of its own
      batchScene(S);
    };
    Object.defineProperty(REG[k], 'build', { get: () => wrapped, set: f => { raw = f; }, enumerable: true });
    Object.defineProperty(REG[k], 'sliced', { get: () => raw.constructor.name === 'AsyncFunction', enumerable: false });
  }
  return REG;
})();
