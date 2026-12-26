/**
 * LINT-401, IMPACT-701: relation level constraints and circular reference detection,
 * as lint reports them.
 */
import { describe, it, expect } from 'vitest';
import { runDesignLint } from '../../src/core/design-lint.js';
import { RELATION_TYPES, type ModelLevel, type RelationType } from '../../src/core/relation.js';

const LEVELS: ModelLevel[] = ['L0', 'L1', 'L2', 'L3'];
/** One model per level, and one without a level */
const models = [...LEVELS.map(level => ({ id: level as string, level })), { id: 'unlevelled' }];

function entry(model: string, ...specs: Array<{ id: string; relations?: Array<{ type: RelationType; target: string }> }>) {
  return { model: { id: model, register: () => {} }, data: specs };
}

async function messages(ruleId: string, specs: Parameters<typeof runDesignLint>[0]): Promise<string[]> {
  return (await runDesignLint(specs, { models })).filter(result => result.ruleId === ruleId).map(result => result.message);
}

/** The level violation of one relation from A-001 to X-001, or nothing */
async function levelProblem(source: string, type: RelationType, target: string): Promise<string[]> {
  return messages('relation-level', [
    entry(source, { id: 'A-001', relations: [{ type, target: 'X-001' }] }),
    entry(target, { id: 'X-001' }),
  ]);
}

// @verifies IMPACT-701-04, IMPACT-701-05
describe('IMPACT-701: relation level constraints', () => {
  describe('IMPACT-701-04: constraints are defined per relation type', () => {
    it('IMPACT-701-04 applies a different target-level constraint to each relation type', async () => {
      // implements only accepts an L1 target; verifiedBy only accepts L2/L3.
      expect(await levelProblem('L3', 'implements', 'L1')).toEqual([]);
      expect(await levelProblem('L3', 'implements', 'L3')).toEqual([
        `Relation 'implements' of "A-001" to "X-001": 'implements' relation target must be L1, but target is L3`,
      ]);
      expect(await levelProblem('L1', 'verifiedBy', 'L3')).toEqual([]);
      expect(await levelProblem('L1', 'verifiedBy', 'L1')).toEqual([
        `Relation 'verifiedBy' of "A-001" to "X-001": 'verifiedBy' relation target must be L2 or L3, but target is L1`,
      ]);
    });

    it('IMPACT-701-04 allows each relation type exactly its target levels and level direction', async () => {
      const allowed: Partial<Record<RelationType, ModelLevel[]>> = {
        implements: ['L1'], satisfies: ['L0', 'L1'], refines: ['L0', 'L1'], verifies: ['L0', 'L1'], verifiedBy: ['L2', 'L3'],
      };
      const direction: Partial<Record<RelationType, (source: number, target: number) => boolean>> = {
        implements: (s, t) => s > t, refines: (s, t) => s > t, satisfies: (s, t) => s >= t, dependsOn: (s, t) => s >= t, includes: (s, t) => s === t,
      };
      for (const type of RELATION_TYPES) {
        for (const [s, source] of LEVELS.entries()) {
          for (const [t, target] of LEVELS.entries()) {
            const holds = (allowed[type]?.includes(target) ?? true) && (direction[type]?.(s, t) ?? true);
            expect((await levelProblem(source, type, target)).length, `${type} ${source} -> ${target}`).toBe(holds ? 0 : 1);
          }
        }
      }
    });
  });

  describe('IMPACT-701-05: level violations are detected', () => {
    it('IMPACT-701-05 reports a level violation when source is not more concrete than target', async () => {
      // refines requires source>target, so L1 → L1 is a violation.
      expect(await levelProblem('L2', 'refines', 'L1')).toEqual([]);
      expect(await levelProblem('L1', 'refines', 'L1')).toEqual([
        `Relation 'refines' of "A-001" to "X-001": 'refines' requires source (L1) to be more concrete than target (L1)`,
      ]);
    });

    it('IMPACT-701-05 reports a level violation when a same-level relation crosses levels', async () => {
      expect(await levelProblem('L1', 'includes', 'L1')).toEqual([]);
      expect(await levelProblem('L1', 'includes', 'L2')).toEqual([
        `Relation 'includes' of "A-001" to "X-001": 'includes' requires source (L1) and target (L2) to be same level`,
      ]);
    });

    it('IMPACT-701-05 reports a self reference regardless of level', async () => {
      for (const model of ['L1', 'unlevelled']) {
        expect(await messages('relation-level', [entry(model, { id: 'A-001', relations: [{ type: 'relatedTo', target: 'A-001' }] })])).toEqual([
          `Relation 'relatedTo' of "A-001" to "A-001": Self-reference is not allowed: A-001 → A-001`,
        ]);
      }
    });

    it('IMPACT-701-05 skips the level check when either level is unknown', async () => {
      expect(await levelProblem('unlevelled', 'refines', 'L1')).toEqual([]);
      expect(await levelProblem('L1', 'refines', 'unlevelled')).toEqual([]);
    });

    it('IMPACT-701-05 judges an ID declared by several models at the level of the last of them by model ID', async () => {
      const results = await messages('relation-level', [
        entry('L3', { id: 'A-001' }),
        entry('L1', { id: 'A-001', relations: [{ type: 'includes', target: 'X-001' }] }),
        entry('L3', { id: 'X-001' }),
      ]);

      expect(results).toEqual([]);
    });
  });
});

