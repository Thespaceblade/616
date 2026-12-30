"""The Monaco set: one place, the harbour front between the Tabac corner and the swimming pool. Read by fetch.py and build.py.

Metres from the origin, x east and z south, as K.ll in core/lib.js; y = 0 is the ground datum. near is the box with everything
in it, wide the box whose buildings stand behind it, far the box of bare hills.
"""
import math

AT = (43.73560, 7.42270)                       # on the quay, between Tabac and the pool
NEAR = (43.73130, 7.41700, 43.74010, 7.42850)  # S, W, N, E
WIDE = (43.72650, 7.40900, 43.74700, 7.43700)
FAR = (43.70000, 7.36500, 43.77500, 7.48000)
SEA = 0.0                                      # the harbour, as the ground tiles have it
KZ = 110574
KX = math.cos(math.radians(AT[0])) * 111320


def xz(lat, lon): return (lon - AT[1]) * KX, -(lat - AT[0]) * KZ
def latlon(x, z): return AT[0] - z / KZ, AT[1] + x / KX
