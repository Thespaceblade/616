#!/usr/bin/env python3
"""The pieces of the incursion (core/incursion.js): Battleworld's own, cut out along the gaps in its ground.

    node tools/world/pieces.mjs ground.png && python3 tools/world/pieces.py ground.png

ground   where Battleworld has ground (white) and where it is open (black), equirectangular (pieces.mjs reads it off the scene)

A plate is a stretch of ground with gaps round it; where two hang together by a neck they are parted there. A plate is broken
into fragments, which come together before the plate goes to its place. What lies over the gaps is cut up too, for a world
that is still whole has to be covered, but belongs to no plate: it is lost.
  data/earth-pieces.json   the fragments as triangles on the unit sphere (v: int16 x 3, i: uint16, both base64), and per fragment
                          [vertices, triangles, plate or -1]; per plate [middle x, y, z, which of the four worlds it comes from]
  data/earth-cuts.webp    how far the nearest cut (red) and the nearest edge of a gap (green) are, 255 = REACH radians
"""
import base64, json, sys
import numpy as np, shapely
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage.segmentation import watershed

W, H, REACH, PI = 2048, 1024, .08, np.pi
NECK, GRAIN, LOST = .15, .036, .055     # half the width of a neck, in radians; the size of a fragment, and of a lost one, in steradians
rng = np.random.default_rng(1610)
sph = lambda lo, la: np.stack([np.sin(lo) * np.cos(la), np.sin(la), np.cos(lo) * np.cos(la)], -1)
im = np.asarray(Image.open(sys.argv[1]).convert('L').resize((W, H), Image.LANCZOS)) / 255.
lo, la = np.meshgrid((np.arange(W) + .5) / W * 2 * PI - PI, PI / 2 - (np.arange(H) + .5) / H * PI); P = sph(lo, la); AREA = np.cos(la) * (PI / H) * (2 * PI / W)
size = lambda lab, n: ndimage.sum(AREA, lab, np.arange(n + 1))

def parts(mask):   # connected stretches, round the back as well
    lab, n = ndimage.label(mask); to = np.arange(n + 1)
    def find(a):
        while to[a] != a: a = to[a]
        return a
    for j in range(H):
        if lab[j, 0] and lab[j, -1]: to[find(lab[j, 0])] = find(lab[j, -1])
    for row in (0, H - 1):
        ids = np.unique(lab[row][lab[row] > 0]); [to.__setitem__(find(a), find(ids[0])) for a in ids]
    root = np.array([find(a) for a in range(n + 1)]); _, inv = np.unique(root, return_inverse=True); return inv[lab], inv.max()
