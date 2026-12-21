# Render one full turn of a harmonic-oscillator state built live with the Quantum Volume add-on's
# node group (stored in PORTFOLIO.blend), as a transparent PNG sequence framed to fit the state.
# Usage:
#   blender -b PORTFOLIO.blend --factory-startup --python scripts/blender/render-state.py -- \
#     <out-dir> <n> <l> <m> [frames=48] [stretch=1.0] [only-frame]
#   node scripts/encode-wavefunction.mjs <out-dir> <set-name>
import bpy, math, sys
from bpy_extras.object_utils import world_to_camera_view

args = sys.argv[sys.argv.index('--') + 1:]
out, n, l, m = args[0], int(args[1]), int(args[2]), int(args[3])
frames = int(args[4]) if len(args) > 4 else 48
stretch = float(args[5]) if len(args) > 5 else 1.0
only = int(args[6]) if len(args) > 6 else None
CROP_PIXELS = 960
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
for name in ('backdrop', 'env'):
    bpy.data.objects[name].visible_camera = False
bpy.data.objects['Cube'].hide_render = True  # the hero state lives in its own sequence

tree = bpy.data.node_groups['Quantum Volume | 3D Harmonic Oscillator']
ids = {item.name: item.identifier for item in tree.interface.items_tree if getattr(item, 'in_out', None) == 'INPUT'}

spin = bpy.data.objects.new('StateSpin', None)
sc.collection.objects.link(spin)
bpy.ops.mesh.primitive_cube_add(size=2)
state = bpy.context.active_object
state.name = f'State {n}{l}{m}'
state.parent = spin
state.rotation_euler = (math.radians(-30), math.radians(22), 0)
state.scale = (1, 1, stretch)
modifier = state.modifiers.new('Quantum Volume', 'NODES')
modifier.node_group = tree

def set_input(name, value):
    getattr(modifier.properties.inputs, ids[name]).value = value

set_input('Radial Quantum Number (n)', n)
set_input('Angular Quantum Number (l)', l)
set_input('Magnetic Projection (m)', m)
# Thin samples on a fine grid keep the nodal gaps open, so lobes read as separate glass.
set_input('Surface Point Radius', 0.18)
set_input('Surface Voxel Size', 0.06)
set_input('Point Sampling Density', 500.0)
bpy.context.view_layer.update()

# Frame the state: widest projected extent over a full turn, plus a margin.
camera = sc.camera
sc.render.resolution_x = sc.render.resolution_y = 1000
mesh = state.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
points = [v.co.copy() for v in mesh.vertices][::5]
half = 0.0
for step in range(16):
    spin.rotation_euler.z = 2 * math.pi * step / 16
    bpy.context.view_layer.update()
    world = state.matrix_world
    for co in points:
        p = world_to_camera_view(sc, camera, world @ co)
        half = max(half, abs(p.x - 0.5), abs(p.y - 0.5))
half = min(0.5, half + MARGIN)
sc.render.resolution_x = sc.render.resolution_y = round(CROP_PIXELS / (2 * half))
sc.render.resolution_percentage = 100
sc.render.use_border = True; sc.render.use_crop_to_border = True
sc.render.border_min_x = sc.render.border_min_y = 0.5 - half
sc.render.border_max_x = sc.render.border_max_y = 0.5 + half
print('FRAMING half', round(half, 3), 'resolution', sc.render.resolution_x)

spin.rotation_euler.z = 0
spin.keyframe_insert('rotation_euler', index=2, frame=0)
spin.rotation_euler.z = 2 * math.pi
spin.keyframe_insert('rotation_euler', index=2, frame=frames)
action = spin.animation_data.action
try:
    curves = action.fcurves
except AttributeError:
    curves = [c for layer in action.layers for strip in layer.strips for bag in strip.channelbags for c in bag.fcurves]
for curve in curves:
    for key in curve.keyframe_points: key.interpolation = 'LINEAR'

sc.frame_start, sc.frame_end = (only, only) if only is not None else (0, frames - 1)
sc.render.filepath = out + '/f_###'
bpy.ops.render.render(animation=True)
