// 616 | A small reader for one kind of model file, so that a supplied model needs no loader from elsewhere.
//   GLB.load(url) -> Promise of a THREE.Group with the file's nodes, by name       GLB.read(arrayBuffer) the same from bytes
// It takes one binary glTF 2.0 file with its buffers and its PNG or JPEG textures inside, triangles only, metal-roughness materials.
// A skinned mesh comes as it rests, with its bones in mesh.userData.skin { joints, inverse }: core/rigged.js puts it on a figure's pose.
//   GLB.live(group) -> the same group with those meshes as THREE.SkinnedMesh on its bones: turn a bone, by name, and the skin follows. For what moves in view; a still wants core/rigged.js.
// It refuses, with the reason: compression (Draco, meshopt, KTX2), sparse accessors, files that point to other files.
window.GLB = (() => {
  const T = THREE;
  const ARRAY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const NAME = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', TEXCOORD_1: 'uv2', COLOR_0: 'color', JOINTS_0: 'skinIndex', WEIGHTS_0: 'skinWeight' };
  async function read(buf) {
    const D = new DataView(buf); if (D.getUint32(0, true) !== 0x46546c67 || D.getUint32(4, true) !== 2) throw new Error('not a glTF 2.0 .glb file');
    let J, bin = 0; for (let o = 12; o < D.getUint32(8, true);) { const n = D.getUint32(o, true), kind = D.getUint32(o + 4, true); if (kind === 0x4e4f534a) J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, n))); else if (kind === 0x004e4942) bin = o + 8; o += 8 + n; }
    if (J.extensionsRequired?.length) throw new Error('needs ' + J.extensionsRequired.join(', ') + ': export without it');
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
      const m = K.mat({ name: d.name || '', color: new T.Color(c[0], c[1], c[2]), opacity: c[3], map: tex(p.baseColorTexture, true), metalness: p.metallicFactor ?? 1, roughness: p.roughnessFactor ?? 1, metalnessMap: mr, roughnessMap: mr,
        normalMap: tex(d.normalTexture), normalScale: new T.Vector2(n, -n), aoMap: tex(d.occlusionTexture), emissive: new T.Color(...(d.emissiveFactor || [0, 0, 0])), emissiveMap: tex(d.emissiveTexture, true), side: d.doubleSided ? T.DoubleSide : T.FrontSide });
      m.emissiveIntensity = d.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1; if (d.alphaMode === 'BLEND') { m.transparent = true; m.depthWrite = false; } else if (d.alphaMode === 'MASK') m.alphaTest = d.alphaCutoff ?? .5; return m;
    });
    const mesh = d => d.primitives.map(p => {
      if ((p.mode ?? 4) !== 4) throw new Error('has lines, points or strips: export triangles');
      const g = new T.BufferGeometry(); for (const [k, i] of Object.entries(p.attributes)) if (NAME[k]) g.setAttribute(NAME[k], data(i)); if (p.indices != null) g.setIndex(data(p.indices)); if (!g.attributes.normal) g.computeVertexNormals(); if (g.attributes.uv && !g.attributes.uv2) g.setAttribute('uv2', g.attributes.uv);
      let m = mats[p.material ?? mats.length - 1]; if (g.attributes.color) { m = m.clone(); m.vertexColors = true; } const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
    });
    const joints = new Set((J.skins || []).flatMap(s => s.joints)), nodes = [], skinned = [], node = i => { const d = J.nodes[i], o = nodes[i] = joints.has(i) ? new T.Bone() : new T.Group(); o.name = d.name || ''; if (d.matrix) o.applyMatrix4(new T.Matrix4().fromArray(d.matrix)); if (d.translation) o.position.fromArray(d.translation); if (d.rotation) o.quaternion.fromArray(d.rotation); if (d.scale) o.scale.fromArray(d.scale); if (d.mesh != null) { const L = mesh(J.meshes[d.mesh]); o.add(...L); if (d.skin != null) skinned.push([L, J.skins[d.skin]]); } (d.children || []).forEach(c => o.add(node(c))); return o; };
    const g = new T.Group(); (J.scenes[J.scene || 0].nodes || []).forEach(i => g.add(node(i)));
    for (const [L, s] of skinned) { const m = s.inverseBindMatrices == null ? null : data(s.inverseBindMatrices).array, skin = { joints: s.joints.map(i => nodes[i]), inverse: s.joints.map((_, i) => { const q = new T.Matrix4(); if (m) q.fromArray(m, i * 16); return q; }) }; for (const o of L) o.userData.skin = skin; }
    return g;
  }

  function live(group) {
    const rest = [], rigs = new Map(); group.traverse(o => { if (o.isMesh && o.userData.skin && !o.isSkinnedMesh) rest.push(o); });
    for (const o of rest) {
      const s = o.userData.skin, k = o.geometry.attributes; if (!k.skinIndex || !k.skinWeight) throw new Error('has a skin without joints or weights'); if (!rigs.has(s)) rigs.set(s, new T.Skeleton(s.joints, s.inverse));
      const m = new T.SkinnedMesh(o.geometry, o.material); m.name = o.name; m.castShadow = m.receiveShadow = true; m.userData = o.userData; m.normalizeSkinWeights(); m.bind(rigs.get(s), new T.Matrix4()); m.frustumCulled = false; o.parent.add(m); o.parent.remove(o);
    }
    return group;
  }

  const load = async url => { const b = await K.data(url); return read(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  return { load, live, read };
})();
