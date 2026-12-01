"""BLOCKS: the block.

One object for the whole site: a wooden core with an engraved copper plate screwed to each
face and a label let into one edge (the spine). Built from nothing by this script.

    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P blender/build_block.py

Writes
    blender/block.blend            the editable scene
    public/models/block.glb        the runtime asset (Z up, as in Blender: export_yup off)
    blender/tex/wood_*.png         the baked wood (also embedded in the GLB)

Contract with the browser (src/gl/slab.ts):
  - units: 1 = 1/0.075 of the block's thickness; the block is centred on the origin
  - axes: X across the leaf (the +X edge is the spine), Y along the gutter, Z through the block
  - the model is the SMALLEST block (0.6 x 0.6). The browser stretches it to the leaf by moving
    everything beyond |x| or |y| = 0.2 outwards; nothing but flat faces crosses that line.
  - parts: core (wood), plate_words (+Z), plate_picture (-Z), screws, label
  - material roles: wood, copper, brass, slot, face_words, face_picture, label
    (the two faces and the label are replaced in the browser; the rest ship as they are)
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TEX = os.path.join(HERE, "tex")
os.makedirs(TEX, exist_ok=True)
os.makedirs(os.path.join(ROOT, "public", "models"), exist_ok=True)

# ---- dimensions --------------------------------------------------------------------------------
W = 0.6            # across the leaf (X)
L = 0.6            # along the gutter (Y)
T = 0.075          # through the block (Z)
PLATE = 0.0085     # plate thickness
INSET = 0.0065     # plate edge to core edge
CORE_T = T - 2 * PLATE
SPLIT = 0.2        # the browser moves everything beyond this outwards
LABEL_L, LABEL_H, LABEL_D = 0.36, 0.030, 0.0016
SCREW_R, SCREW_IN = 0.0115, 0.040

random.seed(67)


def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.images):
        for item in list(block):
            block.remove(item)


def material(name, colour, metallic=0.0, roughness=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*colour, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return m


def box(name, sx, sy, sz, bevel=0.0, segments=2, loc=(0, 0, 0)):
    """A box with every edge bevelled (no bare primitives)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segments, profile=0.5, affect="EDGES")
    bmesh.ops.translate(bm, vec=loc, verts=bm.verts)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for p in mesh.polygons:
        p.use_smooth = True
    return obj


def weighted_normals(obj):
    mod = obj.modifiers.new("wn", "WEIGHTED_NORMAL")
    mod.keep_sharp = True
    mod.weight = 100
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)


# ---- the core -----------------------------------------------------------------------------------
def build_core(wood):
    core = box("core", W, L, CORE_T, bevel=0.0032, segments=3)
    core.data.materials.append(wood)
    # UVs: four edge strips share the texture (grain runs along each strip); the two big faces,
    # hidden under the plates but for a ledge, take the last band.
    uv = core.data.uv_layers.new(name="UVMap")
    me = core.data
    for poly in me.polygons:
        n = poly.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            if ax == 0:      # +-X edge faces: along Y
                u, w, band = (v.y / L + 0.5), (v.z / CORE_T + 0.5), (0 if n.x > 0 else 1)
            elif ax == 1:    # +-Y edge faces: along X
                u, w, band = (v.x / W + 0.5), (v.z / CORE_T + 0.5), (2 if n.y > 0 else 3)
            else:            # big faces
                u, w, band = (v.y / L + 0.5), (v.x / W + 0.5), 4
            if band < 4:
                uv.data[li].uv = (u, (band + 0.04 + 0.92 * w) * 0.125)
            else:
                uv.data[li].uv = (u, 0.5 + 0.5 * w)
    weighted_normals(core)
    return core


# ---- the plates ---------------------------------------------------------------------------------
def build_plate(name, sign, copper, face):
    z = sign * (CORE_T / 2 + PLATE / 2)
    plate = box(name, W - 2 * INSET, L - 2 * INSET, PLATE, bevel=0.0019, segments=2, loc=(0, 0, z))
    plate.data.materials.append(copper)
    plate.data.materials.append(face)
    me = plate.data
    uv = me.uv_layers.new(name="UVMap")
    top = sign * (CORE_T / 2 + PLATE) - sign * 1e-5
    for poly in me.polygons:
        flat = abs(poly.normal.z) > 0.999 and poly.normal.z * sign > 0 and abs(poly.center.z - top) < 1e-3
        poly.material_index = 1 if flat else 0
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = (v.x / (W - 2 * INSET) + 0.5, v.y / (L - 2 * INSET) + 0.5)
    weighted_normals(plate)
    return plate


