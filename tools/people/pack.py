#!/usr/bin/env python3
"""Packs the human body of core/people.js from the MakeHuman assets (CC0): the mesh, its skeleton and weights, the shapes that vary it,
the expressions, and coarser versions of the mesh for figures farther off.

  git clone --depth 1 https://github.com/makehumancommunity/makehuman.git .cache/makehuman/src      (once; about 40 MB of it is used)
  python3 tools/people/pack.py          writes data/people/human.bin (gzip) and prints what is in it

Only numbers are read: base.obj, *.target, default.mhskel, default_weights.mhw. Needs numpy.
Layout: u32 length of the JSON head, the head, then int16 or uint8 arrays with their low bytes first and their high bytes after (they pack better).
Positions and shapes are in 1/20 mm. Left and right halves of a face or limb shape are packed as one.
"""
import gzip, heapq, json, struct, sys, zlib
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]; SRC = ROOT / '.cache/makehuman/src/makehuman/data'; OUT = ROOT / 'data/people/human.bin'
STEP = 2000                      # per MakeHuman unit (10 cm): 0.05 mm
FACE = 'nose chin cheek ears eyes eyebrows forehead head mouth neck'.split()
LIMB = ['foot-scale', 'hand-fingers-diameter', 'hand-fingers-distance', 'hand-fingers-length', 'hand-scale', 'upperarm-shoulder-muscle', 'lowerarm-muscle', 'upperarm-muscle', 'lowerleg-muscle', 'upperleg-muscle']
WHOLE = ['caucasian-male-young', 'caucasian-female-young'] + ['universal-male-young-' + s for s in ('averagemuscle-averageweight', 'maxmuscle-averageweight', 'maxmuscle-maxweight', 'maxmuscle-minweight', 'averagemuscle-maxweight', 'averagemuscle-minweight', 'minmuscle-averageweight')] + ['universal-female-young-averagemuscle-averageweight', 'universal-female-young-averagemuscle-minweight', 'universal-female-young-maxmuscle-averageweight']
HEADS = ['african-male-young', 'african-female-young', 'asian-male-young', 'asian-female-young', 'caucasian-male-old', 'caucasian-female-old', 'african-male-old', 'caucasian-male-child', 'caucasian-female-child', 'universal-male-old-averagemuscle-averageweight', 'universal-female-old-averagemuscle-averageweight', 'universal-male-child-averagemuscle-averageweight', 'universal-female-child-averagemuscle-averageweight', 'universal-male-old-averagemuscle-maxweight']

