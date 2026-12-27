#!/usr/bin/env python3
"""The Washington, D.C. set: .cache/dc (fetch.py) -> data/s/dc.bin, read by districts/dc.js.

  python3 tools/dc/build.py [--plot FILE.png]        needs numpy, scipy, shapely, tifffile, pillow

Metres from the Monument (frame.py), y up from NAVD 88 sea level. The file is a gzipped varint stream:
  terrain   a 25 m grid of bare-earth heights
  ground    1 km tiles, each a set of polygons by class (CLASSES) that never overlap, so no surface fights another
            for depth. A tile is written twice where a viewpoint stands near it: fine (kept to 0.3 m) and coarse.
  water     ponds, pools and basins that stand above the river, each with its own level; the river is sea level
  buildings footprints with a height and a wall kind: single near the viewpoints, merged by block and height beyond
  trees     position, height, kind (broadleaf, cherry, evergreen)
  bridges   centre lines of the river bridges (the models are in districts/dc.js)
Sources and licences: see fetch.py. Heights come from the city's 2018 height image. The ground round the White
House is blank there by design, so what stands in it has storeys from OpenStreetMap, or a plain default.
"""
import gzip, json, math, multiprocessing, random, sys, time
from collections import defaultdict

import numpy as np
import shapely
import tifffile
from PIL import Image
from scipy.ndimage import map_coordinates
from shapely import STRtree
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box, shape
from shapely.ops import polygonize, unary_union

from frame import BOX, CACHE, E, KX, KZ, LAT0, LON0, N, OUT, S, W, xz

RIVER = .3                                   # mean tide at the Washington gauge, about a foot over NAVD 88
CLASSES = ['city', 'grass', 'wood', 'road', 'walk', 'trail']
# Where the viewpoints stand: x, z, radius kept in fine detail.
CORE = [(-2350, -560, 850), (-250, 0, 900), (-1050, 20, 520), (-120, -880, 620), (-480, 640, 620), (1000, 3850, 800)]
TILE, STEP = 1000, 25
AREA = box(*BOX)
load = lambda n: json.loads((CACHE / (n + '.json')).read_text())
arr = lambda g: shapely.transform(g, lambda p: np.column_stack([(p[:, 0] - LON0) * KX, -(p[:, 1] - LAT0) * KZ]))
polys = lambda g: [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and not p.is_empty]


def clean(gs): return shapely.make_valid(np.array([g for g in gs if g is not None and not g.is_empty], dtype=object))
def flat(g):
    out = []
    for q in (g.geoms if hasattr(g, 'geoms') else [g]): out += flat(q) if hasattr(q, 'geoms') else polys(q)
    return out


T0 = time.time()
def say(*a): print(f'{time.time() - T0:5.0f} s ', *a, flush=True)


def dc(name, keep=lambda p: True): return [(p, arr(shape(g))) for p, g in load(name) if keep(p)]


# ---------------------------------------------------------------- OpenStreetMap
def line(e): return [xz(p['lon'], p['lat']) for p in e.get('geometry') or [] if p]
def area_of(e):
    if e['type'] == 'way':
        g = line(e); return Polygon(g) if len(g) > 3 and g[0] == g[-1] else None
    rings = {'outer': [], 'inner': []}
    for m in e.get('members', []):
        g = line(m)
        if len(g) > 1: rings['inner' if m.get('role') == 'inner' else 'outer'].append(LineString(g))
    if not rings['outer']: return None
    o = unary_union(list(polygonize(unary_union(rings['outer'])))); i = unary_union(list(polygonize(unary_union(rings['inner'])))) if rings['inner'] else None
    return o.difference(i) if i is not None else o


