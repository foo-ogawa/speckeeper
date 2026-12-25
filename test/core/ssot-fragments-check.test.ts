/**
 * `speckeeper check` with the inventory of the sources (`fragments`, `files`, `generated`, `vendored` of `ssot`).
 *
 * Test design:
 *  - Question 1: is every fragment of the sources tied to the SSOT? Source: the units of the fragments (a fragment without `@implements`, a
 *    test without `@verifies`, an annotation in a documentation comment, a tracked file outside every glob, `files` on a file of a fragment
 *    language, a generated file that is neither marked nor an output of ssot-contracts, a file in globs of two roles each fail). Method: a git
 *    repository in a temporary folder with short TypeScript, Go and YAML files and an SSOT of requirements, design items, a decision, an
 *    explanation and an external item; the well-formed project passes, and each rule is broken once. Criterion: the exit code 1 and the error
 *    with its file and line for the broken rule, none for the well-formed project.
 *  - Question 1b: do the roles `testSupport` (tests that verify nothing of the SSOT) and `testData` (files that the tests read) hold their
 *    files without annotations, and list and count them? Source: the roles of the settings, which ask a test of testSupport for no `@verifies`
 *    and a file of testData for no annotation; a file of no role is still outside every glob, a file of two roles still fails, and a pattern
 *    of `!` takes a file out of the role. Method: a test without `@verifies` and a YAML file without an annotation in the well-formed project.
 *    Criterion: no error and the lines of the counts and the lists with the roles; the error of a file outside every glob without them (and
 *    for the file taken out by `!`); the error of two roles for a file that sources also selects.
 *  - Question 1c: is a file of the SSOT taken out of the inventory only when ssot.config.yaml makes it one, so that an Instance file that no
 *    binding selects is neither read nor passed over? Source: the files taken out are only the files that the globs of the bindings of instances
 *    select, ssot.config.yaml, the speckeeper config, the Contract and schema files of the folders of contracts and the renderer files of
 *    generate. Method: an Instance file in a folder of the SSOT without a binding; the same file with a binding; a file that a binding selects
 *    with a select that picks no value yet. Criterion: the error of a file outside every glob for the first only.
 *  - Question 2: does each ID that a fragment or a setting names exist in the SSOT and have a kind that the annotation may name? Source: the trace
 *    runs from the code to a design item to a requirement: `@implements` names a design item or a decision only (never a requirement, an
 *    explanation, an external item or an acceptance criterion); `@verifies` names a design item, a decision, a requirement or an acceptance
 *    criterion of a requirement or a design item; `by` names an Instance. Method and criterion as above; an unknown ID is reported once even
 *    when an annotation source scans the same file.
 *  - Question 3: are the counts by language and by trace in the summary, and does a kind that was configured and seen 0 times fail? Source: the
 *    implementation fragments are counted in three groups with their lists: reaching a requirement (the design item that `@implements` names,
 *    or the decision and the design item it refines, satisfies a requirement, whatever the design item is derived from), with those that reach
 *    only unconfirmed requirements counted apart; reaching a design item that satisfies no requirement, by its `derivedFrom` (record, standard,
 *    implementation); reaching no design item. `requireRequirementTrace` fails every fragment of the second group. The requirements are counted
 *    by confirmation, by a basis of kind decision and by a design item that satisfies them (apart from the fragments that reach a requirement);
 *    the coverage is not counted by database. Method: the
 *    summary of the well-formed project has the exact counts and lists; each group and each count of the requirements has a project that
 *    changes it.
 *  - Question 4: does check run with only speckeeper.config.yaml (`ssot` and these fields, no models)? Method: the well-formed project has no
 *    other config.
 *  - Question 5: without the fields, are the diagnostics as before? Method: the same project with `ssot: { root: . }` only reports none of the
 *    findings of the inventory and has no line of its counts.
 *  - Question 6: does an ID that two Instances hold (two Contracts, or an Instance and an acceptance criterion) fail, with `fragments` only?
 *    Method: an Instance that takes the ID of a requirement, and one that takes the ID of an acceptance criterion.
 *
 * The Contracts of the design items, decisions, explanations and external items are written here with their IDs only: the check tells the kinds
 * by the ID of the Contract and reads the fields `derivedFrom`, `satisfiesTargets`, `refinesTargets`, `basis` and `confirmation`.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';
import { repoRoot } from '../support/ssot-project.js';

const TYPES = ['implements', 'satisfies', 'refines', 'verifies', 'verifiedBy', 'dependsOn', 'uses', 'includes', 'traces', 'relatedTo'];
const DECIDED = [{ kind: 'decision', note: 'Decided by the owner.', ref: 'https://example.com/decision/1' }];
const requirement = (id: string, fields: { confirmation?: string; basis?: object[] } = {}) => ({
  id,
  level: 'L1',
  name: id,
  description: id,
  type: 'functional',
  priority: 'must',
  acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
  ...Object.fromEntries(TYPES.map((type) => [`${type}Targets`, []])),
  relationNotes: [],
  confirmation: fields.confirmation ?? 'confirmed',
  basis: fields.basis ?? DECIDED,
});
const design = (id: string, derivedFrom: string, satisfies: string[] = []) => ({
  id,
  title: id,
  statement: 'The sum of two numbers.',
  appliesTo: { languages: ['ts', 'go'] },
  derivedFrom,
  satisfiesTargets: satisfies,
  acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
});
const decision = (id: string, refines: string) => ({ id, title: id, statement: 'The order of the terms.', appliesTo: { languages: ['ts'] }, refinesTargets: [refines] });
const explanation = (id: string, describes: string[]) => ({ id, title: id, text: 'Why it adds.', describesTargets: describes });
const external = (id: string) => ({ id, title: id, statement: 'A small library.', source: 'https://example.com/lib', version: '1.0.0' });

const CONTRACTS: Record<string, { contract: string; local: boolean }> = {
  'fr.yaml': { contract: 'speckeeper.functional-requirement', local: false },
  'design.yaml': { contract: 'speckeeper.design-item', local: true },
  'decision.yaml': { contract: 'speckeeper.decision', local: true },
  'explanation.yaml': { contract: 'speckeeper.explanation', local: true },
  'external.yaml': { contract: 'speckeeper.external', local: true },
};
/** The files of ssot/standard that the local Contracts stand for, left out of the copy */
const LOCAL = new Set(['design-item', 'decision', 'explanation', 'external', 'trace-item'].map((name) => `${name}.contract.yaml`));

