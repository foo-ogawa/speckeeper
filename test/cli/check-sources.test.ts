/**
 * `speckeeper check` against configured sources.
 *
 * Uses real source files on disk, so the global scan actually runs.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { checkCommand } from '../../src/cli/check.js';
import { verifyTests } from '../../src/core/dsl/index.js';

vi.mock('../../src/utils/config-loader.js');

const { loadConfig } = await import('../../src/utils/config-loader.js');
const mockedLoadConfig = vi.mocked(loadConfig);

/** Spec ID carried by the OpenAPI document only */
const OPENAPI_SPEC_ID = 'API-001';
/** Spec ID carried by the DDL only (the table name) */
const DDL_SPEC_ID = 'audit_log';

const OPENAPI_DOC = `openapi: 3.0.0
info:
  title: Orders
  version: 1.0.0
paths:
  /orders:
    get:
      operationId: ${OPENAPI_SPEC_ID}
      responses:
        '200':
          description: ok
`;

const DDL = `CREATE TABLE ${DDL_SPEC_ID} (
  id INT PRIMARY KEY,
  total INT
);
`;

function createMockModel() {
  return {
    id: 'test-model',
    name: 'TestModel',
    register: vi.fn(),
  };
}

// @verifies CHECK-602-01, CHECK-602-02
describe('CHECK-602, CHECK-602-02: check filters the scanned sources by type', () => {
  let tempDir: string;
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    tempDir = mkdtempSync(join(tmpdir(), 'speckeeper-check-'));
    mkdirSync(join(tempDir, 'api'));
    mkdirSync(join(tempDir, 'db'));
    writeFileSync(join(tempDir, 'api', 'orders.yaml'), OPENAPI_DOC);
    writeFileSync(join(tempDir, 'db', 'schema.sql'), DDL);

    vi.spyOn(process, 'cwd').mockReturnValue(tempDir);
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    process.exitCode = undefined;

    const model = createMockModel();
    mockedLoadConfig.mockResolvedValue({
      rootDir: process.cwd(),
      designDir: 'design',
      docsDir: 'docs',
      specsDir: 'specs',
      models: [model],
      specs: [
        {
          model: { id: model.id, register: model.register },
          data: [{ id: OPENAPI_SPEC_ID }, { id: DDL_SPEC_ID }],
        },
      ],
      sources: [
        { type: 'openapi', paths: ['api/*.yaml'], relation: 'implements' },
        { type: 'ddl', paths: ['db/*.sql'], relation: 'implements' },
      ],
    } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(tempDir, { recursive: true, force: true });
  });

  function output(): string {
    return logSpy.mock.calls.map(c => String(c[0])).join('\n');
  }

  it('CHECK-602-02 scans only the OpenAPI source when the type is openapi', async () => {
    await checkCommand('openapi', { verbose: true });

    expect(output()).toContain(`Spec ID "${DDL_SPEC_ID}" not found in any configured source`);
    expect(output()).not.toContain(`Spec ID "${OPENAPI_SPEC_ID}" not found`);
    expect(process.exitCode).toBeUndefined();
  });

  it('CHECK-602-02 scans only the DDL source when the type is ddl', async () => {
    await checkCommand('ddl', { verbose: true });

    expect(output()).toContain(`Spec ID "${OPENAPI_SPEC_ID}" not found in any configured source`);
    expect(output()).not.toContain(`Spec ID "${DDL_SPEC_ID}" not found`);
    expect(process.exitCode).toBeUndefined();
  });

  it('CHECK-602-01 scans every source when the type is all', async () => {
    await checkCommand('all', { verbose: true });

    expect(output()).not.toContain('not found in any configured source');
    expect(process.exitCode).toBeUndefined();
  });
});

