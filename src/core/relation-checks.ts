/**
 * The relation checks as functions, for a program that has relations and not a
 * whole design. They judge with the checks `speckeeper lint` runs: the levels
 * with the invariant relationLevel of the Contract speckeeper.spec-set
 * (contracts/), the cycles with the operation its invariant acyclic calls.
 */
import type { Int } from 'ssot-contracts/bc-authoring';
import { cycleClosingEdges } from 'ssot-contracts/operations';
import { SpecSet } from '../ssot/generated/speckeeper.spec-set@1.0.0.js';
import { PROPAGATION, RELATION_TYPES, type ModelLevel, type Relation, type RelationType } from './relation.js';

/**
 * Definition of relation constraints
 */
// @implements COMPATIBILITY-010, IMPACT-701
export interface RelationConstraint {
  /** Allowed target levels (all levels allowed if not specified) */
  allowedTargetLevels?: ModelLevel[];
  /** Level constraint rule */
  levelRule: 'source>target' | 'source>=target' | 'same' | 'any';
  /** Direction of impact propagation */
  propagation: 'forward' | 'backward' | 'both';
}

/**
 * Relation validation error
 */
// @implements COMPATIBILITY-010, IMPACT-701
export interface RelationValidationError {
  type: 'level_violation' | 'target_level_violation' | 'self_reference' | 'cycle_detected';
  message: string;
  relation: Relation;
  sourceId: string;
}

// @implements IMPACT-701
interface Edge {
  from: string;
  type: string;
  to: string;
}

/** The relations that relationLevel does not allow: the position of each and the problem */
// @implements IMPACT-701
function levelProblems(
  edges: Edge[],
  specs: Array<{ id: string; level: ModelLevel | undefined }>,
): Array<{ at: number } & Pick<RelationValidationError, 'type' | 'message'>> {
  const { items } = SpecSet.relationLevel(
    { id: 'relations', edges: edges.map((edge, at) => ({ at: at as Int, ...edge })), slots: [], phase: '', gate: -1 as Int },
    specs.map(({ id, level }, at) => ({ at: at as Int, id, model: '', level: level || '' })),
  );
  return items.map(({ path, reason }) => {
    const at = Number(path.slice('/edges/'.length));
    const { from, type, to } = edges[at];
    // The reason names the relation first, and then the problem
    const message = reason.slice(`Relation '${type}' of "${from}" to "${to}": `.length);
    const targetLevel = message.startsWith(`'${type}' relation target must be `);
    return { at, type: from === to ? 'self_reference' : targetLevel ? 'target_level_violation' : 'level_violation', message };
  });
}

/**
 * Validate level constraint for single relation
 *
 * @param sourceLevel - Source model level (set in _models/)
 * @param sourceSpecId - Source spec ID
 * @param relation - Relation
 * @param targetLevel - Target model level
 */
// @implements COMPATIBILITY-010, IMPACT-701
export function validateRelationLevel(
  sourceLevel: ModelLevel | undefined,
  sourceSpecId: string,
  relation: Relation,
  targetLevel: ModelLevel | undefined,
): RelationValidationError | null {
  // Of a type outside RELATION_TYPES only the self-reference is judged, which is the same for every type
  const type = RELATION_TYPES.includes(relation.type) ? relation.type : 'relatedTo';
  const [problem] = levelProblems(
    [{ from: sourceSpecId, type, to: relation.target }],
    [{ id: sourceSpecId, level: sourceLevel }, { id: relation.target, level: targetLevel }],
  );
  if (problem) return { type: problem.type, message: problem.message, relation, sourceId: sourceSpecId };

  // A type without constraints cannot be judged between two levels: reading them throws
  if (sourceLevel && targetLevel) void RELATION_CONSTRAINTS[relation.type].allowedTargetLevels;
  return null;
}

/**
 * Detect circular references: one error for every relation that closes a
 * cycle, naming the path of that cycle
 */
// @implements COMPATIBILITY-010, LINT-401
export function detectCycles(
  relations: Array<{ sourceId: string; targetId: string; type: RelationType }>,
): RelationValidationError[] {
  const relationOf = new Map(relations.map(({ sourceId, targetId, type }) => [`${sourceId}→${targetId}`, { type, target: targetId }]));

  return cycleClosingEdges(relations.map(({ sourceId, targetId }) => ({ from: sourceId, to: targetId }))).map(({ from, to, path }) => ({
    type: 'cycle_detected',
    message: `Circular reference detected: ${path.join(' → ')}`,
    relation: relationOf.get(`${from}→${to}`)!,
    sourceId: from,
  }));
}

/**
 * Constraint definitions per relation type, for reading: they are what
 * relationLevel answers for every pair of levels, so a change of this object
 * changes no check.
 *
 * Level hierarchy:
 *   L0 (Business) → L1 (Requirements) → L2 (Design) → L3 (Implementation)
 *   Abstract ───────────────────────────→ Concrete
 */
// @implements COMPATIBILITY-010, IMPACT-701
export const RELATION_CONSTRAINTS: Record<RelationType, RelationConstraint> = readConstraints();

// @implements IMPACT-701
function readConstraints(): Record<RelationType, RelationConstraint> {
  const levels: ModelLevel[] = ['L0', 'L1', 'L2', 'L3'];
  const types = Object.keys(PROPAGATION) as RelationType[];
  const pairs = types.flatMap(type => levels.flatMap((source, s) => levels.map((target, t) => ({ type, source, target, order: Math.sign(s - t) }))));
  const problems = new Map(levelProblems(
    pairs.map(({ type, source, target }) => ({ from: `source ${source}`, type, to: `target ${target}` })),
    levels.flatMap(level => [{ id: `source ${level}`, level }, { id: `target ${level}`, level }]),
  ).map(({ at, type }) => [pairs[at], type]));

  return Object.fromEntries(types.map(type => {
    const ofType = pairs.filter(pair => pair.type === type);
    const allowed = levels.filter(level => ofType.some(pair => pair.target === level && problems.get(pair) !== 'target_level_violation'));
    /** Whether a relation to a more concrete (-1), the same (0) or a more abstract (1) level is a violation */
    const violates = (order: number) => ofType.some(pair => pair.order === order && problems.get(pair) === 'level_violation');
    const constraint: RelationConstraint = {
      ...(allowed.length < levels.length ? { allowedTargetLevels: allowed } : {}),
      levelRule: violates(0) ? 'source>target' : violates(1) ? 'same' : violates(-1) ? 'source>=target' : 'any',
      propagation: PROPAGATION[type],
    };
    return [type, constraint];
  })) as Record<RelationType, RelationConstraint>;
}
