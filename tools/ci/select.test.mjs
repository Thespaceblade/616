// node --test tools/ci/*.test.mjs      the selector (select.mjs) against a small made-up site, and against this one
import { test } from 'node:test';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { select, runners, SMOKE } from './select.mjs';
import { verdict } from './report.mjs';
import { judge } from '../perf/slow.mjs';
import { listed, there } from '../perf/views.mjs';
import * as R from './registry.mjs';

// ---------- a site of six scenes
const ENGINE = `{
  const T = THREE, E = window.EVENTS;
  // The kit
  const KIT = ['core/characters.js'];
  const LDN = ['districts/london.js', 'scenes/london.js'];
  const NEED = {
    liberty: ['scenes/liberty.js'], expo: ['scenes/expo.js'],
    bridge: LDN, camden: [...LDN, 'scenes/camden.js'],   // a comment, with { a bracket
    world: ['core/world.js'],
    hydro: ['core/hydro.js', 'dev/hydro.js'],
  };
  const OWN = ['bridge', 'camden', 'world'];
  // What a flight has to know
  const STUB = { bridge: { at: [51.5, -.07], r: 600, away: true }, camden: { at: [51.54, -.14], r: 600, away: true } };
  if (window.SC) for (const k of OWN) build(k);
  const EV_LL = { liberty: [40.68, -74.04], expo: [40.74, -73.84] };
  function build(k) { return fetch(\`data/tiles/\${k}.bin\`); }
}
`;
const LOOK = `window.LOOK = (() => {
  const N = 23;
  const TIMES = {
    today: [17.2, 'clear'], liberty: [N, 'clear'],
    expo: [N, 'clear'],                                    // night
  };
  return { TIMES };
})();
`;
const DATA = `window.PLACES = { nyc: { name: 'New York' }, london: { name: 'London' } };
window.FILMS = { 'Iron Man 2': { phase: 1 } };
// the events
window.EVENTS = [
  { id: 'liberty', y: 2024, title: 'Liberty', text: "It's (big)" },
  { id: 'expo', y: 2010, title: 'Expo', text: 'Drones' },
  { id: 'bridge', where: 'london', y: 2019, title: 'Bridge', text: 'x' },
  { id: 'camden', where: 'london', y: 2021, title: 'Camden', text: 'x' },
];
`;
const page = (...s) => s.map(p => `<script src="${p}"></script>`).join('\n');
const SITE = {
  'core/engine.js': ENGINE, 'core/look.js': LOOK, 'pages/data.js': DATA, 'pages/ui.js': "const REEL = ['tower'];", 'pages/map.js': 'NYC.makeView()', 'pages/front.js': '', 'pages/site.css': '',
  'map.html': page('pages/data.js', 'pages/ui.js', 'core/look.js', 'core/lib.js', 'scenes/scenes.js', 'core/engine.js', 'pages/map.js'),
  'index.html': page('pages/data.js', 'pages/ui.js', 'core/look.js', 'core/lib.js', 'scenes/scenes.js', 'core/engine.js', 'pages/front.js'),
  'dev/hydro.html': page('core/lib.js', 'core/engine.js') + "<script>NYC.makeView(el, 'hydro', {})</script>",
  'dev/molten.html': page('core/lib.js', 'core/molten.js') + "<script>NYC.makeView(el, 'moltenTest', {})</script>",
  'core/lib.js': '', 'core/characters.js': '', 'core/world.js': '', 'core/hydro.js': '', 'core/molten.js': '', 'dev/hydro.js': '', 'scenes/scenes.js': '',
  'districts/london.js': "fetch(`data/london/${n}.json`)", 'scenes/london.js': '', 'scenes/camden.js': "// see dev/molten.html\nload('data/s/camden.json')", 'scenes/liberty.js': '', 'scenes/expo.js': '',
  'data/london/bridge.json': '{}', 'data/s/camden.json': '{}', 'data/tiles/1.bin': '', 'README.md': '',
  'tools/perf/budget.json': JSON.stringify({ scenes: { expo: { ci: { tris: 100, calls: 10, secs: 60 } }, liberty: { ci: { tris: 100, calls: 10, secs: 60 } } } }),
};
const site = files => ({ read: p => files[p] ?? null, list: d => Object.keys(files).filter(p => p.startsWith(d + '/')) });
// The change that turns SITE into SITE with these files (null: deleted), and what is selected for it.
const change = files => {
  const head = { ...SITE, ...files }; for (const p in files) if (files[p] === null) delete head[p];
  return select({ base: site(SITE), head: site(head), files: Object.keys(files).map(path => ({ path, status: files[path] === null ? 'D' : path in SITE ? 'M' : 'A' })) });
};
const ALL = ['world', 'liberty', 'expo', 'bridge', 'camden', 'hydro', 'page:index.html'];
const is = (plan, scope, keys, registry = null) => {
  assert.deepEqual({ scope: plan.scope, registry: plan.registry, keys: [...plan.keys].sort() }, { scope, registry, keys: [...keys].sort() }, JSON.stringify(plan.notes));
};
const plus = (...keys) => [...new Set([...keys, ...SMOKE])];
const engine = (a, b) => { assert.ok(ENGINE.includes(a)); return { 'core/engine.js': ENGINE.replace(a, b) }; };

