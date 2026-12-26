import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { stringify } from 'yaml';
import { repoRoot } from '../support/ssot-project.js';
import { impactCommand } from '../../src/cli/impact.js';

vi.mock('../../src/utils/config-loader.js');

const { loadConfig } = await import('../../src/utils/config-loader.js');
const mockedLoadConfig = vi.mocked(loadConfig);

function createMockModel(overrides: { id?: string; name?: string } = {}) {
  const id = overrides.id ?? 'test-model';
  return {
    id,
    name: overrides.name ?? 'TestModel',
    lintAll: vi.fn().mockReturnValue([]),
    getExporters: vi.fn().mockReturnValue([]),
    register: vi.fn(),
  };
}

function createMockConfig(models: ReturnType<typeof createMockModel>[], specData: unknown[] = []) {
  return {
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

// @verifies IMPACT-700-01, IMPACT-700-02, IMPACT-700-03, IMPACT-700-04, IMPACT-701-03, FR-032-01
describe('IMPACT-700: impactCommand', () => {
  let logSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    process.exitCode = undefined;
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
  });

  describe('IMPACT-700-01 orchestration: impact command completes for a known target', () => {
    it('IMPACT-700-01 outputs target info and reaches analysis phase for a valid ID in registry', async () => {
      const model = createMockModel();
      const specData = [
        { id: 'FR-001', relations: [{ type: 'satisfies', target: 'UC-001' }] },
        { id: 'UC-001', relations: [] },
      ];
      mockedLoadConfig.mockResolvedValue(createMockConfig([model], specData) as never);

      await impactCommand('FR-001', {});

      const progress = errorSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(progress).toContain('FR-001');
      expect(progress).toContain('Analyzing impact');
    });
  });

  describe('IMPACT-700-04 orchestration: the impacted elements are listed in the output', () => {
    it('IMPACT-700-04 displays impacted specs, components, and documents with their model type and depth', async () => {
      const requirement = createMockModel({ id: 'requirement' });
      const component = createMockModel({ id: 'component' });
      const document = createMockModel({ id: 'document' });
      mockedLoadConfig.mockResolvedValue({
        designDir: 'design',
        docsDir: 'docs',
        specsDir: 'specs',
        models: [requirement, component, document],
        specs: [
          {
            model: { id: 'requirement', register: requirement.register },
            data: [{ id: 'FR-001' }],
          },
          {
            model: { id: 'component', register: component.register },
            data: [{ id: 'CMP-001', relations: [{ type: 'implements', target: 'FR-001' }] }],
          },
          {
            model: { id: 'document', register: document.register },
            data: [{ id: 'DOC-001', relations: [{ type: 'describes', target: 'CMP-001' }] }],
          },
        ],
      } as never);

      await impactCommand('FR-001', {});

      const output = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(output).toContain('Direct impact (1)');
      expect(output).toContain('CMP-001 (component)');
      expect(output).toContain('Indirect impact (1)');
      expect(output).toContain('DOC-001 (document, depth: 2)');
      expect(output).toContain('Total: 2 impacted elements');
    });
  });

  describe('IMPACT-700-03 orchestration: depth option is parsed and passed', () => {
    it('IMPACT-700-03 outputs depth value from --depth option', async () => {
      const model = createMockModel();
      mockedLoadConfig.mockResolvedValue(createMockConfig([model], [{ id: 'FR-001' }]) as never);

      await impactCommand('FR-001', { depth: '5' } as never);

      const progress = errorSpy.mock.calls.map(c => String(c[0])).join('\n');
      expect(progress).toContain('Depth');
      expect(progress).toContain('5');
    });
  });

  describe('IMPACT-701-03 relations are the input of impact analysis', () => {
    const specs = [
      { id: 'FR-001', relations: [{ type: 'satisfies', target: 'UC-001' }] },
      { id: 'CMP-001', relations: [{ type: 'implements', target: 'FR-001' }] },
      { id: 'FR-003', note: 'FR-001' },
      { id: 'UC-001' },
    ];

    async function impactedIds(options: Record<string, unknown>): Promise<string[]> {
      mockedLoadConfig.mockResolvedValue(createMockConfig([createMockModel()], specs) as never);
      await impactCommand('FR-001', { format: 'json', ...options } as never);
      const stdout = logSpy.mock.calls.map(c => String(c[0])).join('\n');
      return (JSON.parse(stdout) as { impactedNodes: { id: string }[] }).impactedNodes.map(n => n.id);
    }

    it('IMPACT-701-03 follows relations in both directions by default and ignores IDs written in other fields', async () => {
      expect(await impactedIds({})).toEqual(['CMP-001', 'UC-001']);
    });

    it('IMPACT-701-03 --direction upstream follows only the relations the target declares', async () => {
      expect(await impactedIds({ direction: 'upstream' })).toEqual(['UC-001']);
    });

    it('IMPACT-701-03 --direction downstream follows only the relations declared to the target', async () => {
      expect(await impactedIds({ direction: 'downstream' })).toEqual(['CMP-001']);
    });

    it('IMPACT-701-03 reports each element at its shortest depth', async () => {
      mockedLoadConfig.mockResolvedValue(createMockConfig([createMockModel()], [
        { id: 'FR-001', relations: [{ type: 'refines', target: 'FR-002' }, { type: 'refines', target: 'FR-003' }] },
        { id: 'FR-002', relations: [{ type: 'refines', target: 'FR-003' }] },
        { id: 'FR-003' },
      ]) as never);
      await impactCommand('FR-001', { format: 'json' } as never);
      const result = JSON.parse(logSpy.mock.calls.map(c => String(c[0])).join('\n')) as {
        impactedNodes: { id: string; depth: number }[];
      };
      expect(result.impactedNodes.map(n => [n.id, n.depth])).toEqual([['FR-002', 1], ['FR-003', 1]]);
    });
  });

  describe('orchestration: non-existent ID triggers exit(1)', () => {
    it('exits with code 1 when target ID is not found in registry', async () => {
      mockedLoadConfig.mockResolvedValue(createMockConfig([], []) as never);

      await impactCommand('NONEXIST-999', {});
      expect(process.exitCode).toBe(1);
    });
  });
});

