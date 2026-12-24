"""the picture in Victor's message: the closed case on a workshop floor, by a phone's flash. python shot.py <props.ilp> <out.jpg>"""
import bpy, math, random, sys
import numpy as np
from mathutils import Vector
sys.path.insert(0, __file__.rsplit('/', 2)[0] + '/ilmap')
import pack
meta, A = pack.read(sys.argv[1]); nm = {m['name']: m for m in meta['nodes']}; sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def mat(name, col, rough=0.8, metal=0.0, vc=False, bump=0.0, noise=6.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Base Color'].default_value = (*col, 1)
    if vc: a = N.new('ShaderNodeVertexColor'); a.layer_name = 'C'; L.new(a.outputs[0], b.inputs['Base Color'])
    if bump:
        t = N.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = noise; t.inputs['Detail'].default_value = 8; r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.35; r.color_ramp.elements[0].color = tuple(c * 0.45 for c in col) + (1,); r.color_ramp.elements[1].position = 0.7; r.color_ramp.elements[1].color = (*col, 1); L.new(t.outputs['Fac'], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); q = N.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; L.new(t.outputs['Fac'], q.inputs['Height']); L.new(q.outputs[0], b.inputs['Normal'])
    return m
def node(n, off, rz):
    m = nm[n]; p = A['p'].reshape(-1, 3)[m['v0']:m['v0'] + m['nv']] * np.array(m['sc']) + np.array(m['mn']) + np.array(off); c = (A['c'].reshape(-1, 3)[m['v0']:m['v0'] + m['nv']] / 255.0) ** 2 * 4; i = A['i'][m['i0']:m['i0'] + m['ni']].reshape(-1, 3); q = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1); s, k = math.sin(rz), math.cos(rz); q = np.stack([q[:, 0] * k - q[:, 1] * s, q[:, 0] * s + q[:, 1] * k, q[:, 2]], 1)
    me = bpy.data.meshes.new(n); me.from_pydata(q.tolist(), [], i.tolist()); a = me.color_attributes.new('C', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel()); me.materials.append(mat(n, (1, 1, 1), 0.38, 0.65, True)); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o)
node('caseB', (0, 0, 0), 0.35); node('caseL', (0, 0.1, -0.18), 0.35)
def box(name, w, d, h, x, y, z, m, rz=0): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=(0, 0, rz)); o = bpy.context.object; o.scale = (w, d, h); o.data.materials.append(m); return o
box('floor', 8, 8, 0.02, 0, 0, -0.02, mat('f', (0.2, 0.19, 0.18), 0.7, 0, False, 0.35, 5)); box('wall', 8, 0.1, 3, 0, 1.7, 0, mat('w', (0.3, 0.29, 0.26), 0.9, 0, False, 0.3, 3)); r = random.Random(3)
for i in range(4): box('c%d' % i, 0.5 + r.random() * 0.3, 0.4, 0.3 + r.random() * 0.4, -1.5 + i * 0.95, 1.3 + r.random() * 0.15, 0, mat('b%d' % i, [(0.3, 0.2, 0.1), (0.05, 0.12, 0.2), (0.28, 0.05, 0.03), (0.32, 0.24, 0.14)][i], 0.8), r.random() * 0.5)
bpy.ops.mesh.primitive_torus_add(major_radius=0.27, minor_radius=0.1, location=(1.0, 0.75, 0.1)); bpy.context.object.data.materials.append(mat('t', (0.02, 0.02, 0.02), 0.85))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = (0.34, -1.12, 0.92); cam.rotation_euler = (Vector((0.02, 0.06, 0.05)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.rotation_euler.rotate_axis('Z', 0.06); cam.data.lens = 34
fl = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SPOT')); fl.location = (0.36, -1.08, 0.97); fl.rotation_euler = cam.rotation_euler; fl.data.energy = 120; fl.data.spot_size = 1.5; fl.data.spot_blend = 1.0; fl.data.shadow_soft_size = 0.012; sc.collection.objects.link(fl)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.9, 0.6, 0.35, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.04
sc.render.engine = 'CYCLES'; sc.cycles.samples = 72; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 600, 376; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 84; sc.render.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True)
