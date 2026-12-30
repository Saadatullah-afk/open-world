import os
import sys
import bpy
from mathutils import Vector

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CHAR_FBX = os.path.join(PROJECT_ROOT, "assets", "characters", "jhanku", "jhanku.fbx")
ANIM_DIR = os.path.join(PROJECT_ROOT, "assets", "characters", "animations")
OUT_GLB = os.path.join(PROJECT_ROOT, "public", "models", "jhanku.glb")
TARGET_HEIGHT = 1.72

ANIM_FILES = [
    ("idle", "idle.fbx"),
    ("walk", "walk.fbx"),
    ("run", "run.fbx"),
    ("jump", "jump.fbx"),
    ("crouch_idle", "crouch_idle.fbx"),
    ("crouch_walk", "crouch_walk.fbx"),
    ("sit", "sit.fbx"),
    ("lie_down", "lie_down.fbx"),
    ("interact", "interact.fbx"),
    ("fish_cast", "fish_cast.fbx"),
]


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def get_mesh_world_bounds(meshes):
    bpy.context.view_layer.update()
    min_z = float("inf")
    max_z = float("-inf")
    for obj in meshes:
        if obj.type != "MESH":
            continue
        for corner in obj.bound_box:
            wc = obj.matrix_world @ Vector(corner)
            if wc.z < min_z:
                min_z = wc.z
            if wc.z > max_z:
                max_z = wc.z
    return min_z, max_z


def main():
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    if not os.path.exists(CHAR_FBX):
        raise FileNotFoundError(f"Missing base character FBX: {CHAR_FBX}")

    clear_scene()
    print(f"[convert_jhanku] Importing base character: {CHAR_FBX}")
    bpy.ops.import_scene.fbx(
        filepath=CHAR_FBX,
        automatic_bone_orientation=False,
        use_anim=True,
    )

    armatures = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not armatures:
        raise RuntimeError("No armature found in jhanku.fbx")
    main_arm = armatures[0]
    print(f"[convert_jhanku] Armature: {main_arm.name}, bones={len(main_arm.data.bones)}, meshes={len(meshes)}")
    for m in meshes:
        print(f"  mesh: {m.name} (mats: {[ms.material.name if ms.material else None for ms in m.material_slots]})")

    # Normalize scale to TARGET_HEIGHT meters and place feet at Z = 0
    bpy.context.view_layer.update()
    min_z, max_z = get_mesh_world_bounds(meshes)
    cur_height = max_z - min_z
    print(f"[convert_jhanku] Raw Z bounds: min={min_z:.4f}, max={max_z:.4f}, height={cur_height:.4f}")
    if cur_height > 0.01:
        scale_factor = TARGET_HEIGHT / cur_height
        main_arm.scale = (
            main_arm.scale.x * scale_factor,
            main_arm.scale.y * scale_factor,
            main_arm.scale.z * scale_factor,
        )
        bpy.context.view_layer.update()

    min_z2, max_z2 = get_mesh_world_bounds(meshes)
    main_arm.location.z -= min_z2
    bpy.context.view_layer.update()
    min_z3, max_z3 = get_mesh_world_bounds(meshes)
    print(f"[convert_jhanku] Normalized Z bounds: min={min_z3:.4f}, max={max_z3:.4f}, height={max_z3 - min_z3:.4f}")

    # Clear any default T-Pose animation on main armature before loading clips
    if main_arm.animation_data is None:
        main_arm.animation_data_create()
    main_arm.animation_data.action = None
    for tr in list(main_arm.animation_data.nla_tracks):
        main_arm.animation_data.nla_tracks.remove(tr)

    # Clear existing actions from base FBX
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act, do_unlink=True)

    # Import each Mixamo animation FBX (Without Skin) and push to NLA track on main armature
    exported_clips = []
    for clip_name, filename in ANIM_FILES:
        anim_path = os.path.join(ANIM_DIR, filename)
        if not os.path.exists(anim_path):
            print(f"[convert_jhanku] Skipping missing animation: {anim_path}")
            continue

        before_objs = set(bpy.data.objects)
        before_acts = set(bpy.data.actions)

        bpy.ops.import_scene.fbx(
            filepath=anim_path,
            automatic_bone_orientation=False,
            use_anim=True,
        )

        new_objs = [o for o in bpy.data.objects if o not in before_objs]
        new_acts = [a for a in bpy.data.actions if a not in before_acts]

        if not new_acts:
            print(f"[convert_jhanku] WARNING: No action imported from {filename}")
        else:
            act = new_acts[0]
            act.name = clip_name
            act.use_fake_user = True
            start_frame = int(round(act.frame_range[0]))
            end_frame = int(round(act.frame_range[1]))

            # Keep action compatible with Blender 5 slotted actions if present
            track = main_arm.animation_data.nla_tracks.new()
            track.name = clip_name
            strip = track.strips.new(name=clip_name, start=max(1, start_frame), action=act)
            strip.name = clip_name
            strip.action_frame_start = start_frame
            strip.action_frame_end = end_frame
            track.mute = False
            exported_clips.append((clip_name, start_frame, end_frame))
            print(f"[convert_jhanku] Added clip '{clip_name}' ({start_frame}..{end_frame})")

            # Remove any extra unused actions from the same import
            for extra in new_acts[1:]:
                bpy.data.actions.remove(extra, do_unlink=True)

        # Remove imported temporary objects (animation-only armature, etc.)
        for obj in new_objs:
            bpy.data.objects.remove(obj, do_unlink=True)

    # Ensure only base armature & its meshes are selected for clean export
    bpy.ops.object.select_all(action="DESELECT")
    main_arm.select_set(True)
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = main_arm

    # Make sure textures are packed so GLB is self-contained
    try:
        bpy.ops.file.pack_all()
    except Exception as exc:
        print(f"[convert_jhanku] Note pack_all: {exc}")

    print(f"[convert_jhanku] Exporting {len(exported_clips)} clips to {OUT_GLB}")
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_skins=True,
        export_all_influences=False,
        export_def_bones=False,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_nla_strips=True,
        export_optimize_animation_size=True,
    )
    print(f"[convert_jhanku] DONE -> {OUT_GLB} ({os.path.getsize(OUT_GLB)} bytes)")


if __name__ == "__main__":
    main()
