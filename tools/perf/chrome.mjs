// Starts headless Chrome and hands over the page to drive. Now and then Chrome does not come up on a busy machine, or answers before it has a page,
// so it gets a few fresh starts, each with a profile folder of its own and a port Chrome picks itself (it writes it to DevToolsActivePort).
// Only the start is tried again: once there is a page, nothing here runs a second time.
import { spawn } from 'node:child_process';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const sleep = ms => new Promise(r => setTimeout(r, ms)), kill = c => { try { c.kill('SIGKILL'); } catch {} };
const started = [];   // every Chrome of this run and its throwaway profile: stopped and deleted on exit
process.on('exit', () => {
  for (const { chrome } of started) kill(chrome);
  // Chrome's helper processes can still be writing for a moment, which makes the delete fail: try for up to 3 s.
  for (let i = 0; i < 30; i++) {
    for (const { prof } of started) try { rmSync(prof, { recursive: true, force: true }); } catch {}
    if (!started.some(s => existsSync(s.prof))) break;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
});

// -> { chrome, ws }: ws is open. null when Chrome came up in none of the tries.
export async function start(path, args, { tries = 3, wait = 20000, say = console.error } = {}) {
  for (let n = 1; n <= tries; n++) {
    const prof = mkdtempSync(join(tmpdir(), 'perf-')), t0 = Date.now(); let gone = null, ws = null;
    const chrome = spawn(path, [...args, '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' }); started.push({ chrome, prof });
    chrome.on('error', e => gone = e.message); chrome.on('exit', c => gone ??= `it ended with ${c}`);
    while (!ws && !gone && Date.now() - t0 < wait) {
      await sleep(200);
      try {
        const port = readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0], tabs = await (await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(5000) })).json();
        const url = tabs.find(t => t.type === 'page')?.webSocketDebuggerUrl; if (!url) continue;
        const w = new WebSocket(url); if (await Promise.race([new Promise(r => { w.onopen = () => r(true); w.onerror = () => r(false); }), sleep(5000)])) ws = w; else w.close();
      } catch {}
    }
    if (ws) return { chrome, ws };
    kill(chrome); say(`Chrome did not start (try ${n} of ${tries}): ${gone || `no page after ${wait / 1000} s`}`);
  }
  return null;
}
