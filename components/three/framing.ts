import { MathUtils, Vector3, type Mesh } from "three";
import { names, type Part } from "@/lib/anatomy";

// Sample the silhouette from the actual GLB once. Its transformed support
// points can then be fitted to a perspective frustum without scanning vertices.
export function captureOutline(nodes: Record<Part, Mesh>) {
  const directions: Vector3[] = [];
  for (const x of [-1, 0, 1])
    for (const y of [-1, 0, 1])
      for (const z of [-1, 0, 1])
        if (x || y || z) directions.push(new Vector3(x, y, z));
  const sample = new Vector3();
  return names.map((name) => {
    const mesh = nodes[name],
      vertices = mesh.geometry.getAttribute("position");
    const points = directions.map((direction) => {
      let max = -Infinity,
        index = 0;
      for (let i = 0; i < vertices.count; i++) {
        const d = sample.fromBufferAttribute(vertices, i).dot(direction);
        if (d > max) {
          max = d;
          index = i;
        }
      }
      return new Vector3().fromBufferAttribute(vertices, index);
    });
    return { mesh, points };
  });
}

export function fitDissection(
  outline: ReturnType<typeof captureOutline>,
  aspect: number,
  fov: number,
  centre: Vector3,
  scratch: Vector3,
) {
  const vertical = Math.tan(MathUtils.degToRad(fov / 2)) * 0.73,
    horizontal = Math.tan(MathUtils.degToRad(fov / 2)) * aspect * 0.91;
  let left = Infinity,
    right = -Infinity,
    top = -Infinity,
    bottom = Infinity;
  for (const { mesh, points } of outline) {
    if (!mesh.visible) continue;
    for (const point of points) {
      const { x, y, z } = scratch.copy(point).applyMatrix4(mesh.matrixWorld);
      left = Math.min(left, x - horizontal * z);
      right = Math.max(right, x + horizontal * z);
      bottom = Math.min(bottom, y - vertical * z);
      top = Math.max(top, y + vertical * z);
    }
  }
  centre.set((left + right) / 2, (bottom + top) / 2, 0);
  return Math.max(
    (right - left) / (2 * horizontal),
    (top - bottom) / (2 * vertical),
  );
}
