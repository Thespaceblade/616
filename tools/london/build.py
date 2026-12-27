#!/usr/bin/env python3
""".cache/london (fetch.py) -> data/london/<site>.json and data/london/far.json

  python3 tools/london/build.py [site ... | far]

Every coordinate is whole decimetres, x east and z south: a site's own from its origin (`o` places that origin in the
London frame, sites.py), the light layer's from the London frame's. Heights are decimetres above the site's datum.

site   o [x, z] m        win [x0, z0, x1, z1] m of the detailed area      water: the Thames' height, m
  g    { x0, z0, cell, nx, nz, h }   terrain, base64 Int16 heights, rows west to east from the north
  b    buildings  [base, eaves, ridge, kind, levels, year built (0 unknown), [ring], [hole] ...]
  mark { name: index into b }        the buildings districts/london.js replaces with its own models
  road carriageways [class, width, layer, line]         path [kind, width, layer, line]      rail [layer, line]
       (a layer above 0 is a bridge: its heights follow the line)
  wing parts of landmarks [name, roof, storeys, ground, surface heights at 15, 50, 90 and 99.5 %, ring]
  pave squares and paved areas [surface, ring]          lawn, wood, sand rings
  wet  water [level, tidal, ring, holes ...]            wall lines: [kind, height, line]
  tree [x, z, height, crown width] flat                 lamp, bench, bollard: flat x, z     pier rings      lock gate lines
far    b   [x, z, length, width, turn (hundredths of a degree), base, height, year, kind]
  thames rings, docks rings, mark { name: [x, z, height, year] }

Geometry and heights only: no names of businesses are kept.
"""
import base64, json, math, os, re, sys
os.environ['PROJ_NETWORK'] = 'ON'
import numpy as np, pyproj, shapely, tifffile
from scipy import ndimage
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import polygonize, split, unary_union
from shapely.prepared import prep
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sites import FAR, KX, KZ, ORIGIN, SITES, WATER, latlon, xz

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CACHE, OUT = os.path.join(ROOT, '.cache', 'london'), os.path.join(ROOT, 'data', 'london')
dm = lambda v: int(round(v * 10))
flat = lambda pts: [dm(v) for p in pts for v in p[:2]]
load = lambda n: json.load(open(os.path.join(CACHE, n)))['elements']


def num(v, d=0.0):
    m = re.match(r'\s*(-?[\d.]+)', str(v or ''))
    try: return float(m.group(1)) if m else d
    except ValueError: return d


def year(t):
    m = re.search(r'(1[0-9]{3}|20[0-3][0-9])', t.get('start_date', '') or t.get('building:start_date', ''))
    if m: return int(m.group(1))
    m = re.search(r'C(1[0-9]|2[01])', t.get('start_date', ''))
    return (int(m.group(1)) - 1) * 100 + 50 if m else 0


def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]


def rings(p): return [flat(p.exterior.coords[:-1])] + [flat(h.coords[:-1]) for h in p.interiors]


class Osm:
    """Overpass elements as shapes, in metres from (ox, oz) of the London frame."""
    def __init__(self, els, ox=0, oz=0, win=None):
        self.o = (ox, oz); self.ways, self.areas = [], []
        for e in els:
            t = e.get('tags', {})
            if e['type'] == 'way' and e.get('geometry'):
                g = [self.p(q) for q in e['geometry'] if q]
                if len(g) < 2: continue
                if win is not None and None in e['geometry'] and (t.get('leisure') == 'park' or t.get('landuse') or t.get('natural') == 'wood'):
                    f = polys(win.difference(LineString(g).buffer(.05)))             # an area cut by the edge of the download: closed along the window
                    if len(f) > 1: self.areas.append((t, min(f, key=lambda p: p.area), e['id'])); continue
                self.ways.append((t, g, e['id']))
                if len(g) > 3 and g[0] == g[-1] and len(set(g)) > 2: self.areas.append((t, self.fix(Polygon(g)), e['id']))
            elif e['type'] == 'relation' and t.get('type') == 'multipolygon':
                part = lambda role: [LineString([self.p(q) for q in m['geometry'] if q]) for m in e.get('members', [])
                                     if m['type'] == 'way' and m.get('role') == role and len([q for q in m.get('geometry') or [] if q]) > 1]
                out, inn = list(polygonize(unary_union(part('outer')))) if part('outer') else [], list(polygonize(unary_union(part('inner')))) if part('inner') else []
                if out: self.areas.append((t, self.fix(unary_union(out).difference(unary_union(inn))), -e['id']))

    def p(self, q): x, z = xz(q['lat'], q['lon']); return (round(x - self.o[0], 2), round(z - self.o[1], 2))
    @staticmethod
    def fix(g): return g if g.is_valid else g.buffer(0)


