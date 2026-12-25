/**
 * Common lint items
 *
 * Checks that hold across every model, so they cannot be expressed as a
 * `LintRule` (which sees one spec at a time). ID uniqueness, reference
 * integrity, relation level constraints, circular references, orphan elements
 * and the phase gate are declared by the Contract speckeeper.spec-set
 * (contracts/); this module gives the design to the checks generated from it.
 * The review gate is the remaining item.
 *
 * Results are `LintResult`s, the same shape a model's own rules produce, so the
 * lint command reports both through one path.
 */
import { buildReferenceGraph, type LintResult, type SpecEntry } from './model.js';
import type { ModelLevel } from './relation.js';
import type { ReviewSetup } from '../review/checks.js';
import { REVIEW_LINT_RULES, runReviewGate } from '../review/gate.js';
import { buildReviewRegistry } from '../review/registry.js';
import type { ReviewRegistry } from '../review/types.js';
import {
  getPhaseIndex,
  isSlotUnresolved,
  PhaseSchema,
  type ConcretizationSlot,
  type Phase,
} from '../types/common.js';

/** Rule IDs of the common lint items */
export const COMMON_LINT_RULES = {
  /** Every element has an ID no other element uses */
  idUnique: 'id-unique',
  /** Every relation target resolves to a declared element */
  refExists: 'ref-exists',
  /** Every relation joins levels its type allows */
  relationLevel: 'relation-level',
  /** No cycle runs through one-way relations */
  relationCycle: 'relation-cycle',
  /** Every element takes part in at least one relation */
  orphan: 'orphan',
  /** No TBD is left unresolved once its deadline phase is reached */
  phaseTbd: 'phase-tbd',
  /** Review records: missing or stale, open blocking findings, orphaned records, judge changes */
  ...REVIEW_LINT_RULES,
} as const;

export interface DesignLintOptions {
  /**
   * Phase the gate runs against. Without one there is no deadline to compare
   * against, so the phase gate reports nothing.
   */
  phase?: Phase;
  /** The review setup; the review gate runs when it is given */
  review?: ReviewSetup;
  /** The registry the review gate reads (`loadReviewRegistry` of the project); default: the registry of `specs` */
  reviewRegistry?: ReviewRegistry;
  /** The registered models; the relation level check reads their levels */
  models?: ReadonlyArray<{ id: string; level?: ModelLevel }>;
}

/** The slot field the phase gate reads off a spec */
interface SlotBearingSpec {
  id: string;
  concretizationSlots?: ConcretizationSlot[];
}

/**
 * Parse a phase name coming from the CLI or the config file.
 * Throws on an unknown name so a misspelled phase fails instead of running a
 * gate that can never match.
 */
export function parsePhase(value: string, origin: string): Phase {
  const parsed = PhaseSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(
      `Unknown phase "${value}" (${origin}). Valid phases: ${PhaseSchema.options.join(', ')}`,
    );
  }
  return parsed.data;
}

/**
 * Run every common lint item over the whole design.
 *
 * Async because the review gate builds each target's packet, and a context
 * provider may be async.
 */
export async function runDesignLint(
  specs: SpecEntry[] | undefined,
  options: DesignLintOptions = {},
): Promise<LintResult[]> {
  return [
    ...(await runSpecSetChecks(specs, options)),
    ...(options.review ? await runReviewGate(options.review, options.reviewRegistry ?? buildReviewRegistry(specs)) : []),
  ];
}

/** Run the invariants of speckeeper.spec-set over the reference graph of the design */
async function runSpecSetChecks(
  specs: SpecEntry[] | undefined,
  { phase, models = [] }: DesignLintOptions,
): Promise<LintResult[]> {
  // Imported here so that only a lint run evaluates the generated checks
  const { validators } = await import('../ssot/generated/index.js');

  const { nodes, edges } = buildReferenceGraph(specs);
  const levelOfModel = new Map(models.map(model => [model.id, model.level]));
  const gate = phase ? getPhaseIndex(phase) : -1;
  const slots = phase ? concretizationSlots(specs, gate) : [];

  const violations = validators['speckeeper.spec-set@1.0.0'](
    {
      id: 'design',
      edges: edges.map(({ from, type, to }, at) => ({ at, from: String(from), type: String(type), to: String(to) })),
      slots: slots.map(({ specId, ...slot }, at) => ({ at, id: String(specId), ...slot })),
      phase: phase ?? '',
      gate,
    },
    {
      specs: nodes.map(({ id, model }, at) => ({
        at,
        id: String(id),
        model: String(model),
        level: String(levelOfModel.get(model) || ''),
      })),
    },
  );

  // The path of an item is `/<list>/<at>`: the list of the values above and the position in it
  const specIds: Record<string, string[]> = {
    specs: nodes.map(node => node.id),
    edges: edges.map(edge => edge.from),
    slots: slots.map(slot => slot.specId),
  };
  return violations.map(violation => {
    const [, list, at] = violation.path?.split('/') ?? [];
    // Anything but an item of an invariant means the checks did not run over the design
    if (violation.kind !== 'invariant' || violation.code === undefined || list === undefined) {
      throw new Error(`The common lint checks failed: ${violation.reason}`);
    }
    return {
      ruleId: violation.code,
      severity: violation.severity,
      message: violation.reason,
      specId: specIds[list]?.[Number(at)],
    };
  });
}

/**
 * The concretization slots of every spec, as the phase gate reads them: whether
 * a slot holds a TBD is read only for a slot the gate has reached.
 */
function concretizationSlots(specs: SpecEntry[] | undefined, gate: number) {
  return (specs ?? []).flatMap(entry => entry.data.flatMap(spec => {
    const { id, concretizationSlots: slots } = spec as SlotBearingSpec;
    return (slots ?? []).map(slot => {
      const deadline = getPhaseIndex(slot.mustDecideBy);
      return {
        specId: id,
        field: String(slot.field),
        mustDecideBy: String(slot.mustDecideBy),
        deadline,
        unresolved: deadline <= gate && isSlotUnresolved(slot),
      };
    });
  }));
}
