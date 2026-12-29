# 필름용 집: 모델링, 재질, 빛, 카메라 길. blender -b -P house.py -- <ph> <out> <mode> [frames...]
import bpy, sys, math, random, json, os, glob
import numpy as np
from mathutils import Vector, Matrix, noise
from bpy_extras.object_utils import world_to_camera_view

A = sys.argv[sys.argv.index('--') + 1:]
PH, OUT, MODE = A[0], A[1], A[2]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection

# ── 재질 ──────────────────────────────────────────────
def inp(b, k, v):
    b.inputs[k].default_value = v

def mat(name, color=(.8, .8, .8), rough=.6, metal=0, emit=None, power=0, bump=0, bscale=40):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    inp(b, 'Base Color', (*color, 1)); inp(b, 'Roughness', rough); inp(b, 'Metallic', metal)
    if emit: inp(b, 'Emission Color', (*emit, 1)); inp(b, 'Emission Strength', power)
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bscale
        c = n.new('ShaderNodeTexCoord'); u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump
        l.new(c.outputs['Object'], t.inputs['Vector']); l.new(t.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    return m

def hexc(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def pbr(tex, size=2.0, tint=None, mixf=0, bright=1, sat=1, proj='BOX', rot=(0, 0, 0), nstr=.7, rough=None):
    m = bpy.data.materials.new(tex); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    c = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1 / size,) * 3; mp.inputs['Rotation'].default_value = rot
    l.new(c.outputs['Object'], mp.inputs['Vector'])
    def im(s, cs):
        i = n.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{PH}/t/{tex}_{s}.jpg'); i.image.colorspace_settings.name = cs
        i.projection = proj; i.projection_blend = .1; l.new(mp.outputs['Vector'], i.inputs['Vector']); return i
    d = im('d', 'sRGB'); out = d.outputs['Color']
    if tint:
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs['Factor'].default_value = mixf; x.inputs[7].default_value = (*tint, 1)
        l.new(out, x.inputs[6]); out = x.outputs[2]
    if bright != 1 or sat != 1:
        h = n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = bright; l.new(out, h.inputs['Color']); out = h.outputs['Color']
    l.new(out, b.inputs['Base Color'])
    if rough is None: l.new(im('r', 'Non-Color').outputs['Color'], b.inputs['Roughness'])
    else: inp(b, 'Roughness', rough)
    nm = n.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = nstr
    l.new(im('n', 'Non-Color').outputs['Color'], nm.inputs['Color']); l.new(nm.outputs['Normal'], b.inputs['Normal'])
    return m

def image_screen(name, path, power):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    i = n.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(path)
    inp(b, 'Base Color', (0, 0, 0, 1)); inp(b, 'Roughness', .25)
    l.new(i.outputs['Color'], b.inputs['Emission Color']); inp(b, 'Emission Strength', power)
    return m

MOSS, FOREST = hexc('#97BC62'), hexc('#2C5F2D')
STUCCO = pbr('white_stucco', 2.4, (.9, .87, .8), .75, 1, nstr=.35)
CEDAR = pbr('oak_veneer_01', 1.7, (.4, .2, .08), .6, .95, 1, nstr=.35, rough=.6)
CONC = mat('conc', (.23, .24, .23), .9, bump=.35, bscale=55)
FLOOR = pbr('plank_flooring_03', 2.4, bright=1.1, nstr=.3)
DECK = pbr('oak_veneer_01', 2.1, (.33, .24, .16), .5, .85, .6, nstr=.4, rough=.7)
PAVE = pbr('concrete_pavers', 2.4, bright=1.15)
PEB = pbr('clean_pebbles', 1.6)
GRASS = pbr('leafy_grass', 2.6, (.075, .15, .03), .7, .95, proj='FLAT')
OAK = pbr('oak_veneer_01', 1.8, bright=1.05, nstr=.3)
BOARD = mat('board', (.86, .85, .81), .85)
METAL = mat('roofmetal', (.05, .058, .055), .42, .7)
DARK = mat('dark', (.018, .022, .02), .4, .4)
FRAME = mat('frame', (.03, .036, .033), .38, .5)
FOR = mat('forest', FOREST, .6)
WHITE = mat('white', (.82, .83, .82), .32)
STEEL = mat('steel', (.6, .6, .6), .3, 1)
FABRIC = mat('fabric', (.62, .58, .5), .95, bump=.25, bscale=260)
CUSH = mat('cushion', FOREST, .95, bump=.2, bscale=260)
RUG = mat('rug', (.68, .66, .6), 1, bump=.6, bscale=120)
BREAK = mat('break', hexc('#7fae3c'), .55)
INS = mat('insulation', hexc('#a9c877'), .95, bump=.9, bscale=28)
PIPE = mat('pipe', hexc('#97BC62'), .4)
LINE = mat('line', MOSS, .5, emit=MOSS, power=0)
RING = mat('ring', MOSS, .5, emit=MOSS, power=0)
LED = mat('led', MOSS, .4, emit=MOSS, power=1.5)
CMD = mat('cmd', MOSS, .5, emit=MOSS, power=0)

GLASS = bpy.data.materials.new('glass'); GLASS.use_nodes = True
def glass_nodes(m, tint, fac):
    n = m.node_tree.nodes; l = m.node_tree.links; n.clear()
    o = n.new('ShaderNodeOutputMaterial'); t = n.new('ShaderNodeBsdfTransparent'); g = n.new('ShaderNodeBsdfGlossy'); x = n.new('ShaderNodeMixShader'); f = n.new('ShaderNodeFresnel')
    t.inputs['Color'].default_value = (*tint, 1); g.inputs['Roughness'].default_value = .02; f.inputs['IOR'].default_value = 1.5
    ma = n.new('ShaderNodeMath'); ma.operation = 'MULTIPLY'; ma.inputs[1].default_value = fac; l.new(f.outputs[0], ma.inputs[0])
    l.new(ma.outputs[0], x.inputs[0]); l.new(t.outputs[0], x.inputs[1]); l.new(g.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs[0])
    m.surface_render_method = 'BLENDED'; m.use_transparent_shadow = True
glass_nodes(GLASS, (.9, .95, .92), .9)
PANE = mat('pane-edge', hexc('#5fa08a'), .1, emit=hexc('#5fa08a'), power=.25)

PV = mat('pv', (.008, .012, .024), .16)
def pv_nodes():
    n = PV.node_tree.nodes; l = PV.node_tree.links; b = n['Principled BSDF']
    c = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexBrick'); mp = n.new('ShaderNodeMapping')
    t.offset = 0; t.inputs['Scale'].default_value = 1; t.inputs['Brick Width'].default_value = .165; t.inputs['Row Height'].default_value = .165; t.inputs['Mortar Size'].default_value = .004
    t.inputs['Color1'].default_value = (.007, .012, .03, 1); t.inputs['Color2'].default_value = (.009, .016, .038, 1); t.inputs['Mortar'].default_value = (.22, .25, .28, 1)
    l.new(c.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], t.inputs['Vector']); l.new(t.outputs['Color'], b.inputs['Base Color'])