def thames(els, ox, oz, win):
    """The river inside win. Its outline comes as open lines cut at the bbox: close them with the window's edge and keep
    the faces the river's own centre line runs through."""
    osm = Osm([], ox, oz); lines, mid = [], []
    for e in els:
        t = e.get('tags', {})
        if e['type'] == 'way' and t.get('waterway') == 'river': mid.append(LineString([osm.p(q) for q in e['geometry'] if q])); continue
        big = t.get('water') in ('river', 'tidal') or t.get('waterway') == 'riverbank' or 'Thames' in t.get('name', '')
        if not big: continue
        for g in ([e['geometry']] if e['type'] == 'way' else [m.get('geometry') or [] for m in e['members'] if m['type'] == 'way']):
            run = []
            for q in g + [None]:
                if q: run.append(osm.p(q))
                else:
                    if len(run) > 1: lines.append(LineString(run))
                    run = []
    cut = [l.intersection(win) for l in lines] + [win.exterior]
    faces = list(polygonize(unary_union([c for c in cut if not c.is_empty])))
    line = unary_union(mid).intersection(win)
    return unary_union([f for f in faces if f.intersection(line).length > .3 * math.sqrt(f.area) * .2 and f.intersection(line).length > 60])


class Lidar:
    """1 m rasters of a site read at points of the local frame."""
    def __init__(self, site, ox, oz):
        self.o = (ox, oz); self.r = {}
        for kind in ('dtm', 'dsm', 'top'):
            tiles = []
            for f in os.listdir(CACHE):
                m = re.match(rf'{site}-{kind}-(\d+)-(\d+)\.tif$', f)
                if m: a = tifffile.imread(os.path.join(CACHE, f)).astype('f4'); tiles.append((int(m[1]), int(m[2]), a))
            e0, n0 = min(t[0] for t in tiles), min(t[1] for t in tiles)
            e1, n1 = max(t[0] + t[2].shape[1] for t in tiles), max(t[1] + t[2].shape[0] for t in tiles)
            a = np.full((n1 - n0, e1 - e0), np.nan, 'f4')
            for e, n, t in tiles:
                r0 = n1 - (n + t.shape[0]); a[r0:r0 + t.shape[0], e - e0:e - e0 + t.shape[1]] = t
            a[(a < -100) | (a > 1000)] = np.nan
            self.r[kind] = (e0, n1, a)
        self.tr = pyproj.Transformer.from_crs(4326, 27700, always_xy=True)
        # OSTN15 varies by centimetres across a site: an affine fit is enough, and fast
        c = [(x, z) for x in (-900, 0, 900) for z in (-900, 0, 900)]
        en = [self.tr.transform(*latlon(x + ox, z + oz)[::-1]) for x, z in c]
        A = np.array([[x, z, 1] for x, z in c]); self.E, self.N = np.linalg.lstsq(A, np.array(en), rcond=None)[0].T

    def at(self, kind, x, z):
        x, z = np.asarray(x, 'f8'), np.asarray(z, 'f8'); e0, n1, a = self.r[kind]
        c = np.floor(self.E[0] * x + self.E[1] * z + self.E[2] - e0).astype(int); r = np.floor(n1 - (self.N[0] * x + self.N[1] * z + self.N[2])).astype(int)
        ok = (r >= 0) & (r < a.shape[0]) & (c >= 0) & (c < a.shape[1]); v = np.full(x.shape, np.nan, 'f4'); v[ok] = a[r[ok], c[ok]]; return v

    def inside(self, kind, poly, step=1.0):
        if poly.is_empty: return np.zeros(0)
        x0, z0, x1, z1 = poly.bounds; n = max(1, (x1 - x0) * (z1 - z0) / 6000); s = step * math.sqrt(n)
        X, Z = np.meshgrid(np.arange(x0 + s / 2, x1, s), np.arange(z0 + s / 2, z1, s)); X, Z = X.ravel(), Z.ravel()
        k = shapely.contains_xy(poly, X, Z); v = self.at(kind, X[k], Z[k]); return v[np.isfinite(v)]


