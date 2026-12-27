#!/usr/bin/env python3
"""Downloads what the London set is built from into .cache/london (never committed). Safe to run again: a file
already there is kept.

  python3 tools/london/fetch.py [--survey] [site ...]          (default: every site and the light layer)

  OpenStreetMap, through Overpass                    ODbL 1.0
  Environment Agency LiDAR Composite, 1 m, through its open WCS: ground (DTM), first and last return surfaces
                                                     Open Government Licence v3.0
  Terrain Tiles on AWS Open Data (terrarium, zoom 15, 3 m): the Agency's own 2 m ground model, already tiled. Small, never
  rate limited, and enough to build with; build.py uses it wherever the 1 m survey has not been fetched (--survey fetches it)
"""
import json, math, os, sys, time, urllib.error, urllib.parse, urllib.request

os.environ['PROJ_NETWORK'] = 'ON'              # OSTN15, the Ordnance Survey's own transformation (else 2 m out)
import pyproj
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sites import SITES, FAR

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CACHE = os.path.join(ROOT, '.cache', 'london')
AGENT = {'User-Agent': 'district-builder/1.0'}
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
EA = 'https://environment.data.gov.uk/spatialdata/'
LIDAR = {
    'dtm': 'lidar-composite-digital-terrain-model-dtm-1m',
    'dsm': 'lidar-composite-digital-surface-model-last-return-dsm-1m',
    'top': 'lidar-composite-digital-surface-model-first-return-dsm-1m',
}


def get(url, data=None, tries=8, wait=20):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, AGENT), timeout=240) as r: return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504): raise
            after = e.headers.get('Retry-After') or ''
            pause = max(int(after) if after.isdigit() else 0, (300 if e.code == 429 else wait) * (k + 1))      # asked to slow down: really slow down
            print(f'  {e.code}, waiting {pause} s', flush=True); time.sleep(pause)
        except OSError as e:
            print('  ', e, flush=True); time.sleep(wait)
    sys.exit('gave up on ' + url[:120])


def overpass(name, query):
    path = os.path.join(CACHE, name)
    if os.path.exists(path): return
    print(name, flush=True)
    for k in range(6):
        raw = get(OVERPASS[k % 2], urllib.parse.urlencode({'data': query}).encode())
        try: json.loads(raw)
        except ValueError: time.sleep(20); continue      # a busy server answers with a web page
        open(path, 'wb').write(raw); time.sleep(3); return
    sys.exit('no answer for ' + name)


def lidar(site, bbox):
    s, w, n, e = bbox; tr = pyproj.Transformer.from_crs(4326, 27700, always_xy=True)
    c = [tr.transform(x, y) for x, y in ((w, s), (e, s), (w, n), (e, n))]
    e0, e1 = int(min(p[0] for p in c)) - 20, int(max(p[0] for p in c)) + 20
    n0, n1 = int(min(p[1] for p in c)) - 20, int(max(p[1] for p in c)) + 20
    for kind, slug in LIDAR.items():
        base = EA + slug + '/wcs?service=WCS&version=2.0.1&'
        cover = None
        for x in range(e0, e1, 1000):
            for y in range(n0, n1, 1000):
                path = os.path.join(CACHE, f'{site}-{kind}-{x}-{y}.tif')
                if os.path.exists(path): continue
                if not cover:
                    caps = get(base + 'request=GetCapabilities').decode(); time.sleep(4)
                    cover = next(t.split('<')[0] for t in caps.split('CoverageId>') if '_Elevation_' in t)
                x1, y1 = min(x + 1000, e1), min(y + 1000, n1)
                raw = get(base + f'request=GetCoverage&CoverageId={cover}&format=image/tiff&subset=E({x},{x1})&subset=N({y},{y1})')
                if raw[:2] not in (b'II', b'MM'): sys.exit(f'not a TIFF: {raw[:300]}')
                open(path, 'wb').write(raw); print(os.path.basename(path), len(raw), flush=True); time.sleep(20)


def tiles(site, bbox):
    s, w, n, e = bbox; k = 2 ** 15; X = lambda lon: int((lon + 180) / 360 * k); Y = lambda lat: int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * k)
    for x in range(X(w - .001), X(e + .001) + 1):
        for y in range(Y(n + .001), Y(s - .001) + 1):
            path = os.path.join(CACHE, f'terrain-{x}-{y}.png')
            if not os.path.exists(path): open(path, 'wb').write(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/15/{x}/{y}.png'))


def main():
    os.makedirs(CACHE, exist_ok=True)
    survey = '--survey' in sys.argv; want = [a for a in sys.argv[1:] if a != '--survey'] or list(SITES) + ['far']
    for site in want:
        if site == 'far':
            b = ','.join(map(str, FAR))
            overpass('far-water.json', f'[out:json][timeout:170];(way["natural"="water"]({b});way["waterway"="riverbank"]({b});relation["natural"="water"]({b}););out geom({b});way["waterway"="river"]["name"="River Thames"]({b});out geom;')
            overpass('far-tall.json', f'[out:json][timeout:170];(way["building"]["height"]({b});way["building:part"]["height"]({b});way["building"]["building:levels"]({b}););out tags geom;')
            overpass('far-big.json', f'[out:json][timeout:170];way["building"]({b})(if: length() > 90);out tags geom;')
            continue
        b = ','.join(map(str, SITES[site]['bbox']))
        overpass(site + '-ways.json', f'[out:json][timeout:170];(way({b});relation["type"="multipolygon"]({b}););out body geom({b});')
        overpass(site + '-nodes.json', f'[out:json][timeout:170];node({b})[~"."~"."];out body;')
        tiles(site, SITES[site]['bbox'])
        if survey: lidar(site, SITES[site]['bbox'])


if __name__ == '__main__': main()
