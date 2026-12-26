/**
 * `speckeeper check` and `speckeeper impact` with the requirements written as SSOT Instances (`ssot` of the config).
 *
 * Test design:
 *  - Question 1: are the requirements of ssot.config.yaml tied to the annotations of TypeScript, Go, Python, PHP and Rust sources and to a JUnit
 *    report? Source: the requirement that specifications in YAML are traceable to implementations and tests. Method: a project with one
 *    requirement per language passes; a failed testcase, a missing report and an annotation of an unknown ID each fail the run.
 *  - Question 2: does a project without `ssot` behave as before? Method: the words between IDs of an annotation are skipped, so
 *    `@verifies FR-001 and FR-002` counts both, and no unknown ID is reported.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';
import { impactCommand } from '../../src/cli/impact.js';
import { repoRoot } from '../support/ssot-project.js';

const TYPES = ['implements', 'satisfies', 'refines', 'verifies', 'verifiedBy', 'dependsOn', 'uses', 'includes', 'traces', 'relatedTo'];
const requirement = (id: string, relations: { type: string; target: string }[] = []) => ({
  id,
  level: 'L1',
  name: id,
  description: id,
  type: 'functional',
  priority: 'must',
  acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
  ...Object.fromEntries(TYPES.map((type) => [`${type}Targets`, relations.filter((r) => r.type === type).map((r) => r.target)])),
  relationNotes: relations,
});

const IDS = ['FR-101', 'FR-102', 'FR-103', 'FR-104', 'FR-105'];
const SOURCES: Record<string, string> = {
  'src/a.ts': '/** @implements FR-101 */\nexport const a = 1;\n',
  'src/b.go': '// @implements FR-102\npackage b\n',
  'src/c.py': '# @implements FR-103\n',
  'src/d.php': '<?php\n/** @implements FR-104 */\n',
  'src/e.rs': '// @implements FR-105\n',
  'test/a.test.ts': '// @verifies FR-101 UTF-8\n',
  'test/b_test.go': '// @verifies FR-102-01\n',
  'test/test_c.py': '# @verifies FR-103\n',
  'test/DTest.php': '<?php\n/** @verifies FR-104 */\n',
  'test/e.rs': '// @verifies FR-105\n',
};
const report = (cases: string) => `<testsuites><testsuite name="s">${cases}</testsuite></testsuites>`;
const PASSING = report(['FR_101 a', 'FR_102_01__b', 'test_FR_103', 'FR_104', 'FR_105'].map((n) => `<testcase name="${n}"/>`).join(''));

