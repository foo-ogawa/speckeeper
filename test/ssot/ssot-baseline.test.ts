/**
 * The self-check of speckeeper (ssot.config.yaml, ssot/): the violations `validate` reports and the files `generate` writes, compared with the
 * record test/fixtures/ssot-baseline/record.json. Only the input and the output of the CLI are used, so the same test holds after the Contracts
 * and Leaves behind it are replaced.
 *
 * The errors are put into the Instances (the source of truth), never into the Contracts. `validate` runs in a copy of the files the checks read
 * (src/, test/, cli-contract.yaml), which has no test result report, so a report left in the repository does not change the outcome.
 *
 * Needs `npm run build && npm run bundle`. To record again after an intended change: `UPDATE_BASELINE=1 npx vitest run test/ssot/ssot-baseline.test.ts`.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseAllDocuments, stringify } from 'yaml';
import { digest, normalize, recordFile, repoRoot, runCli, temporaryBase, updating } from '../support/baseline.ts';

type Instance = Record<string, any>;

/** Changes the Instances of ssot/instances/<model>.yaml under `root`. */
function instances(root: string, model: string, change: (list: Instance[]) => void): void {
  const file = join(root, 'ssot', 'instances', `${model}.yaml`);
  const list = parseAllDocuments(readFileSync(file, 'utf8')).map((document) => document.toJSON() as Instance);
  change(list);
  writeFileSync(file, list.map((instance) => stringify(instance, { lineWidth: 0 })).join('---\n'));
}

const byId = (list: Instance[], id: string): Instance => {
  const found = list.find((instance) => instance['id'] === id);
  if (!found) throw new Error(`no Instance ${id}`);
  return found;
};
/** Appends a copy of the first Instance that takes part in no relation, with `change` applied. */
function append(list: Instance[], id: string, change: (copy: Instance) => void = () => {}): void {
  const copy = structuredClone(list[0]!);
  for (const key of Object.keys(copy)) if (key.endsWith('Targets') || key === 'relationNotes') copy[key] = [];
  copy['id'] = id;
  change(copy);
  list.push(copy);
}
const relate = (instance: Instance, type: string, target: string): void => {
  instance[`${type}Targets`] = [...instance[`${type}Targets`], target];
  instance['relationNotes'] = [...instance['relationNotes'], { type, target }];
};

const injections: Record<string, (root: string) => void> = {
  'unchanged design': () => {},

  'identity and reference errors': (root) => {
    instances(root, 'term', (list) => list.push(structuredClone(list[0]!)));
    instances(root, 'usecase', (list) => relate(byId(list, 'UC-001'), 'traces', 'NOPE-001'));
    instances(root, 'constraint', (list) => relate(byId(list, 'CR-001'), 'dependsOn', 'NOPE-002'));
  },

  // The Schemas reject these before the invariants of the same rule see them.
  'schema errors': (root) => {
    instances(root, 'functional-requirement', (list) => {
      append(list, 'FR-9001', (copy) => delete copy['priority']);
      byId(list, 'FR-100')['acceptanceCriteria'] = [];
    });
    instances(root, 'artifact', (list) => {
      append(list, 'ARTX-1');
      byId(list, 'ART-001')['purpose'] = '';
    });
    instances(root, 'directory-entry', (list) => (byId(list, 'DIR-001')['description'] = ''));
    instances(root, 'test-ref', (list) => (list[0]!['verifiesRequirements'] = []));
  },

  'errors of single elements': (root) => {
    instances(root, 'actor', (list) => (byId(list, 'UC-ACTOR-001')['description'] = ''));
    instances(root, 'external-system', (list) => (byId(list, 'EXT-001')['description'] = ''));
    instances(root, 'relation', (list) => (byId(list, 'REL-A001')['to'] = byId(list, 'REL-A001')['from']));
    instances(root, 'artifact', (list) => (byId(list, 'ART-002')['generatedFrom'] = 'design/'));
    instances(root, 'cli-command', (list) => {
      Object.assign(byId(list, 'CMD-BUILD'), { description: 'x', examples: [], exitCodes: [] });
      const lint = byId(list, 'CMD-LINT')['parameters'] as Instance[];
      lint[0]!['alias'] = 'z';
      lint.find((parameter) => parameter['choices'])!['choices'] = ['other'];
      list.splice(list.findIndex((command) => command['id'] === 'CMD-AGENTS'), 1);
    });
    instances(root, 'directory-entry', (list) => {
      append(list, 'DIR-900', (copy) => {
        delete copy['artifactId'];
        copy['children'] = [];
      });
      byId(list, 'DIR-001')['path'] = 'design';
    });
    instances(root, 'entity', (list) => {
      const entity = byId(list, 'E-001');
      entity['attributes'] = [];
      entity['tracesTargets'] = [];
      entity['relationNotes'] = entity['relationNotes'].filter((note: Instance) => note['type'] !== 'traces');
    });
    instances(root, 'term', (list) => {
      delete byId(list, 'TERM-A001')['expandedForm'];
      byId(list, 'TERM-001')['definition'] = '';
    });
    instances(root, 'usecase', (list) => {
      append(list, 'UC-900');
      Object.assign(byId(list, 'UC-001'), { mainFlow: [], actor: '' });
    });
    instances(root, 'test-ref', (list) => {
      append(list, 'TEST-X');
      list[1]!['source'] = { ...list[1]!['source'], path: '' };
      list[2]!['testCasePatterns'] = [];
      list[3]!['source'] = { ...list[3]!['source'], path: 'test/no-such.test.ts' };
      list[4]!['testCasePatterns'] = [{ acceptanceCriteriaId: 'CR-001-01', pattern: 'no such test title' }];
    });
    instances(root, 'functional-requirement', (list) => {
      append(list, 'FR-X1');
      relate(byId(list, 'FR-100'), 'uses', 'FR-100');
      byId(list, 'FR-101')['acceptanceCriteria'][0]['id'] = 'X-1';
      byId(list, 'FR-101')['dependsOnTargets'] = [...byId(list, 'FR-101')['dependsOnTargets'], 'FR-102'];
    });
    instances(root, 'nonfunctional-requirement', (list) => append(list, 'NFR-X1'));
    instances(root, 'constraint', (list) => append(list, 'CR-X1'));
  },

  'errors of the whole design': (root) => {
    instances(root, 'nonfunctional-requirement', (list) => {
      relate(byId(list, 'NFR-001'), 'dependsOn', 'NFR-002');
      relate(byId(list, 'NFR-002'), 'dependsOn', 'NFR-001');
    });
    instances(root, 'container', (list) => {
      for (const container of list) {
        container['implementsTargets'] = [];
        container['relationNotes'] = container['relationNotes'].filter((note: Instance) => note['type'] !== 'implements');
      }
    });
    instances(root, 'constraint', (list) => byId(list, 'CR-001')['acceptanceCriteria'].push({ id: 'CR-001-09', description: 'untested', verificationMethod: 'test' }));
  },
};

