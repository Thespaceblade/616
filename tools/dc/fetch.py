#!/usr/bin/env python3
"""Download the open data for the Washington, D.C. set into .cache/dc (git-ignored), then run build.py.

  python3 tools/dc/fetch.py            what is missing
  python3 tools/dc/fetch.py --force    everything again

Source                                             What                                  Licence
D.C. GIS, Building Footprints                      building outlines                     CC BY 4.0
D.C. GIS, Planimetrics 2023                        roads, sidewalks, water, bridges      CC BY 4.0
D.C. GIS, DC Trees                                 tree points: genus, height            CC BY 4.0
   (its own description: city-managed trees plus trees estimated from imagery and LiDAR)
D.C. GIS, Normalized Digital Surface Model 2018    height above ground, as a grey image  CC BY 4.0
   (the area round the White House is blank in it by design; the trees there are the ones on OpenStreetMap)
OpenStreetMap, through Overpass                    Virginia's side; parks, woods, paths  ODbL
USGS 3D Elevation Program                          bare-earth elevation                  public domain

Requests carry a generic client name and nothing about whoever runs this.
"""
import json, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

from frame import CACHE, E, N, S, SITES, W, lonlat

DC = 'https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/'
DEM = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage'
OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
AGENT = {'User-Agent': 'open-data-builder/1.0'}
FORCE = '--force' in sys.argv
LAYERS = {   # name: (layer, fields, page)
    'buildings': ('Facility_and_Structure_WebMercator/MapServer/1', 'DESCRIPTION', 1000),
    'roads': ('Planimetrics_2023/MapServer/10', 'DESCRIPTION', 2000),
    'walks': ('Planimetrics_2023/MapServer/11', 'DESCRIPTION', 2000),
    'water': ('Planimetrics_2023/MapServer/14', 'DESCRIPTION', 500),
    'bridges': ('Planimetrics_2023/MapServer/2', 'DESCRIPTION', 500),
    'trees': ('Urban_Tree_Canopy/MapServer/11', 'GENUS_NAME,COMMON_NAME,HEIGHT,STATUS', 2000),
}


def get(url, params, post=False, tries=5):
    q = urllib.parse.urlencode(params)
    for k in range(tries):
        try:
            r = urllib.request.Request(url, q.encode(), AGENT) if post else urllib.request.Request(url + '?' + q, headers=AGENT)
            with urllib.request.urlopen(r, timeout=90) as f: return f.read()
        except Exception as e:
            if k == tries - 1: raise
            print('retry', url.rsplit('/', 3)[1:], e, flush=True); time.sleep(3 * (k + 1))


def save(name, data):
    p = CACHE / name; t = p.with_name(p.name + '.tmp'); t.write_bytes(data); t.replace(p); print(name, len(data), flush=True)


def layer(ex, name):
    path, fields, page = LAYERS[name]
    area = dict(where='1=1', geometry=f'{W},{S},{E},{N}', geometryType='esriGeometryEnvelope', inSR=4326)
    ids = sorted(json.loads(get(DC + path + '/query', dict(area, returnIdsOnly='true', f='json')))['objectIds'])
    def one(o):   # by id, not by offset: offsets lose a few records between pages
        part = ids[o:o + page]
        d = json.loads(get(DC + path + '/query', dict(area, where=f'OBJECTID>={part[0]} AND OBJECTID<={part[-1]}', outFields=fields, outSR=4326, geometryPrecision=6, f='geojson')))
        if 'features' not in d: raise SystemExit(f'{name}: {str(d)[:200]}')
        return d['features']
    rows = [f for part in ex.map(one, range(0, len(ids), page)) for f in part]
    if len(rows) != len(ids): print(f'{name}: {len(rows)} of {len(ids)} records came back')
    if len(rows) < len(ids) * .999: raise SystemExit(f'{name} is incomplete')
    save(name + '.json', json.dumps([[f['properties'], f['geometry']] for f in rows if f['geometry']], separators=(',', ':')).encode())


def osm(name, query):
    for k in range(6):
        try:
            d = get(OVERPASS[k % 2], {'data': f'[out:json][timeout:90];({query};);out body geom;'}, post=True, tries=1); json.loads(d); break
        except Exception as e: print('overpass', name, e, flush=True); time.sleep(4 + 3 * k)
    else: raise SystemExit('overpass: ' + name)
    save(name + '.json', d)


