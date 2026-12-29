#!/usr/bin/env node
// data/earth-medal.webp: the Earth in the front page's round window. It is the map's globe itself (core/world.js), pictured
// in headless Chrome just as the swoop first shows it, with its gilt rim and nothing round it. Run it again whenever the
// globe's look or its opening view changes, or the click on the window will show a change of Earth.
//   node tools/world/medal.mjs        (CHROME=/path/to/chrome if it is not in the usual place)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..')), SIZE = 1100, RIM = 1.03;   // RIM: EARTH_RIM in pages/ui.js
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' };
const server = createServer((q, a) => {
  const p = normalize(join(root, decodeURIComponent(q.url.split('?')[0])));
  try { if (!p.startsWith(root)) throw 0; const b = readFileSync(p); a.writeHead(200, { 'content-type': TYPE[extname(p)] || 'application/octet-stream' }); a.end(b); } catch { a.writeHead(404); a.end(); }
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const port = 9900 + Math.random() * 90 | 0, prof = mkdtempSync(join(tmpdir(), 'medal-')), sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const end = async code => { chrome.kill('SIGKILL'); await sleep(400); rmSync(prof, { recursive: true, force: true }); process.exit(code); };
setTimeout(() => { console.error('timed out'); end(1); }, 60000);
let tabs; while (!tabs) { await sleep(150); try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
let id = 0; const wait = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); wait.get(m.id)?.(m.result); wait.delete(m.id); };
const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
// The window is tall for its width so that the globe stands as far off as it does in the medallion on a page of common size.
await send('Emulation.setDeviceMetricsOverride', { width: SIZE + 40, height: Math.round(SIZE / 2 / RIM / 188 * 960), deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/map.html` });
while (!(await run(`!!window.NYC && NYC.views[0]?.state === 'ready'`))) await sleep(100);
await sleep(1500);
const url = await run(`(async () => {
  const v = NYC.views[0], b = v.el.getBoundingClientRect(), x = Math.round(b.left + b.width / 2), y = Math.round(b.top + b.height / 2), S = ${SIZE}, r = S / 2 / ${RIM};
  NYC.swoop(v, { x, y, r }, { dur: 1e9, each: () => ({ x, y, r: S / 2 - .5 }) }); await new Promise(r => setTimeout(r, 600));
  const all = await NYC.picture(v.el), c = document.createElement('canvas'); c.width = c.height = S;
  c.getContext('2d').drawImage(all, S / 2 - (x - b.left), S / 2 - (y - b.top));
  return c.toDataURL('image/webp', .93); })()`);
const out = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(join(root, 'data/earth-medal.webp'), out);
console.log('data/earth-medal.webp', SIZE + ' px', (out.length / 1024).toFixed(0) + ' KB'); await end(0);
