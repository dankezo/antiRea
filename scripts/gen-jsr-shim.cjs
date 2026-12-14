// Generate the JSR shim (jsr/mod.ts + jsr/jsr.json) from the built dist.
// Explicit `typeof api.X` annotations keep JSR fast-check (no slow types),
// unlike the old `export * from "npm:..."` shim. Run after `npm run build`.
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const api = require(path.join(root, "dist", "index.js"));
const values = Object.keys(api).sort();

// Type-only exports from every declaration file.
const types = new Set();
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".d.ts")) {
      const src = fs.readFileSync(p, "utf8");
      for (const m of src.matchAll(/^export (?:declare )?(?:interface|type|enum|namespace|abstract class|class) ([A-Za-z_$][\w$]*)/gm)) {
        types.add(m[1]);
      }
    }
  }
}
walk(path.join(root, "dist"));
for (const v of values) types.delete(v);
const typeNames = [...types].sort();

const header = `/**
 * antiRea - evidence-led, server-side anti-cloning and anti-abuse toolkit.
 *
 * Thin ES module shim over the npm package \`@dannyphan190/anti-rea\`
 * (CommonJS), re-exporting its complete public API with explicit types
 * so JSR fast-check passes (no slow types):
 *
 * \`\`\`ts
 * import { createUnifiedGuard } from "jsr:@dannyphan190/anti-rea";
 * \`\`\`
 *
 * The unified guard defaults to shadow mode (observe only); enforce is
 * explicit host opt-in. Budgets refill: this is a rate bound, not a
 * lifetime bound, and no absolute REA/Scrapling blocking is claimed.
 *
 * - npm: https://www.npmjs.com/package/@dannyphan190/anti-rea
 * - Source: https://github.com/dankezo/antiRea
 * - License: MIT
 *
 * @module
 */

import * as api from "npm:@dannyphan190/anti-rea@${pkg.version}";
`;

const lines = [header];
for (const v of values) lines.push(`export const ${v}: typeof api.${v} = api.${v};`);
for (const t of typeNames) lines.push(`export type ${t} = api.${t};`);

const jsrDir = path.join(root, "jsr");
fs.mkdirSync(jsrDir, { recursive: true });
fs.writeFileSync(path.join(jsrDir, "mod.ts"), lines.join("\n") + "\n");
fs.writeFileSync(
  path.join(jsrDir, "jsr.json"),
  JSON.stringify(
    {
      name: "@dannyphan190/anti-rea",
      version: pkg.version,
      license: "MIT",
      exports: { ".": "./mod.ts" },
      publish: { include: ["jsr.json", "mod.ts", "README.md", "LICENSE"] },
    },
    null,
    2,
  ) + "\n",
);
fs.copyFileSync(path.join(root, "LICENSE"), path.join(jsrDir, "LICENSE"));
console.log(`jsr shim: ${values.length} values, ${typeNames.length} types, version ${pkg.version}`);
