/**
 * The fields of the top level of the speckeeper config (src/utils/config-loader.ts).
 *
 * Test design:
 *  - Question: does a field of the top level of the config that is not known fail, the same way in a YAML, a JSON and a TypeScript config,
 *    while every field that the config declares is still taken? Source: the fields of `SpeckeeperConfig` and of the input of `defineConfig`
 *    (`CONFIG_SHAPE`), checked by the same function as the fields of `ssot` (`settingErrors`). Before the change only the fields of `ssot`
 *    were checked, and a misspelled field of the top level (`covrage`) was dropped in silence.
 *  - Method: configs in a temporary folder with a misspelled field, with each declared field, and the configs of this repository (the example
 *    project of the tests, the project of the CLI baseline and the template of `init`).
 *  - Criterion: the error names the field and the known fields; no error for the declared fields and for the configs of the repository.
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { loadConfig } from '../../src/utils/config-loader.js';
import { repoRoot } from '../support/ssot-project.js';

const folder = () => mkdtempSync(join(tmpdir(), 'speckeeper-config-fields-'));

/** Each field that the config declares, with a value of its form */
const DECLARED = {
  projectName: 'p',
  version: '1.0.0',
  srcDir: 'src',
  requirementsDir: 'requirements',
  designDir: 'design',
  usecasesDir: 'usecases',
  docsDir: 'docs',
  specsDir: 'specs',
  sources: [],
  lint: {},
  build: {},
  models: [],
  ssot: {},
  specs: [],
  review: {},
  coverage: { threshold: 60 },
};

describe('the fields of the top level of the config', () => {
  it.each([
    ['speckeeper.config.yaml', stringify({ projectName: 'p', covrage: { threshold: 60 } })],
    ['speckeeper.config.json', JSON.stringify({ projectName: 'p', covrage: { threshold: 60 } })],
    ['speckeeper.config.ts', "export default { projectName: 'p', covrage: { threshold: 60 } };\n"],
  ])('fails for a field that is not known in %s', async (file, text) => {
    const directory = folder();
    writeFileSync(join(directory, file), text);
    await expect(loadConfig(undefined, directory)).rejects.toThrow(/config has the field "covrage", which is not known \(the fields: projectName, version, /);
  });

  it('negative control: takes every declared field, and the field spelled right', async () => {
    const directory = folder();
    writeFileSync(join(directory, 'speckeeper.config.yaml'), stringify(DECLARED));
    await expect(loadConfig(undefined, directory)).resolves.toMatchObject({ coverage: { threshold: 60 }, srcDir: 'src' });
  });

  it.each([
    ['the example project of the tests', 'test/fixtures/project'],
    ['the project of the CLI baseline', 'test/fixtures/cli-baseline/app'],
    ['the template of init', 'templates/init'],
  ])('loads the config of %s without an error of its fields', async (_name, path) => {
    const directory = join(repoRoot, path);
    const config = await loadConfig(join(directory, 'speckeeper.config.ts'), directory);
    expect(config.configFile).toBe(join(directory, 'speckeeper.config.ts'));
  });
});
