/**
 * The failures of the checks of `ssot` (`ssot-specs.ts`, `ssot-inventory.ts`, `ssot-coverage.ts`, `ssot-rules.ts`): one code for each kind of failure,
 * with what it means and its severity. An issue is made here only (`reporterOf`), so that none has a code outside the list and none is without one.
 *
 * A code is `<GROUP>-<number>`, as the codes of the review in `lint` (`REVIEW-001`), and `check` writes it before the message. It stays with its
 * kind of failure: a new kind takes the next number of its group, and the number of a kind that is gone is given to no other. A group names what
 * the failure is about, and is no prefix of the IDs of the Instances of speckeeper. `test/core/ssot-issues.test.ts` holds, for each code, a
 * project with that one fault.
 */
import type { SsotIssue } from './ssot-specs.js';

// @implements TRACE-24
interface IssueKind {
  severity: SsotIssue['severity'];
  meaning: string;
}

// @implements TRACE-24
export const SSOT_ISSUES = {
  // The tracked files and the roles that the settings give them
  'SOURCE-001': { severity: 'error', meaning: 'the files that git tracks cannot be listed' },
  'SOURCE-002': { severity: 'error', meaning: 'a tracked file cannot be read' },
  'SOURCE-003': { severity: 'error', meaning: 'a file is in no role' },
  'SOURCE-004': { severity: 'error', meaning: 'a file is in the globs of two roles' },
  'SOURCE-005': { severity: 'error', meaning: 'a file of sources or tests is of no fragment language' },
  'SOURCE-006': { severity: 'error', meaning: 'a file of files is of a fragment language' },
  'SOURCE-007': { severity: 'error', meaning: 'the syntax of a file cannot be read' },
  'SOURCE-008': { severity: 'error', meaning: 'a glob of a role selects no tracked file' },
  'SOURCE-009': { severity: 'error', meaning: 'a glob of `!` takes out no file' },
  'SOURCE-010': { severity: 'error', meaning: 'a line of a role of files names no ID' },
  'SOURCE-011': { severity: 'error', meaning: 'a line of a role of files names an ID that no Instance has' },
  'SOURCE-012': { severity: 'error', meaning: 'a generated file differs from the sha256 of its registry' },
  'SOURCE-013': { severity: 'error', meaning: 'a generated file is told to be one by nothing' },

  // The annotations of the fragments
  'ANNOTATION-001': { severity: 'error', meaning: 'an annotation names an unknown ID' },
  'ANNOTATION-002': { severity: 'error', meaning: 'an annotation lists a word that is no ID' },
  'ANNOTATION-003': { severity: 'error', meaning: '@implements names an item of a kind that it may not name' },
  'ANNOTATION-004': { severity: 'error', meaning: '@verifies names an item of a kind that it may not name' },
  'ANNOTATION-005': { severity: 'error', meaning: 'an annotation is in a comment that is not read' },
  'ANNOTATION-006': { severity: 'error', meaning: '@verifies at the head of a file with tests is right before none of them' },
  'ANNOTATION-007': { severity: 'error', meaning: 'an implementation fragment has no @implements' },
  'ANNOTATION-008': { severity: 'error', meaning: 'a test has no @verifies' },
  'ANNOTATION-009': { severity: 'error', meaning: 'a helper of the tests belongs to no ID' },
  'ANNOTATION-010': { severity: 'error', meaning: 'the globs of sources hold no implementation fragment' },
  'ANNOTATION-011': { severity: 'error', meaning: 'the globs of tests hold no test' },
  'ANNOTATION-012': { severity: 'error', meaning: 'no fragment has an annotation' },
  'ANNOTATION-013': { severity: 'error', meaning: 'no annotation names an ID' },

  // What reaches no requirement
  'REACH-001': { severity: 'error', meaning: 'an implementation fragment or a file of files reaches a design item that satisfies no requirement' },
  'REACH-002': { severity: 'error', meaning: 'a file of files belongs to items that reach no requirement' },
  'REACH-003': { severity: 'error', meaning: 'a test verifies items that reach no requirement' },
  'REACH-004': { severity: 'error', meaning: 'the helpers of testSupport belong to items that reach no requirement' },
  'REACH-005': { severity: 'error', meaning: 'a generated file belongs to items that reach no requirement' },
  'REACH-006': { severity: 'error', meaning: 'a line of vendored or testData names items that reach no requirement' },
  'REACH-007': { severity: 'error', meaning: 'an implementation fragment implements items that reach no requirement' },

  // The Instances themselves
  'INSTANCE-001': { severity: 'error', meaning: 'two items hold one ID' },
  'INSTANCE-002': { severity: 'error', meaning: 'the evidence of an acceptance criterion is its own item' },
  'INSTANCE-003': { severity: 'error', meaning: 'the evidence of an acceptance criterion is no tracked file and no item' },
  'INSTANCE-004': { severity: 'error', meaning: 'a requirement names no use case' },
  'INSTANCE-005': { severity: 'error', meaning: 'there is no requirement that could name a use case' },
  'INSTANCE-006': { severity: 'error', meaning: 'a derived requirement does not say why it is needed' },
  'INSTANCE-007': { severity: 'error', meaning: 'a requirement that accepts input has no robust acceptance criterion' },
  'INSTANCE-008': { severity: 'error', meaning: 'two items that exclude each other are both in force' },
  'INSTANCE-009': { severity: 'error', meaning: 'the texts of two requirements were found to contradict each other, and no resolution is recorded' },

  // The requirements with their implementations, tests and results
  'REQUIREMENT-001': { severity: 'error', meaning: 'no implementation names a requirement' },
  'REQUIREMENT-002': { severity: 'error', meaning: 'no test names a requirement' },
  'REQUIREMENT-003': { severity: 'error', meaning: 'a result that names a requirement failed or was skipped (without fragments)' },
  'REQUIREMENT-004': { severity: 'error', meaning: 'no result is of a requirement' },

  // The coverage by language
  'COVERAGE-001': { severity: 'error', meaning: 'the mode of the coverage is unknown' },
  'COVERAGE-002': { severity: 'error', meaning: 'there is no implementation to count' },
  'COVERAGE-003': { severity: 'error', meaning: 'there is no test to count' },
  'COVERAGE-004': { severity: 'error', meaning: 'there is no acceptance criterion verified by test to count' },
  'COVERAGE-005': { severity: 'error', meaning: 'there is no item of a kind that a binding binds' },
  'COVERAGE-006': { severity: 'error', meaning: 'an item applies to no language' },
  'COVERAGE-007': { severity: 'error', meaning: 'an item is not covered in a language' },
  'COVERAGE-008': { severity: 'error', meaning: 'an acceptance criterion applies to no language' },
  'COVERAGE-009': { severity: 'error', meaning: 'an acceptance criterion is not covered in a language' },
  'COVERAGE-010': { severity: 'error', meaning: 'an acceptance criterion of an item of files and documents has no test' },
  'COVERAGE-011': { severity: 'error', meaning: 'the mode results has no result file to read' },
  'COVERAGE-012': { severity: 'error', meaning: 'the result files hold no result' },
  'COVERAGE-013': { severity: 'error', meaning: 'no result ties to a test' },
  'COVERAGE-014': { severity: 'error', meaning: 'an acceptance criterion verified otherwise than by a test has no record' },

  // The files of the test results and the ties of the results to the tests
  'RESULT-001': { severity: 'error', meaning: 'a pattern of results matches no file' },
  'RESULT-002': { severity: 'error', meaning: 'a result file cannot be read' },
  'RESULT-003': { severity: 'error', meaning: 'a result of a test failed or was skipped' },
  'RESULT-004': { severity: 'error', meaning: 'a result ties to two tests' },
  'RESULT-005': { severity: 'error', meaning: 'the results of a test cannot be told from those of the others of its file' },
  'RESULT-006': { severity: 'error', meaning: 'a skipped result may be of a test whose title is not known' },
  'RESULT-007': { severity: 'error', meaning: 'failed results tie to no test' },
  'RESULT-008': { severity: 'error', meaning: 'the results are of another commit or artifact' },
  'RESULT-009': { severity: 'error', meaning: 'nothing tells what the results are of' },
  'RESULT-010': { severity: 'error', meaning: 'the results are of no commit, as the working tree has changes' },

  // The values of the design items and decisions
  'VALUES-001': { severity: 'error', meaning: 'there is no value to compare' },
  'VALUES-002': { severity: 'error', meaning: 'two items give one property two values' },
  'VALUES-003': { severity: 'error', meaning: 'the name of an error is written in no fragment of its item' },
  'VALUES-004': { severity: 'error', meaning: 'the code of an item does not hold a value that the item says it holds' },
  'VALUES-005': { severity: 'error', meaning: 'an item says that code holds a value that is of files or documents only' },

  // The evidence of the verification of the requirements, and what each lacks
  'PROOF-001': { severity: 'error', meaning: 'the tests of a requirement have no passed result of what it is now' },
  'PROOF-002': { severity: 'error', meaning: 'no audit that counts approved what a requirement is now' },
  'PROOF-003': { severity: 'error', meaning: 'what a requirement rests on changed since it was approved, and no judgment of the impact is there' },
  'PROOF-004': { severity: 'error', meaning: 'a bad result of an audit has no answer' },
  'PROOF-005': { severity: 'error', meaning: 'no evidence with a checked signature tells who made what a requirement is now' },
  'PROOF-006': { severity: 'error', meaning: 'an approved requirement was changed without a reason and a basis' },
  'PROOF-007': { severity: 'error', meaning: 'a requirement with evidence was removed without a reason and a basis' },
  'PROOF-008': { severity: 'error', meaning: 'an evidence names an evidence file that is not there' },
  'PROOF-009': { severity: 'error', meaning: 'an evidence file is not what was written under its name' },
  'PROOF-010': { severity: 'error', meaning: 'a requirement names a level of strictness that the settings do not have' },
  'PROOF-011': { severity: 'error', meaning: 'there is no code for the verification' },
  'PROOF-012': { severity: 'error', meaning: 'one key signed the evidence of a requirement as two roles that one must not hold together' },
  'PROOF-013': { severity: 'error', meaning: 'the evidence of a requirement has no checked signature of a role that signs' },
  'PROOF-014': { severity: 'error', meaning: 'the roles sign the evidence, and none is read' },

  // The documents of docs
  'DOCUMENT-001': { severity: 'error', meaning: 'a document cannot be read' },
  'DOCUMENT-002': { severity: 'error', meaning: 'a line of a document is outside the marker blocks' },
  'DOCUMENT-003': { severity: 'error', meaning: 'the globs of docs select no document' },
  'DOCUMENT-004': { severity: 'error', meaning: 'embedoc.config.yaml names an unknown comment style' },
  'DOCUMENT-005': { severity: 'error', meaning: 'the text of a ssot_text block is not the one of the SSOT' },
  'DOCUMENT-006': { severity: 'error', meaning: 'a ssot_text block names an ID or a field that the SSOT does not have' },
} as const satisfies Record<`${string}-${number}`, IssueKind>;

/** The code of a kind of failure */
// @implements TRACE-24
export type SsotIssueCode = keyof typeof SSOT_ISSUES;

/** Report a failure by its code: `specId` is the ID that the failure is of, when it is of one */
// @implements TRACE-24
export type Report = (code: SsotIssueCode, message: string, specId?: string) => void;

/** The report that adds each failure to `issues`, with the severity of its kind */
// @implements TRACE-24
export const reporterOf =
  (issues: SsotIssue[]): Report =>
  (code, message, specId) =>
    void issues.push({ code, severity: SSOT_ISSUES[code].severity, message, ...(specId ? { specId } : {}) });
