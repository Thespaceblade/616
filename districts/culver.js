// 616 | Culver University, which The Incredible Hulk (2008) filmed at the University of Toronto: King's College Circle and the Front Campus
// lawn with everything round them, from open data (data/culver, made by tools/culver). The place only: nothing of any event.
//   CULVER.site(S, o)     -> a kit: the ground (k.H), the roads and lawns (k.lawn, k.road), the buildings (k.B) and the batches
//                            o.eyes [[x, z], ...] where people will stand, for the detail; o.marks a field of core/impacts.js, dug into the lawn
//   CULVER.ground(k)      lawns, ring road with its kerbs, paths, car parks; fine enough near the marks to dig in
//   CULVER.halls(k)       University College, Knox College, Convocation Hall, Simcoe Hall, the Soldiers' Tower, Gerstein (culver-halls.js)
//   CULVER.others(k)      the campus round them, plainer          CULVER.city(k)    the towers behind
//   CULVER.plants(k, o)   trees where the map has them, hedges, shrubs along the walls, ivy, grass blades near the eyes, fallen leaves
//   CULVER.things(k)      lamps, benches, bins, cycle stands
//   CULVER.lane(pts, d)   a line that runs d metres beside another
// Metres, +x east, +z south, y = 0 the ground at the origin. Solids and skins come from the London set (districts/london.js), loaded first.
//
// Real: footprints, heights, roof shapes, streets, paths, lawns, trees, lamps, benches. The lawn and its ring road are as they were before
// 2019. Judged: the colours of the plainer buildings, the shrubs and ivy, the leaves on the grass.
window.CULVER = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, atan2, floor, ceil, round, sqrt } = Math;
  const { Solid, wind, area, inset } = LONDON, { pts, inside, near, lerp, clamp, small, skin, aged } = LONDON.parts, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const hash = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7 + 11.7) * 43758.5453; return s - floor(s); };
  let data = null; const load = () => data || (data = fetch(`data/culver/campus.json${window.V616 && V616.d ? '?v=' + V616.d : ''}`).then(r => { if (!r.ok) throw new Error('data/culver ' + r.status); return r.json(); }).catch(e => { data = null; throw e; }));
  const bounds = r => { const X = r.map(p => p[0]), Z = r.map(p => p[1]); return [min(...X), min(...Z), max(...X), max(...Z)]; };
  const lane = (P, d) => P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; });
  const even = (P, step) => { const out = []; let u = 0; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]); while (u <= L) { out.push([lerp(a[0], b[0], u / L), lerp(a[1], b[1], u / L)]); u += step; } u -= L; } out.push(P[P.length - 1]); return out; };

  // ---------------------------------------------------------------- the site
  const SOLIDS = ['rubble', 'trim', 'slate', 'copper', 'lead', 'glass', 'pane', 'wood', 'kerb', 'metal', 'brickish', 'concrete', 'stony', 'far', 'roof', 'plain'];
  async function site(S, o = {}) {
    const D = await load(), k = { S, D, o, eyes: o.eyes || [[0, 0]], marks: o.marks || null, R: K.rng(2008), sum: {} }, [a, b, c, d, e, f] = D.lie; for (const n of SOLIDS) k[n] = new Solid();
    k.H = (x, z) => { const X = x / 100, Z = z / 100; return a + b * X + c * Z + d * X * X + e * X * Z + f * Z * Z; }; k.top = (x, z) => k.H(x, z) + (k.marks ? k.marks.lift(x, z) : 0);
    k.at = (x, y, z, ry, fn) => { const was = SOLIDS.map(n => k[n].m), m = was[0].clone().multiply(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry || 0), V(1, 1, 1))); for (const n of SOLIDS) k[n].m = m; fn(); SOLIDS.forEach((n, i) => { k[n].m = was[i]; }); };
    k.park = pts(D.park); k.grass = D.grass.map(([r, ...h]) => ({ r: pts(r), holes: h.map(pts), b: bounds(pts(r)) })); k.road = D.road.map(([n, w, l]) => ({ n, w: w / 10, l: pts(l) })); k.path = D.path.map(([w, s, l]) => ({ w: w / 10, s, l: pts(l) }));
    k.lawn = (x, z) => inside(k.park, x, z) || k.grass.some(g => x > g.b[0] && x < g.b[2] && z > g.b[1] && z < g.b[3] && inside(g.r, x, z) && !g.holes.some(q => inside(q, x, z)));
    k.B = D.b.map(([h, name, r, ...hs], i) => { const R = wind(pts(r)), q = bounds(R); return { i, h: h / 10, name: name || '', ring: R, holes: hs.map(q => wind(pts(q), true)), b: q, c: [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2] }; });
    k.P = D.part.map(([m, y0, y1, shape, rh, dir, r], i) => { const R = wind(pts(r)); return { i, m, y0: y0 / 10, y1: y1 / 10, shape, rh: rh / 10, dir, ring: R, b: bounds(R) }; });
    const blocks = [...k.B.map(b => [...b.b, b.ring, b.holes, b.h]), ...k.P.map(p => [...p.b, p.ring, [], p.y1])]; k.house = (x, z, grow = 0) => blocks.some(q => x > q[0] - grow && x < q[2] + grow && z > q[1] - grow && z < q[3] + grow && (inside(q[4], x, z) || grow && near([...q[4], q[4][0]], x, z) < grow) && !q[5].some(h => inside(h, x, z)));
    k.solid = (x, z) => { let y = k.top(x, z) + .45; for (const q of blocks) if (x > q[0] && x < q[2] && z > q[1] && z < q[3] && inside(q[4], x, z) && !q[5].some(h => inside(h, x, z))) y = max(y, k.H(x, z) + q[6] + 1); return y; };
    k.away = (x, z) => min(...k.eyes.map(e => hypot(x - e[0], z - e[1]))); k.finish = () => finish(k); return k;
  }

  // ---------------------------------------------------------------- surfaces drawn here
  const drawn = {};
  // Rubble in rough courses, every stone its own grey and brown, with its relief: the walls of both colleges
  function rubble() {
    if (drawn.rubble) return drawn.rubble; const N = small() ? 512 : 1024, R = K.rng(1859), mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, c = mk(), c2 = mk(), g = c.getContext('2d'), h = c2.getContext('2d'); g.fillStyle = '#b3ab9b'; g.fillRect(0, 0, N, N); h.fillStyle = '#383838'; h.fillRect(0, 0, N, N);
    let y = 0; while (y < N) { let hh = N * (.034 + .034 * R()); if (N - y - hh < N * .03) hh = N - y; let x = -R() * N * .06; const x0 = x; while (x < N + x0) { let w = min(hh * (1 + 1.9 * R()), N * .16); if (N + x0 - x - w < N * .03) w = N + x0 - x; const split = R() < .24 && hh > N * .05, n = split ? 2 : 1; for (let i = 0; i < n; i++) { const yy = y + i * hh / n, q = hh / n, v = 118 + 100 * R(), t = R(), m = N / 512 * 1.5; for (const dx of [0, N]) { const pt = [[x + dx + m, yy + m + R() * m], [x + dx + w - m, yy + m + R() * m], [x + dx + w - m - R() * m, yy + q - m], [x + dx + m + R() * m, yy + q - m - R() * m]]; g.fillStyle = `rgb(${v + 10 * t | 0},${v - 1 | 0},${v - 14 * t - 4 | 0})`; h.fillStyle = `rgb(${150 + 90 * t | 0},${150 + 90 * t | 0},${150 + 90 * t | 0})`; for (const e of [g, h]) { e.beginPath(); pt.forEach((p, j) => e[j ? 'lineTo' : 'moveTo'](...p)); e.closePath(); e.fill(); } } } x += w; } y += hh; }
    for (let i = 0; i < 26000; i++) { const v = R() < .5 ? 0 : 255, x = R() * N, q = R() * N, s = 1 + R() * N / 300; g.fillStyle = `rgba(${v},${v},${v},${.12 * R()})`; g.fillRect(x, q, s, s); h.fillStyle = `rgba(${v},${v},${v},${.2 * R()})`; h.fillRect(x, q, s, s); }
    const t = K.shared(K.tex(c, true)), b = K.shared(K.tex(c2, false)); t.anisotropy = 8; for (const q of [t, b]) q.repeat.set(1 / 3.4, 1 / 3.4); return drawn.rubble = { map: t, bump: b };
  }
  // One bay by one storey of a plain building, four by four to a tile: brick with sash windows, precast concrete with bands, cut stone
  function facade(kind) {
    if (drawn[kind]) return drawn[kind]; const N = small() ? 512 : 1024, q = N / 4, R = K.rng(kind.length * 77 + 5), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#ececec'; g.fillRect(0, 0, N, N);
    const rect = (x, y, w, h, s) => { g.fillStyle = s; g.fillRect(x, y, w, h); }, pane = (x, y, w, h) => { const d = .7 + .6 * R(), G = g.createLinearGradient(x, y, x + w * .4, y + h); G.addColorStop(0, `rgb(${64 * d | 0},${76 * d | 0},${84 * d | 0})`); G.addColorStop(1, `rgb(${20 * d | 0},${24 * d | 0},${28 * d | 0})`); rect(x, y, w, h, G); if (R() < .4) rect(x, y, w, h * (.15 + .4 * R()), 'rgba(214,208,190,.62)'); };
    if (kind === 'brickish') { const h = N / 76, w = N / 24; for (let j = 0; j < 76; j++) for (let i = -1; i < 24; i++) { const v = R() < .5 ? 0 : 255; rect((i + j % 2 / 2) * w, j * h, w, h, `rgba(${v},${v},${v},${.15 * R()})`); rect((i + j % 2 / 2) * w, j * h, w, 1, 'rgba(255,250,235,.28)'); } }
    if (kind === 'stony') { const h = N / 32; for (let j = 0; j < 32; j++) for (let i = -1; i < 12; i++) { const v = R() < .5 ? 0 : 255, w = N / 12; rect((i + j % 2 / 2) * w, j * h, w, h, `rgba(${v},${v},${v},${.13 * R()})`); rect((i + j % 2 / 2) * w, j * h, w, 1.5, 'rgba(0,0,0,.2)'); rect((i + j % 2 / 2) * w, j * h, 1.5, h, 'rgba(0,0,0,.2)'); } }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * q, y = j * q;
      if (kind === 'concrete') { rect(x, y, q, q, i % 2 ? '#e2e0da' : '#dbd8d1'); pane(x + q * .16, y + q * .2, q * .68, q * .52); rect(x + q * .49, y + q * .2, q * .025, q * .52, '#50565a'); rect(x + q * .16, y + q * .72, q * .68, q * .035, '#f6f4ee'); rect(x, y, q * .05, q, 'rgba(0,0,0,.26)'); rect(x + q * .05, y, q * .035, q, '#fbf9f3'); rect(x, y + q * .955, q, q * .03, 'rgba(0,0,0,.2)'); rect(x + q * .16, y + q * .2, q * .68, q * .05, 'rgba(0,0,0,.45)'); }
      else { const w = kind === 'stony' ? .46 : .36, x0 = x + q * (.5 - w / 2), h = q * .58, y0 = y + q * .2; rect(x0 - q * .04, y0 - q * .09, q * (w + .08), h + q * .16, kind === 'stony' ? '#ffffff' : '#e9e2d2'); pane(x0, y0, q * w, h); for (const t of kind === 'stony' ? [1 / 3, 2 / 3] : [.5]) rect(x0 + q * w * t - 2, y0, 4, h, '#e8e4d8'); rect(x0, y0 + h * .48, q * w, 4, '#e8e4d8'); rect(x0, y0, q * w, q * .035, 'rgba(0,0,0,.5)'); } }
    const t = K.shared(K.tex(c, true)); t.anisotropy = 8; return drawn[kind] = t;
  }

  function finish(k) {
    const S = k.S, lo = small(), rep = (t, u, v = u) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(1 / u, 1 / v); return c; }, std = o => new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, ...o }), put = (s, m, name, o) => { const q = s.mesh(m, { name, ...o }); if (q) { q.userData.keep = true; S.add(q); } return q; }, r = rubble();
    put(k.rubble, aged(std({ map: r.map, ...(lo ? {} : { bumpMap: r.bump, bumpScale: .035 }) }), .4), 'Rubble stone'); put(k.trim, aged(std({ roughness: .86 }), .42), 'Dressed stone'); put(k.plain, std({ roughness: .8 }), 'Plain');
    put(k.slate, aged(std({ map: rep(skin('slate'), 3.6, 3.2), roughness: .78 }), .4), 'Slates'); put(k.copper, aged(std({ roughness: .7, metalness: .05 }), .55), 'Copper roofs'); put(k.lead, std({ roughness: .5, metalness: .4 }), 'Ironwork'); put(k.roof, aged(std({ roughness: .95 }), .5), 'Flat roofs');
    put(k.glass, new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .5, envMapIntensity: 1.1 }), 'Windows', { cast: false }); put(k.pane, new T.MeshStandardMaterial({ vertexColors: true, roughness: .05, metalness: .3, transparent: true, opacity: .26, depthWrite: false, side: T.DoubleSide }), 'Clear glass', { cast: false });
    put(k.wood, std({ map: rep(skin('wood'), 1.2), roughness: .7 }), 'Timber'); put(k.kerb, aged(std({ roughness: .95 }), .3), 'Kerbs and steps'); put(k.metal, std({ roughness: .45, metalness: .6 }), 'Metal');
    for (const n of ['brickish', 'concrete', 'stony']) put(k[n], std({ map: facade(n), roughness: .85 }), 'Campus ' + n); put(k.far, std({ map: facade('concrete'), roughness: .9 }), 'City behind', { cast: false });
  }

  // ---------------------------------------------------------------- the ground
  const TARMAC = '#4b4c4f', WALK = '#8a8479', GREEN = '#46552a';
  function paint(k, g, m) {                            // on a canvas in metres: colour, and what it is (blue hard ground, red bare earth, green soot)
    const D = k.D, line = (c, P, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); P.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](x, z)); c.stroke(); }, fill = (c, rs, col) => { c.fillStyle = col; c.beginPath(); for (const r of rs) { r.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](x, z)); c.closePath(); } c.fill('evenodd'); }, both = (f, col, mk) => { f(g, col); f(m, mk); }, HARD = '#0000ff', NONE = '#000000';
    for (const c of [g, m]) { c.lineCap = 'butt'; c.lineJoin = 'round'; } const [x0, z0, x1, z1] = D.win; both((c, q) => { c.fillStyle = q; c.fillRect(x0 - 2, z0 - 2, x1 - x0 + 4, z1 - z0 + 4); }, '#7f796e', HARD);
    for (const l of D.lot) both((c, q) => fill(c, [pts(l)], q), '#55565a', HARD);
    for (const q of k.grass) both((c, w) => fill(c, [q.r, ...q.holes], w), GREEN, NONE);
    for (const r of k.road) { const w = /parking|service|alley/.test(r.n) ? 0 : 5.2; if (w) both((c, q) => line(c, r.l, r.w + w, q), '#827c71', HARD); } for (const r of k.road) both((c, q) => { c.lineCap = 'round'; line(c, r.l, r.w, q); c.lineCap = 'butt'; }, r.n === "King's College Road" ? '#6e675e' : TARMAC, HARD);
    for (const p of k.path) both((c, q) => { c.lineCap = 'round'; line(c, p.l, p.w, q); c.lineCap = 'butt'; }, { stone: '#8c8272', earth: '#8a7857', paved: WALK }[p.s], HARD); for (const [w, , l] of D.step) both((c, q) => line(c, pts(l), w / 10, q), '#958e80', HARD);
    both((c, q) => fill(c, [k.park], q), GREEN, NONE); line(g, [...k.park, k.park[0]], .5, '#6f6a4e');      // the worn edge of the lawn
    for (const [r] of [...k.B.map(b => [b.ring]), ...k.P.map(p => [p.ring])]) { g.globalAlpha = .25; line(g, [...r, r[0]], 1.4, '#2b2820'); g.globalAlpha = 1; }
  }
  function sheet(k, X, Z, y, hole, maps, name) {
    const P = [], U = [], I = [], [x0, z0, x1, z1] = maps.box, nx = X.length; for (const z of Z) for (const x of X) { P.push(x, y(x, z), z); U.push((x - x0) / (x1 - x0), 1 - (z - z0) / (z1 - z0)); }
    for (let j = 1; j < Z.length; j++) for (let i = 1; i < nx; i++) { if (hole && X[i - 1] >= hole[0] - .01 && X[i] <= hole[2] + .01 && Z[j - 1] >= hole[1] - .01 && Z[j] <= hole[3] + .01) continue; const a = j * nx + i; I.push(a - nx - 1, a - 1, a - nx, a - nx, a - 1, a); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, soil(k, maps)); m.receiveShadow = true; m.name = name; m.userData.keep = true; k.S.add(m); return m;
  }
  function soil(k, { map, mask }) {
    const m = new T.MeshStandardMaterial({ map, roughness: 1 }), turf = LONDON.turf(); k.S.own(mask); k.S.own(map);
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { uN: { value: skin('noise') }, uM: { value: mask }, uTf: { value: turf.t } }); s.vertexShader = 'varying vec3 vGW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = 'varying vec3 vGW; uniform sampler2D uN, uM, uTf;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 p = vGW.xz, q = vec2(p.x * .82 - p.y * .57, p.x * .57 + p.y * .82); vec3 mk = texture2D(uM, vUv).rgb; mk.b = smoothstep(.34, .66, mk.b + (texture2D(uN, p * 1.3).r - .5) * .3 * step(.02, mk.b)); float grass = clamp(1. - mk.r * 1.2 - mk.b - mk.g * .7, 0., 1.);
        float a = texture2D(uN, p * .31).r, b = texture2D(uN, p * .023).r, c = texture2D(uN, q * .11).r, e = texture2D(uN, p * 1.9).r / .64, h = texture2D(uN, p.yx * vec2(4.3, 3.1)).r / .64;
        // the lawn: drawn blades laid twice at odds, broad patches of paler and drier grass, the mower's stripes along the ring road's axis
        vec3 t = mix(texture2D(uTf, p / 1.7).rgb, texture2D(uTf, q / 2.3).rgb, smoothstep(.5, .74, texture2D(uN, p * .13).r)) / vec3(${turf.mean.map(v => v.toFixed(4)).join()}); float far = smoothstep(18., 90., length(vViewPosition));
        vec3 g = diffuseColor.rgb * mix(t, vec3(1.), far * .5) * (.5 + .55 * a) * (.62 + .62 * b); g = mix(g, g * vec3(1.42, 1.2, .82), smoothstep(.58, .82, c * .6 + b * .5) * .75); g *= 1. + .07 * smoothstep(-.3, .3, sin(dot(p, vec2(.96, .28)) * 1.75)) - .035;
        vec3 hard = diffuseColor.rgb * (.45 + .5 * a + .35 * b) * mix(1., e * .6 + h * .4, .55), dirt = diffuseColor.rgb * (.45 + .55 * a) * mix(1., e * h, .75) * 1.5;
        diffuseColor.rgb = g * grass + hard * mk.b + dirt * (1. - grass - mk.b) * step(0., 1. - grass - mk.b); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(1., .9, texture2D(uM, vUv).b);'); };
    m.customProgramCacheKey = () => 'culver-ground'; return m;
  }
  function maps(k, box, px, marks) {
    const w = box[2] - box[0], h = box[3] - box[1], s = px / max(w, h), mk = (q, f) => { const c = document.createElement('canvas'); c.width = round(w * q); c.height = round(h * q); const g = c.getContext('2d'); g.scale(q, q); g.translate(-box[0], -box[1]); return [c, g]; }, [c, g] = mk(s), [c2, m] = mk(s / 2); paint(k, g, m); if (marks) marks.paint(g, m);
    const t = K.tex(c, true), t2 = K.tex(c2, false); for (const q of [t, t2]) { q.wrapS = q.wrapT = T.ClampToEdgeWrapping; q.anisotropy = 16; } return { map: t, mask: t2, box };
  }
  // even steps, and closer ones wherever something small has been dug
  function lines(a, b, step, fine) { const out = [a]; let x = a; while (x < b - .001) { let s = step; for (const [u, v, q] of fine) { if (x >= u - .001 && x < v) s = min(s, q); else if (x < u && x + s > u) s = min(s, max(.05, u - x)); } x = min(b, x + s); if (b - x < s * .3) x = b; out.push(x); } return out; }
  function ground(k) {
    const [x0, z0, x1, z1] = k.D.win, lo = small(), M = k.marks, N = k.o.near || [-30, -60, 80, 50], fine = M ? M.marks.filter(m => m.kind !== 'scorch' && m.kind !== 'tear') : [], q = m => m.tread ? .42 : lo ? .26 : .15, fx = fine.map(m => [m.b[0], m.b[2], q(m)]), fz = fine.map(m => [m.b[1], m.b[3], q(m)]);
    const big = maps(k, [x0, z0, x1, z1], lo ? 2048 : 4096), nigh = maps(k, N, lo ? 2048 : 4096, M);
    const L = (a, b, u, v) => [...lines(a, u, 16, []), ...lines(u, v, 16, []).slice(1), ...lines(v, b, 16, []).slice(1)]; sheet(k, L(x0, x1, N[0], N[2]), L(z0, z1, N[1], N[3]), k.H, N, big, 'Campus ground'); sheet(k, lines(N[0], N[2], 2.4, fx), lines(N[1], N[3], 2.4, fz), k.top, null, nigh, 'Front Campus lawn');
    // the country beyond, only to stand the city on
    const F = 4200, c = [...lines(-F, x0, 900, []), ...lines(x0, x1, 200, []).slice(1), ...lines(x1, F, 900, []).slice(1)], d = [...lines(-F, z0, 900, []), ...lines(z0, z1, 200, []).slice(1), ...lines(z1, F, 900, []).slice(1)], y = (x, z) => k.H(clamp(x, x0, x1), clamp(z, z0, z1)), g = new T.BufferGeometry(), P = [], I = []; for (const z of d) for (const x of c) P.push(x, y(x, z) - .02, z); for (let j = 1; j < d.length; j++) for (let i = 1; i < c.length; i++) { if (c[i - 1] >= x0 - .1 && c[i] <= x1 + .1 && d[j - 1] >= z0 - .1 && d[j] <= z1 + .1) continue; const a = j * c.length + i; I.push(a - c.length - 1, a - 1, a - c.length, a - c.length, a - 1, a); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const far = new T.Mesh(g, new T.MeshStandardMaterial({ color: '#777468', roughness: 1 })); far.name = 'City ground'; far.userData.keep = true; k.S.add(far); kerbs(k);
    // steps where the map has them: a flight across the line, up to whatever it leads to
    for (const [w, , l] of k.D.step) { const P = pts(l), a = P[0], b = P[P.length - 1], L = hypot(b[0] - a[0], b[1] - a[1]); if (L < .5 || k.away(a[0], a[1]) > 170) continue; const up = k.house(b[0], b[1], 3) ? 1 : k.house(a[0], a[1], 3) ? -1 : 0; if (!up) continue; const [p, q] = up > 0 ? [a, b] : [b, a], n = clamp(round(L / .36), 2, 8); k.kerb.tint('#aaa394'); k.at(p[0], k.H(p[0], p[1]), p[1], atan2(q[0] - p[0], q[1] - p[1]), () => { for (let i = 0; i < n; i++) k.kerb.box(-w / 20, -.1, i * L / n, w / 20, (i + 1) * .15, L); }); }
  }
  // Kerbs on both sides of the streets near the lawn, broken where another street or path crosses.
  function kerbs(k) {
    const cross = (x, z, own) => k.road.some(r => r !== own && near(r.l, x, z) < r.w / 2 + .1) || k.path.some(p => near(p.l, x, z) < p.w / 2 + .5); k.kerb.tint('#b3ad9f');
    for (const r of k.road) if (!/parking|service|alley/.test(r.n)) for (const s of [-1, 1]) { const P = even(lane(even(r.l, 2), s * (r.w / 2 + .08)), 1.6); for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, d = k.away(x, z); if (d > 150 || cross(x, z, r)) continue; const L = hypot(b[0] - a[0], b[1] - a[1]); k.at(x, k.H(x, z), z, -atan2(b[1] - a[1], b[0] - a[0]), () => { k.kerb.tint('#b3ad9f', .92 + .14 * hash(i, r.w)); k.kerb.box(-L / 2 + .008, -.1, -.08, L / 2 - .008, .11, .08); }); } }
  }

  // ---------------------------------------------------------------- the plainer buildings
  const LOOKS = [[/Sir Daniel|Whitney|Howard Ferguson|Morrison|University College Union/, 'stony', '#a69d8b', '#5b5d5f', 'hip'], [/Macdonald|Graduate Studies|Alumni House|Cody|Cumberland|Physical Geography|Transitional|Borden|Engineering Annex/, 'brickish', '#9b6a50', '#54504b', 'hip'], [/Observatory/, 'stony', '#958c7c', '#54504b', 'flat'], [/Hart House|Wycliffe/, 'stony', '#8f897c', '#5f625e', 'hip'], [/Medical|Sidney|McLennan|Lash|Robarts|Ramsay|Bahen|Galbraith|Physic/, 'concrete', '#b9b1a1', '#77736a', 'flat'], [/Sanford|Rosebrugh|Haultain|Wallberg|Mining|Power|McMurrich|Fitzgerald|Tanz|Botany/, 'brickish', '#b08c62', '#6b665d', 'flat'], [/Legislative/, 'stony', '#a7755e', '#6c6a62', 'flat']];
  function walls(k, s, r, y0, y1, BW, FH) { r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) return; const u = L < 2 ? 0 : max(1, round(L / BW)) / 4, v = max(1, round((y1 - y0) / FH)) / 4, w = u ? 0 : .02; s.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], [[0, 0], [u || w, 0], [u || w, u ? v : .02], [0, u ? v : .02]]); }); }
  function others(k) {
    for (const b of k.B) { const d = max(0, k.away(b.c[0], b.c[1]) - 40), look = LOOKS.find(l => l[0].test(b.name)) || (b.h > 24 ? [0, 'concrete', '#b4afa5', '#77736a', 'flat'] : [0, hash(b.i) < .6 ? 'brickish' : 'stony', ['#94644c', '#a5805d', '#a39a88', '#7f5a48'][b.i % 4], '#66625b', b.h < 13 && abs(area(b.ring)) < 900 ? 'hip' : 'flat']), [, kind, col, rc, roof] = look, s = k[kind], g = k.H(b.c[0], b.c[1]), FH = kind === 'concrete' ? 4 : 3.7, BW = kind === 'concrete' ? 3.6 : 3.2;
      const rise = roof === 'hip' ? min(5, b.h * .32) : 0, eave = g + b.h - rise; s.tint(col, .94 + .12 * hash(b.i, 3)); for (const r of [b.ring, ...b.holes]) walls(k, s, r, g - 1.6, eave, BW, FH); const up = rise && !b.holes.length && [4.2, 3, 2, 1.2].map(d => inset(b.ring, d)).find(r => r && r.every((p, i) => { const q = r[(i + 1) % r.length]; return hypot(q[0] - p[0], q[1] - p[1]) > .2; }) && abs(area(r)) < abs(area(b.ring)) && r.every(p => inside(b.ring, p[0], p[1])));
      if (up) { k.slate.tint(rc); b.ring.forEach((a, i) => { const j = (i + 1) % b.ring.length, c = b.ring[j]; k.slate.quad([c[0], eave, c[1]], [a[0], eave, a[1]], [up[i][0], eave + rise, up[i][1]], [up[j][0], eave + rise, up[j][1]]); }); k.slate.flat(up, eave + rise); }
      else { k.roof.tint(rc); k.roof.flat(b.ring, eave + rise, b.holes); if (rise) for (const r of [b.ring, ...b.holes]) walls(k, s, r, eave, eave + rise, BW, FH); if (d < 260) { k.plain.tint(col, 1.06); for (const r of [b.ring, ...b.holes]) r.forEach((a, i) => { const c = r[(i + 1) % r.length], L = hypot(c[0] - a[0], c[1] - a[1]); if (L < .6) return; k.at((a[0] + c[0]) / 2, eave + rise, (a[1] + c[1]) / 2, -atan2(c[1] - a[1], c[0] - a[0]), () => k.plain.box(-L / 2, -.35, -.16, L / 2, .75, .16)); });
        const A = abs(area(b.ring)); if (A > 500) { const n = min(4, 1 + floor(A / 1600)); k.plain.tint('#8f8c84'); for (let i = 0; i < n; i++) { const x = lerp(b.b[0], b.b[2], .25 + .5 * hash(b.i, i)), z = lerp(b.b[1], b.b[3], .25 + .5 * hash(b.i, i + 9)); if (inside(inset(b.ring, 3) || [], x, z)) k.at(x, eave + rise, z, .27, () => k.plain.box(-2.5 - 3 * hash(i, b.i), 0, -2, 2.5 + 2 * hash(i), 2 + 1.6 * hash(i, 5), 2)); } } } }
      if (d < 170) { k.plain.tint('#b7ae9c'); b.ring.forEach((a, i) => { const c = b.ring[(i + 1) % b.ring.length], L = hypot(c[0] - a[0], c[1] - a[1]); if (L < 1) return; k.at((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2, -atan2(c[1] - a[1], c[0] - a[0]), () => { k.plain.box(-L / 2 - .1, g - 1.6, -.12, L / 2 + .1, g + .55, .12); if (rise && up) k.plain.box(-L / 2 - .25, eave - .32, -.3, L / 2 + .25, eave + .04, .3); }); }); }
      if (/Observatory/.test(b.name)) { k.copper.tint('#7fa08c'); const x = b.c[0] - 3, z = b.c[1] - 2; k.stony.tint('#958c7c'); k.stony.turn(x, z, [[3.6, g], [3.6, g + 9.4]], 20); k.copper.turn(x, z, [[3.8, g + 9.4], [3.7, g + 10.4], [3.1, g + 11.9], [1.9, g + 13], [.001, g + 13.5]], 20); } }
  }
  function city(k) { const TONE = ['#a9a69e', '#8f979c', '#b7aa98', '#9c8f80', '#7f8b94', '#c0bbb0']; k.D.B.forEach(([h, y, r], i) => { const R = wind(pts(r)); k.far.tint(TONE[i % 6], .9 + .2 * hash(i)); walls(k, k.far, R, y / 10 - 4, y / 10 + h / 10, 4, 3.8); k.roof.tint('#7d7a72'); k.roof.flat(R, y / 10 + h / 10); }); }

  // ---------------------------------------------------------------- what grows
  function many(S, geo, mat, list, name, o = {}) { if (!list.length) return null; const im = new T.InstancedMesh(geo, mat, list.length), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), c = new T.Color(); list.forEach(([x, y, z, sx, sy, sz, ry, col, rx = 0, rz = 0], i) => { im.setMatrixAt(i, M.compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), V(sx, sy, sz))); if (col) im.setColorAt(i, c.set(col)); }); im.castShadow = o.cast !== false; im.receiveShadow = true; im.frustumCulled = false; im.name = name; im.userData.keep = true; S.add(im); return im; }
  const SUMMER = ['#4d6330', '#58703a', '#46592c', '#63773f', '#4a5f33'], TURN = ['#7f8038', '#92853a', '#8a6a34', '#8f5432', '#757a36'];
  function plants(k, o = {}) {
    const { S, D } = k, t = D.tree, list = [], skip = o.clear || []; for (let i = 0; i < t.length; i += 5) { const x = t[i] / 10, z = t[i + 1] / 10; if (skip.some(q => hypot(x - q[0], z - q[1]) < q[2])) continue; const h = t[i + 2] / 10, u = hash(x, z), con = t[i + 4]; list.push({ x, z, y: k.H(x, z), h, r: t[i + 3] / 20, kind: con ? 'holly' : h < 7 ? 'cherry' : u < .55 ? 'oak' : 'elm', col: con ? '#39492f' : u > .9 ? TURN[floor(u * 97) % 5] : SUMMER[floor(u * 97) % 5] }); }
    k.trees = list; K.nature.plant(S, list, { eye: o.eye || k.eyes[0], name: 'Trees', many: true });
    // hedges on their lines, and shrubs along the foot of the college walls, in the bed between wall and lawn
    const C = K.leaves, near1 = [], far1 = [], put = (x, z, w, h, col, y = 0) => { const d = k.away(x, z), l = [x, k.H(x, z) + y + h * .42, z, w, h * .62, w, hash(x, z) * 6.28, col]; (d < 34 ? near1 : far1).push(l); };
    for (const h of D.hedge) for (const [x, z] of even(pts(h), .55)) put(x, z, .55, 1.15, SUMMER[floor(hash(x, z) * 5)]);
    for (const e of k.edges || []) { if (e.y > .5 || e.L < 2.5 || k.away(e.x, e.z) > 130) continue; for (let u = -e.L / 2 + .8; u < e.L / 2 - .6; u += 1.15) { const x = e.x + e.ux * u + e.nx * 1.15, z = e.z + e.uz * u + e.nz * 1.15, q = hash(x * 3, z), on = k.lawn(x + e.nx * .8, z + e.nz * .8); if (!on || q < .34 || (e.doors || []).some(d => abs(d - u) < 2.6)) continue; put(x + (q - .5) * .5, z, .55 + .5 * hash(z, x), .6 + 1.1 * q * q, q > .93 ? '#8b5a32' : SUMMER[floor(q * 71) % 5]); } }
    many(S, C.clump(true), C.mat, near1, 'Shrubs'); many(S, C.clump(false), C.mat, far1, 'Shrubs');
    // ivy: flat mats of leaves that climb the stone, reddening at the top as it does in September
    const ivy = []; for (const e of k.edges || []) { if (e.y > .5 || e.top < 7 || e.L < 4 || e.doors) continue; const d = k.away(e.x, e.z); if (d > 120) continue; for (let i = 0; i < e.L / 7; i++) { const s = hash(e.x + i, e.z); if (s < .52) continue; const u0 = (hash(e.z, i) - .5) * (e.L - 2), hi = min(e.top - 1.5, 3 + 7 * hash(i, e.x)); for (let y = .3; y < hi; y += .62) { const w = 1.9 * (1 - .75 * y / hi) + .35; for (let v = -w; v <= w; v += .62) { const q = hash(v * 9 + e.x, y * 7 + e.z); if (q < .2) continue; const u = u0 + v + (q - .5) * .4 + sin(y * .9 + i) * .4; if (abs(u) > e.L / 2 - .2) continue; ivy.push([e.x + e.ux * u + e.nx * .07, e.g + y, e.z + e.uz * u + e.nz * .07, .52, .5, .15, atan2(e.nx, e.nz), q > .72 - .3 * y / hi ? TURN[floor(q * 53) % 5] : SUMMER[floor(q * 53) % 5]]); } } } }
    many(S, C.clump(false), C.mat, ivy.slice(0, small() ? 400 : 1500), 'Ivy', { cast: false }); blades(k, o); leaves(k, o);
  }
  // Mown grass standing up out of the drawn lawn, thickest by the people's feet
  function blades(k, o) {
    const n = (o.blades ?? 26000) / (small() ? 4 : 1), G = new T.BufferGeometry(), P = [], N = [], C = []; for (let i = 0; i < 6; i++) { const a = i * 2.4, r = .035 * sqrt(hash(i)), x = cos(a) * r, z = sin(a) * r, t = hash(i, 4) * 6.28, l = .012 + .02 * hash(i, 7), h = .7 + .5 * hash(i, 9), w = .0042; P.push(x - cos(t) * w, 0, z - sin(t) * w, x + cos(t) * w, 0, z + sin(t) * w, x + sin(a) * l, h, z + cos(a) * l); for (let j = 0; j < 3; j++) N.push(0, 1, 0); C.push(.5, .5, .5, .5, .5, .5, 1.1, 1.1, 1.05); }
    G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; m.customProgramCacheKey = () => 'culver-blades';
    const list = [], R = K.rng(77), E = o.feet || k.eyes, COL = ['#4f6230', '#5a6d35', '#46582a', '#666f3a', '#747245']; for (let i = 0; i < n * 2 && list.length < n; i++) { const e = E[i % E.length], a = R() * 2 * PI, d = .5 + (e[2] || 16) * R(), x = e[0] + cos(a) * d, z = e[1] + sin(a) * d; if (!k.lawn(x, z) || k.marks && k.marks.bare(x, z) > .3) continue; const h = (.03 + .035 * R()) * (1.15 - .5 * d / (e[2] || 16)), w = 1.1 + 1.3 * R(); list.push([x, k.top(x, z) - .004, z, w, h, w, R() * 6.28, COL[floor(R() * 5)]]); }
    const q = many(k.S, G, m, list, 'Grass', { cast: false }); if (q) q.userData.dry = true;
  }
  function leaves(k, o) {
    const n = small() ? 700 : 2600, R = K.rng(99), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, 0, .12, -.32, .5, .02, 0, -.5, 0, 0, .5, .02, 0, 0, .1, .32], 3)); g.computeVertexNormals(); const list = [], T0 = k.trees.filter(t => k.away(t.x, t.z) < 48), all = [...T0.map(t => [t.x, t.z, t.r * 1.5]), ...k.eyes.map(e => [e[0], e[1], 14])]; if (!all.length) return;
    for (let i = 0; i < n; i++) { const [cx, cz, r] = all[i % all.length], a = R() * 2 * PI, d = r * sqrt(R()), x = cx + cos(a) * d, z = cz + sin(a) * d; if (k.house(x, z)) continue; const s = .05 + .06 * R(); list.push([x, k.top(x, z) + .035, z, s, s, s, R() * 6.28, TURN[floor(R() * 5)], (R() - .5) * .8, (R() - .5) * .8]); }
    many(k.S, g, new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide }), list, 'Fallen leaves', { cast: false });
  }

  // ---------------------------------------------------------------- lamps, benches, stands
  function things(k, o = {}) {
    const { S, D } = k, L = [], B = [], skip = o.clear || [], free = (x, z) => !skip.some(q => hypot(x - q[0], z - q[1]) < q[2]); for (let i = 0; i < D.lamp.length; i += 2) { const x = D.lamp[i] / 10, z = D.lamp[i + 1] / 10; if (free(x, z)) L.push([x, k.H(x, z), z, 1, 1, 1, .3]); }
    // the campus's black iron lamp: a fluted post with an eight-sided lantern under a small crown
    const p = new Solid(), g = new Solid(); p.tint('#17191a'); p.turn(0, 0, [[.17, 0], [.17, .1], [.12, .16], [.12, .5], [.075, .62], [.055, 1], [.045, 2.7], [.085, 2.74], [.085, 2.8], [.05, 2.84], [.05, 2.92], [.13, 2.99], [.14, 3.02]], 10); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; p.bar([cos(a) * .135, 3.02, sin(a) * .135], [cos(a) * .2, 3.5, sin(a) * .2], .016); } p.turn(0, 0, [[.225, 3.5], [.235, 3.53], [.15, 3.66], [.07, 3.72], [.075, 3.78], [.03, 3.82], [.035, 3.9], [.001, 3.99]], 8, { smooth: false }); g.tint('#e9e6da'); g.turn(0, 0, [[.128, 3.02], [.19, 3.5]], 8, { smooth: false });
    const geo = s => s.mesh(new T.MeshBasicMaterial()).geometry; many(S, geo(p), new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .5 }), L, 'Lamp posts'); many(S, geo(g), new T.MeshStandardMaterial({ vertexColors: true, roughness: .25, transparent: true, opacity: .72 }), L, 'Lanterns', { cast: false });
    const b = new Solid(); for (let i = 0; i < 4; i++) { b.tint('#7a5a3c', .9 + .05 * i); b.box(-.9, .42, -.2 + i * .115, .9, .455, -.11 + i * .115, ''); } for (let i = 0; i < 3; i++) b.at(0, .56 + i * .13, -.25 - i * .035, 0, s => s.box(-.9, 0, -.014, .9, .1, .014, '')); b.tint('#1d1f20'); for (const x of [-.78, .78]) { b.bar([x, 0, .2], [x, .44, .18], .05); b.bar([x, 0, -.3], [x, .95, -.36], .05); b.bar([x, .43, .24], [x, .43, -.28], .05, .04); b.bar([x, .64, .2], [x, .64, -.3], .05, .03); b.bar([x, .44, .2], [x, .64, .2], .04); }
    for (let i = 0; i < D.bench.length; i += 3) { const x = D.bench[i] / 10, z = D.bench[i + 1] / 10; if (!free(x, z) || k.house(x, z)) continue; let a = D.bench[i + 2]; if (a < 0) { let q = null, best = 9; for (const w of k.path) for (let j = 0; j + 1 < w.l.length; j++) { const d = near([w.l[j], w.l[j + 1]], x, z); if (d < best) { best = d; q = [w.l[j], w.l[j + 1]]; } } a = 90; if (q) { const u = atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]), s = (q[1][0] - q[0][0]) * (z - q[0][1]) - (q[1][1] - q[0][1]) * (x - q[0][0]) > 0 ? 1 : -1; B.push([x, k.H(x, z), z, 1, 1, 1, s > 0 ? PI - u : -u]); continue; } } B.push([x, k.H(x, z), z, 1, 1, 1, PI - a * PI / 180]); }
    many(S, geo(b), new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), B, 'Benches'); k.lamps = L; k.benches = B;
  }
  return { site, ground, others, city, plants, things, many, lane, even, hash, bounds, rubble };
})();
