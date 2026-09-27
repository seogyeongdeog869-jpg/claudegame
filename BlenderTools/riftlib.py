"""RIFTLINE shared Blender helpers (Blender 4.5 LTS, bpy).

Conventions (every asset script must follow them):
  * 1 Blender unit = 1 meter.
  * Model FORWARD = Blender -Y, UP = +Z, RIGHT = -X.
    After export this becomes Unity +Z forward, +Y up, +X right.
    Unity (x, y, z)  <->  Blender (-x, -z, y). Use U() to convert Unity coords.
  * Markers are Empties with zero rotation unless stated otherwise.
  * Materials are created ONLY through mat(); their Unity definitions are written to
    Data/Resources/Data/materials_<group>.json by save_material_defs(group).

Run a script headless:  python build_weapons.py   (inside a venv that has `bpy==4.5.*`)
or inside Blender:      blender -b -P build_weapons.py
"""
import json
import math
import os

import bpy  # must be imported before bmesh/mathutils when running as the pip `bpy` module
import bmesh
from bpy_extras.io_utils import axis_conversion
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
PROJECT = os.path.join(ROOT, "RIFTLINE", "Assets", "_Project")
MODELS_DIR = os.path.join(PROJECT, "Art", "Resources", "Models")
TEX_DIR = os.path.join(PROJECT, "Art", "Resources", "Textures")
UI_DIR = os.path.join(PROJECT, "Art", "Resources", "UI")
DATA_DIR = os.path.join(PROJECT, "Data", "Resources", "Data")
PREVIEW_DIR = os.path.join(HERE, "previews")

MATS = {}


# ----------------------------------------------------------------------------- coords / colors
def U(x, y, z):
    """Unity position -> Blender position."""
    return Vector((-x, -z, y))


