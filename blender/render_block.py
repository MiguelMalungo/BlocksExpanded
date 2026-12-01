"""BLOCKS: verify the export and render it.

Imports public/models/block.glb into an empty scene (so what is checked is what ships), counts
it, stretches it to a leaf the way the browser does, engraves one picture into the copper and
renders three views with Cycles.

    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P blender/render_block.py -- [quick]

Modes (after --): none = check views (standing, lying); parts = the colophon's picture;
cover = the block lying with its title plate up (the share card's picture).
Add quick for a fast, small render. Then run blender/finish_renders.py.

Writes blender/renders/{standing,lying,parts,cover}.png
"""
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "renders")
os.makedirs(OUT, exist_ok=True)
QUICK = "quick" in sys.argv

SPLIT = 0.2
T = 0.075
LEAF_W, LEAF_L = 1.0, 1.3   # a wide-screen leaf, in block units
VERMILION = (0.753, 0.056, 0.012, 1)  # #E2431C, linear


def fresh_import():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, "public", "models", "block.glb"))
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    # The file keeps Blender's axes (export_yup off), so the importer's Y-up conversion turns the
    # block on its side. Undo it: (x, y, z) -> (x, z, -y), with objects left at identity.
    for o in meshes:
        o.rotation_mode = "XYZ"
        o.rotation_euler = (0, 0, 0)
        o.location = (0, 0, 0)
        for v in o.data.vertices:
            v.co = (v.co.x, v.co.z, -v.co.y)
        o.data.update()
    tris = 0
    for o in meshes:
        o.data.calc_loop_triangles()
        tris += len(o.data.loop_triangles)
    mats = sorted({m.name for o in meshes for m in o.data.materials if m})
    lo = Vector((1e9, 1e9, 1e9)); hi = Vector((-1e9, -1e9, -1e9))
    for o in meshes:
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, p)); hi = Vector(map(max, hi, p))
    finite = all(math.isfinite(v) for o in meshes for v in (*o.location, *o.scale))
    print(f"VERIFY meshes={len(meshes)} {sorted(o.name for o in meshes)}")
    print(f"VERIFY tris={tris} materials={mats}")
    print(f"VERIFY bounds min=({lo.x:.4f},{lo.y:.4f},{lo.z:.4f}) max=({hi.x:.4f},{hi.y:.4f},{hi.z:.4f}) finite={finite}")
    images = [(i.name, tuple(i.size)) for i in bpy.data.images if i.size[0]]
    print(f"VERIFY images={images}")
    return meshes


def stretch(meshes, w, l):
    """The browser's rule: everything beyond the split line moves outwards with its edge."""
    dx, dy = (w - 0.6) / 2, (l - 0.6) / 2
    for o in meshes:
        for v in o.data.vertices:
            if abs(v.co.x) > SPLIT:
                v.co.x += math.copysign(dx, v.co.x)
            if abs(v.co.y) > SPLIT:
                v.co.y += math.copysign(dy, v.co.y)
        o.data.update()


def engrave(mat, image_path, rect=(0.0, 0.0, 1.0, 1.0), mask=False, flip_u=True):
    """Cut an image into a copper face. A grey ink map: black ink lies in the cut, white is
    enamel. A mask (white on black): everything white is cut and inked. `rect` is where the
    image sits on the face, in face uv (u0, v0, u1, v1); the image is reversed, as on a block."""
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(image_path)
    tex.image.colorspace_settings.name = "Non-Color"
    tex.extension = "CLIP"
    uv = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    u0, v0, u1, v1 = rect
    sx, sy = 1.0 / (u1 - u0), 1.0 / (v1 - v0)
    if flip_u:
        mp.inputs["Scale"].default_value = (-sx, sy, 1)
        mp.inputs["Location"].default_value = (u1 * sx, -v0 * sy, 0)
    else:
        mp.inputs["Scale"].default_value = (sx, sy, 1)
        mp.inputs["Location"].default_value = (-u0 * sx, -v0 * sy, 0)
    nt.links.new(uv.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])

    def ramp(a, b):
        n = nt.nodes.new("ShaderNodeMapRange")
        n.inputs["From Min"].default_value = a
        n.inputs["From Max"].default_value = b
        nt.links.new(tex.outputs["Color"], n.inputs["Value"])
        return n
    black = ramp(0.0, 1.0) if mask else ramp(0.47, 0.14)
    white = ramp(2.0, 3.0) if mask else ramp(0.5, 1.0)
    c1 = nt.nodes.new("ShaderNodeMixRGB")
    c1.inputs["Color1"].default_value = (0.86, 0.40, 0.23, 1)
    c1.inputs["Color2"].default_value = (0.006, 0.005, 0.004, 1)
    nt.links.new(black.outputs["Result"], c1.inputs["Fac"])
    c2 = nt.nodes.new("ShaderNodeMixRGB")
    c2.inputs["Color2"].default_value = (0.9, 0.87, 0.80, 1)
    nt.links.new(white.outputs["Result"], c2.inputs["Fac"])
    nt.links.new(c1.outputs["Color"], c2.inputs["Color1"])
    nt.links.new(c2.outputs["Color"], bsdf.inputs["Base Color"])
    ink = nt.nodes.new("ShaderNodeMath"); ink.operation = "MAXIMUM"
    nt.links.new(black.outputs["Result"], ink.inputs[0]); nt.links.new(white.outputs["Result"], ink.inputs[1])
    metal = nt.nodes.new("ShaderNodeMath"); metal.operation = "SUBTRACT"; metal.inputs[0].default_value = 1
    nt.links.new(ink.outputs[0], metal.inputs[1])
    nt.links.new(metal.outputs[0], bsdf.inputs["Metallic"])
    rough = nt.nodes.new("ShaderNodeMapRange"); rough.inputs["To Min"].default_value = 0.27; rough.inputs["To Max"].default_value = 0.68
    nt.links.new(ink.outputs[0], rough.inputs["Value"])
    nt.links.new(rough.outputs["Result"], bsdf.inputs["Roughness"])
    bump = nt.nodes.new("ShaderNodeBump"); bump.invert = True
    bump.inputs["Strength"].default_value = 0.6; bump.inputs["Distance"].default_value = 0.0014
    nt.links.new(black.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])


