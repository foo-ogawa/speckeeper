import { defineConfig } from 'tsup';

// @implements COMPATIBILITY-009, DEPLOYABILITY-010, CHECK-1018, PORTABILITY-002
export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'dsl/index': 'src/core/dsl/index.ts',
    'external/insight-provider': 'src/external/insight-provider.ts',
    'ssot/index': 'src/ssot/index.ts',
    'embedoc/index': 'src/embedoc/index.ts',
  },
  format: ['esm'],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: false,
  treeshake: true,
  target: 'node18',
  outDir: 'dist',
  external: ['chalk', 'cli-contracts', 'commander', 'yaml', 'zod', '@aaac/runtime', 'ssot-contracts', 'typescript'],
  // Copy templates directory after build
  onSuccess: 'cp -r templates dist/',
});