def hexcol(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _rgb(color):
    return hexcol(color) if isinstance(color, str) else tuple(color[:3])


# ----------------------------------------------------------------------------- scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()


def ensure_dirs():
    for d in (MODELS_DIR, TEX_DIR, UI_DIR, DATA_DIR, PREVIEW_DIR):
        os.makedirs(d, exist_ok=True)


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


# ----------------------------------------------------------------------------- materials
def mat(name, color="#808080", metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0,
        albedo=None, normal=None, normal_strength=1.0, tiling=(1.0, 1.0), alpha=1.0, double_sided=False):
    """Create (or reuse) a Principled material and record its Unity URP/Lit definition.

    color / emission: '#RRGGBB' (sRGB) or (r, g, b) sRGB floats.
    albedo / normal: texture file names (without extension) located in Art/Resources/Textures.
    emission_strength: linear HDR multiplier (Unity: emissionColor * strength).
    """
    if name in MATS:
        return bpy.data.materials[name]
    rgb = _rgb(color)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*[srgb_to_lin(c) for c in rgb], 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    if albedo:
        path = os.path.join(TEX_DIR, albedo + ".png")
        if os.path.exists(path):
            nodes, links = m.node_tree.nodes, m.node_tree.links
            tex = nodes.new("ShaderNodeTexImage")
            tex.image = bpy.data.images.load(path, check_existing=True)
            mix = nodes.new("ShaderNodeMixRGB")
            mix.blend_type = "MULTIPLY"
            mix.inputs["Fac"].default_value = 1.0
            mix.inputs["Color1"].default_value = (*[srgb_to_lin(c) for c in rgb], 1.0)
            uv = nodes.new("ShaderNodeTexCoord")
            mapping = nodes.new("ShaderNodeMapping")
            mapping.inputs["Scale"].default_value = (tiling[0], tiling[1], 1.0)
            links.new(uv.outputs["UV"], mapping.inputs["Vector"])
            links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
            links.new(tex.outputs["Color"], mix.inputs["Color2"])
            links.new(mix.outputs["Color"], bsdf.inputs["Base Color"])
    em = None
    if emission is not None and emission_strength > 0:
        em = _rgb(emission)
        bsdf.inputs["Emission Color"].default_value = (*[srgb_to_lin(c) for c in em], 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    MATS[name] = {
        "name": name,
        "color": [round(c, 4) for c in rgb] + [alpha],
        "metallic": metallic,
        "smoothness": round(1.0 - roughness, 4),
        "emission": [round(c, 4) for c in em] if em else None,
        "emissionIntensity": emission_strength if em else 0.0,
        "albedo": albedo,
        "normal": normal,
        "normalStrength": normal_strength,
        "tiling": list(tiling),
        "transparent": alpha < 1.0,
        "doubleSided": double_sided,
    }
    return m


def save_material_defs(group):
    ensure_dirs()
    path = os.path.join(DATA_DIR, f"materials_{group}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"materials": sorted(MATS.values(), key=lambda d: d["name"])}, f, indent=1)
    return path


def assign(obj, material):
    if material is None:
        return obj
    if isinstance(material, str):
        material = bpy.data.materials[material]
    obj.data.materials.clear()
    obj.data.materials.append(material)
    return obj


# ----------------------------------------------------------------------------- mesh building
def obj_from_bmesh(name, bm, loc=(0, 0, 0), rot=(0, 0, 0), material=None, parent=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.location = loc
    ob.rotation_euler = rot
    assign(ob, material)
    if parent is not None:
        set_parent(ob, parent)
    return ob


def box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), material=None, bevel=0.0, segments=2, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    ob = obj_from_bmesh(name, bm, loc, rot, material, parent)
    if bevel > 0:
        add_bevel(ob, bevel, segments)
    else:
        smooth(ob)
    return ob


def cyl(name, radius, depth, loc=(0, 0, 0), rot=(0, 0, 0), material=None, verts=24, radius2=None,
        bevel=0.0, segments=2, parent=None):
    """Cylinder/cone along local Z, centered."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=radius,
                          radius2=radius if radius2 is None else radius2, depth=depth)
    ob = obj_from_bmesh(name, bm, loc, rot, material, parent)
    if bevel > 0:
        add_bevel(ob, bevel, segments)
    else:
        smooth(ob)
    return ob


def tube(name, r_out, r_in, depth, loc=(0, 0, 0), rot=(0, 0, 0), material=None, verts=32, bevel=0.0, parent=None):
    outer = cyl(name, r_out, depth, loc, rot, material, verts)
    inner = cyl(name + "_cut", r_in, depth * 1.2, loc, rot, None, verts)
    boolean(outer, inner, "DIFFERENCE")
    if bevel > 0:
        add_bevel(outer, bevel, 2)
    if parent is not None:
        set_parent(outer, parent)
    return outer


def sphere(name, radius, loc=(0, 0, 0), rot=(0, 0, 0), material=None, seg=24, rings=12, scale=(1, 1, 1), parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=radius)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    ob = obj_from_bmesh(name, bm, loc, rot, material, parent)
    smooth(ob, 180)
    return ob


def prism(name, points2d, depth, loc=(0, 0, 0), rot=(0, 0, 0), material=None, bevel=0.0, segments=2, parent=None):
    """Extrude a convex-or-concave 2D outline (list of (x, z) in the local XZ plane) along local Y by depth.
    Useful for side-profile parts (receivers, grips, blades) drawn in Blender's front plane."""
    bm = bmesh.new()
    vs = [bm.verts.new((p[0], -depth / 2, p[1])) for p in points2d]
    face = bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm, faces=[face])
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    moved = [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=Vector((0, depth, 0)), verts=moved)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = obj_from_bmesh(name, bm, loc, rot, material, parent)
    if bevel > 0:
        add_bevel(ob, bevel, segments)
    else:
        smooth(ob)
    return ob


def smooth(ob, angle_deg=35):
    me = ob.data
    for p in me.polygons:
        p.use_smooth = True
    if angle_deg < 180:
        me.set_sharp_from_angle(angle=math.radians(angle_deg))
    return ob


def add_bevel(ob, width, segments=2, angle_deg=35, harden=True):
    smooth(ob, angle_deg)
    m = ob.modifiers.new("Bevel", "BEVEL")
    m.width = width
    m.segments = segments
    m.limit_method = "ANGLE"
    m.angle_limit = math.radians(angle_deg)
    m.harden_normals = harden
    m.use_clamp_overlap = True
    return m


def _apply_modifier(ob, name):
    with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob],
                                   selected_editable_objects=[ob]):
        bpy.ops.object.modifier_apply(modifier=name)


