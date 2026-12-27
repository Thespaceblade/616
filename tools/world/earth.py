#!/usr/bin/env python3
"""Earth 616 in stained glass, cut once on the sphere and used twice: round the map's globe (data/earth-glass.webp and
data/earth-came.webp, core/world.js), and flat in the front page's round window (pages/earth-glass.js, pages/ui.js).

    python3 tools/world/earth.py day.jpg ne_110m_admin_0_countries.geojson

day     NASA Blue Marble Next Generation, August (world.topo.bathy.200408.3x5400x2700.jpg): the panes take their tones from it
last    Natural Earth 1:110m countries (public domain)

The two pictures are equirectangular, longitude -180..180, latitude 90..-90:
  earth-glass  the colour of each pane, flat
  earth-came   how far the nearest coast (red) and the nearest cut inside land or sea (green) are, 255 = REACH degrees; blue is land
The window sees the globe from CENTRE, which the globe's opening view looks down on too (HOME in core/world.js), so the one turns into the other.
"""
import json, sys
import numpy as np, shapely
from PIL import Image
from scipy import ndimage
from scipy.spatial import SphericalVoronoi, cKDTree
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union

CENTRE, REACH = (27, -42), 2.0   # latitude, longitude; degrees
W, H = 2048, 1024
SEEDS, LEAST = 620, 14           # land shards on the whole sphere; the smallest pane, in square degrees
# White and gold, like every other window here: the sea is pearl, whitest where it is shallow; the land amber, palest where it is dry; ice is clear
SEA = ['#f3e8cb', '#f9f1dc', '#fdf8ea', '#fffcf4', '#ffffff']; GREEN = ['#c07f00', '#d39512', '#e4ab26', '#efc046', '#f6d36c']
DRY = ['#eec258', '#f3cf72', '#f7db8e', '#fae7ae', '#fcf0ca']; ICE = ['#fbf3dc', '#fffdf6', '#ffffff']
Image.MAX_IMAGE_PIXELS = None
rng = np.random.default_rng(616)

def vec(lon, lat):
    lon, lat = np.radians(lon), np.radians(lat); return np.stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)], -1)
def lonlat(v): return np.degrees(np.arctan2(v[..., 1], v[..., 0])), np.degrees(np.arcsin(np.clip(v[..., 2], -1, 1)))
def unit(v): return v / np.linalg.norm(v, axis=-1, keepdims=True)
def frame(c):
    e = np.cross([0, 0, 1], c); e = np.array([0, 1, 0.]) if np.linalg.norm(e) < 1e-6 else unit(e); return e, np.cross(c, e)
# Flat plans of the sphere about a point, in degrees and true to distance from it.
def flat(v, c):
    e, n = frame(c); x, y = v @ e, v @ n; r = np.hypot(x, y); k = np.degrees(np.arctan2(r, v @ c)) / np.maximum(r, 1e-12); return x * k, y * k
def round_(x, y, c):
    e, n = frame(c); r = np.hypot(x, y); a = np.radians(r); k = np.sin(a) / np.maximum(r, 1e-12); return np.multiply.outer(np.cos(a), c) + np.multiply.outer(x * k, e) + np.multiply.outer(y * k, n)
def dense(q, step, closed=True):   # points along a line of unit vectors
    out = []
    for a, b in zip(q, np.roll(q, -1, 0) if closed else q[1:]):
        k = max(1, int(np.degrees(np.arccos(np.clip(a @ b, -1, 1))) / step) + 1); t = np.linspace(0, 1, k, endpoint=False)[:, None]; out.append(a * (1 - t) + b * t)
    return unit(np.concatenate(out + ([] if closed else [q[-1:]])))
geoms = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and not p.is_empty]

# ---------- land: glass is cut in simple shapes, so small islands go and coasts are straightened
raw = []
for f in json.load(open(sys.argv[2]))['features']:
    g = f['geometry']
    for rings in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
        r = np.array(rings[0], float)[:, :2]
        if r[:, 0].max() < -168 and r[:, 1].mean() > 60: r[:, 0] += 360   # the far end of Siberia rejoins the rest
        raw.append(Polygon(r).buffer(.02))
land = []   # (centre, plan)
for p in geoms(unary_union(raw)):
    rings = []
    for ring in [p.exterior, *p.interiors]:
        r = np.array(ring.coords)[:-1]; s = np.concatenate([np.linspace(a, b, max(2, int(np.hypot(*(b - a))) + 1))[:-1] for a, b in zip(r, np.roll(r, -1, 0))]); rings.append(vec(s[:, 0], np.clip(s[:, 1], -90, 90)))
    c = np.array([0, 0, -1.]) if p.bounds[1] < -80 else unit(rings[0].mean(0))
    g = Polygon(np.c_[flat(rings[0], c)], [np.c_[flat(q, c)] for q in rings[1:]]).buffer(.25).buffer(-.25).simplify(.62)
    for q in geoms(g):
        if q.area > 3: land.append((c, Polygon(q.exterior, [h for h in q.interiors if Polygon(h).area > 6])))
