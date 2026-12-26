/**
 * The check of the signatures of the records of the verification. speckeeper checks none yet, so there is no checked signature: what a record says of its own signatures counts for
 * nothing. This is the one place that gives them: the state of a requirement (`assessVerification`) and the check of the roles (`checkRoles`) take no other.
 */
import type { SignatureRole, VerificationRecord } from './record.js';

// @implements ROLE-4
declare const checked: unique symbol;

/**
 * A signature that was checked: it is over the text of the record of `target` for this role (`signedText`), by this key, and the key may sign for the role. Only `checkedSignatures`
 * makes one. The mark `checked`, which no other module can write, keeps the entry of a record, which says the same of itself, from being taken for one.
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

/** The signatures of a record that are right */
// @implements ROLE-4, VERIFY-2
export function checkedSignatures(_record: VerificationRecord): readonly CheckedSignature[] {
  return [];
}