// @verifies LINT-401-04
describe('LINT-401: circular references', () => {
  /** The cycles through dependsOn relations, each pair being one relation */
  function cycles(...relations: Array<[source: string, target: string]>): Promise<string[]> {
    const ids = [...new Set(relations.flat())];
    return messages('relation-cycle', [
      entry('L1', ...ids.map(id => ({ id, relations: relations.filter(([source]) => source === id).map(([, target]) => ({ type: 'dependsOn' as const, target })) }))),
    ]);
  }

  describe('LINT-401-04: circular references are detected', () => {
    it('LINT-401-04 returns no error for an acyclic relation graph', async () => {
      expect(await cycles(['FR-001', 'UC-001'], ['UC-001', 'TERM-001'], ['FR-002', 'UC-001'])).toEqual([]);
    });

    it('LINT-401-04 detects a cycle and names every node on the cycle path', async () => {
      expect(await cycles(['FR-001', 'FR-002'], ['FR-002', 'FR-003'], ['FR-003', 'FR-001'])).toEqual([
        'Circular reference detected: FR-001 → FR-002 → FR-003 → FR-001',
      ]);
    });

    it('LINT-401-04 detects a direct two-node cycle', async () => {
      expect(await cycles(['FR-001', 'FR-002'], ['FR-002', 'FR-001'])).toEqual([
        'Circular reference detected: FR-001 → FR-002 → FR-001',
      ]);
    });

    it('LINT-401-04 reports no cycle through an element that only leads into one', async () => {
      expect(await cycles(['FR-001', 'FR-002'], ['FR-002', 'FR-001'], ['FR-003', 'FR-001'])).toEqual([
        'Circular reference detected: FR-001 → FR-002 → FR-001',
      ]);
    });

    it('LINT-401-04 reports every cycle, also after the first one it finds', async () => {
      expect(await cycles(['FR-001', 'FR-002'], ['FR-002', 'FR-001'], ['FR-002', 'FR-003'], ['FR-003', 'FR-004'], ['FR-004', 'FR-003'])).toEqual([
        'Circular reference detected: FR-001 → FR-002 → FR-001',
        'Circular reference detected: FR-003 → FR-004 → FR-003',
      ]);
    });
  });
});

// @verifies COMMON-101-03
describe('COMMON-101-03: references are checked against the declared IDs', () => {
  it('COMMON-101-03 reports a target that no element declares', async () => {
    const specs = [entry('L1', { id: 'constructor', relations: [{ type: 'uses', target: 'toString' }] })];

    expect(await messages('ref-exists', specs)).toEqual([
      `Relation 'uses' of "constructor" targets "toString", which is not declared by any model`,
    ]);
  });
});