// @verifies PORTABILITY-004-01
describe('PORTABILITY-004: a pattern of sources that also names folders', () => {
  let directory: string;
  let output: string[];
  beforeEach(() => {
    vi.clearAllMocks();
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-check-folders-'));
    mkdirSync(join(directory, 'test', 'support'), { recursive: true });
    writeFileSync(join(directory, 'test', 'a.test.ts'), '// @verifies SPEC-001\n');
    output = [];
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
    process.exitCode = undefined;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });
  const check = async (paths: string[]) => {
    output.length = 0;
    process.exitCode = undefined;
    const model = createMockModel();
    mockedLoadConfig.mockResolvedValue({
      rootDir: directory, models: [model], specs: [{ model, data: [{ id: 'SPEC-001' }] }], sources: [{ type: 'annotation', paths, relation: 'verifiedBy' }],
    } as unknown as Awaited<ReturnType<typeof loadConfig>>);
    await checkCommand(undefined, {});
    return { exit: process.exitCode, text: output.join('\n') };
  };

  it('reads the files and passes over the folders (before the change, each folder failed the check)', async () => {
    for (const paths of [['test/*'], ['test/**'], ['test/*', 'test/a.test.ts']]) {
      const { exit, text } = await check(paths);
      expect(text).not.toContain('Failed to load');
      expect(text).toContain('All checks passed');
      expect(exit).toBeUndefined();
    }
  });

  it('negative control: fails for a pattern that names folders only', async () => {
    for (const pattern of ['test', 'test/sup*']) {
      const { exit, text } = await check([pattern]);
      expect(text).toContain(`Source file not found: ${pattern}`);
      expect(exit).toBe(1);
    }
  });
});

// @verifies CHECK-602
describe('CHECK-602: a source without paths', () => {
  let directory: string;
  let stderr: string[];
  beforeEach(() => {
    vi.clearAllMocks();
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-check-no-paths-'));
    writeFileSync(join(directory, 'a.ts'), '// @implements SPEC-001\n');
    vi.spyOn(console, 'log').mockImplementation(() => {});
    stderr = [];
    vi.spyOn(console, 'error').mockImplementation((...args) => void stderr.push(args.join(' ')));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });
  const GOOD = { type: 'annotation', paths: ['a.ts'], relation: 'implements' };
  const check = async (sources: object[], type?: string) => {
    stderr.length = 0;
    process.exitCode = undefined;
    const model = createMockModel();
    mockedLoadConfig.mockResolvedValue({ rootDir: directory, models: [model], specs: [{ model, data: [{ id: 'SPEC-001' }] }], sources } as unknown as Awaited<ReturnType<typeof loadConfig>>);
    await checkCommand(type, {});
    return { exit: process.exitCode, error: stderr.join('\n') };
  };

  it('ends with an error that names the entry and the field (before the change, a TypeError of the code)', async () => {
    const says = (index: number, type: string) => `sources[${index}] of the config (type: ${type}) has no paths: write the list of its files or globs, such as paths: ["src/**/*.ts"]`;
    // the exit code is 1, as it was with the TypeError
    expect(await check([{ type: 'annotation', relation: 'implements' }])).toEqual({ exit: 1, error: expect.stringContaining(says(0, 'annotation')) });
    expect(await check([GOOD, { type: 'openapi', relation: 'implements', paths: null }])).toEqual({ exit: 1, error: expect.stringContaining(says(1, 'openapi')) });
    expect(await check([GOOD, { type: 'openapi', relation: 'implements' }], 'openapi')).toEqual({ exit: 1, error: expect.stringContaining(says(1, 'openapi')) });
    // negative control: the entry of another type is not read, and one with a type that no scanner reads is a warning as before
    expect((await check([GOOD, { type: 'openapi', relation: 'implements' }], 'annotation')).exit).toBeUndefined();
    expect((await check([GOOD, { type: 'other', relation: 'implements' }])).exit).toBeUndefined();
  });
});

