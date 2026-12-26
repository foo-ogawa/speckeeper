/**
 * What `speckeeper check` and `speckeeper lint` pass and fail.
 *
 * Uses real models and real source files on disk; only the config loading is replaced.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { z } from 'zod';
import { checkCommand } from '../../src/cli/check.js';
import { lintCommand } from '../../src/cli/lint.js';
import { Model, RelationSchema } from '../../src/core/model.js';
import type { CoverageChecker, DeepValidationConfig, LintRule, LookupKeyConfig } from '../../src/core/model.js';
import { relationCoverage } from '../../src/core/dsl/checkers.js';

vi.mock('../../src/utils/config-loader.js');

const { loadConfig } = await import('../../src/utils/config-loader.js');
const mockedLoadConfig = vi.mocked(loadConfig);

const SpecSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  table: z.string().optional(),
  relations: z.array(RelationSchema).optional(),
});

type Spec = z.infer<typeof SpecSchema>;

interface Behavior {
  coverageChecker?: CoverageChecker<Spec>;
  lookupKeys?: LookupKeyConfig<Spec>;
  deepValidation?: DeepValidationConfig<Spec>;
  lintRules?: LintRule<Spec>[];
}

class TestModel extends Model<typeof SpecSchema> {
  readonly name: string;
  readonly idPrefix = 'X';
  readonly schema = SpecSchema;

  constructor(readonly id: string, behavior: Behavior = {}) {
    super();
    this.name = id;
    this.coverageChecker = behavior.coverageChecker;
    this.lookupKeys = behavior.lookupKeys;
    this.deepValidation = behavior.deepValidation;
    this.lintRules = behavior.lintRules ?? [];
  }
}

let dir: string;
let stdout: ReturnType<typeof vi.spyOn>;
let stderr: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'speckeeper-verification-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  stdout = vi.spyOn(console, 'log').mockImplementation(() => {});
  stderr = vi.spyOn(console, 'error').mockImplementation(() => {});
  process.exitCode = undefined;
});

afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = undefined;
  rmSync(dir, { recursive: true, force: true });
});

function out(): string {
  return stdout.mock.calls.map(c => c.join(' ')).join('\n');
}

function err(): string {
  return stderr.mock.calls.map(c => c.join(' ')).join('\n');
}

function file(path: string, content: string): void {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), content);
}

function useConfig(entries: Array<[TestModel, unknown[]]>, rest: Record<string, unknown> = {}): void {
  mockedLoadConfig.mockResolvedValue({
    rootDir: process.cwd(),
    designDir: 'design',
    docsDir: 'docs',
    specsDir: 'specs',
    models: entries.map(([model]) => model),
    specs: entries.map(([model, data]) => ({ model, data })),
    ...rest,
  } as never);
}

const requirements = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: `R-${i + 1}`, name: 'r' }));

const coversRequirements = () =>
  new TestModel('tc', { coverageChecker: relationCoverage<Spec>({ targetModel: 'req', description: 'c' }) });

const annotationSource = (path: string) => ({ type: 'annotation', paths: [path], relation: 'verifiedBy' });

// @verifies CHECK-607-02, CHECK-604-04
describe('CHECK-604: the coverage threshold is compared with the unrounded percentage', () => {
  it('CHECK-604-01 fails a threshold of 100 when 1 of 250 targets is uncovered', async () => {
    const specs = requirements(250);
    const test = { id: 'T-1', name: 't', relations: specs.slice(1).map(r => ({ type: 'verifies', target: r.id })) };
    useConfig([[new TestModel('req'), specs], [coversRequirements(), [test]]], { coverage: { threshold: 100 } });

    await checkCommand(undefined, { coverage: true });

    expect(out()).toContain('Coverage:  99%');
    expect(out()).toContain('1 coverage check(s) below 100%');
    expect(process.exitCode).toBe(1);
  });

  it('CHECK-604-01 fails a threshold of 100 when 1 of 250 specs is not covered transitively', async () => {
    const specs = requirements(250);
    file('t.test.ts', specs.slice(1).map(s => `// @verifies ${s.id}`).join('\n'));
    useConfig([[new TestModel('req'), specs]], {
      sources: [annotationSource('t.test.ts')],
      coverage: { threshold: 100, transitiveRelations: ['satisfies'] },
    });

    await checkCommand(undefined, { coverage: true });

    expect(out()).toContain('Transitive coverage 99% is below the 100% threshold (249/250)');
    expect(process.exitCode).toBe(1);
  });
});

// @verifies CHECK-607-02
describe('CHECK-604: the target model of relationCoverage', () => {
  const checking = (targetModel: string) =>
    new TestModel('tc', { coverageChecker: relationCoverage<Spec>({ targetModel, description: 'c' }) });

  it('CHECK-604-01 fails when it names neither a registered model nor a model of the specs', async () => {
    useConfig([[checking('nope'), [{ id: 'T-1', name: 't' }]]], { coverage: { threshold: 100 } });

    await checkCommand(undefined, { coverage: true });

    expect(err()).toContain('targetModel "nope"');
    expect(out()).not.toContain('All coverage checks passed');
    expect(process.exitCode).toBe(1);
  });

  it('CHECK-604-01 passes as 100% when the registered target model has no spec', async () => {
    useConfig([[new TestModel('req'), []], [checking('req'), [{ id: 'T-1', name: 't' }]]], {
      coverage: { threshold: 100 },
    });

    await checkCommand(undefined, { coverage: true });

    expect(out()).toContain('All coverage checks passed');
    expect(process.exitCode).toBeUndefined();
  });
});

// @verifies CHECK-607-02
describe('CHECK-604: transitive coverage without sources', () => {
  it('CHECK-604-01 computes it and fails below the threshold', async () => {
    useConfig([[new TestModel('req'), requirements(1)]], {
      coverage: { threshold: 100, transitiveRelations: ['satisfies'] },
    });

    await checkCommand(undefined, { coverage: true });

    expect(out()).toContain('Transitive coverage 0% is below the 100% threshold (0/1)');
    expect(out()).not.toContain('not found in any configured source');
    expect(process.exitCode).toBe(1);
  });
});

// @verifies LINT-404-01, CHECK-602-01
describe('LINT-400, CHECK-602: a project whose registered models have no spec', () => {
  const notice = 'No spec is loaded for any of the registered models';

  it('CHECK-602-01 check still scans the sources and fails for a missing file', async () => {
    useConfig([[new TestModel('req'), []]], { sources: [annotationSource('nothing/**/*.ts')] });

    await checkCommand(undefined, {});

    expect(out()).toContain('Source file not found: nothing/**/*.ts');
    expect(process.exitCode).toBe(1);
  });

  it('CHECK-602-01 check says so on stderr without failing or counting a warning', async () => {
    useConfig([[new TestModel('req'), []]]);

    await checkCommand(undefined, { strict: true });

    expect(err()).toContain(notice);
    expect(out()).toContain('All checks passed');
    expect(process.exitCode).toBeUndefined();
  });

  it('LINT-400-01 lint says so on stderr without failing or counting a warning', async () => {
    useConfig([[new TestModel('req'), []]]);

    await lintCommand({ strict: true, format: 'json' });

    expect(err()).toContain(notice);
    expect(JSON.parse(out())).toMatchObject({ issues: [], errors: 0, warnings: 0 });
    expect(process.exitCode).toBeUndefined();
  });

  it('CHECK-602-01 neither command says so when a registered model has a spec', async () => {
    useConfig([[new TestModel('req'), requirements(1)], [new TestModel('empty'), []]]);

    await checkCommand(undefined, {});
    await lintCommand({});

    expect(err()).not.toContain(notice);
  });
});

