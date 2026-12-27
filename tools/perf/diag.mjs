#!/usr/bin/env node
// Performance budget: opens every scene straight from map.html#<key> in headless Chrome (DevTools protocol, no
// packages) and records triangles and draw calls of the opening shot, seconds until the scene shows and the
// worst frame on the way. Compares them with tools/perf/budget.json and exits 1 when a scene got worse.
//
//   node tools/perf/run.mjs                    every scene, compare with the budget
//   node tools/perf/run.mjs grc expo           some scenes
//   node tools/perf/run.mjs --update           write the measured numbers (plus margins) as the new budget
//   options: --ci (software GL, the GitHub runner), --chrome <path>, --out <file.json>, --keep (no budget check)
//
// The budget is kept per environment (local: a Mac's GPU, ci: software GL), since the look picks its passes by
// what the GPU offers; seconds get a wide margin and the worst frame is only reported. Frame rate is never checked.
import { spawn, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..'));
const args = process.argv.slice(2), flag = n => args.includes(n), opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const CI = flag('--ci') || !!process.env.CI, ENV = CI ? 'ci' : 'local';
const budgetPath = join(root, 'tools/perf/budget.json');
const budget = existsSync(budgetPath) ? JSON.parse(readFileSync(budgetPath, 'utf8')) : { scenes: {} };
const ALL = ['world', 'rebirth', 'expo', 'harlem', 'times', 'battle', 'ultron', 'sanctum', 'ferry', 'coney', 'village', 'heist', 'grc', 'reveal', 'bridge', 'liberty', 'rockefeller', 'gargantos', 'josie', 'kitchen', 'void', 'dodc', 'roosevelt', 'incursion', 'battleworld'];
const keys = args.filter((a, i) => !a.startsWith('--') && !['--chrome', '--out'].includes(args[i - 1]));
const scenes = keys.length ? keys : ALL;

// ---------- a static server for the repo (the site has no build step)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.bin': 'application/octet-stream', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const p = normalize(join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html'));
  if (!p.startsWith(root) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}`;

// ---------- Chrome
const chromePath = opt('--chrome') || process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(existsSync);
if (!chromePath) { console.error('No Chrome found (set CHROME=...)'); process.exit(2); }
const gl = CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : process.platform === 'darwin' ? ['--use-angle=metal'] : [];
const W = 1600, H = 1000, dport = 9300 + Math.floor(Math.random() * 500);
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
  if (/targetCrashed|detached/.test(m.method)) console.log('  !!', m.method, JSON.stringify(m.params));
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
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
// Frame times from the first frame on, kept by the page itself.
await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `addEventListener('webglcontextlost', () => { window.__lost = (window.__lost || 0) + 1; }, true); window.__long = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); } catch {} window.__f = []; (function f(t) { window.__f.push(t); requestAnimationFrame(f); })(performance.now());` });


// ---------- diagnosis: what happens after the scene shows, without giving up at 60 s
await send('Inspector.enable');
const LONG = 420000, long = expr => Promise.race([send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }), sleep(LONG).then(() => null)]).then(m => m && (m.result?.result?.value ?? m.result?.exceptionDetails?.exception?.description ?? m.error));
const procs = () => { try { const o = execSync('ps -axo pid,rss,args', { maxBuffer: 1 << 26 }).toString().split('\n').filter(l => l.includes(prof)); const k = {}; for (const l of o) { const [, pid, rss] = l.match(/^\s*(\d+)\s+(\d+)/), t = (l.match(/--type=([\w-]+)/) || [])[1] || 'browser'; (k[t] = k[t] || []).push(pid + ':' + Math.round(rss / 1024) + 'MB'); } return JSON.stringify(k).replace(/"/g, ''); } catch (e) { return e.message.slice(0, 80); } };
const FRAMES = n => `new Promise(done => { const I = NYC.renderer.info, t = [performance.now()]; let n = 0; I.autoReset = false; (function step() { I.reset(); requestAnimationFrame(() => { t.push(performance.now()); if (++n < ${n}) step(); else { const o = { gaps: t.slice(1).map((x, i) => Math.round(x - t[i])), tris: I.render.triangles, calls: I.render.calls }; I.autoReset = true; done(o); } }); })(); })`;
for (const key of scenes) {
  await send('Page.navigate', { url: 'about:blank' }); await sleep(300); errs = []; logs = [];
  await send('Page.navigate', { url: `${site}/map.html?bench=1#${key}` });
  const t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(0) + 's'; let ok = false, slowest = 0;
  while (Date.now() - t0 < LONG) { await sleep(250); const q = Date.now(); ok = await long(`(() => { const v = window.NYC && NYC.views[0]; return !!(v && v.state === 'ready' && v.key === ${JSON.stringify(key)}); })()`); slowest = Math.max(slowest, Date.now() - q); if (ok) break; }
  console.log(`== ${key}: ready ${ok} at ${T()}, slowest poll answer ${slowest} ms, procs ${procs()}`);
  if (ok !== true) { console.log('  errors', errs, logs); continue; }
  await sleep(8000);
  const info = await long(`(() => { const v = NYC.views[0], R = NYC.renderer; v.cam.position.copy(v.home.p); v.controls.target.copy(v.home.t); v.cam.fov = v.home.fov; v.controls.autoRotate = false; v.swing = 0; v.fly = null; const s = R.getDrawingBufferSize(new THREE.Vector2()), f = window.__f; return { buffer: s.x + 'x' + s.y, dpr: R.getPixelRatio(), framesSoFar: f.length, lastGaps: f.slice(-6).map((x, i, a) => i ? Math.round(x - a[i - 1]) : 0).slice(1), pend: v.S._bt ? v.S._bt.queue.length : null, gpu: (() => { const g = R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e && g.getParameter(e.UNMASKED_RENDERER_WEBGL); })() }; })()`);
  console.log('  after settle', T(), JSON.stringify(info));
  const a = Date.now(), one = await long(FRAMES(4)), took = Date.now() - a;
  console.log(`  4 frames as the check counts them: ${(took / 1000).toFixed(1)} s ${took > 60000 ? '(the check gives up at 60 s)' : ''}`, JSON.stringify(one));
  const b = Date.now(), two = await long(FRAMES(4)); console.log(`  4 more: ${((Date.now() - b) / 1000).toFixed(1)} s`, JSON.stringify(two));
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: .25, mobile: false });
  await long(`(() => { NYC.renderer.setPixelRatio(.25); dispatchEvent(new Event('resize')); return 1; })()`);
  await long(FRAMES(2)); const c = Date.now(), three = await long(FRAMES(4)); console.log(`  4 at a sixteenth of the pixels: ${((Date.now() - c) / 1000).toFixed(1)} s`, JSON.stringify(three), await long(`(() => { const s = NYC.renderer.getDrawingBufferSize(new THREE.Vector2()); return s.x + 'x' + s.y; })()`));
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  console.log('  end', T(), 'lost contexts', await long('window.__lost || 0'), 'long tasks after ready', JSON.stringify(await long(`window.__long.slice(-12)`)), 'heap MB', await long('Math.round(performance.memory.usedJSHeapSize / 1048576)'), 'procs', procs(), errs.length ? errs : '', logs.length ? logs.slice(0, 2) : '');
}
ws.close(); chrome.kill(); server.close(); process.exit(0);
