// Bundles the server and its dependencies into plugin/dist/patty.js, which runs on plain Node, and
// copies the fonts and licences it needs next to it. plugin/dist is committed so an install from
// GitHub needs no build step, no Bun and no node_modules.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { FONT_FILES } from "../src/pdf.ts";

const root = join(import.meta.dir, "..");
const dist = join(root, "plugin", "dist");
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "fonts"), { recursive: true });

const out = await Bun.build({ entrypoints: [join(root, "src", "main.ts")], target: "node", format: "esm" });
if (!out.success) {
  for (const l of out.logs) console.error(l);
  process.exit(1);
}
const code = (await out.outputs[0].text()).replace(/^#!.*\n/, "").replace(/^\/\/ @bun.*\n/, "");
writeFileSync(join(dist, "patty.js"), `#!/usr/bin/env node\n${code}`, { mode: 0o755 });

const req = createRequire(import.meta.url);
for (const [family, variant] of FONT_FILES) {
  const dir = dirname(req.resolve(`@expo-google-fonts/${family}/package.json`));
  const name = family[0].toUpperCase() + family.slice(1);
  copyFileSync(join(dir, variant, `${name}_${variant}.ttf`), join(dist, "fonts", `${name}_${variant}.ttf`));
}

// Every package that ended up in the bundle keeps its licence text.
const lock = readFileSync(join(root, "bun.lock"), "utf8");
const names = [...new Set([...lock.matchAll(/^    "([^"]+)": \["/gm)].map((m) => m[1].split("/").slice(m[1].startsWith("@") ? 0 : -1).join("/")))];
const used = names.filter((n) => code.includes(`node_modules/${n}/`)).concat(["@expo-google-fonts/arimo", "@expo-google-fonts/tinos"]).sort();
const notices = [...new Set(used)].map((n) => {
  const dir = join(root, "node_modules", n);
  const files = ["LICENSE", "LICENSE.md", "LICENSE.txt", "license", "LICENCE", "LICENSE_FONT", "OFL.txt"].filter((f) => existsSync(join(dir, f)));
  const pkg = existsSync(join(dir, "package.json")) ? JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) : {};
  return `## ${n} ${pkg.version ?? ""} (${pkg.license ?? "see text"})\n\n${files.map((f) => readFileSync(join(dir, f), "utf8").trim()).join("\n\n") || "No licence file in the package."}\n`;
});
writeFileSync(join(dist, "THIRD_PARTY_LICENSES.md"), `# Third-party code and fonts in this folder\n\n${notices.join("\n")}`);
console.log(`plugin/dist/patty.js ${(code.length / 1024).toFixed(0)} KB, ${used.length} packages, fonts: ${FONT_FILES.length}`);
