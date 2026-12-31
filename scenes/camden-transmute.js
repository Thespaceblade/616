// 616 — Sersi's touch on a surface (Eternals): from the place she touches, a boundary runs out along the surface; behind it
// hard paving goes soft and flows, and behind a second boundary it is hard again, holding the shape it had. That is the change she makes to
// the ground at Camden Lock, and the only one here. It works on any flat patch of a MeshStandardMaterial, floor or wall.
//
//   const f = TRANSMUTE.field({ o, u, v, ... })     o: a point of the surface [x, y, z]; u and v: unit directions along it, with u x v pointing out of it.
//                                                   All the places below are metres along u and v from o
//     from     [u, v] where she touches
//     path     half the width of the way it runs from there to the first pool
//     pools    [[u, v, radius], ...] up to 4: where it spreads out
//     sunk     [[u, v, radius, depth], ...] up to 6: what stands in the soft ground. It rings out from these and rises round them; none: a calm pool
//     soft, set   { at, speed }: the second at which each boundary leaves her hand, and metres a second. No set: it stays soft
//     amount   0 none .. 1       ripple: how high it waves (1)       glow: the gold light along the boundaries (1), 0 for none
//     colours  { soft, set, glow }: tints of the surface's own colour, and the light
//   f.apply(mesh)     adds it to the mesh's material (which must have a map; the mesh needs a vertex every 10 cm or so where it moves)
//   f.at(t)           everything at second t: it is all worked out from t, so a still can be set to any moment of it
//   f.set({ amount, glow, ripple })
window.TRANSMUTE = (() => {
  'use strict';
  const T = THREE, C = h => new T.Color(h), HEAD = `
    #define TRANSMUTED
    uniform vec3 tmO, tmU, tmV, tmCs, tmCh, tmCg; uniform vec4 tmH, tmR, tmB[4], tmS[6]; uniform vec2 tmA, tmE;
    float tmh(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float tmn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(tmh(i), tmh(i + vec2(1., 0.)), f.x), mix(tmh(i + vec2(0., 1.)), tmh(i + 1.), f.x), f.y) * 2. - 1.; }
    // how far outside the ground that changes a place is (below 0: inside), and how far it is from her hand
    vec2 tmWhere(vec2 p) {
      vec2 a = p - tmH.xy, b = tmB[0].xy - tmH.xy; float k = clamp(dot(a, b) / max(dot(b, b), 1e-4), 0., 1.), d = length(a - b * k) - tmH.z * (.55 + .8 * k);
      for (int i = 0; i < 4; i ++) if (tmB[i].z > 0.) { float e = length(p - tmB[i].xy) - tmB[i].z, h = clamp(.5 + .5 * (d - e) / .7, 0., 1.); d = mix(d, e, h) - .7 * h * (1. - h); }
      return vec2(d + tmn(p * 1.3) * .2 + tmn(p * 3.7) * .08, length(a) + tmn(p * 1.9 + 7.) * .28 + tmn(p * 6.) * .06);
    }
    // x: gone soft at some time, y: hard again, z: metres since the first boundary went by, w: since the second
    vec4 tmState(vec2 p) { vec2 w = tmWhere(p); float in_ = smoothstep(.0, -.16, w.x) * tmA.x, f = tmR.x - w.y, g = tmR.y - w.y; return vec4(in_ * smoothstep(0., .22, f), smoothstep(0., .1, g), mix(9., f, step(.02, in_)), mix(9., g, step(.02, in_))); }
    float tmHeight(vec2 p, vec4 s) {
      if (s.x <= 0.) return 0.;
      float when = min(tmR.z, tmH.w + max(0., tmR.y - s.w) / max(tmR.w, .01)), h = -.03, near = 9.;           // a place that has set keeps the wave it had when it did
      for (int i = 0; i < 6; i ++) if (tmS[i].z > 0.) { vec2 q = p - tmS[i].xy; float r = length(q), R = tmS[i].z, x = r - R; near = min(near, x);
        h += tmA.y * (.03 * sin(x * 17. - when * 7. + float(i)) * exp(-x * 1.7) * step(0., x) + .075 * exp(-pow((x - .07) / .085, 2.))) - tmS[i].w * smoothstep(.03, -.07, x); }
      h += tmA.y * (.016 * tmn(p * 2.6 + when * .5) + .008 * tmn(p * 7. - when * .8));
      return h * s.x;
    }`;
  const local = 'vec2(dot(tmP - tmO, tmU), dot(tmP - tmO, tmV))';
  function field(o) {
    const pad = (l, n) => Array.from({ length: n }, (_, i) => new T.Vector4(...[0, 1, 2, 3].map(j => (l[i] || [])[j] || 0))), soft = { at: 0, speed: 3, ...o.soft }, set = o.set && { at: 1, speed: 2, ...o.set };
    const U = { tmO: { value: new T.Vector3(...o.o) }, tmU: { value: new T.Vector3(...o.u) }, tmV: { value: new T.Vector3(...o.v) }, tmH: { value: new T.Vector4(o.from[0], o.from[1], o.path ?? .4, set ? set.at : 1e4) }, tmR: { value: new T.Vector4(-1, -1, 0, set ? set.speed : 1) },
      tmB: { value: pad(o.pools || [], 4) }, tmS: { value: pad(o.sunk || [], 6) }, tmA: { value: new T.Vector2(o.amount ?? 1, o.ripple ?? 1) }, tmE: { value: new T.Vector2(o.glow ?? 1, 0) }, tmCs: { value: C(o.colours?.soft || '#d8cfc0') }, tmCh: { value: C(o.colours?.set || '#f0e9dc') }, tmCg: { value: C(o.colours?.glow || '#ffc35a') } };
    const f = { uniforms: U, options: o,
      at(t) { U.tmR.value.x = t < soft.at ? -1 : (t - soft.at) * soft.speed; U.tmR.value.y = !set || t < set.at ? -1 : (t - set.at) * set.speed; U.tmR.value.z = t; return f; },
      set(n) { if (n.amount != null) U.tmA.value.x = n.amount; if (n.ripple != null) U.tmA.value.y = n.ripple; if (n.glow != null) U.tmE.value.x = n.glow; return f; },
      apply(mesh) {
        const m = mesh.material, prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
        m.onBeforeCompile = function (sh, r) {
          if (prev) prev.call(this, sh, r); Object.assign(sh.uniforms, U);
          sh.vertexShader = 'varying vec3 tmP;\n' + HEAD + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            tmP = (modelMatrix * vec4(transformed, 1.)).xyz; if (tmA.x > 0.) { vec2 q = ${local}; transformed += normalize(cross(tmU, tmV)) * tmHeight(q, tmState(q)); }`);
          sh.fragmentShader = 'varying vec3 tmP;\n' + HEAD + 'vec4 tms = vec4(0.);\n' + sh.fragmentShader
            .replace('#include <color_fragment>', `#include <color_fragment>
              vec2 tmq = ${local}; if (tmA.x > 0.) tms = tmState(tmq);
              if (tms.x > 0.) { vec3 own = texture2D(map, vUv).rgb; float vein = tmn(vec2(tmq.x * 1.7 + tmn(tmq * 1.1) * 2.2, tmq.y * 1.7) * 2.2);          // the joints and faces of the paving run together
                diffuseColor.rgb = mix(diffuseColor.rgb, own * mix(tmCs, tmCh, tms.y) * (1. + .22 * vein), tms.x); }`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
              roughnessFactor = mix(roughnessFactor, mix(.3, .6, tms.y), tms.x);`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
              if (tms.x > 0.) { const float e = .012; vec2 a = tmq + vec2(e, 0.), b = tmq + vec2(0., e); float h = tmHeight(tmq, tms), hu = (tmHeight(a, tmState(a)) - h) / e, hv = (tmHeight(b, tmState(b)) - h) / e;
                normal = normalize(normal - (viewMatrix * vec4(tmU * hu + tmV * hv, 0.)).xyz); }`)
            .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
              if (tmA.x > 0. && tmE.x > 0.) { vec2 w = tmWhere(tmq); float in_ = smoothstep(.02, -.1, w.x) * tmA.x, f = tmR.x - w.y, g = tmR.y - w.y, n = abs(tmn(tmq * 5.) + .5 * tmn(tmq * 11.)), thread = smoothstep(.09, .0, n);
                float line = exp(-pow(f / .035, 2.)) + exp(-pow(g / .03, 2.)), wake = step(0., f) * exp(-f * 2.6) + step(0., g) * exp(-g * 2.2);
                totalEmissiveRadiance += tmCg * tmE.x * in_ * (line * 2.6 + thread * wake * 1.5 + wake * .1); }`);
        };
        m.customProgramCacheKey = () => key + '-transmute'; m.needsUpdate = true; return f;
      } };
    return f.at(0);
  }
  return { field };
})();
