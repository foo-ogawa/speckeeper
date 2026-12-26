/**
 * The fields of the speckeeper config that are not known, outside `ssot` (src/utils/config-loader.ts).
 *
 * Test design:
 *  - Question: does a field that is not known, at the top level of the config or inside one of its fields other than `ssot`, leave every
 *    command of the CLI as it is without the field, in a YAML, a JSON and a TypeScript config? Source: the behaviour of the release 0.21.1,
 *    which reads such a config and says nothing about the field.
 *  - Method: two copies of one project (the project of the CLI baseline with the Contracts and the flowchart of its fixtures) that differ only
 *    in the unknown fields of the config; every command of cli-contract.yaml runs in both, in one order.
 *  - Criterion: the same exit code, stdout and stderr of each command, and the same files at the end. The config is read in both: `check`
 *    names the design folder that the config sets, which is not the default.
 *
 * The fields of `ssot` that are not known fail: test/core/ssot-annotations-settings.test.ts.
 */
import { cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { normalize, repoRoot, runCli, temporaryBase, tree, withoutStack } from '../support/baseline.js';
import { replaceInFile } from '../support/ssot-project.js';

const fixtures = join(repoRoot, 'test', 'fixtures', 'cli-baseline');

/** Every command of cli-contract.yaml in the order it runs in the project; `init --force` replaces the config, so it is the last */
const COMMANDS: Record<string, string> = {
  build: 'build',
  lint: 'lint',
  drift: 'drift',
  check: 'check --coverage',
  new: 'new requirement --name Audit',
  impact: 'impact REQ-001',
  insights: 'insights',
  scaffold: 'scaffold --source flow.md --output scaffolded',
  convert: 'convert design/usecases.ts --output usecases.yaml',
  'audit-requirements': 'audit-requirements --show-prompt',
  'propose-trace-links': 'propose-trace-links --show-prompt',
  'explain-impact': 'explain-impact --show-prompt',
  'propose-acceptance-criteria': 'propose-acceptance-criteria --show-prompt',
  review: 'review --emit packets',
  'review.ingest': 'review ingest packets',
  'review.rebaseline': 'review rebaseline --reason wording',
  agents: 'agents',
  'ssot.resolve': 'ssot resolve --contract baseline.item',
  'ssot.validate': 'ssot validate',
  'ssot.generate': 'ssot generate',
  'ssot.impact': 'ssot impact --target baseline.item:ITEM-1',
  init: 'init --force',
};

/** What a YAML or JSON config can hold: no models, which are classes */
const SETTINGS = {
  projectName: 'baseline',
  designDir: 'src',
  sources: [{ type: 'annotation', paths: ['src/**/*.ts'], relation: 'implements' }],
  coverage: { threshold: 60 },
  lint: { phaseGate: { currentPhase: 'HLD' } },
};
const SETTINGS_WITH_UNKNOWN_FIELDS = {
  ...SETTINGS,
  covrage: { threshold: 1 },
  sources: SETTINGS.sources.map((source) => ({ ...source, pahts: ['tests/**'] })),
  coverage: { ...SETTINGS.coverage, treshold: 1 },
  lint: { ...SETTINGS.lint, phaseGat: { currentPhase: 'OPS' } },
};

/** Writes the config of a format in the project, with or without the unknown fields */
const CONFIGS: Record<string, (directory: string, unknown: boolean) => void> = {
  'speckeeper.config.yaml': (directory, unknown) =>
    writeFileSync(join(directory, 'speckeeper.config.yaml'), stringify(unknown ? SETTINGS_WITH_UNKNOWN_FIELDS : SETTINGS)),
  'speckeeper.config.json': (directory, unknown) =>
    writeFileSync(join(directory, 'speckeeper.config.json'), JSON.stringify(unknown ? SETTINGS_WITH_UNKNOWN_FIELDS : SETTINGS)),
  'speckeeper.config.ts': (directory, unknown) => {
    const file = 'speckeeper.config.ts';
    cpSync(join(fixtures, 'app', file), join(directory, file));
    replaceInFile(directory, file, "projectName: 'baseline',", "projectName: 'baseline',\n  designDir: 'src',");
    if (!unknown) return;
    replaceInFile(directory, file, "projectName: 'baseline',", "projectName: 'baseline',\n  covrage: { threshold: 1 },\n  lint: { phaseGat: { currentPhase: 'OPS' } },");
    replaceInFile(directory, file, "type: 'openapi',", "type: 'openapi', pahts: ['tests/**'],");
    replaceInFile(directory, file, 'threshold: 60', 'threshold: 60, treshold: 1');
    replaceInFile(directory, file, "stale: 'warning'", "stale: 'warning', stael: 'error'");
  },
};

// @verifies CONFIG-1-01, FR-059-01
describe('the fields of the top level of the config', () => {
  let base: string;
  beforeAll(() => {
    base = temporaryBase();
  });
  afterAll(() => {
    rmSync(base, { recursive: true, force: true });
  });

  /** The outcome of every command in a new project, and the files that the project holds after them (the config aside) */
  async function outcome(file: string, unknown: boolean) {
    // init writes the name of the folder into package.json, so the folder has one name in both
    const directory = join(base, `${file}-${unknown ? 'unknown' : 'known'}`, 'project');
    for (const part of ['app', 'ssot', 'scaffold']) cpSync(join(fixtures, part), directory, { recursive: true });
    rmSync(join(directory, 'speckeeper.config.ts'));
    CONFIGS[file]!(directory, unknown);
    mkdirSync(join(directory, 'node_modules'));
    symlinkSync(repoRoot, join(directory, 'node_modules', 'speckeeper'));
    symlinkSync(join(repoRoot, 'node_modules', 'zod'), join(directory, 'node_modules', 'zod'));

    const text = (output: string) => withoutStack(normalize(output, [[directory, '<PROJECT>'], [base, '<TMP>']]));
    const commands: Record<string, { exit: number | null; stdout: string; stderr: string }> = {};
    for (const [id, line] of Object.entries(COMMANDS)) {
      const run = await runCli(line.split(' '), { base, cwd: directory, stdin: '{"target":"REQ-001","impactedNodes":[]}' });
      commands[id] = { exit: run.exit, stdout: text(run.stdout), stderr: text(run.stderr) };
    }
    const files = Object.fromEntries([...tree(directory)].filter(([path]) => path !== file).map(([path, content]) => [path, text(content)]));
    return { commands, files };
  }

  it('runs every command of cli-contract.yaml', () => {
    const contract = parse(readFileSync(join(repoRoot, 'cli-contract.yaml'), 'utf8')) as { command_sets: Record<string, { commands: object }> };
    expect(Object.keys(COMMANDS).sort()).toEqual(Object.values(contract.command_sets).flatMap((set) => Object.keys(set.commands)).sort());
  });

  it.concurrent.each(Object.keys(CONFIGS))('leaves every command as it is without the unknown fields of %s', { timeout: 180_000 }, async (file) => {
    const [known, unknown] = await Promise.all([outcome(file, false), outcome(file, true)]);
    expect(known.commands['check']!.stdout).toContain('Design: src/');
    expect(unknown).toEqual(known);
  });
});
