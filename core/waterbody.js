// 616 | Open water that is pushed out of level, and what is thrown up off it. For a scene; core/hydro.js makes the bodies of water.
//   WATERBODY.falls(S, list, o)    sheets of falling water: [from, to, width] with both ends in metres
//   WATERBODY.spray(S, list, o)    thrown drops: { at, n, up, out, r, size } per burst
//   WATERBODY.swell(list)          -> h(x, z), foam(x, z): mounds, hollows and rings on open water
//   WATERBODY.surface(S, o)        a net of open water that takes the shape of a swell
//   WATERBODY.froth(mesh, o)       the foam that surface carries, drawn over its material
window.WATERBODY = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, abs, min, max, hypot, sqrt, exp, floor, ceil, atan2, round } = Math;
  const small = () => !!(window.LOOK && LOOK.state && LOOK.state.tier !== 'full');
  const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => hypot(...a), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

  // smooth, repeatable noise for the face of the water
  const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
  function noise(x, y, z) {
    const i = floor(x), j = floor(y), k = floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), L = (a, b, t) => a + (b - a) * t;
    return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
  }

  const RIPPLES = () => K.water.normals();   // the ripples of every water in the site (core/water.js)

  // ---------------------------------------------------------------- falling sheets, drops
  let streak = null;
  function streaks() {                                // long threads of white with gaps between them, opening out downwards
    if (streak) return streak; const W = 256, H = 512, R = K.rng(91), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
    for (let i = 0; i < 230; i++) { const x = R() * W, y = R() * H, l = 60 + 330 * R(), w = .6 + 2.6 * R() * R(), a = .1 + .5 * R(); for (const d of [0, -H]) for (const q of [0, W, -W]) { const G = g.createLinearGradient(0, y + d, 0, y + d + l); G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(.3, `rgba(255,255,255,${a})`); G.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = G; g.fillRect(x + q, y + d, w, l); } }
    const t = K.tex(c, true); t.wrapS = t.wrapT = T.RepeatWrapping; return streak = t;
  }
  function falls(S, list, o = {}) {
    const p = [], u = [], c = [], ix = [], R = K.rng(o.seed || 17);
    for (const [a, b, w, k = 1] of list) for (let q = 0; q < (small() ? 1 : 2); q++) {
      const n = 14, ang = R() * PI + q * 1.4, dx = cos(ang), dz = sin(ang), u0 = R() * 4, L = max(.1, a[1] - b[1]), base = p.length / 3;
      for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(a[0], b[0], sqrt(t)), y = lerp(a[1], b[1], t), z = lerp(a[2], b[2], sqrt(t)), W = w * (.75 + .7 * t), sway = sin(t * 5 + u0) * .12 * w * t; for (const s of [-.5, 0, .5]) { const bow = (s === 0 ? .2 : 0) * W; p.push(x + dx * (s * W + sway) - dz * bow, y, z + dz * (s * W + sway) + dx * bow); u.push(u0 + s * W / 3.4, -t * L / 9 - u0); const al = k * min(1, t * 9 + .25) * (1 - .45 * t); c.push(1, 1, 1, s ? al * .5 : al); } if (i) { const e = base + i * 3; for (const j of [0, 1]) ix.push(e + j - 3, e + j, e + j - 2, e + j - 2, e + j, e + j + 1); } }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); g.setIndex(ix); g.computeVertexNormals();
    const m = new T.Mesh(g, K.mat({ map: streaks(), vertexColors: true, color: o.col || '#e9f5f1', roughness: .5, transparent: true, opacity: o.alpha ?? .9, side: T.DoubleSide, depthWrite: false, emissive: o.glow || '#8a6a50', emissiveIntensity: .22, emissiveMap: streaks() })); m.name = 'Falling water'; m.userData.keep = true; m.renderOrder = 3; S.add(m); return m;
  }
  function spray(S, bursts, o = {}) {
    const R = K.rng(o.seed || 5), M = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), v = new T.Vector3(), P = new T.Vector3(), s = new T.Vector3(), all = [];
    for (const b of bursts) for (let i = 0, n = round(b.n * (small() ? .4 : 1)); i < n; i++) {
      const a = b.to != null ? b.to + (R() - .5) * (b.fan ?? 1) : R() * 2 * PI, r = (b.r || 1) * (.6 + .5 * R()), vy = (b.up || 8) * (.35 + .75 * R()), vo = (b.out || 4) * (.4 + .8 * R()), t = R() * vy / 9.81 * 1.75, x = b.at[0] + cos(a) * (r + vo * t), z = b.at[2] + sin(a) * (r + vo * t), y = b.at[1] + vy * t - 4.905 * t * t; if (y < (b.floor ?? -1.1)) continue;
      v.set(cos(a) * vo, vy - 9.81 * t, sin(a) * vo); const sp = v.length(); q.setFromUnitVectors(Y, v.normalize()); const z0 = (b.size || .08) * (.22 + .85 * R() ** 5 + .28 * R()); all.push(new T.Matrix4().compose(P.set(x, y, z), q, s.set(z0, z0 * (1.1 + sp * .11), z0)));
    }
    const k = K.kit({ tint: false, cull: false, cast: () => false, receive: () => false, each: m => { m.name = 'Drops'; m.userData.keep = true; } }), drop = new T.OctahedronGeometry(1, 0), wet = K.mat({ color: o.col || '#dcebe6', roughness: .2, metalness: .05, envMapIntensity: 1.6, transparent: true, opacity: .86 });
    for (const a of all) k.part(drop, wet, null, a); return k.finish({ add: m => S.add(m) }, false)[0] || new T.Group();
  }

  // ---------------------------------------------------------------- open water pushed out of level
  // Each: { x, z, r, h } a mound (or a hollow, h < 0); { x, z, ring, h, w, wave } waves running out from a ring; { x0, z0, x1, z1, r, h } a long one.
  function swell(list) {
    const D = (q, x, z) => { if (q.x1 == null) return hypot(x - q.x, z - q.z); const dx = q.x1 - q.x0, dz = q.z1 - q.z0, t = clamp(((x - q.x0) * dx + (z - q.z0) * dz) / (dx * dx + dz * dz), 0, 1); return hypot(x - q.x0 - dx * t, z - q.z0 - dz * t); };
    const h = (x, z) => { let y = 0; for (const q of list) { const d = D(q, x, z); if (q.ring != null) { const e = d - q.ring; if (abs(e) > q.w * 3) continue; y += q.h * exp(-(e * e) / (q.w * q.w)) * (q.wave ? cos(e / q.wave * 2 * PI + .5 * sin(atan2(z - q.z, x - q.x) * 5)) : 1); } else if (d < q.r * 3) y += q.h * exp(-(d * d) / (q.r * q.r)); } return y + .12 * noise(x * .32, 5, z * .32) * min(1, abs(y) * 2 + .25) + .3 * abs(y) * noise(x * .9, 1, z * .9) * .5; };
    const foam = (x, z) => { let f = 0; for (const q of list) if (q.foam) { const d = D(q, x, z), R = q.ring ?? 0, w = q.fw || q.w || q.r; f += q.foam * exp(-((d - R) ** 2) / (w * w)); } return f * (.55 + .75 * noise(x * .21, 9, z * .21) + .4 * noise(x * .8, 2, z * .8)); };
    return { h, foam };
  }
  // o: y level, at [x, z] the middle, r how far it reaches, shape (from swell), calm(x, z) 0..1 how much of the shape is let through (0 along a wall).
  // A round net, fine in the middle and wide at the rim, so one sheet serves the whole of a canal or a bay.
  // The water itself is K.water's (core/water.js): kind (canal), col, rough, and soft: the settings of K.water.soft where the
  // scene shows in it; without them it is the kind's own still water with the shared ripples.
  function surface(S, o) {
    const seg = small() ? 112 : 192, rings = small() ? 80 : 124, [cx, cz] = o.at, r0 = o.fine || .3, grow = ringGrow(o.r / r0, rings), p = [cx, 0, cz], f = [0], nm = [0, 1, 0], uv = [cx, cz], ix = [], H = (x, z) => { const k = o.calm ? o.calm(x, z) : 1; return k ? o.shape.h(x, z) * k : 0; };
    p[1] = o.y + H(cx, cz); let r = 0, d = r0;
    for (let j = 1; j <= rings; j++) { r += d; d *= grow; for (let i = 0; i < seg; i++) { const t = (i + j % 2 / 2) / seg * 2 * PI, x = cx + cos(t) * r, z = cz + sin(t) * r, y = H(x, z), a = H(x + .3, z) - H(x - .3, z), b = H(x, z + .3) - H(x, z - .3), l = hypot(a, .6, b), k = o.calm ? o.calm(x, z) : 1;
      p.push(x, o.y + y, z); uv.push(x, z); nm.push(-a / l, .6 / l, -b / l); f.push(clamp(o.shape.foam(x, z) * (.35 + .65 * k) + max(0, hypot(a, b) / .6 - .42) * .8, 0, 1.2));
      const q = 1 + (j - 1) * seg + i, q1 = 1 + (j - 1) * seg + (i + 1) % seg; if (j === 1) ix.push(0, q1, q); else { const u = q - seg, u1 = q1 - seg; j % 2 ? ix.push(u, u1, q, u1, q1, q) : ix.push(u, q1, q, u, u1, q1); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nm, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('foam', new T.Float32BufferAttribute(f, 1)); g.setIndex(ix); g.computeBoundingSphere();
    const m = K.water(S, { kind: o.kind || 'canal', geometry: g, lying: true, y: o.y, col: o.col || '#2f5a50', rough: o.rough ?? .16, rep: .11, scale: [.34, .34], drift: [.008, .004], soft: o.soft || undefined });
    m.name = 'Open water' + (o.soft ? ' mirror' : ''); m.userData.keep = true; return { mesh: m, h: (x, z) => o.y + H(x, z) };
  }
  // the growth from ring to ring that makes n of them, the first 1 wide, add up to `sum`
  function ringGrow(sum, n) { let a = 1.00001, b = 1.5; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; (m ** n - 1) / (m - 1) > sum ? b = m : a = m; } return a; }
  // The foam a surface carries, drawn over whatever material it ends up with (its own, or a mirror's), and its slopes given to that mirror.
  function froth(mesh, o = {}) {
    const m = mesh.material, prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '', n = RIPPLES();
    m.onBeforeCompile = function (sh, r) { if (prev) prev.call(this, sh, r); sh.uniforms.frN = { value: n };
      sh.vertexShader = 'attribute float foam; varying float frF; varying vec3 frN3, frW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfrF = foam; frN3 = normal; frW = position;');
      sh.fragmentShader = 'varying float frF; varying vec3 frN3, frW; uniform sampler2D frN;\n' + sh.fragmentShader.replace('vec2 s0 = slope(vGW.xz);', 'vec2 s0 = slope(vGW.xz) + frN3.xz / max(.2, frN3.y) * .9;')
        .replace('#include <output_fragment>', `{ vec2 a = texture2D(frN, frW.xz * .19).xy, b = texture2D(frN, frW.zx * .53 + a * .2).xy, c = texture2D(frN, frW.xz * 1.7).xy; float net = 1. - abs(a.x + b.y - 1.) * 5., bub = .5 + .5 * (c.x - .5) * 2.;
          float fine = texture2D(frN, frW.zx * .83 + b * .3).y - .5, p = clamp(net, 0., 1.) * .5 + bub * .3 + fine * .9 + .12, w = smoothstep(.98 - frF * .72, 1.3 - frF * .62, p) * step(.02, frF); outgoingLight = mix(outgoingLight, vec3(${(o.white || [.62, .6, .55]).join()}) * (.75 + .5 * bub), w * .92); }
        #include <output_fragment>`);
      // late: over the finished colour, for a water whose mirror is put on after this one and would cover the foam. dull: how much of the sun's own glint is left (a closed sky has none, and its mirror image has no white spot either)
      if (o.late) { const F = 'outgoingLight = mix(outgoingLight, vec3(', at = sh.fragmentShader.indexOf(F); if (at > 0) { const a = sh.fragmentShader.lastIndexOf('{ vec2 a = texture2D(frN', at), b = sh.fragmentShader.indexOf('}', at) + 1, foam = sh.fragmentShader.slice(a, b).replace(/outgoingLight/g, 'gl_FragColor.rgb'); sh.fragmentShader = (sh.fragmentShader.slice(0, a) + sh.fragmentShader.slice(b)).replace('#include <tonemapping_fragment>', foam + '\n#include <tonemapping_fragment>'); } }
      if (o.dull != null) { const d = o.dull.toFixed(3); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>\nreflectedLight.directSpecular *= ${d};\n#ifdef USE_CLEARCOAT\nclearcoatSpecular *= ${d};\n#endif`)
        .replace('#include <aomap_fragment>', '{ float hi = max(reflectedLight.indirectSpecular.r, max(reflectedLight.indirectSpecular.g, reflectedLight.indirectSpecular.b)); reflectedLight.indirectSpecular *= min(1., (.3 + .12 * log(1. + max(0., hi - .3))) / max(hi, 1e-4)); }\n#include <aomap_fragment>'); } };
    m.customProgramCacheKey = () => key + '-froth' + (o.late ? 'l' : '') + (o.dull ?? ''); m.needsUpdate = true;
  }
  return { falls, spray, swell, surface, froth };
})();
