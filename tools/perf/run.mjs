#!/usr/bin/env node
// Performance budget: opens every scene straight from map.html#<key> in headless Chrome (DevTools protocol, no
// packages) and records triangles and draw calls of the opening shot, seconds until the scene shows and the
// worst frame on the way. Compares them with tools/perf/budget.json and exits 1 when a scene got worse.
//
//   node tools/perf/run.mjs                    every scene, compare with the budget
//   node tools/perf/run.mjs grc expo           some scenes
//   node tools/perf/run.mjs --update           write the measured numbers (plus margins) as the new budget
//   node tools/perf/run.mjs --update [keys] --from a.json b.json   the same from saved --out files, without a run: the
//                                              highest number of each scene counts (how CI's budget is set)
//   options: --ci (software GL, the GitHub runner), --chrome <path>, --out <file.json>, --keep (no budget check),
//            --wait 300 (seconds a scene may take to show: 90, on CI 600),
//            --shard 2/10 (the second of ten shares that should take about equally long)
//            --env=jason-pc (that Windows PC's GPU, with a budget of its own; --env=ci is the same as --ci)
//            --phone (a phone's screen, which gets the lighter look and the cameras for tall screens; its budget is kept under
//            `phone` beside the desktop's. By hand only: on GitHub with the workflow's `phone` input)
//
//            --base=<folder> (the site before the change: a scene that is only slow is opened there too, slow.mjs)
//
// A scene's other viewpoints (SC.<key>.points, core/viewpoints.js) are counted too, each with a budget of its own (budget.json
// views). They are read from the open scene, so none has to be listed.
//
// The scenes are found, not listed (tools/ci/registry.mjs): every event of pages/data.js, and every scene in core/engine.js
// NEED with a page of its own in dev/, which is opened there. page:<file> opens a page for its uncaught errors only.
//
// The budget is kept per environment (local: a Mac's GPU, ci: software GL, jason-pc: that PC's GPU, named in
// budget.json environments), since the look picks its passes by what the GPU offers; seconds get a wide margin and the worst
// frame is only reported. Frame rate is never checked.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { tmpdir, cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { discover, folder } from '../ci/registry.mjs';
import { judge } from './slow.mjs';
import { listed, there } from './views.mjs';

const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..'));
const args = process.argv.slice(2), flag = n => args.includes(n), opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const ENV = args.find(a => a.startsWith('--env='))?.slice(6) || (flag('--ci') || process.env.CI ? 'ci' : 'local'), CI = ENV === 'ci', PHONE = flag('--phone');
if (!['local', 'ci', 'jason-pc'].includes(ENV)) { console.error('--env is local, ci or jason-pc'); process.exit(2); }
const budgetPath = join(root, 'tools/perf/budget.json');
const budget = existsSync(budgetPath) ? JSON.parse(readFileSync(budgetPath, 'utf8')) : { scenes: {} };
const { scenes: ALL, at: AT } = discover(folder(root));
const BASE = args.find(a => a.startsWith('--base='))?.slice(7), WAS = BASE ? discover(folder(BASE)).at : {};
const from = flag('--from') ? args.slice(args.indexOf('--from') + 1).filter(a => !a.startsWith('--')) : [];
const keys = args.filter((a, i) => !a.startsWith('--') && !['--chrome', '--out', '--shard', '--wait'].includes(args[i - 1]) && !from.includes(a));
const [shard, shards] = (opt('--shard') || '1/1').split('/').map(Number);
if (!(shard >= 1 && shard <= shards)) { console.error('--shard wants 1/10 to 10/10'); process.exit(2); }
// Shares of about equal time: the longest scene first, each to the share with the least so far. budget.wall has the seconds
// a whole scene takes on the GitHub runner (loading, filling in and counting); a scene not in it yet counts as 180.
const wall = k => (budget.wall || {})[k] || 180;
const shares = Array.from({ length: shards }, () => ({ secs: 0, keys: [] }));
for (const k of [...(keys.length ? keys : ALL)].sort((a, b) => wall(b) - wall(a))) {
  const s = shares.reduce((a, b) => b.secs < a.secs ? b : a); s.keys.push(k); s.secs += wall(k);
}
const scenes = shards === 1 ? (keys.length ? keys : ALL) : shares[shard - 1].keys;

