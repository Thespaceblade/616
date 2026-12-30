// 616 | Water that stands up: bodies of turbulent water as large as a building, and the splashes that go with them.
// Nothing here belongs to a scene. A scene that uses it lists 'core/hydro.js' before its own file in NEED (engine.js).
//
//   const w = await HYDRO.body(S, { x, z, water, ry, height: 60, pose: 'roar', moment: 6 });
//     rig          'humanoid' (default), 'column' (a waterspout), or an object made like the ones in RIGS below
//     x, z, water  where it stands, and the height of the water (or ground) it stands in; ry turns it (it faces +z)
//     height       metres, standing straight. Everything keeps its size against this, and falls as fast as it would at that size
//     sink         how much of that height is under the water (.1); base: 'legs' or 'spout' (no legs: the body rises out of a whirl)
//     proportions  { head, neck, shoulders, chest, waist, hips, torso, arms, armBulk, hands, legs, legBulk, feet, bulk }, each 1 by default
//     pose         a name in HYDRO.poses, a pose of your own ({ from: 'wade', chest: [.3, 0, 0], ... }), or a story in seconds of the
//                  body's own clock: [[0, 'stand'], [2, 'slam'], [2.8, 'strike']]
//     intensity    one number for everything, or { churn, flow, foam, cascade, spray, mist, splash, all }: 0 none, 1 as designed, up to about 2
//     colours      { deep, glow, foam, sea }       detail: how fine the mesh is (1)       sway: how much it moves by itself (1)
//     splash       a list of splashes tied to the body's clock: [{ hand: 0 | 1 } or { x, z }, size, start }]
//     moment       the second of its own clock that a still shows. The scene's clock may run on to any S.still (engine.js freeze):
//                  the body's is set against it so that the two arrive together. Without it the clocks are the same.
//   w.at(t)        everything at that second of its clock: it is all worked out from t alone, so a still can also be moved to
//                  another moment afterwards (then NYC.redraw())
//   w.set({ intensity, colours })     w.pose(pose)  bends the mesh there is (small changes; for more, rebuild)    await w.rebuild({ pose, proportions, base, sink })  makes it anew
//   w.joint(name, out)                where a joint is, in the scene
//   HYDRO.splash(S, { x, z, water, size, start, period, power, lean, moment })   a splash by itself: one, or one every `period` seconds
//
// How it is made. A rig is a set of bones with round shapes on them. The shapes are melted into one skin (a distance field, meshed
// once: in the pose the still shows, or for a story with the limbs apart), which then follows the bones. The rest is done on the GPU in the body's own units (its height is 1,
// gravity is 1): the skin heaves and runs down, white where it breaks; what is behind it is seen through it, bent and tinted (three's
// transmission); an inner cloud of bubbles stands in that; sheets of water let go of its undersides and fall; drops and mist fly off.
window.HYDRO = (() => {
  'use strict';
  const T = THREE, { rng, shared } = K, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), G = 9.81;
  const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, lite = () => !!(window.LOOK && LOOK.state.tier === 'lite');

  // ------------------------------------------------------------------ noise: one repeating block of it, its slope in rgb and its height in a
  const SLOPE = 14; let block = null;
  function noise() {
    if (block) return block;
    const n = 64, R = rng(8128), h = new Float32Array(n * n * n);
    for (const [c, amp] of [[4, 1], [8, .42]]) {
      const g = new Float32Array(c * c * c * 3); for (let i = 0; i < g.length; i += 3) { const z = R() * 2 - 1, a = R() * 2 * PI, r = Math.sqrt(1 - z * z); g[i] = r * Math.cos(a); g[i + 1] = r * Math.sin(a); g[i + 2] = z; }
      const s = c / n, f = t => t * t * t * (t * (t * 6 - 15) + 10);
      for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const X = x * s, Y = y * s, Z = z * s, i = X | 0, j = Y | 0, k = Z | 0, u = X - i, v = Y - j, w = Z - k, U = f(u), W = f(v), Q = f(w); let sum = 0;
        for (let e = 0; e < 8; e++) { const a = e & 1, b = e >> 1 & 1, d = e >> 2, o = (((k + d) % c * c + (j + b) % c) * c + (i + a) % c) * 3; sum += (a ? U : 1 - U) * (b ? W : 1 - W) * (d ? Q : 1 - Q) * (g[o] * (u - a) + g[o + 1] * (v - b) + g[o + 2] * (w - d)); }
        h[(z * n + y) * n + x] += sum * amp * 1.5;
      }
    }
    const d = new Uint8Array(n * n * n * 4), at = (x, y, z) => h[((z & n - 1) * n + (y & n - 1)) * n + (x & n - 1)], q = v => clamp(Math.round((v * .5 + .5) * 255), 0, 255);
    for (let z = 0, o = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
      const k = n / 2 / SLOPE; d[o] = q((at(x + 1, y, z) - at(x - 1, y, z)) * k); d[o + 1] = q((at(x, y + 1, z) - at(x, y - 1, z)) * k); d[o + 2] = q((at(x, y, z + 1) - at(x, y, z - 1)) * k); d[o + 3] = q(at(x, y, z));
    }
    block = new T.Data3DTexture(d, n, n, n); block.format = T.RGBAFormat; block.type = T.UnsignedByteType; block.wrapS = block.wrapT = block.wrapR = T.RepeatWrapping;
    block.magFilter = T.LinearFilter; block.minFilter = T.LinearMipmapLinearFilter; block.generateMipmaps = true; block.unpackAlignment = 1; block.needsUpdate = true;
    return shared(block);
  }

  // ------------------------------------------------------------------ rigs
  // bones: [name, the bone it hangs from]. shapes(P, pose): { bone, a, b, ra, rb } a round bar from a to b in the bone's own frame, with
  // air: how white it is, k: how far it melts into what it touches, whirl: how much of a waterspout it is; less: true cuts it away instead.
  // place(P, pose, out): puts out[name] = { p, q }, the bones in the body's frame. Units: the height of the body, standing, is 1.
  const quat = (e, base) => { const q = new T.Quaternion().setFromEuler(new T.Euler(e[0], e[1], e[2], 'YXZ')); return base ? base.clone().multiply(q) : q; };
  const DOWN = V(0, -1, 0);
  // Turn a bone so that its length (its own -y) runs along `dir`, given in the frame `base`. bend: from the bone before it, the short way.
  const along = (dir, base, prev) => { const d = V(...dir).normalize().applyQuaternion(base), from = DOWN.clone().applyQuaternion(prev || base); return new T.Quaternion().setFromUnitVectors(from, d).multiply(prev || base); };
  const SIZES = { head: 1, neck: 1, shoulders: 1, chest: 1, waist: 1, hips: 1, torso: 1, arms: 1, armBulk: 1, hands: 1, legs: 1, legBulk: 1, feet: 1, bulk: 1 };

  const RIGS = {
    humanoid: {
      sizes: SIZES,
      bones: [['hips', null], ['belly', 'hips'], ['chest', 'belly'], ['head', 'chest'], ...['R', 'L'].flatMap(s => [['arm' + s, 'chest'], ['fore' + s, 'arm' + s], ['hand' + s, 'fore' + s]]),
        ...['R', 'L'].flatMap(s => [['thigh' + s, 'hips'], ['shin' + s, 'thigh' + s], ['foot' + s, 'shin' + s]]), ['whirl', 'hips'], ['pool', 'whirl']],
      dims(P) {
        const d = { hip: .5 * P.legs, thigh: .235 * P.legs, shin: .22 * P.legs, ankle: .045 * P.legs, wide: .068 * P.hips, hips: .085 * P.torso, belly: .095 * P.torso, chest: .155 * P.torso, neck: .035 * P.neck, head: .125 * P.head,
          upper: .175 * P.arms, fore: .165 * P.arms, hand: .1 * P.hands, shoulder: .142 * P.shoulders };
        d.k = 1 / (d.hip + d.hips + d.belly + d.chest + d.neck + d.head); return d;
      },
      shapes(P, pose, spout) {
        const d = this.dims(P), L = [], add = (bone, a, b, ra, rb, o = {}) => L.push({ bone, a, b, ra, rb, k: .03, air: .1, ...o }), W = P.waist * P.bulk, C = P.chest * P.bulk, H = P.hips * P.bulk, A = P.armBulk * P.bulk, E = P.legBulk * P.bulk, h = P.head, hy = d.chest;
        add('hips', [-.04 * H, .02, 0], [.04 * H, .02, 0], .07 * H, .07 * H); add('hips', [-.045 * H, -.01, -.03], [.045 * H, -.01, -.03], .058 * H, .058 * H);
        add('belly', [-.03 * W, .01, .006], [-.036 * W, d.belly, .004], .066 * W, .068 * W); add('belly', [.03 * W, .01, .006], [.036 * W, d.belly, .004], .066 * W, .068 * W);
        for (const s of [-1, 1]) {
          add('chest', [s * .045 * C, .01, 0], [s * .07 * C, hy * .72, -.004], .074 * C, .08 * C); add('chest', [s * .06 * C, hy * .56, .05 * C], [s * .03 * C, hy * .5, .055 * C], .046 * C, .042 * C);
          add('chest', [s * .1 * C, hy * .55, -.02], [s * .055 * C, -.03, -.012], .05 * C, .04 * C); add('chest', [s * d.shoulder * .82, hy * .84, -.008], [s * .022, hy + .02, -.012], .042 * C, .036 * C, { air: .35 });
        }
        add('chest', [0, hy * .8, -.004], [0, hy + d.neck + .015, .008], .044 * P.neck, .038 * P.neck);
        // the head: a skull, a heavy brow, sockets and a mouth that opens with the pose
        const m = pose.mouth || 0;
        add('head', [0, .078 * h, -.008 * h], [0, .066 * h, .004 * h], .05 * h, .046 * h, { air: .3, k: .02 }); add('head', [-.017 * h, .024 * h - m * .012 * h, .024 * h], [.017 * h, .024 * h - m * .012 * h, .024 * h], .03 * h, .03 * h, { k: .02 });
        add('head', [-.021 * h, .078 * h, .041 * h], [.021 * h, .078 * h, .041 * h], .0125 * h, .0125 * h, { k: .024, air: .2 }); add('head', [0, .074 * h, .05 * h], [0, .05 * h, .061 * h], .008 * h, .0105 * h, { k: .01, air: .6 });
        for (const s of [-1, 1]) add('head', [s * .023 * h, .061 * h, .061 * h], [s * .025 * h, .06 * h, .045 * h], .0155 * h, .014 * h, { less: true, k: .006 });
        if (m > .25) add('head', [-.011 * h, .023 * h - m * .006 * h, .057 * h], [.011 * h, .023 * h - m * .006 * h, .057 * h], (.004 + .012 * m) * h, (.004 + .012 * m) * h, { less: true, k: .008 });
        for (const [i, S] of [[0, 'R'], [1, 'L']]) {
          const s = i ? 1 : -1, f = P.hands, g = clamp(pose.grip?.[i] ?? pose.grip ?? .25, 0, 1);
          add('arm' + S, [0, .008, 0], [0, -.03, 0], .06 * A, .054 * A, { air: .3 }); add('arm' + S, [0, -.03, 0], [0, -d.upper, 0], .049 * A, .04 * A); add('arm' + S, [0, -d.upper * .42, .014], [0, -d.upper * .62, .013], .04 * A, .036 * A);
          add('fore' + S, [0, -.012, 0], [0, -d.fore * .42, 0], .045 * A, .049 * A, { air: .2 }); add('fore' + S, [0, -d.fore * .42, 0], [0, -d.fore, 0], .049 * A, .036 * A, { air: .35 });
          // the palm faces the body; the fingers curl toward it as the hand closes
          add('hand' + S, [0, -.02 * f, -.014 * f], [0, -.05 * f, -.02 * f], .026 * f * Math.sqrt(A), .024 * f * Math.sqrt(A), { air: .5 }); add('hand' + S, [0, -.02 * f, .014 * f], [0, -.05 * f, .02 * f], .026 * f * Math.sqrt(A), .024 * f * Math.sqrt(A), { air: .5 });
          for (let n = 0; n < 4; n++) {
            const z = (n - 1.5) * .0195 * f * (1.25 - .4 * g), len = [.05, .058, .056, .044][n] * f, a1 = .25 + g * 1.35, a2 = a1 + .25 + g * 1.3, b0 = [0, -.062 * f, z], b1 = [-s * Math.sin(a1) * len * .55, b0[1] - Math.cos(a1) * len * .55, z * 1.12], b2 = [b1[0] - s * Math.sin(a2) * len * .6, b1[1] - Math.cos(a2) * len * .6, z * 1.2];
            add('hand' + S, b0, b1, .0125 * f, .0115 * f, { k: .008, air: .7 }); add('hand' + S, b1, b2, .0115 * f, .0085 * f, { k: .008, air: .9 });
          }
          add('hand' + S, [0, -.022 * f, .03 * f], [-s * (.012 + .02 * g) * f, -.056 * f, (.05 - .02 * g) * f], .0145 * f, .0105 * f, { k: .01, air: .7 });
          if (spout) continue;
          add('thigh' + S, [0, .01, 0], [0, -d.thigh, 0], .072 * E, .05 * E); add('thigh' + S, [s * .012, -d.thigh * .3, .014], [s * .004, -d.thigh * .62, .014], .052 * E, .046 * E);
          add('shin' + S, [0, 0, 0], [0, -d.shin, 0], .049 * E, .036 * E, { air: .2 }); add('shin' + S, [0, -d.shin * .22, -.014], [0, -d.shin * .45, -.014], .045 * E, .04 * E, { air: .2 });
          add('foot' + S, [0, -.004, -.014], [0, -d.ankle * .5, .08 * P.feet], .036 * P.feet, .024 * P.feet, { air: .3 });
        }
        if (spout) { add('whirl', [0, .02, 0], [0, -.16 * P.legs, 0], .088 * H, .07 * H, { whirl: .6, air: .2, k: .05 }); add('pool', [0, .02, 0], [0, -.15 * P.legs, 0], .07 * H, .1 * H, { whirl: 1, air: .35, k: .05 }); add('pool', [0, -.15 * P.legs, 0], [0, -.38 * P.legs, 0], .1 * H, .24 * H, { whirl: 1, air: .5, k: .06 }); }
        return L;
      },
      place(P, pose, out, spout) {
        const d = this.dims(P), I = new T.Quaternion(), hips = quat(pose.hips || [0, 0, 0]), leg = i => pose.legs[i], set = (n, p, q) => { (out[n] ||= { p: V(), q: new T.Quaternion() }).p.copy(p); out[n].q.copy(q); }, on = (p, q, x, y, z) => V(x, y, z).applyQuaternion(q).add(p);
        // the hips stand as high as the lower foot lets them
        const L = [0, 1].map(i => { const s = i ? 1 : -1, l = leg(i), th = along([s * l[0], l[1], l[2]], hips), sh = along([s * l[3], l[4], l[5]], hips, th), at = V(s * d.wide, -.012, 0).applyQuaternion(hips), knee = on(at, th, 0, -d.thigh, 0), ankle = on(knee, sh, 0, -d.shin, 0); return { th, sh, at, knee, ankle, ft: along([0, -1, 0], quat([0, hips.y * 2 + s * .22, 0])) }; });
        const h = V(0, spout ? d.hip : -Math.min(L[0].ankle.y, L[1].ankle.y) + d.ankle, 0); if (pose.move) h.add(V(...pose.move));
        set('hips', h, hips);
        const belly = quat(pose.belly || [0, 0, 0], hips), pb = on(h, hips, 0, d.hips * .8, 0), chest = quat(pose.chest || [0, 0, 0], belly), pc = on(pb, belly, 0, d.belly, 0), pn = on(pc, chest, 0, d.chest + d.neck, .006);
        set('belly', pb, belly); set('chest', pc, chest); set('head', pn, quat(pose.head || [0, 0, 0], chest));
        for (const i of [0, 1]) {
          const S = 'RL'[i], s = i ? 1 : -1, a = pose.arms[i], lift = clamp(a[1] / Math.hypot(a[0], a[1], a[2]) + .6, 0, 1.4), up = along([s * a[0], a[1], a[2]], chest), fo = along([s * a[3], a[4], a[5]], chest, up), ha = a.length > 6 ? along([s * a[6], a[7], a[8]], chest, fo) : fo;
          const ps = on(pc, chest, s * d.shoulder * (1 - .1 * lift), d.chest * .78 + .03 * lift, -.004), pe = on(ps, up, 0, -d.upper, 0), pw = on(pe, fo, 0, -d.fore, 0);
          set('arm' + S, ps, up); set('fore' + S, pe, fo); set('hand' + S, pw, ha);
          const l = L[i]; set('thigh' + S, l.at.add(h), l.th); set('shin' + S, l.knee.add(h), l.sh); set('foot' + S, l.ankle.add(h), l.ft);
        }
        const w0 = on(h, hips, 0, -.01, 0); set('whirl', w0, I.clone().slerp(hips, .5)); set('pool', V(w0.x * .5, w0.y - .16 * P.legs, w0.z * .5), I);
        // normalised: the same height whatever the proportions
        for (const n in out) out[n].p?.multiplyScalar(d.k); out.scale = d.k; return out;
      },
    },
    // A waterspout, leaning and winding. pose.lean: [x, z] of the top; pose.wind: how far it wanders. sizes: { bulk, foot, head, waist }
    column: {
      sizes: { bulk: 1, foot: 1, head: 1, waist: 1 }, bones: Array.from({ length: 6 }, (_, i) => ['ring' + i, i ? 'ring' + (i - 1) : null]),
      shapes: P => [[.24 * P.foot, .5], [.105 * P.waist, .3], [.082 * P.waist, .2], [.09 * P.waist, .25], [.12 * P.head, .4], [.19 * P.head, .7]].map(([r, air], i, A) => ({ bone: 'ring' + i, a: [0, 0, 0], b: [0, i < 5 ? .165 : .04, 0], ra: r * P.bulk, rb: (i < 5 ? A[i + 1][0] : r * 1.1) * P.bulk, air, k: .05, whirl: 1 })),
      place(P, pose, out) {
        const [lx, lz] = pose.lean || [0, 0], w = pose.wind ?? .04, ph = pose.phase || 0, at = i => { const y = i * .165; return V(lx * y * y + Math.sin(y * 7 + ph) * w * Math.min(1, y * 3), y, lz * y * y + Math.cos(y * 6 + ph * 1.1) * w * Math.min(1, y * 3)); };
        for (let i = 0; i < 6; i++) { const p = at(i), d = at(i + 1).sub(p).normalize(); out['ring' + i] = { p, q: new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d) }; } out.scale = 1; return out;
      },
    },
  };

  // ------------------------------------------------------------------ poses
  // hips, belly, chest, head: [forward, turn, tilt] in radians, each on top of the one below. arms, legs: [the body's right (-x), its left (+x)], each
  // the direction of the upper part, then of the lower (then of the hand): x is away from the body on both sides, y up, z forward,
  // as the chest (or the hips) sees it. grip: 0 an open hand, 1 a fist, or one for each. mouth: 0 shut, 1 wide open. move: the hips moved off the feet.
  const POSES = {
    stand: { chest: [.05, 0, 0], head: [.08, 0, 0], arms: [[.38, -1, .06, .16, -1, .3], [.38, -1, .06, .16, -1, .3]], legs: [[.2, -1, .08, .08, -1, -.06], [.2, -1, .02, .08, -1, -.1]], grip: .35 },
    roar: { hips: [-.04, 0, 0], belly: [-.1, 0, 0], chest: [-.16, 0, 0], head: [.42, 0, 0], arms: [[.95, -.42, .12, .5, .35, .75, .5, .8, .5], [.95, -.42, .12, .5, .35, .75, .5, .8, .5]], legs: [[.3, -1, .16, .05, -1, -.14], [.3, -1, .02, .05, -1, -.2]], grip: .3, mouth: 1 },
    slam: { hips: [-.08, 0, 0], belly: [-.16, 0, 0], chest: [-.2, 0, 0], head: [.12, 0, 0], arms: [[.5, .95, .25, -.35, 1, -.1], [.5, .95, .25, -.35, 1, -.1]], legs: [[.28, -1, .2, .05, -1, -.2], [.28, -1, -.1, .05, -1, -.2]], grip: 1, mouth: .8 },
    strike: { hips: [.42, 0, 0], belly: [.3, 0, 0], chest: [.26, 0, 0], head: [-.55, 0, 0], arms: [[.12, -.55, .85, -.1, -.95, .5], [.12, -.55, .85, -.1, -.95, .5]], legs: [[.3, -.9, .55, .08, -1, -.35], [.3, -1, -.1, .05, -1, -.4]], grip: 1, mouth: .7 },
    reach: { hips: [.1, .1, 0], belly: [.12, .12, 0], chest: [.14, .22, 0], head: [-.2, -.35, 0], arms: [[.1, .02, 1, -.12, .08, 1, -.1, -.1, 1], [.6, -.9, -.35, .3, -.8, .4]], legs: [[.18, -1, .42, .05, -1, .05], [.22, -1, -.3, .05, -.9, -.6]], grip: [.12, .5], mouth: .35 },
    wade: { hips: [.08, .12, 0], belly: [.08, -.1, 0], chest: [.1, -.22, 0], head: [-.12, .2, 0], arms: [[.4, -1, .5, .1, -.6, .9], [.45, -1, -.4, .3, -1, .15]], legs: [[.14, -1, -.35, .04, -.85, -.65], [.16, -1, .55, .05, -1, .1]], grip: .4, mouth: .15 },
    sweep: { hips: [.05, -.2, 0], belly: [.06, -.25, .08], chest: [.1, -.4, .1], head: [0, .55, 0], arms: [[.9, -.1, .75, .35, .02, 1], [1, .12, .05, .85, .1, .6, .8, -.1, .7]], legs: [[.35, -1, .3, .05, -1, -.2], [.4, -1, -.15, .1, -1, -.3]], grip: [.6, .1], mouth: .4 },
    rise: { hips: [-.05, 0, 0], belly: [-.1, 0, .03], chest: [-.16, 0, .04], head: [-.3, 0, 0], arms: [[1, -.05, .05, .55, .85, .3, .6, .7, .35], [1, .02, .05, .55, .85, .3, .6, .7, .35]], legs: [[.2, -1, .08, .08, -1, -.06], [.2, -1, .02, .08, -1, -.1]], grip: .15, mouth: .6 },
    apart: { arms: [[1, -.45, .05, .9, -.6, .1], [1, -.45, .05, .9, -.6, .1]], legs: [[.3, -1, .05, .2, -1, 0], [.3, -1, .05, .2, -1, 0]] },
    upright: {}, bend: { lean: [.35, .1], wind: .07 },
  };
  const FIELDS = { hips: 3, belly: 3, chest: 3, head: 3, move: 3, lean: 2 };
  // A pose with everything filled in. Names, a pose built on another (from), or a full one.
  function pose(p) {
    if (typeof p === 'string') { if (!POSES[p]) throw new Error('HYDRO: no pose ' + p); p = POSES[p]; }
    const b = p.from ? pose(p.from) : null, out = { mouth: 0, grip: .25, wind: .04, phase: 0, arms: POSES.stand.arms, legs: POSES.stand.legs, ...b, ...p };
    for (const n in FIELDS) out[n] = out[n] || Array(FIELDS[n]).fill(0);
    out.grip = Array.isArray(out.grip) ? out.grip : [out.grip, out.grip]; out.arms = out.arms.map(a => a.length > 6 ? a : [...a, ...a.slice(3)]); return out;
  }
  function between(a, b, k) {
    if (k <= 0 || a === b) return a; if (k >= 1) return b; const mix = (x, y) => Array.isArray(x) ? x.map((v, i) => mix(v, y[i])) : typeof x === 'number' ? lerp(x, y, k) : y, unit = (l, n) => { const u = []; for (let i = 0; i < l.length; i += 3) { const d = Math.hypot(l[i], l[i + 1], l[i + 2]) || 1; u.push(l[i] / d, l[i + 1] / d, l[i + 2] / d); } return u; };
    const o = {}; for (const n in a) o[n] = n === 'from' ? undefined : n === 'arms' || n === 'legs' ? a[n].map((l, i) => mix(unit(l), unit(b[n][i]))) : mix(a[n], b[n] ?? a[n]); return o;
  }
  const story = p => Array.isArray(p) ? p.map(([t, q]) => [t, pose(q)]).sort((a, b) => a[0] - b[0]) : [[0, pose(p)]];
  function told(keys, t) { let i = 0; while (i < keys.length - 1 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1]; if (!b) return a[1]; const k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return between(a[1], b[1], k * k * (3 - 2 * k)); }

  // ------------------------------------------------------------------ the skin
  // Every shape of the rig, in the body's frame, melted into one distance field; its surface as a mesh (surface nets), with for each point the bones it
  // follows and what the water does there: hyW = how thick the body is, how white, how much of a whirl, how deep in a socket or the mouth.
  // A generator, so that a builder can give frames away between its steps (engine.js K.steps).
  function* skin(rig, P, ps, spout, sea, fine, show) {
    const at = rig.place(P, ps, {}, spout), s = at.scale, names = rig.bones.map(b => b[0]), id = new Map(names.map((n, i) => [n, i])), kin = names.map((n, i) => names.map((m, j) => i === j || rig.bones[i][1] === m || rig.bones[j][1] === n));
    const L = [], cut = [], lo = V(9, 9, 9), hi = V(-9, -9, -9), w = V();
    for (const q of rig.shapes(P, ps, spout)) {
      const B = at[q.bone], a = V(...q.a).applyQuaternion(B.q).multiplyScalar(s).add(B.p), b = V(...q.b).applyQuaternion(B.q).multiplyScalar(s).add(B.p), e = b.clone().sub(a);
      const o = { ax: a.x, ay: a.y, az: a.z, dx: e.x, dy: e.y, dz: e.z, l: 1 / Math.max(e.lengthSq(), 1e-9), ra: q.ra * s, dr: (q.rb - q.ra) * s, k: q.k * s, bone: id.get(q.bone), air: q.air, whirl: q.whirl || 0 };
      if (q.less) { cut.push(o); continue; } L.push(o); const r = Math.max(q.ra, q.rb) * s; for (const p of [a, b]) { lo.min(w.copy(p).subScalar(r)); hi.max(w.copy(p).addScalar(r)); }
      // Where a leg goes into the water it is drawn up round it.
      if (!spout && /shin|thigh/.test(q.bone) && (a.y - sea) * (b.y - sea) < 0) { const u = (sea - a.y) / (b.y - a.y), x = a.x + e.x * u, z = a.z + e.z * u, R = lerp(q.ra, q.rb, u) * s; L.push({ ...o, ax: x, ay: sea + .055, az: z, dx: 0, dy: -.085, dz: 0, l: 1 / .085 ** 2, ra: R * .9, dr: R * 1.1, k: .045, air: .75 }); lo.min(V(x - R * 2, 9, z - R * 2)); hi.max(V(x + R * 2, -9, z + R * 2)); }
    }
    const c = 1 / fine, pad = c * 2.5 + .008; lo.subScalar(pad); hi.addScalar(pad); if (!show) lo.y = Math.max(lo.y, sea - .035);   // what moves is made whole: it may come up out of the water
    const nx = Math.ceil((hi.x - lo.x) / c) + 1, ny = Math.ceil((hi.y - lo.y) / c) + 1, nz = Math.ceil((hi.z - lo.z) / c) + 1, F = new Float32Array(nx * ny * nz).fill(1), sx = nx, sy = nx * ny;
    const one = (q, x, y, z) => { const px = x - q.ax, py = y - q.ay, pz = z - q.az, h = clamp((px * q.dx + py * q.dy + pz * q.dz) * q.l, 0, 1), ex = px - q.dx * h, ey = py - q.dy * h, ez = pz - q.dz * h; return Math.sqrt(ex * ex + ey * ey + ez * ez) - q.ra - q.dr * h; };
    const field = (x, y, z, M) => { let d = 9; for (const q of M) { const e = one(q, x, y, z), m = Math.max(q.k - Math.abs(d - e), 0); d = Math.min(d, e) - m * m / (4 * q.k); } for (const q of cut) { const e = -one(q, x, y, z), m = Math.max(q.k - Math.abs(d - e), 0); d = Math.max(d, e) + m * m / (4 * q.k); } return d; };
    yield;
    // Worked out only near the surface: a block of cells whose middle is further from it than its corners has none.
    const B = 7, half = B * c * .87, live = [];
    for (let k = 0; k < nz; k += B) { for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const x = lo.x + (i + B / 2) * c, y = lo.y + (j + B / 2) * c, z = lo.z + (k + B / 2) * c, d = field(x, y, z, L), i1 = Math.min(nx, i + B), j1 = Math.min(ny, j + B), k1 = Math.min(nz, k + B);
      if (Math.abs(d) > half + .03) { if (d < 0) for (let n = k; n < k1; n++) for (let m = j; m < j1; m++) F.fill(-1, n * sy + m * sx + i, n * sy + m * sx + i1); continue; }
      live.push([i, j, k]); const near = L.filter(q => one(q, x, y, z) < d + half * 2 + q.k + .03);
      for (let n = k; n < k1; n++) for (let m = j; m < j1; m++) for (let l = i; l < i1; l++) F[n * sy + m * sx + l] = field(lo.x + l * c, lo.y + m * c, lo.z + n * c, near);
    } yield; }
    // one point in every cell the surface passes through, one face over every edge it crosses
    const cell = new Int32Array(F.length).fill(-1), pos = [], nor = [], idx = [], O = [0, 1, sx, sx + 1, sy, sy + 1, sy + sx, sy + sx + 1], v = new Float64Array(8), EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    // cells begin one sample before a block too, where its lower neighbour was skipped
    const seen = new Set();
    for (const [bi, bj, bk] of live) for (let k = Math.max(0, bk - 1); k < Math.min(nz - 1, bk + B); k++) for (let j = Math.max(0, bj - 1); j < Math.min(ny - 1, bj + B); j++) for (let i = Math.max(0, bi - 1); i < Math.min(nx - 1, bi + B); i++) {
      const o = k * sy + j * sx + i; if (cell[o] >= 0) continue; let m = 0; for (let e = 0; e < 8; e++) { v[e] = F[o + O[e]]; if (v[e] < 0) m |= 1 << e; } if (m === 0 || m === 255) continue;
      let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of EDGE) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
      cell[o] = pos.length / 3; seen.add(o); pos.push(lo.x + (i + x / n) * c, lo.y + (j + y / n) * c, lo.z + (k + z / n) * c);
      const gx = v[1] + v[3] + v[5] + v[7] - v[0] - v[2] - v[4] - v[6], gy = v[2] + v[3] + v[6] + v[7] - v[0] - v[1] - v[4] - v[5], gz = v[4] + v[5] + v[6] + v[7] - v[0] - v[1] - v[2] - v[3], g = 1 / (Math.hypot(gx, gy, gz) || 1); nor.push(gx * g, gy * g, gz * g);
    }
    yield;
    for (const o of seen) for (const [e, a, b] of [[1, sx, sy], [sx, sy, 1], [sy, 1, sx]]) {
      const p = F[o] < 0; if (p === F[o + e] < 0) continue; const q0 = cell[o], q1 = cell[o - a], q2 = cell[o - a - b], q3 = cell[o - b]; if (q0 < 0 || !(q1 >= 0 && q2 >= 0 && q3 >= 0)) continue;
      if (p) idx.push(q0, q1, q2, q0, q2, q3); else idx.push(q0, q2, q1, q0, q3, q2);
    }
    yield;
    const n = pos.length / 3, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), hw = new Float32Array(n * 4), ds = new Float64Array(L.length), W = new Float64Array(names.length);
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let best = 0; for (let j = 0; j < L.length; j++) if ((ds[j] = one(L[j], x, y, z)) < ds[best]) best = j;
      W.fill(0); let sum = 0, air = 0, whirl = 0, r = 0; for (let j = 0; j < L.length; j++) { if (!kin[L[best].bone][L[j].bone]) continue; const q = L[j], g = Math.exp(-(ds[j] - ds[best]) / (.016 + .1 * q.k)); if (g < .004) continue; W[q.bone] += g; sum += g; air += g * q.air; whirl += g * q.whirl; r += g * (q.ra + q.dr * .5); }
      let hole = 0; for (const q of cut) hole = Math.max(hole, 1 - clamp(one(q, x, y, z) / .006, 0, 1));
      hw.set([r / sum * (names[L[best].bone] === 'head' ? .5 : 1), air / sum, whirl / sum, hole], i * 4);
      let tot = 0; for (let e = 0; e < 4; e++) { let m = 0; for (let b = 1; b < W.length; b++) if (W[b] > W[m]) m = b; si[i * 4 + e] = m; sw[i * 4 + e] = W[m]; tot += W[m]; W[m] = 0; } for (let e = 0; e < 4; e++) sw[i * 4 + e] /= tot;
      if (i % 4000 === 3999) yield;
    }
    const dirs = names.map(m => V(0, 1, 0).applyQuaternion(at[m].q));
    const M = { at, names, dirs, n, pos: new Float32Array(pos), nor: new Float32Array(nor), idx, si, sw, hw, back: (b, v) => v, home: (b, v) => v }; M.P = M.pos; M.N = M.nor; if (show) bent(M, rig.place(P, show, {}, spout)); return M;
  }
  // A body made in one pose and shown in another: where its points then are (P) and face (N), for choosing where water leaves it.
  // back, home: a direction, or a place, of the pose shown, as bone b's own points were made.
  function bent(M, to) {
    const turn = M.names.map(n => to[n].q.clone().multiply(M.at[n].q.clone().invert())), un = turn.map(q => q.clone().invert()), v = V(), u = V(); M.P = new Float32Array(M.n * 3); M.N = new Float32Array(M.n * 3);
    for (let i = 0; i < M.n; i++) { u.set(0, 0, 0); for (let e = 0; e < 4; e++) { const w = M.sw[i * 4 + e], b = M.si[i * 4 + e], n = M.names[b]; if (w) u.addScaledVector(v.fromArray(M.pos, i * 3).sub(M.at[n].p).applyQuaternion(turn[b]).add(to[n].p), w); } u.toArray(M.P, i * 3); u.set(0, 0, 0); for (let e = 0; e < 4; e++) u.addScaledVector(v.fromArray(M.nor, i * 3).applyQuaternion(turn[M.si[i * 4 + e]]), M.sw[i * 4 + e]); u.normalize().toArray(M.N, i * 3); }
    M.dirs = M.names.map(m => V(0, 1, 0).applyQuaternion(to[m].q)); M.back = (b, d) => d.applyQuaternion(un[b]); M.home = (b, p) => p.sub(to[M.names[b]].p).applyQuaternion(un[b]).add(M.at[M.names[b]].p);
  }

  // ------------------------------------------------------------------ what the shaders share
  const LIGHTS = () => T.UniformsUtils.merge([T.UniformsLib.lights, T.UniformsLib.fog]);
  const SKYFOG = () => { const u = T.ShaderLib.basic.uniforms, o = {}; for (const k of ['skyFogSun', 'skyFogTint', 'skyFogH']) if (u[k]) o[k] = { value: u[k].value }; return o; };
  // hyT: the clock, in the time it takes to fall half the body's height. hyK: churn, foam, flow, a number of this body's own. hyJ: cascade, spray, mist, splash.
  const NOISE = `
    precision highp sampler3D;
    uniform sampler3D hyN; uniform float hyT, hySea; uniform vec4 hyK, hyJ;
    #ifdef HY_VERTEX
    #define hyTex( c ) textureLod( hyN, c, 0. )
    #else
    #define hyTex( c ) texture( hyN, c )
    #endif
    // one layer: its slope in xyz, its height in w. s: how the block is squeezed along each axis; run: how far it has run down
    vec4 hyL( vec3 p, vec3 s, float run ) { vec4 n = hyTex( p * s + vec3( hyK.w, run, hyK.w * 1.7 ) ) * 2. - 1.; return vec4( n.xyz * s * ${SLOPE.toFixed(1)}, n.w ); }
  `;
  const SURF = `
    // The skin: masses that roll, and under them sheets running down it, narrow across and long in the fall; a whirl has ropes wound round it.
    vec4 hySurf( vec3 p, vec4 w ) {
      float t = hyT * hyK.z, r = ( min( w.x, .1 ) + .012 ) * min( hyK.x, .5 + .5 * hyK.x ) * ( 1. - .45 * w.z );
      vec4 a = hyL( p, vec3( .95, .62, .95 ), t * .1 ), b = hyL( p + a.xyz * .0035, vec3( 2.5, .72, 2.5 ), t * .3 );
      b = vec4( - 2. * sign( b.w ) * b.xyz, .55 - 2. * abs( b.w ) );   // creased: strands with sharp folds between them
      vec4 c = hyL( p + b.xyz * .001, vec3( 6., 1.3, 6. ), t * .7 ); c = vec4( - 2. * sign( c.w ) * c.xyz, .5 - 2. * abs( c.w ) );
      vec4 h = a * ( .5 * r ) + b * ( .27 * r ) + c * ( .085 * r );
      if ( w.z > .001 ) {
        float q = dot( p.xz, p.xz ) + 1e-4, an = atan( p.z, p.x ) * 5. - p.y * 24. + t * 2.6 + a.w * 1.6, m = .24 * r * w.z;
        h += vec4( vec3( - p.z / q * 5., -24., p.x / q * 5. ) * cos( an ) * m, sin( an ) * m );
        an = an * 2.2 + 3. * b.w; h += vec4( vec3( - p.z / q * 11., -52., p.x / q * 11. ) * cos( an ) * m * .3, sin( an ) * m * .3 );
      }
      return h * ( 1. - .85 * w.w );
    }`;
  // Light on spray, sheets and mist: worked out at the points, by the scene's own lamps. n: the way it faces, v: to the eye (both in view space).
  const LIT = `
    vec3 hyLit( vec3 at, vec3 n, vec3 v, float wrap, float through ) {
      vec3 e = ambientLightColor;
      #if NUM_HEMI_LIGHTS > 0
        e += mix( hemisphereLights[ 0 ].groundColor, hemisphereLights[ 0 ].skyColor, .8 + .2 * dot( n, hemisphereLights[ 0 ].direction ) ) * 1.45;
      #endif
      #if NUM_DIR_LIGHTS > 0
        { vec3 l = directionalLights[ 0 ].direction; e += directionalLights[ 0 ].color * ( max( 0., ( dot( n, l ) + wrap ) / ( 1. + wrap ) ) * .8 + through * pow( max( dot( - l, v ), 0. ), 5. ) ); }
      #endif
      #if NUM_POINT_LIGHTS > 0
        for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) { vec3 d = pointLights[ i ].position - at; float q = length( d ), c = pointLights[ i ].distance; if ( c > 0. && q < c ) e += pointLights[ i ].color * pow( 1. - q / c, max( pointLights[ i ].decay, .01 ) ) * ( .45 + .4 * dot( n, d / q ) ); }
      #endif
      return e * RECIPROCAL_PI;
    }`;
  const HEAD = '#define HY_VERTEX\n#include <common>\n#include <fog_pars_vertex>\n#include <skinning_pars_vertex>\n#include <lights_pars_begin>\n#include <logdepthbuf_pars_vertex>\n' + NOISE + LIT;
  const FRAG = '#include <common>\n#include <fog_pars_fragment>\n#include <logdepthbuf_pars_fragment>\n' + NOISE;
  // Drawn over the picture with their cover worked in, in the light of the scene: the look (look.js materials) then leaves the blend as it is.
  const END = '#include <tonemapping_fragment>\n#include <encodings_fragment>\n#include <fog_fragment>\ngl_FragColor.rgb *= gl_FragColor.a;';
  function thin(U, vertexShader, fragmentShader, defines = {}) {
    return K.mat.shader({ uniforms: { ...LIGHTS(), ...SKYFOG(), ...U }, vertexShader: HEAD + vertexShader, fragmentShader: FRAG + fragmentShader, defines, lights: true, fog: true, transparent: true, depthWrite: false, premultipliedAlpha: true, side: T.DoubleSide });
  }

  // ------------------------------------------------------------------ the skin's materials
  const SKINV = (sh, inset) => { sh.vertexShader = `#define HY_VERTEX\nattribute vec4 hyW; varying vec4 hyV; varying vec3 hyP, hyB; varying mat3 hyM;\n` + sh.vertexShader.replace('#include <common>', '#include <common>\n' + NOISE + SURF)
    .replace('#include <begin_vertex>', `vec3 transformed = position; hyP = position; hyB = normal; hyV = hyW;
      transformed += normal * ( ${inset ? `- hyW.x * ${inset} + ` : ''}hySurf( position, hyW ).w );
      #ifdef USE_SKINNING
        hyM = normalMatrix * mat3( skinMatrix );
      #else
        hyM = normalMatrix;
      #endif`); };
  const FOAM = `
    // White water: streaks in the run-off, the crests of the masses, and wherever the body is thin and broken.
    float hyFoam( vec3 p, vec4 w, float up, float crest ) {
      float t = hyT * hyK.z; vec3 q = p; if ( w.z > .01 ) { float a = w.z * ( p.y * 7. - t * .55 ); q.xz = mat2( cos( a ), - sin( a ), sin( a ), cos( a ) ) * p.xz; }
      float a = hyL( q, vec3( 3.6, .7, 3.6 ), t * .5 ).w, b = hyL( q, vec3( 9.5, 1.7, 9.5 ), t * .95 ).w, c = hyL( q, vec3( 27., 7., 27. ), t * 2. ).w;
      float m = a * .62 + ( 1. - 2.4 * abs( b ) ) * .3 + c * .26 + crest * .3 + w.y * ( .55 - .25 * w.z ) + max( up, 0. ) * .16 + smoothstep( .11, 0., p.y - hySea ) * .36;
      return smoothstep( .0, .62, m - .3 + ( hyK.y - 1. ) * ( hyK.y > 1. ? .22 : .42 ) ) * ( 1. - .9 * w.w );
    }`;
  function waterMaterial(U, see) {
    const m = K.mat.physical({ color: '#ffffff', roughness: .06, metalness: 0, transmission: see ? 1 : 0, ior: 1.33, thickness: .12, attenuationDistance: 1e9, envMapIntensity: 1.15 });
    m.userData.keep = m.userData.keepEnv = true;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U); SKINV(sh);
      sh.fragmentShader = 'varying vec4 hyV; varying vec3 hyP, hyB; varying mat3 hyM; uniform vec3 hyDeep, hyGlow, hyWhite;\n' + sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + SURF + FOAM)
        .replace('#include <normal_fragment_maps>', `
          vec3 hyn = normalize( hyB ); vec4 hys = hySurf( hyP, hyV ); float hyRun = hyT * hyK.z, hyRough = ( .35 + .65 * hyK.x ) * ( 1. - .7 * hyV.w );
          vec3 hyg = hys.xyz + hyRough * ( hyL( hyP, vec3( 14., 4.2, 14. ), hyRun * 1.4 ).xyz * .0021 + hyL( hyP, vec3( 34., 13., 34. ), hyRun * 2.6 ).xyz * .0006 );
          normal = normalize( hyM * ( hyn - ( hyg - hyn * dot( hyg, hyn ) ) ) );
          float hyF = hyFoam( hyP, hyV, hyn.y, hys.w / ( .3 * ( hyV.x + .012 ) * max( hyK.x, .05 ) ) );
          roughnessFactor = mix( roughnessFactor, .8, hyF ); diffuseColor.rgb = hyWhite;`)
        .replace('#include <transmission_fragment>', `{
          vec3 v = geometry.viewDir; float facing = max( dot( normal, v ), 0. ), deep = hyV.x * mix( .5, 2.1, facing );
          // the light inside: what the sky and the sun send in and the water throws back, and the sun through its thin parts
          vec3 inside = ambientLightColor, sun = vec3( 0. ); float shine = 0.;
          #if NUM_HEMI_LIGHTS > 0
            inside += mix( hemisphereLights[ 0 ].groundColor, hemisphereLights[ 0 ].skyColor, .5 + .4 * dot( normal, hemisphereLights[ 0 ].direction ) );
          #endif
          #if NUM_DIR_LIGHTS > 0
            sun = directionalLights[ 0 ].color; inside += sun * ( .22 + .3 * max( dot( normal, directionalLights[ 0 ].direction ), 0. ) );
            shine = pow( max( dot( - directionalLights[ 0 ].direction, v ), 0. ), 3. ) * exp( - deep * 14. ) + .22 * exp( - deep * 22. );
          #endif
          vec3 clear = exp( - ( 1. - hyDeep ) * deep * 11. );
          vec3 body = ( hyDeep * inside * ( 1. - clear ) * .8 + hyGlow * sun * shine * .55 ) * RECIPROCAL_PI;
          #ifdef USE_TRANSMISSION
            // bent by the shape of the body and its larger folds only, and softer the deeper it is: the fine ripples would tear what is behind it to threads
              vec3 hyg2 = hys.xyz * .55, n = inverseTransformDirection( normalize( hyM * ( hyn - ( hyg2 - hyn * dot( hyg2, hyn ) ) ) ), viewMatrix );
            vec4 through = getIBLVolumeRefraction( n, normalize( cameraPosition - vWorldPosition ), .12 + 1.6 * deep + .06 * hyRough, vec3( 1. ), material.specularColor, material.specularF90, vWorldPosition, modelMatrix, viewMatrix, projectionMatrix, 1.33, deep, vec3( 1. ), 1e9 );   // no colour lost on the way through: a distance of 0 here is 0 / 0 in three's applyVolumeAttenuation, not a number on most GPUs (a black body)
            body += through.rgb * clear;
          #endif
          body *= 1. - .5 * hyV.w;   // the eyes and the mouth are dark
          #ifdef USE_TRANSMISSION
          #else
            body += mix( hyDeep, hyGlow, .55 ) * inside * clear * .55 * RECIPROCAL_PI;
          #endif
          totalDiffuse = mix( body, totalDiffuse, hyF );
        }`);
    };
    m.customProgramCacheKey = () => '616-hydro-skin'; return m;
  }
  // The bubbles inside: the same mesh drawn in, full of holes, seen only through the skin.
  function coreMaterial(U) {
    const m = K.mat({ color: '#cfeeee', roughness: .9 }); m.userData.keep = true;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U); SKINV(sh, '.36');
      sh.fragmentShader = 'varying vec4 hyV; varying vec3 hyP, hyB; varying mat3 hyM; uniform vec3 hyDeep, hyGlow, hyWhite;\n' + sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
        .replace('#include <map_fragment>', `float hyc = hyL( hyP, vec3( 2.2, 1.1, 2.2 ), hyT * hyK.z * .22 ).w * .7 + hyL( hyP, vec3( 6.5, 3., 6.5 ), hyT * hyK.z * .5 ).w * .5 + hyV.y * .35 + ( hyK.y - 1. ) * .2;
          if ( hyc < -.12 + .55 * rand( gl_FragCoord.xy * .013 ) ) discard; diffuseColor.rgb = mix( hyGlow * .5, hyWhite * .85, smoothstep( .0, .75, hyc ) );`);
    };
    m.customProgramCacheKey = () => '616-hydro-core'; return m;
  }
  function shadeMaterial(U) {
    const m = K.mat.depth({ depthPacking: T.RGBADepthPacking });
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = '#define HY_VERTEX\nattribute vec4 hyW;\n' + sh.vertexShader.replace('#include <common>', '#include <common>\n' + NOISE + SURF).replace('#include <begin_vertex>', 'vec3 transformed = position + normal * hySurf( position, hyW ).w;'); };
    m.customProgramCacheKey = () => '616-hydro-shade'; return m;
  }

  // ------------------------------------------------------------------ falling sheets
  // Each is a strip let go along a line on the body. A piece of it that has fallen for `age` left the body that long ago, so what is drawn on it is found by when it left:
  // the streaks travel with the water and draw out as it gathers speed, and a hand that moves leaves its water behind it.
  const SHEETV = `
    attribute vec4 hyA; attribute vec3 hyX, hyO; varying vec4 hyU; varying vec3 hyE; varying float hyFar;
    void main() {
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      vec3 transformed = position;
      #include <skinning_vertex>
      #ifdef USE_SKINNING
        vec3 ax = mat3( skinMatrix ) * hyX, ou = mat3( skinMatrix ) * hyO;
      #else
        vec3 ax = hyX, ou = hyO;
      #endif
      float life = abs( hyA.w ) * ( .6 + .4 * hyJ.x ), age = hyA.y * life, seed = hyA.z, left = hyT - age;
      vec4 w = hyTex( vec3( seed, left * .35, seed * 1.3 ) ) * 2. - 1., w2 = hyTex( vec3( hyA.x * .13 + seed, left * .9, .3 ) ) * 2. - 1.;
      vec3 p = transformed + ax * ( 1. + .35 * age ) + ou * age * ( 1. - .22 * age ) * ( 1. + .5 * w.w );
      p += ( w.xyz * .012 + w2.xyz * .014 ) * hyK.x * min( age * 1.6, 1. ); p.y -= .5 * age * age;
      float land = smoothstep( hySea - .004, hySea + .05, p.y ); p.y = max( p.y, hySea );
      vec4 mvPosition = modelViewMatrix * vec4( p, 1. );
      vec3 n = normalize( normalMatrix * ( objectNormal + w2.xyz * .5 ) );
      hyE = hyLit( mvPosition.xyz, n, normalize( - mvPosition.xyz ), .55, .5 ); hyU = vec4( hyA.x, age, seed, land ); hyFar = length( ax );
      gl_Position = projectionMatrix * mvPosition;
      #include <logdepthbuf_vertex>
      #include <fog_vertex>
    }`;
  const SHEETF = `
    uniform vec3 hyGlow, hyWhite; varying vec4 hyU; varying vec3 hyE; varying float hyFar;
    void main() {
      #include <logdepthbuf_fragment>
      float age = hyU.y, left = hyT - age, x = hyU.x * hyFar;
      vec3 c = vec3( x * 5. + hyU.z, left * .5, hyU.z * 3.1 );
      float a = hyTex( c ).a * 2. - 1., b = hyTex( vec3( x * 17. + hyU.z, left * 1.3, hyU.z * 5. ) ).a * 2. - 1., d = hyTex( vec3( x * 46., left * 5.5, hyU.z ) ).a * 2. - 1.;
      float body = a * .42 + ( 1. - 3. * abs( b ) ) * .42 + d * ( .34 + .3 * age );
      float edge = 1. - pow( abs( hyU.x ), 3. );
      float k = smoothstep( 0., .42, body + .3 * edge - .3 - age * .3 + ( hyJ.x - 1. ) * .3 ) * edge * smoothstep( 0., .3, age ) * hyU.w * min( hyJ.x * 2., 1. );
      if ( k < .01 ) discard;
      gl_FragColor = vec4( mix( hyGlow * .5, hyWhite, .35 + .65 * smoothstep( -.1, .6, body ) ) * hyE, k * ( .26 + .56 * smoothstep( .1, .8, body ) ) );
      ${END}
    }`;
  function sheets(M, sea, n, R) {
    const p = [], nn = [], si = [], sw = [], A = [], X = [], O = [], idx = [], ACROSS = 5, DOWN = 16, picks = [], far = .024, got = [], d = V(), nv = V(), ax = V();
    // From the undersides first (arms, hands, jaw, chest), then off the shoulders and whatever is white, thrown outward.
    for (let tries = 0; picks.length < n && tries < n * 160; tries++) {
      const i = (R() * M.n) | 0, y = M.P[i * 3 + 1], ny = M.N[i * 3 + 1], air = M.hw[i * 4 + 1], under = tries < n * 60; if (y < sea + .08 || M.hw[i * 4 + 3] > .2) continue;
      if (under ? ny > -.45 : ny < -.2 && R() < .7 || R() > .15 + air) continue; if (M.hw[i * 4 + 2] > .5 && R() < .6 || M.names[M.si[i * 4]] === 'head' && R() < .85) continue;
      const x = M.P[i * 3], z = M.P[i * 3 + 2]; if (got.some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 < far * far)) continue; got.push([x, y, z]); picks.push([i, under]);
    }
    for (const [i, under] of picks) {
      nv.fromArray(M.N, i * 3); const y = M.P[i * 3 + 1], r = M.hw[i * 4], bone = M.si[i * 4], seed = R() * 40, drop = Math.sqrt(2 * Math.max(.05, y - sea)), life = drop * (under ? .55 + R() * .5 : .5 + R() * .35), wide = (.6 + R() * .8) * (r * .36 + .007);
      // along the limb where it lies across, round it where it stands
      ax.copy(M.dirs[bone]); ax.addScaledVector(nv, -ax.dot(nv)); ax.y *= .35; if (ax.length() < .45 || Math.abs(M.dirs[bone].y) > .85) ax.set(-nv.z, 0, nv.x); if (ax.lengthSq() < .01) ax.set(1, 0, 0); ax.normalize().multiplyScalar(wide);
      const o = under ? .02 + R() * .05 : .1 + R() * .16, up = under ? 0 : R() * .12 * Math.max(0, nv.y + .3), at = p.length / 3; d.set(nv.x * o + (R() - .5) * .04, up, nv.z * o + (R() - .5) * .04); M.back(bone, d); M.back(bone, ax); nv.fromArray(M.nor, i * 3);
      for (let v = 0; v <= DOWN; v++) for (let u = 0; u <= ACROSS; u++) {
        const e = u / ACROSS * 2 - 1, h = Math.sqrt(Math.max(0, 1 - e * e * .8)); p.push(M.pos[i * 3] - nv.x * r * .25, M.pos[i * 3 + 1] - nv.y * r * .25, M.pos[i * 3 + 2] - nv.z * r * .25); nn.push(nv.x, nv.y, nv.z); for (let k = 0; k < 4; k++) { si.push(M.si[i * 4 + k]); sw.push(M.sw[i * 4 + k]); }
        A.push(e, (v / DOWN) ** 1.15, seed, life * (.72 + .28 * h)); X.push(ax.x * e, ax.y * e, ax.z * e); O.push(d.x, d.y, d.z);
        if (u && v) { const q = at + v * (ACROSS + 1) + u; idx.push(q, q - 1, q - ACROSS - 2, q, q - ACROSS - 2, q - ACROSS - 1); }
      }
    }
    return geometry(p, idx, { normal: [nn, 3], skinIndex: [new Uint8Array(si), 4], skinWeight: [sw, 4], hyA: [A, 4], hyX: [X, 3], hyO: [O, 3] });
  }
  function geometry(p, idx, more) {
    const g = new T.BufferGeometry(), F = (a, n) => new T.BufferAttribute(ArrayBuffer.isView(a) ? a : new Float32Array(a), n); g.setAttribute('position', F(p, 3)); for (const k in more) g.setAttribute(k, F(...more[k]));
    g.setIndex(idx); g.boundingSphere = new T.Sphere(V(0, .5, 0), 2.5); g.boundingBox = new T.Box3(V(-1, 0, -1), V(1, 1.2, 1)); return g;
  }

  // ------------------------------------------------------------------ drops and mist
  // hyA: corner, a number of its own, size. hyC: born (a share of its life, or the time in a burst), life, weight, drag. hyO: the way it is thrown.
  const DROPV = `
    attribute vec4 hyA, hyC; attribute vec3 hyO; varying vec4 hyU; varying vec3 hyE; varying float hyY;
    void main() {
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      vec3 transformed = position;
      #include <skinning_vertex>
      vec3 ou = hyO;
      #ifdef USE_SKINNING
        ou = mat3( skinMatrix ) * ou;
      #endif
      float life = hyC.y, age, show = 1.;
      #ifdef HY_BURST
        age = hyT - hyC.x; show = step( 0., age ) * step( age, life ); age = clamp( age, 0., life );
      #else
        age = fract( hyT / life + hyC.x ) * life;
      #endif
      float u = age / life, k = hyC.w, far = ( 1. - exp( - k * age ) ) / k, seed = hyA.z;
      vec3 vel = ou * exp( - k * age ) - vec3( 0., hyC.z * age, 0. ), p = transformed + ou * far; p.y -= .5 * hyC.z * age * age;
      vec4 w = hyTex( p * .9 + vec3( seed, hyT * .06, 0. ) ) * 2. - 1.; p += w.xyz * .035 * min( age, 1. );
      float size = hyA.w;
      #ifdef HY_MIST
        size *= .55 + 1.1 * u; float a = smoothstep( 0., .18, u ) * smoothstep( 1., .45, u ) * hyJ.z * mix( .32, .1, fract( seed * 3.7 ) );
      #else
        size *= 1. - .45 * u; float a = smoothstep( 0., .03, u ) * smoothstep( 1., .7, u ) * step( hySea, p.y );
        show *= step( fract( seed * 7.13 ), hyJ.y * .55 );
      #endif
      vec4 mvPosition = modelViewMatrix * vec4( p, 1. ); vec3 v = normalize( - mvPosition.xyz );
      hyE = hyLit( mvPosition.xyz, normalize( normalMatrix * normalize( objectNormal + vec3( 0., .3, 0. ) ) ), v, .8, .6 );
      float s = length( modelViewMatrix[ 0 ].xyz ), r = size * s; vec2 c = hyA.xy;
      #ifdef HY_MIST
        a *= smoothstep( r * .3, r * 1.8, - mvPosition.z ); mvPosition.xy += c * r * show; mvPosition.xyz += v * r * .3;
      #else
        // drawn out the way it goes
        vec2 d = ( modelViewMatrix * vec4( vel, 0. ) ).xy; float l = length( d ) / s, f = 1. + min( l * 3.4, 4. ); d = l > 1e-4 ? normalize( d ) : vec2( 0., 1. );
        mvPosition.xy += ( d * c.y * f + vec2( d.y, - d.x ) * c.x ) * r * show; a *= smoothstep( r, r * 6., - mvPosition.z );
      #endif
      hyU = vec4( c, seed, a * show ); hyY = p.y - hySea + c.y * size;
      gl_Position = projectionMatrix * mvPosition;
      #include <logdepthbuf_vertex>
      #include <fog_vertex>
    }`;
  const DROPF = `
    uniform vec3 hyGlow, hyWhite; varying vec4 hyU; varying vec3 hyE; varying float hyY;
    void main() {
      #include <logdepthbuf_fragment>
      vec2 c = hyU.xy; float r = length( c );
      #ifdef HY_MIST
        float n = hyTex( vec3( c * .26 + hyU.z, hyT * .035 + hyU.z ) ).a * 2. - 1., m = hyTex( vec3( c * .55 + hyU.z * 2., hyT * .08 ) ).a * 2. - 1.;
        float g = max( 1. - r * r, 0. ), k = g * g * smoothstep( -.35, .75, n * 1.15 + m * .55 + .3 * g ) * hyU.w * smoothstep( 0., .06, hyY );
        vec3 col = hyWhite;
      #else
        float n = hyTex( vec3( c * vec2( .32, .16 ) + hyU.z, hyU.z * 1.7 ) ).a * 2. - 1.;
        float k = smoothstep( 1., .1, r + n * .6 ) * smoothstep( 1., .75, r ) * hyU.w * step( 0., hyY ) * .9;
        vec3 col = mix( hyGlow, hyWhite, .8 );
      #endif
      if ( k < .004 ) discard;
      gl_FragColor = vec4( col * hyE, min( k, 1. ) );
      ${END}
    }`;
  const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  // list: { p, n, v, si, sw, seed, size, born, life, weight, drag }
  function specks(list, skinned) {
    const p = [], n = [], A = [], C = [], O = [], si = [], sw = [], idx = [];
    for (const q of list) { const o = p.length / 3; for (const [x, y] of CORNERS) { p.push(...q.p); n.push(...q.n); A.push(x, y, q.seed, q.size); C.push(q.born, q.life, q.weight, q.drag); O.push(...q.v); if (skinned) { si.push(...q.si); sw.push(...q.sw); } } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    return geometry(p, idx, { normal: [n, 3], hyA: [A, 4], hyC: [C, 4], hyO: [O, 3], ...(skinned ? { skinIndex: [new Uint8Array(si), 4], skinWeight: [sw, 4] } : {}) });
  }
  function sprayOf(M, sea, n, R, grain) {
    const L = []; for (let t = 0; L.length < n && t < n * 40; t++) {
      const i = (R() * M.n) | 0, y = M.P[i * 3 + 1], air = M.hw[i * 4 + 1]; if (y < sea + .01 || R() > .1 + air * 1.1) continue; const N = M.N.subarray(i * 3, i * 3 + 3), f = R() < .2 ? .34 : .13, sp = f * (.3 + R());
      const v = V(N[0] * sp + (R() - .5) * .12, N[1] * sp * .8 + R() * .2, N[2] * sp + (R() - .5) * .12), big = R() ** 3, up = v.y; M.back(M.si[i * 4], v);
      L.push({ p: M.pos.subarray(i * 3, i * 3 + 3), n: M.nor.subarray(i * 3, i * 3 + 3), v, si: M.si.subarray(i * 4, i * 4 + 4), sw: M.sw.subarray(i * 4, i * 4 + 4), seed: R() * 50, size: (.0009 + .0032 * big) * grain, born: R(), life: Math.min(1.7, up + Math.sqrt(up ** 2 + 2 * (y - sea))) * (.75 + .25 * R()), weight: 1, drag: .7 });
    } return L;
  }
  function mistOf(M, sea, n, R) {
    const L = [], foot = [], edge = []; for (let i = 0; i < M.n; i += 7) { const y = M.P[i * 3 + 1]; if (Math.abs(y - sea) < .06) foot.push(i); if (/fore|hand|ring/.test(M.names[M.si[i * 4]])) edge.push(i); }   // off the arms, not over the chest and the face
    for (let j = 0; j < n; j++) {
      const low = foot.length && (j < n * .72 || !edge.length), i = low ? foot[(R() * foot.length) | 0] : edge[(R() * edge.length) | 0], x = M.P[i * 3], z = M.P[i * 3 + 2], a = R() * 6.3, b = low ? 0 : M.si[i * 4], r = low ? .03 + R() * .16 : .02, N = [Math.cos(a) * .5, .7, Math.sin(a) * .5];
      L.push({ p: M.home(b, V(x + Math.cos(a) * r, low ? sea + .01 + R() * .03 : M.P[i * 3 + 1], z + Math.sin(a) * r)), n: N, v: M.back(b, V(Math.cos(a) * .1 * R(), low ? .03 + R() * .1 : -.04 - R() * .12, Math.sin(a) * .1 * R())), si: low ? [0, 0, 0, 0] : M.si.subarray(i * 4, i * 4 + 4), sw: M.sw.subarray(i * 4, i * 4 + 4), still: low, seed: R() * 50, size: (low ? .13 : .1) * (.6 + R() * .9), born: R(), life: 2.6 + R() * 3, weight: 0, drag: .5 });
    } return L;
  }

  // ------------------------------------------------------------------ the sea round it: heaped up, ringed, and white
  // hyR: reach of the patch, how high it heaps, a ring running out (its radius, how strong)
  const SEA = `
    uniform vec4 hyR;
    float hyH( vec2 p ) {
      float r = length( p ), e = smoothstep( hyR.x, hyR.x * .3, r ); vec4 a = hyL( vec3( p.x, hyT * .05, p.y ), vec3( 1.7 ), 0. ), b = hyL( vec3( p.x, hyT * .11, p.y ), vec3( 5. ), 0. );
      float h = hyR.y * ( .03 * exp( - r * r * 14. ) + .008 * sin( 34. * r - hyT * 5. + a.w * 3. ) * exp( - r * 2.6 ) + .02 * a.w + .007 * b.w ) + hyR.w * .035 * exp( - pow( ( r - hyR.z ) * 16., 2. ) );
      return max( h + .012, 0. ) * e + .0012;
    }`;
  function seaMaterial(U, sea) {
    const m = K.mat.physical({ color: sea, roughness: .18, metalness: 0, transparent: true, premultipliedAlpha: true, envMapIntensity: .9 }); m.userData.keep = m.userData.keepEnv = true;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = '#define HY_VERTEX\nvarying vec2 hyQ;\n' + sh.vertexShader.replace('#include <common>', '#include <common>\n' + NOISE + SEA).replace('#include <begin_vertex>', 'vec3 transformed = position; hyQ = position.xz; transformed.y = hySea + hyH( hyQ );');
      sh.fragmentShader = 'varying vec2 hyQ; uniform mat3 normalMatrix; uniform vec3 hyWhite, hyGlow;\n' + sh.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + SEA)
        .replace('#include <normal_fragment_maps>', `
          float hyr = length( hyQ ), hye = .006, hy0 = hyH( hyQ ); vec2 hyd = hyQ / max( hyr, 1e-3 );
          vec3 hys = hyL( vec3( hyQ.x, hyT * .3, hyQ.y ), vec3( 13. ), 0. ).xyz * .0011;
          vec3 hyup = vec3( ( hy0 - hyH( hyQ + vec2( hye, 0. ) ) ) / hye - hys.x, 1., ( hy0 - hyH( hyQ + vec2( 0., hye ) ) ) / hye - hys.z ); normal = normalize( normalMatrix * hyup );
          // foam carried outward: two copies, each starting again while the other is in full view
          float hyf = 0.; for ( int i = 0; i < 2; i ++ ) { float u = fract( hyT * .22 + float( i ) * .5 ); vec2 q = hyQ - hyd * u * .16; float n = hyL( vec3( q.x, float( i ) * .37, q.y ), vec3( 4.2 ), 0. ).w, l = hyL( vec3( q.x, .6 + float( i ) * .21, q.y ), vec3( 12. ), 0. ).w, f = hyL( vec3( q.x, .2, q.y ), vec3( 36. ), 0. ).w;
            hyf += ( n * .5 + ( 1. - 3. * abs( l ) ) * .38 + f * .2 ) * ( 1. - abs( u * 2. - 1. ) ); }
          float hyin = smoothstep( hyR.x, 0., hyr ); hyf += hyin * hyin * 1.05 - .55 + ( hyK.y - 1. ) * .3 + ( hy0 - .012 ) * 9. + hyR.w * .6 * exp( - pow( ( hyr - hyR.z ) * 11., 2. ) );
          hyf = smoothstep( .05, .6, hyf ) * smoothstep( hyR.x, hyR.x * .72, hyr );
          diffuseColor.rgb = mix( mix( diffuseColor.rgb, hyGlow * .22, .5 * hyin * hyin ), hyWhite * .95, hyf ); roughnessFactor = mix( roughnessFactor, .85, hyf );
          diffuseColor.a = max( hyf, smoothstep( hyR.x * .95, hyR.x * .45, hyr ) );`);
    };
    m.customProgramCacheKey = () => '616-hydro-sea'; return m;
  }
  let disc = null;
  function patch(U, sea, reach) {
    if (!disc) { const p = [0, 0, 0], n = [0, 1, 0], idx = [], A = 96, B = 44; for (let j = 1; j <= B; j++) for (let i = 0; i < A; i++) { const r = (j / B) ** 1.25, a = i / A * 2 * PI; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); n.push(0, 1, 0); const o = 1 + (j - 1) * A + i, e = 1 + (j - 1) * A + (i + 1) % A; if (j === 1) idx.push(0, e, o); else idx.push(o - A, e, o, o - A, e - A, e); } disc = geometry(p, idx, { normal: [n, 3] }); }
    const g = disc.clone(); g.scale(reach, 1, reach); g.boundingSphere = new T.Sphere(V(0, 0, 0), 3); const m = new T.Mesh(g, seaMaterial(U, sea)); m.receiveShadow = true; m.renderOrder = 1; m.name = 'Churned water'; return m;
  }

  // ------------------------------------------------------------------ a splash
  // A crown of water thrown up from a ring, in two walls; each part of a wall is found by when it left, as in the sheets.
  const CROWNV = `
    attribute vec4 hyA; uniform vec4 hyC0; varying vec4 hyU; varying vec3 hyE;
    void main() {
      float th = hyA.x, wall = hyA.z, seed = hyK.w + wall * .37, R = hyC0.x; vec2 o = vec2( cos( th ), sin( th ) );
      vec4 f = hyTex( vec3( o * .16 + .5, seed ) ) * 2. - 1., g = hyTex( vec3( o * .62, seed * 1.9 ) ) * 2. - 1.;
      float peak = mix( .62, .27, wall ) * hyC0.y * ( 1. + .7 * f.w + .3 * g.w ), vy = sqrt( max( peak, .01 ) * 2. ), run = mix( .22, .42, wall ) * ( 1. + .4 * f.x );
      float left = hyA.y * mix( .75, .5, wall ), age = max( hyT - left, 0. ), on = step( .0001, hyT - left ), vy1 = vy * ( 1. - .72 * hyA.y );
      vec3 p = vec3( o.x, 0., o.y ) * ( R * ( .55 + .5 * wall ) + run * age ) + vec3( hyC0.z, 0., hyC0.w ) * age * vy1; p.y = vy1 * age - .5 * age * age;
      vec4 w = hyTex( vec3( o * .5, left * .8 + seed ) ) * 2. - 1.; p += w.xyz * .05 * min( age, 1. );
      float land = smoothstep( -.02, .05, p.y ); p.y = max( p.y, 0. ) + hySea;
      vec4 mvPosition = modelViewMatrix * vec4( p, 1. ); vec3 n = normalize( normalMatrix * normalize( vec3( o.x, .25, o.y ) + w.xyz * .6 ) );
      hyE = hyLit( mvPosition.xyz, n, normalize( - mvPosition.xyz ), .6, .55 ); hyU = vec4( th, left + wall * 7., age, on * land );
      gl_Position = projectionMatrix * mvPosition;
      #include <logdepthbuf_vertex>
      #include <fog_vertex>
    }`;
  const CROWNF = `
    uniform vec3 hyGlow, hyWhite; varying vec4 hyU; varying vec3 hyE;
    void main() {
      #include <logdepthbuf_fragment>
      vec2 o = vec2( cos( hyU.x ), sin( hyU.x ) ); float s = hyU.y, age = hyU.z;
      float a = hyTex( vec3( o * .55, s * .5 + hyK.w ) ).a * 2. - 1., b = hyTex( vec3( o * 1.9, s * 1.1 ) ).a * 2. - 1., c = hyTex( vec3( o * 5.5, s * 3.4 ) ).a * 2. - 1.;
      float body = a * .5 + ( 1. - 2.4 * abs( b ) ) * .36 + c * ( .22 + .25 * age );
      float k = smoothstep( 0., .5, body + .34 - age * .34 - .3 * smoothstep( .2, 1.1, age ) - .5 * step( 6.9, s ) * smoothstep( .5, 1.3, age ) + ( hyJ.w - 1. ) * .25 ) * hyU.w * min( 1., hyJ.w * 2. );
      if ( k < .01 ) discard;
      gl_FragColor = vec4( mix( hyGlow * .5, hyWhite, .3 + .7 * smoothstep( -.1, .55, body ) ) * hyE, k * ( .5 + .36 * smoothstep( 0., .6, body ) ) );
      ${END}
    }`;
  const colours = c => ({ hyDeep: C(c.deep || '#175663'), hyGlow: C(c.glow || '#4fb3ae'), hyWhite: C(c.foam || '#eef5f5') }), C = h => new T.Color(h);
  const strength = (i = 1) => { const o = typeof i === 'number' ? { all: i } : i, a = o.all ?? 1, q = {}; for (const n of ['churn', 'flow', 'foam', 'cascade', 'spray', 'mist', 'splash']) q[n] = Math.max(0, o[n] ?? (n === 'flow' ? Math.sqrt(a) : a)); return q; };
  function tune(U, q) { U.hyK.value.set(q.churn, q.foam, q.flow, U.hyK.value.w); U.hyJ.value.set(q.cascade, q.spray, q.mist, q.splash); }
  const uniforms = (seed, col) => ({ hyN: { value: noise() }, hyT: { value: 0 }, hySea: { value: 0 }, hyK: { value: new T.Vector4(1, 1, 1, seed) }, hyJ: { value: new T.Vector4(1, 1, 1, 1) }, hyR: { value: new T.Vector4(1, 1, 0, 0) }, hyC0: { value: new T.Vector4(.2, 1, 0, 0) }, ...Object.fromEntries(Object.entries(colours(col || {})).map(([k, v]) => [k, { value: v }])) });
  const stay = m => { m.frustumCulled = false; m.userData.keep = m.userData.noContact = m.userData.dynamic = true; return m; };
  // When a still is taken (engine.js freeze), so that a clock can be set to arrive at its own moment with it.
  const stillAt = S => S.still ?? window.SC?.[S.key]?.still ?? 6;
  const clockOf = (S, moment) => t => moment == null ? t : t + moment - stillAt(S);

  function splash(S, o = {}) {
    const size = o.size || 20, tau = Math.sqrt(size / G), R = rng((o.seed || 1) * 71 + 5), few = lite() ? .4 : 1, U = uniforms((o.seed || 1) * .173 % 1, o.colours), q = strength(o.intensity), g = new T.Group(); tune(U, q); U.hySea.value = 0;
    const power = o.power ?? 1, ring = o.radius ?? .2, [lx, lz] = o.lean || [0, 0]; U.hyC0.value.set(ring, power, lx, lz); U.hyR.value.set(1.5, .35, 0, 0);
    const p = [], A = [], idx = [], AR = few < 1 ? 80 : 150, UP = 26; for (const wall of [0, 1]) { const at = p.length / 3; for (let j = 0; j <= UP; j++) for (let i = 0; i <= AR; i++) { p.push(0, 0, 0); A.push(i / AR * 2 * PI, j / UP, wall, 0); if (i && j) { const e = at + j * (AR + 1) + i; idx.push(e, e - 1, e - AR - 2, e, e - AR - 2, e - AR - 1); } } }
    const crown = stay(new T.Mesh(geometry(p, idx, { hyA: [A, 4] }), thin(U, CROWNV, CROWNF))); crown.name = 'Splash'; crown.renderOrder = 4;
    const drops = [], cloud = [];
    for (let i = 0; i < 7000 * few; i++) { const a = R() * 2 * PI, wide = R(), up = Math.sqrt(2 * power * (.12 + .75 * R() * (1 - wide * .55))), out = (.12 + .55 * wide) * (.5 + R() * .7), v = [Math.cos(a) * out + lx * up, up, Math.sin(a) * out + lz * up], born = R() ** 1.6 * .8; drops.push({ p: [Math.cos(a) * ring * (.5 + .6 * R()), 0, Math.sin(a) * ring * (.5 + .6 * R())], n: [Math.cos(a), .4, Math.sin(a)], v, seed: R() * 50, size: (.0022 + .0085 * R() ** 4) * (o.grain ?? 1), born, life: up * 2.05, weight: 1, drag: .28 }); }
    for (let i = 0; i < 46 * few; i++) { const a = R() * 2 * PI, r = ring * (.4 + R()); cloud.push({ p: [Math.cos(a) * r, .03, Math.sin(a) * r], n: [Math.cos(a) * .6, .7, Math.sin(a) * .6], v: [Math.cos(a) * (.1 + R() * .4), .1 + R() * .55 * power, Math.sin(a) * (.1 + R() * .4)], seed: R() * 50, size: .12 + R() * .15, born: R() * .6, life: 2 + R() * 2.4, weight: 0, drag: 1.3 }); }
    const dr = stay(new T.Mesh(specks(drops), thin(U, DROPV, DROPF, { HY_BURST: 1 }))), mi = stay(new T.Mesh(specks(cloud), thin({ ...U, hyJ: { value: new T.Vector4(1, 1, 1, 1) } }, DROPV, DROPF, { HY_BURST: 1, HY_MIST: 1 }))); dr.name = 'Splash drops'; mi.name = 'Splash mist'; dr.renderOrder = 5; mi.renderOrder = 6;
    const sea = stay(patch(U, o.colours?.sea || '#1b4652', 1.5)); g.add(sea, crown, dr, mi); g.name = 'Splash'; g.position.set(o.x || 0, o.water || 0, o.z || 0); g.scale.setScalar(size); g.userData.keep = g.userData.noContact = true;
    const h = { group: g, uniforms: U, size, tau, options: o,
      at(t) {
        h.time = t; let u = t - (o.start || 0); if (o.period && u >= 0) u %= o.period; const e = u / tau; g.visible = e >= 0 && e < 4.6 && q.splash > 0; if (!g.visible) return h; U.hyT.value = e;
        U.hyR.value.z = ring + .5 * Math.sqrt(e); U.hyR.value.w = Math.exp(-e * .9) * 1.6 * Math.min(1, e * 4) * q.splash; sea.visible = e < 4; U.hyR.value.x = 1.5 * clamp(.35 + e * .5, 0, 1); return h;
      },
      set(n = {}) { if (n.intensity != null) { Object.assign(q, strength(n.intensity)); tune(U, q); } return h; } };
    mi.material.uniforms.hyJ.value.z = q.mist * .55;
    (o.parent || S).add(g); if (!o.own) { const clock = clockOf(S, o.moment); S.up(t => h.at(clock(t))); } return h;
  }

  // ------------------------------------------------------------------ a body of water
  async function body(S, o = {}) {
    const rig = typeof o.rig === 'object' ? o.rig : RIGS[o.rig || 'humanoid']; if (!rig) throw new Error('HYDRO: no rig ' + o.rig);
    const small = lite(), H = o.height || 40, tau = Math.sqrt(H / G), seed = o.seed || 7, U = uniforms(seed * .618 % 1, o.colours), root = new T.Group(), bones = rig.bones.map(([n]) => { const b = new T.Bone(); b.name = n; root.add(b); return b; });
    root.name = 'Water ' + (o.rig && typeof o.rig === 'string' ? o.rig : 'body'); root.userData.keep = root.userData.noContact = true; root.scale.setScalar(H);
    const q = strength(o.intensity); tune(U, q);
    let P, sink, spout, keys, M, bind, sway = o.sway ?? 1, parts = [], skel = null; const joints = {}, grain = clamp(Math.pow(45 / H, .3), .7, 1.7);
    const mats = { skin: waterMaterial(U, !small && o.refract !== false), core: small ? null : coreMaterial(U), shade: shadeMaterial(U), sheet: thin(U, SHEETV, SHEETF), drop: thin(U, DROPV, DROPF), mist: thin(U, DROPV, DROPF, { HY_MIST: 1 }) };
    const sea = o.churn === false ? null : stay(patch(U, o.colours?.sea || '#1b4652', o.reach || (rig === RIGS.humanoid ? .95 : 1.1)));

    // The body moves a little by itself: it breathes, and its arms ride on it.
    const alive = (p, t) => {
      const e = t / tau, a = Math.sin(e * .9 + seed) * .035 * sway, b = Math.sin(e * .63 + 1.3) * .03 * sway; if (!sway) return p;
      const plus = (x, d) => (x || [0, 0, 0]).map((v, i) => v + d[i]);
      return { ...p, belly: plus(p.belly, [a * .5, b * .7, 0]), chest: plus(p.chest, [a * .7, b, a * .3]), head: plus(p.head, [-a * .8, -b * 1.4, 0]), phase: (p.phase || 0) + e * .5, arms: p.arms.map((r, i) => { const f = i ? 1.1 : -1; return [r[0], r[1] + a * f * 1.4, r[2] + b, r[3], r[4] + b * f * 1.8, r[5] + a, ...r.slice(6)]; }) };
    };
    const put = p => { rig.place(P, p, joints, spout); bones.forEach((b, i) => { const j = joints[rig.bones[i][0]]; b.position.copy(j.p); b.quaternion.copy(j.q); }); };
    const own = o.splash === false ? [] : (o.splash || []).map((s, i) => splash(S, { seed: seed + i * 3 + 1, colours: o.colours, intensity: { ...q }, ...s, parent: { add: g => S.add(g) }, own: true }));

    async function make(n = {}) {
      if (n.proportions || !P) P = { ...rig.sizes, ...(P || {}), ...(o.proportions || {}), ...(n.proportions || {}) }; if (n.base || spout == null) spout = (n.base || o.base) === 'spout'; if (n.sink != null || sink == null) sink = n.sink ?? o.sink ?? (rig === RIGS.humanoid ? .1 : .02); if (n.pose || !keys) keys = story(n.pose || o.pose || (rig === RIGS.humanoid ? 'stand' : 'upright'));
      const show = keys.length > 1 ? told(keys, o.moment ?? keys[keys.length - 1][0]) : null; bind = show ? { ...pose(rig === RIGS.humanoid ? 'apart' : keys[0][1]), mouth: show.mouth, grip: show.grip } : keys[0][1];   // a story is made with its limbs clear of each other
      const it = skin(rig, P, bind, spout, sink, Math.round(clamp((o.detail || 1) * (small ? 110 : 165), 50, 320)), show); if (window.K.steps) M = await K.steps(it); else { let r; while (!(r = it.next()).done); M = r.value; }
      const R = rng(seed * 101 + 3), few = small ? .4 : 1, D = o.density ?? 1; U.hySea.value = sink;
      const inv = M.names.map(m => new T.Matrix4().compose(M.at[m].p, M.at[m].q, V(1, 1, 1)).invert()); skel?.dispose(); skel = new T.Skeleton(bones, inv);
      for (const m of parts) { m.geometry.dispose(); root.remove(m); } parts = [];
      const base = geometry(M.pos, M.idx, { normal: [M.nor, 3], hyW: [M.hw, 4], skinIndex: [M.si, 4], skinWeight: [M.sw, 4] }), I = new T.Matrix4();
      const add = (g, m, name, order, shadow) => { const x = stay(new T.SkinnedMesh(g, m)); x.name = name; x.renderOrder = order; x.bind(skel, I); x.castShadow = !!shadow; x.receiveShadow = !!shadow; if (shadow) x.customDepthMaterial = mats.shade; root.add(x); parts.push(x); return x; };
      add(base, mats.skin, 'Water skin', 0, true); if (mats.core) add(base, mats.core, 'Bubbles', 0);
      await K.slice?.();
      add(sheets(M, sink, Math.round(230 * few * D), R), mats.sheet, 'Falling water', 3); add(specks(sprayOf(M, sink, Math.round(14000 * few * D), R, grain), true), mats.drop, 'Spray', 5);
      const cloud = mistOf(M, sink, Math.round(110 * few * D), R); add(specks(cloud, true), mats.mist, 'Mist', 6);
      h.triangles = parts.reduce((s, m) => s + m.geometry.index.count / 3, 0); h.bind = bind;
    }
    const h = { group: root, uniforms: U, bones, height: H, tau, splashes: own, poses: POSES, options: o,
      get names() { return rig.bones.map(b => b[0]); }, get meshes() { return parts; },
      at(t) {
        h.time = t; U.hyT.value = t / tau; put(alive(told(keys, t), t));
        for (const s of own) { const a = s.options; if (a.hand != null && !s.placed) { put(told(keys, a.start || 0)); h.joint('hand' + 'RL'[a.hand], s.group.position); s.group.position.y = o.water || 0; s.placed = true; put(alive(told(keys, t), t)); } s.at(t); }
        return h;
      },
      set(n = {}) { if (n.intensity != null) { Object.assign(q, strength(n.intensity)); tune(U, q); U.hyR.value.y = q.churn; for (const s of own) s.set({ intensity: q }); } if (n.colours) { const c = colours({ ...o.colours, ...n.colours }); for (const k in c) U[k].value.copy(c[k]); } if (n.sway != null) sway = n.sway; return h.at(h.time || 0); },
      pose(p) { keys = story(p); return h.at(h.time || 0); },
      async rebuild(n = {}) { await make(n); for (const s of own) s.placed = false; root.position.y = (o.water || 0) - sink * H; return h.at(h.time || 0); },
      joint(n, out = V()) { root.updateMatrixWorld(true); return out.copy(joints[n].p).applyMatrix4(root.matrixWorld); } };
    await make();
    root.position.set(o.x || 0, (o.water || 0) - sink * H, o.z || 0); root.rotation.y = o.ry || 0; if (sea) { root.add(sea); U.hyR.value.set(o.reach || (rig === RIGS.humanoid ? .95 : 1.1), q.churn, 0, 0); }
    (o.parent || S).add(root); S.own?.({ dispose() { skel?.dispose(); mats.shade.dispose(); } });
    const clock = clockOf(S, o.moment); h.at(clock(S.t || 0)); S.up(t => h.at(clock(t)));
    return h;
  }

  return { body, splash, poses: POSES, rigs: RIGS, pose, noise };
})();
