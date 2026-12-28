#!/usr/bin/env python3
"""Leipzig/Halle Airport from OpenStreetMap contributors (ODbL) -> data/s/leipzig.json, read by scenes/leipzig.js

  python3 tools/scene-data/leipzig_osm.py [--fetch] [--cache DIR]      default cache .cache-osm/leipzig

Metres from the scene's origin on Apron 1 (x east, z south), stored as whole decimetres in flat rings and lines:
  b       buildings       [part, height dm, height known (1) or judged (0), ring]
          part: pier, terminal, mall, central, parking, gat, tower, hangar, roof, or '' for the rest
  apron   concrete aprons: rings            runway  [width dm, line]        taxi  taxiway centre lines
  stand   aircraft lead-in lines            road    [class, line]           rail  lines
  wood    woods and forest: rings
Outlines and lines are the survey's. OSM gives few heights here: those marked 0 are judged in HEIGHTS below.
"""
import json, math, os, sys, urllib.parse, urllib.request

AT = (51.41856, 12.22113)                    # Apron 1, about 75 m south of the pier
KX, KZ = math.cos(math.radians(AT[0])) * 111320, 110574
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
NEAR, WIDE, FAR = '51.405,12.185,51.436,12.265', '51.398,12.165,51.440,12.285', '51.375,12.13,51.465,12.32'
QUERY = f'''[out:json][timeout:150];(
way["building"]({NEAR});way["aeroway"~"apron|runway|taxiway|parking_position|terminal|hangar|tower"]({WIDE});
way["railway"="rail"]({WIDE});way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|service)"]({NEAR});
way["landuse"="forest"]({FAR});way["natural"="wood"]({FAR}););out body geom;'''
# Known by name: which part of the airport, and a height in metres where the survey has none (mall and central terminal: Structurae; the rest judged).
PARTS = {'Flugsteig': ('pier', 10.5), 'Terminal B': ('terminal', 19), 'Mall': ('mall', 19), 'Zentralterminal': ('central', 26),
         'Parkhaus Flughafen': ('parking', 17), 'GAT': ('gat', 9), 'DFS Tower': ('tower', 60), 'Campanile Hotel': ('', 17),
         'Gepäckhalle': ('', 11), 'ehem. Terminal C bzw. ehem. Gateway LEJ der DHL': ('', 12)}
HEIGHTS = {'house': 7, 'detached': 7, 'garage': 3, 'garages': 4, 'cabin': 3, 'roof': 5, 'office': 12, 'hangar': 16, 'warehouse': 11, 'service': 4, 'hotel': 17}


def fetch(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for i in range(6):
        try:
            r = urllib.request.Request(SERVERS[i % 2], urllib.parse.urlencode({'data': QUERY}).encode(), {'User-Agent': 'district-builder/1.0'})
            raw = urllib.request.urlopen(r, timeout=200).read(); json.loads(raw); open(path, 'wb').write(raw); return
        except Exception as e: print('retry', e)
    sys.exit('could not fetch')


def simple(p, tol):
    """Douglas-Peucker."""
    if len(p) < 3: return p
    (ax, az), (bx, bz) = p[0], p[-1]; L = math.hypot(bx - ax, bz - az); best, at = 0, 0
    for i in range(1, len(p) - 1):
        x, z = p[i]; d = abs((bx - ax) * (az - z) - (ax - x) * (bz - az)) / L if L else math.hypot(x - ax, z - az)
        if d > best: best, at = d, i
    return simple(p[:at + 1], tol)[:-1] + simple(p[at:], tol) if best > tol else [p[0], p[-1]]


def main():
    a = sys.argv; cache = a[a.index('--cache') + 1] if '--cache' in a else os.path.join(ROOT, '.cache-osm/leipzig')
    path = os.path.join(cache, 'leipzig.json')
    if '--fetch' in a: fetch(path)
    out = {'src': 'OpenStreetMap contributors (ODbL)', 'at': AT, 'b': [], 'apron': [], 'runway': [], 'taxi': [], 'stand': [], 'road': [], 'rail': [], 'wood': []}
    for w in json.load(open(path))['elements']:
        if w['type'] != 'way' or not w.get('geometry'): continue
        t = w.get('tags', {}); g = [((p['lon'] - AT[1]) * KX, -(p['lat'] - AT[0]) * KZ) for p in w['geometry']]
        closed = len(g) > 3 and g[0] == g[-1]; far = min(math.hypot(*p) for p in g)
        ring = lambda tol: [round(v * 10) for p in simple(g, tol)[:-1] for v in p]
        line = lambda tol: [round(v * 10) for p in simple(g, tol) for v in p]
        air = t.get('aeroway')
        if 'building' in t or air in ('terminal', 'hangar', 'tower'):
            area = abs(sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(g, g[1:]))) / 2
            if not closed or area < (12 if far < 400 else 60) or far > 2600: continue
            part, judged = PARTS.get(t.get('name'), ('hangar' if t.get('building') == 'hangar' else 'roof' if t.get('building') == 'roof' else '', None))
            try: h = float(str(t['height']).split()[0])
            except (KeyError, ValueError): h = 0
            try: lv = float(t['building:levels'])
            except (KeyError, ValueError): lv = 0
            r = ring(.15 if far < 700 else .6)
            if len(r) >= 6: out['b'].append([part, round(10 * (h or judged or (lv * 3.4 + 1 if lv else HEIGHTS.get(t['building'], 7 if area < 400 else 10)))), int(h > 0), r])
        elif air == 'apron' and closed: out['apron'].append(ring(.3))
        elif air == 'runway': out['runway'].append([round(float(t.get('width', 45)) * 10), line(.5)])
        elif air == 'taxiway' and not closed: out['taxi'].append(line(.25))
        elif air == 'parking_position' and far < 1500: out['stand'].append(line(.2))
        elif 'highway' in t and far < 1900 and not t.get('tunnel'): out['road'].append([t['highway'].replace('_link', ''), line(.5)])
        elif 'railway' in t and not t.get('tunnel'): out['rail'].append(line(.8))
        elif (t.get('landuse') == 'forest' or t.get('natural') == 'wood') and closed and len(ring(6)) >= 6: out['wood'].append(ring(6))
    dst = os.path.join(ROOT, 'data/s/leipzig.json')
    json.dump(out, open(dst, 'w'), separators=(',', ':'))
    print(dst, os.path.getsize(dst) // 1024, 'KB', {k: len(v) for k, v in out.items() if isinstance(v, list)})


main()
