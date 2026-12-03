import bpy
import math
import os

OUT_DIR = r"c:\Users\AdminM\Documents\BinaryGame\assets\glb"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, metallic=0.12, roughness=0.32, emission=None, emit_strength=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emit_strength > 0:
        bsdf.inputs["Emission"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    return mat


def get_palette():
    return {
        "slate":      make_mat("slate",      (0.08, 0.12, 0.24), metallic=0.25, roughness=0.35),
        "slate_mid":  make_mat("slate_mid",  (0.16, 0.22, 0.38), metallic=0.30, roughness=0.30),
        "slate_dark": make_mat("slate_dark", (0.04, 0.06, 0.12), metallic=0.35, roughness=0.25),
        "white":      make_mat("white",      (0.90, 0.94, 1.00), metallic=0.08, roughness=0.22),
        "metal":      make_mat("metal",      (0.55, 0.65, 0.80), metallic=0.85, roughness=0.24),
        "gold":       make_mat("gold",       (1.00, 0.72, 0.18), metallic=0.90, roughness=0.20),
        "visor":      make_mat("visor",      (0.02, 0.03, 0.08), metallic=0.15, roughness=0.08),
        "cyan":       make_mat("cyan",       (0.00, 0.94, 1.00), metallic=0.0,  roughness=0.2, emission=(0.00, 0.94, 1.00), emit_strength=2.2),
        "magenta":    make_mat("magenta",    (1.00, 0.16, 0.58), metallic=0.0,  roughness=0.2, emission=(1.00, 0.16, 0.58), emit_strength=2.2),
        "lime":       make_mat("lime",       (0.60, 1.00, 0.08), metallic=0.0,  roughness=0.2, emission=(0.60, 1.00, 0.08), emit_strength=2.2),
        "gold_glow":  make_mat("gold_glow",  (1.00, 0.80, 0.20), metallic=0.1,  roughness=0.2, emission=(1.00, 0.78, 0.18), emit_strength=2.0),
        "violet":     make_mat("violet",     (0.68, 0.32, 1.00), metallic=0.0,  roughness=0.2, emission=(0.68, 0.32, 1.00), emit_strength=2.2),
        "red_rgb":    make_mat("red_rgb",    (1.00, 0.18, 0.28), metallic=0.0,  roughness=0.2, emission=(1.00, 0.18, 0.28), emit_strength=2.0),
        "green_rgb":  make_mat("green_rgb",  (0.14, 0.96, 0.44), metallic=0.0,  roughness=0.2, emission=(0.14, 0.96, 0.44), emit_strength=2.0),
        "blue_rgb":   make_mat("blue_rgb",   (0.18, 0.52, 1.00), metallic=0.0,  roughness=0.2, emission=(0.18, 0.52, 1.00), emit_strength=2.0),
    }


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def assign(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def add_box(name, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), mat=None, bevel=0.05):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        m = o.modifiers.new("Bevel", 'BEVEL')
        m.width = bevel
        m.segments = 1
        m.limit_method = 'ANGLE'
        bpy.ops.object.modifier_apply(modifier="Bevel")
    smooth(o)
    if mat:
        assign(o, mat)
    return o


def add_cyl(name, verts=12, r=0.5, d=0.4, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    smooth(o)
    if mat:
        assign(o, mat)
    return o


def add_cone(name, verts=6, r1=0.5, r2=0.04, d=0.6, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    smooth(o)
    if mat:
        assign(o, mat)
    return o


def add_sphere(name, r=0.5, segs=16, rings=10, loc=(0, 0, 0), scale=(1, 1, 1), mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=r, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    smooth(o)
    if mat:
        assign(o, mat)
    return o


def add_ico(name, r=0.5, subdiv=0, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=r, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if mat:
        assign(o, mat)
    return o


def add_torus(name, major=0.6, minor=0.06, maj_seg=22, min_seg=8, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major, minor_radius=minor,
        major_segments=maj_seg, minor_segments=min_seg,
        location=loc, rotation=rot
    )
    o = bpy.context.active_object
    o.name = name
    smooth(o)
    if mat:
        assign(o, mat)
    return o


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_materials='EXPORT',
        export_lights=False,
        export_cameras=False,
    )
    sz = os.path.getsize(path) / 1024.0
    print(f"EXPORTED GLB: {filename} ({sz:.1f} KB)")


# Note on orientation: Blender +Y is forward or -Y is forward; with export_yup=True,
# Blender (X, Y, Z) maps to Three.js (X, Z, -Y). So facing Blender +Y faces Three.js -Z (forward away from camera)!
def build_bot(filename, body_k, trim_k, glow_k, variant):
    clear_scene()
    P = get_palette()
    body_m, trim_m, glow_m = P[body_k], P[trim_k], P[glow_k]

    # Hover base thruster (Z=0 is hover base, Z+ is up in Blender -> Y+ in Three.js)
    add_torus("hover_ring", major=0.56, minor=0.065, loc=(0, 0, 0.16), mat=glow_m)
    add_cone("thruster", verts=12, r1=0.36, r2=0.20, d=0.28, loc=(0, 0, 0.34), mat=P["slate_dark"])

    # Face looks along +Y in Blender -> -Z forward in Three.js!
    if variant == "aero":
        add_sphere("body", r=0.66, loc=(0, 0, 0.88), scale=(1.0, 0.96, 0.92), mat=body_m)
        add_box("visor", loc=(0, 0.50, 0.96), scale=(0.80, 0.26, 0.38), mat=P["visor"], bevel=0.06)
        for ex in (-0.20, 0.20):
            add_sphere(f"eye_{ex}", r=0.10, segs=12, rings=8, loc=(ex, 0.61, 0.98), scale=(1.0, 0.5, 1.25), mat=glow_m)
        for sx in (-0.68, 0.68):
            add_cyl(f"ear_{sx}", verts=12, r=0.18, d=0.16, loc=(sx, 0, 0.96), rot=(0, math.radians(90), 0), mat=trim_m)
        add_cyl("ant", verts=8, r=0.035, d=0.38, loc=(0, -0.06, 1.66), mat=P["metal"])
        add_sphere("ant_tip", r=0.10, segs=10, rings=8, loc=(0, -0.06, 1.88), mat=glow_m)
        # Back jet boost accent
        add_box("jetpack", loc=(0, -0.58, 0.85), scale=(0.48, 0.20, 0.42), mat=trim_m, bevel=0.04)
        add_cyl("jet_glow", verts=10, r=0.14, d=0.08, loc=(0, -0.69, 0.85), rot=(math.radians(90), 0, 0), mat=glow_m)

    elif variant == "pulse":
        add_box("body", loc=(0, 0, 0.88), scale=(1.02, 1.02, 0.88), mat=body_m, bevel=0.18)
        add_box("visor", loc=(0, 0.48, 0.94), scale=(0.86, 0.20, 0.32), mat=P["visor"], bevel=0.05)
        add_box("eye_bar", loc=(0, 0.58, 0.96), scale=(0.66, 0.08, 0.11), mat=glow_m, bevel=0.02)
        for sx, sgn in ((-0.74, -1), (0.74, 1)):
            add_box(f"wing_{sx}", loc=(sx, -0.10, 0.96), scale=(0.48, 0.16, 0.56),
                    rot=(math.radians(-16), math.radians(sgn*20), math.radians(-sgn*16)), mat=trim_m, bevel=0.03)
            add_box(f"wglow_{sx}", loc=(sx + sgn*0.20, -0.12, 1.04), scale=(0.08, 0.18, 0.46),
                    rot=(math.radians(-16), math.radians(sgn*20), math.radians(-sgn*16)), mat=glow_m, bevel=0.01)

    elif variant == "vector":
        add_cyl("body", verts=6, r=0.70, d=0.90, loc=(0, 0, 0.90), mat=body_m)
        add_box("visor", loc=(0, 0.54, 0.98), scale=(0.80, 0.18, 0.32), mat=P["visor"], bevel=0.04)
        for ex in (-0.22, 0.0, 0.22):
            add_box(f"dot_{ex}", loc=(ex, 0.63, 0.98), scale=(0.13, 0.06, 0.13), mat=glow_m, bevel=0.02)
        add_torus("orbit", major=0.90, minor=0.045, loc=(0, 0, 0.98), rot=(math.radians(22), math.radians(-18), 0), mat=glow_m)
        add_cyl("top_cap", verts=6, r=0.44, d=0.18, loc=(0, 0, 1.42), mat=trim_m)

    elif variant == "sovereign":
        add_sphere("body", r=0.66, loc=(0, 0, 0.88), scale=(1.04, 0.96, 0.94), mat=body_m)
        add_torus("belt", major=0.67, minor=0.06, loc=(0, 0, 0.78), mat=trim_m)
        add_box("visor", loc=(0, 0.50, 0.98), scale=(0.84, 0.26, 0.38), mat=P["visor"], bevel=0.06)
        for ex in (-0.21, 0.21):
            add_ico(f"eye_{ex}", r=0.11, loc=(ex, 0.63, 0.99), scale=(1.0, 0.5, 1.2), mat=glow_m)
        for sx, sgn in ((-0.74, -1), (0.74, 1)):
            add_box(f"crest_{sx}", loc=(sx, -0.04, 1.02), scale=(0.30, 0.16, 0.60),
                    rot=(0, math.radians(sgn*18), 0), mat=trim_m, bevel=0.03)
        add_torus("halo", major=0.52, minor=0.055, loc=(0, 0, 1.76), rot=(math.radians(8), 0, 0), mat=P["gold_glow"])
        add_ico("crown_gem", r=0.14, loc=(0, 0.48, 1.78), mat=glow_m)

    export_glb(filename)


def build_npc():
    clear_scene()
    P = get_palette()
    # Friendly Scholar Cyber-Guide NPC Bot
    add_cyl("pedestal", verts=8, r=0.45, d=0.16, loc=(0, 0, 0.12), mat=P["slate_mid"])
    add_torus("ring_base", major=0.50, minor=0.045, loc=(0, 0, 0.22), mat=P["gold_glow"])
    add_cyl("torso", verts=12, r=0.46, d=0.72, loc=(0, 0, 0.72), mat=P["white"])
    add_sphere("head", r=0.52, loc=(0, 0, 1.42), scale=(1.05, 0.92, 0.88), mat=P["slate"])
    add_box("visor", loc=(0, 0.42, 1.44), scale=(0.76, 0.18, 0.28), mat=P["visor"], bevel=0.04)
    # Friendly glowing eyes
    for ex in (-0.18, 0.18):
        add_box(f"e_{ex}", loc=(ex, 0.51, 1.45), scale=(0.15, 0.05, 0.10), mat=P["gold_glow"], bevel=0.01)
    # Scholar graduation/antenna crest
    add_box("cap", loc=(0, 0, 1.92), scale=(0.72, 0.72, 0.08), rot=(0, 0, math.radians(45)), mat=P["gold"], bevel=0.02)
    export_glb("npc_guide.glb")


def build_d1():
    clear_scene()
    P = get_palette()
    add_cyl("plinth", verts=6, r=1.25, d=0.28, loc=(0, 0, 0.14), mat=P["slate"])
    add_torus("plinth_ring", major=1.20, minor=0.05, maj_seg=6, loc=(0, 0, 0.28), rot=(0, 0, math.radians(30)), mat=P["cyan"])
    add_box("console", loc=(-0.18, 0.05, 0.85), scale=(1.15, 0.76, 1.05), mat=P["slate_mid"], bevel=0.06)
    add_box("screen", loc=(-0.18, 0.43, 0.94), scale=(0.90, 0.08, 0.54), mat=P["visor"], bevel=0.02)
    for i, wz in enumerate([-0.14, 0.0, 0.14, 0.06, -0.10, 0.12]):
        add_box(f"wv_{i}", loc=(-0.50 + i*0.13, 0.48, 0.94 + wz), scale=(0.09, 0.05, 0.10), mat=P["cyan"], bevel=0.01)
    for cy in (-0.22, 0.26):
        add_cyl(f"coil_{cy}", verts=12, r=0.22, d=1.05, loc=(0.72, cy, 0.85), mat=P["metal"])
        for z in (0.55, 0.82, 1.08):
            add_torus(f"cr_{cy}_{z}", major=0.25, minor=0.04, loc=(0.72, cy, z), mat=P["gold_glow"])
        add_sphere(f"cap_{cy}", r=0.16, segs=12, rings=8, loc=(0.72, cy, 1.44), mat=P["cyan"])
    add_cyl("mast", verts=8, r=0.06, d=0.65, loc=(-0.30, 0, 1.65), mat=P["metal"])
    add_sphere("orb", r=0.16, segs=12, rings=8, loc=(-0.30, 0, 2.02), mat=P["gold_glow"])
    export_glb("d1_switchyard.glb")


def build_d2():
    clear_scene()
    P = get_palette()
    add_box("deck", loc=(0, 0, 0.12), scale=(1.65, 2.1, 0.24), mat=P["slate"], bevel=0.04)
    for x in (-0.75, 0.75):
        add_box(f"rail_{x}", loc=(x, 0, 0.28), scale=(0.10, 2.05, 0.08), mat=P["cyan"], bevel=0.02)
    cols = [P["cyan"], P["magenta"], P["cyan"], P["gold_glow"]]
    for i, y in enumerate((-0.72, -0.24, 0.24, 0.72)):
        add_torus(f"arch_{i}", major=0.82, minor=0.08, loc=(0, y, 0.95), rot=(math.radians(90), 0, 0), mat=cols[i])
        add_box(f"pL_{i}", loc=(-0.78, y, 0.56), scale=(0.15, 0.15, 0.72), mat=P["white"], bevel=0.02)
        add_box(f"pR_{i}", loc=(0.78, y, 0.56), scale=(0.15, 0.15, 0.72), mat=P["white"], bevel=0.02)
    export_glb("d2_nibble_dash.glb")


def build_d3():
    clear_scene()
    P = get_palette()
    add_cyl("base", verts=6, r=1.25, d=0.26, loc=(0, 0, 0.13), mat=P["slate"])
    blocks = [
        (-0.46, -0.38, 0.52, 0.48, P["cyan"]),
        (0.08,  -0.38, 0.52, 0.48, P["slate_mid"]),
        (0.60,  -0.38, 0.52, 0.48, P["magenta"]),
        (-0.46,  0.18, 0.52, 0.48, P["slate_mid"]),
        (0.08,   0.18, 0.52, 0.48, P["gold_glow"]),
        (0.60,   0.18, 0.52, 0.48, P["cyan"]),
        (-0.18, -0.10, 1.06, 0.52, P["magenta"]),
        (0.38,  -0.10, 1.06, 0.52, P["white"]),
    ]
    for i, (bx, by, bz, s, m) in enumerate(blocks):
        add_box(f"blk_{i}", loc=(bx, by, bz), scale=(s, s, s), mat=m, bevel=0.05)
    add_box("top_cube", loc=(0.08, -0.05, 1.82), scale=(0.56, 0.56, 0.56),
            rot=(math.radians(24), math.radians(32), math.radians(45)), mat=P["gold_glow"], bevel=0.06)
    add_torus("halo", major=0.82, minor=0.04, loc=(0.08, -0.05, 1.80), rot=(math.radians(15), math.radians(-12), 0), mat=P["cyan"])
    export_glb("d3_byte_blast.glb")


def build_d4():
    clear_scene()
    P = get_palette()
    add_cyl("base", verts=8, r=1.22, d=0.28, loc=(0, 0, 0.14), mat=P["slate"])
    add_cyl("hub", verts=14, r=0.78, d=0.64, loc=(0, 0, 0.60), mat=P["white"])
    add_torus("r1", major=0.88, minor=0.065, loc=(0, 0, 0.64), mat=P["lime"])
    add_ico("crystal", r=0.52, loc=(0, 0, 1.48), scale=(0.85, 0.85, 1.30), mat=P["lime"])
    add_torus("o1", major=0.96, minor=0.045, loc=(0, 0, 1.45), rot=(math.radians(58), math.radians(22), 0), mat=P["cyan"])
    add_torus("o2", major=0.96, minor=0.045, loc=(0, 0, 1.45), rot=(math.radians(-58), math.radians(22), 0), mat=P["gold_glow"])
    for k in range(3):
        a = math.radians(k * 120 + 30)
        add_box(f"pyl_{k}", loc=(math.cos(a)*0.94, math.sin(a)*0.94, 0.82),
                scale=(0.20, 0.26, 0.92), rot=(0, 0, a), mat=P["slate_mid"], bevel=0.03)
    export_glb("d4_packet_patch.glb")


def build_d5():
    clear_scene()
    P = get_palette()
    add_cyl("base", verts=6, r=1.25, d=0.26, loc=(0, 0, 0.13), mat=P["slate"])
    add_cone("prism", verts=4, r1=0.76, r2=0.04, d=1.32, loc=(0, 0, 0.94), rot=(0, 0, math.radians(45)), mat=P["white"])
    add_torus("ring", major=0.98, minor=0.05, loc=(0, 0, 0.92), rot=(math.radians(20), math.radians(-18), 0), mat=P["violet"])
    add_box("pix_r", loc=(-0.86, -0.32, 1.15), scale=(0.36, 0.36, 0.36), rot=(0.3, 0.4, 0.2), mat=P["red_rgb"], bevel=0.04)
    add_box("pix_g", loc=(0.86,  -0.25, 1.25), scale=(0.36, 0.36, 0.36), rot=(-0.2, 0.3, 0.5), mat=P["green_rgb"], bevel=0.04)
    add_box("pix_b", loc=(0.0,    0.80, 1.38), scale=(0.36, 0.36, 0.36), rot=(0.4, -0.3, 0.1), mat=P["blue_rgb"], bevel=0.04)
    add_sphere("sound_orb", r=0.24, segs=12, rings=8, loc=(0, 0, 1.88), mat=P["gold_glow"])
    export_glb("d5_data_foundry.glb")


def build_d6():
    clear_scene()
    P = get_palette()
    # Core centered at Z=1.45 so it hovers majestically above island pad AND centers cleanly in 3D Gigacore stage
    add_ico("core_inner", r=0.66, loc=(0, 0, 1.45), mat=P["gold_glow"])
    for k in range(4):
        a = math.radians(k * 90 + 45)
        add_box(f"shell_{k}", loc=(math.cos(a)*0.76, math.sin(a)*0.76, 1.45),
                scale=(0.24, 0.46, 0.68), rot=(0, 0, a), mat=P["white"], bevel=0.04)
    add_torus("g1", major=1.12, minor=0.065, loc=(0, 0, 1.45), rot=(math.radians(72), math.radians(18), 0), mat=P["cyan"])
    add_torus("g2", major=1.38, minor=0.055, loc=(0, 0, 1.45), rot=(math.radians(-62), math.radians(38), 0), mat=P["magenta"])
    add_torus("g3", major=1.62, minor=0.05,  loc=(0, 0, 1.45), rot=(math.radians(22), math.radians(-26), 0), mat=P["gold"])
    add_cone("top_sp", verts=6, r1=0.28, r2=0.02, d=0.60, loc=(0, 0, 2.45), mat=P["slate_mid"])
    add_cone("bot_sp", verts=6, r1=0.28, r2=0.02, d=0.60, loc=(0, 0, 0.45), rot=(math.radians(180), 0, 0), mat=P["slate_mid"])
    export_glb("d6_gigacore.glb")


def build_shard():
    clear_scene()
    P = get_palette()
    add_cone("top", verts=6, r1=0.40, r2=0.02, d=0.82, loc=(0, 0, 0.82), mat=P["cyan"])
    add_cone("bot", verts=6, r1=0.40, r2=0.02, d=0.64, loc=(0, 0, 0.09), rot=(math.radians(180), 0, 0), mat=P["magenta"])
    add_torus("ring", major=0.58, minor=0.04, loc=(0, 0, 0.46), rot=(math.radians(68), math.radians(20), 0), mat=P["gold_glow"])
    export_glb("shard.glb")


if __name__ == "__main__":
    print("=== EXPORTING 12 REAL 3D BLENDER GLB MODELS ===")
    build_bot("bot_cyan.glb",      "white",      "slate_mid", "cyan",    "aero")
    build_bot("bot_magenta.glb",   "slate_dark", "slate_mid", "magenta", "pulse")
    build_bot("bot_lime.glb",      "white",      "slate_mid", "lime",    "vector")
    build_bot("bot_gold.glb",      "white",      "gold",      "cyan",    "sovereign")
    build_npc()
    build_d1()
    build_d2()
    build_d3()
    build_d4()
    build_d5()
    build_d6()
    build_shard()
    print("=== ALL 12 GLB MODELS EXPORTED ===")
