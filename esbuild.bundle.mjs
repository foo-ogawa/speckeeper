#!/usr/bin/env node
import { build } from "esbuild";
import { chmodSync, statSync } from "node:fs";

// tsx resolves loader paths via import.meta.url relative to its package
// directory and cannot be inlined into a single-file bundle. @aaac/runtime is
// an optional peer dependency: the LLM commands load it from the project.
// typescript is an optional peer dependency as well: the fragments of the
// TypeScript sources are read with the compiler of the project.
// @implements DEPLOYABILITY-011
const externalSdks = [
  "@aaac/runtime",
  "@anthropic-ai/claude-agent-sdk",
  "@anthropic-ai/sdk",
  "@google/adk",
  "@openai/agents",
  "@google/genai",
  "better-sqlite3",
  "tsx",
  "typescript",
];

// ssot-contracts loads the Behavior modules it generates at run time relative to its own module, and its version is the one of
// package.json "dependencies": the ssot commands import it from node_modules. The entries below it that the generated checks of
// lint import (src/ssot/generated) are bundled, so that the bundle starts without node_modules.
// @implements DEPLOYABILITY-011
const externalSsotContracts = {
  name: "external-ssot-contracts",
  setup(build) {
    build.onResolve({ filter: /^ssot-contracts$/ }, (args) => ({ path: args.path, external: true }));
  },
};

// @implements DEPLOYABILITY-011, CHECK-1018, PORTABILITY-002
const result = await build({
  entryPoints: ["src/cli/index.ts"],
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node20",
  outfile: "dist/speckeeper.bundle.mjs",
  minify: true,
  sourcemap: true,
  external: externalSdks,
  mainFields: ["module", "main"],
  conditions: ["import", "node"],
  banner: {
    js: [
      "import { createRequire as __banner_createRequire } from 'module';",
      "const require = __banner_createRequire(import.meta.url);",
    ].join("\n"),
  },
  plugins: [externalSsotContracts],
  logLevel: "info",
});

// @implements DEPLOYABILITY-011
if (result.errors.length > 0) process.exit(1);
// The bundle is the package bin; npx runs it from the repository as an executable.
// @implements DEPLOYABILITY-011
chmodSync("dist/speckeeper.bundle.mjs", 0o755);
// @implements DEPLOYABILITY-011
const stat = statSync("dist/speckeeper.bundle.mjs");
// @implements DEPLOYABILITY-011
const sizeKB = (stat.size / 1024).toFixed(1);
// @implements DEPLOYABILITY-011
const sizeMB = (stat.size / 1024 / 1024).toFixed(2);
// @implements DEPLOYABILITY-011
console.log(`\n✓ dist/speckeeper.bundle.mjs  ${sizeKB} KB (${sizeMB} MB)`);