def ndsm():
    """Metre-and-a-half pixels in 4326-aligned tiles; ground is grey 97 and a step is .297 m (see build.py)."""
    n, m = 4, 5
    def one(ij):
        i, j = ij; w, h = (E - W) / n, (N - S) / m
        box = [W + i * w, S + j * h, W + (i + 1) * w, S + (j + 1) * h]
        name = f'ndsm_{i}_{j}'
        p = dict(bbox=','.join(map(str, box)), bboxSR=4326, imageSR=4326, size='1300,1300', format='png32', transparent='true')
        ext = json.loads(get(DC + 'Norm_Digital_Surface_Model_2018/MapServer/export', dict(p, f='json')))['extent']
        save(name + '.json', json.dumps(ext).encode())
        save(name + '.png', get(DC + 'Norm_Digital_Surface_Model_2018/MapServer/export', dict(p, f='image')))
    return [(one, (i, j)) for i in range(n) for j in range(m) if FORCE or not (CACHE / f'ndsm_{i}_{j}.png').exists()]


def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    want = lambda f: FORCE or not (CACHE / f).exists()
    b = f'{S},{W},{N},{E}'
    with ThreadPoolExecutor(6) as pages, ThreadPoolExecutor(6) as jobs:
        todo = [jobs.submit(layer, pages, n) for n in LAYERS if want(n + '.json')]
        todo += [jobs.submit(f, a) for f, a in ndsm()]
        def dem(i, j):   # in a grid of nine: one request for the whole area times out
            w, h = (E - W) / 3, (N - S) / 3
            save(f'dem_{i}_{j}.tif', get(DEM, dict(bbox=f'{W + i * w},{S + j * h},{W + (i + 1) * w},{S + (j + 1) * h}', bboxSR=4326, imageSR=4326, size='250,250',
                 format='tiff', pixelType='F32', interpolation='RSP_BilinearInterpolation', f='image'), tries=8))
        todo += [jobs.submit(dem, i, j) for i in range(3) for j in range(3) if want(f'dem_{i}_{j}.tif')]
        def spot(k):    # 2 m elevation of one place
            x, z, r = SITES[k]; (a, b), (c, d) = lonlat(x - r - 20, z + r + 20), lonlat(x + r + 20, z - r - 20)
            save(f'dem_{k}.tif', get(DEM, dict(bbox=f'{a},{b},{c},{d}', bboxSR=4326, imageSR=4326, size=f'{r + 20},{r + 20}', format='tiff', pixelType='F32', interpolation='RSP_BilinearInterpolation', f='image'), tries=8))
        todo += [jobs.submit(spot, k) for k in SITES if want(f'dem_{k}.tif')]
        def maps():   # one after the other: Overpass allows two at a time per address
            if want('osm_build.json'): osm('osm_build', f'wr[building]({b});wr["building:part"]({b})')
            if want('osm_land.json'):
                osm('osm_land', f'wr[leisure~"^(park|garden|golf_course|pitch|nature_reserve)$"]({b});wr[landuse~"^(grass|forest|cemetery|meadow|recreation_ground)$"]({b});'
                    f'wr[natural~"^(water|wood|wetland|scrub|sand|coastline)$"]({b});wr[place=island]({b});wr[aeroway]({b});wr[water]({b})')
            if want('osm_trees.json'): osm('osm_trees', 'node[natural=tree](38.8945,-77.0390,38.8990,-77.0340);node[natural=tree](38.8855,-77.0145,38.8930,-77.0040)')   # the city's trees leave out the White House and Capitol grounds
            if want('osm_near.json'):           # lamps, benches, poles, hedges and railings, at the four places only
                q = ''
                for x, z, r in SITES.values():
                    (w, s), (e, n) = lonlat(x - r, z + r), lonlat(x + r, z - r)
                    q += ''.join(f'{f}({s},{w},{n},{e});' for f in ('node[highway=street_lamp]', 'node[amenity]', 'nwr[barrier]', 'nwr[man_made]', 'nwr[historic]', 'nwr[tourism]', 'node[natural]', 'nwr[leisure]', 'nwr[landuse]', 'way[highway=steps]', 'node[emergency]', 'nwr["building:part"]'))
                osm('osm_near', q.rstrip(';'))
            if want('osm_ways.json'): osm('osm_ways', f'way[highway]({b});way[railway~"^(rail|subway)$"]({b});way[man_made~"^(pier|breakwater|bridge)$"]({b})')
        todo.append(jobs.submit(maps))
        for t in todo: t.result()
    print('DONE', CACHE)


if __name__ == '__main__': main()