// @verifies CHECK-1003-01, CHECK-1010-01, CHECK-1013-01
describe('CHECK-1003, CHECK-1010, CHECK-1013: check warns about spec IDs absent from a source', () => {
  let tempDir: string;
  let logSpy: ReturnType<typeof vi.spyOn>;

  /** Spec IDs the artifacts do carry, alongside one they do not */
  const ABSENT_OPERATION = 'API-999';
  const ABSENT_TABLE = 'orders';

  beforeEach(() => {
    vi.clearAllMocks();
    tempDir = mkdtempSync(join(tmpdir(), 'speckeeper-absent-'));
    mkdirSync(join(tempDir, 'api'));
    mkdirSync(join(tempDir, 'db'));
    writeFileSync(join(tempDir, 'api', 'orders.yaml'), OPENAPI_DOC);
    writeFileSync(join(tempDir, 'db', 'schema.sql'), DDL);

    vi.spyOn(process, 'cwd').mockReturnValue(tempDir);
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    process.exitCode = undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(tempDir, { recursive: true, force: true });
  });

  function output(): string {
    return logSpy.mock.calls.map(c => String(c[0])).join('\n');
  }

  /** Configure a single source and the spec IDs to look for in it. */
  function useConfig(source: { type: string; paths: string[] }, specIds: string[]): void {
    const model = createMockModel();
    mockedLoadConfig.mockResolvedValue({
      rootDir: process.cwd(),
      designDir: 'design',
      docsDir: 'docs',
      specsDir: 'specs',
      models: [model],
      specs: [{
        model: { id: model.id, register: model.register },
        data: specIds.map(id => ({ id })),
      }],
      sources: [{ ...source, relation: 'implements' }],
    } as never);
  }

  it('CHECK-1003-01 warns about an operation absent from the OpenAPI document without --verbose', async () => {
    useConfig({ type: 'openapi', paths: ['api/*.yaml'] }, [OPENAPI_SPEC_ID, ABSENT_OPERATION]);

    await checkCommand('openapi', {});

    expect(output()).toContain(`Spec ID "${ABSENT_OPERATION}" not found in any configured source`);
    // The operation the document does declare must not be reported.
    expect(output()).not.toContain(`Spec ID "${OPENAPI_SPEC_ID}" not found`);
  });

  it('CHECK-1010-01, CHECK-1013-01 warns about a table absent from the DDL without --verbose', async () => {
    useConfig({ type: 'ddl', paths: ['db/*.sql'] }, [DDL_SPEC_ID, ABSENT_TABLE]);

    await checkCommand('ddl', {});

    expect(output()).toContain(`Spec ID "${ABSENT_TABLE}" not found in any configured source`);
    // The table the DDL does declare must not be reported.
    expect(output()).not.toContain(`Spec ID "${DDL_SPEC_ID}" not found`);
  });

  it('CHECK-1010-01 keeps a missing table a warning, not a failing exit', async () => {
    useConfig({ type: 'ddl', paths: ['db/*.sql'] }, [ABSENT_TABLE]);

    await checkCommand('ddl', {});

    expect(output()).toContain(`Spec ID "${ABSENT_TABLE}" not found in any configured source`);
    expect(process.exitCode).toBeUndefined();
  });
});

// @verifies CHECK-607-02, CHECK-604-01, FR-031-03
describe('CHECK-604: check --coverage fails when it measures nothing or too little', () => {
  let tempDir: string;
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    tempDir = mkdtempSync(join(tmpdir(), 'speckeeper-coverage-'));
    mkdirSync(join(tempDir, 'api'));
    writeFileSync(join(tempDir, 'api', 'orders.yaml'), OPENAPI_DOC);

    vi.spyOn(process, 'cwd').mockReturnValue(tempDir);
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    process.exitCode = undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(tempDir, { recursive: true, force: true });
  });

  function output(): string {
    return logSpy.mock.calls.map(c => String(c[0])).join('\n');
  }

  /** One OpenAPI source; API-001 is in the document, the other IDs are not. */
  function useConfig(specIds: string[], threshold?: number): void {
    // No per-model coverage checker: the transitive coverage alone decides.
    const model = { ...createMockModel(), getCoverageChecker: vi.fn().mockReturnValue(undefined) };
    mockedLoadConfig.mockResolvedValue({
      rootDir: process.cwd(),
      designDir: 'design',
      docsDir: 'docs',
      specsDir: 'specs',
      models: [model],
      specs: [{ model: { id: model.id, register: model.register }, data: specIds.map(id => ({ id })) }],
      sources: [{ type: 'openapi', paths: ['api/*.yaml'], relation: 'implements' }],
      coverage: { transitiveRelations: ['satisfies'], ...(threshold === undefined ? {} : { threshold }) },
    } as never);
  }

  it('fails when no configured source has the requested type', async () => {
    useConfig([OPENAPI_SPEC_ID]);

    await checkCommand('test', { coverage: true });

    expect(output()).toContain('No source of type "test" is configured');
    expect(process.exitCode).toBe(1);
  });

  it('fails when transitive coverage is below the default 80% threshold', async () => {
    useConfig([OPENAPI_SPEC_ID, 'API-002', 'API-003']);

    await checkCommand('openapi', { coverage: true });

    expect(output()).toContain('Transitive coverage 33% is below the 80% threshold (1/3)');
    expect(output()).not.toContain('All coverage checks passed');
    expect(process.exitCode).toBe(1);
  });

  it('counts only the IDs of the models as directly covered', async () => {
    useConfig([OPENAPI_SPEC_ID, 'API-002', 'API-003']);
    const config = await mockedLoadConfig();
    const scanner = { findSpecIds: () => [{ specId: 'OTHER-1', location: 'api/orders.yaml' }] };
    mockedLoadConfig.mockResolvedValue({ ...config, sources: [...config.sources!, { type: 'custom', paths: ['api/*.yaml'], relation: 'implements', scanner }] });

    await checkCommand(undefined, { coverage: true });

    expect(output()).toContain('Transitive coverage 33% is below the 80% threshold (1/3)');
  });

  it('passes when transitive coverage meets the configured threshold', async () => {
    useConfig([OPENAPI_SPEC_ID, 'API-002', 'API-003'], 33);

    await checkCommand('openapi', { coverage: true });

    expect(output()).toContain('All coverage checks passed (≥33%)');
    expect(process.exitCode).toBeUndefined();
  });
});

