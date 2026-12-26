/**
 * The codes of the failures of `ssot` (`SSOT_ISSUES`), each with a project that holds its fault.
 *
 * Test design:
 *  - Question 1: does `speckeeper check` find each kind of failure that it claims to find, and tell it by its code? Source: the requirement that
 *    the checks give a result that a machine can judge, and the plan of the verification of the tool itself, which asks for a sample of each
 *    failure in every run of the tests. Method: one small project that is right (sources, tests, results, documents and each role of files); a
 *    sample puts one fault into it and runs the check. Criterion: the code of the sample exactly once, with the place or the name of the fault,
 *    no other code but those that `also` lists with the reason, and the exit code 1.
 *  - Question 2: does the right project pass, so that a code comes from the fault and not from the project? Method: the project with each of the
 *    settings that the samples start from. Criterion: no failure and no exit code.
 *  - Question 3: has each code a sample? Criterion: no code of `SSOT_ISSUES` is without one, so that a new check needs a new row of `SAMPLES`. The two codes that no
 *    command can report yet (PROOF-012 and PROOF-013, which take checked signatures) have their samples in test/review/roles.test.ts.
 *  - Question 4: is the code written before the message, and is the message the same as without it? Criterion: the whole line of two failures,
 *    one with an ID and one without.
 *
 * A failure whose fault can be in several places of the code has a sample for each of them. The Contracts are written here with their IDs only.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';
import { checkSsotInventory } from '../../src/core/ssot-inventory.js';
import { SSOT_ISSUES, type SsotIssueCode } from '../../src/core/ssot-issues.js';
import { loadSsotSpecs } from '../../src/core/ssot-specs.js';
import { evidenceState, writeEvidence, type AuditEvidence, type AuthoredEvidence } from '../../src/review/evidence.js';
import { readStates, stateValue, type RequirementState } from '../../src/review/state.js';
import { loadConfig } from '../../src/utils/config-loader.js';
import { replaceInFile } from '../support/ssot-project.js';

type Item = Record<string, unknown> & { id: string };
type Status = 'passed' | 'failed' | 'skipped';
interface Settings {
  fragments?: { sources?: string[]; tests?: string[] }[];
  files?: { files: string[]; items: string[] }[];
  generated?: { files: string[]; items: string[] }[];
  vendored?: { files: string[]; items: string[] }[];
  testSupport?: { files: string[]; items: string[] }[];
  testData?: { files: string[]; items: string[] }[];
  docs?: string[];
  values?: boolean;
  requireUsecase?: boolean;
  verification?: { level: string };
  coverage?: { mode: string; criteria?: string; evidence?: string };
  results?: (string | object)[];
}

/** The project that a sample changes */
interface Project {
  /** The files that git tracks */
  files: Record<string, string>;
  /** The Instances of each file, bound to the Contract of the file */
  instances: Record<string, Item[]>;
  /** More bindings of ssot.config.yaml, for files of `files` */
  bindings: object[];
  /** The settings `ssot` of the speckeeper config, and its `sources` */
  settings: Settings;
  sources: object[];
  /** The results of the tests: `<file of the tests>`, title and status, in build/results.json */
  results: [string, string, Status][];
  /** Other result files, which git does not track */
  reports: Record<string, string>;
  /** Tracked files that are gone from the folder */
  gone: string[];
  /** The folder is a git repository */
  git: boolean;
  /** The files that are written after the commit of the files of git, by the hash of that commit; without it, nothing is committed */
  afterCommit?: Record<string, (head: string) => string>;
  /** What happens between the files of git and the check: the evidence of the verification, which is made of what is there */
  before?: (directory: string) => Promise<void>;
}

const CONTRACTS: Record<string, string> = {
  'usecase.yaml': 'speckeeper.usecase',
  'fr.yaml': 'speckeeper.functional-requirement',
  'design.yaml': 'speckeeper.design-item',
  'decision.yaml': 'speckeeper.decision',
  'role.yaml': 'speckeeper.role',
};
const SCHEMA = '{"type":"object"}\n';
const lines = (...text: string[]): string => `${text.join('\n')}\n`;

/** The settings with every check on, those with results that tell their commit, those of the trace alone (no coverage, no values, no use cases), and those without the fragments */
const BASES = {
  full: (): Settings => ({ ...BASES.traced(), values: true, requireUsecase: true, coverage: { mode: 'results' } }),
  committed: (): Settings => ({ ...BASES.full(), results: [{ file: 'build/results.json', tests: ['test/**'], testedCommit: 'build/results.commit' }] }),
  traced: (): Settings => ({
    fragments: [{ sources: ['src/**'], tests: ['test/*.test.*'] }],
    files: [{ files: ['deploy/**'], items: ['DS-2'] }, { files: ['embedoc.config.yaml'], items: ['DS-1'] }],
    generated: [{ files: ['gen/**'], items: ['DS-1'] }],
    vendored: [{ files: ['vendor/**'], items: ['DS-1'] }],
    testSupport: [{ files: ['test/support/**'], items: ['DS-1'] }],
    testData: [{ files: ['test/data/**'], items: ['DS-1'] }],
    docs: ['docs/**'],
    results: ['build/results.json'],
  }),
  plain: (): Settings => ({ results: ['build/results.json'] }),
};
type Base = keyof typeof BASES;

