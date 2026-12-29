#!/usr/bin/env python3
""".cache/sf (fetch.py) -> data/sf/<site>.json and data/sf/city.json. The sites are built side by side, in a few seconds.

  python3 tools/sf/build.py [site ...]

Coordinates are whole decimetres from the site's own origin (sites.py), x east and z south; heights are centimetres above the
ground at that origin (datum, metres above NAVD 88).

site   win [x0, z0, x1, z1] m      datum
  g    { x0, z0, cell, nx, nz, h }   ground, rows west to east from the north: base64 signed bytes, each a step of 2 cm from the last
       point (a row starts from the start of the row above)
  b    buildings [ground, roof, peak, year built (0 unknown), storeys (0 unknown), use, [ring], [edges], [bays]]
       edges: one character per ring edge: f a street front, o open, p against a neighbour
       bays: flat, edge, from, to, depth: what the surveyed outline has standing out past a street front, along that edge
  road { concrete, asphalt, brick }, walk, yard: ground pieces, simple rings without holes     kerb lines
  rail the cable car tracks' centre lines        cross zebra crossings [half width, line]       steps [width, line]
  tree [genus, x, z, trunk inches] flat           hedge, park lines and rings
  curl (Lombard) { w, l, h, bed: { x0, z0, cell, nx, nz, h } }  the brick road's centre line with a height at each point,
       and the planted ground between its turns
city   g the hills of the north-east of the city, coarsely, in steps of half a metre above the sea
  tall [x, z, ...] outlines of its tall buildings [ground, roof, ring]        shore rings
  round { site: base64 of 8 bytes a building: x, z (Int16 dm), length, width (half metres), turn (of pi / 255), height (of 20 cm) }

Only heights, outlines, years, storeys and tree kinds are kept: no names, addresses, owners or values.
"""
import base64, json, math, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np, tifffile
from scipy import ndimage
from shapely import affinity
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box, shape
from shapely.ops import linemerge, polygonize, unary_union
from shapely.strtree import STRtree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sites import CITY, SITES, latlon, xz

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CACHE, OUT = os.path.join(ROOT, '.cache', 'sf'), os.path.join(ROOT, 'data', 'sf')
PAD = .0004
load = lambda n: json.load(open(os.path.join(CACHE, n)))
dm = lambda v: int(round(v * 10))
cm = lambda v: int(round(v * 100))
flat = lambda pts: [dm(v) for p in pts for v in p[:2]]
b64 = lambda a: base64.b64encode(a.tobytes()).decode()


def relief(a, q):
    """heights as steps of q along each row, a signed byte a step (a step too tall for one is caught up by the next)"""
    v = np.round(np.asarray(a) / q).astype(int); out = np.zeros(v.shape, 'i1'); at = 0
    for j in range(v.shape[0]):
        if j: at = int(got0)
        for i in range(v.shape[1]):
            d = max(-127, min(127, v[j, i] - at)); at += d; out[j, i] = d
            if i == 0: got0 = at
    return b64(out)


def polys(g):
    if g.is_empty: return []
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > .05]


def local(at, geom):
    s = shape(geom); f = lambda r: [xz(at, y, x) for x, y, *_ in r.coords]
    if s.geom_type in ('LineString', 'MultiLineString'): return [LineString(f(l)) for l in getattr(s, 'geoms', [s])]
    return unary_union([Polygon(f(p.exterior), [f(h) for h in p.interiors]).buffer(0) for p in getattr(s, 'geoms', [s])])


def dem(name, at, b):
    # where the picture lies comes from the file: the service answers with a taller box than it was asked for, to keep its cells square in degrees
    with tifffile.TiffFile(os.path.join(CACHE, name)) as t: a = t.asarray().astype(float); d = t.pages[0].tags; (sx, sy, _), (_, _, _, w, n, _) = d[33550].value, d[33922].value
    a[a < -50] = 0; nz, nx = a.shape; s, e = n - sy * nz, w + sx * nx; assert s <= b[0] + 1e-4 and n >= b[2] - 1e-4 and w <= b[1] + 1e-4 and e >= b[3] - 1e-4, name
    def H(x, z):
        lat, lon = latlon(at, np.asarray(x, float), np.asarray(z, float))
        o = np.shape(lat); r = ndimage.map_coordinates(a, [np.atleast_1d((n - lat) / (n - s) * nz - .5), np.atleast_1d((lon - w) / (e - w) * nx - .5)], order=1, mode='nearest'); return r if o else float(r[0])
    return H


