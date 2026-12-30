// 616 | Buena Vista: the night of the break-in, outside Hank Pym's house (Ant-Man, 2015).
//
// The moment: Luis's van stands across the street with its lights off, the phone line cut, and the crew checks in with Scott over
// the radio before he goes into the house. The film shows this house from beside the van at night, with the porch lit.
// The house and the street are districts/sf*.js and scenes/sf.js, unchanged. This file is a layer on top of them: the hour, the lamps
// that are lit, the van, the places to stand and the cameras. It does nothing unless it is loaded, and only dev/buenavista.html does.
//
//   SF.events.buenavista.set({ slots: { scott: { figure: S => ... } } })   before the scene is built; what is not named stays as it is
//
// slots: { name: { x, z, y?, ry?, scale?, pose?, in?, figure } }
//   figure   (S, slot) -> THREE.Object3D in metres, +y up, facing +z, its origin on the floor between the feet; null: nobody there
//   x, z     metres in the set (+x east, +z south); y the floor there if left out: a step, the porch, the pavement, the road
//   mark     instead of x and z: one of the places in MARKS, which also says which way to face
//   in       the id of a prop: x, y, z and ry are then in that prop's own frame, and the figure moves with it
//   pose     for whoever makes the figure; passed on, not used here
// props: [{ id, type, x, z, y?, ry?, scale?, options? }]; `clear` empties the parking places the props need
// An entry that cannot be used is reported once in the console and left out; the rest still builds.
(() => {
  const T = THREE, { sin, cos, hypot, max, min, floor } = Math;

  // Places to stand, straight out from the middle of the steps unless it says otherwise. in: facing the house. out: facing the street.
  const OUT = 1.953, IN = OUT - Math.PI;
  const MARKS = {
    porch: { x: .41, z: .8, ry: OUT }, landing: { x: 1.2, z: .49, ry: OUT }, steps: { x: 2.45, z: -.02, ry: IN }, foot: { x: 4.86, z: -.99, ry: IN },
    garage: { x: 1.74, z: -4.47, ry: OUT }, pavement: { x: 7.9, z: -1.1, ry: IN }, kerb: { x: 11.4, z: -3.0, ry: IN }, road: { x: 17, z: -2.4, ry: IN },
    corner: { x: 9.6, z: 3.2, ry: IN }, across: { x: 29.4, z: -1.6, ry: -1.6 },
  };

  const LAYOUT = {
    // The film's van is a brown 1972 Ford Econoline. This is the repo's panel van (core/cars.js), cut lower and shorter, with the roof
    // rack, ladder and running board seen in the film. Still wrong: the nose, screen and lamps are of a van of today.
    props: [{ id: 'van', type: 'van', x: 27.7, z: 3.65, ry: -2.727, options: { col: '#2f1a10' } }],
    clear: [[27.9, 3.2, 2.5]],
    slots: {
      // Scott Lang, 1.78 m, in the dark clothes he breaks in with, not the suit: the suit is what he finds inside. Standing, looking up at
      // the house. Where he crosses the fence and how he gets in is not settled here; the other marks lead to the door.
      // Empty: the repo has him only as the 2016 Ant-Man with the helmet shut (CIVILWAR.antman), and no head for him without it.
      scott: { mark: 'pavement', pose: 'stand', figure: null },
      // Dave, at the wheel (his left, the street side). Seated, hands low. Not in the repo.
      dave: { in: 'van', x: .5, y: .62, z: .98, ry: 0, pose: 'sit', figure: null },
      // Luis, whose van it is, beside Dave: the window nearest the main camera. Seated. That he has this seat is a guess. Not in the repo.
      luis: { in: 'van', x: -.5, y: .62, z: .98, ry: 0, pose: 'sit', figure: null },
      // Kurt, who cut the line and the phones, behind the seats. Seated or crouched. That he is in the back is a guess. Not in the repo.
      kurt: { in: 'van', x: 0, y: .62, z: -.45, ry: 0, pose: 'sit', figure: null },
    },
    // p, t: x, metres above the floor there, z. tall: what changes on a phone held upright.
    views: {
      main: { name: 'Past the van', p: [29.95, .8, 1.3], t: [6, 4.1, 1.5], fov: 46, tall: { fov: 62, t: [6, 4.4, -.2] } },
      house: { name: 'At the steps', p: [14.4, 1.6, .9], t: [2, 3.4, -1.6], fov: 52, tall: { fov: 72 } },
      crew: { name: 'The crew', p: [22.6, 1.5, -2.2], t: [27.3, 1.35, 2.4], fov: 44, tall: { fov: 62 } },
    },
  };

  const said = new Set(), oops = m => { if (!said.has(m)) { said.add(m); console.error('Buena Vista: ' + m); } };
  const num = v => typeof v === 'number' && isFinite(v);
  let layout = LAYOUT, lamplit = null;

  // The highest thing one can stand on at (x, z), taken from the set's own steps, paving and ground; nothing over 3 m up counts (the balcony).
  function floors(k) {
    const sets = ['trim', 'brick', 'pavers', 'walk', 'kerb', 'slab', 'tar', 'yard'].map(n => k[n]);
    return (x, z) => { const cap = k.H(x, z) + 3; let y = k.H(x, z);
      for (const { p, n } of sets) for (let i = 0; i < p.length; i += 9) { if (n[i + 1] < .8 || p[i] > x + 9 || p[i] < x - 9) continue; const ax = p[i] - x, az = p[i + 2] - z, bx = p[i + 3] - x, bz = p[i + 5] - z, cx = p[i + 6] - x, cz = p[i + 8] - z, u = bx * cz - cx * bz, v = cx * az - ax * cz, w = ax * bz - bx * az, s = u + v + w; if (!(u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0) || Math.abs(s) < 1e-9) continue; const h = (u * p[i + 1] + v * p[i + 4] + w * p[i + 7]) / s; if (h > y && h < cap) y = h; }
      return y; };
  }

  // ---------------------------------------------------------------- the van: the repo's panel van with glass one can see through in front
  // Its own frame: metres, nose to +z, +x the driver's side, y = 0 the road.
  function van(k, o = {}) {
    const L = o.len || 5.1, W = o.wid || 2.0, H = o.hei || 2.12, g = new T.Group(), body = CARS.cut('van', 'z', 1, { len: L, wid: W, hei: H, col: o.col || '#2f1a10', lit: 0, dirt: .55, seed: .3, face: 1 }, -99);
    // the windows of the cab come out of the body, to stand as real glass before the seats
    const at = body.geometry.attributes, keep = {}, pane = []; for (const n of ['position', 'normal', 'uv', 'aSurf']) keep[n] = [];
    for (let i = 0; i < at.position.count; i += 3) { const glass = at.aSurf.getX(i) === 2 && at.position.getZ(i) > .5; for (let j = i; j < i + 3; j++) if (glass) pane.push(at.position.getX(j), at.position.getY(j), at.position.getZ(j)); else for (const n in keep) for (let c = 0; c < at[n].itemSize; c++) keep[n].push(at[n].array[j * at[n].itemSize + c]); }
    for (const n in keep) body.geometry.setAttribute(n, new T.Float32BufferAttribute(keep[n], at[n].itemSize)); g.add(body);
    const m4 = new T.Matrix4(); body.getMatrixAt(0, m4); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pane, 3)); G.applyMatrix4(m4); G.computeVertexNormals();
    const glass = new T.Mesh(G, new T.MeshStandardMaterial({ color: '#0d1112', roughness: .06, transparent: true, opacity: .34, depthWrite: false })); glass.name = 'Van glass'; glass.userData.keep = glass.userData.noContact = true; g.add(glass);
    // inside: floor, lining, bulkhead, two seats, the engine box between them, dash and wheel; outside: rack, ladder, boards, mouldings
    const s = new SF.Batch(), w = W / 2, dark = '#0b0907', cloth = '#33261a', y0 = .62;
    const roof = H - .16, hx = w - .22, lx = w - .1, q = (...a) => s.quad(...a); s.tint(dark);      // the lining faces inward only
    q([-lx, y0, 1.75], [lx, y0, 1.75], [lx, y0, -2.2], [-lx, y0, -2.2]); q([-hx, roof, -2.2], [hx, roof, -2.2], [hx, roof, .95], [-hx, roof, .95]); q([-lx, y0, -2.2], [lx, y0, -2.2], [hx, roof, -2.2], [-hx, roof, -2.2]);
    q([-lx, y0, .55], [-lx, y0, -2.2], [-hx, roof, -2.2], [-hx, roof, .55]); q([lx, y0, -2.2], [lx, y0, .55], [hx, roof, .55], [hx, roof, -2.2]); q([-lx, y0, 1.7], [-lx, y0, .55], [-lx, 1.0, .55], [-lx, 1.0, 1.7]); q([lx, y0, .55], [lx, y0, 1.7], [lx, 1.0, 1.7], [lx, 1.0, .55]);
    s.tint('#2a221c'); s.box(-.2, y0, .55, .2, y0 + .42, 1.7, ''); s.box(-w + .16, .9, 1.16, w - .16, 1.02, 1.46, '');
    for (const x of [-.5, .5]) { s.tint(cloth); s.box(x - .24, y0 + .22, .5, x + .24, y0 + .4, 1.0, ''); s.box(x - .24, y0 + .4, .4, x + .24, y0 + 1.0, .53, ''); s.tint(dark); s.box(x - .2, y0, .55, x + .2, y0 + .22, .95, ''); }
    s.tint('#0c0c0c'); for (let i = 0; i < 14; i++) { const P = q => [.5 + cos(q / 14 * 6.2832) * .2, 1.13 + sin(q / 14 * 6.2832) * .19, 1.12 - sin(q / 14 * 6.2832) * .07]; s.bar(P(i), P(i + 1), .025); } s.bar([.5, 1.13, 1.12], [.5, .97, 1.3], .04);
    const top = H + .17; s.tint('#24211e'); for (const z of [-1.9, -.75, .4]) { s.bar([-.86, top, z], [.86, top, z], .045); for (const e of [-1, 1]) s.bar([e * .84, H - .1, z], [e * .84, top, z], .04); } for (const e of [-1, 1]) s.bar([e * .86, top + .02, -2.05], [e * .86, top + .02, .55], .04);
    s.tint('#5e6163'); for (const x of [-.72, -.32]) s.bar([x, top + .09, -2.35], [x, top + .09, 1.0], .035, .085); for (let i = 0; i < 11; i++) s.bar([-.72, top + .09, -2.2 + i * .3], [-.32, top + .09, -2.2 + i * .3], .03);
    s.tint('#77797a'); for (const e of [-1, 1]) s.box(min(e * (w - .12), e * (w + .1)), .27, -.95, max(e * (w - .12), e * (w + .1)), .31, .95, ''); s.tint('#4a3620'); for (const e of [-1, 1]) for (const y of [.86, 1.0]) s.box(min(e * (w - .03), e * (w + .008)), y, -2.2, max(e * (w - .03), e * (w + .008)), y + .025, 1.45, '');
    const fit = s.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .1 }), { name: 'Van fittings' }); fit.userData.keep = true; g.add(fit); return g;
  }

  const PROPS = { van };
  // stood on the road under its wheels, leaning with the hill
  function park(k, g, q, floorAt) {
    const c = cos(q.ry || 0), s = sin(q.ry || 0), h = (a, b) => k.H(q.x + s * a + c * b, q.z + c * a - s * b), n = 1.55, w = .8, up = new T.Vector3(0, 1, 0), fwd = new T.Vector3(s, (h(n, 0) - h(-n, 0)) / (2 * n), c).normalize(), left = new T.Vector3(c, (h(0, w) - h(0, -w)) / (2 * w), -s);
    left.addScaledVector(fwd, -left.dot(fwd)).normalize(); up.crossVectors(fwd, left); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(left, up, fwd)); g.position.set(q.x, num(q.y) ? q.y : (h(n, w) + h(n, -w) + h(-n, w) + h(-n, -w)) / 4 + .03, q.z); g.scale.setScalar(q.scale || 1);
  }

  // ---------------------------------------------------------------- the hour
  // Lit windows: a second skin over some of the set's window panes, drawn from the same sheet, where only the glass gives light.
  function litPanes(k, choose) {
    const { p, n, u } = k.pane, P = [], U = [], C = [], col = new T.Color();
    for (let i = 0; i + 18 <= p.length; i += 18) { const cu = floor(min(u[i / 3 * 2], u[i / 3 * 2 + 2], u[i / 3 * 2 + 4]) * 4 + .02), cv = floor((1 - max(u[i / 3 * 2 + 1], u[i / 3 * 2 + 3], u[i / 3 * 2 + 5])) * 4 + .02), cell = cv * 4 + cu; const x = (p[i] + p[i + 6]) / 2, y = (p[i + 1] + p[i + 7]) / 2, z = (p[i + 2] + p[i + 8]) / 2, c = choose(x, y, z, cell, n[i], n[i + 2]); if (!c) continue;
      col.set(c[0]).multiplyScalar(c[1]); for (let j = 0; j < 6; j++) { const a = i + j * 3, b = i / 3 * 2 + j * 2; P.push(p[a] + n[a] * .012, p[a + 1], p[a + 2] + n[a + 2] * .012); U.push(u[b], u[b + 1]); C.push(col.r, col.g, col.b); } }
    if (!P.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }
  const windowLight = sheet => { const m = new T.MeshBasicMaterial({ map: sheet.map, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); m.name = 'Lit windows';
    m.onBeforeCompile = sh => { sh.uniforms.uShine = { value: sheet.roughnessMap }; sh.fragmentShader = 'uniform sampler2D uShine;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'if ( texture2D( uShine, vUv ).g > .3 ) discard; diffuseColor.rgb *= .45 + 1.6 * texture2D( map, vUv ).rgb;'); }; m.customProgramCacheKey = () => 'bv-window'; return m; };

  function night(k, S, floorAt) {
    // look.js lights a scene by the hour its preset gives
    S._pre = { ...S._pre, tod: 'night', look: 'night' }; S.lookName = 'night';
    // the globes on their posts (SF.globe), and light from the four nearest; less from the one the van stands beside
    const at = k.lampAt.map(([x, z]) => [x, k.H(x, z) + 3.5, z]), ball = new T.InstancedMesh(new T.SphereGeometry(.262, 18, 12), new T.MeshBasicMaterial({ color: new T.Color(4.2, 3.3, 2.2) }), at.length), m = new T.Matrix4(); at.forEach((q, i) => ball.setMatrixAt(i, m.makeTranslation(...q)));
    ball.name = 'Lit globes'; ball.userData.keep = ball.userData.noContact = true; S.add(ball);
    const lamp = (x, y, z, col, i, d) => { const l = new T.PointLight(col, i, d, 1.7); l.position.set(x, y, z); S.add(l); return l; };
    for (const q of at.sort((a, b) => hypot(a[0] - 14, a[2]) - hypot(b[0] - 14, b[2])).slice(0, 4)) lamp(q[0], q[1] + .1, q[2], '#ffd3a0', hypot(q[0] - 27.7, q[2] - 3.65) < 4 ? 2.6 : 5.5, 24);
    lamp(15, 15, 5, '#a9b4cc', 1.3, 60);      // what the whole street gives back, on the sides turned from the lamps
    // the porch: a lantern hung under the arch, as in the film, and its light on the doors, the arch and the steps
    const y = floorAt(1.2, .49), s = new SF.Batch(), x = 1.05, z = .55; s.tint('#17130f'); s.bar([x, y + 2.95, z], [x, y + 3.75, z], .02); s.turn(x, z, [[.13, y + 2.88], [.05, y + 3.0], [0, y + 3.02]], 8); s.turn(x, z, [[0, y + 2.5], [.09, y + 2.52], [.1, y + 2.55]], 8); const iron = s.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), { name: 'Porch lantern' }); iron.userData.keep = true; S.add(iron);
    const flame = new T.Mesh(new T.CylinderGeometry(.115, .09, .33, 8), new T.MeshBasicMaterial({ color: new T.Color(5, 3.1, 1.4) })); flame.position.set(x, y + 2.71, z); flame.userData.keep = flame.userData.noContact = true; S.add(flame);
    lamp(x, y + 2.6, z, '#ffb268', 7, 13);
    // Lit rooms: a few along the streets by chance; in this house only what the film shows, a blind upstairs and one low in the south wall
    const own = k.B[20], near = (x, z) => x > own.box[0] - .6 && x < own.box[2] + .9 && z > own.box[1] - .9 && z < own.box[3] + .6;
    const g = litPanes(k, (x, y, z, cell, nx, nz) => { if (cell > 5) return null; if (near(x, z)) return cell === 2 && nx > .8 && y > 5 && z > -1.6 ? ['#e8c98c', .3] : cell === 4 && y < 5.6 && nx > .8 ? ['#ffb45e', .55] : nz > .8 && x > -5.6 && x < -1 && y < 5.5 ? ['#ff9a4a', .34] : null; const h = SF.hash(floor(x * 1.7) * 13 + floor(z * 1.7) * 7 + floor(y) * 3); return h < .2 ? [['#ffc47c', '#ffd9a4', '#ffb060', '#e6dcc0'][floor(h * 20)], .35 + h * 2.4] : null; });
    lamplit = g;
  }

  // ---------------------------------------------------------------- putting it together
  function build(k) {
    const S = k.S, E = layout, floorAt = floors(k), made = {}, cars = CARS.of(S); lamplit = null; night(k, S, floorAt);
    for (const [x, z, r] of E.clear || []) cars.list.forEach((e, i) => { if (hypot(e.m.elements[12] - x, e.m.elements[14] - z) < r) cars.hide(i); });
    for (const q of E.props || []) {
      if (!q || !q.id || !num(q.x) || !num(q.z)) { oops(`a prop needs an id, x and z (${q && q.id || '?'})`); continue; } if (!PROPS[q.type]) { oops(`no prop of type "${q.type}" (${q.id})`); continue; }
      const g = PROPS[q.type](k, q.options); g.name = q.id; park(k, g, q, floorAt); cars.add(g); made[q.id] = g; k.keep.push([q.x, q.z, 1.25, g.position.y + 2.3]);
      // it stands in for one of the parked cars, so it leaves the same shade on the road
      const b = new T.Mesh(new T.BoxGeometry(1.8, 1.5, 4.9), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); b.position.y = 1.1; b.castShadow = true; b.userData.keep = b.userData.noContact = true; g.add(b);
    }
    for (const [name, s0] of Object.entries(E.slots || {})) {
      if (!s0 || !s0.figure) continue; if (s0.mark && !MARKS[s0.mark]) { oops(`slot "${name}": no mark called "${s0.mark}"`); continue; } if (s0.in && !made[s0.in]) { oops(`slot "${name}": no prop called "${s0.in}"`); continue; }
      const s = { ...(s0.mark ? MARKS[s0.mark] : {}), ...s0 }; if (!num(s.x) || !num(s.z)) { oops(`slot "${name}" needs x and z, or a mark`); continue; }
      let f; try { f = s.figure(S, { ...s, name }); } catch (e) { oops(`slot "${name}": ${e.message}`); continue; } if (!f || !f.isObject3D) { oops(`slot "${name}": its figure is not a THREE.Object3D`); continue; }
      f.position.set(s.x, num(s.y) ? s.y : s.in ? 0 : floorAt(s.x, s.z), s.z); f.rotation.y = s.ry || 0; if (s.scale) f.scale.multiplyScalar(s.scale); (s.in ? made[s.in] : S.scene).add(f); S.staged = { ...S.staged, [name]: f };
    }
    const solid = k.solid; k.solid = (x, z) => solid(x, z) - (k.house(x, z) ? 0 : .8);      // the main camera is low, on a pavement that climbs
    // The camera, and the windows' sheet, are there only once the set is finished
    const v = E.views[EVENT.view] || E.views.main, c = innerWidth < innerHeight * .8 ? { ...v, ...v.tall } : v, up = q => [q[0], floorAt(q[0], q[2]) + q[1], q[2]], p = up(c.p), t = up(c.t), finish = k.finish;
    k.finish = () => { S.cam = { p, t, fov: c.fov }; k.eye = p; finish(); let w = null; S.scene.traverse(o => { if (o.name === 'Windows' && o.material) w = o.material; }); if (lamplit && w) { const o = new T.Mesh(lamplit, windowLight(w)); o.name = 'Lit windows'; o.userData.keep = o.userData.noContact = true; S.add(o); } };
  }

  const EVENT = (SF.events = SF.events || {}).buenavista = build;
  Object.assign(EVENT, { MARKS, LAYOUT, PROPS, view: 'main',
    set(o = {}) { const slots = { ...layout.slots }; for (const n in o.slots || {}) slots[n] = o.slots[n] && { ...slots[n], ...o.slots[n] }; layout = { ...layout, ...o, slots, views: { ...layout.views, ...o.views } }; return layout; } });
})();
