#!/usr/bin/env python3
""".cache/monaco (fetch.py) -> data/monaco/harbour.json

  py tools/monaco/build.py

Every coordinate is whole decimetres from the origin (place.py), x east and z south. Heights are decimetres above the harbour.

  win    [x0, z0, x1, z1] m of the detailed area
  g, G   { x0, z0, cell, nx, nz, h }   the ground near the harbour and the hills behind; base64 Int16, rows west to east from the north
  b      buildings  [base, eaves, ridge, kind, levels, 0, [ring], [hole] ...]     n: the names of the few that are landmarks { name: index }
  B      the town behind, plain   [base, height, [ring]]
  sea    [[ring], [hole] ...]          quay the level ground round the harbour, the same
                 pier rings        pool ring
  circuit  the Grand Prix line, one closed run
  road   carriageways [class, width, layer, line]
  tree   [x, z, height, crown width] flat

A building's height is its mapped height, or its mapped storeys at 3.1 m, or, where neither is mapped, a guess from its size and its
neighbours. data/monaco/README.md gives the count of each.
"""
import base64, json, math, os, re, sys
import numpy as np, shapely
from PIL import Image
from scipy import ndimage
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize, unary_union
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from place import FAR, NEAR, SEA, WIDE, latlon, xz

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CACHE, OUT = os.path.join(ROOT, '.cache', 'monaco'), os.path.join(ROOT, 'data', 'monaco')
dm = lambda v: int(round(v * 10))
flat = lambda pts: [dm(v) for p in pts for v in p[:2]]
load = lambda n: json.load(open(os.path.join(CACHE, n), encoding='utf8'))['elements']
QUAY, BASIN = 2.0, box(-120, -200, 420, 340)    # the quays' height above the water (judged, not surveyed), and the harbour's box
rings = lambda p: [flat(p.exterior.coords[:-1])] + [flat(h.coords[:-1]) for h in p.interiors]


def num(v, d=0.0):
    m = re.match(r'\s*(-?[\d.]+)', str(v or ''))
    try: return float(m.group(1)) if m else d
    except ValueError: return d


def polys(g):
    if g.is_empty: return []
    return [g] if g.geom_type == 'Polygon' else [p for q in getattr(g, 'geoms', []) for p in polys(q)]


def lines(g):
    if g.is_empty: return []
    return [g] if g.geom_type == 'LineString' else [p for q in getattr(g, 'geoms', []) for p in lines(q)]


P = lambda q: tuple(round(v, 2) for v in xz(q['lat'], q['lon']))
fix = lambda g: g if g.is_valid else g.buffer(0)


def shapes(els):
    """Overpass elements as (tags, line, id) and (tags, area, id), in metres."""
    ways, areas = [], []
    for e in els:
        t = e.get('tags', {})
        if e['type'] == 'way' and e.get('geometry'):
            g = [P(q) for q in e['geometry'] if q]
            if len(g) < 2: continue
            ways.append((t, g, e['id']))
            if len(g) > 3 and g[0] == g[-1] and len(set(g)) > 2: areas.append((t, fix(Polygon(g)), e['id']))
        elif e['type'] == 'relation':
            part = lambda role: [LineString([P(q) for q in m['geometry'] if q]) for m in e.get('members', []) if m['type'] == 'way' and m.get('role') == role and len([q for q in m.get('geometry') or [] if q]) > 1]
            o, i = part('outer'), part('inner'); o = list(polygonize(unary_union(o))) if o else []; i = list(polygonize(unary_union(i))) if i else []
            if o: areas.append((t, fix(unary_union(o).difference(unary_union(i))), -e['id']))
    return ways, areas


class Ground:
    """The terrain tiles of one zoom, read at points of the local frame."""
    def __init__(self, zoom):
        t = {}
        for f in os.listdir(CACHE):
            m = re.match(rf'terrain-{zoom}-(\d+)-(\d+)\.png$', f)
            if m: a = np.asarray(Image.open(os.path.join(CACHE, f)).convert('RGB')).astype('f8'); t[int(m[1]), int(m[2])] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        self.k = 2 ** zoom * 256; self.x0, self.y0 = min(k[0] for k in t), min(k[1] for k in t)
        self.a = np.zeros(((max(k[1] for k in t) - self.y0 + 1) * 256, (max(k[0] for k in t) - self.x0 + 1) * 256))
        for (x, y), v in t.items(): self.a[(y - self.y0) * 256:(y - self.y0 + 1) * 256, (x - self.x0) * 256:(x - self.x0 + 1) * 256] = v
    def at(self, x, z):
        lat, lon = latlon(np.asarray(x, 'f8'), np.asarray(z, 'f8'))
        X, Y = (lon + 180) / 360 * self.k - self.x0 * 256, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * self.k - self.y0 * 256
        return ndimage.map_coordinates(self.a, [np.ravel(Y) - .5, np.ravel(X) - .5], order=1, mode='nearest').reshape(np.shape(X)) - SEA


