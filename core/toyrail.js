// 616 | A toy railway for the floor: track that joins piece to piece, buildings beside it, a small train that runs on it, comes off it, tips
// and slides, and what flies when it hits something. True size, metres: the track is 44 mm wide, the engine 57 mm tall. Needs core/nearkit.js.
//
// The design is this site's own: beech strips with peg joints, sleepers and grey rails on them, and a plain tank engine in mustard and plum.
// It is no maker's toy and wears no name, number or face. core/railway.js is a mountain railway for full-size trains (1 m gauge, ballast,
// snow); its line is a spline through points, while a toy line is made of set pieces, so the line here is its own.
//
//   const lay = TOYRAIL.layout([['straight', .2], ['curve', .3, 90, 'L'], ['bridge', .2], ...], { x, y, z, yaw })
//       straight len | curve radius degrees side | up len rise | down len rise | bridge len | tunnel len | station len side | road len | switch len side
//     lay.length, lay.closed, lay.gap (metres between its end and its start), lay.pieces, lay.at(s) -> { p, yaw, pitch }
//   TOYRAIL.build(parent, lay, { floor, into })              the track and what belongs to its pieces; into: a NEAR.parts() to be drawn with
//   const train = TOYRAIL.train(parent, lay, { cars: ['engine', 'open', 'van', 'flat'], at, speed, engine: () => Object3D })
//     engine: any other model in the engine's place. It faces +z, stands with its wheels on y = 0, about .092 long and .036 wide
//     train.at(s)            the front of the engine at s metres along the line; the wheels turn with it. train.s reads it
//                            Every axle jumps half a millimetre at each joint of the track: nothing to a person, a jolt at 15 mm
//     train.speed            metres a second (.25: a toy going fast); train.step(dt) moves it on
//     train.derail(k, o)     any moment of a derailing from where the train stands, k 0 to 1 (0: on the rails). o: { side: 1 | -1, speed, floor, seed }
//     train.tip(k, o)        falling over sideways where it stands, k 0 to 1. o: { side, floor, only: how many vehicles }
//     train.fallSecs         how long a derailing takes on a real clock: k = seconds / fallSecs
//   const k = TOYRAIL.knock(objects, { from: [x, y, z], speed, floor })      loose things sent flying; k.at(seconds), k.reset(), k.secs
//   const p = TOYRAIL.splinters(parent, { at, count, speed, floor })         chips of wood and dust; the same
//
// Falls run with real gravity at true size, which is why they are over in a moment: to somebody 15 mm tall that is a long time, to
// a person it is a tick. A scene that wants to see it slowly runs k or at() on a slower clock.
window.TOYRAIL = (() => {
  'use strict';
  const T = THREE, H = Math.PI / 2, { PI, sin, cos, min, max, abs, atan2, hypot, floor, round } = Math, G = 9.81;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => max(a, min(b, v)), ease = k => k * k * (3 - 2 * k);
  const { box, turned, rod, parts } = NEAR;
  const BED = { w: .044, h: .006 }, SLEEPER = { w: .037, h: .0022, l: .0052, every: .0135 }, RAIL = { gauge: .022, w: .0022, h: .0034 };
  const TOP = BED.h + SLEEPER.h + RAIL.h;
  const BEECH = '#d9b27c', RAILS = '#767b80', PLUM = '#5d2435', MUSTARD = '#cf9526', COAL = '#26272b', CREAM = '#e6d9bd', TEAL = '#2b6a68', BRICK = '#a4492f', GILT = '#ded0a8';
  const two = { side: 2 }, shape = pts => new T.Shape(pts.map(q => new T.Vector2(...q)));

  // ---------- the line. yaw 0 looks along +z and a bend to the left turns towards +x
  function layout(list, o = {}) {
    let x = o.x || 0, y = o.y || 0, z = o.z || 0, yaw = o.yaw || 0, s = 0; const pieces = [], x0 = x, y0 = y, z0 = z, yaw0 = yaw;
    for (const [kind, a, c, side] of list) {
      const p = { kind, s0: s, x, y, z, yaw, len: a, rise: 0, bend: 0, side: 1 };
      if (kind === 'curve') { p.r = a; p.bend = (side === 'R' ? -1 : 1) * c * PI / 180; p.len = a * abs(p.bend); }
      else if (kind === 'up' || kind === 'down') p.rise = kind === 'up' ? c : -c;
      else if (c === 'R' || c === 'L') p.side = c === 'R' ? -1 : 1;
      p.at = u => {
        const k = clamp(u / p.len, 0, 1); let px, pz, w = p.yaw;
        if (p.bend) { const sg = Math.sign(p.bend), cx = p.x + sg * p.r * cos(p.yaw), cz = p.z - sg * p.r * sin(p.yaw); w = p.yaw + p.bend * k; px = cx - sg * p.r * cos(w); pz = cz + sg * p.r * sin(w); }
        else { px = p.x + sin(w) * u; pz = p.z + cos(w) * u; }
        return { p: V(px, p.y + p.rise * ease(k), pz), yaw: w, pitch: p.rise ? atan2(p.rise * 6 * k * (1 - k), p.len) : 0 };
      };
      const e = p.at(p.len); x = e.p.x; y = e.p.y; z = e.p.z; yaw = e.yaw; s += p.len; pieces.push(p);
    }
    const gap = hypot(x - x0, y - y0, z - z0), closed = gap < .004 && abs(sin((yaw - yaw0) / 2)) < .02;
    return { pieces, length: s, closed, gap, at(u) { u = closed ? ((u % s) + s) % s : clamp(u, 0, s); const p = pieces.find(q => u < q.s0 + q.len) || pieces[pieces.length - 1]; return p.at(u - p.s0); } };
  }
  // a section drawn along the line. ring: [across, up] points, counter-clockwise as seen by somebody the train is coming at
  function sweep(at, s0, s1, ring, step = .006) {
    const n = max(1, Math.ceil((s1 - s0) / step)), p = [], nn = [], ix = [], m = ring.length;
    const fr = []; for (let i = 0; i <= n; i++) { const f = at(s0 + (s1 - s0) * i / n), l = V(cos(f.yaw), 0, -sin(f.yaw)), t = V(sin(f.yaw) * cos(f.pitch), sin(f.pitch), cos(f.yaw) * cos(f.pitch)); fr.push({ o: f.p, l, u: t.clone().cross(l), t }); }
    const put = (f, q, a, b) => { p.push(f.o.x + f.l.x * q[0] + f.u.x * q[1], f.o.y + f.l.y * q[0] + f.u.y * q[1], f.o.z + f.l.z * q[0] + f.u.z * q[1]); nn.push(f.l.x * a + f.u.x * b, f.l.y * a + f.u.y * b, f.l.z * a + f.u.z * b); };
    for (const f of fr) for (let j = 0; j < m; j++) { const a = ring[j], b = ring[(j + 1) % m], nx = b[1] - a[1], ny = a[0] - b[0], d = hypot(nx, ny) || 1; put(f, a, nx / d, ny / d); put(f, b, nx / d, ny / d); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = (i * m + j) * 2, c = a + 2 * m; ix.push(a, a + 1, c, a + 1, c + 1, c); }
    for (const [f, sg] of [[fr[0], -1], [fr[n], 1]]) { const b = p.length / 3; for (const q of ring) { put(f, q, 0, 0); nn.splice(-3, 3, f.t.x * sg, f.t.y * sg, f.t.z * sg); } for (let j = 1; j < m - 1; j++) sg < 0 ? ix.push(b, b + j + 1, b + j) : ix.push(b, b + j, b + j + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setIndex(ix); return g;
  }
  const ring = (w, y0, y1, c, x = 0) => [[x + w / 2 - c, y0], [x + w / 2, y0 + c], [x + w / 2, y1 - c], [x + w / 2 - c, y1], [x - w / 2 + c, y1], [x - w / 2, y1 - c], [x - w / 2, y0 + c], [x - w / 2 + c, y0]];

  // ---------- the pieces
  function strip(b, at, s0, s1, R) {
    const e = .0004;
    b.add('wood', sweep(at, s0 + e, s1 - e, ring(BED.w, 0, BED.h, .0009)), { color: BEECH, grain: 'z' });
    for (const x of [-1, 1]) b.add('metal', sweep(at, s0 + e, s1 - e, ring(RAIL.w, BED.h + SLEEPER.h - .0004, TOP, .0004, x * RAIL.gauge / 2)), { color: RAILS, grain: 'z' });
    const n = round((s1 - s0) / SLEEPER.every);
    for (let i = 0; i < n; i++) { const f = at(s0 + (i + .5) * (s1 - s0) / n); b.in(f.p.x, f.p.y, f.p.z, f.yaw, () => b.add('wood', box(SLEEPER.w, SLEEPER.h + .0004, SLEEPER.l, .0005, 1), { at: [(R() - .5) * .0006, BED.h + SLEEPER.h / 2, (R() - .5) * .0005], turn: [0, (R() - .5) * .03, 0], color: ['#8a6039', '#7c5532', '#946a42'][R() * 3 | 0] }), -f.pitch); }
  }
  function build(parent, lay, o = {}) {
    const g = new T.Group(), b = o.into || parts(), R = K.rng(o.seed || 9), base = o.floor ?? min(...lay.pieces.map(p => p.y)); parent.add(g); lay.group = g;
    const paint = (geo, color, at, more) => b.add('painted', geo, { at, color, ...more });
    for (const p of lay.pieces) {
      strip(b, p.at, 0, p.len, R);
      const f0 = p.at(0); b.in(f0.p.x, f0.p.y, f0.p.z, f0.yaw, () => b.add('wood', turned([[0, 0], [.0052, 0], [.0055, .0004], [.0055, BED.h - .0002], [.005, BED.h + .0003], [0, BED.h + .0003]], 20), { at: [0, 0, .0075], color: '#c79a62' }));   // the peg of the joint
      const mid = (u, x, y, fn) => { const q = p.at(u); b.in(q.p.x, 0, q.p.z, q.yaw, () => b.in(x, y, 0, 0, fn)); };
      if (p.rise) for (let i = 1; i <= 2; i++) { const k = p.rise > 0 ? .28 + i * .3 : 1 - (.28 + i * .3), h = p.at(p.len * k).p.y - base; if (h > .006) mid(p.len * k, 0, base + h / 2 - .0004, () => paint(box(.034, h, .016, .0012), BRICK, [0, 0, 0], { grain: 'y' })); }
      if (p.kind === 'bridge') {
        const h = p.y - base; if (h > .006) for (const u of [.012, p.len - .012]) mid(u, 0, base + h / 2 - .0004, () => paint(box(.046, h, .020, .0014), BRICK, [0, 0, 0], { grain: 'y' }));
        mid(p.len / 2, 0, p.y, () => { for (const x of [-1, 1]) {      // a low arch of bent wood on each side
          const L = p.len; paint(rod([[x * .0255, .004, -L / 2 + .006], [x * .0255, .030, -L * .27], [x * .0255, .040, 0], [x * .0255, .030, L * .27], [x * .0255, .004, L / 2 - .006]], .0026, 40, 10), TEAL); paint(box(.0036, .0050, L - .008, .0010), TEAL, [x * .0255, .003, 0], { grain: 'z' });
          for (let i = -3; i <= 3; i++) { const hh = .040 * (1 - (abs(i) / 4.2) ** 2); paint(turned([[0, 0], [.0014, 0], [.0014, hh], [0, hh]], 10), CREAM, [x * .0255, .002, i * L / 8.4], { grain: 'y' }); } } });
      }
      if (p.kind === 'tunnel') {      // a hill of felt over an arch of card, open at both ends
        const L = p.len, w = .092, hill = (u, v) => { const a = v * PI, k = (.88 + .12 * sin(u * PI)) * (1 + .05 * sin(u * 9 + a * 2) + .03 * sin(u * 17 - a * 3)); return [cos(a) * w * k, max(0, sin(a)) ** .8 * w * k, (u - .5) * L]; }, inner = (u, v) => [cos(v * PI) * .031, max(0, sin(v * PI)) ** .7 * .076, (u - .5) * L];
        mid(L / 2, 0, p.y, () => { b.add('wool', NEAR.sheet(26, 34, hill), { color: '#5f7d45', settings: { pile: 1, ...two } }); paint(NEAR.sheet(4, 24, inner), '#4a4038', [0, 0, 0], { settings: two });
          for (const u of [0, 1]) paint(NEAR.sheet(1, 40, (q, v) => q ? hill(u, v) : inner(u, v)), '#8a7f72', [0, 0, 0], { settings: two }); });
      }
      if (p.kind === 'station') mid(p.len / 2, p.side * .052, p.y, () => {
        const L = p.len * .94, sd = p.side; paint(box(.050, .013, L, .0016), '#b9ab93', [0, .0065, 0], { grain: 'z' }); paint(box(.004, .0008, L * .98, .0003, 1), '#efe6cf', [-sd * .021, .0133, 0], { grain: 'z' });
        for (const z of [-1, 1]) paint(turned([[0, 0], [.0034, 0], [.0034, .002], [.0022, .003], [.0022, .040], [.0032, .042], [.0032, .044], [0, .044]], 16), PLUM, [0, .013, z * L * .30], { grain: 'y' });
        paint(new T.ExtrudeGeometry(shape([[-.029, 0], [.029, 0], [0, .016]]), { depth: L * .8, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 2 }), TEAL, [0, .057, -L * .4], { grain: 'z' });
        b.add('wood', box(.010, .0016, .040, .0005, 1), { at: [sd * .008, .0215, 0], color: BEECH, grain: 'z' }); for (const z of [-1, 1]) b.add('wood', box(.008, .008, .0022, .0005, 1), { at: [sd * .008, .0170, z * .014], color: BEECH, grain: 'y' });
      });
      if (p.kind === 'road') mid(p.len / 2, 0, p.y, () => {      // a level crossing: boards between the rails, a ramp on each side, two gates
        const y = TOP - .0006, d = p.len * .7, tar = '#4a4a4b'; paint(box(.0172, .0026, d, .0005, 1), tar, [0, y - .0013, 0], { grain: 'z' });
        for (const x of [-1, 1]) { paint(new T.ExtrudeGeometry(shape([[.0135, 0], [.060, 0], [.060, .0008], [.0230, y], [.0135, y]]), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), tar, [0, 0, 0], { turn: [0, x < 0 ? PI : 0, 0], grain: 'z' });
          b.in(x * .034, 0, x * (d / 2 + .006), x < 0 ? PI : 0, () => { paint(turned([[0, 0], [.004, 0], [.004, .003], [.0021, .004], [.0021, .030], [.0032, .032], [0, .0345]], 16), CREAM, [0, 0, 0], { grain: 'y' }); for (const h of [.014, .024]) paint(box(.040, .0028, .0024, .0006, 1), BRICK, [.021, h, 0]); paint(box(.0028, .015, .0024, .0006, 1), CREAM, [.040, .019, 0], { grain: 'y' }); }); }
      });
      if (p.kind === 'switch') {      // a second line leaves to one side and ends at a buffer
        const r = .20, a = .62, sg = p.side, br = u => { const arc = min(u, r * a), w = p.yaw + sg * arc / r, cx = p.x + sg * r * cos(p.yaw), cz = p.z - sg * r * sin(p.yaw), more = u - arc; return { p: V(cx - sg * r * cos(w) + sin(w) * more, p.y + .00012, cz + sg * r * sin(w) + cos(w) * more), yaw: w, pitch: 0 }; }, L = r * a + (o.siding ?? .16);
        strip(b, br, .066, L, R); for (const x of [-1, 1]) b.add('metal', sweep(br, .006, .066, ring(RAIL.w * .9, BED.h + SLEEPER.h - .0004, TOP - .0001, .0004, x * RAIL.gauge / 2)), { color: RAILS, grain: 'z' });
        const q = br(.018); b.in(q.p.x, q.p.y, q.p.z, q.yaw, () => b.add('plastic', turned([[0, 0], [.004, 0], [.004, .004], [.0015, .0055], [.0012, .016], [.0028, .0175], [.0028, .0205], [0, .022]], 18), { at: [-sg * .028, 0, 0], color: BRICK }));
        const f = br(L - .008); lay.siding = { at: br, length: L }; b.in(f.p.x, f.p.y, f.p.z, f.yaw, () => { for (const x of [-1, 1]) paint(box(.006, .026, .008, .001), PLUM, [x * RAIL.gauge / 2, .017, 0], { grain: 'y' }); paint(box(.036, .008, .006, .001), BRICK, [0, .026, -.005]); });
      }
    }
    if (!o.into) b.mesh(g); return g;
  }

  // ---------- the vehicles: each a group on the rail tops, facing +z; its wheels turn
  function wheels(car, zs, r, color, store) {
    car.userData.wheels = zs.map(z => { const w = new T.Group(), b = parts(store); w.position.set(0, r, z); car.add(w);
      b.add('plastic', turned([[0, -.0165], [.0011, -.0165], [.0011, .0165], [0, .0165]], 10), { turn: [0, 0, PI / 2], color: '#8d9094', grain: 'y' });
      for (const x of [-1, 1]) b.in(x * RAIL.gauge / 2, 0, 0, 0, () => {
        b.add('plastic', turned([[0, -.0016], [.0030, -.0016], [.0034, -.0008], [r * .70, -.0004], [r * .74, -.0018], [r * .95, -.0020], [r, -.0014], [r, .0012], [r * 1.10, .0016], [r * 1.10, .0024], [0, .0024]], 32), { turn: [0, 0, x * PI / 2], color });
        for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; b.add('plastic', box(.0021, r * .52, .0012, .0004, 1), { at: [x * .0008, cos(a) * r * .46, sin(a) * r * .46], turn: [a, 0, 0], color }); }
        b.add('plastic', turned([[0, 0], [.0016, 0], [.0014, .0008], [0, .0011]], 14), { at: [x * .0016, 0, 0], turn: [0, 0, -x * PI / 2], color: '#b9bcc0' }); });
      b.mesh(w); return w; });
  }
  const screw = (b, at, turn) => b.add('metal', turned([[0, 0], [.0016, 0], [.0014, .0005], [0, .0007]], 14), { at, turn, color: '#8a8d92' });
  function ends(b, len, y = .0125) {      // buffers, a hook in front and a ring behind
    for (const e of [-1, 1]) for (const x of [-1, 1]) b.add('plastic', turned([[0, 0], [.0017, 0], [.0017, .0036], [.0036, .0040], [.0036, .0050], [0, .0056]], 16), { at: [x * .0115, y, e * (len / 2 - .0004)], turn: [e * PI / 2, 0, 0], color: COAL });
    b.add('metal', rod([[0, y - .001, len / 2 - .001], [0, y - .001, len / 2 + .006], [0, y + .002, len / 2 + .0085], [0, y + .0035, len / 2 + .006]], .0009, 14, 8), { color: '#a9acb0' });
    b.add('metal', new T.TorusGeometry(.0026, .0008, 8, 20), { at: [0, y - .001, -len / 2 - .0030], turn: [PI / 2, 0, 0], color: '#a9acb0' });
  }
  const bowed = (r, y, k, L, z = 0) => (u, v) => { const a = (u - .5) * k; return [sin(a) * r, y + (cos(a) - cos(k / 2)) * r, z + (v - .5) * L]; };
  const CARS = {
    engine: { len: .092, tall: .057, make(car, st) {
      const b = parts(st), L = .092, P = (g, color, at, turn, more) => b.add('plastic', g, { at, turn, color, ...more }), fwd = [PI / 2, 0, 0];
      P(box(.034, .0046, L, .0011), COAL, [0, .0143, 0]); for (const e of [-1, 1]) P(box(.036, .0085, .0032, .0008), BRICK, [0, .0125, e * (L / 2 - .0014)]);
      // boiler, smokebox, its door, and the seam where the two halves of the moulding meet
      P(turned([[0, -.032], [.0125, -.032], [.0125, .013], [.0133, .0136], [.0133, .0150], [.0125, .0156], [.0125, .0162], [0, .0162]], 44), MUSTARD, [0, .0298, .0145], fwd);
      P(turned([[0, 0], [.0136, 0], [.0136, .0118], [.0129, .0126], [0, .0126]], 44), COAL, [0, .0298, .0300], fwd);
      P(turned([[.0104, 0], [.0104, .0005], [.0082, .0019], [.004, .0033], [0, .0035]], 40), COAL, [0, .0298, .0424], fwd);
      P(box(.0017, .0110, .0022, .0005, 1), COAL, [-.0106, .0298, .0436]); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + .26; P(turned([[.0008, 0], [.0007, .0005], [0, .0007]], 8), COAL, [cos(a) * .0117, .0298 + sin(a) * .0117, .0424], fwd); }
      P(new T.TorusGeometry(.0026, .00045, 8, 26), '#8d9094', [0, .0298, .0470]); for (const a of [0, H, 2 * H, 3 * H].map(q => q / 2)) P(box(.0050, .0005, .0005, .0002, 1), '#8d9094', [0, .0298, .0470], [0, 0, a]); P(turned([[.0008, 0], [.0008, .0022], [0, .0024]], 10), '#8d9094', [0, .0298, .0454], fwd);
      P(box(.0004, .0004, .044, .00015, 1), MUSTARD, [0, .04235, .0085]); for (const z of [-.004, .016]) P(new T.TorusGeometry(.01262, .00045, 8, 44), GILT, [0, .0298, z]);
      P(turned([[.0095, 0], [.0095, .0125]], 40), COAL, [0, .0143, .036]);
      // side tanks with a raised panel line, moulded rivets, and a step
      for (const x of [-1, 1]) { P(box(.0068, .0165, .040, .0013), PLUM, [x * .0136, .0248, .002]);
        for (const [y, z, h, d] of [[.0308, .002, .0005, .034], [.0182, .002, .0005, .034], [.0245, -.015, .0131, .0005], [.0245, .019, .0131, .0005]]) P(box(.0006, h, d, .0002, 1), GILT, [x * .01705, y, z]);
        for (let i = 0; i < 9; i++) P(turned([[.0006, 0], [.0004, .0003], [0, .0004]], 8), PLUM, [x * .0169, .0320, -.014 + i * .004], [0, 0, -x * PI / 2]);
        P(box(.005, .0012, .012, .0004, 1), COAL, [x * .0185, .0095, -.030]); P(box(.0012, .006, .010, .0004, 1), COAL, [x * .0168, .0122, -.030]); }
      // chimney, dome
      P(turned([[.0058, 0], [.0046, .0018], [.0038, .0036], [.0043, .0118], [.0056, .0126], [.0056, .0144], [.0044, .0148], [.0038, .0140], [.0034, .009], [0, .009]], 32), COAL, [0, .0424, .0362]);
      P(turned([[.0070, 0], [.0056, .0012], [.0056, .0046], [.0051, .0072], [.003, .0091], [0, .0095]], 32), '#c7a24a', [0, .0412, .0070]);
      // cab: two sides with a round window, front, back and a bowed roof
      const wall = shape([[-.0125, 0], [.0125, 0], [.0125, .0270], [-.0125, .0270]]), win = new T.Path(); win.absarc(0, .0175, .0052, 0, PI * 2, true); wall.holes.push(win);
      for (const x of [-1, 1]) { P(new T.ExtrudeGeometry(wall, { depth: .0014, bevelEnabled: true, bevelSize: .0003, bevelThickness: .0003, bevelSegments: 2, curveSegments: 20 }), PLUM, [x * .0158 - .0007, .0166, -.0305], [0, PI / 2, 0]); P(new T.TorusGeometry(.0055, .0005, 8, 32), GILT, [x * .0170, .0341, -.0305], [0, PI / 2, 0]); }
      P(box(.0320, .0270, .0016, .0005, 1), PLUM, [0, .0301, -.0183]); P(box(.0320, .0150, .0016, .0005, 1), PLUM, [0, .0241, -.0427]); for (const x of [-1, 1]) P(box(.0040, .0130, .0016, .0005, 1), PLUM, [x * .0140, .0375, -.0427]);
      const roof = bowed(.0305, .0432, 1.25, .0305, -.0305); P(NEAR.sheet(18, 2, roof), COAL, [0, 0, 0], [0, 0, 0], { settings: two }); P(NEAR.sheet(18, 2, roof), COAL, [0, -.0012, 0], [0, 0, 0], { settings: two }); for (const e of [0, 1]) P(NEAR.sheet(18, 1, (u, v) => { const q = roof(u, e); q[1] -= .0012 * v; return q; }), COAL, [0, 0, 0], [0, 0, 0], { settings: two });
      P(box(.026, .014, .013, .0016), '#1c1a1a', [0, .0235, -.0352]); screw(b, [.012, .0121, 0], [PI, 0, 0]); ends(b, L); b.mesh(car);
      wheels(car, [-.027, 0, .027], .0092, PLUM, st);
      const rods = car.userData.rods = [-1, 1].map(x => { const g = new T.Group(), c = parts(st); c.add('metal', box(.0012, .0026, .058, .0005, 1), { at: [x * .0150, 0, 0], color: '#b4b7bb', grain: 'z' }); for (const z of [-.027, 0, .027]) c.add('metal', turned([[.0021, 0], [.0021, .0010], [0, .0014]], 14), { at: [x * .0154, 0, z], turn: [0, 0, -x * PI / 2], color: '#d0d2d5' }); c.mesh(g); car.add(g); return g; }); rods.r = .0045; rods.y = .0092;
    } },
    open: { len: .078, tall: .036, make(car, st) {
      const b = parts(st), L = .078; b.add('wood', box(.032, .0044, L, .0008), { at: [0, .0148, 0], color: '#b98d58', grain: 'z' });
      for (let i = 0; i < 3; i++) for (const e of [-1, 1]) { b.add('painted', box(.0022, .0050, L - .003, .0005, 1), { at: [e * .0152, .0196 + i * .0053, 0], color: TEAL, grain: 'z' }); b.add('painted', box(.0282, .0050, .0022, .0005, 1), { at: [0, .0196 + i * .0053, e * (L / 2 - .0026)], color: TEAL }); }
      for (const x of [-1, 1]) for (const z of [-.026, 0, .026]) { b.add('metal', box(.0010, .0165, .0030, .0003, 1), { at: [x * .0167, .0248, z], color: '#5a5d62', grain: 'y' }); for (const y of [.0195, .0300]) screw(b, [x * .0170, y, z], [0, 0, -x * PI / 2]); }
      const R = K.rng(77); for (let i = 0; i < 15; i++) b.add('painted', new T.SphereGeometry(.0052 + R() * .0016, 18, 12), { at: [(R() - .5) * .017, .0230 + R() * .0085, (R() - .5) * .056], color: ['#c8502f', '#e2b13c', '#3f7f8c', '#e9dfc6', '#7d9a4e'][i % 5] });
      ends(b, L); b.mesh(car); wheels(car, [-.022, .022], .0060, COAL, st);
    } },
    van: { len: .078, tall: .048, make(car, st) {
      const b = parts(st), L = .078; b.add('wood', box(.032, .0044, L, .0008), { at: [0, .0148, 0], color: '#b98d58', grain: 'z' }); b.add('painted', box(.030, .025, L - .006, .0014), { at: [0, .0294, 0], color: CREAM, grain: 'z' });
      for (const x of [-1, 1]) { b.add('painted', box(.0016, .0205, .022, .0005, 1), { at: [x * .0156, .0290, 0], color: BRICK, grain: 'y' }); for (const y of [.0186, .0400]) b.add('metal', box(.0014, .0012, .052, .0003, 1), { at: [x * .0158, y, 0], color: '#5a5d62', grain: 'z' }); b.add('metal', box(.0016, .0085, .0016, .0005, 1), { at: [x * .0168, .0292, .0075], color: '#8a8d92', grain: 'y' }); }
      const f = bowed(.0290, .0408, 1.3, L); b.add('painted', NEAR.sheet(18, 3, f), { color: COAL, settings: two }); for (const e of [0, 1]) b.add('painted', NEAR.sheet(18, 1, (u, v) => { const q = f(u, e); q[1] -= v * (q[1] - .0400); return q; }), { color: CREAM, settings: two });
      ends(b, L); b.mesh(car); wheels(car, [-.022, .022], .0060, COAL, st);
    } },
    flat: { len: .078, tall: .038, make(car, st) {
      const b = parts(st), L = .078; for (let i = 0; i < 9; i++) b.add('wood', box(.032, .0040, L / 9 - .0004, .0005, 1), { at: [0, .0148, (i - 4) * L / 9], color: i % 2 ? '#b98d58' : '#a97c49' });
      for (const x of [-1, 1]) for (const z of [-.027, .027]) b.add('metal', turned([[.0009, 0], [.0009, .0135], [0, .0140]], 10), { at: [x * .0145, .0165, z], color: '#5a5d62', grain: 'y' });
      for (const [x, y] of [[-.0070, .0230], [.0070, .0230], [0, .0342]]) b.add('wood', turned([[0, -.031], [.0058, -.031], [.0062, -.0306], [.0062, .0306], [.0058, .031], [0, .031]], 26), { at: [x, y, 0], turn: [PI / 2, 0, 0], color: '#c9a06b', grain: 'y' });
      ends(b, L); b.mesh(car); wheels(car, [-.022, .022], .0060, COAL, st);
    } },
  };

  function train(parent, lay, o = {}) {
    const g = new T.Group(), gap = .011, st = new Map(), HALF = .017; parent.add(g); let back = 0;
    const cars = (o.cars || ['engine', 'open', 'van', 'flat']).map(n => { const spec = CARS[n], c = new T.Group(); if (n === 'engine' && o.engine) c.add(o.engine()); else spec.make(c, st); c.userData.wheels ||= []; c.name = n; c.rotation.order = 'YXZ'; g.add(c); const off = back + spec.len / 2; back += spec.len + gap; return { name: n, group: c, off, len: spec.len, tall: spec.tall }; });
    const roll = s => { for (const c of cars) { for (const q of c.group.userData.wheels) q.rotation.x = s / q.position.y % (PI * 2); const r = c.group.userData.rods; if (r) r.forEach((q, i) => { const k = s / r.y + i * PI / 2; q.position.set(0, r.y + cos(k) * r.r, sin(k) * r.r); }); } };
    const jolt = s => { const u = lay.closed ? ((s % lay.length) + lay.length) % lay.length : s, p = lay.pieces.find(q => u >= q.s0 && u < q.s0 + .05); if (!p) return 0; const d = u - p.s0; return .00055 * Math.exp(-d / .012) * cos(d / .0045) - .00055 * Math.exp(-d / .002); };
    const axle = s => { const p = lay.at(s).p; p.y += jolt(s); return p; };
    const rest = () => cars.map(c => { const w = c.len * .32, a = axle(t.s - c.off + w), b = axle(t.s - c.off - w), d = a.clone().sub(b); return { p: a.add(b).multiplyScalar(.5).add(V(0, TOP, 0)), yaw: atan2(d.x, d.z), pitch: -atan2(d.y, hypot(d.x, d.z)) }; });
    let memo = null; const dt = 1 / 400;
    const t = { group: g, cars, s: 0, speed: o.speed ?? .25, length: back - gap, fallSecs: 1.2, car: n => cars.find(c => c.name === n),
      at(s) { t.s = s; rest().forEach((r, i) => { const q = cars[i].group; q.position.copy(r.p); q.rotation.set(r.pitch, r.yaw, 0); }); roll(s); return t; },
      step: d => t.at(t.s + t.speed * d),
      tip(k, q = {}) {
        const side = q.side || 1, fl = q.floor ?? 0; rest().forEach((r, i) => { if (i >= (q.only || 99)) return; const u = clamp(k * (1 + .25 * (cars.length - 1)) - i * .25, 0, 1), a = u * u * PI / 2, G0 = cars[i].group, l = V(cos(r.yaw), 0, -sin(r.yaw)), e = .013;      // over the outer edge of its wheels, then off the bed to the floor
          G0.position.copy(r.p).addScaledVector(l, side * (e - e * cos(a) + .022 * u * u)); G0.position.y = max(fl + HALF * sin(a), r.p.y + e * sin(a) * (1 - u) + (fl + HALF - r.p.y) * u * u * u); G0.rotation.set(r.pitch * (1 - u), r.yaw, -side * a); }); return t; },
      // The engine jumps the rails, falls to one side and slides; the wagons behind run up on it, each a little later and a little less.
      derail(k, q = {}) {
        const key = JSON.stringify([t.s, q]); if (!memo || memo.key !== key) memo = { key, run: fall(q) };
        const i0 = clamp(k, 0, 1) * (memo.run[0].length - 1), i = floor(i0), f = i0 - i, sec = i0 * dt;
        cars.forEach((c, n) => { const a = memo.run[n][i], b = memo.run[n][min(i + 1, memo.run[n].length - 1)], m = j => a[j] + (b[j] - a[j]) * f; c.group.position.set(m(0), m(1), m(2)); c.group.rotation.set(m(5), m(3), m(4)); }); roll(t.s + (q.speed ?? .5) * 2 * (1 - Math.exp(-sec * 1.4))); return t;
      } };
    function fall(q) {
      const side = q.side || 1, v0 = q.speed ?? .5, fl = q.floor ?? 0, R = K.rng(q.seed || 5);
      return rest().map((r, i) => {
        const c = cars[i], dir = V(sin(r.yaw), 0, cos(r.yaw)), left = V(cos(r.yaw), 0, -sin(r.yaw)), sg = i > 1 && i % 2 ? -side : side, over = i < cars.length - 1 || cars.length < 3, x = r.p.clone(), frames = [], wait = i * .055;
        let vf = v0, vs = sg * (.16 + R() * .10) * (1 - i * .18), vy = i ? .10 : .34, w = r.yaw, wy = -sg * (1.4 + R() * 1.6) * (1 - i * .15), a = 0, va = over ? 2.6 + R() : 0, down = false;
        for (let s = 0; s * dt <= t.fallSecs; s++) { const now = s * dt;
          if (now < wait) x.addScaledVector(dir, s ? vf * dt * .7 : 0);
          else if (s) { x.addScaledVector(dir, vf * dt).addScaledVector(left, vs * dt); w += wy * dt; vy -= G * dt; x.y += vy * dt;
            if (over) { va += 1.5 * G / c.tall * sin(max(.12, a)) * dt * (down ? 1 : .25); a += va * dt; if (a > PI / 2) { a = PI / 2; va = va > 2 ? -va * .2 : 0; } }
            const lie = fl + (over ? sin(max(0, a)) * HALF : .002); if (x.y < lie) { x.y = lie; vy = vy < -.12 ? -vy * .22 : 0; down = true; }
            if (down) { const f = .32 * G * dt, sp = hypot(vf, vs), k = sp > f ? (sp - f) / sp : 0; vf *= k; vs *= k; wy *= k ? 1 - 5 * dt : .9; } }
          frames.push([x.x, x.y, x.z, w, -sg * a, r.pitch * max(0, 1 - now * 8)]); }
        return frames; });
    }
    return t.at(o.at || 0);
  }

  // ---------- loose things sent flying. An object is a box of userData.size [w, h, d] about its own middle; without one it is measured.
  function knock(list, o = {}) {
    const from = V(...(o.from || [0, 0, 0])), R = K.rng(o.seed || 3), secs = o.secs || 1.4, dt = 1 / 400, fl = o.floor ?? 0;
    const runs = list.map(m => {
      const x = m.position.clone(), u = m.quaternion.clone(), first = [x.clone(), u.clone()], half = (m.userData.size || new T.Box3().setFromObject(m).getSize(V()).toArray()).map(s => s / 2), v = x.clone().sub(from).setY(0), far = max(v.length(), .01), sp = (o.speed || 1) * min(1, .06 / far + .25) * (.7 + R() * .6), frames = [], e = new T.Matrix4(), q = new T.Quaternion(), ax = V(R() - .5, R() * .3, R() - .5).normalize();
      v.normalize().multiplyScalar(sp).add(V((R() - .5) * sp * .4, sp * (.5 + R() * .7), (R() - .5) * sp * .4)); let om = 6 + R() * 16, goal = null;
      for (let s = 0; s * dt <= secs; s++) { x.addScaledVector(v, dt); v.y -= G * dt; goal ? u.slerp(goal, .045) : u.premultiply(q.setFromAxisAngle(ax, om * dt)).normalize();
        const E = e.makeRotationFromQuaternion(u).elements, c = [E[1], E[5], E[9]], h = abs(c[0]) * half[0] + abs(c[1]) * half[1] + abs(c[2]) * half[2];
        if (x.y < fl + h) { x.y = fl + h; if (v.y < -.25) { v.y *= -.32; v.x *= .72; v.z *= .72; om *= .55; } else { v.y = 0; v.x *= 1 - 6 * dt; v.z *= 1 - 6 * dt;
          if (!goal) { const j = c.map(abs).indexOf(max(...c.map(abs))), up = V(E[j * 4], E[j * 4 + 1], E[j * 4 + 2]).multiplyScalar(Math.sign(c[j])); goal = new T.Quaternion().setFromUnitVectors(up, V(0, 1, 0)).multiply(u); } } }      // lies down on the side it is nearest to
        frames.push([x.clone(), u.clone()]); }
      return { m, first, frames }; });
    const put = (r, f) => { r.m.position.copy(f[0]); r.m.quaternion.copy(f[1]); r.m.userData.sync?.(); };      // sync: an object drawn as an instance
    const api = { secs, at(sec) { for (const r of runs) put(r, sec <= 0 ? r.first : r.frames[min(round(sec / dt), r.frames.length - 1)]); return api; }, reset: () => api.at(0) }; return api;
  }
  function splinters(parent, o = {}) {
    const n = o.count || 70, R = K.rng(o.seed || 12), at = V(...o.at), g = new T.Group(), fl = o.floor ?? 0, m4 = new T.Matrix4(), q = new T.Quaternion(), E = new T.Euler(), sc = V(), p = V(), c = new T.Color(); parent.add(g);
    const a = new T.InstancedMesh(NEAR.solo(new T.ConeGeometry(.0006, .0075, 4, 1)), NEAR.surface('wood', { roughness: .8 }), n), d = new T.InstancedMesh(NEAR.solo(new T.IcosahedronGeometry(.00022, 0)), NEAR.surface('paper'), n * 5); a.castShadow = true; a.frustumCulled = d.frustumCulled = false; g.add(a, d);
    const seeds = [...Array(n * 6)].map((_, i) => { const w = R() * PI * 2, sp = (o.speed || .9) * (.25 + R() * .9) * (i < n ? 1 : .6); i < n ? a.setColorAt(i, c.set(['#e3c08c', '#c89a5e', '#8a6039'][i % 3])) : d.setColorAt(i - n, c.set('#cdb793')); return { v: V(cos(w) * sp * .7, sp * (.5 + R() * .8), sin(w) * sp * .7), r: [R() * 6, R() * 6, R() * 6], w: (R() - .5) * 60, k: .35 + R() * 1.1 }; });
    const api = { group: g, secs: 1, reset: () => api.at(0), at(sec) { g.visible = sec > 0; seeds.forEach((s, i) => { const chip = i < n, drag = chip ? .4 : 7; p.copy(s.v).multiplyScalar((1 - Math.exp(-drag * sec)) / drag).add(at); p.y -= chip ? G * sec * sec / 2 : .06 * sec; const lie = p.y < fl + .0005; if (lie) p.y = fl + .0005;
      q.setFromEuler(E.set(lie ? PI / 2 : s.r[0] + s.w * sec, s.r[1], lie ? s.r[2] : s.r[2] + s.w * sec * .4)); m4.compose(p, q, sc.setScalar(s.k)); chip ? a.setMatrixAt(i, m4) : d.setMatrixAt(i - n, m4); }); a.instanceMatrix.needsUpdate = d.instanceMatrix.needsUpdate = true; return api; } };
    return api.at(0);
  }
  return { layout, build, train, knock, splinters, TOP, BED, SLEEPER, RAIL, CARS };
})();
