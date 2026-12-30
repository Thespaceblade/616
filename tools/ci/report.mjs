#!/usr/bin/env node
// The last step of the checks (.github/workflows/perf-budget.yml, job "CI result"): did everything the plan asked for run, and
// did all of it pass? run.mjs has already compared each scene with its budget; this makes sure no scene went missing on the
// way, and that no scene loads a file the selector does not know about, since then a change to that file would not test it.
//
//   node tools/ci/report.mjs plan.json <folder with the perf-*.json files> [--plan success] [--scenes success|skipped|...]
import { readFileSync, readdirSync, existsSync, appendFileSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as R from './registry.mjs';

// plan: select.mjs's. results: run.mjs's, of all runners. jobs: how the workflow's own jobs ended. Returns what is wrong.
export function verdict({ plan, results, jobs, site }) {
  const bad = [];
  if (jobs.plan !== 'success') return [`the first job did not pass (${jobs.plan})`];
  if (!plan) return ['there is no plan'];
  // The plan is held against the site once more, by the scenes found here: a full suite is every scene, and only a plan that
  // says why nothing is needed may be empty.
  if (!['full', 'scenes', 'smoke', 'none'].includes(plan.scope)) return [`the plan has no scope (${plan.scope})`];
  const d = R.discover(site), left = plan.scope === 'full' ? d.scenes.filter(k => !plan.keys.includes(k)) : [];
  if (left.length) bad.push(`the full suite left out ${left.join(', ')}`);
  if (!plan.keys.length && plan.scope !== 'none') bad.push(`nothing was to be opened, though the plan says ${plan.scope}`);
  if (!plan.keys.length) { if (!['skipped', 'success'].includes(jobs.scenes)) bad.push(`no scene was asked for, yet the scene job ended as ${jobs.scenes}`); return bad; }
  if (jobs.scenes !== 'success') bad.push(`a runner did not pass (${jobs.scenes})`);
  for (const k of plan.keys) { const r = results.find(r => r.key === k); if (!r) bad.push(`${k}: never measured`); else if (r.fail) bad.push(`${k}: ${r.fail}`); else if (r.errors?.length) bad.push(`${k}: uncaught: ${r.errors[0]}`); }
  const loads = R.loader(site, d);
  for (const r of results) {
    if (d.at[r.key] !== R.MAP || r.fail) continue;
    const odd = (r.files || []).filter(f => { if (/\.(html|css|woff2?|ico)$|^assets\/|^$/.test(f)) return false; const by = loads(f); return by !== 'all' && !by.includes(r.key); });
    if (odd.length) bad.push(`${r.key} loads ${odd.slice(0, 5).join(', ')}, which the selector does not count as its own (tools/ci/registry.mjs)`);
  }
  return bad;
}

function main() {
  const root = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '../..')), [planFile, dir] = process.argv.slice(2), opt = n => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : null; };
  const plan = existsSync(planFile) ? JSON.parse(readFileSync(planFile, 'utf8')) : null;
  const walk = d => existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : /^perf-.*\.json$/.test(e.name) ? [join(d, e.name)] : []) : [];
  const files = walk(dir).map(f => JSON.parse(readFileSync(f, 'utf8'))), results = files.flatMap(f => f.results);
  const bad = verdict({ plan, results, jobs: { plan: opt('--plan') || 'success', scenes: opt('--scenes') || 'success' }, site: R.folder(root) });
  const budget = JSON.parse(readFileSync(join(root, 'tools/perf/budget.json'), 'utf8')).scenes, env = files[0]?.env || 'ci', phone = !!files[0]?.phone, n = x => x == null ? '' : x.toLocaleString('en-US');
  const rows = results.sort((a, b) => plan.keys.indexOf(a.key) - plan.keys.indexOf(b.key)).map(r => {
    const e = budget[r.key]?.[env], b = phone ? e?.phone : e?.tris == null ? undefined : e, of = (v, m) => v == null ? '' : n(v) + (m ? ` / ${n(m)}` : '');
    const mark = r.late ? { runner: 'slow runner', change: 'slower through this change', unknown: 'slow, cause unclear' }[r.late.cause] + ': ' + r.late.why : '';
    const line = (name, ok, t, c, s, w, say) => `| ${name} | ${ok ? '✓' : '❌'} | ${t} | ${c} | ${s} | ${w} | ${say} |`, over = (v, m) => m != null && v > m;
    const main = line(r.key, !(r.fail || r.errors?.length || over(r.tris, b?.tris) || over(r.calls, b?.calls) || over(r.secs, b?.secs) && !r.late?.ok), of(r.tris, b?.tris), of(r.calls, b?.calls), of(r.secs, b?.secs), r.wall ?? '',
      [r.fail || (r.errors || []).join(' ').slice(0, 160), mark, b || r.key.startsWith('page:') ? '' : `no ${env}${phone ? ' phone' : ''} budget yet`].filter(Boolean).join('; '));
    return [main, ...(r.views || []).map(w => { const c = b?.views?.[w.id]; return line(`↳ from ${w.id}`, !(w.fail || over(w.tris, c?.tris) || over(w.calls, c?.calls)), of(w.tris, c?.tris), of(w.calls, c?.calls), w.secs ?? '', '', w.fail || w.skipped || (c ? '' : 'no budget yet')); })].join('\n');
  });
  const out = [bad.length ? `**Not passed.**` : plan?.keys.length ? `**Passed**: ${results.length} opened.` : '**Passed**: nothing here is loaded by the site, so no scene was opened.', ...bad.map(b => '- ' + b), '',
    ...(rows.length ? [`| Scene${phone ? ' (phone)' : ''} | | Triangles / budget | Draw calls / budget | Seconds to show / budget | Took, s | |`, '| --- | --- | --- | --- | --- | --- | --- |', ...rows] : [])].join('\n');
  console.log(out); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out + '\n');
  process.exit(bad.length ? 1 : 0);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
