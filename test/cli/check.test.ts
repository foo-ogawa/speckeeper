import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { checkCommand } from '../../src/cli/check.js';

vi.mock('../../src/utils/config-loader.js');
vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>();
  return {
    ...actual,
    existsSync: vi.fn(),
    readFileSync: vi.fn(),
  };
});

const { loadConfig } = await import('../../src/utils/config-loader.js');
const { existsSync, readFileSync } = await import('node:fs');
const mockedLoadConfig = vi.mocked(loadConfig);
const mockedExistsSync = vi.mocked(existsSync);
const mockedReadFileSync = vi.mocked(readFileSync);

function createMockModel(overrides: {
  id?: string;
  name?: string;
  externalSourcePath?: string | null;
  checkResult?: { success: boolean; errors: Array<{ message: string; specId?: string; field?: string }>; warnings: Array<{ message: string; specId?: string; field?: string }> };
  hasCoverageChecker?: boolean;
  coverageResult?: { total: number; covered: number; uncovered: number; coveragePercent: number; coveredItems: unknown[]; uncoveredItems: unknown[] };
} = {}) {
  const id = overrides.id ?? 'test-model';
  return {
    id,
    name: overrides.name ?? 'TestModel',
    getExternalSourcePath: vi.fn().mockReturnValue(overrides.externalSourcePath ?? null),
    check: vi.fn().mockReturnValue(overrides.checkResult ?? { success: true, errors: [], warnings: [] }),
    lintAll: vi.fn().mockReturnValue([]),
    getExporters: vi.fn().mockReturnValue([]),
    register: vi.fn(),
    getCoverageChecker: vi.fn().mockReturnValue(
      overrides.hasCoverageChecker
        ? { description: 'Test coverage', targetModel: 'requirement' }
        : null
    ),
    checkCoverage: vi.fn().mockReturnValue(overrides.coverageResult ?? null),
  };
}

function createMockConfig(models: ReturnType<typeof createMockModel>[]) {
  return {
    rootDir: process.cwd(),
    designDir: 'design',
    docsDir: 'docs',
    specsDir: 'specs',
    models,
    specs: models.map(m => ({
      model: { id: m.id, register: m.register },
      data: [{ id: 'SPEC-001' }],
    })),
  };
}

