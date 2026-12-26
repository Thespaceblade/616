#!/usr/bin/env python3
"""World coastlines for the globe (core/world.js): data/world.webp.

    python3 tools/world/coast.py ne_50m_admin_0_countries.geojson

Input: Natural Earth 1:50m countries (public domain, naturalearthdata.com).
Output: an equirectangular picture, longitude -180..180, latitude 90..-90. Red is the distance to the nearest
coast in kilometres (128 at the coast, land above, sea below, 4 km a step near it, square-rooted further out),
green the distance to the nearest country border (0 at the border, 0.4 km a step). Distances are taken on the sphere.
"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree

W, H, UP, R = 2048, 1024, 4, 6371.0
feats = json.load(open(sys.argv[1]))['features']
polys = []
for f in feats:
    g = f['geometry']
    polys += [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']

big = Image.new('L', (W * UP // 2, H * UP // 2), 0); d = ImageDraw.Draw(big); k = UP / 2
px = lambda ring: [((x + 180) / 360 * W * k, (90 - y) / 180 * H * k) for x, y, *_ in ring]
for rings in polys: d.polygon(px(rings[0]), fill=255)
for rings in polys:
    for hole in rings[1:]: d.polygon(px(hole), fill=0)
for rings in polys: d.polygon(px(rings[0]), outline=255)   # closes hairline gaps between neighbours; holes inside another country are filled by it
# holes are lakes only where no country fills them
for rings in polys: d.polygon(px(rings[0]), fill=255) if len(rings) == 1 else None
land = np.asarray(big.resize((W, H), Image.BOX)) > 127

def xyz(lon, lat):
    lon, lat = np.radians(lon), np.radians(lat); c = np.cos(lat)
    return np.stack([c * np.cos(lon), c * np.sin(lon), np.sin(lat)], -1)

# every outline, stepped finer than a pixel; a stretch shared by two countries is a border, the rest is coast
seg = {}
for rings in polys:
    for ring in rings:
        r = [(round(x, 4), round(y, 4)) for x, y, *_ in ring]
        for a, b in zip(r, r[1:]):
            if a == b or (abs(a[0]) > 179.99 and abs(b[0]) > 179.99) or (a[1] < -89.9 and b[1] < -89.9): continue
            key = (a, b) if a < b else (b, a); seg[key] = seg.get(key, 0) + 1
def points(want):
    out = []
    for (a, b), n in seg.items():
        if (n > 1) != want: continue
        s = max(1, int(np.hypot(b[0] - a[0], b[1] - a[1]) / .05)); t = np.arange(s)[:, None] / s
        out.append(np.array(a) + (np.array(b) - np.array(a)) * t)
    p = np.concatenate(out); return xyz(p[:, 0], p[:, 1])
coast, border = points(False), points(True)
print('coast points', len(coast), 'border points', len(border))

lon = (np.arange(W) + .5) / W * 360 - 180; lat = 90 - (np.arange(H) + .5) / H * 180
P = xyz(*np.meshgrid(lon, lat)).reshape(-1, 3)
far = lambda pts, reach: np.minimum(cKDTree(pts).query(P, workers=4, distance_upper_bound=reach / R)[0] * R, reach).reshape(H, W)
dc, db = far(coast, 700), far(border, 100)
step = np.where(dc < 160, dc / 4, 40 + np.sqrt(np.maximum(dc - 160, 0)) * 1.8)
red = np.clip(128 + np.where(land, 1, -1) * step, 0, 255)
green = np.clip(db * 2.5, 0, 255)
img = np.stack([red, green, np.zeros_like(red)], -1).round().astype(np.uint8)
Image.fromarray(img).save('data/world.webp', lossless=True, quality=100, method=6)
