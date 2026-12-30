// What the site says about its own scenes, read from its source files without running the site: which scenes there are, which
// files each one loads, and where each is opened. Nothing here is a list to keep up by hand: a scene that is registered in
// core/engine.js and has an event in pages/data.js (or a page of its own in dev/) is found.
//
// `read` below is always a function path -> text, or null where there is no such file, so that the same code reads a folder
// or any commit (select.mjs).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

export const ENGINE = 'core/engine.js', LOOK = 'core/look.js', DATA = 'pages/data.js', MAP = 'map.html', FRONT = 'index.html';

export const folder = root => ({
  read: p => existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null,
  list: dir => existsSync(join(root, dir)) ? readdirSync(join(root, dir)).map(n => dir + '/' + n) : [],
});

// ---------- tables written as plain literals
// The end of the bracketed literal that opens at i, past strings and comments. out(text) gets the code between those.
function past(src, i, out = () => {}) {
  let depth = 0;
  while (i < src.length) {
    const c = src[i];
    if (src.startsWith('//', i)) { const n = src.indexOf('\n', i); i = n < 0 ? src.length : n; continue; }
    if (src.startsWith('/*', i)) { const n = src.indexOf('*/', i); if (n < 0) break; i = n + 2; continue; }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1; while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1;
      out(src.slice(i, j + 1), true, depth); i = j + 1; continue;
    }
    if ('[{('.includes(c)) depth++;
    if (']})'.includes(c)) depth--;
    out(c, false, depth); i++;
    if (depth === 0) return i;
  }
  throw new Error('a table that does not end');
}
// `const NAME = {...}` or `window.NAME = [...]`: where it is, and its text without comments. Only data is allowed in it (no
// calls, no functions), so that a change inside it cannot change what the engine does with the rest.
function table(src, name, loose) {
  const m = new RegExp(`^[ \\t]*(?:const |window\\.)${name} = (?=[[{])`, 'm').exec(src);
  if (!m) throw new Error('no table ' + name);
  const from = m.index + m[0].length; let text = '', code = '';
  const to = past(src, from, (t, quoted) => { text += t; if (!quoted) code += t; });
  const plain = !/[^\w\s[\]{}:,.*/+$-]/.test(code); if (!plain && !loose) throw new Error(name + ' holds more than data');
  return { name, from, to, text, plain };
}
// An object table as key -> value text, so that two versions can be compared entry by entry.
function entries(text) {
  const out = new Map(), bits = []; let part = '';
  past(text, 0, (t, quoted, depth) => bits.push([t, !quoted && depth === 1 && t === ',']));
  for (const [t, ends] of [...bits.slice(1, -1), [',', true]]) {   // without the outer brackets
    if (!ends) { part += t; continue; }
    const s = part.trim().replace(/\s+/g, ' '); part = ''; if (!s) continue;
    const m = /^(?:'([^']*)'|"([^"]*)"|([\w$]+))\s*:\s*(.*)$/s.exec(s), k = m && (m[1] ?? m[2] ?? m[3]);
    if (!m || out.has(k)) throw new Error('an entry that is not key: value');
    out.set(k, m[4]);
  }
  return out;
}
// The file without its tables, and without lines that are only a comment.
function rest(src, tables) {
  let s = src; for (const t of [...tables].sort((a, b) => b.from - a.from)) s = s.slice(0, t.from) + `<${t.name}>` + s.slice(t.to);
  return s.split('\n').filter(l => !/^\s*(\/\/.*)?$/.test(l)).join('\n');
}

// core/engine.js: KIT, the shared lists (LDN, DC ...), NEED, OWN and STUB stand together as plain constants. Code put between them
// does not hide them: it is part of the rest, so it counts as a change to the engine. So does a table with anything but data in it: it is
// still worked out, to know the scenes, but the whole file then counts as the rest.
export function engine(src) {
  const from = src.search(/^[ \t]*const KIT = /m); if (from < 0) throw new Error('no KIT');
  const MUST = ['KIT', 'NEED', 'OWN', 'STUB'], tables = []; let i = from, m;
  while (MUST.some(n => !tables.some(t => t.name === n)) && (m = /^[ \t]*const (\w+) = (?=[[{])/m.exec(src.slice(i)))) {
    let t; try { t = table(src.slice(i + m.index), m[1], true); } catch (e) { if (MUST.includes(m[1])) throw e; i += m.index + m[0].length; continue; }
    const at = i + m.index; tables.push({ ...t, name: m[1], from: t.from + at, to: t.to + at }); i = at + t.to;
  }
  for (const n of MUST) if (!tables.some(t => t.name === n)) throw new Error('no ' + n);
  const get = n => tables.find(t => t.name === n), places = table(src, 'EV_LL');
  const { KIT, NEED, OWN } = JSON.parse(vm.runInNewContext(`${tables.map(t => `const ${t.name} = ${t.text};`).join('\n')}\nJSON.stringify({ KIT, NEED, OWN })`, {}, { timeout: 1000 }));
  // A shared list shows in the entries that use it, so a new one is no change to the code.
  const lists = tables.filter(t => !MUST.includes(t.name)).map(t => t.name);
  if (tables.some(t => !t.plain)) return { KIT, NEED, OWN, STUB: new Map(), EV_LL: new Map(), rest: src };
  return { KIT, NEED, OWN, STUB: entries(get('STUB').text), EV_LL: entries(places.text),
    rest: rest(src, [...tables, places]).split('\n').filter(l => !lists.some(n => l.replace(/\/\/.*/, '').trim() === `const ${n} = <${n}>;`)).join('\n') };
}
// core/look.js: the hour and weather of each scene.
export function look(src) { const t = table(src, /^\s*const WHEN = /m.test(src) ? 'WHEN' : 'TIMES'); return { TIMES: entries(t.text), rest: rest(src, [t]) }; }
// pages/data.js: places, films and events.
export function data(src) {
  const T = ['PLACES', 'FILMS', 'EVENTS'].map(n => table(src, n));
  const v = JSON.parse(vm.runInNewContext(`JSON.stringify({ ${T.map(t => `${t.name}: ${t.text}`).join(', ')} })`, {}, { timeout: 1000 }));
  return { ...v, rest: rest(src, T) };
}

// ---------- the scenes and their files
export const scriptsOf = html => [...(html || '').matchAll(/<script src="([^":?]+\.js)/g)].map(m => m[1]);