// ---------- writing the budget
// Kept per environment (local: a Mac's GPU; ci: software GL on the GitHub runner), since the look picks its
// passes by what the GPU offers. tris and calls get a margin: figures animate, and on the runner how much of the
// city has streamed in and been batched by the opening shot varies with the machine. Seconds: generous.
const SLACK = { local: { count: 1.03, secs: [2, 4] }, ci: { count: 1.08, secs: [3, 10] }, 'jason-pc': { count: 1.03, secs: [2, 4] } };
function update(env, results, gpu, phone) {
  results = results.filter(r => !r.key.startsWith('page:'));
  if (gpu) (budget.environments = budget.environments || {})[env] = { renderer: gpu };
  budget.note = 'Per scene and environment: triangles and draw calls of the opening shot and seconds until the scene shows. Written by node tools/perf/run.mjs --update [--ci] [keys] or --update --from <perf.json files>. targets: where scenes should get to (not checked).';
  budget.targets = budget.targets || { tris: 1500000, calls: 600 };
  const { count, secs: [k, c] } = SLACK[env];
  for (const key of new Set(results.map(r => r.key))) {
    const ok = results.filter(r => r.key === key && !r.fail), top = f => Math.max(...ok.map(r => r[f]));
    if (!ok.length) { console.log(`${key}: not measured, budget kept`); continue; }
    const b = { tris: Math.ceil(top('tris') * count), calls: Math.ceil(top('calls') * count), secs: +(top('secs') * k + c).toFixed(1) };
    const views = {}; for (const w of ok.flatMap(r => r.views || [])) if (w.tris != null) { const o = views[w.id] ||= { tris: 0, calls: 0 }; for (const f in o) o[f] = Math.max(o[f], Math.ceil(w[f] * count)); }
    if (Object.keys(views).length) b.views = views;
    // Desktop and phone share the entry: writing one keeps the other.
    const all = budget.scenes[key] ||= {}, was = all[env];
    if (phone) (all[env] ||= {}).phone = b; else all[env] = was?.phone ? { ...b, phone: was.phone } : b;
  }
  if (env === 'ci' && !phone) for (const key of new Set(results.map(r => r.key))) {
    const w = results.filter(r => r.key === key && !r.fail && r.wall).map(r => r.wall);
    if (w.length) (budget.wall = budget.wall || {})[key] = Math.round(w.reduce((a, b) => a + b) / w.length);
  }
  budget.scenes = Object.fromEntries(Object.entries(budget.scenes).filter(([k]) => ALL.includes(k)));   // in the order they came, so that two changes seldom touch the same lines
  writeFileSync(budgetPath, JSON.stringify(budget, null, 1).replace(/\n {3,}/g, ' ').replace(/\n {2}\}/g, ' }') + '\n');
  console.log('budget written:', budgetPath);
}
if (from.length) {
  if (!flag('--update')) { console.error('--from goes with --update'); process.exit(2); }
  const files = from.map(f => JSON.parse(readFileSync(f, 'utf8'))), envs = [...new Set(files.map(f => f.env))];
  if (envs.length > 1) { console.error('--from files mix environments: ' + envs.join(', ')); process.exit(2); }
  if (new Set(files.map(f => !!f.phone)).size > 1) { console.error('--from files mix desktop and phone'); process.exit(2); }
  // With scenes named, only theirs: a pull request's run has the smoke tests in it too, whose budgets are not its own.
  const lost = keys.filter(k => !files.some(f => f.results.some(r => r.key === k))); if (lost.length) { console.error('not in these files: ' + lost.join(' ')); process.exit(2); }
  update(envs[0], files.flatMap(f => f.results).filter(r => !keys.length || keys.includes(r.key)), files.find(f => f.renderer)?.renderer, !!files[0].phone);
  process.exit(0);
}

