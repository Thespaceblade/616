// 616 — the two armor slots of the Stark Industries rooftop scene (scenes/starkroof.js).
//
// Filled by the Mark III and the Iron Monger of core/armor.js. A slot with no `file` and no `figure` is empty: the scene builds without
// that armor, its thrusters, beam or gunfire, and without an error. The slots do not need each other.
//
// To put something else in a slot, set ONE of these in SLOTS below:
//   file     a model file: save it as assets/models/mark-3.glb or assets/models/iron-monger.glb and give that path
//   figure   an armor built in code: async S => THREE.Object3D. S is the scene; core/characters.js (window.CH) is loaded by then.
//            Its userData.pose = (now, t) => { ... }, if there is one, is called every frame to move its joints (now: see act() in
//            scenes/starkroof.js: s is the second of the loop, beam, gun and thrust go from 0 to 1).
// Either one must be:
//   format   (file) one binary glTF 2.0 file (.glb) with its buffers and its PNG or JPEG textures inside. Triangles only. No
//            compression (Draco, meshopt, KTX2), no rig and no animation: apply the pose before exporting. Metal-roughness materials.
//   scale    metres, at real size. A height outside `tall` is reported. Use `scale` for a file in other units.
//   facing   +y up, the front towards +z, so the armor's own right side is -x.
//   origin   on the ground, midway between the feet, also for an armor that hovers.
//   pose     Mark III: hovering, legs hanging, one arm held out at the Iron Monger, about .3 rad to its own right of straight ahead.
//            Iron Monger: standing, the gun arm held forward at chest height or higher.
//   nodes    empties with these names (any ending may follow: thruster_left); +z of each points out of the armor:
//              thruster   under each boot, +z the way the flame goes      reactor   in the middle of the chest light
//              repulsor   in the palm. repulsor_right fires, or the first one if there is none of that name
//              gun        at the muzzle, +z the way it shoots (Iron Monger)
//            One that a slot wants and does not find is reported, and its effect is left out.
//   size     both together up to about 1,000,000 triangles and 150 draw calls, to stay inside the scene's performance target.
// Format, scale, facing, origin and nodes are those of the cave scene's Mark I slot. What differs, because these two move and fight:
//   - The scene carries the whole armor through its loop (PLAY in scenes/starkroof.js), so nothing is set here for place or bearing.
//   - A file has no rig, so it moves as one piece in one pose: legs do not walk, arms do not aim. A beam or shot follows its node.
//   - An armor whose limbs move has to come as a `figure` with userData.pose, built in code or put together from posed parts.
// Then: node tools/perf/run.mjs --update starkroof, and add the event to pages/data.js when both are in.
window.STARK_ARMOR = (() => {
  const T = THREE;
  // Poses in the numbers of core/armor.js. The Mark III hovers, and puts its right palm up at the Iron Monger for the beam.
  const AIM = { bend: -.02, twist: -.16, nod: .04, look: -.12, hip: [[-.26, .1], [.1, .1]], knee: [.46, .2], foot: .4, hand: [[.34, .55, .58], [.46, .14, .02]], pole: [[1, -1, -.2], [1, .1, -.8]], palm: [[.25, .1, 1], [.25, -1, .1]] };
  function markIII(S) { const g = ARMOR.figure(S, 'mark3', { pose: 'stand' }); ARMOR.pose(g, 'hover'); g.userData.pose = now => ARMOR.pose(g, AIM, Math.min(1, now.beam * 1.4), 'hover'); return g; }
  // The Iron Monger walks in when the scene moves it, and holds the gun up while it fires.
  const guard = () => ({ ...ARMOR.POSES.brace, bend: .03, hand: [[.46, .41, .57], [.58, .14, .2]], pole: [[.35, -1, -.35], [1, -.1, -.7]] });
  const STRIDE = { bend: .1, twist: .08, hip: [[-.4, .11], [.24, .11]], knee: [.42, .3], foot: [0, .16], hand: [[.52, .26, .44], [.6, .1, .24]], pole: [[1, -.5, -.6], [1, -.2, -.8]], palm: [-1, 0, .2] }, bump = (s, a, b) => (s > a && s < b ? Math.sin((s - a) / (b - a) * Math.PI) : 0);
  function ironMonger(S) {
    const GUARD = guard(), g = ARMOR.figure(S, 'monger', { pose: GUARD }), R = g.rig; let turn = 0, was = 0;
    g.userData.pose = (now, t) => { ARMOR.pose(g, STRIDE, Math.max(bump(now.s, .5, 1.4), bump(now.s, 3.2, 4.1), bump(now.s, 13, 14.8)), GUARD); ARMOR.ground(g); turn += Math.max(0, Math.min(.1, t - was)) * 26 * now.gun; was = t; R.barrels.rotation.y = turn; };
    return g;
  }
  const SLOTS = {
    markIII: { file: null, figure: markIII, scale: 1, label: 'Iron Man, Mark III', tall: [1.7, 2.3], wants: ['thruster', 'repulsor', 'reactor'] },
    ironMonger: { file: null, figure: ironMonger, scale: 1, label: 'Iron Monger', tall: [2.5, 3.8], wants: ['gun', 'reactor'] },
  };

  // A reader for what the list above allows, and no more: the site has no glTF loader.
  const ARRAY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const NAME = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', TEXCOORD_1: 'uv2', COLOR_0: 'color' };
  async function read(buf) {
    const D = new DataView(buf); if (buf.byteLength < 20 || D.getUint32(0, true) !== 0x46546c67 || D.getUint32(4, true) !== 2) throw new Error('is not a glTF 2.0 .glb file');
    let J, bin = 0; for (let o = 12; o < D.getUint32(8, true);) { const n = D.getUint32(o, true), kind = D.getUint32(o + 4, true); if (kind === 0x4e4f534a) J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, n))); else if (kind === 0x004e4942) bin = o + 8; o += 8 + n; }
    if (J.extensionsRequired?.length) throw new Error('needs ' + J.extensionsRequired.join(', ') + ': export without it');
    if (J.skins?.length) throw new Error('has a rig: apply the pose and export without it');
    if (J.buffers?.some(b => b.uri) || J.images?.some(i => i.bufferView == null)) throw new Error('refers to other files: export one self-contained .glb');
    const data = i => {
      const a = J.accessors[i], v = J.bufferViews[a.bufferView], A = ARRAY[a.componentType], w = WIDE[a.type]; if (!v || a.sparse || !w) throw new Error('has an accessor this reader does not know');
      const row = w * A.BYTES_PER_ELEMENT, step = v.byteStride || row, at = bin + (v.byteOffset || 0) + (a.byteOffset || 0); let out;
      if (step === row) out = new A(buf.slice(at, at + a.count * row)); else { out = new A(a.count * w); for (let k = 0; k < a.count; k++) out.set(new A(buf.slice(at + k * step, at + k * step + row)), k * w); }
      return new T.BufferAttribute(out, w, !!a.normalized);
    };
    const pics = await Promise.all((J.images || []).map(i => { const v = J.bufferViews[i.bufferView]; return createImageBitmap(new Blob([new Uint8Array(buf, bin + (v.byteOffset || 0), v.byteLength)], { type: i.mimeType })); }));
    const tex = (r, color) => { if (!r) return null; const t = J.textures[r.index], s = J.samplers?.[t.sampler] || {}, m = new T.CanvasTexture(pics[t.source]), wrap = w => w === 33071 ? T.ClampToEdgeWrapping : w === 33648 ? T.MirroredRepeatWrapping : T.RepeatWrapping; m.flipY = false; m.wrapS = wrap(s.wrapS); m.wrapT = wrap(s.wrapT); m.anisotropy = 8; if (color) m.encoding = T.sRGBEncoding; return m; };
    const mats = [...(J.materials || []), {}].map(d => {
      const p = d.pbrMetallicRoughness || {}, c = p.baseColorFactor || [1, 1, 1, 1], mr = tex(p.metallicRoughnessTexture), n = d.normalTexture?.scale ?? 1;
      const m = new T.MeshStandardMaterial({ name: d.name || '', color: new T.Color(c[0], c[1], c[2]), opacity: c[3], map: tex(p.baseColorTexture, true), metalness: p.metallicFactor ?? 1, roughness: p.roughnessFactor ?? 1, metalnessMap: mr, roughnessMap: mr,
        normalMap: tex(d.normalTexture), normalScale: new T.Vector2(n, -n), aoMap: tex(d.occlusionTexture), emissive: new T.Color(...(d.emissiveFactor || [0, 0, 0])), emissiveMap: tex(d.emissiveTexture, true), side: d.doubleSided ? T.DoubleSide : T.FrontSide });
      m.emissiveIntensity = d.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1; if (d.alphaMode === 'BLEND') { m.transparent = true; m.depthWrite = false; } else if (d.alphaMode === 'MASK') m.alphaTest = d.alphaCutoff ?? .5; return m;
    });
    const mesh = d => d.primitives.map(p => {
      if ((p.mode ?? 4) !== 4) throw new Error('has lines, points or strips: export triangles');
      const g = new T.BufferGeometry(); for (const [k, i] of Object.entries(p.attributes)) if (NAME[k]) g.setAttribute(NAME[k], data(i)); if (p.indices != null) g.setIndex(data(p.indices)); if (!g.attributes.normal) g.computeVertexNormals(); if (g.attributes.uv && !g.attributes.uv2) g.setAttribute('uv2', g.attributes.uv);
      let m = mats[p.material ?? mats.length - 1]; if (g.attributes.color) { m = m.clone(); m.vertexColors = true; } return new T.Mesh(g, m);
    });
    const node = i => { const d = J.nodes[i], o = new T.Group(); o.name = d.name || ''; if (d.matrix) o.applyMatrix4(new T.Matrix4().fromArray(d.matrix)); if (d.translation) o.position.fromArray(d.translation); if (d.rotation) o.quaternion.fromArray(d.rotation); if (d.scale) o.scale.fromArray(d.scale); if (d.mesh != null) o.add(...mesh(J.meshes[d.mesh])); (d.children || []).forEach(c => o.add(node(c))); return o; };
    const g = new T.Group(); (J.scenes[J.scene || 0].nodes || []).forEach(i => g.add(node(i))); return g;
  }

  // Puts a slot's armor in the scene. Gives back null for an empty slot, or { root, ends(kind), pose(now, t) }: root is what the scene
  // moves, and each end is { name, p, d }, its place and direction in the world, brought up to date by pose().
  async function place(S, key) {
    // STARK_ARMOR_TEST: dev/starkroof.html on this machine only, to try the slots
    const slot = { ...SLOTS[key], ...window.STARK_ARMOR_TEST?.[key] }, who = `Armor slot ${key}:`, { file, figure } = slot; if (!file && !figure) return null;
    try {
      let g; if (figure) g = await figure(S); else { const r = await fetch(file); if (!r.ok) throw new Error(`did not load (${r.status})`); g = await read(await r.arrayBuffer()); }
      if (!g?.isObject3D) throw new Error('gave no Object3D');
      const root = new T.Group(); root.name = slot.label; root.add(g); if (!figure) g.scale.setScalar(slot.scale); else if (slot.scale !== 1) g.scale.multiplyScalar(slot.scale); root.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(root), h = box.max.y - box.min.y; if (!(h > slot.tall[0] && h < slot.tall[1])) console.warn(who, `${h.toFixed(2)} m tall; is it in metres?`); if (Math.abs(box.min.y) > .15) console.warn(who, `its lowest point is ${box.min.y.toFixed(2)} m from the ground.`);
      const ends = []; root.traverse(o => {
        if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; o.userData.keep = o.userData.dynamic = o.userData.noContact = true; }   // it moves: never merged with the roof
        const kind = !o.isMesh && /^(thruster|repulsor|reactor|gun)/i.exec(o.name)?.[1].toLowerCase(); if (kind) ends.push({ kind, name: o.name.toLowerCase(), o, p: new T.Vector3(), d: new T.Vector3() });
      });
      for (const k of slot.wants) if (!ends.some(e => e.kind === k)) console.warn(who, `no node named ${k}, so its effect is left out.`);
      S.add(root); S.labelObj(slot.label, root, box.max.y + .35);
      return { root, tall: h, ends: k => ends.filter(e => e.kind === k), pose(now, t) { g.userData.pose?.(now, t); root.updateMatrixWorld(true); for (const e of ends) { e.o.getWorldPosition(e.p); e.o.getWorldDirection(e.d); } } };
    } catch (e) { console.error(who, `${file || 'its figure'} ${e.message}. The slot stays empty.`); return null; }
  }
  return { SLOTS, place };
})();
