"""Bake a directional diffuse field for static rooms, offline in Blender Cycles.
Run with --background --factory-startup --python-exit-code 1. See public-interiors.md.
"""
import bpy
import numpy as np
import sys
import json
import time
from pathlib import Path


def mesh_object(name, points, indices):
    mesh = bpy.data.meshes.new(name)
    n = len(indices)
    mesh.vertices.add(len(points))
    mesh.vertices.foreach_set("co", np.ascontiguousarray(points, dtype=np.float32).ravel())
    mesh.loops.add(n * 3)
    mesh.loops.foreach_set("vertex_index", np.ascontiguousarray(indices, dtype=np.int32).ravel())
    mesh.polygons.add(n)
    mesh.polygons.foreach_set("loop_start", np.arange(n, dtype=np.int32)*3)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def diffuse(name, tint=None, power=1):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, connect = m.node_tree.nodes, m.node_tree.links.new
    nodes.clear()
    out = nodes.new('ShaderNodeOutputMaterial')
    if tint:
        source = nodes.new('ShaderNodeEmission')
        source.inputs[0].default_value = (*tint, 1)
        source.inputs[1].default_value = power
    else:
        source = nodes.new('ShaderNodeBsdfDiffuse')
        if name == 'Albedo':
            rgb = nodes.new('ShaderNodeVertexColor')
            rgb.layer_name = 'surface'
            connect(rgb.outputs[0], source.inputs[0])
    connect(source.outputs[0], out.inputs['Surface'])
    return m


def room(data):
    # Keep game coordinates in the bake. No camera or Blender Z-up transform.
    points = data[:, :9].reshape(-1, 3)
    obj = mesh_object('Interior', points, np.arange(len(points), dtype=np.int32).reshape(-1, 3))
    for m in [diffuse('Albedo'), diffuse('Fixture', (1, .76, .5), 8),
              diffuse('Daylight', (.84, .934, 1), 2.7)]:
        obj.data.materials.append(m)
    obj.data.polygons.foreach_set('material_index', data[:, 12].astype(np.int32))
    attr = obj.data.color_attributes.new('surface', 'FLOAT_COLOR', 'POINT')
    color = np.ones((len(points), 4), dtype=np.float32)
    color[:, :3] = np.repeat(np.clip(data[:, 9:12], .032, .77), 3, axis=0)
    attr.data.foreach_set('color', color.ravel())
    obj.data.update()


def grid(bounds, height, n):
    # One isolated triangle covering one atlas texel. No sample occludes
    # another. Six cosine-weighted lobes per cell retain directional light.
    w = n * 4
    y, x = np.indices((w * 6, w), dtype=np.int32)
    x, y = x.ravel(), y.ravel()
    k = y // w
    x0, z0, x1, z1 = bounds
    origins = np.column_stack((x0+(x % n+.5)*(x1-x0)/n,
                               ((y % w)//n * 4 + x//n+.5)*height/16,
                               z0+(y % n+.5)*(z1-z0)/n))
    basis = np.eye(3)
    a = basis[(k//2 + 1) % 3]
    b = basis[(k//2 + 2) % 3] * np.where(k[:, None]%2, -1, 1)
    # Pixel centre is strictly within each triangle. UV coordinates correspond
    # to the bottom-up float buffer exported below, stored in that same order.
    vertices = np.stack((origins-.003*(a+b), origins+.003*(a-b),
                         origins+.003*b), axis=1).reshape(-1, 3)
    indices = np.arange(len(vertices), dtype=np.int32).reshape(-1, 3)
    obj = mesh_object('Receivers', vertices, indices)
    obj.visible_diffuse = obj.visible_glossy = obj.visible_shadow = False
    uv = np.column_stack((x, y))[:, None, :] + np.array([[.02,.02],[.98,.02],[.5,.98]])
    uv = np.ascontiguousarray(uv/[w,6*w], dtype=np.float32)
    obj.data.uv_layers.new(name='Light atlas').data.foreach_set('uv', uv.ravel())
    obj.data.update()
    tex = bpy.data.images.new('Irradiance', width=w, height=6*w, float_buffer=True, alpha=False)
    tex.colorspace_settings.name='Non-Color'
    m = diffuse('Sample')
    nodes = m.node_tree.nodes
    img = nodes.new('ShaderNodeTexImage')
    img.image = tex
    nodes.active = img
    obj.data.materials.append(m)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    return tex


def bake(folder, name, backend, samples, n):
    start = time.time()
    path = folder/name
    spec = json.loads(path.with_suffix('.json').read_text())
    data = np.fromfile(path.with_suffix('.bin'), dtype='<f4').reshape(-1, 13)
    if not np.isfinite(data).all() or not spec.get('height'):
        raise ValueError('Invalid triangles in '+name)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine='CYCLES'
    if backend != 'CPU':
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type = backend
        prefs.refresh_devices()
        for dev in prefs.devices:
            dev.use = dev.type == backend
        if not any(dev.use for dev in prefs.devices):
            raise RuntimeError('Required device unavailable')
        scene.cycles.device='GPU'
    scene.cycles.samples=samples
    scene.cycles.max_bounces=4
    scene.cycles.diffuse_bounces=3
    scene.cycles.use_denoising=False
    scene.cycles.use_adaptive_sampling=False
    scene.cycles.sample_clamp_indirect=4
    scene.world = bpy.data.worlds.new('Overcast')
    scene.world.color = (.33,.38,.47)
    room(data)
    image = grid(spec['bounds'],spec['height'],n)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT','INDIRECT'}, margin=0, use_clear=True)
    raw = np.empty(len(image.pixels),dtype=np.float32)
    image.pixels.foreach_get(raw)
    # Normalize against well-exposed samples per building; use a single
    # gain across channels so bounced timber and daylight keep their hues.
    rgb = raw.reshape(6,4*n,4*n,4)[:,:,:,:3]
    if not np.isfinite(rgb).all():
        raise ValueError('Non-finite irradiance in '+name)
    q = np.percentile(rgb.mean(axis=-1), [10,50,90,99])
    if q[2] < .0001:
        raise ValueError('Dark bake in '+name)
    # A light tent filter within each slice cuts Monte Carlo noise. Never mix
    # unrelated neighbours across the atlas or opposing directions.
    field=rgb.reshape(6,4,n,4,n,3)
    for axis in (2,4):
        before=np.maximum(0,np.arange(n)-1)
        after=np.minimum(n-1,np.arange(n)+1)
        field=.5*field+.25*(field.take(before,axis)+field.take(after,axis))
    value=np.sqrt(np.clip(field.reshape(rgb.shape)/(q[2]*1.5),0,1))
    out=np.full((*rgb.shape[:-1],4),255,dtype=np.uint8)
    out[:,:,:,:3]=np.round(value*255)
    out.tofile(path.with_suffix('.rgba'))
    print('FINISHED',name,backend,round(time.time()-start,2),q,flush=True)


if __name__ == '__main__':
    folder, backend, samples, resolution, *ids = sys.argv[sys.argv.index('--')+1:]
    if not ids or int(resolution) != 64 or int(samples) < 1:
        raise ValueError('Expected positive samples, resolution 64 and at least one room')
    for ident in ids:
        bake(Path(folder), ident, backend, int(samples), int(resolution))
