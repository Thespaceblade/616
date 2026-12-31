// 616 | The quay of Xandar's capital seen from the ground: palms, trees in stone beds, planting, and the people of the city on an ordinary day.
// scenes/xandar.js builds the city and calls this; it is drawn only while a camera stands near, and what is far from the quay rests meanwhile.
//
//   const q = await XANDAR_QUAY.build(S, { lite, at: [x, z] })    q.near(on) shows or hides it      q.hold(view) bakes the people for a still, as fine as that view needs
//
// The people are the site's own civilians (core/characters.js) in long coats. They are townspeople and belong to the place;
// nobody from the film is among them. The places of the Nova Corps, the Guardians and Ronan are empty slots in scenes/xandar-event.js and are kept free here.
// JUDGED: how many people, where they stand, and every bed and tree. The film's street scenes gave only: many people, pale stone, planting in many colours.
window.XANDAR_QUAY = (() => {
  'use strict';
  const T = THREE, { PI, sin, cos, min, max, hypot } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

  // One frond, 1 long at its tip's reach: arched, folded along its rib, and cut into leaflets.
  function frond() {
    const p = [], c = [], ix = [], n = 13, a = new T.Color('#64853c').convertSRGBToLinear(), b = new T.Color('#a3a85c').convertSRGBToLinear(), rib = u => [u * .98, sin(u * 1.9) * .19 - u * u * .30];
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const u = .10 + .88 * i / n, v = u + .055, [z0, y0] = rib(u), [z1, y1] = rib(min(1, v)), w = .17 * sin(PI * min(1, u * .86 + .12)), o = p.length / 3, k = a.clone().lerp(b, u * .8), m = .8 + .4 * (i % 3) / 2;
      p.push(0, y0, z0, 0, y1, z1, s * w, y1 - w * .55, z1 + w * .75, s * w * .96, y1 - w * .60, z1 + w * .62); for (const q of [1.1, 1.1, .82, .76]) c.push(k.r * q * m, k.g * q * m, k.b * q * m); ix.push(...(s > 0 ? [o, o + 3, o + 2, o, o + 2, o + 1] : [o, o + 2, o + 3, o, o + 1, o + 2]));
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const trunk = () => { const g = new T.CylinderGeometry(.62, 1, 1, 9, 22, true).translate(0, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + .09 * (Math.round(y * 22) % 2) + .5 * max(0, .06 - y) / .06; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; };

  async function build(S, { lite = false, at = [-206, 372] } = {}) {
    const pause = SC._h.pause, R = K.rng(2014), pick = a => a[R() * a.length | 0], group = new T.Group(), people = new T.Group(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), col = new T.Color(); group.name = 'The quay'; people.name = 'People on the quay'; S.add(group); S.add(people);
    const inst = (g, m, L, name, tint, shadow = true) => { const o = new T.InstancedMesh(g, m, L.length); L.forEach((q, i) => { o.setMatrixAt(i, q); if (tint) o.setColorAt(i, col.set(tint[i])); }); o.name = name; o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; o.userData.keep = o.userData.noContact = true; group.add(o); return o; };

    // ---------- palms: a ringed trunk and a full round head
    const PALMS = [[-232, 332, 11], [-247, 352, 9.5], [-222, 303, 12.5], [-262, 322, 10.5], [-190, 318, 9], [-244, 300, 13], [-258, 286, 11], [-196, 284, 10.5]]; for (let z = 196; z < 480; z += 15) if (Math.abs(z - 366) > 12) PALMS.push([-167, z + 3 * R(), 9.5 + 3 * R()]);
    const T0 = [], F0 = []; for (const [x, z, h] of PALMS) { const lean = .05 * R(), a = R() * TAU, n = lite ? 22 : 38, L = 3.1 + .7 * R(); Q.setFromEuler(E.set(lean, a, 0)); T0.push(M.compose(V(x, 0, z), Q, V(.27, h, .27)).clone()); const c = V(0, h, 0).applyQuaternion(Q).add(V(x, -.1, z)); for (let i = 0; i < n; i++) { const u = i / n; F0.push(M.compose(c, Q.setFromEuler(E.set(-1.15 + 1.75 * u + .15 * R(), i * 2.39996 + .3 * R(), .2 * (R() - .5))), V(L, L, L * (.85 + .2 * R()))).clone()); } }
    inst(trunk(), K.mat({ color: '#7d6b54', roughness: .95 }), T0, 'Palm trunks'); inst(frond(), K.mat({ vertexColors: true, roughness: .62, side: T.DoubleSide }), F0, 'Palm fronds'); await pause();

    // ---------- trees and planting: real crowns in long stone beds, and low masses of leaves along every bed
    const BEDS = [[-216, 340, 16, 5], [-232, 318, 5, 22], [-203, 296, 5, 16], [-252, 296, 14, 5], [-262, 346, 5, 26], [-186, 334, 5, 20], [-238, 262, 20, 5], [-196, 252, 14, 5], [-262, 380, 18, 5], [-202.5, 356, 3, 9], [-223, 364, 4, 11]], stone = [], soil = [], leaves = [], tint = [], unit = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0);
    BEDS.forEach(([x, z, w, d], i) => { Q.identity(); if (i > 3) { stone.push(M.compose(V(x, -.1, z), Q, V(w, .72, d)).clone()); soil.push(M.compose(V(x, .5, z), Q, V(w - .7, .2, d - .7)).clone()); } const n = w * d * (lite ? .45 : 1.1) | 0; for (let j = 0; j < n; j++) { const s = .34 + .34 * R(); leaves.push(M.compose(V(x + (R() - .5) * (w - 1.1), .78 + .1 * R(), z + (R() - .5) * (d - 1.1)), Q.setFromEuler(E.set(0, R() * TAU, 0)), V(s, s * (.8 + .5 * R()), s)).clone()); tint.push(pick(['#4c6331', '#56703a', '#435a2c', '#5f7842', '#6f8450', '#7a4a52', '#8a7a48', '#6a5f86'])); } });
    inst(unit, K.mat({ color: '#cfc8b9', roughness: .82 }), stone, 'Stone beds'); inst(unit, K.mat({ color: '#4a3b2b', roughness: 1 }), soil, 'Soil', null, false); inst(K.leaves.clump(!lite), K.leaves.mat, leaves, 'Planting', tint);
    const trees = [[-262, 338, 'magnolia', 8], [-262, 354, 'cherry', 7.5], [-186, 328, 'oak', 8.5], [-186, 340, 'cherry', 7], [-245, 262, 'oak', 9.5], [-231, 262, 'cherry', 8], [-196, 252, 'magnolia', 8.5], [-268, 380, 'oak', 9], [-256, 380, 'cherry', 7], [-223, 366, 'cherry', 6.5]].map(([x, z, kind, h]) => ({ x, z, y: .6, kind, h })); for (const o of K.nature.plant(S, trees, { eye: at, name: 'Trees on the quay', parent: group })) o.userData.keep = o.userData.noContact = true; await pause();

    // ---------- the people: in twos and threes, some on their way, the way to the empty places left free
    const kept = Object.values(window.XANDAR_EVENT?.SLOTS() || {}).filter(s => s.ground).map(s => [s.x, s.z, 5]), blocked = (x, z) => BEDS.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 + .6 && Math.abs(z - b) < d / 2 + .6) || hypot(x + 226, z - 282) < 10.4 || hypot(x - at[0], z - at[1]) < 5 || kept.some(([a, b, r]) => hypot(x - a, z - b) < r) || PALMS.some(([a, b]) => hypot(x - a, z - b) < .9);
    // everyone in a long coat, some of leather, the rest of cloth in the city's colours: no suits and ties, which would be the Earth's
    const dress = () => ({ ...(R() < .5 ? { build: pick(['average', 'slim', 'heavy']), hair: pick(['short', 'side', 'crew']) } : { build: 'female', hair: pick(['long', 'bun', 'ponytail', 'wavy']) }), ...(R() < .38 ? { outfit: 'longcoat' } : { coat: { len: .52 + .22 * R(), open: .2, flare: .16 } }) });
    const want = lite ? 18 : 46, spots = []; for (let i = 0; i < 900 && spots.length < want; i++) { const d = 12 + 90 * R() ** 1.15, a = PI + .49 + (R() - .5) * 1.75, x = at[0] + sin(a) * d, z = at[1] + cos(a) * d; if (x > -171 && x < -164 || x > -158 || x < -268 && z < 300 || blocked(x, z)) continue; const n = 1 + (R() * 2.6 | 0), ry = R() * TAU, walk = R() < .55; for (let j = 0; j < n && spots.length < want; j++) { const px = x + cos(ry) * j * .85, pz = z - sin(ry) * j * .85; if (j && blocked(px, pz)) break; spots.push([px, pz, walk ? ry + .1 * (R() - .5) : ry + (j % 2 ? -1 : 1) * (.8 + .5 * R()), walk ? 'walk' : R() < .35 ? 'gesture' : 'stand', d]); kept.push([px, pz, .8]); } }
    let m = 0; for (const [x, z, ry, pose, d] of spots) { const g = CH.figure(S, 'civilian', x, z, { y: .1, ry, pose, phase: R() * 6, scale: .93 + .12 * R(), lod: d < 24 ? 1 : 2, ...dress() }), root = g.isObject3D ? g : g.root || g.group; if (root) people.add(root); if (++m % 6 === 0) await pause(); }

    let on = true, still = null;
    const near = v => { if (v === on) return; on = v; group.visible = v; if (still || !K.still) people.visible = v; for (const o of still || []) o.visible = v; };
    const hold = v => { if (!window.STK) return; STK.hold(S); const join = S.onStill; S.onStill = t => { const cam = S.cam, was = group.visible; people.visible = true; S.cam = { p: v.p, t: v.t, fov: v.fov }; try { join?.(t); } finally { S.cam = cam; } still = S.scene.children.filter(o => o.name === 'Figures (still)'); on = null; near(was); }; };
    return { group, people, near, hold, count: spots.length };
  }
  return { build };
})();