class Tiles:
    """The same ground from the 3 m tiles (fetch.py tiles()), for a site without the 1 m survey: no surfaces, so no roofs or
    trees measured from above. 'dsm' and 'top' answer with nothing and build() falls back on what the map says."""
    def __init__(self, ox, oz):
        from PIL import Image
        t = {}
        for f in os.listdir(CACHE):
            m = re.match(r'terrain-(\d+)-(\d+)\.png$', f)
            if m: a = np.asarray(Image.open(os.path.join(CACHE, f)).convert('RGB')).astype('f8'); t[int(m[1]), int(m[2])] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        lat, lon = latlon(ox, oz); X, Y = self.px(lat, lon); near = {k: v for k, v in t.items() if abs(k[0] * 256 - X) < 1500 and abs(k[1] * 256 - Y) < 1500}
        self.x0, self.y0 = min(k[0] for k in near), min(k[1] for k in near); w, h = max(k[0] for k in near) - self.x0 + 1, max(k[1] for k in near) - self.y0 + 1
        self.a = np.full((h * 256, w * 256), np.nan); self.o = (ox, oz); self.r = {}
        for (x, y), v in near.items(): self.a[(y - self.y0) * 256:(y - self.y0 + 1) * 256, (x - self.x0) * 256:(x - self.x0 + 1) * 256] = v
    @staticmethod
    def px(lat, lon): k = 2 ** 15 * 256; return (lon + 180) / 360 * k, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * k
    def at(self, kind, x, z):
        x, z = np.asarray(x, 'f8'), np.asarray(z, 'f8')
        if kind != 'dtm': return np.full(x.shape, np.nan)
        X, Y = self.px(*latlon(x + self.o[0], z + self.o[1])); c = [Y - self.y0 * 256 - .5, X - self.x0 * 256 - .5]
        return ndimage.map_coordinates(self.a, [np.ravel(v) for v in c], order=1, cval=np.nan).reshape(x.shape)
    def inside(self, kind, poly): return Lidar.inside(self, kind, poly, 2.0) if kind == 'dtm' else np.zeros(0)


KIND = [('church', lambda t: t.get('building') in ('church', 'cathedral', 'chapel') or t.get('amenity') == 'place_of_worship'),
        ('roof', lambda t: t.get('building') in ('roof', 'canopy', 'carport')),
        ('homes', lambda t: t.get('building') in ('apartments', 'residential', 'house', 'terrace', 'semidetached_house', 'detached', 'dormitory')),
        ('office', lambda t: t.get('building') in ('office', 'commercial') or 'office' in t),
        ('store', lambda t: t.get('building') in ('warehouse', 'industrial', 'garage', 'garages', 'shed', 'hangar')),
        ('shop', lambda t: t.get('building') == 'retail' or 'shop' in t or t.get('amenity') in ('restaurant', 'cafe', 'pub', 'bar', 'fast_food')),
        ('station', lambda t: t.get('building') in ('train_station', 'transportation')),
        ('civic', lambda t: t.get('building') in ('school', 'university', 'college', 'museum', 'hospital', 'public', 'civic', 'government', 'castle') or t.get('tourism') == 'museum')]
