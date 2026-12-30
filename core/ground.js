// 616 | ground: what lies underfoot where it is not paving. One lawn for every scene.
//
//   K.ground.lawn(colour, { mow: [bearing, width], worn: 0..1, tile: metres, tint })   a material for mown grass: blades
//       in the picture and in the relief, no two square metres the same green, drier and barer in patches (worn).
//       Its uv are metres. On phones: the picture and the wide tints, no relief and no patches.
//   K.ground.grain(material, amount, size, relief, { far, steep })   grain near the eye on any ground (sand, a plaza), in world metres
//   K.ground.broad(material, amount, mow, lawn)   the wide tints alone, laid over any ground material
//   K.ground.turf(), K.ground.sod()               the pictures: rough grass (one tile), a lawn (picture and relief)
//   K.ground.scaled(texture, metres)              a copy of a picture, so many metres to a tile
//
// Grown in districts/dc.js, where the lawns were first good; Washington still asks for them with its own numbers.
(() => {
  const K = window.K, T = K.T, { rng, cv, tex, std } = K, PI = Math.PI, TAU = PI * 2;
  const q = new URLSearchParams(location.search), pin = q.get('look'), coarse = matchMedia('(pointer: coarse)').matches;
  const FULL = pin === 'full' || pin !== 'lite' && !(innerWidth < 760 || (coarse && Math.min(screen.width, screen.height) < 820));
  const cached = {}, once = (k, f) => cached[k] ??= f();
  const pair = (key, n, draw) => once(key, () => { const a = cv(n, n, () => {}), b = cv(n, n, () => {}); draw(a.getContext('2d'), b.getContext('2d'), n); return { map: K.shared(tex(a)), bumpMap: K.shared(tex(b, false)) }; });
  let sward, mottle;
  // Mown grass, 9 m to a tile: short blades in every direction, nothing large enough to be seen repeating.
  const turf = () => sward ??= K.shared(tex(cv(512, 512, g => {
    const R = rng(1791); g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, 512, 512); g.lineWidth = 1.3;
    for (let i = 0; i < 26000; i++) { const x = R() * 512, y = R() * 512, a = R() * 6.28, l = 3 + R() * 6, v = 178 + R() * 77 | 0; g.strokeStyle = `rgba(${v - 4},${v},${v - 22},.55)`; for (const u of x < 10 ? [0, 512] : x > 502 ? [0, -512] : [0]) for (const w of y < 10 ? [0, 512] : y > 502 ? [0, -512] : [0]) { g.beginPath(); g.moveTo(x + u, y + w); g.lineTo(x + u + Math.cos(a) * l, y + w + Math.sin(a) * l); g.stroke(); } }
  })));
  const sod = () => pair('sod', 1024, (g, b, n) => {
    const R = rng(1802); g.fillStyle = '#5c5a48'; g.fillRect(0, 0, n, n); b.fillStyle = '#202020'; b.fillRect(0, 0, n, n); g.lineCap = b.lineCap = 'round';
    for (let i = 0; i < 260; i++) { const x = R() * n, y = R() * n, q = 20 + R() * 70, k = g.createRadialGradient(x, y, 0, x, y, q), t = R() < .5 ? '46,46,30' : '150,136,96'; k.addColorStop(0, `rgba(${t},${.2 + R() * .3})`); k.addColorStop(1, `rgba(${t},0)`); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); }
    const N = 30000; for (let i = 0; i < N; i++) { const u = i / N, x = R() * n, y = R() * n, a = R() * TAU, l = 9 + R() * 17, v = 92 + u * 118 + R() * 46 | 0, dry = R() < .13, c = (R() - .5) * 9, w = 1.3 + R() * 1.3, dx = Math.cos(a) * l, dy = Math.sin(a) * l; g.strokeStyle = dry ? `rgb(${Math.min(255, v * 1.12) | 0},${v | 0},${v * .7 | 0})` : `rgb(${v * (.86 + R() * .1) | 0},${v},${v * .62 | 0})`; b.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = b.lineWidth = w;
      for (const ox of x < 30 ? [0, n] : x > n - 30 ? [0, -n] : [0]) for (const oy of y < 30 ? [0, n] : y > n - 30 ? [0, -n] : [0]) for (const e of [g, b]) { e.beginPath(); e.moveTo(x + ox, y + oy); e.quadraticCurveTo(x + ox + dx / 2 - dy / l * c, y + oy + dy / 2 + dx / l * c, x + ox + dx, y + oy + dy); e.stroke(); } }
  });
  // Smooth noise, four sizes of it in one tile.
  function noise() {
    return mottle ??= K.shared(tex(cv(256, 256, g => {
      const R = rng(38), im = g.createImageData(256, 256), L = [4, 9, 23, 51].map(n => ({ n, v: Float32Array.from({ length: n * n }, () => R()) }));
      for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++, i += 4) { let s = 0, w = 0; for (const { n, v } of L) { const a = x / 256 * n, b = y / 256 * n, p = a | 0, q = b | 0, u = a - p, t = b - q, e = u * u * (3 - 2 * u), f = t * t * (3 - 2 * t), r = (p + 1) % n, c = (q + 1) % n, k = 1 / Math.sqrt(n); s += k * ((v[q * n + p] * (1 - e) + v[q * n + r] * e) * (1 - f) + (v[c * n + p] * (1 - e) + v[c * n + r] * e) * f); w += k; } im.data[i] = im.data[i + 1] = im.data[i + 2] = 255 * s / w; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0);
    }), false));
  }
  // A tint laid over kilometres and one over tens of metres, multiplied into any ground surface: no lawn or block is one flat colour.
  function broad(mat, amount, mow, lawn) {   // mow: [bearing, width] of the mower's stripes
    noise();
    mat.onBeforeCompile = sh => {
      sh.uniforms.dcTint = { value: mottle }; sh.vertexShader = 'varying vec2 dcP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndcP = (modelMatrix * vec4(transformed, 1.)).xz;');
      sh.fragmentShader = 'varying vec2 dcP; uniform sampler2D dcTint;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float dcT = .55 * texture2D(dcTint, dcP / 830.).r + .45 * texture2D(dcTint, dcP.yx / 97.).r; diffuseColor.rgb *= 1. + ${amount.toFixed(2)} * (dcT - .5) * vec3(1.15, 1., .8);${lawn != null ? ` { float a = texture2D(dcTint, dcP / 31.).r, b = texture2D(dcTint, dcP.yx / 8.7).g, c = texture2D(dcTint, dcP / 1.9).b, w = a * .5 + b * .32 + c * .18, l = dot(diffuseColor.rgb, vec3(.33));
          vec3 far = texture2D(map, vUv * .173 + .37).rgb; diffuseColor.rgb *= .62 + .9 * far.g; diffuseColor.rgb *= mix(vec3(.72, .8, .74), vec3(1.2, 1.12, 1.), smoothstep(.36, .62, w));
          float dry = smoothstep(${(.66 - lawn * .2).toFixed(3)}, ${(.76 - lawn * .2).toFixed(3)}, w), bare = smoothstep(${(.78 - lawn * .22).toFixed(3)}, ${(.84 - lawn * .22).toFixed(3)}, w + (c - .5) * .12); diffuseColor.rgb = mix(diffuseColor.rgb, l * vec3(1.62, 1.3, .74), dry * .8); diffuseColor.rgb = mix(diffuseColor.rgb, (.45 + l * 1.4) * vec3(.33, .25, .155), bare * .85); }` : ''}${mow ? ` diffuseColor.rgb *= 1. + .055 * smoothstep(-.12, .12, sin(dot(dcP, vec2(${Math.cos(mow[0]).toFixed(4)}, ${Math.sin(mow[0]).toFixed(4)})) * ${(PI / mow[1]).toFixed(4)})) - .0275;` : ''}`);
    };
    mat.customProgramCacheKey = () => 'dc-broad' + amount + (mow || '') + ' ' + lawn;
    return mat;
  }
  const scaled = (t, m) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(1 / m, 1 / m); return c; };

  // Grain near the eye, on any ground material: sand, a plaza, a field. Lighter and darker specks a hand, a foot and a
  // stride across, in the world's own metres (no uv needed), gone by 50 m, where the surface's own picture is enough.
  // amount: how strong; size: metres across the largest; relief: the same grain in the light (not on phones).
  // o.far: metres at which it has faded (50); o.steep: on slopes too (a bank, a bluff), not only level ground.
  function grain(mat, amount = .3, size = .9, relief = .5, o = {}) {
    const far = o.far || 50, tint = noise(), prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
    mat.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      sh.uniforms.gndGrain = { value: tint };
      sh.vertexShader = 'varying vec3 gndP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ngndP = vec3((modelMatrix * vec4(transformed, 1.)).xz, normalize(mat3(modelMatrix) * normal).y);');
      sh.fragmentShader = `varying vec3 gndP; uniform sampler2D gndGrain;
        // three sizes, each turned its own way and from its own channel, so neither the picture's edge nor its lattice lines up into a weave
        float gndG( vec2 p ) { vec2 q = mat2( .8, -.6, .6, .8 ) * p, r = mat2( .33, -.944, .944, .33 ) * p;
          return clamp( ( texture2D( gndGrain, p / ${(size * 7.3).toFixed(3)} ).r * .4 + texture2D( gndGrain, q / ${(size * 2.9).toFixed(3)} + .37 ).g * .33 + texture2D( gndGrain, r / ${(size * 1.21).toFixed(3)} + .71 ).b * .27 - .5 ) * 2.4 + .5, 0., 1. ); }
        ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float gndK = ( 1. - smoothstep( ${far > 50 ? '30.' : '5.'}, ${far.toFixed(1)}, length( vViewPosition ) ) ) * smoothstep( ${o.steep ? '.05, .3' : '.5, .85'}, gndP.z ), gndV = gndG( gndP.xy );   // level ground only, unless told
        diffuseColor.rgb *= 1. + ${(amount * 2).toFixed(3)} * gndK * ( gndV - .5 );`);
      if (FULL && relief) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float gndR = gndK * ( 1. - smoothstep( ${(far * .08).toFixed(1)}, ${(far * .36).toFixed(1)}, length( vViewPosition ) ) );   // the relief goes first: far off it would only glitter
          vec2 gd = vec2( gndG( gndP.xy + vec2( ${(size * .012).toFixed(4)}, 0. ) ) - gndV, gndG( gndP.xy + vec2( 0., ${(size * .012).toFixed(4)} ) ) - gndV ) * ${(relief * 4).toFixed(2)} * gndR;
          normal = normalize( normal - ( viewMatrix * vec4( gd.x, 0., gd.y, 0. ) ).xyz ); }`);
    };
    Object.assign(mat.onBeforeCompile, { batchSafe: true, prev });
    mat.customProgramCacheKey = () => key + '616-grain2 ' + amount + '/' + size + '/' + relief + (o.far || o.steep ? '/' + far + (o.steep ? 's' : '') : '');
    return mat;
  }

  // The colour is the scene's own (its hour, its season); the picture over it is darker than white, so it is laid on brighter.
  function lawn(col, o = {}) {
    const c = new T.Color(col).multiplyScalar(o.gain ?? 1.55), t = o.tile || 2.6;
    const m = std('#' + c.getHexString(), .97, 0, FULL ? { map: scaled(sod().map, t), bumpMap: scaled(sod().bumpMap, t), bumpScale: .05 } : { map: scaled(sod().map, t) });
    return broad(m, o.tint ?? .8, o.mow, FULL ? o.worn ?? .25 : undefined);
  }
  // lib.js's K.ground(S, o), the plain ground of a scene, stays what it is; the finishes are its parts
  K.ground = Object.assign(typeof K.ground === 'function' ? K.ground : {}, { lawn, grain, broad, turf, sod, scaled });
})();
