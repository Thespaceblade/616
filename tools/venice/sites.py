"""The Venice set: the Grand Canal at the Rialto Bridge. Read by fetch.py and build.py.

A site is its own origin (metres, x east, z south, as K.ll in core/lib.js) and a box a few hundred metres across. The city is
flat and stands about a metre over the water, so there is no ground survey: y = 0 is the pavement and WATER the canal.
"""
import math

KZ = 110574
# at: the origin. bbox: S, W, N, E.
SITES = {'rialto': dict(at=(45.43800, 12.33590), bbox=(45.43560, 12.33180, 45.44080, 12.33960))}
WATER = -1.1


def kx(at): return math.cos(math.radians(at[0])) * 111320
def xz(at, lat, lon): return ((lon - at[1]) * kx(at), -(lat - at[0]) * KZ)
