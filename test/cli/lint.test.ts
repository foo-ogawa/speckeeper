import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import { lintCommand } from '../../src/cli/lint.js';
import type { LintCommandOptions } from '../../src/cli/lint.js';
import { requireField } from '../../src/core/dsl/lint-rules.js';
import { loadYamlSpecs, Model } from '../../src/core/model.js';

vi.mock('../../src/utils/config-loader.js');

const { loadConfig } = await import('../../src/utils/config-loader.js');
const mockedLoadConfig = vi.mocked(loadConfig);

const NoteSchema = z.object({ id: z.string(), body: z.string() });

function createMockModel(overrides: {
  id?: string;
  name?: string;
  lintResults?: Array<{ ruleId: string; severity: string; message: string; specId?: string }>;
} = {}) {
  const id = overrides.id ?? 'test-model';
  return {
    id,
    name: overrides.name ?? 'TestModel',
    lintAll: vi.fn().mockReturnValue(overrides.lintResults ?? []),
    safeParse: vi.fn().mockImplementation((data: unknown) => ({ success: true, data })),
    getReviewChecks: vi.fn().mockReturnValue([]),
    getExporters: vi.fn().mockReturnValue([]),
    register: vi.fn(),
  };
}

function createMockConfig(overrides: {
  models?: ReturnType<typeof createMockModel>[];
  specData?: unknown[];
} = {}) {
  const models = overrides.models ?? [createMockModel()];
  const specData = overrides.specData ?? [{ id: 'SPEC-001' }];
  return {
    rootDir: process.cwd(),
    designDir: 'design',
    docsDir: 'docs',
    specsDir: 'specs',
    models,
    specs: models.map(m => ({
      model: { id: m.id, register: m.register },
      data: specData,
    })),
  };
}