pv_nodes()

# ── 모양 도우미 ─────────────────────────────────────────
def mesh(name, verts, faces, m, bevel=0, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new(name, me); col.objects.link(o); me.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
        o.modifiers.new('w', 'WEIGHTED_NORMAL')
        for f in me.polygons: f.use_smooth = True
    if smooth:
        for f in me.polygons: f.use_smooth = True
    return o

def box(x0, y0, z0, x1, y1, z1, m, bevel=0, name='box'):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    return mesh(name, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bevel)

def prism(poly, x0, x1, m, name='prism'):
    k = len(poly)
    v = [(x0, *q) for q in poly] + [(x1, *q) for q in poly]
    f = [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]
    o = mesh(name, v, f, m)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=[q for q in bm.faces if len(q.verts) > 4]); bm.to_mesh(o.data); bm.free()
    return o

def cyl(p, r, h, m, axis='Z', seg=40, name='cyl', r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=h, location=p)
    o = bpy.context.object; o.name = name
    if axis == 'X': o.rotation_euler = (0, math.pi / 2, 0)
    if axis == 'Y': o.rotation_euler = (math.pi / 2, 0, 0)
    o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth = len(f.vertices) == 4
    return o

def torus(p, R, r, m, axis='Z'):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=56, minor_segments=10, location=p)
    o = bpy.context.object
    if axis == 'Y': o.rotation_euler = (math.pi / 2, 0, 0)
    if axis == 'X': o.rotation_euler = (0, math.pi / 2, 0)
    o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth = True
    return o

def tube(pts, r, m, name='tube', fillet=.12):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True
    P = [Vector(q) for q in pts]; out = [P[0]]
    for i in range(1, len(P) - 1):
        a = (P[i - 1] - P[i]); b = (P[i + 1] - P[i]); k = min(fillet, a.length / 2, b.length / 2)
        s, e = P[i] + a.normalized() * k, P[i] + b.normalized() * k
        out += [s.lerp(P[i], t).lerp(P[i].lerp(e, t), t) for t in (0, .25, .5, .75, 1)]
    out.append(P[-1])
    sp = cu.splines.new('POLY'); sp.points.add(len(out) - 1)
    for q, w in zip(sp.points, out): q.co = (*w, 1)
    o = bpy.data.objects.new(name, cu); col.objects.link(o); cu.materials.append(m)
    return o

def grid_wall(a0, a1, z0, z1, holes, make):
    xs = sorted({a0, a1, *[h[0] for h in holes], *[h[1] for h in holes]}); zs = sorted({z0, z1, *[h[2] for h in holes], *[h[3] for h in holes]})
    xs = [x for x in xs if a0 <= x <= a1]; zs = [z for z in zs if z0 <= z <= z1]
    for zi in range(len(zs) - 1):
        run = None
        for xi in range(len(xs) - 1):
            cx, cz = (xs[xi] + xs[xi + 1]) / 2, (zs[zi] + zs[zi + 1]) / 2
            solid = not any(h[0] < cx < h[1] and h[2] < cz < h[3] for h in holes)
            if solid: run = (run[0], xs[xi + 1]) if run else (xs[xi], xs[xi + 1])
            if run and (not solid or xi == len(xs) - 2): make(run[0], zs[zi], run[1], zs[zi + 1]); run = None

# ── 집 (x 동쪽, y 북쪽, z 위). 동쪽 끝 x=12 는 단면으로 잘려 있다 ─────────────
L, D, RY, SE = 12.0, 8.0, 5.44, 6.1
SL = .529
ridge = SE + SL * RY; NE = ridge - SL * (D - RY)
rz = lambda y: ridge - SL * abs(y - RY)
T1, T2, T3 = .2, .44, .47   # 구조체, 단열 끝, 마감 끝
G = -.5                    # 마당 높이

HOLES = [(1.2, 7.2, 0, 2.7), (10.1, 12.0, .45, 2.5), (1.2, 3.2, 4.1, 5.45), (4.4, 6.4, 4.1, 5.45), (7.6, 9.4, 4.1, 5.45)]
def south(y0, y1, z0, z1, m): grid_wall(0, L, z0, z1, HOLES, lambda a, b, c, d: box(a, y0, b, c, y1, d, m, name='south'))
south(0, T1, G, SE + .1, CONC); south(-.03, 0, G + .12, SE - .02, STUCCO)
for z0, z1 in ((0, 3.0), (3.25, SE - .18)): south(T1, T2, z0, z1, INS); south(T2, T3, z0, z1, BOARD)
south(T1, T3, SE - .18, SE - .05, INS)

def roofpoly(d0, d1, y0, y1): return [(y0, rz(y0) + d1), (RY, ridge + d1), (y1, rz(y1) + d1), (y1, rz(y1) + d0), (RY, ridge + d0), (y0, rz(y0) + d0)]
prism(roofpoly(-.06, .17, -.95, D + .5), -.5, L, CONC, 'roof')
prism(roofpoly(.17, .22, -1.0, D + .55), -.55, L, METAL, 'roofskin')
prism(roofpoly(-.34, -.06, T1, D - T1), T1, L, INS, 'roofins'); prism(roofpoly(-.37, -.34, T2, D - T2), T2, L, BOARD, 'ceil2')
ang = math.atan(SL)
for i in range(29):
    x = -.5 + i * .45
    if x > L - .02: break
    prism(roofpoly(.22, .255, -1.0, D + .55), x - .012, x + .012, METAL, 'seam')
prism([(-1.0, rz(-1.0) - .06), (-1.0, rz(-1.0) + .22), (-1.04, rz(-1.0) + .22), (-1.04, rz(-1.0) - .06)], -.55, L, METAL)

def gable(d, y0, y1, zb): return [(y0, zb), (y0, rz(y0) + d), (RY, ridge + d), (y1, rz(y1) + d), (y1, zb)]
prism(gable(-.06, 0, D, G), 0, T1, CONC, 'west'); prism(gable(-.07, 0, D, G + .12), -.03, 0, STUCCO, 'westskin')
prism(gable(-.34, T1, D - T1, 0), T1, T2, INS); prism(gable(-.37, T2, D - T2, 0), T2, T3, BOARD)
box(0, D - T1, G, L, D, NE - .06, CONC); box(-.03, D, G + .12, L, D + .03, NE - .06, STUCCO)
for z0, z1 in ((0, 3.0), (3.25, NE - .3)): box(T1, D - T2, z0, L, D - T1, z1, INS); box(T2, D - T3, z0, L, D - T2, z1, BOARD)

# 바닥: 기초판 / 단열 / 마감
box(0, 0, G - .3, L, D, -.3, CONC); box(T1, T1, -.3, L, D - T1, -.07, INS); box(T1, T1, -.07, L, D - T1, -.02, CONC); box(T1, T1, -.02, L, D - T1, -.004, DARK)
for i in range(43):
    y = T1 + i * .177
    if y + .175 > D - T1: break
    o = box(-(L - T1) / 2, 0, -.012, (L - T1) / 2, .1745, 0, OAK, .0015, 'plank'); o.location = ((L + T1) / 2, y, 0)