// @verifies TRACE-22-01, IMPACT-705-01, FR-002-01, FR-007-01
describe('CHECK-602: check and impact with the requirements of ssot.config.yaml', { timeout: 180_000 }, () => {
  let directory: string;
  let output: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const project = (ssot: object | undefined) => {
    write(
      'speckeeper.config.yaml',
      stringify({
        ...(ssot === undefined ? {} : { ssot }),
        sources: [
          { type: 'annotation', paths: ['src/*'], relation: 'implements' },
          { type: 'annotation', paths: ['test/*'], relation: 'verifiedBy' },
        ],
      }),
    );
    for (const [path, content] of Object.entries(SOURCES)) write(path, content);
  };
  const requirements = () => {
    cpSync(join(repoRoot, 'ssot', 'standard'), join(directory, 'node_modules', 'speckeeper', 'ssot', 'standard'), { recursive: true });
    write(
      'ssot.config.yaml',
      stringify({
        contracts: ['node_modules/speckeeper/ssot/standard'],
        instances: [{ files: ['fr.yaml'], contract: 'speckeeper.functional-requirement@1.0.0' }],
      }),
    );
    write('fr.yaml', IDS.map((id) => stringify(requirement(id, id === 'FR-102' ? [{ type: 'dependsOn', target: 'FR-101' }] : []))).join('---\n'));
  };
  const check = async () => {
    await checkCommand(undefined, {});
    return output.join('\n');
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-check-ssot-'));
    output = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    process.exitCode = undefined;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });

  it('ties the requirements to the annotations of five languages and to a JUnit report', async () => {
    project({ results: ['build/*.xml'] });
    requirements();
    write('build/junit.xml', PASSING);
    expect(await check()).toContain('Requirements: 5, implemented: 5, tested: 5, discrepancies: 0');
    expect(process.exitCode).toBeUndefined();
  });

  it('fails for a failed testcase of an acceptance criterion', async () => {
    project({ results: ['build/*.xml'] });
    requirements();
    write('build/junit.xml', PASSING.replace('<testcase name="FR_102_01__b"/>', '<testcase name="FR_102_01__b"><failure/></testcase>'));
    expect(await check()).toContain('[FR-102] REQUIREMENT-003 A test of the requirement failed or was skipped');
    expect(process.exitCode).toBe(1);
  });

  it('fails when no result file matches', async () => {
    project({ results: ['build/*.xml'] });
    requirements();
    expect(await check()).toContain('No test result file matches: build/*.xml');
    expect(process.exitCode).toBe(1);
  });

  it('fails for an annotation of an unknown ID and reports a requirement without a test', async () => {
    project({});
    requirements();
    write('test/e.rs', '// @verifies FR-999, SHA-256 is text\n');
    const text = await check();
    expect(text).toContain('Annotation names the unknown ID "FR-999" (test/e.rs:1)');
    expect(text).toContain('✗ [FR-105] REQUIREMENT-002 No test names the requirement');
    expect(process.exitCode).toBe(1);
  });

  it('fails a requirement without a test, one without an implementation, and one without a test result, each for itself (before the change, each was a warning)', async () => {
    const failures = async () => {
      output.length = 0;
      process.exitCode = undefined;
      const text = await check();
      expect(process.exitCode).toBe(1);
      return text.split('\n').filter((line) => /[✗⚠]/.test(line)).map((line) => line.trim());
    };
    project({});
    requirements();
    write('test/e.rs', '// nothing\n');
    expect(await failures()).toEqual(['✗ [FR-105] REQUIREMENT-002 No test names the requirement']);
    project({});
    write('src/a.ts', '// nothing\n');
    expect(await failures()).toEqual(['✗ [FR-101] REQUIREMENT-001 No implementation names the requirement']);
    project({ results: ['build/*.xml'] });
    write('build/junit.xml', PASSING.replace(/<testcase name="[^"]*102_01__b"\/>/, ''));
    expect(await failures()).toEqual(['✗ [FR-102] REQUIREMENT-004 No test result names the requirement']);
  });

  it('asks a requirement whose criteria are all verified otherwise than by a test for no test, without fragments too', async () => {
    project({});
    requirements();
    write('test/e.rs', '// nothing\n');
    const inspected = { ...requirement('FR-105'), acceptanceCriteria: [{ id: 'FR-105-01', description: 'd', verificationMethod: 'inspection' }] };
    write('fr.yaml', [...IDS.filter((id) => id !== 'FR-105').map((id) => requirement(id)), inspected].map((item) => stringify(item)).join('---\n'));
    const text = await check();
    expect(text).not.toContain('✗');
    expect(process.exitCode).toBeUndefined();
  });

  it('impact lists the requirements that depend on the target and where annotations name them', async () => {
    project({});
    requirements();
    await impactCommand('FR-101', { format: 'json' });
    const result = JSON.parse(output.join('\n')) as { impactedNodes: { id: string }[]; locations: { id: string; relation: string; location: string }[] };
    expect(result.impactedNodes.map((n) => n.id)).toEqual(['FR-102']);
    expect(result.locations).toContainEqual({ id: 'FR-102', relation: 'verifiedBy', location: 'test/b_test.go:1' });
    expect(result.locations).toContainEqual({ id: 'FR-101', relation: 'implements', location: 'src/a.ts:1' });
  });

  it('impact keeps the relations of an Instance whose ID a spec of a model also has', async () => {
    project({});
    requirements();
    const config = await import('../../src/utils/config-loader.js');
    const loaded = await config.loadConfig();
    vi.spyOn(config, 'loadConfig').mockResolvedValue({ ...loaded, specs: [{ model: { id: 'm', register: () => {} }, data: [{ id: 'FR-102' }] }] });
    await impactCommand('FR-101', { format: 'json' });
    expect((JSON.parse(output.join('\n')) as { impactedNodes: { id: string }[] }).impactedNodes.map((n) => n.id)).toEqual(['FR-102']);
  });

  it('without `ssot` the words between the IDs of an annotation are skipped and no ID is unknown', async () => {
    project(undefined);
    write('src/a.ts', '// @implements FR-001 and FR-002, FR-999\n');
    const specs = [{ id: 'FR-001' }, { id: 'FR-002' }];
    const config = await import('../../src/utils/config-loader.js');
    const loaded = await config.loadConfig();
    vi.spyOn(config, 'loadConfig').mockResolvedValue({ ...loaded, models: [{ id: 'm', name: 'M', register: () => {} }], specs: [{ model: { id: 'm', register: () => {} }, data: specs }] });
    const text = await check();
    expect(text).not.toContain('FR-00');
    expect(text).not.toContain('unknown ID');
    expect(text).not.toContain('Requirements:');
  });
});
