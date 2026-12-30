#!/usr/bin/env python3
""".cache/culver (fetch.py) -> data/culver/campus.json

  py tools/culver/build.py

The University of Toronto round King's College Circle, which The Incredible Hulk (2008) filmed as Culver University. Every coordinate is
whole decimetres from the origin on the Front Campus lawn (place.py), x east and z south. Heights are decimetres above the ground there.

  win    [x0, z0, x1, z1] m of the detailed area
  lie    [a, b, c, d, e, f]    the ground: y = a + bX + cZ + dXX + eXZ + fZZ in metres, X = x/100, Z = z/100. The campus is close to a plane
  part   the five landmarks, part by part [mark, bottom, top, roof shape, roof height, the way the roof falls (compass degrees), ring]
  marks  the names behind `mark`
  b      the other buildings [height, name or 0, ring, [hole] ...]
  B      the city behind, plain [height, ground, ring]
  road   carriageways [class, width, line]        path  footways [width, surface, line]        step  the same, for steps
  park   the Front Campus lawn, one ring          grass [[ring], [hole] ...]                   lot   parking rings
  hedge  lines and rings                          wall  [kind, height, line]
  tree   [x, z, height, crown width, 1 if a conifer] flat        lamp, bench   [x, z] and [x, z, bearing] flat

2014 is the oldest map with enough on it, and the one used for the lawn, the ring road and the trees on them, because the Front Campus was
dug up and laid out afresh from 2019. The parts of the landmarks come from today's map: those buildings have not changed.
"""
import json, math, os, re, struct, sys, zipfile
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize, unary_union
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from place import NEAR, WIDE, xz

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CACHE, OUT = os.path.join(ROOT, '.cache', 'culver'), os.path.join(ROOT, 'data', 'culver')
dm = lambda v: int(round(v * 10))
flat = lambda pts: [dm(v) for p in pts for v in p[:2]]
load = lambda n: json.load(open(os.path.join(CACHE, n), encoding='utf8'))['elements']
rings = lambda p: [flat(p.exterior.coords[:-1])] + [flat(h.coords[:-1]) for h in p.interiors]
P = lambda q: tuple(round(v, 2) for v in xz(q['lat'], q['lon']))
fix = lambda g: g if g.is_valid else g.buffer(0)
MARKS = ['University College', 'Knox College', 'Convocation Hall', "Soldiers' Tower", 'Gerstein Science Information Centre', 'Simcoe Hall']


def num(v, d=0.0):
    m = re.match(r'\s*(-?[\d.]+)', str(v or ''))
    return float(m.group(1)) if m else d


def polys(g):
    if g.is_empty: return []
    return [g] if g.geom_type == 'Polygon' else [p for q in getattr(g, 'geoms', []) for p in polys(q)]


def lines(g):
    if g.is_empty: return []
    return [g] if g.geom_type == 'LineString' else [p for q in getattr(g, 'geoms', []) for p in lines(q)]


def shapes(els):
    """Overpass elements as (tags, line) and (tags, area), in metres."""
    ways, areas = [], []
    for e in els:
        t = e.get('tags', {})
        if e['type'] == 'way' and e.get('geometry'):
            g = [P(q) for q in e['geometry'] if q]
            if len(g) < 2: continue
            ways.append((t, g))
            if len(g) > 3 and g[0] == g[-1] and len(set(g)) > 2: areas.append((t, fix(Polygon(g))))
        elif e['type'] == 'relation':
            part = lambda role: [LineString([P(q) for q in m['geometry'] if q]) for m in e.get('members', []) if m['type'] == 'way' and m.get('role') == role and len([q for q in m.get('geometry') or [] if q]) > 1]
            o, i = part('outer'), part('inner'); o = list(polygonize(unary_union(o))) if o else []; i = list(polygonize(unary_union(i))) if i else []
            if o: areas.append((t, fix(unary_union(o).difference(unary_union(i)))))
    return ways, areas


def window(b): (x0, z1), (x1, z0) = xz(b[0], b[1]), xz(b[2], b[3]); return box(x0, z0, x1, z1)