kind_of = lambda t: next((k for k, f in KIND if f(t)), 'b')
WIDTH = {'motorway': 14, 'trunk': 13, 'primary': 12, 'secondary': 10, 'tertiary': 9, 'unclassified': 7.5, 'residential': 7.5, 'living_street': 6, 'service': 4.5, 'busway': 7, 'pedestrian': 7}
# Real landmarks with models of their own in districts/london.js: found by name.
MARKS = {
    'greenwich': {'kingcharles': 'King Charles Court|King Charles Building', 'queenanne': 'Queen Anne Court|Queen Anne Building', 'kingwilliam': 'King William Court|King William Building|Painted Hall',
                  'queenmary': 'Queen Mary Court|Queen Mary Building|Chapel of St Peter', 'queenshouse': "Queen's House|The Queen's House", 'flamsteed': 'Flamsteed House', 'cuttysark': 'Cutty Sark', 'foottunnel': 'Greenwich Foot Tunnel'},
    'bridge': {'towerbridge': 'Tower Bridge', 'whitetower': 'White Tower|The White Tower', 'cityhall': 'City Hall', 'belfast': 'HMS Belfast', 'shard': 'The Shard', 'fenchurch20': '20 Fenchurch Street', 'gherkin': '30 St Mary Axe'},
    'camden': {},
}
TOWERS = {'shard': 'The Shard|Shard London Bridge', 'gherkin': '30 St Mary Axe|The Gherkin', 'fenchurch20': '20 Fenchurch Street|Sky Garden', 'leadenhall': 'The Leadenhall Building', 'tower42': 'Tower 42',
          'bishopsgate110': '110 Bishopsgate|Heron Tower|Salesforce Tower', 'bishopsgate22': '22 Bishopsgate( Tower)?|TwentyTwo', 'scalpel': 'The Scalpel|52 Lime Street', 'canada1': 'One Canada Square|1 Canada Square',
          'canada8': '8 Canada Square|HSBC Tower|HSBC UK', 'canada25': '25 Canada Square|Citigroup Centre|Citigroup Tower|Citi', 'guys': "Guy's Tower|Guy's Hospital Tower|Tower Wing", 'stpauls': "St Paul's Cathedral"}
# Finished in the year given: tall buildings the map has no date for, so that a year shows only what stood then.
YEARS = {5986754: 1991, 498820075: 2018, 717332347: 2020, 952004363: 1974, 1136851840: 2023, 665615923: 2019, 536917658: 2021, 362219033: 2020, 365809822: 2020, 365809829: 2017, 366741338: 2017, 373827544: 2018, 381545886: 2020,
         272698776: 2017, 489800170: 2018, 489800175: 2018, 489800176: 2018, 499615258: 2020, 499615259: 2020, 532616070: 2020, 534219762: 2020, 534219763: 2021, 535308531: 2018, 389881291: 2018, 791658610: 2023, 792032033: 2023,
         791658595: 2023, 140129371: 2003, 140144145: 2003, 1485983092: 2020, 511760789: 2017, 527051892: 2020, 531655892: 2016, 964724670: 2022, 1330247335: 2022}
HEIGHTS = {952004363: 148}
named = lambda t, pat: any(re.fullmatch(pat, t.get(k, ''), re.I) for k in ('name', 'alt_name', 'old_name', 'addr:housename'))