// @verifies COMMON-107-04, CHECK-602-01
describe('COMMON-107-04: check of a model that reads a test result file with verifyTests', () => {
  let tempDir: string;
  let logSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    tempDir = mkdtempSync(join(tmpdir(), 'speckeeper-check-'));
    writeFileSync(join(tempDir, 'a.test.ts'), "it('FR-001 works', () => {});\n");
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    process.exitCode = undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(tempDir, { recursive: true, force: true });
  });

  /** Runs check with the result file (none for undefined) and a model that warns of a result it cannot read, as the model guide does */
  async function check(text: string | undefined): Promise<{ exitCode: typeof process.exitCode; output: string }> {
    if (text !== undefined) writeFileSync(join(tempDir, 'results.json'), text);
    const model = {
      ...createMockModel(),
      getExternalSourcePath: () => 'a.test.ts',
      check: (spec: { id: string }) => {
        const { results } = verifyTests({ path: 'a.test.ts', specIds: [spec.id], resultPath: 'results.json', basePath: tempDir });
        const { found, failed, notFound } = results!;
        const warnings = !found ? ['Test result file not readable'] : notFound.map(id => `No test result found for ${id}`);
        const issues = (messages: string[]) => messages.map(message => ({ message, specId: spec.id }));
        return { success: failed.length === 0, errors: issues(failed.map(id => `Test for ${id} failed`)), warnings: issues(warnings) };
      },
    };
    mockedLoadConfig.mockResolvedValue({
      rootDir: tempDir, designDir: 'design', docsDir: 'docs', specsDir: 'specs', models: [model],
      specs: [{ model: { id: model.id, register: model.register }, data: [{ id: 'FR-001' }] }],
    } as never);
    await checkCommand(undefined, {});
    return { exitCode: process.exitCode, output: [...logSpy.mock.calls, ...errorSpy.mock.calls].map(call => call.map(String).join(' ')).join('\n') };
  }

  const suite = (assertionResults: unknown) => JSON.stringify({ testResults: [{ name: 'a', status: 'passed', assertionResults }] });
  const UNREADABLE = 'Test result file not readable';
  const NOT_FOUND = 'No test result found for FR-001';

  // The exit code of each form is that of 0.21.1
  it.each<[string, string | undefined, 1 | undefined, string]>([
    ['null', 'null', 1, 'The form of the test result file cannot be read'],
    ['a null suite', '{"testResults":[null]}', 1, 'The form of the test result file cannot be read'],
    ['testResults that is an object', '{"testResults":{}}', 1, 'The form of the test result file cannot be read'],
    ['testResults that is a number', '{"testResults":5}', 1, 'The form of the test result file cannot be read'],
    ['a null assertion', suite([null]), 1, 'The form of the test result file cannot be read'],
    ['assertionResults that is an object', suite({}), 1, 'The form of the test result file cannot be read'],
    ['a failed test', suite([{ fullName: 'FR-001 works', status: 'failed' }]), 1, 'Test for FR-001 failed'],
    ['testResults that is null', '{"testResults":null}', undefined, NOT_FOUND],
    ['testResults that is a string', '{"testResults":"x"}', undefined, NOT_FOUND],
    ['a list', '[]', undefined, NOT_FOUND],
    ['a file that is not JSON', '{ not json', undefined, UNREADABLE],
    ['no file', undefined, undefined, UNREADABLE],
    ['a passed test', suite([{ fullName: 'FR-001 works', status: 'passed' }]), undefined, 'All checks passed'],
  ])('COMMON-107-04 check for %s ends as in 0.21.1', async (_, text, exitCode, message) => {
    const result = await check(text);

    expect(result.output).toContain(message);
    expect(result.exitCode).toBe(exitCode);
    if (message.startsWith('The form')) expect(result.output).toContain(join(tempDir, 'results.json'));
  });
});
