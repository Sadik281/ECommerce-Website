from pathlib import Path
import numpy as np
import trimesh


OUTPUT = Path(__file__).resolve().parents[2] / "client" / "assets" / "models"
OUTPUT.mkdir(parents=True, exist_ok=True)


def box(size, position=(0, 0, 0)):
    mesh = trimesh.creation.box(extents=size)
    mesh.apply_translation(position)
    return mesh


def cylinder(radius, height, position=(0, 0, 0)):
    mesh = trimesh.creation.cylinder(radius=radius, height=height, sections=32)
    mesh.apply_transform(trimesh.transformations.rotation_matrix(np.pi / 2, [1, 0, 0]))
    mesh.apply_translation(position)
    return mesh


def sphere(radius, position=(0, 0, 0)):
    mesh = trimesh.creation.icosphere(subdivisions=2, radius=radius)
    mesh.apply_translation(position)
    return mesh


def export(name, meshes):
    scene = trimesh.Scene()
    for index, mesh in enumerate(meshes):
        scene.add_geometry(mesh, geom_name=f"{name}-{index}")
    scene.export(OUTPUT / f"{name}.glb", file_type="glb")


export("monitors", [
    box((1.9, 0.95, 0.08), (0, 0.75, 0)),
    box((0.14, 0.55, 0.12), (0, 0.14, 0.02)),
    box((0.75, 0.06, 0.42), (0, -0.12, 0.05)),
])
export("keyboards", [
    box((1.05, 0.12, 0.42), (0, 0.08, 0)),
    *[box((0.09, 0.035, 0.09), (x, 0.16, z)) for x in np.arange(-0.45, 0.46, 0.12) for z in np.arange(-0.15, 0.16, 0.12)],
])
export("mice", [
    box((0.42, 0.18, 0.62), (0, 0.12, 0)),
    sphere(0.12, (0, 0.25, -0.12)),
])
export("desk-mat", [box((1.8, 0.035, 0.85), (0, 0.03, 0))])
export("desk-lamp", [
    cylinder(0.22, 0.08, (0, 0.05, 0)),
    cylinder(0.035, 0.65, (0, 0.38, 0)),
    box((0.42, 0.18, 0.24), (0, 0.72, 0.08)),
])
export("headphones", [
    box((0.08, 0.48, 0.08), (-0.32, 0.38, 0)),
    box((0.08, 0.48, 0.08), (0.32, 0.38, 0)),
    cylinder(0.14, 0.08, (-0.32, 0.22, 0)),
    cylinder(0.14, 0.08, (0.32, 0.22, 0)),
])
export("speakers", [
    box((0.42, 0.62, 0.36), (-0.28, 0.33, 0)),
    box((0.42, 0.62, 0.36), (0.28, 0.33, 0)),
])
export("organizers", [
    box((0.7, 0.22, 0.38), (0, 0.12, 0)),
    box((0.04, 0.32, 0.38), (-0.18, 0.22, 0)),
    box((0.04, 0.32, 0.38), (0.18, 0.22, 0)),
])
export("decorations", [
    cylinder(0.18, 0.28, (0, 0.15, 0)),
    *[sphere(0.12, (np.sin(i) * 0.18, 0.38 + np.cos(i) * 0.12, np.cos(i) * 0.18)) for i in range(7)],
])