// @verifies COMMON-104-02, LINT-405
describe('COMMON-104, COMMON-104-02: lint validates the specs TypeScript declares against the model schema', () => {
  const run: string[] = [];
  const recording = () => new TestModel('req', {
    lintRules: [{ id: 'seen', severity: 'warning', message: 'seen', check: spec => { run.push(spec.id); return false; } }],
  });

  beforeEach(() => {
    run.length = 0;
  });

  it('COMMON-104-02 reports a violation as an error and keeps the spec from the model lint rules', async () => {
    useConfig([[recording(), [{ id: 'R-1', name: 123 }, { id: 'R-2', name: 'ok' }]]]);

    await lintCommand({ format: 'json' });

    const { issues } = JSON.parse(out()) as { issues: Array<Record<string, string>> };
    expect(issues.filter(i => i.rule === 'schema')).toEqual([
      expect.objectContaining({ severity: 'error', specId: 'R-1', modelType: 'req', message: expect.stringMatching(/^name: /) }),
    ]);
    expect(run).toEqual(['R-2']);
    expect(process.exitCode).toBe(1);
  });

  it('COMMON-104-02 does not validate again a spec loaded from a YAML or JSON file', async () => {
    useConfig([[recording(), [{ id: 'R-1', name: 123, _sourceFile: 'design/r.yaml' }]]]);

    await lintCommand({ format: 'json' });

    expect((JSON.parse(out()) as { issues: unknown[] }).issues).toEqual([]);
    expect(run).toEqual(['R-1']);
    expect(process.exitCode).toBeUndefined();
  });

  it('COMMON-104-02 passes the declared data, not the parsed data, to the lint rules', async () => {
    const names: unknown[] = [];
    const model = new TestModel('req', {
      lintRules: [{ id: 'seen', severity: 'warning', message: 'seen', check: spec => { names.push(spec); return false; } }],
    });
    const declared = { id: 'R-1', name: 'ok', extra: 'kept' };
    useConfig([[model, [declared]]]);

    await lintCommand({});

    expect(names).toEqual([declared]);
  });
});

