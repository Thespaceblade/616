"""The London set: its frame, its three sites and the light layer between them. Read by fetch.py and build.py.

Everything London is kept in one frame of metres about ORIGIN (x east, z south), the same projection as K.ll in
core/lib.js, so that the sites, the river and the skyline all fit together. A second city needs only its own
ORIGIN and sites: nothing here or in the two scripts knows about New York.
"""
import math

ORIGIN = (51.5055, -0.0754)                    # the middle of Tower Bridge
KX, KZ = math.cos(math.radians(ORIGIN[0])) * 111320, 110574

# at: the site's own origin. bbox: S, W, N, E of the detailed area. datum: the ground height above Ordnance Datum
# that is y = 0 there. cell: metres between terrain heights.
SITES = {
    'greenwich': dict(at=(51.48290, -0.00600), bbox=(51.4752, -0.0185, 51.4885, 0.0065), datum=6.0, cell=10),
    'bridge': dict(at=(51.50550, -0.07540), bbox=(51.4998, -0.0890, 51.5112, -0.0620), datum=5.5, cell=10),
    'camden': dict(at=(51.54130, -0.14630), bbox=(51.5372, -0.1532, 51.5454, -0.1394), datum=27.0, cell=6),
}
# The light layer: the Thames from London Bridge to the Greenwich peninsula, and the buildings that make the skyline.
FAR = (51.4650, -0.1150, 51.5250, 0.0250)
WATER = 1.6                                    # the Thames as drawn, metres above Ordnance Datum: a tide well up the walls


def xz(lat, lon): return ((lon - ORIGIN[1]) * KX, -(lat - ORIGIN[0]) * KZ)
def latlon(x, z): return (ORIGIN[0] - z / KZ, ORIGIN[1] + x / KX)