// @verifies LINT-400-01, LINT-401-01, LINT-401-03, LINT-402-01, LINT-402-03, FR-030-01
describe('LINT-400, LINT-402: lintCommand', () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    process.exitCode = undefined;
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
  });

  describe('LINT-401-01 orchestration: error-severity lint results trigger exit(1)', () => {
    it('LINT-401-01 calls lintAll and exits with code 1 when error-severity results exist', async () => {
      const model = createMockModel({
        lintResults: [
          { ruleId: 'id-unique', severity: 'error', message: 'Duplicate ID: SPEC-001', specId: 'SPEC-001' },
        ],
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig({ models: [model] }) as never);

      await lintCommand({});

      expect(model.lintAll).toHaveBeenCalledWith([{ id: 'SPEC-001' }]);
      expect(process.exitCode).toBe(1);
      const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(output).toContain('Duplicate ID: SPEC-001');
    });
  });

  describe('LINT-401-03 orchestration: error results from ref-check are reported', () => {
    it('LINT-401-03 exits with code 1 and outputs error message when lintAll returns ref-exists error', async () => {
      const model = createMockModel({
        lintResults: [
          { ruleId: 'ref-exists', severity: 'error', message: 'Referenced target not found: MISSING-001', specId: 'SPEC-002' },
        ],
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig({ models: [model] }) as never);

      await lintCommand({});

      expect(process.exitCode).toBe(1);
      const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(output).toContain('Referenced target not found');
    });
  });

  describe('LINT-402-01 orchestration: warning-severity results do not trigger exit', () => {
    it('LINT-402-01 calls lintAll, outputs warning, and completes without exit when only warnings exist', async () => {
      const model = createMockModel({
        lintResults: [
          { ruleId: 'custom-rule', severity: 'warning', message: 'Custom rule warning' },
        ],
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig({ models: [model] }) as never);

      await lintCommand({});

      expect(model.lintAll).toHaveBeenCalled();
      expect(process.exitCode).toBeUndefined();
      const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(output).toContain('Custom rule warning');
    });
  });

  describe('no issues', () => {
    it('returns success when no lint issues found', async () => {
      const model = createMockModel({ lintResults: [] });
      mockedLoadConfig.mockResolvedValue(createMockConfig({ models: [model] }) as never);

      await lintCommand({});

      expect(process.exitCode).toBeUndefined();
      const output = logSpy.mock.calls.map(c => c[0]).join('\n');
      expect(output).toContain('No issues found');
    });
  });

  describe('--format json', () => {
    it('LINT-402-03 outputs JSON carrying the rule ID, message, and target ID of each lint result', async () => {
      const model = createMockModel({
        lintResults: [
          { ruleId: 'test-rule', severity: 'warning', message: 'Test warning', specId: 'SPEC-001' },
        ],
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig({ models: [model] }) as never);

      const options: LintCommandOptions = { format: 'json' };
      await lintCommand(options);

      // The whole stdout is the JSON document: progress lines go to stderr
      const stdout = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      const parsed = JSON.parse(stdout);
      expect(parsed).toHaveProperty('issues');
      expect(parsed).toHaveProperty('errors');
      expect(parsed).toHaveProperty('warnings');
      expect(parsed.issues[0]).toEqual({
        rule: 'test-rule',
        severity: 'warning',
        message: 'Test warning',
        specId: 'SPEC-001',
        modelType: 'TestModel',
      });
    });
  });

  describe('--strict mode', () => {
    it('includes info-severity issues in output when strict is set', async () => {
      const model = createMockModel({
        lintResults: [
          { ruleId: 'info-rule', severity: 'info', message: 'Info-level notice' },
        ],
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig({ models: [model] }) as never);

      await lintCommand({ strict: true });

      const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(output).toContain('Info-level notice');
    });

    it('LINT-402-01 fails the run on warnings when strict is set, and only then', async () => {
      const model = createMockModel({
        lintResults: [{ ruleId: 'warn-rule', severity: 'warning', message: 'Warning-level issue' }],
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig({ models: [model] }) as never);

      await lintCommand({});
      expect(process.exitCode).toBeUndefined();

      await lintCommand({ strict: true });
      expect(process.exitCode).toBe(1);
    });

    it('filters out info-severity issues when strict is NOT set', async () => {
      const model = createMockModel({
        lintResults: [
          { ruleId: 'info-rule', severity: 'info', message: 'Info-level notice' },
        ],
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig({ models: [model] }) as never);

      await lintCommand({});

      const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(output).not.toContain('Info-level notice');
    });
  });

  describe('LINT-400-01: the lint command verifies the common lint items', () => {
    /** A config whose models declare no rules, so every issue comes from the common items */
    function commonItemsConfig(entries: Array<{ modelId: string; data: unknown[] }>) {
      return {
        rootDir: process.cwd(),
        designDir: 'design',
        docsDir: 'docs',
        specsDir: 'specs',
        models: entries.map(e => createMockModel({ id: e.modelId, name: e.modelId })),
        specs: entries.map(e => ({
          model: { id: e.modelId, register: vi.fn() },
          data: e.data,
        })),
      };
    }

    function output(): string {
      return logSpy.mock.calls.map(c => String(c[0])).join('\n');
    }

    it('LINT-400-01 verifies ID uniqueness across models and fails the run', async () => {
      mockedLoadConfig.mockResolvedValue(commonItemsConfig([
        { modelId: 'requirement', data: [{ id: 'FR-001' }] },
        { modelId: 'usecase', data: [{ id: 'FR-001' }] },
      ]) as never);

      await lintCommand({});

      expect(output()).toContain('id-unique');
      expect(output()).toContain('FR-001');
      expect(process.exitCode).toBe(1);
    });

    it('LINT-400-01 verifies reference integrity and fails the run', async () => {
      mockedLoadConfig.mockResolvedValue(commonItemsConfig([
        {
          modelId: 'requirement',
          data: [{ id: 'FR-001', relations: [{ type: 'satisfies', target: 'UC-404' }] }],
        },
      ]) as never);

      await lintCommand({});

      expect(output()).toContain('ref-exists');
      expect(output()).toContain('UC-404');
      expect(process.exitCode).toBe(1);
    });

    it('LINT-400-01 verifies orphan elements and the phase gate', async () => {
      mockedLoadConfig.mockResolvedValue(commonItemsConfig([
        {
          modelId: 'requirement',
          data: [
            { id: 'FR-001', concretizationSlots: [{ field: 'timeout', mustDecideBy: 'REQ' }] },
          ],
        },
      ]) as never);

      await lintCommand({ strict: true, phase: 'REQ' });

      expect(output()).toContain('orphan');
      expect(output()).toContain('phase-tbd');
      expect(output()).toContain('timeout');
      expect(process.exitCode).toBe(1);
    });

    it('LINT-400-01 verifies the level constraints of relations with the levels of the registered models', async () => {
      const config = commonItemsConfig([
        { modelId: 'usecase', data: [{ id: 'UC-001' }] },
        { modelId: 'screen', data: [{ id: 'SCR-001', relations: [{ type: 'satisfies', target: 'UC-001' }] }] },
        { modelId: 'requirement', data: [{ id: 'FR-001', relations: [{ type: 'refines', target: 'SCR-001' }] }] },
      ]);
      const levels: Record<string, string> = { usecase: 'L0', requirement: 'L1', screen: 'L3' };
      for (const model of config.models) Object.assign(model, { level: levels[model.id] });
      mockedLoadConfig.mockResolvedValue(config as never);

      await lintCommand({});

      expect(output()).toContain('relation-level');
      expect(output()).toContain('SCR-001');
      expect(output()).not.toContain('UC-001" to');
      expect(process.exitCode).toBe(1);
    });

    it('LINT-400-01 verifies circular references through one-way relations', async () => {
      mockedLoadConfig.mockResolvedValue(commonItemsConfig([
        {
          modelId: 'component',
          data: [
            { id: 'COMP-001', relations: [{ type: 'dependsOn', target: 'COMP-002' }] },
            { id: 'COMP-002', relations: [{ type: 'dependsOn', target: 'COMP-001' }] },
          ],
        },
      ]) as never);

      await lintCommand({});

      expect(output()).toContain('relation-cycle');
      expect(output()).toContain('COMP-001 → COMP-002 → COMP-001');
      expect(process.exitCode).toBe(1);
    });

    it('LINT-400-01 reports no common lint issue for a consistent design', async () => {
      mockedLoadConfig.mockResolvedValue(commonItemsConfig([
        {
          modelId: 'requirement',
          data: [{ id: 'FR-001', relations: [{ type: 'satisfies', target: 'UC-001' }] }],
        },
        { modelId: 'usecase', data: [{ id: 'UC-001' }] },
      ]) as never);

      await lintCommand({ strict: true, phase: 'OPS' });

      expect(output()).toContain('No issues found');
      expect(process.exitCode).toBeUndefined();
    });

    it('LINT-400-01 rejects a phase that is not a known phase', async () => {
      mockedLoadConfig.mockResolvedValue(commonItemsConfig([
        { modelId: 'requirement', data: [{ id: 'FR-001' }] },
      ]) as never);

      await lintCommand({ phase: 'NOPE' });

      expect(process.exitCode).toBe(1);
    });
  });

  describe('error handling', () => {
    it('propagates error when loadConfig throws', async () => {
      mockedLoadConfig.mockRejectedValue(new Error('Config not found'));

      await expect(lintCommand({})).rejects.toThrow('Config not found');
    });
  });

  describe('empty design', () => {
    it('completes successfully with no models', async () => {
      mockedLoadConfig.mockResolvedValue(createMockConfig({
        models: [],
        specData: [],
      }) as never);

      await lintCommand({});

      expect(process.exitCode).toBeUndefined();
    });
  });
});

// @verifies LINT-403-01, LINT-402-03
describe('LINT-401: lint --format github writes one workflow command a finding', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
  });

  it('LINT-401 escapes %, CR and LF in the message and the ID', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const model = createMockModel({
      lintResults: [{ ruleId: 'nl', severity: 'warning', message: '100%0A of\r\nit', specId: 'SPEC\n1' }],
    });
    mockedLoadConfig.mockResolvedValue(createMockConfig({ models: [model] }) as never);

    await lintCommand({ format: 'github' });

    expect(logSpy.mock.calls.map(c => c.join(' '))).toEqual(['::warning::100%250A of%0D%0Ait [nl] (SPEC%0A1)']);
  });
});

// @verifies TRANSPARENCY-007-01, TRANSPARENCY-007-02, TRANSPARENCY-007-03
describe('TRANSPARENCY-007: a finding names the spec, its file and the field', () => {
  class NoteModel extends Model<typeof NoteSchema> {
    readonly id = 'note';
    readonly name = 'Note';
    readonly idPrefix = 'NOTE';
    readonly schema = NoteSchema;
    readonly description = 'Notes';
    protected lintRules = [requireField<z.infer<typeof NoteSchema>>('body', 'error')];
  }

  let root: string;
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    process.exitCode = undefined;
    root = mkdtempSync(join(tmpdir(), 'speckeeper-lint-files-'));
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(root, { recursive: true, force: true });
  });

  /** Lints the specs of the files (name → text) and of the TypeScript data, and returns stdout */
  async function lint(files: Record<string, string>, data: unknown[], options: LintCommandOptions = {}): Promise<string> {
    const model = new NoteModel();
    const entries = Object.entries(files).flatMap(([name, text]) => {
      writeFileSync(join(root, name), text);
      return loadYamlSpecs(join(root, name), [model]).entries;
    });
    mockedLoadConfig.mockResolvedValue({
      rootDir: root, designDir: 'design', docsDir: 'docs', specsDir: 'specs', models: [model], specs: [...entries, { model, data }],
    } as never);
    await lintCommand(options);
    return logSpy.mock.calls.map(c => String(c[0])).join('\n');
  }

  const YAML = 'model: note\nspecs:\n  - id: NOTE-001\n    body: text\n  - id: NOTE-002\n    body: ""\n';

  it('TRANSPARENCY-007-02 lint names the file and the line of a spec that a YAML file holds', async () => {
    const output = await lint({ 'notes.yaml': YAML }, []);

    expect(output).toContain('[NOTE-002] body must not be empty\n    Rule: has-body\n    File: notes.yaml:5');
    expect(process.exitCode).toBe(1);
  });

  it('TRANSPARENCY-007-02 lint names every file that declares the ID, and only the file when it finds no line', async () => {
    const json = JSON.stringify({ model: 'note', specs: [{ id: 'NOTE-001', body: 'text' }] });
    const output = await lint({ 'a.yaml': YAML, 'b.json': json }, []);

    expect(output).toMatch(/\[NOTE-001\] ID "NOTE-001" is declared 2 times.*\n {4}Rule: id-unique\n {4}File: a\.yaml:3, b\.json$/m);
  });

  it('TRANSPARENCY-007-02 lint --format json carries the place of the spec, and github keeps its form', async () => {
    const parsed = JSON.parse(await lint({ 'notes.yaml': YAML }, [], { format: 'json' }));
    expect(parsed.issues.find((issue: { rule: string }) => issue.rule === 'has-body').locations).toEqual([{ file: 'notes.yaml', line: 5 }]);

    logSpy.mockClear();
    expect(await lint({ 'notes.yaml': YAML }, [], { format: 'github' })).toMatch(/^::error::body must not be empty \[has-body\] \(NOTE-002\)$/m);
  });

  it('TRANSPARENCY-007-03 lint names the field of a spec written in TypeScript, which has no file', async () => {
    const output = await lint({}, [{ id: 'NOTE-003', body: '' }, { id: 'NOTE-004' }]);

    expect(output).toContain('[NOTE-003] body must not be empty');
    expect(output).toMatch(/\[NOTE-004\] body: /);
    expect(output).not.toContain('File:');
  });
});