// ---------- a static server for the repo (the site has no build step)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.bin': 'application/octet-stream', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// What each scene asks for, without what the page only fetches ahead for the next event: tools/ci/report.mjs holds it against
// the files the selector thinks the scene has.
let asked = new Set(), serve = root;
const server = createServer((req, res) => {
  if (!/prefetch/.test(req.headers['sec-purpose'] || req.headers.purpose || '')) asked.add(decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
  const p = normalize(join(serve, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'));
  if (!p.startsWith(normalize(serve)) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}`;

// ---------- Chrome
const chromePath = opt('--chrome') || process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find(existsSync);
if (!chromePath) { console.error('No Chrome found (set CHROME=...)'); process.exit(2); }
const gl = CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : process.env.ANGLE || process.platform === 'darwin' ? [`--use-angle=${process.env.ANGLE || 'metal'}`] : [];   // ANGLE=gl: another way to the card, on Windows
const [W, H] = PHONE ? [390, 844] : [1600, 1000], dport = 9300 + Math.floor(Math.random() * 500);
const prof = mkdtempSync(join(tmpdir(), 'perf-')); // Chrome's throwaway profile: deleted on exit
const chrome = spawn(chromePath, ['--headless=new', ...gl, '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', ...(CI ? ['--no-sandbox'] : []),
  `--window-size=${W},${H}`, `--remote-debugging-port=${dport}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => {
  try { chrome.kill('SIGKILL'); } catch {}
  // Chrome's helper processes can still be writing for a moment, which makes the delete fail: try for up to 3 s.
  for (let i = 0; i < 30; i++) {
    try { rmSync(prof, { recursive: true, force: true }); } catch {}
    if (!existsSync(prof)) break;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
});
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 100 && !tabs; i++) { await sleep(200); try { tabs = await (await fetch(`http://127.0.0.1:${dport}/json`)).json(); } catch {} }
if (!tabs) { console.error('Chrome did not start'); chrome.kill(); process.exit(2); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0, errs = [], logs = []; const pending = new Map();
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0].slice(0, 200));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' ').split('\n')[0].slice(0, 200));
};
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => {
  // A page that stops drawing never answers a promise that waits for frames: give up after a minute.
  const m = await Promise.race([send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }), sleep(60000).then(() => ({}))]);
  if (m.result?.exceptionDetails && process.env.PERF_DEBUG) console.error('evaluate:', m.result.exceptionDetails.exception?.description?.split('\n')[0]);
  return m.result?.result?.value;
};
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: PHONE ? 2 : 1, mobile: PHONE });
if (PHONE) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
// Frame times from the first frame on, kept by the page itself.
await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__f = []; (function f(t) { window.__f.push(t); requestAnimationFrame(f); })(performance.now());` });

// ---------- one scene
// LIMIT is when a scene is given up on. It stays above every scene's own seconds in budget.json, or those could never be reached.
const SETTLE = CI ? 8000 : 4000, LIMIT = opt('--wait') ? +opt('--wait') * 1000 : CI ? 900000 : 90000, FILL = CI ? 300000 : 60000;
// What the view on screen draws.
async function count() {
  // Counted again until two counts agree: parts are still being joined into fewer draws for some frames after the scene shows.
  // A count is what most of seven frames drew. The page also gets the city or the globe ready behind the scene, and a sky
  // reflection made for it (40 draws, once) used to be counted when it fell in the one frame that was looked at: the Village
  // had 325 calls in some runs and 365 in others. spikes: frames that drew something else, kept for the report.
  let r, last;
  for (let i = 0; i < 12; i++) {
    r = await evaluate(`new Promise(done => {
      const I = NYC.renderer.info, seen = []; I.autoReset = false;
      (function step() { I.reset(); requestAnimationFrame(() => { seen.push([I.render.triangles, I.render.calls]); if (seen.length < 9) return step();
        const f = seen.slice(2), times = a => f.filter(b => b[1] === a[1] && b[0] === a[0]).length, most = f.reduce((a, b) => times(b) >= times(a) ? b : a);
        I.autoReset = true; done({ tris: most[0], calls: most[1], programs: I.programs.length, spikes: f.filter(a => a[1] !== most[1]).map(a => a[1]) }); }); })();
    })`);
    if (!r || r.tris == null) break;
    r.rounds = i + 1;
    if (last && Math.abs(last.calls - r.calls) <= 1 && Math.abs(last.tris - r.tris) <= r.tris * .01) break;
    last = r; await sleep(CI ? 2000 : 500);
  }
  return r?.tris == null ? null : r;
}
// The other places a scene can be seen from: gone to by their own buttons, so that what happens on the way is run too.
async function viewpoints(errors) {
  const list = await evaluate(`(() => { const S = NYC.views[0].S;
    try { return (${listed})(SC[S.key]?.points?.(S), id => !!document.querySelector('[data-point="' + id + '"]')); } catch (e) { return String(e); } })()`);
  if (typeof list === 'string') { errors.push('its viewpoints: ' + list); return []; }
  const out = [];
  for (const w of list || []) {
    if (w.by === 'none') { out.push({ id: w.id, skipped: w.why }); continue; }
    const id = JSON.stringify(w.id), t0 = Date.now(); let left;
    await evaluate(w.by === 'button' ? `document.querySelector('[data-point=${id}]').click(), 1`
      : `(() => { const v = NYC.views[0], c = SC[v.S.key].points(v.S).find(c => c.id === ${id}), o = v.controls; Object.assign(o, { minDistance: 0, maxDistance: Infinity, minPolarAngle: 0, maxPolarAngle: Math.PI, minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity });
          v.home = { p: v.cam.position.clone().set(...c.p), t: o.target.clone().set(...c.t), fov: c.fov }; NYC.resetView(v); return 1; })()`);
    await sleep(500);
    while (Date.now() - t0 < LIMIT) { left = await evaluate(`(() => { const v = NYC.views[0]; return v.state === 'error' ? 'error' : v.state !== 'ready' || v.mist || v.fly ? 'the way there' : (${there})(v, SC[v.S.key].points(v.S).find(c => c.id === ${id})) || NYC.missing(v); })()`); if (left === '' || left === 'error') break; await sleep(250); }
    if (left !== '') { out.push({ id: w.id, fail: left === 'error' ? 'its scene did not build' : `not there after ${LIMIT / 1000} s (${left || 'no answer'})`, slow: left !== 'error' }); break; }
    await evaluate(`(() => { const v = NYC.views[0]; v.controls.autoRotate = false; v.swing = 0; return 1; })()`);
    const r = await count(); out.push(r ? { id: w.id, tris: r.tris, calls: r.calls, spikes: r.spikes, secs: +((Date.now() - t0) / 1000).toFixed(1) } : { id: w.id, slow: true, fail: 'the page stopped answering' });
    if (!r) break;
  }
  return out;
}
// A page as it is, for its uncaught errors: until its first scene shows, or it has loaded and has no scene at all, and a while longer.
async function look(key) {
  await send('Page.navigate', { url: 'about:blank' }); await sleep(300);
  errs = []; logs = []; asked = new Set();
  await send('Page.navigate', { url: `${site}/${key.slice(5)}?bench=1` });
  const t0 = Date.now(); let state;
  while (Date.now() - t0 < LIMIT) {
    await sleep(500);
    state = await evaluate(`document.readyState !== 'complete' ? 'loading' : !window.NYC || !NYC.views.length ? 'no scene' : NYC.views.some(v => v.state === 'ready') ? 'ready' : NYC.views.some(v => v.state === 'error') ? 'error' : 'loading'`);
    if (state === 'ready' || state === 'error' || state === 'no scene' && Date.now() - t0 > 10000) break;
  }
  const secs = +((Date.now() - t0) / 1000).toFixed(1); await sleep(SETTLE);
  return { key, secs, ...(state === 'ready' || state === 'no scene' ? {} : { fail: state === 'error' ? 'its scene did not build' : `did not show in ${LIMIT / 1000} s` }), errors: [...new Set(errs)], logs: [...new Set(logs)] };
}
async function measure(key) {
  if (key.startsWith('page:')) return look(key);
  // A fresh page per scene (only the hash would change otherwise, and the page would not reload).
  await send('Page.navigate', { url: 'about:blank' }); await sleep(300);
  errs = []; logs = []; asked = new Set();
  await send('Page.navigate', { url: `${site}/${AT[key] || 'map.html'}?bench=1#${key}` });
  const t0 = Date.now(); let ok = false;
  while (Date.now() - t0 < LIMIT) {
    await sleep(250);
    ok = await evaluate(`(() => { const v = window.NYC && NYC.views[0]; return !!(v && v.state === 'ready' && v.key === ${JSON.stringify(key)}); })()`);
    if (ok) break;
    // A scene that threw while it was built never shows: say so now, not when the time is up.
    if (await evaluate(`window.NYC?.views[0]?.state === 'error'`)) return { key, fail: 'its scene did not build', errors: [...new Set(errs)], logs: [...new Set(logs)] };
  }
  if (!ok) return { key, slow: true, fail: 'scene did not show in ' + LIMIT / 1000 + ' s', errors: [...new Set(errs)], logs: [...new Set(logs)] };
  const secs = await evaluate(`(() => { const f = window.__f; return +((f[f.length - 1] - f[0]) / 1000).toFixed(1); })()`);
  const frames = await evaluate('window.__f.length'), worst = await evaluate(`(() => { const f = window.__f; let w = 0; for (let i = 1; i < f.length; i++) w = Math.max(w, f[i] - f[i - 1]); return Math.round(w); })()`);
  // Software GL spends 10 to 25 s filling in one full frame of a scene on the GitHub runner, so the few frames needed for a
  // count took more than the minute evaluate() waits. Triangles and calls do not depend on the pixels: from here on only a
  // corner of each target is filled in. The page is not told, so it picks the same levels of detail and makes the same calls.
  if (CI) await evaluate(`(() => {
    const g = NYC.renderer.getContext(), P = g.constructor.prototype, box = P.scissor, off = P.disable;
    g.scissor = () => box.call(g, 0, 0, 8, 8); g.disable = c => { if (c !== g.SCISSOR_TEST) off.call(g, c); };
    g.enable(g.SCISSOR_TEST); g.scissor(); return 1; })()`);
  await sleep(SETTLE);
  // A scene shows before all of it is there: a cloud parts over some forty frames, with the zoom held back, while the city
  // around it comes in a tile a frame. On a slow machine that goes on for much longer than any fixed wait, and two counts in
  // a row can agree halfway. So the page says when nothing is missing (engine.js missing), and only then is it counted.
  let left; const t1 = Date.now(), f1 = await evaluate('window.__f.length');
  while (Date.now() - t1 < FILL) { left = await evaluate('NYC.missing(NYC.views[0])'); if (left === '') break; await sleep(250); }
  if (left !== '') return { key, slow: true, fail: `not finished ${FILL / 1000} s after it showed (${left || 'no answer'}; ${await evaluate('window.__f.length') - f1} frames drawn meanwhile)`, errors: [...new Set(errs)], logs: [...new Set(logs)] };
  // The opening shot, held still: no orbit, no swing.
  await evaluate(`(() => { const v = NYC.views[0]; v.cam.position.copy(v.home.p); v.controls.target.copy(v.home.t); v.cam.fov = v.home.fov; v.controls.autoRotate = false; v.swing = 0; v.fly = null; return 1; })()`);
  const r = await count(); if (r) r.worst = worst;
  // The globe also stands for the page round every event: each badge and panel frame (pages/ui.js) is drawn once, out of sight,
  // so that an error in one film's lettering is found without opening that film's scenes.
  if (key === 'world') errs.push(...await evaluate(`(() => { const out = [], d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-900px;width:400px'; document.body.append(d);
    for (const e of EVENTS) try { d.innerHTML = '<h2>' + e.title + '</h2>' + UI.badge(e) + UI.badge(e, 'sm'); UI.throne(d, { text: e.title, reach: .085, steps: 1 }); } catch (x) { out.push('the page of ' + e.id + ': ' + x); }
    d.remove(); return out; })()`) || ['the pages of the events could not be drawn']);
  if (secs == null || !r || r.tris == null) return { key, slow: true, fail: 'the page stopped answering', errors: [...new Set(errs)], logs: [...new Set(logs)] };
  const views = await viewpoints(errs), lost = views.find(w => w.fail);
  return { key, secs, frames, ...r, ...(views.length ? { views } : {}), ...(lost ? { fail: `viewpoint ${lost.id}: ${lost.fail}`, slow: lost.slow } : {}), errors: [...new Set(errs)], logs: [...new Set(logs)] };
}

