// #region config
// speckeeper.config.ts
import { parse } from 'yaml';
import { defineConfig, mergeSpecs } from 'speckeeper';
import type { SourceScanner } from 'speckeeper';
import resources from './design/resource';

// Finds the logical IDs of the resources of a template. The short forms (!Ref, !Sub, !GetAtt) are read as their plain values
const cloudFormationScanner: SourceScanner = {
  findSpecIds(content, logicalIds, filePath) {
    const template = parse(String(content), { logLevel: 'error' }) as { Resources?: Record<string, unknown> };
    return logicalIds
      .filter((id) => Object.hasOwn(template.Resources ?? {}, id))
      .map((specId) => ({ specId, location: `${filePath}:${specId}` }));
  },
};

const design = mergeSpecs(resources);

export default defineConfig({
  models: design.models,
  specs: design.specs,
  sources: [
    { type: 'cloudformation', paths: ['infra/**/*.yaml'], relation: 'implements', scanner: cloudFormationScanner },
  ],
});
// #endregion
