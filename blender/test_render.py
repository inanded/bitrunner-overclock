import bpy, sys, os

out_dir = r"c:\Users\AdminM\Documents\BinaryGame\assets\rendered"
os.makedirs(out_dir, exist_ok=True)

scene = bpy.context.scene
scene.render.resolution_x = 128
scene.render.resolution_y = 128
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 85

# Try EEVEE first
try:
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 16
    scene.eevee.use_bloom = True
    scene.render.filepath = os.path.join(out_dir, "_test_eevee.webp")
    bpy.ops.render.render(write_still=True)
    print("EEVEE_OK")
except Exception as e:
    print("EEVEE_FAIL:", e)

# Also test CYCLES CPU
try:
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 16
    scene.cycles.use_denoising = True
    scene.render.filepath = os.path.join(out_dir, "_test_cycles.webp")
    bpy.ops.render.render(write_still=True)
    print("CYCLES_OK")
except Exception as e:
    print("CYCLES_FAIL:", e)