def massing():
    """The City of Toronto's 3D Massing of 2016 inside WIDE: (height, ground above sea level, area). Read by hand: a shapefile is a list
    of records, and the first three columns of its table are top above sea level, ground above sea level and height."""
    z = zipfile.ZipFile(os.path.join(CACHE, 'massing.zip')); shp, dbf = z.read('3DMassing_2016_WGS84.shp'), z.read('3DMassing_2016_WGS84.dbf')
    hl, rl = struct.unpack('<HH', dbf[8:12]); o, i, out = 100, 0, []; s, w, n, e = WIDE
    while o < len(shp):
        ln = struct.unpack('>II', shp[o:o + 8])[1]; c = o + 8
        if struct.unpack('<I', shp[c:c + 4])[0] in (5, 15, 25):
            x0, y0, x1, y1 = struct.unpack('<4d', shp[c + 4:c + 36])
            if x1 > w and x0 < e and y1 > s and y0 < n:
                k, nt = struct.unpack('<II', shp[c + 36:c + 44]); at = list(struct.unpack(f'<{k}I', shp[c + 44:c + 44 + 4 * k])) + [nt]; q = c + 44 + 4 * k; pt = struct.unpack(f'<{2 * nt}d', shp[q:q + 16 * nt])
                g = [Polygon([xz(pt[2 * j + 1], pt[2 * j]) for j in range(at[r], at[r + 1])]) for r in range(k) if at[r + 1] - at[r] > 3]; a = fix(g[0])
                for h in g[1:]: a = a.symmetric_difference(fix(h))
                d = dbf[hl + rl * i:hl + rl * (i + 1)]; v = [float(d[1 + 19 * j:20 + 19 * j] or 0) for j in range(3)]; out.append((v[2], v[1], a))
        o += 8 + 2 * ln; i += 1
    return out


WIDTH = {'secondary': 13, 'tertiary': 11, 'residential': 7.5, 'unclassified': 7.2, 'service': 4.6, 'pedestrian': 5}


