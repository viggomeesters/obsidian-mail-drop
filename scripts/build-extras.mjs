// Mail Drop's steps after the standard build (scripts/build.mjs, unchanged
// from the obsidian-plugin skill). It writes the release folder
// outputs/obsidian-outlook-drop: a copy of main.js, the optional
// mail-import.js backend for installations that keep additional local drop
// integrations, and bundle-meta.json, from which THIRD_PARTY_NOTICES.md lists
// every npm package bundled in main.js. The native receiver is built apart
// (scripts/build-native.mjs).
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { builtinModules } from "node:module";

const out = "outputs/obsidian-outlook-drop";
mkdirSync(out, { recursive: true });
copyFileSync("main.js", `${out}/main.js`);

// Which inputs main.js bundles: the same entry, platform, externals and
// minify as scripts/build.mjs (copied from the obsidian-plugin skill's
// assets/build.mjs; keep in step when that changes), analysed without writing
// a file, since the standard build writes no metafile.
const external = [
  "obsidian",
  "electron",
  "@codemirror/*",
  "@lezer/*",
  ...builtinModules,
  ...builtinModules.map((name) => `node:${name}`),
];
const analysis = await build({
  entryPoints: ["src/main.ts"],
  bundle: true,
  format: "cjs",
  platform: "browser",
  target: "es2020",
  external,
  minify: true,
  write: false,
  metafile: true,
  logLevel: "warning",
});
writeFileSync(`${out}/bundle-meta.json`, JSON.stringify(analysis.metafile));

await build({
  minify: true,
  entryPoints: ["src/attachments.ts"],
  bundle: true,
  format: "cjs",
  platform: "node",
  target: "es2020",
  outfile: `${out}/mail-import.js`,
  logLevel: "warning",
});

execFileSync(process.execPath, ["scripts/third-party-notices.mjs"], { stdio: "inherit" });
