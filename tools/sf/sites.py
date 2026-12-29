"""The San Francisco set: three places, each a small set of its own. Read by fetch.py and build.py.

A site is its own origin (metres, x east, z south, as K.ll in core/lib.js) and a box a few hundred metres across. Past the box
stand the same city's real hills and building masses, coarsely (CITY), from the same sources. Another place needs only
another entry here and a view in scenes/sf.js.
"""
import math

KZ = 110574
# at: the origin. bbox: S, W, N, E. cell: metres between the ground heights kept. round: S, W, N, E of the plain real
# buildings kept beyond the box, further out on the side each view looks.
SITES = {
    'california': dict(at=(37.79195, -122.40925), bbox=(37.79075, -122.41130, 37.79345, -122.40440), cell=2, round=(37.7865, -122.4150, 37.7990, -122.3935)),
    'lombard': dict(at=(37.80210, -122.41860), bbox=(37.80085, -122.42060, 37.80335, -122.41640), cell=2, round=(37.7970, -122.4235, 37.8070, -122.4020)),
    'buenavista': dict(at=(37.76695, -122.44393), bbox=(37.76565, -122.44560, 37.76825, -122.44215), cell=2, round=(37.7610, -122.4560, 37.7740, -122.4405)),
}
# the city round them: S, W, N, E, metres between heights
CITY = dict(bbox=(37.7530, -122.4700, 37.8130, -122.3860), cell=50)


def kx(at): return math.cos(math.radians(at[0])) * 111320
def xz(at, lat, lon): return ((lon - at[1]) * kx(at), -(lat - at[0]) * KZ)
def latlon(at, x, z): return (at[0] - z / KZ, at[1] + x / kx(at))
