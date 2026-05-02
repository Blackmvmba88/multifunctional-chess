import bpy
import math
import os
import sys
from mathutils import Vector


def parse_output_dir():
    if "--" in sys.argv:
        index = sys.argv.index("--") + 1
        if index < len(sys.argv):
            return os.path.abspath(sys.argv[index])
    return os.path.abspath("//../public/pieces")


OUTPUT_DIR = parse_output_dir()
PIECE_ORDER = ["p", "r", "n", "b", "q", "k"]


def reset_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)

    for block in bpy.data.meshes:
        bpy.data.meshes.remove(block)
    for block in bpy.data.materials:
        bpy.data.materials.remove(block)
    for block in bpy.data.lights:
        bpy.data.lights.remove(block)
    for block in bpy.data.cameras:
        bpy.data.cameras.remove(block)


def set_origin_and_smooth(obj):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.origin_set(type="ORIGIN_CENTER_OF_VOLUME", center="MEDIAN")
    for polygon in obj.data.polygons:
        polygon.use_smooth = True


def join_objects(objects, name):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = name
    set_origin_and_smooth(joined)
    return joined


def add_bevel(obj, width=0.035, segments=3):
    modifier = obj.modifiers.new(name="Bevel", type="BEVEL")
    modifier.width = width
    modifier.segments = segments
    modifier.limit_method = "ANGLE"


def assign_material(obj, material):
    if obj.data.materials:
        obj.data.materials[0] = material
    else:
        obj.data.materials.append(material)


def primitive_cylinder(radius, depth, location):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=depth, location=location)
    return bpy.context.active_object


