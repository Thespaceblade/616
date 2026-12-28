#!/usr/bin/env node
// Opens the San Francisco views (dev/sf.html) in headless Chrome over the DevTools protocol, as tools/perf/run.mjs does for the
// map: triangles and draw calls of the opening shot, seconds until it shows, console errors, and screenshots.
//
//   node tools/sf/check.mjs [california lombard buenavista lombard.top ...] [--out <folder for .png>] [--size 1600x1000]
//   --shaders                        say why a shader does not compile (slower)
//   --eval file.js                   run that in the page once the view is up, and print what it returns
//   --shot name:x,y,z,tx,ty,tz,fov   another camera on the same view (may be repeated; needs --out)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdtempSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..')), args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; }, out = opt('--out'), [W, H] = (opt('--size') || '1600x1000').split('x').map(Number);
const shots = args.flatMap((a, i) => args[i - 1] === '--shot' ? [a] : []), keys = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] || '').startsWith('--')), views = keys.length ? keys : ['california', 'lombard', 'buenavista'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
// three.js, kept in .cache after the first run and served from here: many fresh browsers side by side do not then wait on the network for it
const kept = join(root, '.cache/three'), CDN = /https:\/\/cdn\.jsdelivr\.net\/npm\/three@([\w./-]+?\.js)/g; mkdirSync(kept, { recursive: true });
let page = readFileSync(join(root, 'dev/sf.html'), 'utf8'); for (const [url, path] of [...page.matchAll(CDN)]) { const f = path.replace(/\W+/g, '-') + '.js', at = join(kept, f); if (!existsSync(at)) { const q = await fetch(url); if (!q.ok) throw new Error(`${url} answered ${q.status}`); writeFileSync(at, await q.text()); } page = page.replace(url, '.cache/three/' + f); }
const server = createServer((q, r) => { const p = normalize(join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, ''))); if (p === join(root, 'dev/sf.html')) { r.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' }); r.end(page); return; } if (!p.startsWith(root) || !existsSync(p) || statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(readFileSync(p)); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}`, dport = 9900 + Math.floor(Math.random() * 900), prof = mkdtempSync(join(tmpdir(), 'sf-')), sleep = ms => new Promise(r => setTimeout(r, ms));
const bin = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!bin) { console.error('No Chrome found (set CHROME=...)'); process.exit(2); }
const chrome = spawn(bin, ['--headless=new', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--window-size=${W},${H}`, `--remote-debugging-port=${dport}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch {} for (let i = 0; i < 30 && existsSync(prof); i++) { try { rmSync(prof, { recursive: true, force: true }); } catch {} Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); } });
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));
let tabs; for (let i = 0; i < 100 && !tabs; i++) { await sleep(200); try { tabs = await (await fetch(`http://127.0.0.1:${dport}/json`)).json(); } catch {} }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0, errs = []; const wait = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errs.push('uncaught: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n').slice(0, 3).join(' '));
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errs.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' ').split('\n').filter(l => l.trim()).slice(0, 14).join(' ').slice(0, 900)); };
const send = (method, params = {}) => new Promise(r => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const run = async x => (await Promise.race([send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }), sleep(60000).then(() => ({}))])).result?.result?.value;
await send('Runtime.enable'); await send('Page.enable'); if (args.includes('--shaders')) await send('Page.addScriptToEvaluateOnNewDocument', { source: `for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) { const f = C.prototype.compileShader; C.prototype.compileShader = function (s) { f.call(this, s); if (!this.getShaderParameter(s, this.COMPILE_STATUS)) console.error('shader ' + this.getShaderInfoLog(s).split(String.fromCharCode(10)).join(' ')); }; }` });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
if (out) mkdirSync(out, { recursive: true });
const snap = async n => { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, n + '.png'), Buffer.from(s.result.data, 'base64')); };
let bad = 0;
for (const v of views) {
  errs = []; await send('Page.navigate', { url: 'about:blank' }); await sleep(200); const t0 = Date.now(); await send('Page.navigate', { url: `${site}/dev/sf.html#${v}` }); let ok = false, st;
  while (Date.now() - t0 < 90000) { await sleep(200); st = await run(`window.VIEW && VIEW.state`); if (st === 'ready' || st === 'error') { ok = st === 'ready'; break; } if (st === undefined && errs.some(e => /^uncaught/.test(e))) break; }
  const secs = ((Date.now() - t0) / 1000).toFixed(1); await sleep(2200);
  if (!ok) { bad++; console.log(v, 'did not show', st, errs.join('\n  ')); if (out) await snap(v + '-fail'); continue; }
  const r = await run(`new Promise(done => { const I = NYC.renderer.info; let n = 0; I.autoReset = false; (function step() { I.reset(); NYC.redraw(3); requestAnimationFrame(() => { if (++n < 4) step(); else { const o = { tris: I.render.triangles, calls: I.render.calls, sum: VIEW.S.sf, build: Math.round(VIEW.S.ms.build) }; I.autoReset = true; done(o); } }); })(); })`);
  console.log(v.padEnd(10), `tris ${r?.tris}  calls ${r?.calls}  ${secs} s to the view (build ${r?.build} ms)`, JSON.stringify(r?.sum), errs.length ? '\n  ' + [...new Set(errs)].slice(0, 8).join('\n  ') : 'no console errors'); if (errs.some(e => /^(uncaught|error)/.test(e))) bad++;
  if (opt('--eval')) console.log(v, JSON.stringify(await run(readFileSync(opt('--eval'), 'utf8')), null, 1));
  if (out) { await snap(v); for (const s of shots) { const [n, c] = s.split(':'), q = c.split(',').map(Number); await run(`(() => { const v = VIEW; v.controls.minDistance = 1; v.controls.maxDistance = 1e5; v.controls.minAzimuthAngle = -1/0; v.controls.maxAzimuthAngle = 1/0; v.controls.minPolarAngle = 0; v.controls.maxPolarAngle = 3; v.controls.autoRotate = false; v.cam.position.set(${q.slice(0, 3)}); v.controls.target.set(${q.slice(3, 6)}); v.cam.fov = ${q[6] || 40}; v.cam.updateProjectionMatrix(); v.controls.update(); NYC.redraw(20); })()`); await sleep(1200); await snap(v + '-' + n); } }
}
ws.close(); process.exit(bad ? 1 : 0);
