/**
 * The JSON of `lint`, `impact` and `check` when the code of the project writes to stdout (src/utils/stdout.ts).
 *
 * Test design: is stdout one JSON document although the config, a model or a scanner of the project writes there, does that text go to stderr, and is the output as text as it
 * was? Source: LINT-403, IMPACT-705, CHECK-609 (the output is JSON). Method: the built command in a project whose config and lint rule print. Negative control: the same without `--format json`.
 */
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { repoRoot, runCli, temporaryBase } from '../support/baseline.js';

const CONFIG = `import { Model } from 'speckeeper';
import { z } from 'zod';
console.log('from the config');
class Loud extends Model {
  id = 'requirement';
  name = 'Requirement';
  idPrefix = 'FR';
  modelLevel = 'L1';
  schema = z.object({ id: z.string(), name: z.string() });
  lintRules = [{ id: 'loud', severity: 'warning', check: () => { process.stdout.write('from a rule\\n'); return false; }, message: 'm' }];
}
export default { models: [new Loud()], specs: [{ model: new Loud(), data: [{ id: 'FR-001', name: 'n' }] }] };
`;

// @verifies LINT-403-02, IMPACT-705-02, CHECK-609-01
describe('stdout of a command with --format json', { timeout: 60_000 }, () => {
  let base: string;
  let directory: string;
  beforeAll(() => {
    base = temporaryBase();
    directory = join(base, 'project');
    mkdirSync(join(directory, 'node_modules'), { recursive: true });
    symlinkSync(repoRoot, join(directory, 'node_modules', 'speckeeper'));
    symlinkSync(join(repoRoot, 'node_modules', 'zod'), join(directory, 'node_modules', 'zod'));
    writeFileSync(join(directory, 'package.json'), '{ "type": "module" }\n');
    writeFileSync(join(directory, 'speckeeper.config.ts'), CONFIG);
  });
  afterAll(() => {
    rmSync(base, { recursive: true, force: true });
  });
  const run = (...args: string[]) => runCli(args, { base, cwd: directory, stdin: '' });

  it.each([['lint', ['lint'], true], ['impact', ['impact', 'FR-001'], false], ['check', ['check'], false]] as const)('is the document alone in %s, and holds the text of the project without it', async (_command, args, rule) => {
    const json = await run(...args, '--format', 'json');
    expect(() => JSON.parse(json.stdout) as unknown, json.stdout + json.stderr).not.toThrow();
    expect(json.stderr).toContain('from the config');
    const text = await run(...args);
    expect(text.stdout).toContain('from the config');
    if (rule) expect([json.stderr.includes('from a rule'), text.stdout.includes('from a rule')]).toEqual([true, true]);
    expect(json.exit).toBe(text.exit);
  });
});
