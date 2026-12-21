# Render one full turn of a glass state that already exists in PORTFOLIO.blend (for example the
# objects named 060, 120 and 142), as a transparent PNG sequence framed to fit the object.
# The object keeps its own orientation; only its turn about the vertical axis is resampled so the
# sequence loops. Every other state is left out of the render; the backdrop and light planes stay
# for refraction and reflections but are hidden from the camera.
# Usage:
#   blender -b PORTFOLIO.blend --factory-startup --python scripts/blender/render-object.py -- \
#     <object> <out-dir> [frames=48] [crop-pixels=960] [only-frames, e.g. 0,12]
#   node scripts/encode-wavefunction.mjs <out-dir> <set-name> [main|state]
# The main glass on the home page is object 060, rendered with 96 frames:
#   ... render-object.py -- 060 <out-dir> 96 1040   then   encode-wavefunction.mjs <out-dir> main main
import bpy, math, sys
from bpy_extras.object_utils import world_to_camera_view

args = sys.argv[sys.argv.index('--') + 1:]
name, out = args[0], args[1]
frames = int(args[2]) if len(args) > 2 else 48
crop_pixels = int(args[3]) if len(args) > 3 else 960
only = [int(f) for f in args[4].split(',')] if len(args) > 4 else None
MARGIN = 0.035

prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try:
        prefs.compute_device_type = kind; prefs.get_devices()
        if any(d.type == kind for d in prefs.devices): break
    except Exception: pass
for device in prefs.devices: device.use = device.type != 'CPU'

sc = bpy.context.scene
sc.cycles.device = 'GPU'
sc.cycles.samples = 128
sc.cycles.use_adaptive_sampling = True
sc.cycles.use_denoising = True
sc.render.use_persistent_data = True
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.image_settings.color_depth = '8'

LIGHTING = ('backdrop', 'env')
for lighting in LIGHTING:
    bpy.data.objects[lighting].visible_camera = False
state = bpy.data.objects[name]
for other in bpy.data.objects:
    if other.type == 'MESH' and other.name not in LIGHTING:
        other.hide_render = other is not state

# A clean loop: frame `frames` would repeat frame 0, so the sequence stops one short of it.
state.animation_data_clear()
state.rotation_euler.z = 0
state.keyframe_insert('rotation_euler', index=2, frame=0)
state.rotation_euler.z = 2 * math.pi
state.keyframe_insert('rotation_euler', index=2, frame=frames)
action = state.animation_data.action
try:
    curves = action.fcurves
except AttributeError:
    curves = [c for layer in action.layers for strip in layer.strips for bag in strip.channelbags for c in bag.fcurves]
for curve in curves:
    for key in curve.keyframe_points: key.interpolation = 'LINEAR'

# Frame the state: widest projected extent over a full turn, plus a margin.
camera = sc.camera
sc.render.resolution_x = sc.render.resolution_y = 1000
points = [v.co.copy() for v in state.data.vertices][::5]
half = 0.0
for step in range(16):
    sc.frame_set(round(frames * step / 16))
    world = state.matrix_world
    for co in points:
        p = world_to_camera_view(sc, camera, world @ co)
        half = max(half, abs(p.x - 0.5), abs(p.y - 0.5))
half = min(0.5, half + MARGIN)
sc.render.resolution_x = sc.render.resolution_y = round(crop_pixels / (2 * half))
sc.render.resolution_percentage = 100
sc.render.use_border = True; sc.render.use_crop_to_border = True
sc.render.border_min_x = sc.render.border_min_y = 0.5 - half
sc.render.border_max_x = sc.render.border_max_y = 0.5 + half
print('FRAMING', name, 'half', round(half, 3), 'resolution', sc.render.resolution_x)

if only is None:
    sc.frame_start, sc.frame_end = 0, frames - 1
    sc.render.filepath = out + '/f_###'
    bpy.ops.render.render(animation=True)
else:
    for frame in only:
        sc.frame_set(frame)
        sc.render.filepath = f'{out}/f_{frame:03d}.png'
        bpy.ops.render.render(write_still=True)