def studio():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24 if QUICK else 160
    scene.cycles.use_denoising = True
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = True
        scene.cycles.device = "GPU"
    except Exception as e:  # a machine without Metal renders on the CPU
        print("GPU not used:", e)
    scene.render.resolution_x, scene.render.resolution_y = (900, 560) if QUICK else (2000, 1250)
    scene.view_settings.view_transform = "AgX"
    world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.20, 0.035, 0.012, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.55

    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
    ground = bpy.context.object
    gm = bpy.data.materials.new("page"); gm.use_nodes = True
    b = gm.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = VERMILION
    b.inputs["Roughness"].default_value = 0.92
    ground.data.materials.append(gm)

    def area(name, loc, size, power, colour=(1, 0.96, 0.9)):
        light = bpy.data.lights.new(name, "AREA"); light.size = size; light.energy = power; light.color = colour
        o = bpy.data.objects.new(name, light); scene.collection.objects.link(o)
        o.location = loc
        direction = Vector((0, 0, 0.3)) - Vector(loc)
        o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return o
    area("key", (-3.2, 1.6, 2.0), 1.6, 520)
    area("fill", (2.6, -2.4, 2.8), 3.0, 180, (1, 0.85, 0.78))
    area("top", (0.4, 0.2, 4.5), 4.0, 130)


def camera(loc, target, lens=70):
    scene = bpy.context.scene
    cam = bpy.data.cameras.new("cam"); cam.lens = lens
    o = bpy.data.objects.new("cam", cam); scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = o
    return o


def render(name):
    bpy.context.scene.render.filepath = os.path.join(OUT, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name)


def split_screws(screws):
    """Two objects, one per plate, so each set can leave with its own plate."""
    import bmesh
    out = {}
    for name, keep_top in (("screws_words", True), ("screws_picture", False)):
        o = screws.copy(); o.data = screws.data.copy(); o.name = name
        bpy.context.scene.collection.objects.link(o)
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if (v.co.z > 0) != keep_top], context="VERTS")
        bm.to_mesh(o.data); bm.free()
        out[name] = o
    bpy.data.objects.remove(screws)
    return out


