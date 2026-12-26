import { describe, it, expect } from 'vitest';
import {
  EDGE_VOCABULARY,
  normalizeLabel,
  resolveEdges,
  isCheckEdge,
} from '../../src/scaffold/edge-vocabulary.js';
import type { MermaidEdge, MermaidNode } from '../../src/scaffold/types.js';

function makeNode(id: string, classes: string[], label?: string): MermaidNode {
  return { id, label: label ?? id, classes } as MermaidNode;
}

function makeEdge(
  sourceId: string,
  targetId: string,
  rawLabel: string | undefined,
  direction: 'forward' | 'bidirectional' = 'forward',
): MermaidEdge {
  return { sourceId, targetId, rawLabel, direction };
}

// ---------------------------------------------------------------------------
// Vocabulary structure
// ---------------------------------------------------------------------------

// @verifies IMPACT-702-01, IMPACT-702-05
describe('IMPACT-702: EDGE_VOCABULARY', () => {
  it('contains verifiedBy as check category', () => {
    const entry = EDGE_VOCABULARY.find(v => v.label === 'verifiedBy');
    expect(entry).toBeDefined();
    expect(entry!.category).toBe('check');
    expect(entry!.relationType).toBe('verifiedBy');
  });

  it('contains implements as check category', () => {
    const entry = EDGE_VOCABULARY.find(v => v.label === 'implements');
    expect(entry).toBeDefined();
    expect(entry!.category).toBe('check');
  });

  it('contains verifies as external category', () => {
    const entry = EDGE_VOCABULARY.find(v => v.label === 'verifies');
    expect(entry).toBeDefined();
    expect(entry!.category).toBe('external');
    expect(entry!.description).toContain('no checker');
  });

  it('contains refines as lint category', () => {
    const entry = EDGE_VOCABULARY.find(v => v.label === 'refines');
    expect(entry).toBeDefined();
    expect(entry!.category).toBe('lint');
  });

  it('has minimized entries — all with relationType', () => {
    for (const entry of EDGE_VOCABULARY) {
      expect(entry.relationType).toBeDefined();
    }
  });
});

// ---------------------------------------------------------------------------
// Category helpers
// ---------------------------------------------------------------------------