def apply_modifiers(ob):
    for m in list(ob.modifiers):
        _apply_modifier(ob, m.name)
    return ob


def boolean(ob, cutter, op="DIFFERENCE", apply=True, keep_cutter=False):
    m = ob.modifiers.new("Bool", "BOOLEAN")
    m.operation = op
    m.object = cutter
    m.solver = "EXACT"
    if apply:
        # boolean must evaluate before any pending bevel: move it first
        with bpy.context.temp_override(object=ob, active_object=ob):
            bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0)
        _apply_modifier(ob, m.name)
        if not keep_cutter:
            bpy.data.objects.remove(cutter, do_unlink=True)
    return ob


def join(objs, name):
    objs = [o for o in objs if o is not None]
    for o in objs:
        apply_modifiers(o)
    base = objs[0]
    with bpy.context.temp_override(active_object=base, selected_editable_objects=objs, selected_objects=objs):
        bpy.ops.object.join()
    base.name = name
    base.data.name = name
    return base


def empty(name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, size=0.05):
    e = link(bpy.data.objects.new(name, None))
    e.empty_display_type = "ARROWS"
    e.empty_display_size = size
    e.location = loc
    e.rotation_euler = rot
    if parent is not None:
        set_parent(e, parent)
    return e


def world_matrix(ob):
    """World matrix computed from local transforms (never stale, unlike matrix_world before a depsgraph update)."""
    m = ob.matrix_basis.copy()
    while ob.parent is not None:
        m = ob.parent.matrix_basis @ ob.matrix_parent_inverse @ m
        ob = ob.parent
    return m


def set_parent(child, parent):
    """Parent keeping the world transform, with a clean local transform (no parent-inverse)."""
    cw = world_matrix(child)
    child.parent = parent
    child.matrix_parent_inverse = Matrix.Identity(4)
    child.matrix_basis = world_matrix(parent).inverted() @ cw
    return child


def mirror_x(ob, name=None):
    """Duplicate an object mirrored across Blender X (Unity left/right)."""
    dup = ob.copy()
    dup.data = ob.data.copy()
    dup.name = name or (ob.name + "_M")
    link(dup)
    apply_modifiers(dup)
    dup.data.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
    dup.data.flip_normals()
    dup.location.x = -ob.location.x
    dup.rotation_euler = (ob.rotation_euler.x, -ob.rotation_euler.y, -ob.rotation_euler.z)
    return dup


# ----------------------------------------------------------------------------- UV
def box_uv(ob, scale=0.5, world=True, offset=(0.0, 0.0)):
    """Box-projection UVs. scale = UV units per meter (0.5 -> texture repeats every 2 m).
    world=True keeps textures continuous across separate objects (level geometry)."""
    apply_modifiers(ob)
    me = ob.data
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    bm = bmesh.new()
    bm.from_mesh(me)
    uv = bm.loops.layers.uv.active
    mw = world_matrix(ob) if world else Matrix.Identity(4)
    nrm = mw.to_3x3().inverted().transposed()
    for f in bm.faces:
        n = (nrm @ f.normal).normalized()
        ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            p = mw @ l.vert.co
            if ax == 0:
                u, v = p.y * (-1 if n.x > 0 else 1), p.z
            elif ax == 1:
                u, v = p.x * (1 if n.y > 0 else -1), p.z
            else:
                u, v = p.x, p.y
            l[uv].uv = (u * scale + offset[0], v * scale + offset[1])
    bm.to_mesh(me)
    bm.free()
    return ob


