import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

// @implements TESTABILITY-018
export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ['dist/**', 'node_modules/**', 'src/generated/**', 'src/ssot/generated/**', 'src/scaffold/generated/**', 'ssot/behaviors/**', 'esbuild.bundle.mjs', 'scripts/**'],
  },
  {
    rules: {
      // Allow unused variables with _ prefix
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
      }],
    },
  },
  {
    files: ['test/**/*.ts'],
    rules: {
      // Allow any in test files for mocking
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
);
