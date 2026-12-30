// 616 — the armor slot of the desert cave scene (scenes/caveescape.js).
//
// Filled by the Mark I of core/armor.js. `figure` is an armor built in code, S => THREE.Object3D; `file`, if set, is a model file and
// takes its place. With neither the slot is empty: the scene builds without a figure, a flamethrower jet or a reactor light, and without
// an error. An armor whose userData.dynamic is not set is merged with the scene, so it holds one pose.
//
// To use a model file instead, save it as assets/models/mark-1.glb and set `file` below to that path. The model must be:
//   format    one binary glTF 2.0 file (.glb) with its buffers and its PNG or JPEG textures inside. Triangles only. No compression
//             (Draco, meshopt, KTX2), no rig and no animation: apply the pose before exporting. Metal-roughness materials.
//   scale     metres, at real size (a height outside 1.5 to 3.5 m is reported). Use `scale` for a file in other units.
//   facing    +y up, the front towards +z. The slot turns it by `ry`: out of the cave, down the valley.
//   origin    on the ground, midway between the feet.
//   pose      walking out of the cave, a flamethrower held out to the model's right (-x): the camp stores are there, 8 m away.
//   nodes     empties with these names; +z of each points out of the armor:
//               flamethrower   at the nozzle, +z along the flame. More may follow: flamethrower_left, flamethrower_right...
//               reactor        in the middle of the chest light, +z forward
//             A missing one is reported, and its effect is left out.
//   size      up to about 250,000 triangles and 20 materials, to stay inside the scene's performance target.
// Then: node tools/perf/run.mjs --update caveescape, and add the event to pages/data.js when the rest of it is ready.
window.CAVE_ARMOR = (() => {
  const T = THREE, slot = { file: null, figure: markI, scale: 1, x: -1.7, z: 7.6, ry: -.12 };
  // striding out of the cave with its right arm out at the stores
  function markI(S) {
    const g = ARMOR.figure(S, 'mark1', { pose: { bend: .07, twist: -.42, nod: .06, look: -.5, hip: [[-.36, .08], [.27, .08]], knee: [.3, .3], foot: [0, .2], hand: [[.86, .36, .3], [.52, .12, .22]], pole: [[.1, -1, -.6], [1, -.2, -.7]], palm: [[0, -1, .2], [-1, -.1, .2]] } });
    g.getObjectByName('flamethrower_left').name = 'nozzle, not lit'; g.traverse(o => { delete o.userData.dynamic; }); return g;
  }

  // A reader for what the list above allows, and no more: the site has no glTF loader.
  const ARRAY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const NAME = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', TEXCOORD_1: 'uv2', COLOR_0: 'color' };
  async function read(buf) {
    const D = new DataView(buf); if (D.getUint32(0, true) !== 0x46546c67 || D.getUint32(4, true) !== 2) throw new Error('not a glTF 2.0 .glb file');
    let J, bin = 0; for (let o = 12; o < D.getUint32(8, true);) { const n = D.getUint32(o, true), kind = D.getUint32(o + 4, true); if (kind === 0x4e4f534a) J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, n))); else if (kind === 0x004e4942) bin = o + 8; o += 8 + n; }
    if (J.extensionsRequired?.length) throw new Error('needs ' + J.extensionsRequired.join(', ') + ': export without it');
    if (J.skins?.length) throw new Error('has a rig: apply the pose and export without it');
    if (J.buffers?.some(b => b.uri) || J.images?.some(i => i.bufferView == null)) throw new Error('refers to other files: export one self-contained .glb');
    const data = i => {
      const a = J.accessors[i], v = J.bufferViews[a.bufferView], A = ARRAY[a.componentType], w = WIDE[a.type]; if (!v || a.sparse || !w) throw new Error('has an accessor this reader does not know');
      const size = A.BYTES_PER_ELEMENT, step = v.byteStride || w * size, at = bin + (v.byteOffset || 0) + (a.byteOffset || 0), out = new A(a.count * w);
      for (let k = 0; k < a.count; k++) out.set(new A(buf.slice(at + k * step, at + k * step + w * size)), k * w);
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
      let m = mats[p.material ?? mats.length - 1]; if (g.attributes.color) { m = m.clone(); m.vertexColors = true; } const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
    });
    const node = i => { const d = J.nodes[i], o = new T.Group(); o.name = d.name || ''; if (d.matrix) o.applyMatrix4(new T.Matrix4().fromArray(d.matrix)); if (d.translation) o.position.fromArray(d.translation); if (d.rotation) o.quaternion.fromArray(d.rotation); if (d.scale) o.scale.fromArray(d.scale); if (d.mesh != null) o.add(...mesh(J.meshes[d.mesh])); (d.children || []).forEach(c => o.add(node(c))); return o; };
    const g = new T.Group(); (J.scenes[J.scene || 0].nodes || []).forEach(i => g.add(node(i))); return g;
  }

  // Stands the model in the scene. Gives back where its effects start: { flames: [{ p, d }], reactor: { p, d } or null }.
  slot.place = async S => {
    const none = { flames: [], reactor: null }, file = window.CAVE_ARMOR_TEST || slot.file, name = file || 'the figure'; if (!file && !slot.figure || file === 'none') return none;   // CAVE_ARMOR_TEST: dev/caveescape.html only
    try {
      let g; if (file) { const r = await fetch(file); if (!r.ok) throw new Error('did not load (' + r.status + ')'); g = await read(await r.arrayBuffer()); } else g = await slot.figure(S);
      g.name = 'Armor'; g.scale.setScalar(slot.scale); g.position.set(slot.x, 0, slot.z); g.rotation.y = slot.ry; g.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(g), tall = box.max.y - box.min.y; if (!(tall > 1.5 && tall < 3.5)) console.warn(`Armor slot: ${name} is ${tall.toFixed(2)} m tall; is it in metres?`); if (Math.abs(box.min.y) > .1) console.warn(`Armor slot: the lowest point of ${name} is ${box.min.y.toFixed(2)} m from the ground.`);
      const ends = []; g.traverse(o => { if (/^(flamethrower|reactor)/i.test(o.name)) ends.push({ name: o.name.toLowerCase(), p: o.getWorldPosition(new T.Vector3()), d: o.getWorldDirection(new T.Vector3()) }); });
      const flames = ends.filter(e => e.name.startsWith('flamethrower')), reactor = ends.find(e => e.name.startsWith('reactor')) || null;
      if (!flames.length) console.warn(`Armor slot: ${name} has no node named flamethrower, so there is no jet.`); if (!reactor) console.warn(`Armor slot: ${name} has no node named reactor, so there is no reactor light.`);
      S.add(g); return { flames, reactor };
    } catch (e) { console.error(`Armor slot: ${name} ${e.message}. The slot stays empty.`); return none; }
  };
  return slot;
})();