for i in range(18): cyl((L - .35, .8 + i * .37, -.045), .011, .75, PIPE, 'X', 12)
# 중간 바닥판과 열교 차단재
box(T1, T2, 3.0, L, D - T2, 3.25, CONC); box(T2, T2, 3.25, L, D - T2, 3.29, OAK)
for y0, y1 in ((T1, T2), (D - T2, D - T1)):
    box(T1, y0, 3.0, L + .004, y1, 3.25, BREAK, name='break')
    for z in (3.05, 3.2): cyl((L + .002, (y0 + y1) / 2, z), .011, .44, STEEL, 'Y', 12)
box(T3, T3, 2.985, L, D - T3, 3.0, BOARD)
# 칸막이
box(8.0, T3, 0, 8.12, D - T3, 2.985, BOARD); box(7.0, T3, 3.29, 7.12, D - T3, rz(T3) - .37, BOARD); prism([(T3, rz(T3) - .37), (RY, ridge - .37), (D - T3, rz(D - T3) - .37), (D - T3, 5.5), (T3, 5.5)], 7.0, 7.12, BOARD)

# ── 창 ────────────────────────────────────────────────
def panes(x0, x1, z0, z1, y, cut=False):
    for k, dy in enumerate((-.035, 0, .035)):
        box(x0, y + dy - .004, z0, x1, y + dy + .004, z1, PANE if cut else GLASS, name='glass') if not cut or True else None
def window(x0, x1, z0, z1, y=.12, f=.06, open_end=False, triple=False):
    box(x0, y - .06, z0, x1, y + .06, z0 + f, FRAME); box(x0, y - .06, z1 - f, x1, y + .06, z1, FRAME); box(x0, y - .06, z0, x0 + f, y + .06, z1, FRAME)
    if not open_end: box(x1 - f, y - .06, z0, x1, y + .06, z1, FRAME)
    if triple:
        for dy in (-.034, 0, .034):
            box(x0 + f, y + dy - .004, z0 + f, x1 - .006, y + dy + .004, z1 - f, GLASS, name='glass')
            box(x1 - .006, y + dy - .005, z0 + f, x1 + .006, y + dy + .005, z1 - f, PANE)
        for z in (z0 + f, z1 - f - .02): box(x0 + f, y - .028, z, x1 + .002, y + .028, z + .02, DARK)
    else: box(x0 + f, y - .004, z0 + f, x1 - (0 if open_end else f), y + .004, z1 - f, GLASS, name='glass')
for x0, x1, z0, z1 in HOLES[2:]: window(x0, x1, z0, z1)
window(10.1, 12, .45, 2.5, open_end=True, triple=True)
for i in range(3): window(1.2 + i * 1.5, 1.2 + (i + 1) * 1.5, 0, 2.7, .1, .05)
window(4.25, 5.75, 0, 2.7, .23, .05)        # 열어 둔 문짝: 옆 창 뒤로 밀려 있다
box(5.7, -.02, 0, 5.76, .3, 2.7, FRAME); box(7.14, -.02, 0, 7.2, .3, 2.7, FRAME); box(5.7, -.02, 2.64, 7.2, .3, 2.7, FRAME)
for x0, x1, z0, z1 in HOLES:   # 창 옆면 마감
    if z0: box(x0, .18, z0 - .02, x1, T3 + .02, z0, OAK)
    box(x0, .3, z1, x1, T3, z1 + .02, BOARD); box(x0 - .02, .3, z0, x0, T3, z1, BOARD)
    if x1 < L: box(x1, .3, z0, x1 + .02, T3, z1, BOARD)

# 나무 외장과 차양
box(7.2, -.045, G + .12, 10.1, -.03, 2.86, DARK); box(10.1, -.045, G + .12, L, -.03, .43, DARK)
for i in range(int(4.8 / .075)):
    x = 7.22 + i * .075
    o = box(-.026, -.09, 0, .026, -.045, 2.86 - G - .12 if x < 10.06 else .43 - G - .12, CEDAR, name='slat'); o.location = (x, 0, G + .12)
def louver(x0, x1, z, out, nb):
    for x in np.arange(x0, x1 + .01, (x1 - x0) / 4): box(x - .025, -out, z - .02, x + .025, 0, z + .1, FRAME)
    for i in range(nb):
        y = -.1 - i * (out - .16) / (nb - 1)
        o = box(x0, -.05, -.012, x1, .05, .012, CEDAR, name='louver'); o.location = (0, y, z + .04); o.rotation_euler = (math.radians(-32), 0, 0)
    box(x0 - .025, -out - .03, z - .02, x1 + .025, -out, z + .1, FRAME)
louver(1.1, 7.3, 2.82, 1.35, 13)
for x0, x1, z0, z1 in HOLES[2:]: louver(x0 - .05, x1 + .05, z1 + .06, .62, 6)
louver(10.05, 11.95, 2.58, .7, 7)

# ── 설비 ────────────────────────────────────────────────
# 처마 밑 나무 마감
prism([(-.95, rz(-.95) - .1), (-.03, rz(-.03) - .1), (-.03, rz(-.03) - .06), (-.95, rz(-.95) - .06)], -.5, L, CEDAR, 'soffit')
# 태양광
def on_roof(x, y, h): return (x, y, rz(y) + .22 + h)
pvs = []
for r in range(2):
    for c in range(6):
        x = 1.0 + c * 1.78; w, d = 1.72, 1.98
        yc = 1.05 + r * 2.12
        o = box(-w / 2, -d / 2, -.018, w / 2, d / 2, .018, PV, name='pv'); o.location = on_roof(x + w / 2 - .3, yc, .13); o.rotation_euler = (ang, 0, 0)
        f = box(-w / 2 - .012, -d / 2 - .012, -.024, w / 2 + .012, d / 2 + .012, .012, STEEL, name='pvf'); f.location = o.location; f.rotation_euler = o.rotation_euler
        pvs.append(o)

# 히트펌프 실외기
hx, hy, hz = 8.65, -.62, G + .14
box(hx - .62, hy - .3, G - .05, hx + .62, hy + .3, hz, CONC, .015)
box(hx - .54, hy - .2, hz + .03, hx + .54, hy + .2, hz + 1.33, WHITE, .03, 'hp')
fx, fz = hx - .1, hz + .69
cyl((fx, hy - .195, fz), .4, .03, DARK, 'Y', 64)
for R in (.4, .34, .28, .22, .16, .1): torus((fx, hy - .222, fz), R, .006 if R < .4 else .013, FRAME if R < .4 else WHITE, 'Y')
for k in range(5):
    o = mesh('blade', [(0, 0, .04), (.13, .02, .34), (-.1, -.01, .35), (-.05, 0, .06)], [(0, 1, 2, 3)], FRAME); o.location = (fx, hy - .205, fz); o.rotation_euler = (0, k * 2 * math.pi / 5, 0)
