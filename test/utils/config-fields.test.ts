/**
 * The mistakes in the speckeeper config: a field that is not known, and a value of another form than its field takes (src/utils/config-settings.ts).
 *
 * Test design:
 *  - Question 1: does every command that reads the config fail for its mistakes, and say for each the field, its place and what to write, in a
 *    YAML, a JSON and a TypeScript config? Source: FR-059, CONFIG-1. Method: two copies of one project (the project of the CLI baseline with the
 *    Contracts and the flowchart of its fixtures) that differ only in the mistakes of the config; every command of cli-contract.yaml runs in the
 *    copy with the mistakes. Criterion: a command that reads the config ends with an exit code other than 0, has one line for each mistake, and
 *    writes no file; one that does not read it gives what it gives in the copy without them. The control is `check` in the copy without the
 *    mistakes, which reads the config (it names the design folder that the config sets, which is not the default).
 *  - Question 2: is each kind of mistake found, in each setting of the checks? Source: CONFIG-1. Method: one config with one mistake each.
 *  - Question 3: does a failure leave out the values of the config, which may be secret? Source: CONFIG-1. Method: the text of a key in a field that is
 *    not known, in values of another form and in a field of a choice; and values that cannot be written as text. Criterion: the failure names the
 *    field, and has no part of the value.
 *  - Question 4: is what is no mistake left alone? Source: CONFIG-1. Method: a config with every field, and the code of the user (models, specs,
 *    a scanner and a context provider with fields of their own).
 *
 * The fields of `ssot`: test/core/ssot-annotations-settings.test.ts. A config without a mistake gives what it gave before: test/cli-baseline.test.ts.
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { loadConfig } from '../../src/utils/config-loader.js';
import { normalize, repoRoot, runCli, temporaryBase, tree, withoutStack } from '../support/baseline.js';
import { replaceInFile } from '../support/ssot-project.js';

const fixtures = join(repoRoot, 'test', 'fixtures', 'cli-baseline');

/** The commands of cli-contract.yaml that read the config */
const READING: Record<string, string> = {
  build: 'build',
  lint: 'lint',
  drift: 'drift',
  check: 'check --coverage',
  new: 'new requirement --name Audit',
  impact: 'impact REQ-001',
  insights: 'insights',
  'audit-requirements': 'audit-requirements --show-prompt',
  'propose-trace-links': 'propose-trace-links --show-prompt',
  'propose-acceptance-criteria': 'propose-acceptance-criteria --show-prompt',
  review: 'review --emit packets',
  'review.ingest': 'review ingest packets',
  'review.rebaseline': 'review rebaseline --reason wording',
};
/** Those that do not, in the order they run in the project; `init --force` replaces the config, so it is the last */
const NOT_READING: Record<string, string> = {
  scaffold: 'scaffold --source flow.md --output scaffolded',
  convert: 'convert design/usecases.ts --output usecases.yaml',
  'explain-impact': 'explain-impact --show-prompt',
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
  review: { gate: { stale: 'warning' } },
};
const SETTINGS_WITH_MISTAKES = {
  ...SETTINGS,
  covrage: { threshold: 1 },
  sources: SETTINGS.sources.map((source) => ({ ...source, pahts: ['tests/**'] })),
  coverage: { ...SETTINGS.coverage, treshold: 1 },
  lint: { ...SETTINGS.lint, phaseGat: { currentPhase: 'OPS' } },
  review: { gate: { stale: 'warning', stael: 'error' } },
  ssot: { fragment: [] },
};
const FOUND = [
  'the config has the field "covrage", which is not known: write "coverage"',
  'sources[0] has the field "pahts", which is not known: write "paths"',
  'coverage has the field "treshold", which is not known: write "threshold"',
  'lint has the field "phaseGat", which is not known: write "phaseGate"',
  'review.gate has the field "stael", which is not known: write "stale"',
  'ssot has the field "fragment", which is not known: write "fragments"',
];

