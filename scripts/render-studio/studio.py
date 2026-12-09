"""
INKAB renderingsstudio för Blender (4.0+).

Renderar varje maskin i manifestet i exakt samma miljö: samma hålkälsbakgrund,
samma ljus, samma kameravinkel, brännvidd, exponering och färghantering. Det
enda som skiljer bilderna åt är maskinen och kamerans avstånd, som räknas fram
så att maskinen fyller bilden lika mycket varje gång.

    blender -b -P scripts/render-studio/studio.py -- \
        --manifest out/render-studio/manifest.json \
        --out out/render-studio/bilder [--samples 128] [--size 1600x1200] \
        [--only rullbana,lattpress] [--scale-true] [--transparent]

--scale-true   Samma kameraavstånd för alla maskiner, så att storlekarna går
               att jämföra (avstånd efter den största maskinen).
--transparent  Genomskinlig bakgrund (PNG med alfa); golvskuggan finns kvar.
"""

import argparse
import json
import math
import os
import sys

import bpy
from mathutils import Vector

# ── Inställningar som är studion ──────────────────────────────────────────
CAMERA_AZIMUTH_DEG = 35.0  # från maskinens inmatningssida, snett framifrån
CAMERA_ELEVATION_DEG = 22.0
FOCAL_LENGTH_MM = 70.0  # lång nog för att inte förvränga långa banor
FRAME_FILL = 0.82  # andel av bildens kortsida som maskinen får ta
BACKDROP_COLOR = (0.70, 0.71, 0.72)  # ljust grafitgrå, neutral
EXPOSURE = 0.0
LOOK = "AgX - Medium High Contrast"
PAINT_HEX = "3d566e"  # samma lack som maskinerna har i appens 3D-vy (MACHINE_TINT)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--manifest", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--samples", type=int, default=128)
    p.add_argument("--size", default="1600x1200")
    p.add_argument("--only", default="")
    p.add_argument("--scale-true", action="store_true")
    p.add_argument("--transparent", action="store_true")
    p.add_argument("--paint", default=PAINT_HEX, help="lackfärg för maskinmaterialet, hex")
    p.add_argument("--keep-materials", action="store_true", help="behåll modellens egna färger")
    return p.parse_args(argv)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_render(args):
    scene = bpy.context.scene
    w, h = (int(v) for v in args.size.lower().split("x"))
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = args.samples
    # Blender från blender.org har OpenImageDenoise; distributionernas paket
    # saknar det ibland. Utan avbrusning jobbar adaptiv sampling i stället.
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = has_oidn()
    if not scene.cycles.use_denoising:
        print("  (ingen OpenImageDenoise i den här Blender — renderar utan avbrusning)", flush=True)
    scene.cycles.max_bounces = 6
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = args.transparent
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if args.transparent else "RGB"
    scene.render.image_settings.compression = 90
    scene.view_settings.view_transform = "AgX" if "AgX" in _enum_items(scene.view_settings, "view_transform") else "Filmic"
    looks = _enum_items(scene.view_settings, "look")
    if LOOK in looks:
        scene.view_settings.look = LOOK
    scene.view_settings.exposure = EXPOSURE
    scene.unit_settings.system = "METRIC"


def has_oidn():
    try:
        import _cycles

        return bool(getattr(_cycles, "with_openimagedenoise", False))
    except ImportError:
        return False


def _enum_items(obj, prop):
    return [i.identifier for i in obj.bl_rna.properties[prop].enum_items]


def setup_world():
    world = bpy.data.worlds.new("Studio")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.9, 0.91, 0.92, 1)
    bg.inputs["Strength"].default_value = 0.15


def make_backdrop(size):
    """Hålkäl: golv som böjer upp i en vägg bakom maskinen, utan synlig skarv."""
    bpy.ops.mesh.primitive_plane_add(size=1)
    plane = bpy.context.object
    plane.name = "Hålkäl"
    mesh = plane.data
    # Bygg profilen själv: golv → kvartscirkel → vägg, extruderad i X.
    import bmesh

    bm = bmesh.new()
    half_w = size * 8
    floor_depth = size * 8
    radius = size * 0.6
    wall_h = size * 1.4
    # Golvet kommer fram mot kameran (−Y), väggen reser sig bakom (+Y).
    profile = [(-floor_depth, 0.0), (0.0, 0.0)]
    for i in range(1, 17):
        a = (math.pi / 2) * i / 16
        profile.append((radius * math.sin(a), radius * (1 - math.cos(a))))
    profile.append((radius, radius + wall_h))
    left = [bm.verts.new((-half_w, y, z)) for y, z in profile]
    right = [bm.verts.new((half_w, y, z)) for y, z in profile]
    for i in range(len(profile) - 1):
        bm.faces.new((left[i], left[i + 1], right[i + 1], right[i]))
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True

    mat = bpy.data.materials.new("Hålkäl")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*BACKDROP_COLOR, 1)
    bsdf.inputs["Roughness"].default_value = 0.85
    mesh.materials.append(mat)
    return plane