# ----------------------------------------------------------------------------- export
def _collect(objs):
    out = []
    for o in objs:
        out.append(o)
        out.extend(o.children_recursive)
    return out


def export_fbx(filename, objs, subdir=""):
    """Export objs (and all their children) to Art/Resources/Models/<subdir>/<filename>.fbx as Y-up/-Z-forward
    with clean transforms at any hierarchy depth. Blender's own "Apply Transform" (bake_space_transform) breaks
    objects nested two or more levels deep, so the conversion is baked here into temporary copies instead:
    every local matrix L becomes G·L·G⁻¹ and every mesh gets G applied (modifiers evaluated first)."""
    ensure_dirs()
    folder = os.path.join(MODELS_DIR, subdir)
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, filename + ".fbx")
    g = axis_conversion(to_forward="-Z", to_up="Y").to_4x4()
    gi = g.inverted()
    dg = bpy.context.evaluated_depsgraph_get()
    originals = _collect(objs)
    copies = {}
    for o in originals:
        if o.type in {"MESH", "CURVE", "SURFACE", "META", "FONT"}:
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
            me.transform(g)
            c = bpy.data.objects.new(o.name + "__fbx", me)
        else:
            c = bpy.data.objects.new(o.name + "__fbx", None)
        bpy.context.scene.collection.objects.link(c)
        copies[o] = c
    for o, c in copies.items():
        if o.parent in copies:
            c.parent = copies[o.parent]
            c.matrix_parent_inverse = Matrix.Identity(4)
            c.matrix_basis = g @ o.matrix_parent_inverse @ o.matrix_basis @ gi
        else:
            c.matrix_basis = world_matrix(o) @ gi
    names = {o: o.name for o in originals}
    for o in originals:
        o.name = o.name + "__src"
    for o, c in copies.items():
        c.name = names[o]
    for o in bpy.context.scene.objects:
        o.select_set(False)
    for c in copies.values():
        c.select_set(True)
    bpy.context.view_layer.objects.active = copies[originals[0]]
    try:
        bpy.ops.export_scene.fbx(
            filepath=path, use_selection=True, object_types={"EMPTY", "MESH"},
            apply_unit_scale=True, apply_scale_options="FBX_SCALE_ALL",
            axis_forward="-Z", axis_up="Y", bake_space_transform=False,
            use_mesh_modifiers=False, mesh_smooth_type="OFF", use_tspace=False,
            add_leaf_bones=False, bake_anim=False, use_custom_props=False,
            path_mode="STRIP", embed_textures=False)
    finally:
        for c in copies.values():
            data = c.data
            bpy.data.objects.remove(c)
            if data is not None:
                bpy.data.meshes.remove(data)
        for o in originals:
            o.name = names[o]
    return path