# ---------------------------------------------------------------- terrain
def terrain():
    rows = []
    for j in (2, 1, 0): rows.append(np.hstack([tifffile.imread(CACHE / f'dem_{i}_{j}.tif') for i in range(3)]))
    a = np.vstack(rows).astype(float); h, w = a.shape
    x0, z0, x1, z1 = BOX; nx, nz = int((x1 - x0) // STEP) + 2, int((z1 - z0) // STEP) + 2
    gx, gz = np.meshgrid(x0 + np.arange(nx) * STEP, z0 + np.arange(nz) * STEP)
    v = map_coordinates(a, [(gz - z0) / (z1 - z0) * h - .5, (gx - x0) / (x1 - x0) * w - .5], order=1, mode='nearest')
    return x0, z0, nx, nz, v


class Ground:
    def __init__(self, t): self.x0, self.z0, self.nx, self.nz, self.v = t
    def at(self, x, z):
        i, j = min(self.nx - 2, max(0, (x - self.x0) / STEP)), min(self.nz - 2, max(0, (z - self.z0) / STEP)); a, b = int(i), int(j); p, q = i - a, j - b; v = self.v
        return (v[b, a] * (1 - p) + v[b, a + 1] * p) * (1 - q) + (v[b + 1, a] * (1 - p) + v[b + 1, a + 1] * p) * q


# ---------------------------------------------------------------- height above ground
class Heights:
    """The city's normalised surface model is published as a picture. Against the 3D buildings layer's own medians its
    grey is linear: 97 is the ground and each step .297 m, up to 47 m. Blank where there is no survey."""
    def __init__(self):
        self.t = []
        for i in range(4):
            for j in range(5):
                e = json.loads((CACHE / f'ndsm_{i}_{j}.json').read_text()); a = np.array(Image.open(CACHE / f'ndsm_{i}_{j}.png').convert('LA')).astype(float)
                x0, z0 = xz(e['xmin'], e['ymax']); x1, z1 = xz(e['xmax'], e['ymin']); g = np.where(a[..., 1] > 0, (a[..., 0] - 97) * .297, np.nan)
                self.t.append((x0, z0, x1, z1, g))
    def grid(self, x, z):
        out = np.full(len(x), np.nan)
        for x0, z0, x1, z1, g in self.t:
            m = (x >= x0) & (x < x1) & (z >= z0) & (z < z1)
            if m.any(): out[m] = g[((z[m] - z0) / (z1 - z0) * g.shape[0]).astype(int), ((x[m] - x0) / (x1 - x0) * g.shape[1]).astype(int)]
        return out
    def of(self, p):
        x0, z0, x1, z1 = p.bounds; d = max(1.5, math.sqrt(p.area) / 14)
        X, Z = np.meshgrid(np.arange(x0 + d / 2, x1, d), np.arange(z0 + d / 2, z1, d)); X, Z = X.ravel(), Z.ravel()
        q = p.buffer(-1.2); q = p if q.is_empty else q; m = shapely.contains_xy(q, X, Z); v = self.grid(X[m], Z[m]); v = v[~np.isnan(v)]
        return float(np.percentile(v, 62)) if len(v) > 2 else None


# ---------------------------------------------------------------- the river bridges: name -> pieces of OpenStreetMap's lines
BRIDGES = ['Theodore Roosevelt Memorial Bridge', 'Arlington Memorial Bridge', 'Francis Scott Key Bridge', 'Arland D. Williams Junior Memorial Bridge',
           'Rochambeau Bridge', 'George Mason Memorial Bridge', 'Charles R. Fenwick Bridge', 'Francis Case Memorial Bridge', 'Frederick Douglass Memorial Bridge', 'Kutz Bridge']


def chain(parts):
    parts = [list(p) for p in parts]; out = []
    while parts:
        c = parts.pop(0); grew = True
        while grew:
            grew = False
            for i, p in enumerate(parts):
                if math.dist(p[0], c[-1]) < 1.5: c += p[1:]
                elif math.dist(p[-1], c[0]) < 1.5: c = p[:-1] + c
                else: continue
                parts.pop(i); grew = True; break
        out.append(c)
    return out


def bridges(ways, river):
    out = []
    for name in BRIDGES:
        w = [e for e in ways if e['tags'].get('bridge') and name in (e['tags'].get('name'), e['tags'].get('bridge:name')) and e['tags'].get('highway') not in ('cycleway', 'footway')
             and not e['tags'].get('highway', '').endswith('_link')]
        by = defaultdict(list)
        for e in w: by[0].append(line(e))
        lanes = {}
        for e in w:
            for p in line(e): lanes[p] = max(lanes.get(p, 0), int(e['tags'].get('lanes') or 0))
        for c in chain(by[0]):
            L = LineString(c); wet = L.intersection(river).length
            if L.length < 60 or wet < 40: continue
            out.append((name, max(lanes[p] for p in c if p in lanes), L.simplify(.4)))
            print(f'  {name}: {L.length:.0f} m, {wet:.0f} m over water, {out[-1][1]} lanes')
    rail = [line(e) for e in ways if e['tags'].get('railway') == 'rail' and e['tags'].get('bridge')]
    for c in chain(rail):
        L = LineString(c)
        if L.intersection(river).length > 300 and L.centroid.x < 200: out.append(('Long Bridge', 0, L.simplify(.4))); print(f'  Long Bridge: {L.length:.0f} m'); break
    return out


# ---------------------------------------------------------------- writing
class Wr:
    def __init__(self): self.b = bytearray(); self.c = [0, 0]
    def u(self, n):
        n = int(n); assert n >= 0, n
        while n > 127: self.b.append(n & 127 | 128); n >>= 7
        self.b.append(n)
    def s(self, n): n = int(n); self.u(2 * n if n >= 0 else -2 * n - 1)
    def pt(self, x, z): self.s(x - self.c[0]); self.s(z - self.c[1]); self.c = [x, z]
    def poly(self, p, k):   # rings without their closing point, in 1/k metres
        rings = []
        for r in [p.exterior, *p.interiors]:
            q = [(int(round(x * k)), int(round(z * k))) for x, z in r.coords[:-1]]; q = [a for i, a in enumerate(q) if a != q[i - 1]]
            if len(q) > 2: rings.append(q)
            elif not rings: return self.u(0)
        self.u(len(rings))
        for q in rings:
            self.u(len(q))
            for a in q: self.pt(*a)


SHARED = {}                                  # what the tile workers read (they are forked, so nothing is copied)


def together(parts, tol):
    """Simplified all at once, so neighbouring classes keep one common edge and no gap opens between them."""
    P, tags = [], []
    for c, g in enumerate(parts):
        for p in flat(shapely.set_precision(g, .05)): P.append(p); tags.append(c)
    if not P: return [[] for _ in parts]
    s = shapely.coverage_simplify(np.array(P, dtype=object), tol)
    return [[q for p, t in zip(s, tags) if t == c and p is not None for q in flat(p)] for c in range(len(parts))]


GRID = .01                                   # overlays snap to a centimetre and keep polygons only: GEOS is then exact
area = lambda g: MultiPolygon([p for p in flat(g) if p.area > .02])
both = lambda a, b: area(shapely.intersection(a, b, grid_size=GRID))
minus = lambda a, b: area(shapely.difference(a, b, grid_size=GRID))
union = lambda L: area(shapely.union_all([g for g in L], grid_size=GRID)) if len(L) else MultiPolygon()


def tile(ij):
    i, j = ij; T = box(i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE).intersection(AREA)
    if T.area < 100: return None
    def get(k, pad=0):
        q = T.buffer(pad) if pad else T; L = SHARED[k]
        return union([g for n in SHARED['tree'][k].query(q, 'intersects') for g in flat(shapely.intersection(L[n], q, grid_size=GRID))])
    deck, foot, walk = get('deck'), get('foot'), get('walk', 3)
    road = minus(union([get('road'), minus(get('lanes'), get('survey', 70).buffer(45).buffer(-20)), get('air')]), deck)
    left, cls = minus(T, get('water')), {}
    for k, g in [('road', road), ('walk', minus(union([walk, minus(foot, walk.buffer(1.5))]), deck)), ('trail', get('trail')), ('wood', get('wood')), ('grass', get('parks')), ('city', T)]:
        cls[k] = both(left, g); left = minus(left, cls[k])
    parts = [cls[k] for k in CLASSES]
    fine = [[p for p in q if p.area > 1.5] for q in together(parts, .35)] if T.intersects(SHARED['core']) else None
    # Far off, a pavement is its block and a trail its lawn; closing the slivers this leaves goes by the same priority.
    c = [union([parts[0], parts[4]]), union([parts[1], parts[5]]), parts[2], parts[3]]; c = [both(g.buffer(1.2, join_style='mitre').buffer(-1.2, join_style='mitre'), T) for g in c]
    seen = get('water')
    for n in (3, 2, 1, 0): c[n] = minus(c[n], seen); seen = union([seen, c[n]])
    far = [[p for p in q if p.area > 40] for q in together([*c, Polygon(), Polygon()], 2.2)]
    return fine, far, cls['road'], cls['wood']


def main():
    rnd = random.Random(616); core = unary_union([Point(x, z).buffer(r) for x, z, r in CORE])
    G = Ground(terrain()); H = Heights()
    land, ways = load('osm_land')['elements'], load('osm_ways')['elements']
    osm = [(e.get('tags', {}), area_of(e)) for e in land]; osm = [(t, g) for t, g in osm if g is not None and not g.is_empty]
    pick = lambda f: clean([g for t, g in osm if f(t)])

    # ---- water
    dcw = dc('water'); river = unary_union(clean([g for p, g in dcw if p['DESCRIPTION'] == 'River']))
    named = lambda n: unary_union(clean([g for t, g in osm if t.get('name') == n]))
    basin = named('Tidal Basin')
    still = [q for p, g in dcw if p['DESCRIPTION'] in ('Pond', 'Pool') for q in flat(g) if q.area > 350]
    osmw = [q for g in pick(lambda t: t.get('natural') == 'water' or t.get('leisure') == 'swimming_pool') for q in flat(g) if q.area > 350]
    river = unary_union([river, *[q for q in osmw if q.intersection(river).area > 20 or q.area > 40000 and q.centroid.x < -900 and q.centroid.y > 0], basin]).intersection(AREA)
    still = [q for q in flat(unary_union(still + [q for q in osmw if q.intersection(river).area < 1]).difference(river.buffer(2))) if q.area > 300]
    say('river', round(river.area), 'still', len(still))
    B = bridges(ways, river)
    deck = unary_union([L.buffer(max(9, n * 2 + 3)) for _, n, L in B])

    # ---- ground, by priority: water, road, walk, trail, wood, grass, the rest (cut tile by tile, below)
    water = unary_union([river, *still])
    hid = lambda p: 'idden' not in (p['DESCRIPTION'] or '') and 'Unpaved' not in p['DESCRIPTION'] and 'Paved T' not in p['DESCRIPTION'] and 'Paved M' not in p['DESCRIPTION']
    road = [q for p, g in dc('roads', hid) for q in flat(shapely.make_valid(g))]
    walk = [q for p, g in dc('walks', lambda p: 'rosswalk' not in p['DESCRIPTION'].lower() and 'idden' not in p['DESCRIPTION']) for q in flat(shapely.make_valid(g))]
    survey = [shapely.make_valid(g) for p, g in dc('roads')]                 # where the city has surveyed: no lines needed
    width = {'motorway': 0, 'trunk': 0, 'primary': 0, 'secondary': 0, 'tertiary': 9, 'residential': 8, 'unclassified': 8, 'service': 5, 'motorway_link': 5.5, 'trunk_link': 5.5, 'primary_link': 5.5, 'secondary_link': 5.5}
    lanes, foot, trail = [], [], []
    for e in ways:
        t = e['tags']; h = t.get('highway'); g = line(e)
        if len(g) < 2 or t.get('tunnel') not in (None, 'no') or t.get('area') == 'yes': continue
        if t.get('bridge') and LineString(g).intersection(river).length > 15: continue
        if h in width: lanes.append(LineString(g).buffer((width[h] or 3.6 * int(t.get('lanes') or 2) + 1.6) / 2, cap_style='flat'))
        elif h in ('footway', 'path', 'cycleway', 'pedestrian', 'track'):
            soft = t.get('surface') in ('gravel', 'fine_gravel', 'compacted', 'dirt', 'ground', 'unpaved', 'earth', 'wood', 'woodchips') or h in ('path', 'track')
            (trail if soft else foot).append(LineString(g).buffer(1.5, cap_style='flat'))
    air = [*pick(lambda t: t.get('aeroway') == 'apron'), *[LineString(line(e)).buffer(22 if e['tags']['aeroway'] == 'runway' else 11, cap_style='flat') for e in land
        if e['type'] == 'way' and e.get('tags', {}).get('aeroway') in ('runway', 'taxiway') and len(line(e)) > 1]]
    parks = [*pick(lambda t: t.get('leisure') in ('park', 'garden', 'golf_course', 'pitch', 'nature_reserve') or t.get('landuse') in ('grass', 'cemetery', 'meadow', 'recreation_ground'))]
    wood = [*pick(lambda t: t.get('natural') in ('wood', 'scrub', 'wetland') or t.get('landuse') == 'forest')]
    island = named('Theodore Roosevelt Island').union(named('Little Island')).difference(river)
    # Virginia's bank is parkway: grass and trees, where neither side's data says so
    bankside = river.buffer(230).intersection(unary_union([box(-4230, -1480, -2650, -1000), box(-4230, -1000, -2150, -100), box(-4230, -100, -1520, 1700)])).difference(unary_union([river, island]))
    parks.append(bankside)
    say('ground read')
    w = Wr(); w.b += b'DC2\n'

    # ---- terrain, never under the tide line on land
    v = np.maximum(G.v, 1.1); G.v = v
    w.s(G.x0 * 10); w.s(G.z0 * 10); w.u(STEP); w.u(G.nx); w.u(G.nz)
    for r in np.round(v * 20).astype(int):
        last = 0
        for q in r: w.s(q - last); last = q
    size = {'terrain': len(w.b)}

    # ---- ground tiles
    SHARED.update(core=core, water=[water], deck=[deck], road=road, air=air, survey=survey, lanes=lanes, walk=walk, foot=foot, trail=trail, wood=[*wood, island], parks=parks)
    for k, v in SHARED.items():
        if isinstance(v, list): SHARED[k] = [q for g in v for q in flat(g if g.is_valid else shapely.make_valid(g))]
    SHARED['tree'] = {k: STRtree(v) for k, v in SHARED.items() if isinstance(v, list)}
    jobs = [(i, j) for i in range(math.floor(BOX[0] / TILE), math.floor(BOX[2] / TILE) + 1) for j in range(math.floor(BOX[1] / TILE), math.floor(BOX[3] / TILE) + 1)]
    jobs.sort(key=lambda t: abs(t[0] * TILE) + abs(t[1] * TILE))       # the dense ones first, so no worker is left with one at the end
    with multiprocessing.get_context('fork').Pool(4) as pool: done = {t: r for t, r in zip(jobs, pool.map(tile, jobs, chunksize=1))}
    say('ground cut'); jobs.sort()
    fine = [(i, j, 10, done[i, j][0]) for i, j in jobs if done[i, j] and done[i, j][0]]; coarse = [(i, j, 4, done[i, j][1]) for i, j in jobs if done[i, j]]
    asphalt = unary_union([done[t][2] for t in jobs if done[t]]); wood = unary_union([done[t][3] for t in jobs if done[t]])
    for T in (fine, coarse):
        w.u(len(T))
        for i, j, k, P in T:
            w.s(i); w.s(j); w.u(k); w.c = [i * TILE * k, j * TILE * k]
            for q in P:
                w.u(len(q))
                for p in q: w.poly(p, k)
    size['ground'] = len(w.b) - sum(size.values()); print('tiles', len(fine), len(coarse))

    # ---- shores of the river, and still water with its own level
    w.c = [0, 0]; rv = [p for p in flat(river.simplify(.6)) if p.area > 200]; w.u(len(rv))
    for p in rv: w.poly(p, 10)
    w.u(len(still))
    for p in still:
        q = p.simplify(.4); edge = [G.at(*p.exterior.interpolate(d).coords[0]) for d in np.linspace(0, p.length, 24)]
        w.s(round((np.percentile(edge, 25) - .35) * 20)); w.poly(q, 10)
    size['water'] = len(w.b) - sum(size.values())

    # ---- buildings
    osmb = [(e.get('tags', {}), area_of(e)) for e in load('osm_build')['elements'] if 'building' in e.get('tags', {})]
    osmb = [(t, shapely.make_valid(g)) for t, g in osmb if g is not None and not g.is_empty and g.area > 25]; tree = STRtree([g for _, g in osmb])
    # Modelled by hand in districts/dc.js.
    hand = unary_union([g.buffer(4) for t, g in osmb if t.get('name') in ('Washington Monument', 'Lincoln Memorial', 'White House', 'Thomas Jefferson Memorial', 'Jefferson Memorial', 'United States Capitol')])
    def wall(t, h, x, z):
        """0 limestone office, 1 brick, 2 pale modern, 3 glass and metal"""
        b = t.get('building', ''); m = (t.get('building:material') or '')
        if 'brick' in m: return 1
        if 'glass' in m or b == 'terminal': return 3
        if x < -2650 and z > -900: return 3 if h > 30 and rnd.random() < .6 else 2 if h > 12 else 1      # Rosslyn and Arlington
        if h < 14 and (x < -1800 or x > 2300 or z < -1500): return 1                                         # Georgetown, Capitol Hill, Shaw: row houses
        if z > 350 and h > 15: return 2                                                                       # Southwest's slabs
        return 0 if h < 60 and rnd.random() < .72 else 2
    def tags_at(p):
        q = p.representative_point()
        for i in tree.query(q):
            if osmb[i][1].contains(q): return osmb[i][0]
        return {}
    num = lambda v: float(str(v).split()[0].replace(',', '.').rstrip('m')) if v and str(v)[0].isdigit() else 0
    blds, city = [], []
    for p, g in dc('buildings', lambda p: p['DESCRIPTION'] in ('Building', 'Parking Garage', 'Memorial', 'Canopy Structure')):
        for q in flat(shapely.make_valid(g)):
            if q.area < 25 or q.intersection(hand).area > q.area * .3: continue
            t = tags_at(q); h = H.of(q); c = q.centroid; tag = num(t.get('height')) or num(t.get('building:levels')) * 3.9
            if h is None: h = tag or (3.6 if q.area < 150 else 5 if q.area < 700 else 15)      # blank in the survey: gatehouses, low outbuildings, or a usual height
            elif h > 45.5 and tag > h: h = tag           # the picture tops out at 47 m
            city.append(q)
            if h > 2.4: blds.append((q, h, wall(t, h, c.x, c.y)))
    say('D.C. buildings', len(blds)); near = STRtree(city); va = 0
    for t, g in osmb:
        for q in flat(g):
            c = q.centroid
            if q.area < 40 or not AREA.contains(c) or c.x > 400 or c.x > -2500 and c.y < 100 or q.intersection(hand).area > 5: continue
            if any(city[i].intersects(q) for i in near.query(q)) or not np.isnan(H.grid(np.array([c.x]), np.array([c.y]))[0]): continue
            h = num(t.get('height')) or num(t.get('building:levels')) * 3.7 or (7 if q.area < 400 else 14)
            blds.append((q, h, wall(t, h, c.x, c.y))); va += 1
    say('Virginia buildings', va)
    ring = core.buffer(350); one, many = [], defaultdict(list)
    for q, h, k in blds:
        if ring.contains(q.centroid): one += [(p, h, k) for p in flat(q.simplify(.35)) if p.area > 20]
        else: many[k, round(h / 5) if h < 40 else -round(h)].append((q, h))
    n1 = len(one)
    for (k, _), L in sorted(many.items()):
        spots = STRtree([q.representative_point() for q, _ in L])
        for u in flat(unary_union([q.buffer(1.1, join_style='mitre') for q, _ in L]).buffer(-1.1, join_style='mitre').simplify(1.8)):
            if u.area < 90: continue
            hs = [(L[n][1], L[n][0].area) for n in spots.query(u, 'intersects')]
            if hs: one.append((Polygon(u.exterior, [r for r in u.interiors if Polygon(r).area > 160]), sum(h * a for h, a in hs) / sum(a for _, a in hs), k))
    order_ = lambda r: (int(r[0].centroid.y // 250), r[0].centroid.x)
    one = sorted(one[:n1], key=order_) + sorted(one[n1:], key=order_)
    w.c = [0, 0]; w.u(len(one)); w.u(n1)
    for i, (p, h, k) in enumerate(one):
        w.u(round(h * 5)); w.u(k); w.poly(shapely.geometry.polygon.orient(p), 5)     # 20 cm is finer than the survey
    size['buildings'] = len(w.b) - sum(size.values()); say('buildings written', len(one), 'single', n1)

    # ---- trees
    def within(g, x, z): shapely.prepare(g); return shapely.contains_xy(g, x, z)
    wet = unary_union([water, asphalt]); shore, point = basin.boundary.buffer(34), named('East Potomac Park').boundary.buffer(42)
    EVER = {'Ilex', 'Pinus', 'Juniperus', 'Magnolia', 'Picea', 'Cedrus', 'Tsuga', 'Thuja', 'Taxus', 'Cryptomeria', 'Chamaecyparis'}
    T = load('trees'); X = (np.array([g['coordinates'][0] for _, g in T]) - LON0) * KX; Z = -(np.array([g['coordinates'][1] for _, g in T]) - LAT0) * KZ
    ok = within(AREA, X, Z) & ~within(water, X, Z) & ~within(asphalt.buffer(-.8), X, Z) & ~within(deck.buffer(2), X, Z)
    inn, by = within(core, X, Z), within(shore, X, Z) | within(point, X, Z); pts = []; cherries = [0, 0]
    for n in np.flatnonzero(ok):
        p = T[n][0]; h = min(38, max(3, (p['HEIGHT'] or 25) * .3048)); name = (p['COMMON_NAME'] or '').lower(); flower = 'flowering' in name and 'cherry' in name
        k = 1 if flower and h < 13 or h < 11.5 and by[n] else 2 if p['GENUS_NAME'] in EVER else 0
        if not inn[n] and k != 1 and (h < 7 or rnd.random() > .3): continue
        if k == 1: cherries[flower] += 1
        pts.append((X[n], Z[n], h, k))
    have = STRtree([Point(x, z) for x, z, *_ in pts]); R = np.random.default_rng(1600)      # the White House and Capitol grounds: mapped by hand on OpenStreetMap
    for e in json.loads((CACHE / 'osm_trees.json').read_text())['elements']:
        x, z = (e['lon'] - LON0) * KX, -(e['lat'] - LAT0) * KZ; t = e.get('tags', {}); d = num(t.get('diameter_crown'))
        if len(have.query(Point(x, z), 'dwithin', 4)): continue
        pts.append((x, z, num(t.get('height')) or (min(24, d * 1.4) if d else R.uniform(8, 19)), 2 if t.get('leaf_type') == 'needleleaved' or t.get('genus') in EVER else 1 if t.get('genus') == 'Prunus' else 0))
    say('trees', len(pts), 'cherries: by name', cherries[1], 'by place', cherries[0]); n0 = len(pts)
    # Virginia has no tree points: its mapped woods and cemeteries are planted at random, seeded.
    dead = unary_union(pick(lambda t: t.get('landuse') == 'cemetery')).intersection(box(-9999, -200, -1900, 9999)); R = np.random.default_rng(616)
    for g, per in ((wood, 170), (dead, 420), (bankside.difference(wood).buffer(-4), 650)):
        x0, z0, x1, z1 = g.bounds; n = int((x1 - x0) * (z1 - z0) / per); x, z = R.uniform(x0, x1, n), R.uniform(z0, z1, n)
        m = within(g, x, z); x, z = x[m], z[m]; m = np.isnan(H.grid(x, z)) & ~within(wet, x, z)
        pts += [(a, b, R.uniform(11, 22), 0) for a, b in zip(x[m], z[m])]
    say('planted', len(pts) - n0)
    pts.sort(key=lambda t: (int(t[1] // 60), t[0])); w.c = [0, 0]; w.u(len(pts))
    for x, z, h, k in pts: w.pt(round(x * 2), round(z * 2)); w.u(round(h) * 3 + k)
    size['trees'] = len(w.b) - sum(size.values())

    # ---- bridges
    w.c = [0, 0]; w.u(len(B))
    for name, lanes_, L in B:
        w.u(len(name)); w.b += name.encode(); w.u(lanes_); w.u(len(L.coords))
        for x, z in L.coords: w.pt(round(x * 10), round(z * 10))
    size['bridges'] = len(w.b) - sum(size.values())
    OUT.write_bytes(gzip.compress(bytes(w.b), 9, mtime=0)); print(size, 'written', OUT.stat().st_size)
    if '--plot' in sys.argv: plot(sys.argv[sys.argv.index('--plot') + 1], fine, coarse, one, n1, pts, rv + still, B)


def plot(path, fine, coarse, blds, n1, pts, wet, B):
    from PIL import ImageDraw
    k = .4; W_, H_ = int((BOX[2] - BOX[0]) * k), int((BOX[3] - BOX[1]) * k); im = Image.new('RGB', (W_, H_), '#ff00ff'); d = ImageDraw.Draw(im)
    f = lambda r: [((x - BOX[0]) * k, (z - BOX[1]) * k) for x, z in r]; col = ['#b9b2a6', '#8fae6b', '#55793f', '#5a5c60', '#dcd6c8', '#b99a68']
    for T in (coarse, fine):
        for *_, P in T:
            for c, q in enumerate(P):
                for p in sorted(q, key=lambda p: -p.area): d.polygon(f(p.exterior.coords), fill=col[c])
            # holes are other polygons: paint small ones again on top
            for c, q in sorted(((c, p) for c, q in enumerate(P) for p in q), key=lambda t: -Polygon(t[1].exterior).area): d.polygon(f(q.exterior.coords), fill=col[c])
    for p in wet:
        m = Image.new('1', im.size); e = ImageDraw.Draw(m); e.polygon(f(p.exterior.coords), fill=1)
        for r in p.interiors: e.polygon(f(r.coords), fill=0)        # islands
        im.paste('#4a7fa5', (0, 0), m)
    for i, (p, h, c) in enumerate(blds): d.polygon(f(p.exterior.coords), fill='#c0503a' if i < n1 else '#a08070')
    for x, z, h, c in pts: d.point(f([(x, z)])[0], fill=['#1f4d1f', '#ff8fc0', '#003020'][c])
    for n, _, L in B: d.line(f(L.coords), fill='#ffffff', width=3)
    im.save(path)


if __name__ == '__main__': main()