def area_light(name, location, target, size, energy, color=(1, 1, 1)):
    data = bpy.data.lights.new(name, "AREA")
    data.shape = "RECTANGLE"
    data.size = size
    data.size_y = size * 0.6
    data.energy = energy
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    direction = Vector(target) - Vector(location)
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return obj


def setup_lights(radius, center):
    """Trepunktsljus i skala med maskinen, så att ljuset ser likadant ut."""
    r = radius
    c = Vector(center)
    # Energi skalas med avståndet i kvadrat så att belysningen på maskinen blir
    # densamma oavsett storlek.
    k = r * r
    area_light("Huvudljus", c + Vector((-1.6 * r, -2.2 * r, 2.4 * r)), c, 2.2 * r, 120 * k, (1.0, 0.98, 0.95))
    area_light("Fyllnad", c + Vector((2.6 * r, -1.4 * r, 1.2 * r)), c, 2.8 * r, 35 * k, (0.95, 0.97, 1.0))
    area_light("Kantljus", c + Vector((0.6 * r, 2.4 * r, 2.6 * r)), c, 1.6 * r, 90 * k)
    area_light("Tak", c + Vector((0, 0, 3.2 * r)), c, 3.5 * r, 25 * k)


def import_model(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    objs = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in objs if o.type == "MESH"]
    return objs, meshes


def bounds(meshes):
    lo = Vector((math.inf,) * 3)
    hi = Vector((-math.inf,) * 3)
    for o in meshes:
        for corner in o.bound_box:
            p = o.matrix_world @ Vector(corner)
            lo = Vector(map(min, lo, p))
            hi = Vector(map(max, hi, p))
    return lo, hi


def place_on_floor(objs, meshes):
    """Centrera maskinen i X/Y och ställ den på golvet."""
    bpy.context.view_layer.update()
    lo, hi = bounds(meshes)
    offset = Vector((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))
    for o in objs:
        if o.parent is None:
            o.location += offset
    bpy.context.view_layer.update()
    return bounds(meshes)


def fix_normals(meshes):
    """Släng exportens egna normaler och låt Blender räkna fram dem.

    De sparade normalerna överlever inte resan genom komprimeringen: Cycles
    ritar då maskinen kolsvart. Platta ytor med mjuka rundningar (30°) är
    dessutom det som ser ut som plåt och rör.
    """
    for o in meshes:
        me = o.data
        if me.has_custom_normals:
            bpy.context.view_layer.objects.active = o
            bpy.ops.mesh.customdata_custom_splitnormals_clear()
        for poly in me.polygons:
            poly.use_smooth = True
        if hasattr(me, "use_auto_smooth"):
            me.use_auto_smooth = True
            me.auto_smooth_angle = math.radians(30)
        else:  # Blender 4.1+
            bpy.context.view_layer.objects.active = o
            o.select_set(True)
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(30))
            o.select_set(False)


def srgb_to_linear(hex_color):
    def channel(c):
        c = c / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    h = hex_color.lstrip("#")
    return tuple(channel(int(h[i : i + 2], 16)) for i in (0, 2, 4))


def paint_materials(meshes, hex_color):
    """Konverterarens grå standardmaterial ("maskin") får INKAB-lacken.

    Material med andra namn har konstruktören satt själv — de lämnas.
    """
    color = (*srgb_to_linear(hex_color), 1)
    for o in meshes:
        for slot in o.material_slots:
            mat = slot.material
            if not mat or not mat.name.startswith("maskin") or not mat.use_nodes:
                continue
            for node in mat.node_tree.nodes:
                if node.type == "BSDF_PRINCIPLED":
                    node.inputs["Base Color"].default_value = color
                    node.inputs["Metallic"].default_value = 0.35
                    node.inputs["Roughness"].default_value = 0.42
                    if "Coat Weight" in node.inputs:
                        node.inputs["Coat Weight"].default_value = 0.25
                        node.inputs["Coat Roughness"].default_value = 0.2


