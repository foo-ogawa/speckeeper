// #region config
// speckeeper.config.ts
import { defineConfig } from 'speckeeper';
import design from './design/index';

export default defineConfig({
  models: design.models,
  specs: design.specs,
  sources: [
    { type: 'annotation', paths: ['tests/**/*.test.ts'], relation: 'verifiedBy' },
  ],
  coverage: { transitiveRelations: ['refines'] },
});
// #endregion
