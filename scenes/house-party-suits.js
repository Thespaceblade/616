// 616 | House Party Protocol (Iron Man 3, 2013): who takes part, and the slot each of them flies or stands in. scenes/house-party.js reads this.
//
// SUITS has one row for each suit of Tony Stark's that a source puts in the fight at the port. THE MARKS OF `BUILT` BELOW ARE IN THE ARMOR
// LIBRARY (core/armor-party.js, which says how sure each design is); every other slot is empty. The Marks I to VII were lost with the house in
// Malibu and must not stand in for them; nor may a suit of one's own design, a recolour or a silhouette.
//
// WHAT AN EMPTY SLOT SHOWS. Its flight, and only what does not depend on the suit's design: one far-off thruster light, the trail behind it and the
// light it throws on ground, water and smoke. It fades out between FAR and NEAR metres from the eye (core/armada.js), and nearer than that the slot
// shows nothing at all. How many nozzles a suit has and where they are is not known here, so it is one light and not two.
//
// TO FILL A SLOT, with no change to the scene:
//   suit   a key of ARMOR.SUITS (core/armor.js), once the library has that very mark: suit: 'mark33'. Add its file to NEED.houseParty in core/engine.js.
//   file   or a model file, 'assets/models/mark-33.glb', in the format scenes/malibu-armor.js describes under A (named joints and thrusters),
//          in metres. A file in other units needs `scale` in its row; the flames keep their size. Without one of the 14 joints the slot stays empty and the
//          console says which is missing
//   Up to three suits within 90 m of the eye are drawn whole (one on a phone): up to 60,000 triangles and about 85 draws each. The others are drawn from
//   a far copy that core/armada.js makes of the same figure: one draw each, and 6,588 triangles for a suit as fine as the library's Mark III. Then: node tools/perf/run.mjs --ci --update houseParty.
//
// Row: { mark, name, type, colours, seen, src, by, suit, file, lane, t, to, end }
//   name     the nickname, null where no source gives one             type   what kind of suit it is said to be
//   colours  only as a source states them, else null                  by     how sure name and type are: 'press' (effects houses, licensed figures,
//   seen     what a source says it does in this fight, else null              news), 'fan' (only lists made by fans agree on it), 'none'
//   src      keys of SOURCES. A source with `search` was NOT opened: what it says is known only from search results, page not opened. Those
//            rows are leads to check and not checked facts (Fandom, Marvel.com, IMDb and BigBadToyStore refuse automated reading).
//   lane, t, to, end    (and face, [x, z], the way it looks; without it, towards the two men on the walkway) its place in this scene's own staging, not in the film's: which stream it comes in with, the second it arrives, where it
//                       stops, and how: 'hover', or 'land' on something solid. Metres: x east, y up, z south, the quay's edge at z = 0.
//
// HOW MANY. Weta Digital, who made most of the battle, count 36 suits (weta, artofvfx, fxguide, cgw). A news report of 2013 counts 30 (cbm), an
// animator quoted by cgw says 32, and fxguide also speaks of 32 new designs. 36 is used, as the maker's own number. Wikipedia names the Marks VIII to
// XLI, 34 suits, as the ones that appear; with the Mark XLII that is 35 rows. ONE OF THE 36 IS NOT IDENTIFIED: it has a row without a
// mark, so that the full number has a slot. (It may be the Iron Patriot, which would make the sum right, but no source says so.) 35 of them fly in
// here; the Mark XLII, the 36th, comes later in the film.
window.HOUSE_PARTY = (() => {
  // [what it is, link, 'search' where the page was not opened]
  const SOURCES = {
    weta: ['Weta FX, Iron Man 3', 'https://www.wetafx.co.nz/films/filmography/iron-man-3'],
    artofvfx: ['The Art of VFX, Guy Williams and Aaron Gilman of Weta Digital', 'https://www.artofvfx.com/4380/'],
    fxguide: ['fxguide, Iron Man 3: more suits to play with', 'https://www.fxguide.com/?p=42731'],
    cgw: ['Computer Graphics World, Stark Realities', 'https://www.cgw.com/Publications/CGW/2013/Volume-36-Issue-4-May-June-2013-/Stark-Realities.aspx'],
    cbm: ['Comic Book Movie, on Weta and the battle (30 suits)', 'https://comicbookmovie.com/iron-man/weta-digital-showcases-their-vfx-from-iron-man-3-climactic-battle-a88490', 'search'],
    wiki: ['Wikipedia, Iron Man’s armor (Marvel Cinematic Universe)', 'https://en.wikipedia.org/wiki/Iron_Man%27s_armor_(Marvel_Cinematic_Universe)'],
    film: ['Wikipedia, Iron Man 3', 'https://en.wikipedia.org/wiki/Iron_Man_3'],
    list: ['SuperHeroHype forum, a fan’s list of names and types (March 2013)', 'https://forums.superherohype.com/threads/iron-man-hall-of-armors.455137/'],
    guide: ['Comics Conversations, a guide to the armory (March 2013)', 'https://comicsconversations.blogspot.com/2013/03/a-brief-guide-to-iron-mans-armory.html'],
    vocal: ['Vocal, a fan’s account of all the armors', 'https://vocal.media/geeks/all-iron-man-armors-explained-from-mark-i-till-mark-lxxxv'],
    blocks: ['Down the Blocks, a collector’s guide', 'https://downtheblocks.blogspot.com/p/iron-man-hall-of-armor-minifig.html'],
    sideshow: ['Sideshow, Iron Man 3 fun facts', 'https://www.sideshow.com/blog/iron-man-3-fun-facts'],
    ht17: ['Hot Toys MMS212, Heartbreaker', 'https://www.bigbadtoystore.com/Product/VariationDetails/74602', 'search'],
    ht21: ['Hot Toys, Midas', 'https://www.sideshow.com/collectibles/marvel-iron-man-mark-xxi-midas-hot-toys-907076', 'search'],
    ht22: ['Hot Toys MMS272, Hot Rod', 'https://www.toyark.com/?p=146002', 'search'],
    ht24: ['Hot Toys, Tank', 'https://www.newegg.com/p/021-000Q-003X8', 'search'],
    ht25: ['Hot Toys MMS277, Striker', 'https://www.bigbadtoystore.com/Product/VariationDetails/75883', 'search'],
    ht26: ['Hot Toys, Gamma', 'https://www.sideshow.com/collectibles/marvel-iron-man-mark-xxvi-gamma-hot-toys-902578', 'search'],
    ht27: ['Hot Toys, Disco', 'https://www.sideshow.com/collectibles/marvel-iron-man-mark-xxvii-disco-hot-toys-902771', 'search'],
    ht33: ['Hot Toys, Silver Centurion', 'https://www.sideshow.com/collectibles/marvel-iron-man-silver-centurion-mark-33-hot-toys-9021001/', 'search'],
    ht35: ['Hot Toys PPS002, Red Snapper', 'https://www.sideshow.com/collectibles/marvel-iron-man-mark-xxxv-35-red-snapper-hot-toys-902042/', 'search'],
    ht38: ['Hot Toys MMS215, Igor', 'https://www.bigbadtoystore.com/Product/VariationDetails/74586', 'search'],
    ht40: ['Hot Toys, Shotgun', 'https://www.sideshow.com/collectibles/marvel-iron-man-mark-xl-shotgun-hot-toys-902494/'],
    bones: ['ComicBook.com, Bones', 'https://comicbook.com/marvel/news/hot-toys-iron-man-3-bones-mark-xli/', 'search'],
  };
  const BUILT = [16, 17, 22, 24, 33, 35, 37, 38, 39, 40, 41];   // the marks core/armor-party.js has
  const s = (mark, name, type, colours, seen, by, src, lane, t, to, end = 'hover') => ({ mark, name, type, colours, seen, by, src: mark ? ['wiki', ...src] : src, suit: BUILT.includes(mark) ? 'mark' + mark : null, file: null, lane, t, to, end });
  const SUITS = [
    // no source names the first seven. A fan wiki has a full-length picture of each, without saying where the pictures come from, so none is built from them
    s(8, null, null, null, null, 'press', [], 1, 11.0, [31.3, 48, 52.6], 'hover'),
    s(9, null, null, null, null, 'press', [], 1, 9.6, [56.6, 38, 45.7], 'hover'),
    s(10, null, null, null, null, 'press', [], 1, 11.6, [15, 60, 55.2], 'hover'),
    s(11, null, null, null, null, 'press', [], 2, 14.2, [-96, 72, 4]),
    s(12, null, null, null, null, 'press', [], 2, 14.8, [-120, 64, 28]),
    s(13, null, null, null, null, 'press', [], 2, 15.4, [-146, 78, 12]),
    s(14, null, null, null, null, 'press', [], 2, 16.0, [-170, 68, 34]),
    s(15, 'Sneaky', 'stealth suit', 'chrome, darker or lighter at will (a fan’s list)', 'named among the suits of the protocol', 'press', ['sideshow', 'list', 'blocks'], 3, 10.4, [74.3, 44, 53.5], 'hover'),
    s(16, 'Nightclub', 'stealth suit', 'red in the film, black in some promotional art (a collector’s note)', 'one of the suits the makers name in the finale', 'press', ['fxguide', 'list', 'blocks'], 3, 9.0, [86.4, 12.6, -40.1], 'hover'),
    s(17, 'Heartbreaker', 'artillery level RT suit (a large repulsor in the chest)', null, 'one of the suits the makers name in the finale', 'press', ['fxguide', 'ht17', 'guide', 'list'], 0, 6.4, [78.7, 12.8, -38.8], 'hover'),
    s(18, 'Casanova', 'stealth artillery level RT suit', null, null, 'fan', ['list', 'blocks'], 3, 11.2, [94.3, 56, 61.2], 'hover'),
    s(19, 'Tiger', 'high velocity prototype', null, null, 'fan', ['list', 'blocks', 'vocal'], 3, 13.6, [64, 50, -92]),
    s(20, 'Python', 'long distance suit', 'gold and black (a fan’s account)', null, 'fan', ['list', 'blocks', 'vocal'], 3, 14.4, [8, 62, -96]),
    s(21, 'Midas', 'high altitude suit', 'metallic gold, with silver', 'named among the suits of the protocol', 'press', ['sideshow', 'ht21', 'list'], 3, 11.0, [58.6, 72, 76.7], 'hover'),
    s(22, 'Hot Rod', 'War Machine 2.0 prototype', 'flames painted on the legs; the colour of Tony Stark’s car', 'one of the suits the makers name in the finale', 'press', ['fxguide', 'sideshow', 'ht22'], 0, 7.4, [80.7, 17.2, -34.7], 'hover'),
    s(23, 'Shades', 'extreme heat suit', null, null, 'fan', ['list', 'blocks'], 3, 16.0, [-46, 58, -104]),
    s(24, 'Tank', 'heavy combat suit', 'metallic brown and gold', null, 'press', ['ht24', 'list'], 4, 9.6, [87.2, 9.62, -47.6], 'land'),
    s(25, 'Striker', 'heavy construction suit, with pneumatic hammers for arms', null, null, 'press', ['ht25', 'list'], 4, 10.6, [33, 70, 40], 'hover'),
    s(26, 'Gamma', 'heavy construction upgrade', null, null, 'press', ['ht26', 'list'], 4, 9.8, [46.4, 30, 41.5], 'hover'),
    s(27, 'Disco', 'chameleon suit', 'metallic blue and orange', null, 'press', ['ht27', 'list'], 4, 10.9, [107.2, 36, 52.9], 'hover'),
    s(28, 'Jack', 'radiation zone suit', null, null, 'fan', ['list', 'blocks'], 4, 10.8, [38.7, 58, 76.9], 'hover'),
    s(29, 'Fiddler', 'nimble construction suit', null, null, 'fan', ['list', 'blocks', 'vocal'], 4, 13.4, [-154, 56, -78]),
    s(30, 'Blue Steel', 'Silver Centurion prototype', null, null, 'fan', ['list', 'blocks'], 5, 11.4, [8.5, 46, 44.9], 'hover'),
    s(31, 'Piston', 'high velocity Centurion suit', null, null, 'fan', ['list', 'blocks'], 5, 11.5, [126.5, 66, 66], 'hover'),
    s(32, 'Romeo', 'enhanced RT suit', null, null, 'fan', ['list', 'blocks'], 5, 14.8, [-122, 36, 84]),
    s(33, 'Silver Centurion', 'enhanced energy suit', 'red and silver', 'named among the suits of the protocol; from search results only: Killian puts a hand through its chest', 'press', ['ht33', 'sideshow', 'guide'], 0, 8.0, [82.6, 12.1, -37.5], 'hover'),
    s(34, 'Southpaw', 'disaster rescue prototype', null, null, 'fan', ['list', 'blocks'], 5, 15.6, [-150, 46, 102]),
    s(35, 'Red Snapper', 'disaster rescue suit, with long arms and claws', 'metallic red, gold, grey and silver', null, 'press', ['ht35', 'guide'], 5, 10.2, [85.4, 16.9, -36.5], 'hover'),
    s(36, 'Peacemaker', 'riot control suit', null, null, 'fan', ['list', 'blocks'], 5, 16.4, [-184, 52, 88]),
    s(37, 'Hammerhead', 'deep sea suit', null, 'one of the suits the makers name in the finale', 'press', ['fxguide', 'list'], 5, 9.8, [76.5, 19.6, -33.1], 'hover'),
    s(38, 'Igor', 'heavy lifting suit', 'blue, silver and white, worn', 'from search results only: J.A.R.V.I.S. sends it to steady a structure that is falling', 'press', ['ht38', 'guide'], 0, 8.8, [76.3, 9.62, -47.1], 'land'),
    s(39, 'Starboost', 'sub-orbital suit (also called Gemini)', null, null, 'press', ['guide', 'list'], 1, 9.4, [74.3, 16.4, -37.2], 'hover'),
    s(40, 'Shotgun', 'hyper velocity suit', 'metallic blue and silver', 'Tony Stark uses it at close quarters against Killian', 'press', ['fxguide', 'ht40', 'guide'], 1, 8.4, [73.1, 12.3, -40.7], 'hover'),
    s(41, 'Bones', 'skeleton suit: light, its frame showing', 'black with gold plating', null, 'press', ['bones', 'list'], 1, 10.4, [70.8, 17.4, -38.8], 'hover'),
    // the one of the 36 that no source identifies
    s(null, null, null, null, null, 'none', ['weta'], 2, 16.6, [-196, 80, 16]),
    // Not with the others: it comes late, in pieces. Kept here so that the list is whole; the scene does not fly it (t: null).
    { ...s(42, null, 'flies in separate parts, called by chips in his body', 'mostly gold, the reverse of the main suits', 'arrives after the others', 'press', ['fxguide'], 0, null, null), late: true },
  ];
  // Late arrival of the Mark XLII: from the brief of this event, not from one of the sources above.

  // (The 2 and the 14 below are where the civilian draws its colours from: brown eyes and dark hair for both, and each man's own skin. The scene moves them.)
  // People. at: metres, feet; face: the way they look, as a turn about y (0 is south); tall: metres. figure: (S, slot) => Object3D standing at the
  // origin, facing +z, or null while there is no fit model: then nothing is drawn. have: what this site has of them, and why it is or is not used.
  const PEOPLE = {
    ellis: { name: 'President Ellis, held in the Iron Patriot', at: [42, 17.6, 33], face: 1.1, tall: 1.95, hung: true, figure: S => { const f = ARMOR.figure(S, 'patriot'); ARMOR.pose(f, ARMOR.SUITS.patriot.own.hung); return f; },
      have: 'The Iron Patriot of core/armor-patriot.js. Its helmet does not open, so Ellis himself is not seen. It hangs over the deck of the tanker, on the bare ropes of the crane at x = 42: this scene’s own staging.' },
    killian: { name: 'Aldrich Killian', at: [33, 13.7, 26.2], face: 1.1, tall: 1.83, figure: null, have: 'No model of him, or of an Extremis soldier.' },
    tony: { name: 'Tony Stark, without a suit', at: [80.9, 9.62, -46.9], face: -.1, up: .22, tall: 1.74, figure: S => CH.figure(S, 'civilian', 2, 0, { head: 'tony', outfit: 'mj', build: 'average', hair: 'short', beard: 'goatee', pose: 'stand' }), have: 'The civilian figure with the face named tony, in plain dark clothes. What he wears at the port is in no source that was opened: the clothes are judged.' },
    rhodes: { name: 'James Rhodes, without a suit', at: [79.1, 9.62, -47.5], face: -.2, up: .16, tall: 1.73, figure: S => CH.figure(S, 'civilian', 14, 0, { head: 'rhodes', outfit: 'plain', build: 'average', hair: 'crew', beard: '', pose: 'stand' }), have: 'The civilian figure with the face named rhodes, made by hand and no actor’s likeness, in plain dark clothes (judged).' },
    pepper: { name: 'Pepper Potts', at: null, face: 0, tall: 1.68, figure: null, have: 'scenes/monaco.js has her, dressed for the Grand Prix. Where she is while the armors arrive is not in a source, so she is not placed.' },
  };
  return { SOURCES, SUITS, PEOPLE, COUNT: { used: 36, by: ['weta', 'artofvfx', 'fxguide', 'cgw'], other: [[30, 'cbm'], [32, 'cgw']], rows: SUITS.length, unidentified: SUITS.filter(s => !s.mark).length } };
})();
