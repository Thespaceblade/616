// The other places a scene can be seen from, as run.mjs reads them from the open page (it sends these two functions there).
//
// points: SC.<key>.points(S), core/viewpoints.js. An entry without an id only names the button of the main view. button(id): is
// there a button for it on the page? wide: the scene has S.wide and the engine a button for it (goes when no scene uses it).
export function listed(points, button, wide) {
  const out = wide ? [{ id: 'wide', by: 'other' }] : [];
  for (const c of points || []) {
    if (!c.id) continue;
    if (button(c.id)) out.push({ id: c.id, by: 'button' });
    // Without its button the camera can be put there, but not what the button does beside that: a scene built again for the
    // place, or objects shown only from there. Counted all the same, it would come out too low.
    else if (c.stand || !c.p) out.push({ id: c.id, by: 'none', why: 'its scene is built for the place, and this page has no button for it' });
    else if (c.only?.length) out.push({ id: c.id, by: 'none', why: 'it shows objects of its own, and this page has no button for it' });
    else out.push({ id: c.id, by: 'camera' });
  }
  return out;
}
// Is the view v at viewpoint c, with everything there that is seen from it? '' when it is, or what is still to come.
export function there(v, c) {
  if (!c) return '';
  if (c.only?.some(o => !o.visible)) return 'its own objects are hidden';
  if (c.p && !c.stand) { const h = v.home.p, d = (x, y, z) => Math.hypot(x, y, z); if (d(h.x - c.p[0], h.y - c.p[1], h.z - c.p[2]) > 1e-3 * (1 + d(...c.p))) return 'the camera is not there yet'; }
  return '';
}