def window(b): (x0, z1), (x1, z0) = xz(b[0], b[1]), xz(b[2], b[3]); return box(x0, z0, x1, z1)


def sea(els, win):
    """The water inside win: the faces the coastline cuts it into that lie to the right of the line, as the map draws a coast."""
    run = [LineString([P(q) for q in e['geometry'] if q]) for e in els if e.get('tags', {}).get('natural') == 'coastline']
    faces = list(polygonize(unary_union([l.intersection(win) for l in run] + [win.exterior]))); wet = []
    for f in faces:
        vote = 0
        for l in run:
            for a, b in zip(l.coords, l.coords[1:]):
                d = math.dist(a, b)
                if d < 1: continue
                u = ((b[0] - a[0]) / d, (b[1] - a[1]) / d); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
                if f.contains(Point(m[0] - u[1] * .3, m[1] + u[0] * .3)): vote += d       # right of the way, with z running south
                if f.contains(Point(m[0] + u[1] * .3, m[1] - u[0] * .3)): vote -= d
        if vote > 0: wet.append(f)
    return unary_union(wet)


def cap(X, Z, wet):
    """The tiles are a 30 m survey that smears the hill and the houses over the quays (14 m on a quay that stands 2 m above the
    water). So the ground may not rise faster from the harbour than it does on the spot: level quay, the boulevard a little
    higher, then the hill, which is steeper on the Monte Carlo side and under the Rock than behind La Condamine."""
    d = shapely.distance(wet.intersection(BASIN), shapely.points(X, Z)); s = np.where((Z > -150) & (Z < 270) & (X < 40), .5, 1.2)
    return np.where(d < 44, 2.0, np.where(d < 58, 2 + (d - 44) / 14 * 2.6, 4.6 + (d - 58) * s))


def grid(ground, win, cell, wet, blur):
    x0, z0, x1, z1 = win.bounds; nx, nz = int(math.ceil((x1 - x0) / cell)) + 1, int(math.ceil((z1 - z0) / cell)) + 1
    X, Z = np.meshgrid(x0 + np.arange(nx) * cell, z0 + np.arange(nz) * cell); H = ground.at(X, Z); w = shapely.contains_xy(wet, X, Z)
    if cell < 50: H = np.minimum(H, cap(X, Z, wet)); H[shapely.dwithin(wet.intersection(BASIN), shapely.points(X, Z), 44)] = QUAY
    H[w] = np.nan; i = ndimage.distance_transform_edt(np.isnan(H), return_distances=False, return_indices=True); H = ndimage.gaussian_filter(H[tuple(i)], blur); d = ndimage.distance_transform_edt(w) * cell
    H = np.where(w, np.minimum(H, 1.5) - np.minimum(d, 40) * .5 - 2, np.maximum(H, 1.2))
    return dict(x0=round(x0, 2), z0=round(z0, 2), cell=cell, nx=nx, nz=nz, h=base64.b64encode(np.round(H * 10).astype('<i2').tobytes()).decode()), H, (x0, z0, cell)


KIND = [('church', lambda t: t.get('building') in ('church', 'cathedral', 'chapel') or t.get('amenity') == 'place_of_worship'),
        ('roof', lambda t: t.get('building') in ('roof', 'canopy', 'carport')),
        ('office', lambda t: t.get('building') in ('office', 'commercial') or 'office' in t),
        ('civic', lambda t: t.get('building') in ('school', 'university', 'college', 'museum', 'hospital', 'public', 'civic', 'government', 'castle', 'palace') or t.get('tourism') == 'museum')]