def pieces(g, tile=26, tol=.05):
    """a surface cut into simple pieces without holes, small enough to lay over the ground quickly"""
    out = []; g = g.simplify(tol)
    if g.is_empty: return out
    x0, z0, x1, z1 = g.bounds
    def cut(p, bb):
        for q in polys(p.intersection(box(*bb))):
            if q.interiors:
                a, b, c, d = q.bounds; m = (a + c) / 2 if c - a > d - b else (b + d) / 2
                for h in ((a, b, m, d), (m, b, c, d)) if c - a > d - b else ((a, b, c, m), (a, m, c, d)): cut(q, h)
            elif q.area > .02: out.append(flat(q.exterior.coords[:-1]))
    for i in range(int((x1 - x0) // tile) + 1):
        for j in range(int((z1 - z0) // tile) + 1): cut(g, (x0 + i * tile, z0 + j * tile, x0 + (i + 1) * tile, z0 + (j + 1) * tile))
    return out


def closed(lines):
    """the kerb lines with their gaps (alley mouths, the crooked block) bridged, nearest ends first"""
    m = linemerge(unary_union(lines)); ends = [Point(c) for g in getattr(m, 'geoms', [m]) if not g.is_ring for c in (g.coords[0], g.coords[-1])]
    near = sorted((a.distance(b), i, j + i + 1) for i, a in enumerate(ends) for j, b in enumerate(ends[i + 1:])); used, out = set(), []
    for d, i, j in near:
        if d < 140 and i not in used and j not in used: used |= {i, j}; out.append(LineString([ends[i], ends[j]]))
    return lines + [l for l in out if l.length > .01]


def square(p, fronts, row):
    """a house's outline with a straight front to each street, and what stood out past it"""
    bays = []
    for (dx, dz) in fronts:                                  # outward direction to the street
        q = affinity.rotate(p, -math.degrees(math.atan2(dz, dx)), origin=(0, 0)); x0, z0, x1, z1 = q.bounds; W = z1 - z0
        if W < 3: continue
        # the plane: as far out as the house is still most of its width, looking 3.5 m deep at most
        best = x1
        for k in range(0, 36):
            x = x1 - .05 - k * .1; s = q.intersection(LineString([(x, z0 - 1), (x, z1 + 1)])).length
            if s > .62 * W: best = x; break
        else: continue
        body = q.intersection(box(x0 - 1, z0 - 1, best, z1 + 1)); deep = q.intersection(box(best - 4, z0 - 1, best - 1.2, z1 + 1))
        if not deep.is_empty: body = unary_union([body, box(best - 1.3, deep.bounds[1], best, deep.bounds[3])])
        for o in polys(q.intersection(box(best + .12, z0 - 1, x1 + 1, z1 + 1))):
            a, b, c, d = o.bounds; w = o.area / max(.1, c - best)
            if c - best > .35 and d - b > 1.2 and w > .8: bays.append(((dx, dz), b, d, min(1.4, c - best)))
        parts = polys(body.buffer(.05, join_style=2).buffer(-.05, join_style=2))
        if not parts: continue
        p = affinity.rotate(max(parts, key=lambda v: v.area), math.degrees(math.atan2(dz, dx)), origin=(0, 0))
    q = p.buffer(.35, join_style=2).buffer(-.7, join_style=2).buffer(.35, join_style=2)     # nicks and spurs
    if q.geom_type == 'Polygon' and q.area > .8 * p.area: p = q
    s = p.simplify(.28)
    return (s if s.geom_type == 'Polygon' and s.is_valid and s.area > 4 else p), bays


def site(name):
    S = SITES[name]; at, b = S['at'], S['bbox']; x0, z1 = xz(at, b[0], b[1]); x1, z0 = xz(at, b[2], b[3]); x0, z0, x1, z1 = map(round, (x0, z0, x1, z1)); win = box(x0, z0, x1, z1)
    H = dem(name + '-dem.tif', at, (b[0] - PAD, b[1] - PAD, b[2] + PAD, b[3] + PAD)); datum = round(float(H(0, 0)), 2); h = lambda x, z: H(x, z) - datum
    J = lambda n: load(f'{name}-{n}.json'); osm = J('osm')['elements']
    line = lambda e: LineString([xz(at, p['lat'], p['lon']) for p in e['geometry']]); ways = [(e.get('tags', {}), line(e)) for e in osm if e['type'] == 'way' and len(e['geometry']) > 1]
    row = unary_union([local(at, r['the_geom']) for r in J('row')]).buffer(.05).buffer(-.05)

    # ---- streets: what lies outside every kerb ring is roadway, what lies inside it and in the public way is pavement
    kerbs = [l for r in J('curbs') for l in local(at, r['the_geom'])]
    big = win.buffer(60, join_style=2); rings = polygonize(unary_union(closed(kerbs) + [big.exterior]))
    parts = [p for p in rings]; rw = [(t, l) for t, l in ways if t.get('highway') in ('tertiary', 'secondary', 'residential', 'service', 'primary') and t.get('tunnel') != 'yes' and not t.get('layer', '0').startswith('-')]
    main = [l for t, l in rw if t.get('highway') != 'service']
    road = unary_union([p for p in parts if p.intersection(win).intersection(row).area > .6 * p.intersection(win).area]).intersection(big)
    curl = None
    if name == 'lombard':
        t, l = next((t, l) for t, l in ways if t.get('width') and t.get('surface') == 'bricks'); curl = (float(t['width']), l)
    block = win.difference(road); walk = block.intersection(row); yard = block.difference(row)
    solid = unary_union([l.buffer(13, cap_style=2) for t, l in rw if t.get('surface', '').startswith('concrete')] + [l.buffer(1.9) for t, l in ways if t.get('railway') == 'tram']).buffer(.01)
    if name == 'california': solid = unary_union([solid] + [l.buffer(12) for t, l in rw if t.get('name') in ('California Street', 'Powell Street', 'Joice Street')])     # concrete in every photograph; the map says asphalt
    if name == 'buenavista': solid = unary_union([solid] + [l.buffer(6) for t, l in rw if t.get('name') == 'Java Street'])
    near = win.intersection(road)
    out = {'win': [x0, z0, x1, z1], 'datum': datum}

    # ---- houses
    lots, pts = {}, []
    for r in J('lots'):
        y, s = int(r.get('year_property_built') or 0), float(r.get('number_of_stories') or 0); y = y if 1850 < y < 2026 else 0
        k = r['parcel_number']; o = lots.get(k); lots[k] = (max(y, o[0]) if o else y, max(s, o[1]) if o else s, r.get('use_code', ''))
        if r.get('the_geom') and y: c = r['the_geom']['coordinates']; pts.append((*xz(at, c[1], c[0]), y, s, r.get('use_code', '')))
    P = np.array([(p[0], p[1]) for p in pts]); raw = []
    for r in J('buildings'):
        g = local(at, r['shape'])
        for p in polys(g):
            if p.area > 9 and win.contains(p.representative_point()): raw.append((p, r))
    tree = STRtree([p for p, _ in raw]); street = row.difference(yard.buffer(-.2)); out['b'] = []; notes = []
    for i, (p, r) in enumerate(raw):
        c = p.centroid; gnd, top = float(r['gnd_mediancm']) / 100 - datum, float(r['median_1st_m']) - datum; hi = float(r['hgt_median_m']); peak = float(r['hgt_maxcm']) / 100
        if hi < 2.2: continue
        k = r['mblr'].replace('SF', ''); y, s, use = lots.get(k, (0, 0, ''))
        if not y and len(P):
            d = np.hypot(P[:, 0] - c.x, P[:, 1] - c.y); j = int(d.argmin())
            if d[j] < 12: _, _, y, s, use = pts[j]
            near40 = [pts[q][2] for q in np.where(d < 45)[0]]; y = y or (sorted(near40)[len(near40) // 2] if near40 else 0)
        # which way the street is, from each long side of its rotated box
        mr = p.minimum_rotated_rectangle.exterior.coords[:-1]; fronts = []
        for a in range(4):
            (ax, az), (bx, bz) = mr[a], mr[(a + 1) % 4]; L = math.hypot(bx - ax, bz - az)
            if L < 3: continue
            nx, nz = (bz - az) / L, -(bx - ax) / L; mx, mz = (ax + bx) / 2, (az + bz) / 2
            if (mx - c.x) * nx + (mz - c.y) * nz < 0: nx, nz = -nx, -nz
            hits = 0
            for f in (.25, .5, .75):
                q = (ax + (bx - ax) * f, az + (bz - az) * f); ray = LineString([(q[0] - nx * 1.5, q[1] - nz * 1.5), (q[0] + nx * 14, q[1] + nz * 14)])
                s0 = ray.intersection(street); d0 = Point(ray.coords[0]).distance(s0) if not s0.is_empty else 99
                others = [ray.intersection(raw[j][0]) for j in tree.query(ray) if j != i]; d1 = min([Point(ray.coords[0]).distance(o) for o in others if not o.is_empty] + [99])
                hits += d0 < 13 and d1 > d0
            if hits >= 2: fronts.append((nx, nz))
        q, bays = square(p, fronts, row); ring = list(q.exterior.coords[:-1])
        if Polygon(ring).exterior.is_ccw is False: ring.reverse()
        # x east, z south: run so that the outside is on the right of each edge as it goes (its normal is dz, -dx)
        s2 = sum(ring[a][0] * ring[(a + 1) % len(ring)][1] - ring[(a + 1) % len(ring)][0] * ring[a][1] for a in range(len(ring)))
        if s2 < 0: ring.reverse()
        edges, bl = '', []
        for a in range(len(ring)):
            (ax, az), (bx, bz) = ring[a], ring[(a + 1) % len(ring)]; L = math.hypot(bx - ax, bz - az) or 1e-6; nx, nz = (bz - az) / L, -(bx - ax) / L; mx, mz = (ax + bx) / 2, (az + bz) / 2
            f = next((f for f in fronts if f[0] * nx + f[1] * nz > .97), None)
            if f:
                probe = LineString([(mx + nx * .3, mz + nz * .3), (mx + nx * 9, mz + nz * 9)]); inner = max((v[0] * f[0] + v[1] * f[1] for v in ring)) - (mx * f[0] + mz * f[1])
                if L < 2.2 or inner > 5 or any(raw[j][0].intersection(probe).length > .4 for j in tree.query(probe) if j != i) and not street.intersects(LineString([(mx, mz), (mx + nx * 6, mz + nz * 6)])): f = None
            if f:
                edges += 'f'
                for (d, lo, hi_, dep) in bays:
                    if d != f: continue
                    # back from the turned frame to a distance along this edge
                    A = affinity.rotate(LineString([(ax, az), (bx, bz)]), -math.degrees(math.atan2(d[1], d[0])), origin=(0, 0)).coords; za, zb = A[0][1], A[1][1]
                    u0, u1 = sorted(((lo - za) / (zb - za) * L, (hi_ - za) / (zb - za) * L)); u0, u1 = max(u0, 0), min(u1, L)
                    if u1 - u0 > 1.3: bl += [a, dm(u0), dm(u1), dm(dep)]
            else:
                strip = LineString([(ax + (bx - ax) * .15, az + (bz - az) * .15), (bx - (bx - ax) * .15, bz - (bz - az) * .15)]); strip = affinity.translate(strip, nx * .6, nz * .6)
                cover = sum(raw[j][0].intersection(strip).length for j in tree.query(strip) if j != i) / max(.1, strip.length); edges += 'p' if cover > .5 else 'o'
        out['b'].append([cm(gnd), cm(top), cm(float(r['gnd_mediancm']) / 100 - datum + peak), y, int(round(s)) if s < 60 else 0, use, flat(ring), edges, bl])

    # ---- the crooked block: its brick road, and the ground between the turns
    fine = None
    if curl:
        quad = Polygon([(-85.5, 0), (46, -21), (49.6, 1), (-80, 22)]).intersection(row).difference(row.buffer(0).difference(road).buffer(.01).difference(road)); w, l = curl; n = int(l.length / 1.2) + 1; C = [l.interpolate(k / n, normalized=True) for k in range(n + 1)]
        hh = np.array([float(h(c.x, c.y)) for c in C]); hh = np.minimum.accumulate(ndimage.gaussian_filter1d(hh, 3, mode='nearest')); strip = l.buffer(w / 2, cap_style=2)
        bx0, bz0, bx1, bz1 = [round(v) for v in l.buffer(14).bounds]; cell = 1
        X, Z = np.meshgrid(np.arange(bx0, bx1 + 1, cell), np.arange(bz0, bz1 + 1, cell)); G = h(X, Z)
        D = np.stack([np.hypot(X - c.x, Z - c.y) for c in C]); d = D.min(0); idx = D.argmin(0)
        # bed: the survey's own ground, taken from outside the road and its walls
        far = d > w / 2 + .9; Q = np.where(far, G, 0); W = far.astype(float); g1 = ndimage.gaussian_filter(Q, 1.1); w1 = ndimage.gaussian_filter(W, 1.1); g2 = np.where(w1 > .02, g1 / np.maximum(w1, 1e-6), hh[idx])
        curl = dict(w=dm(w), l=flat([(c.x, c.y) for c in C]), h=[cm(v) for v in hh], bed=dict(x0=bx0, z0=bz0, cell=cell, nx=X.shape[1], nz=X.shape[0], h=relief(g2, .02)))
        out['curl'] = curl; road = road.difference(quad).difference(strip.buffer(.02)); near = road.intersection(win)
        lane = unary_union([ll.buffer(1.3) for t, ll in ways if t.get('highway') in ('steps', 'footway') and ll.distance(l) < 12 and t.get('footway') != 'crossing'])
        beds = quad.difference(strip.buffer(.3)).difference(lane).difference(unary_union([ll.buffer(3) for t, ll in rw if t.get('name') == 'Montclair Terrace']))
        out['bed'] = pieces(beds, 14); walk = unary_union([walk, quad.difference(strip.buffer(.3))]).difference(beds)

    # ---- ground
    c = S['cell']; nx, nz = int((x1 - x0) / c) + 1, int((z1 - z0) / c) + 1; X, Z = np.meshgrid(x0 + np.arange(nx) * c, z0 + np.arange(nz) * c)
    G = h(X, Z)
    # roads are smooth across the kerb: a light blur where the street is, the survey as it stands elsewhere
    soft = ndimage.gaussian_filter(G, .8)
    out['g'] = dict(x0=x0, z0=z0, cell=c, nx=nx, nz=nz, h=relief(soft, .02))
    conc = near.intersection(solid); asph = near.difference(solid)
    out['road'] = dict(concrete=pieces(conc), asphalt=pieces(asph)); out['walk'] = pieces(walk); out['yard'] = pieces(yard)
    ks = [k.intersection(win) for k in kerbs]; out['kerb'] = [flat(g.simplify(.02).coords) for k in ks for g in getattr(k, 'geoms', [k]) if g.geom_type == 'LineString' and g.length > .5]
    clipped = lambda l: [g for g in getattr(l.intersection(win), 'geoms', [l.intersection(win)]) if g.geom_type == 'LineString' and g.length > .4]
    out['rail'] = [flat(g.simplify(.02).coords) for t, l in ways if t.get('railway') == 'tram' for g in clipped(l)]
    out['cross'] = [flat(g.coords) for t, l in ways if t.get('footway') == 'crossing' for g in clipped(l) if t.get('crossing:markings') != 'no' and t.get('crossing') != 'unmarked']
    out['steps'] = [[dm(float(t.get('width', '1.8').split()[0])) if t.get('width', '1.8')[0].isdigit() else 18, flat(g.coords)] for t, l in ways if t.get('highway') == 'steps' for g in clipped(l)]
    out['path'] = [[t.get('surface', ''), flat(g.coords)] for t, l in ways if t.get('highway') in ('footway', 'path') and t.get('footway') not in ('crossing', 'sidewalk') for g in clipped(l) if g.length > 3]
    out['hedge'] = [flat(g.coords) for t, l in ways if t.get('barrier') == 'hedge' for g in clipped(l)]
    seen, T = [], []
    for t in J('trees'):
        x, z = xz(at, float(t['latitude']), float(t['longitude'])); gen = t.get('species', '').split(' ')[0].strip(':').lower() or 'tree'
        if not win.contains(Point(x, z)) or any(math.hypot(x - a, z - d) < 1.6 for a, d in seen) or 'stump' in t.get('siteinfo', '').lower(): continue
        q = t.get('mapdbh') or t.get('dbhrange') or 4
        try: q = min(40, max(2, int(float(q))))
        except ValueError: q = 4
        seen.append((x, z)); T += [gen, dm(x), dm(z), q]
    for e in osm:
        if e['type'] == 'node' and e.get('tags', {}).get('natural') == 'tree':
            x, z = xz(at, e['lat'], e['lon'])
            if win.contains(Point(x, z)) and not any(math.hypot(x - a, z - d) < 2.2 for a, d in seen): seen.append((x, z)); T += [e['tags'].get('genus', e['tags'].get('species', 'tree')).split(' ')[0].lower(), dm(x), dm(z), 8]
    out['tree'] = T
    save(name, out); return f"{name}: datum {datum}, {len(out['b'])} houses, {sum('f' in v[7] for v in out['b'])} with a street front, {sum(len(v[8]) // 4 for v in out['b'])} bays, {len(T) // 4} trees"


def city():
    b, c = CITY['bbox'], CITY['cell']; at = SITES['california']['at']; H = dem('city-dem.tif', at, b); x0, z1 = xz(at, b[0], b[1]); x1, z0 = xz(at, b[2], b[3]); nx, nz = int((x1 - x0) / c) + 1, int((z1 - z0) / c) + 1
    X, Z = np.meshgrid(x0 + np.arange(nx) * c, z0 + np.arange(nz) * c); out = {'at': at, 'g': dict(x0=round(x0, 1), z0=round(z0, 1), cell=c, nx=nx, nz=nz, h=relief(H(X, Z), .5))}
    sh = load('city-shore.json')['elements']; line = lambda e: LineString([xz(at, p['lat'], p['lon']) for p in e['geometry']])
    out['tall'] = []
    for r in load('city-tall.json'):
        for p in polys(local(at, r['shape'])):
            if p.area < 60: continue
            p = p.simplify(1.5); g = float(r['gnd_min_m']); out['tall'].append([round(g), round(float(r['hgt_median_m'])), [round(v) for q in p.exterior.coords[:-1] for v in q]])
    parks = [Polygon(line(e).coords).simplify(12) for e in sh if e.get('tags', {}).get('leisure') == 'park' and len(e['geometry']) > 3]; out['park'] = [[round(v) for q in p.exterior.coords[:-1] for v in q] for p in parks if p.area > 6000 and p.geom_type == 'Polygon']
    out['round'] = {}
    for name, S in SITES.items():
        o = S['at']; bb = S['bbox']; wx0, wz1 = xz(o, bb[0], bb[1]); wx1, wz0 = xz(o, bb[2], bb[3]); win = box(wx0, wz0, wx1, wz1); rec = []
        for r in load(name + '-round.json'):
            hh = float(r['hgt_median_m'] or 0)
            if hh < 3 or hh > 38: continue
            for p in polys(local(o, r['shape'])):
                q = p.representative_point()
                if p.area < (55 if math.hypot(*q.coords[0]) < 420 else 125) or win.contains(q): continue
                m = p.minimum_rotated_rectangle.exterior.coords; (a, b_), (c_, d) = m[0], m[1]; e, f = m[2]; L, W = math.hypot(c_ - a, d - b_), math.hypot(e - c_, f - d); t = math.atan2(d - b_, c_ - a)
                k = math.sqrt(min(1, p.area / max(1, L * W))); cx, cz = p.minimum_rotated_rectangle.centroid.coords[0]
                rec.append((dm(cx), dm(cz), min(255, round(L * k * 2)), min(255, round(W * k * 2)), round((t % math.pi) / math.pi * 255), min(255, round(hh * 5))))
        a = np.array([r for r in rec if abs(r[0]) < 32000 and abs(r[1]) < 32000], dtype=[('x', '<i2'), ('z', '<i2'), ('l', 'u1'), ('w', 'u1'), ('t', 'u1'), ('h', 'u1')]) if rec else None
        out['round'][name] = b64(a)
    sup = [e for e in load('bridge.json')['elements'] if e.get('tags', {}).get('bridge:support') == 'pylon']; out['pylon'] = sorted([[round(v) for v in xz(at, e['center']['lat'], e['center']['lon'])] for e in sup])
    save('city', out); return f"city: {len(out['tall'])} tall, " + ', '.join(f"{k} {len(v) * 3 // 4 // 8}" for k, v in out['round'].items())


def save(n, o):
    os.makedirs(OUT, exist_ok=True); s = json.dumps(o, separators=(',', ':')); open(os.path.join(OUT, n + '.json'), 'w').write(s)


if __name__ == '__main__':
    want = sys.argv[1:] or [*SITES, 'city']
    with ProcessPoolExecutor(4) as ex:
        for f in [ex.submit(city) if n == 'city' else ex.submit(site, n) for n in want]: print(f.result(), flush=True)
    print({f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in sorted(os.listdir(OUT))}, 'KB')
