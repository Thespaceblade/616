#!/usr/bin/env python3
"""Reads the laser survey (fetch.py) and writes .cache/inglewood/survey.json: where the donut is, which way it faces and how big it
is, and the trees near the junction with their heights and crowns.   Needs laspy with its decoder: pip install "laspy[lazrs]"

  python3 tools/inglewood/survey.py         prints the fit of the donut, for the numbers in districts/inglewood.js

The points were flown in 2016 (USGS, CA_LosAngeles_2016). The donut and the stand have not moved since 1953; trees may have changed.
"""
import glob, json, math, os, sys
import laspy, numpy as np
from scipy import ndimage
from shapely.geometry import shape, Point
from shapely.ops import unary_union
from shapely import contains_xy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sites import AT, DATUM, LIDAR, xz
from fetch import CACHE


def cloud():
    R = 6378137; k = 1 / math.cos(math.radians(AT[0])); cx, cy = math.radians(AT[1]) * R, math.log(math.tan(math.pi / 4 + math.radians(AT[0]) / 2)) * R; out = []
    for f in glob.glob(os.path.join(CACHE, 'points', '*.laz')):
        l = laspy.read(f); x, z = (np.asarray(l.x) - cx) / k, (cy - np.asarray(l.y)) / k; m = (abs(x) < LIDAR) & (abs(z) < LIDAR)
        out.append(np.stack([x[m], np.asarray(l.z)[m] - DATUM, z[m], np.asarray(l.classification)[m]], 1))
    return np.concatenate(out)


def ring(P, outer=None, R0=3.25):
    """A torus standing upright, least squares with far points counting for less: centre, facing, radius of the ring, of the tube."""
    def res(p):
        n = np.array([math.sin(p[3]), 0, math.cos(p[3])]); D = P - p[:3]; h = D @ n; I = D - h[:, None] * n; r = p[4] if outer is None else outer - R0
        return np.hypot(np.linalg.norm(I, axis=1) - R0, h) - r
    p = np.array([1.2, 8, -.5, .8, 1.6]); n = 5 if outer is None else 4
    for _ in range(200):
        e = res(p); J = np.stack([(res(p + np.eye(5)[j] * 1e-5) - e) / 1e-5 for j in range(n)], 1); w = 1 / (1 + (e / .25) ** 2)
        p[:n] -= np.linalg.solve((J.T * w) @ J + 1e-3 * np.eye(n), (J.T * w) @ e)
    r = p[4] if outer is None else outer - R0; e = np.sort(abs(res(p)))[:int(len(P) * .94)]
    return {k: float(v) for k, v in dict(x=p[0], y=p[1], z=p[2], facing=math.degrees(p[3]), ring=R0, tube=r, across=2 * (R0 + r), top=p[1] + R0 + r, rms=np.sqrt((e ** 2).mean())).items()}


def main():
    P = cloud(); print(f'{len(P):,} points'); B = [shape(b['g']) for b in json.load(open(os.path.join(CACHE, 'buildings.json')))]
    from shapely import transform
    local = [transform(b, lambda a: np.array([xz(q[1], q[0]) for q in a])) for b in B]; local = [b for b in local if abs(b.centroid.x) < LIDAR + 40 and abs(b.centroid.y) < LIDAR + 40]
    stand = min(local, key=lambda b: b.distance(Point(-1, -5))); x, y, z = P[:, 0], P[:, 1], P[:, 2]
    roof = P[(abs(x) < 9) & (z > -18) & (z < 7) & (y > 3) & (y < 4.3)]
    # the county's outlines and the laser points are on two datums a metre apart: slide the stand's roof points into its outline
    best = max(((contains_xy(stand.buffer(.15), roof[:, 0] - dx, roof[:, 2] - dz).sum() - .02 * math.hypot(dx, dz) * len(roof), dx, dz) for dx in np.arange(-2, 2.01, .1) for dz in np.arange(-2, 2.01, .1)))
    dx, dz = float(best[1]), float(best[2]); print(f'stand: outline {[round(v, 2) for v in stand.bounds]}, {len(roof)} roof points, {best[0] / len(roof):.0%} inside once moved by {dx:.1f} east, {dz:.1f} south; roof {np.median(roof[:, 1]):.2f} m')
    x -= dx; z -= dz; D = P[(abs(x - .7) < 5.5) & (abs(z) < 6.5) & (y > 6.8) & (y < 13.5)][:, :3]
    fits = [ring(D, None, R) for R in (3, 3.2, 3.4)] + [ring(D, 4.953, 3.35)]
    for f in fits: print({k: round(v, 2) for k, v in f.items()})
    # trees: what stands more than 2.6 m over the ground, is not a building, and is broad enough
    n = 2 * LIDAR; H = np.full((n, n), -99.); G = np.full((n, n), np.nan); i, j = ((z + LIDAR).astype(int)).clip(0, n - 1), ((x + LIDAR).astype(int)).clip(0, n - 1)
    ok = (y > -30) & (y < 45) & (P[:, 3] != 7) & (P[:, 3] != 18); np.maximum.at(H, (i[ok], j[ok]), y[ok]); g = (P[:, 3] == 2); G[i[g], j[g]] = y[g]
    near = ndimage.distance_transform_edt(np.isnan(G), return_distances=False, return_indices=True); G = ndimage.gaussian_filter(G[tuple(near)], 2); C = np.where(H > -90, H - G, 0)
    U = unary_union([b.buffer(1.2) for b in local]); X, Z = np.meshgrid(np.arange(n) - LIDAR + .5, np.arange(n) - LIDAR + .5); C[contains_xy(U, X, Z)] = 0
    # wires and poles are a cell wide: gone once opened by a 3 by 3 square
    M = ndimage.binary_opening(C > 2.6, np.ones((3, 3))); S = ndimage.gaussian_filter(np.where(M, C, 0), 1.1); top = (S == ndimage.maximum_filter(S, 7)) & (S > 2) & M; trees = []
    lab, _ = ndimage.label(M); near = ndimage.distance_transform_edt(M)
    for a, b in zip(*np.nonzero(top)):
        h = C[max(0, a - 1):a + 2, max(0, b - 1):b + 2].max(); w = C[max(0, a - 6):a + 7, max(0, b - 6):b + 7]; m = M[max(0, a - 6):a + 7, max(0, b - 6):b + 7]; r = min(6.5, max(1.3, math.sqrt((m & (w > h * .45)).sum() / math.pi)))
        if h < 3 or h > 32: continue
        trees.append([round(float(X[a, b]), 1), round(float(Z[a, b]), 1), round(float(h), 1), round(float(r), 1)])
    print(len(trees), 'trees'); json.dump(dict(shift=[dx, dz], donut=fits[-1], fits=fits, trees=trees), open(os.path.join(CACHE, 'survey.json'), 'w'))


if __name__ == '__main__': main()
