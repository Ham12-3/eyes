import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { weld, reorder } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import fs from "node:fs/promises";
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression])
  .registerDependencies({
    "meshopt.encoder": MeshoptEncoder,
    "meshopt.decoder": MeshoptDecoder,
  });
for (const q of ["high", "balanced", "low"]) {
  const file = "public/models/eye-" + q + ".glb",
    doc = await io.read(file);
  await doc.transform(weld(), reorder({ encoder: MeshoptEncoder }));
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await fs.writeFile(file + ".tmp", await io.writeBinary(doc));
  await fs.rename(file + ".tmp", file);
  const verified = await io.read(file);
  console.log(
    q,
    (await fs.stat(file)).size,
    verified
      .getRoot()
      .listNodes()
      .map((n) => n.getName())
      .join(" "),
  );
}
