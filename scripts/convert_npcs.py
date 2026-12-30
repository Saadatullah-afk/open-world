import os
import re
import sys
import bpy
from mathutils import Vector

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
NPCS_DIR = os.path.join(PROJECT_ROOT, "assets", "characters", "npcs")
ANIM_DIR = os.path.join(PROJECT_ROOT, "assets", "characters", "animations")
OUT_DIR = os.path.join(PROJECT_ROOT, "public", "models", "npcs")

# Map exported clip names -> filenames inside assets/characters/animations/
ANIM_FILES = [
    ("idle", "idle.fbx"),
    ("walk", "walk.fbx"),
    ("sit", "sit.fbx"),
    ("bow", "bow.fbx"),
    ("wave", "wave.fbx"),
    ("interact", "interact.fbx"),
]

# Optional per-character target heights for realistic body variety
TARGET_HEIGHTS = {
    "guard": 1.84,
    "merchant": 1.78,
    "townswoman": 1.66,
    "elder": 1.74,
    "worker": 1.80,
    "elf": 1.76,
}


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


def convert_one(role_name, fbx_path):
    out_glb = os.path.join(OUT_DIR, f"{role_name}.glb")
    target_height = TARGET_HEIGHTS.get(role_name, 1.75)

    clear_scene()
    print(f"[convert_npcs] === Converting {role_name}: {fbx_path} ===")
    bpy.ops.import_scene.fbx(
        filepath=fbx_path,
        automatic_bone_orientation=False,
        use_anim=True,
    )

    armatures = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    if not armatures:
        print(f"[convert_npcs] SKIPPING {role_name}: no armature found")
        return False
    main_arm = armatures[0]

    # Normalize Mixamo numbered prefixes (e.g. mixamorig9:Hips -> mixamorig:Hips) so shared animations retarget 100%
    renamed_count = 0
    for bone in main_arm.data.bones:
        new_name = re.sub(r'^mixamorig\d+:', 'mixamorig:', bone.name)
        if new_name != bone.name:
            bone.name = new_name
            renamed_count += 1
    if renamed_count > 0:
        print(f"[convert_npcs] Normalized {renamed_count} bone names on {role_name} to mixamorig:*")

    bpy.context.view_layer.update()
    min_z, max_z = get_mesh_world_bounds(meshes)
    cur_height = max_z - min_z
    if cur_height > 0.01:
        sf = target_height / cur_height
        main_arm.scale = (
            main_arm.scale.x * sf,
            main_arm.scale.y * sf,
            main_arm.scale.z * sf,
        )
        bpy.context.view_layer.update()

    min_z2, _ = get_mesh_world_bounds(meshes)
    main_arm.location.z -= min_z2
    bpy.context.view_layer.update()

    if main_arm.animation_data is None:
        main_arm.animation_data_create()
    main_arm.animation_data.action = None
    for tr in list(main_arm.animation_data.nla_tracks):
        main_arm.animation_data.nla_tracks.remove(tr)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act, do_unlink=True)

    exported_clips = []
    for clip_name, filename in ANIM_FILES:
        anim_path = os.path.join(ANIM_DIR, filename)
        if not os.path.exists(anim_path):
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

        if new_acts:
            act = new_acts[0]
            act.name = clip_name
            act.use_fake_user = True
            sf_frame = int(round(act.frame_range[0]))
            ef_frame = int(round(act.frame_range[1]))
            track = main_arm.animation_data.nla_tracks.new()
            track.name = clip_name
            strip = track.strips.new(name=clip_name, start=max(1, sf_frame), action=act)
            strip.name = clip_name
            strip.action_frame_start = sf_frame
            strip.action_frame_end = ef_frame
            track.mute = False
            exported_clips.append(clip_name)
            for extra in new_acts[1:]:
                bpy.data.actions.remove(extra, do_unlink=True)

        for obj in new_objs:
            bpy.data.objects.remove(obj, do_unlink=True)

    bpy.ops.object.select_all(action="DESELECT")
    main_arm.select_set(True)
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = main_arm

    try:
        bpy.ops.file.pack_all()
    except Exception as exc:
        print(f"[convert_npcs] pack_all note: {exc}")

    bpy.ops.export_scene.gltf(
        filepath=out_glb,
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
    print(f"[convert_npcs] DONE {role_name} -> {out_glb} ({os.path.getsize(out_glb)} bytes, clips={exported_clips})")
    return True


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    if not os.path.isdir(NPCS_DIR):
        print(f"[convert_npcs] Missing directory: {NPCS_DIR}")
        sys.exit(1)

    fbx_files = sorted(f for f in os.listdir(NPCS_DIR) if f.lower().endswith(".fbx"))
    only_roles = set()
    if "--" in sys.argv:
        only_roles = {a.lower() for a in sys.argv[sys.argv.index("--") + 1:]}
    if only_roles:
        fbx_files = [f for f in fbx_files if os.path.splitext(f)[0].lower() in only_roles]
    if not fbx_files:
        print(f"[convert_npcs] No matching FBX files found in {NPCS_DIR}")
        sys.exit(1)

    for fname in fbx_files:
        role_name = os.path.splitext(fname)[0].lower()
        convert_one(role_name, os.path.join(NPCS_DIR, fname))


if __name__ == "__main__":
    main()
