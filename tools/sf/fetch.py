#!/usr/bin/env python3
"""Downloads what the San Francisco set is built from into .cache/sf (never committed). Safe to run again: a file
already there is kept. A few downloads run side by side; the whole of it takes about a minute.

  python3 tools/sf/fetch.py

  DataSF (data.sf.gov), all under the Open Data Commons Public Domain Dedication and License (PDDL 1.0):
    Building Footprints ynuv-fyni (outlines split house by house, ground and roof heights)   Curbs and Islands emxt-b6yg
    Right of Way Polygons h8n7-e4ns   Street Tree List tkzw-k3nq
    Assessor Historical Secured Property Tax Rolls wv5m-vpq2 (year built and storeys only; nothing else is kept)
  USGS 3D Elevation Program, bare earth, about 1 m, through the National Map                 public domain
  OpenStreetMap, through Overpass                                                            ODbL 1.0
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sites import CITY, KZ, SITES, kx

CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '.cache', 'sf')
AGENT = {'User-Agent': 'district-builder/1.0'}
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
DEM = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?'


def get(url, data=None, tries=6):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, AGENT), timeout=90) as r: return r.read()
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


def soda(ident, where, select=None, limit=50000):
    q = {'$where': where, '$limit': limit, '$order': ':id'}
    if select: q['$select'] = select
    return get(f'https://data.sf.gov/resource/{ident}.json?' + urllib.parse.urlencode(q))


def box(col, b): return f'within_box({col},{b[2]},{b[1]},{b[0]},{b[3]})'
def meets(col, b): s, w, n, e = b; return f"intersects({col},'POLYGON(({w} {s},{e} {s},{e} {n},{w} {n},{w} {s}))')"


def dem(b, cell):
    s, w, n, e = b; at = ((s + n) / 2, w); nx, nz = round((e - w) * kx(at) / cell), round((n - s) * KZ / cell)
    return get(DEM + urllib.parse.urlencode(dict(bbox=f'{w},{s},{e},{n}', bboxSR=4326, imageSR=4326, size=f'{nx},{nz}', format='tiff', pixelType='F32', interpolation='RSP_BilinearInterpolation', f='image')))


def osm(q):
    for k in range(6):
        raw = get(OVERPASS[k % 2], urllib.parse.urlencode({'data': q}).encode())
        try: json.loads(raw); return raw
        except ValueError: time.sleep(8)
    raise RuntimeError('no answer from Overpass')


def main():
    os.makedirs(CACHE, exist_ok=True); jobs, maps = [], []
    for name, s in SITES.items():
        b = s['bbox']; p = .0004; w = (b[0] - p, b[1] - p, b[2] + p, b[3] + p); o = ','.join(map(str, w))
        jobs += [(name + '-buildings.json', lambda b=w: soda('ynuv-fyni', meets('shape', b), 'mblr,shape,gnd_min_m,gnd_mediancm,gnd_maxcm,hgt_median_m,hgt_maxcm,hgt_majoritycm,median_1st_m')),
                 (name + '-curbs.json', lambda b=w: soda('emxt-b6yg', meets('the_geom', b))),
                 (name + '-row.json', lambda b=w: soda('h8n7-e4ns', meets('the_geom', b))),
                 (name + '-trees.json', lambda b=w: soda('tkzw-k3nq', f'latitude between {b[0]} and {b[2]} and longitude between {b[1]} and {b[3]}', 'species,latitude,longitude,dbhrange,mapdbh,plotsize,siteinfo')),
                 (name + '-lots.json', lambda b=w: soda('wv5m-vpq2', box('the_geom', b) + " and closed_roll_year='2023'", 'parcel_number,use_code,year_property_built,number_of_stories,the_geom')),
                 (name + '-dem.tif', lambda b=w: dem(b, 1))]
        maps.append((name + '-osm.json', lambda o=o: osm(f'[out:json][timeout:60];(way({o});node({o})[~"^(highway|natural|barrier|amenity|railway|man_made)$"~"."];);out body geom;')))
    b = CITY['bbox']; jobs.append(('city-dem.tif', lambda: dem(b, 25)))
    # the masses that make the skyline: every tall building, and the ordinary ones by the size of their footprint
    jobs.append(('city-tall.json', lambda: soda('ynuv-fyni', f"{meets('shape', b)} and hgt_median_m::number > 38", 'shape,gnd_min_m,hgt_median_m,hgt_maxcm')))
    for name, s in SITES.items():
        jobs.append((name + '-round.json', lambda q=s['round']: soda('ynuv-fyni', meets('shape', q), 'shape,gnd_min_m,hgt_median_m')))
    maps.append(('city-shore.json', lambda: osm('[out:json][timeout:60];(way["natural"="coastline"](37.70,-122.53,37.90,-122.25);way["leisure"="park"]["name"](37.753,-122.47,37.813,-122.386););out geom;')))
    maps.append(('bridge.json', lambda: osm('[out:json][timeout:60];(nwr["bridge:support"](37.783,-122.392,37.812,-122.362);nwr["man_made"="tower"](37.79,-122.42,37.81,-122.36););out center;')))
    def run(q): return [save(*j) for j in q]
    with ThreadPoolExecutor(6) as ex:                    # Overpass asks for one or two at a time, so its queue is one worker of the six
        for f in [ex.submit(run, maps)] + [ex.submit(save, *j) for j in jobs]: f.result()


if __name__ == '__main__': main()
