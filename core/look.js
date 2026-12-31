// 616 — the shared look. One place for what makes a view read as finished:
// one sun, moon, sky and weather for every scene from where and when it is (WHEN), a sun shadow fitted to each view, contact shadows,
// and (on desktop) the screen passes: ambient occlusion, reflections on wet and polished ground, sun haze, bloom, grade.
// Load after three.js and before scenes.js.
window.LOOK = (() => {
  const T = THREE, q = new URLSearchParams(location.search), C = v => new T.Color(v);

  // ---------- tier: phones get the light path (small shadow map, no screen passes)
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  let weak = null; try { weak = sessionStorage.getItem('nycLite') && 'lite'; } catch {}   // set for this visit when the graphics card gave up twice (engine.js)
  const pinned = q.get('look') || weak;
  const L = {
    tier: pinned === 'lite' || pinned === 'full' ? pinned
      : (innerWidth < 760 || (coarse && Math.min(screen.width, screen.height) < 820)) ? 'lite' : 'full',
    cine: q.get('cine') !== '0', ao: q.get('ao') !== '0', bloom: q.get('bloom') !== '0', ssr: q.get('ssr') !== '0', dof: q.get('dof') !== '0', wide: q.get('wide') !== '0', blobs: q.get('blobs') !== '0',
    stats: { ms: 0, fps: 0, level: 0 }, scale: 1,
  };

  // ---------- what each kind of light gets from this module. The sky and the light themselves come from world() below:
  // a kind is only the name of an hour and its weather (nameOf), and holds what is left for the passes and the ground.
  //   see: how far one sees, metres [haze begins, nothing but haze]    lit: window light    wet: wet ground
  //   soft: shadow penumbra growth per metre between caster and receiver    blob: contact shadow opacity
  //   glow: sun haze    env: reflection strength
  const P = {
    midday: { see: [500, 3600], lit: .1, soft: .035, blob: .3, glow: .08, env: 1 },
    overcast: { see: [350, 2600], lit: .2, soft: .14, blob: .64, glow: 0, env: .9 },
    golden: { see: [350, 2600], lit: .4, soft: .05, blob: .32, glow: .55, env: 1 },
    dusk: { see: [400, 3000], lit: .9, soft: .05, blob: .34, glow: .5, env: 1 },
    night: { see: [300, 2600], lit: 1.7, soft: .06, blob: .5, glow: 0, env: 1 },
    wetNight: { see: [200, 2200], lit: 1.8, wet: true, soft: .08, blob: .5, glow: 0, env: 1.5 },
    snow: { see: [160, 1900], lit: 1.6, soft: .08, blob: .42, glow: 0, env: 1.2 },
    smoke: { see: [160, 1800], lit: .15, soft: .1, blob: .42, glow: .7, env: .8 },
    // The Incursion and Battleworld shade and haze themselves; they take the glow pass and the vignette.
    incursionOwn: { screen: 1, soft: .06, blob: 0, glow: 0, env: 1 },
    // The whole-city map: seen across tens of kilometres.
    map: { soft: .03, blob: 0, glow: .3, env: 1 },
  };
  // Scenes whose kind is not a matter of hour and weather. (A scene may also set S.lookAs before it is built.)
  const SCENES = { today: 'map', incursion: 'incursionOwn', world: 'night' };
  // The picture each kind gets: air (distance fades to the sky colour), bloom [amount, threshold in scene light],
  // occlusion depth, grade and vignette.
  const NIGHT = { night: 1, wetNight: 1, snow: 1, incursionOwn: 1 };
  const CINE = {
    day: { ao: 1.1, bloom: [.22, 4.2], grade: { sat: 1.06, con: 1.08, gain: [1.03, 1, .97], lift: [.012, .008, .004] }, vig: .26 },
    dark: { ao: 1.3, bloom: [.6, 2.4], grade: { sat: 1.02, con: 1.08, gain: [1.02, 1, .98], lift: [.004, .008, .016] }, vig: .36 },
    overcast: { ao: 1.3, bloom: [.18, 4.2], grade: { sat: 1, con: 1.1, gain: [1.01, 1, 1], lift: [.006, .006, .008] }, vig: .28 },
    smoke: { air: .8, ao: 1.6, bloom: [.3, 3.4], grade: { sat: .9, con: 1.12, gain: [1.05, 1, .92], lift: [.012, .008, 0] }, vig: .36 },
    golden: { air: .3, ao: .8, bloom: [.36, 3.2], grade: { sat: 1.06, con: 1.04, gain: [1.02, 1, .99], lift: [.014, .006, .006] }, vig: .26 },
    dusk: { air: .3, ao: .8, bloom: [.42, 2.8], grade: { sat: 1.06, con: 1.04, gain: [1.02, 1, .99], lift: [.014, .006, .006] }, vig: .26 },
    map: { air: .03, ao: 1., bloom: [.15, 4.2], grade: { sat: 1.12, con: 1.14, gain: [1.02, 1, .98], lift: [.008, .006, .006] }, vig: .22 },
    incursionOwn: { air: 0, ao: 0, bloom: [1.5, .22], grade: { sat: 1, con: 1, gain: [1, 1, 1], lift: [0, 0, 0] }, vig: .2 },
  };
  // A film's own cast, where it has one: laid over the kind's grade.
  const FILM = {
    steel: { sat: 1.02, con: 1.08, gain: [1, 1, 1.01], lift: [.004, .006, .014] },          // The Avengers, Age of Ultron: cool, hard daylight
    warm43: { sat: .94, con: 1.07, gain: [1.04, 1.01, .93], lift: [.016, .008, .002] },        // The First Avenger: amber period stock
    tealOrange: { sat: 1.02, con: 1.1, gain: [1.02, 1, .98], lift: [.003, .008, .016] },     // street-level nights: warm lamps, cool shade
    doom: { sat: .97, con: 1.05, gain: [.97, 1.02, .98], lift: [0, .006, .004] },          // Doomsday: a green cast in the dark
  };
  const FILMS = { battle: 'steel', heist: 'steel', damage: 'steel', ultron: 'steel', rebirth: 'warm43', expo43: 'warm43',
    kitchen: 'tealOrange', josie: 'tealOrange', harlem: 'tealOrange', coney: 'tealOrange', incursion: 'doom' };

  // ---------- where and when
  // A scene states four things: where it is, the date, the local clock hour and the weather. The sun, the moon and its
  // phase, the stars, the colours of the sky, the clouds, the haze, the key and fill light, the exposure and the
  // reflections all follow from them (world() here, core/sky.js for the sky itself). A scene has no sky or light code.
  //   at: a place below, or [latitude, longitude] (with tz: an IANA time zone, unless a place below is within 600 km:
  //       then its zone serves; with neither, the hour counts as standard time of that longitude)    date: 'YYYY-MM-DD'
  //   hour: on the clocks there, daylight saving included    weather: a state of WEATHER, or its weights
  //   see: [near, far] metres one sees through the haze, where the weather's own range does not fit (open water, an airfield)
  //   light: { key, fill, exposure, mist }: factors on what the hour gives (1 unsaid), for a scene without the lamps a night or a
  //        dark street here is set for (a bare coast). The sun and the moon stay where they stand.
  //   air: how much cleaner the air is than over a city, 0 (unsaid) to 1 (the poles, high mountains): a low sun reddens less there
  //   facing: the bearing a scene's -z looks along, for one laid out along something that has a heading, an aircraft (0, north, unsaid)
  //   sun: [bearing, height] in degrees: the last resort, for a picture that cannot do without the light it was composed
  //        in. The sun stands there whatever the date and hour say. Not in use: list any scene that takes it in the README.
  // Sources. The year is the one this site gives the event (pages/data.js). Day, month and hour are JUDGED from the
  // film's season unless the row's note names what the site records; no film gives an hour. Where the real sun of a
  // judged date stood differently from the light a scene was composed in, the hour or the date was moved until the
  // sun stood about as high as before ("moved"); the physics is the same for every row.
  const PLACES = {
    nyc: { at: [40.7128, -74.006], tz: 'America/New_York', glow: .7 }, dc: { at: [38.89, -77.036], tz: 'America/New_York', glow: .55 },
    sf: { at: [37.79, -122.425], tz: 'America/Los_Angeles', glow: .55 }, london: { at: [51.507, -.08], tz: 'Europe/London', glow: .7 },
    leipzig: { at: [51.4186, 12.2211], tz: 'Europe/Berlin', glow: .25 }, venice: { at: [45.438, 12.3359], tz: 'Europe/Rome', glow: .3 },
    indian: { at: [16.92002, 72.9353], tz: 'Asia/Kolkata', glow: 0 },   // the title card of Captain America: The Winter Soldier
    kunar: { at: [34.85, 71.1], tz: 'Asia/Kabul', glow: .04 },
    malibu: { at: [34.0031, -118.8068], tz: 'America/Los_Angeles', glow: .12 }, longbeach: { at: [33.77, -118.19], tz: 'America/Los_Angeles', glow: .6 },
  };
  const WHEN = {
    scale: { at: 'sf', date: '2015-07-17', hour: 9.6, weather: 'clear' },   // the test scene of core/scale.js: a morning, so that the sun comes in at its east window
    // the site's own present (owner's choice): a clear evening late in August, the sun 28 degrees up in the west
    today: { at: 'nyc', date: '2026-08-22', hour: 17.2, weather: 'clear' },
    sanctumToday: { at: 'nyc', date: '2026-08-22', hour: 18.1, weather: 'clear' },
    newavengers: { at: 'nyc', date: '2026-08-22', hour: .5, weather: 'clear' },                 // the front page's tower, lit up: half past midnight, the moon just down
    rebirth: { at: 'nyc', date: '1943-06-22', hour: 18.2, weather: 'clear', see: [70, 5900] },   // moved: a low evening sun down the street (war time, an hour ahead)
    // The First Avenger: the site has February 1945 for the train and the year alone for the flight (days and hours judged).
    // The factory is freed by night, in November 1943 in the film; the date only places the moon where the yard was composed, high in the south-west.
    hydraFactory: { at: [47.2, 12.6], tz: 'Europe/Vienna', glow: .1, date: '1943-11-11', hour: 1, weather: 'clear', see: [220, 5200], light: { key: 1.9, fill: 1.6 } },
    hydraTrain: { at: [47.1, 12.7], tz: 'Europe/Vienna', glow: 0, date: '1945-02-24', hour: 11, weather: 'flurry', see: [260, 5600] },   // the sun where the scene was composed: 30 degrees up in the south-south-east
    valkyrie: { at: [79, -8], tz: 'Etc/GMT+1', glow: 0, air: 1, facing: 255, date: '1945-03-30', hour: 12.3, weather: 'cloud:.3', see: [2600, 27000] },   // flying to New York; the low midday sun of the Arctic spring off the left bow
    expo43: { at: 'nyc', date: '1943-06-14', hour: 22, weather: 'clear' },   // moved: full night needs 22 h in June
    expo: { at: 'nyc', date: '2010-06-05', hour: 22.5, weather: 'clear' },   // moved likewise; no moon until after midnight: the fair's own light
    harlem: { at: 'nyc', date: '2010-06-02', hour: 22, weather: 'clear', light: { key: 1.25, fill: 1.6 } },   // the moon not yet up: the street's own lamps and the city's glow
    times: { at: 'nyc', date: '2011-04-21', hour: 14, weather: 'overcast' },
    battle: { at: 'nyc', date: '2012-05-04', hour: 14.3, weather: 'clear' },
    caveescape: { at: 'kunar', date: '2008-04-01', hour: 16.6, weather: 'clear', see: [900, 6800] },   // the site has only the year; day and hour judged: a low sun raking across the cliff, about 17 degrees up in the west
    // Iron Man: the film shows a clear night and no more. The dates only place the moon, and are shown nowhere: the real one stands
    // where the light of each scene was composed, over the water beside the headland and before the roof.
    malibuFlight: { at: 'malibu', date: '2008-04-18', hour: 2, weather: 'clear', see: [260, 5200], light: { key: 1.7, fill: 1.5, mist: 0 } },   // a bare coast with no light but the moon's
    malibuAttack: { at: 'malibu', date: '2012-12-22', hour: 14.4, weather: 'broken', see: [500, 9000] },   // Iron Man 3, by day at Christmas (day and hour judged): the sun 23 degrees up in the south-west
    starkroof: { at: 'longbeach', date: '2008-09-14', hour: 23, weather: 'clear', see: [260, 3000] },
    heist: { at: 'nyc', date: '2012-05-04', hour: 14.3, weather: 'clear' },
    damage: { at: 'nyc', date: '2012-05-04', hour: 14.2, weather: 'smoke' },
    centralpark: { at: 'nyc', date: '2012-05-05', hour: 12.2, weather: 'clear' },
    ultron: { at: 'nyc', date: '2015-05-01', hour: 23, weather: 'clear' },
    sanctum: { at: 'nyc', date: '2016-10-24', hour: 13, weather: 'overcast', see: [300, 2300] },   // late October: this site's own note on the scene
    ferry: { at: 'nyc', date: '2016-09-23', hour: 13.5, weather: 'clear', see: [700, 7600] },
    coney: { at: 'nyc', date: '2016-10-14', hour: 22, weather: 'clear' },
    village: { at: 'nyc', date: '2018-04-27', hour: 11.5, weather: 'overcast', see: [220, 2300] },
    grc: { at: 'nyc', date: '2024-04-18', hour: 21.5, weather: 'clear' },
    reveal: { at: 'nyc', date: '2024-07-10', hour: 19.1, weather: 'clear' },
    bridge: { at: 'nyc', date: '2024-10-25', hour: 14, weather: 'overcast:.5' },   // autumn, grey with the sun coming through: the scene's own note (day and hour judged)
    liberty: { at: 'nyc', date: '2024-11-15', hour: 21, weather: 'clear', see: [500, 6400] },
    rockefeller: { at: 'nyc', date: '2024-12-24', hour: 22, weather: 'snow', see: [160, 1500] },   // Christmas Eve: pages/data.js (the series' Christmas party)
    gargantos: { at: 'nyc', date: '2025-05-10', hour: 12, weather: 'clear', see: [260, 2600] },
    queens: { at: 'nyc', date: '2016-05-03', hour: 11, weather: 'clear' },
    josie: { at: 'nyc', date: '2025-10-17', hour: 23, weather: 'rain', see: [90, 1300] },
    kitchen: { at: 'nyc', date: '2026-03-06', hour: 23, weather: 'rain', see: [120, 1500] },
    void: { at: 'nyc', date: '2027-05-01', hour: 14, weather: 'clear' },
    dodc: { at: 'nyc', date: '2027-08-20', hour: 9.4, weather: 'clear', see: [900, 7000] },
    roosevelt: { at: 'nyc', date: '2027-08-20', hour: 18.6, weather: 'clear', see: [1100, 8000] },
    leipzig: { at: 'leipzig', date: '2016-05-07', hour: 17, weather: 'veiled', see: [900, 7600] },   // moved: 33 degrees up in the west-south-west, through high cloud
    londonGreenwich: { at: 'london', date: '2013-11-08', hour: 11, weather: 'clear', air: .8, see: [900, 6500] },   // November, when the film came out (day and hour judged): the sun low in the south, beside the domes, in clear morning air, so it is daylight and not a sunset
    londonBridge: { at: 'london', date: '2024-07-06', hour: 15.5, weather: 'overcast', see: [220, 2600], light: { exposure: .65 } },   // the attack: a grey, heavy afternoon in the film (day and hour judged)
    londonCamden: { at: 'london', date: '2024-05-17', hour: 22.5, weather: 'clear', see: [260, 2200] },
    sfBuenaVista: { at: 'sf', date: '2015-07-17', hour: 9.4, weather: 'clear', see: [700, 9500] },
    sfLombard: { at: 'sf', date: '2018-05-12', hour: 9.4, weather: 'clear', see: [700, 9500] },
    sfCalifornia: { at: 'sf', date: '2024-04-06', hour: 15.5, weather: 'clear', see: [700, 9500] },
    lemurianStar: { at: 'indian', date: '2014-07-09', hour: .2, weather: 'clear', see: [500, 7000], facing: 270, light: { key: 1, fill: 1.7 } },   // the moon 33 degrees up, off the port quarter (day, hour and heading judged)
    elevatorFight: { at: 'dc', date: '2014-07-09', hour: 10.2, weather: 'fair', see: [900, 8200] },   // three days before the Triskelion falls; a morning, so that the sun is on the lift's side (judged)
    highwayFight: { at: 'dc', date: '2014-07-11', hour: 15.2, weather: 'broken', see: [900, 8200] },   // after the lift, the day before the Triskelion falls; day and hour are judged
    triskelion: { at: 'dc', date: '2014-07-12', hour: 15.8, weather: 'broken', see: [900, 8200] },   // a summer afternoon; hour as this site had it (judged)
    monaco: { at: [43.7356, 7.4227], tz: 'Europe/Monaco', glow: .3, date: '2010-05-16', hour: 9.8, weather: 'clear', see: [500, 6500] },   // the Grand Prix's own Sunday in 2010; a bright morning, the sun over the harbour (hour judged)
    // The Incredible Hulk: filmed here in the second half of 2007, and the daylight in it is low and warm under broken cloud. So the middle of
    // September, the sun 31 degrees up in the west-south-west, on the front of University College (year as in pages/data.js; day and hour judged)
    culver: { at: [43.6615, -79.3956], tz: 'America/Toronto', glow: .7, date: '2010-09-15', hour: 16.4, weather: 'broken', see: [500, 6000] },
    airForceOne: { at: [25.727, -80.093], tz: 'America/New_York', glow: 0, air: 1, facing: 300, date: '2012-12-23', hour: 13.2, weather: 'cloud:.45', see: [9000, 60000] },   // Iron Man 3, by day at Christmas (year, day and hour judged): the sun 40 degrees up behind the left shoulder
    randys: { at: [33.9618, -118.37037], tz: 'America/Los_Angeles', glow: .6, date: '2010-04-06', hour: 9.01, weather: 'clear', see: [400, 9000] },   // the morning after the party: the sun 103 degrees east of north, 29 up (day and hour judged)
    // Iron Man 3: Christmas 2012 (the year from Marvel's timeline, the season from the film; day and hour judged). The real moon of that night is nearly full and high.
    houseParty: { at: [25.774, -80.17], tz: 'America/New_York', glow: .8, date: '2012-12-25', hour: 22, weather: 'clear', see: [500, 5200], light: { key: 1.15, fill: 1.2 } },
    puenteantiguo: { at: [35.3718, -105.9516], tz: 'America/Denver', glow: .02, date: '2010-06-05', hour: 16.8, weather: 'clear', see: [500, 11500] },   // the town's set near Galisteo, New Mexico. The day after the night at the hammer (the crater's row), as in the film; the hour is judged: the sun stands where the scene was composed for it, in the west
    // Thor: The Dark World: another world, so no real sun. The place is where it was filmed, round Landmannalaugar in Iceland; the day is the film's first in
    // cinemas, and stands for nothing. The stills light everybody from behind, by a low, dull pink light under a broken deck: sun puts it there (judged)
    svartalfheim: { at: [63.98, -19.06], tz: 'Atlantic/Reykjavik', glow: 0, date: '2013-10-30', hour: 14, sun: [322, 8], weather: 'overcast', see: [1500, 24000], light: { key: .42, fill: 1.05, exposure: 1.18 } },
    // Thor: a night of heavy rain in New Mexico is what the film gives. The place is the country it was shot in, near Galisteo. Date and hour are judged:
    // the night before this site's Stark Expo, since Iron Man 2 sends Coulson to New Mexico just before it; the moon is down. Overcast for the closed
    // deck; rain at half weight, for its darker haze only: above that the sky would draw its own, and the scene has rain that its lamps light and roofs stop.
    hammercrater: { at: [35.35, -106.0], tz: 'America/Denver', glow: .04, date: '2010-06-04', hour: 23, weather: 'overcast:1,rain:.5', see: [40, 1500] },
    veniceRialto: { at: 'venice', date: '2024-06-27', hour: 12.7, weather: 'clear', see: [200, 1700] },   // a school trip in early summer; just after midday the sun stands where the scene's own light did (163 degrees), but higher
    dcmonument: { at: 'dc', date: '2016-09-17', hour: 16.4, weather: 'clear', see: [900, 8200] },
    dcwhitehouse: { at: 'dc', date: '2027-04-10', hour: 16.9, weather: 'clear', see: [900, 8200] },   // spring flower beds: pages/data.js
    dchains: { at: 'dc', date: '2027-04-03', hour: 16.9, weather: 'clear', see: [900, 8200] },
  };
  // <astro> (tools read from here to the closing mark: plain arithmetic, no three.js)
  const RAD = Math.PI / 180, zones = {}, whens = {};
  // Hours the clocks of a zone are ahead of UTC on a date: the browser's own time-zone table, so daylight saving,
  // its changing rules and the war time of 1943 are right. Without the table: the place's mean time.
  function ahead(tz, y, m, d, lon) {
    const id = tz + '/' + y + '/' + m + '/' + d; if (id in zones) return zones[id];
    let off = Math.round(lon / 15);
    if (tz) try {
      const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
      const at = ms => { const p = {}; for (const q of f.formatToParts(new Date(ms))) p[q.type] = +q.value; return (Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - ms) / 36e5; };
      const noon = Date.UTC(y, m - 1, d, 12); off = at(noon - at(noon) * 36e5);
    } catch (e) {}
    return zones[id] = off;
  }
  // The time zone of bare coordinates: that of the nearest place of PLACES, if it is within 600 km.
  function zoneNear([la, lo]) {
    let best = null, d = 5.4;   // degrees of arc
    for (const n in PLACES) { const [a, b] = PLACES[n].at, r = Math.hypot(a - la, (b - lo) * Math.cos(la * RAD)); if (r < d) { d = r; best = PLACES[n].tz; } }
    if (!best && typeof console !== 'undefined') console.warn('look: no time zone for ' + la + ', ' + lo + ' (give the row tz, or add the place to PLACES); its hour is taken as standard time');
    return best;
  }
  // A row of WHEN made ready: latitude, longitude, and the Julian date of 0 h on the clocks there.
  function ready(row, over = {}) {
    const pl = typeof row.at === 'string' ? PLACES[row.at] : { at: row.at, tz: row.tz || zoneNear(row.at), glow: row.glow }, [la, lo] = pl.at;
    const [y, m, d] = (over.date || row.date).split('-').map(Number), off = ahead(pl.tz, y, m, d, lo);
    return { row, lat: la, lon: lo, sl: Math.sin(la * RAD), cl: Math.cos(la * RAD), off, jd0: Date.UTC(y, m - 1, d) / 864e5 + 2440587.5 - off / 24,
      glow: pl.glow ?? .5, t: over.hour ?? row.hour, wx: over.weather || row.weather || 'clear' };
  }
  // The sun and the moon over a place at clock hour t, as directions in a scene (x east, y up, z south); returns the lit
  // share of the moon's disc. Sun: the Astronomical Almanac's low-precision formulae (about .01 degrees). Moon: its
  // low-precision series (about .3 degrees), seen from the place itself and not from the centre of the Earth, which
  // lowers it by up to a degree. No refraction: the air lifts both by half a degree at the horizon, less above it.
  function astro(W, t, sun, moon) {
    const d = W.jd0 + t / 24 - 2451545, c = d / 36525, sin = Math.sin, cos = Math.cos;
    const g = (357.528 + .9856003 * d) * RAD, l = (280.46 + .9856474 * d + 1.915 * sin(g) + .02 * sin(2 * g)) * RAD;
    const ob = (23.439 - 4e-7 * d) * RAD, co = cos(ob), so = sin(ob), st = (280.46061837 + 360.98564736629 * d + W.lon) * RAD, cs = cos(st), sn = sin(st);
    // from the equator's frame (x to the equinox, z to the pole) to the place: a toward its meridian, b east
    const put = (v, x, y, z) => { const a = x * cs + y * sn, b = y * cs - x * sn, n = Math.hypot(x, y, z); return v.set(b / n, (W.cl * a + W.sl * z) / n, (W.sl * a - W.cl * z) / n); };
    const sx = cos(l), sy = co * sin(l), sz = so * sin(l); put(sun, sx, sy, sz);
    const s = (a, b) => sin((a + b * c) * RAD), k = (a, b) => cos((a + b * c) * RAD);
    const ml = (218.32 + 481267.881 * c + 6.29 * s(135, 477198.87) - 1.27 * s(259.3, -413335.36) + .66 * s(235.7, 890534.22) + .21 * s(269.9, 954397.74) - .19 * s(357.5, 35999.05) - .11 * s(186.5, 966404.03)) * RAD;
    const mb = (5.13 * s(93.3, 483202.02) + .28 * s(228.2, 960400.89) - .28 * s(318.3, 6003.15) - .17 * s(217.6, -407332.21)) * RAD;
    const mp = (.9508 + .0518 * k(135, 477198.87) + .0095 * k(259.3, -413335.36) + .0078 * k(235.7, 890534.22) + .0028 * k(269.9, 954397.74)) * RAD;
    const cb = cos(mb), mx = cb * cos(ml), my = co * cb * sin(ml) - so * sin(mb), mz = so * cb * sin(ml) + co * sin(mb), r = 1 / sin(mp);   // r: Earth radii
    if (moon) put(moon, r * mx - W.cl * cs, r * my - W.cl * sn, r * mz - W.sl);
    return (1 - (sx * mx + sy * my + sz * mz)) / 2;
  }
  // </astro>
  // The scene's own row: WHEN, or what its file declares (S.when, or SC[key].when). ?date= &hour= &weather= in the
  // address move any scene, for a look at another day.
  const over = {}; for (const n of ['date', 'hour', 'weather']) if (q.get(n)) over[n] = n === 'hour' ? +q.get(n) : q.get(n);
  function whenOf(key, S) {
    if (S && S._when) return S._when;
    let W = S && S.when ? null : whens[key];   // a row the scene itself declares goes before one kept from an earlier question about its key
    if (!W) {
      let row = (S && S.when) || WHEN[key] || (window.SC && SC[key] && SC[key].when);
      if (!row) { if (!SCENES[key] && !OWN[key]) console.warn('look: no place, date, hour and weather for "' + key + '" (WHEN in core/look.js); it gets the map\'s'); row = WHEN.today; }
      W = whens[key] = ready(row, over);
    }
    if (S) S._when = W;
    return W;
  }
  const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const v0 = new T.Vector3(), v1 = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  // Two places and dates and a share k of the way from the first to the second: the sky a flight is under.
  const between = (a, b) => ({ a, b, k: 0, row: b.row, glow: a.glow, s: new T.Vector3(), m: new T.Vector3() });
  const airOf = W => W.b ? airOf(W.a) + (airOf(W.b) - airOf(W.a)) * W.k : W.row.air || 0;   // (eased over a flight)
  function sight(W, t, sun, moon = v1) {
    if (!W.b) { const lit = astro(W, t, sun, moon), o = W.row.sun; if (W.row.facing) { sun.applyAxisAngle(UP, W.row.facing * RAD); moon.applyAxisAngle(UP, W.row.facing * RAD); } if (o) sun.set(Math.sin(o[0] * RAD) * Math.cos(o[1] * RAD), Math.sin(o[1] * RAD), -Math.cos(o[0] * RAD) * Math.cos(o[1] * RAD)); return lit; }
    const p = sight(W.a, t, W.s, W.m), q = sight(W.b, t, sun, moon);
    if (W.s.dot(sun) > -.99) sun.lerpVectors(W.s, sun, W.k).normalize(); if (W.m.dot(moon) > -.99) moon.lerpVectors(W.m, moon, W.k).normalize();
    return p + (q - p) * W.k;
  }
  // [height, bearing from north through east] in degrees of a direction in a scene
  const bearing = v => [Math.asin(Math.max(-1, Math.min(1, v.y))) / RAD, (Math.atan2(v.x, -v.z) / RAD + 360) % 360];
  // For a look from outside (the console, tools): where the sun and moon stand over a scene at an hour (its own if none given).
  function skyOf(key, hour) { const W = whenOf(key), lit = sight(W, hour ?? W.t, v0, v1); return { place: W.row.at, date: over.date || W.row.date, hour: hour ?? W.t, ahead: W.off, weather: W.wx, sun: bearing(v0), moon: bearing(v1), moonLit: lit }; }

  // ---------- one world: a single sun, moon and sky for every place
  // Every scene and the whole-city map are places on the same Earth at some hour, in some weather. world(t, weather, out, W)
  // gives the sun and moon where they really stood over W's place on its date at clock hour t, the sky and haze colours,
  // the fill light and the exposure. t may be animated (LOOK.setTime), so the engine can run the clock while it flies
  // from one scene to another (W is then two places, part of the way between them).
  // By night the key light is the moon, as strong as its phase and height make it; with no moon up, or under cloud, it
  // is the glow the lit city throws back off the sky: weaker, from where it has always stood here, and the fill a little
  // stronger, so a night without a moon can still be read.
  const GLOW = new T.Vector3(.3, .6, -.5).normalize();
  // Colour keys against the sun's elevation in degrees: night, dusk, golden hour, day.
  // The golden key is the front-page hero's light (sun 18 degrees up): every day scene leans to it as its sun drops.
  // In clean air (a row's air) the colours are those of a sun CLEAN degrees higher; the sun itself stays where it is.
  const KEYS = [-8, 3, 18, 32], AIR = KEYS, CLEAN = 13;
  const TABLE = {
    top: ['#03050b', '#1c2850', '#24345c', '#4f7fb5'], mid: ['#1a2333', '#e8825a', '#f19a6a', '#bdd0e4'], bot: ['#0b0f16', '#4c3a48', '#5c4652', '#9aa4ab'],
    fog: ['#121925', '#96746e', '#b98a7c', '#b9c8d8'], disc: ['#1a2233', '#ff9a5c', '#ffb070', '#fff1d6'],
    sun: ['#ff8f4d', '#ff9a5c', '#ffb27c', '#fff0dc'], sky: ['#4b5570', '#d99c98', '#f1b79a', '#dde3ec'], ground: ['#2a231b', '#3e3238', '#3e3640', '#5c4e40'],
  };
  // Clear daylight: a hard sun over a fill a good stop and a half under it, exposed for the sunlit side.
  const NUM = { hemi: [.34, .6, .72, .68], exp: [1.1, 1, .94, .8], key: [0, 1.7, 2.4, 2.9] };
  const GREY = { top: '#7c858c', mid: '#b9bec1', bot: '#7e8488', fog: '#b0b5b8', sky: '#c2cfde', ground: '#57534c', sun: '#f3f0e8' };
  // Colours are made on first use: lib.js switches three's colour management on after this file has loaded.
  const BROOD = { top: '#283140', mid: '#5c646d', bot: '#262b33', fog: '#70757a', sky: '#8796ad', ground: '#3a3531', sun: '#ffc581' };
  const VEIL = { top: '#8a97a3', mid: '#cfd6da', bot: '#98a0a4', fog: '#c6cdd0' };
  const tc = {}; let SMOKE, SNOWSKY, SNOWFOG, RAINFOG, BLACK;
  function colours() {
    for (const k in TABLE) tc[k] = TABLE[k].map(h => new T.Color(h)); for (const k in GREY) GREY[k] = new T.Color(GREY[k]);
    for (const k in VEIL) VEIL[k] = new T.Color(VEIL[k]); SMOKE = new T.Color('#bfb19b'); for (const k in BROOD) BROOD[k] = new T.Color(BROOD[k]); SNOWSKY = new T.Color('#8f9bb8'); SNOWFOG = new T.Color('#27324a'); RAINFOG = new T.Color('#161d2a'); BLACK = new T.Color(0);
  }
  function keyAt(e, K = KEYS) { let i = 0; while (i < K.length - 2 && e > K[i + 1]) i++; return [i, ss(K[i], K[i + 1], e)]; }
  const SUNLIT = { sun: 1, disc: 1 };
  // Weather lies over the sky as weights from 0 to 1, and a state is a name for a set of them:
  //   cloud: how much of a fair sky its heaped clouds cover (unsaid: what the hour usually has)    overcast: a closed deck
  //   brood: a broken storm sky    rain, snow: falling, under a deck of their own    smoke: fire in the air    haze: thick air
  const WEATHER = { clear: {}, cloudless: { cloud: 0 }, fair: { cloud: .55 }, broken: { overcast: .3, cloud: .6 }, overcast: { overcast: 1 },
    brooding: { overcast: .3, brood: 1 },   // slate to near black away from the sun, gold low toward it
    flurry: { overcast: .78, flurry: 1 },   // thin, cold sun through cloud, with snow coming down by day (the Alpine railway)
    veiled: { overcast: .5, veil: 1 },      // a high bright deck the sun comes through: soft shadows that still have a shape
    rain: { rain: 1 }, snow: { snow: 1 }, smoke: { smoke: 1 }, haze: { haze: 1 }, mist: { haze: .6, overcast: .6 } };
  const WEIGHTS = ['overcast', 'rain', 'snow', 'smoke', 'haze', 'brood', 'veil', 'flurry', 'cloud'];
  // a state's name, weights, or weights as text ('overcast:.4,cloud:.8', as the address gives them)
  const weights = wx => typeof wx !== 'string' ? { ...(wx || {}) } : wx.includes(':') ? Object.fromEntries(wx.split(',').map(p => p.split(':')).map(([n, v]) => [n, +v])) : { ...(WEATHER[wx] || {}) };
  function world(t, wx, out, W = whenOf('today')) {
    if (!BLACK) colours();
    const w = out || { sunDir: new T.Vector3(), moonDir: new T.Vector3(), keyDir: new T.Vector3(), sun: new T.Color(), sky: new T.Color(), ground: new T.Color(),
      top: new T.Color(), mid: new T.Color(), bot: new T.Color(), fog: new T.Color(), disc: new T.Color() };
    const x = typeof wx === 'string' ? weights(wx) : wx || {}, oc = x.overcast || 0, rain = x.rain || 0, snow = x.snow || 0, smoke = x.smoke || 0, brood = x.brood || 0, haze = x.haze || 0;
    w.moonLit = sight(W, t, w.sunDir, w.moonDir);
    const e = Math.asin(w.sunDir.y) / RAD, tone = e + CLEAN * airOf(W) * ss(0, 8, e), [si, sk] = keyAt(tone), [i, k] = keyAt(tone, AIR), day = ss(-6, 6, e), deck = Math.max(oc, rain, snow);
    for (const n in tc) { if (SUNLIT[n]) w[n].copy(tc[n][si]).lerp(tc[n][si + 1], sk); else w[n].copy(tc[n][i]).lerp(tc[n][i + 1], k); }
    w.t = t; w.weather = { overcast: oc, rain, snow, smoke, haze }; if (brood) w.weather.brood = brood; if (x.veil) w.weather.veil = x.veil; if (x.flurry) w.weather.flurry = x.flurry; if (x.cloud != null) w.weather.cloud = x.cloud;
    w.elevation = e; w.tone = tone; w.day = day; w.haze = 1 + 3 * haze;
    w.hemi = NUM.hemi[i] + (NUM.hemi[i + 1] - NUM.hemi[i]) * k; w.exposure = NUM.exp[i] + (NUM.exp[i + 1] - NUM.exp[i]) * k;
    // moonlight on the ground: the lit share of the disc (a half moon gives far less than half a full one), its height, the cloud
    const me = Math.asin(w.moonDir.y) / RAD, ml = Math.pow(w.moonLit, 1.5) * ss(-1, 14, me) * (1 - .85 * deck);
    const sunI = (NUM.key[si] + (NUM.key[si + 1] - NUM.key[si]) * sk) * ss(-1.5, 3, e), moonI = (.56 + .2 * ml) * ss(-2, -8, e);   // over a lit city the moon barely tells: most of a night's key is the city's own glow
    w.moon = moonI >= sunI; w.key = Math.max(sunI, moonI); w.moonUp = ss(-1.5, .5, me) * (1 - deck); w.moonlight = ml;
    if (w.moon) { v0.copy(w.moonDir); if (v0.y < .26) { v0.y = .26; v0.normalize(); } w.keyDir.copy(GLOW).lerp(v0, ss(.02, .22, ml)).normalize(); w.sun.set('#b4c1e4'); w.disc.set('#1a2233'); w.hemi *= 1 + .18 * (1 - ml) * (1 - day); }
    else w.keyDir.copy(w.sunDir);
    // stars: as dark as the sky is, less what the cloud hides, the city's glow drowns and the moon washes out
    w.stars = (1 - day) * (1 - deck) * (1 - .45 * W.glow) * (1 - .5 * ml);
    // Weather lies over the same sky.
    if (oc) { const g = oc * day; for (const n of ['top', 'mid', 'bot', 'fog', 'sky', 'ground', 'sun']) w[n].lerp(GREY[n], g * (n === 'sun' ? .8 : 1));
      w.key *= 1 - .42 * oc * day; w.hemi *= 1 + .75 * oc * day; w.exposure *= 1 + .32 * oc * day; w.disc.lerp(BLACK, oc); }
    if (brood) { const g = brood * day; for (const n in BROOD) w[n].lerp(BROOD[n], g * (n === 'sun' ? .7 : .85)); w.key *= 1 + .18 * g; w.hemi *= 1 - .2 * g; }
    if (x.veil) { const g = x.veil * day; w.top.lerp(VEIL.top, g); w.mid.lerp(VEIL.mid, g); w.bot.lerp(VEIL.bot, g); w.fog.lerp(VEIL.fog, g); }
    if (smoke) { w.fog.lerp(SMOKE, .8 * smoke * day); w.mid.lerp(SMOKE, .6 * smoke * day); w.key *= 1 - .15 * smoke; }
    if (haze) { const g = haze * day; for (const n of ['top', 'mid', 'bot', 'fog', 'sky']) w[n].lerp(GREY[n], .5 * g); w.sun.lerp(GREY.sun, .3 * g); w.key *= 1 - .22 * g; w.hemi *= 1 + .28 * g; w.exposure *= 1 + .06 * g; w.disc.lerp(BLACK, .4 * haze); }
    if (rain) { w.fog.lerp(RAINFOG, rain * (1 - day)); w.exposure *= 1 + .04 * rain; }
    if (snow) { w.sky.lerp(SNOWSKY, snow * (1 - day)); w.fog.lerp(SNOWFOG, snow * (1 - day)); w.hemi *= 1 + .75 * snow * (1 - day); }
    // the row's own factors; between two scenes, on the way from one's to the other's
    const la = ((W.a || W).row || {}).light, lb = W.b ? (W.b.row || {}).light : la, f = n => { const a = la?.[n] ?? 1, b = lb?.[n] ?? 1; return a + (b - a) * (W.b ? W.k || 0 : 0); };
    w.mist = 1; if (la || lb) { w.key *= f('key'); w.hemi *= f('fill'); w.exposure *= f('exposure'); w.mist = f('mist'); }
    return w;
  }
  // The kind (window lights, bloom rules, grade) that goes with a place's hour and weather.
  function nameOf(W) {
    sight(W, W.t, v0); const low = Math.asin(v0.y) / RAD, e = low > 0 ? low + CLEAN * airOf(W) * ss(0, 8, low) : low, x = weights(W.wx), deck = Math.max(x.overcast || 0, x.rain || 0, x.snow || 0);
    if (e < 0) return x.rain > .5 ? 'wetNight' : x.snow > .5 ? 'snow' : 'night';
    return deck >= .5 ? 'overcast' : x.smoke > .5 ? 'smoke' : e < 20 ? 'dusk' : e < 28 ? 'golden' : 'midday';
  }
  const nameAt = key => key === 'today' ? 'map' : nameOf(whenOf(key));
  // Called by scenes.js base(), and by a scene that lays its own ground, before anything else is built: the sky, the sun
  // and the fill for the scene's place, date, hour and weather, as lib.js K.sky and K.lights make them. (They are the
  // world's from the first frame; finish() below then lets the clock run them.) o: { size, at } for the sun's shadow.
  // Returns what the builder goes on with: { lit: window light, wet, night, name }.
  // own: a scene that is not under this sky (the Void) hands over its sky and light, { sky, li, lit, exp }, and keeps them.
  function start(S, key, o = {}) {
    key = key || S.key; const W = whenOf(key, S), name = S.lookName = S.lookAs || SCENES[key] || nameOf(W), kind = P[name] && P[name].see ? P[name] : P.midday;
    if (o.own) { K.sky(S, o.own.sky); K.lights(S, { ...o.own.li, size: o.size || 520, at: o.at || [0, 0, 0] }); S.exposure = o.own.exp ?? 1; return { name, lit: o.own.lit ?? .1, wet: false, night: false }; }
    const w = world(W.t, W.wx, null, W), see = W.row.see || kind.see, dir = w.keyDir.toArray(); dir[1] = Math.max(dir[1], .03);
    K.sky(S, { top: w.top, mid: w.mid, bot: w.bot, fog: w.fog, sun: w.sunDir.toArray(), sunCol: w.disc, stars: w.stars, near: see[0], far: see[1] });
    K.lights(S, { sky: w.sky, ground: w.ground, hemi: w.hemi, sunCol: w.sun, sun: w.key, dir, size: o.size || 520, at: o.at || [0, 0, 0] });
    S.exposure = w.exposure;
    return { name, lit: kind.lit, wet: !!kind.wet || w.weather.rain > .5, night: w.day < .5 };
  }
  // How high the buildings stand round a scene, as its reflections see them (sine of the angle; a city street is .34).
  const SKYLINE = { airForceOne: 0, houseParty: .06, today: 0, ferry: .03, liberty: .04, malibuFlight: .03, malibuAttack: .03, starkroof: .08, lemurianStar: 0, valkyrie: 0, hydraTrain: .2, hydraFactory: .2, coney: .05, roosevelt: .1, bridge: .06, expo: .08, dodc: .2, londonGreenwich: .04, londonBridge: .05, londonCamden: .2, randys: .06, svartalfheim: .04, hammercrater: .05 };
  let LOOK_world = null;
  const PRACTICAL = 9;                      // lamps, neon, fire, spells, headlights: no brighter than this
  const OWN = { incursion: 1, void: 1 };    // not under this sky: lights and sky left alone (or set S.lookOwn); same post
  const rigged = new Set(), envs = new Map();
  let pmrem = null;
  // A night is seen with an eye set for lamplight: fire and old bulbs are warm, not the pure orange of their colour
  // on a swatch. Same brightness, some of the green and blue back. Reds (neon, beacons) stay red.
  function settle(c) {
    const k = c.r > 0 ? Math.max(0, 1 - c.b / c.r) * ss(.05, .2, c.g / c.r) : 0; if (!k) return;
    const lum = () => .2126 * c.r + .7152 * c.g + .0722 * c.b, l = lum();
    c.g = Math.min(c.r, c.g * (1 + .55 * k)); c.b = Math.min(c.g, c.b * (1 + 1.6 * k) + .03 * k * c.r); c.multiplyScalar(l / lum());
  }
  // Take over a built scene's global lighting; keep its practicals, in one range.
  function normalize(S, look, key) {
    if (S._rigged || !L.cine) return; S._rigged = true;
    const lights = []; S.scene.traverse(o => { if (o.isLight) lights.push(o); });
    for (const o of lights) if ((o.isPointLight || o.isSpotLight) && o.intensity > PRACTICAL) o.intensity = PRACTICAL;
    if (NIGHT[look.name] && !look.screen) for (const o of lights) if (o.isPointLight || o.isSpotLight) settle(o.color);
    if (OWN[S.key || key] || S.lookOwn || look.screen) return;
    const sun = findSun(S);
    let hemi = S.hemiLight || lights.find(o => o.isHemisphereLight);
    if (!hemi) { hemi = new T.HemisphereLight('#ffffff', '#444444', 1); S.scene.add(hemi); }
    for (const o of lights) if (o !== sun && o !== hemi && (o.isDirectionalLight || o.isHemisphereLight || o.isAmbientLight)) o.intensity = 0;
    const W = whenOf(S.key || key, S);
    S._w = { sun, hemi, t: W.t, when: W, wx: weights(W.wx), state: world(W.t, W.wx, null, W), dist: sun ? sun.position.distanceTo(sun.target.position) : 0 };
    rigged.add(S);
    applyWorld(S, true);
  }
  function applyWorld(S, env) {
    const r = S._w, w = world(r.t, r.wx, r.state, r.when); w.skyline = SKYLINE[S.key]; w.base = S.groundY;
    // The open city is seen across tens of kilometres: a street's haze over that length would hide it. A clear, bright evening instead.
    if (S.key === 'today') { w.haze *= .15; w.exposure *= 1.32; }
    const sky = S.skyMesh && S.skyMesh.material.uniforms;
    if (r.sun) { r.sun.intensity = w.key; r.sun.color.copy(w.sun); r.sun.position.copy(r.sun.target.position).addScaledVector(w.keyDir, r.dist); }
    r.hemi.intensity = w.hemi; r.hemi.color.copy(w.sky); r.hemi.groundColor.copy(w.ground);
    S.exposure = w.exposure; if (S._fit) S._fit.dir.copy(w.keyDir);
    if (S.scene.fog) S.scene.fog.color.copy(w.fog);
    // sky.js draws the sky, clouds, haze and weather for this same hour (and gives the reflections); without it, the gradient below.
    if (window.K && K.sky && K.sky.fromWorld && !S.skyOwn) {
      const p = K.sky.fromWorld(w);
      if (S._sky) S._sky.set(p, env); else S._sky = K.sky.apply(S, p);
      if (env && renderer) S.scene.environment = S._sky.env(renderer);
    } else if (sky && sky.a) {
      sky.a.value.copy(w.top); sky.b.value.copy(w.mid); sky.c.value.copy(w.bot); sky.mist.value.copy(w.fog);
      sky.sd.value.copy(w.keyDir); sky.sc.value.copy(w.disc); if (sky.st) sky.st.value = w.stars;
      // Reflections come from the same sky.
      const id = Math.round(r.t * 4) + JSON.stringify(r.wx) + r.when.row.date + r.when.row.at;
      if (env && renderer && r.env !== id) {
        r.env = id;
        if (!envs.has(id)) {
          pmrem = pmrem || new T.PMREMGenerator(renderer);
          const sc = new T.Scene(), sk = S.skyMesh.clone(); sk.material = sk.material.clone(); sk.material.defines = { ...(sk.material.defines || {}), ENV_SKY: 1 };
          for (const n in sky) sk.material.uniforms[n].value = sky[n].value;
          sc.add(sk);
          const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping;
          envs.set(id, pmrem.fromScene(sc, 0, .1, 5000).texture);
          renderer.toneMapping = tm; sk.material.dispose();
        }
        S.scene.environment = envs.get(id);
      }
    }
    LOOK_world = w;
  }
  // Run the clock: t in hours on the clocks of each scene's own place, weather a state of WEATHER or weights, over dur
  // seconds. With no scene given, every scene on screen follows. when: another scene's place and date (its S._w.when)
  // to arrive under, which is how the map flies to a scene and comes back (engine.js clock).
  function setTime(t, weather, dur = 0, S, when) {
    const wx = weather == null ? null : weights(weather);
    for (const s of S ? [S] : rigged) {
      const r = s._w; if (!r) continue;
      let t1 = t == null ? r.t : t; if (dur) t1 += 24 * Math.round((r.t - t1) / 24);   // the short way round the clock
      r.anim = { t0: r.t, t1, end: t == null ? r.t : t, w0: { ...r.wx }, w1: wx || { ...r.wx }, start: performance.now(), dur: Math.max(0, dur) * 1000 };
      if (when ? when !== r.when : r.when.b) r.when = between(r.when, when || r.when.b);
      if (!dur) stepWorld(s);
    }
  }
  function stepWorld(S) {
    const r = S._w, a = r && r.anim; if (!a) return;
    const k = a.dur ? Math.min(1, (performance.now() - a.start) / a.dur) : 1, e = k * k * (3 - 2 * k), fair = .4;
    r.t = a.t0 + (a.t1 - a.t0) * e; if (r.when.b) { const W = r.when; W.k = e; W.glow = W.a.glow + (W.b.glow - W.a.glow) * e; }
    for (const n of WEIGHTS) { const z = n === 'cloud' ? fair : 0, p = a.w0[n], q = a.w1[n]; if (p != null || q != null) r.wx[n] = (p ?? z) + ((q ?? z) - (p ?? z)) * e; }   // cloud unsaid: about what a fair hour has
    if (k >= 1) { r.anim = null; r.t = a.end; if (r.when.b) r.when = r.when.b; if (a.w1.cloud == null) delete r.wx.cloud; }
    applyWorld(S, k >= 1);
  }
  function lookOf(S, key) {
    if (S._look) return S._look;
    const name = S.lookAs || SCENES[S.key || key] || S.lookName || nameAt(S.key || key);
    const day = !NIGHT[name];
    const look = { name, air: day ? .18 : .08, ...P[name], ...(CINE[name] || (day ? CINE.day : CINE.dark)) };
    const film = FILM[FILMS[S.key || key]];
    if (film) look.grade = film;
    return S._look = look;
  }
  function findSun(S) {
    if (S.sunLight) return S.sunLight;
    let best = null;
    S.scene.children.forEach(o => { if (o.isDirectionalLight && (!best || o.intensity > best.intensity)) best = o; });
    return best;
  }

  // ---------- shadows: a filter whose penumbra grows with the distance to the caster
  // (crisp where a thing meets the ground, soft at the far end of a long shadow).
  const TAPS = +q.get('taps') || (L.tier === 'full' ? 10 : 5), SEARCH = q.get('search') != null ? +q.get('search') : L.tier === 'full' ? 5 : 0;
  // On desktop the sun's map holds two pictures from the same direction: a sharp one of what the view looks at and,
  // in a strip beside it, a coarse one WIDE times as broad, so the street goes on casting shadows past the sharp one.
  // Both share a centre, so the shader gets from one to the other with these two constants (WIDEZ: depth range).
  // A light that carries both says so with a negative shadowRadius.
  const WIDE = 7, WIDEZ = 2;
  function patchShadowChunk() {
    const chunk = T.ShaderChunk.shadowmap_pars_fragment;
    const a = chunk.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = chunk.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
    const g = chunk.indexOf('float getShadow(');
    if (a < 0 || b < a || g < 0 || g > a) return false;
    const helper = `
	bool nycTurned = false;   // set by the light loop: this surface faces away from the light being worked out
	vec4 nycTile = vec4( 1., 1., 0., 0. );   // where in the map the picture being read lies: scale, offset
	float nycRead( sampler2D m, vec2 uv ) { return unpackRGBAToDepth( textureLod( m, uv * nycTile.xy + nycTile.zw, 0. ) ); }
	float nycCmp( sampler2D m, vec2 uv, float cmp ) { return step( cmp, nycRead( m, uv ) ); }
	float nycLerp( sampler2D m, vec2 size, vec2 uv, float cmp ) {
		vec2 t = uv * size - .5, f = fract( t ), e = 1. / size, o = ( floor( t ) + .5 ) * e;
		return mix( mix( nycCmp( m, o, cmp ), nycCmp( m, o + vec2( e.x, 0. ), cmp ), f.x ),
			mix( nycCmp( m, o + vec2( 0., e.y ), cmp ), nycCmp( m, o + e, cmp ), f.x ), f.y );
	}
	`;
    const body = `#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float nycZ = shadowCoord.z - min( ( abs( nycSlope2.x ) + abs( nycSlope2.y ) ) * texelSize.x, .0012 );
			// shadowRadius carries two numbers: the widest penumbra in texels, and its growth per unit of depth.
			float nycMax = max( floor( shadowRadius / 4096. ), 1.25 ), nycGrow = ( shadowRadius - floor( shadowRadius / 4096. ) * 4096. ) * 16.;
			float nycRad = 1.25, nycHit = 1.;
			#if ${SEARCH} > 0
				float nycGap = max( nycZ - nycRead( shadowMap, shadowCoord.xy ), 0. ); nycHit = nycGap > 0. ? 1. : 0.;   // the pixel's own caster first: a thin one can slip between the samples below
				for ( int i = 0; i < ${SEARCH}; i ++ ) {
					float fi = float( i ), th = nycN + fi * 2.39996323;
					vec2 o = sqrt( ( fi + .5 ) / ${SEARCH}. ) * vec2( cos( th ), sin( th ) ) * nycMax * .8 * texelSize;
					float dz = nycZ + clamp( dot( nycSlope2, o ), -.002, .002 ) - nycRead( shadowMap, shadowCoord.xy + o );
					if ( dz > 0. ) { nycGap += dz; nycHit += 1.; }
				}
				if ( nycHit > 0. ) nycRad = clamp( nycGrow * nycGap / nycHit, 1.25, nycMax );
			#endif
			if ( nycHit > 0. ) {
				shadow = 0.;
				for ( int i = 0; i < ${TAPS}; i ++ ) {
					float fi = float( i ), th = nycN + fi * 2.39996323;
					vec2 o = sqrt( ( fi + .5 ) / ${TAPS}. ) * vec2( cos( th ), sin( th ) ) * nycRad * texelSize;
					shadow += nycLerp( shadowMap, shadowMapSize, shadowCoord.xy + o, nycZ + clamp( dot( nycSlope2, o ), -.002, .002 ) );
				}
				shadow /= ${TAPS}.;
			} else shadow = nycLerp( shadowMap, shadowMapSize, shadowCoord.xy, nycZ );
			// Ease out at the rim of the fitted volume, into the wide picture, instead of ending on a line.
			shadow = mix( nycWide, shadow, nycIn );
		`;
    const head = `#if defined( SHADOWMAP_TYPE_PCF )
			// Turned away from the light, the surface gets none of it: whatever the filter found would be multiplied by 0.
			if ( nycTurned ) return 0.;
			// How the receiver's own depth changes across the map, so a wide filter on a surface the sun
			// only grazes does not shade itself.
			vec3 nycDx = dFdx( shadowCoord.xyz ), nycDy = dFdy( shadowCoord.xyz );
			float nycDet = nycDx.x * nycDy.y - nycDx.y * nycDy.x;
			vec2 nycSlope2 = abs( nycDet ) > 1e-12 ? vec2( nycDy.y * nycDx.z - nycDx.y * nycDy.z, nycDx.x * nycDy.z - nycDy.x * nycDx.z ) / nycDet : vec2( 0. );
			float nycN = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2831853;
			vec2 nycRim = min( shadowCoord.xy, 1. - shadowCoord.xy );
			float nycIn = smoothstep( 0., .06, min( nycRim.x, nycRim.y ) ), nycWide = 1.;
			nycTile = vec4( 1., 1., 0., 0. );
			#ifdef NYC_SCALED
			if ( shadowRadius < -131072. ) {
				// Seen by an eye of another size (core/scale.js): three pictures of the same middle over the same depth, each as many times as wide
				// as the one before it; what lies outside one is read in the next. How many times stands in the high digits of shadowRadius.
				float code = floor( - shadowRadius / 131072. ), far = exp2( code * .125 ), mid = sqrt( far );
				shadowRadius = - shadowRadius - code * 131072.;
				if ( nycIn < 1. ) {
					vec2 size = shadowMapSize * .5, a = ( shadowCoord.xy - .5 ) / mid + .5, b = ( shadowCoord.xy - .5 ) / far + .5, ar = min( a, 1. - a ), br = min( b, 1. - b );
					float lean = ( abs( nycSlope2.x ) + abs( nycSlope2.y ) ) * 1.5 / size.x;
					float za = shadowCoord.z + shadowBias * mid * 3.6 - min( lean * mid, .004 ), zb = shadowCoord.z + shadowBias * far * 3.6 - min( lean * far, .01 );
					float aIn = smoothstep( 0., .06, min( ar.x, ar.y ) ), bIn = smoothstep( 0., .06, min( br.x, br.y ) ), as = 0., bs = 0.;
					for ( int i = 0; i < 4; i ++ ) {
						float fi = float( i ), th = nycN + fi * 2.39996323; vec2 o = sqrt( ( fi + .5 ) / 4. ) * vec2( cos( th ), sin( th ) ) * 1.4 / size;
						if ( aIn > 0. ) { nycTile = vec4( 1. / 3., .5, 2. / 3., .5 ); as += nycLerp( shadowMap, size, a + o, za ); }
						if ( aIn < 1. && bIn > 0. ) { nycTile = vec4( 1. / 3., .5, 2. / 3., 0. ); bs += nycLerp( shadowMap, size, b + o, zb ); }
					}
					nycWide = mix( mix( 1., bs * .25, bIn ), as * .25, aIn );
				}
				nycTile = vec4( 2. / 3., 1., 0., 0. );
			} else
			#endif
			if ( shadowRadius < 0. ) {
				shadowRadius = - shadowRadius;
				vec3 w = ( shadowCoord.xyz - .5 ) / vec3( ${WIDE}., ${WIDE}., ${WIDEZ}. ) + .5;
				vec2 wr = min( w.xy, 1. - w.xy ); float wIn = smoothstep( 0., .08, min( wr.x, wr.y ) );
				if ( nycIn < 1. && wIn > 0. && w.z < 1. ) {
					nycTile = vec4( 1. / 3., .5, 2. / 3., 0. );
					vec2 size = shadowMapSize * .5, sl = nycSlope2 * ${(WIDE / WIDEZ).toFixed(2)};
					float z = w.z - .00006 - min( ( abs( sl.x ) + abs( sl.y ) ) * 1.5 / size.x, .0009 );
					nycWide = 0.;
					for ( int i = 0; i < 4; i ++ ) {
						float fi = float( i ), th = nycN + fi * 2.39996323;
						nycWide += nycLerp( shadowMap, size, w.xy + sqrt( ( fi + .5 ) / 4. ) * vec2( cos( th ), sin( th ) ) * 1.4 / size, z );
					}
					nycWide = mix( 1., nycWide * .25, wIn );
				}
				nycTile = vec4( 2. / 3., 1., 0., 0. );
			}
			shadow = nycWide;
		#endif
		`;
    const f = chunk.indexOf('bvec4 inFrustumVec', g);
    if (f < 0 || f > a) return false;
    T.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, g) + helper + chunk.slice(g, f) + head + chunk.slice(f, a) + body + chunk.slice(b);
    return true;
  }
  // Materials marked toneMapped: false (signs, glows, neon) were authored as the colour on screen. In the
  // linear scene target they are run through the tone curve backwards, so the last pass lands them where they were.
  // Helpers for colours that were authored for the screen (see patchDisplayChunk).
  const FXPARS = `
    #if defined( NYC_DISPLAY ) \&\& !defined( NYC_FX_PARS )
    #define NYC_FX_PARS
    // A colour meant for the screen, taken back through the tone curve: the exact inverse, kept in gamut,
    // then one step to land its brightest channel where it was asked for.
    vec3 nycFitF( vec3 v ) { return ( v * ( v + .0245786 ) - .000090537 ) / ( v * ( .983729 * v + .432951 ) + .238081 ); }
    vec3 nycUntone( vec3 c ) {
      const mat3 Oi = mat3( .64304, .05927, .00596, .31119, .93144, .06393, .04578, .00929, .93012 );
      const mat3 Ii = mat3( 1.76474, -.14703, -.03634, -.67578, 1.16025, -.16244, -.08896, -.01322, 1.19877 );
      const mat3 I = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 );
      const mat3 O = mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 );
      c = clamp( c, 0., .94 );
      vec3 y = clamp( Oi * c, 0., .97 );
      vec3 a = 1. - .983729 * y, b = .0245786 - .432951 * y, k = - ( .000090537 + .238081 * y );
      vec3 e = max( Ii * ( ( - b + sqrt( max( b * b - 4. * a * k, 0. ) ) ) / ( 2. * a ) ), 0. );
      vec3 r = O * nycFitF( I * e );
      e *= clamp( max( c.r, max( c.g, c.b ) ) / max( max( r.r, max( r.g, r.b ) ), 1e-4 ), .5, 2. );
      return e * ( .6 / NYC_DISPLAY );
    }
    vec3 nycTone( vec3 c ) {
      const mat3 I = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 );
      const mat3 O = mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 );
      return clamp( O * nycFitF( I * ( c * NYC_DISPLAY / .6 ) ), 0., 1. );
    }
    #endif`;
  function patchDisplayChunk() {
    // Fog was authored as a blend on the finished picture. Blending in linear light instead lets a bright haze
    // swamp dark buildings, so the blend is done on a screen-like curve and taken back to linear light.
    T.ShaderChunk.fog_pars_fragment += `
      #if defined( USE_FOG ) && !defined( TONE_MAPPING )
      vec3 nycFogD( vec3 c ) { c = max( c, 0. ) / .6;
        return pow( clamp( ( c * ( c + .0245786 ) - .000090537 ) / ( c * ( .983729 * c + .432951 ) + .238081 ), 0., 1. ), vec3( 1. / 2.2 ) ); }
      vec3 nycFogL( vec3 d ) { vec3 y = min( pow( d, vec3( 2.2 ) ), vec3( .985 ) );
        vec3 a = 1. - .983729 * y, b = .0245786 - .432951 * y, k = - ( .000090537 + .238081 * y );
        return ( - b + sqrt( max( b * b - 4. * a * k, 0. ) ) ) / ( 2. * a ) * .6; }
      #endif`;
    T.ShaderChunk.fog_fragment = T.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `#ifdef TONE_MAPPING
      gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
    #else
      #if defined( NYC_ADD )
        gl_FragColor.rgb *= 1. - fogFactor;
      #elif defined( NYC_BLEND )
        if ( fogFactor > 0. ) gl_FragColor.rgb = nycFogL( mix( nycFogD( gl_FragColor.rgb ), nycFogD( fogColor * gl_FragColor.a ), fogFactor ) );
      #else
        if ( fogFactor > 0. ) gl_FragColor.rgb = nycFogL( mix( nycFogD( gl_FragColor.rgb ), nycFogD( fogColor ), fogFactor ) );
      #endif
    #endif`);
    T.ShaderChunk.common += FXPARS;
    // Effects were authored as blends on the finished picture: "add this much to the screen", "cover this much
    // of the screen". In linear light an add on bright ground is close to a multiply, and a dark veil over a bright
    // sky needs to hide more of it. So these draw premultiplied, with the colour taken back through the tone curve
    // and the destination factor carried in alpha (above one for adds: the target is floating point).
    T.ShaderChunk.tonemapping_fragment = `#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#elif defined( NYC_ADD ) || defined( NYC_BLEND )
	{ float nycAl = clamp( gl_FragColor.a, 0., 1. ); vec3 nycA = gl_FragColor.rgb;
	  #ifdef NYC_TM
	    nycA = nycTone( nycA );
	  #endif
	  // A dark veil hides more of a bright ground than its alpha says; a mid-grey one does not.
	  // The screen blends in gamma space, so in linear light a thin veil or glow would add far more than it did.
	  // NYC_REF is the brightness of the ground these were drawn over (dark at night, bright by day).
	  float nycD0 = pow( NYC_REF, 2.2 );
	  #ifdef NYC_BLEND
	    // A veil: the same colour, with the coverage that lands one layer over that ground where the screen had it.
	    nycA = clamp( nycA, 0., .94 );
	    float nycCm = max( nycA.r, max( nycA.g, nycA.b ) ), nycDen = nycD0 - nycCm;
	    float nycT = pow( pow( nycCm, 1. / 2.2 ) * nycAl + ( 1. - nycAl ) * NYC_REF, 2.2 );
	    float nycK = mix( nycAl, clamp( ( nycD0 - nycT ) / ( abs( nycDen ) < 1e-4 ? 1e-4 : nycDen ), 0., 1. ), smoothstep( .01, .06, abs( nycDen ) ) );
	    gl_FragColor = vec4( nycUntone( nycA ) * nycK, nycK );
	  #else
	    // A glow: what it added to that ground.
	    nycA = clamp( pow( NYC_REF + pow( clamp( nycA, 0., 1. ), vec3( 1. / 2.2 ) ) * nycAl, vec3( 2.2 ) ) - nycD0, 0., .94 );
	    float nycM = max( nycA.r, max( nycA.g, nycA.b ) );
	    vec3 nycU = max( nycUntone( nycA ) - .0015, 0. );
	    #ifdef NYC_GAIN
	      gl_FragColor = vec4( nycU, 1. + 1.4 * nycM * smoothstep( 0., .15, nycM ) / ( 1. - .8 * nycM ) );
	    #else
	      gl_FragColor = vec4( nycU, 1. );
	    #endif
	  #endif
	}
#elif defined( NYC_DISPLAY )
	gl_FragColor.rgb = nycUntone( gl_FragColor.rgb );
#endif`;
  }

  // Opaque ground that is smooth says how smooth in the picture's alpha (1 = not at all), which nothing else uses in
  // the linear target; the reflection pass reads it there. Effects drawn over it keep it (see materials()).
  // NYC_GLOSS (material.userData.gloss) sets it by hand for a surface whose roughness was tuned for another look.
  function patchGloss() {
    T.ShaderChunk.output_fragment += `
	#if defined( STANDARD ) && defined( OPAQUE ) && !defined( TONE_MAPPING )
	{ float nycUp = smoothstep( .95, .99, dot( normalize( geometryNormal ), viewMatrix[ 1 ].xyz ) );
	  #ifdef NYC_GLOSS
	    gl_FragColor.a = 1. - NYC_GLOSS * nycUp;
	  #else
	    gl_FragColor.a = 1. - ( 1. - smoothstep( .06, .5, roughnessFactor ) ) * nycUp;
	  #endif
	}
	#endif`;
  }

  let renderer = null, soft = false, canPost = false, maxMap = 2048;
  // A point or spot light adds nothing to a fragment beyond its range (legacy falloff: pow(1 - d/range, decay)
  // is 0 there), when its colour is black (lights dimmed to 0, kept so the program does not change) or, for a
  // spot, outside its cone. The loop skips those lights instead of working out their zero: same picture, much
  // less shading in the scenes lit by dozens of small lights.
  function patchLightLoop() {
    let c = T.ShaderChunk.lights_fragment_begin;
    const loopEnd = '\t\tRE_Direct( directLight, geometry, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end';
    // Lights with a shadow (or a spot's light map) keep the full path: their lookups take screen derivatives,
    // which are undefined inside a branch that neighbouring pixels may not take.
    const plain = { point: '( UNROLLED_LOOP_INDEX >= NUM_POINT_LIGHT_SHADOWS )', spot: '( UNROLLED_LOOP_INDEX >= NUM_SPOT_LIGHT_SHADOWS ) && ( NUM_SPOT_LIGHT_MAPS == 0 )' };
    // A lamp is not a point: in a floor or a car door it shows as wide as its glass (.3 m), wider the closer it hangs.
    const LAMPS = q.get('lampsize') !== '0', wide = k => LAMPS ? `\t\t#ifdef STANDARD\n\t\tmaterial.roughness = min( 1., sqrt( nycRo * nycRo + .15 / max( length( ${k}Light.position - geometry.position ), .3 ) ) );\n\t\t#endif\n\t\t#ifdef USE_CLEARCOAT\n\t\tmaterial.clearcoatRoughness = max( nycCo, material.roughness * .8 );\n\t\t#endif\n` : '';
    const closeEnd = k => `${wide(k)}\t\tRE_Direct( directLight, geometry, material, reflectedLight );\n\t\t#if ${plain[k]}\n\t\t}\n\t\t#endif\n\t}\n\t#pragma unroll_loop_end`;
    const lit = (v, extra) => `\n\t\t#if ${plain[v === 'pointLight' ? 'point' : 'spot']}\n\t\tif ( any( notEqual( ${v}.color, vec3( 0.0 ) ) ) && ( ${v}.distance <= 0.0 || ${v}.decay <= 0.0 || length( ${v}.position - geometry.position ) < ${v}.distance )${extra} ) {\n\t\t#endif`;
    const P = 'pointLight = pointLights[ i ];', Sp = 'spotLight = spotLights[ i ];';
    const iP = c.indexOf(P), iS = c.indexOf(Sp), e1 = c.indexOf(loopEnd, iP), e2 = c.indexOf(loopEnd, iS);
    if (iP < 0 || iS < 0 || e1 < 0 || e2 < 0 || !(iP < e1 && e1 < iS && iS < e2) || physical()) return false;
    c = c.slice(0, e2) + closeEnd('spot') + c.slice(e2 + loopEnd.length);
    c = c.slice(0, iS + Sp.length) + lit('spotLight', ' && dot( normalize( spotLight.position - geometry.position ), spotLight.direction ) > spotLight.coneCos') + c.slice(iS + Sp.length);
    const e1b = c.indexOf(loopEnd, iP);
    c = c.slice(0, e1b) + closeEnd('point') + c.slice(e1b + loopEnd.length);
    c = c.slice(0, iP + P.length) + lit('pointLight', '') + c.slice(iP + P.length);
    // The lamps are done: the surface's own finish back for the sun, and no reflection of a lamp outshines the lamp.
    if (LAMPS) c = c.replace('IncidentLight directLight;', 'IncidentLight directLight;\n#ifdef STANDARD\n\tfloat nycRo = material.roughness;\n#endif\n#ifdef USE_CLEARCOAT\n\tfloat nycCo = material.clearcoatRoughness;\n#endif')
      .replace('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', `#if defined( STANDARD ) && ( NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
	material.roughness = nycRo;
	reflectedLight.directSpecular /= 1. + max( reflectedLight.directSpecular.r, max( reflectedLight.directSpecular.g, reflectedLight.directSpecular.b ) ) / 2.;
	#ifdef USE_CLEARCOAT
	material.clearcoatRoughness = nycCo;
	clearcoatSpecular /= 1. + max( clearcoatSpecular.r, max( clearcoatSpecular.g, clearcoatSpecular.b ) ) / 2.;
	#endif
#endif

#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`);
    T.ShaderChunk.lights_fragment_begin = c;
    return true;
  }
  // A clear coat has a normal of its own, and toon shading lights surfaces past the terminator: both keep the full filter.
  function patchTurned() {
    const at = 'getDirectionalLightInfo( directionalLight, geometry, directLight );', c = T.ShaderChunk.lights_fragment_begin;
    if (c.split(at).length !== 2) return;
    T.ShaderChunk.lights_fragment_begin = c.replace(at, at + `
		#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS > 0 && ! defined( USE_CLEARCOAT ) && ! defined( TOON )
		nycTurned = dot( geometry.normal, directLight.direction ) <= 0.;
		#endif`);
  }
  const physical = () => !!(renderer && renderer.physicallyCorrectLights);
  function init(r) {
    renderer = r;
    const gl = r.getContext(), gl2 = r.capabilities.isWebGL2;
    soft = gl2 && patchShadowChunk();
    if (q.get('lightskip') !== '0') patchLightLoop();
    if (soft && q.get('turned') !== '0') patchTurned();
    r.shadowMap.type = soft ? T.PCFShadowMap : T.PCFSoftShadowMap;
    maxMap = L.tier === 'full' && r.capabilities.maxTextureSize >= 4096 ? 4096 : innerWidth < 760 ? 1024 : 2048;
    canPost = gl2 && !!gl.getExtension('EXT_color_buffer_float');
    if (!canPost) L.tier = 'lite';
    // In the full tier every material writes linear light; the last screen pass does the tone mapping.
    if (L.tier === 'full') { patchDisplayChunk(); if (L.ssr) patchGloss(); r.toneMapping = T.NoToneMapping; }
    if (!soft || L.tier !== 'full' || maxMap < 4096 || r.capabilities.maxTextureSize < 8192) L.wide = false;
    L.maxSamples = gl2 ? gl.getParameter(gl.MAX_SAMPLES) : 0;
  }

  // A scene may set S.shadowSoft (penumbra growth, in place of the preset's) and S.shadowSpan (least radius covered, metres).
  // Fit the sun's shadow volume to what this view is looking at, every frame. The radius follows
  // the zoom in steps and the centre moves in whole texels, so the shadows do not swim.
  const _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _c = new T.Vector3(), _up = new T.Vector3(0, 1, 0);
  function fitShadow(S, cam, target) {
    const d = S._sun; if (!d || !d.castShadow || !target) return;
    const look = S._look, fit = S._fit, sh = d.shadow;
    const dist = cam.position.distanceTo(target);
    if (soft && S.scaling) { fitSmall(S, d, dist, target); return; }
    if (fit.small) { fit.small = false; fit.r = 0; plain(sh, fit); }
    let r = Math.max(fit.min, dist * .74);
    r = fit.min * Math.pow(2, Math.ceil(Math.log2(r / fit.min) * 3) / 3);
    r = Math.min(r, fit.max);
    _z.copy(fit.dir); _x.crossVectors(_up, _z).normalize(); _y.crossVectors(_z, _x);
    const texel = 2 * r / sh.mapSize.x, step = fit.wide ? texel * WIDE * 2 : texel;   // whole texels of the wide picture are whole texels of both
    _c.copy(target); if (!fit.wide) _c.y = Math.min(_c.y, r * .5);   // one picture has to keep the street in it; with the wide one for that, the sharp one stays on a subject high above it
    const sx = Math.round(_c.dot(_x) / step) * step, sy = Math.round(_c.dot(_y) / step) * step, sz = _c.dot(_z);
    _c.set(0, 0, 0).addScaledVector(_x, sx).addScaledVector(_y, sy).addScaledVector(_z, sz);
    const reach = fit.reach + r;
    d.target.position.copy(_c); d.position.copy(_c).addScaledVector(_z, reach);
    d.target.updateMatrixWorld(); d.updateMatrixWorld();
    const cs = sh.camera;
    if (fit.r !== r) {
      fit.r = r;
      cs.left = -r; cs.right = r; cs.top = r; cs.bottom = -r; cs.near = fit.wide ? 0 : 5; cs.far = 2 * reach + (fit.wide ? 0 : 100);
      cs.updateProjectionMatrix();
      sh.normalBias = 1.3 * r / sh.mapSize.x;
      sh.bias = -.00002 * 1700 / cs.far;
      // Penumbra, in texels per unit of shadow depth: a slope in metres over the texel size.
      sh.radius = soft ? Math.round(T.MathUtils.clamp(fit.pen / texel, 2.5, 22)) * 4096 + Math.min(4095, Math.round((S.shadowSoft ?? look.soft) * (cs.far - cs.near) / texel / 16)) : 1;
      if (fit.wide) sh.radius = -sh.radius;
    }
    hold(S, d, texel);
  }
  // The same for a scene with an eye of its own size (core/scale.js): S.unit in place of every metre. The sun's map holds three
  // pictures round one middle: a sharp one of what is looked at, one of its surroundings, and one of the whole room (S.scaling.room).
  // All three reach from the light to well under the floor, so a roof shades at every scale; the room's size keeps that depth short enough.
  function fitSmall(S, d, dist, target) {
    const look = S._look, fit = S._fit, sh = d.shadow, c = S.scaling, room = Math.max(c.room, dist * 1.6);
    if (!fit.small) {
      fit.small = true; fit.r = 0;
      if (sh.map && !fit.wide) { sh.map.dispose(); sh.map = null; }
      sh._frameExtents.set(1.5, 1); sh._viewportCount = 3; sh._viewports = [new T.Vector4(1, 0, .5, .5), new T.Vector4(1, .5, .5, .5), new T.Vector4(0, 0, 1, 1)];
      three(sh, fit);
    }
    const lo = c.span * c.size; let r = Math.max(lo, dist * .74); r = Math.min(lo * Math.pow(2, Math.ceil(Math.log2(r / lo) * 3 - 1e-6) / 3), room * .5);
    const code = Math.max(1, Math.min(127, Math.round(Math.log2(room / r) * 8))), far = Math.pow(2, code / 8), texel = 2 * r / sh.mapSize.x, away = 1.5 * room;
    _z.copy(fit.dir); _x.crossVectors(_up, _z).normalize(); _y.crossVectors(_z, _x);
    const sx = Math.round(target.dot(_x) / texel) * texel, sy = Math.round(target.dot(_y) / texel) * texel, sz = target.dot(_z);
    _c.set(0, 0, 0).addScaledVector(_x, sx).addScaledVector(_y, sy).addScaledVector(_z, sz);
    d.target.position.copy(_c); d.position.copy(_c).addScaledVector(_z, away);
    d.target.updateMatrixWorld(); d.updateMatrixWorld();
    if (fit.r !== r || fit.far !== far || fit.away !== away || fit.unit !== S.unit) {
      fit.r = r; fit.far = far; fit.away = away; fit.unit = S.unit;
      sh.normalBias = 1.3 * r / sh.mapSize.x; sh.bias = -1.8 * texel / (2 * away);   // under two texels, as for a person's view
      sh.radius = -(code * 131072 + Math.round(T.MathUtils.clamp(fit.pen * S.unit / texel, 2.5, 22)) * 4096 + Math.min(4095, Math.max(1, Math.round((S.shadowSoft ?? look.soft) * 2 * away / texel / 16))));
    }
    hold(S, d, texel);
  }
  function three(sh, fit) {
    if (sh._three) return; sh._three = true;
    const base = sh.updateMatrices, mine = sh.camera, cams = [0, 1, 2].map(() => mine.clone());   // a lens each, as in widen()
    sh.updateMatrices = function (light, vp) {
      if (!fit.small) { base.call(this, light, vp); return; }
      const r = fit.r * (vp === 0 ? fit.far : vp === 1 ? Math.sqrt(fit.far) : 1), cs = this.camera = cams[vp];
      cs.left = cs.bottom = -r; cs.right = cs.top = r; cs.near = 0; cs.far = 2 * fit.away; cs.updateProjectionMatrix();
      Object.getPrototypeOf(this).updateMatrices.call(this, light, vp);
    };
    sh._back = () => { sh.camera = mine; };
  }
  // Back to the light's own ways, when a scene goes from such a view to one without.
  function plain(sh, fit) {
    sh._back?.();
    if (fit.wide) { sh._viewportCount = 2; sh._viewports = [new T.Vector4(1, 0, .5, .5), new T.Vector4(0, 0, 1, 1)]; return; }
    sh._viewportCount = 1; sh._viewports = [new T.Vector4(0, 0, 1, 1)]; sh._frameExtents.set(1, 1); if (sh.map) { sh.map.dispose(); sh.map = null; }
  }
  // The second, wide picture: drawn first, in the strip beside the sharp one; the matrix left behind is the sharp one's.
  function widen(sh, fit) {
    if (sh._wide) return; sh._wide = true;
    if (sh.map) { sh.map.dispose(); sh.map = null; }
    sh._frameExtents.set(1.5, 1); sh._viewportCount = 2; sh._viewports = [new T.Vector4(1, 0, .5, .5), new T.Vector4(0, 0, 1, 1)];
    // A camera for each picture: three.js sends a camera's lens to a program only when the camera or the program changes, so with
    // one camera for both, whatever was drawn first into the sharp picture was still drawn at the wide one's scale.
    const base = sh.updateMatrices, near = sh.camera, wide = near.clone();
    const span = (cs, k, kz) => { const r = fit.r * k, mid = fit.reach + fit.r; cs.left = cs.bottom = -r; cs.right = cs.top = r; cs.near = mid - mid * kz; cs.far = mid + mid * kz; cs.updateProjectionMatrix(); };
    sh.updateMatrices = function (light, vp) {
      // three.js draws the picture after this returns, with the camera as it is left here.
      if (vp === 0) span(this.camera = wide, WIDE, WIDEZ); else span(this.camera = near, 1, 1);
      base.call(this, light);
    };
  }
  // The city map's buildings do not move, and from high up a shadow texel is wider than anything that does. There the
  // finished shadow map is kept, and drawn again only when the light's volume or the set of casters changes.
  // A still does not move either: its shadows are drawn again only when the volume or a caster does.
  function hold(S, d, texel) {
    const sh = d.shadow;
    if (S.sunLight && S.frozen && q.get('hold') !== '0') {
      let n = 0, a = 0; const e0 = d.position, e1 = d.target.position;
      (function note(o) {
        if (!o.visible) return;
        if (o.castShadow && o.geometry) {
          const e = o.matrixWorld.elements, at = o.geometry.attributes.position;
          n = (Math.imul(n, 31) + o.id * 8 + (o.layers.mask & 1) * 1009 + (o.count || 0) + (o.instanceMatrix ? o.instanceMatrix.version : 0) * 131 + (at && at.version || 0) * 17) | 0;
          a = (a * 1.0001 + e[12] + e[13] * 1.7 + e[14] * 2.3 + e[0] * 3.1 + e[5] * 4.3 + e[8] * 5.9) % 1e7;
        }
        for (const c of o.children) note(c);
      })(S.scene);
      const key = [n, a, e0.x, e0.y, e0.z, e1.x, e1.y, e1.z, S._fit.r, S._fit.small ? S._fit.far : ''].join();
      sh.autoUpdate = false;
      // One more pass after a change: matrices are brought up to date while the frame is drawn, after this ran.
      if (key !== S._held || !sh.map) { S._held = key; S._again = 2; }
      if (S._again > 0) { S._again--; sh.needsUpdate = true; }
      return;
    }
    if (S.sunLight || texel < 2) { sh.autoUpdate = true; S._held = null; return; }
    let n = 0; const mix = v => { n = (Math.imul(n, 31) + v) | 0; };
    const note = o => mix((o.visible ? 1 : 0) + (o.castShadow ? 2 : 0) + (o.count || 0) * 4 + o.id * 8);
    for (const o of S.scene.children) { note(o); if (o.visible) for (const c of o.children) note(c); }
    const a = d.position, b = d.target.position, key = [n, a.x, a.y, a.z, b.x, b.y, b.z, S._fit.r].join();
    sh.autoUpdate = false;
    if (key !== S._held || !sh.map) { S._held = key; sh.needsUpdate = true; }
  }

  // ---------- contact shadows: a soft dark patch under every small thing that stands on the ground
  // The ground is taken to be flat, at height 0. A scene on a hill says where its own is: S.groundAt(x, z, r) gives [height,
  // rise along x, rise along z], the rises measured over r metres to each side, and the patches lie on that.
  let blobTex = null;
  function blobTexture() {
    if (blobTex) return blobTex;
    const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true }), im = g.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = Math.abs((i + .5) / n * 2 - 1), y = Math.abs((j + .5) / n * 2 - 1);
      // A rounded box that is full under the body and gone at the rim.
      const d = Math.pow(Math.pow(x, 3) + Math.pow(y, 3), 1 / 3), a = Math.pow(Math.max(0, 1 - d), 1.35) * 1.55;
      const v = Math.min(255, a * 255) | 0, o = (j * n + i) * 4;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    blobTex = new T.CanvasTexture(c); blobTex.userData.shared = true;
    return blobTex;
  }
  function contacts(S, look) {
    if (!L.blobs || !look.blob) return;
    const scene = S.scene; scene.updateMatrixWorld(true);
    const boxes = new Map(), tmp = new T.Box3(), inv = new T.Matrix4(), rel = new T.Matrix4();
    // World bounds of the shadow-casting meshes under each node, bottom-up.
    const measure = o => {
      if (!o.visible || o.userData.noContact || o === S.skyMesh || o.isLight || o.isSprite || o.isPoints || o.isLine || o.isInstancedMesh) return null;
      let b = null;
      if (o.isMesh && o.castShadow && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      }
      for (const c of o.children) { const cb = measure(c); if (cb) b = b ? b.union(cb) : cb.clone(); }
      if (!b && o.userData.feet) { b = new T.Box3(); for (const f of o.userData.feet) b.union(f.clone().applyMatrix4(o.matrixWorld)); }   // a footprint alone: its body is drawn in some merged mesh
      if (b) boxes.set(o, b);
      return b;
    };
    // Seen by small eyes too (core/scale.js), a screw gets its patch like a car: limits, rim and lift in proportion to the thing.
    const fine = !!S.scaling, prop = (w, d, h, y0) => fine ? Math.max(w, d) <= 3 && Math.min(w, d) >= .0015 && h >= .0008 && h <= 4 && h > .06 * Math.min(w, d) && y0 > -.7 && y0 < h * .5 + .001 : Math.max(w, d) <= 16 && Math.min(w, d) >= .12 && h >= .3 && h <= 15 && y0 > -.7 && y0 < .75;
    const items = [];
    // The footprint in the node's own frame, so a car parked at an angle gets a patch at that angle.
    const local = o => {
      const out = new T.Box3(); inv.copy(o.matrixWorld).invert();
      o.traverse(m => {
        if (!m.isMesh || m.isInstancedMesh || !m.castShadow || !m.geometry || !boxes.has(m)) return;
        tmp.copy(m.geometry.boundingBox).applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld)); out.union(tmp);
      });
      return out;
    };
    const walk = o => {
      const b = boxes.get(o); if (!b) return;
      if (o.userData.feet) { for (const box of o.userData.feet) items.push({ o, box }); return; }   // a still's people, drawn as one mesh (stillkit bake)
      const w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y;
      if (o !== scene && prop(w, d, h, b.min.y)) { items.push({ o, box: local(o) }); return; }
      for (const c of o.children) walk(c);
    };
    measure(scene); walk(scene);
    const inst = [];
    scene.traverse(o => {
      // parts a kit joined into one mesh (kit.js feet: 'each'): a patch under each, laid exactly as under an instance
      if (o.isMesh && o.userData.spots && o.castShadow && o.visible) { const L = o.userData.spots.filter(([, b]) => Math.max(b.max.x - b.min.x, b.max.z - b.min.z, b.max.y - b.min.y) <= 40); if (L.length) inst.push({ o, spots: L, count: L.length }); return; }
      if (!o.isInstancedMesh || !o.castShadow || !o.visible || o.userData.noContact || o.count > 5000 || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox, w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y;
      if (Math.max(w, d, h) > 40) return;
      inst.push(o);
    });
    const cap = Math.min(9000, items.length + inst.reduce((n, o) => n + o.count, 0));
    if (!cap) return;
    const geo = new T.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2);
    const mat = (window.K && K.mat ? K.mat.basic : o => new T.MeshBasicMaterial(o))({ color: 0x000000, alphaMap: blobTexture(), transparent: true, opacity: Math.min(.82, look.blob * (L.tier === "full" ? 1.25 : 1)), depthWrite: false, toneMapped: false });
    // Sit just in front of the ground it lies on (the depth buffer is logarithmic, so polygon offset has no effect).
    mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\n#ifdef USE_LOGDEPTHBUF_EXT\n vFragDepth = 1. + gl_Position.w * .988;\n#else\n { float nz = gl_Position.z / gl_Position.w; nz -= ( - projectionMatrix[2][2] - nz ) * .01215; gl_Position.z = nz * gl_Position.w; }\n#endif'); };
    mat.customProgramCacheKey = () => 'nyc-blob';
    const mesh = new T.InstancedMesh(geo, mat, cap);
    mesh.name = 'Contact shadows'; mesh.frustumCulled = false; mesh.renderOrder = -6; mesh.castShadow = mesh.receiveShadow = false; mesh.userData.noContact = true;
    const m4 = new T.Matrix4(), m5 = new T.Matrix4(), full = new T.Matrix4(), p = new T.Vector3(), ax = new T.Vector3(), az = new T.Vector3(), ay = new T.Vector3(), zero = new T.Matrix4().makeScale(0, 0, 0);
    // Place one patch from a box given in the frame whose world matrix is `m`.
    const put = (i, m, b) => {
      const e = m.elements;
      ax.set(e[0], e[1], e[2]); ay.set(e[4], e[5], e[6]); az.set(e[8], e[9], e[10]);
      const sx = ax.length(), sy = ay.length(), sz = az.length();
      let hx, hz, yaw, y0, tall;
      if (sy > 1e-6 && Math.abs(ay.y) / sy > .92) {
        p.set((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2).applyMatrix4(m);
        hx = (b.max.x - b.min.x) / 2 * sx; hz = (b.max.z - b.min.z) / 2 * sz; yaw = Math.atan2(-ax.z, ax.x); y0 = p.y; tall = (b.max.y - b.min.y) * sy;
      } else {
        tmp.copy(b).applyMatrix4(m); tmp.getCenter(p); y0 = tmp.min.y;
        hx = (tmp.max.x - tmp.min.x) / 2; hz = (tmp.max.z - tmp.min.z) / 2; yaw = 0; tall = tmp.max.y - tmp.min.y;
      }
      const G = S.groundAt ? S.groundAt(p.x, p.z, fine ? Math.min(hx, hz) : Math.max(.4, Math.min(hx, hz))) : null; if (G) y0 -= G[0];
      // Off the ground the patch thins out and goes.
      const lift = fine ? T.MathUtils.clamp(1 - (y0 - tall * .04) / (tall * .4), 0, 1) : T.MathUtils.clamp(1 - (y0 - .75) / 1.6, 0, 1);
      if (!lift || !prop(hx * 2, hz * 2, tall, Math.min(y0, .7))) { mesh.setMatrixAt(i, zero); return; }
      const k = 1.32 * lift, pad = fine ? Math.min(.14, .22 * Math.min(hx, hz)) : .14, up = fine ? Math.min(.004, .012 * Math.min(hx, hz)) : .03, cx = p.x, cz = p.z;
      m4.makeRotationY(yaw); m4.scale(p.set(hx * k + pad, 1, hz * k + pad));
      m4.setPosition(cx, (G ? G[0] : fine ? 0 : Math.max(Math.min(y0, .75), 0)) + up, cz);
      if (G) { const q = m4.elements; q[1] = G[1] * q[0] + G[2] * q[2]; q[9] = G[1] * q[8] + G[2] * q[10]; }   // leaned with the slope: the same footprint, seen from above
      mesh.setMatrixAt(i, m4);
    };
    let n = 0;
    for (const it of items) { if (n >= cap) break; it.i = n++; it.sig = sig(it.o.matrixWorld); put(it.i, it.o.matrixWorld, it.box); }
    const groups = [];
    for (const o of inst) {
      if (n + o.count > cap) break;
      const gI = o.spots ? { o: o.o, spots: o.spots, at: n, v: -1 } : { o, at: n, v: -1 }; groups.push(gI); n += o.count;
    }
    const sync = gI => {
      const o = gI.o; gI.w = sig(o.matrixWorld);
      if (gI.spots) { gI.v = 0; gI.spots.forEach(([a, b], i) => { full.multiplyMatrices(o.matrixWorld, a); put(gI.at + i, full, b); }); return; }
      gI.v = o.instanceMatrix.version;
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m5); full.multiplyMatrices(o.matrixWorld, m5); put(gI.at + i, full, o.geometry.boundingBox); }
    };
    groups.forEach(sync);
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    S.add(mesh); S._blobs = mesh;
    // Follow anything that moves.
    S.up(() => {
      let dirty = false;
      for (const it of items) { if (it.i == null) continue; const s = sig(it.o.matrixWorld); if (s !== it.sig) { it.sig = s; put(it.i, it.o.matrixWorld, it.box); dirty = true; } }
      for (const gI of groups) if ((gI.spots ? 0 : gI.o.instanceMatrix.version) !== gI.v || sig(gI.o.matrixWorld) !== gI.w) { sync(gI); dirty = true; }
      if (dirty) mesh.instanceMatrix.needsUpdate = true;
    });
  }
  const sig = m => { const e = m.elements; return e[12] * 3.1 + e[13] * 7.7 + e[14] * 13.3 + e[0] * 1.7 + e[8] * 2.9 + e[5]; };

  // ---------- materials
  // Wet asphalt: standing water in the low spots, damp tarmac between, both darker than dry.
  // `pools`: how much of it stands in water (1 a road; a sidewalk drains to the gutter).
  function wet(mat, pools = 1) {
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.roughness = .5; mat.metalness = 0; mat.envMapIntensity = 1.6; mat.userData.nycWet = 1;
    mat.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      sh.vertexShader = 'varying vec2 vNycWet;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vNycWet = ( modelMatrix * vec4( transformed, 1. ) ).xz;');
      sh.fragmentShader = `varying vec2 vNycWet;
        float nycH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float nycV( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
          return mix( mix( nycH( i ), nycH( i + vec2( 1., 0. ) ), f.x ), mix( nycH( i + vec2( 0., 1. ) ), nycH( i + 1. ), f.x ), f.y ); }
        ` + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float nycPool = nycV( vNycWet * .11 ) * .6 + nycV( vNycWet * .37 + 9. ) * .3 + nycV( vNycWet * 1.3 ) * .1;
        nycPool = smoothstep( .5, .62, nycPool ) * ${pools.toFixed(2)};
        roughnessFactor = mix( .3, .03, nycPool );
        diffuseColor.rgb *= mix( .5, .22, nycPool );`)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix( .0, .3, nycPool );')
        // Standing water throws back the glow of the street: warm near lamps and shopfronts, cool elsewhere.
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 nycE = normalize( vViewPosition ); float nycG = pow( 1. - clamp( dot( nycE, normal ), 0., 1. ), 3. );
          totalEmissiveRadiance += mix( vec3( .012, .018, .03 ), vec3( .05, .032, .015 ), nycV( vNycWet * .045 + 3. ) ) * nycG * nycPool; }`);
    };
    Object.assign(mat.onBeforeCompile, { batchSafe: true, prev });   // world-space only: K.batch may merge (lib.js)
    mat.customProgramCacheKey = () => key + '-nycWet' + pools;
    return mat;
  }
  // Dry road and sidewalk: tyres and shoes polish some of it, oil and dust darken or pale the rest, in patches metres
  // wide. It breaks up the repeat of the painted tile. Phones keep the plain surface.
  function worn(mat) {
    if (L.tier !== 'full') return mat;
    const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.bumpMap = mat.map; mat.bumpScale = .02;
    mat.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      sh.vertexShader = 'varying vec2 vNycWorn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vNycWorn = ( modelMatrix * vec4( transformed, 1. ) ).xz;');
      sh.fragmentShader = `varying vec2 vNycWorn;
        float nycH( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float nycV( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
          return mix( mix( nycH( i ), nycH( i + vec2( 1., 0. ) ), f.x ), mix( nycH( i + vec2( 0., 1. ) ), nycH( i + 1. ), f.x ), f.y ); }
        ` + sh.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float nycW = nycV( vNycWorn * .13 ) * .55 + nycV( vNycWorn * .53 + 9. ) * .3 + nycV( vNycWorn * 2.1 ) * .15;
        roughnessFactor *= mix( .66, 1.06, smoothstep( .25, .7, nycW ) );
        diffuseColor.rgb *= mix( .84, 1.12, nycW );`);
    };
    Object.assign(mat.onBeforeCompile, { batchSafe: true, prev });
    mat.customProgramCacheKey = () => key + '-nycWorn';
    return mat;
  }
  // Glass in the district facade shader: panes pick up the sky at a glancing angle.
  // `glass` is that shader's pane mask; this text goes in right after it is final.
  const GLASS = `
        #ifdef USE_ENVMAP
        {
          vec3 nycV = normalize( vViewPosition );
          float nycF = pow( 1. - clamp( dot( nycV, normal ), 0., 1. ), 5. );
          totalEmissiveRadiance += getIBLRadiance( nycV, normal, .05 ) * glass * ( .06 + .94 * nycF );
          #if NUM_DIR_LIGHTS > 0
            // The sun in the panes: a tight glint and a broad sheen.
            float nycS = max( dot( reflect( - nycV, normal ), directionalLights[ 0 ].direction ), 0. );
            totalEmissiveRadiance += directionalLights[ 0 ].color * glass * ( pow( nycS, 220. ) * 4. + pow( nycS, 20. ) * .4 );
          #endif
        }
        #endif`;
  function materials(S, look) {
    const seen = new Set();
    // Wet if the preset says so, or if the scene asked base() for wet streets.
    let rainy = !!look.wet;
    if (!rainy) S.scene.traverse(o => { if (o.material && !Array.isArray(o.material) && o.material.userData.nycWet) rainy = true; });
    // A scene with small eyes (core/scale.js) has shadow code of its own in its materials: one it shares with other scenes is changed for a twin.
    const twins = new Map(), own = m => { if (!m || !K.lent || !K.lent(m)) return m; if (!twins.has(m)) { const w = K.twin(m); S.own?.(w); twins.set(m, w); } return twins.get(m); };
    S.scene.traverse(o => {
      if (S.scaling && o.material) o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) {
        if (seen.has(m)) continue; seen.add(m);
        // Scenes that made their ground a dark mirror for rain get the same puddled surface as the roads.
        if (rainy && m.isMeshStandardMaterial && m.metalness >= .4 && m.roughness <= .3 && o.isMesh && !o.isInstancedMesh && o.receiveShadow && !o.castShadow && !m.userData.nycWet) wet(m);
        if (m.isMeshStandardMaterial && !m.userData.keepEnv && look.env !== 1 && m.envMapIntensity === 1) m.envMapIntensity = look.env;
        if (S.scaling && soft && !m.isMeshBasicMaterial && !(m.defines && m.defines.NYC_SCALED)) { m.defines = { ...(m.defines || {}), NYC_SCALED: 1 }; m.needsUpdate = true; }   // the shadow of three pictures (fitSmall): a program of its own, so that no other scene carries it
        // Ground worth a reflection pass: a smooth floor, wet road, ice or water (not on the city map: too far up to see it).
        if (S.sunLight && m.isMeshStandardMaterial && !m.userData.mirrored && !m.transparent && o.isMesh && o.receiveShadow && !o.castShadow && (m.userData.nycWet || m.userData.gloss || m.roughness < .42)) S._mirror = true;
        if (m.userData.gloss != null && L.tier === 'full' && !(m.defines && m.defines.NYC_GLOSS)) { m.defines = { ...(m.defines || {}), NYC_GLOSS: m.userData.gloss.toFixed(3) }; m.needsUpdate = true; }
        if (L.tier === 'full' && m !== S._blobMat && !m.userData.nycFx) {
          const own = m.isShaderMaterial, chunk = !own || /tonemapping_fragment/.test(m.fragmentShader || '');
          const fxq = q.get('fx') || 'add,veil,gain', add = m.blending === T.AdditiveBlending && fxq.includes('add'), veil = m.blending === T.NormalBlending && m.transparent && m.depthWrite === false && !m.premultipliedAlpha && fxq.includes('veil');
          const d = {};
          if (chunk && (add || veil)) {
            d[add ? 'NYC_ADD' : 'NYC_BLEND'] = 1; const dark = NIGHT[look.name]; if (add && m.isSpriteMaterial && !dark && fxq.includes('gain')) d.NYC_GAIN = 1; d.NYC_REF = add ? (dark ? (m.isPointsMaterial ? '.2' : '.05') : '.5') : (dark ? '.04' : '.8');   // gain on single large glows only: stacked particles would compound
            if (m.toneMapped !== false) d.NYC_TM = 1;
            m.blending = T.CustomBlending; m.blendEquation = T.AddEquation; m.blendSrc = T.OneFactor; m.blendDst = add ? T.SrcAlphaFactor : T.OneMinusSrcAlphaFactor;
            m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor;
          }
          if (q.get("dbg") && (add || veil || own)) (window.NYCFXLOG = window.NYCFXLOG || []).push([m.type, +own, +chunk, +add, +veil, m.blending, +m.transparent, +m.depthWrite, o.type, o.geometry && o.geometry.type, Object.keys(m.defines || {}).join("+"), o.renderOrder].join("/"));
          if (!own && m.toneMapped === false || d.NYC_ADD || d.NYC_BLEND) { m.userData.nycFx = 1; m.defines = { ...(m.defines || {}), NYC_DISPLAY: (S.exposure || 1).toFixed(3), ...d }; if (own) m.fragmentShader = FXPARS + "\n" + m.fragmentShader; m.needsUpdate = true; }
        }
      }
    });
  }

  // Once per built scene, before its first frame.
  function finish(S, key) {
    if (S._lookDone) return; S._lookDone = true;
    const look = lookOf(S, key), sun = findSun(S);
    S._sun = sun;
    // Sprites a scene drew to fake bloom: tagged userData.fakeBloom, or a Points cloud named 'Glow'.
    S._fake = []; S.scene.traverse(o => { if (o.userData.fakeBloom || (o.isPoints && o.name === 'Glow')) S._fake.push(o); });
    normalize(S, look, key);
    if (sun) {
      const big = !S.sunLight;   // the whole-city map builds its own sun and never asked for shadows
      if (big) {
        sun.castShadow = true; if (!sun.target.parent) S.scene.add(sun.target);
        // The city tiles are culled by S.cull; three's own test would use the unit box they are instanced from.
        S.scene.traverse(o => { if (o.isInstancedMesh && o.material && o.material.isMeshLambertMaterial) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
      }
      const size = S.sunSize || (big ? 1e9 : 520);
      if (sun.shadow.mapSize.x !== maxMap) { sun.shadow.mapSize.setScalar(maxMap); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
      const dir = sun.position.clone().sub(sun.target.position).normalize();
      S._fit = { dir, min: big ? 60 : S.shadowSpan || 38, max: big ? 16000 : Math.min(size, L.tier === 'full' ? 520 : 270), reach: big ? 2500 : Math.min(size, 520) + 500, r: 0, pen: big ? 1e9 : .85, wide: !big && L.wide && !NIGHT[look.name] };
      if (S._fit.wide) widen(sun.shadow, S._fit);
    }
    materials(S, look);
    try { contacts(S, look); } catch (e) { console.warn('contact shadows', e); }
  }

  // ---------- screen passes (desktop)
  const tri = new T.BufferGeometry();
  tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new T.Mesh(tri, null); quad.frustumCulled = false;
  const pScene = new T.Scene(); pScene.add(quad); pScene.matrixAutoUpdate = false;
  const pCam = new T.Camera();
  const VS = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4( position.xy, 0., 1. ); }';
  const pass = (fragmentShader, uniforms, defines) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  const U = v => ({ value: v }), v2 = () => new T.Vector2();
  const mBright = pass(`uniform sampler2D tSrc; uniform vec2 scale, texel, uvMax; uniform float th; varying vec2 vUv;
    vec3 tap( vec2 o ) { vec3 c = texture2D( tSrc, min( vUv * scale + o * texel, uvMax ) ).rgb;
      #ifdef NYC_SCREEN
        c = clamp( c, 0., 1. ); c = mix( c / 12.92, pow( ( c + .055 ) / 1.055, vec3( 2.4 ) ), step( .04045, c ) );
      #endif
      return c == c ? min( c, vec3( 60. ) ) : vec3( 0. ); }
    void main() {
      vec3 a = tap( vec2( -1., -1. ) ), b = tap( vec2( 1., -1. ) ), c = tap( vec2( -1., 1. ) ), d = tap( vec2( 1., 1. ) );
      vec4 w = 1. / ( 1. + vec4( max( a.r, max( a.g, a.b ) ), max( b.r, max( b.g, b.b ) ), max( c.r, max( c.g, c.b ) ), max( d.r, max( d.g, d.b ) ) ) );
      vec3 col = ( a * w.x + b * w.y + c * w.z + d * w.w ) / ( w.x + w.y + w.z + w.w );
      float l = max( col.r, max( col.g, col.b ) ), knee = th * .5;
      float s = clamp( l - th + knee, 0., 2. * knee ); s = s * s / ( 4. * knee + 1e-4 );
      gl_FragColor = vec4( col * max( s, l - th ) / max( l, 1e-4 ), 1. );
    }`, { tSrc: U(null), scale: U(v2()), texel: U(v2()), uvMax: U(v2()), th: U(1) });
  const mDown = pass(`uniform sampler2D tSrc; uniform vec2 scale, texel, uvMax; varying vec2 vUv;
    vec3 tap( vec2 o ) { return texture2D( tSrc, min( vUv * scale + o * texel, uvMax ) ).rgb; }
    void main() { gl_FragColor = vec4( ( tap( vec2( 0. ) ) * 4. + tap( vec2( -1., -1. ) ) + tap( vec2( 1., -1. ) ) + tap( vec2( -1., 1. ) ) + tap( vec2( 1., 1. ) ) ) / 8., 1. ); }`,
    { tSrc: U(null), scale: U(v2()), texel: U(v2()), uvMax: U(v2()) });
  const mUp = pass(`uniform sampler2D tSrc, tAdd; uniform vec2 scale, texel, uvMax, scaleAdd, maxAdd; uniform float spread; varying vec2 vUv;
    vec3 tap( vec2 o ) { return texture2D( tSrc, min( vUv * scale + o * texel, uvMax ) ).rgb; }
    void main() {
      vec3 lo = ( tap( vec2( -2., 0. ) ) + tap( vec2( 2., 0. ) ) + tap( vec2( 0., -2. ) ) + tap( vec2( 0., 2. ) )
        + 2. * ( tap( vec2( -1., -1. ) ) + tap( vec2( 1., -1. ) ) + tap( vec2( -1., 1. ) ) + tap( vec2( 1., 1. ) ) ) ) / 12.;
      gl_FragColor = vec4( texture2D( tAdd, min( vUv * scaleAdd, maxAdd ) ).rgb + lo * spread, 1. );
    }`, { tSrc: U(null), tAdd: U(null), scale: U(v2()), texel: U(v2()), uvMax: U(v2()), scaleAdd: U(v2()), maxAdd: U(v2()), spread: U(.85) });
  const DEPTH = `uniform sampler2D tDepth; uniform vec2 sDepth, mDepth; uniform float logFar; uniform vec2 zLin; uniform vec4 proj;
    float rawDepth( vec2 uv ) { return textureLod( tDepth, min( uv * sDepth, mDepth ), 0. ).x; }
    // The middle of the depth texel that a point falls in. A depth belongs to that spot, not to the point asked for: half
    // a pixel of error on a wall seen at a slant came out as stripes of false shade.
    vec2 mid( vec2 uv ) { vec2 s = vec2( textureSize( tDepth, 0 ) ) * sDepth; return ( floor( uv * s + .25 ) + .5 ) / s; }   // + .25: a half-size pass asks exactly at a corner, where rounding would waver
    // View distance from a depth sample: logarithmic depth buffer (logFar > 0), or the standard one.
    float zOf( float d ) { return logFar > 0. ? exp2( d * logFar ) - 1. : zLin.x / ( zLin.y - d ); }
    vec3 posAt( vec2 uv, float z ) { return vec3( ( ( uv * 2. - 1. ) + proj.zw ) * proj.xy * z, -z ); }`;
  const mAO = pass(`${DEPTH} uniform vec2 res; uniform float pxScale, reach; varying vec2 vUv;
    void main() {
      vec2 c = mid( vUv ); float d = rawDepth( c );
      if ( d > .99999 ) { gl_FragColor = vec4( 1. ); return; }
      float z = zOf( d ); vec3 P = posAt( c, z );
      vec2 e = 1. / res, ex = vec2( e.x, 0. ), ey = vec2( 0., e.y ), r1 = mid( c + ex ), l1 = mid( c - ex ), u1 = mid( c + ey ), d1 = mid( c - ey );
      float zr = zOf( rawDepth( r1 ) ), zl = zOf( rawDepth( l1 ) );
      float zu = zOf( rawDepth( u1 ) ), zd = zOf( rawDepth( d1 ) );
      vec3 dx = abs( zr - z ) < abs( z - zl ) ? posAt( r1, zr ) - P : P - posAt( l1, zl );
      vec3 dy = abs( zu - z ) < abs( z - zd ) ? posAt( u1, zu ) - P : P - posAt( d1, zd );
      vec3 N = normalize( cross( dx, dy ) );
      // About 1.3 m of reach close up, a fixed share of the picture further out, so blocks shade each other from far away too.
      float rpx = clamp( reach * pxScale / z, .03 * pxScale, .1 * pxScale );
      float rw = rpx * z / pxScale;
      float n = fract( 52.9829189 * fract( dot( floor( mod( gl_FragCoord.xy, 4. ) ), vec2( .06711056, .00583715 ) ) ) ) * 6.2831853;
      float sum = 0.;
      for ( int i = 0; i < AO_TAPS; i ++ ) {
        float fi = float( i ), th = n + fi * 2.39996323, r = sqrt( ( fi + .5 ) / float( AO_TAPS ) );
        vec2 uv = mid( c + r * rpx * vec2( cos( th ), sin( th ) ) * e );
        vec3 v = ( posAt( uv, zOf( rawDepth( uv ) ) ) - P ) / rw;
        float vv = dot( v, v );
        sum += max( dot( v, N ) - .06, 0. ) / ( vv + .08 ) * max( 0., 1. - vv * .55 );
      }
      gl_FragColor = vec4( vec3( clamp( 1. - 1.25 * sum / float( AO_TAPS ), 0., 1. ) ), 1. );
    }`, { tDepth: U(null), sDepth: U(v2()), mDepth: U(v2()), logFar: U(1), zLin: U(v2()), proj: U(new T.Vector4()), res: U(v2()), pxScale: U(1), reach: U(2.4) }, { AO_TAPS: 16 });
  // Reflections of the picture itself in smooth level ground: from each such pixel the mirrored ray is walked through
  // the depth buffer until it goes behind something. What is off screen or hidden is not found, and the surface keeps
  // the sky it already reflects. Colour times certainty, and certainty; mOut weighs it by gloss and angle.
  const mSSR = pass(`${DEPTH} uniform sampler2D tColor; uniform vec3 upV; uniform float zNear, cap, unit; varying vec2 vUv;
    vec2 scr( vec3 Q ) { return ( Q.xy / ( - Q.z * proj.xy ) - proj.zw ) * .5 + .5; }
    vec4 pic( vec2 uv ) { return textureLod( tColor, min( uv * sDepth, mDepth ), 0. ); }
    vec4 ray( vec3 P, vec3 V, float z, float rough, vec2 xi ) {
      vec3 sx = normalize( cross( upV, V ) ), sy = cross( sx, upV );
      float a = xi.x * 6.2831853, r = sqrt( xi.y ) * rough;
      vec3 N = normalize( upV + ( sx * cos( a ) * .55 + sy * sin( a ) ) * r ), D = reflect( V, N );
      float lift = dot( D, upV ); if ( lift < .01 ) D = normalize( D + upV * ( .01 - lift ) );
      float t = .04 * unit + .006 * z, was = 0.; t *= .7 + .6 * xi.x;
      vec2 uv; bool hit = false;
      for ( int i = 0; i < 34; i ++ ) {
        vec3 Q = P + D * t;
        if ( - Q.z < zNear ) break;
        uv = scr( Q ); if ( uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1. ) break;
        float gap = - Q.z - zOf( rawDepth( uv ) );
        if ( gap > 0. && gap < .25 * unit + ( t - was ) * 1.3 ) { hit = true; break; }
        was = t; t *= 1.22;
      }
      if ( !hit ) return vec4( 0. );
      float lo = was, hi = t;
      for ( int i = 0; i < 6; i ++ ) {
        float m = ( lo + hi ) * .5; vec3 Q = P + D * m;
        if ( - Q.z > zOf( rawDepth( scr( Q ) ) ) ) hi = m; else lo = m;
      }
      vec3 Q = P + D * hi; uv = scr( Q );
      float gap = abs( - Q.z - zOf( rawDepth( uv ) ) );
      vec4 c = pic( uv );
      vec2 e = min( uv, 1. - uv );
      float sure = smoothstep( 0., .07, min( e.x, e.y ) ) * ( 1. - smoothstep( .15 * unit + hi * .03, .4 * unit + hi * .08, gap ) ) * step( .97, c.a );   // level ground cannot mirror itself
      return c.rgb == c.rgb ? vec4( min( c.rgb, vec3( cap ) ) * sure, sure ) : vec4( 0. );
    }
    void main() {
      gl_FragColor = vec4( 0. );
      vec2 at = mid( vUv ); float d = rawDepth( at ), gloss = 1. - pic( at ).a;
      if ( d > .99999 || gloss < .04 ) return;
      float z = zOf( d ); vec3 P = posAt( at, z ), V = normalize( P );
      // Sixteen different rays in each block of 4 x 4, averaged when the picture is put together.
      vec2 g = floor( mod( gl_FragCoord.xy, 4. ) ); float k = g.x * 4. + g.y;
      vec2 xi = vec2( fract( ( k + .5 ) * .61803399 ), ( k + .5 ) / 16. );
      float rough = .012 + .1 * ( 1. - gloss );
      gl_FragColor = .5 * ( ray( P, V, z, rough, xi ) + ray( P, V, z, rough, fract( xi + vec2( .37, .53 ) ) ) );
    }`, { tDepth: U(null), tColor: U(null), sDepth: U(v2()), mDepth: U(v2()), logFar: U(1), zLin: U(v2()), proj: U(new T.Vector4()), upV: U(new T.Vector3(0, 1, 0)), zNear: U(.1), cap: U(8), unit: U(1) });
  // Averages whole 4 x 4 blocks, so every one of the sixteen rays counts once and no grain is left; three blocks one
  // above the other, since rough level ground draws its reflections out downwards.
  const mSoft = pass(`uniform sampler2D tSrc; uniform vec2 scale, texel, uvMax; varying vec2 vUv;
    vec4 block( vec2 p ) { return texture2D( tSrc, min( p + texel * vec2( -1.5, -1.5 ), uvMax ) ) + texture2D( tSrc, min( p + texel * vec2( .5, -1.5 ), uvMax ) )
      + texture2D( tSrc, min( p + texel * vec2( -1.5, .5 ), uvMax ) ) + texture2D( tSrc, min( p + texel * vec2( .5, .5 ), uvMax ) ); }
    void main() { vec2 p = vUv * scale; gl_FragColor = ( block( p ) * 2. + block( p + vec2( 0., 4. * texel.y ) ) + block( p - vec2( 0., 4. * texel.y ) ) ) / 16.; }`,
    { tSrc: U(null), scale: U(v2()), texel: U(v2()), uvMax: U(v2()) });
  // ---------- depth of field, for scenes that ask for it (S.dof, from core/scale.js): what a lens with that f-number would leave
  // sharp. Half the size of the picture, in three steps: the picture with its shading laid in and how far each pixel is out of focus;
  // the largest blur near each spot, so that a sharp place knows of a blurred thing in front of it; and the blur itself, for what lies
  // behind the focus and what lies before it apart. A thing in focus never gives its colour to the blur behind it, so it has no halo.
  // soft( z ): radius of the disc a point spreads to, in pixels of the half-size picture; less than nothing in front of the focus.
  // disc: how much it blurs far off, the focus, the most there may be, and how far each side of the focus all stays sharp.
  const SOFT = 'uniform vec4 disc; float soft( float z ) { float e = z - disc.y; e = sign( e ) * max( abs( e ) - disc.w, 0. ); return clamp( disc.x * e / z, - disc.z, disc.z ); }';
  const mLens = pass(`${DEPTH} ${SOFT} uniform sampler2D tColor, tAO, tSSR; uniform vec2 sAO, mAO, eAO; uniform vec3 aoTint, upV; uniform float aoK, cap; varying vec2 vUv;
    void main() {
      vec2 px = .5 / ( vec2( textureSize( tDepth, 0 ) ) * sDepth ), uv[ 4 ]; uv[ 0 ] = vUv - px; uv[ 1 ] = vUv + px * vec2( 1., -1. ); uv[ 2 ] = vUv + px * vec2( -1., 1. ); uv[ 3 ] = vUv + px;
      vec4 r; for ( int i = 0; i < 4; i ++ ) r[ i ] = soft( zOf( rawDepth( uv[ i ] ) ) );
      float lo = min( min( r.x, r.y ), min( r.z, r.w ) ), hi = max( max( r.x, r.y ), max( r.z, r.w ) ), c = lo < - .5 ? lo : hi, sum = 0.; vec3 col = vec3( 0. ); float gloss = 0.;
      for ( int i = 0; i < 4; i ++ ) {
        vec4 p = textureLod( tColor, min( uv[ i ] * sDepth, mDepth ), 0. ); vec3 k = p.rgb == p.rgb ? min( p.rgb, vec3( cap ) ) : vec3( 0. );
        float w = 1. / ( .3 + abs( r[ i ] - c ) ) / ( 1. + max( k.r, max( k.g, k.b ) ) * 4. / cap ); col += k * w; gloss += ( 1. - p.a ) * w; sum += w;
      }
      col /= sum; gloss /= sum;
      vec2 a = vUv * sAO;
      #ifdef USE_AO
        float ao = .25 * ( texture2D( tAO, min( a - eAO, mAO ) ).x + texture2D( tAO, min( a + eAO * vec2( 1., -1. ), mAO ) ).x + texture2D( tAO, min( a + eAO * vec2( -1., 1. ), mAO ) ).x + texture2D( tAO, min( a + eAO, mAO ) ).x );
        col *= mix( vec3( 1. ), vec3( pow( ao, 1.5 * aoK ) ), aoTint );
      #endif
      #ifdef USE_SSR
        if ( gloss > .04 ) { vec4 rf = texture2D( tSSR, min( a, mAO ) ); float t = clamp( - dot( normalize( posAt( vUv, 1. ) ), upV ), 0., 1. ); rf *= gloss * mix( .1, .92, pow( 1. - t, 3. ) ); col = col * ( 1. - rf.a ) + rf.rgb; }
      #endif
      gl_FragColor = vec4( col, c );
    }`, { tDepth: U(null), sDepth: U(v2()), mDepth: U(v2()), logFar: U(1), zLin: U(v2()), proj: U(new T.Vector4()), disc: U(new T.Vector4()), tColor: U(null), tAO: U(null), tSSR: U(null), sAO: U(v2()), mAO: U(v2()), eAO: U(v2()), aoTint: U(new T.Vector3(1, 1, 1)), upV: U(new T.Vector3(0, 1, 0)), aoK: U(1), cap: U(8) });
  // The nearest thing's blur within a tile of 16 pixels, then among the tiles round it: x, how far it spreads.
  const mTile = pass(`uniform sampler2D tSrc; uniform vec2 scale, texel, uvMax; varying vec2 vUv;
    void main() { float m = 0.; for ( int y = 0; y < 8; y ++ ) for ( int x = 0; x < 8; x ++ ) { vec2 o = ( vec2( float( x ), float( y ) ) * 2. - 7. );
      vec4 q = vec4( textureLod( tSrc, min( vUv * scale + ( o + vec2( -.5, -.5 ) ) * texel, uvMax ), 0. ).a, textureLod( tSrc, min( vUv * scale + ( o + vec2( .5, -.5 ) ) * texel, uvMax ), 0. ).a, textureLod( tSrc, min( vUv * scale + ( o + vec2( -.5, .5 ) ) * texel, uvMax ), 0. ).a, textureLod( tSrc, min( vUv * scale + ( o + vec2( .5, .5 ) ) * texel, uvMax ), 0. ).a );
      m = max( m, - min( min( q.x, q.y ), min( q.z, q.w ) ) ); } gl_FragColor = vec4( m, 0., 0., 1. ); }`, { tSrc: U(null), scale: U(v2()), texel: U(v2()), uvMax: U(v2()) });
  const mWide = pass(`uniform sampler2D tSrc; uniform vec2 scale, texel, uvMax; varying vec2 vUv;
    void main() { float m = 0.; for ( int y = -2; y < 3; y ++ ) for ( int x = -2; x < 3; x ++ ) { float r = textureLod( tSrc, min( vUv * scale + vec2( float( x ), float( y ) ) * texel, uvMax ), 0. ).x; if ( r > ( length( max( vec2( abs( float( x ) ), abs( float( y ) ) ) - 1., 0. ) ) ) * 16. ) m = max( m, r ); } gl_FragColor = vec4( m, 0., 0., 1. ); }`,
    { tSrc: U(null), scale: U(v2()), texel: U(v2()), uvMax: U(v2()) });
  // Taps on a spiral, turned from pixel to pixel in blocks of 4 x 4, which mOut takes together again.
  const mBlur = pass(`uniform sampler2D tSrc, tNear; uniform vec2 scale, texel, uvMax, sNear, mNear; varying vec2 vUv;
    vec4 at( vec2 o ) { return textureLod( tSrc, clamp( vUv * scale + o * texel, texel * .5, uvMax ), 0. ); }
    void main() {
      vec4 me = at( vec2( 0. ) ); float th = 6.2831853 * fract( 52.9829189 * fract( dot( floor( mod( gl_FragCoord.xy, 4. ) ), vec2( .06711056, .00583715 ) ) ) ), n = float( TAPS );
      #ifdef NEAR
        float R = textureLod( tNear, min( vUv * sNear, mNear ), 0. ).x; if ( R < .75 ) { gl_FragColor = vec4( 0. ); return; }
        // Each point in front of the focus spreads over its own disc, and counts for less the wider it spreads.
        vec3 sum = vec3( 0. ); float all = 0., part = R * R / n;
        for ( int i = 0; i < TAPS; i ++ ) { float d = sqrt( ( float( i ) + .5 ) / n ) * R, a = th + float( i ) * 2.39996323; vec4 s = at( vec2( cos( a ), sin( a ) ) * d ); float r = - s.a, w = smoothstep( .6, 2., r ) * clamp( r - d + 1., 0., 1. ) * part / max( r * r, 1. ); sum += s.rgb * w; all += w; }
        float k = clamp( all * 1.05, 0., 1. ); gl_FragColor = vec4( sum / max( all, 1e-5 ) * k, k );
      #else
        float R = abs( me.a ); if ( R < .4 ) { gl_FragColor = me; return; }
        vec3 sum = me.rgb * .5; float all = .5;
        for ( int i = 0; i < TAPS; i ++ ) { float d = sqrt( ( float( i ) + .5 ) / n ) * R, a = th + float( i ) * 2.39996323; vec4 s = at( vec2( cos( a ), sin( a ) ) * d ); float w = me.a < 0. ? 1. : clamp( min( s.a, R ) - d + 1., 0., 1. ); sum += s.rgb * w; all += w; }
        gl_FragColor = vec4( sum / all, me.a );
      #endif
    }`, { tSrc: U(null), tNear: U(null), scale: U(v2()), texel: U(v2()), uvMax: U(v2()), sNear: U(v2()), mNear: U(v2()) }, { TAPS: 32 });
  const mClose = pass(mBlur.fragmentShader, mBlur.uniforms, { TAPS: 32, NEAR: 1 });
  const mOut = pass(`${DEPTH}
    #ifdef USE_DOF
      ${SOFT} uniform sampler2D tFar, tFront;
    #endif
    uniform sampler2D tColor, tAO, tBloom, tSSR; uniform vec2 sAO, mAO, eAO, sBloom, mBloom;
    uniform float exposure, bloomK, aoK, sat, con, vig, glowK, fogNear, fogFar, aspect, air; uniform vec3 hazeCol, aoTint;
    uniform vec3 gain, lift, sunV, sunCol, upV;
    varying vec2 vUv;
    #ifdef USE_WARP
      uniform sampler2D tWarp; uniform vec2 sWarp, mWarp;
    #endif
    vec3 fit( vec3 v ) { vec3 a = v * ( v + .0245786 ) - .000090537, b = v * ( .983729 * v + .4329510 ) + .238081; return a / b; }
    vec3 aces( vec3 c ) {
      const mat3 I = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 );
      const mat3 O = mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 );
      return clamp( O * fit( I * ( c * exposure / .6 ) ), 0., 1. );
    }
    void main() {
      vec2 uvC = min( vUv * sDepth, mDepth );
      #ifdef USE_WARP
        uvC = clamp( vUv + texture2D( tWarp, min( vUv * sWarp, mWarp ) ).rg, 0., 1. ); uvC = min( uvC * sDepth, mDepth );   // hot air bends what is seen through it
      #endif
      vec4 pix = texture2D( tColor, uvC ); vec3 col = pix.rgb;
      if ( !( col == col ) ) col = vec3( 0. );
      #ifdef NYC_SCREEN
      // The scene's own shaders finished this colour for the screen: only the glow and the grade are added.
      col = clamp( col, 0., 1. ); col = mix( col / 12.92, pow( ( col + .055 ) / 1.055, vec3( 2.4 ) ), step( .04045, col ) );
      #ifdef USE_BLOOM
        vec3 nycB = texture2D( tBloom, min( vUv * sBloom, mBloom ) ).rgb * bloomK;
        col = 1. - ( 1. - col ) * ( 1. - clamp( nycB, 0., 1. ) );
      #endif
      #else
      float d = texture2D( tDepth, uvC ).x, z = zOf( d ), sky = step( .99999, d );
      float far = max( sky, smoothstep( fogNear, fogFar, z ) );
      #ifdef USE_AO
        vec2 a = vUv * sAO;
        // Only from the same surface: a figure's shading does not leak onto the street behind it, or the other way.
        vec2 h = eAO / sAO;
        vec4 az = vec4( zOf( rawDepth( vUv - h ) ), zOf( rawDepth( vUv + h * vec2( 1., -1. ) ) ), zOf( rawDepth( vUv + h * vec2( -1., 1. ) ) ), zOf( rawDepth( vUv + h ) ) );
        vec4 aw = 1. / ( .02 + abs( az - z ) / z );
        float ao = dot( aw, vec4( texture2D( tAO, min( a - eAO, mAO ) ).x, texture2D( tAO, min( a + eAO * vec2( 1., -1. ), mAO ) ).x,
          texture2D( tAO, min( a + eAO * vec2( -1., 1. ), mAO ) ).x, texture2D( tAO, min( a + eAO, mAO ) ).x ) ) / dot( aw, vec4( 1. ) );
        // Light sources are not shaded, and occlusion fades with the haze.
        float l = max( col.r, max( col.g, col.b ) );
        ao = mix( ao, 1., max( far, smoothstep( 1.1, 3., l * exposure ) ) );
        ao = pow( ao, 1.5 * aoK );
        col *= mix( vec3( 1. ), vec3( ao ), aoTint );   // by day the corners stay warm; at night they go cool
      #endif
      #ifdef USE_SSR
      { float gloss = 1. - pix.a;
        if ( gloss > .04 && sky < .5 ) {
          vec2 b = vUv * sAO;
          vec4 rf = .25 * ( texture2D( tSSR, min( b - eAO, mAO ) ) + texture2D( tSSR, min( b + eAO * vec2( 1., -1. ), mAO ) ) + texture2D( tSSR, min( b + eAO * vec2( -1., 1. ), mAO ) ) + texture2D( tSSR, min( b + eAO, mAO ) ) );
          float c = clamp( - dot( normalize( posAt( vUv, 1. ) ), upV ), 0., 1. );
          rf *= gloss * mix( .1, .92, pow( 1. - c, 3. ) ) * ( 1. - far );
          col = col * ( 1. - rf.a ) + rf.rgb;
        } }
      #endif
      #ifdef USE_DOF
      { vec2 b = vUv * sAO, e = eAO * clamp( abs( soft( z ) ) * .25, .25, 1. ), o = 1. / ( vec2( textureSize( tDepth, 0 ) ) * sDepth );
        // How much of the blurred picture: from the neighbours too, since the depth knows no half pixels and the edge of a sharp thing would come out in steps.
        float k = .4 * smoothstep( .25, 1., abs( soft( z ) ) ); vec4 r = vec4( soft( zOf( rawDepth( vUv - vec2( o.x, 0. ) ) ) ), soft( zOf( rawDepth( vUv + vec2( o.x, 0. ) ) ) ), soft( zOf( rawDepth( vUv - vec2( 0., o.y ) ) ) ), soft( zOf( rawDepth( vUv + vec2( 0., o.y ) ) ) ) );
        k += dot( smoothstep( .25, 1., abs( r ) ), vec4( .15 ) );
        vec4 f = .25 * ( texture2D( tFront, min( b - eAO, mAO ) ) + texture2D( tFront, min( b + eAO * vec2( 1., -1. ), mAO ) ) + texture2D( tFront, min( b + eAO * vec2( -1., 1. ), mAO ) ) + texture2D( tFront, min( b + eAO, mAO ) ) );
        vec4 g = .25 * ( texture2D( tFar, min( b - e, mAO ) ) + texture2D( tFar, min( b + e * vec2( 1., -1. ), mAO ) ) + texture2D( tFar, min( b + e * vec2( -1., 1. ), mAO ) ) + texture2D( tFar, min( b + e, mAO ) ) );
        col = mix( col, g.rgb, k ); col = col * ( 1. - f.a ) + f.rgb; }
      #endif
      // Air: with distance the colour drains and leans to the sky's, well before the fog proper takes over.
      { float t = air * ( 1. - sky ) * smoothstep( fogNear, fogFar, z );
        float lum = dot( col, vec3( .2126, .7152, .0722 ) );
        col = mix( col, vec3( lum ), t * .4 ); col = mix( col, hazeCol * ( .35 + .65 * min( lum / max( dot( hazeCol, vec3( .2126, .7152, .0722 ) ), 1e-3 ), 1.6 ) ), t * .3 ); }
      // Haze toward the sun picks up its colour: on far geometry and in the band of sky at the horizon.
      vec3 ray = normalize( posAt( vUv, 1. ) );
      float s = max( dot( ray, sunV ), 0. ), band = 1. - smoothstep( 0., .12, dot( ray, upV ) );
      col += sunCol * ( pow( s, 5. ) * .16 + pow( s, 40. ) * .32 ) * glowK * mix( smoothstep( fogNear * .5, fogFar, z ), band, sky );
      #ifdef USE_BLOOM
        col += texture2D( tBloom, min( vUv * sBloom, mBloom ) ).rgb * bloomK;
      #endif
      col = aces( col );
      #endif
      col = mix( 12.92 * col, 1.055 * pow( col, vec3( .41666 ) ) - .055, step( .0031308, col ) );
      #ifndef NYC_RAW
      float g = dot( col, vec3( .2126, .7152, .0722 ) );
      col = mix( vec3( g ), col, sat );
      col = ( col - .42 ) * con + .42;
      col = col * gain + lift * ( 1. - col );
      vec2 q = ( vUv - .5 ) * vec2( min( aspect, 1.6 ) / 1.6, .8 );
      col *= 1. - vig * smoothstep( .5, 1.2, length( q ) * 1.6 );
      #endif
      // A grain of noise below one 8-bit step keeps the sky gradient from banding.
      col += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) - .5 ) / 255.;
      gl_FragColor = vec4( col, 1. );
    }`, {
    tDepth: U(null), sDepth: U(v2()), mDepth: U(v2()), logFar: U(1), zLin: U(v2()), proj: U(new T.Vector4()),
    tColor: U(null), tAO: U(null), tBloom: U(null), tSSR: U(null), sAO: U(v2()), mAO: U(v2()), eAO: U(v2()), sBloom: U(v2()), mBloom: U(v2()),
    air: U(0), hazeCol: U(new T.Color(0)), aoTint: U(new T.Vector3(1, 1, 1)), exposure: U(1), bloomK: U(0), aoK: U(0), sat: U(1), con: U(1), vig: U(0), glowK: U(0), fogNear: U(1), fogFar: U(2), aspect: U(1),
    gain: U(new T.Vector3(1, 1, 1)), lift: U(new T.Vector3()), sunV: U(new T.Vector3(0, 1, 0)), sunCol: U(new T.Color(0)), upV: U(new T.Vector3(0, 1, 0)),
    tWarp: U(null), sWarp: U(v2()), mWarp: U(v2()), disc: U(new T.Vector4()), tFar: U(null), tFront: U(null),
  }, {});
  // Air that bends the picture behind it (the heat of core/molten.js). LOOK.warp(S, mesh) puts a mesh in a scene of its own,
  // drawn after the picture into a half-size target as offsets, in shares of the picture (red across, green up; they add
  // up); the last pass reads the colour through them. A material that has them is told where the picture's depth is:
  // tDepth, wPx (gl_FragCoord to its uv) and wZ (view distance = wZ.x / (wZ.y - depth)). Not drawn on phones.
  function warp(S, o) { (S._warp || (S._warp = new T.Scene())).add(o); S.own?.(o.material); S.own?.(o.geometry); return o; }
  const warps = S => !!(S && S._warp) && level < 2 && S._warp.children.some(o => o.visible);
  function drawWarp(rdr, S, cam, full, w, h) {
    const dst = used(R.warp || (R.warp = R.mk(1, T.HalfFloatType)), w, h, 1), t = dst.t;
    for (const o of S._warp.children) { const u = o.material.uniforms; if (u.tDepth) { u.tDepth.value = R.scene.depthTexture; u.wPx.value.set(full.w / full.t.width / dst.w, full.h / full.t.height / dst.h); u.wZ.value.copy(mOut.uniforms.zLin.value); } }
    t.viewport.set(0, 0, dst.w, dst.h); t.scissor.set(0, 0, dst.w, dst.h);
    rdr.setRenderTarget(t); rdr.clear(true, false, false); rdr.render(S._warp, cam);
    const u = mOut.uniforms; u.tWarp.value = t.texture; setSrc(u, dst, u.sWarp, u.mWarp);
  }

  // The lens of S.dof: a full-frame camera's (a sensor 24 mm high), with the f-number asked for, focused at what is looked at or at
  // S.dof.focus. It cannot focus nearer than twice its focal length, so a macro lens is a shorter one with the same f-number.
  const lensed = (S, screen) => !!(S && S.dof && S.dof.aperture > 0) && L.dof && level < 2 && !screen;
  function disc(out, S, cam, target, h) {
    const D = S.dof, dist = target ? cam.position.distanceTo(target) : 1; if (D.focus && !D.at) D.at = dist;
    const s = D.focus ? D.focus * dist / D.at : dist, f = Math.min(D.lens || .012 / Math.tan(cam.fov * Math.PI / 360), s * .5);
    return out.set(f * f / (D.aperture * (s - f)) / .024 * .25 * h, s, Math.min(.022 * h * .5, 30), D.deep || 0);   // half the disc's width, in pixels of half size
  }
  function drawLens(S, cam, target, full, w, h, useAO, useSSR, aoK) {
    if (!R.lens) { for (const k of ['lens', 'far', 'front']) R[k] = R.mk(1, T.HalfFloatType); R.tile = R.mk(5, T.HalfFloatType); R.tile2 = R.mk(5, T.HalfFloatType); for (const t of [R.tile, R.tile2]) t.texture.minFilter = t.texture.magFilter = T.NearestFilter; }
    const o = mOut.uniforms, half = used(R.lens, w, h, 1), t1 = used(R.tile, w, h, 5), t2 = used(R.tile2, w, h, 5), u = mLens.uniforms, ao = used(R.ao, w, h, 1);
    if ((mLens.defines.USE_AO != null) !== useAO || (mLens.defines.USE_SSR != null) !== useSSR) { mLens.defines = lensDefines(useAO, useSSR); mLens.needsUpdate = true; }
    disc(u.disc.value, S, cam, target, h); o.disc.value.copy(u.disc.value);
    u.tColor.value = R.scene.texture; u.tDepth.value = R.scene.depthTexture; setSrc(u, full, u.sDepth, u.mDepth); u.logFar.value = o.logFar.value; u.zLin.value.copy(o.zLin.value); u.proj.value.copy(o.proj.value); u.upV.value.copy(o.upV.value);
    u.tAO.value = R.ao.texture; u.tSSR.value = useSSR ? R.soft.texture : null; setSrc(u, ao, u.sAO, u.mAO, u.eAO); u.aoK.value = aoK; u.aoTint.value.copy(o.aoTint.value); u.cap.value = 14 / S.exposure;
    draw(mLens, half);
    const tile = mTile.uniforms, wide = mWide.uniforms, b = mBlur.uniforms;
    tile.tSrc.value = R.lens.texture; setSrc(tile, half, tile.scale, tile.uvMax, tile.texel); draw(mTile, t1);
    wide.tSrc.value = R.tile.texture; setSrc(wide, t1, wide.scale, wide.uvMax, wide.texel); draw(mWide, t2);
    b.tSrc.value = R.lens.texture; setSrc(b, half, b.scale, b.uvMax, b.texel); b.tNear.value = R.tile2.texture; setSrc(b, t2, b.sNear, b.mNear);
    draw(mBlur, used(R.far, w, h, 1)); draw(mClose, used(R.front, w, h, 1));
    o.tFar.value = R.far.texture; o.tFront.value = R.front.texture;
  }
  const lensDefines = (useAO, useSSR) => { const d = {}; if (useAO) d.USE_AO = 1; if (useSSR) d.USE_SSR = 1; return d; };

  // Render targets cover the whole canvas; each view uses the corner it needs.
  const LEVELS = 5, R = { w: 0, h: 0 };
  const samplesFor = (W, H) => q.get('msaa') != null ? +q.get('msaa') : Math.min(L.maxSamples || 0, W * H > 2.8e6 ? 2 : 4);
  const sceneTarget = (W, H, samples) => {
    const depth = new T.DepthTexture(W, H, T.UnsignedIntType); depth.minFilter = depth.magFilter = T.NearestFilter;
    return new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples, depthTexture: depth, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
  };
  // A small target of the very kind scenes are drawn into, for drawing them out of sight first (engine.js aside()):
  // the GPU prepares a program anew for each kind of target. The same one until the kind changes.
  let small = null;
  function proxy() {
    const b = renderer.getDrawingBufferSize(v2()), n = samplesFor(Math.max(R.w, b.x), Math.max(R.h, b.y));
    if (small && small.samples !== n) { small.depthTexture.dispose(); small.dispose(); small = null; }
    return small || (small = sceneTarget(16, 16, n));
  }
  function targets(w, h) {
    const buf = renderer.getDrawingBufferSize(v2());
    const W = Math.max(w, buf.x), H = Math.max(h, buf.y);
    if (R.scene && R.w === W && R.h === H) return;
    dispose();
    R.w = W; R.h = H;
    R.scene = sceneTarget(W, H, samplesFor(W, H));
    R.scene.scissorTest = true;
    const mk = (i, type) => { const t = new T.WebGLRenderTarget(Math.ceil(W / (1 << i)), Math.ceil(H / (1 << i)), { type, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); t.scissorTest = true; return t; };
    R.ao = mk(1, T.UnsignedByteType); R.ssr = R.soft = null; R.mk = mk;   // R.ssr: made for the first scene that has something to reflect in
    R.down = []; R.up = [];
    for (let i = 1; i <= LEVELS; i++) { R.down.push(mk(i, T.HalfFloatType)); if (i < LEVELS) R.up.push(mk(i, T.HalfFloatType)); }
  }
  function dispose() {
    if (!R.scene) return;
    R.scene.depthTexture.dispose(); [R.scene, R.ao, ...(R.ssr ? [R.ssr, R.soft] : []), ...R.down, ...R.up].forEach(t => t.dispose()); R.warp?.dispose(); for (const k of ['lens', 'far', 'front', 'tile', 'tile2']) { R[k]?.dispose(); R[k] = null; }
    R.scene = R.warp = null;
  }
  // The used corner of a target at level i (0 = full size) for a view w x h.
  const used = (t, w, h, i) => ({ w: Math.max(1, Math.ceil(w / (1 << i))), h: Math.max(1, Math.ceil(h / (1 << i))), t });
  const setSrc = (u, s, sc, mx, tx) => {
    sc.value.set(s.w / s.t.width, s.h / s.t.height);
    mx.value.set((s.w - .5) / s.t.width, (s.h - .5) / s.t.height);
    if (tx) tx.value.set(1 / s.t.width, 1 / s.t.height);
  };
  function draw(mat, dst) {
    quad.material = mat;
    if (dst) { dst.t.viewport.set(0, 0, dst.w, dst.h); dst.t.scissor.set(0, 0, dst.w, dst.h); }
    renderer.setRenderTarget(dst ? dst.t : null);
    renderer.render(pScene, pCam);
  }

  // The fog and the horizon band are authored as the colour they should have on screen. The scene target is
  // linear light before tone mapping, so work out which linear value lands on that colour.
  const inverse = new Map();
  function sceneLinear(hex, exposure) {
    const key = hex + '|' + exposure; let v = inverse.get(key);
    if (v) return v;
    const c = new T.Color('#' + hex), legacy = T.ColorManagement && T.ColorManagement.legacyMode;
    // With colour management on, three has already taken the hex to linear.
    const lin = [c.r, c.g, c.b].map(x => Math.min(.985, !legacy ? x : x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)));
    const Oi = new T.Matrix3().set(1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602).invert();
    const Ii = new T.Matrix3().set(.59719, .35458, .04823, .07600, .90834, .01566, .02840, .13383, .83777).invert();
    const t = new T.Vector3(...lin).applyMatrix3(Oi);
    const un = y => { y = Math.min(Math.max(y, 0), .99); const a = 1 - .983729 * y, b = .0245786 - .432951 * y, cc = -(.000090537 + .238081 * y); return (-b + Math.sqrt(Math.max(0, b * b - 4 * a * cc))) / (2 * a); };
    t.set(un(t.x), un(t.y), un(t.z)).applyMatrix3(Ii).multiplyScalar(.6 / exposure);
    v = new T.Color(Math.max(0, t.x), Math.max(0, t.y), Math.max(0, t.z));
    inverse.set(key, v); return v;
  }

  const keepFog = new T.Color(), keepMist = new T.Color(), m3 = new T.Matrix3(), v3 = new T.Vector3();
  let level = 0, ema = 16, slow = 0, lastT = 0;
  // Hold the frame rate: if a machine cannot keep up, drop the occlusion pass, then the screen passes.
  function govern() {
    const now = performance.now(), dt = now - lastT; lastT = now;
    if (dt < 4 || dt > 250 || document.hidden) return;
    ema += (dt - ema) * .05; L.stats.ms = ema; L.stats.fps = 1000 / ema;
    if (pinned || q.get('bench') || level > 3 || L.tier !== 'full') return;
    slow = ema > 27 ? slow + 1 : Math.max(0, slow - 2);
    // 1: no occlusion pass. 2: no bloom. 3, 4: fewer pixels (engine.js reads state.scale).
    if (slow > 150) { level++; slow = 0; L.stats.level = level; if (level > 2) L.scale = level > 3 ? .6 : .8; }
  }

  // The screen passes' programs, started ahead (engine.js passes()): stand-ins with the same source and defines, kept,
  // so the real passes find their programs built. Without a scene: the passes nearly every scene uses.
  // compile(scene, cam, toCanvas) starts what is in the scene.
  const warmed = new Set();
  function warm(compile, S) {
    if (L.tier !== 'full') return;
    const look = S && (S._look || lookOf(S)), screen = !!(S && (look.screen || S.lookScreen));
    const useAO = L.ao && level < 1 && !screen && (!look || look.ao > 0), useBloom = L.bloom && level < 2 && (!look || look.bloom[0] > 0);
    const useSSR = L.ssr && level < 1 && !screen && !!(S && S._mirror);
    const list = [[mOut, outDefines(useAO, useBloom, screen, useSSR, warps(S), lensed(S, screen)), true]];
    if (lensed(S, screen)) list.push([mLens, lensDefines(useAO, useSSR)], [mTile, {}], [mWide, {}], [mBlur, mBlur.defines], [mClose, mClose.defines]);
    if (useSSR) list.push([mSSR, mSSR.defines], [mSoft, mSoft.defines]);
    if (useAO) list.push([mAO, mAO.defines]);
    if (useBloom) list.push([mBright, screen ? { NYC_SCREEN: 1 } : {}], [mDown, mDown.defines], [mUp, mUp.defines]);
    for (const [m, defines, canvas] of list) {
      const key = m.uuid + JSON.stringify(defines); if (warmed.has(key)) continue; warmed.add(key);
      const twin = new T.ShaderMaterial({ vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: m.uniforms, defines: { ...defines }, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
      const mesh = new T.Mesh(tri, twin), sc = new T.Scene(); mesh.frustumCulled = false; sc.add(mesh);
      compile(sc, pCam, !!canvas);
    }
  }
  function outDefines(useAO, useBloom, screen, useSSR, bent, lens) {
    const d = q.get('raw') ? { NYC_RAW: 1 } : {}; if (useAO) d.USE_AO = 1; if (useSSR) d.USE_SSR = 1; if (useBloom) d.USE_BLOOM = 1; if (screen) d.NYC_SCREEN = 1; if (bent) d.USE_WARP = 1; if (lens) d.USE_DOF = 1; return d;
  }

  function render(rdr, S, cam, target, rect) {
    if (S._w && S._w.anim) stepWorld(S);
    const look = S._look || lookOf(S);
    if (!S._lookDone) finish(S);
    if (S.onEye) S.onEye(S, cam, target);   // (core/scale.js: what is only there for an eye that comes close)
    fitShadow(S, cam, target);
    if (L.tier !== 'full') { rdr.render(S.scene, cam); return; }
    const dpr = rdr.getPixelRatio(), w = Math.max(1, Math.floor(rect.width * dpr)), h = Math.max(1, Math.floor(rect.height * dpr));
    targets(w, h);
    const full = used(R.scene, w, h, 0), fog = S.scene.fog, sky = S.skyMesh && S.skyMesh.material.uniforms;
    // Scene, in linear light.
    // A scene whose own shaders finish their colour for the screen is drawn exactly as it would be to the canvas.
    const screen = !!(look.screen || S.lookScreen);
    R.scene.isXRRenderTarget = true;   // lets three honour the encoding below; it has no other effect on this target
    R.scene.texture.encoding = screen ? T.sRGBEncoding : T.LinearEncoding;
    if (screen) rdr.toneMapping = T.ACESFilmicToneMapping;
    else {
      if (fog) { keepFog.copy(fog.color); fog.color.copy(sceneLinear(keepFog.getHexString(), S.exposure)); }
      if (sky && sky.mist) { keepMist.copy(sky.mist.value); sky.mist.value.copy(sceneLinear(keepMist.getHexString(), S.exposure)); }
    }
    const useBloom = L.bloom && level < 2 && look.bloom[0] > 0;
    // Halo sprites a scene drew to stand in for bloom give way to the real thing.
    if (S._fake) for (const o of S._fake) o.visible = !useBloom;
    R.scene.viewport.set(0, 0, w, h); R.scene.scissor.set(0, 0, w, h);
    rdr.setRenderTarget(R.scene);
    rdr.render(S.scene, cam);
    if (screen) rdr.toneMapping = T.NoToneMapping;
    else { if (fog) fog.color.copy(keepFog); if (sky && sky.mist) sky.mist.value.copy(keepMist); }
    const auto = rdr.autoClear; rdr.autoClear = false;
    const pe = cam.projectionMatrix.elements, proj = mOut.uniforms.proj.value.set(1 / pe[0], 1 / pe[5], pe[8], pe[9]);
    const logFar = rdr.capabilities.logarithmicDepthBuffer ? Math.log2(cam.far + 1) : 0, zn = cam.near, zf = cam.far;
    const useAO = L.ao && level < 1 && look.ao > 0 && !screen;
    if (useAO) {
      const dst = used(R.ao, w, h, 1), u = mAO.uniforms;
      u.tDepth.value = R.scene.depthTexture; setSrc(u, full, u.sDepth, u.mDepth);
      u.logFar.value = logFar; u.zLin.value.set(zn * zf / (zf - zn), zf / (zf - zn)); u.proj.value.copy(proj); u.res.value.set(dst.w, dst.h); u.pxScale.value = dst.h * .5 * pe[5]; u.reach.value = 2.4 * (S.unit || 1);
      draw(mAO, dst);
    }
    m3.setFromMatrix4(cam.matrixWorldInverse);
    const upV = mOut.uniforms.upV.value.set(0, 1, 0).applyMatrix3(m3).normalize();
    const useSSR = L.ssr && level < 1 && !screen && !!S._mirror;
    if (useSSR) {
      if (!R.ssr) { R.ssr = R.mk(1, T.HalfFloatType); R.soft = R.mk(1, T.HalfFloatType); }
      const u = mSSR.uniforms, raw = used(R.ssr, w, h, 1), b = mSoft.uniforms;
      u.tColor.value = R.scene.texture; u.tDepth.value = R.scene.depthTexture; setSrc(u, full, u.sDepth, u.mDepth);
      u.logFar.value = logFar; u.zLin.value.set(zn * zf / (zf - zn), zf / (zf - zn)); u.proj.value.copy(proj); u.upV.value.copy(upV); u.zNear.value = zn; u.cap.value = 6 / S.exposure; u.unit.value = S.unit || 1;
      draw(mSSR, raw);
      b.tSrc.value = R.ssr.texture; setSrc(b, raw, b.scale, b.uvMax, b.texel); draw(mSoft, used(R.soft, w, h, 1));
    }
    if (useBloom) {
      let src = full, u = mBright.uniforms;
      u.tSrc.value = R.scene.texture; setSrc(u, src, u.scale, u.uvMax, u.texel); u.th.value = screen ? look.bloom[1] : look.bloom[1] / S.exposure;
      if ((mBright.defines.NYC_SCREEN != null) !== screen) { if (screen) mBright.defines.NYC_SCREEN = 1; else delete mBright.defines.NYC_SCREEN; mBright.needsUpdate = true; }
      const down = R.down.map((t, i) => used(t, w, h, i + 1)), up = R.up.map((t, i) => used(t, w, h, i + 1));
      draw(mBright, down[0]);
      u = mDown.uniforms;
      for (let i = 1; i < LEVELS; i++) { u.tSrc.value = down[i - 1].t.texture; setSrc(u, down[i - 1], u.scale, u.uvMax, u.texel); draw(mDown, down[i]); }
      u = mUp.uniforms; src = down[LEVELS - 1];
      for (let i = LEVELS - 2; i >= 0; i--) {
        u.tSrc.value = src.t.texture; setSrc(u, src, u.scale, u.uvMax, u.texel);
        u.tAdd.value = down[i].t.texture; setSrc(u, down[i], u.scaleAdd, u.maxAdd);
        draw(mUp, up[i]); src = up[i];
      }
    }
    // To the canvas: the engine has already set this view's viewport and scissor.
    const u = mOut.uniforms, bent = warps(S), lens = lensed(S, screen);
    if ((mOut.defines.USE_DOF != null) !== lens || (mOut.defines.USE_WARP != null) !== bent || (mOut.defines.USE_AO != null) !== useAO || (mOut.defines.USE_BLOOM != null) !== useBloom || (mOut.defines.NYC_SCREEN != null) !== screen || (mOut.defines.USE_SSR != null) !== useSSR || !mOut.userData.set) {
      mOut.userData.set = true;
      mOut.defines = outDefines(useAO, useBloom, screen, useSSR, bent, lens); mOut.needsUpdate = true;
    }
    u.tColor.value = R.scene.texture; u.tDepth.value = R.scene.depthTexture; setSrc(u, full, u.sDepth, u.mDepth);
    u.logFar.value = logFar; u.zLin.value.set(zn * zf / (zf - zn), zf / (zf - zn));
    const ao = used(R.ao, w, h, 1), bl = used(R.up[0], w, h, 1);
    u.tAO.value = R.ao.texture; setSrc(u, ao, u.sAO, u.mAO, u.eAO);
    u.tSSR.value = useSSR ? R.soft.texture : null;
    u.tBloom.value = R.up[0].texture; setSrc(u, bl, u.sBloom, u.mBloom);
    u.exposure.value = S.exposure; u.bloomK.value = look.bloom[0] / LEVELS; u.aoK.value = look.ao; if (NIGHT[look.name]) u.aoTint.value.set(1, .97, .9); else u.aoTint.value.set(.88, .95, 1);
    const g = look.grade; u.sat.value = g.sat; u.con.value = g.con; u.gain.value.fromArray(g.gain); u.lift.value.fromArray(g.lift);
    u.vig.value = look.vig; u.aspect.value = w / h;
    u.air.value = fog && L.cine ? look.air : 0; if (fog) u.hazeCol.value.copy(sceneLinear(fog.color.getHexString(), S.exposure));
    u.fogNear.value = fog ? fog.near : 1e6; u.fogFar.value = fog ? fog.far : 2e6;
    if (sky && sky.sd && look.glow) { u.sunV.value.copy(sky.sd.value).applyMatrix3(m3).normalize(); u.sunCol.value.copy(sky.sc.value); u.glowK.value = look.glow; }
    else u.glowK.value = 0;
    if (bent) drawWarp(rdr, S, cam, full, w, h);
    if (lens) drawLens(S, cam, target, full, w, h, useAO, useSSR, look.ao);
    draw(mOut, null);
    rdr.autoClear = auto;
  }

  // Milliseconds for one full frame of a view with the GPU drained, for the performance report.
  function bench(S, cam, target, rect, n = 40) {
    const gl = renderer.getContext(), px = new Uint8Array(4);
    render(renderer, S, cam, target, rect); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t0 = performance.now();
    for (let i = 0; i < n; i++) { if (S.cull) S.cull(cam); render(renderer, S, cam, target, rect); }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return (performance.now() - t0) / n;
  }

  // Once more for parts added to a scene after its first frame (core/scale.js detail).
  const late = S => { if (S._lookDone) materials(S, S._look); };

  return { P, SCENES, WHEN, PLACES, WEATHER, start, lookOf, nameAt, init, finish, late, render, warm, warp, proxy, govern, wet, worn, GLASS, bench, state: L, get level() { return level; },
    // world(hour, weather, scene key): the sky over a scene (the map's, if none is named); skyOf(key, hour): where its sun and moon stand
    world: (t, weather, key) => world(t, weather, null, whenOf(key || 'today')), skyOf, setTime, get now() { return LOOK_world; },
    // engine.js, when it lets a scene go: the clock no longer holds it (it held every scene ever shown).
    forget: S => { rigged.delete(S); } };
})();
