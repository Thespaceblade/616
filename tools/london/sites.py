"""The London set: three places, each a small set of its own. Read by fetch.py and build.py.

A site is its own origin (metres, x east, z south, as K.ll in core/lib.js) and a box a few hundred metres across: what a
camera there sees up close. Nothing ties one site to another; what lies beyond a box is a plain backdrop kept in
scenes/london.js. Another place needs only another entry here.
"""
import math

KZ = 110574
# at: the origin. bbox: S, W, N, E. datum: the ground height above Ordnance Datum that is y = 0. cell: metres between heights.
SITES = {
    'greenwich': dict(at=(51.48290, -0.00600), bbox=(51.48064, -0.01035, 51.48500, -0.00167), datum=6.0, cell=6),
    'bridge': dict(at=(51.50550, -0.07540), bbox=(51.50306, -0.08040, 51.50850, -0.07150), datum=5.5, cell=6),
    'camden': dict(at=(51.54130, -0.14630), bbox=(51.54003, -0.14861, 51.54239, -0.14283), datum=27.0, cell=4),
}
WATER = 1.6                                    # the Thames as drawn, metres above Ordnance Datum: a tide well up the walls


def kx(at): return math.cos(math.radians(at[0])) * 111320
def xz(at, lat, lon): return ((lon - at[1]) * kx(at), -(lat - at[0]) * KZ)
def latlon(at, x, z): return (at[0] - z / KZ, at[1] + x / kx(at))
