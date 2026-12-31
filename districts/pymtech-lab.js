// 616 | Pym Technologies, inside: the vault where the Yellowjacket suit is kept, with the laboratory behind its window. Place only, no event in it.
//
// A round room of machined steel, true size in metres, meant to be seen from a person's height and from 15 mm. scenes/antman-pym.js puts the event in it;
// dev/antman-pym.html shows it alone (#room). The outside of the building is districts/pymtech.js and is never loaded with this file's rooms.
//
//   const L = PYMLAB.build(S, { lite, at: [0, 0, 0] })
//     L.group                 everything, in one group
//     L.anchors               name -> [x, y, z] in scene metres:
//                               lip      the far lip of the access tube, where someone 15 mm tall stands       bore     the middle of the tube's mouth
//                               stand    the floor inside the pod, for a suit 1.83 m tall facing +z (kept empty: see the slots of the event)
//                               door     the threshold, on the upper floor       window   the middle of the laboratory window       cap   the top of the pod
//     L.bore                  { r, depth }  radius and depth of the tube, metres
//     L.posts                 [{ x, z, r }]  the steel columns round the tube, for what climbs on them, from the middle of its mouth
//     L.power(k)              the lights of the pod, 0 to 1
//   PYMLAB.steel(o), .dark(o), .shell(o), .rubber(o)   the surfaces, for other parts of the building
//
// WHAT IS KNOWN of the film's vault, and where from
//   the pod      "a secure pod which was hermetically sealed and could only be accessed through an extremely thin tube protected with a laser grid", in "a high
//                security vault which opened with facial recognition" (Marvel Cinematic Universe Wiki, read through a search engine's extract: the site
//                refuses automated reading)
//   the tube     a still published by fxguide (https://www.fxguide.com/fxfeatured/ant-man-marvels-heist-film/, "The ants ready their attack"): a dull steel plate,
//                a round hole about five times as wide as Ant-Man is tall, its wall ground in fine upright lines and lit blue from inside, and round it
//                steel columns with bolted flanges
//   the walls    a frame of Cross at the glass: panels of small six-sided lights, white, all round him
//   the rooms    the designer Shepherd Frankel wanted the laboratories to look like a real one, "a high-tech lab from Intel" (Topless Robot, December 2015)
//                and ceilings of deep blue coffers with ring lamps stand in the still of the server room (fxguide)
// WHAT IS JUDGED: every measure, the plan, the walkway, the pod's own shape, the consoles, the laboratory behind the window. No plan of the set was found, and
//   nobody says where the vault was filmed. Nothing is traced from a frame.
//
// HOW IT HOLDS UP AT 15 MM. Edges are turned or rounded, never bare corners. The steel's grain is a small tile laid in real millimetres, and smears, dust and
// pits come from noise in world metres in eight steps from 12 cm to a tenth of a millimetre: each step fades out before it gets finer than a pixel, so the
// same material serves at five metres and at five millimetres.
window.PYMLAB = (() => {
  'use strict';
  const T = THREE, PI = Math.PI, { sin, cos, min, max, abs, floor, hypot, sqrt, atan2, asin } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  // the room: centre at the origin, the pod's floor at y = 0, the upper floor (the walkway) at UP, the door towards +z
  const R = 5.6, WELL = 2.95, UP = .9, TOP = 4.95, BAYS = 18, BAY = 2 * PI / BAYS;
  const CAP = 2.3, BORE = .035, DEPTH = .24, GLASS = .6;
  const LIT = new Set([2, 4, 9, 10, 11, 13, 15, 16]), WINDOW = [6, 7, 8];     // which bays are light panels; which three are the laboratory window. Bay 0 is the door, 9 is straight behind the pod

  // ---------------------------------------------------------------- surfaces
  // World-scale wear, in the shader: v is noise, w how much of a step is still wide enough to see.
  const NOISE = `
  float pyH( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
  // one grain to a cell, in some of them, each with its own place and size
  float pySpeck( vec2 p, float some ) { vec2 c = floor( p ), f = p - c; vec3 h = vec3( pyH( vec3( c, 1. ) ), pyH( vec3( c, 2. ) ), pyH( vec3( c, 3. ) ) );
    if ( h.z > some ) return 0.; float r = .06 + .2 * fract( h.z * 37. ); return 1. - smoothstep( r * .6, r, length( f - .3 - .4 * h.xy ) ); }
  float pyN( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
    return mix( mix( mix( pyH( i ), pyH( i + vec3( 1., 0., 0. ) ), f.x ), mix( pyH( i + vec3( 0., 1., 0. ) ), pyH( i + vec3( 1., 1., 0. ) ), f.x ), f.y ),
      mix( mix( pyH( i + vec3( 0., 0., 1. ) ), pyH( i + vec3( 1., 0., 1. ) ), f.x ), mix( pyH( i + vec3( 0., 1., 1. ) ), pyH( i + 1. ), f.x ), f.y ), f.z ); }`;
  // smear: how uneven the shine is; dust: pale dust on what faces up; pit: small dents (moulded plastic, cast metal); all 0 to 1
  function worn(m, { smear = .3, dust = 0, pit = 0 }) {
    if (lite()) return m;
    const was = m.onBeforeCompile; m.userData.keepEnv = true;
    m.onBeforeCompile = function (sh, r) {
      was?.call(this, sh, r);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 pyP; varying vec3 pyU;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          { vec4 pyW = vec4( transformed, 1. ); vec3 pyQ = objectNormal;
          #ifdef USE_INSTANCING
            pyW = instanceMatrix * pyW; pyQ = mat3( instanceMatrix ) * pyQ;
          #endif
          pyP = ( modelMatrix * pyW ).xyz; pyU = mat3( modelMatrix ) * pyQ; }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 pyP; varying vec3 pyU; float pyS, pyD, pyB;' + NOISE)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          { float px = max( length( dFdx( pyP ) ), length( dFdy( pyP ) ) ), f = 8., s = 0., g = 0., d = 0.;
            for ( int i = 0; i < 4; i ++ ) { float w = 1. - smoothstep( .2, .7, px * f ); if ( w > 0. ) { s += w * ( pyN( pyP * f + float( i ) * 7.3 ) - .5 ); g += w; } f *= 5.; }
            pyS = s / max( g, 1. ) * 2.;
            float up = smoothstep( .55, .95, normalize( pyU ).y ), wd = 1. - smoothstep( .2, .8, px * 1500. );
            float lay = pyN( pyP * 60. ) * .6 + pyN( pyP * 11. ) * .4, specks = 0.;
            if ( wd > 0. && up > 0. ) { specks = max( pySpeck( pyP.xz * 1500., .5 * lay ), .8 * pySpeck( pyP.xz * 4100. + 7., .7 * lay ) ); }
            pyD = ${dust.toFixed(3)} * up * mix( .1 + .12 * lay, .06 + .06 * lay + 2.6 * specks, wd );
            pyB = ${pit.toFixed(3)} * ( 1. - smoothstep( .15, .6, px * 1600. ) );
            roughnessFactor = clamp( roughnessFactor + ${smear.toFixed(3)} * pyS + pyD * .8, .04, 1. );
            diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .52, .5, .47 ), min( pyD, .8 ) ); }`)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - min( pyD, .9 );')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          ${pit ? `if ( pyB > .01 ) { vec3 q = pyP * 1600.; float h0 = pyN( q ), hx = pyN( q + dFdx( q ) ) - h0, hy = pyN( q + dFdy( q ) ) - h0;
            vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float dt = dot( sx, r1 );
            normal = normalize( abs( dt ) * normal - pyB * .00022 * sign( dt ) * ( hx * r1 + hy * r2 ) ); }` : ''}`);
    };
    m.customProgramCacheKey = () => `pym${smear}/${dust}/${pit}`; return m;
  }
  const lite = () => !!window.LOOK && LOOK.state.tier !== 'full';

  // Ground steel: fine lines along u, a tile 12 mm wide. Brightness, and the same lines as height.
  function grain() {
    const N = 512, c = document.createElement('canvas'); c.width = 64; c.height = N; const g = c.getContext('2d'), r = K.rng(41), im = g.createImageData(64, N), line = [];
    let v = .5; for (let y = 0; y < N; y++) { v += (r() - .5) * .9; v = v * .72 + .14; line.push(min(1, max(0, v + (r() < .035 ? (r() - .5) * .9 : 0)))); }
    for (let y = 0; y < N; y++) { let run = 0; for (let x = 0; x < 64; x++) { run = run * .9 + (r() - .5) * .05; const q = 150 + 90 * min(1, max(0, line[y] + run)); im.data.set([q, q, q, 255], (y * 64 + x) * 4); } }
    g.putImageData(im, 0, 0); const t = K.tex(c, true); t.encoding = T.LinearEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 16; return t;
  }
  // six-sided lights behind a punched steel sheet: 40 mm apart
  function comb() {
    const w = 64, h = 111, k = 4, c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#05070a'; g.fillRect(0, 0, 256, 256);
    const sx = 256 / k, sy = 256 / 4, hex = (x, y, r) => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + r * sin(i * PI / 3), y + r * cos(i * PI / 3) * (sy / (sx * .866))); g.closePath(); g.fill(); };
    for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = (i + (j & 1) / 2 + .25) * sx, y = (j + .5) * sy; g.fillStyle = '#8fb4cf'; hex(x, y, 25); g.fillStyle = '#e9f3fb'; hex(x, y, 22); }
    const t = K.tex(c, true); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 16; void w, h; return t;
  }

  // What the room gives back in polished metal: the light panels, the ring lamps, the dark walls, worked out for an eye at the pod's top.
  function mirror(bright = 1) {
    const W = 512, H = 256, d = new Uint16Array(W * H * 4), half = T.DataUtils.toHalfFloat, eye = CAP + .05, set = (i, r, g, b) => { d[i] = half(r * bright); d[i + 1] = half(g * bright); d[i + 2] = half(b * bright); d[i + 3] = half(1); };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const v = ((j + .5) / H - .5) * PI, u = ((i + .5) / W - .5) * 2 * PI, dx = cos(u) * cos(v), dz = sin(u) * cos(v), dy = sin(v), at = (j * W + i) * 4, side = hypot(dx, dz);
      const tw = R / max(side, 1e-4), y = eye + dy * tw;
      if (y > TOP) { const t = (TOP - eye) / dy, r = side * t; if (r < .3) set(at, .02, .025, .03); else if (abs(r - 1.75) < .16) set(at, 11, 12, 13); else { const q = abs((r * 1.3) % 1 - .5); set(at, .05 + .04 * q, .075 + .05 * q, .115 + .08 * q); } continue; }
      if (y < UP) { const t = (UP - eye) / dy, r = side * t; if (r > WELL || eye + dy * WELL / max(side, 1e-4) > 0) { set(at, .11, .125, .15); } else set(at, .05, .07, .1); continue; }
      const a = ((atan2(dx, dz) + 2 * PI) / BAY + .5) % BAYS, k = floor(a), x = (a - k - .5) * BAY * R, on = LIT.has(k) && abs(x) < .62 && y > 1.35 && y < 4.05;
      if (on) set(at, 3.3, 3.7, 4.2); else if (WINDOW.includes(k) && y > 1.75 && y < 3.9) set(at, .5, .62, .75); else if (abs(x) > .9 && y > 1.2 && y < 4.4) set(at, 1.6, 2.1, 2.8); else set(at, .06, .075, .1);
    }
    const t = new T.DataTexture(d, W, H, T.RGBAFormat, T.HalfFloatType); t.mapping = T.EquirectangularReflectionMapping; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return t;
  }

  // Blurred by roughness here, once, and not while a picture is being drawn (three.js would do it then, in the middle of a draw).
  function reflect(S) {
    const pic = mirror(.5), rd = window.NYC?.renderer; if (!rd) { S.own?.(pic); return pic; }
    const gen = new T.PMREMGenerator(rd), rt = gen.fromEquirectangular(pic); gen.dispose(); pic.dispose(); S.onDrop?.(() => rt.dispose()); return rt.texture;
  }

  let env = null, lines = null, cells = null;   // one set to a build
  const own = (o, w) => worn(K.mat({ envMap: env, vertexColors: false, ...o }), w);
  const steel = (o = {}) => own({ color: '#b9bec2', metalness: 1, roughness: .34, map: lines, bumpMap: lite() ? null : lines, bumpScale: .00004, ...o }, { smear: .07, dust: .22 });
  const dark = (o = {}) => own({ color: '#30353c', metalness: .85, roughness: .42, ...o }, { smear: .1, dust: .3 });
  const shell = (o = {}) => own({ color: '#c9ced2', metalness: 0, roughness: .42, envMapIntensity: .9, ...o }, { smear: .06, dust: .25, pit: .4 });
  const rubber = (o = {}) => own({ color: '#14161a', metalness: 0, roughness: .72, envMapIntensity: .8, ...o }, { smear: .15, dust: .5, pit: .8 });

  // ---------------------------------------------------------------- shapes
  // A turned part: P is its outline [radius, height] from the bottom outside round to the axis. Every corner is rounded by `e`. Texture in metres: grooves run round it.
  function turned(P, n = 64, e = .0008, flip = false) {
    const pts = [], q = P.map(p => new T.Vector2(...p));
    q.forEach((p, i) => { const a = q[i - 1], b = q[i + 1]; if (!a || !b || !e) return pts.push(p); const u = a.clone().sub(p), v = b.clone().sub(p), k = min(e, u.length() * .4, v.length() * .4), A = p.clone().addScaledVector(u.normalize(), k), B = p.clone().addScaledVector(v.normalize(), k);
      for (let j = 0; j <= 4; j++) { const t = j / 4; pts.push(new T.Vector2((1 - t) ** 2 * A.x + 2 * t * (1 - t) * p.x + t * t * B.x, (1 - t) ** 2 * A.y + 2 * t * (1 - t) * p.y + t * t * B.y)); } });
    const g = new T.LatheGeometry(pts, n), U = g.attributes.uv, m = pts.length; let L = 0; const len = pts.map((p, i) => (L += i ? p.distanceTo(pts[i - 1]) : 0)), rr = max(...P.map(p => p[0]));
    for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) U.setXY(i * m + j, i / n * 2 * PI * rr, len[j]);
    if (flip) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); }
    return g;
  }
  // A box with rounded edges, r in metres. Texture in metres along its longest side.
  function rounded(w, h, d, r = .004, k = 2) {
    r = min(r, w / 2.01, h / 2.01, d / 2.01); const n = 2 * k + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, S = [w, h, d], p = V(), q = V(), a = V();
    const lay = (t, s) => { const i = Math.round((t + .5) * n), c = s / 2 - r; return i <= k ? -c - r * (1 - i / k) : c + r * ((i - k - 1) / k); };
    for (let i = 0; i < P.count; i++) {
      p.set(lay(P.getX(i), w), lay(P.getY(i), h), lay(P.getZ(i), d)); q.set(min(max(p.x, r - w / 2), w / 2 - r), min(max(p.y, r - h / 2), h / 2 - r), min(max(p.z, r - d / 2), d / 2 - r)); a.copy(p).sub(q);
      if (a.lengthSq() < 1e-14) a.set(N.getX(i), N.getY(i), N.getZ(i)); a.normalize(); P.setXYZ(i, q.x + a.x * r, q.y + a.y * r, q.z + a.z * r); N.setXYZ(i, a.x, a.y, a.z);
      U.setXY(i, abs(a.x) > .7 ? q.z : q.x, abs(a.y) > .7 ? q.z : q.y);
    } void S; return g;
  }
  const tube = (pts, r, n = 40, m = 10) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, m);
  // a socket cap screw, 1 across the head, standing on y = 0
  const screw = () => K.kit.shape.own('pym-screw', () => {
    const parts = [turned([[.5, 0], [.5, .56], [.3, .6]], 28, .05), turned([[.3, .6], [.3, .22], [0, .22]], 6, 0)], n = parts.map(g => g.toNonIndexed()), out = new T.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) { const a = n.flatMap(g => [...g.attributes[k].array]); out.setAttribute(k, new T.Float32BufferAttribute(a, k === 'uv' ? 2 : 3)); } return out;
  });

  // A gatherer: parts by finish, each finish one mesh. put(finish, geometry, [x, y, z], [rx, ry, rz], size, colour)
  function gather(G) {
    const by = new Map(), many = new Map(), base = [new T.Matrix4()];
    const m4 = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => base[base.length - 1].clone().multiply(new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r, 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s)));
    return {
      put(m, g, p, r, s) { (by.get(m) || by.set(m, []).get(m)).push([g, m4(p, r, s)]); },
      copy(m, g, p, r, s) { let k = many.get(g); if (!k) many.set(g, k = new Map()); (k.get(m) || k.set(m, []).get(m)).push(m4(p, r, s)); },   // instances
      at(p, r, f) { base.push(m4(p, r)); f(); base.pop(); },
      done(shadow = m => !m.transparent && !m.userData.noShadow) {
        for (const [m, L] of by) {
          let n = 0; const items = L.map(([g, a]) => { const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(a); n += q.attributes.position.count; return q; }), out = new T.BufferGeometry();
          for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const A = new Float32Array(n * s); let i = 0; for (const g of items) { A.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(A, s)); }
          const o = new T.Mesh(out, m); o.castShadow = shadow(m); o.receiveShadow = !m.userData.noShadow; o.userData.noContact = true; o.name = m.name; G.add(o);
        }
        for (const [g, k] of many) for (const [m, L] of k) { const o = new T.InstancedMesh(g, m, L.length); L.forEach((a, i) => o.setMatrixAt(i, a)); o.castShadow = shadow(m); o.receiveShadow = true; o.userData.noContact = true; o.name = m.name; G.add(o); }
      },
    };
  }

  // ---------------------------------------------------------------- the vault
  function build(S, o = {}) {
    const small = o.lite ?? lite(), G = new T.Group(); G.name = 'Pym Technologies vault'; G.position.set(...(o.at || [0, 0, 0]));
    env = S.roomEnv = reflect(S); lines = grain(); cells = comb(); const tile = 1 / .012;
    lines.repeat.set(1 / .02, tile);
    const M = { steel: steel(), polish: steel({ roughness: .2, color: '#c6cace' }), plate: steel({ roughness: .44, color: '#8d9297' }), dark: dark(), black: rubber(), shell: shell(), blue: dark({ color: '#27303c', roughness: .5, metalness: .3 }),
      floor: own({ color: '#4a525b', roughness: .26, metalness: 0, envMapIntensity: .8 }, { smear: .06, dust: .1 }), well: own({ color: '#20252b', roughness: .46, metalness: .5 }, { smear: .1, dust: .2 }),
      comb: K.mat({ color: '#0a0d10', roughness: .5, metalness: .6, emissive: '#ffffff', emissiveMap: cells, emissiveIntensity: 1.5, envMap: env }), strip: K.emis('#cfe4ff', 5), ring: K.emis('#eaf4ff', 7), cyan: K.emis('#4fa8ff', 4), amber: K.emis('#ffb52a', 3), red: K.emis('#ff2b1c', 2.4) };
    for (const k in M) { M[k].name = 'vault ' + k; if (['comb', 'strip', 'ring', 'cyan', 'amber', 'red'].includes(k)) M[k].userData.noShadow = true; }
    const k = gather(G), ang = i => i * BAY, on = (i, r, y) => [r * sin(ang(i)), y, r * cos(ang(i))], face = i => [0, ang(i) + PI, 0];   // turned to the middle: local +z looks at the pod

    // floors: the walkway, its nosing with a line of light under it, the well
    k.put(M.floor, new T.RingGeometry(WELL, R + .3, 120, 1), [0, UP, 0], [-PI / 2, 0, 0]);
    k.put(M.steel, turned([[WELL + .12, UP + .004], [WELL, UP + .004], [WELL - .02, UP - .02], [WELL - .02, UP - .14], [WELL + .05, UP - .16]], 120, .008));
    k.put(M.cyan, new T.TorusGeometry(WELL + .03, .008, 6, 120), [0, UP - .165, 0], [PI / 2, 0, 0]);
    k.put(M.blue, turned([[WELL + .06, UP - .16], [WELL + .06, 0]], 120, 0)); k.put(M.well, new T.CircleGeometry(WELL + .1, 96), [0, 0, 0], [-PI / 2, 0, 0]);
    for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI; k.put(M.dark, rounded(.014, .012, 1.1, .003), [2.25 * sin(a), .004, 2.25 * cos(a)], [0, a, 0]); }
    for (const r of [1.68, 2.82]) k.put(M.steel, turned([[r + .03, 0], [r + .03, .012], [r - .03, .012], [r - .03, 0]], 96, .003));
    // steps down to the pod, on the door's side
    for (let i = 0; i < 4; i++) { const y = UP - (i + 1) * .18, z = WELL - .12 - i * .28; k.put(M.floor, rounded(1.7, .05, .32, .008), [0, y - .025, z]); k.put(M.blue, rounded(1.62, y - .05 || .01, .24, .004), [0, (y - .05) / 2, z]); k.put(M.cyan, rounded(1.6, .006, .006, .002), [0, y - .056, z - .15]); }
    // railing: posts, two rails, glass between, open at the steps
    { const n = 40, gap = .32, a0 = gap, a1 = 2 * PI - gap, P = [], Q = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([WELL * 1.02 * sin(a), UP + 1.02, WELL * 1.02 * cos(a)]); Q.push([WELL * 1.02 * sin(a), UP + .1, WELL * 1.02 * cos(a)]); if (i % 2 === 0) { k.put(M.steel, turned([[.034, 0], [.034, .01], [.016, .014], [.016, 1.0], [0, 1.0]], 20, .003), [WELL * 1.02 * sin(a), UP, WELL * 1.02 * cos(a)]); } }
      k.put(M.polish, tube(P, .021, 160, 12)); k.put(M.steel, tube(Q, .01, 160, 8));
      const g = new T.CylinderGeometry(WELL * 1.02, WELL * 1.02, .8, 120, 1, true, a0, a1 - a0); const pane = new T.Mesh(g, glass({ edge: .3, opacity: .02 })); pane.position.y = UP + .56; pane.renderOrder = 3; pane.userData.noContact = true; G.add(pane); }

    // walls, bay by bay. They and the ceiling throw no shadow: the lamps are inside them
    const all = k; { const k = gather(G);
    for (let i = 0; i < BAYS; i++) {
      // the rib between this bay and the next, with a slit of light
      const p = on(i + .5, R - .1, 0), r = [0, ang(i + .5) + PI, 0];
      k.at(p, r, () => { k.put(M.steel, rounded(.2, TOP - UP, .34, .012), [0, (TOP + UP) / 2, 0]); k.put(M.dark, rounded(.05, 3.3, .03, .004), [0, 2.85, .172]); k.put(M.strip, rounded(.016, 3.1, .02, .004), [0, 2.85, .182]); for (const y of [1.1, 4.62]) for (const x of [-.07, .07]) k.copy(M.dark, screw(), [x, y, .17], [PI / 2, 0, 0], .022); });
      if (WINDOW.includes(i)) continue;
      k.at(on(i, R, 0), face(i), () => {
        k.put(M.blue, rounded(1.86, TOP - UP, .08, .006), [0, (TOP + UP) / 2, -.08]);
        k.put(M.dark, rounded(1.72, .34, .16, .01), [0, UP + .2, .02]); for (let j = 0; j < 11; j++) k.put(M.black, rounded(.1, .2, .02, .004), [-.7 + j * .14, UP + .2, .1]);   // the vents at the foot
        k.put(M.shell, rounded(1.72, .44, .12, .012), [0, 4.55, .02]); k.put(M.dark, rounded(1.5, .03, .02, .004), [0, 4.42, .09]);
        if (i === 0) return door(k, M);
        if (LIT.has(i)) { const g = rounded(1.24, 2.7, .03, .004), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) / .24, u.getY(j) / .24); k.put(M.comb, g, [0, 2.72, 0]); for (const x of [-.68, .68]) k.put(M.steel, rounded(.07, 2.84, .09, .01), [x, 2.72, .01]); for (const y of [1.32, 4.12]) k.put(M.steel, rounded(1.43, .06, .09, .01), [0, y, .01]); }
        else plant(k, M, i);
      });
    }
    // ceiling: deep coffers, a wide ring lamp, small ring lamps, a cable tray all round
    k.put(M.blue, new T.CircleGeometry(R + .2, 72), [0, TOP + .32, 0], [PI / 2, 0, 0]);
    for (let i = -5; i <= 5; i++) for (const s of [0, 1]) { const q = i * 1.02, w = 2 * sqrt(max(0, R * R - q * q)); if (w > .4) k.put(M.dark, rounded(s ? .07 : w, .34, s ? w : .07, .006), [s ? q : 0, TOP + .16, s ? 0 : q]); }
    k.put(M.shell, turned([[1.54, TOP + .02], [1.54, TOP - .06], [1.58, TOP - .09], [1.92, TOP - .09], [1.96, TOP - .06], [1.96, TOP + .02]], 96, .01)); k.put(M.ring, turned([[1.61, TOP - .088], [1.61, TOP - .098], [1.89, TOP - .098], [1.89, TOP - .088]], 96, .003));
    for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * 2 * PI; k.put(M.strip, new T.TorusGeometry(.17, .022, 8, 40), [3.9 * sin(a), TOP + .02, 3.9 * cos(a)], [PI / 2, 0, 0]); }
    for (let j = 0; j < 7; j++) { const r = 4.92 + j * .035, P = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * 2 * PI; P.push([r * sin(a), TOP - .06 - .012 * sin(a * 9 + j * 2) + (j & 1) * .03, r * cos(a)]); } k.put(j % 3 === 1 ? M.blue : M.black, tube(P, .013, 180, 7)); }
    k.put(M.steel, turned([[4.85, TOP - .1], [5.2, TOP - .1], [5.2, TOP - .02], [5.19, TOP - .02], [5.19, TOP - .09], [4.86, TOP - .09], [4.86, TOP - .02], [4.85, TOP - .02], [4.85, TOP - .1]], 96, .002));

    laboratory(k, M, G); k.done(() => false); } void all;
    pod(k, M, G, small); const head = new T.Group(); head.name = 'The tube and its machine'; head.position.y = CAP; G.add(head); const k2 = gather(head), posts = turret(k2, M, small); k2.done();   // about its own origin: numbers of a tenth of a millimetre stay exact
     consoles(k, M, G);
    k.done(); S.add(G);
    const at = p => p.map((v, i) => v + (o.at || [0, 0, 0])[i]), glow = [M.cyan, G.userData.core].filter(Boolean), base = glow.map(m => m.emissiveIntensity);
    return { group: G, mat: M, env, bore: { r: BORE, depth: DEPTH }, posts, size: { R, WELL, UP, TOP, CAP, GLASS },
      anchors: { lip: at([0, CAP, -BORE - .0055]), bore: at([0, CAP, 0]), stand: at([0, .46, 0]), door: at([0, UP, R - .7]), window: at([(R - .1) * sin(ang(7)), 2.8, (R - .1) * cos(ang(7))]), cap: at([0, CAP, 0]) },
      power(q) { glow.forEach((m, i) => { m.emissiveIntensity = base[i] * q; }); } };
  }

  // Glass with a body: clear when looked through straight, bright and faintly green towards its edge.
  function glass({ edge = .8, opacity = .06, tint = '#bfe3dd', side = T.DoubleSide } = {}) {
    const m = K.mat({ color: tint, roughness: .03, metalness: 0, transparent: true, opacity, depthWrite: false, side, envMap: env, envMapIntensity: 1.1 }); m.name = 'vault glass'; m.userData.keepEnv = true;
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <output_fragment>', `
      { float fr = pow( 1. - abs( dot( normalize( vViewPosition ), normal ) ), 3. ); diffuseColor.a = clamp( opacity + ${edge.toFixed(2)} * fr + .16 * max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ), 0., .92 ); }
      #include <output_fragment>`); };
    m.customProgramCacheKey = () => 'pymglass' + edge; return m;
  }

  // The vault door seen from inside: a round plug in a square frame, a reader for the face beside it.
  function door(k, M) {
    k.put(M.dark, rounded(1.7, 3.3, .1, .02), [0, UP + 1.72, 0]);
    k.put(M.steel, turned([[.98, 0], [.98, .05], [.93, .09], [.86, .09], [.84, .07], [.2, .07], [.18, .11], [0, .11]], 96, .01), [0, UP + 1.5, .05], [PI / 2, 0, 0]);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; k.copy(M.dark, screw(), [.9 * sin(a), UP + 1.5 + .9 * cos(a), .13], [PI / 2, 0, 0], .05); }
    k.put(M.cyan, new T.TorusGeometry(.84, .008, 6, 90), [0, UP + 1.5, .125]); k.put(M.shell, rounded(.2, .32, .06, .012), [.72, UP + 2.95, .07]); k.put(M.amber, rounded(.1, .012, .01, .003), [.72, UP + 2.86, .1]);
  }
  // A bay of machinery: tanks, pipes, a cabinet with lamps.
  function plant(k, M, i) {
    const r = K.rng(i * 31 + 5); k.put(M.dark, rounded(1.72, 3.0, .04, .006), [0, 2.75, -.03]);
    if (i % 2) {
      for (const [x, q] of [[-.52, .19], [0, .24], [.55, .17]]) { k.put(M.steel, turned([[0, 0], [q * .7, .02], [q, .12], [q, 2.1], [q * .7, 2.22], [0, 2.24]], 40, .02), [x, 1.42, .24]); for (const y of [1.75, 3.2]) k.put(M.dark, turned([[q + .02, 0], [q + .02, .06], [q, .06], [q, 0]], 40, .004), [x, y, .24]); k.put(M.black, tube([[x, 3.6, .24], [x, 3.95, .24], [x + .12, 4.2, .12], [x + .12, 4.5, .1]], .028, 24, 10)); }
      k.put(M.amber, rounded(.05, .012, .012, .003), [0, 2.4, .49]);
    } else {
      k.put(M.shell, rounded(1.5, 2.5, .3, .02), [0, 2.6, .12]); for (let j = 0; j < 9; j++) { k.put(M.dark, rounded(1.34, .2, .02, .006), [0, 1.56 + j * .255, .275]); for (let q = 0; q < 12; q++) if (r() < .55) k.put(r() < .72 ? M.cyan : M.amber, rounded(.022, .007, .006, .002), [-.6 + q * .05 + (r() < .3 ? .55 : 0), 1.5 + j * .255 + (r() < .5 ? .05 : 0), .288]); }
      for (const x of [-.7, .7]) k.put(M.steel, rounded(.02, 2.3, .03, .006), [x, 2.6, .3]);
    }
  }

  // The pod: plinth, glass, the suit's empty stand, the cap with its machine.
  function pod(k, M, G, small) {
    k.put(M.shell, turned([[1.28, 0], [1.28, .1], [1.24, .14], [1.05, .14], [1.02, .17], [1.02, .3], [.98, .34], [.8, .36], [.78, .4], [.78, .44], [.52, .44], [.5, .46], [0, .46]], 120, .012));
    k.put(M.dark, turned([[1.285, .03], [1.285, .07], [1.27, .07]], 120, .003)); k.put(M.cyan, new T.TorusGeometry(1.03, .006, 6, 120), [0, .155, 0], [PI / 2, 0, 0]);
    k.put(M.steel, turned([[GLASS + .05, .44], [GLASS + .05, .5], [GLASS + .025, .52], [GLASS - .04, .52], [GLASS - .06, .5], [GLASS - .06, .46]], 120, .006));
    for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; k.copy(M.dark, screw(), [.72 * sin(a), .44, .72 * cos(a)], [0, a, 0], .026); }
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI; k.put(M.dark, rounded(.18, .05, .012, .005), [1.022 * sin(a), .235, 1.022 * cos(a)], [0, a, 0]); if (i % 3 === 1) k.put(M.amber, rounded(.05, .008, .006, .002), [1.03 * sin(a), .28, 1.03 * cos(a)], [0, a, 0]); }
    // the glass: outer and inner face, and the cut rims, which hold the light
    const lid = CAP - .27, n = small ? 64 : 128; for (const [r, side] of [[GLASS, T.FrontSide], [GLASS - .022, T.BackSide]]) { const w = new T.Mesh(new T.CylinderGeometry(r, r, lid - .5, n, 1, true), glass({ side, opacity: .012, edge: .42 })); w.position.y = (lid + .5) / 2; w.renderOrder = side === T.BackSide ? 1 : 2; w.userData.noContact = true; G.add(w); const back = new T.Mesh(w.geometry, glass({ side: side === T.FrontSide ? T.BackSide : T.FrontSide, opacity: .01, edge: .25 })); back.position.copy(w.position); back.renderOrder = 0; back.userData.noContact = true; G.add(back); }
    // three ribs that carry the cap, and its underside lamp
    for (const a of [PI / 3 + PI, -PI / 3 + PI, PI + PI]) { const x = (GLASS + .075) * sin(a), z = (GLASS + .075) * cos(a); if (cos(a) > .9) continue; k.put(M.steel, rounded(.06, lid - .4, .045, .008), [x, (lid + .5) / 2, z], [0, a, 0]); k.put(M.cyan, rounded(.006, lid - .8, .004, .001), [x + .024 * sin(a), (lid + .5) / 2, z + .024 * cos(a)], [0, a, 0]); }
    k.put(M.ring, new T.TorusGeometry(GLASS - .13, .014, 8, 90), [0, lid - .012, 0], [PI / 2, 0, 0]); k.put(M.ring, new T.TorusGeometry(GLASS - .12, .008, 6, 90), [0, .466, 0], [PI / 2, 0, 0]);
    // the stand: a spine with a yoke for the shoulders, a ring for the waist, two plates for the boots. It is made to be seen empty.
    k.put(M.polish, turned([[.2, .46], [.2, .474], [.16, .48], [.05, .485], [.036, .5], [.03, .56]], 64, .004), [0, 0, -.16]); k.put(M.steel, rounded(.052, 1.18, .034, .01), [0, 1.1, -.16]); k.put(M.dark, rounded(.02, 1.1, .04, .004), [0, 1.1, -.158]);
    for (const s of [-1, 1]) { k.put(M.polish, tube([[0, 1.66, -.16], [s * .1, 1.68, -.14], [s * .19, 1.66, -.07], [s * .22, 1.6, .03], [s * .2, 1.56, .08]], .011, 30, 12)); k.put(M.black, turned([[0, -.03], [.018, -.026], [.02, 0], [.018, .026], [0, .03]], 20, .004), [s * .2, 1.56, .08], [.5, 0, 0]);
      k.put(M.polish, tube([[0, 1.16, -.16], [s * .1, 1.16, -.13], [s * .165, 1.16, -.04], [s * .15, 1.16, .05]], .009, 30, 10)); k.put(M.black, rounded(.03, .07, .02, .008), [s * .15, 1.16, .05], [0, s * .5, 0]);
      k.put(M.dark, rounded(.11, .012, .28, .006), [s * .13, .472, .0]); k.put(M.amber, rounded(.07, .003, .004, .001), [s * .13, .479, .15]); k.put(M.polish, tube([[s * .03, .82, -.15], [s * .1, .82, -.12], [s * .13, .82, -.04]], .007, 20, 8)); }
    k.put(M.polish, turned([[.05, 0], [.055, .03], [.02, .036], [.016, .1]], 32, .004), [0, 1.69, -.15]);
    // a soft body of light inside
    const beam = new T.Mesh(new T.CylinderGeometry(GLASS - .15, GLASS - .1, lid - .5, 48, 1, true), K.mat.shader({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {}, vertexShader: 'varying vec3 n, v; varying float h; void main() { h = uv.y; n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4( position, 1. ); v = p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n, v; varying float h; void main() { float k = pow( abs( dot( normalize( n ), normalize( v ) ) ), 2.4 ); gl_FragColor = vec4( vec3( .55, .78, 1. ) * k * ( .05 + .11 * h * h ), 1. ); }' })); beam.position.y = (lid + .5) / 2; beam.renderOrder = 1; beam.userData.noContact = true; G.add(beam);
    // the cap: white shell, a steel band, a dark top plate with a raised collar in the middle
    k.put(M.shell, turned([[GLASS - .06, lid], [.74, lid], [.8, lid + .03], [.82, lid + .08], [.82, lid + .15], [.78, lid + .21], [.7, lid + .235]], 120, .014));
    k.put(M.steel, turned([[.823, lid + .09], [.828, lid + .1], [.828, lid + .13], [.823, lid + .14]], 120, .002)); k.put(M.steel, turned([[GLASS - .05, lid - .05], [GLASS + .04, lid - .05], [GLASS + .04, lid], [GLASS - .05, lid], [GLASS - .05, lid - .05]], 120, .006)); k.put(M.dark, turned([[GLASS - .06, lid + .001], [0, lid + .001]], 64, 0, true));
    k.put(M.dark, turned([[.7, lid + .235], [.69, lid + .245], [.2, lid + .25], [.196, CAP - .012], [.19, CAP - .006]], 120, .004)); for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; k.copy(M.steel, screw(), [.63 * sin(a), lid + .243, .63 * cos(a)], [0, a, 0], .02); }
    for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * 2 * PI; k.put(M.black, rounded(.1, .008, .28, .004), [.42 * sin(a), lid + .25, .42 * cos(a)], [0, a, 0]); }
    k.at([0, 0, 0], [0, 0, 0], () => { for (let i = 0; i < 5; i++) { const a = 1.9 + i * .62, x = sin(a), z = cos(a); k.put(M.black, tube([[.52 * x, lid + .24, .52 * z], [.5 * x, CAP + .1, .5 * z], [.36 * x, CAP + .42, .36 * z], [.2 * x, CAP + .8, .2 * z], [.19 * x, CAP + 1.4, .19 * z], [.2 * x, TOP + .3, .2 * z]], .016 + .004 * (i % 3), 60, 12)); k.put(M.steel, turned([[.034, 0], [.034, .02], [.026, .026], [.026, .05], [.021, .05]], 24, .002), [.52 * x, lid + .24, .52 * z]); } });
  }

  // The machine on the cap. This is the place seen from 15 mm: a plate with the tube's mouth in it, ringed by steel columns.
  function turret(k, M, small) {
    const n = small ? 72 : 180, y = 0, posts = [];
    // the collar plate, with a groove, a raised lip and the mouth of the tube
    k.put(M.plate, turned([[.19, y - .006], [.188, y - .0015], [.15, y - .0015], [.149, y - .003], [.146, y - .003], [.145, y], [.0585, y], [.0578, y - .0009], [.0562, y - .0009], [.0555, y], [BORE + .0032, y], [BORE + .0022, y + .0006], [BORE + .0006, y + .0006], [BORE, y - .0002]], n, .0004));
    { const g = turned([[BORE, y - .0002], [BORE, y - DEPTH]], n, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); k.put(M.steel, g); }                                                                       // (turned from the top down: its face looks inwards)
    k.put(M.cyan, turned([[BORE - .0002, y - .046], [BORE - .0002, y - .049]], n, 0)); k.put(M.cyan, turned([[BORE - .0002, y - .11], [BORE - .0002, y - .116]], n, 0)); k.put(M.cyan, new T.CircleGeometry(BORE * 1.2, 40), [0, y - DEPTH, 0], [-PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * PI; k.copy(M.dark, screw(), [.0665 * sin(a), y - .0004, .0665 * cos(a)], [0, a, 0], .0068); }
    // columns: two sizes, each with a flange and its screws at foot and head
    const H = .2, N = 9; for (let i = 0; i < N; i++) {
      const a = (i + .5) / N * 2 * PI, big = i % 3 !== 1, r = big ? .0185 : .011, x = .112 * sin(a), z = .112 * cos(a); posts.push({ x, z, r });
      k.put(big ? M.steel : M.polish, turned([[r * 1.5, 0], [r * 1.5, .006], [r * 1.42, .0072], [r * 1.12, .0072], [r * 1.1, .0088], [r, .0094], [r, H * .55], [r * .86, H * .56], [r * .86, H * .6], [r, H * .61], [r, H - .012], [r * 1.5, H - .01], [r * 1.5, H]], small ? 32 : 72, .0005), [x, y, z]);
      for (let j = 0; j < 6; j++) { const b = j / 6 * 2 * PI + a; k.copy(M.dark, screw(), [x + r * 1.3 * sin(b), y + .0071, z + r * 1.3 * cos(b)], [0, b, 0], big ? .0046 : .003); }
      if (!big) { k.put(M.black, turned([[r * 1.06, .06], [r * 1.12, .061], [r * 1.12, .074], [r * 1.06, .075]], 40, .0005), [x, y, z]); k.put(M.amber, turned([[r * 1.125, .066], [r * 1.125, .0675]], 40, 0), [x, y, z]); }
    }
    // thin lines between them: hoses with their unions, a sensor on a bracket
    for (let i = 0; i < 6; i++) { const a = (i + .16) / 6 * 2 * PI, q = .083 + .004 * (i % 2), x = q * sin(a), z = q * cos(a); k.put(M.black, tube([[x, y, z], [x * 1.02, y + .02, z * 1.02], [x * 1.12, y + .06, z * 1.12], [x * 1.3, y + .13, z * 1.3], [x * 1.3, y + H, z * 1.3]], .0021, 40, 10)); k.put(M.polish, turned([[.0042, 0], [.0042, .0032], [.0034, .0036], [.0034, .0066], [.0025, .007]], 6, .0003), [x, y - .0002, z]); }
    k.put(M.dark, rounded(.03, .012, .016, .0012), [-.052, y + .006, -.075], [0, .5, 0]); k.put(M.red, turned([[0, 0], [.0012, 0], [.0012, .0008], [0, .0012]], 16, .0002), [-.0465, y + .012, -.0735]); k.put(M.polish, tube([[-.045, y + .006, -.0705], [-.041, y + .006, -.064], [-.0385, y + .004, -.052], [-.0383, y - .001, -.044]], .0008, 24, 8));
    // the head plate they carry, and the shaft up to the ceiling
    k.put(M.steel, turned([[.05, H], [.15, H], [.156, H + .004], [.156, H + .03], [.15, H + .036], [.12, H + .04], [.115, H + .06], [.115, H + .5], [.13, H + .51], [.13, H + .55], [.1, H + .56], [.1, TOP - CAP + .3]], 96, .002), [0, y, 0]); k.put(M.dark, turned([[0, H - .001], [.05, H - .001]], 48, 0), [0, y, 0]);
    k.put(M.ring, turned([[.049, H - .0015], [.036, H - .0015]], 48, 0, true), [0, y, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; k.copy(M.dark, screw(), [.122 * sin(a), y + H + .039, .122 * cos(a)], [0, a, 0], .012); }
    return posts;
  }

  // Two desks on the walkway, turned to the pod, each with a pair of screens and a keyboard.
  function consoles(k, M, G) {
    const pic = K.surface.once('pym screen', () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; screens(c.getContext('2d')); const t = K.tex(c, true); t.anisotropy = 8; const m = K.mat({ color: '#020406', roughness: .2, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.3, envMap: env }); m.userData.noShadow = true; m.name = 'vault screen'; return m; });
    for (const i of [3.4, 14.6]) k.at([4.05 * sin(i * BAY), UP, 4.05 * cos(i * BAY)], [0, i * BAY + PI, 0], () => {
      k.put(M.shell, rounded(1.6, .05, .7, .014), [0, .76, 0]); k.put(M.dark, rounded(1.5, .06, .6, .01), [0, .71, 0]); for (const x of [-.68, .68]) k.put(M.steel, rounded(.07, .7, .5, .01), [x, .35, 0]); k.put(M.blue, rounded(1.3, .5, .03, .006), [0, .42, .22]);
      for (const x of [-.37, .37]) { k.put(M.dark, rounded(.66, .4, .03, .008), [x, 1.08, .12], [-.1, x * -.5, 0]); const s = new T.PlaneGeometry(.62, .355), u = s.attributes.uv; for (let j = 0; j < 4; j++) u.setX(j, u.getX(j) / 2 + (x > 0 ? .5 : 0)); k.put(pic, s, [x - .016 * sin(x * .5), 1.081, .103], [.1, PI + x * -.5, 0]); k.put(M.steel, rounded(.05, .16, .03, .006), [x, .84, .16]); }
      k.put(M.dark, rounded(.44, .016, .15, .005), [0, .793, -.16]); for (let a = 0; a < 15; a++) for (let b = 0; b < 5; b++) k.copy(M.black, KEY(), [-.202 + a * .0288, .801, -.216 + b * .028]);
      k.put(M.black, turned([[.03, 0], [.036, .008], [.03, .026], [0, .034]], 24, .004), [.34, .786, -.16], [0, 0, 0], [1, 1, 1.6]);
    });
    void G;
  }
  const KEY = () => K.kit.shape.own('pym-key', () => rounded(.0245, .009, .0235, .0024, 2));
  function screens(g) {
    g.fillStyle = '#04101c'; g.fillRect(0, 0, 1024, 512); const r = K.rng(8), line = (c, w) => { g.strokeStyle = c; g.lineWidth = w; };
    for (const x0 of [0, 512]) { line('#17466e', 1); for (let i = 1; i < 16; i++) { g.beginPath(); g.moveTo(x0 + i * 32, 0); g.lineTo(x0 + i * 32, 512); g.stroke(); } g.fillStyle = '#0c2c47'; g.fillRect(x0, 0, 512, 34); g.fillStyle = '#9fd4ff'; g.font = '600 20px Arial'; g.fillText(x0 ? 'POD 01   PRESSURE   SEAL' : 'YELLOWJACKET   CONTAINMENT', x0 + 14, 24); }
    line('#ffcf3a', 3); for (const q of [150, 110, 62]) { g.beginPath(); g.ellipse(180, 280, q, q, 0, 0, 7); g.stroke(); } g.fillStyle = '#ffcf3a'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.fillRect(180 + 110 * cos(a) - 6, 280 + 110 * sin(a) - 6, 12, 12); }
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 4 ? '#5fb4ff' : '#ffcf3a'; g.fillRect(366, 70 + i * 34, 30 + 96 * r(), 9); }
    for (let j = 0; j < 4; j++) { line(['#5fb4ff', '#8df0ff', '#ffcf3a', '#5fb4ff'][j], 2.5); g.beginPath(); for (let x = 0; x < 460; x += 4) g.lineTo(540 + x, 110 + j * 100 + 26 * sin(x * .03 * (j + 1)) * sin(x * .011 + j) + 5 * (r() - .5)); g.stroke(); }
  }

  // The laboratory behind the window: benches, instruments, racks, and three columns of the red particles at the back.
  function laboratory(k, M, G) {
    const mid = WINDOW[1], a = mid * BAY; k.at([(R - .1) * sin(a), 0, (R - .1) * cos(a)], [0, a, 0], () => {   // local +z leads out of the vault
      const W = 2 * (R - .1) * sin(1.5 * BAY), sag = (R - .1) * (1 - cos(1.5 * BAY)), z0 = -sag;
      for (const [y, h] of [[UP + .4, .84], [4.45, 1.02]]) k.put(M.shell, rounded(W - .2, h, .22, .02), [0, y, z0]);
      k.put(M.steel, rounded(W - .2, .06, .34, .01), [0, 1.76, z0]); k.put(M.steel, rounded(W - .2, .06, .34, .01), [0, 3.94, z0]); for (const x of [-W / 6, W / 6]) k.put(M.steel, rounded(.06, 2.2, .3, .01), [x, 2.85, z0]);
      const w = 9, d = 7, z1 = z0 + .2; k.put(M.floor, new T.PlaneGeometry(w, d), [0, UP, z1 + d / 2], [-PI / 2, 0, 0]); k.put(M.blue, new T.PlaneGeometry(w, d), [0, TOP, z1 + d / 2], [PI / 2, 0, 0]); k.put(M.blue, new T.PlaneGeometry(w, TOP - UP), [0, (TOP + UP) / 2, z1 + d], [0, PI, 0]); for (const s of [-1, 1]) k.put(M.blue, new T.PlaneGeometry(d, TOP - UP), [s * w / 2, (TOP + UP) / 2, z1 + d / 2], [0, -s * PI / 2, 0]);
      for (let i = 0; i < 4; i++) k.put(M.strip, rounded(6.4, .03, .09, .008), [0, TOP - .12, z1 + 1 + i * 1.6]);
      const r = K.rng(77); for (let i = 0; i < 2; i++) for (const x of [-2.1, 2.1]) { const z = z1 + 1.5 + i * 1.9; k.put(M.shell, rounded(2.6, .05, .8, .012), [x, UP + .92, z]); k.put(M.dark, rounded(2.4, .8, .6, .01), [x, UP + .46, z]); k.put(M.steel, rounded(2.5, .03, .3, .006), [x, UP + 1.42, z]); for (const q of [-1.2, 1.2]) k.put(M.steel, rounded(.03, .5, .03, .006), [x + q, UP + 1.17, z]);
        for (let j = 0; j < 6; j++) { const q = x - 1 + j * .4 + .1 * r(), t = r(); if (t < .4) { k.put(M.shell, rounded(.26, .22 + .2 * r(), .3, .02), [q, UP + 1.08, z - .1]); k.put(M.cyan, rounded(.1, .05, .01, .004), [q, UP + 1.14, z - .26]); } else if (t < .75) { const h = .14 + .16 * r(); k.put(M.polish, turned([[.05, 0], [.05, .02], [.02, .03], [.02, h], [.045, h + .02], [.045, h + .07], [0, h + .08]], 24, .004), [q, UP + .945, z - .08]); } else k.put(M.dark, rounded(.2, .16, .24, .01), [q, UP + 1.03, z - .06]); } }
      for (let i = 0; i < 6; i++) { const x = -3.6 + i * .72 + (i > 2 ? 3 : 0); k.put(M.dark, rounded(.62, 2.3, .8, .012), [x, UP + 1.15, z1 + d - .6]); for (let j = 0; j < 20; j++) for (let q = 0; q < 3; q++) if (r() < .5) k.put(r() < .8 ? M.cyan : M.amber, rounded(.05, .008, .006, .002), [x - .2 + q * .16, UP + .25 + j * .1, z1 + d - 1.005]); }
      const core = K.emis('#ff3322', 3.2); core.name = 'particles'; core.userData.noShadow = true; for (const x of [-.75, 0, .75]) { k.put(core, new T.CylinderGeometry(.13, .13, 1.5, 24), [x, UP + 1.45, z1 + d - 1.3]); for (const y of [.5, 2.24]) k.put(M.steel, turned([[.2, 0], [.2, .16], [.16, .2], [0, .2]], 32, .01), [x, UP + y - .02, z1 + d - 1.3]); }
      const pane = new T.Mesh(new T.PlaneGeometry(W - .2, 2.14), glass({ opacity: .03, edge: .4 })); pane.applyMatrix4(new T.Matrix4().makeRotationY(a).setPosition((R - .1) * sin(a) + z0 * sin(a), 2.85, (R - .1) * cos(a) + z0 * cos(a))); pane.renderOrder = -1; pane.userData.noContact = true; G.add(pane);
    });
  }

  return { build, steel, dark, shell, rubber, glass, worn, turned, rounded, tube, screw, gather, get env() { return env; } };
})();