let base: string;
let implementation: string;
let roots = 0;

/** The Contracts, Leaves, Renderer Contracts and Instances of the repository, with the injection of `name`. */
function design(name: string): string {
  const root = join(base, String(++roots));
  mkdirSync(root);
  cpSync(join(repoRoot, 'ssot'), join(root, 'ssot'), { recursive: true });
  cpSync(join(repoRoot, 'ssot.config.yaml'), join(root, 'ssot.config.yaml'));
  cpSync(join(repoRoot, 'cli-contract.yaml'), join(root, 'cli-contract.yaml'));
  cpSync(join(repoRoot, 'test'), join(root, 'test'), { recursive: true });
  symlinkSync(join(repoRoot, 'node_modules'), join(root, 'node_modules'));
  injections[name]!(root);
  // The step of `npm run ssot:aggregate`, while the design has one: the Instance of the whole design lists the IDs of the others.
  if (existsSync(join(root, 'ssot', 'aggregate.mjs'))) {
    const step = spawnSync(process.execPath, ['ssot/aggregate.mjs'], { cwd: root, encoding: 'utf8' });
    if (step.status !== 0) throw new Error(step.stderr);
  }
  return root;
}

const record = recordFile(join(repoRoot, 'test', 'fixtures', 'ssot-baseline', 'record.json'));
const cases = [...Object.keys(injections), 'generate'];

beforeAll(() => {
  base = temporaryBase();
  implementation = join(base, 'implementation');
  for (const path of ['src', 'test', 'cli-contract.yaml', 'package.json']) cpSync(join(repoRoot, path), join(implementation, path), { recursive: true });
  symlinkSync(join(repoRoot, 'node_modules'), join(implementation, 'node_modules'));
});
afterAll(() => {
  record.write(cases);
  rmSync(base, { recursive: true, force: true });
});

describe.concurrent('baseline of the self-check', { timeout: 120_000 }, () => {
  for (const name of Object.keys(injections)) {
    it(`validate: ${name}`, async ({ expect }) => {
      const root = design(name);
      const result = await runCli(['ssot', 'validate', '--root', root], { base, cwd: implementation });
      expect(result.stderr).toBe('');
      const report = JSON.parse(normalize(result.stdout, [[root, '<ROOT>'], [implementation, '<IMPLEMENTATION>']])) as { valid: boolean; violations: unknown[] };
      const actual = { exit: result.exit, valid: report.valid, violations: report.violations };
      expect(actual).toEqual(record.expected(name, actual));
    });
  }

  it('generate: the content of every generated file', async ({ expect }) => {
    const root = design('unchanged design');
    const result = await runCli(['ssot', 'generate', '--content', '--root', root], { base, cwd: implementation });
    expect(result.stderr).toBe('');
    const report = JSON.parse(result.stdout) as { files: { path: string; status: string; content: string }[] };
    const actual = { exit: result.exit, files: Object.fromEntries(report.files.map((file) => [file.path, digest(normalize(file.content, []))])) };
    expect(actual).toEqual(record.expected('generate', actual));
  });
});

it('has no record without a case', () => {
  if (!updating) expect(record.names()).toEqual(cases);
});
