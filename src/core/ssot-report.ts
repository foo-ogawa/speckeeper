/**
 * What the check of the SSOT found, as data: the form of `ssot` in the output of `check --format json`. It counts and judges nothing by itself: each
 * number is the one that the summary of the text prints, and the verdict of a requirement is made of what the errors of the check are made of.
 */
import type { SsotVerification } from './ssot-coverage.js';

/** A number of all, with its share in percent (`percentOf`); without a share when there is nothing to count */
// @implements CHECK-609
export interface Share {
  count: number;
  percent: number | null;
}

/** The items of one kind, or the acceptance criteria, that are met in a language, of those that apply to it */
// @implements CHECK-609
export interface LanguageCount {
  language: string;
  met: number;
  total: number;
  percent: number | null;
  unmet: string[];
  /** Those that lack nothing in the language and are verified otherwise than by a test: they are not in `met` */
  verifiedWithoutTest: string[];
}

/** The IDs by how they are verified; a state of none is left out */
// @implements CHECK-609
export type VerificationIds = Partial<Record<SsotVerification, string[]>>;

/** The items of one kind */
// @implements CHECK-609
export interface KindCount {
  /** A binding of ssot.config.yaml binds a Contract of the kind; else there is nothing to count */
  bound: boolean;
  total: number;
  languages: LanguageCount[];
  verification: VerificationIds;
}

/** The coverage as data */
// @implements CHECK-609
export interface CoverageCount {
  designItems: KindCount;
  decisions: KindCount;
  requirements: KindCount;
  /** The acceptance criteria whose verification method is test, and how all criteria are verified */
  acceptanceCriteria: { met: number; total: number; percent: number | null; unmet: string[]; verification: VerificationIds };
}

/** A requirement in one of the languages that it applies to */
// @implements CHECK-609
export interface RequirementLanguage {
  language: string;
  /** It lacks nothing in the language: an implementation, and a test where one is asked for (in the mode `results`, one that passed) */
  met: boolean;
  implementation: boolean;
  /** How it is verified in the language; `unasked` where no test is asked for */
  verification: SsotVerification;
}

/** What the coverage says of a requirement */
// @implements CHECK-609
export interface RequirementCoverage {
  met: boolean;
  verification: SsotVerification;
  languages: RequirementLanguage[];
}

/**
 * The verdict of a requirement. `met`: it has code, and what verifies it — the tests that it is asked for (with `results`, with a passed result), or, for one that
 * is verified otherwise, the record of each acceptance criterion — and with `coverage`, it does in each of its languages, and (unless
 * `criteria: count`) each criterion that is verified by test has its test, and with `evidence: error` each has the records that it asks for. `none`: it has neither code nor a test nor a record. `partial`: the others.
 */
// @implements CHECK-609
export type Verdict = 'met' | 'partial' | 'none';

// @implements CHECK-609
export interface RequirementReport {
  id: string;
  /** The file of the Instance */
  file: string;
  verdict: Verdict;
  implementation: boolean;
  /** It has a test; one that is verified otherwise has one only when the test names it itself */
  test: boolean;
  testRequired: boolean;
  /** The results of its tests; null when the settings name no result file */
  result: 'passed' | 'failed' | 'none' | null;
  /** How it is verified; null without `coverage` */
  verification: SsotVerification | null;
  /** By language; empty without `coverage` */
  languages: RequirementLanguage[];
  criteria: {
    id: string;
    /** The methods of its verification that it names, and whether it needs all of them or any one */
    methods: string[];
    combination: 'all' | 'any';
    /** It has the records that its methods other than a test ask for (`evidence`) */
    record: boolean;
    /** How it is verified; null without `coverage` */
    verification: SsotVerification | null;
  }[];
}

/** The part of the summary that the settings decide: what is counted, and what does not fail */
// @implements CHECK-609
export interface SsotReport {
  /** `coverage.mode`; `none` without `coverage` (or with a mode that is not known): a test counts by its annotation, and no language is counted */
  mode: 'markers' | 'results' | 'none';
  /** `coverage.criteria`: whether an acceptance criterion without its test fails; null with the mode `none` */
  criteria: 'error' | 'count' | null;
  /** `coverage.evidence`: whether an acceptance criterion without the record that it asks for fails; null with the mode `none` */
  evidence: 'error' | 'count' | null;
  /** `requireRequirementTrace`: with `enforced: false`, its reason and the number of what reaches no requirement, by its role */
  requirementTrace: { enforced: true } | { enforced: false; reason: string; unreached: number; roles: Record<string, number> };
  counts: {
    requirements: number;
    implemented: Share;
    tested: Share;
    /** Verified otherwise than by a test, which no test names: they are not in `tested` */
    verifiedOtherwise: number;
    met: Share;
    partial: Share;
    none: Share;
  };
  /** Absent without `coverage` */
  coverage?: CoverageCount;
  requirements: RequirementReport[];
}

/** A ratio in percent, not rounded: 100 is all and 0 is none, and nothing else is. The text of the summary writes it in tenths (`percentage`) */
// @implements CHECK-609
export function percentOf(part: number, all: number): number | null {
  return all === 0 ? null : (part * 100) / all;
}

// @implements CHECK-609
export const shareOf = (count: number, all: number): Share => ({ count, percent: percentOf(count, all) });
