// #region config
// speckeeper.config.ts
import { defineConfig } from 'speckeeper';
import type { SourceScanner } from 'speckeeper';
import design from './design/index';

// A spec ID is the name of a message
const protoScanner: SourceScanner = {
  findSpecIds(content, specIds, filePath) {
    const messages = [...String(content).matchAll(/^message\s+(\w+)/gm)].map((match) => match[1]);
    return specIds
      .filter((id) => messages.includes(id))
      .map((specId) => ({ specId, location: `${filePath}:${specId}` }));
  },
};

export default defineConfig({
  models: design.models,
  specs: design.specs,
  sources: [
    { type: 'proto', paths: ['proto/**/*.proto'], relation: 'implements', scanner: protoScanner },
  ],
});
// #endregion
