#!/usr/bin/env node
// Visual check: photographs scenes from the same few angles in headless Chrome and measures what goes wrong by eye:
// how much of the picture is next to burnt out or lost in black. No packages.
//
//   node tools/look/run.mjs kitchen ultron            these scenes (none named: all of them)
//   node tools/look/run.mjs londonBridge.river        a London scene from another of the places it can be seen from (scenes/london.js spots)
//   node tools/look/run.mjs kitchen --before main     the same angles on another branch, tag or commit, side by side
//   options: --angles home,left    some of the angles   --out <folder>   (else .cache/look)
//            --q '&look=lite'      added to the address --jobs 2          browsers at once
//            --wait 300        seconds a scene may take to open (60): a busy machine is slow, not broken
//            --time                milliseconds a frame takes, GPU included (use --jobs 1 on a quiet machine)
//
// Writes the pictures, numbers.json and index.html (the pictures in pairs, worst first). Never fails a build: it is for looking.
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { join, extname, normalize, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..'));
const args = process.argv.slice(2), VALUE = ['--before', '--angles', '--out', '--q', '--jobs', '--wait'];
const flag = n => args.includes(n), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const DC = ['dcmonument', 'dcwhitehouse', 'dchains'];      // on their own page, dev/dc.html
const ALL = ['rebirth', 'expo', 'harlem', 'times', 'battle', 'ultron', 'leipzig', 'londonGreenwich', 'londonBridge', 'londonCamden', 'sfCalifornia', 'sfLombard', 'sfBuenaVista', 'veniceRialto', 'triskelion', 'sanctum', 'ferry', 'coney', 'village', 'heist', 'grc', 'reveal', 'bridge', 'liberty', 'rockefeller', 'gargantos', 'josie', 'kitchen', 'void', 'dodc', 'roosevelt', 'incursion', 'battleworld', 'valkyrie', 'hydraTrain', 'hydraFactory', 'monaco', 'randys', 'caveescape', 'malibuFlight', 'starkroof', ...DC];
const named = args.filter((a, i) => !a.startsWith('--') && !VALUE.includes(args[i - 1])), scenes = named.length ? named : ALL;
// turn and tilt in radians from the scene's own opening view, dist times its distance
const ANGLES = { home: {}, left: { turn: -.45 }, right: { turn: .45 }, close: { dist: .6 } };
const angles = opt('--angles', Object.keys(ANGLES).join()).split(',');
for (const a of angles) if (!ANGLES[a]) { console.error(`No angle "${a}": ${Object.keys(ANGLES).join(', ')}`); process.exit(2); }
const out = resolve(opt('--out', join(root, '.cache/look'))), before = opt('--before'), jobs = Math.max(1, +opt('--jobs', 2)), W = 1600, H = 1000, WAIT = +opt('--wait', 60) * 1000;
mkdirSync(out, { recursive: true });

const temp = mkdtempSync(join(tmpdir(), 'look-')), children = new Set();
process.on('exit', () => {
  for (const c of children) try { c.kill('SIGKILL'); } catch {}
  for (let i = 0; i < 30 && existsSync(temp); i++) { try { rmSync(temp, { recursive: true, force: true }); } catch {} if (existsSync(temp)) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); }
});
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- the site, and the other version of it
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.bin': 'application/octet-stream', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = dir => new Promise(done => {
  const s = createServer((req, res) => {
    const p = normalize(join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '')));
    if (!p.startsWith(dir) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(p));
  });
  s.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${s.address().port}`));
});
const sites = [['now', await serve(root)]];
if (before) {
  const dir = join(temp, 'before'), tar = join(temp, 'before.tar'); mkdirSync(dir);
  execFileSync('git', ['-C', root, 'archive', '-o', tar, before]); execFileSync('tar', ['-xf', tar, '-C', dir]);
  sites.unshift(['before', await serve(dir)]);
}

// ---------- a browser
const chromePath = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
if (!chromePath) { console.error('No Chrome found (set CHROME=...)'); process.exit(2); }
async function browser() {
  const prof = mkdtempSync(join(temp, 'chrome-'));
  const chrome = spawn(chromePath, ['--headless=new', ...(process.env.ANGLE || process.platform === 'darwin' ? [`--use-angle=${process.env.ANGLE || 'metal'}`] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    `--window-size=${W},${H}`, '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' }); children.add(chrome);
  let tabs; for (let i = 0; i < 100 && !tabs; i++) { await sleep(200); try { const port = readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (!tabs.some(t => t.type === 'page')) tabs = null; } catch {} }
  if (!tabs) throw new Error('Chrome did not start');
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pending = new Map(), b = { errs: [] };
  ws.onmessage = e => {
    const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') b.errs.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0].slice(0, 200));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') b.errs.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' ').split('\n')[0].slice(0, 200));
  };
  b.send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  b.eval = async f => (await Promise.race([b.send('Runtime.evaluate', { expression: f, returnByValue: true, awaitPromise: true }), sleep(60000).then(() => ({}))])).result?.result?.value;
  b.close = () => { ws.close(); chrome.kill(); children.delete(chrome); };
  await b.send('Runtime.enable'); await b.send('Page.enable'); await b.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  return b;
}

// ---------- in the page
const HIDE = `(() => { const s = document.createElement('style'); s.textContent = '*{transition:none!important}body>*:not(canvas):not(.stage):not(main),.labels,.load,.ctl,.sheet,.panel,.strip,nav,header,footer,aside{opacity:0!important}canvas{opacity:1!important}'; document.head.append(s); })()`;
const aim = (a, time) => `new Promise(async done => {
  const a = ${JSON.stringify(a)}, v = NYC.views[0], frames = async n => { for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(r)); };
  v.cam.position.copy(v.home.p); v.controls.target.copy(v.home.t); v.cam.fov = v.home.fov; v.cam.updateProjectionMatrix(); v.controls.autoRotate = false; v.swing = 0; v.fly = null; v.hold = true;
  const d = v.cam.position.clone().sub(v.controls.target), s = new THREE.Spherical().setFromVector3(d); s.radius *= a.dist || 1; s.theta += a.turn || 0; v.cam.position.copy(v.controls.target).add(d.setFromSpherical(s));
  if (NYC.redraw) NYC.redraw(); await frames(12);
  let ms; if (${time}) { const r = v.el.getBoundingClientRect(); LOOK.bench(v.S, v.cam, v.controls.target, r, 10); ms = +LOOK.bench(v.S, v.cam, v.controls.target, r, 40).toFixed(2); await frames(4); }
  done(JSON.stringify({ ms, gl: NYC.renderer.getContext().getError(), box: (({ left, top, width, height }) => ({ x: left, y: Math.max(0, top), width, height: Math.min(innerHeight, top + height) - Math.max(0, top) }))(v.el.getBoundingClientRect()) })); })`;
// Shares of the picture, in per cent: white is next to burnt out (paper and brighter), black holds nothing at all.
const measure = b64 => `new Promise(done => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = 400; c.height = 250; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, 400, 250);
  const p = g.getImageData(0, 0, 400, 250).data; let w = 0, b = 0, m = 0; for (let k = 0; k < p.length; k += 4) { const lo = Math.min(p[k], p[k + 1], p[k + 2]), hi = Math.max(p[k], p[k + 1], p[k + 2]); if (lo > 239) w++; if (hi < 6) b++; m += .2126 * p[k] + .7152 * p[k + 1] + .0722 * p[k + 2]; }
  const n = p.length / 4; done(JSON.stringify({ white: +(w / n * 100).toFixed(1), black: +(b / n * 100).toFixed(1), mean: Math.round(m / n) })); }; i.src = 'data:image/jpeg;base64,${b64}'; })`;

const results = [], queue = scenes.flatMap(key => sites.map(([when, site]) => ({ key, when, site })));
async function worker() {
  const b = await browser();
  for (let job; job = queue.shift();) {
    const { key, when, site } = job, [scene, spot] = key.split('.'), page = DC.includes(key) ? 'dev/dc.html' : 'map.html', t0 = Date.now(); let ok = false;
    if (when === 'before' && (await fetch(`${site}/${page}`)).status !== 200) { console.log(`${key.padEnd(13)} before not there`); continue; }
    await b.send('Page.navigate', { url: 'about:blank' }); await sleep(200); b.errs.length = 0;
    // the standing point is asked for as London's own page does: LONDON.spot, set as soon as districts/london.js has made LONDON
    const trap = spot && (await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(window, 'LONDON', { configurable: true, set(v) { v.spot = ${JSON.stringify(spot)}; Object.defineProperty(window, 'LONDON', { value: v, writable: true, configurable: true }); } });` })).result.identifier;
    await b.send('Page.navigate', { url: `${site}/${page}?bench=1${opt('--q', '')}#${scene}` });
    while (!ok && Date.now() - t0 < WAIT) { await sleep(250); ok = await b.eval(`(() => { const v = window.NYC && NYC.views[0]; return !!(v && v.state === 'ready' && v.key === '${scene}'); })()`); }
    if (trap) await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: trap });
    if (!ok) { results.push({ key, when, fail: b.errs[0] || `did not open in ${WAIT / 1000} s` }); console.log(`${key.padEnd(13)} ${when.padEnd(6)} FAILED ${b.errs[0] || `did not open in ${WAIT / 1000} s`}`); continue; }
    // a place beyond New York opens out of cloud: wait until it has parted
    for (const t1 = Date.now(); Date.now() - t1 < 45000 && await b.eval(`(() => { const m = NYC.views[0].mist; return !!(m && m.veil > .002); })()`);) await sleep(250);
    // and the first picture is of the whole view: the rest of the city in, everything joined (engine.js missing)
    for (const t1 = Date.now(); Date.now() - t1 < 90000 && await b.eval(`(() => { const v = NYC.views[0]; return !!(NYC.missing && NYC.missing(v)); })()`);) await sleep(250);
    await sleep(1800); await b.eval(HIDE);
    for (const angle of angles) {
      const r = JSON.parse(await b.eval(aim(ANGLES[angle], flag('--time'))) || '{"gl":"no answer","box":{"x":0,"y":0,"width":1600,"height":1000}}');
      const shot = (await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 90, clip: { ...r.box, scale: 1 } })).result.data, file = `${key}-${angle}${when === 'before' ? '-before' : ''}.jpg`;
      writeFileSync(join(out, file), Buffer.from(shot, 'base64')); const m = JSON.parse(await b.eval(measure(shot)));
      delete r.box; results.push({ key, angle, when, file, ...m, ...r, errs: [...new Set(b.errs)].slice(0, 3) });
      console.log(`${key.padEnd(13)} ${angle.padEnd(6)} ${when.padEnd(6)} white ${String(m.white).padStart(5)}%  black ${String(m.black).padStart(5)}%  mean ${String(m.mean).padStart(3)}${r.ms ? `  ${r.ms} ms` : ''}${r.gl ? `  GL error ${r.gl}` : ''}${b.errs.length ? '  ' + b.errs[0] : ''}`);
    }
  }
  b.close();
}
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, worker));

