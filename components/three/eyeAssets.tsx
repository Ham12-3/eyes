import { useLayoutEffect, useMemo } from "react";
import { useLoader, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as T from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { names, type Part } from "@/lib/anatomy";
import { buildMaterials } from "./materials";
import {
  coats,
  sectionMaterial,
  sectionMesh,
  sectionNormal,
  type Coat,
} from "./section";
import { buildPeel } from "./peel";
import { opticalSection } from "./opticalSection";
import { captureOutline } from "./framing";

export type Level = "high" | "balanced" | "low";
function useMaps(level: Level, names: readonly string[]) {
  const gl = useThree((s) => s.gl);
  const directory =
    level === "high" ? "/textures/" : "/textures/" + level + "/";
  return useLoader(
    KTX2Loader,
    names.map((name) => directory + name + ".ktx2"),
    (loader) => loader.setTranscoderPath("/basis/").detectSupport(gl),
  );
}
const exterior = ["iris-relief", "sclera"] as const;
const interior = ["retina", "choroid"] as const;
export function clearEyeRequests() {
  for (const quality of ["high", "balanced", "low"]) {
    useGLTF.clear("/models/eye-" + quality + ".glb");
    const directory = "/textures/" + (quality === "high" ? "" : quality + "/");
    for (const group of [exterior, interior])
      useLoader.clear(
        KTX2Loader,
        group.map((name) => directory + name + ".ktx2"),
      );
  }
}
export function useEyeAsset(level: Level) {
  const url = "/models/eye-" + level + ".glb";
  useGLTF.preload(url, false, true);
  const [relief, sclera] = useMaps(level, exterior);
  const gltf = useGLTF(url, false, true);
  return useMemo(() => {
    relief.colorSpace = T.NoColorSpace;
    sclera.colorSpace = T.SRGBColorSpace;
    const root = gltf.scene.clone(true),
      mat = buildMaterials({ "iris-relief": relief, sclera }, level);
    const nodes = Object.fromEntries(
      names.map((name) => {
        const mesh = root.getObjectByName(name) as T.Mesh;
        if (!mesh?.isMesh) throw new Error("Missing structure " + name);
        mesh.material = mat.materials[name];
        return [name, mesh];
      }),
    ) as Record<Part, T.Mesh>;
    const lens = new T.Mesh(nodes.Cornea.geometry, mat.contact);
    lens.name = "CosmeticContact";
    lens.position.z = 0.000048;
    lens.scale.setScalar(1.002);
    lens.renderOrder = 5;
    nodes.Cornea.add(lens);
    const sections = Object.fromEntries(
      names.map((name) => {
        const origin = nodes[name].position.dot(sectionNormal),
          depth = { value: 0.016 - origin };
        if (!(name in coats)) {
          sectionMaterial(mat.materials[name], depth, name);
          sectionMesh(nodes[name], depth);
        }
        return [name, { origin, depth }];
      }),
    ) as Record<Part, { origin: number; depth: { value: number } }>;
    sectionMaterial(mat.contact, sections.Cornea.depth, "Contact");
    const faces = (["Lens", "VitreousHumour"] as const).map((name) => {
      const face = opticalSection(name);
      nodes[name].add(face.mesh);
      return { ...face, name };
    });
    const peels = (Object.keys(coats) as Coat[]).map((name) =>
      buildPeel(name, nodes[name], mat.materials[name]),
    );
    const peelAnchors = Object.fromEntries(
      peels.map((peel) => [peel.name, peel.anchor]),
    ) as Record<Coat, T.Vector3>;
    return {
      root,
      nodes,
      lens,
      peels,
      peelAnchors,
      faces,
      sections,
      outline: [
        ...captureOutline(nodes),
        ...peels.map(({ mesh, outline: points }) => ({ mesh, points })),
      ],
      ...mat,
    };
  }, [gltf, relief, sclera, level]);
}
export function InternalTissues({
  level,
  model,
}: {
  level: Level;
  model: ReturnType<typeof useEyeAsset>;
}) {
  const [retina, choroid] = useMaps(level, interior),
    invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    retina.colorSpace = choroid.colorSpace = T.SRGBColorSpace;
    model.materials.Retina.map = retina;
    model.materials.Choroid.map = choroid;
    model.materials.Retina.needsUpdate =
      model.materials.Choroid.needsUpdate = true;
    invalidate();
  }, [retina, choroid, model, invalidate]);
  return null;
}
