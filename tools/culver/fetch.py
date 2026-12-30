#!/usr/bin/env python3
"""Downloads what the Culver University set is built from into .cache/culver (never committed). A file already there is kept.

  py tools/culver/fetch.py

  OpenStreetMap, through Overpass, as it was in June 2014       ODbL 1.0
  City of Toronto, 3D Massing 2016: footprints and heights      Open Government Licence - Toronto
  Terrain Tiles on AWS Open Data (terrarium): ground levels     zoom 15
"""
import json, math, os, ssl, sys, time, urllib.error, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from place import NEAR, THEN, WIDE

CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.cache', 'culver')
AGENT = {'User-Agent': 'district-builder/1.0'}
try:
    import certifi                             # a current list of authorities, where Windows' own is out of date
    TLS = ssl.create_default_context(cafile=certifi.where())
except ImportError: TLS = ssl.create_default_context()
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
MASSING = 'https://ckan0.cf.opendata.inter.prod-toronto.ca/dataset/387b2e3b-2a76-4199-8b3b-0b7d22e2ec10/resource/18cd7933-a44a-454b-92f1-73384661b61b/download/3dmassingshapefile_2016_wgs84.zip'


def get(url, data=None, tries=6):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, AGENT), timeout=300, context=TLS) as r: return r.read()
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
        try: ok = bool(json.loads(raw).get('elements'))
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
    os.makedirs(CACHE, exist_ok=True); b = ','.join(map(str, NEAR)); head = '[out:json][timeout:170]'
    for tag, day in (('then', f'[date:"{THEN}"]'), ('now', '')):     # the shape of the campus then; the trees and paths mapped since
        overpass(f'near-{tag}.json', f'{head}{day};(way({b});relation["type"="multipolygon"]({b}););out body geom({b});')
        overpass(f'nodes-{tag}.json', f'{head}{day};node({b})[~"."~"."];out body;')
    tiles(NEAR, 15)
    path = os.path.join(CACHE, 'massing.zip')
    if not os.path.exists(path): print('massing', flush=True); open(path, 'wb').write(get(MASSING))
