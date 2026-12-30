#!/usr/bin/env node
// Which scenes does a change need tested? Compares two versions of the repo and says which scenes to open, and why.
//
//   node tools/ci/select.mjs                      your branch and uncommitted work against origin/main
//   node tools/ci/select.mjs --base A [--head B]  two commits (no --head: the files as they are now)
//   node tools/ci/select.mjs --full               every scene (the scheduled run, a run by hand, before a release)
//   --only a,b   these scenes     --out plan.json   the plan for the workflow     --github   its outputs for GitHub Actions
//
// Every changed file is put in one of these classes; the change gets the widest of them:
//   none      documentation, screenshots, offline tools: nothing the site loads
//   smoke     the front page and what every page shares but no scene draws (styles, fonts, an event's text): the smoke tests
//   scenes    files of some scenes only (NEED in core/engine.js, the data those files ask for), or a scene's own entry in the
//             registry tables (a new event: NEED, OWN, STUB, EV_LL, TIMES, EVENTS): those scenes, and the smoke tests
//   full      a file every scene loads, engine code outside the tables, the checks themselves, or a file it cannot place
// When anything goes wrong on the way the answer is full, never less.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as R from './registry.mjs';

// Always opened when anything the site loads has changed: the globe, one New York scene (city, districts, figures, night
// lighting) and the front page. A scene that is not on the map is opened as page:<file>, for its uncaught errors only.
export const SMOKE = ['world', 'liberty', 'page:index.html'];
const RUNNERS = 10, SHARE = 360;   // at most ten runners, each with about six minutes of scenes

// A new or changed event's words are drawn by the page, not by the scene.
const WORDS = new Set(['year', 'title', 'place', 'boro', 'film', 'rel', 'text', 'after', 'credit', 'y']);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// key -> 'added' | 'removed' | 'edited' between two versions of a table
function changes(a, b) {
  const A = new Map(a instanceof Map ? a : Object.entries(a)), B = new Map(b instanceof Map ? b : Object.entries(b)), out = new Map();
  for (const [k, v] of B) if (!A.has(k)) out.set(k, 'added'); else if (!same(A.get(k), v)) out.set(k, 'edited');
  for (const k of A.keys()) if (!B.has(k)) out.set(k, 'removed');
  return out;
}