const TESTS = 'test/order.test.ts';
const rightProject = (base: Base): Project => ({
  files: {
    '.gitignore': 'node_modules\nbuild\n',
    'src/order.ts': lines(
      '// @implements DS-1, DS-1-1',
      'export function total(amounts: number[]): number {',
      "  if (amounts.length > 10) throw new Error('LimitExceeded');",
      '  return amounts.length;',
      '}',
    ),
    'src/format.ts': lines('// @implements DS-3', 'export const format = (sum: number): string => String(sum);'),
    [TESTS]: lines(
      "import { it } from 'vitest';",
      '',
      'const AMOUNT = 4;',
      '',
      '// @verifies DS-1, DS-1-01, DS-1-1, FR-001-01',
      "it('DS-1 adds the amounts', () => {});",
      '',
      '// @verifies DS-2-01, DS-1',
      "it('DS-2 starts the service', () => {});",
      '',
      '// @verifies DS-3, DS-1',
      "it('DS-3 formats the sum', () => {});",
    ),
    'test/smoke.test.sh': lines('#!/bin/sh', '# @verifies DS-1', 'exit 0'),
    'test/support/tools.ts': lines('export const wait = (): void => {};'),
    'test/data/expected.json': '{}\n',
    'deploy/service.yaml': 'name: orders\n',
    'gen/table.ts': lines('// Code generated by a tool. DO NOT EDIT.', 'export const table = 1;'),
    'gen/contracts.go': lines(
      '// Code generated by ssot-contracts compile-behaviors. DO NOT EDIT.',
      'package contracts',
      '',
      `// ssot-contracts sha256 ${createHash('sha256').update(SCHEMA).digest('hex')} spec/schema.json`,
    ),
    'gen/spec/schema.json': SCHEMA,
    'vendor/lib.js': 'export const lib = 1;\n',
    'embedoc.config.yaml': stringify({ targets: [{ pattern: 'docs/*.md', comment_style: 'html' }] }),
    'docs/guide.md': lines('# Orders', '', '<!--@embedoc:ssot_text id="DS-2"-->', 'The service of the orders.', '<!--@embedoc:end-->'),
  },
  instances: {
    'usecase.yaml': [{ id: 'UC-1' }],
    'fr.yaml': [
      {
        id: 'FR-001',
        satisfiesTargets: ['UC-1'],
        acceptanceCriteria: [
          { id: 'FR-001-01', verificationMethod: 'test' },
          { id: 'FR-001-02', verificationMethod: 'review', evidence: ['docs/guide.md'] },
        ],
      },
    ],
    'design.yaml': [
      {
        id: 'DS-1',
        appliesTo: { languages: ['ts'] },
        derivedFrom: 'requirement',
        satisfiesTargets: ['FR-001'],
        acceptanceCriteria: [{ id: 'DS-1-01', verificationMethod: 'test' }],
        values: [{ subject: 'order.lines', property: 'max', value: 10 }, { subject: 'order', property: 'error', value: 'LimitExceeded' }],
      },
      { id: 'DS-2', statement: 'The service of the orders.', appliesTo: { languages: ['file', 'doc'] }, derivedFrom: 'requirement', satisfiesTargets: ['FR-001'], acceptanceCriteria: [{ id: 'DS-2-01', verificationMethod: 'test' }] },
      { id: 'DS-3', appliesTo: { languages: ['ts'] }, derivedFrom: 'requirement', satisfiesTargets: ['FR-001'] },
    ],
    'decision.yaml': [{ id: 'DS-1-1', appliesTo: { languages: ['ts'] }, refinesTargets: ['DS-1'], values: [{ subject: 'order.lines', property: 'max', value: 10, dialect: 'mysql' }] }],
  },
  bindings: [],
  settings: BASES[base](),
  sources:
    base === 'plain'
      ? [{ type: 'annotation', paths: ['src/*'], relation: 'implements' }, { type: 'annotation', paths: ['test/*.test.*'], relation: 'verifiedBy' }]
      : [],
  results: [[TESTS, 'DS-1 adds the amounts', 'passed'], [TESTS, 'DS-2 starts the service', 'passed'], [TESTS, 'DS-3 formats the sum', 'passed']],
  reports: {},
  gone: [],
  git: true,
  ...(base === 'committed' ? { afterCommit: { 'build/results.commit': (head) => head } } : {}),
});

// The changes that the samples are made of
const item = (p: Project, id: string): Item => {
  const found = Object.values(p.instances).flat().find((each) => each.id === id);
  if (found === undefined) throw new Error(`The project has no item ${id}`);
  return found;
};
const criterion = (p: Project, id: string): Record<string, unknown> => {
  const found = Object.values(p.instances).flat().flatMap((each) => (each.acceptanceCriteria ?? []) as Item[]).find((each) => each.id === id);
  if (found === undefined) throw new Error(`The project has no acceptance criterion ${id}`);
  return found;
};
const edit = (p: Project, path: string, from: string, to: string): void => {
  if (!p.files[path]?.includes(from)) throw new Error(`${path} does not hold: ${from}`);
  p.files[path] = p.files[path].replace(from, to);
};
/** A test, with a result that passed */
const addTest = (p: Project, title: string, annotation: string): void => {
  p.files[TESTS] += `\n${annotation}\nit('${title}', () => {});\n`;
  p.results.push([TESTS, title, 'passed']);
};
/** A second requirement, whose one criterion asks for a test when `method` is so */
const addRequirement = (p: Project, method = 'test'): void =>
  void p.instances['fr.yaml']!.push({ id: 'FR-002', satisfiesTargets: ['UC-1'], acceptanceCriteria: [{ id: 'FR-002-01', verificationMethod: method }] });
/** A role that signs the evidence as an audit */
const addRole = (p: Project): void => void (p.instances['role.yaml'] = [{ id: 'READER', signsAs: 'audit' }]);
/** A design item that satisfies no requirement */
const addIdleDesign = (p: Project): void => void p.instances['design.yaml']!.push({ id: 'DS-9', appliesTo: { languages: ['ts'] }, derivedFrom: 'record' });
/** The sources and the tests are of no glob of fragments, and the tests of a role that asks nothing of each */
const setAside = (p: Project, ...globs: string[]): void => void p.settings.vendored![0]!.files.push(...globs);
/** A test file with a test whose title is not known */
const TITLED_LATER = lines('// @verifies DS-1', 'it(title, () => {});');

interface Sample {
  code: SsotIssueCode;
  /** The fault that the change puts into the right project */
  fault: string;
  /** What the message says of the fault: its place, its name or its ID */
  says: string;
  /** The settings that the sample starts from (default: `full`) */
  base?: Base;
  change: (project: Project) => void;
  /** The other codes that the same fault cannot be without, and why */
  also?: { codes: SsotIssueCode[]; why: string };
}

/** What a project without tests, or without results, lacks besides */
const UNTESTED = { codes: ['COVERAGE-007', 'COVERAGE-009', 'COVERAGE-010'], why: 'each item and criterion that asks for a test has none that passed' } satisfies Sample['also'];
const UNRESULTED = { codes: ['COVERAGE-011', ...UNTESTED.codes], why: 'results that count as none are none to read' } satisfies Sample['also'];
const NO_TEST_OF_FR = { codes: ['REQUIREMENT-002'], why: 'without a test, no test names the requirement' } satisfies Sample['also'];