kind_of = lambda t: next((k for k, f in KIND if f(t)), 'homes')
WIDTH = {'motorway': 14, 'trunk': 9, 'primary': 9, 'secondary': 8, 'tertiary': 8, 'unclassified': 7, 'residential': 7, 'living_street': 6, 'service': 4.5, 'raceway': 12, 'pedestrian': 6}
MARKS = {'heracles': 'Palais Héraclès', 'ermanno': 'Ermanno Palace', 'caravelles': 'Les Caravelles', 'panorama': 'Le Panorama', 'schuylkill': 'Le Schuylkill', 'yachtclub': 'Yacht Club de Monaco', 'casino': 'Casino de Monte-Carlo', 'palace': "Palais Princier.*", 'shangrila': 'Le Shangri-La'}


def main():
    near, wide = window(NEAR), window(WIDE); ways, areas = shapes(load('near.json')); G15, G12 = Ground(15), Ground(12); says = dict(height=0, levels=0, guess=0)
    out = dict(win=[round(v, 1) for v in near.bounds]); wl = load('wide.json')
    wet = sea(wl, wide.buffer(-5)); harbour = wet.intersection(near)
    out['sea'] = [rings(p) for p in polys(harbour.simplify(.15)) if p.area > 60]
    out['quay'] = [rings(p) for p in polys(wet.intersection(BASIN).buffer(42, join_style=2).difference(wet.buffer(.01)).intersection(near).simplify(.15)) if p.area > 30]
    out['g'], H, (gx, gz, gc) = grid(G15, wide, 12, wet, .7)
    coast = sea(load('coast.json'), window(FAR).buffer(-5)); out['G'] = grid(G12, window(FAR), 90, coast, .5)[0]
    def low(p):                                              # the ground under a footprint
        x, z = zip(*p.exterior.coords); c = [(np.asarray(z) - gz) / gc, (np.asarray(x) - gx) / gc]; return float(np.percentile(ndimage.map_coordinates(H, c, order=1, mode='nearest'), 20))

    # ---- buildings: levels where they are mapped; a neighbour's where they are not
    isb = lambda t: t.get('building') not in (None, 'no', 'construction', 'demolished') and num(t.get('layer')) >= 0 and t.get('location') != 'underground'
    known = [(p.centroid, num(t.get('height')) or num(t.get('building:levels')) * 3.1 + 1) for t, p, i in areas if isb(t) and (num(t.get('height')) or num(t.get('building:levels')))]
    kx, kh = np.array([(c.x, c.y) for c, h in known]), np.array([h for c, h in known])
    def tall(t, p, i):
        lev = num(t.get('building:levels'))
        if num(t.get('height')): says['height'] += 1; return num(t['height']), int(lev or num(t['height']) / 3.1)
        if lev: says['levels'] += 1; return lev * 3.1 + 1, int(lev)
        says['guess'] += 1; d = np.hypot(kx[:, 0] - p.centroid.x, kx[:, 1] - p.centroid.y); n = np.argsort(d)[:4]; h = float(np.median(kh[n]))
        if kind_of(t) == 'roof': return 4.5, 1
        h = 3.6 if p.area < 45 else min(h, 13) if p.area < 160 else min(h, 34); l = max(1, round((h - 1) / 3.1)); return l * 3.1 + 1, int(l)
    rows, marks = [], {}
    for t, g, i in areas:
        if not isb(t) or not g.intersects(near): continue
        for p in polys(g):
            p = p.simplify(.15)
            if p.area < 10: continue
            h, lev = tall(t, p, i); k = kind_of(t)
            for m, pat in MARKS.items():
                if re.fullmatch(pat, t.get('name', '')): marks[m] = len(rows)
            rows.append([dm(low(p)), dm(h), dm(h), k, lev, 0] + rings(p))
    out['b'], out['n'] = rows, marks
    B = []
    for t, g, i in shapes(wl)[1]:
        if not isb(t) or g.intersects(near): continue
        for p in polys(g):
            p = p.simplify(1.2)
            if p.area > 60: B.append([dm(low(p)), dm(tall(t, p, i)[0]), rings(p)[0]])
    out['B'] = B

    # ---- the circuit, as the map has it
    c = load('circuit.json'); rel = next(e for e in c if e['type'] == 'relation' and e.get('tags', {}).get('name') == 'Circuit de Monaco')
    left = [[P(q) for q in w['geometry']] for w in rel['members'] if w['type'] == 'way' and w.get('role') not in ('pit_lane', 'pit') and w.get('geometry')]; run = left.pop(0)
    while left:                                              # nose to tail round the lap; the map leaves gaps of a few metres at crossings
        i = min(range(len(left)), key=lambda i: min(math.dist(run[-1], left[i][0]), math.dist(run[-1], left[i][-1]))); w = left[i]; gap = min(math.dist(run[-1], w[0]), math.dist(run[-1], w[-1]))
        if gap > 25: break
        left.pop(i); run += w[::-1] if math.dist(run[-1], w[-1]) < math.dist(run[-1], w[0]) else w
    run = LineString(run + run[:1]); out['circuit'] = flat(run.simplify(.05).coords[:-1]); print('circuit', round(run.length), 'm,', len(left), 'way(s) left over; published length 3337')
    # ---- streets, piers, the pool
    area = lambda test, lim=20: [flat(p.exterior.coords[:-1]) for t, g, i in areas if test(t) and num(t.get('layer')) >= 0 for p in polys(g.intersection(near).simplify(.25)) if p.area > lim]
    out['road'] = []
    for t, g, i in ways:
        h = t.get('highway'); lay = int(num(t.get('layer')))
        if not h or t.get('tunnel') in ('yes', 'building_passage') or lay < 0 or t.get('area') == 'yes': continue
        for l in lines(LineString(g).intersection(near)):
            l = l.simplify(.1)
            if l.length < 2: continue
            if h in WIDTH and not (h == 'pedestrian' and g[0] == g[-1]):
                w = num(t.get('width')) or max(WIDTH[h] if t.get('oneway') != 'yes' or h == 'raceway' else 4.6, num(t.get('lanes')) * 3); out['road'].append([h, dm(min(w, 16)), lay, flat(l.coords)])
    out['pier'] = area(lambda t: t.get('man_made') == 'pier', 4)
    out['pool'] = area(lambda t: t.get('leisure') == 'swimming_pool', 300)

    # ---- trees: the mapped ones, and the woods filled at the spacing such trees grow at
    solid = unary_union([Polygon(list(zip(r[6][::2], r[6][1::2]))).buffer(18) for r in rows] + [LineString(list(zip(r[3][::2], r[3][1::2]))).buffer(r[1] / 2 + 8) for r in out['road']])
    R = np.random.default_rng(616); nodes = load('nodes.json'); spots = [P(q) for q in nodes if q.get('tags', {}).get('natural') == 'tree']; mapped = len(spots)
    for t, g, i in ways:
        if t.get('natural') == 'tree_row': l = LineString(g); spots += [l.interpolate(u).coords[0] for u in np.arange(3, l.length, 8)]
    for t, g, i in areas:
        if t.get('natural') in ('wood', 'scrub') or t.get('landuse') in ('forest', 'grass') or t.get('leisure') in ('garden', 'park'):
            g = g.intersection(near)
            if g.is_empty: continue
            x0, z0, x1, z1 = g.bounds; dense = 60 if t.get('natural') == 'wood' else 130
            spots += [(x, z) for x, z in R.uniform((x0, z0), (x1, z1), (int((x1 - x0) * (z1 - z0) / dense), 2)) if shapely.contains_xy(g, x, z)]
    tree = []
    for x, z in spots:
        if shapely.contains_xy(near, x, z) and not shapely.contains_xy(solid, x * 10, z * 10) and not shapely.contains_xy(harbour, x, z): h = float(np.clip(R.normal(8.5, 2.2), 4, 14)); tree += [dm(x), dm(z), dm(h), dm(h * R.uniform(.6, .9))]
    out['tree'] = tree

    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, 'harbour.json')
    with open(p, 'w', encoding='utf8', newline='\n') as f: json.dump(out, f, separators=(',', ':'))
    print({k: len(v) for k, v in out.items() if hasattr(v, '__len__')}, 'heights', says, 'mapped trees', mapped, 'marks', marks); print(round(os.path.getsize(p) / 1024), 'KB')
    Xs = [(-73, -60), (-73, 0), (-90, -40), (-118, -40), (-130, 80), (-40, 330), (0, -230), (-250, 0), (100, 420), (-60, 420)]; print({s: round(float(H[int(round((s[1] - gz) / gc)), int(round((s[0] - gx) / gc))]), 1) for s in Xs})


if __name__ == '__main__': main()
