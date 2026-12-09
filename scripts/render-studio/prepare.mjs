/**
 * Förbereder maskinmodellerna för renderingsstudion i Blender.
 *
 * Blender 4.0 läser inte EXT_meshopt_compression, som alla våra GLB:er är
 * packade med. Det här skriptet packar upp dem och lägger på samma riktning
 * som appen ger dem (upAxis, yawDeg, flipped — se src/lib/cad/orientation.ts),
 * så att Blender får en rättvänd modell och inte behöver veta något om
 * bibliotekets konventioner.
 *
 *   node scripts/render-studio/prepare.mjs [utkatalog]
 *
 * Skriver <utkatalog>/glb/<id>.glb och <utkatalog>/manifest.json.
 */
import fs from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dequantize } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const out = path.resolve(process.argv[2] ?? path.join(root, "out/render-studio"));
fs.mkdirSync(path.join(out, "glb"), { recursive: true });

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
});

const library = JSON.parse(fs.readFileSync(path.join(root, "data/library.json"), "utf8"));

/** Kvaternion för three.js Euler(x, y, 0, "YXZ"): Ry · Rx. */
function quatYXZ(x, y) {
  const [sx, cx, sy, cy] = [Math.sin(x / 2), Math.cos(x / 2), Math.sin(y / 2), Math.cos(y / 2)];
  // q = qy * qx
  return [cy * sx, sy * cx, -sy * sx, cy * cx];
}

const jobs = [];
for (const machine of library.machines) {
  const entries = [{ id: machine.id, name: machine.name, model: machine.model }];
  for (const v of machine.variants ?? []) {
    if (v.model) entries.push({ id: `${machine.id}--${v.id}`, name: `${machine.name} (${v.name})`, model: v.model });
  }
  for (const e of entries) if (e.model?.glb?.startsWith("/models/")) jobs.push({ ...e, category: machine.category });
}

const manifest = [];
for (const job of jobs) {
  const src = path.join(root, "public", job.model.glb);
  const doc = await io.read(src);

  // Packa upp: ta bort komprimeringen och kvantiseringen, så att Blender
  // får vanliga float-attribut.
  await doc.transform(dequantize());
  for (const ext of doc.getRoot().listExtensionsUsed()) {
    if (ext.extensionName === "EXT_meshopt_compression" || ext.extensionName === "KHR_mesh_quantization") ext.dispose();
  }

  // Samma riktning som i appen, som en överordnad nod.
  const x = job.model.upAxis === "y" ? -Math.PI / 2 : 0;
  const y = ((job.model.yawDeg ?? 0) * Math.PI) / 180;
  for (const scene of doc.getRoot().listScenes()) {
    const holder = doc.createNode("inkab-orientering").setRotation(quatYXZ(x, y));
    if (job.model.flipped) holder.setScale([1, 1, -1]);
    for (const child of scene.listChildren()) {
      scene.removeChild(child);
      holder.addChild(child);
    }
    scene.addChild(holder);
  }

  const file = path.join(out, "glb", `${job.id}.glb`);
  await io.write(file, doc);
  manifest.push({ id: job.id, name: job.name, category: job.category, file: path.relative(out, file) });
  console.log(`✓ ${job.id}`);
}

fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(`${manifest.length} modeller → ${out}`);
