"""The Inglewood set: Randy's Donuts, 805 West Manchester Boulevard, at La Cienega Boulevard. Read by fetch.py, survey.py and build.py.

One origin (metres, x east, z south, as K.ll in core/lib.js), beside the middle of the stand. y = 0 is the parking lot there, DATUM metres
above NAVD 88. Round it are three squares, each coarser than the one inside it.
"""
import math

KZ = 110574
AT = (33.96180, -118.37037)
DATUM = 31.46
NEAR = dict(half=170, cell=2.5)         # the junction: ground a point every 2.5 m
MID = dict(half=1500, cell=20)         # streets and outlines of buildings
FAR = dict(half=15000, cell=300)       # the basin and the hills round it
LIDAR = 330                            # half the width of the square of laser survey points that trees, poles and the donut are read from
KX = math.cos(math.radians(AT[0])) * 111320


def xz(lat, lon): return ((lon - AT[1]) * KX, -(lat - AT[0]) * KZ)
def latlon(x, z): return (AT[0] - z / KZ, AT[1] + x / KX)
def bbox(half): return (AT[0] - half / KZ, AT[1] - half / KX, AT[0] + half / KZ, AT[1] + half / KX)      # S, W, N, E