def obj():
    V, UV, F, g = [], [], {}, None
    for l in open(SRC / '3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': UV.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f': F.setdefault(g, []).append([[int(x) - 1 for x in q.split('/')[:2]] for q in p[1:]])
    return np.array(V), np.array(UV), F

def target(path):
    ids, d = [], []
    for l in open(path):
        p = l.split()
        if len(p) == 4 and not l.startswith('#'): ids.append(int(p[0])); d.append([float(x) for x in p[1:]])
    return np.array(ids, int), np.array(d).reshape(-1, 3)

V, UV, F = obj(); N0 = len(V)
skel = json.load(open(SRC / 'rigs/default.mhskel')); W = json.load(open(SRC / 'rigs/default_weights.mhw'))['weights']

# Bones: the face's own are folded into the head or the jaw (expressions are shapes here), the rest are kept.
KEEP = [b for b in skel['bones'] if b.split('.')[0].rstrip('0123456789-') in ('root', 'pelvis', 'spine', 'neck', 'head', 'jaw', 'clavicle', 'shoulder', 'upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger', 'upperleg', 'lowerleg', 'foot', 'toe', 'finger1', 'toe1')]
def home(b):
    while b not in KEEP: b = {'breast.L': 'spine02', 'breast.R': 'spine02'}.get(b) or skel['bones'][b]['parent']
    return b
order = []
def walk(b):
    if b in KEEP and b not in order:
        p = skel['bones'][b]['parent']
        if p: walk(home(p))
        order.append(b)
for b in KEEP: walk(b)
bones = [[b, order.index(home(skel['bones'][b]['parent'])) if skel['bones'][b]['parent'] else -1] for b in order]

# The parts of the mesh. Joints are single points: the middle of the little box of vertices MakeHuman puts there.
parts = {'body': 'body', 'eyeL': 'helper-l-eye', 'eyeR': 'helper-r-eye', 'teethU': 'helper-upper-teeth', 'teethL': 'helper-lower-teeth', 'lashL2': 'helper-l-eyelashes-2', 'lashL1': 'helper-l-eyelashes-1', 'lashR2': 'helper-r-eyelashes-2', 'lashR1': 'helper-r-eyelashes-1', 'tongue': 'helper-tongue'}
used = sorted({c[0] for g in parts.values() for f in F[g] for c in f}); where = {v: i for i, v in enumerate(used)}; n = len(used)
joints = {}
for b in order:
    for e in ('head', 'tail'): joints[f'{b}/{e}'] = skel['joints'][skel['bones'][b][e]]
names = list(joints); J = np.zeros((len(names), N0)); 
for i, k in enumerate(names): J[i, joints[k]] = 1 / len(joints[k])
P = np.vstack([V[used], J @ V]); total = len(P)
print(n, 'vertices,', len(names), 'joints,', len(bones), 'bones')

# Weights: four a vertex, in 255ths.
w = np.zeros((n, len(order)))
for b, L in W.items():
    if b not in skel['bones']: continue
    k = order.index(home(b))
    for v, x in L:
        if v in where: w[where[v], k] += x
hd = order.index('head'); jw = order.index('jaw')
for i in range(n):
    if w[i].sum() < 1e-6: w[i, jw if used[i] in {c[0] for f in F['helper-lower-teeth'] + F['helper-tongue'] for c in f} else hd] = 1
top = np.argsort(-w, 1)[:, :4]; tw = np.take_along_axis(w, top, 1); tw /= tw.sum(1, keepdims=True); tw = np.floor(tw * 255 + .5).astype(int); tw[:, 0] += 255 - tw.sum(1)

# Corners: one for each pair of a vertex and a place on the sheet.
corner, corners = {}, []
def at(c):
    k = (where[c[0]], c[1])
    if k not in corner: corner[k] = len(corners); corners.append(k)
    return corner[k]
faces = {p: [[at(c) for c in f] for f in F[g]] for p, g in parts.items()}

# ---------------------------------------------------------------- coarser meshes: vertices are taken away, never moved, so every shape still fits them
def coarser(quads, goals, weigh):
    """goals: how many triangles to stop at; weigh: how much a vertex's error counts. Yields the corners of the triangles at each goal."""
    vert = [c[0] for c in corners]; T = [t for q in quads for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))]; T = {i: list(t) for i, t in enumerate(T)}
    of, Q = {}, {}
    def plane(a, b, c):
        m = np.cross(b - a, c - a); l = np.linalg.norm(m); m = m / (l or 1); return np.append(m, -m @ a), l
    for i, t in T.items():
        q, l = plane(*(P[vert[c]] for c in t)); K = np.outer(q, q) * l
        for c in t: of.setdefault(vert[c], set()).add(i); Q[vert[c]] = Q.get(vert[c], 0) + K * weigh[vert[c]]
    edges = {}
    for i, t in T.items():
        for a, b in ((0, 1), (1, 2), (2, 0)): edges.setdefault(tuple(sorted((vert[t[a]], vert[t[b]]))), []).append((i, frozenset((t[a], t[b]))))
    for (a, b), L in edges.items():      # open edges and seams of the sheet hold their line
        if len(L) == 1 or len({x[1] for x in L}) > 1:
            t = T[L[0][0]]; m, _ = plane(*(P[vert[c]] for c in t)); d = P[b] - P[a]; s = np.cross(d, m[:3]); s /= np.linalg.norm(s) or 1; q = np.append(s, -s @ P[a]); K = np.outer(q, q) * (d @ d) * 4
            for v in (a, b): Q[v] = Q[v] + K * weigh[v]
    near = lambda u: {vert[c] for i in of[u] for c in T[i]} - {u}
    stamp = {v: 0 for v in of}; heap = []
    def push(u):
        for v in near(u):
            h = np.append(P[v], 1); heapq.heappush(heap, (float(h @ (Q[u] + Q[v]) @ h) + 1e-7 * float((P[u] - P[v]) @ (P[u] - P[v])), u, v, stamp[u], stamp[v]))
    for u in of: push(u)
    goals = sorted(goals, reverse=True)
    while heap and goals:
        e, u, v, su, sv = heapq.heappop(heap)
        if u not in of or v not in of or stamp[u] != su or stamp[v] != sv: continue
        both = of[u] & of[v]
        if not both: continue
        go = {}
        for i in both:
            t = T[i]; cu = next(c for c in t if vert[c] == u); go[cu] = next(c for c in t if vert[c] == v)
        if any(c not in go for i in of[u] for c in T[i] if vert[c] == u): continue
        if len(near(u) & near(v)) > len(both): continue           # would pinch the surface
        bad = False
        for i in of[u] - both:
            t = [vert[c] for c in T[i]]; m0, l0 = plane(*(P[x] for x in t)); m1, l1 = plane(*(P[v if x == u else x] for x in t))
            if l1 < 1e-7 or m0[:3] @ m1[:3] < .25: bad = True; break
        if bad: continue
        for i in both:
            for c in T[i]: of[vert[c]].discard(i)
            del T[i]
        for i in of[u]:
            T[i] = [go.get(c, c) if vert[c] == u else c for c in T[i]]; of[v].add(i)
        del of[u]; Q[v] = Q[v] + Q[u]; stamp[v] += 1
        for x in near(v): stamp[x] += 1
        for x in near(v) | {v}: push(x)
        while goals and len(T) <= goals[0]: yield goals.pop(0), [c for t in T.values() for c in t]