const results = [];
// One untimed page first: the first load of a run pays for Chrome's and the disk's cold start.
await send('Page.navigate', { url: `${site}/map.html?bench=1` }); await sleep(CI ? 20000 : 6000);
// The GPU's own name, so that a budget says what it was measured on. A PC with no driver falls back to software: not its numbers.
const renderer = await evaluate(`(() => { const g = document.createElement('canvas').getContext('webgl'), x = g && g.getExtension('WEBGL_debug_renderer_info'); return g ? g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) : 'no WebGL'; })()`);
console.log('drawn by', renderer, 'on', cpus()[0]?.model);
if (!CI && /swiftshader|llvmpipe|basic render|no webgl/i.test(renderer)) { console.error(`${ENV} is a GPU's budget, and this is software: nothing measured`); process.exit(2); }
if (ENV === 'jason-pc' && budget.environments?.[ENV]?.renderer && budget.environments[ENV].renderer !== renderer && !flag('--update')) console.log(`(its budget was measured on ${budget.environments[ENV].renderer})`);
const budgetOf = key => { const b = budget.scenes[key]?.[ENV]; return PHONE ? b?.phone : b?.tris == null ? undefined : b; };   // this machine's, at this screen size
for (const key of scenes) {
  const t0 = Date.now(); let r = await measure(key); r.files = [...asked].sort();
  // Slow and nothing else wrong: once more, and then as it was before the change, on this same machine (slow.mjs).
  const limit = budgetOf(key)?.secs, late = r.fail ? r.slow : r.secs > limit;
  if (late && !r.errors.length && !flag('--keep') && !flag('--update')) {
    const first = r, secs = r.fail ? null : r.secs; let again, base;
    const more = async () => { const q = await measure(key); again = q.fail || q.errors.length ? null : q.secs; if (r.fail || q.errors.length || q.fail && !q.slow) r = q; };
    const before = async () => { if (!WAS[key]) return; serve = BASE; const q = await measure(key); serve = root; base = q.fail ? null : q.secs; };
    // One that never showed has used up its whole time: tried again only if it does show without the change.
    if (first.fail) { await before(); if (base != null) await more(); }
    else { await more(); if (r === first && !(again <= limit)) await before(); }
    r.files = first.files; r.late = { secs, again, base, ...judge({ limit: limit ?? Infinity, secs, again, base }) };
    console.log(`${key}: ${r.late.cause === 'change' ? 'REGRESSION' : r.late.cause === 'runner' ? 'RUNNER' : 'UNCLEAR'}, ${r.late.why}`);
  }
  r.wall = Math.round((Date.now() - t0) / 1000);
  results.push(r);
  console.log(key.padEnd(12), r.fail ? 'FAIL ' + r.fail : r.tris == null ? `showed in ${r.secs} s  took ${r.wall} s` : `tris ${String(r.tris).padStart(8)}  calls ${String(r.calls).padStart(5)}  toScene ${String(r.secs).padStart(5)} s  worst frame ${r.worst} ms  programs ${r.programs}  took ${r.wall} s${r.spikes.length ? `  (other frames: ${r.spikes.join(' ')} calls)` : ''}${(r.views || []).map(w => `\n    from ${w.id}: ` + (w.skipped || w.fail || `tris ${w.tris}  calls ${w.calls}`)).join('')}`, r.errors.length ? '\n    uncaught: ' + r.errors.slice(0, 3).join(' | ') : '', r.logs.length ? '\n    console errors: ' + r.logs.slice(0, 2).join(' | ') : '');
}
ws.close(); chrome.kill(); server.close();
if (opt('--out')) writeFileSync(opt('--out'), JSON.stringify({ env: ENV, ...(PHONE ? { phone: true } : {}), renderer, cpu: cpus()[0]?.model, results }, null, 1));