rings = [round_(*np.array(h.coords)[:-1].T, c) for c, p in land for h in [p.exterior, *p.interiors]]

lon, lat = np.meshgrid((np.arange(W) + .5) / W * 360 - 180, 90 - (np.arange(H) + .5) / H * 180); V = vec(lon, lat); area = np.cos(np.radians(lat)) * (360 / W) ** 2
isle = np.zeros((H, W), bool)
for c, p in land:
    far = np.hypot(*np.array(p.exterior.coords).T).max() + .5; near = V @ c > np.cos(np.radians(min(far, 179))); shapely.prepare(p); isle[near] |= shapely.contains_xy(p, *flat(V[near], c))

# ---------- the cuts: the sea along meridians and parallels, so the came itself says "sphere"; the land in shards
LATS = [-90, -60, -40, -20, 0, 20, 40, 60, 78, 90]; STEP = [60 if abs(a + b) / 2 >= 70 else 20 for a, b in zip(LATS, LATS[1:])]; OFF = [s / 2 if i % 2 else 0 for i, s in enumerate(STEP)]
def seacell(lo, la):
    i = np.clip(np.searchsorted(LATS, la, 'right') - 1, 0, len(STEP) - 1); s, o = np.array(STEP)[i], np.array(OFF)[i]; return i * 100 + np.floor(((lo + 180 - o) % 360) / s).astype(int)
k = np.arange(SEEDS) + .5; seeds = unit(np.stack([np.sqrt(1 - (1 - 2 * k / SEEDS) ** 2) * np.cos(np.pi * (1 + 5 ** .5) * k), np.sqrt(1 - (1 - 2 * k / SEEDS) ** 2) * np.sin(np.pi * (1 + 5 ** .5) * k), 1 - 2 * k / SEEDS], -1) + rng.normal(0, .028, (SEEDS, 3)))
tree = cKDTree(seeds)
first = np.where(isle, 10000 + tree.query(V, workers=-1)[1], seacell(lon, lat))
# every piece on its own, joined across the date line
pane = np.zeros((H, W), int); n = 0; u, inv = np.unique(first, return_inverse=True); inv = inv.reshape(H, W) + 1
for i, sl in enumerate(ndimage.find_objects(inv)):
    a, m = ndimage.label(inv[sl] == i + 1); pane[sl] += np.where(a > 0, a + n, 0); n += m
up = np.arange(n + 1)
def root(i):
    while up[i] != i: i = up[i]
    return i
for a, b, s, t in zip(pane[:, 0], pane[:, -1], first[:, 0], first[:, -1]):
    if s == t and root(a) != root(b): up[root(a)] = root(b)
pane = np.array([root(i) for i in range(n + 1)])[pane]
# slivers are not cut as panes of their own: each joins the neighbour it shares most edge with
size = dict(enumerate(np.bincount(pane.ravel(), area.ravel(), n + 1))); dry = np.zeros(n + 1, bool); dry[pane[isle]] = True; edge = {}
for a, b in ((pane, np.roll(pane, -1, 1)), (pane[:-1], pane[1:])):
    m = (a != b) & (dry[a] == dry[b])
    for (x, y), q in zip(*np.unique(np.c_[a[m], b[m]], axis=0, return_counts=True)): edge.setdefault(x, {}); edge.setdefault(y, {}); edge[x][y] = edge[x].get(y, 0) + q; edge[y][x] = edge[y].get(x, 0) + q
while True:
    s = [(size[i], i) for i in edge if edge[i] and 0 < size[i] < LEAST]
    if not s: break
    i = min(s)[1]; j = max(edge[i], key=edge[i].get); up[i] = j; size[j] += size[i]; size[i] = 0
    for q, m in edge.pop(i).items():
        edge[q].pop(i)
        if q != j: edge[q][j] = edge[q].get(j, 0) + m; edge[j][q] = edge[j].get(q, 0) + m
pane = np.array([root(i) for i in range(n + 1)])[pane]

# ---------- a colour for each pane, from the average of what is really there
def ramp(R, t):
    R = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in R], float); f = np.clip(t, 0, 1) * (len(R) - 1); i = min(len(R) - 2, int(f)); return R[i] + (R[i + 1] - R[i]) * (f - i)
pic = np.asarray(Image.open(sys.argv[1]).convert('RGB').resize((W, H), Image.BOX)).astype(float); ids = np.unique(pane); tint = np.zeros((n + 1, 3))
mean = np.stack([np.bincount(pane.ravel(), (pic[..., q] * area).ravel(), n + 1) for q in range(3)], -1) / np.maximum(np.bincount(pane.ravel(), area.ravel(), n + 1), 1e-9)[:, None]
for i in ids:
    R, G, B = mean[i]; v = (R + G + B) / 3 / 190; j = rng.uniform(-.1, .1)
    if not dry[i]: tint[i] = ramp(SEA, .08 + .62 * np.clip((B - 25) / 95, 0, 1) + j)
    elif min(R, G, B) > 135: tint[i] = ramp(ICE, .1 + .8 * min(v, 1) + j)
    elif (R - G + 6) / 40 > .45: tint[i] = ramp(DRY, 1.05 * v + j)
    else: tint[i] = ramp(GREEN, .14 + 1.5 * v + j)