/**
 * Test design (`impact` with `ssot.fragments`):
 *  - Question: does `impact <ID of a requirement>` list the blocks of code and the tests tied to it, when only `ssot.fragments` reads the annotations?
 *    Source: FR-018-01. Method: a git repository with a requirement, a design item that satisfies it, another design item, and a source, a test, a
 *    workflow and a generated file; the configs have `fragments` only, `sources` only, and both. Criterion: the exact list for `fragments`, with the test
 *    that names the acceptance criterion of the design item and without the helper of the tests and the fragment of the other design item; the
 *    list for `sources` as it is without `fragments`; no place twice with both.
 */
// @verifies FR-018-01, IMPACT-705
describe('impact lists the blocks of code and the tests that the fragments tie to a requirement', { timeout: 60_000 }, () => {
  let directory: string;
  let output: string[];
  let errors: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const design = (id: string, satisfiesTargets: string[]) => ({
    id,
    title: id,
    statement: 'The total is the sum of the prices.',
    derivedFrom: satisfiesTargets.length > 0 ? 'requirement' : 'implementation',
    satisfiesTargets,
    appliesTo: { languages: ['ts'] },
    acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
  });
  const FRAGMENTS = {
    fragments: [{ sources: ['src/total.ts'], tests: ['test/**/*.test.ts'] }],
    files: [{ files: ['.github/workflows/*.yml'], items: ['DS-1'] }],
    generated: [{ files: ['src/generated.ts'], items: ['DS-1'] }],
  };
  const SOURCES = [
    { type: 'annotation', paths: ['src/total.ts'], relation: 'implements' },
    { type: 'annotation', paths: ['test/**/*.test.ts'], relation: 'verifiedBy' },
  ];
  const impact = async (ssot: object, sources: object[] | undefined, format = 'json') => {
    mockedLoadConfig.mockResolvedValue({ designDir: 'design', rootDir: directory, ssot, ...(sources === undefined ? {} : { sources }) } as never);
    await impactCommand('FR-001', { format });
    return output.join('\n');
  };
  const locations = async (ssot: object, sources?: object[]) =>
    (JSON.parse(await impact(ssot, sources)) as { locations: { id: string; relation: string; location: string }[] }).locations;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-impact-'));
    output = [];
    errors = [];
    process.exitCode = undefined;
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation((...args) => void errors.push(args.join(' ')));
    cpSync(join(repoRoot, 'ssot', 'standard'), join(directory, 'standard'), { recursive: true });
    write(
      'ssot.config.yaml',
      stringify({
        contracts: ['standard'],
        instances: [
          { files: ['fr.yaml'], contract: 'speckeeper.functional-requirement@1.0.0' },
          { files: ['design.yaml'], contract: 'speckeeper.design-item@1.0.0' },
        ],
      }),
    );
    write(
      'fr.yaml',
      stringify({
        id: 'FR-001',
        level: 'L1',
        name: 'Totals',
        description: 'The order shows its total.',
        type: 'functional',
        priority: 'must',
        acceptanceCriteria: [{ id: 'FR-001-01', description: 'd', verificationMethod: 'test' }],
        confirmation: 'confirmed',
        basis: [{ kind: 'decision', note: 'n', ref: 'https://example.com/decision/1' }],
      }),
    );
    write('design.yaml', [design('DS-1', ['FR-001']), design('DS-2', [])].map((item) => stringify(item)).join('---\n'));
    write('src/total.ts', '/** The sum of the prices */\n// @implements DS-1\nexport const total = (prices: number[]) => prices.length;\n\n// @implements DS-2\nexport const CURRENCY = 1;\n');
    write('src/generated.ts', '// Code generated by x. DO NOT EDIT.\nexport const SCALE = 2;\n');
    write('.github/workflows/check.yml', 'name: check\n');
    write(
      'test/total.test.ts',
      "import { it } from 'vitest';\n\nconst PRICES = [1, 2];\n\n// @verifies DS-1-01\nit('sums the prices', () => PRICES);\n\n// @verifies FR-001-01\nit('shows the total', () => {});\n\n// @verifies DS-2\nit('has one currency', () => {});\n",
    );
    execFileSync('git', ['init', '-q'], { cwd: directory });
    execFileSync('git', ['add', '-A'], { cwd: directory });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });

  const OF_FRAGMENTS = [
    { id: 'FR-001', relation: 'verifiedBy', location: 'test/total.test.ts:9' },
    { id: 'DS-1', relation: 'implements', location: 'src/total.ts:3' },
    { id: 'DS-1', relation: 'verifiedBy', location: 'test/total.test.ts:6' },
    { id: 'DS-1', relation: 'implements', location: '.github/workflows/check.yml:1' },
    { id: 'DS-1', relation: 'implements', location: 'src/generated.ts:1' },
  ];

  it('FR-018-01 lists the code and the tests of a requirement and of its design items, with ssot.fragments only', async () => {
    expect(await locations(FRAGMENTS)).toEqual(OF_FRAGMENTS);
    output = [];
    const text = await impact(FRAGMENTS, undefined, 'text');
    for (const { id, relation, location } of OF_FRAGMENTS) expect(text).toContain(`  ${id} ${relation}: ${location}\n`);
    expect(process.exitCode).toBeUndefined();
  });

  it('lists each place once when sources read the same annotations', async () => {
    expect(await locations(FRAGMENTS, SOURCES)).toEqual(OF_FRAGMENTS);
  });

  it('keeps the places of the annotations as they are with sources only', async () => {
    expect(await locations({}, SOURCES)).toEqual([
      { id: 'DS-1', relation: 'implements', location: 'src/total.ts:2' },
      { id: 'FR-001', relation: 'verifiedBy', location: 'test/total.test.ts:8' },
    ]);
  });

  it('says why the fragments cannot be read, instead of an empty list without a word', async () => {
    rmSync(join(directory, '.git'), { recursive: true });
    expect(await locations(FRAGMENTS)).toEqual([]);
    expect(errors.join('\n')).toContain('The files that git tracks cannot be listed');
  });
});