// The scenes there are: the globe, every event, and every registered scene that has only a page of its own in dev/ (its event is
// not finished, or it is a test). at: the page each one is opened on. files: what it loads beside the pages' own scripts.
export function discover({ read, list }) {
  const E = engine(read(ENGINE)), D = data(read(DATA)), at = {}, dev = list('dev').filter(p => p.endsWith('.html')).sort();
  for (const k of ['world', ...D.EVENTS.map(e => e.id)]) at[k] = MAP;
  const shows = (html, k) => new RegExp(`makeView\\([^\\n]*['"]${k}['"]`).test(html || '');
  for (const k of Object.keys(E.NEED)) if (!at[k]) { const p = dev.find(p => shows(read(p), k)); if (p) at[k] = p; }
  const files = Object.fromEntries(Object.keys(at).map(k => [k, E.NEED[k] || []]));
  const eager = scriptsOf(read(MAP));
  // The page prepares the globe behind whatever scene it opened on (pages/map.js onReady), so the globe's files count for all.
  const shared = new Set([...eager, ...E.KIT, ...(E.NEED.world || [])]);
  const reel = [...((/const REEL = \[([^\]]*)\]/.exec(read('pages/ui.js') || '') || [])[1] || '').matchAll(/'(\w+)'/g)].map(m => m[1]);
  // Registered, but opened nowhere: said out loud by check.mjs, or a scene could go unchecked for good.
  const nowhere = Object.keys(E.NEED).filter(k => !at[k] && !reel.includes(k));
  return { scenes: Object.keys(at), at, files, shared, dev, reel, nowhere, need: E.NEED };
}

// The data and model files a script asks for: 'data/london/bridge.json', `data/sf/${n}.json`, 'data/s/' + name.
export function asks(text) {
  const out = [];
  for (const m of text.matchAll(/\b(?:data|assets|dev)\/(?:\$\{[^}]*\}|[\w./-])*/g)) {
    const p = m[0], quoted = /['"`]/.test(text[m.index + p.length] || '');
    if (/^\w+\/$/.test(p) && !quoted) continue;   // a folder named in a comment
    const re = p.split(/(\$\{[^}]*\})/).map(s => s.startsWith('${') ? '[^/]*' : s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('');
    out.push(new RegExp('^' + re + (/\.\w+$/.test(p) ? '$' : '')));
  }
  return out;
}

// Who loads a file: path -> 'all', or a list of scenes. The selector asks it which scenes a change can reach, and report.mjs
// holds it against what each scene really asked for, so a gap in it fails the checks instead of hiding a scene.
export function loader(site, d) {
  const had = new Map(), wants = src => { if (!had.has(src)) had.set(src, asks(site.read(src) || '')); return had.get(src); };
  const own = p => d.shared.has(p) ? 'all' : d.scenes.filter(k => d.files[k].includes(p)), sources = [...new Set([...d.shared, ...Object.values(d.files).flat()])];
  const of = list => { const out = new Set(); for (const src of list) { const by = own(src); if (by === 'all') return 'all'; by.forEach(k => out.add(k)); } return [...out]; };
  return path => {
    if (/\.m?js$/.test(path)) return own(path);
    if (!/^(data|assets|dev)\//.test(path) || path.endsWith('.html')) return [];
    // The engine and the city fetch data/s/<name>.json by a scene's own name for it (data: '<name>'): where a scene says so, that is
    // whose file it is. Everything else goes by the paths in the scripts.
    const m = /^data\/s\/(\w+)\.json$/.exec(path), named = m ? sources.filter(src => new RegExp(`data: '${m[1]}'|['"\`]data/s/${m[1]}\\.json`).test(site.read(src) || '')) : [];
    return of(named.length ? named : sources.filter(src => wants(src).some(re => re.test(path))));
  };
}
// Is this a script that only draws the page around the scenes (badges, frames, lettering)? It never reaches the engine, the look
// or three.js, so it cannot change what a scene draws. An error in it shows on the globe, where run.mjs draws every event's.
export const pageOnly = (path, text) => /^pages\/[\w-]+\.js$/.test(path) && path !== DATA && !!text && !/\b(NYC|LOOK|THREE|CH|MCU)\b|\bK\.|\bSC(\.\w+|\[\w+\])\s*=[^=]/.test(text);