/** One row for each fault: a new code needs a new row, and so does a new place that reports a code */
/** The hands of a sample of the verification: the folder of the project, and what writes evidence of the state of now */
interface Verified {
  directory: string;
  audit: (result: AuditEvidence['result'], answers?: string[]) => Promise<string>;
  authored: (rest: Partial<Pick<AuthoredEvidence, 'from' | 'reason' | 'basis'>>, target?: string) => Promise<string>;
}
/** The project conforms, with an approved state and results that were taken in it; `change` comes after the approval and before the tests, and `last` after them */
const verified = (p: Project, change: (hands: Verified) => unknown = () => {}, { last = () => {}, level = 'recorded', approve = true }: { last?: (hands: Verified) => unknown; level?: string; approve?: boolean } = {}): void => {
  p.settings.verification = { level };
  p.settings.results = [{ file: 'build/results.json', tests: ['test/**'], testedState: 'build/state.json' }];
  p.results.push(['test/smoke.test.sh', 'exits', 'passed']);
  p.before = async (directory) => {
    const now = async (): Promise<RequirementState> => {
      const config = await loadConfig(undefined, directory);
      const specs = await loadSsotSpecs(directory, config.ssot!);
      const { states } = await readStates(specs, await checkSsotInventory(specs, directory, config.ssot!, config.configFile), { rootDir: directory, settings: config.ssot! });
      return [...states.values()][0]!;
    };
    const common = async (target = 'FR-001') => ({ target, state: evidenceState(await now()), tool: '1.0.0', recordedAt: '2026-01-02T03:04:05.000Z' });
    const dir = join(directory, 'review/evidence');
    const hands: Verified = {
      directory,
      audit: async (result, answers = []) => writeEvidence(dir, { kind: 'audit', ...(await common()), result, answers }),
      authored: async (rest, target) => writeEvidence(dir, { kind: 'authored', ...(await common(target)), from: [], ...rest }),
    };
    if (approve) await hands.audit('approved');
    await change(hands);
    const state = await now();
    mkdirSync(join(directory, 'build'), { recursive: true });
    writeFileSync(join(directory, 'build/state.json'), JSON.stringify({ verification: { blocks: [], requirements: [{ id: state.target, state: { test: stateValue(state, 'test') }, blocks: [] }] } }));
    await last(hands);
  };
};
/** The name of an evidence file that is not there */
const GONE = `authored-${'0'.repeat(16)}-${'0'.repeat(64)}.yaml`;