/** Writes the config of a format in the project, with or without the mistakes */
const CONFIGS: Record<string, (directory: string, mistakes: boolean) => void> = {
  'speckeeper.config.yaml': (directory, mistakes) =>
    writeFileSync(join(directory, 'speckeeper.config.yaml'), stringify(mistakes ? SETTINGS_WITH_MISTAKES : SETTINGS)),
  'speckeeper.config.json': (directory, mistakes) =>
    writeFileSync(join(directory, 'speckeeper.config.json'), JSON.stringify(mistakes ? SETTINGS_WITH_MISTAKES : SETTINGS)),
  'speckeeper.config.ts': (directory, mistakes) => {
    const file = 'speckeeper.config.ts';
    cpSync(join(fixtures, 'app', file), join(directory, file));
    replaceInFile(directory, file, "projectName: 'baseline',", "projectName: 'baseline',\n  designDir: 'src',");
    if (!mistakes) return;
    replaceInFile(directory, file, "projectName: 'baseline',", "projectName: 'baseline',\n  covrage: { threshold: 1 },\n  lint: { phaseGat: { currentPhase: 'OPS' } },\n  ssot: { fragment: [] },");
    replaceInFile(directory, file, "type: 'openapi',", "type: 'openapi', pahts: ['tests/**'],");
    replaceInFile(directory, file, 'threshold: 60', 'threshold: 60, treshold: 1');
    replaceInFile(directory, file, "stale: 'warning'", "stale: 'warning', stael: 'error'");
  },
};

// @verifies CONFIG-1-01, FR-059-01, FR-059-02
describe('a config with mistakes', () => {
  let base: string;
  beforeAll(() => {
    base = temporaryBase();
  });
  afterAll(() => {
    rmSync(base, { recursive: true, force: true });
  });

  /** A new project, what a command gives in it, and the files that it holds (the config aside) */
  function project(file: string, mistakes: boolean) {
    // init writes the name of the folder into package.json, so the folder has one name in both
    const directory = join(base, `${file}-${mistakes ? 'mistakes' : 'right'}`, 'project');
    for (const part of ['app', 'ssot', 'scaffold']) cpSync(join(fixtures, part), directory, { recursive: true });
    rmSync(join(directory, 'speckeeper.config.ts'));
    CONFIGS[file]!(directory, mistakes);
    mkdirSync(join(directory, 'node_modules'));
    symlinkSync(repoRoot, join(directory, 'node_modules', 'speckeeper'));
    symlinkSync(join(repoRoot, 'node_modules', 'zod'), join(directory, 'node_modules', 'zod'));

    const text = (output: string) => withoutStack(normalize(output, [[directory, '<PROJECT>'], [base, '<TMP>']]));
    return {
      run: async (line: string) => {
        const { exit, stdout, stderr } = await runCli(line.split(' '), { base, cwd: directory, stdin: '{"target":"REQ-001","impactedNodes":[]}' });
        return { exit, stdout: text(stdout), stderr: text(stderr) };
      },
      files: () => Object.fromEntries([...tree(directory)].filter(([path]) => path !== file).map(([path, content]) => [path, text(content)])),
    };
  }

  it('meets every command of cli-contract.yaml', () => {
    const contract = parse(readFileSync(join(repoRoot, 'cli-contract.yaml'), 'utf8')) as { command_sets: Record<string, { commands: object }> };
    expect(Object.keys({ ...READING, ...NOT_READING }).sort()).toEqual(Object.values(contract.command_sets).flatMap((set) => Object.keys(set.commands)).sort());
  });

  it.concurrent.each(Object.keys(CONFIGS))('fails every command that reads it, with the field, its place and what to write, for %s', { timeout: 180_000 }, async (file) => {
    const right = project(file, false);
    const wrong = project(file, true);
    expect((await right.run(READING['check']!)).stdout).toContain('Design: src/');

    const before = wrong.files();
    const found: Record<string, unknown> = {};
    const expected: Record<string, unknown> = {};
    for (const [id, line] of Object.entries(READING)) {
      const { exit, stderr } = await wrong.run(line);
      found[id] = { fails: exit !== 0, names: stderr.includes(`Failed to load config from <PROJECT>/${file}: The settings are not valid:\n`), mistakes: stderr.split('\n').filter((at) => at.startsWith('  - ')).map((at) => at.slice(4)) };
      expected[id] = { fails: true, names: true, mistakes: expect.arrayContaining(FOUND) };
    }
    expect(found).toEqual(expected);
    expect(wrong.files()).toEqual(before);

    for (const line of Object.values(NOT_READING)) expect(await wrong.run(line), line).toEqual(await right.run(line));
    expect(wrong.files()).toEqual(right.files());
  });
});