# ----------------------------------------------------------------------------- preview rendering
def bounds(objs):
    pts = []
    for o in _collect(objs):
        if o.type == "MESH":
            dg = bpy.context.evaluated_depsgraph_get()
            ev = o.evaluated_get(dg)
            pts.extend(ev.matrix_world @ Vector(c) for c in ev.bound_box)
    if not pts:
        return Vector((0, 0, 0)), Vector((1, 1, 1))
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def _look_at(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def _world(color=(0.03, 0.035, 0.05), strength=1.0):
    w = bpy.data.worlds.new("PreviewWorld")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (*color, 1.0)
    bg.inputs["Strength"].default_value = strength
    bpy.context.scene.world = w


def _area(name, loc, target, size, energy, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, "AREA")
    l.size = size
    l.energy = energy
    l.color = color
    ob = link(bpy.data.objects.new(name, l))
    ob.location = loc
    _look_at(ob, target)
    return ob


def render_preview(filename, objs, direction=(-1.0, -1.2, 0.6), res=(1280, 800), samples=64, fov_deg=35,
                   transparent=False, margin=1.15, ortho=False):
    """Studio render of objs to BlenderTools/previews/<filename>.png. direction is camera offset dir (Blender)."""
    ensure_dirs()
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = samples
    scn.cycles.use_denoising = True
    scn.render.resolution_x, scn.render.resolution_y = res
    scn.render.film_transparent = transparent
    scn.view_settings.view_transform = "AgX"
    scn.view_settings.look = "AgX - Medium High Contrast"
    mn, mx = bounds(objs)
    center = (mn + mx) / 2
    radius = (mx - mn).length / 2
    temp = []
    if scn.world is None:
        _world()
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam = link(bpy.data.objects.new("PreviewCam", cam_data))
    temp.append(cam)
    d = Vector(direction).normalized()
    if ortho:
        cam_data.type = "ORTHO"
        cam_data.ortho_scale = radius * 2 * margin
        cam.location = center + d * (radius * 4)
    else:
        cam_data.lens_unit = "FOV"
        cam_data.angle = math.radians(fov_deg)
        dist = radius * margin / math.sin(math.radians(fov_deg) / 2)
        cam.location = center + d * dist
    cam_data.clip_start = 0.01
    cam_data.clip_end = max(1000.0, radius * 20)
    _look_at(cam, center)
    scn.camera = cam
    r = max(radius, 0.2)
    temp.append(_area("Key", center + Vector((-2.5, -2.0, 2.5)) * r, center, 2.5 * r, 900 * r * r, (1.0, 0.95, 0.88)))
    temp.append(_area("Fill", center + Vector((2.5, -1.5, 1.0)) * r, center, 3.0 * r, 350 * r * r, (0.75, 0.85, 1.0)))
    temp.append(_area("Rim", center + Vector((0.5, 3.0, 2.0)) * r, center, 2.0 * r, 700 * r * r, (0.6, 0.9, 1.0)))
    scn.render.filepath = os.path.join(PREVIEW_DIR, filename + ".png")
    bpy.ops.render.render(write_still=True)
    for o in temp:
        bpy.data.objects.remove(o, do_unlink=True)
    return scn.render.filepath


def render_silhouette(path, objs, direction=(-1.0, 0.0, 0.0), res=(512, 256), margin=1.05):
    """White silhouette with alpha (UI icons). Default views the model from its right side, barrel pointing right."""
    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.samples = 8
    scn.cycles.use_denoising = False
    scn.render.film_transparent = True
    scn.render.resolution_x, scn.render.resolution_y = res
    scn.view_settings.view_transform = "Standard"
    scn.view_settings.look = "None"
    white = bpy.data.materials.get("__SilhouetteWhite") or bpy.data.materials.new("__SilhouetteWhite")
    white.use_nodes = True
    nt = white.node_tree
    nt.nodes.clear()
    emis = nt.nodes.new("ShaderNodeEmission")
    emis.inputs["Strength"].default_value = 1.0
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(emis.outputs[0], out.inputs[0])
    scn.view_layers[0].material_override = white
    mn, mx = bounds(objs)
    center = (mn + mx) / 2
    size = mx - mn
    cam_data = bpy.data.cameras.new("SilCam")
    cam_data.type = "ORTHO"
    d = Vector(direction).normalized()
    extent = max(size.y, size.z * res[0] / res[1]) if abs(d.x) > 0.5 else max(size.x, size.z * res[0] / res[1])
    cam_data.ortho_scale = extent * margin
    cam = link(bpy.data.objects.new("SilCam", cam_data))
    cam.location = center + d * (size.length * 2 + 1)
    _look_at(cam, center)
    scn.camera = cam
    scn.render.filepath = path
    bpy.ops.render.render(write_still=True)
    scn.view_layers[0].material_override = None
    bpy.data.objects.remove(cam, do_unlink=True)
    return path
