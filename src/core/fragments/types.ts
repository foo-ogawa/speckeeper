import type { SourceComment } from './common.js';

/** The languages whose sources are read fragment by fragment. `ts` covers TypeScript and JavaScript (.ts .tsx .mts .cts .js .jsx .mjs .cjs). */
// @implements FRAG-1
export const FRAGMENT_LANGUAGES = ['ts', 'go', 'rust', 'shell', 'python', 'php', 'swift', 'c'] as const;
// @implements FRAG-1
export type FragmentLanguage = (typeof FRAGMENT_LANGUAGES)[number];

/** A comment that immediately precedes a fragment (blank lines end the run; attributes, decorators and annotations between the comment and the fragment do not). */
// @implements FRAG-2
export interface LeadingComment {
  /** 1-based line of the comment */
  line: number;
  /** The comment text without its markers (`//`, `#`, `/*`, `*\/`, a leading `*`) */
  text: string;
  /** `line`: `//` or `#`; `doc`: `///`, `//!`, `/** *\/` (JSDoc, PHPDoc, Rust and Swift doc comments); `block`: other `/* *\/` */
  style: 'line' | 'doc' | 'block';
}

/** A name that an import binds in its file, with the text of what it is of: the module, and the name there */
// @implements FINGERPRINT-6
export interface ImportedName {
  name: string;
  from: string;
}

// @implements FRAG-2
export interface Fragment {
  /** 1-based first line of the fragment: its first attribute or decorator line if it has one (not the comment) */
  line: number;
  /** 1-based last line */
  endLine: number;
  /** The offsets of its code in the text of the file with `\n` at the ends of its lines, from the first token (an attribute or a decorator too) */
  start: number;
  end: number;
  /** declaration: an outermost declaration; method: a member of a class, struct, impl, trait, protocol or extension; statement: a run of outermost statements; test: a test */
  kind: 'declaration' | 'method' | 'statement' | 'test';
  /**
   * The declared name; a method is `Owner.method`; a statement is `<statement>`; a test is its function name or, for a TS call such as it('…'), its
   * title, or, for a call of shared tests, its first argument when it is a string and else the function that it calls (`<call>` when it has no name)
   */
  name: string;
  leadingComments: LeadingComment[];
  /**
   * Gives the hash of the tokens of the fragment, without its comments and white space (`CodeTokens`): the same after a change of the layout or of
   * the comments, another after a change of a token. The tokens of the fragments inside it (the methods of a class) are not in it. It is made when it
   * is asked for, as most runs read none. A test of a whole file, which the inventory makes, has `FileFragments.fileFingerprint`.
   */
  fingerprint: () => string;
  /**
   * Gives what the head of the file says of the fragment: the imports whose names its tokens hold, and the lines that are of the whole file (`#!`, `//go:build`),
   * which have no name. An import is in no fragment, and code that takes a name from another module
   * is other code; one whose name no fragment holds (`import *`, a trait of Rust) is not told, and is counted by `FileFragments.unseen`
   */
  imports: () => ImportedName[];
  /**
   * Gives the texts of the tokens of the fragment and of the fragments inside it, as they are written (a string with its quotes), without the comments:
   * for the values that an item says its code holds
   */
  tokens: () => readonly string[];
  /**
   * What the titles of the results of a test are, when they are not `name`: the texts around the values that a title of `.each` takes
   * (`['adds ', ' to ', '']` of `adds %i to $b`); `unknown`, for a title that is no string (a variable, a template with values); `shared`,
   * for a call of a function that holds the tests (`sharedSuite(make)`), whose titles are in that function. A file of any language that is one
   * test has `shared` too: all the results of the file are its results
   */
  titles?: readonly string[] | 'unknown' | 'shared';
  /**
   * The statements of a run of a TS test file that may run tests whose titles are not known: one that holds a call of a test (a loop, a
   * condition), or a call of a function that may hold tests (no hook, and none of `vi` or `jest`), each with its line and its first line of text
   */
  unknownTests?: { line: number; name: string }[];
  /**
   * The first line of the text of an outermost statement of a TS test file that is no test, has `@verifies` before it and runs tests: a loop, a
   * condition or a constant that holds a call of a test, or an awaited call (`await suite(1)`)
   */
  holdsTests?: string;
}

// @implements FRAG-2
export interface FragmentScanner {
  language: FragmentLanguage;
  /**
   * The fragments of one file. `test` is true when a tests glob selected the file: its test units are `test`, and its other fragments (the helpers
   * of its tests) are read as in any file. A scanner whose language marks tests itself
   * (Rust `#[test]` and `#[cfg(test)]`) also tells them apart by the marks in a file of no tests glob. `path` is the path of the file, for a scanner whose parse
   * depends on it (TypeScript: JSX or not). `verifies` tells whether the comments before a fragment hold `@verifies`, for a scanner that takes an
   * annotated call as a test (TypeScript: a call of shared tests); the reader of the annotations gives it. A scanner that is told of syntax that it
   * cannot read throws `UnreadableSyntaxError` (TypeScript).
   */
  scan(content: string, options: ScanOptions): Fragment[];
}

/** A file that a scanner cannot read: `line` is the first place that it does not understand. The file has no fragments */
// @implements FRAG-3
export class UnreadableSyntaxError extends Error {
  // @implements FRAG-3
  constructor(message: string, readonly line: number) {
    super(message);
  }
}

// @implements FRAG-2
export interface ScanOptions {
  test: boolean;
  path?: string;
  /**
   * Takes the comments of the source as the scanner reads them, in order: for the annotations at the head of a test file. The TypeScript
   * scanner reads those before the first fragment only.
   */
  comments?: SourceComment[];
  verifies?: (comments: readonly LeadingComment[]) => boolean;
  /**
   * Takes the functions that give the fingerprint of what the file holds besides its declarations and tests (its statements and imports), of a test
   * file without a test, which is one test, and the number of the places of its code that are in no fragment and in no `imports` of one
   */
  file?: (fingerprint: () => string, unseen: () => number) => void;
}