cyl((fx, hy - .22, fz), .06, .03, WHITE, 'Y')
box(hx + .39, hy - .215, hz + .2, hx + .45, hy - .2, hz + 1.1, LED, name='hpled')
tube([(hx + .54, hy + .05, hz + .35), (hx + .8, hy + .05, hz + .35), (hx + .8, 0, hz + .35)], .035, WHITE); tube([(hx + .54, hy + .05, hz + .22), (hx + .9, hy + .05, hz + .22), (hx + .9, 0, hz + .22)], .035, PIPE)

# 전열교환기와 덕트 (거실 천장 안쪽)
ex, ey = 4.9, 4.9
box(ex - .62, ey - .4, 2.44, ex + .62, ey + .4, 2.88, WHITE, .025, 'erv')
o = box(-.2, -.02, -.2, .2, .02, .2, INS, name='ervcore'); o.location = (ex, ey - .405, 2.66); o.rotation_euler = (0, math.pi / 4, 0)
for q in range(-5, 6):
    s = box(-.196, -.026, -.0035, .196, -.018, .0035, FOR); s.location = (ex + q * .024, ey - .405, 2.66 + q * .024); s.rotation_euler = (0, math.pi / 4, 0)
WARM = mat('ductwarm', (.78, .74, .66), .45)
tube([(ex + .62, ey - .2, 2.74), (7.3, ey - .2, 2.74), (7.3, 1.6, 2.74)], .085, PIPE, fillet=.25)
tube([(ex + .62, ey + .2, 2.74), (7.6, ey + .2, 2.74), (7.6, 7.6, 2.74)], .085, WARM, fillet=.25)
tube([(ex - .62, ey - .2, 2.74), (1.6, ey - .2, 2.74), (1.6, 2.0, 2.74)], .085, WARM, fillet=.25)
tube([(ex - .62, ey + .2, 2.74), (3.5, ey + .2, 2.74), (3.5, 7.6, 2.74)], .085, PIPE, fillet=.25)
cyl((7.3, 1.6, 2.68), .13, .14, WHITE); cyl((1.6, 2.0, 2.68), .13, .14, WHITE)

# ESS: 서쪽 벽
bx, by = -.03, 2.5
box(bx - .2, by - .42, .35, bx, by + .42, 1.6, WHITE, .035, 'ess')
for k in range(4): box(bx - .208, by - .26, .5 + k * .2, bx - .198, by - .14, .64 + k * .2, LED)
tube([(bx - .06, by + .2, 1.6), (bx - .06, by + .2, rz(by) - .2)], .018, STEEL)
box(-.75, by - .8, 2.3, 0, by + .8, 2.36, CEDAR); box(-.04, 4.2, G + .3, 0, 5.2, 2.2, CEDAR); box(-.09, 5.02, .9, -.04, 5.06, 1.25, DARK)

# ── AI: 센서, 데이터 선, 패널, 명령선 ─────────────────────────
SENS = [(2.6, 5.6, 2.985), (6.2, 2.9, 2.985), (2.0, 3.6, 2.985)]
for x, y, z in SENS:
    cyl((x, y, z - .025), .12, .05, WHITE); torus((x, y, z - .052), .085, .012, RING); cyl((x, y, z - .055), .022, .012, DARK)
box(6.55, 7.44, 1.45, 6.67, 7.53, 1.57, WHITE, .01); torus((6.61, 7.43, 1.51), .035, .005, RING, 'Y')
PX, PZ, WY = 3.9, 1.62, D - T3
def dline(pts, m=LINE, r=.0085, n='data'): return tube(pts, r, m, n, .06)
data = [dline([(2.6, 5.7, 2.975), (2.6, WY - .02, 2.975), (2.6, WY - .02, PZ + .12), (PX - .6, WY - .02, PZ + .12)]),
        dline([(6.2, 3.0, 2.975), (6.2, 6.6, 2.975), (5.4, WY - .02, 2.975), (5.4, WY - .02, PZ + .15), (PX + .6, WY - .02, PZ + .15)]),
        dline([(2.0, 3.7, 2.975), (2.0, WY - .02, 2.975), (2.0, WY - .02, PZ), (PX - .6, WY - .02, PZ)]),
        dline([(6.55, WY - .02, 1.51), (PX + .6, WY - .02, 1.51)])]
SCREEN = image_screen('screen', PH + '/panel.png', 1.0)
box(PX - .6, WY - .05, PZ - .36, PX + .6, WY, PZ + .36, DARK, .015, 'panel')
def picture(cx, cy, cz, w, h, m, flat=False):
    v = [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]
    o = mesh('screen', v, [(0, 1, 2, 3)], m); uv = o.data.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
    o.location = (cx, cy, cz); o.rotation_euler = (0, 0, 0) if flat else (math.pi / 2, 0, 0); return o
picture(PX, WY - .052, PZ, 1.13, .668, SCREEN)
cmd = [dline([(PX - .2, WY - .02, PZ - .36), (PX - .2, WY - .02, .06), (.55, WY - .02, .06), (T3 + .02, 5.5, .06), (T3 + .02, 2.5, .06), (T3 + .02, 2.5, 1.5)], CMD, .011, 'cmd'),
       dline([(PX + .1, WY - .02, PZ + .36), (PX + .1, WY - .02, 2.95), (PX + .1, ey + .55, 2.95), (ex - .3, ey + .41, 2.6)], CMD, .011, 'cmd'),
       dline([(PX + .3, WY - .02, PZ - .36), (PX + .3, WY - .02, .06), (7.94, WY - .02, .06), (7.98, 6.5, .06), (7.98, .55, .06), (7.98, .5, 1.0)], CMD, .011, 'cmd'),
       dline([(PX, WY - .02, PZ - .36), (PX, WY - .02, .012), (PX, 5.6, .012)], CMD, .011, 'cmd')]

# ── 가구 ────────────────────────────────────────────────
def load(n):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}/m/{n}/{n}.gltf')
    return [o for o in bpy.data.objects if o not in before]
def group(n, pick=None):
    c = bpy.data.collections.new(n)
    for o in load(n):
        if o.type != 'MESH' or (pick and not pick(o.name)):
            bpy.data.objects.remove(o); continue
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        for q in list(o.users_collection): q.objects.unlink(o)
        c.objects.link(o)
    return c
def put(c, p, rot=0, s=1):
    e = bpy.data.objects.new('i', None); e.instance_type = 'COLLECTION'; e.instance_collection = c
    e.location = p; e.rotation_euler = (0, 0, rot); e.scale = (s,) * 3; col.objects.link(e); return e