// @verifies CHECK-608-01, CHECK-1000
describe('CHECK-602: specs that share a lookup key', () => {
  it('CHECK-602-01 finds every one of them in the source', async () => {
    file('db.sql', 'CREATE TABLE users (id INT);\n');
    const columns: string[] = [];
    const model = new TestModel('entity', {
      lookupKeys: { ddl: spec => spec.table! },
      deepValidation: {
        ddl: { mapper: spec => { columns.push(spec.id); return { tableName: 'users', columns: [{ name: 'id' }] }; } },
      },
    });
    useConfig([[model, [{ id: 'E1', name: 'a', table: 'users' }, { id: 'E2', name: 'b', table: 'users' }]]], {
      sources: [{ type: 'ddl', paths: ['db.sql'], relation: 'implements' }],
    });

    await checkCommand(undefined, { strict: true });

    expect(out()).not.toContain('not found in any configured source');
    expect(columns).toEqual(['E1', 'E2']);
    expect(process.exitCode).toBeUndefined();
  });
});

// @verifies CHECK-1000, CHECK-1004-02, CHECK-1005-01, CHECK-1005-02
describe('CHECK-1004, CHECK-1005: deep validation of an OpenAPI match that carries no operation', () => {
  const api = `openapi: 3.0.0
info: { title: t, version: '1' }
paths:
  /users:
    get:
      operationId: listUsers
      responses:
        '200':
          description: ok
          content:
            application/json:
              schema: { $ref: '#/components/schemas/User' }
components:
  schemas:
    User: { type: object, properties: { id: { type: string } } }
`;
  const openapi = (paths: string[]) => ({ type: 'openapi', paths, relation: 'implements' });

  /** E1, found by the schema name "User" */
  function useMapping(mapping: object, paths = ['api.yaml']): void {
    file('api.yaml', api);
    const model = new TestModel('entity', {
      lookupKeys: { openapi: () => 'User' },
      deepValidation: { openapi: { mapper: () => mapping as never } },
    });
    useConfig([[model, [{ id: 'E1', name: 'a' }]]], { sources: [openapi(paths)] });
  }

  it('CHECK-1005-02 validates the operation the mapping names by path and method', async () => {
    useMapping({ path: '/users', method: 'GET', responseProperties: [{ name: 'missing' }] });

    await checkCommand(undefined, {});

    expect(out()).toContain('Response property "missing" not found in operation "E1"');
    expect(out()).not.toContain('cannot be evaluated');
    expect(process.exitCode).toBeUndefined();
  });

  it('CHECK-1004-02 warns when the path has another method only', async () => {
    useMapping({ path: '/users', method: 'post' });

    await checkCommand(undefined, {});

    expect(out()).toContain('Method mismatch for "E1": expected POST, found GET');
    expect(process.exitCode).toBeUndefined();
  });

  it.each([
    ['names no method', { path: '/users', responseProperties: [{ name: 'id' }] }],
    ['names a path the document does not have', { path: '/nowhere', method: 'get' }],
  ])('CHECK-1005-02 fails when the mapping %s', async (_, mapping) => {
    useMapping(mapping);

    await checkCommand(undefined, {});

    expect(out()).toContain('Deep validation of "E1" cannot be evaluated');
    expect(process.exitCode).toBe(1);
  });

  it('CHECK-1005-01 does nothing for a mapping with no method, parameters or response properties', async () => {
    useMapping({ path: '/nowhere' });

    await checkCommand(undefined, { strict: true });

    expect(out()).toContain('All checks passed');
    expect(process.exitCode).toBeUndefined();
  });

  it('CHECK-1005-02 passes when one of the matched documents can be evaluated', async () => {
    file('segment.yaml', 'openapi: 3.0.0\npaths:\n  /User:\n    get:\n      responses: {}\n');
    useMapping({ path: '/users', method: 'get', responseProperties: [{ name: 'id' }] }, ['segment.yaml', 'api.yaml']);

    await checkCommand(undefined, { strict: true });

    expect(out()).toContain('All checks passed');
    expect(process.exitCode).toBeUndefined();
  });
});
