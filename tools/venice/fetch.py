#!/usr/bin/env python3
"""Downloads what the Venice set is built from into .cache/venice (never committed). A file already there is kept.

  py tools/venice/fetch.py          OpenStreetMap, through Overpass: ODbL 1.0
"""
import json, os, ssl, sys, time, urllib.error, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sites import SITES

CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.cache', 'venice')
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']

try:
    import certifi; TRUST = ssl.create_default_context(cafile=certifi.where())      # Windows' own root list can be out of date
except ImportError: TRUST = ssl.create_default_context()


def overpass(name, query):
    path = os.path.join(CACHE, name)
    if os.path.exists(path): return
    for k in range(6):
        try:
            req = urllib.request.Request(OVERPASS[k % 2], urllib.parse.urlencode({'data': query}).encode(), {'User-Agent': 'district-builder/1.0'})
            with urllib.request.urlopen(req, timeout=200, context=TRUST) as r: raw = r.read()
            json.loads(raw)
        except (OSError, ValueError) as e:
            print('  ', e, flush=True); time.sleep(15 * (k + 1)); continue
        open(path, 'wb').write(raw); print(name, len(raw), flush=True); time.sleep(3); return
    sys.exit('no answer for ' + name)


os.makedirs(CACHE, exist_ok=True)
for site, s in SITES.items():
    b = ','.join(map(str, s['bbox']))
    overpass(site + '-ways.json', f'[out:json][timeout:170];(way({b});relation["type"="multipolygon"]({b}););out body geom({b});')
    overpass(site + '-nodes.json', f'[out:json][timeout:170];node({b})[~"."~"."];out body;')
    # the canals run on past the box: whole outlines, which build.py cuts
    overpass(site + '-water.json', f'[out:json][timeout:170];(way["natural"="water"]({b});relation["natural"="water"]({b}););out body geom;')
