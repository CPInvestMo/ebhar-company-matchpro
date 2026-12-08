import { build } from "esbuild";
import { rm, mkdir, cp } from "node:fs/promises";
const mode = process.argv[2] || "preview";
if (!["preview", "ibhar", "retaj"].includes(mode)) throw Error("Invalid build");
const out = "dist/" + mode;
await rm(out, { force: true, recursive: true });
await mkdir(out, { recursive: true });
await cp("public", out, { recursive: true });
await cp("node_modules/leaflet/dist/leaflet.css", out + "/static/leaflet.css");
await cp(
  "node_modules/exceljs/dist/exceljs.min.js",
  out + "/static/exceljs.min.js",
);
if (mode !== "preview") {
  const other = mode === "ibhar" ? "retaj" : "ibhar";
  await rm(`${out}/static/workbook/${other}`, { recursive: true, force: true });
  await rm(`${out}/static/evidence/${other}`, { force: true, recursive: true });
  if (mode === "ibhar") await rm(`${out}/static/retaj-logo.png`);
}
if (mode === "retaj")
  for (const name of [
    "ibhar-logo.png",
    "pearl_header.png",
    "sale_wukair_top.png",
    "ibhar_thumama_villa.png",
  ])
    await rm(out + "/static/" + name);
await build({
  entryPoints: ["src/index.ts"],
  bundle: true,
  format: "esm",
  target: "es2022",
  outfile: out + "/_worker.js",
  define: { BUILD_MODE: JSON.stringify(mode) },
});
await build({
  entryPoints: ["src/client.js"],
  bundle: true,
  minify: true,
  outfile: out + "/static/client.js",
});
