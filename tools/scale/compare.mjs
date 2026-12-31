#!/usr/bin/env node
// Do scenes that do not use core/scale.js still come out as they did? Each is opened on another version of the site twice (what differs
// between those two is noise: drifting smoke, flicker) and on this one once, from the same place, and the pictures are compared.
//   node tools/scale/compare.mjs [--with origin/main] [--now HEAD] [--out <folder>] [--q '&look=lite'] [--time] battle kitchen asgard@dev/asgard.html ...
// --now: the version to judge, a commit; left out, the files as they are in this folder. scene@page: one that is not on the map. --time: also ms a frame and the longest frame, which want the machine to themselves.
// For each scene: share of the picture that differs by more than one step of 256, the largest difference, draw calls, triangles,
// programs, seconds to the first picture, ms a frame, the longest frame (ms) while the view turns there and back. Writes the pictures and numbers.json.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { serve, browser, root, sleep } from './browser.mjs';

const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const ref = opt('--with', 'origin/main'), mine = opt('--now', ''), out = resolve(opt('--out', join(root, '.cache/compare'))), extra = opt('--q', ''), time = args.includes('--time'), scenes = args.filter(a => a !== '--time');
mkdirSync(out, { recursive: true });
const temp = mkdtempSync(join(tmpdir(), 'compare-')), take = (ref, name) => { mkdirSync(join(temp, name)); execFileSync('git', ['-C', root, 'archive', '-o', join(temp, name + '.tar'), ref]); execFileSync('tar', ['-xf', name + '.tar', '-C', name], { cwd: temp }); return join(temp, name); };
const old = take(ref, 'old'), now = mine ? take(mine, 'now') : root;
const sites = [['was', await serve(old)], ['again', await serve(old)], ['now', await serve(now)]], rows = [];
const HIDE = `(() => { const s = document.createElement('style'); s.textContent = '*{transition:none!important}body>*:not(canvas):not(.stage):not(main),.labels,.load,.ctl,.sheet,.panel,.strip,nav,header,footer,aside{opacity:0!important}canvas{opacity:1!important}'; document.head.append(s); })()`;
const STAND = `(async () => { const time = ${time}; const v = NYC.views[0], i = NYC.renderer.info; v.controls.autoRotate = false; v.swing = 0; v.fly = null; v.hold = true; v.cam.position.copy(v.home.p); v.controls.target.copy(v.home.t); v.cam.fov = v.home.fov; v.cam.updateProjectionMatrix(); NYC.redraw(20);
  for (let n = 0; n < 30; n++) await new Promise(r => requestAnimationFrame(r));
  const box = v.el.getBoundingClientRect(), ms = []; i.autoReset = false; i.reset(); LOOK.render(NYC.renderer, v.S, v.cam, v.controls.target, box); const calls = i.render.calls, tris = i.render.triangles; i.autoReset = true;
  let worst = 0; const S = v.S, warp = S._warp ? S._warp.children.filter(o => o.visible).length : 0; let spots = 0; S.scene.traverse(o => { if (o.isSpotLight && o.castShadow) spots++; });
  if (time) { LOOK.bench(v.S, v.cam, v.controls.target, box, 10); for (let n = 0; n < 3; n++) ms.push(LOOK.bench(v.S, v.cam, v.controls.target, box, 40));
  let last = 0; const d = v.cam.position.clone().sub(v.controls.target), s = new THREE.Spherical().setFromVector3(d), th = s.theta; for (let n = 0; n < 150; n++) { const t = await new Promise(r => requestAnimationFrame(r)); if (n > 5) worst = Math.max(worst, t - last); last = t; s.theta = th + Math.sin(n / 150 * Math.PI * 2) * .3; v.cam.position.copy(v.controls.target).add(d.setFromSpherical(s)); NYC.redraw(2); } }
  v.cam.position.copy(v.home.p); NYC.redraw(8); for (let n = 0; n < 12; n++) await new Promise(r => requestAnimationFrame(r));
  return JSON.stringify({ calls, tris, programs: i.programs.length, warp, spots, ms: time ? +Math.min(...ms).toFixed(2) : undefined, worst: time ? +worst.toFixed(1) : undefined, gl: NYC.renderer.getContext().getError(), level: LOOK.level }); })()`;
const DIFF = (a, b) => `(async () => { const get = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
  const p = await get('${a}'), q = await get('${b}'); let n = 0, m = 0, sum = 0; for (let k = 0; k < p.length; k += 4) { const d = Math.max(Math.abs(p[k] - q[k]), Math.abs(p[k + 1] - q[k + 1]), Math.abs(p[k + 2] - q[k + 2])); if (d > 1) n++; if (d > m) m = d; sum += d; } return JSON.stringify({ share: +(n / p.length * 400).toFixed(3), max: m, mean: +(sum / p.length * 4).toFixed(4) }); })()`;
for (const name of scenes) {
  const [key, page = "map.html"] = name.split("@"), shots = {}, row = { key };
  for (const [when, site] of sites) {
    const b = await browser(); await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `{ let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }` });
    try {
      const t0 = Date.now(); await b.open(`${site}/${page}?bench=1${extra}#${key}`, key, 120000); const secs = (Date.now() - t0) / 1000; await sleep(2500); await b.eval(HIDE);
      row[when] = { ...JSON.parse(await b.eval(STAND)), secs: +secs.toFixed(1), errs: [...new Set(b.errs)].filter(e => !e.startsWith('warning')).slice(0, 2) };
      shots[when] = (await b.shot(join(out, `${key}-${when}.png`))).toString('base64');
      if (when === 'now' && shots.was) { row.noise = shots.again ? JSON.parse(await b.eval(DIFF(shots.was, shots.again))) : null; row.change = JSON.parse(await b.eval(DIFF(shots.was, shots.now))); }
    } catch (e) { row[when] = { fail: String(e.message).slice(0, 300) }; }
    b.close(); if (row[when].fail) break; await sleep(300);
  }
  rows.push(row); console.log(JSON.stringify(row)); writeFileSync(join(out, 'numbers.json'), JSON.stringify(rows, null, 1));
}
try { rmSync(temp, { recursive: true, force: true }); } catch {}
process.exit(0);