def main():
    meshes = fresh_import()
    stretch(meshes, LEAF_W, LEAF_L)
    by = {o.name: o for o in meshes}
    cuts = os.path.join(ROOT, "public", "cuts")
    plates = os.path.join(ROOT, "public", "plates")
    # The block for "Alive": the portrait covers its plate, the words sit low on theirs.
    k = LEAF_L / LEAF_W
    picture_rect = (0.5 - k / 2, 0.0, 0.5 + k / 2, 1.0)
    mask = bpy.data.images.load(os.path.join(plates, "alive.png"))
    ar = mask.size[0] / mask.size[1]
    w = 0.84
    h = w * LEAF_W / ar / LEAF_L
    words_rect = (0.5 - w / 2, 0.09, 0.5 + w / 2, 0.09 + h)
    lying = "cover" in sys.argv
    if lying:
        # the title plate, as it lies on the picture leaf: BLOCKS REDUX in reverse, where the
        # words leaf has it (top of the leaf, between its margins), mirrored across the gutter
        words_rect = (0.104, 0.709, 0.938, 0.893)
    for o in meshes:
        for m in o.data.materials:
            if m and m.name.startswith("face_picture") and not lying:
                engrave(m, os.path.join(cuts, "elder-halo-1024.webp"), picture_rect, flip_u=False)
            if m and m.name.startswith("face_words"):
                engrave(m, os.path.join(plates, "_wordmark.png" if lying else "alive.png"), words_rect, mask=True, flip_u=True)
    studio()
    scene = bpy.context.scene
    root = bpy.data.objects.new("block", None); scene.collection.objects.link(root)
    for o in meshes:
        o.parent = root

    if lying:
        # the block lying on the page with its words plate up, seen from straight above
        scene.render.film_transparent = True
        scene.render.resolution_x, scene.render.resolution_y = (600, 780) if QUICK else (1500, 1950)
        for o in scene.objects:
            if o.type == "MESH" and o.name.startswith("Plane"):
                o.is_shadow_catcher = True
        root.location = (0, 0, T / 2)
        # Seen from straight above, a flat plate mirrors whatever is over the camera. One softbox
        # up and to the left, and a dim warm room everywhere else, gives the copper its gleam at
        # one corner and its colour across the rest.
        top = bpy.data.objects["top"]
        top.location = (-1.7, 2.3, 5.0)
        top.data.size = 2.4
        top.data.energy = 520
        top.rotation_euler = (Vector((0, 0, 0)) - top.location).to_track_quat("-Z", "Y").to_euler()
        bpy.data.objects["key"].data.energy = 260
        bg = scene.world.node_tree.nodes["Background"]
        bg.inputs["Color"].default_value = (0.42, 0.29, 0.24, 1)
        bg.inputs["Strength"].default_value = 1.05
        for look in ("AgX - Very High Contrast", "AgX - High Contrast", "Very High Contrast", "High Contrast"):
            try:  # ink in a cut is black, not grey
                scene.view_settings.look = look
                break
            except TypeError:
                continue
        cam = camera((0, 0, 6), (0, 0, 0))
        cam.rotation_euler = (0, 0, 0)
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = LEAF_L * 1.2
        render("cover")
        return

    if "parts" not in sys.argv:
        # check views: what ships, seen whole
        root.rotation_euler = (0, math.radians(-90), 0)   # standing on its edge, spine up
        root.location = (0, 0, LEAF_W / 2)
        camera((3.4, -3.2, 1.7), (0, 0, 0.45), lens=85)
        render("standing")
        root.rotation_euler = (math.radians(180), 0, 0)   # lying, picture plate up
        root.location = (0, 0, T / 2)
        bpy.data.objects.remove(scene.camera)
        camera((0.5, -1.6, 3.4), (0, 0, 0), lens=80)
        render("lying")
        return

    # The colophon's picture: the block taken apart, floating over the page. Transparent film,
    # the page only catches shadow, so the render sits on the site's own vermilion.
    # The plates face the lights here, and at the studio's exposure they burn out to pale pink.
    # Stopped down, with a contrasty look, they hold the copper the block has on the page.
    scene.view_settings.exposure = -1.25
    bpy.data.objects["top"].data.energy = 50   # the far plate looks straight up into this one
    bpy.data.objects["fill"].data.energy = 130
    for look in ("AgX - Medium High Contrast", "Medium High Contrast"):
        try:
            scene.view_settings.look = look
            break
        except TypeError:
            continue
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = (640, 800) if QUICK else (1600, 2000)
    for o in scene.objects:
        if o.type == "MESH" and o.name.startswith("Plane"):
            o.is_shadow_catcher = True
    sc = split_screws(by.pop("screws"))
    for o in sc.values():
        o.parent = root
    # near to far: the picture plate turned to face us, the core with its label, the words plate
    gap = 0.62
    by["plate_picture"].location = (0.50, -0.34, -gap)
    sc["screws_picture"].location = (0.50, -0.34, -gap - 0.13)
    by["plate_words"].rotation_euler = (0, math.radians(180), 0)   # taken off and turned over
    by["plate_words"].location = (-0.50, 0.34, gap)
    sc["screws_words"].rotation_euler = (0, math.radians(180), 0)
    sc["screws_words"].location = (-0.50, 0.34, gap - 0.13)
    by["label"].location.x += 0.14
    # turn the whole thing over (picture plate toward us), tip it back, swing it a little
    root.rotation_mode = "YXZ"
    root.rotation_euler = (math.radians(58), math.radians(180), math.radians(16))
    root.location = (0.0, 0, 1.5)
    if scene.camera:
        bpy.data.objects.remove(scene.camera)
    camera((0.25, -6.3, 4.1), (0.0, 0, 1.42), lens=72)
    render("parts")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback
        traceback.print_exc()
        sys.exit(1)