chair, table, lamp = group('modern_arm_chair_01'), group('modern_coffee_table_01'), group('modern_ceiling_lamp_01')
plant2, plant4, vase = group('potted_plant_02'), group('potted_plant_04'), group('ceramic_vase_01')
pach = group('pachira_aquatica_01', lambda n: n.endswith('_d'))
for o in pach.objects: o.location.x -= 4
box(1.4, 1.9, 0, 5.0, 4.6, .015, RUG, .006)
def sofa(x, y, w):     # 북쪽을 등지고 남쪽 창을 본다
    box(x, y, .1, x + w, y + .92, .32, FABRIC, .05); box(x, y + .7, .3, x + w, y + .95, .82, FABRIC, .07)
    for a in (x, x + w - .2): box(a, y, .1, a + .2, y + .95, .6, FABRIC, .06)
    n = 3; cw = (w - .4) / n
    for i in range(n): box(x + .2 + i * cw + .008, y - .02, .3, x + .2 + (i + 1) * cw - .008, y + .72, .47, FABRIC, .055)
    for i, t in ((0, .12), (2, -.14)):
        o = box(-.24, -.07, -.24, .24, .07, .24, CUSH if i else RUG, .065); o.location = (x + .5 + i * cw * .95, y + .62, .7); o.rotation_euler = (-.28, 0, t)
    for a in (x + .1, x + w - .1):
        for b in (y + .1, y + .85): cyl((a, b, .05), .02, .1, DARK)
sofa(1.7, 4.3, 2.7)
put(table, (3.0, 3.0, .015), math.pi / 2); put(chair, (5.0, 2.9, .015), math.radians(62)); put(pach, (.95, 1.0, .3), .6, 1.15); cyl((.95, 1.0, .16), .24, .32, WHITE, r2=.28)
put(vase, (3.35, 3.05, .405), 0, .55)
put(lamp, (3.0, 3.1, 2.985), 0, 1.25)
box(5.0, 7.12, 0, 7.6, 7.5, .52, OAK, .008); put(plant4, (5.35, 7.3, .52), 0, 1.3); put(vase, (7.3, 7.32, .52), 0, .8)
for i in range(9): box(5.8 + i * .055, 7.2, .52, 5.845 + i * .055, 7.4, .72 + .03 * math.sin(i * 7), [OAK, CUSH, RUG, WHITE][i % 4])
TAB = image_screen('tablet', PH + '/tablet.png', .9)
tabm = Matrix.Translation((2.86, 2.9, .425)) @ Matrix.Rotation(math.radians(-10), 4, 'Z')
o = box(-.15, -.094, -.006, .15, .094, .004, DARK, .004); o.matrix_world = tabm
o = picture(0, 0, 0, .286, .169, TAB, True); o.matrix_world = tabm @ Matrix.Translation((0, 0, .0055))
cyl((3.16, 2.78, .455), .036, .08, WHITE); cyl((3.16, 2.78, .492), .031, .004, mat('tea', (.12, .05, .015), .1))
# 동쪽 방 (단면으로 보이는 곳)
box(8.3, 6.85, 0, 11.8, 7.5, .9, WHITE, .01); box(8.3, 6.83, .9, 11.8, 7.5, .94, OAK); box(8.3, 7.15, 1.7, 11.8, 7.5, 2.4, OAK, .006)
box(9.3, 3.2, .7, 11.3, 4.1, .74, OAK, .008)
for a in (9.4, 11.2):
    for b in (3.3, 4.0): box(a - .025, b - .025, 0, a + .025, b + .025, .7, OAK)
for a in (9.8, 10.8): put(chair, (a, 2.75, 0), 0, .82); put(chair, (a, 4.55, 0), math.pi, .82)
put(vase, (10.3, 3.65, .74), 0, .7); put(lamp, (10.3, 3.65, 2.985), 0, 1.1)
box(8.6, 4.6, 3.29, 10.4, 6.8, 3.6, OAK, .02); box(8.65, 4.65, 3.6, 10.35, 6.75, 3.82, RUG, .07); box(8.6, 4.62, 3.7, 10.4, 5.9, 3.86, CUSH, .06)
for a in (8.75, 9.6): box(a, 6.25, 3.82, a + .68, 6.7, 3.98, WHITE, .07)
box(8.55, 6.8, 3.29, 10.45, 6.87, 4.35, OAK, .02); put(plant2, (11.3, 1.1, 3.29), 0, 1)

# ── 마당과 풍경 ──────────────────────────────────────────
def gz(x, y):
    d = max(0, math.hypot(max(0, abs(x - 6) - 16), max(0, abs(y - 2) - 15)))
    k = min(1, d / 60) ** 1.35
    return G - .02 + k * (4 + 6 * noise.noise(Vector((x * .018, y * .018, 3))) + 3.5 * math.tanh(y / 35)) + .03 * noise.noise(Vector((x * .5, y * .5, 0)))
n = 180; R = 170
u = np.linspace(-1, 1, n); ax = np.sign(u) * np.abs(u) ** 1.9 * R
V = [(x + 6, y, gz(x + 6, y)) for y in ax for x in ax]; F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)]
def inside(q): return .02 < q[0] < L - .02 and .02 < q[1] < D - .02
mesh('ground', V, [f for f in F if not all(inside(V[k]) for k in f)], GRASS, smooth=True)
for i in range(24): box(.4, -3.4 + i * .139, -.09, 7.9, -3.4 + i * .139 + .128, -.05, DECK, .004, name='deck'); box(.5, -3.3, G - .1, 7.8, -.1, -.14, DARK)
box(.4, -3.8, -.33, 7.9, -3.4, -.25, DECK); box(.5, -3.7, G - .1, 7.8, -3.4, -.33, DARK)
box(7.9, -2.0, G - .1, 15.2, -1.2, G + .025, PAVE); box(12.6, -1.2, G - .1, 13.6, 6.5, G + .025, PAVE)
for i in range(7): box(4.0 + (i % 2) * .12, -5.0 - i * 1.15, G - .1, 5.4 + (i % 2) * .12, -4.15 - i * 1.15, G + .02, PAVE, .02)
box(7.9, -1.2, G - .1, 12.6, 0, G + .015, PEB); box(-1.1, -.1, G - .1, 0, 8.4, G + .015, PEB); box(12, 0, G - .1, 12.6, 8.4, G + .012, PEB)

gr = [group('grass_medium_01', (lambda k: lambda q: k in q)(k)) for k in ('mid_c', 'small_a', 'mid_a', 'small_b', 'small_a', 'tiny_f')]
for c in gr:
    for o in c.objects: o.location = (0, 0, 0); o.visible_shadow = False
def free(x, y):
    if -1.2 < x < 12.7 and -.2 < y < 8.6: return False
    if .2 < x < 8.1 and -4.0 < y < 0: return False
    if 7.8 < x < 15.3 and -2.1 < y < 0: return False
    if 12.5 < x < 13.7 and -2 < y < 6.6: return False
    if 3.9 < x < 5.7 and -12.2 < y < -4: return False
    return True
if MODE != 'fast':
    k = 0
    while k < 700:
        a = random.random()
        x, y = random.uniform(-1.6, 9), random.uniform(-6.2, -.2)
        if not free(x, y): continue
        put(gr[random.choice((0, 0, 1, 2, 2, 3, 4, 4))], (x, y, gz(x, y) - .015), random.random() * 6.28, random.uniform(.6, 1.1)); k += 1
