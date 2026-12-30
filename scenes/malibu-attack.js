// 616 | The attack on Tony Stark's house in Malibu, Iron Man 3 (2013): three armed helicopters fire missiles into the house on Point Dume, its
// supports give way, and the rooms and part of the cliff go down into the sea.
//
// WHAT IS KNOWN
//   the attack    "Three helicopters blast Tony's house with missiles until it tumbles from a steep cliff into the ocean" (CGW, Stark Realities, 2013:
//                 https://www.cgw.com/Publications/CGW/2013/Volume-36-Issue-4-May-June-2013-/Stark-Realities.aspx)
//   the order     missiles; "the supports give out and the living room section tilts forward"; the floor gives way under Tony; the house slides into
//                 the sea (Bryan Grill of Scanline: https://www.artofvfx.com/iron-man-3-bryan-grill-vfx-supervisor-scanline-vfx/)
//   helicopters   a Bell 407, a civil type, armed for the film (the same page): core/bell407.js
//   the hour      by day, "near sunset" as it goes on (https://www.fxguide.com/?p=42731)
//   who           Tony Stark, Pepper Potts and Maya Hansen. Tony sends the Mark 42 onto Pepper, takes it back when she is safe, and goes down with the
//                 house in it (CGW). The two women live (Wikipedia, Iron Man 3)
//   under water   Tony lies trapped on the sea floor in the murk, with the rest of the garage on top of him, until a glove of the suit pulls him out (CGW)
// WHAT IS JUDGED
//   the day       22 December 2012: the film is set at Christmas; the year is what fans count and the press repeats. No official source was found
//   the staging   where the helicopters hang, how the shots are spread over the 40 seconds, the guns' and missiles' look. No frame was copied
// NOT AS IN THE FILM
//   the house     is this site's own (scenes/malibu.js), not the film's; so is the headland. How it breaks: scenes/cliffhouse.js
//   the sun       stands a little over 20 degrees high, earlier than "near sunset": the site finishes any lower sun as evening
//   the sea       is about 10 m deep here; Scanline put the wreck 200 feet below the cliff
//   two of the helicopters are brought down in the film, one with a piano and one with its own missile thrown back. All three still fly here:
//   the moment held is before that
//   the suit      stands whole on the open terrace, where it can be seen; in the film Tony is indoors when the floor goes. It has no battle damage
//
// WHO STANDS WHERE (SLOTS below). An empty slot stays empty: nothing stands in for it
//   mark42, mark42Sea   the Mark 42 of core/armor-mark42.js with Tony in it, on the terrace and under the wreck; `pose` is one of the suit's own. In the
//                       wreck its lights stay on: the suit still works there (judged)
//   maya                empty. Maya Hansen: no model of her exists on this site
//   pepper              the site's plain civilian figure, as in scenes/monaco.js. No likeness, and her clothes are not the film's
//
// ?at=<seconds> holds a moment, ?still=0 runs it (LOOP seconds, then again). SC.malibuAttack.spots: every camera; those with site are the viewpoints.
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { sin, cos, min, max, hypot, atan2 } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const LOOP = 40, STILL = 17.3, F1 = 34.45, WIND = [7, 3];
  // How far the house is gone at each second (scenes/cliffhouse.js: 0 whole, 1 down). It holds between the hits and runs when the supports go.
  const DAMAGE = [[0, .04], [2, .06], [3.4, .24], [5.2, .32], [6.6, .4], [9, .46], [12, .6], [15, .68], [20, .84], [27, 1], [LOOP, 1]];
  const damageAt = t => { for (let i = 1; i < DAMAGE.length; i++) if (t <= DAMAGE[i][0]) { const [a, p] = DAMAGE[i - 1], [b, q] = DAMAGE[i]; return lerp(p, q, ss(a, b, t)); } return 1; };
  // What goes when: the supports in the cliff first, then the terrace and the living rooms over them, then the roof and the floor above (Scanline's account).
  const ORDER = { glass: [.04, .34], under: [.4, .8], deck: [.44, .9], rooms: [.46, .82], roof: [.54, .88], upper: [.58, .92], east: null };
  // The helicopters: where each hangs, what it looks at, how far it wanders. Metres; the sea is to the south, +z.
  const FLY = [{ at: [21, 41.5, 37], to: [1, 36, -8], sway: 2.2, f: 0 }, { at: [-17, 51, 24], to: [-2, 37, -14], sway: 2.2, f: 2.1 }, { at: [21, 50, 3], to: [2, 38, -14], sway: 1.8, f: 4.4 }];
  // Missiles: who fires, from which tube, when, where it strikes (scene metres), how big. A flight of .9 to 1.5 seconds.
  const SHOTS = [{ who: 0, tube: 1, t: .9, to: [6, 37, -15], size: 5 }, { who: 1, tube: 0, t: 3.4, to: [-4, 39.4, -15], size: 5 }, { who: 2, tube: 1, t: 5.2, to: [12, 36, -10], size: 4.4 }, { who: 0, tube: 0, t: 8.4, to: [1, 33, 9], size: 5.4 }, { who: 1, tube: 1, t: 12.2, to: [4, 38.6, -17], size: 5 }, { who: 2, tube: 0, t: 16.7, to: [9, 37, -13], size: 5 }];
  const POINTS = [
    { id: '', name: 'The attack, from off the headland', p: [39, 37.6, 67], t: [-4, 32.6, 0], fov: 43, tall: { p: [35, 38.5, 94], t: [-4, 37, 0], fov: 64 } },
    { id: 'rooms', name: 'The broken rooms, from over the terrace', site: true, p: [-9.5, F1 + 4.4, 14.5], t: [2.6, F1 + 1.9, -9], fov: 56, orbit: { az: [-.5, .5], dist: [.6, 1.3], polar: [1.0, 1.6] }, camFloor: F1 + 1 },
    { id: 'under', name: 'The wreck on the sea floor', site: true, wreck: true, fov: 60, orbit: { az: [-.5, .5], dist: [.6, 1.1], polar: [1.1, 1.62] }, camFloor: -40 },
    { id: 'court', name: 'Behind the house', p: [9, 36.4, -47], t: [-1, 35.6, -34], fov: 50 }, { id: 'heli', name: 'A helicopter', p: [41, 41.5, 77], t: [30, 41.6, 64], fov: 44 },
  ];
  const SLOTS = [
    { id: 'mark42', name: 'Iron Man Mark 42', at: [-.5, F1, 1.5], ry: .5, pose: 'guard', figure: S => MALIBU_ARMOR.worn(S, 'mark42') }, { id: 'mark42Sea', name: 'Iron Man Mark 42', wreck: true, ry: .6, pose: 'sunk', figure: S => MALIBU_ARMOR.worn(S, 'mark42') },
    { id: 'pepper', name: 'Pepper Potts', at: [-1.2, 34.2, -35], ry: .2, figure: S => CH.figure(S, 'civilian', 0, 0, { outfit: 'plain', build: 'female', hair: 'long', pose: 'crouch' }) }, { id: 'maya', name: 'Maya Hansen', at: [.6, 34.2, -35.6], ry: -.3, file: null, figure: null },
  ];

  // ---------------------------------------------------------------- the helicopters
  function helicopters(S) {
    const list = FLY.map(o => { const g = BELL407.make(S, { armed: true }); g.rotation.order = 'YXZ'; S.labelObj?.('Armed Bell 407', g, 4.6); return { ...o, g }; });
    const at = t => list.forEach(({ g, at: p, to, sway: w, f }) => { const x = p[0] + w * sin(t * .31 + f), y = p[1] + w * .4 * sin(t * .47 + f * 2), z = p[2] + w * cos(t * .26 + f); g.position.set(x, y, z); g.rotation.set(.07 + .02 * sin(t * .6 + f), atan2(to[0] - x, to[2] - z), .035 * cos(t * .31 + f)); g.spin(t); g.updateMatrixWorld(true); });
    at(STILL); return { list, at };
  }

  // ---------------------------------------------------------------- what they fire
  // A missile leaves its tube, runs straight and is gone where H.hit has its explosion; its smoke stays on the way and thins.
  function weapons(S, H, heli, lite) {
    const M = SHOTS.map((s, i) => { heli.at(s.t); const from = heli.list[s.who].g.tubes[s.tube].getWorldPosition(V()), to = V(...s.to), d = from.distanceTo(to), run = clamp(d / 62, .9, 1.5), hit = H.hit({ at: s.to, time: s.t + run, size: s.size }); return { ...s, from, to, d, t0: hit - run, hit, i }; });
    const N = lite ? 16 : 34, R = K.rng(77), jig = Array.from({ length: M.length * N }, () => [R() - .5, R() - .5, R() - .5, R()]);
    const trail = m => ({ n: N, at(p, i, t) { const j = jig[m.i * N + i], u = (i + j[3]) / N, born = m.t0 + (m.hit - m.t0) * u, g = t - born, r = .25 + .34 * max(0, g); if (g < 0 || g > 7 || t < m.t0) { p.a = 0; p.heat = 0; p.s = .01; return; } p.p[0] = lerp(m.from.x, m.to.x, u) + j[0] * r + WIND[0] * .22 * g; p.p[1] = lerp(m.from.y, m.to.y, u) + j[1] * r + .12 * g; p.p[2] = lerp(m.from.z, m.to.z, u) + j[2] * r + WIND[1] * .22 * g; p.s = m.d / N * 1.1 + .55 * g; p.c = .74; p.a = .5 * (1 - ss(1.2, 7, g)); p.heat = g < .1 ? .8 : 0; p.lit = .95; p.r = j[3]; p.tile = i & 3; } });
    K.fx.billows.play(S, M.map(trail), { name: 'Missile smoke', near: true });
    const body = new T.CylinderGeometry(.075, .075, 1.5, 10); body.rotateX(PI / 2); const im = new T.InstancedMesh(body, K.mat({ color: '#3b3f3a', roughness: .5, metalness: .3 }), M.length), Q = new T.Quaternion(), A = new T.Matrix4(), p = V(), one = V(1, 1, 1), nil = V(0, 0, 0); im.name = 'Missiles'; im.frustumCulled = false; im.userData.noContact = true; S.add(im);
    const dir = M.map(m => m.to.clone().sub(m.from).normalize()), flare = M.map(() => { const q = new T.Sprite(K.fx.sprite('glow', { map: K.glowTex, color: '#ffc48a', transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false })); q.scale.setScalar(2.4); q.visible = false; S.add(q); return q; });
    // rounds from the guns: short bright lines on their way, steady, with no flash at the muzzle
    const PER = lite ? 5 : 9, n = FLY.length * 2 * PER, pos = new Float32Array(n * 6), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); const lines = new T.LineSegments(g, K.fx.line('beam', { color: '#ffc27a', transparent: true, opacity: .32, blending: T.AdditiveBlending, depthWrite: false })); lines.name = 'Gunfire'; lines.frustumCulled = false; S.add(lines); const a = V(), b = V();
    return t => {
      M.forEach((m, i) => { const u = (t - m.t0) / (m.hit - m.t0), on = u > 0 && u < 1; p.lerpVectors(m.from, m.to, clamp(u)); im.setMatrixAt(i, A.compose(p, Q.setFromUnitVectors(V(0, 0, 1), dir[i]), on ? one : nil)); flare[i].visible = on; if (on) flare[i].position.copy(p).addScaledVector(dir[i], -.9); }); im.instanceMatrix.needsUpdate = true;
      const fire = t > 1.5 && t < 24; let o = 0; heli.list.forEach((h, k) => h.g.guns.forEach((q, s) => { q.getWorldPosition(a); for (let i = 0; i < PER; i++, o += 6) { b.set(h.to[0] + 9 * sin(i * 2.4 + k * 3), h.to[1] - 1 + 1.6 * cos(i * 3.7 + s), h.to[2] + 4 * sin(i * 5.1)); const u = ((t * 2.3 + i / PER + k * .37 + s * .5 / PER) % 1 + 1) % 1, L = b.distanceTo(a), w = 1.7 / L; for (const [e, v] of [[0, u], [3, min(1, u + w)]]) { const c = fire ? v : 0; pos[o + e] = lerp(a.x, b.x, c); pos[o + e + 1] = lerp(a.y, b.y, c); pos[o + e + 2] = lerp(a.z, b.z, c); } } })); g.attributes.position.needsUpdate = true;
    };
  }

  // ---------------------------------------------------------------- who is there: a slot without a figure leaves nothing in the scene
  async function people(S, H) {
    const who = {}, w = H.anchors.wreck || H.anchors.seaFloor, test = window.MALIBU_ATTACK_TEST || {};
    for (const s of SLOTS) {
      const q = { ...s, ...(test[s.id] || {}) }; if (!q.file && !q.figure) continue; let fig = null;
      if (s.id.startsWith('mark42')) { const keep = window.MALIBU_ARMOR_TEST; window.MALIBU_ARMOR_TEST = { file: q.file, figure: q.figure }; try { const r = await MALIBU_ARMOR.place(S); fig = r && r.fig; } finally { window.MALIBU_ARMOR_TEST = keep; } const own = fig && window.ARMOR && ARMOR.SUITS[fig.userData.armor]?.own?.[s.pose]; if (own) { ARMOR.pose(fig, own); if (!s.wreck) ARMOR.ground(fig); } else if (fig && window.FLIGHT) FLIGHT.wear(fig, FLIGHT.mix({ brake: 1 })); } else fig = await q.figure(S);
      if (!fig) continue; const p = s.wreck ? [w[0] + 2.4, w[1] + .5, w[2] + 2.2] : s.at; fig.position.set(...p); fig.rotation.y = s.ry; if (s.wreck) fig.rotation.set(-1.2, s.ry, 0, 'YXZ'); fig.name = s.name; if (!fig.parent) S.add(fig); if (!s.wreck) S.labelObj?.(s.name, fig, 2.1); who[s.id] = fig;
    } return who;
  }

  async function build(S) {
    S.year = 2012; LOOK.start(S, 'malibuAttack', { size: 120, at: [0, 30, 0] }); S.near = .3; S.far = 9000; const lite = LOOK.state.tier === 'lite', q = new URLSearchParams(location.search), tall = innerWidth < innerHeight * .8, held = q.has('at') ? clamp(+q.get('at') || 0, 0, LOOP) : null;
    const H = S.house = await CLIFFHOUSE.build(S, { damage: damageAt(held ?? STILL), order: ORDER, wind: WIND, lite, auto: false }); await SC._h.pause();
    const heli = helicopters(S), fire = weapons(S, H, heli, lite); S.anchors = { ...(S.anchors || {}), ...(await people(S, H)) }; await SC._h.pause();
    const w = H.anchors.wreck || H.anchors.seaFloor, spots = POINTS.map(p => (p.wreck ? { ...p, p: [w[0] + 6.6, w[1] + 2.8, w[2] + 9.6], t: [w[0] + .6, w[1] + 1.4, w[2]] } : p)), main = tall ? spots[0].tall : spots[0], free = /^@(.+)/.exec(SC.malibuAttack.spot || ''), n = free && free[1].split(',').map(Number), own = n ? { p: n.slice(0, 3), t: n.slice(3, 6), fov: n[6] || 45 } : SC.malibuAttack.spot && spots.find(p => p.id === SC.malibuAttack.spot);
    S.spots = spots; S.cam = own || main; S.camPlanned = true; S.still = held ?? STILL; S.swing = .15; S.orbit = { az: [-.55, .55], dist: [.45, 1.5], polar: [1.0, 1.62] }; S.maxPolar = 1.62; S.camFloor = own && own.wreck ? -40 : 1.2;
    let now = held ?? STILL, wet = false; const put = t => { now = held ?? (t % LOOP + LOOP) % LOOP; if (!wet) H.setDamage(damageAt(now)); heli.at(now); fire(now); H.update(now); };
    // Below the surface it is later: the house is down, whatever second the views above show.
    const prev = S.cull; S.cull = c => { prev?.(c); const on = c.position.y < -.2; if (on !== wet) { wet = on; H.underwater(on); H.setDamage(on ? 1 : damageAt(now)); } };
    put(now); S.up(put); S.label?.("Tony Stark's house", -4, 48, -14);
  }
  SC.malibuAttack = { at: [34.0031, -118.8068], r: 900, sky: 0, bare: true, away: true, noClear: true, build, still: STILL, slots: SLOTS, spots: POINTS, building: 'Building the house on Point Dume' };
  SC.malibuAttack.points = S => (new URLSearchParams(location.search).get('still') === '0' ? [] : S.spots.filter(p => !p.id || p.site));
})();
