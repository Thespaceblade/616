// Moves the camera of a San Francisco view all round its orbit (144 places) and checks where the engine lets it stand:
// over ground, outside houses and the scene's keep-out zones, and not within 32 cm of any surface.
//   node tools/sf/check.mjs lombard --eval tools/sf/sweep.js
(async () => {
  const v = VIEW, S = v.S, c = v.cam, o = v.controls, V = THREE.Vector3, frame = () => new Promise(r => requestAnimationFrame(r));
  o.autoRotate = false; o.enableDamping = false; await frame();
  const p0 = c.position.clone(), t0 = o.target.clone(), s0 = new THREE.Spherical().setFromVector3(p0.clone().sub(t0)), k = S.kit;
  const lim = (a, b, n, i) => a + (b - a) * i / (n - 1), az = [o.minAzimuthAngle, o.maxAzimuthAngle], full = !isFinite(az[0]) || az[1] - az[0] > 6.2;
  // the triangles of every solid mesh within R of a point, in world space
  const soup = (at, R) => {
    const out = [], A = new V(), B = new V(), C = new V(), M = new THREE.Matrix4(), W = new THREE.Matrix4(), off = d => Math.min(A[d], B[d], C[d]) > at[d] + R || Math.max(A[d], B[d], C[d]) < at[d] - R; S.scene.updateMatrixWorld();
    S.scene.traverse(m => {
      const g = m.geometry; if (!m.isMesh || !m.visible || !g.attributes.position || g.isInstancedBufferGeometry || m.material.transparent && m.material.opacity < .9) return;
      const P = g.attributes.position, I = g.index, n = I ? I.count : P.count; if (!g.boundingSphere) g.computeBoundingSphere();
      for (let j = 0, J = m.isInstancedMesh ? m.count : 1; j < J; j++) {
        W.copy(m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(j, M); W.multiply(M); }
        const q = g.boundingSphere.clone().applyMatrix4(W); if (q.center.distanceTo(at) > R + q.radius) continue;
        for (let i = 0; i + 2 < n; i += 3) { [A, B, C].forEach((v, e) => v.fromBufferAttribute(P, I ? I.getX(i + e) : i + e).applyMatrix4(W)); if (off('x') || off('y') || off('z')) continue; out.push([A.clone(), B.clone(), C.clone(), m.name || m.parent.name || 'a surface']); }
      }
    }); return out;
  };
  const ray = new THREE.Ray(), at = new V(), dirs = []; for (let i = 0; i < 20; i++) { const y = 1 - 2 * (i + .5) / 20, w = Math.sqrt(1 - y * y); dirs.push(new V(Math.cos(i * 2.4) * w, y, Math.sin(i * 2.4) * w)); }
  const touch = (p, near) => { for (const q of dirs) { ray.set(p, q); for (const t of near) if (ray.intersectTriangle(t[0], t[1], t[2], false, at) && at.distanceTo(p) < .32) return t[3]; } return null; };
  // the check checked: it has to feel the nearest trunk and the nearest lamp post when put right at them
  const feels = [k.trunks, k.lampAt].map(l => { if (!l || !l.length) return null; const d = q => Math.hypot(q[0] - p0.x, q[1] - p0.z), [x, z] = l.reduce((a, b) => d(b) < d(a) ? b : a), y = k.H(x, z) + 1.4, near = soup(new V(x, y, z), 1); return [0, 1, 2, 3].some(i => !!touch(new V(x + Math.cos(i * 1.57) * .25, y, z + Math.sin(i * 1.57) * .25), near)); });
  const near = soup(t0, o.maxDistance + .5), bad = [], seen = new Set(), n = { places: 0, noGround: 0, insideHouse: 0, inBlocked: 0, touching: 0 }; let low = 1e9;
  for (let a = 0; a < 12; a++) for (let q = 0; q < 3; q++) for (let d = 0; d < 4; d++) {
    const th = full ? s0.theta + a * Math.PI / 6 : lim(az[0], az[1], 12, a), ph = lim(o.minPolarAngle, o.maxPolarAngle, 3, q), r = lim(o.minDistance, o.maxDistance, 4, d);
    o.target.copy(t0); c.position.setFromSpherical(new THREE.Spherical(r, ph, th)).add(t0); await frame(); await frame();
    const p = c.position, id = p.toArray().map(x => x.toFixed(1)).join(); if (seen.has(id)) continue; seen.add(id); n.places++;
    const g = k.floorAt ? k.floorAt(p.x, p.z) : k.H(p.x, p.z), b = k.house(p.x, p.z), hit = touch(p, near), say = w => bad.push(id + ' ' + w); low = Math.min(low, p.y - g);
    if (!(p.y > g + .2)) { n.noGround++; say('ground'); }
    if (b && p.y < b.top) { n.insideHouse++; say('house'); }
    if (S.blocked(p.x, p.y, p.z)) { n.inBlocked++; say('zone'); }
    if (hit) { n.touching++; say('touches ' + hit); }
  }
  c.position.copy(p0); o.target.copy(t0); await frame(); await frame();
  return { ...n, feelsTrunk: feels[0], feelsLamp: feels[1], trianglesNear: near.length, bad: bad.slice(0, 8), startMoved: +c.position.distanceTo(p0).toFixed(2), lowestEye: +low.toFixed(2) };
})()