// @verifies COMMON-109-01, IMPACT-702-01
describe('category helpers', () => {
  it('isCheckEdge identifies check entries', () => {
    const impl = EDGE_VOCABULARY.find(v => v.label === 'implements')!;
    const vBy = EDGE_VOCABULARY.find(v => v.label === 'verifiedBy')!;
    expect(isCheckEdge(impl)).toBe(true);
    expect(isCheckEdge(vBy)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Label normalisation
// ---------------------------------------------------------------------------

// @verifies COMMON-109-01
describe('normalizeLabel', () => {
  it('matches exact vocabulary label', () => {
    const result = normalizeLabel('verifiedBy');
    expect(result).not.toBeNull();
    expect(result!.entry.label).toBe('verifiedBy');
  });

  it('matches case-insensitively', () => {
    const result = normalizeLabel('IMPLEMENTS');
    expect(result).not.toBeNull();
    expect(result!.entry.label).toBe('implements');
  });

  it('returns null for unknown label', () => {
    const result = normalizeLabel('totallyUnknownLabel');
    expect(result).toBeNull();
  });

  it('returns null for undefined', () => {
    const result = normalizeLabel(undefined);
    expect(result).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Edge resolution with diagnostics
// ---------------------------------------------------------------------------

// @verifies COMMON-109-01, IMPACT-702-02, IMPACT-702-03, IMPACT-702-04
describe('resolveEdges', () => {
  it('resolves known label between speckeeper nodes', () => {
    const nodes = new Map<string, MermaidNode>();
    nodes.set('FR', makeNode('FR', ['speckeeper']));
    nodes.set('UC', makeNode('UC', ['speckeeper']));

    const edges: MermaidEdge[] = [makeEdge('FR', 'UC', 'satisfies')];
    const { resolved, diagnostics } = resolveEdges(edges, nodes, 'speckeeper');

    expect(resolved).toHaveLength(1);
    expect(resolved[0].normalizedLabel).toBe('satisfies');
    expect(diagnostics).toHaveLength(0);
  });

  it('falls back to relatedTo for unknown label on speckeeper edge', () => {
    const nodes = new Map<string, MermaidNode>();
    nodes.set('FR', makeNode('FR', ['speckeeper']));
    nodes.set('UC', makeNode('UC', ['speckeeper']));

    const edges: MermaidEdge[] = [makeEdge('FR', 'UC', 'unknownRelation')];
    const { resolved, diagnostics } = resolveEdges(edges, nodes, 'speckeeper');

    expect(resolved).toHaveLength(1);
    expect(resolved[0].normalizedLabel).toBe('relatedTo');
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0].severity).toBe('warning');
  });

  it('keeps an edge without a label at a speckeeper node as relatedTo, with a warning, and only that of such a node', () => {
    const nodes = new Map<string, MermaidNode>();
    nodes.set('FR', makeNode('FR', ['speckeeper']));
    nodes.set('API', makeNode('API', ['openapi']));
    nodes.set('DB', makeNode('DB', []));

    const { resolved, diagnostics } = resolveEdges([makeEdge('FR', 'API', undefined), makeEdge('API', 'DB', undefined)], nodes, 'speckeeper');

    expect(resolved.map(({ sourceId, targetId, normalizedLabel }) => [sourceId, targetId, normalizedLabel])).toEqual([['FR', 'API', 'relatedTo'], ['API', 'DB', '']]);
    expect(diagnostics.map(({ severity, context }) => [severity, context])).toEqual([['warning', 'FR → API']]);
  });

  it('warns when implements is speckeeper→speckeeper', () => {
    const nodes = new Map<string, MermaidNode>();
    nodes.set('FR', makeNode('FR', ['speckeeper']));
    nodes.set('SR', makeNode('SR', ['speckeeper']));

    const edges: MermaidEdge[] = [makeEdge('FR', 'SR', 'implements')];
    const { diagnostics } = resolveEdges(edges, nodes, 'speckeeper');

    const implWarning = diagnostics.find(d => d.message.includes('"implements" should be speckeeper → external'));
    expect(implWarning).toBeDefined();
  });

  it('warns when verifiedBy is speckeeper→speckeeper', () => {
    const nodes = new Map<string, MermaidNode>();
    nodes.set('FR', makeNode('FR', ['speckeeper']));
    nodes.set('SR', makeNode('SR', ['speckeeper']));

    const edges: MermaidEdge[] = [makeEdge('FR', 'SR', 'verifiedBy')];
    const { diagnostics } = resolveEdges(edges, nodes, 'speckeeper');

    const vByWarning = diagnostics.find(d => d.message.includes('"verifiedBy" should be speckeeper → external'));
    expect(vByWarning).toBeDefined();
  });

  it('warns when verifiedBy target is not a test-like node', () => {
    const nodes = new Map<string, MermaidNode>();
    nodes.set('FR', makeNode('FR', ['speckeeper']));
    nodes.set('API', makeNode('API', ['openapi'], 'OpenAPI spec'));

    const edges: MermaidEdge[] = [makeEdge('FR', 'API', 'verifiedBy')];
    const { diagnostics } = resolveEdges(edges, nodes, 'speckeeper');

    const targetWarning = diagnostics.find(d => d.message.includes('does not appear to be a test node'));
    expect(targetWarning).toBeDefined();
  });

  it('does not warn when verifiedBy target is a test class', () => {
    const nodes = new Map<string, MermaidNode>();
    nodes.set('FR', makeNode('FR', ['speckeeper']));
    nodes.set('UT', makeNode('UT', ['test'], 'Unit Tests'));

    const edges: MermaidEdge[] = [makeEdge('FR', 'UT', 'verifiedBy')];
    const { diagnostics } = resolveEdges(edges, nodes, 'speckeeper');

    const targetWarning = diagnostics.find(d => d.message.includes('does not appear to be a test node'));
    expect(targetWarning).toBeUndefined();
  });

  it.each<[string, MermaidNode, boolean]>([
    ['with the class test', makeNode('N', ['test']), false],
    ['with the class e2e-test', makeNode('N', ['e2e-test']), false],
    ['with the ID UT', makeNode('UT', []), false],
    ['with an ID that contains TEST', makeNode('MYTEST', []), false],
    ['with test in its label', makeNode('X', [], 'Unit test'), false],
    ['of an API', makeNode('API', ['openapi'], 'OpenAPI spec'), true],
    ['of implementation code', makeNode('IMPL', ['code'], 'Implementation'), true],
  ])('checks that the verifiedBy target is a test: a node %s', (_case, target, warns) => {
    const nodes = new Map<string, MermaidNode>([['FR', makeNode('FR', ['speckeeper'])], [target.id, target]]);

    const { diagnostics } = resolveEdges([makeEdge('FR', target.id, 'verifiedBy')], nodes, 'speckeeper');

    expect(diagnostics.map(d => d.message)).toEqual(
      warns ? [`"verifiedBy" target "${target.id}" does not appear to be a test node; verifiedBy is intended for test targets`] : [],
    );
  });

  it('does not check a verifiedBy target that no node declares', () => {
    const nodes = new Map<string, MermaidNode>([['FR', makeNode('FR', ['speckeeper'])]]);

    expect(resolveEdges([makeEdge('FR', 'API', 'verifiedBy')], nodes, 'speckeeper').diagnostics).toEqual([]);
  });

  it('IMPACT-702-04 resolves both an implements and a verifiedBy edge of one source node', () => {
    const nodes = new Map<string, MermaidNode>();
    nodes.set('FR', makeNode('FR', ['speckeeper']));
    nodes.set('API', makeNode('API', ['openapi'], 'OpenAPI spec'));
    nodes.set('UT', makeNode('UT', ['test'], 'Unit Tests'));

    const edges: MermaidEdge[] = [
      makeEdge('FR', 'API', 'implements'),
      makeEdge('FR', 'UT', 'verifiedBy'),
    ];
    const { resolved, diagnostics } = resolveEdges(edges, nodes, 'speckeeper');

    expect(resolved.map(e => [e.sourceId, e.targetId, e.normalizedLabel])).toEqual([
      ['FR', 'API', 'implements'],
      ['FR', 'UT', 'verifiedBy'],
    ]);
    expect(resolved.map(e => e.vocabulary.relationType)).toEqual(['implements', 'verifiedBy']);
    expect(diagnostics).toEqual([]);
  });

  it('IMPACT-702-02 resolves verifies from test code to implementation code', () => {
    const nodes = new Map<string, MermaidNode>();
    nodes.set('UT', makeNode('UT', ['test'], 'Unit Tests'));
    nodes.set('IMPL', makeNode('IMPL', ['code'], 'Implementation'));

    // The direction the label now carries: the test is the source, the code under
    // test is the target. Neither end is a speckeeper node.
    const { resolved, diagnostics } = resolveEdges(
      [makeEdge('UT', 'IMPL', 'verifies')],
      nodes,
      'speckeeper',
    );

    expect(resolved.map(e => [e.sourceId, e.targetId, e.normalizedLabel])).toEqual([
      ['UT', 'IMPL', 'verifies'],
    ]);
    expect(resolved[0].vocabulary.relationType).toBe('verifies');
    expect(diagnostics).toEqual([]);
  });

  it('IMPACT-702-04 flags only the offending edge when one of the two is invalid', () => {
    const nodes = new Map<string, MermaidNode>();
    nodes.set('FR', makeNode('FR', ['speckeeper']));
    // speckeeper → speckeeper makes the implements edge invalid; the verifiedBy edge stays valid.
    nodes.set('SR', makeNode('SR', ['speckeeper']));
    nodes.set('UT', makeNode('UT', ['test'], 'Unit Tests'));

    const edges: MermaidEdge[] = [
      makeEdge('FR', 'SR', 'implements'),
      makeEdge('FR', 'UT', 'verifiedBy'),
    ];
    const { resolved, diagnostics } = resolveEdges(edges, nodes, 'speckeeper');

    // Both edges are still resolved: the diagnostic on one does not drop the other.
    expect(resolved.map(e => e.normalizedLabel)).toEqual(['implements', 'verifiedBy']);
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0].context).toBe('FR → SR');
  });
});
