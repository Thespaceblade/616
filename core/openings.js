// 616 — where every event opens: further back than the shot its scene was built for, so that the place is seen first and the people are found by
// turning and zooming. One row an event. A scene's own S.cam stays the close shot it is built for (how finely the figures and rubble near it
// are made hangs on that); engine.js puts the opening in its place once the scene is built, and zooming in comes back to the close distance.
//
//   k            drawn back level from S.cam to k times its distance from what it looks at, and raised by `up` (.4) of the way back; same target
//   by           [back, up, side, ahead, aim]: metres from S.cam. back, up and side (to the right) move the eye; ahead and aim are what it
//                looks at, that far ahead of S.cam and that much above it
//   p, t, fov    a camera of its own, in the scene's metres. fov alone changes the field of view of the others too
//   az, dist, polar    how far it may be turned (S.orbit: radians either side, times the opening distance, radians from straight up). Left out:
//                as far as the scene allows, at least .9 either side, and in to where S.cam stood
//   turn         { from, to, by, lift }: turned past `from` radians from the opening, what is looked at moves on with the turn, and at `to` it
//                has moved `by` metres, over a rise of `lift` on the way. For a second place that belongs to the scene but is hidden from the first
//   tall         what is different on an upright screen
//
// No row, or S.opening = false set by the scene: the event opens at S.cam. A new scene needs none: make S.cam the wide view (README, Viewpoints).
// The pages in dev/ do not load this file and show the scenes' own cameras. So do ?still=0 and ?cam=.
window.OPENINGS = (() => {
  'use strict';
  const T = THREE, { min, max, hypot, atan2, acos, sin, PI } = Math;
  const ROWS = {
    // Captain America: The First Avenger
    rebirth: { by: [2, 7, -3, 16, 1] }, hydraFactory: { k: 1.7 }, hydraTrain: { k: 2 }, valkyrie: { p: [-29.5, 20.5, -75.7], t: [-7, -3, -10], fov: 52, tall: { p: null, k: 1.8 } },
    // Iron Man, Iron Man 2, The Incredible Hulk
    caveescape: { k: 1.9 }, malibuFlight: { k: 1.5 }, starkroof: { k: 1.7 }, randys: { k: 1.6 }, expo: { k: 1.7 }, harlem: { k: 2.6 },
    monaco: { p: [-52, 26, -76], t: [-78, 2, -34], fov: 46, tall: { p: [-60, 25, -78], t: [-77.5, 2, -38], fov: 50 } },   // the whole harbour front, from above
    // The broken walkway stands in a court of Knox College, 125 m from the Hulk and hidden from the lawn: turned to face the college, the view goes on to it
    culver: { k: 2, up: .5, az: [-1.2, 2.75], turn: { from: 1, to: 2.6, by: [-125.7, 9.5, 7.5], lift: 11 } },
    // the Avengers to Civil War
    times: { by: [13, 6, 0, 12, 2.8], fov: 57 }, battle: { by: [5, 4, 0, 30, -2] }, triskelion: { k: 1.35 }, ultron: { by: [6, 1.8, 0, 12, -1] }, leipzig: { k: 1.6 },
    sfBuenaVista: { k: 1.7 }, sanctum: { by: [3, 3, -3, 20, 4] }, londonGreenwich: { k: 1.9 }, svartalfheim: { k: 1.35, up: .15 },
    // Homecoming to Endgame
    dcmonument: { k: 1.7 }, ferry: { k: 2.4, tall: { k: 1.8 } }, coney: { k: 1.45 }, sfLombard: { k: 2 }, village: { by: [6, 8, 2, 16, 2] }, heist: { by: [9, 2, 0, 30, 11.5] },
    // after it
    grc: { k: 1.5 }, sfCalifornia: { k: 2.2 }, veniceRialto: { k: 1.6 }, londonBridge: { k: 1.35, up: .2 }, reveal: { k: 1.6 }, londonCamden: { k: 1.7 },
    bridge: { k: 1.9 }, liberty: { k: 2 }, rockefeller: { k: 1.6 }, gargantos: { k: 1.7 }, josie: { k: 2 }, kitchen: { k: 1.8 },
    dcwhitehouse: { k: 1.6, tall: { p: [-58.7, 19.9, 29.2], t: [-48, 18.9, 22], fov: 72 } }, dchains: { k: 1.9 }, void: { k: 1.55 }, dodc: { k: 1.7 }, roosevelt: { by: [6, 1.4, 0, 6, .4] }, incursion: { by: [6, .5, -3, 12, 2.4] },
  };
  const V = a => new T.Vector3(a[0], a[1], a[2]);

  // The opening of a scene just built, in place of S.cam. S.shot0 keeps the scene's own.
  function apply(S, key) {
    const row = ROWS[key]; if (!row || S.opening === false || S.point || !S.cam || S.shot0 || !window.K?.still || /[?&]cam=/.test(location.search)) return;
    const o = innerWidth < innerHeight * .8 && row.tall ? { ...row, ...row.tall } : row, c = S.cam, P = V(c.p), Q = V(c.t);
    if (P.distanceTo(Q) < 2.5) Q.sub(P).setLength(12).add(P);   // a person's eye, turning about a point just ahead: from further back it goes round what it saw
    const L = P.distanceTo(Q), f = Q.clone().sub(P).setY(0); if (f.length() < .1) return; f.normalize();
    const p = P.clone(), t = Q.clone();
    if (o.p) { p.copy(V(o.p)); t.copy(V(o.t)); }
    else if (o.by) { const [back, up, side, ahead, aim] = o.by; p.addScaledVector(f, -back); p.x -= f.z * side; p.z += f.x * side; p.y += up; t.copy(P).addScaledVector(f, ahead); t.y += aim; }
    else { p.addScaledVector(f, -L * (o.k - 1)); p.y += L * (o.k - 1) * (o.up ?? .4); }
    const D = p.distanceTo(t), was = S.orbit || {}, phi = acos((p.y - t.y) / D), az = was.az || [-.9, .9];
    S.shot0 = c; S.orbit0 = S.orbit; S.cam = { p: p.toArray(), t: t.toArray(), fov: o.fov || c.fov };
    S.orbit = { az: o.az || [min(az[0], -.9), max(az[1], .9)], dist: o.dist || [min(.6, L * (was.dist?.[0] ?? .5) / D), 1.6], polar: o.polar || [min(phi - .1, was.polar?.[0] ?? .7), max(phi + .02, was.polar?.[1] ?? S.maxPolar ?? PI * .49)] };
    S.maxPolar = max(S.maxPolar || PI * .49, S.orbit.polar[1]); S.turn = o.turn || null;
  }

  // A turn that carries the view on (engine.js, each frame, after the controls): the eye and what it looks at move together, so the drag goes on as it was.
  const off = new T.Vector3();
  function turn(v) {
    const S = v.S, w = S.turn; if (!w || S.point || v.fly) return; const at = v.slid ||= new T.Vector3();
    let a = v.controls.getAzimuthalAngle() - v.azimuth; a = atan2(sin(a), Math.cos(a)); const u = T.MathUtils.smoothstep(a, w.from, w.to);
    off.fromArray(w.by).multiplyScalar(u); off.y += (w.lift || 0) * sin(PI * u); if (off.distanceToSquared(at) < 1e-8) return;
    v.cam.position.add(off).sub(at); v.controls.target.add(off).sub(at); at.copy(off);
  }
  return { ROWS, apply, turn };
})();
