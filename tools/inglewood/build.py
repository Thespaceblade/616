#!/usr/bin/env python3
""".cache/inglewood (fetch.py, survey.py) -> data/inglewood/site.json, in a few seconds.

  python3 tools/inglewood/build.py

Whole decimetres from the origin in sites.py, x east and z south; heights are over the parking lot there.

  near mid far { x0, z0, cell, nx, nz, q, h }   ground, coarser outwards: rows west to east from the north, base64 signed bytes, each a step
               of q metres from the last point (a row starts from the start of the row above)
  b      buildings within 460 m [ground, height, [ring]]
  round  the plain ones past that, base64 of 8 bytes each: x, z (Int16 dm), length, width (half metres), turn (of pi / 255), height (of 20 cm)
  road   [kind, width, bridge, [line]]   kind: 0 freeway, 1 its ramps, 2 boulevard, 3 street, 4 lane or alley
  rail   lines
  tree   [x, z, height, crown radius] flat, from the laser survey
"""
import base64, json, math, os, sys
import numpy as np
from PIL import Image
from shapely import transform
from shapely.geometry import LineString, Point, box, shape
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sites import DATUM, FAR, KX, KZ, MID, NEAR, xz
from fetch import CACHE, WIDE

OUT = os.path.join(CACHE, '..', '..', 'data', 'inglewood', 'site.json')
CLOSE = 460
Image.MAX_IMAGE_PIXELS = None
load = lambda n: json.load(open(os.path.join(CACHE, n), encoding='utf8'))
dm = lambda v: int(round(v * 10))
flat = lambda pts: [dm(v) for p in pts for v in p[:2]]


def ground(name, half, cell, q):
    im = Image.open(os.path.join(CACHE, name)); a = np.asarray(im, float); sx, sy = im.tag_v2[33550][:2]; lon, lat = im.tag_v2[33922][3:5]      # where the picture says it lies
    n = round(2 * half / cell) + 1; at = np.arange(n) * cell - half; x0, z0 = xz(lat, lon); u, v = (at - x0) / (sx * KX) - .5, (at - z0) / (sy * KZ) - .5
    u, v = u.clip(0, a.shape[1] - 1.001), v.clip(0, a.shape[0] - 1.001); i, j = u.astype(int), v.astype(int); f, g = u - i, (v - j)[:, None]
    a = np.where(a < -50, 0, a) - DATUM; S = lambda j, i: a[np.ix_(j, i)]; h = (S(j, i) * (1 - f) + S(j, i + 1) * f) * (1 - g) + (S(j + 1, i) * (1 - f) + S(j + 1, i + 1) * f) * g
    v = np.round(h / q).astype(int); out = np.zeros(v.shape, 'i1'); first = 0
    for r in range(n):
        at = first
        for c in range(n):
            d = max(-127, min(127, v[r, c] - at)); at += d; out[r, c] = d
            if not c: first = at
    print(name, h.shape, f'{h.min():.1f} to {h.max():.1f} m'); return dict(x0=-half, z0=-half, cell=cell, nx=n, nz=n, q=q, h=base64.b64encode(out.tobytes()).decode()), h


def main():
    near, _ = ground('near-dem.tif', NEAR['half'], NEAR['cell'], .02); mid, H = ground('mid-dem.tif', MID['half'], MID['cell'], .1); far, F = ground('far-dem.tif', FAR['half'], FAR['cell'], 2)
    def h_at(x, z):
        G, g = (H, MID) if max(abs(x), abs(z)) < MID['half'] - 30 else (F, FAR); i, j = round((x + g['half']) / g['cell']), round((z + g['half']) / g['cell']); return float(G[j, i])
    b, plain = [], []
    for f in load('buildings.json'):
        g = shape(f['g'])
        for p in getattr(g, 'geoms', [g]):
            p = transform(p, lambda a: np.array([xz(q[1], q[0]) for q in a])).simplify(.25); c = p.centroid; d = math.hypot(c.x, c.y); h = f['h'] * .3048 if f['h'] else 4
            if p.is_empty or p.area < 20 or h < 1.8: continue
            if d < CLOSE: b.append([dm(h_at(c.x, c.y)), dm(h), flat(list(p.exterior.coords)[:-1])]); continue
            if max(abs(c.x), abs(c.y)) > WIDE or p.area < (45 if d < 1100 else 90): continue
            r = list(p.minimum_rotated_rectangle.exterior.coords); a, e = math.dist(r[0], r[1]), math.dist(r[1], r[2]); k = math.sqrt(p.area / max(1, a * e)); t = math.atan2(r[1][1] - r[0][1], r[1][0] - r[0][0]) % math.pi
            plain.append((dm(c.x), dm(c.y), min(255, max(1, round(a * k * 2))), min(255, max(1, round(e * k * 2))), round(t / math.pi * 255), min(255, round(h * 5)), 0))
    raw = b''.join(np.array([x, z], '<i2').tobytes() + bytes(r) for x, z, *r in ((*v[:2], *v[2:6]) for v in plain))
    KIND = dict(motorway=0, motorway_link=1, trunk=2, primary=2, secondary=2, primary_link=2, secondary_link=2, tertiary=3, tertiary_link=3, residential=3, unclassified=3, living_street=3, service=4)
    win = box(-MID['half'], -MID['half'], MID['half'], MID['half']); road, rail = [], []
    for e in load('osm.json')['elements']:
        t = e['tags']; l = LineString([xz(p['lat'], p['lon']) for p in e['geometry']]).intersection(win); parts = [q for q in getattr(l, 'geoms', [l]) if q.geom_type == 'LineString' and q.length > 2]
        if t.get('railway') in ('rail', 'light_rail', 'disused', 'abandoned', 'construction'): rail += [flat(q.simplify(.3).coords) for q in parts]; continue
        k = KIND.get(t.get('highway'));
        if k is None or t.get('tunnel') == 'yes' or k == 4 and t.get('service') in ('parking_aisle', 'driveway', 'drive-through'): continue
        n = float(''.join(c for c in t.get('lanes', '') if c.isdigit())[:2] or 0); w = n * 3.6 + 3 if n and k < 3 else [18, 6.5, 20, 11, 5.5][k]
        road += [[k, dm(w), 1 if t.get('bridge') else 0, flat(q.simplify(.4).coords)] for q in parts]
    out = dict(near=near, mid=mid, far=far, b=b, round=base64.b64encode(raw).decode(), road=road, rail=rail, tree=[dm(v) for t in load('survey.json')['trees'] for v in t])
    os.makedirs(os.path.dirname(OUT), exist_ok=True); json.dump(out, open(OUT, 'w', newline='\n'), separators=(',', ':'))
    print(len(b), 'outlines,', len(plain), 'plain,', len(road), 'roads,', len(rail), 'rails,', len(out['tree']) // 4, 'trees,', os.path.getsize(OUT) // 1024, 'KB')


if __name__ == '__main__': main()