def build(site):
    cfg = SITES[site]; ox, oz = xz(*cfg['at']); s, w, n, e = cfg['bbox']; datum = cfg['datum']
    (x0, z1), (x1, z0) = [(p[0] - ox, p[1] - oz) for p in (xz(s, w), xz(n, e))]
    win = box(x0, z0, x1, z1); osm = Osm(load(site + '-ways.json'), ox, oz, win); survey = any(f.startswith(site + '-top-') for f in os.listdir(CACHE)); L = Lidar(site, ox, oz) if survey else Tiles(ox, oz)
    river = thames(load('far-water.json'), ox, oz, win.buffer(60, join_style=2)).intersection(win) if site != 'camden' else Polygon()
    out = dict(o=[round(ox, 2), round(oz, 2)], win=[round(v, 1) for v in (x0, z0, x1, z1)], datum=datum, water=round(WATER - datum, 2))

    # ---- buildings
    bs = [(t, p, i) for t, p, i in osm.areas if (t.get('building') not in (None, 'no', 'demolished', 'construction') or t.get('name') == 'City Hall') and p.area > 9 and p.intersects(win) and num(t.get('layer')) >= 0 and t.get('location') != 'underground']
    parts = [(t, p, i) for t, p, i in osm.areas if t.get('building:part') not in (None, 'no') and p.area > 6 and p.intersects(win) and num(t.get('height'))]
    marks = {}; rows = []
    covered = unary_union([p for t, p, i in parts]) if parts else Polygon()
    def mark(t):
        for k, pat in MARKS[site].items():
            if named(t, pat): return k
    whole = [(t, p, i, mark(t)) for t, p, i in bs]
    # an outline whose parts are mapped with heights of their own gives way to them
    use = [(t, p, i, m, False) for t, p, i, m in whole if m or p.intersection(covered).area < .6 * p.area] + [(t, p, i, None, True) for t, p, i in parts if not any(m and p.intersection(q).area > .5 * p.area for _, q, _, m in whole)]
    for t, geom, i, m, part in use:
        for p in polys(geom):
            p = p.simplify(.12); 
            if p.area < 9 or p.is_empty: continue
            base = L.inside('dtm', p.buffer(2.5)); base = float(np.percentile(base, 12)) if len(base) else datum
            tag = num(t.get('height')) or num(t.get('building:height')); lev = int(num(t.get('building:levels')))
            low = num(t.get('min_height')) if part else 0
            core = p.buffer(-1.0); core = core if not core.is_empty else p
            top = L.inside('dsm', core); eave = ridge = 0
            if len(top) > 3:
                rim = core.difference(p.buffer(-2.6)); edge = L.inside('dsm', rim) if not rim.is_empty else top
                ridge = float(np.percentile(top, 94)) - base; eave = float(np.percentile(edge if len(edge) > 3 else top, 45)) - base
            if part: ridge = eave = tag
            elif tag and (ridge < 2.2 or tag > 40 and abs(tag - ridge) > .15 * tag): ridge = eave = tag      # not built when surveyed, or a glass top the laser went through
            elif ridge < 2.2: ridge = eave = lev * 3.2 + 1 if lev else 0
            if ridge < 2.2 and not survey:           # nobody has mapped its height: what its kind and size usually are
                k = kind_of(t); r = (i * 2654435761 % 1000) / 1000; A = p.area
                ridge = eave = 4.8 if k == 'roof' else 2.6 if A < 22 else 3.2 if t.get('building') in ('garage', 'garages', 'shed', 'service') else {'church': 13, 'store': 8, 'station': 7, 'civic': 11, 'office': 15}.get(k, 9.6 if A < 160 else 11.5 if A < 700 else 14) * (.85 + .35 * r)
            if not survey and ridge < 11.5 and p.area < 260 and kind_of(t) in ('homes', 'b') and not tag: ridge = eave + 2.3
            if ridge < 2.2: continue
            if ridge - eave < 1.1 or p.area > 900 or ridge > 28: eave = ridge = (eave + ridge) / 2 if ridge - eave < 3 else float(np.percentile(top, 60)) - base if len(top) > 3 and not part else ridge
            eave = max(2.0, min(eave, ridge))
            if m: marks.setdefault(m, []).append(len(rows))
            rows.append([dm(base - datum + low), dm(eave - low), dm(ridge - low), kind_of(t), lev, year(t)] + rings(p))
    out['b'] = rows; out['mark'] = marks
    # the parts of a landmark whose heights are not mapped, as the laser saw them
    out['wing'] = []
    for t, p, i in osm.areas:
        if t.get('building:part') in (None, 'no') or num(t.get('height')) or t.get('roof:shape') == 'dome': continue
        k = next((m for _, q, _, m in whole if m and p.intersection(q).area > .6 * p.area), None)
        if not k: continue
        v = L.inside('dsm', p.buffer(-1)); d = L.inside('dtm', p.buffer(3)); lo = float(np.percentile(d, 15)) if len(d) else datum
        out['wing'].append([k, t.get('roof:shape') or 'flat', int(num(t.get('building:levels'))), dm(lo - datum)] + [dm(float(np.percentile(v, q)) - datum) if len(v) else 0 for q in (15, 50, 90, 99.5)] + [rings(p)[0]])

    # ---- water, with the level the laser saw for what is not the tide
    wet = []
    for p in polys(river.simplify(.2)): wet.append([dm(WATER - datum), 1] + rings(p))
    still = [p for t, g, i in osm.areas if (t.get('natural') == 'water' or t.get('waterway') in ('dock', 'riverbank')) and num(t.get('layer')) >= 0 for p in polys(g.intersection(win).difference(river)) if p.area > 25]
    # a canal is mapped in one piece through its locks: part it at the gates, so that each pound has its own level
    gates = []
    for t, g, i in osm.ways:
        if t.get('waterway') == 'lock_gate':
            (a, b), (c, d) = g[0], g[-1]; l = math.hypot(c - a, d - b) or 1; u, v = (c - a) / l * 26, (d - b) / l * 26; gates.append(LineString([(a - u, b - v), *g, (c + u, d + v)]))
    for l in gates: still = [q for p in still for q in (polys(split(p, l)) if p.intersects(l) else [p]) if q.area > 6]
    for p in still:
        v = L.inside('dtm', p.buffer(-1.2) if p.area > 200 else p); lvl = float(np.percentile(v, 30)) if len(v) else WATER
        wet.append([dm(lvl - datum), 0] + rings(p.simplify(.15)))
    out['wet'] = wet; water = unary_union([river] + still); pw = prep(water)

    # ---- terrain: the bare ground, carried across the water and smoothed a little
    c = cfg['cell']; nx, nz = int(math.ceil((x1 - x0) / c)) + 1, int(math.ceil((z1 - z0) / c)) + 1
    X, Z = np.meshgrid(x0 + np.arange(nx) * c, z0 + np.arange(nz) * c); acc = np.zeros(X.shape); cnt = np.zeros(X.shape)
    for dx in np.linspace(-.4, .4, 5) * c:
        for dz in np.linspace(-.4, .4, 5) * c:
            v = L.at('dtm', X + dx, Z + dz); dry = np.isfinite(v) & ~shapely.contains_xy(water.buffer(1.5), X + dx, Z + dz); acc[dry] += v[dry]; cnt[dry] += 1
    H = np.where(cnt > 0, acc / np.maximum(cnt, 1), np.nan); idx = ndimage.distance_transform_edt(np.isnan(H), return_distances=False, return_indices=True); H = H[tuple(idx)]
    H = ndimage.gaussian_filter(H, .6) - datum
    out['g'] = dict(x0=round(x0, 2), z0=round(z0, 2), cell=c, nx=nx, nz=nz, h=base64.b64encode(np.round(H * 10).astype('<i2').tobytes()).decode())

    # ---- ways
    keep = lambda g: LineString(g).intersects(win)
    def cut(g):
        q = LineString(g).intersection(win.buffer(20)).simplify(.1); return [list(l.coords) for l in ([q] if q.geom_type == 'LineString' else getattr(q, 'geoms', [])) if l.geom_type == 'LineString' and l.length > 1]
    def deck(q, lay, kind):
        """Heights (dm above the datum) along a way that is carried over something: the surface the laser saw there."""
        if lay <= 0: return []
        v = []
        for x, z in q:
            a = L.at('dsm', [x + i for i in (-1.5, 0, 1.5) for _ in range(3)], [z + j for _ in range(3) for j in (-1.5, 0, 1.5)]); a = a[np.isfinite(a)]
            v.append(float(np.median(a)) - datum if len(a) else 0)
        if not survey:                               # streets run level from bank to bank, railways on their arches, footbridges humped
            e = [float(np.nanmean(L.at('dtm', [p[0]], [p[1]]))) - datum for p in (q[0], q[-1])]; d = [0]
            for a, b in zip(q, q[1:]): d.append(d[-1] + math.dist(a, b))
            f = [u / (d[-1] or 1) for u in d]; g = L.at('dtm', [p[0] for p in q], [p[1] for p in q]) - datum
            v = [float(h) + 6.2 for h in g] if kind == 'rail' else [e[0] + (e[1] - e[0]) * u + (2.4 * math.sin(math.pi * u) if kind == 'path' and d[-1] < 70 else 0) for u in f]
        return [[dm(h) for h in v]]
    out['road'], out['path'], out['rail'], out['wall'], out['lock'] = [], [], [], [], []
    for t, g, i in osm.ways:
        if not keep(g): continue
        h = t.get('highway'); lay = int(num(t.get('layer')))
        if h and (t.get('tunnel') in ('yes', 'building_passage') and lay < 0 or t.get('indoor') == 'yes'): continue
        if h in WIDTH and t.get('area') != 'yes' and not (h == 'pedestrian' and g[0] == g[-1]):
            lanes = num(t.get('lanes')); wid = num(t.get('width')) or (max(WIDTH[h] if not t.get('oneway') == 'yes' else 5.5, lanes * 3.2) if h != 'service' else 4.5)
            for q in cut(g): out['road'].append([h, dm(min(wid, 22)), lay, flat(q)] + deck(q, lay, 'road'))
        elif h in ('footway', 'path', 'steps', 'cycleway', 'bridleway') and t.get('area') != 'yes' and t.get('footway') not in ('sidewalk', 'crossing'):
            for q in cut(g): out['path'].append(['tow' if 'towpath' in t.get('name', '').lower() or t.get('towpath') == 'yes' else h, dm(num(t.get('width')) or (4 if h == 'steps' else 3)), lay, flat(q)] + deck(q, lay, 'path'))
        elif t.get('railway') in ('rail', 'light_rail', 'subway') and t.get('tunnel') != 'yes' and lay >= 0:
            for q in cut(g): out['rail'].append([lay, flat(q)] + deck(q, lay, 'rail'))
        elif t.get('barrier') in ('wall', 'city_wall', 'retaining_wall', 'fence', 'railing') or t.get('historic') == 'citywalls':
            k = t.get('barrier') or 'city_wall'
            for q in cut(g): out['wall'].append([k, dm(num(t.get('height')) or {'city_wall': 8, 'wall': 2.2, 'retaining_wall': 2, }.get(k, 1.3)), flat(q)])
        elif t.get('waterway') in ('lock_gate',):
            out['lock'].append(flat(g))
    area = lambda test, lim=20: [flat(p.exterior.coords[:-1]) for t, g, i in osm.areas if test(t) and num(t.get('layer')) >= 0 for p in polys(g.intersection(win).simplify(.25)) if p.area > lim]
    out['pave'] = [[t.get('surface', ''), flat(p.exterior.coords[:-1])] for t, g, i in osm.areas if (t.get('highway') in ('pedestrian', 'footway') or t.get('place') == 'square') and num(t.get('layer')) >= 0 for p in polys(g.intersection(win).simplify(.2)) if p.area > 20]
    out['lawn'] = area(lambda t: t.get('landuse') in ('grass', 'flowerbed', 'village_green', 'recreation_ground', 'cemetery') or t.get('leisure') in ('garden', 'park', 'pitch') or t.get('natural') in ('grassland', 'scrub'))
    out['lawn'].sort(key=lambda r: -Polygon(list(zip(r[::2], r[1::2]))).area)       # the largest first: the park under its own flower beds
    out['wood'] = area(lambda t: t.get('natural') == 'wood' or t.get('landuse') == 'forest')
    out['sand'] = area(lambda t: t.get('natural') in ('beach', 'sand', 'shingle', 'mud'))
    out['pier'] = area(lambda t: t.get('man_made') == 'pier', 4)
    out['pierline'] = [[dm(num(t.get('width')) or 4), flat(q)] for t, g, i in osm.ways if t.get('man_made') == 'pier' and g[0] != g[-1] and keep(g) for q in cut(g)]

    # ---- trees: the tops of the canopy (first return over bare ground, clear of buildings, bridges and water)
    solid = unary_union([p.buffer(1.8) for _, p, _ in bs] + [p.buffer(1.5) for _, p, _ in parts] + [LineString([(a / 10, b / 10) for a, b in zip(r[3][::2], r[3][1::2])]).buffer(9) for r in out['road'] if r[2] > 0]
                        + [LineString([(a / 10, b / 10) for a, b in zip(r[1][::2], r[1][1::2])]).buffer(7) for r in out['rail']] + [LineString([(a / 10, b / 10) for a, b in zip(r[3][::2], r[3][1::2])]).buffer(3) for r in out['path'] if r[2] > 0] + [water.buffer(-1.5)])
    found = []
    if survey:
        e0, n1, top = L.r['top']; d = L.r['dtm'][2]; k = min(top.shape[0], d.shape[0]), min(top.shape[1], d.shape[1])
        C = np.nan_to_num(top[:k[0], :k[1]] - d[:k[0], :k[1]]); C = ndimage.gaussian_filter(np.where(C < 3, 0, np.minimum(C, 34)), 1.3)
        M = np.linalg.inv(np.array([[L.E[0], L.E[1]], [L.N[0], L.N[1]]]))
        for size, lo, hi in ((5, 4, 8), (8, 8, 14), (11, 14, 40)):
            r, c_ = np.nonzero((C == ndimage.maximum_filter(C, size)) & (C >= lo) & (C < hi))
            E_, N_ = c_ + .5 + e0 - L.E[2], n1 - r - .5 - L.N[2]; px, pz = M[0, 0] * E_ + M[0, 1] * N_, M[1, 0] * E_ + M[1, 1] * N_
            ok = shapely.contains_xy(win, px, pz) & ~shapely.contains_xy(solid, px, pz)
            for x, z, h, rr, cc in zip(px[ok], pz[ok], C[r, c_][ok], r[ok], c_[ok]):
                wd = np.mean(C[max(0, rr - 7):rr + 8, max(0, cc - 7):cc + 8] > .5 * h); found.append([x, z, h, min(max(4, 15 * math.sqrt(wd)), .95 * h + 1)])
    else:                                            # the mapped trees, rows and woods, at the size such trees grow to
        R = np.random.default_rng(616); spots = [osm.p(q) for q in load(site + '-nodes.json') if q.get('tags', {}).get('natural') == 'tree']
        for t, g, i in osm.ways:
            if t.get('natural') == 'tree_row': l = LineString(g); spots += [l.interpolate(u).coords[0] for u in np.arange(3, l.length, 9)]
        for t, g, i in osm.areas:
            if t.get('natural') == 'wood' or t.get('landuse') == 'forest':
                x0_, z0_, x1_, z1_ = g.bounds; spots += [(x, z) for x, z in R.uniform((x0_, z0_), (x1_, z1_), (int((x1_ - x0_) * (z1_ - z0_) / 55), 2)) if g.contains(Point(x, z))]
        for x, z in spots:
            if win.contains(Point(x, z)) and not shapely.contains_xy(solid, x, z): h = float(np.clip(R.normal(14, 3.2), 6, 23)); found.append([x, z, h, h * R.uniform(.55, .8)])
    out['tree'] = [dm(v) for t in found for v in t]
    nodes = load(site + '-nodes.json'); pts = lambda f: [dm(v) for q in nodes if f(q.get('tags', {})) for v in osm.p(q)]
    out['lamp'] = pts(lambda t: t.get('highway') == 'street_lamp'); out['bench'] = pts(lambda t: t.get('amenity') == 'bench'); out['bollard'] = pts(lambda t: t.get('barrier') == 'bollard')
    write(site, out)
    print({k: len(v) for k, v in out.items() if hasattr(v, '__len__')}, 'marks', {k: v for k, v in marks.items()})


