import os
import bpy

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TARGETS = [
    os.path.join(PROJECT_ROOT, "public", "models", "jhanku.glb"),
    os.path.join(PROJECT_ROOT, "public", "models", "npcs", "elder.glb"),
    os.path.join(PROJECT_ROOT, "public", "models", "npcs", "worker.glb"),
]
MAX_TEX = 1024


def optimize_glb(path):
    if not os.path.exists(path):
        print(f"[optimize_glbs] Missing: {path}")
        return
    before = os.path.getsize(path)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)

    resized = 0
    for img in bpy.data.images:
        w, h = img.size[0], img.size[1]
        if w > MAX_TEX or h > MAX_TEX:
            scale = MAX_TEX / max(w, h)
            nw, nh = max(64, int(w * scale)), max(64, int(h * scale))
            img.scale(nw, nh)
            img.pack()
            resized += 1

    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_skins=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_force_sampling=True,
        export_image_format="JPEG",
        export_image_quality=82,
        export_optimize_animation_size=True,
    )
    after = os.path.getsize(path)
    print(f"[optimize_glbs] {os.path.basename(path)}: {before/1e6:.2f} MB -> {after/1e6:.2f} MB (resized {resized} images)")


def main():
    for p in TARGETS:
        optimize_glb(p)


if __name__ == "__main__":
    main()