per = [group('periwinkle_plant', (lambda k: lambda q: k in q)(k)) for k in ('_02_', '_03_', '_04_', '_05_', '_06_')]
for c in per:
    for o in c.objects: o.location = (0, 0, 0)
def bed(x0, x1, y0, y1, k):
    for _ in range(k):
        x, y = random.uniform(x0, x1), random.uniform(y0, y1)
        put(random.choice(per), (x, y, G), random.random() * 6.28, random.uniform(1.1, 1.9))
bed(-.5, .3, -3.7, -.4, 44); bed(8.1, 12.4, -2.9, -2.25, 60); bed(12.1, 12.5, 4.0, 8.0, 14); bed(.6, 3.6, -4.5, -4.0, 40); bed(5.9, 7.8, -4.5, -4.0, 24)

# ── 길: 멈추는 곳과 그 사이 ─────────────────────────────────
# (이름, 여기까지 오는 프레임 수, 카메라, 바라보는 점, 초점거리, [지나는 점])
STOPS = [
    ('4-0', 0, (-7.5, -15.5, 1.7), (4.0, 1, 2.9), 30, []),
    ('4-1', 34, (1.2, -8.2, 1.25), (4.8, 0.5, 1.75), 30, [(-2.6, -12, 1.4)]),
    ('4-2', 48, (20.6, -5.6, 1.9), (11.4, 3.3, 3.75), 26, [(8.5, -9.2, 1.3), (16.5, -8.6, 1.5)]),
    ('4-3', 30, (13.75, -.95, 2.75), (12, .42, 3.06), 32, [(16, -3, 2.0)]),
    ('4-4', 26, (12.72, -.42, 1.62), (11.95, .14, 1.42), 32, []),
    ('4-5', 40, (9.4, -4.4, 1.0), (4.9, -.3, 2.35), 28, [(13.2, -2.6, 1.4), (11.6, -4.2, 1.15)]),
    ('5-0', 36, (15.8, -14.5, 3.0), (6.6, 1.5, 3.2), 30, [(12.6, -8.8, 1.8)]),
    ('5-1', 34, (10.3, -3.5, .85), (8.35, -.5, .42), 32, []),
    ('5-2', 46, (6.0, 2.35, 1.5), (4.85, 4.8, 2.4), 25, [(8.4, -4.0, 1.35), (6.5, -1.6, 1.55)]),
    ('5-3', 52, (1.5, -7.2, 9.9), (5.4, 2.4, 7.1), 30, [(6.45, -1.4, 1.7), (5.2, -6.5, 4.4)]),
    ('5-4', 48, (-3.3, .1, 1.35), (-.1, 2.75, 1.12), 32, [(-3.5, -6.4, 6.4), (-4.4, -2.6, 2.6)]),
    ('6-0', 46, (-6.2, -14.2, 1.6), (4.2, 1, 2.8), 30, [(-6.6, -6.0, 1.5)]),
    ('6-1', 54, (4.1, 3.3, 1.6), (2.75, 5.35, 2.62), 27, [(3.6, -9.0, 1.4), (6.45, -2.4, 1.55), (6.2, .9, 1.55)]),
    ('6-2', 30, (3.9, 3.35, 1.62), (3.9, 7.5, 2.0), 23, []),
    ('6-3', 30, (4.45, 5.95, 1.6), (3.82, 7.5, 1.6), 29, []),
    ('6-4', 40, (6.9, 1.35, 1.75), (3.3, 6.6, 1.55), 22, [(5.8, 4.2, 1.65)]),
    ('6-5', 34, (3.06, 2.28, .95), (2.89, 2.9, .42), 32, [(4.6, 1.6, 1.4)]),
]
STOPS = [(a, round(b * .7), *c) for a, b, *c in STOPS]
at = {}
def cr(a, b, c, d, t):  # centripetal Catmull-Rom
    k = lambda p, q: max(1e-3, (q - p).length ** .5)
    t0 = 0; t1 = k(a, b); t2 = t1 + k(b, c); t3 = t2 + k(c, d); t = t1 + (t2 - t1) * t
    A1 = a * ((t1 - t) / (t1 - t0)) + b * ((t - t0) / (t1 - t0)); A2 = b * ((t2 - t) / (t2 - t1)) + c * ((t - t1) / (t2 - t1)); A3 = c * ((t3 - t) / (t3 - t2)) + d * ((t - t2) / (t3 - t2))
    B1 = A1 * ((t2 - t) / (t2 - t0)) + A2 * ((t - t0) / (t2 - t0)); B2 = A2 * ((t3 - t) / (t3 - t1)) + A3 * ((t - t1) / (t3 - t1))
    return B1 * ((t2 - t) / (t2 - t1)) + B2 * ((t - t1) / (t2 - t1))
cam_f = [Vector(STOPS[0][2])]; tgt_f = [Vector(STOPS[0][3])]; len_f = [STOPS[0][4]]; at[STOPS[0][0]] = 0
for i in range(1, len(STOPS)):
    a, b = STOPS[i - 1], STOPS[i]; pts = [Vector(a[2])] + [Vector(v) for v in b[5]] + [Vector(b[2])]
    ext = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]
    dense = [cr(*ext[s:s + 4], j / 60) for s in range(len(pts) - 1) for j in range(60)] + [pts[-1]]
    cum = [0]
    for j in range(1, len(dense)): cum.append(cum[-1] + (dense[j] - dense[j - 1]).length)
    for j in range(1, b[1] + 1):
        t = j / b[1]; e = t * t * t * (t * (6 * t - 15) + 10) * .6 + t * t * (3 - 2 * t) * .4
        want = e * cum[-1]; q = next(k for k in range(1, len(cum)) if cum[k] >= want - 1e-6)
        c = dense[q - 1].lerp(dense[q], (want - cum[q - 1]) / max(1e-6, cum[q] - cum[q - 1]))
        if cum[-1] > 4 and c.z < 2.2: c = c + Vector((0, 0, .018 * math.sin(want * 4.2) * math.sin(math.pi * t)))
        cam_f.append(c); tgt_f.append(Vector(a[3]).lerp(Vector(b[3]), e)); len_f.append(a[4] + (b[4] - a[4]) * e)
    at[b[0]] = len(cam_f) - 1
N = len(cam_f)
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); col.objects.link(cam); sc.camera = cam
cd.sensor_width = 36; cd.clip_start = .05; cd.clip_end = 600; cd.shift_x = -.13; cam.rotation_mode = 'QUATERNION'
prev = None
for k in range(N):
    cam.location = cam_f[k]; q = (tgt_f[k] - cam_f[k]).to_track_quat('-Z', 'Y')
    if prev and prev.dot(q) < 0: q.negate()
    prev = q.copy(); cam.rotation_quaternion = q; cd.lens = len_f[k]
    cam.keyframe_insert('location', frame=k); cam.keyframe_insert('rotation_quaternion', frame=k); cd.keyframe_insert('lens', frame=k)

