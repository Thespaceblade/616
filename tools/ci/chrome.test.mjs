// The start of Chrome (tools/perf/chrome.mjs), against a stand-in that fails as often as it is told to.
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, readFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { start } from '../perf/chrome.mjs';

const dir = mkdtempSync(join(tmpdir(), 'chrome-test-')), fake = join(dir, 'chrome'); process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
// Start n of `bad` ends at once, or (no-page) comes up and answers without a page. After those it answers as Chrome does.
writeFileSync(fake, `#!${process.execPath}
const fs = require('fs'), http = require('http'), log = process.env.FAKE_LOG, prof = process.argv.find(a => a.startsWith('--user-data-dir=')).slice(16);
fs.appendFileSync(log, prof + '\\n'); const n = fs.readFileSync(log, 'utf8').trim().split('\\n').length, bad = n <= +process.env.FAKE_BAD;
if (bad && process.env.FAKE_HOW !== 'no-page') process.exit(7);
const s = http.createServer((q, r) => r.end(JSON.stringify(bad ? [{ type: 'other' }] : [{ type: 'page', webSocketDebuggerUrl: 'ws://127.0.0.1:' + s.address().port + '/p' }])));
s.on('upgrade', (q, k) => k.write('HTTP/1.1 101 Switching Protocols\\r\\nUpgrade: websocket\\r\\nConnection: Upgrade\\r\\nSec-WebSocket-Accept: ' + require('crypto').createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\\r\\n\\r\\n'));
s.listen(0, '127.0.0.1', () => fs.writeFileSync(prof + '/DevToolsActivePort', s.address().port + '\\n/x'));
`, { mode: 0o755 });
let k = 0;
async function run(bad, how = '') {
  const log = join(dir, 'log' + k++), said = []; Object.assign(process.env, { FAKE_LOG: log, FAKE_BAD: String(bad), FAKE_HOW: how });
  const up = await start(fake, ['--headless=new'], { wait: 3000, say: m => said.push(m) }); up?.ws.close(); up?.chrome.kill();
  return { up, said, profiles: readFileSync(log, 'utf8').trim().split('\n') };
}
const skip = process.platform === 'win32' && 'the stand-in is a script with a #! line';
test('Chrome that comes up is started once', { skip }, async () => { const r = await run(0); assert.ok(r.up); assert.equal(r.profiles.length, 1); assert.deepEqual(r.said, []); });
test('Chrome that fails twice gets a third start, each with a profile of its own', { skip }, async () => { const r = await run(2); assert.ok(r.up); assert.equal(new Set(r.profiles).size, 3); assert.equal(r.said.length, 2); });
test('Chrome that answers without a page is started again', { skip }, async () => { const r = await run(1, 'no-page'); assert.ok(r.up); assert.equal(r.profiles.length, 2); });
test('Chrome that never comes up is a failure, after three starts', { skip }, async () => { const r = await run(9); assert.equal(r.up, null); assert.equal(r.profiles.length, 3); assert.match(r.said[2], /try 3 of 3/); });