const SAMPLES: Sample[] = [
  // The tracked files and their roles
  {
    code: 'SOURCE-001', fault: 'a folder that is no git repository, for the roles of files', says: 'cannot be listed in /', base: 'plain',
    change: (p) => { p.git = false; p.settings.vendored = [{ files: ['vendor/**'], items: ['DS-1'] }]; },
  },
  {
    code: 'SOURCE-001', fault: 'a folder that is no git repository, for the documents', says: 'cannot be listed in /', base: 'plain',
    change: (p) => { p.git = false; p.settings.docs = ['docs/**']; },
    also: { codes: ['DOCUMENT-003'], why: 'without the list of the files, docs selects none' },
  },
  {
    code: 'SOURCE-001', fault: 'a folder that is no git repository, for the evidence', says: 'cannot be listed for the evidence', base: 'plain',
    change: (p) => { p.git = false; p.settings.coverage = { mode: 'markers' }; },
    also: { codes: ['INSTANCE-003', 'COVERAGE-002', 'COVERAGE-003', ...UNTESTED.codes], why: 'the evidence is in no list, and the coverage without fragments has nothing to count' },
  },
  { code: 'SOURCE-002', fault: 'a generated file that is tracked and gone', says: '(gen/table.ts:1)', change: (p) => p.gone.push('gen/table.ts') },
  { code: 'SOURCE-003', fault: 'a script outside every glob', says: '(scripts/run.sh:1)', change: (p) => { p.files['scripts/run.sh'] = 'exit 0\n'; } },
  { code: 'SOURCE-003', fault: 'a source of a language that is not read outside every glob', says: 'is of no fragment language: put it in', change: (p) => { p.files['scripts/run.rb'] = 'exit 0\n'; } },
  { code: 'SOURCE-004', fault: 'a generated file in a glob of vendored', says: '(gen/table.ts:1)', change: (p) => setAside(p, 'gen/table.ts') },
  { code: 'SOURCE-005', fault: 'a text in the globs of sources', says: '(src/notes.txt:1)', change: (p) => { p.files['src/notes.txt'] = 'Notes.\n'; } },
  { code: 'SOURCE-006', fault: 'a TypeScript file in the globs of files', says: '(deploy/run.ts:1)', change: (p) => { p.files['deploy/run.ts'] = 'export {};\n'; } },
  { code: 'SOURCE-007', fault: 'a source that TypeScript cannot read', says: '(src/broken.ts:1)', change: (p) => { p.files['src/broken.ts'] = 'const total = (a: number) => a +;\n'; } },
  { code: 'SOURCE-008', fault: 'a glob of vendored that selects nothing', says: 'nothing/**', change: (p) => setAside(p, 'nothing/**') },
  { code: 'SOURCE-009', fault: 'a glob of `!` that takes out nothing', says: '!vendor/none.js', change: (p) => setAside(p, '!vendor/none.js') },
  { code: 'SOURCE-010', fault: 'a line of vendored without an ID', says: 'vendored[0]', change: (p) => { p.settings.vendored![0]!.items = []; } },
  { code: 'SOURCE-011', fault: 'a line of vendored with an ID of no Instance', says: 'vendored[0] names the ID "DS-404"', change: (p) => p.settings.vendored![0]!.items.push('DS-404') },
  { code: 'SOURCE-012', fault: 'a generated file changed by hand', says: '(gen/spec/schema.json:1)', change: (p) => edit(p, 'gen/spec/schema.json', 'object', 'string') },
  { code: 'SOURCE-013', fault: 'a file of generated without the mark', says: '(gen/table.ts:1)', change: (p) => edit(p, 'gen/table.ts', 'DO NOT EDIT', 'Edit it') },

  // The annotations
  { code: 'ANNOTATION-001', fault: 'a fragment that names an unknown ID', says: '"DS-404" (src/format.ts:1)', change: (p) => edit(p, 'src/format.ts', 'DS-3', 'DS-3, DS-404') },
  { code: 'ANNOTATION-001', fault: 'a document that names an unknown ID', says: '"DS-404" (docs/guide.md:6)', change: (p) => { p.files['docs/guide.md'] += '<!-- @implements DS-404 -->\n'; } },
  { code: 'ANNOTATION-001', fault: 'a source without fragments that names an unknown ID', says: '"DS-404" (src/format.ts:1)', base: 'plain', change: (p) => edit(p, 'src/format.ts', 'DS-3', 'DS-3, DS-404') },
  { code: 'ANNOTATION-002', fault: 'a word in the list of a fragment', says: '"(see)"', change: (p) => edit(p, 'src/format.ts', 'DS-3', 'DS-3 (see)') },
  { code: 'ANNOTATION-002', fault: 'a word in the list at the head of a script of tests', says: '"(see)"', change: (p) => edit(p, 'test/smoke.test.sh', 'DS-1\n', 'DS-1 (see)\n\n') },
  { code: 'ANNOTATION-002', fault: 'a word in the list at the head of a file of files', says: '"(see)"', change: (p) => { p.files['deploy/service.yaml'] = '# @implements DS-2 (see)\nname: orders\n'; } },
  { code: 'ANNOTATION-003', fault: '@implements of a use case', says: 'names "UC-1", an item of', change: (p) => edit(p, 'src/format.ts', 'DS-3', 'DS-3, UC-1') },
  { code: 'ANNOTATION-003', fault: '@implements of an acceptance criterion', says: 'names "DS-1-01", an acceptance criterion', change: (p) => edit(p, 'src/format.ts', 'DS-3', 'DS-3, DS-1-01') },
  { code: 'ANNOTATION-004', fault: '@verifies of a use case', says: 'names "UC-1"', change: (p) => edit(p, TESTS, '@verifies DS-3', '@verifies UC-1, DS-3') },
  { code: 'ANNOTATION-005', fault: 'an annotation in JSDoc', says: '(src/format.ts:1)', change: (p) => { p.files['src/format.ts'] = `/** @implements DS-1 */\n${p.files['src/format.ts']}`; } },
  { code: 'ANNOTATION-006', fault: '@verifies at the head of a file with tests', says: `(${TESTS}:1)`, change: (p) => { p.files[TESTS] = `// @verifies DS-1\n\n${p.files[TESTS]}`; } },
  { code: 'ANNOTATION-007', fault: 'a function without @implements', says: '"parse" has no @implements', change: (p) => { p.files['src/format.ts'] += '\nexport function parse(): void {}\n'; } },
  { code: 'ANNOTATION-008', fault: 'a test without @verifies', says: '"parses" has no @verifies', change: (p) => addTest(p, 'parses', '// a test of no item') },
  { code: 'ANNOTATION-009', fault: 'a helper in a test file whose tests name no ID', says: '"HELPER"', change: (p) => { p.files['test/helper.test.ts'] = 'export const HELPER = 1;\n'; } },
  {
    code: 'ANNOTATION-010', fault: 'sources that hold imports only', says: 'No implementation fragment was seen', base: 'traced',
    change: (p) => { for (const path of ['src/order.ts', 'src/format.ts']) p.files[path] = "export * from './setup.js';\n"; },
  },
  {
    code: 'ANNOTATION-011', fault: 'test files that hold imports only', says: 'No test fragment was seen', base: 'traced',
    change: (p) => { p.files[TESTS] = "export * from './setup.js';\n"; delete p.files['test/smoke.test.sh']; },
    also: NO_TEST_OF_FR,
  },
  {
    code: 'ANNOTATION-012', fault: 'no source in the globs of fragments, beside a file of files with an annotation', says: 'No annotated fragment was seen', base: 'traced',
    change: (p) => { p.settings.fragments = []; setAside(p, 'src/**', 'test/*.test.*'); p.files['deploy/service.yaml'] = '# @implements DS-2\nname: orders\n'; },
    also: NO_TEST_OF_FR,
  },
  {
    code: 'ANNOTATION-013', fault: 'no source in the globs of fragments, and no annotation anywhere', says: 'No ID in an annotation was seen', base: 'traced',
    change: (p) => { p.settings.fragments = []; setAside(p, 'src/**', 'test/*.test.*'); },
    also: { codes: ['ANNOTATION-012', ...NO_TEST_OF_FR.codes], why: 'an annotated fragment would name an ID; and without a test, no test names the requirement' },
  },

  // What reaches no requirement
  { code: 'REACH-001', fault: 'a fragment of a design item that satisfies no requirement', says: '"format" reaches', change: (p) => { item(p, 'DS-3').satisfiesTargets = []; } },
  { code: 'REACH-001', fault: 'a file of files of a design item that satisfies no requirement', says: '(deploy/service.yaml:1)', change: (p) => { item(p, 'DS-2').satisfiesTargets = []; } },
  { code: 'REACH-002', fault: 'a file of files of a use case', says: '(UC-1) (deploy/service.yaml:1)', base: 'traced', change: (p) => { p.settings.files![0]!.items = ['UC-1']; } },
  { code: 'REACH-003', fault: 'a test of a design item that satisfies no requirement', says: '"DS-9 waits" verifies', base: 'traced', change: (p) => { addIdleDesign(p); addTest(p, 'DS-9 waits', '// @verifies DS-9'); } },
  { code: 'REACH-004', fault: 'helpers of testSupport of a use case', says: '(UC-1) (test/support/tools.ts:1)', change: (p) => { p.settings.testSupport![0]!.items = ['UC-1']; } },
  {
    code: 'REACH-004', fault: 'a file of testSupport that is not read, of a use case', says: '(UC-1) (bench/run.rb:1)',
    change: (p) => { p.files['bench/run.rb'] = 'exit 0\n'; p.settings.testSupport!.push({ files: ['bench/**'], items: ['UC-1'] }); },
  },
  {
    code: 'REACH-005', fault: 'a generated file of a use case', says: '(UC-1) (gen2/list.ts:1)',
    change: (p) => { p.files['gen2/list.ts'] = p.files['gen/table.ts']!; p.settings.generated!.push({ files: ['gen2/**'], items: ['UC-1'] }); },
  },
  { code: 'REACH-006', fault: 'a line of vendored of a use case', says: 'vendored[0]', change: (p) => { p.settings.vendored![0]!.items = ['UC-1']; } },
  { code: 'REACH-006', fault: 'a line of testData of a use case', says: 'testData[0]', change: (p) => { p.settings.testData![0]!.items = ['UC-1']; } },
  {
    code: 'REACH-007', fault: 'a fragment of a decision whose design item is not there', says: '"round" implements items that reach no requirement (DS-9-1) (src/format.ts:5)', base: 'traced',
    change: (p) => { p.instances['decision.yaml']!.push({ id: 'DS-9-1', appliesTo: { languages: ['ts'] }, refinesTargets: ['DS-9'] }); p.files['src/format.ts'] += '\n// @implements DS-9-1\nexport const round = Math.round;\n'; },
  },

  // The Instances
  { code: 'INSTANCE-001', fault: 'a use case with the ID of an acceptance criterion', says: 'The ID "FR-001-02" is held by 2 items', change: (p) => p.instances['usecase.yaml']!.push({ id: 'FR-001-02' }) },
  { code: 'INSTANCE-001', fault: 'the same, without the fragments', says: 'The ID "FR-001-02" is held by 2 items', base: 'plain', change: (p) => p.instances['usecase.yaml']!.push({ id: 'FR-001-02' }) },
  { code: 'INSTANCE-002', fault: 'evidence that is the requirement itself', says: 'The evidence "FR-001"', change: (p) => { criterion(p, 'FR-001-02').evidence = ['FR-001']; } },
  { code: 'INSTANCE-003', fault: 'evidence that is no file', says: 'The evidence "docs/none.md"', change: (p) => { criterion(p, 'FR-001-02').evidence = ['docs/none.md']; } },
  { code: 'INSTANCE-004', fault: 'a requirement without a use case', says: '(fr.yaml)', change: (p) => { item(p, 'FR-001').satisfiesTargets = []; } },
  {
    code: 'INSTANCE-005', fault: 'requireUsecase without a requirement', says: 'No requirement was seen', base: 'plain',
    change: (p) => { p.settings = { requireUsecase: true }; p.sources = []; delete p.instances['fr.yaml']; },
  },
  { code: 'INSTANCE-006', fault: 'a derived requirement without its rationale', says: '[FR-001]', change: (p) => { Object.assign(item(p, 'FR-001'), { derived: true, satisfiesTargets: [] }); } },
  { code: 'INSTANCE-006', fault: 'a derived requirement with a blank rationale and no use case', says: '[FR-001]', change: (p) => { Object.assign(item(p, 'FR-001'), { derived: true, derivedRationale: ' ', satisfiesTargets: [] }); } },
  { code: 'INSTANCE-007', fault: 'a requirement that accepts input with normal criteria only', says: '[FR-001]', change: (p) => { item(p, 'FR-001').acceptsInput = true; criterion(p, 'FR-001-01').kind = 'normal'; } },
  { code: 'INSTANCE-007', fault: 'the same, without the fragments', says: '[FR-001]', base: 'plain', change: (p) => { item(p, 'FR-001').acceptsInput = true; } },
  {
    code: 'INSTANCE-008', fault: 'a design item that excludes another one of the same language', says: 'DS-3 (design.yaml) and DS-1 (design.yaml) exclude each other, and both are in force in ts',
    change: (p) => { item(p, 'DS-3').excludesTargets = ['DS-1']; },
  },
  { code: 'INSTANCE-008', fault: 'two confirmed requirements that exclude each other, without the fragments', says: '[FR-001]', base: 'plain', change: (p) => { addRequirement(p, 'review'); edit(p, 'src/format.ts', 'DS-3', 'DS-3, FR-002'); item(p, 'FR-001').excludesTargets = ['FR-002']; } },
  {
    code: 'INSTANCE-009', fault: 'a contradiction of two requirements without its resolution', says: 'FR-001 (fr.yaml) and FR-002 (fr.yaml) were found to contradict each other, and no resolution is recorded: The limits differ.', base: 'plain',
    change: (p) => { addRequirement(p, 'review'); edit(p, 'src/format.ts', 'DS-3', 'DS-3, FR-002'); item(p, 'FR-001').relationFindings = [{ target: 'FR-002', finding: 'contradiction', note: 'The limits differ.' }]; },
  },

  // The requirements
  { code: 'REQUIREMENT-001', fault: 'a requirement with a test only', says: '[FR-002]', base: 'traced', change: (p) => { addRequirement(p); edit(p, TESTS, '@verifies DS-3', '@verifies FR-002, DS-3'); } },
  { code: 'REQUIREMENT-001', fault: 'the same, without the fragments', says: '[FR-002]', base: 'plain', change: (p) => { addRequirement(p); addTest(p, 'FR-002 parses', '// @verifies FR-002'); } },
  { code: 'REQUIREMENT-002', fault: 'a requirement with an implementation only', says: '[FR-002]', base: 'traced', change: (p) => { addRequirement(p); edit(p, 'src/format.ts', 'DS-3', 'DS-3, FR-002'); } },
  { code: 'REQUIREMENT-002', fault: 'the same, without the fragments', says: '[FR-002]', base: 'plain', change: (p) => { addRequirement(p); edit(p, 'src/format.ts', 'DS-3', 'DS-3, FR-002'); } },
  { code: 'REQUIREMENT-003', fault: 'a failed result that names the requirement by its design item', says: '[FR-001]', base: 'plain', change: (p) => { p.results[2]![2] = 'failed'; } },
  { code: 'REQUIREMENT-004', fault: 'results that name no requirement', says: '[FR-001]', base: 'plain', change: (p) => { p.results = [[TESTS, 'adds', 'passed']]; } },
  { code: 'REQUIREMENT-004', fault: 'results that tie to no test', says: '[FR-001]', base: 'traced', change: (p) => { p.results = [[TESTS, 'adds', 'passed']]; } },

  // The coverage by language
  { code: 'COVERAGE-001', fault: 'a mode that is not known', says: '"all"', change: (p) => { p.settings.coverage!.mode = 'all'; } },
  {
    code: 'COVERAGE-002', fault: 'the coverage of a project without sources and without items', says: 'No implementation fragment was seen for the coverage', base: 'plain',
    change: (p) => { p.settings = { coverage: { mode: 'markers' } }; p.sources = []; for (const file of ['fr.yaml', 'design.yaml', 'decision.yaml']) delete p.instances[file]; },
  },
  {
    code: 'COVERAGE-003', fault: 'the coverage of a project without tests', says: 'No test fragment was seen for the coverage',
    change: (p) => { p.settings.coverage!.mode = 'markers'; delete p.settings.fragments![0]!.tests; setAside(p, 'test/*.test.*'); },
    also: UNTESTED,
  },
  {
    code: 'COVERAGE-004', fault: 'criteria that name no method', says: 'No acceptance criterion verified by test was seen',
    change: (p) => { for (const id of ['FR-001-01', 'DS-1-01', 'DS-2-01']) delete criterion(p, id).verificationMethod; },
  },
  {
    code: 'COVERAGE-005', fault: 'a binding of decisions that selects none', says: 'No decision was seen for the coverage',
    change: (p) => {
      delete p.instances['decision.yaml'];
      p.files['decision.yaml'] = 'items: []\n';
      p.bindings.push({ files: ['decision.yaml'], contract: 'speckeeper.decision@1.0.0', select: '/items/*' });
      edit(p, 'src/order.ts', ', DS-1-1', '');
      edit(p, TESTS, ' DS-1-1,', '');
    },
  },
  { code: 'COVERAGE-006', fault: 'a design item without a language', says: '[DS-3]', change: (p) => { delete item(p, 'DS-3').appliesTo; } },
  { code: 'COVERAGE-006', fault: 'a requirement that nothing implements', says: '[FR-002]', change: (p) => addRequirement(p, 'review') },
  { code: 'COVERAGE-007', fault: 'a design item without an implementation', says: '[DS-3] COVERAGE-007 The design item is not covered in ts: no implementation fragment', change: (p) => edit(p, 'src/format.ts', 'DS-3', 'DS-1') },
  { code: 'COVERAGE-007', fault: 'a design item without a test', says: '[DS-3] COVERAGE-007 The design item is not covered in ts: no test', change: (p) => edit(p, TESTS, '@verifies DS-3, ', '@verifies ') },
  { code: 'COVERAGE-007', fault: 'a design item without a result of its test', says: '[DS-3] COVERAGE-007 The design item is not covered in ts: no passing test', change: (p) => void p.results.pop() },
  { code: 'COVERAGE-007', fault: 'a decision without an implementation', says: '[DS-1-1]', change: (p) => edit(p, 'src/order.ts', ', DS-1-1', '') },
  { code: 'COVERAGE-007', fault: 'a design item of a file that no file names', says: '[DS-4] COVERAGE-007 The design item is not covered in file', change: (p) => p.instances['design.yaml']!.push({ id: 'DS-4', appliesTo: { languages: ['file'] }, satisfiesTargets: [] }) },
  {
    code: 'COVERAGE-008', fault: 'a design item without a language that has a criterion', says: '[DS-2-01]', change: (p) => { delete item(p, 'DS-2').appliesTo; },
    also: { codes: ['COVERAGE-006'], why: 'the item of the criterion applies to no language either' },
  },
  { code: 'COVERAGE-009', fault: 'a criterion that no test names', says: '[DS-1-01] COVERAGE-009 The acceptance criterion verified by test is not covered in ts: no test', change: (p) => edit(p, TESTS, ' DS-1-01,', '') },
  {
    code: 'COVERAGE-009', fault: 'a criterion whose test has no result', says: '[DS-1-01] COVERAGE-009 The acceptance criterion verified by test is not covered in ts: no passing test',
    change: (p) => { edit(p, TESTS, ' DS-1-01,', ''); addTest(p, 'adds none', '// @verifies DS-1-01'); p.results.pop(); },
  },
  { code: 'COVERAGE-010', fault: 'a criterion of a design item of files that no test names', says: '[DS-2-01] COVERAGE-010 The acceptance criterion verified by test has no test', change: (p) => edit(p, TESTS, 'DS-2-01, ', '') },
  { code: 'COVERAGE-011', fault: 'the mode results without results', says: 'has no test result file to read', change: (p) => { p.settings.results = []; }, also: UNTESTED },
  { code: 'COVERAGE-012', fault: 'a result file without a result', says: 'No test result was seen', change: (p) => { p.results = []; }, also: UNTESTED },
  { code: 'COVERAGE-013', fault: 'results of other tests only', says: 'No test result ties to a test fragment', change: (p) => { p.results = [[TESTS, 'adds', 'passed']]; }, also: UNTESTED },
  { code: 'COVERAGE-014', fault: 'a criterion verified by review without a record', says: '[FR-001-02]', change: (p) => { p.settings.coverage!.evidence = 'error'; delete criterion(p, 'FR-001-02').evidence; } },
  {
    code: 'COVERAGE-014', fault: 'a criterion of two methods that has the record of one only', says: 'of its verification by analysis',
    change: (p) => {
      p.settings.coverage!.evidence = 'error';
      const { id } = criterion(p, 'FR-001-02');
      (item(p, 'FR-001').acceptanceCriteria as object[])[1] = { id, verificationMethods: { all: [{ method: 'inspection', evidence: ['docs/guide.md'] }, { method: 'analysis' }] } };
    },
  },

  // The results
  { code: 'RESULT-001', fault: 'a pattern of results that matches nothing', says: 'build/none.xml', change: (p) => p.settings.results!.push('build/none.xml') },
  { code: 'RESULT-002', fault: 'a result file that is no report', says: 'build/broken.json', change: (p) => { p.reports['build/broken.json'] = 'no report'; p.settings.results!.push('build/broken.json'); } },
  { code: 'RESULT-003', fault: 'a failed test', says: `it verifies DS-3, DS-1 (${TESTS}:12)`, change: (p) => { p.results[2]![2] = 'failed'; } },
  { code: 'RESULT-003', fault: 'a skipped test', says: `it verifies DS-3, DS-1 (${TESTS}:12)`, change: (p) => { p.results[2]![2] = 'skipped'; } },
  { code: 'RESULT-003', fault: 'a failed test, without the coverage', says: `it verifies DS-3, DS-1 (${TESTS}:12)`, base: 'traced', change: (p) => { p.results[2]![2] = 'failed'; } },
  { code: 'RESULT-004', fault: 'two tests of one title', says: '"twice"', change: (p) => { addTest(p, 'twice', '// @verifies DS-1'); addTest(p, 'twice', '// @verifies DS-1'); p.results.pop(); } },
  { code: 'RESULT-005', fault: 'a call of shared tests beside a test whose title is not known', says: 'of the call "suite"', change: (p) => { p.files['test/shared.test.ts'] = `// @verifies DS-1\nsuite(make);\n\n${TITLED_LATER}`; } },
  { code: 'RESULT-005', fault: 'an it.each of values only beside a test whose title is not known', says: 'of the test "%s"', change: (p) => { p.files['test/each.test.ts'] = `// @verifies DS-1\nit.each([])('%s', () => {});\n\n${TITLED_LATER}`; } },
  { code: 'RESULT-006', fault: 'a skipped result beside a test whose title is not known', says: 'The skipped result "later" (build/results.json)', change: (p) => { p.files['test/later.test.ts'] = TITLED_LATER; p.results.push(['test/later.test.ts', 'later', 'skipped']); } },
  {
    code: 'RESULT-006', fault: 'a skipped result beside a loop of tests with @verifies', says: `for (const n of [1]) it(\`case \${n}\`, () => {}); (${TESTS}:15)`,
    change: (p) => { p.files[TESTS] += '\n// @verifies DS-1\nfor (const n of [1]) it(`case ${n}`, () => {});\n'; p.results.push([TESTS, 'case 1', 'skipped']); },
  },
  { code: 'RESULT-007', fault: 'a failed result of a test that is in no glob', says: '1 failed result ties to no test (build/results.json): "adds" (other/a.test.ts)', change: (p) => void p.results.push(['other/a.test.ts', 'adds', 'failed']) },
  { code: 'RESULT-007', fault: 'a failed result beside a test whose title is not known', says: 'may be of a test whose title is not known: title (test/later.test.ts:2)', change: (p) => { p.files['test/later.test.ts'] = TITLED_LATER; p.results.push(['test/later.test.ts', 'later', 'failed']); } },
  { code: 'RESULT-007', fault: 'a failed result, without the coverage', says: '"adds" (other/a.test.ts)', base: 'traced', change: (p) => void p.results.push(['other/a.test.ts', 'adds', 'failed']) },
  {
    code: 'RESULT-007', fault: 'a test file that could not be loaded, in which no test is known', says: '(Cannot find module x)',
    change: (p) => { p.reports['build/more.json'] = JSON.stringify({ testResults: [{ name: 'other/a.test.ts', status: 'failed', message: 'Cannot find module x', assertionResults: [] }] }); p.settings.results!.push('build/more.json'); },
  },
  { code: 'RESULT-008', fault: 'the results of another commit', says: 'are of the commit aaaaaaaaaaaa (build/results.commit)', base: 'committed', change: (p) => { p.afterCommit!['build/results.commit'] = () => 'a'.repeat(40); }, also: UNRESULTED },
  {
    code: 'RESULT-008', fault: 'the results of another artifact', says: 'are of an artifact with the sha256 aaaaaaaaaaaa (build/results.sha256)',
    change: (p) => {
      p.settings.results = [{ file: 'build/results.json', tests: ['test/**'], testedArtifact: { sha256: 'build/results.sha256', file: 'build/app.bin' } }];
      Object.assign(p.reports, { 'build/results.sha256': 'a'.repeat(64), 'build/app.bin': 'x' });
    },
    also: UNRESULTED,
  },
  { code: 'RESULT-009', fault: 'results without the file that tells their commit', says: '(build/results.commit cannot be read)', base: 'committed', change: (p) => { p.afterCommit = {}; }, also: UNRESULTED },
  { code: 'RESULT-010', fault: 'a change after the commit', says: '(src/more.txt)', base: 'committed', change: (p) => { p.afterCommit!['src/more.txt'] = () => 'x'; }, also: UNRESULTED },

  // The values
  { code: 'VALUES-001', fault: 'items without values', says: 'No value', change: (p) => { for (const id of ['DS-1', 'DS-1-1']) delete item(p, id).values; } },
  { code: 'VALUES-002', fault: 'a decision with another value than its design item', says: 'is 10 in DS-1', change: (p) => { (item(p, 'DS-1-1').values as { value: unknown }[])[0]!.value = 20; } },
  { code: 'VALUES-003', fault: 'another name of the error in the code', says: '"LimitExceeded" of DS-1', change: (p) => edit(p, 'src/order.ts', 'LimitExceeded', 'TooMany') },
  { code: 'VALUES-004', fault: 'a limit changed in the code alone', says: '[DS-1] VALUES-004 The max of order.lines is 10 in DS-1 (design.yaml), and no code of ts', change: (p) => { (item(p, 'DS-1').values as { inCode?: boolean }[])[0]!.inCode = true; edit(p, 'src/order.ts', '> 10', '> 20'); } },
  { code: 'VALUES-005', fault: 'inCode of a value of files', says: '[DS-1] VALUES-005 The max of order.lines in DS-1 (design.yaml) has inCode', change: (p) => { Object.assign((item(p, 'DS-1').values as object[])[0]!, { inCode: true, language: 'file' }); } },

  // The verification of the requirements by their evidence
  {
    code: 'PROOF-001', fault: 'results of a state before the last change of the code', says: 'build/state.json', base: 'traced',
    change: (p) => verified(p, () => {}, { last: async ({ directory, audit }) => { writeFileSync(join(directory, 'src/format.ts'), lines('// @implements DS-3', "export const format = (sum: number): string => `${sum}`;")); await audit('approved'); } }),
  },
  { code: 'PROOF-002', fault: 'a requirement without an audit', says: '[FR-001] PROOF-002 The requirement awaits an audit, and none has approved it', change: (p) => verified(p, () => {}, { approve: false }) },
  {
    code: 'PROOF-002', fault: 'a block of code that changed after the audit', says: 'changed src/format.ts#format (DS-3) (src/format.ts:2)',
    change: (p) => verified(p, ({ directory }) => writeFileSync(join(directory, 'src/format.ts'), lines('// @implements DS-3', "export const format = (sum: number): string => `${sum}`;"))),
  },
  { code: 'PROOF-002', fault: 'an audit without the signature that the level asks for', says: 'has no signature that is checked, and the level signed asks for one', change: (p) => verified(p, () => {}, { level: 'signed' }) },
  { code: 'PROOF-003', fault: 'a file that the tests read, which changed after the audit', says: 'data changed since the approved state', change: (p) => verified(p, ({ directory }) => writeFileSync(join(directory, 'test/data/expected.json'), '[]\n')) },
  { code: 'PROOF-004', fault: 'a returned audit after the approval', says: 'no approval answers it: review/evidence/FR-001/audit-', change: (p) => verified(p, ({ audit }) => audit('returned')) },
  { code: 'PROOF-005', fault: 'no evidence of who made it, at the level audited', says: '[FR-001] PROOF-005', change: (p) => verified(p, () => {}, { level: 'audited' }), also: { codes: ['PROOF-002'], why: 'no signature is checked, so the audit does not count either' } },
  {
    code: 'PROOF-006', fault: 'a changed requirement whose new text is approved', says: 'the reason and the basis of FR-001 FR-001-01',
    change: (p) => verified(p, async ({ directory, audit }) => { replaceInFile(directory, 'fr.yaml', 'verificationMethod: test', 'verificationMethod: test\n    description: Another.'); await audit('approved'); }),
  },
  { code: 'PROOF-007', fault: 'evidence of a requirement that is gone', says: '[FR-404] PROOF-007 The requirement was removed', change: (p) => verified(p, ({ authored }) => authored({}, 'FR-404')) },
  { code: 'PROOF-008', fault: 'an evidence made of one that is not there', says: `names in from what is not there: ${GONE} (review/evidence/FR-001/authored-`, change: (p) => verified(p, ({ authored }) => authored({ from: [GONE] })) },
  { code: 'PROOF-008', fault: 'an audit that answers what is not there', says: `names in answers what is not there: ${GONE} (review/evidence/FR-001/audit-`, change: (p) => verified(p, ({ audit }) => audit('approved', [GONE])) },
  { code: 'PROOF-009', fault: 'a file that is none that was written', says: `its content is not that of its name (review/evidence/FR-001/${GONE})`, change: (p) => verified(p, ({ directory }) => writeFileSync(join(directory, 'review/evidence/FR-001', GONE), 'kind: audit\n')) },
  { code: 'PROOF-010', fault: 'a level of strictness that the settings do not have', says: 'names the level "strict" in rigor, which is not one of ssot.rigor (none) (fr.yaml)', change: (p) => { item(p, 'FR-001').rigor = 'strict'; verified(p); } },
  {
    code: 'PROOF-011', fault: 'the setting without code to read', says: 'No code was read for the verification', base: 'plain', change: (p) => { p.settings.verification = { level: 'recorded' }; },
    also: { codes: ['PROOF-001', 'PROOF-002'], why: 'nothing tells of what state the results are, and there is no evidence either' },
  },
  { code: 'PROOF-014', fault: 'a role that signs, without the setting of the verification', says: 'is to be signed (signsAs of READER)', change: (p) => addRole(p) },

  // The documents
  { code: 'DOCUMENT-001', fault: 'a document that is tracked and gone', says: '(docs/guide.md:1)', base: 'traced', change: (p) => p.gone.push('docs/guide.md') },
  { code: 'DOCUMENT-002', fault: 'a line written by hand', says: '(docs/guide.md:6): By hand.', change: (p) => { p.files['docs/guide.md'] += 'By hand.\n'; } },
  { code: 'DOCUMENT-003', fault: 'a glob of docs that selects nothing', says: 'guides/**', base: 'traced', change: (p) => { p.settings.docs = ['guides/**']; } },
  { code: 'DOCUMENT-004', fault: 'a comment style that embedoc does not have', says: '"lisp"', change: (p) => edit(p, 'embedoc.config.yaml', 'html', 'lisp') },
  { code: 'DOCUMENT-005', fault: 'a statement changed after the build of the documents', says: '[DS-2] DOCUMENT-005 The text of the ssot_text block is not the one of the SSOT (docs/guide.md:3)', change: (p) => { item(p, 'DS-2').statement = 'The service of the bills.'; } },
  { code: 'DOCUMENT-006', fault: 'a block of an ID that no Instance has', says: '(docs/guide.md:7): no Instance has the ID DS-404', change: (p) => { p.files['docs/guide.md'] += '\n<!--@embedoc:ssot_text id="DS-404"-->\nGone.\n<!--@embedoc:end-->\n'; } },
  { code: 'DOCUMENT-006', fault: 'a block of a field that is not there', says: 'the field title of DS-2 is missing', change: (p) => edit(p, 'docs/guide.md', 'id="DS-2"', 'id="DS-2" field="title"') },
];

