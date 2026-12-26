/**
 * The check of the signatures of the evidence. speckeeper checks none yet, so there is no checked signature: what an evidence file says of its own signature counts for
 * nothing. This is the one place that gives them: the judgment of a requirement (`assessConformance`) and the check of the roles (`checkRoles`) take no other.
 */
import type { NamedEvidence, SignatureRole } from './evidence.js';

// @implements ROLE-4
declare const checked: unique symbol;

/**
 * A signature that was checked: it is over the text of an evidence of `target` for this role (`evidenceText`), by this key, and the key may sign for the role. Only `checkedSignatures`
 * makes one. The mark `checked`, which no other module can write, keeps what a file says of its signature from being taken for one.
 */
// @implements ROLE-4
export interface CheckedSignature {
  readonly [checked]: true;
  target: string;
  role: SignatureRole;
  /** The role of the SSOT (`speckeeper.role`) that it is signed as, when the signature names one */
  roleId?: string;
  /** The fingerprint of the key */
  key: string;
}

/** The signatures of the evidence that are right, by the names of the files */
// @implements ROLE-4, EVIDENCE-1
export function checkedSignatures(_evidence: readonly NamedEvidence[]): ReadonlyMap<string, CheckedSignature> {
  return new Map();
}
