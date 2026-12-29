#!/usr/bin/env python3
""".cache/venice (fetch.py) -> data/venice/<site>.json

  py tools/venice/build.py

Coordinates are whole decimetres from the site's own origin (sites.py), x east and z south; y = 0 is the pavement.

  win    [x0, z0, x1, z1] m        water  the canal's level, m
  wet    [[ring], [hole] ...]      the canals, joined, cut at the edge of the box
  land   [[ring], [hole] ...]      the rest of the box: the paving, cut exactly along the canals
  b      [eaves dm, roof kind (0 flat, 1 pitched), use, [ring], [hole] ...]     use: h house, c church, r shelter or stall, t tower
  bridge [width dm, line]          small footbridges over the side canals (not the Rialto)
  pier   rings                     landing stages     well  x, z flat     square  rings
"""
import json, math, os, re, sys
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import polygonize, unary_union
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sites import SITES, WATER, xz

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
dm = lambda v: int(round(v * 10))
flat = lambda pts: [dm(v) for p in pts for v in p[:2]]


def polys(g): return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 1.5]
def num(s):
    m = re.match(r'\s*(\d+(?:\.\d+)?)', s or ''); return float(m.group(1)) if m else None


def shapes(e, at):
    """the polygons of a closed way or a multipolygon relation"""
    P = lambda g: [xz(at, p['lat'], p['lon']) for p in g if p]
    if e['type'] == 'way':
        r = P(e.get('geometry', [])); return polys(Polygon(r).buffer(0)) if len(r) > 3 and r[0] == r[-1] else []
    get = lambda role: unary_union(list(polygonize(unary_union([LineString(P(m['geometry'])) for m in e['members'] if m['type'] == 'way' and m.get('role') == role and len(m.get('geometry') or []) > 1]))) or [Polygon()])
    return polys(get('outer').difference(get('inner')))


def land(win, wet): return [[flat(p.exterior.coords[:-1]), *[flat(i.coords[:-1]) for i in p.interiors]] for p in polys(win.difference(wet))]


def build(site):
    at = SITES[site]['at']; s, w, n, e = SITES[site]['bbox']; (x0, z1), (x1, z0) = xz(at, s, w), xz(at, n, e)
    win = box(x0, z0, x1, z1); load = lambda k: json.load(open(os.path.join(ROOT, '.cache', 'venice', f'{site}-{k}.json'), encoding='utf-8'))['elements']
    E = load('ways'); wet, B, bridge, pier, square = [], [], [], [], []
    for q in load('water'):
        if 'amenity' not in q['tags']: wet += shapes(q, at)
    wet = unary_union([p.buffer(.05) for p in wet]).intersection(win).simplify(.15)
    for q in E:
        t = q.get('tags') or {}; kind = t.get('building')
        if kind:
            lev, h = num(t.get('building:levels')), num(t.get('height'))
            use = 'c' if kind in ('church', 'cathedral', 'chapel') else 't' if t.get('man_made') == 'tower' or kind in ('bell_tower', 'campanile') else 'r' if kind in ('roof', 'kiosk') else 'h'
            for p in shapes(q, at):
                if not win.contains(p.representative_point()): continue
                p = p.simplify(.12); eaves = h if h else lev * 3.5 + 1.2 if lev else {'c': 17, 't': 34, 'r': 3.4}.get(use, 8 if p.area < 40 else 14.5)
                if use == 'r': eaves = min(eaves, 4.2)
                B.append([dm(eaves), 0 if use == 'r' or t.get('roof:shape') == 'flat' else 1, use, flat(p.exterior.coords[:-1]), *[flat(i.coords[:-1]) for i in p.interiors if Polygon(i).area > 6]])
        elif t.get('man_made') == 'pier': pier += [flat(p.exterior.coords[:-1]) for p in shapes(q, at)]
        elif t.get('place') == 'square': square += [flat(p.simplify(.2).exterior.coords[:-1]) for p in shapes(q, at)]
        if t.get('highway') in ('footway', 'steps') and t.get('bridge') and 'Rialto' not in t.get('name', '') and q['type'] == 'way' and t.get('area') != 'yes':
            l = LineString([xz(at, p['lat'], p['lon']) for p in q['geometry'] if p]) if len(q['geometry']) > 1 else None
            if l and l.length > 2 and l.intersects(wet) and l.intersection(wet).length > 1.5: bridge.append((num(t.get('width')) or 2.6, l))
    # the pieces of one bridge (steps, deck, steps) are mapped apart: joined, and kept once
    from shapely.ops import linemerge
    joined = linemerge([l for _, l in bridge]) if bridge else MultiPolygon(); keep = []
    for l in getattr(joined, 'geoms', [joined]):
        if l.is_empty or any(l.distance(o) < 1.2 for o in keep): continue
        keep.append(l)
    well = []
    for q in load('nodes'):
        if (q.get('tags') or {}).get('man_made') == 'water_well': well += [dm(v) for v in xz(at, q['lat'], q['lon'])]
    D = dict(win=[round(v, 1) for v in (x0, z0, x1, z1)], water=WATER, wet=[[flat(p.exterior.coords[:-1]), *[flat(i.coords[:-1]) for i in p.interiors]] for p in polys(wet)],
             land=land(win, wet), b=B, bridge=[[28, flat(l.simplify(.1).coords)] for l in keep], pier=pier, well=well, square=square)
    out = os.path.join(ROOT, 'data', 'venice'); os.makedirs(out, exist_ok=True); path = os.path.join(out, site + '.json')
    open(path, 'w', newline='\n').write(json.dumps(D, separators=(',', ':')))
    print(site, os.path.getsize(path), 'bytes;', {k: len(v) for k, v in D.items() if isinstance(v, list)}, 'window', D['win'], 'water', round(wet.area), 'm2')


if __name__ == '__main__':
    for site in SITES: build(site)
