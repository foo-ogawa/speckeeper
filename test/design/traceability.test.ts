/**
 * TESTABILITY-012, TESTABILITY-013, TESTABILITY-014: traceability between the CLI contract, the design
 * specs and the tests under test/cli/.
 *
 * Command names, module paths, test paths and the coverage threshold are all read
 * from the declared sources — the Instances of the design (ssot/instances) and cli-contract.yaml — so a
 * change on one side cannot leave this file asserting a stale expectation.
 */
import { describe, it, expect } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { parseAllDocuments, stringify } from 'yaml';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { globSync } from '../../src/utils/glob.js';
import {
  acceptanceCriterion,
  cliCommandSpecs,
  contractCommandNames,
  parenthesisedLists,
  repoRoot,
  designItem,
  designItemSpecs,
  testRefSpecs,
} from './design-data.ts';
import { project, validateReport } from '../support/ssot-project.ts';

/** The violations `ssot-contracts validate` reports for the design of this repository, by the Behavior that found them. */
let designReport: ReturnType<typeof validateReport> | undefined;

function violationsOf(...behaviors: string[]) {
  designReport ??= validateReport();
  return designReport.report.violations.filter((v) => behaviors.includes(v.behavior ?? ''));
}

const CLI_TEST_DIR = 'test/cli';

/** The acceptance criteria of the requirements that are not implemented yet */
const CRITERIA_WITHOUT_A_TEST = [
  'FR-005-04',
  'FR-019-01',
  'FR-019-02',
  'FR-020-01',
  'FR-021-01',
  'FR-022-01',
  'FR-023-01',
  'FR-026-01',
  'FR-048-01',
  'FR-050-01',
  'FR-050-02',
  'FR-050-03',
  'FR-050-04',
  'FR-050-05',
  'FR-050-06',
  'FR-050-07',
  'FR-051-01',
  'FR-052-01',
  'FR-052-02',
  'FR-052-03',
  'FR-052-04',
  'FR-053-01',
  'FR-053-02',
  'FR-053-03',
  'FR-053-04',
  'FR-054-01',
  'FR-054-02',
  'FR-054-03',
  'FR-055-01',
  'FR-055-02',
  'FR-055-03',
  'FR-056-01',
  'FR-057-01',
  'FR-057-02',
  'FR-059-02',
  'NFR-010-01',
];

/** Command names the requirement scopes, cross-checked against the CLI contract. */
function scopedCommandNames(text: string): string[] {
  const [names] = parenthesisedLists(text);
  const known = contractCommandNames();
  expect(names.length).toBeGreaterThan(0);
  for (const name of names) {
    expect(known, `${name} is not a command in cli-contract.yaml`).toContain(name);
  }
  return names;
}

