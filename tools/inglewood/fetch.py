#!/usr/bin/env python3
"""Downloads what the Inglewood set is built from into .cache/inglewood (never committed). Safe to run again: a file already
there is kept. The whole of it takes about two minutes.

  python3 tools/inglewood/fetch.py          then survey.py (needs laspy[lazrs]), then build.py

  County of Los Angeles, Countywide Building Outlines, the 2014 edition (the nearest to 2010)        open data, see data/inglewood/README.md
  USGS 3D Elevation Program, bare earth, through the National Map                                    public domain
  USGS 3D Elevation Program, laser survey points, CA_LosAngeles_2016, from its public archive        public domain
  OpenStreetMap, through Overpass                                                                    ODbL 1.0
"""
import json, math, os, ssl, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sites import AT, FAR, LIDAR, MID, NEAR, bbox

CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.cache', 'inglewood')
AGENT = {'User-Agent': 'district-builder/1.0'}
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
DEM = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?'
OUTLINES = 'https://services.arcgis.com/RmCCgQtiZLDCtblq/arcgis/rest/services/Countywide_Building_Outlines/FeatureServer/1/query?'
POINTS = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/USGS_LPC_CA_LosAngeles_2016_LAS_2018/'
try: import certifi; TRUST = ssl.create_default_context(cafile=certifi.where())      # Python on Windows can hold an expired root
except ImportError: TRUST = None
WIDE = 2700                            # half the width of the square the plain far buildings come from


def get(url, data=None, tries=6):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, AGENT), timeout=120, context=TRUST) as r: return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504): raise RuntimeError(f'{e.code} for {url[:200]}: {e.read()[:300]}')
            after = e.headers.get('Retry-After') or ''; time.sleep(max(int(after) if after.isdigit() else 0, (30 if e.code == 429 else 6) * (k + 1)))
        except OSError: time.sleep(5 * (k + 1))
    raise RuntimeError('gave up on ' + url[:160])


def save(name, make):
    path = os.path.join(CACHE, name)
    if os.path.exists(path): return
    t = time.time(); raw = make(); open(path + '.part', 'wb').write(raw); os.replace(path + '.part', path)
    print(f'{name}  {len(raw) // 1024} KB  {time.time() - t:.0f} s', flush=True)


def dem(half, cell):
    s, w, n, e = bbox(half); px = round(2 * half / cell)
    return get(DEM + urllib.parse.urlencode(dict(bbox=f'{w},{s},{e},{n}', bboxSR=4326, imageSR=4326, size=f'{px},{px}', format='tiff', pixelType='F32', interpolation='RSP_BilinearInterpolation', f='image')))


def outlines(half):
    s, w, n, e = bbox(half); out = []
    while True:
        q = dict(where="CODE='Building'", geometry=f'{w},{s},{e},{n}', geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326, spatialRel='esriSpatialRelIntersects', outFields='HEIGHT,ELEV', orderByFields='OBJECTID', resultOffset=len(out), resultRecordCount=2000, geometryPrecision=7, f='geojson')
        d = json.loads(get(OUTLINES + urllib.parse.urlencode(q)))
        if 'error' in d: raise RuntimeError(str(d['error']))
        out += [dict(h=f['properties']['HEIGHT'], e=f['properties']['ELEV'], g=f['geometry']) for f in d['features']]
        if len(d['features']) < 2000: return json.dumps(out).encode()


def osm(q):
    for k in range(6):
        try: raw = get(OVERPASS[k % 2], urllib.parse.urlencode({'data': q}).encode(), 2); json.loads(raw); return raw
        except (RuntimeError, ValueError): time.sleep(8)
    raise RuntimeError('no answer from Overpass')


def points():
    """The nodes of the point archive (an octree) that touch the square, down to its finest."""
    e = json.loads(get(POINTS + 'ept.json')); b = e['bounds']; size = b[3] - b[0]; R = 6378137; k = 1 / math.cos(math.radians(AT[0])); h = LIDAR * k
    cx, cy = math.radians(AT[1]) * R, math.log(math.tan(math.pi / 4 + math.radians(AT[0]) / 2)) * R; tree, todo, keep = {}, [(0, 0, 0, 0)], []
    def load(key): tree.update(json.loads(get(f'{POINTS}ept-hierarchy/{key}.json')))
    load('0-0-0-0')
    while todo:
        d, x, y, z = n = todo.pop(); key = '-'.join(map(str, n)); s = size / 2 ** d; x0, y0 = b[0] + x * s, b[1] + y * s
        if key not in tree or x0 >= cx + h or x0 + s <= cx - h or y0 >= cy + h or y0 + s <= cy - h: continue
        if tree[key] == -1: load(key)
        keep.append(key); todo += [(d + 1, x * 2 + (i & 1), y * 2 + (i >> 1 & 1), z * 2 + (i >> 2 & 1)) for i in range(8)]
    os.makedirs(os.path.join(CACHE, 'points'), exist_ok=True)
    with ThreadPoolExecutor(8) as ex: list(ex.map(lambda q: save(f'points/{q}.laz', lambda: get(f'{POINTS}ept-data/{q}.laz')), keep))


def main():
    os.makedirs(CACHE, exist_ok=True); m = ','.join(f'{v:.6f}' for v in bbox(MID['half']))
    save('near-dem.tif', lambda: dem(NEAR['half'] + 20, 1)); save('mid-dem.tif', lambda: dem(MID['half'] + 40, 5)); save('far-dem.tif', lambda: dem(FAR['half'] + 400, 100))
    save('buildings.json', lambda: outlines(WIDE))
    save('osm.json', lambda: osm(f'[out:json][timeout:80];(way["highway"]({m});way["railway"]({m}););out body geom;'))
    points()


if __name__ == '__main__': main()
