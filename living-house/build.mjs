// Builds the 3D house home screen from living-house/src into the panel's frontend (no dependencies).
// Usage: node living-house/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");
const css = (p) => "`" + read(p).replace(/\\/g, "\\\\").replace(/`/g, "\\`").trim() + "\n`";

const banner = `/*! Based on Living House Card v0.6.1 | MIT License | (c) 2026 krystianokris */\n`;
const body = [
  read("src/shared.js").replace("__VERSION__", "0.6.1"),
  read("src/presets.js"),
  read("src/house-card.js").replace("__HOUSE_CSS__", () => css("src/house.css")),
].join("\n\n");

const out = `${banner}(() => {\n"use strict";\n${body}\n})();\n`;
const target = join(root, "..", "custom_components", "hauspanel", "frontend", "vendor", "living-house.js");
writeFileSync(target, out);
console.log(`vendor/living-house.js  ${(out.length / 1024).toFixed(1)} KB`);
