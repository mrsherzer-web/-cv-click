"""a picture of every node of a pack (or of groups that belong together), rendered here"""
import bpy, math, os, sys
import numpy as np
from mathutils import Vector
import pack
SETS = [('couch', ['couch']), ('camp', ['chairF', 'chairM']), ('coffee', ['burner', 'finjan', 'jar', 'glass', 'coffee', 'pkal']), ('case', ['caseB', 'caseF', 'gems', 'drive', 'caseL']), ('trolley', ['trolS', 'trolM']), ('house', ['houseW', 'houseM', 'houseG', 'houseL', 'houseV']), ('garden', ['gwall', 'gpillar', 'ggate'])]
OFF = {'coffee': {'finjan': (0, 0.178, 0), 'burner': (0, 0, 0), 'jar': (0.22, 0, 0.05), 'glass': (0.13, 0, 0.1), 'coffee': (0.13, 0, 0.1), 'pkal': (-0.4, 0, -0.1)}, 'case': {'caseL': (0, 0.1, -0.18), 'drive': (0.145, 0.085, 0.09)}, 'garden': {'gpillar': (1.6, 0, 0), 'ggate': (2.0, 0, 0)}}
def sheet(path, outdir):
    os.makedirs(outdir, exist_ok=True); meta, A = pack.read(path); nm = {m['name']: m for m in meta['nodes']}; sc = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 640, 420; sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.65, 0.8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.9
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 3.0; sun.data.angle = 0.02; sun.rotation_euler = (0.8, 0.25, 0.7); sc.collection.objects.link(sun); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
    fl = bpy.data.meshes.new('f'); fl.from_pydata([(-60, -60, -0.002), (60, -60, -0.002), (60, 60, -0.002), (-60, 60, -0.002)], [], [(0, 1, 2, 3)]); fo = bpy.data.objects.new('f', fl); sc.collection.objects.link(fo)
    for sname, names in SETS:
        names = [n for n in names if n in nm]
        if not names: continue
        obs = []; lo = Vector((1e9,) * 3); hi = -lo
        for n in names:
            m = nm[n]; p = A['p'].reshape(-1, 3)[m['v0']:m['v0'] + m['nv']] * np.array(m['sc']) + np.array(m['mn']); c = (A['c'].reshape(-1, 3)[m['v0']:m['v0'] + m['nv']] / 255.0) ** 2 * 4; i = A['i'][m['i0']:m['i0'] + m['ni']].reshape(-1, 3); of = OFF.get(sname, {}).get(n, (0, 0, 0)); p = p + np.array(of); q = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
            me = bpy.data.meshes.new(n); me.from_pydata(q.tolist(), [], i.tolist()); a = me.color_attributes.new('C', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel()); nn = A['n'].reshape(-1, 3)[m['v0']:m['v0'] + m['nv']] / 127.0; me.normals_split_custom_set_from_vertices(np.stack([nn[:, 0], -nn[:, 2], nn[:, 1]], 1).tolist())
            mt = bpy.data.materials.new(n); mt.use_nodes = True; b = mt.node_tree.nodes['Principled BSDF']; at = mt.node_tree.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'C'; mt.node_tree.links.new(at.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = m['rough']; b.inputs['Metallic'].default_value = 0.6 if m['kind'] == 'metal' else 0
            if m['kind'] == 'glass': b.inputs['Alpha'].default_value = 0.35
            me.materials.append(mt); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); obs.append(o); lo = Vector(map(min, lo, q.min(0))); hi = Vector(map(max, hi, q.max(0)))
        ce, sz = (lo + hi) / 2, (hi - lo).length; views = [(0.75, -1.0, 0.55)] + ([(-1.0, -0.8, 0.35)] if sname in ('house', 'couch') else [])
        for vi, d in enumerate(views):
            d = Vector(d).normalized(); cam.location = ce + d * sz * (1.18 if sname != 'house' else 1.05); cam.rotation_euler = (ce - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 46; cam.data.clip_start = 0.01; sc.render.filepath = os.path.join(outdir, sname + ('_%d' % vi if vi else '') + '.png'); bpy.ops.render.render(write_still=True)
        for o in obs: bpy.data.objects.remove(o)
