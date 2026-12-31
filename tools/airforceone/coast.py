#!/usr/bin/env python3
"""data/airforceone/coast.webp: the coast at Miami as one picture, for the sea of scenes/air-force-one.js. North is up.

  py tools/airforceone/coast.py            downloads what it needs into .cache/airforceone (never committed); a file already there is kept

red    land (OpenStreetMap natural=coastline: land is on the left of the way)
green  the bridges of the causeways and main roads (highway=motorway, trunk, primary with bridge=*)
The box is BOX below, 45 km by 55 km, 2048 pixels each way: about 22 m by 27 m a pixel. Source: OpenStreetMap contributors, ODbL 1.0.
"""
import json, os, urllib.parse, urllib.request
import cv2, numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
CACHE, OUT = os.path.join(ROOT, '.cache', 'airforceone', 'coast.json'), os.path.join(ROOT, 'data', 'airforceone', 'coast.webp')
BOX = S, W, N, E = 25.55, -80.45, 26.05, -80.0
SIZE, FINE = 2048, 2
ASK = f'[out:json][timeout:120];(way["natural"="coastline"]({S},{W},{N},{E});way["highway"~"^(motorway|trunk|primary)$"]["bridge"](25.68,-80.22,25.88,-80.10););out geom;'

if not os.path.exists(CACHE):
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    q = urllib.request.Request('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': ASK}).encode(), {'User-Agent': 'district-builder/1.0'})
    with urllib.request.urlopen(q, timeout=180) as r, open(CACHE, 'wb') as f: f.write(r.read())
ways = json.load(open(CACHE, encoding='utf8'))['elements']; M = SIZE * FINE
place = lambda p: ((p['lon'] - W) / (E - W) * M, (N - p['lat']) / (N - S) * M)
wall, road, lines = np.zeros((M, M), np.uint8), np.zeros((M, M), np.uint8), []
for w in ways:
    P = np.array([place(p) for p in w['geometry']]); Q = [np.round(P).astype(np.int32)]
    if w['tags'].get('natural') == 'coastline': lines.append(P); cv2.polylines(wall, Q, False, 255, 1, cv2.LINE_4)
    else: cv2.polylines(road, Q, False, 255, 3, cv2.LINE_AA)
# every patch between coastlines is land or water, by what the lines round it say
count, patch = cv2.connectedComponents((wall == 0).astype(np.uint8), connectivity=4); vote = np.zeros(count)
for P in lines:
    for a, b in zip(P[:-1], P[1:]):
        v = b - a; L = np.hypot(*v)
        if L < 1e-6: continue
        left = np.array([v[1], -v[0]]) / L
        for s in (1, -1):
            q = np.round((a + b) / 2 + left * 2.2 * s).astype(int)
            if 0 <= q[0] < M and 0 <= q[1] < M: vote[patch[q[1], q[0]]] += s * L
land = np.where((vote[patch] > 0) & (wall == 0), 255, 0).astype(np.uint8); land[wall > 0] = 128
img = cv2.resize(np.dstack([np.zeros((M, M), np.uint8), road, land]), (SIZE, SIZE), interpolation=cv2.INTER_AREA)
os.makedirs(os.path.dirname(OUT), exist_ok=True); cv2.imwrite(OUT, img, [cv2.IMWRITE_WEBP_QUALITY, 88])
print(os.path.getsize(OUT), 'bytes')
