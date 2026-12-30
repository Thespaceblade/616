#!/usr/bin/env node
// Pictures of the characters, from dev/characters.html in headless Chrome. No packages.
//
//   node tools/look/characters.mjs --out .cache/people "who=hulk&sheet=turn" "who=hulk&view=face"      one picture for each address
//   node tools/look/characters.mjs --out .cache/people --set record                                    a list of them (SETS, below)
//   node tools/look/characters.mjs --keep origin/main      puts that version of the site in .cache/before/, for "Compare" on the page
//   options: --site <folder>   another copy of the site (else this one)     --size 1600x900     --wait 120   seconds a picture may take
//
// Prints what each figure costs, writes costs.json beside the pictures, and fails when a page reports an error.
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { join, extname, normalize, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..')), args = process.argv.slice(2), VALUE = ['--out', '--set', '--keep', '--site', '--size', '--wait'];
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
if (opt('--keep')) {
  const to = join(root, '.cache/before'); rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true });
  const tar = join(root, '.cache/before.tar'); execFileSync('git', ['-C', root, 'archive', '-o', tar, opt('--keep')]); execFileSync('tar', ['-xf', tar, '-C', to]); rmSync(tar);
  for (const f of ['dev/characters.html', 'dev/characters.js']) writeFileSync(join(to, f), readFileSync(join(root, f)));
  console.log('kept ' + opt('--keep') + ' in ' + to); process.exit(0);
}
const site = resolve(opt('--site', root)), out = resolve(opt('--out', join(root, '.cache/people'))), [W, H] = opt('--size', '1600x900').split('x').map(Number), WAIT = +opt('--wait', 120) * 1000; mkdirSync(out, { recursive: true });
const WHO = [...readFileSync(join(root, 'dev/characters.js'), 'utf8').matchAll(/kit\('([\w-]+)'|from\('([\w-]+)'|war\('([\w-]+)'/g)].map(m => m[1] || m[2] || 'cw-' + m[3]).filter(w => !w.endsWith('-')).concat(['casual', 'tailored', 'student', 'crew', 'uniform', 'tactical', 'mj'].map(k => 'civ-' + k), ['heroic', 'average', 'slim', 'heavy', 'stocky', 'female', 'child'].map(k => 'build-' + k), ['mark3', 'mark4', 'mark5'].map(k => 'suit-' + k));
// record: every character from four sides, by day; faces: the bare faces close; lights: a few under each light; poses: the shared poses
const SETS = {
  record: () => WHO.map(w => `who=${w}&sheet=turn&lod=0`),
  faces: () => ['thor', 'loki', 'blackwidow', 'strange', 'wong', 'falcon', 'kingpin', 'docock', 'katebishop', 'hawkeye', 'sentry', 'fury', 'hulk', 'abomination', 'cap', 'civ-casual', 'civ-mj'].map(w => `who=${w}&view=face&lod=-1`),
  lights: () => ['hulk', 'thor', 'civ-tailored', 'spiderman-homecoming'].flatMap(w => ['day', 'grey', 'night', 'fire'].map(l => `who=${w}&light=${l}&lod=0`)),
  poses: () => ['hulk', 'abomination', 'civ-casual', 'cap', 'spiderman-homecoming', 'ironman'].map(w => `who=${w}&sheet=poses&lod=0`),
  lods: () => ['hulk', 'thor', 'civ-casual'].flatMap(w => [0, 1, 2].map(l => `who=${w}&lod=${l}`)),
};
const shots = args.filter((a, i) => !a.startsWith('--') && !VALUE.includes(args[i - 1])).concat(opt('--set') ? opt('--set').split(',').flatMap(s => SETS[s]()) : []);
if (!shots.length) { console.error('Nothing to picture: an address such as "who=hulk&sheet=turn", or --set ' + Object.keys(SETS).join('|')); process.exit(2); }

const sleep = ms => new Promise(r => setTimeout(r, ms)), temp = mkdtempSync(join(tmpdir(), 'people-')); let chrome;
process.on('exit', () => { try { chrome?.kill('SIGKILL'); } catch {} try { rmSync(temp, { recursive: true, force: true }); } catch {} });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer((req, res) => { const p = normalize(join(site, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''))); if (!p.startsWith(site) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(readFileSync(p)); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const home = `http://127.0.0.1:${server.address().port}`;
const path = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find(existsSync); if (!path) { console.error('No Chrome found (set CHROME=...)'); process.exit(2); }
chrome = spawn(path, ['--headless=new', ...(process.env.ANGLE || process.platform === 'darwin' ? [`--use-angle=${process.env.ANGLE || 'metal'}`] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--no-first-run', `--window-size=${W},${H}`, '--remote-debugging-port=0', `--user-data-dir=${temp}`, 'about:blank'], { stdio: 'ignore' });
let tabs; for (let i = 0; i < 150 && !tabs; i++) { await sleep(200); try { tabs = await (await fetch(`http://127.0.0.1:${readFileSync(join(temp, 'DevToolsActivePort'), 'utf8').split('\n')[0]}/json`)).json(); if (!tabs.some(t => t.type === 'page')) tabs = null; } catch {} } if (!tabs) { console.error('Chrome did not start'); process.exit(2); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0, errs = []; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n').slice(0, 3).join(' < ')); if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errs.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' ').split('\n').slice(0, 3).join(' < ').slice(0, 300)); };
const send = (method, params = {}) => Promise.race([new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }), sleep(90000).then(() => ({}))]), ev = async x => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
const rows = []; let bad = 0;
for (const s of shots) {
  errs = []; const t0 = Date.now(); let ok = false; await send('Page.navigate', { url: `${home}/dev/characters.html?ui=0&bench=1&${s}` });
  while (!ok && Date.now() - t0 < WAIT && !errs.some(e => /at buildScene/.test(e))) { await sleep(200); ok = await ev(`(() => { const v = window.VIEW; return !!(v && v.state === 'ready' && !(v.mist && v.mist.veil > .002)); })()`); }
  if (ok) await ev('new Promise(async r => { for (let i = 0; i < 14; i++) await new Promise(q => requestAnimationFrame(q)); r(1); })');
  const c = ok ? JSON.parse(await ev(`JSON.stringify({ ...CHARACTERS.stats(VIEW.S), ms: +LOOK.bench(VIEW.S, VIEW.cam, VIEW.controls.target, VIEW.el.getBoundingClientRect(), 20).toFixed(2), gl: NYC.renderer.getContext().getError() })`) || '{}') : {}; await sleep(150);
  const file = s.replace(/who=|sheet=|view=|light=/g, '').replace(/&?lod=0/, '').replace(/[^\w-]+/g, '_') + '.jpg', shot = (await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 })).result?.data; if (shot) writeFileSync(join(out, file), Buffer.from(shot, 'base64'));
  const e = [...new Set(errs)]; if (!ok || c.gl || e.length) bad++; rows.push({ shot: s, file, ok, ...c, errors: e });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${s.padEnd(44)} ${String(c.tris ?? '').padStart(8)} tris ${String(c.draws ?? '').padStart(3)} draws ${String(c.build ?? '').padStart(6)} ms built ${String(c.ms ?? '').padStart(6)} ms a frame ${e.slice(0, 2).join(' | ')}`);
}
writeFileSync(join(out, 'costs.json'), JSON.stringify(rows, null, 1)); ws.close(); process.exit(bad ? 1 : 0);
