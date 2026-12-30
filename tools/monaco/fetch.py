#!/usr/bin/env python3
"""Downloads what the Monaco set is built from into .cache/monaco (never committed). A file already there is kept.

  py tools/monaco/fetch.py

  OpenStreetMap, through Overpass                              ODbL 1.0
  Terrain Tiles on AWS Open Data (terrarium): ground levels    zoom 15 near the harbour, zoom 12 for the hills behind
"""
import json, math, os, ssl, sys, time, urllib.error, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from place import FAR, NEAR, WIDE

CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.cache', 'monaco')
AGENT = {'User-Agent': 'district-builder/1.0'}
try:
    import certifi                             # a current list of authorities, where Windows' own is out of date
    TLS = ssl.create_default_context(cafile=certifi.where())
except ImportError: TLS = ssl.create_default_context()
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']


def get(url, data=None, tries=6):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, AGENT), timeout=200, context=TLS) as r: return r.read()
        except (urllib.error.HTTPError, OSError) as e:
            if isinstance(e, urllib.error.HTTPError) and e.code not in (429, 500, 502, 503, 504): raise
            print('  ', e, flush=True); time.sleep(12)
    return b''


def overpass(name, query):
    path = os.path.join(CACHE, name)
    if os.path.exists(path): return
    print(name, flush=True)
    for k in range(9):
        raw = get(OVERPASS[k % 3], urllib.parse.urlencode({'data': query}).encode(), 1)
        try: ok = 'elements' in json.loads(raw)
        except ValueError: ok = False
        if ok: open(path, 'wb').write(raw); time.sleep(3); return
        time.sleep(10)                                       # a busy server answers with a web page
    sys.exit('no answer for ' + name)


def tiles(box, zoom):
    s, w, n, e = box; k = 2 ** zoom; X = lambda lon: int((lon + 180) / 360 * k); Y = lambda lat: int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * k)
    for x in range(X(w - .002), X(e + .002) + 1):
        for y in range(Y(n + .002), Y(s - .002) + 1):
            path = os.path.join(CACHE, f'terrain-{zoom}-{x}-{y}.png')
            if not os.path.exists(path): open(path, 'wb').write(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{x}/{y}.png'))


if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True); b, c = ','.join(map(str, NEAR)), ','.join(map(str, WIDE))
    overpass('near.json', f'[out:json][timeout:170];(way({b});relation["type"="multipolygon"]({b}););out body geom({b});')
    overpass('nodes.json', f'[out:json][timeout:170];node({b})[~"."~"."];out body;')
    overpass('wide.json', f'[out:json][timeout:170];(way["building"]({c});relation["building"]({c});way["natural"="coastline"]({c});way["man_made"~"breakwater|pier"]({c});way["highway"~"motorway|trunk|primary|secondary|tertiary"]({c}););out body geom;')
    overpass('coast.json', '[out:json][timeout:170];way["natural"="coastline"](%s);out body geom;' % ','.join(map(str, FAR)))
    overpass('circuit.json', '[out:json][timeout:170];(relation["name"~"Circuit de Monaco",i](43.72,7.41,43.75,7.44);way["name"~"Circuit de Monaco",i](43.72,7.41,43.75,7.44);way["highway"="raceway"](43.72,7.41,43.75,7.44););out body geom;')
    tiles(WIDE, 15); tiles(FAR, 12)