// @verifies TRACE-24-01, TRACE-24-02, TRACE-24-03, NFR-002-01
describe('check: each kind of failure of ssot, by its code', { timeout: 60_000 }, () => {
  let directory: string;
  let output: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  /** The failures of the check of a project: each line with its code (undefined for a line without one) */
  const failuresOf = async (p: Project): Promise<{ code?: string; line: string }[]> => {
    for (const contract of Object.values(CONTRACTS)) {
      write(`node_modules/local/${contract}.contract.yaml`, stringify({ id: contract, version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    }
    const instances = [...Object.keys(p.instances).map((file) => ({ files: [file], contract: `${CONTRACTS[file]!}@1.0.0` })), ...p.bindings];
    write('ssot.config.yaml', stringify({ contracts: ['node_modules/local'], instances }));
    for (const [file, items] of Object.entries(p.instances)) write(file, items.map((each) => stringify(each)).join('---\n'));
    write('speckeeper.config.yaml', stringify({ ssot: p.settings, sources: p.sources }));
    for (const [path, content] of Object.entries(p.files)) write(path, content);
    const assertionResults = (file: string) => p.results.flatMap(([of, title, status]) => (of === file ? [{ ancestorTitles: [], title, fullName: title, status }] : []));
    const files = [...new Set(p.results.map(([file]) => file))];
    write('build/results.json', JSON.stringify({ testResults: files.map((file) => ({ name: join(directory, file), status: 'passed', assertionResults: assertionResults(file) })) }));
    for (const [path, content] of Object.entries(p.reports)) write(path, content);
    if (p.git) {
      execFileSync('git', ['init', '-q'], { cwd: directory });
      execFileSync('git', ['add', '-A'], { cwd: directory, stdio: 'ignore' });
    }
    if (p.afterCommit !== undefined) {
      execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'x'], { cwd: directory });
      const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: directory, encoding: 'utf-8' }).trim();
      for (const [path, content] of Object.entries(p.afterCommit)) write(path, content(head));
    }
    for (const path of p.gone) rmSync(join(directory, path));
    await p.before?.(directory);
    await checkCommand(undefined, {});
    return output.join('\n').split('\n').filter((line) => /[✗⚠]|Check failed/.test(line)).map((line) => ({ code: /^ {2}✗ (?:\[[^\]]+\] )?([A-Z]+-\d{3}) /.exec(line)?.[1], line: line.trim() }));
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-issues-'));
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

  it.each(Object.keys(BASES) as Base[])('passes the right project with the settings %s', async (base) => {
    expect(await failuresOf(rightProject(base))).toEqual([]);
    expect(output.join('\n')).toContain('Requirements: 1, implemented: 1, tested: 1, discrepancies: 0');
    expect(process.exitCode).toBeUndefined();
  });

  it('has a sample for each code', () => {
    const sampled = new Set<string>([...SAMPLES.map(({ code }) => code), 'PROOF-012', 'PROOF-013']);
    expect(Object.keys(SSOT_ISSUES).filter((code) => !sampled.has(code))).toEqual([]);
  });

  it.each(SAMPLES.map((sample) => [sample.code, sample.fault, sample] as const))('%s: fails for %s', async (code, _, { says, base, change, also }) => {
    const project = rightProject(base ?? 'full');
    change(project);
    const failures = await failuresOf(project);
    const others = failures.filter((failure) => failure.code !== code);
    expect(failures.filter((failure) => failure.code === code).map(({ line }) => line)).toEqual([expect.stringContaining(says)]);
    // the others are those that the fault cannot be without, and each of them is there
    expect([...new Set(others.map((failure) => failure.code ?? failure.line))].sort()).toEqual([...(also?.codes ?? [])].sort());
    expect(process.exitCode).toBe(1);
  });

  it('writes the code before the message, after the ID that the failure is of', async () => {
    const project = rightProject('full');
    project.files['docs/guide.md'] += 'By hand.\n';
    item(project, 'FR-001').satisfiesTargets = [];
    expect((await failuresOf(project)).map(({ line }) => line)).toEqual([
      '✗ DOCUMENT-002 The line is outside the embedoc marker blocks (docs/guide.md:6): By hand.',
      '✗ [FR-001] INSTANCE-004 The requirement names no use case (speckeeper.usecase) in satisfiesTargets (fr.yaml)',
    ]);
  });
});
