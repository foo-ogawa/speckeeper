/** The config of this folder with the coverage; `defineConfig` has already registered its models */
import base from './speckeeper.config';

export default {
  ...base,
  // #region coverage
  // speckeeper.config.ts, in defineConfig({ ... })
  coverage: {
    transitiveRelations: ['satisfies'],
    threshold: 80, // the default; check --coverage exits 1 below it
  },
  // #endregion
};
