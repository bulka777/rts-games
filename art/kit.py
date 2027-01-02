"""Shared Blender helpers: shapes, materials, bones, clips and export. Run scripts with a Python that has `bpy` (pip install bpy)."""
import bpy, math
from mathutils import Vector, Matrix, Euler
TAU = math.tau

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 24

def linear(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]

MATS = {}
def mat(name, color, metal=0., rough=.7, glow=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = (*linear(color), 1)
    b.inputs['Base Color'].default_value = c; b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if glow: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = glow
    MATS[name] = m; return m

PARTS = []
def part(verts, faces, material, bone, smooth=True, weights=None, sharp=40):
    """Adds a mesh that follows one bone, or several through weights = function(point) -> {bone: amount}."""
    me = bpy.data.meshes.new('part'); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    o = bpy.data.objects.new('part', me); bpy.context.collection.objects.link(o); me.materials.append(MATS[material])
    groups = {}
    for v in me.vertices:
        for b, w in (weights(v.co) if weights else {bone: 1}).items():
            if w > .001: groups.setdefault(b, o.vertex_groups.new(name=b) if b not in groups else groups[b]).add([v.index], w, 'REPLACE')
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons))
    if smooth: me.set_sharp_from_angle(angle=math.radians(sharp))
    PARTS.append(o); return o

def place(pts, at=(0, 0, 0), rot=(0, 0, 0), scale=1):
    m = Matrix.Translation(at) @ Euler(rot).to_matrix().to_4x4(); s = Vector((scale,) * 3) if isinstance(scale, (int, float)) else Vector(scale)
    return [m @ Vector((p[0] * s.x, p[1] * s.y, p[2] * s.z)) for p in pts]

def skin(rings, closed=True, cap0=True, cap1=True):
    """Joins rings of points into a surface."""
    n = len(rings[0]); v = [p for r in rings for p in r]; f = []
    for i in range(len(rings) - 1):
        for j in range(n if closed else n - 1): k = (j + 1) % n; f.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    if closed and cap0: f.append(tuple(reversed(range(n))))
    if closed and cap1: f.append(tuple((len(rings) - 1) * n + j for j in range(n)))
    return v, f

def lathe(profile, seg=24, flute=0, depth=0):
    """Spins (radius, height) pairs around Z. Flutes press grooves into it."""
    return skin([[(r * (1 + depth * math.cos(flute * a)) * math.cos(a), r * (1 + depth * math.cos(flute * a)) * math.sin(a), z) for a in (TAU * i / seg for i in range(seg))] for r, z in profile], cap0=profile[0][0] > .001, cap1=profile[-1][0] > .001)

def torus(R, r, a=36, b=8, flat=1):
    return skin([[((R + r * math.cos(t)) * math.cos(u), (R + r * math.cos(t)) * math.sin(u), r * flat * math.sin(t)) for t in (TAU * j / b for j in range(b))] for u in (TAU * i / a for i in range(a + 1))], cap0=False, cap1=False)

def ball(seg=14, rows=9):
    return lathe([(max(.0005, math.sin(math.pi * i / rows)), -math.cos(math.pi * i / rows)) for i in range(rows + 1)], seg)

def tube(path, radius, seg=8, squash=1):
    """Sweeps a circle along points. radius may be a list."""
    P = [Vector(p) for p in path]; R = radius if isinstance(radius, (list, tuple)) else [radius] * len(P); rings = []; up = Vector((0, 0, 1)); prev = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        s = prev - t * prev.dot(t) if prev else t.cross(up if abs(t.z) < .9 else Vector((1, 0, 0))); s.normalize(); prev = s; u = s.cross(t)
        rings.append([p + s * math.cos(a) * R[i] + u * math.sin(a) * R[i] * squash for a in (TAU * j / seg for j in range(seg))])
    return skin(rings)

def curve(pts, n=16):
    """Smooth path through points."""
    P = [Vector(p) for p in pts]; out = []
    for i in range(n + 1):
        t = i / n * (len(P) - 1); k = min(int(t), len(P) - 2); u = t - k; a, b, c, d = P[max(k - 1, 0)], P[k], P[k + 1], P[min(k + 2, len(P) - 1)]
        out.append(.5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return out

def block(w, d, h, bevel=.12):
    """A box with softened edges."""
    b = min(w, d, h) * bevel; x, y, z = w / 2, d / 2, h / 2
    ring = lambda ix, iz: [(x - ix, y - b - ix + 0, iz), (x - b - ix, y - ix, iz), (-x + b + ix, y - ix, iz), (-x + ix, y - b - ix, iz), (-x + ix, -y + b + ix, iz), (-x + b + ix, -y + ix, iz), (x - b - ix, -y + ix, iz), (x - ix, -y + b + ix, iz)]
    return skin([ring(b, -z), ring(0, -z + b), ring(0, z - b), ring(b, z)])

def add(shape, material, bone, at=(0, 0, 0), rot=(0, 0, 0), scale=1, **k):
    return part(place(shape[0], at, rot, scale), shape[1], material, bone, **k)

def rig(bones):
    """bones = {name: (head, tail, parent)}"""
    a = bpy.data.armatures.new('Rig'); o = bpy.data.objects.new('Rig', a); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
    for n, (h, t, p) in bones.items():
        b = a.edit_bones.new(n); b.head = h; b.tail = t; b.roll = 0
        if p: b.parent = a.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in o.pose.bones: b.rotation_mode = 'QUATERNION'
    return o

def join(name, arm, ao=True, samples=24):
    """Welds all parts into one skinned mesh and bakes soft shadowing into its vertex colors."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in PARTS: o.select_set(True)
    bpy.context.view_layer.objects.active = PARTS[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; o.data.name = name
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    if ao:
        s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples
        w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = .7
        c = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = c; o.data.color_attributes.render_color_index = 0
        s.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
        for d in o.data.color_attributes['AO'].data: v = .34 + .66 * min(1, d.color[0]) ** .8; d.color = (v, v, v, 1)
    o.parent = arm; m = o.modifiers.new('Armature', 'ARMATURE'); m.object = arm; PARTS.clear(); return o

def clip(arm, name, seconds, pose, step=3):
    """Records pose(t, set) for t from 0 to 1. set(bone, turn=(x,y,z) in world axes, move=(x,y,z), size=1)."""
    if not arm.animation_data: arm.animation_data_create()
    arm.animation_data.action = None; frames = round(seconds * 24); marks = sorted({*range(0, frames, step), frames})
    for f in marks:
        for b in arm.pose.bones: b.matrix_basis = Matrix()
        def put(bone, turn=(0, 0, 0), move=(0, 0, 0), size=1):
            b = arm.pose.bones[bone]; r = b.bone.matrix_local.to_3x3(); q = (r.inverted() @ Euler(turn).to_matrix() @ r).to_quaternion()
            b.rotation_quaternion = q; b.location = r.inverted() @ Vector(move); b.scale = (size,) * 3
        pose(f / frames, put)
        for b in arm.pose.bones: b.keyframe_insert('rotation_quaternion', frame=f); b.keyframe_insert('location', frame=f)
    act = arm.animation_data.action; act.name = name; t = arm.animation_data.nla_tracks.new(); t.name = name; s = t.strips.new(name, 0, act); t.mute = True; arm.animation_data.action = None

def export(path):
    for o in bpy.data.objects:
        for t in (o.animation_data.nla_tracks if o.animation_data else []): t.mute = False
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=False, export_optimize_animation_size=True,
        export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=False, export_apply=False, export_skins=True, export_def_bones=False)
