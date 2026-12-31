#!/usr/bin/env node
// Travels between the scales on the test bench (dev/scale.html) in small steps, there and back, and looks for what must not happen:
// something cut by the near plane, a jump between two steps, a shadow away from the feet or acne on the bench, a WebGL error, a view
// or memory that does not come back after another scene. Writes a strip of pictures.    Exit code 1 when something is wrong.
//   node tools/scale/walk.mjs [--out <folder>] [--steps 80] [--phone]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { serve, browser, root } from './browser.mjs';
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; }, phone = args.includes('--phone');
const out = resolve(opt('--out', join(root, '.cache/walk'))), N = +opt('--steps', 80); mkdirSync(out, { recursive: true });
const site = await serve(), b = await browser(phone ? { W: 390, H: 844, phone } : {}), bad = [], say = {}, wrong = t => { bad.push(t); console.log('WRONG ' + t); };

// In the page. seen: 160 x 100 brightness values of the picture now; cut: the nearest thing before the eye against the near plane.
const TOOLS = `(() => {
  const small = document.createElement('canvas'); small.width = 160; small.height = 100; const g = small.getContext('2d', { willReadFrequently: true }), gl = document.getElementById('gl'), ray = new THREE.Raycaster();
  const frames = n => new Promise(r => { NYC.redraw(n + 1); (function f() { n-- > 0 ? requestAnimationFrame(f) : r(); })(); });
  const read = (w = 160, h = 100) => new Promise(ok => { NYC.redraw(2); requestAnimationFrame(() => requestAnimationFrame(async () => { const i = await createImageBitmap(gl).catch(() => null); ok(i); })); });
  window.WALK = {
    frames, was: null,
    async step(x) {
      window.travel(x); await frames(3); const v = VIEW, S = v.S, cam = v.cam; let least = 1e9, what = '';
      const meshes = []; S.scene.traverseVisible(o => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.sky && o !== S.skyMesh && o.material?.depthWrite !== false) meshes.push(o); });
      for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { ray.setFromCamera({ x: i / 4 - 1, y: j / 3 - 1 }, cam); ray.near = 0; ray.far = cam.near * 40; const h = ray.intersectObjects(meshes, false)[0]; if (h) { const z = h.point.clone().applyMatrix4(cam.matrixWorldInverse).z * -1; if (z < least) { least = z; what = h.object.name || h.object.geometry.type; } } }
      const f = S._fit; return { x, eye: S.unit * SCALE.MAN, near: cam.near, least: least < 1e8 ? least : null, what, fov: cam.fov, d: cam.position.distanceTo(v.controls.target), r: f && f.r, far: f && f.far, mid: v.controls.target.toArray(), gl: NYC.renderer.getContext().getError() };
    },
    state() { const S = VIEW.S; return JSON.stringify({ unit: S.unit, nearest: S.nearest, floor: S.camFloor, dof: S.dof && S.dof.aperture, scaling: S.scaling }); },
    at(p) { const c = VIEW.cam, q = new THREE.Vector3(...p).project(c); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight, q.z]; },
  }; })()`;
const pixels = async (file) => { const d = await b.shot(file); return d.toString('base64'); };
const PIX = `window.PIX = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height); };
  window.DIFFER = async s => { const p = await PIX(s), q = window._last; window._last = p; if (!q) return null; let sum = 0; for (let k = 0; k < p.data.length; k += 16) sum += Math.abs(p.data[k] - q.data[k]) + Math.abs(p.data[k + 1] - q.data[k + 1]) + Math.abs(p.data[k + 2] - q.data[k + 2]); return sum / (p.data.length / 16) / 3; };
  window.PATCH = async (s, x, y, n) => { const p = await PIX(s), k = p.width / innerWidth, v = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const o = (Math.round(y * k + j) * p.width + Math.round(x * k + i)) * 4; v.push(.2126 * p.data[o] + .7152 * p.data[o + 1] + .0722 * p.data[o + 2]); } const m = v.reduce((a, c) => a + c) / v.length; return JSON.stringify({ mean: m, spread: Math.sqrt(v.reduce((a, c) => a + (c - m) ** 2, 0) / v.length) }); };`;