const INSTANCES: Record<string, object[]> = {
  // FR-002 is unconfirmed and has no basis of kind decision; FR-003 is satisfied by no design item
  'fr.yaml': [requirement('FR-001'), requirement('FR-002', { confirmation: 'unconfirmed', basis: [] }), requirement('FR-003')],
  'design.yaml': [design('DS-1', 'requirement', ['FR-001', 'FR-002']), design('DS-2', 'record'), design('DS-3', 'implementation')],
  'decision.yaml': [decision('DS-1-1', 'DS-1')],
  'explanation.yaml': [explanation('DOC-1', ['DS-1'])],
  'external.yaml': [external('EXT-1')],
};

/** The sources of the well-formed project; the comments of the line numbers are the lines that the tests name */
const SOURCES: Record<string, string> = {
  '.gitignore': 'node_modules\n',
  'README.md': '# Example\n',
  'src/a.ts': [
    "import { helper } from './helper.js';", // 1
    '', // 2
    '// @implements DS-1', // 3
    'export function add(a: number, b: number): number {', // 4
    '  return helper(a) + b;', // 5
    '}', // 6
    '', // 7
    '// @implements DS-2', // 8
    'export const LIMIT = 3;', // 9
    '', // 10
    '// @implements DS-3', // 11
    "export const MODE = 'x';", // 12
    '', // (the next line appended is 14)
  ].join('\n'),
  'test/a.test.ts': ["import { it } from 'vitest';", '', '// @verifies DS-1-01', "it('adds', () => {});", ''].join('\n'),
  'src/b.go': ['package b', '', '// Limit is the most.', '// @implements DS-1-1', 'func Limit() int { return 3 }', ''].join('\n'),
  'src/b_test.go': ['package b', '', 'import "testing"', '', '// @verifies FR-002-01', 'func TestLimit(t *testing.T) {}', ''].join('\n'),
  'deploy/app.yaml': '# The service.\n# @implements DS-2\nname: app\n',
  'gen/out.ts': '// Code generated by a tool. DO NOT EDIT.\nexport const x = 1;\n',
  'vendor/lib.js': 'export const lib = 1;\n',
};

const INVENTORY = {
  fragments: [{ sources: ['src/**/*.ts', 'src/b.go'], tests: ['test/**/*.test.ts'] }, { tests: ['src/**/*_test.go'] }],
  files: [{ files: ['deploy/*.yaml'] }],
  generated: [{ files: ['gen/**'], by: 'DS-1' }],
  vendored: [{ files: ['vendor/**'], by: 'EXT-1' }],
};
const inventory = (change: Partial<typeof INVENTORY> & Record<string, unknown> = {}) => structuredClone({ ...INVENTORY, ...change });