def spread(cost, marks, mask):   # grow the marks over the mask, round the back as well
    t = lambda a: np.concatenate([a[:, W // 2:], a, a[:, :W // 2]], 1); return watershed(t(cost), t(marks), mask=t(mask))[:, W // 2:W // 2 + W]
def drop(mask, least): lab, n = parts(mask); return mask & (size(lab, n) >= least)[lab]

land = im > .5; land = drop(land, .0025); land = ~drop(~land, .004)
away = cKDTree(P[~land]).query(P)[0]
core, n = parts(land & (away > NECK)); big = size(core, n) > .006; big[0] = False; core = np.where(big[core], core, 0)
left, m = parts(land); has = np.isin(np.arange(m + 1), np.unique(left[core > 0])); core = np.where(land & ~has[left], left + n + 1, core)   # a small island is a plate too
plate = spread(-away, core, land); ids = np.unique(plate[plate > 0]); plate = np.searchsorted(np.r_[0, ids], plate); N = len(ids)

# fragments: nearest of scattered points, the distance bent by noise so that the breaks are jagged
def noise(k, seed): g = np.random.default_rng(seed).uniform(-1, 1, (3, 24, 24, 24)); return np.stack([ndimage.map_coordinates(a, (P * k + 11).reshape(-1, 3).T, order=1, mode='wrap').reshape(H, W) for a in g], -1)
Q = P + .055 * noise(4.5, 1) + .024 * noise(9.5, 2)
def shatter(mask, grain):
    pts = Q[mask]; a = AREA[mask]; k = max(1, round(a.sum() / grain)); seeds = [pts[rng.choice(len(pts), p=a / a.sum())]]
    for _ in range(k - 1):
        c = pts[rng.choice(len(pts), 14, p=a / a.sum())]; d = np.min([np.linalg.norm(c - s, axis=1) for s in seeds], 0); seeds.append(c[np.argmax(d * rng.uniform(.45, 1, 14))])
    return cKDTree(np.array(seeds)).query(pts)[1]
frag = np.zeros((H, W), int); top = 1; belongs = [-1]
for p in range(0, N + 1):
    m = plate == p
    if p == 0:
        lab, c = parts(m); groups = [lab == k for k in range(1, c + 1)]
    else: groups = [m]
    for g in groups:
        if not g.any(): continue
        f = shatter(g, GRAIN if p else LOST); frag[g] = f + top; k = f.max() + 1
        # each in one stretch: what is cut off goes to a neighbour
        keep = np.zeros((H, W), int)
        for q in range(top, top + k):
            lab, c = parts(frag == q)
            if c: keep[lab == 1 + np.argmax(size(lab, c)[1:])] = q
        small = (size(keep, top + k) < .0016)[keep]; keep = keep if (small | (keep == 0))[g].all() else np.where(small, 0, keep)   # nor is there a mere chip
        frag[g] = spread(np.zeros((H, W)), keep, g)[g]; belongs += [p - 1] * k; top += k
ids = np.unique(frag); assert ids[0] > 0; belongs = [belongs[i] for i in ids]; frag = np.searchsorted(ids, frag)
seen = np.array([np.bincount(plate[frag == f], minlength=N + 1).argmax() for f in range(len(ids))]); assert all(s - 1 == b for s, b in zip(seen, belongs))

# the borders, as chains between the points where three meet; each is thinned once, so both its sides keep to it
node = lambda j, i: np.where(j == 0, 0, np.where(j == H, 1, 2 + (j - 1) * W + i % W))
R = np.roll(frag, -1, 1); jv, iv = np.nonzero(frag != R); jh, ih = np.nonzero(frag[:-1] != frag[1:])
E = np.concatenate([np.stack([node(jv, iv + 1), node(jv + 1, iv + 1), frag[jv, iv], R[jv, iv]], 1), np.stack([node(jh + 1, ih), node(jh + 1, ih + 1), frag[jh, ih], frag[jh + 1, ih]], 1)]); E = E[E[:, 0] != E[:, 1]]
def spot(k): return (np.array([0, 1., 0]) if k == 0 else np.array([0, -1., 0]) if k == 1 else sph(((k - 2) % W) / W * 2 * PI - PI, PI / 2 - ((k - 2) // W + 1) / H * PI))
near, sides = {}, {}
for a, b, f, g in E: sides[int(a), int(b)] = sides[int(b), int(a)] = (int(f), int(g)); near.setdefault(int(a), []).append(int(b)); near.setdefault(int(b), []).append(int(a))
used = set(); chains = []
def walk(a, b):
    c = [a, b]; used.add((a, b)); used.add((b, a))
    while len(near[c[-1]]) == 2 and c[-1] != a:
        x = [q for q in near[c[-1]] if (c[-1], q) not in used]
        if not x: break
        used.add((c[-1], x[0])); used.add((x[0], c[-1])); c.append(x[0])
    return c
for a in near:
    if len(near[a]) != 2: chains += [walk(a, b) for b in near[a] if (a, b) not in used]
for a in near: chains += [walk(a, b) for b in near[a] if (a, b) not in used]
def thin(p, tol):
    if len(p) < 3: return p
    a, b = p[0], p[-1]; d = b - a; l = np.linalg.norm(d); h = np.linalg.norm(p - a, axis=1) if l < 1e-9 else np.linalg.norm(np.cross(p - a, d / l), axis=1); k = int(h.argmax())
    return np.array([a, b]) if h[k] < tol else np.concatenate([thin(p[:k + 1], tol)[:-1], thin(p[k:], tol)])
def fill(p, most):
    o = [p[0]]
    for a, b in zip(p[:-1], p[1:]): k = int(np.ceil(np.linalg.norm(b - a) / most)); o += [(a + (b - a) * t / k) / np.linalg.norm(a + (b - a) * t / k) for t in range(1, k + 1)]
    return np.array(o)
lines = [fill(thin(np.array([spot(k) for k in c]), .0046), .06) for c in chains]

# each fragment flat, as seen from the middle of the ball, in triangles small enough to follow the sphere
V, I, F = [], [], []
starts = [[] for _ in ids]; mids = np.array([np.average(P[frag == f], 0, AREA[frag == f]) for f in range(len(ids))]); mids /= np.linalg.norm(mids, axis=1)[:, None]
who = lambda p: frag[min(H - 1, int((PI / 2 - np.arcsin(np.clip(p[1], -1, 1))) / PI * H)), int((np.arctan2(p[0], p[2]) / (2 * PI) + .5) * W) % W]
for c, l in zip(chains, lines):
    for k in sides[c[0], c[1]]: starts[k].append(l)
for f in range(len(ids)):
    c = mids[f]; u = np.cross([0, 1, 0] if abs(c[1]) < .9 else [1, 0, 0], c); u /= np.linalg.norm(u); w = np.cross(c, u); flat = lambda p: np.stack([p @ u, p @ w], -1) / (p @ c)[..., None]
    face = [g for g in shapely.get_parts(shapely.polygonize([*shapely.get_parts(shapely.union_all([shapely.LineString(np.round(flat(l), 9)) for l in starts[f]]))])) if who((lambda q: (c + u * q.x + w * q.y) / np.linalg.norm(c + u * q.x + w * q.y))(g.representative_point())) == f]
    assert face, f'fragment {f} has no outline'
    face = shapely.union_all(face); x0, y0, x1, y1 = face.bounds; G = .15; tris = []
    for x in np.arange(np.floor(x0 / G), np.ceil(x1 / G)):
        for y in np.arange(np.floor(y0 / G), np.ceil(y1 / G)):
            for q in shapely.get_parts(face.intersection(shapely.box(x * G, y * G, x * G + G, y * G + G))):
                if q.geom_type == 'Polygon' and q.area > 1e-7: tris += [np.array(t.exterior.coords)[:3] for t in shapely.get_parts(shapely.constrained_delaunay_triangles(q))]
    at, vs, ix = {}, [], []
    for t in tris:
        if (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]) < 0: t = t[::-1]
        k = []
        for q in t:
            key = (round(q[0], 5), round(q[1], 5))
            if key not in at: at[key] = len(vs); p = c + u * q[0] + w * q[1]; vs.append(p / np.linalg.norm(p))
            k.append(at[key])
        if len(set(k)) == 3: ix += k
    F.append([len(vs), len(ix) // 3, belongs[f]]); V += vs; I += ix

# which world each plate comes from: shared out so that all four give about as much of what is seen
eye = np.array([.17118546, .07717377, .98221166]); weigh = [((plate == p + 1) * AREA * (.15 + np.maximum(P @ eye, 0))).sum() for p in range(N)]; got = np.zeros(4); src = [0] * N
for p in np.argsort(weigh)[::-1]: src[p] = int(got.argmin()); got[src[p]] += weigh[p]
mid = [np.average(P[plate == p + 1], 0, AREA[plate == p + 1]) for p in range(N)]; plates = [[*np.round(m / np.linalg.norm(m), 4).tolist(), s] for m, s in zip(mid, src)]
b64 = lambda a, t: base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
json.dump({'v': b64(np.round(np.array(V) * 32767), '<i2'), 'i': b64(I, '<u2'), 'pieces': F, 'plates': plates}, open('data/earth-pieces.json', 'w'), separators=(',', ':'))
print(N, 'plates,', len(F), 'fragments,', sum(f[2] < 0 for f in F), 'lost;', len(V), 'vertices,', len(I) // 3, 'triangles')

edge = [(belongs[a] < 0) != (belongs[b] < 0) for a, b in (sides[c[0], c[1]] for c in chains)]
dense = lambda L: np.concatenate([fill(l, .0015) for l in L]); w2, h2 = W // 2, H // 2
lo, la = np.meshgrid((np.arange(w2) + .5) / w2 * 2 * PI - PI, PI / 2 - (np.arange(h2) + .5) / h2 * PI); p = sph(lo, la)
r = cKDTree(dense(lines)).query(p)[0]; g = cKDTree(dense([l for l, e in zip(lines, edge) if e])).query(p)[0]
Image.fromarray(np.stack([np.clip(r / REACH, 0, 1) * 255, np.clip(g / REACH, 0, 1) * 255, r * 0], -1).round().astype('u1')).save('data/earth-cuts.webp', quality=88, method=6)
if len(sys.argv) > 2:   # a picture to check it by
    col = np.random.default_rng(3).uniform(60, 235, (N + 1, 3)); col[0] = 18; c = col[plate] * (.8 + .2 * np.random.default_rng(4).uniform(0, 1, len(ids))[frag][..., None]); c[(frag != np.roll(frag, 1, 1)) | (frag != np.roll(frag, 1, 0))] *= .55; Image.fromarray(c.astype('u1')).save(sys.argv[2])
