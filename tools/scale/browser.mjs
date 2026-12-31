// The site served from this folder and a headless browser on it, for the checks in tools/scale. No packages.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { start } from '../perf/chrome.mjs';

export const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function serve(dir = root) {
  const s = createServer((req, res) => {
    const p = normalize(join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '')));
    if (!p.startsWith(normalize(dir)) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(p));
  });
  await new Promise(r => s.listen(0, '127.0.0.1', r)); s.unref();
  return `http://127.0.0.1:${s.address().port}`;
}
// W, H: the screen; phone: a touch screen with two pixels to each. -> { open(url, key), eval(js), shot(file), errs, close() }
export async function browser({ W = 1600, H = 1000, phone = false } = {}) {
  const path = process.env.CHROME || (process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, 'ms-playwright/chromium-1217/chrome-win64/chrome.exe') : '/usr/bin/google-chrome');
  const up = await start(path, ['--headless=new', `--use-angle=${process.env.ANGLE || 'gl'}`, '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--window-size=${W},${H}`]);
  if (!up) throw new Error('no browser');
  const { ws, chrome } = up, pending = new Map(), b = { errs: [] }; let id = 0;
  ws.onmessage = e => {
    const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') b.errs.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 700));
    if (m.method === 'Runtime.consoleAPICalled' && /error|warning/.test(m.params.type)) b.errs.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 1500));
  };
  b.send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  b.eval = async f => { const m = await Promise.race([b.send('Runtime.evaluate', { expression: f, returnByValue: true, awaitPromise: true }), sleep(90000).then(() => ({ late: true }))]); if (m.late) throw new Error('no answer to ' + f.slice(0, 80)); if (m.result?.exceptionDetails) throw new Error(m.result.exceptionDetails.exception?.description || 'error in the page'); return m.result?.result?.value; };
  b.frames = n => b.eval(`new Promise(r => { let n = ${n}; NYC.redraw(n + 1); (function f() { n-- > 0 ? requestAnimationFrame(f) : r(1); })(); })`);
  b.open = async (url, key, wait = 120000) => {
    await b.send('Page.navigate', { url: 'about:blank' }); await sleep(200); b.errs.length = 0; await b.send('Page.navigate', { url });
    for (const t0 = Date.now(); ;) { await sleep(300); const s = await b.eval(`(() => { const v = window.NYC && NYC.views[0]; return !v ? '' : v.state === 'error' ? 'error' : v.state === 'ready' && v.key === '${key}' && !v.mist && !NYC.missing(v) ? 'ready' : ''; })()`).catch(() => ''); if (s === 'ready') break; if (s === 'error' || Date.now() - t0 > wait) throw new Error(`${key} did not open: ${b.errs.join(' | ').slice(0, 1500)}`); }
    await b.frames(20);
  };
  b.shot = async (file, quality = 92) => { const r = await b.send('Page.captureScreenshot', !file || file.endsWith('.png') ? { format: 'png' } : { format: 'jpeg', quality }); const d = Buffer.from(r.result.data, 'base64'); if (file) writeFileSync(file, d); return d; };
  b.close = () => { try { ws.close(); } catch {} chrome.kill(); };
  await b.send('Runtime.enable'); await b.send('Page.enable'); await b.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: phone ? 2 : 1, mobile: phone });
  if (phone) await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  return b;
}