main = np.array([order[k] for k in np.argmax(w, 1)]); wt = np.ones(total)
for i, b in enumerate(main):
    s = b.split('.')[0]; wt[i] = 26 if s in ('head', 'jaw') else 7 if s.startswith(('finger', 'metacarpal', 'wrist')) else 3 if s.startswith(('toe', 'foot', 'neck')) else 1
levels = dict(coarser(faces['body'], [7200, 2200, 700], wt)); print({k: len(v) // 3 for k, v in levels.items()})

# ---------------------------------------------------------------- shapes
shapes = {}
def add(name, files, only=None):
    d = np.zeros((N0, 3))
    for f in files: i, x = target(f); np.add.at(d, i, x)
    p = np.vstack([d[used], J @ d]); q = np.round(p * STEP).astype(int)
    if only is not None: q[:n][~only] = 0
    ids = np.flatnonzero(np.abs(q).max(1) > 1)
    if len(ids): shapes[name] = (ids, q[ids])
upper = np.array([b.split('.')[0].rstrip('0123456789') in ('head', 'jaw', 'neck') for b in main])
T0 = SRC / 'targets'
for d in FACE:
    for f in sorted((T0 / d).glob('*.target')):
        s = f.stem
        if s.startswith('r-'): continue
        add(s[2:] if s.startswith('l-') else s, [f, f.with_name('r-' + s[2:] + '.target')] if s.startswith('l-') else [f])
for s in LIMB:
    for k in ('decr', 'incr'): add(f'{s}-{k}', [T0 / f'armslegs/{h}-{s}-{k}.target' for h in 'lr'])
for f in sorted((T0 / 'expression/units/caucasian').glob('*.target')): add('x-' + f.stem, [f])
for s in WHOLE: add(s, [T0 / f'macrodetails/{s}.target'])
for s in HEADS: add(s, [T0 / f'macrodetails/{s}.target'], upper)

# ---------------------------------------------------------------- out
head, blob = {'step': STEP, 'bones': bones, 'joints': names, 'n': n, 'arrays': {}, 'shapes': {}}, bytearray()
def put(a, kind='h'):
    a = np.asarray(a); o = len(blob); b = a.astype('<i2' if kind == 'h' else '<u2' if kind == 'H' else 'u1').tobytes()
    if kind != 'B': b = b[0::2] + b[1::2]
    blob.extend(b); return [o, int(a.size), kind]
steps = lambda a: np.diff(np.asarray(a), prepend=0)      # differences are small numbers, and pack well
C = np.array(corners); A = head['arrays']
A['position'] = put(np.round(P * STEP).T); A['bone'] = put(top.T, 'B'); A['weight'] = put(tw.T, 'B')
A['corner'] = put(steps(C[:, 0])); A['uv'] = put(np.round(UV[C[:, 1]] * 32000).T)
for p, f in faces.items(): A['faces/' + p] = put(steps(np.array(f).ravel()))
for k, L in levels.items(): A[f'level/{k}'] = put(steps(L))
for k, (i, q) in shapes.items(): head['shapes'][k] = [put(steps(i)), put(q.T)]
h = json.dumps(head, separators=(',', ':')).encode(); raw = struct.pack('<I', len(h)) + h + bytes(blob)
OUT.parent.mkdir(parents=True, exist_ok=True); OUT.write_bytes(gzip.compress(raw, 9, mtime=0)); print(len(shapes), 'shapes,', len(corners), 'corners,', len(raw) >> 10, 'KB,', OUT.stat().st_size >> 10, 'KB packed')