def far():
    s, w, n, e = FAR; a, b = xz(s, w), xz(n, e); win = box(a[0], b[1], b[0], a[1]); els = load('far-water.json')
    river = thames(els, 0, 0, win); osm = Osm([q for q in els if q.get('tags', {}).get('waterway') != 'river'])
    docks = [p for t, g, i in osm.areas if 'Thames' not in t.get('name', '') for p in polys(g.intersection(win).difference(river.buffer(1)).simplify(1)) if p.area > 2500]
    out = dict(thames=[rings(p) for p in polys(river.simplify(.8))], docks=[rings(p) for p in docks], b=[], mark={})
    seen = set(); near = [xz(*SITES[k]['at']) for k in ('bridge', 'greenwich')]; bld = Osm(load('far-tall.json') + load('far-big.json'))
    for t, g, i in bld.areas:
        if i in seen or not t.get('building') and not num(t.get('height')): continue
        seen.add(i); yr = year(t) or YEARS.get(i, 0); h = HEIGHTS.get(i) or num(t.get('height')) or num(t.get('building:levels')) * 3.4 or 0; A = g.area; c = g.centroid
        for k, pat in TOWERS.items():
            if named(t, pat) and (k not in out['mark'] or out['mark'][k][2] < dm(h)): out['mark'][k] = [dm(c.x), dm(c.y), dm(h), yr, i]
        if t.get('building') == 'demolition': continue
        dist = min(math.hypot(c.x - q[0], c.y - q[1]) for q in near)
        if h < 45 and (A < (300 if dist < 1300 else 700 if dist < 2300 else 1500)): continue
        if not h: h = 13 if A > 1500 else 11
        r = g.minimum_rotated_rectangle
        if r.geom_type != 'Polygon': continue
        q = list(r.exterior.coords); l, wd = math.dist(q[0], q[1]), math.dist(q[1], q[2]); fill = math.sqrt(min(1, A / max(1, r.area)))
        ang = math.degrees(math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]))
        if num(t.get('min_height')) > 3 and h < 60: continue
        out['b'].append([dm(c.x), dm(c.y), dm(l * fill), dm(wd * fill), int(round(ang * 100)), dm(num(t.get('min_height'))), dm(h), yr, 1 if kind_of(t) in ('office', 'b') else 0])
    write('far', out); print({k: len(v) for k, v in out.items()}, out['mark'])


def write(name, out):
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, name + '.json')
    with open(p, 'w') as f: json.dump(out, f, separators=(',', ':'))
    print(name, round(os.path.getsize(p) / 1024), 'KB')


for a in sys.argv[1:] or list(SITES) + ['far']: far() if a == 'far' else build(a)