// @verifies TESTABILITY-012-01, TESTABILITY-012-02, TESTABILITY-012-03
describe('TESTABILITY-012: every CLI command is covered by a test in test/cli/', { timeout: 120_000 }, () => {
  it('TESTABILITY-012-01 each CLI command the requirement names has a test file in test/cli/', () => {
    for (const name of scopedCommandNames(acceptanceCriterion('TESTABILITY-012-01').description)) {
      const testFile = `${CLI_TEST_DIR}/${name}.test.ts`;
      expect(existsSync(join(repoRoot, testFile)), testFile).toBe(true);
    }
  });

  it('TESTABILITY-012-02 describe/it names in test/cli/ mention the requirements the TestRef declares', () => {
    const cliRefs = testRefSpecs().filter((ref) => ref.source.path.startsWith(`${CLI_TEST_DIR}/`));
    expect(cliRefs.length).toBeGreaterThan(0);
    const cliRefIds = new Set(cliRefs.map((ref) => ref.id));

    // The Behavior testSourceHasNoWarning reports a requirement that the test source does not mention as a warning of the TestRef.
    const unmentioned = violationsOf('testSourceHasNoWarning')
      .filter((violation) => cliRefIds.has(violation.instance) && violation.reason.includes('not mentioned'))
      .map((violation) => `${violation.instance}: ${violation.reason}`);

    expect(unmentioned).toEqual([]);
  });

  it(
    'TESTABILITY-012-03 statement coverage of the CLI command modules reaches the required percentage',
    { timeout: 300_000 },
    () => {
      const criterion = acceptanceCriterion('TESTABILITY-012-03');
      const thresholdMatch = criterion.description.match(/(\d+)%\s+or above/);
      if (!thresholdMatch) {
        throw new Error(`No coverage threshold in: ${criterion.description}`);
      }
      const threshold = Number(thresholdMatch[1]);

      // The commands in scope come from the parent requirement, which names them.
      const names = scopedCommandNames(designItem('TESTABILITY-012').statement);
      const testFiles = names.map((name) => `${CLI_TEST_DIR}/${name}.test.ts`);
      const modules = names.map((name) => `src/cli/${name}.ts`);
      for (const path of [...testFiles, ...modules]) {
        expect(existsSync(join(repoRoot, path)), path).toBe(true);
      }

      const reportDir = mkdtempSync(join(tmpdir(), 'speckeeper-cli-coverage-'));
      try {
        // A nested runner keeps the measurement independent of how the outer run
        // was invoked. Only the CLI command tests run, so the figure never
        // overstates what the CLI tests themselves cover.
        const env = { ...process.env };
        for (const key of Object.keys(env)) {
          if (key.startsWith('VITEST')) delete env[key];
        }

        const run = spawnSync(
          process.execPath,
          [
            join(repoRoot, 'node_modules', 'vitest', 'vitest.mjs'),
            'run',
            ...testFiles,
            '--coverage',
            ...modules.map((module) => `--coverage.include=${module}`),
            '--coverage.reporter=json-summary',
            `--coverage.reportsDirectory=${reportDir}`,
          ],
          { cwd: repoRoot, env, encoding: 'utf-8' },
        );

        expect(run.status, `${run.stdout ?? ''}\n${run.stderr ?? ''}`).toBe(0);

        const summary = JSON.parse(
          readFileSync(join(reportDir, 'coverage-summary.json'), 'utf-8'),
        ) as { total: { statements: { pct: number; covered: number; total: number } } };

        expect(Object.keys(summary).length).toBeGreaterThan(1);
        expect(
          summary.total.statements.pct,
          `${summary.total.statements.covered}/${summary.total.statements.total} statements`,
        ).toBeGreaterThanOrEqual(threshold);
      } finally {
        rmSync(reportDir, { recursive: true, force: true });
      }
    },
  );
});

