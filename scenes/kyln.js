// 616 | The Kyln (Guardians of the Galaxy, 2014): the Nova Corps' prison in space. This file is the PLACE; the escape is scenes/kyln-event.js.
// No pin and no entry in pages/data.js yet. It opens on dev/kyln.html.
//
// Files: core/prison-kit.js (cells, rails, machines, drones, gravity), kyln-yard.js (the yard, its tunnels, the watchtower), kyln-hull.js (the outside),
// kyln-event.js (empty places and the escape), and this one: light, views, and which side is drawn. Space and the way in: core/cosmos.js.
// ONE SPACE, in metres: the yard's block outside is the yard inside, so the camera flies from space over the bridge and through the tunnel without a cut.
//
// SOURCES are in docs/guardians-2014.md. From them: three levels built all the way round and carried on to thirty; tunnels lined with cells that lead to the
// yard; a four-storey watchtower in its middle; ring lights with nine lamps each; soft light from overhead with a green tint; a night lockdown, a red alarm;
// hovering guards with searchlights; a bridge that leads in.
// JUDGED: every size, the number of cells (48 a storey), four tunnels, the stairs, the control room, and the whole outside.
//
//   KYLN.layout = { moment: 'day' | 'lockdown' | 'escape', storeys: 30, drones: 7 }     before the scene is built         KYLN.event = false   the place alone
//   Once it is built: S.kyln = { tower, loose, slots, field, light(mode), layout }       light: 'day' | 'lockdown' | 'alarm'
window.KYLN = window.KYLN || {};
(() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, max, min, hypot } = Math, Y = KYLN_YARD, V = (x, y, z) => new T.Vector3(x, y, z), clamp = v => max(0, min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const LAYOUT = () => ({ moment: 'day', storeys: 30, drones: 7 });
  const VIEWS = {
    main: { name: 'The yard', p: [12.5, 5.2, 21.5], t: [-2, 13, -6], fov: 62, tall: { fov: 78, t: [-1, 16, -6] }, orbit: { az: [-1.2, 1.2], dist: [.25, 1.08], polar: [.9, 1.75] } },
    tower: { name: 'The control room', p: [.9, Y.ROOM + 1.72, 2.4], t: [-1, Y.ROOM + .2, -14], fov: 66, tall: { fov: 80 }, orbit: { dist: [.7, 1.02], polar: [1.1, 1.75] }, near: .1, camFloor: Y.ROOM + .6 },
    outside: { name: 'The station', p: [330, 150, 520], t: [-20, 30, -110], fov: 44, tall: { fov: 64 }, orbit: { dist: [.35, 2.4], polar: [.5, 2.3] }, camFloor: -9000 },
  };
  // the light of each hour: overhead lamp, light from all round, ring lights, haze
  const LIGHT = { day: { key: ['#dcecd6', 2.9], sky: '#b9cdbb', ground: '#3a392f', fill: .58, ring: ['#e6f2dc', 3.4], fog: '#5f6f64' }, lockdown: { key: ['#9db8c4', .7], sky: '#56707c', ground: '#20262a', fill: .5, ring: ['#a9c4d0', .7], fog: '#1c262b' }, alarm: { key: ['#ff6a4a', 1.15], sky: '#a8493a', ground: '#2c1a18', fill: .62, ring: ['#ff4a30', 2.6], fog: '#3a1915' } };
  const lite = () => LOOK.state.tier !== 'full';

  async function build(S) {
    const pause = SC._h.pause, few = lite(), L = { ...LAYOUT(), ...window.KYLN.layout }; S.key = 'kyln'; S.year = 2014; S.anchors = S.anchors || {}; S.noBatch = true; S.still = S.still ?? 9; S.stillFrom = S.still; S.near = .3; S.far = 9000;
    COSMOS.space(S, { seed: 14, light: false, sun: { at: [.7, .5, .6] }, nebula: [{ at: [-.7, .15, -1], size: 1.5, colour: '#e8b45c', colour2: '#8a6a34', density: 1, glow: .9, seed: 3 }, { at: [.8, -.3, -.7], size: 1.3, colour: '#7fb0b4', colour2: '#33606a', density: .9, glow: 1.2, seed: 8 }, { at: [.2, .5, 1], size: 1.4, colour: '#8fa8a0', colour2: '#3c5550', density: .8, seed: 5 }] }); const outEnv = S.scene.environment; await pause();
    S.lookOwn = S.skyOwn = true; S.exposure = 1; S._look = { name: 'kyln', soft: .06, blob: 0, glow: 0, env: 1, air: 0, ao: .95, bloom: [.34, 1.25], grade: { sat: 1.04, con: 1.06, gain: [1, 1, 1], lift: [.002, .004, .003] }, vig: .28 };
    const M = PRISON.materials({ paint: '#7f978c', trim: '#c9c6b2', lamp: '#f2e6b8', cool: '#9fe6c4' }); for (const m of [M.lamp, M.signal, M.cool]) m.userData.noShadow = true;
    const sun = K.lamp.far('fill', '#ffffff', 2.5); sun.castShadow = true; sun.shadow.mapSize.setScalar(few ? 1024 : 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; const all = K.lamp.round('fill', '#ffffff', '#444444', .8); S.add(sun, sun.target, all); S.sunLight = sun; S.hemiLight = all; S.sunSize = 90;
    S.scene.fog = new T.FogExp2('#5f6f64', 0); S.scene.background = new T.Color('#030405'); await pause();

    const yard = await Y.build(S, M, { lite: few, storeys: L.storeys, pause }), hull = await KYLN_HULL.build(S, M, { lite: few, top: yard.TOP, pause }); await pause();
    // ---------- what lies loose in the yard: cases, trays and cups, for gravity to take
    const R = K.rng(77), inside = [yard.group], loose = [], one = new T.Group(), bk = K.kit({ to: one, ...K.kit.baked }); PRISON.crate(bk, M, {}); bk.finish(one, true);
    const free = (x, z) => hypot(x, z) > 6.5 && hypot(x, z) < 22 && min(abs(x), abs(z)) > 2.4 && hypot(x - 12.5, z - 21.5) > 4;
    for (let i = 0, n = 0; i < 200 && n < 15; i++) { const x = (R() - .5) * 44, z = (R() - .5) * 44; if (!free(x, z)) continue; n++; const g = one.clone(); g.position.set(x, 0, z); g.rotation.y = R() * 6; g.scale.setScalar(.7 + .5 * R()); g.userData.keep = true; S.add(g); loose.push(g); inside.push(g); }
    for (const [g, n, y] of [[new T.BoxGeometry(.42, .03, .3), 46, .02], [new T.CylinderGeometry(.04, .035, .11, 10), 70, .06]]) { const m = new T.InstancedMesh(g, M.metal, n), e = new T.Matrix4(); for (let i = 0; i < n;) { const x = (R() - .5) * 44, z = (R() - .5) * 44; if (!free(x, z)) continue; m.setMatrixAt(i++, e.makeRotationY(R() * 6).setPosition(x, y, z)); } m.castShadow = m.receiveShadow = true; m.name = 'Trays and cups'; m.userData.keep = true; S.add(m); loose.push(m); inside.push(m); }

    // ---------- the hovering guards, each with its beam of light; the first one carries a real lamp
    const spin = (r, y, n, o = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2 + o; return [sin(a) * r, y + 2.4 * sin(a * 2 + o), cos(a) * r]; }), fly = PRISON.drones(S, M, { n: few ? min(4, L.drones) : L.drones, speed: 3.2, spread: 3.4, seed: 3, path: spin(16.5, 14, 9) }); inside.push(...fly.list);
    const cone = new T.ConeGeometry(2.1, 15, 20, 1, true).translate(0, -7.5, 0), beam = K.fx.shader('beam', { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { col: { value: new T.Color('#e4f0d4') }, k: { value: .16 } }, vertexShader: 'varying vec3 vN, vE; varying float vY; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vE = normalize(-p.xyz); vY = -position.y / 15.; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 col; uniform float k; varying vec3 vN, vE; varying float vY; void main() { float e = abs(dot(normalize(vN), normalize(vE))); gl_FragColor = vec4(col, k * smoothstep(.0, .95, e) * e * pow(clamp(1. - vY, 0., 1.), 1.4)); }' });   // brightest at the lamp and through its middle, gone before it ends
    for (const [i, d] of fly.list.entries()) { const b = new T.Mesh(cone, beam); b.position.set(0, -.2, .2); b.rotation.x = -.35 - .1 * (i % 3); b.renderOrder = 5; b.userData.noShadow = b.userData.noContact = true; b.frustumCulled = false; d.add(b); }
    const eye = K.lamp.spot('search', '#eaf6dc', 3.2, 40, .2, .5, 1.2), aim = V(0, 0, 0); S.add(eye, eye.target); S.up(t => { fly.update(t); fly.at(0, t, eye.position); aim.set(eye.position.x * .72 + 2 * sin(t * .4), 0, eye.position.z * .72 + 2 * cos(t * .3)); eye.target.position.copy(aim); });
    // haze under the ring lights: the air in there is used
    const puffs = []; for (let i = 0; i < (few ? 12 : 34); i++) { const a = R() * 6.28, r = 23 * Math.sqrt(R()), y = 16 + 62 * R(); puffs.push({ p: [sin(a) * r, y, cos(a) * r], s: 12 + 12 * R(), c: [.30, .36, .30], a: .035 + .03 * R(), heat: 0 }); } const haze = K.fx.billows(S, puffs, { name: 'Haze', relief: .1, order: 4 }); if (haze) inside.push(haze.isObject3D ? haze : haze.mesh || haze.group);
    for (const z of [38, 52]) { const l = K.lamp('work', '#efe6c4', 1.5, 22, 1.4); l.position.set(0, 5.4, z); S.add(l); }   // the tunnel to the bridge
    const pool = K.lamp('fill', '#ffe2a8', 1.1, 16, 1.5); pool.position.set(0, Y.ROOM + 2.8, 0); S.add(pool); await pause();

    // ---------- what the steel mirrors inside: dim walls with rows of lamps, bright from above
    let inEnv = outEnv; { const r = window.NYC?.renderer; if (r) { const sc = new T.Scene(), g = new T.PMREMGenerator(r), m = K.mat.shader({ side: T.BackSide, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec3 d; void main() { vec3 v = normalize( d ); vec3 c = mix( vec3( .10, .10, .085 ), vec3( .34, .40, .34 ), smoothstep( -.5, .9, v.y ) ); float row = step( .7, fract( v.y * 9. ) ) * step( .55, fract( atan( v.x, v.z ) * 7.6 ) ) * step( v.y, .8 ); c += row * vec3( .7, .66, .5 ) + smoothstep( .86, .95, v.y ) * vec3( 2.2, 2.5, 2.1 ); gl_FragColor = vec4( c, 1. ); }' }), b = new T.Mesh(new T.SphereGeometry(20, 32, 16), m); sc.add(b); const t = g.fromScene(sc, 0, .1, 100); inEnv = t.texture; S._sky = S._sky || { dispose: () => t.dispose(), env: () => S.scene.environment }; g.dispose(); m.dispose(); b.geometry.dispose(); } }

    // ---------- the hour, and inside and outside. Which side is drawn, and how it is lit, follow from where the camera is: nothing to switch, either way round
    let hour = LIGHT.day, was = -1; const col = new T.Color(), c2 = new T.Color(), outer = [hull.group], sunAt = V(.7, .5, .6).normalize(), dir = V(0, 0, 0);
    const within = p => { const a = abs(p.x), z = abs(p.z); return hypot(p.x, p.z) < 36.5 && p.y > -4 && p.y < yard.TOP + 4 || min(a, z) < 7 && max(a, z) < Y.END + 2 && p.y > -2 && p.y < 7.6; };
    const depth = p => !within(p) ? 0 : p.z > 38 && abs(p.x) < 7 ? ease((Y.END + 2 - p.z) / 22) : 1;   // 0 outside, 1 in the yard, between them in the tunnel to the bridge
    const paint = k => { was = k; sun.color.set('#fff1dc').lerp(col.set(hour.key[0]), k); sun.intensity = 3 + (hour.key[1] - 3) * k; dir.copy(sunAt).lerp(V(.16, 1, .12), k).normalize(); sun.target.position.set(0, 0, 0); sun.position.copy(dir).multiplyScalar(k > .5 ? 92 : 900); all.color.set('#6f7f98').lerp(col.set(hour.sky), k); all.groundColor.set('#3a2c1e').lerp(c2.set(hour.ground), k); all.intensity = .34 + (hour.fill - .34) * k; S.scene.fog.color.set(hour.fog); S.scene.fog.density = .0058 * k; S.scene.environment = k > .5 ? inEnv : outEnv; };
    S.cull = cam => { const p = cam.position, k = depth(p), near = k < 1 && p.z > 36 && p.z < 420 && abs(p.x) < 60 && p.y < 60; for (const o of inside) o.visible = k > 0 || near; for (const o of outer) o.visible = k < 1; eye.intensity = k > 0 || near ? 3.2 : 0; if (abs(k - was) > .004) paint(k); };
    const light = m => { hour = LIGHT[m] || LIGHT.day; yard.glow.color?.set(hour.ring[0]); yard.glow.emissive?.set(hour.ring[0]); yard.glow.emissiveIntensity = hour.ring[1]; paint(max(0, was)); };

    const tall = innerWidth < innerHeight * .8, v = { ...VIEWS.main, ...(tall && VIEWS.main.tall) }; S.cam = { p: [...v.p], t: [...v.t], fov: v.fov }; S.camPlanned = true; S.opening = false; S.swing = S.spin = 0; S.orbit = v.orbit; S.maxPolar = 1.75; S.camFloor = .5; S.shadowSpan = 34;
    const place = { tower: yard.tower, loose, light, layout: L }; light(L.moment === 'lockdown' ? 'lockdown' : 'day'); paint(1);
    const ev = window.KYLN_EVENT && window.KYLN.event !== false ? await KYLN_EVENT.lay(S, place, L.moment) : { slots: {}, field: null }; S.kyln = { ...place, ...ev };
    // from space, round the station, over the bridge and through its tunnel
    COSMOS.approach(S, { dur: 5, back: 2.6, path: [{ p: [1500, 760, 3300], t: [0, 40, -120], fov: 44 }, { p: [420, 190, 860], t: [0, 20, 40], fov: 48 }, { p: [16, 17, 250], t: [0, 5, 60], fov: 56 }, { p: [0, 4.6, 110], t: [0, 4.4, 30], fov: 60 }, { p: [0, 4.2, 52], t: [0, 6, 0], fov: 62 }] });
  }
  const view = id => { const v = VIEWS[id], tall = innerWidth < innerHeight * .8 && v.tall || {}; return { id, name: v.name, p: v.p, t: v.t, fov: v.fov, ...tall, orbit: v.orbit, maxPolar: v.orbit.polar[1], ...(v.near ? { near: v.near } : {}), ...(v.camFloor != null ? { camFloor: v.camFloor } : {}) }; };
  Object.assign(window.KYLN, { LAYOUT, VIEWS, views: Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [k, v.name])) });
  SC.kyln = { at: [0, 0], r: 2600, sky: 0, bare: true, away: true, beyond: true, via: 'jump', building: 'Building the Kyln', still: 9, build };
  SC.kyln.points = () => [{ id: '', name: VIEWS.main.name }, view('tower'), view('outside')];
})();
