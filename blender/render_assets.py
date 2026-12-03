import bpy
import bmesh
import math
import os
import json
from mathutils import Vector, Euler
from bpy_extras.object_utils import world_to_camera_view

OUT_DIR = r"c:\Users\AdminM\Documents\BinaryGame\assets\rendered"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_render(res_x=256, res_y=256, samples=32):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transmission_bounces = 2
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 88

    scene.view_settings.view_transform = 'Filmic'
    scene.view_settings.look = 'Medium High Contrast'
    scene.view_settings.exposure = 0.15

    # Subtle rich dark-indigo ambient world
    world = bpy.data.worlds.new("CyberWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.04, 0.06, 0.14, 1.0)
        bg.inputs[1].default_value = 0.35


def make_mat(name, color, metallic=0.1, roughness=0.3, emission=None, emit_strength=0.0, clearcoat=0.3):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Clearcoat" in bsdf.inputs:
        bsdf.inputs["Clearcoat"].default_value = clearcoat
    if emission is not None and emit_strength > 0:
        bsdf.inputs["Emission"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    return mat


def get_palette():
    return {
        "slate": make_mat("slate", (0.07, 0.10, 0.19), metallic=0.18, roughness=0.30, clearcoat=0.4),
        "slate_mid": make_mat("slate_mid", (0.12, 0.17, 0.29), metallic=0.20, roughness=0.28, clearcoat=0.35),
        "slate_dark": make_mat("slate_dark", (0.035, 0.045, 0.09), metallic=0.25, roughness=0.22, clearcoat=0.5),
        "white": make_mat("white", (0.86, 0.91, 0.98), metallic=0.05, roughness=0.22, clearcoat=0.55),
        "metal": make_mat("metal", (0.48, 0.57, 0.72), metallic=0.85, roughness=0.24, clearcoat=0.2),
        "bronze": make_mat("bronze", (0.82, 0.45, 0.22), metallic=0.88, roughness=0.22, clearcoat=0.3),
        "gold": make_mat("gold", (1.0, 0.72, 0.18), metallic=0.92, roughness=0.18, clearcoat=0.4),
        "visor": make_mat("visor", (0.02, 0.03, 0.07), metallic=0.1, roughness=0.05, clearcoat=1.0),
        "cyan": make_mat("cyan", (0.0, 0.94, 1.0), metallic=0.0, roughness=0.15, emission=(0.0, 0.94, 1.0), emit_strength=6.5),
        "cyan_soft": make_mat("cyan_soft", (0.0, 0.85, 1.0), metallic=0.1, roughness=0.2, emission=(0.0, 0.85, 1.0), emit_strength=2.8),
        "magenta": make_mat("magenta", (1.0, 0.15, 0.58), metallic=0.0, roughness=0.15, emission=(1.0, 0.15, 0.58), emit_strength=6.5),
        "lime": make_mat("lime", (0.58, 1.0, 0.08), metallic=0.0, roughness=0.15, emission=(0.58, 1.0, 0.08), emit_strength=6.0),
        "gold_glow": make_mat("gold_glow", (1.0, 0.80, 0.22), metallic=0.1, roughness=0.15, emission=(1.0, 0.78, 0.20), emit_strength=5.5),
        "violet": make_mat("violet", (0.64, 0.30, 1.0), metallic=0.0, roughness=0.15, emission=(0.64, 0.30, 1.0), emit_strength=6.0),
        "orange": make_mat("orange", (1.0, 0.38, 0.12), metallic=0.0, roughness=0.15, emission=(1.0, 0.36, 0.10), emit_strength=6.0),
        "red_rgb": make_mat("red_rgb", (1.0, 0.16, 0.22), metallic=0.0, roughness=0.15, emission=(1.0, 0.16, 0.22), emit_strength=5.5),
        "green_rgb": make_mat("green_rgb", (0.12, 0.95, 0.42), metallic=0.0, roughness=0.15, emission=(0.12, 0.95, 0.42), emit_strength=5.5),
        "blue_rgb": make_mat("blue_rgb", (0.16, 0.48, 1.0), metallic=0.0, roughness=0.15, emission=(0.16, 0.48, 1.0), emit_strength=5.5),
        "off_led": make_mat("off_led", (0.16, 0.22, 0.34), metallic=0.1, roughness=0.35),
    }


def smooth_bevel(obj, width=0.06, segments=2):
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new("Bevel", 'BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    for poly in obj.data.polygons:
        poly.use_smooth = True
    obj.data.use_auto_smooth = True
    obj.data.auto_smooth_angle = math.radians(38)


def smooth_shade(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True
    obj.data.use_auto_smooth = True
    obj.data.auto_smooth_angle = math.radians(45)


def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def add_box(name, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), mat=None, bevel=0.06):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        smooth_bevel(obj, bevel, 2)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_cyl(name, verts=24, r=0.5, d=0.4, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.03):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    if bevel > 0:
        smooth_bevel(obj, bevel, 2)
    else:
        smooth_shade(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_cone(name, verts=6, r1=0.5, r2=0.05, d=0.6, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    smooth_shade(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_sphere(name, r=0.5, segs=24, rings=16, loc=(0, 0, 0), scale=(1, 1, 1), mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    smooth_shade(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_ico(name, r=0.5, subdiv=1, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=r, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if mat:
        assign_mat(obj, mat)
    return obj


def add_torus(name, major=0.6, minor=0.06, maj_seg=36, min_seg=14, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major, minor_radius=minor,
        major_segments=maj_seg, minor_segments=min_seg,
        location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    smooth_shade(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def setup_studio_lights(scale=1.0):
    def add_area(name, loc, rot, energy, size, color):
        bpy.ops.object.light_add(type='AREA', location=loc, rotation=rot)
        l = bpy.context.active_object
        l.name = name
        l.data.energy = energy
        l.data.size = size
        l.data.color = color
        return l

    add_area("Key", (4*scale, -4*scale, 6.5*scale), (math.radians(38), 0, math.radians(42)), 380*scale*scale, 4.5*scale, (0.96, 0.98, 1.0))
    add_area("RimCyan", (-5*scale, -2*scale, 3.2*scale), (math.radians(65), 0, math.radians(-68)), 240*scale*scale, 3.5*scale, (0.12, 0.88, 1.0))
    add_area("RimMag", (3.5*scale, 5.2*scale, 3.0*scale), (math.radians(68), 0, math.radians(145)), 210*scale*scale, 3.5*scale, (1.0, 0.22, 0.65))
    add_area("FillBottom", (0, -3*scale, -3.5*scale), (math.radians(140), 0, 0), 80*scale*scale, 5.0*scale, (0.35, 0.55, 1.0))


def setup_iso_camera(target=(0, 0, 0), dist=6.5, elev_deg=33, azim_deg=-42, ortho_scale=3.4):
    bpy.ops.object.camera_add()
    cam = bpy.context.active_object
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = ortho_scale
    cam.data.clip_start = 0.1
    cam.data.clip_end = 200.0
    az = math.radians(azim_deg)
    el = math.radians(elev_deg)
    tx, ty, tz = target
    cx = tx + dist * math.cos(el) * math.sin(az)
    cy = ty - dist * math.cos(el) * math.cos(az)
    cz = tz + dist * math.sin(el)
    cam.location = (cx, cy, cz)
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam


def render_to(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"RENDERED: {filename}")


# ============================================================
# 1. FLOATING ISOMETRIC CIRCUIT ARCHIPELAGO (HUB WORLD)
# ============================================================
def build_hub_island():
    clear_scene()
    setup_render(1280, 760, samples=44)
    P = get_palette()
    setup_studio_lights(scale=3.4)

    # Island node positions in 3D world space (scenic S-curve + central hub)
    nodes = {
        "workshop": (0.0, -0.35, 0.35, 1.55, P["gold_glow"]),
        "d1": (-5.1, -1.65, 0.0, 1.45, P["cyan"]),
        "d2": (-3.0, 1.75, 0.25, 1.45, P["cyan"]),
        "d3": (0.15, 2.75, 0.45, 1.50, P["magenta"]),
        "d4": (3.35, 1.45, 0.30, 1.45, P["lime"]),
        "d5": (4.95, -1.55, 0.20, 1.45, P["violet"]),
        "d6": (1.65, -3.15, 0.65, 1.68, P["gold_glow"]),
    }

    def build_hex_island(key, x, y, z, radius, glow_mat):
        # Main bevelled hex deck
        add_cyl(f"isl_top_{key}", verts=6, r=radius, d=0.42, loc=(x, y, z), mat=P["slate"], bevel=0.07)
        # Inner slightly raised deck
        add_cyl(f"isl_in_{key}", verts=6, r=radius*0.84, d=0.14, loc=(x, y, z+0.22), mat=P["slate_mid"], bevel=0.04)
        # Glowing neon hex trim ring
        add_torus(f"isl_trim_{key}", major=radius*0.92, minor=0.045, maj_seg=6, min_seg=10,
                  loc=(x, y, z+0.18), rot=(0, 0, math.radians(30)), mat=glow_mat)
        # Central teleport pad disc
        add_cyl(f"isl_pad_{key}", verts=24, r=radius*0.44, d=0.07, loc=(x, y, z+0.30), mat=P["slate_dark"], bevel=0.02)
        add_torus(f"isl_padring_{key}", major=radius*0.45, minor=0.032, maj_seg=28, min_seg=10,
                  loc=(x, y, z+0.33), mat=glow_mat)
        # Floating inverted crystal underbelly
        add_cone(f"isl_under1_{key}", verts=6, r1=radius*0.88, r2=0.14, d=1.15,
                 loc=(x, y, z-0.78), rot=(math.radians(180), 0, 0), mat=P["slate_dark"])
        add_cone(f"isl_under2_{key}", verts=6, r1=radius*0.42, r2=0.02, d=0.75,
                 loc=(x, y, z-1.55), rot=(math.radians(180), 0, math.radians(30)), mat=glow_mat)

        # Corner crystal accents on outer rim
        for ang_deg in (45, 225):
            ang = math.radians(ang_deg)
            cx = x + math.cos(ang) * radius * 0.72
            cy = y + math.sin(ang) * radius * 0.72
            add_cone(f"crys_{key}_{ang_deg}", verts=5, r1=0.13, r2=0.01, d=0.45,
                     loc=(cx, cy, z+0.44), rot=(math.radians(8), math.radians(-6), ang), mat=glow_mat)

    for k, (x, y, z, r, gm) in nodes.items():
        build_hex_island(k, x, y, z, r, gm)

    # Energy Conduit Bridges between islands
    bridges = [
        ("d1", "d2"),
        ("d2", "d3"),
        ("d3", "d4"),
        ("d4", "d5"),
        ("d5", "d6"),
        ("d1", "workshop"),
        ("d3", "workshop"),
        ("d5", "workshop"),
        ("d6", "workshop"),
    ]
    for i, (a, b) in enumerate(bridges):
        ax, ay, az = nodes[a][:3]
        bx, by, bz = nodes[b][:3]
        v = Vector((bx - ax, by - ay, bz - az))
        length = v.length
        mid = Vector(((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2 + 0.08))
        yaw = math.atan2(v.y, v.x)
        pitch = -math.asin(v.z / length)
        # Bridge deck
        add_box(f"bridge_{i}", loc=mid, scale=(length * 0.78, 0.36, 0.10),
                rot=(0, pitch, yaw), mat=P["slate_mid"], bevel=0.02)
        # Center glowing trace
        add_box(f"bridge_glow_{i}", loc=(mid.x, mid.y, mid.z + 0.055), scale=(length * 0.74, 0.08, 0.03),
                rot=(0, pitch, yaw), mat=P["cyan_soft"], bevel=0.0)

    # Decorative floating mini-rocks around perimeter for sci-fi archipelago depth
    deco_rocks = [
        (-6.8, 0.6, -0.4, 0.45, P["cyan"]),
        (-4.5, -3.8, -0.6, 0.38, P["magenta"]),
        (-1.6, 4.3, 0.1, 0.42, P["violet"]),
        (2.4, 3.8, 0.2, 0.35, P["lime"]),
        (6.4, 0.5, -0.2, 0.46, P["cyan"]),
        (4.6, -3.7, -0.5, 0.40, P["gold_glow"]),
        (-1.7, -3.5, -0.3, 0.44, P["cyan"]),
    ]
    for i, (rx, ry, rz, rr, gm) in enumerate(deco_rocks):
        add_cyl(f"rock_{i}", verts=6, r=rr, d=0.22, loc=(rx, ry, rz), mat=P["slate"], bevel=0.03)
        add_cone(f"rock_u_{i}", verts=6, r1=rr*0.85, r2=0.03, d=0.55,
                 loc=(rx, ry, rz-0.36), rot=(math.radians(180), 0, 0), mat=P["slate_dark"])
        add_ico(f"rock_gem_{i}", r=rr*0.28, subdiv=0, loc=(rx, ry, rz+0.26), mat=gm)

    # Place subtle miniature 3D landmarks on the 6 pads?
    # Better: We render crisp separate landmark sprites so they can pulse/glow/scale interactively in Canvas!
    # We keep the island pads clean and crisp with glowing rings so the landmarks sit right on top seamlessly.

    cam = setup_iso_camera(target=(0.15, -0.25, -0.25), dist=24.0, elev_deg=35.264, azim_deg=-26, ortho_scale=15.4)
    bpy.context.view_layer.update()

    # Export exact screen-space normalized coordinates (u: 0..1 left-to-right, v: 0..1 top-to-bottom)
    scene = bpy.context.scene
    coords = {"nodes": {}, "bridges": bridges, "shards": []}
    for k, (x, y, z, r, _) in nodes.items():
        co = world_to_camera_view(scene, cam, Vector((x, y, z + 0.34)))
        coords["nodes"][k] = {"x": round(co.x, 4), "y": round(1.0 - co.y, 4)}

    # 8 collectible shards placed nicely along bridges and scenic edges
    shard_pairs = [
        ("d1", "d2", 0.5),
        ("d2", "d3", 0.5),
        ("d3", "d4", 0.5),
        ("d4", "d5", 0.5),
        ("d5", "d6", 0.5),
        ("d1", "workshop", 0.5),
        ("d3", "workshop", 0.52),
        ("d6", "workshop", 0.5),
    ]
    for i, (a, b, t) in enumerate(shard_pairs):
        ax, ay, az = nodes[a][:3]
        bx, by, bz = nodes[b][:3]
        px = ax + (bx - ax) * t
        py = ay + (by - ay) * t
        pz = az + (bz - az) * t + 0.32
        co = world_to_camera_view(scene, cam, Vector((px, py, pz)))
        coords["shards"].append({"id": i, "x": round(co.x, 4), "y": round(1.0 - co.y, 4)})

    with open(os.path.join(OUT_DIR, "hub_coords.json"), "w") as f:
        json.dump(coords, f, indent=2)

    render_to("hub_island.webp")


# ============================================================
# 2. SIX UNIQUE 3D DISTRICT LANDMARKS
# ============================================================
def build_d1_switchyard():
    clear_scene()
    setup_render(256, 256, samples=32)
    P = get_palette()
    setup_studio_lights(1.1)
    # Hex plinth
    add_cyl("base", verts=6, r=1.15, d=0.25, loc=(0, 0, -0.55), mat=P["slate"], bevel=0.05)
    add_torus("ring", major=1.08, minor=0.04, maj_seg=6, min_seg=10, loc=(0, 0, -0.43), rot=(0, 0, math.radians(30)), mat=P["cyan"])
    # Main capacitor tower
    add_box("console", loc=(-0.15, 0.1, 0.05), scale=(1.1, 0.72, 0.95), mat=P["slate_mid"], bevel=0.07)
    # Glowing oscilloscope screen
    add_box("screen", loc=(-0.15, -0.25, 0.12), scale=(0.86, 0.08, 0.52), mat=P["visor"], bevel=0.02)
    # Sine wave bar inside screen (stepped digital look)
    wave_y = [-0.14, 0.0, 0.14, 0.08, -0.08, 0.12]
    for i, wz in enumerate(wave_y):
        add_box(f"wv_{i}", loc=(-0.48 + i*0.13, -0.30, 0.12 + wz), scale=(0.09, 0.05, 0.10), mat=P["cyan"], bevel=0.01)
    # Twin glowing copper/cyan coils on right
    for cy in (-0.22, 0.25):
        add_cyl(f"coil_{cy}", verts=16, r=0.22, d=0.95, loc=(0.68, cy, 0.05), mat=P["metal"], bevel=0.03)
        for z in (-0.22, 0.0, 0.22):
            add_torus(f"cr_{cy}_{z}", major=0.24, minor=0.04, loc=(0.68, cy, z), mat=P["gold_glow"])
        add_sphere(f"cap_{cy}", r=0.16, loc=(0.68, cy, 0.58), mat=P["cyan"])
    # Dish antenna on top
    add_cyl("mast", verts=12, r=0.06, d=0.55, loc=(-0.3, 0.15, 0.75), mat=P["metal"], bevel=0.01)
    add_sphere("orb", r=0.14, loc=(-0.3, 0.15, 1.05), mat=P["gold_glow"])
    setup_iso_camera(target=(0.05, 0.0, 0.12), dist=7.0, elev_deg=30, azim_deg=-35, ortho_scale=3.1)
    render_to("d1_switchyard.webp")


def build_d2_nibble_dash():
    clear_scene()
    setup_render(256, 256, samples=32)
    P = get_palette()
    setup_studio_lights(1.1)
    # Sleek angled highway deck
    add_box("track", loc=(0, 0, -0.5), scale=(1.45, 2.0, 0.20), mat=P["slate"], bevel=0.04)
    for x in (-0.64, 0.64):
        add_box(f"rail_{x}", loc=(x, 0, -0.37), scale=(0.09, 1.95, 0.08), mat=P["cyan"], bevel=0.02)
    # 4 Bit speed chevron gates (representing 4-bit Nibble!)
    cols = [P["cyan"], P["magenta"], P["cyan"], P["gold_glow"]]
    for i, y in enumerate((-0.65, -0.22, 0.22, 0.65)):
        add_torus(f"arch_{i}", major=0.72, minor=0.075, maj_seg=24, min_seg=12,
                  loc=(0, y, 0.12), rot=(math.radians(90), 0, 0), mat=cols[i])
        add_box(f"pillarL_{i}", loc=(-0.68, y, -0.15), scale=(0.14, 0.14, 0.65), mat=P["white"], bevel=0.03)
        add_box(f"pillarR_{i}", loc=(0.68, y, -0.15), scale=(0.14, 0.14, 0.65), mat=P["white"], bevel=0.03)
    # Center glowing speed arrow on track
    add_cone("arrow", verts=3, r1=0.35, r2=0.02, d=0.45, loc=(0, -0.3, -0.35),
             rot=(math.radians(90), 0, 0), mat=P["magenta"])
    setup_iso_camera(target=(0, 0, 0.05), dist=7.0, elev_deg=30, azim_deg=-38, ortho_scale=3.15)
    render_to("d2_nibble_dash.webp")


def build_d3_byte_blast():
    clear_scene()
    setup_render(256, 256, samples=32)
    P = get_palette()
    setup_studio_lights(1.1)
    add_cyl("base", verts=6, r=1.15, d=0.22, loc=(0, 0, -0.62), mat=P["slate"], bevel=0.05)
    # Stacked Block-Blast × Balatro glossy glowing cubes!
    blocks = [
        (-0.42, -0.38, -0.20, 0.44, P["cyan"]),
        (0.08, -0.38, -0.20, 0.44, P["slate_mid"]),
        (0.56, -0.38, -0.20, 0.44, P["magenta"]),
        (-0.42, 0.14, -0.20, 0.44, P["slate_mid"]),
        (0.08, 0.14, -0.20, 0.44, P["gold_glow"]),
        (0.56, 0.14, -0.20, 0.44, P["cyan"]),
        (-0.18, -0.12, 0.30, 0.48, P["magenta"]),
        (0.36, -0.12, 0.30, 0.48, P["white"]),
    ]
    for i, (bx, by, bz, s, m) in enumerate(blocks):
        add_box(f"blk_{i}", loc=(bx, by, bz), scale=(s, s, s), mat=m, bevel=0.06)
    # Floating golden diamond cube on top!
    add_box("top_cube", loc=(0.06, -0.05, 0.92), scale=(0.48, 0.48, 0.48),
            rot=(math.radians(24), math.radians(32), math.radians(45)), mat=P["gold_glow"], bevel=0.07)
    add_torus("halo", major=0.72, minor=0.035, loc=(0.06, -0.05, 0.90), rot=(math.radians(15), math.radians(-12), 0), mat=P["cyan"])
    setup_iso_camera(target=(0.05, -0.05, 0.18), dist=7.0, elev_deg=32, azim_deg=-38, ortho_scale=3.2)
    render_to("d3_byte_blast.webp")


def build_d4_packet_patch():
    clear_scene()
    setup_render(256, 256, samples=32)
    P = get_palette()
    setup_studio_lights(1.1)
    # Non-violent Shield Beacon & Signal Dish
    add_cyl("base", verts=8, r=1.12, d=0.28, loc=(0, 0, -0.58), mat=P["slate"], bevel=0.05)
    add_cyl("hub", verts=16, r=0.72, d=0.58, loc=(0, 0, -0.16), mat=P["white"], bevel=0.07)
    add_torus("ring1", major=0.82, minor=0.06, loc=(0, 0, -0.12), mat=P["lime"])
    # Upper glowing crystal shield beacon
    add_ico("crystal", r=0.48, subdiv=0, loc=(0, 0, 0.62), scale=(0.85, 0.85, 1.25), mat=P["lime"])
    add_torus("orbit1", major=0.88, minor=0.04, loc=(0, 0, 0.58), rot=(math.radians(58), math.radians(22), 0), mat=P["cyan"])
    add_torus("orbit2", major=0.88, minor=0.04, loc=(0, 0, 0.58), rot=(math.radians(-58), math.radians(22), 0), mat=P["gold_glow"])
    # 3 protective shield pylons
    for k in range(3):
        a = math.radians(k * 120 + 30)
        add_box(f"pyl_{k}", loc=(math.cos(a)*0.86, math.sin(a)*0.86, 0.08),
                scale=(0.18, 0.24, 0.82), rot=(0, 0, a), mat=P["slate_mid"], bevel=0.04)
    setup_iso_camera(target=(0, 0, 0.18), dist=7.0, elev_deg=30, azim_deg=-38, ortho_scale=3.25)
    render_to("d4_packet_patch.webp")


def build_d5_data_foundry():
    clear_scene()
    setup_render(256, 256, samples=32)
    P = get_palette()
    setup_studio_lights(1.1)
    add_cyl("base", verts=6, r=1.15, d=0.22, loc=(0, 0, -0.62), mat=P["slate"], bevel=0.05)
    # Central Holo-Prism pyramid
    add_cone("prism", verts=4, r1=0.68, r2=0.04, d=1.18, loc=(0, 0, 0.18), rot=(0, 0, math.radians(45)), mat=P["white"])
    add_torus("ring", major=0.88, minor=0.045, loc=(0, 0, 0.15), rot=(math.radians(20), math.radians(-18), 0), mat=P["violet"])
    # Orbiting RGB + Sound/Pixel spheres/cubes!
    add_box("pix_r", loc=(-0.78, -0.30, 0.35), scale=(0.34, 0.34, 0.34), rot=(0.3, 0.4, 0.2), mat=P["red_rgb"], bevel=0.05)
    add_box("pix_g", loc=(0.78, -0.25, 0.45), scale=(0.34, 0.34, 0.34), rot=(-0.2, 0.3, 0.5), mat=P["green_rgb"], bevel=0.05)
    add_box("pix_b", loc=(0.0, 0.72, 0.58), scale=(0.34, 0.34, 0.34), rot=(0.4, -0.3, 0.1), mat=P["blue_rgb"], bevel=0.05)
    add_sphere("sound_orb", r=0.22, loc=(0.0, -0.15, 0.98), mat=P["gold_glow"])
    setup_iso_camera(target=(0, 0.05, 0.22), dist=7.0, elev_deg=30, azim_deg=-38, ortho_scale=3.25)
    render_to("d5_data_foundry.webp")


def build_d6_gigacore(filename="d6_gigacore.webp", res=256, samples=32):
    clear_scene()
    setup_render(res, res, samples=samples)
    P = get_palette()
    setup_studio_lights(1.25)
    # Monumental Quantum Mainframe Core (0xFFFF)
    add_ico("core_inner", r=0.58, subdiv=0, loc=(0, 0, 0.15), mat=P["gold_glow"])
    # Armored equatorial shell fragments
    for k in range(4):
        a = math.radians(k * 90 + 45)
        add_box(f"shell_{k}", loc=(math.cos(a)*0.66, math.sin(a)*0.66, 0.15),
                scale=(0.24, 0.42, 0.62), rot=(0, 0, a), mat=P["white"], bevel=0.05)
    # Triple concentric gyro-rings (10-bit, 12-bit, 16-bit!)
    add_torus("g1", major=0.98, minor=0.065, loc=(0, 0, 0.15), rot=(math.radians(72), math.radians(18), 0), mat=P["cyan"])
    add_torus("g2", major=1.22, minor=0.055, loc=(0, 0, 0.15), rot=(math.radians(-62), math.radians(38), 0), mat=P["magenta"])
    add_torus("g3", major=1.42, minor=0.05, loc=(0, 0, 0.15), rot=(math.radians(22), math.radians(-26), 0), mat=P["gold"])
    # Crown spire & lower anchor
    add_cone("top_spire", verts=6, r1=0.26, r2=0.02, d=0.55, loc=(0, 0, 1.05), mat=P["slate_mid"])
    add_cone("bot_spire", verts=6, r1=0.26, r2=0.02, d=0.55, loc=(0, 0, -0.75), rot=(math.radians(180), 0, 0), mat=P["slate_mid"])
    setup_iso_camera(target=(0, 0, 0.15), dist=8.0, elev_deg=26, azim_deg=-35, ortho_scale=3.45)
    render_to(filename)


# ============================================================
# 3. FOUR UNLOCKABLE 3D HOVER-BOT SKINS
# ============================================================
def build_bot(filename, body_mat_key, trim_mat_key, glow_mat_key, variant="aero"):
    clear_scene()
    setup_render(220, 220, samples=32)
    P = get_palette()
    setup_studio_lights(1.0)
    body_m = P[body_mat_key]
    trim_m = P[trim_mat_key]
    glow_m = P[glow_mat_key]

    # Hover thruster ring underneath
    add_torus("hover_ring", major=0.56, minor=0.065, loc=(0, 0, -0.58), mat=glow_m)
    add_cone("thruster", verts=16, r1=0.38, r2=0.22, d=0.30, loc=(0, 0, -0.40), mat=P["slate_dark"])

    if variant == "aero":
        # Rounded sleek white/cyan droid
        add_sphere("body", r=0.68, loc=(0, 0, 0.14), scale=(1.0, 0.95, 0.92), mat=body_m)
        add_box("visor", loc=(0, -0.52, 0.22), scale=(0.82, 0.28, 0.40), mat=P["visor"], bevel=0.09)
        for ex in (-0.20, 0.20):
            add_sphere(f"eye_{ex}", r=0.10, loc=(ex, -0.64, 0.24), scale=(1.0, 0.5, 1.25), mat=glow_m)
        # Cute ear pods & antennae
        for sx in (-0.70, 0.70):
            add_cyl(f"ear_{sx}", verts=16, r=0.18, d=0.16, loc=(sx, 0, 0.22), rot=(0, math.radians(90), 0), mat=trim_m, bevel=0.04)
        add_cyl("ant", verts=10, r=0.035, d=0.38, loc=(0, 0.08, 0.92), mat=P["metal"], bevel=0.01)
        add_sphere("ant_tip", r=0.09, loc=(0, 0.08, 1.12), mat=glow_m)

    elif variant == "pulse":
        # Obsidian + hot-magenta sleek cyber-racer
        add_box("body", loc=(0, 0, 0.14), scale=(1.05, 1.05, 0.92), mat=body_m, bevel=0.22)
        add_box("visor", loc=(0, -0.48, 0.20), scale=(0.88, 0.22, 0.34), mat=P["visor"], bevel=0.06)
        add_box("eye_bar", loc=(0, -0.59, 0.22), scale=(0.66, 0.08, 0.11), mat=glow_m, bevel=0.02)
        # Swept aero fins
        for sx, sgn in ((-0.74, -1), (0.74, 1)):
            add_box(f"wing_{sx}", loc=(sx, 0.12, 0.22), scale=(0.45, 0.16, 0.58),
                    rot=(math.radians(18), math.radians(sgn*22), math.radians(sgn*16)), mat=trim_m, bevel=0.04)
            add_box(f"wglow_{sx}", loc=(sx + sgn*0.18, 0.14, 0.30), scale=(0.08, 0.18, 0.48),
                    rot=(math.radians(18), math.radians(sgn*22), math.radians(sgn*16)), mat=glow_m, bevel=0.01)

    elif variant == "vector":
        # Faceted hexagonal emerald-lime explorer bot
        add_cyl("body", verts=6, r=0.72, d=0.92, loc=(0, 0, 0.16), mat=body_m, bevel=0.10)
        add_box("visor", loc=(0, -0.56, 0.24), scale=(0.82, 0.20, 0.34), mat=P["visor"], bevel=0.05)
        for ex in (-0.22, 0.0, 0.22):
            add_box(f"dot_{ex}", loc=(ex, -0.66, 0.24), scale=(0.13, 0.06, 0.13), mat=glow_m, bevel=0.02)
        add_torus("orbit", major=0.92, minor=0.045, loc=(0, 0, 0.24), rot=(math.radians(22), math.radians(-18), 0), mat=glow_m)
        add_cyl("top_cap", verts=6, r=0.45, d=0.18, loc=(0, 0, 0.68), mat=trim_m, bevel=0.04)

    elif variant == "sovereign":
        # Prestige white & brushed-gold master bot with floating crown halo!
        add_sphere("body", r=0.68, loc=(0, 0, 0.14), scale=(1.04, 0.96, 0.94), mat=body_m)
        add_torus("belt", major=0.69, minor=0.06, loc=(0, 0, 0.04), mat=trim_m)
        add_box("visor", loc=(0, -0.52, 0.24), scale=(0.86, 0.28, 0.40), mat=P["visor"], bevel=0.09)
        for ex in (-0.21, 0.21):
            add_ico(f"eye_{ex}", r=0.11, subdiv=0, loc=(ex, -0.65, 0.25), scale=(1.0, 0.5, 1.2), mat=glow_m)
        # Golden twin wing-crests
        for sx, sgn in ((-0.76, -1), (0.76, 1)):
            add_box(f"crest_{sx}", loc=(sx, 0.05, 0.28), scale=(0.32, 0.16, 0.62),
                    rot=(0, math.radians(sgn*18), 0), mat=trim_m, bevel=0.04)
        # Floating golden halo crown
        add_torus("halo", major=0.52, minor=0.055, loc=(0, 0, 1.02), rot=(math.radians(8), 0, 0), mat=P["gold_glow"])
        add_ico("crown_gem", r=0.14, subdiv=0, loc=(0, -0.50, 1.04), mat=glow_m)

    setup_iso_camera(target=(0, 0, 0.20), dist=6.5, elev_deg=22, azim_deg=-26, ortho_scale=2.75)
    render_to(filename)


# ============================================================
# 4. TACTILE GAME PROPS (SWITCHES, PACKETS, SHARD, RANKS)
# ============================================================
def build_switch(filename, is_on=False):
    clear_scene()
    setup_render(192, 192, samples=28)
    P = get_palette()
    setup_studio_lights(1.0)
    # Chunky 3D mechanical socket housing
    add_box("housing", loc=(0, 0, -0.20), scale=(1.12, 1.48, 0.42), mat=P["slate"], bevel=0.09)
    add_box("bezel", loc=(0, 0, 0.02), scale=(0.94, 1.28, 0.16), mat=P["slate_mid"], bevel=0.05)
    # Rocker toggle paddle tilted ON or OFF
    tilt = math.radians(-22) if is_on else math.radians(22)
    cap_mat = P["white"] if is_on else P["slate_dark"]
    led_mat = P["cyan"] if is_on else P["off_led"]
    add_box("rocker", loc=(0, 0, 0.22), scale=(0.74, 1.02, 0.34), rot=(tilt, 0, 0), mat=cap_mat, bevel=0.08)
    # Glowing indicator strip on top of rocker
    strip_y = 0.28 if is_on else -0.28
    add_box("led", loc=(0, strip_y, 0.40 if is_on else 0.30), scale=(0.52, 0.16, 0.08), rot=(tilt, 0, 0), mat=led_mat, bevel=0.02)
    # Perimeter underglow when ON
    if is_on:
        add_torus("glow_base", major=0.78, minor=0.04, maj_seg=4, min_seg=10,
                  loc=(0, 0, -0.02), rot=(0, 0, math.radians(45)), mat=P["cyan"])
    setup_iso_camera(target=(0, 0, 0.08), dist=6.0, elev_deg=44, azim_deg=-22, ortho_scale=2.2)
    render_to(filename)


def build_packet(filename, glitched=True):
    clear_scene()
    setup_render(192, 192, samples=28)
    P = get_palette()
    setup_studio_lights(1.0)
    if glitched:
        add_box("core", loc=(0, 0, 0), scale=(0.92, 0.92, 0.92), rot=(0.35, 0.45, 0.2), mat=P["slate_dark"], bevel=0.08)
        # Spiky corrupted glitch facets
        offsets = [(-0.55, 0.2, 0.3), (0.52, -0.3, 0.25), (0.15, 0.55, -0.2), (-0.35, -0.5, -0.3)]
        for i, (ox, oy, oz) in enumerate(offsets):
            add_box(f"sh_{i}", loc=(ox, oy, oz), scale=(0.34, 0.28, 0.34),
                    rot=(i*0.5, i*0.7, 0.3), mat=P["orange"] if i % 2 == 0 else P["magenta"], bevel=0.03)
        add_torus("ring", major=0.82, minor=0.045, loc=(0, 0, 0), rot=(math.radians(65), math.radians(25), 0), mat=P["orange"])
    else:
        add_box("core", loc=(0, 0, 0), scale=(0.95, 0.95, 0.95), rot=(0.2, 0.25, 0.65), mat=P["white"], bevel=0.14)
        add_box("band1", loc=(0, 0, 0), scale=(1.02, 0.22, 1.02), rot=(0.2, 0.25, 0.65), mat=P["cyan"], bevel=0.04)
        add_torus("halo", major=0.86, minor=0.045, loc=(0, 0, 0), rot=(math.radians(30), math.radians(-20), 0), mat=P["lime"])
    setup_iso_camera(target=(0, 0, 0), dist=6.0, elev_deg=28, azim_deg=-35, ortho_scale=2.35)
    render_to(filename)


def build_shard():
    clear_scene()
    setup_render(192, 192, samples=28)
    P = get_palette()
    setup_studio_lights(1.0)
    add_cone("top", verts=6, r1=0.46, r2=0.02, d=0.92, loc=(0, 0, 0.46), mat=P["cyan"])
    add_cone("bot", verts=6, r1=0.46, r2=0.02, d=0.72, loc=(0, 0, -0.36), rot=(math.radians(180), 0, 0), mat=P["magenta"])
    add_torus("ring", major=0.66, minor=0.04, loc=(0, 0, 0.05), rot=(math.radians(68), math.radians(20), 0), mat=P["gold_glow"])
    setup_iso_camera(target=(0, 0, 0.08), dist=6.0, elev_deg=22, azim_deg=-30, ortho_scale=2.2)
    render_to("shard.webp")


def build_rank_emblem(filename, frame_key, gem_key, winged=False, crowned=False):
    clear_scene()
    setup_render(192, 192, samples=28)
    P = get_palette()
    setup_studio_lights(1.0)
    # Bevelled hex shield
    add_cyl("shield", verts=6, r=0.85, d=0.22, loc=(0, 0, 0), rot=(math.radians(90), 0, 0), mat=P[frame_key], bevel=0.06)
    add_cyl("inner", verts=6, r=0.64, d=0.26, loc=(0, 0, 0), rot=(math.radians(90), 0, 0), mat=P["slate_dark"], bevel=0.04)
    add_ico("gem", r=0.36, subdiv=0, loc=(0, -0.14, 0), scale=(0.95, 0.55, 1.15), mat=P[gem_key])
    if winged:
        for sx, sgn in ((-0.92, -1), (0.92, 1)):
            add_box(f"w_{sx}", loc=(sx, 0.04, 0.06), scale=(0.45, 0.14, 0.72),
                    rot=(0, math.radians(sgn*18), 0), mat=P[frame_key], bevel=0.04)
    if crowned:
        add_torus("halo", major=0.58, minor=0.05, loc=(0, 0, 0.88), rot=(math.radians(10), 0, 0), mat=P["gold_glow"])
        add_ico("top_gem", r=0.16, subdiv=0, loc=(0, -0.05, 1.0), mat=P["cyan"])
    setup_iso_camera(target=(0, 0, 0.08), dist=6.0, elev_deg=12, azim_deg=-12, ortho_scale=2.55)
    render_to(filename)


if __name__ == "__main__":
    print("=== BITRUNNER 3D ASSET STUDIO STARTING ===")
    build_hub_island()
    build_d1_switchyard()
    build_d2_nibble_dash()
    build_d3_byte_blast()
    build_d4_packet_patch()
    build_d5_data_foundry()
    build_d6_gigacore("d6_gigacore.webp", res=256, samples=32)
    build_d6_gigacore("gigacore_boss.webp", res=420, samples=40)

    build_bot("bot_cyan.webp", "white", "slate_mid", "cyan", "aero")
    build_bot("bot_magenta.webp", "slate_dark", "slate_mid", "magenta", "pulse")
    build_bot("bot_lime.webp", "white", "slate_mid", "lime", "vector")
    build_bot("bot_gold.webp", "white", "gold", "cyan", "sovereign")

    build_switch("switch_off.webp", False)
    build_switch("switch_on.webp", True)
    build_packet("packet_glitch.webp", True)
    build_packet("packet_clean.webp", False)
    build_shard()

    build_rank_emblem("rank_bronze.webp", "bronze", "orange", winged=False, crowned=False)
    build_rank_emblem("rank_silver.webp", "metal", "cyan", winged=False, crowned=False)
    build_rank_emblem("rank_gold.webp", "gold", "magenta", winged=True, crowned=False)
    build_rank_emblem("rank_prism.webp", "gold", "cyan", winged=True, crowned=True)
    print("=== ALL 22 BLENDER 3D ASSETS COMPLETE ===")
