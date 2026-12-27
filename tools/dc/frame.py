"""The Washington, D.C. frame, shared by fetch.py and build.py.

Metres east (x) and south (z) of the Washington Monument. D.C. is 330 km from City Hall, so it has its own
frame and its own data file; nothing here touches New York's tiles (tools/city/).
"""
import os
from pathlib import Path

LAT0, LON0 = 38.889484, -77.035242           # the Monument
KX, KZ = 86761.0, 111013.0                   # metres per degree at this latitude (WGS 84)
# Georgetown and Rosslyn to the Capitol, downtown to Hains Point and the airport's north end.
S, W, N, E = 38.846, -77.084, 38.914, -77.000
ROOT = Path(__file__).resolve().parents[2]
CACHE = Path(os.environ.get('DCWORK', ROOT / '.cache' / 'dc'))   # downloads: never in git
OUT = ROOT / 'data' / 's' / 'dc.bin'


def xz(lon, lat): return (lon - LON0) * KX, -(lat - LAT0) * KZ


BOX = (*xz(W, N), *xz(E, S))                 # x0, z0, x1, z1