// @verifies COMMON-104-05, CHECK-602-01, CHECK-602-02, CHECK-602-04, CHECK-603-03, CHECK-603-04, CHECK-604-01, CHECK-604-03
describe('COMMON-104, CHECK-602, CHECK-603: checkCommand', () => {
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

  describe('CHECK-602-01 check runs for all models with external SSOT', () => {
    it('CHECK-602-01 check runs external SSOT consistency check for all models', async () => {
      const model = createMockModel({
        externalSourcePath: 'test/fixtures/data.yaml',
        checkResult: { success: true, errors: [], warnings: [] },
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig([model]) as never);
      mockedExistsSync.mockReturnValue(true);
      mockedReadFileSync.mockReturnValue('key: value' as never);

      await checkCommand('all', {});

      expect(model.getExternalSourcePath).toHaveBeenCalled();
      expect(model.check).toHaveBeenCalled();
      expect(process.exitCode).toBeUndefined();
    });
  });

  describe('COMMON-104-05, CHECK-602-04 only models with externalChecker are targeted', () => {
    it('CHECK-602-04 skips models without external source path', async () => {
      const model = createMockModel({ externalSourcePath: null });
      mockedLoadConfig.mockResolvedValue(createMockConfig([model]) as never);

      await checkCommand('all', {});

      expect(model.check).not.toHaveBeenCalled();
      expect(process.exitCode).toBeUndefined();
    });
  });

  describe('CHECK-603-03 orchestration: check errors and warnings are output and trigger exit', () => {
    it('CHECK-603-03 exits with code 1 and outputs error/warning messages from check results', async () => {
      const model = createMockModel({
        externalSourcePath: 'test/fixtures/data.json',
        checkResult: {
          success: false,
          errors: [{ message: 'Missing field', specId: 'SPEC-001', field: 'name' }],
          warnings: [{ message: 'Deprecated field', specId: 'SPEC-001', field: 'old_name' }],
        },
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig([model]) as never);
      mockedExistsSync.mockReturnValue(true);
      mockedReadFileSync.mockReturnValue('{"key": "value"}' as never);

      await checkCommand('all', {});

      expect(process.exitCode).toBe(1);
      const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(output).toContain('Missing field');
      expect(output).toContain('Deprecated field');
    });
  });

  describe('missing external file', () => {
    it('reports error when external source file does not exist', async () => {
      const model = createMockModel({ externalSourcePath: 'nonexistent.yaml' });
      mockedLoadConfig.mockResolvedValue(createMockConfig([model]) as never);
      mockedExistsSync.mockReturnValue(false);

      await checkCommand('all', {});

      expect(process.exitCode).toBe(1);
      const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(output).toContain('External source not found');
    });
  });

  describe('CHECK-604: coverage check', () => {
    it('runs coverage checks when --coverage option is specified', async () => {
      const model = createMockModel({
        hasCoverageChecker: true,
        coverageResult: {
          total: 10,
          covered: 10,
          uncovered: 0,
          coveragePercent: 100,
          coveredItems: [],
          uncoveredItems: [],
        },
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig([model]) as never);

      await checkCommand('all', { coverage: true });

      expect(model.getCoverageChecker).toHaveBeenCalled();
      expect(model.checkCoverage).toHaveBeenCalled();
      expect(process.exitCode).toBeUndefined();
    });
  });

  describe('CHECK-602-02 the type names a configured source type', () => {
    it('CHECK-602-02 fails when no source is configured and a type is named', async () => {
      mockedLoadConfig.mockResolvedValue(createMockConfig([createMockModel()]) as never);

      await checkCommand('bogus', {});

      const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(output).toContain('No source of type "bogus" is configured');
      expect(process.exitCode).toBe(1);
    });

    it('CHECK-602-02 checks every source without a type, and with all', async () => {
      mockedLoadConfig.mockResolvedValue(createMockConfig([createMockModel()]) as never);

      await checkCommand(undefined, {});
      await checkCommand('all', {});

      expect(process.exitCode).toBeUndefined();
    });
  });

  describe('--strict', () => {
    it('fails the run on warnings when strict is set, and only then', async () => {
      const model = createMockModel({
        externalSourcePath: 'test/fixtures/data.json',
        checkResult: { success: true, errors: [], warnings: [{ message: 'Deprecated field', specId: 'SPEC-001' }] },
      });
      mockedLoadConfig.mockResolvedValue(createMockConfig([model]) as never);
      mockedExistsSync.mockReturnValue(true);
      mockedReadFileSync.mockReturnValue('{"key": "value"}' as never);

      await checkCommand('all', {});
      expect(process.exitCode).toBeUndefined();

      await checkCommand('all', { strict: true });
      expect(process.exitCode).toBe(1);
    });
  });

  describe('no models', () => {
    it('completes successfully with no models', async () => {
      mockedLoadConfig.mockResolvedValue(createMockConfig([]) as never);

      await checkCommand('all', {});

      expect(process.exitCode).toBeUndefined();
    });
  });
});

// @verifies TRANSPARENCY-007-01, TRANSPARENCY-007-02, TRANSPARENCY-007-03
describe('TRANSPARENCY-007: an error of check names the spec, its file and the field', () => {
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

  it('TRANSPARENCY-007-03 check prints the field that the message does not name, and the file of the spec', async () => {
    const model = createMockModel({
      externalSourcePath: 'test/fixtures/data.txt',
      checkResult: {
        success: false,
        errors: [
          { message: 'No test file is found', specId: 'SPEC-001', field: 'source.path' },
          { message: 'Column "email" is missing', specId: 'SPEC-001', field: 'email' },
        ],
        warnings: [{ message: 'The file is old', specId: 'SPEC-001', field: 'source.age' }],
      },
    });
    const config = createMockConfig([model]);
    config.specs[0]!.data = [{ id: 'SPEC-001', _sourceFile: 'design/refs.yaml' }] as never;
    mockedLoadConfig.mockResolvedValue(config as never);
    mockedExistsSync.mockReturnValue(true);
    mockedReadFileSync.mockReturnValue('model: test-ref\nspecs:\n  - id: SPEC-001\n' as never);

    await checkCommand('all', {});

    const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
    expect(output).toContain('[SPEC-001] No test file is found\n    Field: source.path\n    File: design/refs.yaml:3');
    expect(output).toContain('[SPEC-001] Column "email" is missing\n    File: design/refs.yaml:3');
    expect(output).not.toContain('source.age');
    expect(process.exitCode).toBe(1);
  });
});
