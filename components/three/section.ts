import * as T from "three";
import type { Part } from "@/lib/anatomy";

// Dimensions of the authored coats.
// All distances here are in GLB metres.
export const coats = {
  Sclera: {
    radius: 0.012,
    thickness: 0.0005,
    colour: "#daccb4",
  },
  Choroid: {
    radius: 0.01149,
    thickness: 0.00032,
    colour: "#753c33",
  },
  Retina: {
    radius: 0.01115,
    thickness: 0.00024,
    colour: "#cd936d",
  },
};
export type Coat = keyof typeof coats;
export const sectionNormal = new T.Vector3(0.67, 0.72, 0.18).normalize();

const closedDepth = 0.016;
const front = [0.39, 0.97, 0.0014] as const;
const cuts: Partial<Record<Part, readonly [number, number, number]>> = {
  Cornea: front,
  AqueousHumour: front,
  Iris: front,
  Lens: front,
  CiliaryBody: front,
  ZonularFibres: front,
  VitreousHumour: [0.67, 1, 0.0037],
};

// Signed distance from the centre of the assembled globe to the section plane.
export function sectionDepth(part: Part, opening: number) {
  const cut = cuts[part];
  if (!cut) return closedDepth;
  const [start, end, limit] = cut;
  return T.MathUtils.lerp(
    closedDepth,
    limit,
    T.MathUtils.smoothstep(opening, start, end),
  );
}

export function sectionMaterial(
  material: T.Material,
  depth: { value: number },
  name: string,
) {
  const compile = material.onBeforeCompile.bind(material);
  material.customProgramCacheKey = () => "section-" + name;
  material.onBeforeCompile = (shader, gl) => {
    compile(shader, gl);
    shader.uniforms.tissueDepth = depth;
    shader.uniforms.sectionAxis = { value: sectionNormal };
    shader.vertexShader =
      "uniform vec3 sectionAxis; varying float atSection;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "atSection=dot(transformed,sectionAxis);\n#include <project_vertex>",
      );
    shader.fragmentShader =
      "uniform float tissueDepth; varying float atSection;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif(atSection>tissueDepth) discard;",
      );
  };
}

export function sectionMesh(mesh: T.Mesh, depth: { value: number }) {
  const raycast = mesh.raycast.bind(mesh),
    local = new T.Vector3();
  mesh.raycast = (ray, hits) => {
    const start = hits.length;
    raycast(ray, hits);
    for (let i = hits.length - 1; i >= start; i--) {
      mesh.worldToLocal(local.copy(hits[i].point));
      if (local.dot(sectionNormal) > depth.value) hits.splice(i, 1);
    }
  };
}