describe('check: the fragments of the sources and the IDs they name', { timeout: 180_000 }, () => {
  let directory: string;
  let output: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const settings = (ssot: Record<string, unknown>, rest: Record<string, unknown> = {}) =>
    write('speckeeper.config.yaml', stringify({ ssot: { root: '.', ...ssot }, ...rest }));
  const project = (options: { ssot?: Record<string, unknown>; config?: Record<string, unknown>; instances?: Record<string, object[]> } = {}) => {
    const standard = join(repoRoot, 'ssot', 'standard');
    cpSync(standard, join(directory, 'node_modules', 'speckeeper', 'ssot', 'standard'), { recursive: true, filter: (path) => !LOCAL.has(basename(path)) });
    for (const { contract, local } of Object.values(CONTRACTS)) {
      if (local) write(`node_modules/local/${contract}.contract.yaml`, stringify({ id: contract, version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    }
    const instances = options.instances ?? INSTANCES;
    write(
      'ssot.config.yaml',
      stringify({
        contracts: ['node_modules/speckeeper/ssot/standard', 'node_modules/local'],
        instances: Object.keys(instances).map((file) => ({ files: [file], contract: `${CONTRACTS[file]!.contract}@1.0.0` })),
        ...options.config,
      }),
    );
    for (const [file, docs] of Object.entries(instances)) write(file, docs.map((doc) => stringify(doc)).join('---\n'));
    settings(options.ssot ?? inventory());
    for (const [path, content] of Object.entries(SOURCES)) write(path, content);
  };
  const git = (...args: string[]) => execFileSync('git', args, { cwd: directory, stdio: ['ignore', 'pipe', 'pipe'] });
  const check = async () => {
    git('init', '-q');
    git('add', '-A');
    await checkCommand(undefined, {});
    return output.join('\n');
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-fragments-'));
    output = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation((...args) => void output.push(args.join(' ')));
    process.exitCode = undefined;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });

  describe('the well-formed project (only speckeeper.config.yaml)', () => {
    it('passes, and counts the fragments by language and by trace and the requirements by state', async () => {
      project();
      const text = await check();
      expect(text).not.toContain('✗');
      expect(text).toContain('Fragments: ts 2 files (implementation 3, test 1), go 2 files (implementation 1, test 1)');
      expect(text).toContain('Annotated fragments: 6, IDs seen: 6, files: 1, generated: 1, vendored: 1');
      expect(text).toContain(
        'Implementation fragments: reaching a requirement 2 (reaching only unconfirmed requirements 0), ' +
          'reaching a design item that satisfies no requirement 3 (derived from a record 2, a standard 0, the implementation 1), reaching no design item 0',
      );
      expect(text).toContain('reaching a requirement:\n    src/a.ts:4 add\n    src/b.go:5 Limit');
      expect(text).not.toContain('reaching only unconfirmed requirements:');
      expect(text).toContain('reaching a design item derived from a record:\n    deploy/app.yaml:2 <file>\n    src/a.ts:9 LIMIT');
      expect(text).toContain('reaching a design item derived from the implementation:\n    src/a.ts:12 MODE');
      expect(text).toContain(
        'Requirement states: unconfirmed 1 (FR-002), without a basis of kind decision 1 (FR-002), satisfied by a design item 2, satisfied by no design item 1 (FR-003)',
      );
      expect(text).toContain('The coverage is counted by language, not by database (dialects).');
      expect(process.exitCode).toBeUndefined();
    });
  });

  describe('1. code without an ID', () => {
    it('fails for a declaration without @implements, and lists it as reaching no design item', async () => {
      project();
      write('src/a.ts', `${SOURCES['src/a.ts']}\nexport function bare(): void {}\n`);
      const text = await check();
      expect(text).toContain('The declaration "bare" has no @implements (src/a.ts:14)');
      expect(text).toContain('reaching no design item 1');
      expect(text).toContain('reaching no design item:\n    src/a.ts:14 bare');
      expect(process.exitCode).toBe(1);
    });

    it('fails for a test without @verifies', async () => {
      project();
      write('test/a.test.ts', `${SOURCES['test/a.test.ts']}\nit('bare', () => {});\n`);
      expect(await check()).toContain('The test "bare" has no @verifies (test/a.test.ts:6)');
      expect(process.exitCode).toBe(1);
    });

    it('fails for a Go test without @verifies', async () => {
      project();
      write('src/b_test.go', `${SOURCES['src/b_test.go']}\nfunc TestBare(t *testing.T) {}\n`);
      expect(await check()).toContain('The test "TestBare" has no @verifies (src/b_test.go:8)');
      expect(process.exitCode).toBe(1);
    });

    it('fails for an annotation in a JSDoc comment, which is not read as the ID', async () => {
      project();
      write('src/a.ts', `${SOURCES['src/a.ts']}\n/** @implements DS-1 */\nexport const doc = 1;\n`);
      const text = await check();
      expect(text).toContain('@implements in a doc comment is not read: write it in a line comment (src/a.ts:14)');
      expect(text).toContain('The declaration "doc" has no @implements (src/a.ts:15)');
      expect(process.exitCode).toBe(1);
    });

    it('fails for tracked files of a fragment language or without declarations outside every glob, and passes over others', async () => {
      project();
      write('scripts/run.ts', '// @implements DS-1\nexport const run = 1;\n');
      write('bin/tool', '#!/bin/sh\necho tool\n');
      write('ci.yml', 'on: push\n');
      write('notes.txt', 'text\n');
      const text = await check();
      for (const path of ['scripts/run.ts', 'bin/tool', 'ci.yml']) {
        expect(text).toContain(`The file is in no glob of fragments, files, generated, vendored, testSupport or testData (${path}:1)`);
      }
      // the SSOT itself, the configs and the files of other kinds are no sources
      for (const path of ['notes.txt', 'README.md', '.gitignore', 'fr.yaml', 'ssot.config.yaml', 'speckeeper.config.yaml']) {
        expect(text).not.toContain(`(${path}:1)`);
      }
      expect(process.exitCode).toBe(1);
    });

    it('does not list the files outside the globs without fragments', async () => {
      project({ ssot: { vendored: INVENTORY.vendored } });
      write('scripts/run.ts', 'export const run = 1;\n');
      expect(await check()).not.toContain('scripts/run.ts');
      expect(process.exitCode).toBeUndefined();
    });

    it('fails for files on a file of a fragment language and for a whole file without @implements', async () => {
      project({ ssot: inventory({ files: [{ files: ['deploy/*.yaml', 'deploy/*.sh'] }] }) });
      write('deploy/run.sh', '#!/bin/sh\n# @implements DS-2\necho run\n');
      write('deploy/db.yaml', '# The database.\nname: db\n# @implements DS-2\n');
      const text = await check();
      expect(text).toContain('files takes a file without declarations, and this file is of the language shell: put it in fragments (deploy/run.sh:1)');
      expect(text).toContain('The file has no @implements in the comments at its head (deploy/db.yaml:1)');
      expect(text).not.toContain('(deploy/app.yaml:1)');
      expect(process.exitCode).toBe(1);
    });

    it('reads the head comments of a plist after its XML declaration', async () => {
      project({ ssot: inventory({ files: [{ files: ['deploy/*'] }] }) });
      write('deploy/app.plist', '<?xml version="1.0"?>\n<!DOCTYPE plist>\n<!-- @implements DS-2 -->\n<plist/>\n');
      const text = await check();
      expect(text).not.toContain('✗');
      expect(text).toContain('files: 2');
      expect(text).toContain('deploy/app.plist:3 <file>');
    });

    it('fails for a generated file without the mark that is no output of ssot-contracts', async () => {
      project();
      write('gen/raw.ts', 'export const raw = 1;\n');
      expect(await check()).toContain('and is no output of ssot-contracts (gen/raw.ts:1)');
      expect(process.exitCode).toBe(1);
    });

    it('takes an output of generate of ssot.config.yaml as generated', async () => {
      project({ config: { generate: [{ renderer: 'example.renderer', input: { contract: 'speckeeper.design-item', forEach: 'instance' }, output: 'gen/{id}.md' }] } });
      write('gen/DS-1.md', 'The design item.\n');
      const text = await check();
      expect(text).not.toContain('(gen/DS-1.md:1)');
      expect(text).toContain('generated: 2');
      expect(process.exitCode).toBeUndefined();
    });

    it('takes a file that the registry of compile-behaviors lists with its sha256, and fails when the sha256 differs', async () => {
      project();
      const schema = '{"type":"object"}\n';
      write(
        'gen/contracts.go',
        '// Code generated by ssot-contracts compile-behaviors. DO NOT EDIT.\npackage contracts\n\n' +
          `// ssot-contracts sha256 ${createHash('sha256').update(schema).digest('hex')} spec/schema.json\n`,
      );
      write('gen/spec/schema.json', schema);
      expect(await check()).not.toContain('(gen/spec/schema.json:1)');
      expect(process.exitCode).toBeUndefined();

      output.length = 0;
      write('gen/spec/schema.json', '{"type":"string"}\n');
      git('add', '-A');
      await checkCommand(undefined, {});
      expect(output.join('\n')).toContain('The sha256 of the generated file differs from the one that the registry of ssot-contracts lists (gen/spec/schema.json:1)');
      expect(process.exitCode).toBe(1);
    });

    it('fails for a file that globs of two roles select', async () => {
      const both = inventory();
      both.fragments[0]!.sources!.push('gen/**/*.ts');
      project({ ssot: both });
      expect(await check()).toContain('The file is in the globs of sources and generated, which give it different roles (gen/out.ts:1)');
      expect(process.exitCode).toBe(1);
    });

    describe('a file of the globs of both sources and tests is a test', () => {
      const overlapping = () => {
        const settings = inventory();
        settings.fragments[0]!.sources = ['src/**/*.ts', 'src/**/*.go'];
        return settings;
      };

      it('counts src/b_test.go, which src/**/*.go of sources also selects, as a test', async () => {
        project({ ssot: overlapping() });
        const text = await check();
        expect(text).not.toContain('✗');
        expect(text).toContain('go 2 files (implementation 1, test 1)');
        expect(process.exitCode).toBeUndefined();
      });

      it('fails the test of src/b_test.go without @verifies, and does not ask it for @implements', async () => {
        project({ ssot: overlapping() });
        write('src/b_test.go', ['package b', '', 'import "testing"', '', 'func TestLimit(t *testing.T) {}', ''].join('\n'));
        const text = await check();
        expect(text).toContain('The test "TestLimit" has no @verifies (src/b_test.go:5)');
        expect(text).not.toContain('has no @implements (src/b_test.go');
        expect(text).not.toContain('different roles');
        expect(process.exitCode).toBe(1);
      });
    });

    describe('a shell test file without test functions is one test', () => {
      const withShell = () => {
        const settings = inventory();
        settings.fragments[1]!.tests!.push('test/**/*.sh');
        return settings;
      };

      it('counts the file as one test, named by the @verifies of the comments at its head', async () => {
        project({ ssot: withShell() });
        write('test/run.sh', '#!/bin/sh\n# @verifies DS-1\nset -e\n./bin/app --check\n');
        const text = await check();
        expect(text).not.toContain('✗');
        expect(text).toContain('shell 1 file (implementation 0, test 1)');
        expect(process.exitCode).toBeUndefined();
      });

      it('fails the file without @verifies at its head', async () => {
        project({ ssot: withShell() });
        write('test/run.sh', '#!/bin/sh\nset -e\n# @verifies DS-1\n./bin/app --check\n');
        const text = await check();
        // The comment after the first command is not at the head of the file
        expect(text).toContain('The test "<file>" has no @verifies (test/run.sh:1)');
        expect(process.exitCode).toBe(1);
      });

      it('reads a shell test file with test_ functions by its functions', async () => {
        project({ ssot: withShell() });
        write('test/run.sh', '#!/bin/sh\n# @verifies DS-1\n\ntest_check() {\n  ./bin/app --check\n}\n');
        const text = await check();
        expect(text).toContain('The test "test_check" has no @verifies (test/run.sh:4)');
        expect(process.exitCode).toBe(1);
      });
    });

    describe('a pattern of ! takes files out of the role of its list', () => {
      const GENERATED_TS = '// Code generated by a tool. DO NOT EDIT.\nexport const y = 2;\n';

      it('takes a file out of sources, so that generated alone holds it', async () => {
        const settings = inventory();
        settings.fragments[0]!.sources = ['src/**/*.ts', '!src/gen.ts', 'src/b.go'];
        settings.generated = [{ files: ['gen/**', 'src/gen.ts'], by: 'DS-1' }];
        project({ ssot: settings });
        write('src/gen.ts', GENERATED_TS);
        const text = await check();
        expect(text).not.toContain('✗');
        expect(text).toContain('generated: 2');
        expect(process.exitCode).toBeUndefined();
      });

      it('fails without the pattern of !, as the file is in sources and generated', async () => {
        const settings = inventory();
        settings.generated = [{ files: ['gen/**', 'src/gen.ts'], by: 'DS-1' }];
        project({ ssot: settings });
        write('src/gen.ts', GENERATED_TS);
        expect(await check()).toContain('The file is in the globs of sources and generated, which give it different roles (src/gen.ts:1)');
        expect(process.exitCode).toBe(1);
      });

      it('fails for a file taken out that no other role holds: it is still outside every glob', async () => {
        const settings = inventory();
        settings.fragments[0]!.sources = ['src/**/*.ts', '!src/a.ts', 'src/b.go'];
        project({ ssot: settings });
        const text = await check();
        expect(text).toContain('The file is in no glob of fragments, files, generated, vendored, testSupport or testData (src/a.ts:1)');
        expect(text).not.toContain('"add" has no @implements');
        expect(process.exitCode).toBe(1);
      });

      it('fails for a pattern of ! that takes out no file of its list', async () => {
        const settings = inventory();
        settings.fragments[0]!.sources = ['src/**/*.ts', '!src/none.ts', 'src/b.go'];
        project({ ssot: settings });
        expect(await check()).toContain('The glob of sources !src/none.ts takes out no tracked file that the other globs of its list select');
        expect(process.exitCode).toBe(1);
      });
    });

    describe('the files of the SSOT itself', () => {
      const CONTRACT = { id: 'speckeeper-example.note', version: '1.0.0', typeName: 'Note', schema: { type: 'object' } };

      it('passes over the Contract files and the schema files of the folders of contracts and the renderer files of generate', async () => {
        const generate = [{ renderer: 'renderers/note.yaml', input: { contract: 'speckeeper.design-item', forEach: 'instance' }, output: 'out/{id}.md' }];
        project({ config: { contracts: ['node_modules/speckeeper/ssot/standard', 'node_modules/local', 'contracts'], generate } });
        write('contracts/note.contract.yaml', stringify({ ...CONTRACT, schema: { type: 'object', properties: { part: { $ref: 'part.schema.yaml' } } } }));
        write('contracts/part.schema.yaml', 'type: object\n');
        write('contracts/nested/other.contract.yaml', stringify({ ...CONTRACT, id: 'speckeeper-example.other' }));
        write('renderers/note.yaml', 'template: x\n');
        const text = await check();
        // the inventory ran: the check did not stop before it
        expect(text).toContain('Annotated fragments: ');
        expect(text).not.toContain('contracts/note.contract.yaml:1');
        expect(text).not.toContain('contracts/part.schema.yaml:1');
        expect(text).not.toContain('contracts/nested/other.contract.yaml:1');
        expect(text).not.toContain('renderers/note.yaml:1');
        expect(text).not.toContain('✗');
        expect(process.exitCode).not.toBe(1);
      });

      it('still fails for a file of a folder of contracts that is no Contract or schema file, a schema file outside the folders, and a renderer file that generate does not name', async () => {
        project({ config: { contracts: ['node_modules/speckeeper/ssot/standard', 'node_modules/local', 'contracts'] } });
        write('contracts/note.contract.yaml', stringify(CONTRACT));
        write('contracts/notes.yaml', 'type: object\n');
        write('schemas/part.schema.yaml', 'type: object\n');
        write('renderers/note.yaml', 'template: x\n');
        const text = await check();
        expect(text).not.toContain('contracts/note.contract.yaml:1');
        expect(text).toContain('The file is in no glob of fragments, files, generated, vendored, testSupport or testData (contracts/notes.yaml:1)');
        expect(text).toContain('The file is in no glob of fragments, files, generated, vendored, testSupport or testData (schemas/part.schema.yaml:1)');
        expect(text).toContain('The file is in no glob of fragments, files, generated, vendored, testSupport or testData (renderers/note.yaml:1)');
        expect(process.exitCode).toBe(1);
      });

      describe('an Instance file is a file of the SSOT only when a binding of instances selects it', () => {
        const BOUND = Object.keys(INSTANCES).map((file) => ({ files: [file], contract: `${CONTRACTS[file]!.contract}@1.0.0` }));
        const DESIGN = `${CONTRACTS['design.yaml']!.contract}@1.0.0`;

        it('fails for an Instance file in the folder of the SSOT that no binding selects', async () => {
          project();
          write('ssot/design/unbound-designs.yaml', stringify(design('DS-9', 'record')));
          const text = await check();
          expect(text).toContain('The file is in no glob of fragments, files, generated, vendored, testSupport or testData (ssot/design/unbound-designs.yaml:1)');
          expect(process.exitCode).toBe(1);
        });

        it('negative control: passes over the same file when a binding selects it', async () => {
          project({ config: { instances: [...BOUND, { files: ['ssot/design/unbound-designs.yaml'], contract: DESIGN }] } });
          write('ssot/design/unbound-designs.yaml', stringify(design('DS-9', 'record')));
          const text = await check();
          expect(text).toContain('Annotated fragments: ');
          expect(text).not.toContain('ssot/design/unbound-designs.yaml:1');
          expect(text).not.toContain('✗');
          expect(process.exitCode).not.toBe(1);
        });

        it('passes over a file that a binding selects and that holds no Instance yet (a select that picks no value)', async () => {
          project({ config: { instances: [...BOUND, { files: ['ssot/design/listed.yaml'], contract: DESIGN, select: '/items/*' }] } });
          write('ssot/design/listed.yaml', 'items: []\n');
          const text = await check();
          expect(text).toContain('Annotated fragments: ');
          expect(text).not.toContain('ssot/design/listed.yaml:1');
          expect(text).not.toContain('✗');
          expect(process.exitCode).not.toBe(1);
        });
      });
    });
  });

  describe('1b. the files of testSupport and testData', () => {
    /** A test of the environment, which verifies no requirement and no design item */
    const SUPPORT_TEST = ["import { it } from 'vitest';", '', "it('measures the sum', () => {});", ''].join('\n');
    const DATA = 'total: 3\n';
    const ROLES = { testSupport: [{ files: ['bench/**'] }], testData: [{ files: ['test/data/**'] }] };
    const writeFiles = () => {
      write('bench/sum.test.ts', SUPPORT_TEST);
      write('test/data/expected.yaml', DATA);
    };

    it('reads the tests of testSupport without @verifies and the files of testData without an annotation, and lists them with their counts', async () => {
      project({ ssot: inventory(ROLES) });
      writeFiles();
      const text = await check();
      expect(text).toContain('Test support: 1 file, 1 test');
      expect(text).toContain('  bench/sum.test.ts:3 measures the sum');
      expect(text).toContain('Test data: 1 file');
      expect(text).toContain('  test/data/expected.yaml');
      expect(text).not.toContain('has no @verifies');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('negative control: the same files without the roles are outside every glob', async () => {
      project();
      writeFiles();
      const text = await check();
      expect(text).toContain('The file is in no glob of fragments, files, generated, vendored, testSupport or testData (bench/sum.test.ts:1)');
      expect(text).toContain('The file is in no glob of fragments, files, generated, vendored, testSupport or testData (test/data/expected.yaml:1)');
      expect(process.exitCode).toBe(1);
    });

    it('takes a file out of the role with a pattern of !, so that it is outside every glob', async () => {
      project({ ssot: inventory({ ...ROLES, testData: [{ files: ['test/data/**', '!test/data/expected.yaml'] }] }) });
      writeFiles();
      write('test/data/other.yaml', DATA);
      const text = await check();
      expect(text).toContain('The file is in no glob of fragments, files, generated, vendored, testSupport or testData (test/data/expected.yaml:1)');
      expect(text).toContain('  test/data/other.yaml');
      expect(process.exitCode).toBe(1);
    });

    it('fails for a file that sources and testSupport or testData select', async () => {
      const settings = inventory({ ...ROLES, testData: [{ files: ['test/data/**', 'src/a.ts'] }] });
      settings.fragments[0]!.sources = ['src/**/*.ts', 'src/b.go', 'bench/**'];
      project({ ssot: settings });
      writeFiles();
      const text = await check();
      expect(text).toContain('The file is in the globs of sources and testSupport, which give it different roles (bench/sum.test.ts:1)');
      expect(text).toContain('The file is in the globs of sources and testData, which give it different roles (src/a.ts:1)');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('2. IDs that the SSOT does not have, and IDs of a kind that the annotation may not name', () => {
    it('fails once for an unknown ID, also when an annotation source scans the same file', async () => {
      project();
      settings(inventory(), { sources: [{ type: 'annotation', paths: ['src/*.ts'], relation: 'implements' }] });
      write('src/a.ts', SOURCES['src/a.ts']!.replace('// @implements DS-1', '// @implements DS-9'));
      const text = await check();
      expect(text.split('Annotation names the unknown ID "DS-9" (src/a.ts:3)').length - 1).toBe(1);
      expect(process.exitCode).toBe(1);
    });

    it('fails for an unknown ID in the head comments of a whole file', async () => {
      project();
      write('deploy/app.yaml', '# @implements DS-404\nname: app\n');
      expect(await check()).toContain('Annotation names the unknown ID "DS-404" (deploy/app.yaml:1)');
      expect(process.exitCode).toBe(1);
    });

    it.each([
      ['FR-002', 'an item of speckeeper.functional-requirement'],
      ['FR-003', 'an item of speckeeper.functional-requirement'],
      ['DOC-1', 'an item of speckeeper.explanation'],
      ['EXT-1', 'an item of speckeeper.external'],
      ['DS-1-01', 'an acceptance criterion'],
    ])('fails for @implements of %s, %s', async (id, kind) => {
      project();
      write('src/a.ts', SOURCES['src/a.ts']!.replace('// @implements DS-1', `// @implements ${id}`));
      const text = await check();
      expect(text).toContain(`@implements names "${id}", ${kind}: name a design item or a decision (src/a.ts:3)`);
      expect(process.exitCode).toBe(1);
    });

    it('passes for @verifies of a design item, a decision, a requirement and acceptance criteria of both', async () => {
      project();
      write('test/a.test.ts', ["import { it } from 'vitest';", '', '// @verifies DS-1, DS-1-1, FR-001, FR-001-01, DS-1-01', "it('adds', () => {});", ''].join('\n'));
      const text = await check();
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it.each([
      ['DOC-1', 'speckeeper.explanation'],
      ['EXT-1', 'speckeeper.external'],
    ])('fails for @verifies of %s, an item of %s', async (id, contract) => {
      project();
      write('test/a.test.ts', SOURCES['test/a.test.ts']!.replace('// @verifies DS-1-01', `// @verifies ${id}`));
      expect(await check()).toContain(
        `@verifies names "${id}", an item of ${contract}: name a design item, a decision, a requirement or an acceptance criterion (test/a.test.ts:3)`,
      );
      expect(process.exitCode).toBe(1);
    });

    it('fails for by of generated and vendored that names no Instance', async () => {
      project({ ssot: inventory({ generated: [{ files: ['gen/**'], by: 'DS-404' }], vendored: [{ files: ['vendor/**'], by: 'EXT-404' }] }) });
      const text = await check();
      expect(text).toContain('generated names the ID "DS-404" in by, which no Instance has');
      expect(text).toContain('vendored names the ID "EXT-404" in by, which no Instance has');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('3. counts', () => {
    it('fails the fragments that reach no requirement with requireRequirementTrace', async () => {
      project({ ssot: inventory({ requireRequirementTrace: true }) });
      const text = await check();
      expect(text).toContain('"LIMIT" reaches a design item that satisfies no requirement (derived from a record) (src/a.ts:9)');
      expect(text).toContain('"<file>" reaches a design item that satisfies no requirement (derived from a record) (deploy/app.yaml:2)');
      expect(text).toContain('"MODE" reaches a design item that satisfies no requirement (derived from the implementation) (src/a.ts:12)');
      expect(text).not.toContain('"add" reaches');
      expect(text).not.toContain('"Limit" reaches');
      expect(process.exitCode).toBe(1);
    });

    it('fails a design item derived from a standard that satisfies no requirement with requireRequirementTrace, and counts it by its origin', async () => {
      project({
        ssot: inventory({ requireRequirementTrace: true }),
        instances: { ...INSTANCES, 'design.yaml': [design('DS-1', 'requirement', ['FR-001', 'FR-002']), design('DS-2', 'standard'), design('DS-3', 'implementation')] },
      });
      const text = await check();
      expect(text).toContain('derived from a record 0, a standard 2, the implementation 1');
      expect(text).toContain('reaching a design item derived from a standard:\n    deploy/app.yaml:2 <file>\n    src/a.ts:9 LIMIT');
      expect(text).toContain('"LIMIT" reaches a design item that satisfies no requirement (derived from a standard) (src/a.ts:9)');
      expect(process.exitCode).toBe(1);
    });

    it('counts a design item derived from a record or the implementation that satisfies a requirement as reaching a requirement', async () => {
      project({
        ssot: inventory({ requireRequirementTrace: true }),
        instances: { ...INSTANCES, 'design.yaml': [design('DS-1', 'requirement', ['FR-001', 'FR-002']), design('DS-2', 'record', ['FR-003']), design('DS-3', 'implementation', ['FR-003'])] },
      });
      const text = await check();
      // The same project without satisfiesTargets on DS-2 and DS-3 counts 3 fragments in the second group (the well-formed project) and fails them
      expect(text).toContain('reaching a requirement 5 (reaching only unconfirmed requirements 0), reaching a design item that satisfies no requirement 0 (');
      expect(text).toContain('reaching a requirement:\n    deploy/app.yaml:2 <file>\n    src/a.ts:4 add\n    src/a.ts:9 LIMIT\n    src/a.ts:12 MODE\n    src/b.go:5 Limit');
      expect(text).not.toContain('satisfies no requirement (derived from');
      expect(text).not.toContain('✗');
    });

    it('counts apart the fragments whose requirements are all unconfirmed', async () => {
      project({ instances: { ...INSTANCES, 'design.yaml': [design('DS-1', 'requirement', ['FR-001', 'FR-002']), design('DS-2', 'record', ['FR-002']), design('DS-3', 'implementation')] } });
      const text = await check();
      // DS-2 satisfies only FR-002 (unconfirmed); DS-1 satisfies FR-002 and the confirmed FR-001, so add and Limit are not counted apart
      expect(text).toContain('reaching a requirement 4 (reaching only unconfirmed requirements 2)');
      expect(text).toContain('reaching only unconfirmed requirements:\n    deploy/app.yaml:2 <file>\n    src/a.ts:9 LIMIT\n  ');
    });

    it('counts a design item derived from a requirement that satisfies none as reaching no requirement', async () => {
      project({ instances: { ...INSTANCES, 'design.yaml': [design('DS-1', 'requirement', ['FR-404']), design('DS-2', 'record'), design('DS-3', 'implementation')] } });
      expect(await check()).toContain('reaching a requirement 0 ');
    });

    it('counts no requirement in a state when each is confirmed, decided and satisfied', async () => {
      project({
        instances: {
          ...INSTANCES,
          'fr.yaml': [requirement('FR-001'), requirement('FR-002'), requirement('FR-003')],
          'design.yaml': [design('DS-1', 'requirement', ['FR-001', 'FR-002']), design('DS-2', 'record', ['FR-003']), design('DS-3', 'implementation')],
        },
      });
      expect(await check()).toContain('Requirement states: unconfirmed 0, without a basis of kind decision 0, satisfied by a design item 3, satisfied by no design item 0');
    });

    it('fails for a glob that selects no tracked file', async () => {
      const none = inventory();
      none.fragments[0]!.tests!.push('spec/**/*.test.ts');
      project({ ssot: none });
      expect(await check()).toContain('No tracked file matches the glob of tests: spec/**/*.test.ts');
      expect(process.exitCode).toBe(1);
    });

    it('fails when the sources have no annotated fragment and no test fragment', async () => {
      project({ ssot: { fragments: [{ sources: ['src/only.ts'], tests: ['test/only.test.ts'] }] } });
      write('src/only.ts', "import './side-effect.js';\n");
      write('test/only.test.ts', "import { it } from 'vitest';\n");
      const text = await check();
      expect(text).toContain('No test fragment was seen');
      expect(text).toContain('No annotated fragment was seen');
      expect(text).toContain('No ID in an annotation was seen');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('5. without the fields of the inventory', () => {
    it('reports none of its findings and no line of its counts', async () => {
      project({ ssot: {} });
      write('src/a.ts', `${SOURCES['src/a.ts']}\n/** @implements DS-9 */\nexport function bare(): void {}\n`);
      write('scripts/run.ts', 'export const run = 1;\n');
      const text = await check();
      expect(text).toContain('Requirements: 3');
      expect(text).not.toContain('Fragments:');
      expect(text).not.toContain('Requirement states:');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('reads the result file of the form { file, tests } as a result file', async () => {
      project({ ssot: { results: [{ file: 'build/*.xml', tests: ['test/**'] }] } });
      expect(await check()).toContain('No test result file matches: build/*.xml');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('6. IDs that two items hold', () => {
    it('fails for an ID of two Instances of different Contracts', async () => {
      project({ instances: { ...INSTANCES, 'decision.yaml': [decision('DS-1-1', 'DS-1'), decision('FR-002', 'DS-1')] } });
      expect(await check()).toContain('The ID "FR-002" is held by 2 items: speckeeper.functional-requirement in fr.yaml[1]; speckeeper.decision in decision.yaml[1]');
      expect(process.exitCode).toBe(1);
    });

    it('fails for an Instance that has the ID of an acceptance criterion', async () => {
      project({ instances: { ...INSTANCES, 'external.yaml': [external('EXT-1'), external('FR-001-01')] } });
      expect(await check()).toContain(
        'The ID "FR-001-01" is held by 2 items: speckeeper.functional-requirement (acceptance criterion) in fr.yaml[0]; speckeeper.external in external.yaml[1]',
      );
      expect(process.exitCode).toBe(1);
    });

    it('is not checked without fragments', async () => {
      project({ ssot: { vendored: INVENTORY.vendored }, instances: { ...INSTANCES, 'decision.yaml': [decision('DS-1-1', 'DS-1'), decision('FR-002', 'DS-1')] } });
      expect(await check()).not.toContain('is held by');
      expect(process.exitCode).toBeUndefined();
    });
  });
});
