// 616 | The Air Force One rescue (Iron Man 3, 2013). Eric Savin has blown a hole in the President's aircraft, and thirteen people are out in the air over the
// sea off Miami. They fall hand in hand, in the arch the film ends its rescue with. The suit that catches them, the Mark 42, is an empty slot
// (scenes/air-force-one-armor.js): until a model of it exists nothing stands in for it, and the two people at the top of the arch hold each other.
//
// Verified
//   thirteen people; the suit can carry four        https://www.slashfilm.com/1278184/mid-air-rescue-iron-man-3-best-action-scene-ever
//   Savin, in the Iron Patriot armor, blows the hole; Tony Stark is not in the suit he sends             the same page
//   where: over Miami (https://en.wikipedia.org/wiki/Iron_Man_3); South Florida was put under the skydivers by computer, with several layers of cloud, one of
//     which the camera passes through (https://www.awn.com/vfxworld/building-better-iron-man-3). A published still shows a bay, a wooded island and a long
//     bridge to a city (https://mculocationscout.com/2020/08/01/barrel-of-monkeys-rescue-mcu-location-scout): that is Biscayne Bay (which bridge, judged)
//   who: skydivers of the Red Bull team in business clothes (the AWN page); real ones over Oak Island, North Carolina, July and August 2012 (Wikipedia)
//   the first one caught is a woman the suit's voice calls Heather (https://www.yahoo.com/entertainment/watch-iron-man-3-closer-look-shellheads-dramatic-000000062.html and
//     https://www.scienceabc.com/humans/movies/scientific-accuracy-airplane-air-force-one-rescue-scene-iron-man-3.html). She is placement 1; nobody else is named
//   the chain is an arch with the suit at its top, people hand in hand down both sides, some of them upside down: published stills of the scene and of its wire rig
//     (the SlashFilm and ScienceABC pages). They are let go just over the water
// Press figure    30,000 feet (9,144 m) for the hole: The Verge (11 May 2013), AWN. No line of the film was found for it
// Assumption      December 2012. The film is set at Christmas; the year is counted by fans from "thirteen years" after New Year's Eve 1999. No official source confirms it
// Judged          the hour; the exact spot off the coast; who stands where in the arch, their looks and clothes in detail; how high the arch closes (2,600 m)
// Not as in the film
//   the aircraft: by the time the arch is whole it is far away. Here it comes down beside the people, so that one picture tells what happened. Its path is drawn, not flown
//   the film's chain has a few side branches and holds by the ankle; here it is one line, all by the hand
//   the towers of Miami are plain boxes at judged heights; the coast is the real one
// Unknown         which company clothes and ranks the passengers wear beyond the stills; what is behind the hole
//
// The people's fall is the still point of the scene: they stay near the origin, the sea comes up from below and the aircraft moves past. -z looks along bearing 300 (from the
// open sea at Miami). The scene's clock starts when the hole is blown: S.rescue.LOOP seconds, then again.
//   ?at=<seconds>  holds another moment    ?still=0  runs    dev/airforceone.html has every camera
//   S.rescue.people   the figures, in the order of PEOPLE    S.rescue.at(t)  puts everything where second t has it (no history is kept)
//   S.rescue.paths    core/flight.js paths of the aircraft and of the two armors
(() => {
  'use strict';
  const T = THREE, PI = Math.PI, RAD = PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = c => new T.Color(c), { sin, cos, min, max, floor, abs } = Math;
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, fr = v => v - floor(v);
  const LOOP = 134, HOLD = 117, HIGH = 9144, FALL = 56, AT = [25.727, -80.093], FACING = 300 * RAD, FULL = !window.LOOK || LOOK.state.tier === 'full', q = new URLSearchParams(location.search);
  const height = t => HIGH - FALL * max(0, t - 9 * (1 - Math.exp(-t / 9)));      // the first seconds at less than full speed
  // a point of the map in the scene's metres, and back: [lat, lon] -> [x, z]
  const KLAT = 110790, KLON = 111320 * cos(AT[0] * RAD), place = (lat, lon) => { const e = (lon - AT[1]) * KLON, n = (lat - AT[0]) * KLAT; return [e * cos(FACING) - n * sin(FACING), -(e * sin(FACING) + n * cos(FACING))]; };

  // ---------------------------------------------------------------- the falling people
  // One row a person, in the order the hands are joined, from the left end of the arch to the right end; the suit's place is between `7` and `1`.
  //   n        placement: 1 is caught first                    p       where in the arch, metres (their hips; tightened until every hand is held)
  //   turn     [yaw, lean, roll] in degrees: yaw 0 faces the main camera, lean forward, roll to their left; roll near 180 is upside down
  //   legs     [bent, spread, one before the other], 0 to 1    out     second they leave the hole         on      second they are holding on
  //   look     what they wear, for dress() below. The clothes are what the stills show: dark suits, a white blouse and dark skirt, a pale suit, shirt sleeves, a uniform
  const PEOPLE = [
    { n: 13, p: [-6.9, -2.3, .8], turn: [34, 38, 24], legs: [.75, .5, .4], out: 3.4, on: 108, look: { suit: '#262a33', skin: 1, hair: 'crew' } },
    { n: 11, p: [-5.9, -.9, 1.5], turn: [18, 16, 12], legs: [.35, .35, -.5], out: 2.9, on: 94, look: { suit: '#2d2f33', skin: 0, hair: 'side' } },
    { n: 9, p: [-4.9, .4, .9], turn: [-14, 28, 20], legs: [.9, .3, .3], out: 2.5, on: 80, look: { shirt: '#e4e6e6', skin: 2, hair: 'short', tie: '#5a2430' } },
    { n: 6, p: [-3.8, 1.6, 0], turn: [26, 12, 16], legs: [.25, .55, -.3], out: 1.7, on: 59, look: { suit: '#1f2430', skin: 4, hair: 'short' } },
    { n: 4, p: [-2.6, 2.5, -.6], turn: [8, 30, 26], legs: [.6, .25, .7], out: 1.2, on: 45, look: { suit: '#33353a', skin: 1, hair: 'side' } },
    { n: 7, p: [-1.0, 3.2, -.4], turn: [-20, 18, 8], legs: [.45, .4, -.4], out: 1.9, on: 66, look: { suit: '#222732', skin: 0, hair: 'swept' }, top: true },
    { n: 1, p: [.9, 3.2, 0], turn: [14, 14, -6], legs: [.5, .15, .35], out: .4, on: 24, look: { woman: true, blouse: '#eceae4', skirt: '#1c1e25', skin: 3, hair: 'long' }, top: true },
    { n: 2, p: [2.3, 2.6, .5], turn: [-24, 24, -22], legs: [.7, .45, .5], out: .7, on: 31, look: { suit: '#2a2d36', skin: 2, hair: 'crew' } },
    { n: 3, p: [3.5, 1.9, .2], turn: [10, 10, -14], legs: [.3, .5, -.6], out: .9, on: 38, look: { uniform: '#5d5a44', skin: 1, hair: 'crew' } },
    { n: 5, p: [4.6, .9, -.6], turn: [160, -20, 158], legs: [.5, .55, .5], out: 1.4, on: 52, look: { suit: '#24272e', skin: 4, hair: 'short' } },
    { n: 8, p: [5.6, -.2, -.2], turn: [-30, 34, -18], legs: [.85, .35, -.2], out: 2.2, on: 73, look: { suit: '#8f9298', skin: 0, hair: 'side' } },
    { n: 10, p: [6.5, -1.4, .7], turn: [-6, 20, -26], legs: [.4, .5, .6], out: 2.7, on: 87, look: { woman: true, jacket: '#2b2e3a', skin: 2, hair: 'bun' } },
    { n: 12, p: [7.4, -2.6, 1.4], turn: [-38, 44, -20], legs: [.8, .6, .3], out: 3.1, on: 101, look: { shirt: '#c9d3df', skin: 4, hair: 'swept', tie: '#26324f' } },
  ];
  const SKIN = ['#e7b990', '#d6956e', '#bf805d', '#dba27e', '#704634'], KNOWN = [...SKIN];

  // a figure of core/characters.js in the clothes of one row. Its cloth is dyed: the finish is copied and given another colour
  const dyed = new Map(), dye = (m, c) => { const k = m.uuid + c; if (!dyed.has(k)) { const n = m.clone(); if (m.defines) n.defines = { ...m.defines }; n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; n.color.set(c); dyed.set(k, K.shared(n)); } return dyed.get(k); };
  const paint = (f, map) => f.traverse(m => { const c = m.isMesh && m.material?.color && map['#' + m.material.color.getHexString()]; if (c) m.material = dye(m.material, c); });
  function dress(S, w, i) {
    const o = { pose: 'stand', hands: 'grip', face: ['fear', 'shout', 'surprise', 'pain', 'fear'][i % 5], phase: i, scale: (w.woman ? .93 : .955) + .012 * (i * 7 % 5), hair: w.hair, beard: '' }, base = w.woman ? { build: 'female', outfit: 'mj' } : w.uniform ? { build: 'average', outfit: 'uniform' } : w.shirt ? { build: ['average', 'heavy'][i % 2], outfit: 'mj' } : { build: ['average', 'slim', 'heavy'][i % 3], outfit: 'tailored' };
    if (w.skirt) o.skirt = { len: .5, color: w.skirt, hose: '#5b4238' };
    const f = CH.figure(S, 'civilian', 0, 0, { ...o, ...base }), map = Object.fromEntries(KNOWN.map(c => [c, SKIN[w.skin]])); map['#323541'] = w.suit; map['#645e48'] = w.uniform; map['#282b39'] = w.blouse || w.shirt || w.jacket; map['#161922'] = w.uniform ? '#4c4a3a' : w.suit || (w.skirt || '#1d2028'); paint(f, map); f.name = 'Falling ' + (i + 1); return f;
  }

  // The arch: the rows' places are pulled together until every pair of joined hands can meet, then each hand is given its meeting point.
  const REACH = .53, turned = ([y, l, r], out = new T.Quaternion()) => out.setFromEuler(new T.Euler(l * RAD, y * RAD, r * RAD, 'YXZ'));
  function join(B) {   // B: bodies along the line { p, q, sh: [shoulder -x, shoulder +x] from the hips, in the body's own frame }
    const w = (b, i, o = V()) => o.copy(b.sh[i]).applyQuaternion(b.q).add(b.p), a = V(), b = V();
    // which hand goes to which neighbour: the one that lies nearer
    B.forEach((k, i) => { const l = B[i - 1], r = B[i + 1], d = (j, o) => o ? w(k, j).distanceTo(o.p) : 0; k.left = d(0, l) + d(1, r) <= d(1, l) + d(0, r) ? 0 : 1; });
    for (let n = 0; n < 240; n++) for (let i = 0; i < B.length - 1; i++) { const x = B[i], y = B[i + 1]; w(x, 1 - x.left, a); w(y, y.left, b); const d = b.distanceTo(a), t = clamp(d, REACH * 1.55, REACH * (1.94 - (x.short || 0) - (y.short || 0))), u = b.sub(a).multiplyScalar((d - t) / d * .5); if (!x.fixed) x.p.add(u); if (!y.fixed) y.p.sub(u); }
    return B;
  }

  // ---------------------------------------------------------------- the sea and the coast, far below
  // Drawn behind the cloud as one picture for the whole view: each pixel finds where its line of sight meets the water. So nothing of it is too far away or
  // too flat for the depth buffer. The coast is data/airforceone/coast.webp (OpenStreetMap, tools/airforceone/coast.py)
  const BOX = [25.55, -80.45, 26.05, -80.0];
  async function sea(S) {
    const img = await K.picture('data/airforceone/coast.webp'), map = new T.Texture(img); map.wrapS = map.wrapT = T.ClampToEdgeWrapping; map.anisotropy = 8; map.needsUpdate = true; S.own?.(map);
    const U = v => ({ value: v }), u = { map: U(map), back: U(new T.Matrix4()), eye: U(V()), deep: U(0), ld: U(V(0, 1, 0)), sun: U(C('#fff')), top: U(C('#ccd')), mist: U(C('#ccd')), time: U(0), turn: U(new T.Vector4(cos(FACING), sin(FACING), 1 / KLON, 1 / KLAT)), at: U(new T.Vector4(AT[1], AT[0], 0, 0)), box: U(new T.Vector4(BOX[1], BOX[0], BOX[3] - BOX[1], BOX[2] - BOX[0])) };
    const m = K.mat.shader({ uniforms: u, depthTest: false, depthWrite: false, fog: false, extensions: { derivatives: true }, vertexShader: 'varying vec2 vU; void main() { vU = position.xy; gl_Position = vec4( position.xy, 1., 1. ); }',
      fragmentShader: `uniform sampler2D map; uniform mat4 back; uniform vec3 eye, ld, sun, top, mist; uniform float deep, time; uniform vec4 turn, at, box; varying vec2 vU;
        float h( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
        float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + 1. ), f.x ), f.y ); }
        float fb( vec2 p ) { return .5 * n2( p ) + .28 * n2( p * 2.1 + 7. ) + .15 * n2( p * 4.3 + 3. ) + .07 * n2( p * 8.9 ); }
        void main() {
          vec4 f = back * vec4( vU, 1., 1. ); vec3 d = normalize( f.xyz / f.w - eye ); if ( d.y > -.0004 ) discard;
          float t = ( eye.y + deep ) / - d.y; vec2 p = eye.xz + d.xz * t, en = vec2( p.x * turn.x - p.y * turn.y, - p.x * turn.y - p.y * turn.x );   // metres east and north
          vec2 uv = ( at.xy + en * turn.zw - box.xy ) / box.zw; vec4 c = texture2D( map, uv ); float px = t * .0012;
          float near1 = texture2D( map, uv, 4.5 ).r, near2 = texture2D( map, uv, 6.5 ).r, land = smoothstep( .35, .65, c.r ), way = c.g * step( uv.x, 1. );
          // water: blue where the Gulf Stream runs, green over the shelf, pale over the flats of the bay
          float east = en.x + 900. * ( fb( en * .0004 ) - .5 ) + en.y * .02, shelf = 1. - smoothstep( -2600., 2400., east ), sand = fb( en * vec2( .0011, .0007 ) + 4. ), swell = fb( en * .004 + time * .02 );
          vec3 wat = mix( vec3( .012, .058, .125 ), vec3( .022, .135, .185 ), shelf ); wat = mix( wat, vec3( .06, .235, .245 ), shelf * smoothstep( .42, .72, sand ) * .8 ); wat = mix( wat, vec3( .16, .30, .27 ), clamp( near1 * 1.1 + near2 * .35, 0., 1. ) * .75 ); wat *= .86 + .28 * swell;
          // land: streets and roofs, gardens between, sand along the open shore
          float g = fb( en * .0016 ), b = n2( en / 95. ), b2 = n2( en / 38. + 9. ), fade = 1. - smoothstep( 12., 60., px ); vec3 lnd = mix( vec3( .10, .135, .075 ), vec3( .33, .32, .30 ), clamp( .42 + ( b - .5 ) * .9 * fade + ( b2 - .5 ) * .7 * fade + ( g - .5 ) * 1.1, 0., 1. ) );
          float key = smoothstep( 5200., 3600., length( en - vec2( -6900., 100. ) ) ); lnd = mix( lnd, vec3( .075, .115, .055 ) * ( .8 + .5 * b2 ), key * smoothstep( .35, .6, g + .12 ) );
          float shore = smoothstep( .2, .5, c.r ) * ( 1. - smoothstep( .55, .9, c.r ) ); lnd = mix( lnd, vec3( .62, .57, .46 ), shore * smoothstep( -9500., -4500., en.x ) * .8 );
          vec3 lit = sun * .42 * ( .35 + .65 * max( ld.y, .1 ) / .7 ) + top * .62; vec3 col = mix( wat, lnd, land ); col = mix( col, vec3( .46, .45, .43 ), clamp( way * 1.3, 0., .85 ) );
          // the sky in the water, and the sun, broken by waves too small to see one by one
          vec2 r = vec2( fb( en * .021 + time * .11 ), fb( en * .021 + 40. - time * .09 ) ) - .5; vec3 nrm = normalize( vec3( r.x * .16, 1., r.y * .16 ) ), hv = normalize( ld - d ); float fres = .02 + .98 * pow( 1. - max( 0., dot( nrm, - d ) ), 5. ), calm = .75 + .5 * fb( en * vec2( .0007, .0021 ) );
          float gl = pow( max( 0., dot( nrm, hv ) ), 260. ) * 1.7 + pow( max( 0., dot( nrm, hv ) ), 38. ) * .16; vec3 water = col * lit + mix( top, mist, .6 ) * min( .55, fres ) * calm * .75 + sun * gl * calm; col = mix( water, col * lit, max( land, way ) );
          float far = 1. - exp( - pow( t / 78000., 1.3 ) ); gl_FragColor = vec4( mix( col, mist, clamp( far + .02, 0., 1. ) ), 1. );
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const o = new T.Mesh(new T.PlaneGeometry(2, 2), m); o.name = 'Sea and coast'; o.frustumCulled = false; o.renderOrder = -995; o.userData.keep = o.userData.noContact = true;
    o.onBeforeRender = (r, sc, cam) => { u.eye.value.setFromMatrixPosition(cam.matrixWorld); u.back.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); const k = S.skyMesh?.material.uniforms; if (k?.ambTop) { u.sun.value.copy(k.lc.value); u.top.value.copy(k.ambTop.value); u.mist.value.copy(k.mist.value); } if (S.sunLight) u.ld.value.copy(S.sunLight.position).sub(S.sunLight.target.position).normalize(); m.uniformsNeedUpdate = true; };
    S.add(o); return u;
  }
  // The towers of Miami as plain blocks, where the map has the districts; every height and place is judged
  function towers(S) {
    const R = K.rng(305), list = [], put = (lat, lon, n, ew, ns, h0, h1, w0, w1) => { for (let i = 0; i < n; i++) { const a = R() + R() - 1, b = R() * 2 - 1, [x, z] = place(lat + b * ns / KLAT, lon + a * ew / KLON), h = lerp(h0, h1, R() ** 2.2); list.push([x, z, lerp(w0, w1, R()), h, lerp(w0, w1, R()), R()]); } };
    put(25.7650, -80.1915, 90, 420, 1300, 70, 240, 28, 46); put(25.7770, -80.1885, 60, 520, 900, 60, 230, 30, 52); put(25.7950, -80.1885, 34, 330, 1100, 50, 170, 26, 44); put(25.7300, -80.2385, 26, 420, 900, 30, 90, 26, 44);   // Brickell, downtown, Edgewater, Coconut Grove
    put(25.8060, -80.1245, 60, 130, 3600, 30, 110, 26, 60); put(25.8700, -80.1210, 60, 140, 3800, 35, 130, 28, 60); put(25.7720, -80.1340, 26, 260, 700, 40, 140, 26, 44); put(25.6930, -80.1590, 24, 260, 1300, 25, 85, 26, 70);   // Miami Beach, Bal Harbour, South Beach, Key Biscayne
    const m = new T.InstancedMesh(K.kit.shape.cube, K.mat({ color: '#ffffff', roughness: .7, envMapIntensity: .6 }), list.length), M = new T.Matrix4(), Q = new T.Quaternion(), c = C(); list.forEach(([x, z, w, h, d, k], i) => { m.setMatrixAt(i, M.compose(V(x, h / 2, z), Q.setFromAxisAngle(V(0, 1, 0), -FACING + (k < .3 ? .1 : 0)), V(w, h, d))); m.setColorAt(i, c.set(['#b9bdbd', '#c9c6bc', '#8fa0ab', '#d4d2ca', '#7f8f9a'][floor(k * 5)])); });
    m.name = 'Towers of Miami'; m.frustumCulled = false; m.userData.keep = m.userData.noContact = true; m.castShadow = m.receiveShadow = false; S.add(m); return m;
  }

  // ---------------------------------------------------------------- the wind: everything loose streams the way the air goes
  // Strips of cloth (ties, jacket fronts and tails) in one draw. set(i, matrix) puts a strip's root at the matrix' origin, its length along +y
  function cloth(S, n) {
    const g = new T.PlaneGeometry(1, 1, 3, 9); g.translate(0, .5, 0); const u = { time: { value: 0 } }, m = K.mat({ color: '#ffffff', roughness: .92, side: T.DoubleSide });
    m.onBeforeCompile = s => { s.uniforms.time = u.time; s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float sd = instanceMatrix[ 3 ].x * 7. + instanceMatrix[ 3 ].z * 11. + instanceMatrix[ 1 ].y * 40., up = uv.y, ph = up * 7.5 - time * 27. + sd, bend = ( .16 * sin( ph ) + .07 * sin( ph * 1.9 + uv.x * 2.5 + sd ) ) * up; objectNormal = normalize( vec3( 0., - ( .16 * cos( ph ) * 7.5 * up + .16 * sin( ph ) ) * .8, 1. ) );`).replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.z += bend; transformed.x += .1 * up * sin( ph * .6 + 1. );`); }; m.customProgramCacheKey = () => 'afo-cloth';
    const o = new T.InstancedMesh(g, m, n); o.name = 'Loose cloth'; o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; o.userData.keep = o.userData.noContact = true; S.add(o); return { o, u };
  }

  // Paper and scraps that hang behind: around the people they go up past them, behind the aircraft they stream aft
  function scraps(S, parent, n, at, { colours, name, size, metal = 0 }) {
    const R = K.rng(77 + n), g = new T.PlaneGeometry(1, 1.4, size.sheet ? 4 : 1, size.sheet ? 4 : 3); if (size.sheet) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), rim = max(abs(x) / .5, abs(y) / .7) > .99 ? .62 + .55 * R() : 1; P.setXYZ(i, x * rim, y * rim, .3 * x * x + .22 * sin(y * 3 + x) + .08 * R()); } g.computeVertexNormals(); } else { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, .16 * sin(P.getY(i) * 2.6)); g.computeVertexNormals(); }
    const o = new T.InstancedMesh(g, K.mat({ color: '#ffffff', roughness: metal ? .5 : .85, metalness: metal, side: T.DoubleSide }), n), M = new T.Matrix4(), Q = new T.Quaternion(), A = V(), P = V(), Z = V(), c = C(), list = Array.from({ length: n }, () => ({ r: [R(), R(), R(), R(), R()], a: V(R() - .5, R() - .5, R() - .5).normalize(), s: lerp(size.a, size.b, R() ** 2.2), w: .4 + R() * .9 })); list.forEach((e, i) => o.setColorAt(i, c.set(colours[floor(e.r[4] * colours.length)]).multiplyScalar(.8 + .3 * e.r[3])));
    o.name = name; o.frustumCulled = false; o.castShadow = false; o.userData.keep = o.userData.noContact = true; (parent || S).add(o);
    return t => { list.forEach((e, i) => { const k = at(P, e.r, t); Z.set(e.s, e.s * (size.sheet ? .4 + e.w * .7 : 1), e.s).multiplyScalar(k); o.setMatrixAt(i, M.compose(P, Q.setFromAxisAngle(A.copy(e.a), e.r[3] * 6.3 + t * (3 + 9 * e.w)), Z)); }); o.instanceMatrix.needsUpdate = true; };
  }

  // ---------------------------------------------------------------- where to stand
  const cam = (p, t, fov) => ({ p, t, fov }), CAMS = { main: cam([-6.1, 2.2, 17.9], [.9, 2.5, 0], 53), tall: cam([-.6, 2.6, 31], [.2, 4.4, 0], 62) };
  const POINTS = [
    { id: '', name: 'The thirteen, hand in hand' },
    { id: 'hole', name: 'The hole in the side of Air Force One', site: true, craft: true, ...cam([26, -5.5, 33], [5, -.6, 14], 44) },
    { id: 'above', name: 'The chain from above, over Biscayne Bay', ...cam([10, 17, 15], [-.6, -1.5, -5], 52) },
    { id: 'first', name: 'The top of the arch', ...cam([.6, 1.9, 5.4], [0, 2.4, 0], 44) }, { id: 'left', name: 'The left arm', ...cam([-7, -2.6, 9], [-4.4, .2, 0], 44) }, { id: 'right', name: 'The right arm', ...cam([7.4, -2.6, 9], [4.8, .4, 0], 44) },
    { id: 'craft', name: 'The whole aircraft', craft: true, ...cam([62, 4, 40], [2, 1, 0], 46) }, { id: 'coast', name: 'The coast', ...cam([0, 6, 40], [0, -11, -40], 50) },
  ];

  async function build(S) {
    const hold = q.has('at') ? clamp(+q.get('at') || 0, 0, LOOP) : HOLD, pause = () => K.slice ? K.slice() : null, run = !K.still, clock = s => run ? (s + (q.has('at') ? hold : 0)) % LOOP : hold, shifted = e => ({ n: e.n, at: (o, i, t) => e.at(o, i, clock(t)) }); S.year = 2012; S.groundY = -height(HOLD); S.anchors = {}; LOOK.start(S, 'airForceOne', { size: 60, at: [0, 0, 0] }); S.near = .4; S.far = 60000; S.shadowSpan = 26;
    const water = await sea(S), city = towers(S), cloud = CLOUDSEA.make(S, { open: true, density: .06, depth: 340, scale: 1000, banks: .12, clear: 4500, reach: 60000, wind: [-9, 2] }); await pause();

    // ---------- the aircraft and its way: beside the people, going away from them slowly. See "Not as in the film"
    const craft = AIRFORCEONE.build(S, { hole: true, dirt: 1 }), fly = FLIGHT.path([{ t: 0, p: [-16, 9, -20] }, { t: 6, p: [-10, 24, -52] }, { t: 40, p: [2, 40, -120] }, { t: 90, p: [16, 46, -150] }, { t: HOLD, p: [21, 47, -158] }, { t: LOOP, p: [30, 58, -190] }]); craft.group.userData.dynamic = true; await pause();
    const HDG = -PI / 2 - .3, attitude = (t, e = new T.Euler()) => e.set(-.045 + .012 * sin(t * .31), HDG + .02 * sin(t * .17), -.13 + .03 * sin(t * .23 + 1), 'YXZ'), M = craft.group, local = (p, t, out = V()) => out.copy(p).applyEuler(attitude(t)).add(fly.at(t));
    // smoke from the hole: carried straight aft by the air, opening as it goes; thin wisps from the edge
    const few = FULL ? 1 : .55, H = craft.hole, RS = K.rng(5), stream = (n0, len, s0, s1, tone, pale, a, life, wide) => { const n = floor(n0 * few), E = Array.from({ length: n }, (_, i) => ({ u: (i + RS()) / n, x: RS() * 2 - 1, y: RS() * 2 - 1, s: .7 + RS() * .7, r: RS(), k: RS() * 4 | 0, c: .8 + RS() * .5 })); return { n, at(o, i, t) { const e = E[i], u = fr(e.u + t / life), z = u ** 1.25 * len, s = lerp(s0, s1, u ** .75), b = lerp(.7, wide, u); o.p[0] = H.p.x + .7 + 2.6 * (1 - Math.exp(-z / 9)) + e.x * b + .9 * sin(z * .11 - t * 2) * u; o.p[1] = H.p.y + e.y * b * .8 + z * .03 + .8 * sin(z * .08 - t * 1.6 + 1) * u; o.p[2] = H.p.z - 1.6 + e.r * 2.6 + z; o.s = s * e.s; o.c = lerp(tone, pale, u ** .8) * e.c; o.a = a * ss(0, .03, u) * (1 - ss(.45, 1, u)) * ss(0, 1.5, t); o.heat = 0; o.lit = .55 + .4 * e.y * .5 + .2; o.r = e.r + t * .05; o.tile = e.k; } }; };
    K.fx.billows.play(S, [stream(170, 170, 1.6, 15, .045, .3, .8, 3.4, 5.5), stream(50, 46, .9, 4.5, .02, .12, .85, 1.5, 2)].map(shifted), { parent: M, name: 'Smoke from the hole', order: 6 });
    const wreck = scraps(S, M, FULL ? 90 : 50, (P, r, t) => { const u = fr(r[0] + t * (.16 + .1 * r[3])), z = u * u * 90 + 1; P.set(H.p.x + .6 + 3 * (1 - Math.exp(-z / 8)) + (r[1] - .5) * (1 + z * .12), H.p.y + (r[2] - .6) * (2 + z * .13) - z * .03, H.p.z + z); return ss(0, .04, u) * (1 - ss(.85, 1, u)); }, { colours: ['#7d8287', '#54585c', '#26282b', '#8b8f92', '#3f6796', '#a7a28c', '#c4c7c8'], name: 'Debris', size: { a: .05, b: .8, sheet: true }, metal: .3 }); await pause();

    // ---------- the people
    const suit = await AFO_ARMOR.place(S, 'mark42'), patriot = await AFO_ARMOR.place(S, 'ironPatriot'), who = [], hips = V(), order = [...PEOPLE];
    for (const [i, r] of PEOPLE.entries()) {
      const f = dress(S, r.look, i), g = new T.Group(), rig = f.rig; g.name = 'Placement ' + r.n; S.add(g); f.position.set(0, 0, 0); f.updateMatrixWorld(true); rig.trunk.getWorldPosition(hips); const y = hips.y; f.position.y = -y; f.rotation.y = 0; g.add(f); g.updateMatrixWorld(true);
      const sh = rig.arms.map(a => a.shoulder.getWorldPosition(V())); who.push({ r, f, g, rig, k: f.scale.y, body: { p: V(...r.p), q: turned(r.turn), sh, short: r.look.woman ? .13 : 0 } }); await pause();
    }
    const line = who.map(w => w.body), gap = PEOPLE.findIndex(r => r.top) + 1;
    if (suit) line.splice(gap, 0, { p: V(0, 4.1, .1), q: turned([0, 62, 0]), sh: [V(-.22, .5, 0), V(.22, .5, 0)], fixed: true, suit: true });
    join(line); { const c = V(); for (const b of line) c.add(b.p); c.divideScalar(line.length); for (const b of line) b.p.sub(c).add(V(0, .6, 0)); }
    line.forEach((b, i) => { b.i = i; }); const pairs = line.slice(1).map((b, i) => [line[i], b]), secs = b => b.suit ? 0 : who.find(w => w.body === b).r.on;
    // the whole line gives and sways a little: a place's own shift, the same for a hand and the shoulder beside it
    const sway = (p, t, out) => out.set(.12 * sin(t * .9 + p.x * .35), .2 * sin(t * 1.25 + p.x * .55) + .07 * sin(t * 2.7 + p.x), .16 * sin(t * .8 + p.x * .4 + 2));
    // before they are held: out of the hole, tumbling, scattered below and beside the place they will have, each by a path of core/flight.js
    const RP = K.rng(13); for (const w of who) {
      const { r, body } = w, h0 = local(H.p, r.out), far = body.p.clone().multiplyScalar(2.1).add(V((RP() - .5) * 9, (RP() - .3) * 9 - 2, (RP() - .5) * 13)); w.spin = V(RP() - .5, RP() - .5, RP() - .5).normalize(); w.rate = 1.1 + RP() * 1.4; w.free = [V((RP() - .5) * .5, .1 + RP() * .3, .1), V((RP() - .5) * .5, .1 + RP() * .3, .1)];
      const mid = far.clone().lerp(body.p, .35).add(V(RP() * 3 - 1.5, RP() * 3 - 1.5, 2)); w.path = FLIGHT.path([{ t: r.out, p: h0.toArray() }, { t: r.out + 2.2, p: h0.clone().lerp(far, .42).add(V(-3, -1, 5)).toArray() }, { t: r.out + 6, p: far.toArray() }, { t: r.on - 5, p: mid.toArray() }, { t: r.on, p: body.p.toArray(), still: true }]);
    }
    const TIES = ['5a1d24', '1f3352', '3a3d44', '22252e'], worn = f => { let c = null, k = 9; f.traverse(m => { const i = m.isMesh && m.material?.color ? TIES.indexOf(m.material.color.getHexString()) : -1; if (i >= 0 && i < k) { k = i; c = '#' + TIES[i]; } }); return c; };   // the colour of the tie drawn on the shirt
    const tails = []; for (const w of who) { const l = w.r.look; if (l.suit) for (const [a, y, wd, ln] of [[-.5, .09, .17, .2], [.5, .09, .17, .2], [2.5, .07, .2, .24], [-2.5, .07, .2, .24]]) tails.push({ w, a, y, wd, ln, c: l.suit, out: .34 }); if (l.suit || l.tie || l.uniform) tails.push({ w, a: 0, y: .5, wd: .075, ln: .36, c: l.tie || worn(w.f) || '#3b3f45', out: .3, tie: true }); }
    const loose = cloth(S, tails.length); tails.forEach((e, i) => { loose.o.setColorAt(i, C(e.c)); const p = CH.surface(e.w.f, e.a, e.y, .012); e.p = p.isVector3 ? p.clone() : V(...p); });

    // ---------- the armors, when there are any
    const paths = { aircraft: fly }, chainTop = suit ? line[gap].p.clone() : V(0, 3.4, 0), byTurn = [...who].sort((a, b) => a.r.n - b.r.n);
    paths.mark42 = FLIGHT.path([{ t: 0, p: local(H.p, 0).toArray() }, { t: 7, p: local(H.p, 7).toArray() }, ...byTurn.slice(0, 1).map(w => ({ t: w.r.on - 4, p: w.path.at(w.r.on - 4).add(V(0, 1.4, 0)).toArray() })), { t: 27, p: chainTop.toArray() }, { t: LOOP, p: chainTop.toArray() }]);
    paths.ironPatriot = FLIGHT.path([{ t: -3, p: local(V(3.5, 0, -8), 0).toArray() }, { t: 0, p: local(V(16, 3, -16), 0).toArray() }, { t: 3, p: [120, 40, -260] }, { t: 7, p: [900, 160, -2200] }]);
    const flyers = []; if (suit) { const top = line[gap], f = FLIGHT.flier(S, suit.fig, { path: paths.mark42, jets: suit.jets, trail: false, light: { strength: 2, range: 24, wash: 0 }, face: [0, 1], pose: t => t > 27 ? { hover: .35, cruise: .65 } : null }); const own = FLIGHT.flames(S, { max: 8 }), sizes = f.nozzles.map(n => n.size); flyers.push(t => { const late = t > 27; f.nozzles.forEach((n, i) => { n.size = late ? 0 : sizes[i]; }); f.at(t); own.begin(t); if (late) { sway(top.p, t, SW); f.root.position.copy(top.p).add(SW); f.root.quaternion.copy(top.q); f.root.updateMatrixWorld(true); grasp(suit.fig.rig, top, t);
      f.nozzles.forEach((n, i) => { if (n.like === 'palm') return; n.on.getWorldPosition(P); D.copy(n.dir).transformDirection((n.from || n.on).matrixWorld); own.add(P, D, .8 * sizes[i], .13 * sizes[i], .75); }); } own.end(); }); }   // in the chain it lies as the arch has it, so its boot flames are set here; the palms hold hands and burn nothing
    if (patriot) { const f = FLIGHT.flier(S, patriot.fig, { path: paths.ironPatriot, jets: patriot.jets, light: false }); flyers.push(t => { f.show(t < 7); if (t < 7) f.at(t); }); }

    // ---------- everything, at second t
    const SW = V(), P = V(), D = V(), J = V(), X = V(), Y = V(), Z = V(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), M4 = new T.Matrix4(), UP = V(0, 1, 0), INV = new T.Matrix4(), E = new T.Euler();
    const shoulder = (b, i, t, out) => { out.copy(b.sh[i]).applyQuaternion(b.q).add(b.p); return out.add(sway(b.p, t, SW)); };
    // the suit's own arms: each hand goes to where it meets the hand of the person beside it, once that person is caught
    const grasp = (rig, b, t) => {
      if (!rig?.arms?.[0]?.reach) return; INV.copy(rig.trunk.matrixWorld).invert();
      for (const a of [0, 1]) { const mate = line[a === b.left ? b.i - 1 : b.i + 1]; if (!mate || t < secs(mate)) continue; shoulder(b, a, t, P); shoulder(mate, line.indexOf(mate) > b.i ? mate.left : 1 - mate.left, t, D); P.lerp(D, .5).applyMatrix4(INV); rig.arms[a].reach(P.x, P.y, P.z, (a ? 1 : -1) * .5, -.5, -.8); }
      rig.trunk.updateMatrixWorld(true);
    };
    function at(t) {
      const alt = height(t); water.deep.value = alt; water.time.value = t; city.position.y = -alt; cloud.set({ top: 1150 - alt }); cloud.update(t); M.position.copy(fly.at(t)); M.quaternion.setFromEuler(attitude(t, E)); M.updateMatrixWorld(true); wreck(t); papers(t); loose.u.time.value = t;
      for (const f of flyers) f(t);
      for (const w of who) {
        const { r, g, rig, body } = w, free = 1 - ss(r.on - 7, r.on, t), i = body.i; g.visible = t >= r.out; if (!g.visible) continue;
        w.path.at(t, g.position); g.position.addScaledVector(sway(body.p, t, SW), 1 - free); g.quaternion.copy(body.q).premultiply(Q2.setFromAxisAngle(w.spin, free * (r.on - t) * w.rate * .55)); g.updateMatrixWorld(true);
        const kick = sin(t * 2.1 + r.n * 1.7), [bent, wide, step] = r.legs, wild = free * .35; for (const s of [0, 1]) { const d = s ? 1 : -1, f = step * d; rig.legs[s].rotation.set(-.18 - .55 * f - .3 * bent + (.1 + wild) * kick * d, 0, d * (.08 + .34 * wide)); rig.knees[s].rotation.x = .3 + 1.15 * bent * (1 - .35 * f) + .12 * kick * d; rig.feet[s].rotation.x = .55; }
        rig.trunk.rotation.set(-.08 + .05 * sin(t * 1.3 + r.n), .12 * sin(t * .8 + r.n), .05 * kick); rig.head.rotation.set(-.24 + .12 * sin(t * 1.1 + r.n * 2), .3 * sin(t * .5 + r.n * 1.3), 0); rig.trunk.updateMatrixWorld(true); INV.copy(rig.trunk.matrixWorld).invert();
        for (const a of [0, 1]) {
          const mate = line[a === body.left ? i - 1 : i + 1], arm = rig.arms[a], s = a ? 1 : -1; J.set(s * (.62 + .06 * sin(t * 6 + r.n)), .78 + .1 * sin(t * 5.3 + a + r.n), .1);   // free: thrown up by the wind
          if (mate) { const when = max(r.on, secs(mate)), k = ss(when - 2.4, when, t); if (k > 0) { shoulder(body, a, t, P); shoulder(mate, line.indexOf(mate) > i ? mate.left : 1 - mate.left, t, D); P.lerp(D, .5); D.sub(P).normalize(); P.addScaledVector(D, r.look.woman ? .012 : -.045); P.applyMatrix4(INV); J.lerp(P, k); } }
          arm.wrist.bend = 0; arm.reach(J.x, J.y, J.z, s * .5, -.5, -.8);
        }
      }
      // loose cloth: the root on the body, the length along the wind, which blows up past everybody
      tails.forEach((e, i) => {
        const { w } = e; if (!w.g.visible) { loose.o.setMatrixAt(i, M4.makeScale(0, 0, 0)); return; } const T0 = w.rig.trunk; P.copy(e.p).applyMatrix4(T0.matrixWorld); T0.getWorldQuaternion(Q); Z.set(sin(e.a), 0, cos(e.a)).applyQuaternion(Q); X.set(cos(e.a), 0, -sin(e.a)).applyQuaternion(Q);
        Y.copy(UP).addScaledVector(Z, e.out + max(0, -Z.y) * .9); if (e.tie) { X.set(1, 0, 0).applyQuaternion(Q); Y.multiplyScalar(.55).addScaledVector(Z, .55).addScaledVector(X, (w.r.n % 2 ? 1 : -1) * (1.05 + .2 * sin(t * 1.7 + i))); }   // a tie goes off over a shoulder, clear of the face
        Y.normalize(); X.addScaledVector(Y, -X.dot(Y)); if (X.lengthSq() < .01) X.set(1, 0, 0).addScaledVector(Y, -Y.x); X.normalize(); Z.crossVectors(X, Y); loose.o.setMatrixAt(i, M4.makeBasis(X.multiplyScalar(e.wd * w.k), Y.multiplyScalar(e.ln * w.k), Z.multiplyScalar(e.ln * w.k)).setPosition(P));
      }); loose.o.instanceMatrix.needsUpdate = true;
    }
    // paper out of the hole that falls slower than they do: it goes up past them. And thin vapour, torn upward
    const papers = scraps(S, null, FULL ? 70 : 36, (P, r, t) => { const u = fr(r[0] + t * (.2 + .16 * r[3])); P.set((r[1] - .5) * 34 + 1.6 * sin(t * 2 + r[2] * 9), -22 + u * 48, 4 - r[2] * 34 + 1.2 * sin(t * 2.6 + r[1] * 9)); return ss(0, .08, u) * (1 - ss(.9, 1, u)) * ss(3, 9, t); }, { colours: ['#f1f0ea', '#e8e9ea', '#f4f3ee', '#d9d4c4'], name: 'Paper', size: { a: .16, b: .25 } });
    const VR = K.rng(21), wisp = { n: FULL ? 40 : 20 }, W = Array.from({ length: wisp.n }, () => [VR(), VR(), VR(), VR(), VR() * 4 | 0]); wisp.at = (o, i, t) => { const [a, b, c, d, k] = W[i], u = fr(a + t * (.11 + .05 * d)), near = i % 3 === 0; o.p[0] = (b - .5) * (near ? 40 : 110); o.p[1] = -60 + u * 130; o.p[2] = near ? -7 - c * 16 : -30 - c * 90; o.s = (near ? 5 : 15) * (.6 + d); o.c = 1; o.w = [.95, .98, 1.02]; o.a = (near ? .055 : .1) * sin(u * PI); o.heat = 0; o.lit = .9; o.r = d + .02 * t; o.tile = k; };
    // the loop ends and begins inside a cloud
    const veil = { n: 14, at(o, i, t) { const [a, b, c, d, k] = W[i % W.length], s = max(ss(LOOP - 4, LOOP - .8, t), 1 - ss(.4, 3.2, t)); o.p[0] = (a - .5) * 26; o.p[1] = 2 + (b - .5) * 26 + (t > 60 ? (t - LOOP) * 5 : t * 9); o.p[2] = 10 - c * 14; o.s = 24 + 8 * d; o.c = 1; o.w = [1, 1, 1]; o.a = s; o.heat = 0; o.lit = .8; o.r = d; o.tile = k; } };
    K.fx.billows.play(S, [shifted(wisp), ...(run ? [shifted(veil)] : [])], { name: 'Vapour', order: 7, near: true });
    S.up(s => at(clock(s))); at(hold); await pause();
    S.scene.children.forEach(o => { o.userData.noContact = true; });   // nothing here stands on ground: no contact shadows in the air

    const tall = innerWidth < innerHeight * .8, m = /^@(.+)/.exec(AFO.spot || ''), n = m && m[1].split(',').map(Number), spot = POINTS.find(p => p.id === AFO.spot && p.p); S.cam = n ? cam(n.slice(0, 3), n.slice(3, 6), n[6] || 45) : spot ? ride(spot, craft) : tall ? CAMS.tall : CAMS.main;
    S.camPlanned = true; S.still = .1; S.stillFrom = 0; S.swing = 0; S.spin = .12; S.maxPolar = PI * .86; S.camFloor = -400; S.orbit = { az: [-1.1, 1.1], dist: [.35, 2.6], polar: [.5, 2.4] };
    if (!run) { S.scene.updateMatrixWorld(true); SC._h.batchScene(S); }   // nobody moves in a still: the people are drawn together, each as finely as the camera set above shows them
    S.label('Air Force One', M.position.x, M.position.y + 9, M.position.z); S.craft = craft; S.rescue = { people: who.map(w => w.f), rows: PEOPLE, paths, at, line, LOOP, craft, slots: { mark42: suit, ironPatriot: patriot } };
  }
  // a camera given in the aircraft's own metres, where the aircraft is now
  const ride = (c, craft) => c.craft ? { ...c, p: craft.group.localToWorld(V(...c.p)).toArray(), t: craft.group.localToWorld(V(...c.t)).toArray() } : c;
  SC.airForceOne = { at: AT, r: 900, sky: 0, bare: true, away: true, building: 'Building Air Force One', build };
  SC.airForceOne.points = S => q.get('still') === '0' ? [] : POINTS.filter(p => !p.id || p.site).map(p => p.p ? ride(p, S.craft) : p);
  window.AFO = { spot: '', POINTS, PEOPLE, place, height };
})();
