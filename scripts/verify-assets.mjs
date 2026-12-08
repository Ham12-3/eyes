import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";

await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const required =
  "Cornea Iris Lens Sclera CiliaryBody ZonularFibres AqueousHumour VitreousHumour Choroid Retina OpticNerve"
    .split(" ")
    .sort();
const identifier = Buffer.from([
  0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a,
]);
for (const level of ["high", "balanced", "low"]) {
  const doc = await io.read("public/models/eye-" + level + ".glb");
  const root = doc.getRoot().listScenes()[0].listChildren()[0];
  assert.equal(root.getName(), "EyeRoot");
  const nodes = root.listChildren();
  assert.deepEqual(
    nodes.map((n) => n.getName()).sort(),
    required,
    level + " structure hierarchy",
  );
  for (const n of nodes)
    assert.ok(
      n.getMesh()?.listPrimitives().length,
      n.getName() + " missing geometry",
    );
  const p = nodes
    .find((n) => n.getName() === "Sclera")
    .getMesh()
    .listPrimitives()[0]
    .getAttribute("POSITION");
  assert.ok(
    Math.abs(p.getMax([])[0] - p.getMin([])[0] - 0.024) < 0.00005,
    level + " globe diameter",
  );
  const dir = "public/textures/" + (level === "high" ? "" : level + "/");
  const height = level === "high" ? 1024 : level === "balanced" ? 768 : 512;
  for (const name of ["iris-relief", "sclera", "retina", "choroid"]) {
    const path = dir + name + ".ktx2",
      data = await readFile(path);
    assert.ok(
      data.subarray(0, 12).equals(identifier),
      path + " invalid KTX2 signature",
    );
    assert.equal(
      data.readUInt32LE(20),
      name === "iris-relief" ? height : height * 2,
      path + " incorrect texture width",
    );
    assert.equal(
      data.readUInt32LE(24),
      height,
      path + " incorrect texture height",
    );
  }
  console.log(level + " · 11 structures, 24 mm globe, 4 KTX2 maps");
}