// ---------- the page to look at
const now = results.filter(r => r.when === 'now' && r.file).sort((a, b) => b.white + b.black - a.white - a.black);
const cell = r => r ? `<figure><img loading="lazy" src="${r.file}"><figcaption>${r.when} · white ${r.white}% · black ${r.black}% · mean ${r.mean}${r.ms ? ` · ${r.ms} ms` : ''}</figcaption></figure>` : '';
writeFileSync(join(out, 'numbers.json'), JSON.stringify(results, null, 1));
writeFileSync(join(out, 'index.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Visual check</title><style>body{font:14px system-ui;margin:20px;background:#17191c;color:#e8e8e6}section{display:grid;grid-template-columns:repeat(${sites.length},1fr);gap:8px;margin-bottom:26px}h2{grid-column:1/-1;margin:0;font-size:16px}figure{margin:0}img{width:100%;display:block}figcaption{padding:4px 0;color:#a9adb2}</style><h1>Visual check</h1>`
  + now.map(r => `<section><h2>${r.key} · ${r.angle}</h2>${cell(results.find(q => q.when === 'before' && q.key === r.key && q.angle === r.angle))}${cell(r)}</section>`).join('\n'));
console.log(`\n${join(out, 'index.html')}`);
process.exit(results.some(r => r.fail) ? 1 : 0);
