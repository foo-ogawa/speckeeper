#!/usr/bin/env node
import { build } from "esbuild";
import { chmodSync, readFileSync, statSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));

// tsx resolves loader paths via import.meta.url relative to its package
// directory and cannot be inlined into a single-file bundle. @aaac/runtime is
// an optional peer dependency: the LLM commands load it from the project.
const externalSdks = [
  "@aaac/runtime",
  "@anthropic-ai/claude-agent-sdk",
  "@anthropic-ai/sdk",
  "@google/adk",
  "@openai/agents",
  "@google/genai",
  "better-sqlite3",
  "tsx",
  // ssot-contracts loads the Behavior modules it generates at run time relative to its own module, and its version is the one of
  // package.json "dependencies": the ssot commands import it from node_modules.
  "ssot-contracts",
];

const resolveRuntimeDynamicImports = {
  name: "resolve-runtime-dynamic-imports",
  setup(_build) {},
};

const inlineBuildTimeConstants = {
  name: "inline-build-time-constants",
  setup(build) {
    build.onLoad({ filter: /cli[\\/]index\.ts$/ }, async (args) => {
      let contents = readFileSync(args.path, "utf8");
      // Strip shebang
      contents = contents.replace(/^#!.*\n/, "");
      // Replace getVersion() function with constant
      contents = contents.replace(
        /function getVersion\(\): string \{[\s\S]*?return '0\.0\.0';\s*\}\s*\}/,
        `function getVersion(): string { return ${JSON.stringify(pkg.version)}; }`,
      );
      return { contents, loader: "ts" };
    });
  },
};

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
      "#!/usr/bin/env node",
      "import { createRequire as __banner_createRequire } from 'module';",
      "const require = __banner_createRequire(import.meta.url);",
    ].join("\n"),
  },
  plugins: [resolveRuntimeDynamicImports, inlineBuildTimeConstants],
  logLevel: "info",
});

if (result.errors.length > 0) process.exit(1);
// The bundle is the package bin; npx runs it from the repository as an executable.
chmodSync("dist/speckeeper.bundle.mjs", 0o755);
const stat = statSync("dist/speckeeper.bundle.mjs");
const sizeKB = (stat.size / 1024).toFixed(1);
const sizeMB = (stat.size / 1024 / 1024).toFixed(2);
console.log(`\n✓ dist/speckeeper.bundle.mjs  ${sizeKB} KB (${sizeMB} MB)`);