try {
  await b.open(`${site}/dev/scale.html?ui=0`, 'scale'); await b.eval(TOOLS); await b.eval(PIX);
  const first = await b.eval('WALK.state()'), home = await pixels(), rows = [], strip = new Set([0, .15, .3, .45, .6, .75, .9, 1, 1.25, 1.5, 2].map(x => Math.round(x / 2 * N)));
  for (const [way, xs] of [['there', [...Array(N + 1)].map((_, i) => i / N * 2)], ['back', [...Array(N + 1)].map((_, i) => 2 - i / N * 2)]]) {
    await b.eval('window._last = null');
    for (const [i, x] of xs.entries()) {
      const r = await b.eval(`WALK.step(${x})`), s = await pixels(strip.has(i) ? join(out, `${way}-${String(i).padStart(3, '0')}.png`) : null); r.way = way; r.move = await b.eval(`DIFFER('${s}')`); rows.push(r);
      if (r.gl) wrong(`WebGL error ${r.gl} at ${x.toFixed(3)} ${way}`);
      if (r.least !== null && r.least < r.near * 1.05) wrong(`${r.what} is ${(r.least * 1e3).toFixed(3)} mm from the eye, the near plane at ${(r.near * 1e3).toFixed(3)} mm (${x.toFixed(3)} ${way})`);
    }
  }
  // A jump: the picture changes far more in one step than in those round it.
  for (const way of ['there', 'back']) { const w = rows.filter(r => r.way === way && r.move !== null); w.forEach((r, i) => { const near = w.slice(Math.max(0, i - 3), i + 4).filter(q => q !== r).map(q => q.move).sort((p, q) => p - q), m = near[near.length >> 1]; r.times = +(r.move / Math.max(m, .4)).toFixed(2); if (r.times > 2.2 && r.move > 2) wrong(`a jump at ${r.x.toFixed(3)} ${way}: ${r.move.toFixed(1)} against ${m.toFixed(1)} round it`); }); }
  say.steps = rows.length; say.worst = rows.filter(r => r.times).sort((p, q) => q.times - p.times).slice(0, 3).map(r => ({ x: r.x, way: r.way, times: r.times, move: +r.move.toFixed(1) }));
  say.near = [Math.min(...rows.map(r => r.near)), Math.max(...rows.map(r => r.near))]; say.clear = Math.min(...rows.filter(r => r.least).map(r => r.least / r.near)).toFixed(2);
  if (await b.eval('WALK.state()') !== first) wrong('back at the start the scene has other settings: ' + await b.eval('WALK.state()') + ' was ' + first);
  await b.eval(`WALK.frames(10)`); await b.eval(`DIFFER('${home}')`); say.home = await b.eval(`DIFFER('${await pixels()}')`); if (say.home > 1.5) wrong(`the first picture did not come back: ${say.home.toFixed(2)} of 256 apart`);

  // At 15 mm: is the shadow at the feet, and the lit bench clean? Without the lens, which would hide it.
  await b.eval(`window.travel(1); VIEW.S.dof = null; WALK.frames(8)`); const shot = await pixels(join(out, 'feet.png'));
  const sun = await b.eval(`(() => { const d = VIEW.S._sun.position.clone().sub(VIEW.S._sun.target.position).normalize(); return [d.x / d.y, d.z / d.y]; })()`), dark = h => [-sun[0] * h, 0, -sun[1] * h], lit = [sun[0] * .006 + .004, 0, sun[1] * .006 + .004];
  const val = async p => { const [x, y] = await b.eval(`WALK.at(${JSON.stringify(p)})`); return JSON.parse(await b.eval(`PATCH('${shot}', ${x}, ${y}, 3)`)); }, L = await val(lit), D = [await val(dark(.0018)), await val(dark(.004))];
  say.feet = { lit: +L.mean.toFixed(1), spread: +L.spread.toFixed(2), shadow: D.map(d => +d.mean.toFixed(1)) }; if (!D.some(d => d.mean < L.mean * .88)) wrong('no shadow at the feet: ' + JSON.stringify(say.feet)); if (L.spread > 3) wrong('the lit bench is not clean: ' + JSON.stringify(say.feet));

  // Shrinking on the spot, and the arrows' way of getting about.
  await b.eval(`(async () => { VIEW.S.shrink.set(0); await VIEW.S.shrink.play(); })()`); const h = await b.eval('SCALE.measure(VIEW.S.man).h'); say.small = h; if (Math.abs(h - .015) > .0005) wrong('shrunk to ' + h);
  // Another scene and back, three times: what the page holds must not grow.
  const held = []; for (let i = 0; i < 3; i++) { for (const k of ['ultron', 'scale']) { await b.eval(`NYC.show(VIEW, '${k}')`); for (let n = 0; n < 200; n++) { await new Promise(r => setTimeout(r, 300)); if (await b.eval(`VIEW.key === '${k}' && VIEW.state === 'ready' && !VIEW.mist`)) break; if (n === 199) throw new Error(k + ' did not open'); } await b.frames(10); if (k === 'ultron') { const u = await b.eval(`JSON.stringify([VIEW.S.unit ?? null, VIEW.cam.near])`); say.other = u; if (!u.startsWith('[null')) wrong('the other scene has a unit: ' + u); } } held.push(JSON.parse(await b.eval(`JSON.stringify({ ...NYC.held(), keys: undefined, geometries: NYC.renderer.info.memory.geometries, textures: NYC.renderer.info.memory.textures, programs: NYC.renderer.info.programs.length })`))); }
  say.held = held; const last = held.at(-1), one = held[held.length - 2]; for (const k in one) if (typeof one[k] === 'number' && last[k] > one[k] * 1.02 + 2) wrong(`held after another scene: ${k} ${one[k]} -> ${last[k]}`);
  writeFileSync(join(out, 'walk.json'), JSON.stringify({ say, bad, rows }, null, 1)); console.log(JSON.stringify(say, null, 1));
  const errs = [...new Set(b.errs)].filter(e => !e.startsWith('warning')); if (errs.length) wrong('errors in the page: ' + errs.join(' | ').slice(0, 600));
} catch (e) { wrong(String(e.stack || e).slice(0, 600)); console.log([...new Set(b.errs)].slice(0, 5).join('\n')); }
b.close(); console.log(bad.length ? `${bad.length} wrong` : 'nothing wrong'); process.exit(bad.length ? 1 : 0);