// @verifies TESTABILITY-013-01, TESTABILITY-013-02, TESTABILITY-013-03, TESTABILITY-013-04
describe('TESTABILITY-013: tests and specifications trace to each other', { timeout: 120_000 }, () => {
  it('TESTABILITY-013-01 every test file in test/cli/ is declared by a TestRef', () => {
    const onDisk = globSync(`${CLI_TEST_DIR}/*.test.ts`, { cwd: repoRoot });
    expect(onDisk.length).toBeGreaterThan(0);

    const declared = new Set(testRefSpecs().map((ref) => ref.source.path));
    for (const file of onDisk) {
      expect(declared, file).toContain(file);
    }
  });

  it('TESTABILITY-013-02 TestRefs link to command IDs via implementsCommand', () => {
    const commands = cliCommandSpecs();
    const commandIds = new Set(commands.map((command) => command.id));
    const refs = testRefSpecs();

    // Every declared link resolves to a command that exists.
    const linked = refs.filter((ref) => ref.implementsCommand !== undefined);
    expect(linked.length).toBeGreaterThan(0);
    for (const ref of linked) {
      expect(commandIds, `${ref.id} → ${ref.implementsCommand}`).toContain(ref.implementsCommand);
    }

    // Every command whose test file exists in test/cli/ is linked from that file.
    for (const command of commands) {
      const testFile = `${CLI_TEST_DIR}/${command.name}.test.ts`;
      if (!existsSync(join(repoRoot, testFile))) continue;

      const owning = refs.filter((ref) => ref.source.path === testFile);
      expect(owning.map((ref) => ref.implementsCommand), testFile).toContain(command.id);
    }
  });

  it('TESTABILITY-013-04 every acceptance criterion the coverage checker targets is covered, but for the listed ones of the requirements', () => {
    // The checker targets the acceptance criteria whose verification method is test; with none, covering all of them would prove nothing.
    const targeted = designItemSpecs().flatMap((spec) => spec.acceptanceCriteria ?? []).filter((ac) => ac.verificationMethod === 'test');
    expect(targeted.length, 'the checker targets no criteria').toBeGreaterThan(0);

    const untested = violationsOf('testsCoverAcceptanceCriteria').flatMap((violation) => violation.reason.replace(/^[^:]*: /, '').split(', '));
    const designCriteria = new Set(designItemSpecs().flatMap((spec) => spec.acceptanceCriteria ?? []).map((ac) => ac.id));
    expect(untested.filter((id) => designCriteria.has(id))).toEqual([]);
    // The list is exact: a criterion of a requirement that has no test and is not listed fails, and so does a listed one that has a test.
    expect(untested.filter((id) => !designCriteria.has(id)).sort()).toEqual([...CRITERIA_WITHOUT_A_TEST].sort());
  });

  it('TESTABILITY-013-03 the declared TestRef check succeeds for every TestRef', () => {
    expect(testRefSpecs().length).toBeGreaterThan(0);

    const failed = violationsOf('testHasSource', 'testSourceHasNoError').map((violation) => `${violation.instance}: ${violation.reason}`);
    expect(failed).toEqual([]);
  });
});

// @verifies TESTABILITY-014-01
describe('TESTABILITY-014: CLI definitions match the contract and the generated program', { timeout: 120_000 }, () => {
  const MISMATCH_BEHAVIORS = ['cmdSpecMatchesImplementation', 'cmdSpecMatchesContract', 'implementedCommandsHaveSpecs'];

  it('TESTABILITY-014-01 every command definition matches the contract and the generated program', () => {
    const specs = cliCommandSpecs();
    expect(specs.length).toBeGreaterThan(0);

    // Definition ↔ generated program: parameters, arguments and command set.
    expect(violationsOf(...MISMATCH_BEHAVIORS).map((violation) => `${violation.instance}: ${violation.reason}`)).toEqual([]);

    // Definition ↔ cli-contract.yaml: every contracted command is specified.
    const specNames = specs.map((spec) => spec.name);
    for (const name of contractCommandNames()) {
      expect(specNames, name).toContain(name);
    }
  });

  it('TESTABILITY-014-01 a definition that drifts from the generated program is reported', () => {
    const [first] = cliCommandSpecs();
    const drifted = project((directory) => {
      const file = join(directory, 'ssot', 'instances', 'cli-command.yaml');
      const documents = parseAllDocuments(readFileSync(file, 'utf-8')).map((document) => document.toJSON() as { id: string; parameters: unknown[] });
      documents[0]!.parameters.push({
        kind: 'option',
        name: 'not-in-the-implementation',
        type: 'boolean',
        description: 'Option the generated program does not declare',
        required: false,
      });
      writeFileSync(file, documents.map((document) => stringify(document, { lineWidth: 0 })).join('---\n'));
    });

    const mismatches = validateReport(drifted).report.violations.filter((violation) => MISMATCH_BEHAVIORS.includes(violation.behavior ?? ''));

    expect(mismatches.map((violation) => violation.instance)).toEqual([first!.id]);
    expect(mismatches.map((violation) => violation.reason).join('\n')).toContain('not-in-the-implementation');
  });
});