// @verifies CONFIG-1-01, FR-059-02
describe('each kind of mistake in the settings of the checks', () => {
  let directory: string;
  beforeAll(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-settings-'));
  });
  afterAll(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  let configs = 0;
  /** The mistakes of a config, whose text is that of an object of JavaScript */
  const mistakes = async (config: string, before = ''): Promise<string[]> => {
    const file = join(directory, `${++configs}.config.js`);
    writeFileSync(file, `${before}export default ${config};\n`);
    try {
      await loadConfig(file);
      return [];
    } catch (error) {
      const [head, ...lines] = (error as Error).message.split('\n');
      expect(head).toBe(`Failed to load config from ${file}: The settings are not valid:`);
      return lines.map((line) => line.replace(/^ {2}- /, ''));
    }
  };

  it.each<[string, string, string]>([
    ['an unknown field at the top', '{ covrage: { threshold: 80 } }', 'the config has the field "covrage", which is not known: write "coverage"'],
    ['one that no known field is near to', "{ team: 'orders' }", 'the config has the field "team", which is not known (the fields: projectName, version, designDir, docsDir, specsDir, sources, lint, models, ssot, specs, review, coverage)'],
    ['one of a source', "{ sources: [{ type: 'annotation', paths: ['src/**'], exclud: ['src/gen/**'], relation: 'implements' }] }", 'sources[0] has the field "exclud", which is not known: write "exclude"'],
    ['one of the coverage', '{ coverage: { minimum: 80 } }', 'coverage has the field "minimum", which is not known (the fields: transitiveRelations, threshold)'],
    ['one of lint', "{ lint: { phaseGate: { curentPhase: 'HLD' } } }", 'lint.phaseGate has the field "curentPhase", which is not known: write "currentPhase"'],
    ['one of the gate of the review', "{ review: { gate: { stael: 'warning' } } }", 'review.gate has the field "stael", which is not known: write "stale"'],
    ['one of a check of the review', "{ review: { checks: [{ id: 'a', description: 'd', promt: 'Judge.', select: () => [] }] } }", 'review.checks[0] has the field "promt", which is not known: write "prompt"'],
    ['a text for a number', "{ coverage: { threshold: '80' } }", 'coverage.threshold is a string: write a number'],
    ['a number that is none', '{ coverage: { threshold: Number(undefined) } }', 'coverage.threshold is NaN: write a number'],
    ['a number without an end', '{ review: { timeoutSeconds: 1 / 0 } }', 'review.timeoutSeconds is Infinity: write a number'],
    ['a text for a list', "{ sources: [{ type: 'annotation', paths: 'src/**', relation: 'implements' }] }", 'sources[0].paths is a string: write a list'],
    ['nothing for a list', '{ sources: null }', 'sources is null: write a list'],
    ['a value that is none of those of the field', "{ sources: [{ type: 'annotation', paths: ['src/**'], relation: 'implement' }] }", 'sources[0].relation is not one of implements, verifiedBy'],
    ['a type of source that nothing reads', "{ sources: [{ type: 'anotation', paths: ['src/**'], relation: 'implements' }] }", 'sources[0].type is not one of openapi, ddl, annotation: write one of them, or give the source a scanner'],
    ['a source without a type', "{ sources: [{ paths: ['src/**'], relation: 'implements' }] }", 'sources[0].type is not one of openapi, ddl, annotation: write one of them, or give the source a scanner'],
    ['another mode of the coverage of ssot', "{ ssot: { coverage: { mode: 'marker' } } }", 'ssot.coverage.mode is not one of markers, results'],
    ['another phase', "{ lint: { phaseGate: { currentPhase: 'HDL' } } }", 'lint.phaseGate.currentPhase is not one of REQ, HLD, LLD, IMPL, OPS, CI'],
    ['a text for a regular expression', "{ sources: [{ type: 'annotation', paths: ['src/**'], relation: 'implements', contentPatterns: ['covers: (.+)'] }] }", 'sources[0].contentPatterns[0] is a string: write a regular expression'],
    ['a text for a function', "{ review: { checks: [{ id: 'a', description: 'd', prompt: 'Judge.', select: 'requirement' }] } }", 'review.checks[0].select is a string: write a function'],
    ['a text for true or false', "{ review: { allowApiKey: 'no' } }", 'review.allowApiKey is a string: write true or false'],
  ])('finds %s', async (_what, config, mistake) => {
    expect(await mistakes(config)).toEqual([mistake]);
  });

  it.each([
    ['the config', 'srcDir', "{ srcDir: 'src' }"],
    ['the config', 'requirementsDir', "{ requirementsDir: 'requirements' }"],
    ['the config', 'usecasesDir', "{ usecasesDir: 'usecases' }"],
    ['the config', 'build', '{ build: { generateMermaidImages: true } }'],
    ['lint', 'architecture', '{ lint: { architecture: { maxComponentsPerDiagram: 9 } } }'],
    ['lint', 'conceptModel', '{ lint: { conceptModel: { requireAggregateRoot: true } } }'],
    ['lint', 'screen', '{ lint: { screen: { checkAuthPaths: true } } }'],
    ['lint.phaseGate', 'strictMode', '{ lint: { phaseGate: { strictMode: true } } }'],
  ])('tells for %s to delete %s, a field that had no effect', async (place, field, config) => {
    expect(await mistakes(config)).toEqual([`${place} has the field "${field}", which has no effect and was removed: delete it`]);
  });

  it('writes no value of the config, wherever it is', async () => {
    const KEY = 'sk-ant-api03-SECRET';
    expect(await mistakes(`{
      apiKey: '${KEY}',
      coverage: { threshold: '${KEY}', transitiveRelations: { key: '${KEY}' } },
      sources: [{ type: '${KEY}', paths: '${KEY}', relation: '${KEY}', exclude: [/${KEY}/], contentPatterns: ['${KEY}'] }],
      review: { adapter: { name: 'openai', apiKey: '${KEY}' }, dir: ['${KEY}'], timeoutSeconds: () => '${KEY}', gate: { stale: '${KEY}', blocking: ['${KEY}'] } },
      lint: { phaseGate: { currentPhase: '${KEY}' } },
      ssot: { root: 5, docs: '${KEY}', verification: '${KEY}', coverage: { mode: '${KEY}' }, requireRequirementTrace: '${KEY}' },
    }`)).toEqual([
      expect.stringMatching(/^the config has the field "apiKey", which is not known \(/),
      'coverage.threshold is a string: write a number',
      'coverage.transitiveRelations is an object: write a list',
      'sources[0].paths is a string: write a list',
      'sources[0].relation is not one of implements, verifiedBy',
      'sources[0].exclude[0] is a regular expression: write a string',
      'sources[0].contentPatterns[0] is a string: write a regular expression',
      'review.adapter is not one of claude, openai, gemini, mock',
      'review.dir is a list: write a string',
      'review.timeoutSeconds is a function: write a number',
      'review.gate.stale is not one of error, warning, off',
      'review.gate.blocking[0] is not one of error, warning, info',
      'lint.phaseGate.currentPhase is not one of REQ, HLD, LLD, IMPL, OPS, CI',
      'sources[0].type is not one of openapi, ddl, annotation: write one of them, or give the source a scanner',
      'ssot.root is a number: write a string',
      'ssot.docs is a string: write a list',
      'ssot.verification is a string: write { level: recorded }, or the level signed or audited',
      'ssot.coverage.mode is not one of markers, results',
      "ssot.requireRequirementTrace is a string: write true or { enforce: false, reason: '<why>' }",
    ]);
  });

  it('names the field of a value that has no text: one that holds itself, and a bigint', async () => {
    expect(await mistakes('{ coverage: { threshold: loop }, designDir: \'d\', review: { timeoutSeconds: 60n } }', 'const loop = {};\nloop.self = loop;\n')).toEqual([
      'coverage.threshold is an object: write a number',
      'review.timeoutSeconds is a bigint: write a number',
    ]);
  });

  it('finds none in a config with every field', async () => {
    expect(await mistakes(`{
      projectName: 'p', version: '1', designDir: 'd', docsDir: 'docs', specsDir: 'specs',
      sources: [{ type: 'annotation', paths: ['src/**'], exclude: ['src/gen/**'], relation: 'verifiedBy', contentPatterns: [/covers: (.+)/g] }],
      lint: { phaseGate: { currentPhase: 'LLD' } },
      models: [], specs: [], ssot: { values: true },
      review: {
        checks: [{ id: 'a', description: 'd', select: () => [], context: 'relations', prompt: { file: 'a.md' }, rules: [{ code: 'A', severity: 'info', description: 'd' }], output: {}, modelClass: 'fast', verify: { prompt: 'Again.', modelClass: 'thinking' } }],
        contextProviders: [], dir: 'review', adapter: 'mock', allowApiKey: false, timeoutSeconds: 60, claudeExecutable: 'claude',
        gate: { stale: 'off', openFindings: 'error', blocking: ['error', 'warning'], judgeChange: 'stale' },
      },
      coverage: { transitiveRelations: ['satisfies'], threshold: undefined },
    }`)).toEqual([]);
  });

  it('does not look into the code of the user: the models, the specs, a scanner and a context provider', async () => {
    const own = "class Own { id = 'own'; seen = new Map(); self = this; findSpecIds() { return []; } build() { return { body: '', inputs: [] }; } }\nconst own = new Own();\n";
    expect(await mistakes(`{
      models: [own], specs: [[own, [{ id: 'A-1', stael: 1 }]]],
      sources: [{ type: 'own', paths: ['src/**'], relation: 'implements', scanner: own }],
      review: { contextProviders: [own], checks: [{ id: 'a', description: 'd', prompt: 'Judge.', select: () => [], context: own }] },
    }`, own)).toEqual([]);
  });
});