def main():
    near = window(NEAR); W, A = shapes(load('near-then.json')); w, a = shapes(load('near-now.json')); mass = massing(); out = dict(win=[round(v, 1) for v in near.bounds])
    park = max((g for t, g in A if t.get('name') == 'Front Campus'), key=lambda g: g.area); ring = unary_union([LineString(g) for t, g in W if t.get('name') == "King's College Circle"]).buffer(9); old = unary_union([park.buffer(6), ring]).buffer(.1)

    # ---- the ground: the city's level under each building near the lawn, as one smooth sheet
    G = np.array([(p.centroid.x / 100, p.centroid.y / 100, base) for h, base, p in mass if p.area > 5 and math.hypot(p.centroid.x, p.centroid.y) < 300])
    f = lambda X, Z: np.c_[np.ones_like(X), X, Z, X * X, X * Z, Z * Z]; c = np.linalg.lstsq(f(G[:, 0], G[:, 1]), G[:, 2], rcond=None)[0]; r = G[:, 2] - f(G[:, 0], G[:, 1]) @ c
    sea = c[0]; c[0] = 0; out['lie'] = [round(float(v), 4) for v in c]; print('ground', len(G), 'levels, off by', round(float(r.std()), 2), 'm rms, at most', round(float(abs(r).max()), 2), '; lawn', round(float(sea), 1), 'm above the sea')

    # ---- the landmarks, part by part
    marks = [(n, unary_union([g for t, g in a if t.get('name') == n and 'building' in t])) for n in MARKS]; out['marks'] = MARKS; out['part'] = part = []; conv = marks[2][1].union(marks[5][1])
    for t, g in a:
        if 'building:part' not in t or not (num(t.get('height')) or num(t.get('building:levels'))): continue
        m = next((i for i, (n, s) in enumerate(marks) if not s.is_empty and s.buffer(1.5).contains(g.centroid)), None)
        if m is None: continue
        for p in polys(g):
            if p.area < .15: continue
            part.append([m, dm(num(t.get('min_height'))), dm(num(t.get('height')) or num(t['building:levels']) * 4.2), t.get('roof:shape', 'flat') if t.get('building:part') != 'steps' else 'steps', dm(num(t.get('roof:height'), 0)), int(num(t.get('roof:direction'), -1)), flat(p.simplify(.05).exterior.coords[:-1])])
    done = unary_union([s for n, s in marks]).buffer(.5); print('parts', {n: sum(p[0] == i for p in part) for i, n in enumerate(MARKS)})

    # ---- every other building: the 2014 footprint, at the height the city measured over it
    isb = lambda t: t.get('building') not in (None, 'no', 'construction') and num(t.get('layer')) >= 0; tree = shapely.STRtree([m[2] for m in mass]); says = dict(measured=0, storeys=0, guess=0)
    def tall(t, p):
        hit = [(mass[i][2].intersection(p).area, mass[i][0]) for i in tree.query(p) if mass[i][2].intersects(p)]; s = sum(q[0] for q in hit)
        if s > p.area * .3: says['measured'] += 1; return sum(q[0] * q[1] for q in hit) / s
        if num(t.get('building:levels')): says['storeys'] += 1; return num(t['building:levels']) * 3.6
        says['guess'] += 1; return 7 if p.area > 60 else 3.2
    out['b'] = b = []; kept = []
    for t, g in A:
        if not isb(t) or not g.intersects(near) or done.intersection(g).area > g.area * .4: continue
        for p in polys(g.difference(done)):
            p = p.simplify(.15)
            if p.area < 14: continue
            b.append([dm(tall(t, p)), t.get('name', 0)] + rings(p)); kept.append(p)
    kept = unary_union(kept + [done])
    for h, base, p in mass:                                  # what the city measured and the map of 2014 had not drawn yet
        if p.intersects(near) and p.area > 40 and p.intersection(kept).area < p.area * .2: b += [[dm(h), 0] + rings(q.simplify(.4)) for q in polys(p) if q.area > 40]; says['measured'] += 1
    solid = unary_union([kept]); out['B'] = B = []
    for h, base, p in mass:
        d = math.hypot(p.centroid.x, p.centroid.y)
        if p.intersects(near) or h < (13 if d < 750 else 30 if d < 1300 else 62): continue
        B += [[dm(h), dm(base - sea), flat(q.simplify(1.5).exterior.coords[:-1])] for q in polys(p) if q.area > 150]

    # ---- streets, paths, lawns: inside the ring road as in 2014, elsewhere from the map with more on it
    out['road'], out['path'], out['step'] = [], [], []
    for t, g in W:
        h = t.get('highway'); l0 = LineString(g).intersection(near)
        if h in WIDTH and t.get('area') != 'yes' and num(t.get('layer')) >= 0:
            wide = 5.6 if t.get('service') == 'parking_aisle' else WIDTH[h]
            for l in lines(l0):
                if l.length > 2: out['road'].append([t.get('name') or t.get('service') or h, dm(wide), flat(l.simplify(.1).coords)])
    streets = unary_union([LineString(np.reshape(r[2], (-1, 2)) / 10).buffer(r[1] / 20) for r in out['road']])
    WAY = ('footway', 'path', 'steps', 'pedestrian')
    for src, keep in ((W, lambda l: l.intersection(old)), (w, lambda l: l.difference(old))):
        for t, g in src:
            if t.get('highway') not in WAY or t.get('indoor') == 'yes' or t.get('tunnel') or num(t.get('layer')) < 0 or t.get('area') == 'yes' or t.get('footway') == 'crossing': continue
            for l in lines(keep(LineString(g).intersection(near)).difference(solid.buffer(-.4))):
                if l.length < 1.5: continue
                s = t.get('surface', ''); row = [dm(num(t.get('width')) or (2.4 if t['highway'] == 'footway' else 2)), 'stone' if 'paving' in s or 'sett' in s or 'stone' in s else 'earth' if s in ('dirt', 'ground', 'gravel', 'grass') else 'paved', flat(l.simplify(.1).coords)]
                out['step' if t['highway'] == 'steps' else 'path'].append(row)
    walks = unary_union([LineString(np.reshape(r[2], (-1, 2)) / 10).buffer(r[0] / 20) for r in out['path'] + out['step']]); out['park'] = flat(park.simplify(.08).exterior.coords[:-1])
    green = lambda t: t.get('landuse') in ('grass', 'recreation_ground') or t.get('leisure') in ('park', 'garden', 'pitch') or t.get('natural') in ('grassland', 'scrub', 'wood')
    turf = unary_union([g for t, g in a if green(t) and g.area < 60000] + [g for t, g in A if green(t) and g.area < 60000]).intersection(near).difference(old).difference(solid.buffer(.4)).difference(streets.buffer(.3)).difference(walks)
    out['grass'] = [rings(p) for p in polys(turf.simplify(.12)) if p.area > 6]
    out['lot'] = [flat(p.exterior.coords[:-1]) for t, g in A if t.get('amenity') == 'parking' and t.get('parking') != 'underground' for p in polys(g.intersection(near).difference(solid)) if p.area > 60]

    # ---- hedges, walls, trees, lamps, benches
    line = lambda src, test: [flat(l.simplify(.1).coords) for t, g in src if test(t) for l in lines(LineString(g).intersection(near).difference(old)) if l.length > 1]
    out['hedge'] = line(w, lambda t: t.get('barrier') == 'hedge'); out['wall'] = [[t['barrier'], dm(num(t.get('height')) or {'retaining_wall': .6}.get(t['barrier'], 1)), flat(l.coords)] for t, g in w if t.get('barrier') in ('wall', 'retaining_wall') for l in lines(LineString(g).intersection(near).difference(old)) if l.length > 1]
    nt, nn = load('nodes-then.json'), load('nodes-now.json'); R = np.random.default_rng(2008); stop = unary_union([solid.buffer(1.2), streets.buffer(.2)])
    spot = lambda src, test: [(P(q), q['tags']) for q in src if test(q.get('tags', {}))]; T = lambda t: t.get('natural') == 'tree'
    trees = [q for q in spot(nt, T) if old.covers(Point(q[0]))] + [q for q in spot(nn, T) if not old.covers(Point(q[0]))]; far = [q for q in spot(nt, T) if not old.covers(Point(q[0]))]
    trees += [q for q in far if min((math.dist(q[0], o[0]) for o in trees), default=99) > 4]; out['tree'] = []; seen = []
    for (x, z), t in trees:
        if not near.covers(Point(x, z)) or stop.covers(Point(x, z)) or any(math.dist((x, z), s) < 1.5 for s in seen): continue
        seen.append((x, z)); small = 'Cerasus' in str(t) or 'Prunus' in str(t) or 'ginnala' in str(t); con = t.get('leaf_type') == 'needleleaved'; h = num(t.get('height')) or float(np.clip(R.normal(5 if small else 13, 1 if small else 3), 4, 19)); out['tree'] += [dm(x), dm(z), dm(h), dm(h * (.42 if con else R.uniform(.62, .85))), int(con)]
    pair = lambda k, v: [q for q in spot(nt, lambda t: t.get(k) == v) if old.covers(Point(q[0]))] + [q for q in spot(nn, lambda t: t.get(k) == v) if not old.covers(Point(q[0]))]
    out['lamp'] = flat([q[0] for q in pair('highway', 'street_lamp') if near.covers(Point(q[0]))]); out['bench'] = [v for q, t in pair('amenity', 'bench') if near.covers(Point(q)) for v in (dm(q[0]), dm(q[1]), int(num(t.get('direction'), -1)))]

    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, 'campus.json')
    with open(p, 'w', encoding='utf8', newline='\n') as f: json.dump(out, f, separators=(',', ':'), ensure_ascii=False)
    print({k: len(v) for k, v in out.items()}, 'heights', says, 'trees', len(seen), 'with a mapped height', sum('height' in t for q, t in trees)); print(round(os.path.getsize(p) / 1024), 'KB')


if __name__ == '__main__': main()