def tidy_materials(meshes):
    """CAD-export ger ofta helt släta eller helt matta ytor — jämna ut dem lite."""
    seen = set()
    for o in meshes:
        for slot in o.material_slots:
            mat = slot.material
            if not mat or mat.name in seen or not mat.use_nodes:
                continue
            seen.add(mat.name)
            for node in mat.node_tree.nodes:
                if node.type == "BSDF_PRINCIPLED":
                    rough = node.inputs["Roughness"]
                    if not rough.is_linked:
                        rough.default_value = min(max(rough.default_value, 0.3), 0.8)


def setup_camera(center, radius, lo=None, hi=None):
    data = bpy.data.cameras.new("Kamera")
    data.lens = FOCAL_LENGTH_MM
    data.sensor_width = 36
    cam = bpy.data.objects.new("Kamera", data)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    scene = bpy.context.scene
    aspect = scene.render.resolution_x / scene.render.resolution_y
    # Halva synvinkeln längs bildens kortsida.
    sensor_short = data.sensor_width / max(aspect, 1 / aspect)
    half_fov = math.atan(sensor_short / (2 * data.lens))
    distance = radius / math.sin(half_fov) / FRAME_FILL

    az = math.radians(CAMERA_AZIMUTH_DEG)
    el = math.radians(CAMERA_ELEVATION_DEG)
    # -Y är framsidan (mot betraktaren), maskinens flöde går längs X.
    back = Vector((-math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    if lo is not None:
        # Passa in lådans åtta hörn i bilden i stället för den omskrivna
        # sfären: en lång rullbana blir annars en liten streck mitt i bilden.
        fwd = -back
        right = fwd.cross(Vector((0, 0, 1))).normalized()
        up = right.cross(fwd).normalized()
        tan_y = math.tan(half_fov) * FRAME_FILL / min(aspect, 1)
        tan_x = tan_y * aspect
        distance = 0.0
        for cx in (lo.x, hi.x):
            for cy in (lo.y, hi.y):
                for cz in (lo.z, hi.z):
                    p = Vector((cx, cy, cz)) - Vector(center)
                    depth = p.dot(fwd)
                    distance = max(distance, abs(p.dot(right)) / tan_x - depth, abs(p.dot(up)) / tan_y - depth)
    cam.location = Vector(center) + back * distance
    cam.rotation_euler = (Vector(center) - cam.location).to_track_quat("-Z", "Y").to_euler()
    data.clip_end = distance * 10
    return cam


def render_one(entry, args, base_dir, fixed_radius=None):
    reset_scene()
    setup_render(args)
    setup_world()

    objs, meshes = import_model(os.path.join(base_dir, entry["file"]))
    if not meshes:
        print(f"! {entry['id']}: inga ytor i modellen", flush=True)
        return None
    fix_normals(meshes)
    tidy_materials(meshes)
    if not args.keep_materials:
        paint_materials(meshes, args.paint)
    lo, hi = place_on_floor(objs, meshes)
    center = (lo + hi) / 2
    radius = (hi - lo).length / 2
    frame_radius = fixed_radius or radius

    make_backdrop(max(frame_radius * 2.2, 2.0)).location = (0, max(hi.y, 0) + frame_radius * 0.6, 0)
    setup_lights(frame_radius, center)
    if fixed_radius:
        setup_camera(center, frame_radius)
    else:
        setup_camera(center, frame_radius, lo, hi)

    target = os.path.join(args.out, f"{entry['id']}.png")
    bpy.context.scene.render.filepath = target
    bpy.ops.render.render(write_still=True)
    print(f"✓ {entry['id']} → {target}", flush=True)
    return radius


def main():
    args = parse_args()
    os.makedirs(args.out, exist_ok=True)
    base_dir = os.path.dirname(os.path.abspath(args.manifest))
    with open(args.manifest, encoding="utf-8") as f:
        manifest = json.load(f)
    if args.only:
        wanted = set(args.only.split(","))
        manifest = [e for e in manifest if e["id"] in wanted]

    fixed = None
    if args.scale_true:
        # Mät alla först, rendera sedan med den största radien.
        radii = []
        for e in manifest:
            reset_scene()
            _, meshes = import_model(os.path.join(base_dir, e["file"]))
            if meshes:
                lo, hi = bounds(meshes)
                radii.append((hi - lo).length / 2)
        fixed = max(radii) if radii else None

    for entry in manifest:
        render_one(entry, args, base_dir, fixed)


main()
