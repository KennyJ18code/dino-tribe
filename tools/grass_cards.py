"""
grass_cards.py — takes pictures of Poly Haven's real 3D grass, for the game.
One real tuft has thousands of triangles. That's too slow on an iPad when you need
a whole field. So Blender plants a few tufts in a row and takes their picture with a
see-through background. The game stands thousands of those pictures up in the yard.

  blender -b -P tools/grass_cards.py -- FOLDER_WITH_MODELS OUT_FOLDER
"""
import bpy, sys, random, math
IN, OUT = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; bits = {}
for k in ("grass_medium_01", "grass_medium_02"):
    had = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{IN}/{k}/{k}_1k.gltf")
    for o in set(bpy.data.objects) - had:
        if o.type == "MESH": bits[o.name.replace("_LOD0", "").replace("grass_medium_", "")] = o; o.hide_render = True
    a = bpy.data.images.load(f"{IN}/{k}/alpha.png"); a.colorspace_settings.name = "Non-Color"
    for m in bpy.data.materials:
        if m.users and m.node_tree and k in m.name:
            nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); t = nt.nodes.new("ShaderNodeTexImage"); t.image = a
            for l in list(b.inputs["Alpha"].links): nt.links.remove(l)
            nt.links.new(t.outputs["Color"], b.inputs["Alpha"]); b.inputs["Roughness"].default_value = 1
            for l in list(b.inputs["Roughness"].links) + list(b.inputs["Normal"].links): nt.links.remove(l)
            b.inputs["Specular IOR Level"].default_value = 0
print("tufts:", sorted(bits))
W, H = 0.72, 0.36      # how big each picture is, in meters
SETS = {"a": (["01_large_a", "01_large_c", "01_mid_c", "01_small_a"], 9, 1.25), "b": (["01_mid_a", "01_mid_b", "01_large_b", "01_tiny_a"], 9, 1.2), "c": (["01_mid_a", "01_tall_a", "01_tall_b", "01_tall_c", "01_mid_b"], 10, 1.05), "d": (["02_a", "02_b", "02_c", "02_d"], 7, 1.1)}
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 1.0
s = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); s.data.energy = 1.5; s.data.angle = 0.6; s.rotation_euler = (0.7, 0.3, 0); sc.collection.objects.link(s)
c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); c.data.type = "ORTHO"; c.data.ortho_scale = W; c.location = (0, -3, H / 2 - 0.006); c.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(c); sc.camera = c
r = sc.render; r.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 48; sc.cycles.transparent_max_bounces = 48; sc.cycles.max_bounces = 3; r.film_transparent = True; r.resolution_x, r.resolution_y = 512, 256; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; sc.view_settings.view_transform = "Standard"; r.threads_mode = "AUTO"
for name, (kinds, n, size) in SETS.items():
    R = random.Random(name); made = []
    for i in range(n):
        q = bits[kinds[i % len(kinds)]].copy(); q.hide_render = False; sc.collection.objects.link(q); made.append(q)
        t = (i + 0.5) / n * 2 - 1; q.parent = None; q.rotation_mode = "XYZ"; q.rotation_euler = (math.pi / 2 * 0, 0, R.uniform(0, 6.3)); q.location = (t * W * 0.34, R.uniform(-0.05, 0.05), 0); q.scale = [size * R.uniform(0.85, 1.1) * (1 - 0.25 * abs(t))] * 3
    r.filepath = f"{OUT}/grass_{name}.png"; bpy.ops.render.render(write_still=True)
    for q in made: bpy.data.objects.remove(q)
