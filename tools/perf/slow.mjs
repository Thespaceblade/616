// A scene took too long to show. Is it the change, or the machine?
//
// Triangles and draw calls are the same on every runner; seconds are not. In 627 openings on GitHub's runners one in twenty took
// 1.3 times its usual time or more, and a slow runner is slow for every scene on it, though not equally: the engine sends a slow
// GPU less at a time, so where the other scenes took 1.5 times as long, reveal and void took 5 times (pull request #247, which
// touches neither). So a scene over its seconds is opened again on the same runner, and then the way it was before the change.
//
// secs, again, base: seconds to show, the first and second time and before the change. null: it never showed. undefined: not tried.
//
// Where the site as it was keeps within its seconds, the runner is not slow, and only the ordinary spread between two openings is
// let through (SPREAD). Where it does not, everything there is slow and uneven, and the change may take up to SLOW times as long.
export const SPREAD = 1.2, SLOW = 1.5;
export function judge({ limit, secs, again, base }) {
  const n = x => x.toFixed(1) + ' s', best = Math.min(secs ?? Infinity, again ?? Infinity);
  if (best <= limit) return { ok: true, cause: 'runner', why: `slow once, then ${n(best)} on the same runner` };
  if (base === undefined) return { ok: false, cause: 'unknown', why: 'nothing to compare it with on this runner' };
  if (base === null) return best < Infinity ? { ok: true, cause: 'runner', why: `${n(best)} here, where it never showed without the change` }
    : { ok: false, cause: 'runner', why: 'it does not show on this runner without the change either: run this job again' };
  if (base <= limit && best <= base * SPREAD) return { ok: true, cause: 'runner', why: `just over, but no slower than without the change: ${n(best)} and ${n(base)}` };
  if (base > limit && best <= base * SLOW) return { ok: true, cause: 'runner', why: `slow runner: ${n(best)} here, and ${n(base)} without the change` };
  return { ok: false, cause: 'change', why: best < Infinity ? `slower through this change: ${n(best)}, and ${n(base)} without it on the same runner` : `it shows in ${n(base)} without this change on the same runner` };
}
