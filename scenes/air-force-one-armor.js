// 616 | The two armor slots of the Air Force One rescue (scenes/air-force-one.js). The Mark 42 is in its slot. The Iron Patriot flies only on
// dev/airforceone.html, when the fall runs.
//
//   mark42        Iron Man Mark 42 (XLII), the suit that catches the thirteen people and lowers them. Tony Stark steers it from elsewhere; nobody is in it
//                 (https://www.slashfilm.com/1278184/mid-air-rescue-iron-man-3-best-action-scene-ever). Gold and red. No other suit of core/armor*.js
//                 has its design, and none may stand in for it.
//   ironPatriot   Iron Patriot: James Rhodes's armor in red, white and blue, flown here by Eric Savin's people. It takes President Ellis away before the
//                 people fall (order of events from memory of the film and Wikipedia's summary, https://en.wikipedia.org/wiki/Iron_Man_3), so the slot's path leaves
//                 the picture at second 7 and the scene's still does not show it: the event leaves the slot empty and loads no file for it, and the dev page
//                 fills it (`patriot` below, core/armor-patriot.js). It flies alone there: President Ellis has no figure.
//
// The slot format is that of scenes/malibu-armor.js: read its header for the model file (A) or the figure built in code (B).
//   file      path of a .glb made as described there, for example assets/models/mark-42.glb
//   figure    a function (S) => figure, or => { fig, reactor, jets }
//   scale     for a file in other units than metres
// Filled, a suit flies its own path (S.rescue.paths.mark42, .ironPatriot, made from the table of the falling people) with the poses and jets of
// core/flight.js, and the Mark 42 joins the chain at its top: the two people there let go of each other and hold its hands. Empty, nothing is drawn, no
// light is made and no error is given, and those two hold each other's hand. dev/airforceone.html?slot=rig tries the slot with a plain test rig.
window.AFO_ARMOR = (() => {
  const slots = {
    mark42: { name: 'Iron Man Mark 42', file: null, figure: S => MALIBU_ARMOR.worn(S, 'mark42'), scale: 1 },
    ironPatriot: { name: 'Iron Patriot', file: null, figure: null, scale: 1 },
  };
  // -> { fig, jets, reactor }, or null for an empty slot. The model file is read by the Malibu slot's own reader
  async function place(S, id) {
    const s = { ...slots[id], ...(window.AFO_ARMOR_TEST || {})[id] }; if (!s.file && !s.figure) return null;
    const keep = window.MALIBU_ARMOR_TEST, M = window.MALIBU_ARMOR, scale = M.scale; window.MALIBU_ARMOR_TEST = { file: s.file, figure: s.figure }; M.scale = s.scale || 1;
    try { return await M.place(S); } finally { window.MALIBU_ARMOR_TEST = keep; M.scale = scale; }
  }
  return { slots, place, patriot: S => MALIBU_ARMOR.worn(S, 'patriot') };
})();