// ---------- the budget
if (flag('--update')) { update(ENV, results, renderer, PHONE); process.exit(0); }
if (flag('--keep')) process.exit(0);
let bad = 0;
// Worth knowing, but no reason to fail: shown on the pull request as a warning.
const note = (key, text) => console.log(process.env.GITHUB_ACTIONS ? `::warning title=${key}::${text}` : `NOTE  ${key}: ${text}`);
for (const r of results) {
  // CI without its own budget yet: triangles and calls against the Mac's (software GL mostly gets the same or a lower
  // tier of the look); seconds are not checked. Set one with --update --from and the perf files of a CI run.
  // The PC is never held against another machine's numbers: without its own it checks for errors only.
  const own = budgetOf(r.key), mac = (budget.scenes[r.key] || {}).local;
  const b = own || (CI && mac && !PHONE ? { tris: mac.tris, calls: mac.calls, secs: Infinity } : null), why = [];
  if (r.fail) why.push(r.fail + (r.late ? ` (${r.late.why})` : ''));
  else if (b) {
    if (r.tris > b.tris) why.push(`triangles ${r.tris} > budget ${b.tris}`);
    if (r.calls > b.calls) why.push(`draw calls ${r.calls} > budget ${b.calls}`);
    if (r.secs > b.secs) { const say = `${r.secs} s to the scene > budget ${b.secs} s${r.late ? ` (${r.late.why})` : ''}`; if (r.late?.ok) note(r.key, say); else why.push(say); }
    for (const w of r.views || []) {
      const c = b.views?.[w.id];
      if (w.skipped) note(r.key, `viewpoint ${w.id} was not counted: ${w.skipped}`);
      else if (!c) note(r.key, `no ${ENV}${PHONE ? ' phone' : ''} budget for its viewpoint ${w.id} yet (${w.tris} triangles, ${w.calls} calls)`);
      else { if (w.tris > c.tris) why.push(`viewpoint ${w.id}: triangles ${w.tris} > budget ${c.tris}`); if (w.calls > c.calls) why.push(`viewpoint ${w.id}: draw calls ${w.calls} > budget ${c.calls}`); }
    }
  } else if (!r.key.startsWith('page:')) console.log(`(no ${ENV}${PHONE ? ' phone' : ''} budget for ${r.key}, so only its errors were checked: node tools/perf/run.mjs --update${ENV === 'local' ? '' : ' --env=' + ENV}${PHONE ? ' --phone' : ''} ${r.key})`);
  // Uncaught exceptions fail, and so does a scene that says it left out a figure or a part, or could not make a shader. Other console
  // errors are listed only (main already logs one from three's texture upload).
  const holes = (r.logs || []).filter(l => /stays empty|left out|Shader Error/i.test(l)); if (holes.length) why.push('incomplete: ' + holes.slice(0, 2).join(' | '));
  if (r.errors && r.errors.length) why.push('uncaught: ' + r.errors.slice(0, 2).join(' | '));
  if (why.length) { bad++; console.log(`OVER  ${r.key}: ${why.join('; ')}`); if (process.env.GITHUB_ACTIONS) console.log(`::error title=${r.key}::${why.join('; ')}`); }
}
const T = budget.targets;
if (T) { const over = results.filter(r => !r.fail && (r.tris > T.tris || r.calls > T.calls)).map(r => r.key); if (over.length) console.log(`(targets ${T.tris} tris / ${T.calls} calls, not checked: ${over.length} scenes still above: ${over.join(' ')})`); }
console.log(bad ? `${bad} scene(s) over budget` : 'all scenes within budget');
process.exit(bad ? 1 : 0);
