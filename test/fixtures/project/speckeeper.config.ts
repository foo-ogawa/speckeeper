/**
 * Configuration of the example project that the tests run speckeeper against (check, LLM commands) and that docs/model-guide.md quotes.
 */
import { defineConfig } from '../../../src/core/config-api';
import design from './design/index';

export default defineConfig({
  projectName: 'example-project',
  models: design.models,
  specs: design.specs,
});
