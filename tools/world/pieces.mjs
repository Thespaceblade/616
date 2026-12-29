#!/usr/bin/env node
// Where Battleworld has ground (white) and where it is open (black), read off the scene in headless Chrome as an equirectangular
// picture: what tools/world/pieces.py cuts the pieces of the incursion from. Run both again if scenes/battleworld.js's ground changes.
//   node tools/world/pieces.mjs ground.png        (CHROME=/path/to/chrome if it is not in the usual place)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..'));
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' };
const server = createServer((q, a) => {
  const p = normalize(join(root, decodeURIComponent(q.url.split('?')[0])));
  try { if (!p.startsWith(root)) throw 0; const b = readFileSync(p); a.writeHead(200, { 'content-type': TYPE[extname(p)] || 'application/octet-stream' }); a.end(b); } catch { a.writeHead(404); a.end(); }
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const port = 9900 + Math.random() * 90 | 0, prof = mkdtempSync(join(tmpdir(), 'pieces-')), sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const end = async code => { chrome.kill('SIGKILL'); await sleep(400); rmSync(prof, { recursive: true, force: true }); process.exit(code); };
setTimeout(() => { console.error('timed out'); end(1); }, 60000);
let tabs; while (!tabs) { await sleep(150); try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch {} }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
let id = 0; const wait = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); wait.get(m.id)?.(m.result); wait.delete(m.id); };
const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const run = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
// a large, sharp window, for which the scene paints its ground at full size
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 860, deviceScaleFactor: 2, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/map.html#battleworld` });
while (!(await run(`!!window.NYC && NYC.views[0]?.state === 'ready' && !!NYC.views[0].S?.skin`))) await sleep(100);
await sleep(500);
const url = await run(`(() => {
  const T = THREE, W = 2048, H = 1024, rt = new T.WebGLRenderTarget(W, H), R = NYC.renderer, b = new Uint8Array(W * H * 4);
  const m = new T.ShaderMaterial({ uniforms: NYC.views[0].S.skin, depthTest: false, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: \`
    varying vec2 q; uniform sampler2D near, back; uniform vec3 eye, ax, ay; uniform vec2 span;
    vec2 f(vec3 p, float s){ return vec2(dot(p, ax) * s, dot(p, ay)) * sqrt(2. / max(1. + s * dot(p, eye), .02)); }
    void main(){ float lo = (q.x - .5) * 6.2831853, la = (q.y - .5) * 3.14159265; vec3 p = vec3(sin(lo) * cos(la), sin(la), cos(lo) * cos(la));
      gl_FragColor = vec4(vec3(mix(texture2D(back, f(p, -1.) / span.y * .5 + .5).a, texture2D(near, f(p, 1.) / span.x * .5 + .5).a, smoothstep(.15, .22, dot(p, eye)))), 1.); }\` });
  const s = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); R.setRenderTarget(rt); R.render(s, new T.Camera()); R.readRenderTargetPixels(rt, 0, 0, W, H, b); R.setRenderTarget(null);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), A = x.createImageData(W, H);
  for (let j = 0; j < H; j++) A.data.set(b.subarray((H - 1 - j) * W * 4, (H - j) * W * 4), j * W * 4); x.putImageData(A, 0, 0); return c.toDataURL('image/png'); })()`);
writeFileSync(process.argv[2] || 'ground.png', Buffer.from(url.split(',')[1], 'base64')); await end(0);
