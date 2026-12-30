"""The Culver University set: the University of Toronto's St George campus round the Front Campus lawn. Read by fetch.py and build.py.

Metres from the origin, x east and z south, as K.ll in core/lib.js; y = 0 is the level of the lawn. near is the box with everything
in it, wide the box whose buildings stand behind it. then is the day the open map is read as of: before the Front Campus was dug up
and laid out anew (2019 to 2023), so King's College Circle is still the ring road with the lawn inside it, as when the film was shot.
"""
import math

AT = (43.66150, -79.39560)                      # a point on the Front Campus lawn, west of its middle
NEAR = (43.65850, -79.40060, 43.66480, -79.39080)  # S, W, N, E
WIDE = (43.64500, -79.42000, 43.68000, -79.37000)
THEN = '2014-06-01T00:00:00Z'
KZ = 110574
KX = math.cos(math.radians(AT[0])) * 111320


def xz(lat, lon): return (lon - AT[1]) * KX, -(lat - AT[0]) * KZ
def latlon(x, z): return AT[0] - z / KZ, AT[1] + x / KX
