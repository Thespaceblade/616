#!/usr/bin/env python3
"""The Washington, D.C. places: .cache/dc (fetch.py) -> data/s/dc.bin, read by districts/dc.js.

  python3 tools/dc/build.py [--plot FILE.png]        needs numpy, scipy, shapely, tifffile, pillow

Four small squares in detail (frame.py SITES) and one light backdrop that all of them share. Metres from the Monument,
y up from NAVD 88 sea level. The file is a gzipped varint stream ('DC3'), in the order main() writes it:
  backdrop  heights every 100 m; the land, then what lies over it: green, and wide roads near the places; the river; still water with its own level;
            blocks of buildings merged by height; a thinned scatter of trees; the river bridges' centre lines
  places    heights every 4 m; ground in seven classes that never overlap (CLASSES); the river's edge; buildings;
            every tree with its height and kind (KINDS); lamps, benches, flagpoles, shrubs, hedges, railings, walls
Sources and licences: see fetch.py. Heights come from the city's 2018 height image. The ground round the White
House is blank there by design; what stands there comes from OpenStreetMap, without its security fittings.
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

from frame import BOX, CACHE, KX, KZ, LAT0, LON0, OUT, SITES, xz

RIVER = .3                                   # mean tide at the Washington gauge, about a foot over NAVD 88
CLASSES = ['city', 'grass', 'wood', 'road', 'walk', 'trail', 'bed']
KINDS = ['broadleaf', 'cherry', 'conifer or holly', 'elm', 'magnolia']
TILE, STEP, FINE = 1000, 100, 4
SQUARE = {k: box(x - r, z - r, x + r, z + r) for k, (x, z, r) in SITES.items()}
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
class Ground:
    """Heights on a square grid, never under the tide line."""
    def __init__(self, a, bounds, x0, z0, x1, z1, step):
        h, w = a.shape; self.x0, self.z0, self.step = x0, z0, step; self.nx, self.nz = int(round((x1 - x0) / step)) + 1, int(round((z1 - z0) / step)) + 1
        gx, gz = np.meshgrid(x0 + np.arange(self.nx) * step, z0 + np.arange(self.nz) * step); a0, b0, a1, b1 = bounds
        self.v = np.maximum(1.1, map_coordinates(a, [(gz - b0) / (b1 - b0) * h - .5, (gx - a0) / (a1 - a0) * w - .5], order=1, mode='nearest'))
    def at(self, x, z):
        i, j = min(self.nx - 1.001, max(0, (x - self.x0) / self.step)), min(self.nz - 1.001, max(0, (z - self.z0) / self.step)); a, b = int(i), int(j); p, q = i - a, j - b; v = self.v
        return (v[b, a] * (1 - p) + v[b, a + 1] * p) * (1 - q) + (v[b + 1, a] * (1 - p) + v[b + 1, a + 1] * p) * q


def wide():
    a = np.vstack([np.hstack([tifffile.imread(CACHE / f'dem_{i}_{j}.tif') for i in range(3)]) for j in (2, 1, 0)]).astype(float)
    x0, z0, x1, z1 = BOX; return Ground(a, BOX, x0, z0, x0 + math.ceil((x1 - x0) / STEP) * STEP, z0 + math.ceil((z1 - z0) / STEP) * STEP, STEP)
def close(k):
    x, z, r = SITES[k]; return Ground(tifffile.imread(CACHE / f'dem_{k}.tif').astype(float), (x - r - 20, z - r - 20, x + r + 20, z + r + 20), x - r, z - r, x + r, z + r, FINE)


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


def tile(job):
    T, site = job; T = T.intersection(AREA)
    if not site: T = minus(T, unary_union(list(SQUARE.values())))
    if T.area < 100: return None
    def get(k, pad=0):
        q = T.buffer(pad) if pad else T; L = SHARED[k]
        return union([g for n in SHARED['tree'][k].query(q, 'intersects') for g in flat(shapely.intersection(L[n], q, grid_size=GRID))])
    left = minus(T, get('water')); far = min(T.distance(q) for q in SQUARE.values())
    deck = get('deck'); road = minus(union([get('road'), minus(get('lanes'), get('survey', 70).buffer(45).buffer(-20)), get('air')]), deck)
    cls = {}
    def take(k, g): nonlocal left; cls[k] = both(left, g); left = minus(left, cls[k])
    if site:
        foot, walk = get('foot'), get('walk', 3)
        for k, g in [('road', road), ('walk', minus(union([walk, minus(foot, walk.buffer(1.5))]), deck)), ('trail', get('trail')), ('bed', get('bed')), ('wood', get('wood')), ('grass', get('parks')), ('city', T)]: take(k, g)
        return [[p for p in q if p.area > .6] for q in together([cls[k] for k in CLASSES], .12)]
    # The backdrop: one sheet of land, with lawns and woods and (nearby) wide roads laid over it.
    tol = 1.5 if far < 300 else 5 if far < 1500 else 14
    thin = lambda g, r: both(g.buffer(-r).buffer(r), left)
    land = [p for p in flat(left.simplify(tol)) if p.area > 400]; green = [p.simplify(tol) for p in flat(thin(union([get('wood'), get('parks')]), 3 if far < 900 else 10)) if p.area > (900 if far < 900 else 6000)]
    return [land, green, [p.simplify(1.2) for p in flat(thin(road, 3)) if p.area > 300] if far < 700 else []]


def main():
    rnd = random.Random(616); G = wide(); H = Heights()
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
    lanes, foot, trail = [], [], []; near = load('osm_near')['elements']; tag = lambda e, k: e.get('tags', {}).get(k)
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
    beds = [g for g in clean([area_of(e) for e in near if tag(e, 'leisure') == 'garden']) if g.area < 700]
    say('ground read')
    SHARED.update(water=[water], deck=[deck], road=road, air=air, survey=survey, lanes=lanes, walk=walk, foot=foot, trail=trail, wood=[*wood, island], parks=[*parks, *clean([area_of(e) for e in near if tag(e, 'landuse') == 'grass'])], bed=beds)
    for k, v in SHARED.items(): SHARED[k] = [q for g in v for q in flat(g if g.is_valid else shapely.make_valid(g))]
    SHARED['tree'] = {k: STRtree(v) for k, v in SHARED.items()}
    jobs = [(q, k) for k, q in SQUARE.items()] + [(box(i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE), None) for i in range(math.floor(BOX[0] / TILE), math.floor(BOX[2] / TILE) + 1) for j in range(math.floor(BOX[1] / TILE), math.floor(BOX[3] / TILE) + 1)]
    with multiprocessing.get_context('fork').Pool(4) as pool: cut = pool.map(tile, jobs, chunksize=1)
    ground = {k: r for (_, k), r in zip(jobs, cut) if k}; land = [[p for (_, k), r in zip(jobs, cut) if r and not k for p in r[c]] for c in range(3)]
    say('ground cut')

    # ---- buildings
    osmb = [(e.get('tags', {}), area_of(e)) for e in load('osm_build')['elements'] if 'building' in e.get('tags', {})]
    osmb = [(t, shapely.make_valid(g)) for t, g in osmb if g is not None and not g.is_empty and g.area > 25]; tree = STRtree([g for _, g in osmb])
    hand = unary_union([g.buffer(4) for t, g in osmb if t.get('name') in ('Washington Monument', 'Lincoln Memorial', 'White House', 'Thomas Jefferson Memorial', 'Jefferson Memorial', 'United States Capitol')])
    def wall(t, h, x, z):
        """0 limestone office, 1 brick, 2 pale modern, 3 glass and metal"""
        b = t.get('building', ''); m = (t.get('building:material') or '')
        if 'brick' in m: return 1
        if 'glass' in m or b == 'terminal': return 3
        if x < -2650 and z > -900: return 3 if h > 30 and rnd.random() < .6 else 2 if h > 12 else 1      # Rosslyn and Arlington
        if h < 14 and (x < -1800 or x > 2300 or z < -1500): return 1                                         # row houses
        if z > 350 and h > 15: return 2                                                                       # Southwest's slabs
        return 0 if h < 60 and rnd.random() < .72 else 2
    def tags_at(p):
        q = p.representative_point()
        for i in tree.query(q):
            if osmb[i][1].contains(q): return osmb[i][0]
        return {}
    num = lambda v: float(str(v).split()[0].replace(',', '.').rstrip('m')) if v and str(v)[0].isdigit() else 0
    away = lambda c: min(q.distance(c) for q in SQUARE.values())
    single, many, city = {k: [] for k in SITES}, defaultdict(list), []
    def put(q, h, t):
        c = q.centroid; d = away(c); k = wall(t, h, c.x, c.y)
        if d == 0:
            if h > 2.2: single[next(n for n, b in SQUARE.items() if b.contains(c))].extend((p, h, k) for p in flat(q.simplify(.15)))
        elif h > (6 if d < 400 else 11 if d < 1200 else 17 if d < 2400 else 34): many[k, round(h / 5) if h < 40 else -round(h)].append((q, h))
    for p, g in dc('buildings', lambda p: p['DESCRIPTION'] in ('Building', 'Parking Garage', 'Memorial', 'Canopy Structure')):
        for q in flat(shapely.make_valid(g)):
            if q.area < 12: continue
            city.append(q)
            if q.area < 25 and away(q) or q.intersection(hand).area > q.area * .3: continue
            t = tags_at(q); h = H.of(q); tall = num(t.get('height')) or num(t.get('building:levels')) * 3.9
            if h is None: h = tall or (3.6 if q.area < 150 else 5 if q.area < 700 else 15)      # blank in the survey: gatehouses, low outbuildings, or a usual height
            elif h > 45.5 and tall > h: h = tall         # the picture tops out at 47 m
            put(q, h, t)
    known = STRtree(city)
    for t, g in osmb:                                    # Virginia
        for q in flat(g):
            c = q.centroid
            if q.area < 60 or not AREA.contains(c) or c.x > 400 or c.x > -2500 and c.y < 100 or any(city[i].intersects(q) for i in known.query(q)) or not np.isnan(H.grid(np.array([c.x]), np.array([c.y]))[0]): continue
            put(q, num(t.get('height')) or num(t.get('building:levels')) * 3.7 or (7 if q.area < 400 else 14), t)
    blocks = []
    for (k, _), L in sorted(many.items()):
        spots = STRtree([q.representative_point() for q, _ in L])
        for u in flat(unary_union([q.buffer(1.5, join_style='mitre') for q, _ in L]).buffer(-1.5, join_style='mitre')):
            hs = [(L[n][1], L[n][0].area) for n in spots.query(u, 'intersects')]; d = away(u); u = Polygon(u.exterior, [r for r in u.interiors if Polygon(r).area > (200 if d < 500 else 900)]).simplify(1 if d < 400 else 3.5)
            if hs and u.area > (60 if d < 400 else 250) and u.geom_type == 'Polygon': blocks.append((u, sum(h * a for h, a in hs) / sum(a for _, a in hs), k))
    blocks.sort(key=lambda r: (int(r[0].centroid.y // 250), r[0].centroid.x)); say('buildings', {k: len(v) for k, v in single.items()}, 'blocks', len(blocks))

    # ---- trees
    def within(g, x, z): shapely.prepare(g); return shapely.contains_xy(g, x, z)
    asphalt = unary_union([p for r in ground.values() for p in r[3]] + land[2]); basinside, point = basin.boundary.buffer(34), named('East Potomac Park').boundary.buffer(42)
    EVER = {'Ilex', 'Pinus', 'Juniperus', 'Picea', 'Cedrus', 'Tsuga', 'Thuja', 'Taxus', 'Cryptomeria', 'Chamaecyparis'}
    T = load('trees'); X = (np.array([g['coordinates'][0] for _, g in T]) - LON0) * KX; Z = -(np.array([g['coordinates'][1] for _, g in T]) - LAT0) * KZ
    ok = within(AREA, X, Z) & ~within(water, X, Z) & ~within(asphalt.buffer(-.8), X, Z) & ~within(deck.buffer(2), X, Z); by = within(basinside, X, Z) | within(point, X, Z)
    trees_, scatter = {k: [] for k in SITES}, []; tall_wood = [0, 0]
    def plant(x, z, h, k):
        c = Point(x, z); d = away(c)
        if d == 0: trees_[next(n for n, b in SQUARE.items() if b.contains(c))].append((x, z, h, k)); return
        if h < 5 and k != 1 or rnd.random() > (.75 if d < 250 else .4 if d < 700 else .16 if d < 1700 else .05) * (1.4 if k == 1 else 1): return
        scatter.append((x, z, h, k))
    for n in np.flatnonzero(ok):
        p = T[n][0]; h = min(38, max(1.5, (p['HEIGHT'] or 25) * .3048)); name = (p['COMMON_NAME'] or '').lower(); flower = 'flowering' in name and 'cherry' in name; gen = p['GENUS_NAME']
        k = 1 if flower and h < 13 or h < 11.5 and by[n] else 2 if gen in EVER else 4 if gen == 'Magnolia' else 3 if gen in ('Ulmus', 'Zelkova') else 0
        if k == 1: tall_wood[flower] += 1
        plant(X[n], Z[n], h, k)
    say('cherries: by name', tall_wood[1], 'by place', tall_wood[0]); R = np.random.default_rng(1600)
    have = STRtree([Point(x, z) for L in trees_.values() for x, z, *_ in L])
    def kind(t):
        w = ' '.join(str(t.get(q, '')) for q in ('name', 'genus', 'species', 'taxon')).lower()
        return 4 if 'southern magnolia' in w or 'grandiflora' in w else 3 if 'elm' in w or 'ulmus' in w else 2 if t.get('leaf_type') == 'needleleaved' or any(q in w for q in ('cedar', 'holly', 'pine', 'ilex')) else 1 if 'cherry' in w or 'prunus' in w else 0
    for e in {e['id']: e for e in near + load('osm_trees')['elements'] if tag(e, 'natural') == 'tree'}.values():      # what the city's list leaves out
        x, z = xz(e['lon'], e['lat']); t = e['tags']
        if len(have.query(Point(x, z), 'dwithin', 4)) or not AREA.contains(Point(x, z)): continue
        plant(x, z, num(t.get('height')) or (R.uniform(4, 7) if 'dogwood' in str(t).lower() or 'threadleaf' in str(t).lower() else R.uniform(9, 19)), kind(t))
    dead = unary_union(pick(lambda t: t.get('landuse') == 'cemetery')).intersection(box(-9999, -200, -1900, 9999)); wet = unary_union([water, asphalt]); wood = unary_union(SHARED['wood'])
    for g, per in ((wood, 170), (dead, 420), (bankside.difference(wood).buffer(-4), 650)):          # Virginia has no list: planted at random, seeded
        x0, z0, x1, z1 = g.bounds; n = int((x1 - x0) * (z1 - z0) / per); x, z = R.uniform(x0, x1, n), R.uniform(z0, z1, n)
        m = within(g, x, z); x, z = x[m], z[m]; m = np.isnan(H.grid(x, z)) & ~within(wet, x, z)
        for a, b in zip(x[m], z[m]): plant(a, b, R.uniform(11, 22), 0)
    say('trees', {k: len(v) for k, v in trees_.items()}, 'scatter', len(scatter))

    # ---- what stands on the ground
    props = {k: dict(lamp=[], bench=[], pole=[], shrub=[], hedge=[], fence=[], wall=[]) for k in SITES}
    for e in near:
        t = e.get('tags', {}); g = [xz(e['lon'], e['lat'])] if 'lat' in e else line(e)
        if not g: continue
        what = 'lamp' if t.get('highway') == 'street_lamp' else 'bench' if t.get('amenity') == 'bench' else 'pole' if t.get('man_made') == 'flagpole' else 'shrub' if t.get('natural') == 'shrub' else t.get('barrier', '').replace('retaining_', '')
        for k, b in SQUARE.items():
            if what in props[k] and (len(g) == 1) == (what in ('lamp', 'bench', 'pole', 'shrub')) and b.contains(Point(g[0])):
                if len(g) > 1: props[k][what] += [list(l.coords) for l in ([LineString(g).simplify(.1).intersection(b)] if LineString(g).within(b) else [])]
                else: props[k][what].append(g[0])
    say('props', {k: {a: len(b) for a, b in v.items()} for k, v in props.items()})

    # ================ write
    w = Wr(); w.b += b'DC3\n'; size = {}
    def done(n): size[n] = len(w.b) - sum(size.values())
    def heights(G, k):
        w.s(round(G.x0 * 10)); w.s(round(G.z0 * 10)); w.u(G.step); w.u(G.nx); w.u(G.nz)
        for r in np.round(G.v * k).astype(int):
            last = 0
            for q in r: w.s(q - last); last = q
    def many_(L, k):
        w.u(len(L))
        for p in L: w.poly(p, k)
    def points(L, k):
        w.u(len(L))
        for p in L: w.pt(round(p[0] * k), round(p[1] * k)); yield p
    order = lambda p: (int(p.centroid.y // 400), p.centroid.x)
    heights(G, 10); w.c = [0, 0]
    for L in land: many_(sorted((q for p in L for q in flat(p)), key=order), 2)
    done('land'); w.c = [0, 0]; many_([p for p in flat(river.simplify(6)) if p.area > 5000], 1); w.c = [0, 0]
    still = [p for p in still if away(p) < 1500]; w.u(len(still))
    for p in still:
        a = away(p); L = next((close(k) for k, b in SQUARE.items() if b.intersects(p)), G); edge = [L.at(*p.exterior.interpolate(d).coords[0]) for d in np.linspace(0, p.length, 24)]
        w.s(round((np.percentile(edge, 25) - .3) * 20)); w.poly(p.simplify(.15 if a == 0 else 1.5), 10)
    done('water'); w.c = [0, 0]; w.u(len(blocks))
    for p, h, k in blocks: w.u(round(h * 5)); w.u(k); w.poly(shapely.geometry.polygon.orient(p), 2)
    done('blocks'); scatter.sort(key=lambda t: (int(t[1] // 60), t[0])); w.c = [0, 0]
    for x, z, h, k in points(scatter, 1): w.u(round(h) * 5 + k)
    done('scatter'); w.c = [0, 0]; w.u(len(B))
    for name, lanes_, L in B:
        w.u(len(name)); w.b += name.encode(); w.u(lanes_); w.u(len(L.coords))
        for x, z in L.coords: w.pt(round(x * 10), round(z * 10))
    done('bridges')
    for k, (x, z, r) in SITES.items():
        w.u(len(k)); w.b += k.encode(); w.s(x); w.s(z); w.u(r); heights(close(k), 50); w.c = [x * 20, z * 20]
        for L in ground[k]: many_(L, 20)
        shore = shapely.line_merge(shapely.intersection(river.simplify(.15).boundary, SQUARE[k].buffer(-.02))); shore = [g for g in getattr(shore, 'geoms', [shore]) if g.length > 1]
        w.u(len(shore))
        for g in shore:
            w.u(len(g.coords))
            for a, b in g.coords: w.pt(round(a * 20), round(b * 20))
        w.u(len(single[k]))
        for p, h, c in single[k]: w.u(round(h * 10)); w.u(c); w.poly(shapely.geometry.polygon.orient(p), 20)
        for a, b, h, c in points(sorted(trees_[k], key=lambda t: (int(t[1] // 20), t[0])), 20): w.u(round(h * 2) * 5 + c)
        for q in ('lamp', 'bench', 'pole', 'shrub'):
            for _ in points(props[k][q], 20): pass
        for q in ('hedge', 'fence', 'wall'):
            w.u(len(props[k][q]))
            for l in props[k][q]:
                w.u(len(l))
                for a, b in l: w.pt(round(a * 20), round(b * 20))
        done(k)
    OUT.write_bytes(gzip.compress(bytes(w.b), 9, mtime=0)); print(size, 'written', OUT.stat().st_size)
    if '--plot' in sys.argv: plot(sys.argv[sys.argv.index('--plot') + 1], ground, land, single, blocks, trees_, scatter, water, props)


def plot(path, ground, land, single, blocks, trees_, scatter, water, props):
    """The four squares side by side, and the backdrop."""
    from PIL import ImageDraw
    col = ['#b9b2a6', '#8fae6b', '#55793f', '#5a5c60', '#dcd6c8', '#b99a68', '#c06a7a']
    def draw(b, n, classes, blds, pts, extra=()):
        im = Image.new('RGB', (n, n), '#4a7fa5'); k = n / (b[2] - b[0]); f = lambda r: [((x - b[0]) * k, (z - b[1]) * k) for x, z in r]; d = ImageDraw.Draw(im); T = box(*b)
        for c, q in classes:
            for p in q:
                if not p.intersects(T): continue
                m = Image.new('1', im.size); e = ImageDraw.Draw(m); e.polygon(f(p.exterior.coords), fill=1)
                for r in p.interiors: e.polygon(f(r.coords), fill=0)
                im.paste(col[c], (0, 0), m)
        for p in blds: d.polygon(f(p.exterior.coords), fill='#c0503a')
        for x, z, h, c in pts:
            (u, v), r = f([(x, z)])[0], h * .22 * k; d.ellipse([u - r, v - r, u + r, v + r], outline=['#1f4d1f', '#ff5fa0', '#003020', '#2060c0', '#703090'][c])
        for l, c in extra: d.line(f(l), fill=c, width=2) if len(l) > 1 else d.rectangle([f(l)[0][0] - 2, f(l)[0][1] - 2, f(l)[0][0] + 2, f(l)[0][1] + 2], fill=c)
        return im
    out = Image.new('RGB', (2400, 2400))
    for i, (k, q) in enumerate(SQUARE.items()):
        e = [([p], '#ffff00') for p in props[k]['lamp']] + [([p], '#ff0000') for p in props[k]['bench'] + props[k]['pole']] + [(l, '#00ffff') for n in ('hedge', 'fence', 'wall') for l in props[k][n]]
        out.paste(draw(q.bounds, 1200, enumerate(ground[k]), [p for p, *_ in single[k]], trees_[k], e), (1200 * (i % 2), 1200 * (i // 2)))
    out.save(path); draw((-3700, -2700, 2800, 3800), 1800, zip((0, 1, 3), land), [p for p, *_ in blocks], scatter).save(path.replace('.png', '-far.png'))


if __name__ == '__main__': main()