def primitive_uv_sphere(radius, location, scale=(1.0, 1.0, 1.0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=radius, location=location)
    obj = bpy.context.active_object
    obj.scale = scale
    return obj


def primitive_cone(radius1, radius2, depth, location):
    bpy.ops.mesh.primitive_cone_add(
        vertices=48,
        radius1=radius1,
        radius2=radius2,
        depth=depth,
        location=location
    )
    return bpy.context.active_object


def primitive_cube(scale, location, rotation=(0.0, 0.0, 0.0)):
    bpy.ops.mesh.primitive_cube_add(location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.scale = scale
    return obj


def create_pawn():
    parts = [
        primitive_cylinder(0.78, 0.22, (0, 0, 0.11)),
        primitive_cylinder(0.56, 0.26, (0, 0, 0.35)),
        primitive_cylinder(0.26, 1.05, (0, 0, 0.95)),
        primitive_uv_sphere(0.37, (0, 0, 1.78), (1.0, 1.0, 1.05)),
    ]
    return join_objects(parts, "Pawn")


def create_rook():
    parts = [
        primitive_cylinder(0.82, 0.22, (0, 0, 0.11)),
        primitive_cylinder(0.60, 0.30, (0, 0, 0.37)),
        primitive_cylinder(0.44, 1.35, (0, 0, 1.18)),
        primitive_cylinder(0.60, 0.16, (0, 0, 1.94)),
        primitive_cylinder(0.72, 0.16, (0, 0, 2.08)),
    ]
    for offset in (-0.48, -0.16, 0.16, 0.48):
        parts.append(primitive_cube((0.09, 0.22, 0.20), (offset, 0, 2.26)))
    return join_objects(parts, "Rook")


def create_bishop():
    parts = [
        primitive_cylinder(0.78, 0.22, (0, 0, 0.11)),
        primitive_cylinder(0.54, 0.28, (0, 0, 0.36)),
        primitive_cone(0.46, 0.20, 1.48, (0, 0, 1.16)),
        primitive_uv_sphere(0.33, (0, 0, 2.02), (1.0, 1.0, 1.28)),
    ]
    bishop = join_objects(parts, "Bishop")
    bpy.context.view_layer.objects.active = bishop
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.mesh.bisect(
        plane_co=(0.18, 0.0, 2.02),
        plane_no=(1.0, 0.0, 0.25),
        clear_inner=False,
        clear_outer=True
    )
    bpy.ops.object.mode_set(mode="OBJECT")
    return bishop


def create_queen():
    parts = [
        primitive_cylinder(0.80, 0.22, (0, 0, 0.11)),
        primitive_cylinder(0.56, 0.28, (0, 0, 0.36)),
        primitive_cone(0.48, 0.22, 1.60, (0, 0, 1.18)),
        primitive_cylinder(0.22, 0.34, (0, 0, 2.02)),
        primitive_uv_sphere(0.20, (0, 0, 2.40)),
    ]
    crown_positions = [
        (0.0, 0.0, 2.54),
        (0.28, 0.0, 2.45),
        (-0.28, 0.0, 2.45),
        (0.0, 0.28, 2.45),
        (0.0, -0.28, 2.45),
    ]
    for position in crown_positions:
        parts.append(primitive_uv_sphere(0.10, position))
    return join_objects(parts, "Queen")


def create_king():
    parts = [
        primitive_cylinder(0.80, 0.22, (0, 0, 0.11)),
        primitive_cylinder(0.56, 0.28, (0, 0, 0.36)),
        primitive_cone(0.50, 0.23, 1.62, (0, 0, 1.18)),
        primitive_cylinder(0.21, 0.56, (0, 0, 2.08)),
        primitive_cube((0.10, 0.10, 0.34), (0, 0, 2.58)),
        primitive_cube((0.30, 0.08, 0.08), (0, 0, 2.74)),
    ]
    return join_objects(parts, "King")


def create_knight():
    parts = [
        primitive_cylinder(0.80, 0.22, (0, 0, 0.11)),
        primitive_cylinder(0.56, 0.28, (0, 0, 0.36)),
        primitive_cube((0.26, 0.44, 0.76), (0, 0, 1.00), rotation=(0.0, math.radians(8), 0.0)),
        primitive_cube((0.18, 0.36, 0.60), (0.14, 0, 1.78), rotation=(0.0, math.radians(-24), 0.0)),
        primitive_cube((0.14, 0.12, 0.38), (0.36, 0, 2.04), rotation=(0.0, math.radians(-44), 0.0)),
        primitive_cube((0.06, 0.12, 0.18), (0.08, 0, 2.34), rotation=(0.0, math.radians(18), 0.0)),
    ]
    knight = join_objects(parts, "Knight")
    return knight


CREATORS = {
    "p": create_pawn,
    "r": create_rook,
    "n": create_knight,
    "b": create_bishop,
    "q": create_queen,
    "k": create_king,
}


def create_material(name, base_color, edge_color):
    material = bpy.data.materials.new(name=name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()

    output = nodes.new(type="ShaderNodeOutputMaterial")
    output.location = (320, 0)
    bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
    bsdf.location = (40, 0)
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Roughness"].default_value = 0.48
    bsdf.inputs["Specular IOR Level"].default_value = 0.42
    bsdf.inputs["Coat Roughness"].default_value = 0.25

    fresnel = nodes.new(type="ShaderNodeFresnel")
    fresnel.location = (-220, -80)
    fresnel.inputs["IOR"].default_value = 1.18

    mix = nodes.new(type="ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.location = (-100, 120)
    mix.inputs[6].default_value = base_color
    mix.inputs[7].default_value = edge_color

    links.new(fresnel.outputs[0], mix.inputs[0])
    links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    links.new(bsdf.outputs[0], output.inputs[0])

    return material


def setup_render():
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.resolution_x = 768
    scene.render.resolution_y = 768
    scene.eevee.taa_render_samples = 64

    camera_data = bpy.data.cameras.new(name="Camera")
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 5.7
    camera = bpy.data.objects.new("Camera", camera_data)
    bpy.context.collection.objects.link(camera)
    camera.location = (6.4, -6.4, 5.8)
    camera.rotation_euler = (math.radians(58), 0.0, math.radians(45))
    scene.camera = camera

    key_light = bpy.data.lights.new(name="Key", type="AREA")
    key_light.energy = 4200
    key_light.shape = "DISK"
    key_light.size = 5.2
    key_object = bpy.data.objects.new("Key", key_light)
    key_object.location = (4.2, -4.0, 7.2)
    key_object.rotation_euler = (math.radians(56), 0.0, math.radians(42))
    bpy.context.collection.objects.link(key_object)

    fill_light = bpy.data.lights.new(name="Fill", type="AREA")
    fill_light.energy = 1800
    fill_light.shape = "RECTANGLE"
    fill_light.size = 7.0
    fill_light.size_y = 4.2
    fill_object = bpy.data.objects.new("Fill", fill_light)
    fill_object.location = (-3.8, 2.4, 4.6)
    fill_object.rotation_euler = (math.radians(62), 0.0, math.radians(-118))
    bpy.context.collection.objects.link(fill_object)

    rim_light = bpy.data.lights.new(name="Rim", type="POINT")
    rim_light.energy = 950
    rim_object = bpy.data.objects.new("Rim", rim_light)
    rim_object.location = (-2.6, -2.0, 5.8)
    bpy.context.collection.objects.link(rim_object)


def add_ground_shadow():
    bpy.ops.mesh.primitive_plane_add(size=6.0, location=(0, 0, -0.01))
    plane = bpy.context.active_object
    plane.name = "ShadowCatcher"
    mat = bpy.data.materials.new(name="ShadowCatcherMaterial")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    output = nodes.new(type="ShaderNodeOutputMaterial")
    transparent = nodes.new(type="ShaderNodeBsdfTransparent")
    transparent.inputs[0].default_value = (1, 1, 1, 1)
    principled = nodes.new(type="ShaderNodeBsdfPrincipled")
    principled.inputs["Base Color"].default_value = (0.06, 0.08, 0.12, 0.18)
    principled.inputs["Roughness"].default_value = 1.0
    mix = nodes.new(type="ShaderNodeMixShader")
    light_path = nodes.new(type="ShaderNodeLightPath")
    links.new(light_path.outputs["Is Camera Ray"], mix.inputs[0])
    links.new(transparent.outputs[0], mix.inputs[1])
    links.new(principled.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], output.inputs[0])
    plane.data.materials.append(mat)
    return plane


def center_object(obj):
    bpy.context.view_layer.update()
    bbox = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    min_z = min(point.z for point in bbox)
    max_z = max(point.z for point in bbox)
    obj.location.z -= min_z
    bpy.context.view_layer.update()
    bbox = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    max_z = max(point.z for point in bbox)
    obj.location.z += (2.9 - max_z) * 0.5


def build_piece(piece_type, color_key, material):
    piece = CREATORS[piece_type]()
    add_bevel(piece)
    assign_material(piece, material)
    center_object(piece)
    if color_key == "b":
        piece.rotation_euler.z = math.radians(180)
    return piece


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    reset_scene()
    setup_render()
    ground = add_ground_shadow()

    materials = {
        "w": create_material(
            "Ivory",
            (0.95, 0.92, 0.84, 1.0),
            (1.0, 0.78, 0.47, 1.0)
        ),
        "b": create_material(
            "Obsidian",
            (0.12, 0.14, 0.19, 1.0),
            (0.28, 0.64, 0.82, 1.0)
        ),
    }

    for color_key in ("w", "b"):
      for piece_type in PIECE_ORDER:
            piece = build_piece(piece_type, color_key, materials[color_key])
            bpy.context.view_layer.update()
            bpy.context.scene.render.filepath = os.path.join(
                OUTPUT_DIR, f"{color_key}{piece_type}.png"
            )
            bpy.ops.render.render(write_still=True)
            bpy.data.objects.remove(piece, do_unlink=True)

    bpy.data.objects.remove(ground, do_unlink=True)


if __name__ == "__main__":
    main()