tint = np.round(tint).astype(np.uint8)
Image.fromarray(tint[pane]).save('data/earth-glass.webp', lossless=True, quality=100, method=6)

# ---------- the came: distances to the coast and to the cuts that are left
def paneat(v): lo, la = lonlat(v); x, y = ((lo + 180) / 360 * W).astype(int) % W, np.clip(((90 - la) / 180 * H).astype(int), 0, H - 1); return pane[y, x]
vor = SphericalVoronoi(seeds); vor.sort_vertices_of_regions(); lines = [(dense(vor.vertices[r], .06), 1) for r in vor.regions]
for i, (a, b) in enumerate(zip(LATS, LATS[1:])):
    for lo in np.arange(-180, 180, STEP[i]) + OFF[i]: s = np.arange(a, b, .06); lines.append((vec(np.full(len(s), lo), s), 0))
    if i: s = np.arange(-180, 180, .06); lines.append((vec(s, np.full(len(s), a)), 0))
cuts = []
for q, solid in lines:
    side = unit(np.cross(q, np.roll(q, -1, 0) - np.roll(q, 1, 0))) * np.radians(.3); a, b = paneat(unit(q + side)), paneat(unit(q - side)); cuts.append(q[(a != b) & (dry[a] == solid) & (dry[b] == solid)])
def away(P): d, _ = cKDTree(P).query(V, workers=-1); return np.round(np.clip(np.degrees(2 * np.arcsin(d / 2)) / REACH, 0, 1) * 255).astype(np.uint8)
came = np.stack([away(np.concatenate([dense(r, .05) for r in rings])), away(np.concatenate(cuts)), isle.astype(np.uint8) * 255], -1)
Image.fromarray(came).save('data/earth-came.webp', lossless=True, quality=100, method=6)

# ---------- the window: the same panes seen from CENTRE, in a disc of radius 100
C = vec(CENTRE[1], CENTRE[0]); E, N = frame(C); disc = Point(0, 0).buffer(100, 48)
def seen(v):   # a closed line on the sphere as a shape in the disc; what is behind the edge is pushed out to it
    x, y, z = v @ E * 100, -(v @ N) * 100, v @ C
    if (z > 0).sum() < 3: return Polygon()
    k = np.where(z < 0, 100.5 / np.maximum(np.hypot(x, y), 1e-6), 1); return Polygon(np.c_[x * k, y * k]).buffer(0)
def under(x, y): x, y = np.array(x) / 100, -np.array(y) / 100; return unit(np.sqrt(np.maximum(0, 1 - x * x - y * y))[..., None] * C + x[..., None] * E + y[..., None] * N)
ground = unary_union([seen(dense(round_(*np.array(p.exterior.coords)[:-1].T, c), 1)).difference(unary_union([seen(dense(round_(*np.array(h.coords)[:-1].T, c), 1)) for h in p.interiors])) for c, p in land]).intersection(disc)
sea = disc.difference(ground); parts = {}
def cut(shape, cells):
    for c in cells:
        for p in geoms(shape.intersection(c)):
            if p.area < .02: continue
            q = p.representative_point(); parts.setdefault(int(paneat(under([q.x], [q.y]))[0]), []).append(p.buffer(.03))
cut(ground, [seen(dense(vor.vertices[r], 1)) for r in vor.regions])
cut(sea, [seen(np.concatenate([vec(*np.array(s).T) for s in [[(lo + st * t, a) for t in np.linspace(0, 1, 21)[:-1]], [(lo + st, a + (b - a) * t) for t in np.linspace(0, 1, 21)[:-1]], [(lo + st * t, b) for t in np.linspace(1, 0, 21)[:-1]], [(lo, a + (b - a) * t) for t in np.linspace(1, 0, 21)[:-1]]]]))
          for i, (a, b, st) in enumerate(zip(LATS, LATS[1:], STEP)) for lo in np.arange(-180, 180, st) + OFF[i]])
def path(p): return ''.join('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in list(r.simplify(.12).coords)[:-1]) + 'Z' for r in [p.exterior, *p.interiors] if Polygon(r).area > .1)
panes = [['#%02x%02x%02x' % tuple(tint[i]), ''.join(path(p) for p in geoms(unary_union(g)))] for i, g in sorted(parts.items())]; panes = [p for p in panes if p[1]]
with open('pages/earth-glass.js', 'w') as f:
    f.write('// The front page\'s stained-glass Earth: made by tools/world/earth.py from Natural Earth coastlines and NASA\'s Blue Marble.\n'
            '// A disc of radius 100 seen from `centre` [latitude, longitude]; a pane is [colour, path]. The map\'s globe wears the same panes.\n'
            f'window.EARTH_GLASS = {{ centre: {list(CENTRE)},\n  coast: "{"".join(path(p) for p in geoms(ground))}",\n  panes: [\n' + ''.join(f'    {json.dumps(p, separators=(",", ":"))},\n' for p in panes) + '  ] };\n')
print(len(ids), 'panes round the globe,', len(panes), 'in the window')
