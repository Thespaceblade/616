// 616 | What stands round the Triskelion event (scenes/triskelion.js): the wood on the island, the Potomac's own water, Rosslyn,
// Georgetown and Foggy Bottom behind it with their roofs, streets, traffic and street trees. All of it is meant to be seen from
// 200 metres and more, as the event's own views see it, and is made to cost little there: a few draws for a whole city.
//
//   const Q = K.dc.site(W, { sun, built, plain })     W: what K.dc.build gave (or its first half, inside its `city` option). built(x, z): no tree there.
//                      plain: the city is only a backdrop to something close by, so nothing on its roofs, no small houses, few cars
//     Q.city(list)       the survey's buildings (districts/dc.js, the `city` option) as walls and roofs in two draws, with what stands on the roofs
//     Q.ground()         one drawing of the whole country from above, 0.85 m to a dot, laid over the backdrop's ground: lots, car parks,
//                        kerbs, lanes along every surveyed road, lawns, and the shade of houses and trees, which the sun's own shadow does not reach
//     Q.trees({ near, eye, fine, reach, hot })  crowns: closed over the island, the surveyed ones about it, street trees. near: [x, z, r] is left to
//                        W.trees; fine: metres from the eye within which they are drawn full; hot: [x, z, r] scorched places
//     Q.traffic()        cars on the wide roads and the bridge       Q.marks()   Healy Hall, the Watergate's balconies, the Carillon, the Marine Corps memorial
//     Q.river({ falls, small, slicks, boats, legs, basin })   silt at the banks, streaks of the current, foam, rings and wakes, laid into the water's material
//
// Sources: buildings, roads, trees and shores are the survey's (tools/dc/). Heights of the landmarks: Healy Hall's clock tower 61 m
// (200 ft), the Netherlands Carillon 39 m (127 ft), the Marine Corps War Memorial's flagpole 18 m (60 ft); where they stand agrees with
// OpenStreetMap to within 20 m (looked up 2026-12-30). The river runs from Key Bridge down past both sides of the island (north-west to south-east).
// Judged: every facade (the survey has a building's outline, height and kind, not its windows), the rows of small houses and garden
// flats between the surveyed ones, where cars, car parks and street trees are, the colour of the water.
(() => {
  'use strict';
  const T = THREE, { std, rng, C, cv, tex } = K, { V, lerp, clamp, sm, noise, fbm } = PILE, PI = Math.PI, TAU = PI * 2, RIVER = K.dc.RIVER;
  const cached = {}, once = (k, f) => cached[k] ??= f(), pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const area = r => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  // One more change to a material's shader, after those it has.
  const hook = (m, key, f) => { const was = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = function (sh, r) { was?.call(this, sh, r); f(sh); }; m.customProgramCacheKey = () => k + key; m.needsUpdate = true; return m; };
  const WORLD = 'varying vec3 tsW;\n', place = sh => { sh.vertexShader = WORLD + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 tsP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\ntsP = instanceMatrix * tsP;\n#endif\ntsW = (modelMatrix * tsP).xyz; }'); };
  const HASH = `float tsH(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float tsN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(tsH(i), tsH(i + vec2(1., 0.)), f.x), mix(tsH(i + vec2(0., 1.)), tsH(i + vec2(1., 1.)), f.x), f.y); }`;
  // The wide country: how far it reaches and what is where in it.
  const MID = [-500, -700], SPAN = 3500, WET = 0, CITY = 1, GRASS = 2, ROAD = 3, HOUSE = 4;

  K.dc.site = (W, { sun = V(-.6, .7, .2), built = () => false, plain = false } = {}) => {
    const { S, lite } = W, R = rng(20814), X0 = MID[0] - SPAN / 2, Z0 = MID[1] - SPAN / 2, land = W.D.land.map(L => L.map(W.mv)), river = W.D.river.map(W.mv), shade = [-sun.x / Math.max(.2, sun.y), -sun.z / Math.max(.2, sun.y)];
    const path = (g, P) => { g.beginPath(); for (const r of P) { r.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); } };
    let blocks = [], extra = [];   // the survey's buildings, and the small ones put between them
    // what the country is at a point, 2.5 m to a dot
    const NK = 1400, kindMap = [], look = () => { const g = cv(NK, NK, () => {}).getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, NK, NK); g.scale(NK / SPAN, NK / SPAN); g.translate(-X0, -Z0); land.forEach((L, c) => { g.fillStyle = `rgb(${[CITY, GRASS, ROAD][c] * 40},0,0)`; for (const P of L) { path(g, P); g.fill('evenodd'); } }); g.fillStyle = `rgb(${HOUSE * 40},0,0)`; for (const b of blocks) { path(g, b.P); g.fill('evenodd'); } g.fillStyle = '#000'; for (const P of river) { path(g, P); g.fill('evenodd'); } const d = g.getImageData(0, 0, NK, NK).data; for (let i = 0; i < NK * NK; i++) kindMap[i] = Math.round(d[i * 4] / 40); };
    const kind = (x, z) => { const i = Math.floor((x - X0) / SPAN * NK), j = Math.floor((z - Z0) / SPAN * NK); return i < 0 || j < 0 || i >= NK || j >= NK ? -1 : kindMap[j * NK + i]; };
    const clear = (x, z, r, ok = [CITY]) => { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * .7, r * .7], [-r * .7, r * .7], [r * .7, -r * .7], [-r * .7, -r * .7]]) if (!ok.includes(kind(x + a, z + b))) return false; return true; };

    // ------------------------------------------------------------------ buildings
    // Every wall is one material: its windows are worked out in the shader from metres along the wall and up it, so they are sharp close
    // to and melt into the wall's own tone far off. skin: [window's share of a bay, of a floor, bay in metres, floor in metres]; style: 0 punched
    // windows, 1 bands of glass, 2 a glass wall, 3 balconies, 4 no windows (what stands on a roof), 5 a roof.
    const G = { p: [], n: [], u: [], c: [], s: [], f: [], i: [] };
    const face = (P, n, U, col, s, f) => { const b = G.p.length / 3; P.forEach((v, i) => { G.p.push(v[0], v[1], v[2]); G.n.push(n[0], n[1], n[2]); G.u.push(U[i][0], U[i][1]); G.c.push(col.r, col.g, col.b); G.s.push(...s); G.f.push(...f); }); for (let i = 1; i + 1 < P.length; i++) G.i.push(b, b + i, b + i + 1); };
    const walls = (r, y0, y1, col, s, f, street = y0) => { const o = area(r) > 0 ? r : [...r].reverse(); let run = f[1] * 7; o.forEach((a, i) => { const b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) return; const n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l], m = Math.max(1, Math.round(l / s[2])) * s[2] / l; face([[b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]], n, [[run + l * m, y0 - street], [run, y0 - street], [run, y1 - street], [run + l * m, y1 - street]], col, s, [f[0], f[1], y1 - street]); run += Math.ceil(l * m / s[2]) * s[2]; }); };
    const roof = (P, y, col, seed) => { const v = P.map((r, i) => (area(r) > 0) === !i ? r : [...r].reverse()).map(r => r.map(p => new T.Vector2(p[0], p[1]))), F = v.flat(); let t; try { t = T.ShapeUtils.triangulateShape(v[0], v.slice(1)); } catch (e) { return; } const b = G.p.length / 3; for (const q of F) { G.p.push(q.x, y, q.y); G.n.push(0, 1, 0); G.u.push(q.x, q.y); G.c.push(col.r, col.g, col.b); G.s.push(0, 0, 1, 1); G.f.push(5, seed, 1); } for (const [a, c, d] of t) { const A = F[a], B = F[c], D = F[d]; (B.x - A.x) * (D.y - A.y) - (D.x - A.x) * (B.y - A.y) > 0 ? G.i.push(b + a, b + d, b + c) : G.i.push(b + a, b + c, b + d); } };
    const slabAt = (x, z, w, d, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); };
    const crate = (x, z, y, w, h, d, ry, col, top = col) => { const q = slabAt(x, z, w, d, ry); walls(q, y, y + h, col, [0, 0, 4, 4], [4, 0]); roof([q], y + h, top, x); };
    const WALL = { stone: ['#cfc6b4', '#c3b8a2', '#d8d1c3', '#b7ab97', '#c9bda6'], brick: ['#8a6252', '#7a5648', '#967060', '#a5846c', '#6d5046'], white: ['#d9d5cb', '#c9c3b6', '#e0dcd3', '#bfae98'], glass: ['#8e9aa0', '#a3aaab', '#6f7c84', '#b6b4ac'] }, ROOF = ['#8c8a85', '#a5a199', '#77746f', '#b9b5ab', '#66625d', '#c9c6be'];
    const pickC = L => C(L[R() * L.length | 0]).multiplyScalar(.86 + R() * .22);
    const WATERGATE = [[403, -656], [370, -787], [426, -619], [472, -810]];
    function city(list) {
      blocks = list; look();
      for (const b of list) {
        const r = b.P[0], n = r.length; let cx = 0, cz = 0; for (const p of r) { cx += p[0] / n; cz += p[1] / n; } const A = Math.abs(area(r)), seed = R() * 50, far = b.d > 2300, y1 = b.y + b.h, gate = WATERGATE.some(q => Math.hypot(r[0][0] - q[0], r[0][1] - q[1]) < 6), hall = Math.hypot(r[0][0] + 1093, r[0][1] + 1655) < 8;
        let style, s, col; const t = R();
        if (gate) { style = 3; s = [1, .56, 6, 3.1]; col = C('#d6d0c4'); } else if (hall) { style = 0; s = [.34, .56, 3.4, 4.6]; col = C('#8d8a83'); }
        else if (b.k === 3) { style = t < .45 ? 1 : 2; s = style === 1 ? [1, .52, 7.5, 3.9] : [.93, .86, 1.6, 3.9]; col = pickC(WALL.glass); if (t > .8) col = C('#5c6b75'); }
        else if (b.k === 1) { style = 0; s = [.36 + R() * .1, .5, 2.7 + R() * .6, 3.2]; col = pickC(WALL.brick); }
        else if (b.k === 2) { style = t < .5 ? 3 : 0; s = style === 3 ? [.8, .62, 6.4, 3] : [.5, .5, 3.4, 3]; col = pickC(t < .3 ? WALL.brick : WALL.white); }
        else { style = b.h > 18 && t < .5 ? 1 : 0; s = style ? [1, .46, 6, 3.7] : [.44 + R() * .12, .54, 3 + R(), 3.6]; col = pickC(b.h < 12 && t > .5 ? WALL.brick : WALL.stone); }
        s[3] = b.h / Math.max(1, Math.round(b.h / s[3])); const lip = b.h > 8 ? 1.1 : .5, top = pickC(ROOF);
        // a tall tower on a broad base stands in from it
        for (const q of b.P) walls(q, b.lo - .8, y1 + lip, col, s, [style, seed], b.y); roof(b.P, y1, top, seed);
        if (far || plain || A < 240 || b.h < 7) continue; const long = r.reduce((m, p, i) => { const q = r[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return l > m.l ? { l, ry: -Math.atan2(q[1] - p[1], q[0] - p[0]) } : m; }, { l: 0, ry: 0 }), ok = q => q.every(p => pip(p[0], p[1], r) && !b.P.slice(1).some(h => pip(p[0], p[1], h)));
        const w = Math.min(30, Math.sqrt(A) * .4), d = w * (.42 + R() * .3); let core = null; if (ok(slabAt(cx, cz, w + 2, d + 2, long.ry))) { core = 1; crate(cx, cz, y1, w, 3.4 + R() * 2.6, d, long.ry, col.clone().multiplyScalar(.9), top); }
        const m = Math.min(8, 1 + A / 330 | 0), c = Math.cos(long.ry), e = Math.sin(long.ry); for (let i = 0; i < m; i++) { const u = (R() - .5) * long.l * .85, v = (R() - .5) * Math.sqrt(A) * .95, x = cx + u * c + v * e, z = cz - u * e + v * c, bw = 2 + R() * 4.5, bd = 1.8 + R() * 2.6; if (core && Math.abs(u) < w * .5 + 3 && Math.abs(v) < d * .5 + 2 || !ok(slabAt(x, z, bw + 1, bd + 1, long.ry))) continue; crate(x, z, y1, bw, 1.2 + R() * 1.5, bd, long.ry, C(['#9a9c9b', '#b9b7b0', '#7d8183', '#c4c2bc'][R() * 4 | 0])); }
      }
      // Between them the survey is empty where small houses stand: Georgetown's brick rows on its square streets, garden flats above Rosslyn.
      const house = (x, z, w, d, h, ry, col, roofC) => { const q = slabAt(x, z, w, d, ry), y = W.ground(x, z), seed = R() * 40; walls(q, y - 2, y + h, col, [.36, .5, w / Math.max(2, Math.round(w / 2.7)), h / Math.round(h / 3.1)], [0, seed], y); roof([q], y + h - .3, roofC, seed); extra.push({ P: [q], h, k: 1 }); };
      if (!plain) for (let z = -2380; z < -1330; z += 74) for (let x = -1480; x < 640; x += 104) for (const side of [-1, 1]) { let u = x + 9; while (u < x + 92) { const w = 6 + R() * 3.4, px = u + w / 2, pz = z + side * 14; u += w; if (R() < .07) { u += 6; continue; } if (!clear(px, pz, 10)) continue; house(px, pz, w - .1, 11 + R() * 4, 7.5 + R() * 4.2, 0, pickC(R() < .62 ? WALL.brick : [...WALL.white, '#8d99a0', '#c8b687']), pickC(ROOF)); } }
      for (let i = 0; i < (plain ? 0 : 1500); i++) { const x = lerp(-2230, -1080, R()), z = lerp(-1050, 1000, R()); if (!clear(x, z, 19) || extra.some(e => Math.hypot(e.P[0][0][0] - x, e.P[0][0][1] - z) < 34)) continue; const ry = Math.round(R() * 2) * PI / 2 + .3; house(x, z, 26 + R() * 16, 12 + R() * 3, 8 + R() * 5, ry, pickC(R() < .7 ? WALL.brick : WALL.white), pickC(ROOF)); }
      const g = new T.BufferGeometry(); for (const [k, a, n] of [['position', G.p, 3], ['normal', G.n, 3], ['uv', G.u, 2], ['color', G.c, 3], ['tsS', G.s, 4], ['tsF', G.f, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n)); g.setIndex(G.i); g.computeBoundingSphere();
      const m = new T.Mesh(g, facade()); m.name = 'City'; m.castShadow = false; m.receiveShadow = false; S.add(m);
    }
    const facade = () => hook(std('#ffffff', .88, 0, { vertexColors: true, side: T.DoubleSide }), 'ts-city', sh => {
      place(sh); sh.vertexShader = 'attribute vec4 tsS; attribute vec3 tsF; varying vec4 vS; varying vec3 vF; varying vec2 vU;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = tsS; vF = tsF; vU = uv;');
      sh.fragmentShader = WORLD + 'varying vec4 vS; varying vec3 vF; varying vec2 vU; float tsGlass = 0.;\n' + HASH + `
        float tsC(float x, float w) { return floor(x) * w + min(fract(x), w); }
        float tsP(float x, float w) { x += w * .5 - .5; float f = max(fwidth(x), 1e-4); return clamp((tsC(x + f * .5, w) - tsC(x - f * .5, w)) / f, 0., 1.); }\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { float st = floor(vF.x + .5);
          if (st > 4.5) { float a = tsN(tsW.xz * .16 + vF.y), b = tsN(tsW.xz * 1.1); diffuseColor.rgb *= .72 + .3 * a + .16 * b; }
          else if (st < 3.5) {
            vec2 q = vec2(vU.x / vS.z, vU.y / vS.w), id = floor(q); float fade = clamp(1. - fwidth(q.x) * 1.6, 0., 1.), rnd = mix(.5, tsH(id + vF.y), fade);
            float top = step(vU.y, vF.z - 1.5), foot = step(.0, vU.y), x = st > .5 && st < 1.5 ? 1. - (1. - tsP(vU.x / 1.5, .94)) * .5 : tsP(q.x, vS.x), y = tsP(q.y, vS.y), win = x * y * top * foot;
            float floorLine = 1. - tsP(q.y + .5, .93); diffuseColor.rgb *= 1. - .16 * floorLine; diffuseColor.rgb *= .86 + .2 * tsN(vec2(vU.x * .09, vU.y * .05) + vF.y) - .1 * smoothstep(8., 0., vU.y);
            if (st > 2.5) { float slab = tsP(q.y + .32, .3); win *= .86; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.12, slab); }
            // a window: dark, some with a blind drawn, a paler one here and there; under its head it lies in shade
            vec3 pane = mix(vec3(.022, .03, .036), vec3(.075, .095, .105), rnd * rnd); pane = mix(pane, vec3(.34, .32, .28), step(.86, rnd) * .7 * fade); if (st > 1.5 && st < 2.5) pane = mix(vec3(.03, .05, .062), vec3(.07, .1, .12), rnd);
            if (vU.y < 4.4 && vU.y > 0. && vF.z > 13.) { pane *= .8; win = max(win, .75 * tsP(vU.x / 5., .8) * step(.6, vU.y) * step(vU.y, 3.5)); }
            tsGlass = win; diffuseColor.rgb = mix(diffuseColor.rgb, pane, win * .94); } }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .16, tsGlass);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = 0.;');
    });

    // ------------------------------------------------------------------ the country from above
    const roadside = [];   // [x, z, ex, ez]: points in the right hand lane of the wide roads, and which way it runs
    function ground(crowns = []) {
      const n = lite ? 2048 : 4096, k = n / SPAN, c = cv(n, n, g => {
        const Q = rng(7), all = [...blocks, ...extra]; g.fillStyle = '#7f8a52'; g.fillRect(0, 0, n, n); g.scale(k, k); g.translate(-X0, -Z0);
        const fillAll = (L, f) => { g.fillStyle = f; for (const P of L) { path(g, P); g.fill('evenodd'); } };
        // the built-up land: yards and paving of many tones, car parks with their rows, small lawns
        fillAll(land[0], '#8d897f'); g.save(); g.beginPath(); for (const P of land[0]) for (const r of P) { r.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); } g.clip('evenodd');
        for (let i = 0; i < 5200; i++) { const x = X0 + Q() * SPAN, z = Z0 + Q() * SPAN, w = 14 + Q() * 46, d = 12 + Q() * 34, a = z < -1300 ? 0 : x < -600 ? .3 + (Q() < .3 ? .5 : 0) : 0; if (kind(x, z) !== CITY) continue; g.save(); g.translate(x, z); g.rotate(-a); const t = Q(); g.globalAlpha = .55 + Q() * .4; g.fillStyle = t < .42 ? ['#566437', '#626d3c', '#4e5a31'][Q() * 3 | 0] : t < .62 ? '#5d5c5a' : ['#a29d91', '#8f8a80', '#b0aa9b', '#7c786f'][Q() * 4 | 0]; g.fillRect(-w / 2, -d / 2, w, d); g.globalAlpha = 1;
          if (t >= .42 && t < .62) for (let v = -d / 2 + 3; v < d / 2 - 3; v += 11) for (let u = -w / 2 + 2; u < w / 2 - 2; u += 2.8) if (Q() < .72) { g.fillStyle = ['#d8d8d6', '#2b2d30', '#8f9296', '#5a2a28', '#32445c', '#b9b9b4'][Q() * 6 | 0]; g.fillRect(u, v, 1.9, 4.4); } g.restore(); }
        // Georgetown's streets
        g.fillStyle = '#5b5955'; for (let z = -2380; z < -1330; z += 74) g.fillRect(-1480, z - 5, 2120, 10); for (let x = -1480; x < 640; x += 104) g.fillRect(x - 4, -2400, 8, 1070); g.restore();
        fillAll(land[1], '#414f27'); g.save(); g.beginPath(); for (const P of land[1]) for (const r of P) { r.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); } g.clip('evenodd'); for (let i = 0; i < 5200; i++) { const x = X0 + Q() * SPAN, z = Z0 + Q() * SPAN, r = 5 + Q() * Q() * 60; g.fillStyle = `rgba(${['50,66,30', '84,90,48', '42,54,26', '96,92,58'][Q() * 4 | 0]},${.12 + Q() * .3})`; g.beginPath(); g.ellipse(x, z, r, r * (.3 + Q() * .5), Q() * 3, 0, TAU); g.fill(); } g.restore();
        // the roads: a pale kerb, asphalt, then lanes measured in from the nearer edge
        g.lineJoin = 'round'; for (const P of land[2]) { path(g, P); g.lineWidth = 3.4; g.strokeStyle = '#a7a399'; g.stroke(); } fillAll(land[2], '#55544f');
        for (const P of land[2]) { g.save(); path(g, P); g.clip('evenodd'); for (const [d, dash, col] of [[11.4, [3.2, 9], '#dcd9cf'], [7.8, [3.2, 9], '#dcd9cf'], [4.2, [3.2, 9], '#dcd9cf'], [.75, [], '#c9c5b6']]) { path(g, P); g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = 2 * d + .8; g.stroke(); g.setLineDash([]); path(g, P); g.strokeStyle = ['#565550', '#5b5a55', '#51504c'][Q() * 3 | 0]; g.lineWidth = 2 * d - .1; g.stroke(); } g.restore(); }
        // the shade of what stands on it
        const sweep = (P, h) => { const m = Math.max(1, Math.ceil(h / 5)), o = area(P[0]) > 0 ? P[0] : [...P[0]].reverse(); g.beginPath(); for (let j = 0; j <= m; j++) { const u = h * j / m; o.forEach((p, i) => i ? g.lineTo(p[0] + shade[0] * u, p[1] + shade[1] * u) : g.moveTo(p[0] + shade[0] * u, p[1] + shade[1] * u)); g.closePath(); } g.fill('nonzero'); };
        for (const b of all) { g.fillStyle = 'rgba(172,167,155,.75)'; path(g, b.P); g.strokeStyle = 'rgba(172,167,155,.75)'; g.lineWidth = b.k === 1 && b.h < 13 ? 1.5 : 5; g.stroke(); } g.fillStyle = 'rgba(26,32,44,.62)'; for (const b of all) sweep(b.P, b.h);
        g.fillStyle = 'rgba(22,30,24,.5)'; for (const t of crowns) { g.beginPath(); g.ellipse(t.x + shade[0] * t.h * .55, t.z + shade[1] * t.h * .55, t.r * 1.05, t.r * .95, 0, 0, TAU); g.fill(); }
      });
      const t = tex(c); t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 8; S.own?.(t); const u = { value: t };
      const done = new Map(); S.scene.traverse(m => { if (!m.isMesh || m.name !== 'Backdrop ground' || !m.geometry.attributes.uv || !m.material.map) return; if (!done.has(m.material)) { const q = m.material.clone(); q.onBeforeCompile = m.material.onBeforeCompile; q.customProgramCacheKey = m.material.customProgramCacheKey; done.set(m.material, hook(q, 'ts-land', sh => { place(sh); sh.uniforms.tsLand = u; sh.fragmentShader = WORLD + 'uniform sampler2D tsLand;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          { vec2 q = (tsW.xz - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / ${SPAN.toFixed(1)}; float e = smoothstep(.0, .02, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)));
            float g = clamp(dot(texture2D(map, vUv).rgb, vec3(.333)) * 1.6, .55, 1.3); diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tsLand, q).rgb * .66 * mix(g, 1., smoothstep(200., 700., length(vViewPosition))), e); }`); })); } m.material = done.get(m.material); });
    }

    // ------------------------------------------------------------------ trees
    // A crown is a lumpy dome painted with leaves, dark underneath, and a ring of ragged sprays that break its outline. Two of them: 74 triangles, 26.
    const foliage = () => once('foliage', () => { const n = 1024, q = rng(1932), t = K.shared(tex(cv(n, n / 2, g => { const h = n / 2; g.fillStyle = '#3a3d30'; g.fillRect(0, 0, h, h); const tuft = (x, y, r, v) => { for (let i = 0; i < 9; i++) { const a = q() * TAU, d = Math.sqrt(q()) * r, e = v * (.8 + q() * .4); g.fillStyle = `rgb(${e * .96 | 0},${e | 0},${e * .8 | 0})`; g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * .3, r * .17, q() * 3, 0, TAU); g.fill(); } };
        g.save(); g.beginPath(); g.rect(0, 0, h, h); g.clip(); for (let i = 0; i < 4200; i++) { const u = i / 4200, x = q() * h, y = q() * h, r = 7 + q() * 8, b = noise(x * .02, y * .02, 3); tuft(x, y, r, 74 + 150 * u * (.45 + .75 * b)); if (x < r * 2) tuft(x + h, y, r, 74 + 150 * u); } g.restore();
        // sprays: round heaps of leaves, thin at the edge
        for (const [ox, oy] of [[h, 0], [h + h / 2, 0], [h, h / 2], [h + h / 2, h / 2]]) { const w = h / 2, L = Array.from({ length: 5 }, () => [ox + w * (.32 + q() * .36), oy + w * (.36 + q() * .3), w * (.12 + q() * .14)]); for (let i = 0; i < 520; i++) { const [lx, ly, lr] = L[i % 5], a = q() * TAU, d = Math.pow(q(), .6) * lr * 1.25, x = clamp(lx + Math.cos(a) * d, ox + 12, ox + w - 12), y = clamp(ly + Math.sin(a) * d, oy + 12, oy + w - 12); tuft(x, y, 5.5, 84 + 130 * (i / 520) * (1.15 - (y - oy) / w * .5)); } } })));
      t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 4; return t; });
    const crownMat = () => once('crownMat', () => K.nature.leafy(std('#ffffff', .92, 0, { map: foliage(), alphaTest: .4, side: T.DoubleSide, vertexColors: true }), .1, 'crown'));
    const crown = (v, fine) => once('crown' + v + fine, () => { const q = rng(40 + v), g0 = new T.IcosahedronGeometry(1, fine ? 1 : 0), p = g0.attributes.position, b = { p: [], n: [], u: [], c: [], i: [] }, lump = d => 1 + (noise(d.x * 1.6 + 9 * v, d.y * 1.6 + 5, d.z * 1.6 + 7) - .5) * .62, put = (d, uv) => { const r = lump(d), y = d.y > 0 ? d.y : d.y * .7, m = d.clone(); m.y = m.y * .85 + .32; m.normalize(); const s = (.58 + .5 * sm(-.75, .6, d.y)) * (.84 + (r - 1) * .8); b.p.push(d.x * r, .56 + y * .5 * r, d.z * r); b.n.push(m.x, m.y, m.z); b.u.push(uv[0], uv[1]); b.c.push(s, s, s); };
      for (let i = 0; i < p.count; i += 3) { const D = [0, 1, 2].map(j => V().fromBufferAttribute(p, i + j)); if (Math.max(...D.map(d => d.y)) < -.3) continue; let u = D.map(d => Math.atan2(d.z, d.x) / TAU + .5); if (Math.max(...u) - Math.min(...u) > .5) u = u.map(x => x < .5 ? x + 1 : x); const k = b.p.length / 3; D.forEach((d, j) => put(d, [.004 + (Math.abs(d.y) > .98 ? (u[(j + 1) % 3] + u[(j + 2) % 3]) / 2 : u[j]) % 1.0001 * .49, .02 + .96 * (Math.asin(clamp(d.y, -1, 1)) / PI + .5)])); b.i.push(k, k + 1, k + 2); }
      const n = fine ? 13 : 7; for (let i = 0; i < n; i++) { const y = fine ? lerp(-.5, .85, ((i * 5) % n + .5) / n) : lerp(-.2, .7, ((i * 3) % n + .5) / n), a = i * 2.39996 + q(), e = Math.sqrt(1 - y * y), d = V(Math.cos(a) * e, y, Math.sin(a) * e), r = lump(d) * .93, w = (fine ? .4 : .52) * (.8 + q() * .4), up = V(d.x * .5 + (q() - .5) * .5, 1, d.z * .5 + (q() - .5) * .5).normalize(), x = V().crossVectors(up, V(Math.cos(a + q()), .2, Math.sin(a + q()))).normalize().multiplyScalar(w), o = q() * 4 | 0, k = b.p.length / 3, s = .62 + .46 * sm(-.6, .7, y); up.multiplyScalar(w); const m = V(d.x, d.y * .8 + .35, d.z).normalize();
        for (const [s0, t0] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.p.push(d.x * r + x.x * s0 + up.x * t0, .56 + y * .5 * r + (x.y * s0 + up.y * t0) * .55, d.z * r + x.z * s0 + up.z * t0); b.n.push(m.x, m.y, m.z); b.u.push(.5 + (o % 2) * .25 + (s0 + 1) * .125, 1 - (o >> 1) * .5 - (1 - t0) * .25); b.c.push(s, s, s); } b.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      return K.shared(K.dc.meshOf(b, null).geometry); });
    const GREEN = ['#4a5f30', '#536a34', '#43582e', '#5f7038', '#4e6439', '#6a7439', '#415633', '#5a6b3f'], cones = [];
    function trees({ near = null, eye = [400, 180], hot = [], fine: full = lite ? 260 : 620, reach = lite ? 2000 : 2700 } = {}) {
      const L = [], cell = new Map(), key = (x, z) => Math.floor(x / 9) + ' ' + Math.floor(z / 9), add = (x, z, h, r, dim = 1, low = 0) => { if (near && !low && Math.hypot(x - near[0], z - near[1]) < near[2]) return; const k = key(x, z); (cell.get(k) || cell.set(k, []).get(k)).push([x, z, r]); L.push({ x, z, h, r, dim, low }); }, near2 = (x, z, d) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of cell.get(Math.floor(x / 9) + i + ' ' + (Math.floor(z / 9) + j)) || []) if (Math.hypot(q[0] - x, q[1] - z) < d) return true; return false; };
      const isle = (x, z) => x > -260 + (z + 120) * .25 && x < 170 && z > -900 && z < 235, site = W.site.trees; W.ln(site).forEach(([x, z], i) => { if (built(x, z) || near2(x, z, isle(x, z) ? 4.6 : 3.4) || W.wet(x, z)) return; const h = clamp(site[i][2], 5, 27); add(x, z, h * .92, h * (.3 + R() * .1)); });
      // the island's wood, closed: a crown wherever there is room for one, tall inside, low and thick at the water's edge
      for (let i = 0; i < (lite ? 5000 : 15000); i++) { const x = lerp(-470, 165, R()), z = lerp(-900, 232, R()); if (!isle(x, z) || built(x, z) || W.wet(x, z) || Math.abs(z + 4 + (x - 55) * .21) < 22 && x > 40 || near2(x, z, 6)) continue; const rim = [[9, 0], [-9, 0], [0, 9], [0, -9]].some(([a, b]) => W.wet(x + a, z + b)); if (rim) add(x, z, 6 + R() * 6, 3 + R() * 2.2, 1.12, 1); else { const h = 13 + R() * 9 + 4 * noise(x * .02, z * .02); add(x, z, h, h * (.27 + R() * .1)); } }
      for (const l of W.shore()) W.along(l, 3.1, (x, z, nx, nz) => { const d = 1.5 + R() * 3.4, a = x - nx * d, b = z - nz * d; if (R() < .72 && !built(a, b) && !W.wet(a, b)) add(a, b, 2.2 + R() * 3.4, 1.7 + R() * 1.7, 1.15, 1); });
      // the backdrop's surveyed trees, and those along streets, parks and shores that it leaves out
      for (const [x0, z0, h] of W.D.scatter) { const x = x0 - W.ox, z = z0 - W.oz; if (isle(x, z) || W.wet(x, z) || W.out(x, z) < 0 || kind(x, z) === HOUSE || kind(x, z) === ROAD || Math.hypot(x, z) > reach) continue; add(x, z, h * .9, h * (.32 + R() * .1)); }
      for (let i = 0; i < (lite ? 3000 : 13000); i++) { const x = lerp(-2100, 900, R()), z = lerp(-2400, 950, R()), k = kind(x, z); if (isle(x, z) || k !== CITY && k !== GRASS || W.out(x, z) < 0 || Math.hypot(x, z) > reach) continue; const w = noise(x * .006 + 3, z * .006 + 8); if (k === GRASS ? w < .4 || R() < .22 : !clear(x, z, 4) || R() < .45) continue; if (extra.length && k === CITY && extra.some(e => Math.abs(e.P[0][0][0] - x) < 26 && Math.abs(e.P[0][0][1] - z) < 26 && pip(x, z, e.P[0]))) continue; if (near2(x, z, 6)) continue; const h = 7 + R() * 9; add(x, z, h, h * (.32 + R() * .12), .95); }
      cones.push(...L);
      const sets = new Map(), M = new T.Matrix4(), Q = new T.Quaternion(), Y = V(0, 1, 0), soot = C('#2c2a24'), c = new T.Color();
      for (const t of L) { const d = Math.hypot(t.x - eye[0], t.z - eye[1]), fine = d < full && !t.low, v = 1 + (R() * 3 | 0), size = fine ? 330 : 900, k = `${v} ${fine} ${Math.floor(t.x / size)} ${Math.floor(t.z / size)}`; if (!sets.has(k)) sets.set(k, { v, fine, far: d > 1050, L: [] }); sets.get(k).L.push(t); }
      // few draws: the three shapes of a far cell are one
      const merged = new Map(); for (const [k, s] of sets) { const m = k.slice(2); if (!merged.has(m)) merged.set(m, { ...s, v: 1 + merged.size % 3, L: [] }); merged.get(m).L.push(...s.L); }
      for (const s of merged.values()) { const g = K.dc.meshOf({ p: [], n: [], u: [], i: [] }, null).geometry, src = crown(s.v, s.fine); for (const a in src.attributes) g.setAttribute(a, src.attributes[a]); g.setIndex(src.index); const im = new T.InstancedMesh(g, crownMat(), s.L.length), box = new T.Box3(); s.L.forEach((t, i) => { const y = W.ground(t.x, t.z), sink = t.low ? .12 : .02; im.setMatrixAt(i, M.compose(V(t.x, y - t.h * sink, t.z), Q.setFromAxisAngle(Y, R() * TAU), V(t.r, t.h * (.9 + R() * .16), t.r * (.88 + R() * .24)))); c.set(GREEN[R() * GREEN.length | 0]).multiplyScalar((.82 + R() * .4) * t.dim * (.86 + .3 * noise(t.x * .013, t.z * .013, 5))); let burn = 0; for (const [a, b, r] of hot) burn = Math.max(burn, 1 - Math.hypot(t.x - a, t.z - b) / r); im.setColorAt(i, c.lerp(soot, clamp(burn, 0, .62))); box.expandByPoint(V(t.x, y, t.z)); box.expandByPoint(V(t.x, y + t.h, t.z)); }); g.boundingSphere = box.expandByScalar(8).getBoundingSphere(new T.Sphere()); im.frustumCulled = true; im.name = s.far ? 'Backdrop crowns' : 'Crowns'; im.userData.dry = s.far; im.userData.noContact = true; im.castShadow = s.fine && !lite; im.receiveShadow = true; S.add(im); }
      return cones;
    }

    // ------------------------------------------------------------------ cars, small and many
    const carGeo = () => once('car', () => { const P = new PILE.Pile(), x = [-2.25, -1.7, -.9, .75, 1.35, 2.25], ring = (m, a, y0, w0, b, y1, w1, t) => { const A = [[a[0], -w0], [a[1], -w0], [a[1], w0], [a[0], w0]], B = [[b[0], -w1], [b[1], -w1], [b[1], w1], [b[0], w1]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; P.quad(m, [[A[j][0], y0, A[j][1]], [A[i][0], y0, A[i][1]], [B[i][0], y1, B[i][1]], [B[j][0], y1, B[j][1]]], t); } }; ring('b', [x[0], x[5]], .3, .9, [x[0] + .06, x[5] - .1], .92, .88, .95); P.quad('b', [[x[0] + .06, .92, .88], [x[5] - .1, .92, .88], [x[5] - .1, .92, -.88], [x[0] + .06, .92, -.88]], 1.05); ring('b', [x[1], x[4]], .92, .82, [x[2], x[3]], 1.42, .7, .07); P.quad('b', [[x[2], 1.43, .7], [x[3], 1.43, .7], [x[3], 1.43, -.7], [x[2], 1.43, -.7]], 1.05); return K.shared(P.geometry('b')); });
    function traffic({ bridge = [] } = {}) {
      const L = [], q = rng(395), COL = ['#d9d9d6', '#1d1f22', '#8c9094', '#3a3d42', '#6f1f1d', '#24364f', '#b9b7ae', '#4a4f46', '#c8c8c6'];
      for (const P of land[2]) for (const r of P) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 4 || Math.hypot(a[0], a[1]) > 2300) continue; const e = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; for (let t = q() * 30; t < d; t += 11 + q() * q() * 90) { const x = a[0] + e[0] * t, z = a[1] + e[1] * t; for (const s of [1, -1]) { const n = [-e[1] * s, e[0] * s], lane = q() < .6 ? 2.4 : 6, X = x + n[0] * lane, Z = z + n[1] * lane; if (kind(X, Z) !== ROAD || kind(x + n[0] * 4.6, z + n[1] * 4.6) !== ROAD || kind(x - n[0] * 3.4, z - n[1] * 3.4) === ROAD) continue; L.push([X, W.ground(X, Z) + .02, Z, Math.atan2(-e[1] * -s, e[0] * -s), 0]); break; } } }
      L.length = Math.min(L.length, lite || plain ? 300 : 900); for (const c of bridge) L.push(c); if (!L.length) return;
      const im = new T.InstancedMesh(carGeo(), std('#ffffff', .35, .15, { vertexColors: true }), L.length), M = new T.Matrix4(), Q = new T.Quaternion(), Y = V(0, 1, 0); L.forEach(([x, y, z, ry, burnt], i) => { const big = q() < .12 ? 1.5 : 1; im.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromAxisAngle(Y, ry), V(big * (.95 + q() * .15), big > 1 ? 1.75 : 1 + q() * .2, 1.02 + (big > 1 ? .15 : 0)))); im.setColorAt(i, C(burnt ? '#1b1917' : COL[q() * COL.length | 0])); }); im.name = 'Traffic'; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.userData.dry = true; im.userData.noContact = true; S.add(im);
    }

    // ------------------------------------------------------------------ landmarks the survey has only as outlines, or not at all
    function marks() {
      const P = new PILE.Pile(), at = (la, lo, ry, f) => { const [x, z] = W.ll(la, lo); P.at(x, W.ground(x, z), z, ry, f); }, spire = (x, y, z, w, h, m = 'slate') => { const c = [[-w, w], [w, w], [w, -w], [-w, -w]]; c.forEach((a, i) => { const b = c[(i + 1) % 4]; P.tri(m, [[x + a[0], y, z + a[1]], [x + b[0], y, z + b[1]], [x, y + h, z]], [[0, 0], [1, 0], [.5, 1]]); }); };
      // Healy Hall: a grey stone front with the clock tower and a second spire
      at(38.90744, -77.07273, .02, () => { P.box('stone', 0, 0, 0, 10, 41, 10); P.box('stone', 0, 41, 0, 11, 1.4, 11, 1.1); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) spire(a * 4.6, 42, b * 4.6, 1.1, 7, 'stone'); for (const r of [0, 1, 2, 3]) P.at(0, 0, 0, r * PI / 2, () => { P.box('pale', 0, 33, 5.05, 4, 4, .1); P.box('dark', 0, 25, 5.05, 1.8, 6, .1); }); spire(0, 42.4, 0, 4.8, 19); P.box('stone', 2, 0, -52, 8, 32, 8); spire(2, 32, -52, 4.4, 17); P.box('slate', 0, 24, -24, 15, 5, 58, .9); for (let i = 0; i < 6; i++) spire(7.4, 26, -46 + i * 8.6, 1.7, 5); });
      // the Netherlands Carillon: an open tower of dark steel
      at(38.88822, -77.0695, .05, () => { P.box('pale', 0, 0, 0, 28, 1, 28); for (const a of [-1, 1]) for (const b of [-1, 1]) P.box('steel', a * 3.4, 1, b * 4.8, 1.1, 38, 1.1); for (let i = 0; i < 7; i++) { const y = 6 + i * 5.2; P.box('steel', 0, y, 0, 7.4, .7, 10.4); if (i % 2) for (const a of [-1, 1]) P.box('steel', a * 3.4, y, 0, .4, 5, 9.4, .8); } P.box('dark', 0, 27, 0, 5, 8, 8); });
      // the Marine Corps War Memorial: bronze figures on black granite, the flag on its pole
      at(38.89042, -77.06972, -.4, () => { P.box('pale', 0, 0, 0, 46, .5, 46); P.box('dark', 0, .5, 0, 15, 3.6, 8); P.box('steel', 0, 4, 0, 12, 1.6, 5, .7); for (let i = 0; i < 6; i++) P.box('steel', -4.4 + i * 1.7, 5, (i % 2 - .5) * 1.4, 1.5, 4 + i * .7, 1.7, .6 + i % 3 * .1); P.rod('steel', [-4, 6, 0], [6, 22, 0], .16, 1, 6); P.quad('flag', [[2.4, 14.6, 0], [2.6, 14.6, 7], [5.8, 19, 7], [5.6, 19, 0]]); P.quad('flag', [[5.6, 19, 0], [5.8, 19, 7], [2.6, 14.6, 7], [2.4, 14.6, 0]]); });
      const COL = { stone: '#8f8c84', pale: '#c9c4b7', dark: '#26282a', slate: '#4c5157', steel: '#3f453f', flag: '#9c4a4a' }, all = { p: [], n: [], c: [] }; for (const [m, b] of P.L) { const c = C(COL[m]); all.p.push(...b.p); all.n.push(...b.n); for (let i = 0; i < b.c.length; i += 3) all.c.push(b.c[i] * c.r, b.c[i] * c.g, b.c[i] * c.b); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(all.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(all.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(all.c, 3)); const o = new T.Mesh(g, std('#ffffff', .85, 0, { vertexColors: true })); o.name = 'Landmarks'; o.userData.dry = true; o.castShadow = false; S.add(o);
    }

    // ------------------------------------------------------------------ the Potomac
    // Its state near the island as a drawing, 1.1 m to a dot: how near land is (red), foam (green), oil and burning fuel (blue).
    const RS = 1500, RC = [40, -120], FLOW = [.36, .93];
    function water({ falls = [], small = [], slicks = [], boats = [], legs = [], basin = null } = {}) {
      const n = lite ? 1024 : 2048, k = n / RS, q = rng(314), set = g => { g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.scale(k, k); g.translate(RS / 2 - RC[0], RS / 2 - RC[1]); };
      const hard = cv(n, n, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.scale(k, k); g.translate(RS / 2 - RC[0], RS / 2 - RC[1]); g.fillStyle = '#000'; for (const P of river) { path(g, P); g.fill('evenodd'); } if (W.site.shore) { g.fillStyle = '#fff'; g.save(); g.beginPath(); g.rect(W.sx - W.r, W.sz - W.r, W.r * 2, W.r * 2); g.clip(); W.site.ground.forEach(L => { for (const P of L.map(W.mv)) { path(g, P); g.fill('evenodd'); } }); g.restore(); } if (basin) { g.fillStyle = '#000'; path(g, [basin]); g.fill(); } });
      const soft = cv(n, n, g => { g.imageSmoothingQuality = 'high'; g.filter = 'none'; for (const [m, a] of [[n / 16, 1], [n / 32, .5]]) { const s = cv(m, m, h => { h.imageSmoothingQuality = 'high'; h.drawImage(hard, 0, 0, m, m); }); g.globalAlpha = a; g.drawImage(s, 0, 0, n, n); } });
      const foam = cv(n, n, g => { set(g); g.lineCap = 'round';
        const ring = (x, z, r, a) => { const m = g.createRadialGradient(x, z, 0, x, z, r); m.addColorStop(0, `rgba(255,255,255,${a})`); m.addColorStop(.35, `rgba(255,255,255,${a * .8})`); m.addColorStop(.6, `rgba(255,255,255,${a * .22})`); m.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = m; g.fillRect(x - r, z - r, r * 2, r * 2); for (const [u, w] of [[.9, .1], [1.35, .07], [1.9, .05]]) { g.strokeStyle = `rgba(255,255,255,${a * .5 / u})`; g.lineWidth = r * w; g.beginPath(); g.ellipse(x + FLOW[0] * r * .1 * u, z + FLOW[1] * r * .1 * u, r * u, r * u * .96, 0, 0, TAU); g.stroke(); } for (let i = 0; i < 46; i++) { const t = q() * TAU, d = r * (.4 + q() * .7), l = r * (.1 + q() * .4); g.strokeStyle = `rgba(255,255,255,${a * q() * .5})`; g.lineWidth = r * .03; g.beginPath(); g.moveTo(x + Math.cos(t) * d, z + Math.sin(t) * d); g.lineTo(x + Math.cos(t) * (d + l), z + Math.sin(t) * (d + l)); g.stroke(); } };
        const wake = (x, z, w, l, a, dir = FLOW) => { const s = [-dir[1], dir[0]]; for (const e of [-1, 1]) for (let i = 0; i < 26; i++) { const u = i / 26, m = w * .5 + u * l * .16; g.strokeStyle = `rgba(255,255,255,${a * (1 - u) * (.5 + q() * .5)})`; g.lineWidth = .7 + u * 1.4; g.beginPath(); g.moveTo(x + dir[0] * l * u + s[0] * m * e, z + dir[1] * l * u + s[1] * m * e); g.lineTo(x + dir[0] * l * (u + .05) + s[0] * (m + .8) * e, z + dir[1] * l * (u + .05) + s[1] * (m + .8) * e); g.stroke(); } for (let i = 0; i < 30; i++) { const u = q(); g.fillStyle = `rgba(255,255,255,${a * .4 * (1 - u)})`; g.beginPath(); g.ellipse(x + dir[0] * l * u * .8 + (q() - .5) * w, z + dir[1] * l * u * .8 + (q() - .5) * w, 1.6, .7, Math.atan2(dir[1], dir[0]), 0, TAU); g.fill(); } };
        for (const [x, z, r] of falls) ring(x, z, r, .95); for (const [x, z, r] of small) ring(x, z, r, .6 + q() * .3); for (const p of legs) { ring(p[0], p[1], p[2] * .8, .22); wake(p[0], p[1], p[2], 10 + p[2] * 3, .24); } for (const b of boats) wake(b.x, b.z, 2.4, 95, .9, [-Math.cos(b.ry), Math.sin(b.ry)]); });
      const oil = cv(n, n, g => { set(g); for (const [x, z, r] of slicks) for (let i = 0; i < 16; i++) { const u = i / 16, px = x + FLOW[0] * r * u * 3.4 + (q() - .5) * r * .8, pz = z + FLOW[1] * r * u * 3.4 + (q() - .5) * r * .8, m = r * (.35 + q() * .55) * (1 - u * .4), w = g.createRadialGradient(px, pz, 0, px, pz, m); w.addColorStop(0, 'rgba(255,255,255,.42)'); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; g.fillRect(px - m, pz - m, m * 2, m * 2); } });
      const c = cv(n, n, () => {}), g = c.getContext('2d'); { const read = o => o.getContext('2d').getImageData(0, 0, n, n).data, a = read(soft), b = read(foam), d = read(oil), im = g.createImageData(n, n); for (let i = 0; i < n * n * 4; i += 4) { im.data[i] = a[i]; im.data[i + 1] = b[i]; im.data[i + 2] = d[i]; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
      const t = tex(c, false); t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; S.own?.(t); const rings = Array.from({ length: 8 }, (_, i) => { const f = [...falls, ...small][i]; return new T.Vector4(...(f ? [f[0], f[1], f[2], 1] : [0, 0, 1, 0])); });
      hook(W.water.material, 'ts-river', sh => { sh.uniforms.tsR = { value: t }; sh.uniforms.tsC = { value: rings }; sh.uniforms.tsS = { value: sun };
        sh.fragmentShader = 'uniform sampler2D tsR; uniform vec4 tsC[8]; uniform vec3 tsS;\n' + HASH + sh.fragmentShader.replace('vec3 natUp =', `
        vec2 tsU = (natW.xz - vec2(${RC[0].toFixed(1)}, ${RC[1].toFixed(1)})) / ${RS.toFixed(1)} + .5; vec3 tsK = texture2D(tsR, tsU).rgb * step(abs(tsU.x - .5), .499) * step(abs(tsU.y - .5), .499);
        { vec2 fl = vec2(${FLOW}), sd = vec2(-fl.y, fl.x), p = vec2(dot(natQ, sd), dot(natQ, fl)); float far1 = 1. / (1. + natD * natD / 3.0e6);
          float run = tsN(vec2(p.x / 34. + tsN(p / 210.) * 3., p.y / 330.)) - .5, fine = tsN(vec2(p.x / 7., p.y / 60.)) - .5, deep = tsN(natQ / 170.) - .5;
          diffuseColor.rgb *= 1. + run * .62 + fine * .16 * far1 + deep * .4;
          // silt: brown and pale where the bank is near, drawn out by the current
          float bank = smoothstep(.12, .95, tsK.r * 1.15 + run * .3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .068, .042), bank * .62);
          natN *= 1. + run * .9; natN += (texture2D(normalMap, natQ / 27. + natT * vec2(.01, .02)).xy * 2. - 1.) * .55;
          for (int i = 0; i < 8; i++) { vec2 d = natQ - tsC[i].xy; float l = length(d), r = tsC[i].z; natN += d / max(l, .1) * sin(l * 9. / r - natT * 2.) * tsC[i].w * exp(-l / (r * 1.1)) * 1.1; }
          // foam breaks up into lace; oil lies dark and flat
          float lace = tsN(natQ * 1.7) * .5 + tsN(natQ * .55 + 9.) * .5, fo = smoothstep(.34, .8, tsK.g * 1.25 + (lace - .5) * .75 * step(.02, tsK.g)); fo = max(fo, smoothstep(.62, .8, tsK.r + (lace - .5) * .3) * smoothstep(1., .85, tsK.r) * .3);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .64, .6), fo * .9); roughnessFactor = mix(roughnessFactor, .85, fo); natN *= 1. - .8 * tsK.b; diffuseColor.rgb *= 1. - .82 * tsK.b; tsFoam = fo; }
        vec3 natUp =`).replace('varying vec3 natW;', 'varying vec3 natW; float tsFoam = 0.;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { // the sun on the ripples: points that come and go, close together under it and scattered to the sides
          vec3 vw = normalize(vViewPosition), sl = normalize((viewMatrix * vec4(tsS, 0.)).xyz), wv = normalize(cameraPosition - natW), h = normalize(normalize(tsS) + wv); float px = max(length(fwidth(natW.xz)), .05), s1 = max(.32, px * 1.1);
          vec2 id = floor(natW.xz / s1 + natT * .1); float r1 = tsH(id), r2 = tsH(id + 71.7); vec2 tilt = (vec2(r1, r2) - .5) * .5 + (normal.xy - natUp.xy) * .3; float aim = dot(normalize(vec3(tilt.x, 1., tilt.y)), h), sp = smoothstep(.993, 1., aim) * step(.3, tsH(id + 13.)) * smoothstep(.5, .1, length(fract(natW.xz / s1 + natT * .1) - .5));
          reflectedLight.directSpecular += directionalLights[0].color * sp * .06 * smoothstep(1.3, .25, px) * (1. - tsFoam); }
        #endif`).replace('* .94, natOn)', '* .94 * (1. - tsFoam * .8), natOn)'); });
    }
    return { city, ground, trees, traffic, marks, river: water, kind, FLOW };
  };
  Object.assign(K.dc.site, { hook, place, WORLD, HASH });
})();