# ── 빛 ─────────────────────────────────────────────────
def key(o, path, pairs, idx=-1):
    for fr, v in pairs:
        if idx >= 0: getattr(o, path)[idx] = v
        else: setattr(o, path, v)
        o.keyframe_insert(path, index=idx, frame=fr)
a = at
sd = bpy.data.lights.new('sun', 'SUN'); sun = bpy.data.objects.new('sun', sd); col.objects.link(sun); sd.angle = math.radians(.6); sd.color = (1, .89, .74)
def sundir(el, az):  # az: 남쪽 0, 서쪽 +
    e, z = math.radians(el), math.radians(az); return Vector((-math.sin(z) * math.cos(e), -math.cos(z) * math.cos(e), math.sin(e)))
path = [(a['4-0'], 25, 26), (a['4-1'], 23, 18), (a['4-2'], 34, -34), (a['4-4'], 40, -34), (a['4-5'], 66, -14), (a['5-0'], 46, -16), (a['5-1'], 44, -14), (a['5-2'], 40, 12), (a['5-3'], 38, 40), (a['5-4'], 26, 62), (a['6-0'], 3, 78)]
sun.rotation_mode = 'QUATERNION'; prev = None
for i, (fr, el, az) in enumerate(path):
    nxt = path[i + 1] if i + 1 < len(path) else None
    for k in range(fr, nxt[0] if nxt else fr + 1):
        t = (k - fr) / (nxt[0] - fr) if nxt else 0; t = t * t * (3 - 2 * t)
        d = sundir(el + ((nxt[1] - el) * t if nxt else 0), az + ((nxt[2] - az) * t if nxt else 0))
        q = d.to_track_quat('Z', 'Y')
        if prev and prev.dot(q) < 0: q.negate()
        prev = q.copy(); sun.rotation_quaternion = q; sun.keyframe_insert('rotation_quaternion', frame=k)
key(sd, 'energy', [(0, 9), (a['4-2'], 6.4), (a['5-4'], 5.4), (a['6-0'] - 8, 0), (a['6-0'], 0)])

W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; wn = W.node_tree.nodes; wl = W.node_tree.links; wn.clear()
def env(p, rot):
    c = wn.new('ShaderNodeTexCoord'); m = wn.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = (0, 0, rot); e = wn.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(p)
    wl.new(c.outputs['Generated'], m.inputs[0]); wl.new(m.outputs[0], e.inputs[0]); b = wn.new('ShaderNodeBackground'); wl.new(e.outputs[0], b.inputs[0]); return b
b1 = env(PH + '/h/syferfontein_18d_clear_puresky.hdr', math.radians(90)); b2 = env(PH + '/h/qwantani_dusk_2_puresky.hdr', math.radians(-60))
b1.inputs[1].default_value = .4; b2.inputs[1].default_value = .17
lp = wn.new('ShaderNodeLightPath'); mr = wn.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .4; mr.inputs['To Max'].default_value = .95
wl.new(lp.outputs['Is Camera Ray'], mr.inputs['Value']); wl.new(mr.outputs[0], b1.inputs[1])
mx = wn.new('ShaderNodeMixShader'); wo = wn.new('ShaderNodeOutputWorld'); wl.new(b1.outputs[0], mx.inputs[1]); wl.new(b2.outputs[0], mx.inputs[2]); wl.new(mx.outputs[0], wo.inputs[0])
fac = mx.inputs[0]
for fr, v in ((0, 0), (a['5-4'], 0), (a['6-0'], 1)): fac.default_value = v; fac.keyframe_insert('default_value', frame=fr)
W.sun_threshold = 0

def area(p, size, e_day, e_dusk, color=(1, .74, .48), rot=(0, 0, 0)):
    d = bpy.data.lights.new('a', 'AREA'); d.size = size; d.color = color; o = bpy.data.objects.new('a', d); col.objects.link(o); o.location = p; o.rotation_euler = rot
    key(d, 'energy', [(0, e_day), (a['5-4'], e_day), (a['6-0'], e_dusk)])
    for fr, c in ((0, color), (a['5-4'], color), (a['6-0'], (1, .6, .3))): d.color = c; d.keyframe_insert('color', frame=fr)
    return o
for p, s, e0, e1 in (((3.0, 3.4, 2.7), 2.2, 4, 62), ((6.6, 5.9, 2.3), 1.2, 20, 30), ((10.2, 4.2, 2.9), 2, 16, 62), ((3.6, 3.6, 5.6), 2, 10, 75), ((9.6, 3.6, 5.6), 2, 18, 75), ((2.0, 6.6, 2.9), 1, 5, 14)): area(p, s, e0, e1)
area((5.2, 2.2, .5), 1.6, 14, 9, (1, .86, .7), (math.pi * .85, 0, 0))
area((-.5, 2.5, 2.25), .5, 0, 6)
glob = bpy.data.lights.new('g', 'POINT'); glob.color = (1, .7, .42); glob.shadow_soft_size = .14; go = bpy.data.objects.new('g', glob); col.objects.link(go); go.location = (3.0, 3.1, 1.75)
key(glob, 'energy', [(0, 0), (a['5-4'], 0), (a['6-0'], 45)])

def power(m, pairs):
    s = m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    for fr, v in pairs: s.default_value = v; s.keyframe_insert('default_value', frame=fr)
BLIND = mat('blind', (.8, .76, .68), .9, emit=(1, .62, .3), power=0)
for x0, x1, z0, z1 in HOLES[2:]: box(x0, T3 + .06, z0 + .55, x1, T3 + .07, z1 + .05, BLIND, name='blind')
power(BLIND, [(0, 0), (a['5-4'], 0), (a['6-0'], 1.1)])
power(RING, [(0, .15), (a['6-1'] - 14, .15), (a['6-1'], 3)])
power(LINE, [(0, 0), (a['6-1'], 0), (a['6-1'] + 2, 2)]); power(CMD, [(0, 0), (a['6-3'] + 7, 0), (a['6-3'] + 8, 3)])
def grow(objs, f0, f1):
    for o in objs:
        cu = o.data; cu.bevel_factor_mapping_end = 'SPLINE'
        for fr, v in ((0, 0), (f0, 0), (f1, 1)): cu.bevel_factor_end = v; cu.keyframe_insert('bevel_factor_end', frame=fr)
        o.hide_render = True; o.keyframe_insert('hide_render', frame=0); o.hide_render = False; o.keyframe_insert('hide_render', frame=f0)
grow(data, a['6-1'] + 2, a['6-2'] - 3); grow(cmd, a['6-3'] + 8, a['6-4'] - 5)
sp = SCREEN.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
for fr, v in ((0, .06), (a['6-2'] - 6, .06), (a['6-2'], .8)): sp.default_value = v; sp.keyframe_insert('default_value', frame=fr)

for o in bpy.data.objects:
    if o.name.startswith('glass'): o.visible_shadow = False
# 집 안의 간접광
bpy.ops.object.lightprobe_add(type='VOLUME', location=(L / 2, D / 2, 3.1))