test('one scene file: that scene and the smoke tests', () => is(change({ 'scenes/expo.js': '1' }), 'scenes', plus('expo')));
test('a file two scenes share: both', () => is(change({ 'districts/london.js': '1' }), 'scenes', plus('bridge', 'camden')));
test('data named by a template in a shared file: the scenes of that file', () => is(change({ 'data/london/bridge.json': '1' }), 'scenes', plus('bridge', 'camden')));
test('data one scene asks for: that scene', () => is(change({ 'data/s/camden.json': '1' }), 'scenes', plus('camden')));
test('data the engine asks for: everything', () => is(change({ 'data/tiles/1.bin': '1' }), 'full', ALL));
test('a core file on every page, the kit, the globe behind every scene, the map page: everything', () => {
  for (const p of ['core/lib.js', 'scenes/scenes.js', 'core/characters.js', 'core/world.js', 'pages/map.js', 'map.html']) is(change({ [p]: SITE[p] + ' ' }), 'full', ALL);
});
test('engine code: everything, and called behavioral', () => is(change(engine('build(k);', 'build(k, 1);')), 'full', ALL, 'behavioral'));
test('a new NEED line only: nothing opens it yet, so the smoke tests', () => is(change(engine('    world:', "    train: ['scenes/train.js'],\n    world:")), 'smoke', SMOKE, 'additive'));
test('a new event, with its lines in every table: that scene, and called additive', () => {
  const src = ENGINE.replace('    world:', "    train: ['core/rail.js', 'scenes/train.js'],\n    world:").replace("'world'];", "'train', 'world'];").replace('STUB = {', 'STUB = { train: { at: [47, 12], r: 900 },').replace('EV_LL = {', 'EV_LL = { train: [47, 12],');
  is(change({
    'core/engine.js': src, 'core/look.js': LOOK.replace('    expo:', "    train: [10, 'snow'],\n    expo:"),
    'pages/data.js': DATA.replace("{ name: 'London' }", "{ name: 'London' }, alps: { name: 'The Alps' }").replace('];', "  { id: 'train', where: 'alps', y: 1945, title: 'Train', text: 'x' },\n];"),
    'core/rail.js': '', 'scenes/train.js': '', '.github/images/train/main.jpg': '', 'README.md': 'x',
  }), 'scenes', plus('train'), 'additive');
});
test('a new scene with only a page in dev/: opened there', () => {
  const plan = change({ ...engine('    world:', "    plant: ['scenes/plant.js'],\n    world:"), 'scenes/plant.js': '', 'dev/plant.html': "<script>NYC.makeView($('stage'), 'plant', {})</script>" });
  is(plan, 'scenes', plus('plant'), 'additive');
});
test('an edited NEED line: the scene it belongs to', () => is(change(engine("['scenes/expo.js']", "['core/molten.js', 'scenes/expo.js']")), 'scenes', plus('expo'), 'edited'));
test('an edited list that several lines use: all their scenes', () => is(change(engine("const LDN = ['districts/london.js',", "const LDN = ['core/molten.js', 'districts/london.js',")), 'scenes', plus('bridge', 'camden'), 'edited'));
test('an existing scene that gets its first line in a table is an edit, not an addition', () => is(change(engine('STUB = {', 'STUB = { expo: { at: [1, 2] },')), 'scenes', plus('expo'), 'edited'));
test('a new line together with engine code: everything', () => is(change({ 'core/engine.js': ENGINE.replace('    world:', "    train: ['scenes/train.js'],\n    world:").replace('build(k);', 'build(k, 1);') }), 'full', ALL, 'behavioral'));
test('a registry whose scenes cannot be worked out: no guess, an error', () => {
  assert.throws(() => change(engine("['scenes/expo.js']", "[pick('scenes/expo.js')]")), /pick is not defined/);
  assert.throws(() => change(engine('const STUB = {', 'const STUB = make({')), /no STUB/);
});
test('the figure kit list changed: everything', () => is(change(engine("KIT = ['core/characters.js']", "KIT = ['core/characters.js', 'core/molten.js']")), 'full', ALL, 'behavioral'));
test('a comment or the order in the tables: the smoke tests', () => is(change(engine('// What a flight has to know', '// What a flight must know')), 'smoke', SMOKE));
test('the hour of a scene: that scene; the hour of the city itself: everything', () => {
  is(change({ 'core/look.js': LOOK.replace('expo: [N,', 'expo: [12,') }), 'scenes', plus('expo'), 'edited');
  is(change({ 'core/look.js': LOOK.replace('today: [17.2', 'today: [12') }), 'full', ALL, 'behavioral');
  is(change({ 'core/look.js': LOOK.replace('N = 23', 'N = 22') }), 'full', ALL, 'behavioral');
});
test('the words of an event: the smoke tests; its place: its scene', () => {
  is(change({ 'pages/data.js': DATA.replace('Drones', 'Drones, many') }), 'smoke', SMOKE);
  is(change({ 'pages/data.js': DATA.replace("where: 'london', y: 2019", "where: 'nyc', y: 2019") }), 'scenes', plus('bridge'), 'edited');
});
test('documentation, screenshots and offline tools: nothing', () => is(change({ 'README.md': 'x', 'data/london/README.md': '', '.github/images/pr/a.jpg': '', '.gitignore': '', 'tools/sf/build.py': '' }), 'none', []));
test('documentation beside a scene: the scene still counts', () => is(change({ 'README.md': 'x', 'scenes/expo.js': '1' }), 'scenes', plus('expo')));
test('data a scene names for the engine to fetch: that scene, though the engine could fetch any', () => {
  const E2 = { ...SITE, 'core/lib.js': 'fetch(`data/s/${def.data}.json`)', 'scenes/expo.js': "SC.expo = { data: 'expo', build }", 'data/s/expo.json': '{}', 'data/s/odd.json': '{}' }, one = p => select({ base: site(E2), head: site({ ...E2, [p]: '1' }), files: [{ path: p, status: 'M' }] });
  is(one('data/s/expo.json'), 'scenes', plus('expo')); is(one('data/s/odd.json'), 'full', ALL);
});
test('a script that only draws the page: the smoke tests; one that reaches the engine, now or before: everything', () => {
  is(change({ 'pages/ui.js': "const REEL = ['tower']; const badge = 1;" }), 'smoke', SMOKE);
  is(change({ 'pages/ui.js': "const REEL = ['tower']; NYC.redraw(3);" }), 'full', ALL); is(change({ 'pages/ui.js': "const REEL = ['tower']; SC.expo = {};" }), 'full', ALL);
});
test('styles, fonts, the front page: the smoke tests', () => is(change({ 'pages/site.css': 'x', 'vendor/fonts/a.woff2': '', 'index.html': SITE['index.html'] + ' ', 'pages/front.js': 'x' }), 'smoke', SMOKE));
test('a deleted scene file: the scenes that loaded it', () => is(change({ 'scenes/camden.js': null }), 'scenes', plus('camden')));
test('a scene taken out altogether: the smoke tests', () => is(change({
  'core/engine.js': ENGINE.replace("expo: ['scenes/expo.js'],", '').replace(', expo: [40.74, -73.84]', ''), 'pages/data.js': DATA.replace(/  \{ id: 'expo'.*\n/, ''), 'scenes/expo.js': null,
}), 'full', ['world', 'liberty', 'bridge', 'camden', 'hydro', 'page:index.html'], 'edited'));
test('a file nobody asks for, new, changed or deleted: everything', () => {
  is(change({ 'core/stray.js': '' }), 'full', ALL); is(change({ 'data/odd.bin': '' }), 'full', ALL); is(change({ 'something.wasm': '' }), 'full', ALL);
});
test('a file only a page in dev/ loads: that page', () => {
  is(change({ 'core/molten.js': 'x' }), 'scenes', plus('page:dev/molten.html')); is(change({ 'dev/molten.html': SITE['dev/molten.html'] + ' ' }), 'scenes', plus('page:dev/molten.html'));
  is(change({ 'core/hydro.js': 'x' }), 'scenes', plus('hydro'));
});
test('budgets: the scenes whose numbers changed, and a raise is named', () => {
  const b = JSON.parse(SITE['tools/perf/budget.json']); b.scenes.expo.ci.calls = 12; b.scenes.liberty.ci.tris = 90; b.wall = { expo: 100 };
  const plan = change({ 'tools/perf/budget.json': JSON.stringify(b) });
  is(plan, 'scenes', plus('expo', 'liberty')); assert.deepEqual(plan.raised, ['expo (ci) calls 10 -> 12']);
  is(change({ 'tools/perf/budget.json': SITE['tools/perf/budget.json'].replace('}}}', '}},"wall":{"expo":9}}') }), 'none', []);
});
test('a raised budget of a viewpoint is named too', () => {
  const b = w => { const o = JSON.parse(SITE['tools/perf/budget.json']); o.scenes.expo.ci.views = { portal: { tris: 200, calls: w } }; return JSON.stringify(o); };
  const plan = select({ base: site({ ...SITE, 'tools/perf/budget.json': b(20) }), head: site({ ...SITE, 'tools/perf/budget.json': b(30) }), files: [{ path: 'tools/perf/budget.json', status: 'M' }] });
  assert.deepEqual(plan.raised, ['expo (ci) portal calls 20 -> 30']);
});
test('a raised budget of the phone, and of a viewpoint on it, is named too', () => {
  const b = n => { const o = JSON.parse(SITE['tools/perf/budget.json']); o.scenes.expo.ci.phone = { tris: n, calls: 5, views: { portal: { tris: 90, calls: n } } }; return JSON.stringify(o); };
  const plan = select({ base: site({ ...SITE, 'tools/perf/budget.json': b(20) }), head: site({ ...SITE, 'tools/perf/budget.json': b(30) }), files: [{ path: 'tools/perf/budget.json', status: 'M' }] });
  assert.deepEqual(plan.raised, ['expo (ci) phone tris 20 -> 30', 'expo (ci) phone portal calls 20 -> 30']);
});
test('the checks themselves: everything', () => { for (const p of ['tools/perf/run.mjs', 'tools/ci/select.mjs', '.github/workflows/perf-budget.yml']) is(change({ [p]: 'x' }), 'full', ALL); });
test('no files at all: nothing', () => is(change({}), 'none', []));
test('runners: never more than scenes, never more than ten', () => {
  assert.equal(runners([]), 0); assert.equal(runners(['a'], { a: 900 }), 1); assert.equal(runners(['a', 'b', 'c'], { a: 200, b: 200, c: 60 }), 2); assert.equal(runners(Array.from({ length: 60 }, (_, i) => 's' + i)), 10);
});

// ---------- this site
test('this site: every event is found and every registered file is there', () => {
  const here = R.folder(fileURLToPath(new URL('../..', import.meta.url))), d = R.discover(here);
  for (const e of R.data(here.read(R.DATA)).EVENTS) assert.ok(d.at[e.id], e.id);
  for (const k in d.need) for (const f of d.need[k]) assert.notEqual(here.read(f), null, `${k} loads ${f}, which is not there`);
  for (const p of [R.MAP, R.FRONT, ...d.dev]) for (const f of R.scriptsOf(here.read(p))) assert.notEqual(here.read(f), null, `${p} loads ${f}, which is not there`);
  for (const k of SMOKE) assert.ok(k.startsWith('page:') || d.at[k], k);
});

// ---------- the last step (report.mjs)
test('the result: passes only when every scene asked for was opened and passed', () => {
  const plan = { scope: 'scenes', keys: ['expo', 'page:index.html'] }, good = [{ key: 'expo', errors: [], files: ['map.html', 'core/lib.js', 'scenes/expo.js', 'data/tiles/1.bin'] }, { key: 'page:index.html', errors: [] }], jobs = { plan: 'success', scenes: 'success' }, here = site(SITE);
  const says = (o, re) => { const bad = verdict({ plan, results: good, jobs, site: here, ...o }); if (re) assert.match(bad.join('\n'), re); else assert.deepEqual(bad, []); };
  says({});
  says({ results: good.slice(1) }, /expo: never measured/);
  says({ results: [{ ...good[0], errors: ['Error: no'] }, good[1]] }, /expo: uncaught: Error: no/);
  says({ results: [{ ...good[0], fail: 'scene did not show' }, good[1]] }, /did not show/);
  for (const scenes of ['failure', 'cancelled', 'skipped']) says({ jobs: { ...jobs, scenes } }, /a runner did not pass/);
  for (const p of ['failure', 'cancelled', 'skipped']) says({ jobs: { plan: p, scenes: 'skipped' } }, /the first job did not pass/);
  says({ plan: { scope: 'none', keys: [] }, results: [], jobs: { plan: 'success', scenes: 'skipped' } });
  says({ plan: null }, /no plan/);
  says({ results: [{ ...good[0], files: ['scenes/camden.js'] }, good[1]] }, /expo loads scenes\/camden\.js, which the selector does not count/);
});

// ---------- slow: the runner or the change (tools/perf/slow.mjs)
test('a slow scene: the runner when it is as slow without the change, the change when it is not', () => {
  const is = (o, ok, cause) => { const j = judge(o); assert.deepEqual([j.ok, j.cause], [ok, cause], j.why); };
  is({ limit: 334, secs: 539, again: 120 }, true, 'runner');              // slow once
  is({ limit: 334, secs: 539, again: 510, base: 480 }, true, 'runner');   // reveal in #247
  is({ limit: 334, secs: 539, again: 510, base: 110 }, false, 'change');
  is({ limit: 334, secs: 539, again: null, base: 110 }, false, 'change');
  is({ limit: 334, secs: 440, again: 430, base: 300 }, false, 'change');  // the runner is not slow: 1.4 times is the change
  is({ limit: 334, secs: 350, again: 340, base: 325 }, true, 'runner');   // just over, as before
  is({ limit: 334, secs: 700, again: 690, base: 400 }, false, 'change');  // slow runner, and slower still
  is({ limit: 334, secs: null, base: 110 }, false, 'change');             // it no longer shows at all
  is({ limit: 334, secs: null, base: null }, false, 'runner');            // nothing shows here: never a pass, the scene was not counted
  is({ limit: 334, secs: 700, again: 690, base: null }, true, 'runner');
  is({ limit: 334, secs: 539, again: 510 }, false, 'unknown');            // a new scene: nothing to compare with
});

// ---------- the fallback, on the real site: nothing shared, and nothing unknown, may get away with less than every scene
const real = R.folder(fileURLToPath(new URL('../..', import.meta.url))), D = R.discover(real);
const withFile = (path, text) => ({ read: p => p === path ? text : real.read(p), list: real.list });
const all = p => p.scope === 'full' && D.scenes.every(k => p.keys.includes(k));
const edit = (path, text) => select({ base: real, head: withFile(path, text), files: [{ path, status: 'M' }] });

test('real site: a statement put in anywhere in engine.js or look.js opens every scene', () => {
  // Every line where the tables stand, and every 25th elsewhere (every line of both was tried once: pull request #256).
  const step = +process.env.EVERY || 25;
  for (const path of [R.ENGINE, R.LOOK]) {
    const lines = real.read(path).split('\n'), missed = []; let tried = 0;
    const near = i => /^\s*(const (KIT|LDN|DC|SFO|VEN|NEED|OWN|STUB|EV_LL|TIMES|WHEN)\b|\w+: \[|\};?$)/.test(lines[i]);
    for (let i = 0; i <= lines.length; i++) if (i % step === 0 || i < lines.length && near(i)) {
      const text = [...lines.slice(0, i), 'window.fault = 1;', ...lines.slice(i)].join('\n');
      try { new vm.Script(text); } catch { continue; }   // no JavaScript any more: the workflow's node --check stops it
      tried++; if (!all(edit(path, text))) missed.push(i);
    }
    assert.deepEqual(missed, [], path); assert.ok(tried > 10, `${path}: ${tried} tried`); if (step === 1) console.log(`${path}: ${tried} places tried`);
  }
});
test('real site: every shared script opens every scene, changed or deleted', () => {
  const special = [R.ENGINE, R.LOOK, R.DATA], shared = [...D.shared].filter(p => !special.includes(p));
  assert.ok(shared.length > 20);
  for (const path of shared) {
    const text = real.read(path);
    if (text && !path.startsWith('vendor/') && !R.pageOnly(path, text)) assert.ok(all(edit(path, text + '\nwindow.fault = 1;')), path);
    if (!R.pageOnly(path, text)) assert.ok(all(select({ base: real, head: withFile(path, null), files: [{ path, status: 'D' }] })), path + ' deleted');
  }
  for (const path of special) assert.ok(all(select({ base: real, head: real, files: [{ path, status: 'A' }] })), path + ' new');
});
test('real site: files nobody has heard of open every scene', () => {
  for (const path of ['core/new.js', 'new/thing.js', 'thing.js', 'package.json', 'data/unknown.bin', 'scenes/unregistered.js', 'shaders/a.glsl', 'core/engine.ts', 'vendor/new.js', 'pages/new.js', 'new.html', '.gitmodules'])
    assert.ok(all(select({ base: real, head: withFile(path, 'window.x = 1'), files: [{ path, status: 'A' }] })), path);
});
test('real site: one shared file among many small ones still opens every scene', () => {
  const files = [{ path: 'README.md', status: 'M' }, { path: 'scenes/liberty2024.js', status: 'M' }, { path: 'core/lib.js', status: 'M' }];
  assert.ok(all(select({ base: real, head: real, files })));
});
test('result: a full suite that is not full, an empty plan and an unknown scope do not pass', () => {
  const jobs = { plan: 'success', scenes: 'success' }, keys = [...D.scenes, 'page:index.html'], results = keys.map(key => ({ key, errors: [], files: [] }));
  assert.deepEqual(verdict({ plan: { scope: 'full', keys }, results, jobs, site: real }), []);
  assert.match(verdict({ plan: { scope: 'full', keys: keys.slice(1) }, results, jobs, site: real }).join(), /left out world/);
  for (const scope of ['full', 'scenes', 'smoke']) assert.ok(verdict({ plan: { scope, keys: [] }, results: [], jobs: { ...jobs, scenes: 'skipped' }, site: real }).length, scope);
  assert.ok(verdict({ plan: { keys: [] }, results: [], jobs, site: real }).length);
});
test('real site: a table that is no longer plain data opens every scene', () => {
  const src = real.read(R.ENGINE), odd = src.replace(/(const NEED = \{)/, "$1\n    zoo: ['a', 'b'].filter(x => x !== 'b').map(() => 'scenes/liberty2024.js'),");
  assert.notEqual(odd, src); assert.ok(all(edit(R.ENGINE, odd)));
});

// ---------- other viewpoints (tools/perf/views.mjs), with the entries of the Battle of New York (pull request #254)
test('viewpoints: the unnamed entry is the main view, and one that cannot be reached whole is not counted', () => {
  const only = [{ visible: false }], battle = [{ id: '', name: 'The team' }, { id: 'portal', name: 'The portal', p: [0, 90, 400], t: [0, 200, 0], fov: 40, only }], by = (...a) => listed(...a).map(w => [w.id, w.by]);
  assert.deepEqual(by(battle, () => true), [['portal', 'button']]);
  assert.deepEqual(by(battle, () => false), [['portal', 'none']]);
  assert.deepEqual(by([{ id: 'grant', p: [1, 2, 3] }, { id: 'quay', stand() {} }], () => false), [['grant', 'camera'], ['quay', 'none']]);
  assert.deepEqual(by([], () => true), []); assert.deepEqual(by(undefined, () => true), []);
  const at = (x, y, z) => ({ home: { p: { x, y, z } } });
  assert.match(there(at(0, 90, 400), battle[1]), /hidden/); only[0].visible = true;
  assert.equal(there(at(0, 90, 400), battle[1]), ''); assert.match(there(at(0, 10, 100), battle[1]), /not there yet/);
  // Sent to the page as text, so they may use nothing from outside.
  for (const f of [listed, there]) assert.doesNotThrow(() => new vm.Script(`(${f})`));
});
