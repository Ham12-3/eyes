import * as T from "three";
import { sectionNormal } from "./section";

// Meridional profiles from the authored Blender surfaces, in local metres.
export function opticalSection(name: "Lens" | "VitreousHumour") {
  const lens = name === "Lens",
    steps = 96;
  const rows = Array.from({ length: steps + 1 }, (_, i) => {
    const t = (Math.PI * i) / steps,
      s = Math.sin(t);
    return {
      r: (lens ? 4.6 : 10.85) * s * 0.001,
      z:
        (lens
          ? 1.85 * Math.cos(t) - 0.23 * s * s
          : 8.64 * Math.cos(t) - 1.58 * Math.sin((Math.PI - t) / 2) ** 4) *
        0.001,
    };
  });
  const positions = new T.Float32BufferAttribute(
    new Float32Array((steps + 1) * 6),
    3,
  );
  const uv = new T.Float32BufferAttribute(new Float32Array((steps + 1) * 4), 2);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", positions);
  geometry.setAttribute("uv", uv);
  const indices: number[] = [];
  for (let i = 0; i < steps; i++) {
    const j = 2 * i;
    indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
  }
  geometry.setIndex(indices);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 v;void main(){
      float border=pow(abs(v.x),6.);
      float centre=(1.-v.x*v.x)*sin(3.14159*v.y);
      gl_FragColor=${lens ? "vec4(mix(vec3(.60,.71,.65),vec3(.92,.89,.72),centre),.34+.23*centre+.26*border)" : "vec4(.47,.66,.70,.045+.11*border)"};
      #include <colorspace_fragment>
    }`,
  });
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), lens ? 0.006 : 0.012);
  const mesh = new T.Mesh(geometry, material);
  mesh.name = name;
  mesh.renderOrder = lens ? 3 : 2;
  mesh.frustumCulled = false;
  const axis = Math.hypot(sectionNormal.x, sectionNormal.y),
    nx = sectionNormal.x / axis,
    ny = sectionNormal.y / axis;
  let previous = Infinity;
  function update(depth: number) {
    if (Math.abs(previous - depth) < 0.000001) return;
    previous = depth;
    let count = 0;
    for (const { r, z } of rows) {
      const along = (depth - sectionNormal.z * z) / axis;
      if (Math.abs(along) > r) continue;
      const width = Math.sqrt(r * r - along * along);
      for (const side of [-1, 1]) {
        positions.setXYZ(
          count,
          nx * along - side * ny * width,
          ny * along + side * nx * width,
          z,
        );
        uv.setXY(
          count,
          side,
          lens ? (z + 0.00185) / 0.0037 : (z + 0.01022) / 0.01886,
        );
        count++;
      }
    }
    mesh.visible = count >= 4;
    geometry.setDrawRange(0, Math.max(0, (count / 2 - 1) * 6));
    positions.needsUpdate = uv.needsUpdate = true;
  }
  return { mesh, update };
}