# ── 사랑방 장면: 남쪽 벽을 연 단면. 같은 자리에서 겉모습과 속을 한 장씩 ──
CLIP = hexc('#e9dcc0')
sc.frame_set(at['6-4'])
c2 = bpy.data.cameras.new('c2'); cam2 = bpy.data.objects.new('c2', c2); col.objects.link(cam2); sc.camera = cam2
for m in list(sc.timeline_markers): sc.timeline_markers.remove(m)
c2.lens = 45; c2.sensor_width = 36; c2.shift_x = -.15; c2.shift_y = -.128; cam2.location = (6, -26, 7); cam2.rotation_euler = (math.pi / 2, 0, 0)
sc.render.resolution_x, sc.render.resolution_y = 1920, 1080
bpy.context.view_layer.update()
sc.camera = cam2
P3 = {}
Y = .35
for n, x, z in (('WB', .3, -.1), ('W1', .3, 1.4), ('WM', .3, 3.12), ('W2', .3, 4.6), ('WT', .3, 5.95), ('S1', 2, 3.12), ('S2', 4.6, 3.12), ('UM', 7.06, 3.12), ('PM', 8.06, 3.12), ('S4', 10.2, 3.12), ('EM', 11.7, 3.12), ('U2', 7.06, 4.6), ('UT', 7.06, 5.95),
  ('P1', 8.06, 1.4), ('PB', 8.06, -.1), ('G1', 2, -.1), ('G2', 4.2, -.1), ('G3', 10.2, -.1), ('EB', 11.7, -.1), ('R1', 3.7, 5.95), ('RE', 11.7, 5.95)): P3[n] = (x, Y, z)
P3.update(proj=(4.6, 2.2, 2.42), eye=(4.6, 2.2, 1.45), man=(6.6, 2.0, 0), manhead=(6.6, 2.0, 1.7), f0=(.47, .47, 0), f1=(8.0, .47, 0), f2=(8.0, 7.5, 0), f3=(.47, 7.5, 0),
  pv0=(1, 2, rz(2) + .4), pv1=(6, 2, rz(2) + .4), pv2=(10.5, 2, rz(2) + .4), hp=(8.55, -.8, .4), erv=(4.9, 4.5, 2.66), sproj=(3.7, 2.6, 4.75), win=(9.6, .4, 5), tc=(3.7, 3.0, 3.66),
  lr0=(.47, .47, 0), lr1=(8, .47, 2.98), in0=(3.5, 7.4, 2.74), out0=(7.4, 5.1, 2.74))
for i in range(9):
    q = math.pi * 2 * i / 9 + math.pi / 2; P3['seat%d' % i] = (3.7 + 2.35 * math.cos(q), 3.4 + 1.6 * math.sin(q), 3.85)
PT = {}
for n, p in P3.items():
    v = world_to_camera_view(sc, cam2, Vector(p)); PT[n] = [round(v.x * 192, 2), round((1 - v.y) * 108, 2)]
json.dump(PT, open(OUT + '/points.json', 'w')); print(PT)
sc.render.engine = 'BLENDER_EEVEE'; ee = sc.eevee
ee.taa_render_samples = 12 if MODE == 'final' else 20
ee.use_raytracing = True; ee.ray_tracing_method = 'SCREEN'
ee.ray_tracing_options.resolution_scale = '2'
ee.use_shadows = True; ee.shadow_ray_count = 1; ee.shadow_step_count = 6
ee.use_fast_gi = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .2
sc.render.use_motion_blur = False
sc.render.resolution_percentage = 100 if MODE == 'final' else 50
if MODE == 'final': sc.render.resolution_x, sc.render.resolution_y = 1600, 900
sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 94

ee.taa_render_samples = 48; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1920, 1080, 100; sc.render.image_settings.quality = 93
if len(A) < 4:
    sc.render.filepath = OUT + '/out.jpg'; bpy.ops.render.render(write_still=True); bpy.ops.render.render(write_still=True)
for o in list(bpy.data.objects):
    if o.type not in ('MESH', 'CURVE') or not o.users_scene: continue
    if o.name.startswith(('data', 'cmd')): bpy.data.objects.remove(o); continue
    if o.name.startswith(('soffit', 'roof', 'ground', 'pv', 'seam', 'plank')): continue
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    y0, y1, z1 = min(b.y for b in bb), max(b.y for b in bb), max(b.z for b in bb); x = sum(b.x for b in bb) / 8; cy = (y0 + y1) / 2
    if o.name.startswith(('south', 'louver', 'slat', 'glass', 'blind')) or (-1.5 < cy < .5 and z1 > .05 and not (7.9 < x < 9.8 and cy < -.3 and z1 < 1.3)): bpy.data.objects.remove(o)
F2 = 3.29
for o in list(bpy.data.objects):
    if o.instance_type == 'COLLECTION' and o.instance_collection == lamp: bpy.data.objects.remove(o)
def pj(x, y, z, top):
    cyl((x, y, z), .16, .12, WHITE); cyl((x, y, z - .09), .09, .07, DARK); torus((x, y, z - .125), .07, .012, LED)
    if top > z + .1: cyl((x, y, (z + top) / 2), .02, top - z, DARK)
pj(4.6, 2.2, 2.5, 2.98); pj(10.2, 2.0, 2.5, 2.98); pj(3.7, 2.6, 4.8, rz(2.6) - .4); pj(9.5, 2.4, 4.8, rz(2.4) - .4)
WAL = mat('walnut', (.12, .055, .025), .4)
box(.9, 1.3, F2, 6.5, 5.6, F2 + .015, RUG, .006)
cyl((3.7, 3.4, F2 + .33), 1.25, .06, WAL, seg=80)
for q in range(4):
    r = q * math.pi / 2 + .78; cyl((3.7 + math.cos(r) * .85, 3.4 + math.sin(r) * .85, F2 + .16), .06, .3, WAL)
for i in range(9):
    q = math.pi * 2 * i / 9 + math.pi / 2
    o = box(-.33, -.33, 0, .33, .33, .11, CUSH if i % 2 else FABRIC, .05); o.location = (3.7 + 2.35 * math.cos(q), 3.4 + 1.6 * math.sin(q), F2 + .015)
PAPER = mat('paper', CLIP, .9, emit=hexc('#ffd9a0'), power=.55)
box(1.5, 7.46, F2 + .25, 5.9, 7.5, F2 + 2.0, PAPER)
for i in range(17): box(1.5 + i * .275 - .012, 7.42, F2 + .25, 1.5 + i * .275 + .012, 7.46, F2 + 2.0, WAL)
for i in range(8): box(1.5, 7.42, F2 + .25 + i * .25 - .012, 5.9, 7.46, F2 + .25 + i * .25 + .012, WAL)
for i in range(5): box(1.5 + i * 1.1 - .04, 7.4, F2 + .2, 1.5 + i * 1.1 + .04, 7.47, F2 + 2.05, WAL)
sc.render.filepath = OUT + '/in.jpg'; bpy.ops.render.render(write_still=True); print('OK', flush=True)
