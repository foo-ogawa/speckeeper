/**
 * The fingerprints of what an item of the SSOT promises: a hash of each unit of a requirement, a design item or a decision that its code and its tests
 * have to keep. The fields that explain the item (`EXPLAINING`) and its relations are in none.
 */
import { canonicalJson, sha256 } from '../utils/canonical.js';
import { DECISION_CONTRACT, DESIGN_CONTRACT, RELATION_FIELDS, REQUIREMENT_CONTRACTS } from './ssot-names.js';

// @implements FINGERPRINT-5, FINGERPRINT-11
const EXPLAINING: ReadonlySet<string> = new Set(['title', 'rationale', 'notes', 'basis', 'confirmation', 'priority', 'type']);

/**
 * The fingerprints of an Instance by its units: `statement` (the name and the description of a requirement, the statement of a design item and of
 * a decision), the ID of each acceptance criterion, `values`, `appliesTo`, and of a requirement `acceptsInput` when it is true and `rigor` (the name of a level, without what the level asks for). A unit whose field is absent or empty has none, and so has an Instance
 * of another Contract. They are made of the values, so another way to write the same YAML does not change them.
 */
// @implements FINGERPRINT-5
export function itemFingerprints(contract: string, item: Readonly<Record<string, unknown>>): Map<string, string> {
  const units = new Map<string, string>();
  const requirement = REQUIREMENT_CONTRACTS.has(contract);
  if (!requirement && contract !== DESIGN_CONTRACT && contract !== DECISION_CONTRACT) return units;
  const add = (unit: string, value: unknown): void => void units.set(unit, sha256(canonicalJson(value)));

  add('statement', requirement ? { name: prose(item['name']), description: prose(item['description']) } : { statement: prose(item['statement']) });
  for (const criterion of (item['acceptanceCriteria'] as Record<string, unknown>[] | undefined) ?? []) {
    const { verificationMethods: methods, ...promise } = withoutRecord(criterion);
    const several = methods === undefined ? {} : { verificationMethods: Object.fromEntries(Object.entries(methods as Record<string, Record<string, unknown>[]>).map(([kind, ways]) => [kind, ways.map(withoutRecord)])) };
    add(String(criterion['id']), { ...promise, ...several, description: prose(criterion['description']) });
  }
  const values = (item['values'] as unknown[] | undefined) ?? [];
  if (values.length > 0) add('values', unordered(values));
  const appliesTo = item['appliesTo'] as Record<string, unknown> | undefined;
  if (appliesTo !== undefined) {
    add('appliesTo', Object.fromEntries(Object.entries(appliesTo).map(([field, value]) => [field, Array.isArray(value) ? unordered(value) : value])));
  }
  // it asks for an acceptance criterion of the robustness; false is what a field left out says
  if (requirement && item['acceptsInput'] === true) add('acceptsInput', true);
  if (requirement && item['rigor'] !== undefined) add('rigor', item['rigor']);
  return units;
}

/**
 * The fingerprints of an Instance that another one rests on (`dependsOn` and the like): its units, or for one of a Contract without units (a use case, a term, a component) one of
 * all its fields but those that explain it and its relations.
 */
// @implements FINGERPRINT-11
export function premiseFingerprints(contract: string, item: Readonly<Record<string, unknown>>): Map<string, string> {
  const units = itemFingerprints(contract, item);
  if (units.size > 0) return units;
  return new Map([['content', sha256(canonicalJson(Object.fromEntries(Object.entries(item).filter(([field]) => !EXPLAINING.has(field) && !RELATION_FIELDS.has(field)))))]]);
}

/** A criterion, or one way of its verification, without `evidence`: the record of the verification comes after the promise */
// @implements FINGERPRINT-5
function withoutRecord({ evidence: _evidence, ...rest }: Record<string, unknown>): Record<string, unknown> {
  return rest;
}

/** A text without the line breaks at its end, which the block styles of YAML (`|`, `>`) add to the text of a plain one */
// @implements FINGERPRINT-5
function prose(text: unknown): unknown {
  return typeof text === 'string' ? text.replace(/\n+$/, '') : text;
}

/** The elements of a list whose order tells nothing (languages, dialects, values), in one order */
// @implements FINGERPRINT-5
function unordered(list: readonly unknown[]): unknown[] {
  return list
    .map((value) => [canonicalJson(value), value] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, value]) => value);
}