# ---- screws: six to a plate, slotted, each turned to where it stopped ---------------------------
def build_screws(brass, slot):
    mesh = bpy.data.meshes.new("screws")
    bm = bmesh.new()
    spots = []
    for sx in (-1, 1):
        for sy in (-1, 0, 1):
            spots.append((sx * (W / 2 - SCREW_IN), sy * (L / 2 - SCREW_IN)))
    for sign in (1, -1):
        surface = sign * (T / 2)
        for (x, y) in spots:
            turn = random.uniform(0, math.pi)
            # head: a shallow dome let into the plate
            head = bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=SCREW_R, radius2=SCREW_R * 0.86, depth=0.0016)
            hv = head["verts"]
            bmesh.ops.translate(bm, verts=hv, vec=(x, y, surface - sign * 0.0002))
            faces = list({f for v in hv for f in v.link_faces})
            if sign < 0:
                bmesh.ops.scale(bm, verts=hv, vec=(1, 1, -1), space=__import__("mathutils").Matrix.Translation((0, 0, -(surface + 0.0002))))
                # mirroring turns the faces inside out: a browser would cull the whole head and
                # leave the slot floating on bare copper. Turn them back.
                bmesh.ops.reverse_faces(bm, faces=faces)
            for f in faces:
                f.material_index = 0
                f.smooth = True
            # slot: a dark bar across the head
            s = bmesh.ops.create_cube(bm, size=1.0)
            sv = s["verts"]
            bmesh.ops.scale(bm, verts=sv, vec=(SCREW_R * 1.72, SCREW_R * 0.24, 0.0006))
            bmesh.ops.rotate(bm, verts=sv, cent=(0, 0, 0), matrix=__import__("mathutils").Matrix.Rotation(turn, 3, "Z"))
            bmesh.ops.translate(bm, verts=sv, vec=(x, y, surface + sign * 0.00072))
            for f in {f for v in sv for f in v.link_faces}:
                f.material_index = 1
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("screws", mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(brass)
    mesh.materials.append(slot)
    return obj


# ---- the label on the spine ---------------------------------------------------------------------
def build_label(copper, label):
    x = W / 2 + LABEL_D / 2 - 0.0004
    obj = box("label", LABEL_D, LABEL_L, LABEL_H, bevel=0.0006, segments=2, loc=(x, 0, 0))
    obj.data.materials.append(copper)
    obj.data.materials.append(label)
    me = obj.data
    uv = me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        flat = poly.normal.x > 0.999
        poly.material_index = 1 if flat else 0
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            # u runs along the spine, v through the block
            uv.data[li].uv = (v.y / LABEL_L + 0.5, v.z / LABEL_H + 0.5)
    weighted_normals(obj)
    return obj


# ---- wood: a procedural stained pear, baked ------------------------------------------------------
def wood_material():
    m = bpy.data.materials.new("wood_source")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (26.0, 1.6, 26.0)  # long grain along Y
    nt.links.new(coord.outputs["Object"], mapping.inputs["Vector"])
    warp = nt.nodes.new("ShaderNodeTexNoise")
    warp.inputs["Scale"].default_value = 1.4
    warp.inputs["Detail"].default_value = 3.0
    nt.links.new(mapping.outputs["Vector"], warp.inputs["Vector"])
    mix = nt.nodes.new("ShaderNodeMixRGB")
    mix.blend_type = "ADD"
    mix.inputs["Fac"].default_value = 0.55
    nt.links.new(mapping.outputs["Vector"], mix.inputs["Color1"])
    nt.links.new(warp.outputs["Color"], mix.inputs["Color2"])
    grain = nt.nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 9.0
    grain.inputs["Detail"].default_value = 9.0
    grain.inputs["Roughness"].default_value = 0.62
    nt.links.new(mix.outputs["Color"], grain.inputs["Vector"])
    pores = nt.nodes.new("ShaderNodeTexNoise")
    pores.inputs["Scale"].default_value = 60.0
    pores.inputs["Detail"].default_value = 2.0
    nt.links.new(mix.outputs["Color"], pores.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (0.012, 0.007, 0.005, 1)   # stained dark, ink in the grain
    ramp.color_ramp.elements[1].position = 0.74
    ramp.color_ramp.elements[1].color = (0.085, 0.040, 0.024, 1)
    mid = ramp.color_ramp.elements.new(0.55)
    mid.color = (0.040, 0.020, 0.013, 1)
    nt.links.new(grain.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    rough = nt.nodes.new("ShaderNodeMapRange")
    rough.inputs["To Min"].default_value = 0.38
    rough.inputs["To Max"].default_value = 0.62
    nt.links.new(pores.outputs["Fac"], rough.inputs["Value"])
    nt.links.new(rough.outputs["Result"], bsdf.inputs["Roughness"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.0012
    nt.links.new(grain.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def bake_wood(core, source):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.device = "CPU"
    core.data.materials.clear()
    core.data.materials.append(source)
    nt = source.node_tree
    target = nt.nodes.new("ShaderNodeTexImage")
    nt.nodes.active = target
    bpy.ops.object.select_all(action="DESELECT")
    core.select_set(True)
    bpy.context.view_layer.objects.active = core
    images = {}
    for kind, bake_type, colourspace in (("albedo", "DIFFUSE", "sRGB"), ("rough", "ROUGHNESS", "Non-Color"), ("normal", "NORMAL", "Non-Color")):
        img = bpy.data.images.new(f"wood_{kind}", 1024, 512, alpha=False)
        img.colorspace_settings.name = colourspace
        target.image = img
        if bake_type == "DIFFUSE":
            scene.render.bake.use_pass_direct = False
            scene.render.bake.use_pass_indirect = False
            scene.render.bake.use_pass_color = True
        bpy.ops.object.bake(type=bake_type, margin=8)
        img.filepath_raw = os.path.join(TEX, f"wood_{kind}.png")
        img.file_format = "PNG"
        img.save()
        images[kind] = img
    return images


def export_wood(images):
    """The material that ships: the baked maps on a plain Principled BSDF."""
    m = bpy.data.materials.new("wood")
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    a = nt.nodes.new("ShaderNodeTexImage"); a.image = images["albedo"]
    r = nt.nodes.new("ShaderNodeTexImage"); r.image = images["rough"]
    n = nt.nodes.new("ShaderNodeTexImage"); n.image = images["normal"]
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(a.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(r.outputs["Color"], bsdf.inputs["Roughness"])
    nt.links.new(n.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def check_split(objs):
    """Nothing but flat faces may cross the stretch lines: report any vertex in the dead zone."""
    bad = 0
    for o in objs:
        for v in o.data.vertices:
            for c in (v.co.x, v.co.y):
                if SPLIT * 0.6 < abs(c) < SPLIT and o.name != "label":
                    bad += 1
    return bad


def main():
    clean()
    copper = material("copper", (0.86, 0.36, 0.22), metallic=1.0, roughness=0.34)
    brass = material("brass", (0.78, 0.55, 0.24), metallic=1.0, roughness=0.30)
    slot = material("slot", (0.015, 0.012, 0.010), metallic=0.0, roughness=0.7)
    face_words = material("face_words", (0.86, 0.36, 0.22), metallic=1.0, roughness=0.3)
    face_picture = material("face_picture", (0.86, 0.36, 0.22), metallic=1.0, roughness=0.3)
    label = material("label", (0.86, 0.36, 0.22), metallic=1.0, roughness=0.3)

    source = wood_material()
    core = build_core(source)
    images = bake_wood(core, source)
    wood = export_wood(images)
    core.data.materials.clear()
    core.data.materials.append(wood)

    plate_a = build_plate("plate_words", 1, copper, face_words)
    plate_b = build_plate("plate_picture", -1, copper, face_picture)
    screws = build_screws(brass, slot)
    lab = build_label(copper, label)
    parts = [core, plate_a, plate_b, screws, lab]

    bad = check_split([core, plate_a, plate_b, screws])
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts)
    print(f"BLOCK parts={len(parts)} tris={tris} stray_in_dead_zone={bad}")
    for o in parts:
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        lo = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
        hi = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
        print(f"  {o.name:14s} tris={sum(len(p.vertices) - 2 for p in o.data.polygons):5d} mats={[m.name for m in o.data.materials]} "
              f"min=({lo.x:.4f},{lo.y:.4f},{lo.z:.4f}) max=({hi.x:.4f},{hi.y:.4f},{hi.z:.4f})")

    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "block.blend"))
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(ROOT, "public", "models", "block.glb"),
        export_format="GLB",
        export_yup=False,
        export_apply=True,
        export_normals=True,
        export_tangents=False,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=85,
        use_selection=True,
    )
    print("EXPORTED", os.path.getsize(os.path.join(ROOT, "public", "models", "block.glb")) // 1024, "KB")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        import traceback
        traceback.print_exc()
        sys.exit(1)
