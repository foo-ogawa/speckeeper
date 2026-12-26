/**
 * The roles of the SSOT (`speckeeper.role`: who makes, audits and approves), and what `check` finds when it compares them with the signatures of the evidence of what each
 * requirement is now: one key that signed as two roles that one must not hold together, and the signature of a role that is not there.
 *
 * It knows no role and no pair of its own: both are Instances of the project, and without them it says nothing. Who signed is told by the fingerprint of the key alone, never by
 * a name, an agent or a model. It checks no signature: it takes only those that were checked (`CheckedSignature` of src/review/signatures.ts), and what a file says of its own signature is none. It does not
 * tell a person from an agent, nor whether one person has two keys.
 */
import { compareStrings } from '../core/model.js';
import { reporterOf } from '../core/ssot-issues.js';
import type { SsotIssue, SsotSpecs, VerificationLevel } from '../core/ssot-specs.js';
import type { SignatureRole } from './evidence.js';
import type { CheckedSignature } from './signatures.js';

// @implements ROLE-2
const ROLE_CONTRACT = 'speckeeper.role';

/** The fields of a role that the check reads (`role.contract.yaml`) */
// @implements ROLE-2
interface RoleFields {
  heldBy?: string;
  signsAs?: SignatureRole;
  separatedFrom?: { target: string }[];
}

/** The roles of the SSOT by their IDs */
// @implements ROLE-2
const rolesOf = ({ items }: Pick<SsotSpecs, 'items'>): Map<string, RoleFields> =>
  new Map([...items].flatMap(([id, { contract, fields }]) => (contract === ROLE_CONTRACT ? [[id, fields as RoleFields] as const] : [])));

/** A role of a pair, with the kind of its signature */
// @implements ROLE-3
interface Side {
  id: string;
  kind: SignatureRole | undefined;
}

/** Whether a signature is one of a role */
// @implements ROLE-3
type Of = (signature: CheckedSignature) => boolean;

/** A requirement with the checked signatures of the evidence of what it is now */
// @implements ROLE-3
export interface SignedRequirement {
  id: string;
  level: VerificationLevel;
  signatures: readonly CheckedSignature[];
  /** An audit of what it is now counts. One without fails for that, and is asked for no signature of a role */
  audited: boolean;
}

/**
 * Compare the roles with the checked signatures of the evidence, at the levels that ask for signatures. `requirements` is undefined when the check reads no evidence. A role with `signsAs` asks each
 * requirement for that signature, and where a role signs, the author signs too. Of the pairs of `separatedFrom`, written on either side, those whose two roles sign as different kinds are told by the keys, those of
 * one kind only where the signatures name their role (`roleId`), and the others are counted as told by no signature.
 */
// @implements ROLE-3
export function checkRoles(specs: Pick<SsotSpecs, 'items'>, requirements: readonly SignedRequirement[] | undefined): { issues: SsotIssue[]; summary: string } | undefined {
  const compared = (requirements ?? []).filter(({ level }) => level !== 'recorded');
  const signatures = (requirements ?? []).flatMap((requirement) => requirement.signatures);
  const roles = rolesOf(specs);
  if (roles.size === 0) return undefined;
  const issues: SsotIssue[] = [];
  const error = reporterOf(issues);
  const signing = new Map<SignatureRole, string[]>();
  for (const [id, { signsAs }] of roles) if (signsAs !== undefined) signing.set(signsAs, [...(signing.get(signsAs) ?? []), id]);

  const pairs = new Map([...roles].flatMap(([id, { separatedFrom = [] }]) => separatedFrom.map(({ target }) => [id, target].sort(compareStrings))).map((pair) => [pair.join(' and '), pair as [string, string]]));
  /** The pairs whose two roles sign, each with the signatures of one role and of the other that one key must not have made */
  const signed: { name: string; kinds: [SignatureRole, SignatureRole]; ofRole: [Of, Of] }[] = [];
  const untold: string[] = [];
  for (const [name, pair] of pairs) {
    const [a, b] = pair.map((id) => ({ id, kind: roles.get(id)?.signsAs })).sort((x, y) => ORDER.indexOf(x.kind!) - ORDER.indexOf(y.kind!)) as [Side, Side];
    const named = (kind: SignatureRole): boolean => signatures.some(({ role }) => role === kind) && signatures.every(({ role, roleId }) => role !== kind || roleId !== undefined);
    if (a.kind === undefined || b.kind === undefined || (a.kind === b.kind && !named(a.kind))) untold.push(name);
    if (a.kind === undefined || b.kind === undefined) continue;
    // a signature that names no role is one of each role of its kind, which tells nothing of two roles of that kind
    const ofRole = ({ id, kind }: Side): Of => ({ role, roleId }) => role === kind && (roleId === undefined ? a.kind !== b.kind : roleId === id);
    signed.push({ name, kinds: [a.kind, b.kind], ofRole: [ofRole(a), ofRole(b)] });
  }

  /** The signatures that each requirement needs, with the roles that sign so */
  const asked = new Map<SignatureRole, string[]>(signing.size === 0 ? [] : [['author', []], ...signing]);
  if (requirements === undefined && signing.size > 0) error('PROOF-014', `The evidence of the verification is to be signed (signsAs of ${[...signing.values()].flat().join(', ')}), and none is read: set the level of verification of ssot to signed or audited`);
  for (const { id, signatures: own, audited } of compared) {
    /** The pairs that one key holds, by the key and the two kinds of its signatures: one failure for all of them */
    const held = new Map<string, string[]>();
    for (const { name, kinds: [a, b], ofRole } of signed) {
      const [keys, others] = ofRole.map((of) => new Set(own.filter(of).map(({ key }) => key))) as [Set<string>, Set<string>];
      for (const key of keys) {
        if (!others.has(key)) continue;
        const said = `One key (${key}) signed the evidence of what the requirement is now as ${a === b ? `${a} of two roles` : `${a} and as ${b}`}, and one must not hold both roles: `;
        held.set(said, [...(held.get(said) ?? []), name]);
      }
    }
    for (const [said, names] of held) error('PROOF-012', said + names.join(', '), id);
    const missing = audited ? [...asked].filter(([role]) => !own.some((signature) => signature.role === role)) : [];
    if (missing.length > 0) error('PROOF-013', `The evidence of what the requirement is now has no checked signature as ${missing.map(([role, ids]) => `${role}${ids.length > 0 ? ` (${ids.join(', ')})` : ''}`).join(', ')}`, id);
  }

  const people = [...roles.values()].filter(({ heldBy }) => heldBy === 'human').length;
  const summary =
    `Roles: ${roles.size}; ${requirements !== undefined && compared.length === 0 ? 'not compared with the signatures, as the level recorded asks for none; ' : ''}that sign the evidence ${[...signing.values()].flat().length}, held by people only (which no key tells) ${people}; checked signatures ${signatures.length}\n` +
    `  Pairs that one must not hold: ${pairs.size}; told by the keys ${pairs.size - untold.length}, told by no signature ${untold.length}${untold.length === 0 ? '' : ` (${untold.join(', ')})`}`;
  return { issues, summary };
}

/** The order in which a message names two signatures: what was made, what was read of it */
// @implements ROLE-3
const ORDER: readonly SignatureRole[] = ['author', 'audit'];
