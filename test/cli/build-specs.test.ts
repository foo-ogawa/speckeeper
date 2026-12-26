/**
 * Machine-readable build artifacts (specs/)
 *
 * BUILD-302: the JSON of the exporters + reference resolution graph
 * EXPORT-800: Aggregated JSON for machine processing
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { z } from 'zod';
import { buildCommand } from '../../src/cli/build.js';
import { Model, RelationSchema } from '../../src/core/model.js';
import { EntityModel } from '../fixtures/entity-model.ts';

vi.mock('../../src/utils/config-loader.js');

const { loadConfig } = await import('../../src/utils/config-loader.js');
const mockedLoadConfig = vi.mocked(loadConfig);

// ============================================================================
// A second model, so the reference graph is exercised across models.
// It defines no exporters: its specs must still reach the graph.
// ============================================================================

const ProbeSchema = z.object({
  id: z.string(),
  name: z.string(),
  relations: z.array(RelationSchema).optional(),
});

class ProbeModel extends Model<typeof ProbeSchema> {
  readonly id = 'probe';
  readonly name = 'Probe';
  readonly idPrefix = 'PR';
  readonly schema = ProbeSchema;
}

// ============================================================================
// Fixtures
// ============================================================================

const sampleEntity = {
  id: 'E-900',
  name: 'Sample',
  description: 'An entity with a relation to another model',
  attributes: [
    { name: 'id', type: 'uuid', required: true },
    { name: 'status', type: 'enum', enumValues: ['open', 'closed'], required: true },
  ],
  relations: [{ type: 'refines', target: 'PR-001' }],
};

const plainEntity = {
  id: 'E-901',
  name: 'Owner',
  description: 'Owner of a sample',
  attributes: [{ name: 'id', type: 'string', required: true }],
};

const probeSpecs = [
  { id: 'PR-001', name: 'Probe requirement', relations: [{ type: 'relatedTo', target: 'E-901' }] },
];

function configWith(entities: unknown[], probes: unknown[] = probeSpecs) {
  const entityModel = EntityModel.instance;
  const probeModel = ProbeModel.instance;
  return {
    rootDir: process.cwd(),
    designDir: 'design',
    docsDir: 'docs',
    specsDir: 'specs',
    models: [entityModel, probeModel],
    specs: [
      { model: entityModel, data: entities },
      { model: probeModel, data: probes },
    ],
  };
}

/** Absolute paths of every file below dir, recursively. */
function collectFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...collectFiles(full));
    else found.push(full);
  }
  return found;
}

// ============================================================================
// Tests
// ============================================================================

// @verifies BUILD-300-02, BUILD-302-01, BUILD-302-02, EXPORT-800-01, FR-033-01
describe('BUILD-300, BUILD-302, EXPORT-800: build writes machine-readable artifacts to specs/', () => {
  let tempDir: string;

  beforeEach(() => {
    vi.clearAllMocks();
    tempDir = mkdtempSync(join(tmpdir(), 'speckeeper-specs-'));
    vi.spyOn(process, 'cwd').mockReturnValue(tempDir);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('BUILD-302-01 places the JSON of an exporter under specs, one file for each entity', async () => {
    mockedLoadConfig.mockResolvedValue(configWith([sampleEntity, plainEntity]) as never);

    await buildCommand({});

    const schema = (id: string) => JSON.parse(readFileSync(join(tempDir, 'specs', 'schemas', 'entities', `${id}.json`), 'utf-8'));
    expect(schema('E-900')).toEqual({ $id: 'E-900.json', title: 'Sample', properties: ['id', 'status'] });
    expect(schema('E-901')).toEqual({ $id: 'E-901.json', title: 'Owner', properties: ['id'] });
  });

  it('BUILD-302-01 keeps markdown exporters in docsDir', async () => {
    mockedLoadConfig.mockResolvedValue(configWith([plainEntity]) as never);

    await buildCommand({});

    expect(existsSync(join(tempDir, 'docs', 'design', 'entities.md'))).toBe(true);
  });

  it('BUILD-302-02 writes the reference resolution graph to specs/index.json', async () => {
    mockedLoadConfig.mockResolvedValue(configWith([sampleEntity, plainEntity]) as never);

    await buildCommand({});

    const graph = JSON.parse(readFileSync(join(tempDir, 'specs', 'index.json'), 'utf-8'));

    expect(graph.nodes).toEqual([
      { id: 'E-900', model: 'entity' },
      { id: 'E-901', model: 'entity' },
      { id: 'PR-001', model: 'probe' },
    ]);
    expect(graph.edges).toEqual([
      { from: 'E-900', type: 'refines', to: 'PR-001' },
      { from: 'PR-001', type: 'relatedTo', to: 'E-901' },
    ]);
  });

  it('EXPORT-800-01 writes the aggregated JSON identically on repeated builds', async () => {
    mockedLoadConfig.mockResolvedValue(configWith([plainEntity, sampleEntity]) as never);

    const indexPath = join(tempDir, 'specs', 'index.json');

    await buildCommand({});
    const first = readFileSync(indexPath, 'utf-8');

    await buildCommand({});
    const second = readFileSync(indexPath, 'utf-8');

    expect(second).toBe(first);
    expect(first.endsWith('\n')).toBe(true);
  });

  it('BUILD-300-02 writes every file under specsDir as machine-readable JSON', async () => {
    mockedLoadConfig.mockResolvedValue(configWith([sampleEntity, plainEntity]) as never);

    await buildCommand({});

    const specsDir = join(tempDir, 'specs');
    const written = collectFiles(specsDir).sort();

    // The build must produce a machine-readable tree, and every file in it must parse.
    expect(written.length).toBeGreaterThan(0);
    for (const file of written) {
      const content = readFileSync(file, 'utf-8');
      expect(() => JSON.parse(content), file).not.toThrow();
    }
  });

  it('BUILD-302-01 the derivation of the schemas rejects an enum attribute that declares no values', () => {
    const brokenEntity = {
      id: 'E-902',
      name: 'Broken',
      description: 'Enum attribute without enumValues',
      attributes: [{ name: 'status', type: 'enum', required: true }],
    };
    expect(() => entitySchemas([brokenEntity])).toThrow(/attribute of type "enum" requires enumValues/);
  });

  it('BUILD-302-01 fails the build when an enum attribute declares no values', async () => {
    const brokenEntity = {
      id: 'E-902',
      name: 'Broken',
      description: 'Enum attribute without enumValues',
      attributes: [{ name: 'status', type: 'enum', required: true }],
    };
    mockedLoadConfig.mockResolvedValue(configWith([brokenEntity]) as never);

    await buildCommand({});

    expect(process.exitCode).toBe(1);
    expect(vi.mocked(console.error).mock.calls.flat().join(' ')).toContain('Build failed');
    expect(existsSync(join(tempDir, 'specs', 'schemas', 'entities'))).toBe(false);
  });
});