// files: [{ status: 'A' | 'M' | 'D', path }]. base, head: { read, list } (registry.mjs folder).
export function select({ files, base, head }) {
  const now = R.discover(head), was = R.discover(base), notes = [], picked = new Set(), classes = new Set(), raised = [];
  let registry = null;
  const say = (path, kind, why, keys = []) => { notes.push({ path, kind, why, keys }); classes.add(kind); keys.forEach(k => picked.add(k)); };
  const both = [now, was], known = k => both.some(g => g.at[k] || k in g.need);
  const register = kind => { registry = registry === 'behavioral' || kind === 'behavioral' ? 'behavioral' : registry === 'edited' || kind === 'edited' ? 'edited' : 'additive'; };

  // Who loads this file, before or after the change: 'all', or a list of scenes.
  const loads = [R.loader(head, now), R.loader(base, was)];
  const users = path => { const by = loads.map(f => f(path)); return by.includes('all') ? 'all' : [...new Set(by.flat())]; };
  const asked = new Map(), asks = p => { if (!asked.has(p)) asked.set(p, R.asks(head.read(p) || '')); return asked.get(p); };
  const devPages = path => now.dev.filter(p => p === path || R.scriptsOf(head.read(p)).includes(path) || asks(p).some(r => r.test(path)));
  const pagesOf = path => devPages(path).map(p => Object.keys(now.at).find(k => now.at[k] === p) || 'page:' + p);

  // The entries of a registry table that changed, as scenes to open. Anything that is no scene's own entry counts as engine code.
  function tables(path, list, restSame, words = new Map()) {
    if (!restSame) { register('behavioral'); say(path, 'full', 'code outside the registry tables changed'); return; }
    const kinds = new Map(); for (const [k, v] of list.flatMap(m => [...m])) kinds.set(k, kinds.has(k) && kinds.get(k) !== v ? 'edited' : v);
    const odd = [...kinds.keys()].filter(k => !known(k));
    if (odd.length) { register('behavioral'); say(path, 'full', `entries that belong to no scene changed: ${odd.join(', ')}`); return; }
    // A scene new to the site is an addition, whatever table it is in; everything else is an edit.
    const fresh = k => kinds.get(k) === 'added' && !(k in was.at) && !(k in was.need);
    for (const k of kinds.keys()) register(fresh(k) ? 'additive' : 'edited');
    const open = [...kinds.keys()].filter(k => now.at[k]);
    if (kinds.size) say(path, open.length ? 'scenes' : 'smoke', [...kinds].map(([k, v]) => `${k} ${v}${now.nowhere.includes(k) ? ' (no event and no page in dev/ opens it, so nothing tests it yet)' : ''}`).join(', '), open);
    if (words.size) say(path, 'smoke', `words, places or films only: ${[...words.keys()].join(', ')}`);
    if (!kinds.size && !words.size) say(path, 'smoke', 'comments or order only');
  }

  for (const { path, status } of files) {
    const image = /\.(png|jpe?g|webp|avif|gif|svg|ico)$/i.test(path);
    if (/\.md$|(^|\/)LICENSES?(\.\w+)?$|OFL\.txt$|^\.git(ignore|attributes)$/i.test(path) || path.startsWith('.github/images/')) { say(path, 'none', 'documentation or screenshots'); continue; }
    if (path === 'tools/perf/budget.json') {
      const [a, b] = [base, head].map(s => JSON.parse(s.read(path) || '{"scenes":{}}').scenes), keys = [...changes(a, b)].filter(([k]) => now.at[k]).map(([k]) => k);
      const flat = o => Object.fromEntries(Object.entries(o || {}).flatMap(([f, v]) => f === 'phone' ? Object.entries(flat(v)).map(([g, n]) => ['phone ' + g, n]) : f === 'views' ? Object.entries(v).flatMap(([w, c]) => Object.entries(c).map(([g, n]) => [`${w} ${g}`, n])) : [[f, v]]));
      for (const k of keys) for (const env in b[k] || {}) { const was = flat(a[k]?.[env]), now = flat(b[k][env]); for (const f in now) if (was[f] != null && now[f] > was[f]) raised.push(`${k} (${env}) ${f} ${was[f]} -> ${now[f]}`); }
      say(path, keys.length ? 'scenes' : 'none', keys.length ? 'their budgets changed' : 'no scene\'s budget changed', keys); continue;
    }
    if (/^tools\/(ci|perf)\//.test(path) || path === '.github/workflows/perf-budget.yml') { say(path, 'full', 'the checks themselves'); continue; }
    if (path.startsWith('tools/') || path.startsWith('.github/')) { say(path, 'none', 'offline tools and other workflows: nothing the site loads'); continue; }
    if (status === 'M' && [R.ENGINE, R.LOOK, R.DATA].includes(path)) {
      let a, b; const read = { [R.ENGINE]: R.engine, [R.LOOK]: R.look, [R.DATA]: R.data }[path];
      try { a = read(base.read(path)); b = read(head.read(path)); } catch (e) { register('behavioral'); say(path, 'full', `its tables could not be read (${e.message})`); continue; }
      if (path === R.ENGINE) {
        if (!same(a.KIT, b.KIT)) { register('behavioral'); say(path, 'full', 'the figure kit every scene loads changed'); continue; }
        const set = l => Object.fromEntries(l.map(k => [k, 1]));
        tables(path, [changes(a.NEED, b.NEED), changes(set(a.OWN), set(b.OWN)), changes(a.STUB, b.STUB), changes(a.EV_LL, b.EV_LL)], a.rest === b.rest);
      } else if (path === R.LOOK) tables(path, [changes(a.TIMES, b.TIMES)], a.rest === b.rest);
      else {
        const by = l => Object.fromEntries(l.map(e => [e.id, e])), A = by(a.EVENTS), B = by(b.EVENTS), scenes = new Map(), words = new Map([...changes(a.PLACES, b.PLACES), ...changes(a.FILMS, b.FILMS)]);
        for (const [k, v] of changes(A, B)) (v === 'edited' && [...changes(A[k], B[k]).keys()].every(f => WORDS.has(f)) ? words : scenes).set(k, v);
        tables(path, [scenes], a.rest === b.rest, words);
      }
      continue;
    }
    if ([base, head].every(side => R.pageOnly(path, side.read(path)))) { say(path, 'smoke', 'draws the page round the scenes, never a scene'); continue; }
    const by = users(path);
    if (by === 'all') { say(path, 'full', 'every scene loads it'); continue; }
    if (path === R.MAP) { say(path, 'full', 'the page every scene opens on'); continue; }
    const open = by.filter(k => now.at[k]), dev = open.length ? [] : pagesOf(path);
    if (open.length) { say(path, 'scenes', status === 'D' ? 'deleted, and these scenes loaded it' : 'these scenes load it', open); continue; }
    if (dev.length) { say(path, 'scenes', 'only pages in dev/ load it', dev); continue; }
    if (path === R.FRONT || R.scriptsOf(head.read(R.FRONT)).includes(path)) { say(path, 'smoke', 'the front page only'); continue; }
    if (now.reel.some(k => (now.need[k] || []).includes(path))) { say(path, 'smoke', 'a scene of the front page\'s window'); continue; }
    if (/^(pages\/.*\.css|vendor\/fonts\/.*)$/.test(path)) { say(path, 'smoke', 'styles and fonts, the same for every scene'); continue; }
    if (path === 'staticwebapp.config.json') { say(path, 'smoke', 'hosting: no scene test reads it'); continue; }
    if (path.startsWith('assets/') && image) { say(path, 'none', 'an icon or a share picture: no script asks for it'); continue; }
    if (path.startsWith('dev/') && status === 'D') { say(path, 'none', 'a page that was in dev/ only'); continue; }
    say(path, 'full', 'cannot tell who loads it');
  }
  const scope = ['full', 'scenes', 'smoke', 'none'].find(c => classes.has(c)) || 'none';
  const order = [...now.scenes, ...now.dev.map(p => 'page:' + p), 'page:index.html'];
  const want = scope === 'full' ? new Set([...now.scenes, ...picked, ...SMOKE]) : scope === 'none' ? new Set() : new Set([...picked, ...SMOKE]);
  return { scope, registry, keys: order.filter(k => want.has(k)), notes, raised };
}

// Runners for these scenes: by how long each took on GitHub before (wall in budget.json; run.mjs --shard shares them the same way).
export function runners(keys, wall = {}) { return Math.min(RUNNERS, keys.length, Math.ceil(keys.reduce((s, k) => s + (wall[k] || 180), 0) / SHARE)); }

// ---------- git and the command line
const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..'));
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
// The files of a commit. The code is read in one go: one git for each of a hundred files takes seconds.
export function commit(ref) {
  const all = git('ls-tree', '-r', '--name-only', '-z', ref).split('\0').filter(Boolean), had = new Map();
  const code = all.filter(p => /^((core|city|scenes|districts|pages|dev)\/.*\.m?js|(dev\/)?[^/]*\.html|tools\/perf\/budget\.json)$/.test(p) && !p.includes('\n'));
  const out = execFileSync('git', ['cat-file', '--batch'], { cwd: root, input: code.map(p => `${ref}:${p}\n`).join(''), maxBuffer: 1 << 28 });
  let i = 0; for (const p of code) { const n = out.indexOf(10, i), size = +out.toString('utf8', i, n).split(' ')[2]; had.set(p, out.toString('utf8', n + 1, n + 1 + size)); i = n + 2 + size; }
  return { read: p => had.get(p) ?? null, list: dir => all.filter(p => p.startsWith(dir + '/') && !p.slice(dir.length + 1).includes('/')) };
}
export function changed(base, head) {
  const list = s => { const f = s.split('\0'), out = []; for (let i = 0; i + 1 < f.length; i += 2) out.push({ status: f[i][0] === 'A' || f[i][0] === 'D' ? f[i][0] : 'M', path: f[i + 1] }); return out; };
  const files = list(git('diff', '--name-status', '--no-renames', '-z', base, ...(head ? [head] : [])));
  if (!head) for (const p of git('ls-files', '--others', '--exclude-standard', '-z').split('\0')) if (p) files.push({ status: 'A', path: p });
  return files;
}
export const everything = why => {
  const d = R.discover(R.folder(root));
  return { scope: 'full', registry: null, keys: [...new Set([...d.scenes, ...SMOKE])], notes: [{ path: '-', kind: 'full', why, keys: [] }], raised: [] };
};

function main() {
  const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
  let plan;
  try {
    if (opt('--only')) plan = { ...everything('asked for by name'), scope: 'scenes', keys: opt('--only').split(/[\s,]+/).filter(Boolean) };
    else if (args.includes('--full')) plan = everything('the full suite was asked for');
    else {
      const head = opt('--head'), base = opt('--base') || git('merge-base', 'origin/main', head || 'HEAD').trim();
      plan = select({ files: changed(base, head), base: commit(base), head: head ? commit(head) : R.folder(root) });
    }
  } catch (e) { plan = everything(`the change could not be worked out (${e.message.split('\n')[0]})`); }
  const wall = JSON.parse(readFileSync(join(root, 'tools/perf/budget.json'), 'utf8')).wall;
  plan.runners = runners(plan.keys, wall);
  const lines = [`**${{ full: 'Full suite', scenes: 'Affected scenes and smoke tests', smoke: 'Smoke tests', none: 'No scene tests needed' }[plan.scope]}**: ${plan.keys.length} to open on ${plan.runners} runner${plan.runners === 1 ? '' : 's'}` +
    (plan.registry ? `. Scene registry: ${{ additive: 'new entries only', edited: 'entries of existing scenes changed', behavioral: 'engine behavior changed too' }[plan.registry]}.` : ''), '',
    plan.keys.length ? plan.keys.join(' ') : '', '', '| File | Needs | Why |', '| --- | --- | --- |',
    ...plan.notes.filter(n => n.kind !== 'none').slice(0, 200).map(n => `| ${n.path} | ${n.kind}${n.keys.length ? ': ' + n.keys.join(' ') : ''} | ${n.why} |`)];
  const quiet = plan.notes.filter(n => n.kind === 'none').length; if (quiet) lines.push(`| ${quiet} other file${quiet > 1 ? 's' : ''} | none | documentation, screenshots or offline tools |`);
  if (plan.raised.length) lines.push('', '**This change raises budgets.** Say why in the pull request:', ...plan.raised.map(r => '- ' + r));
  console.log(lines.join('\n'));
  if (opt('--out')) writeFileSync(opt('--out'), JSON.stringify(plan, null, 1));
  if (args.includes('--github')) {
    appendFileSync(process.env.GITHUB_OUTPUT, `scope=${plan.scope}\nkeys=${plan.keys.join(' ')}\nrunners=${plan.runners}\nshards=${JSON.stringify(Array.from({ length: plan.runners }, (_, i) => i + 1))}\n`);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
    for (const r of plan.raised) console.log(`::warning title=Budget raised::${r}`);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
