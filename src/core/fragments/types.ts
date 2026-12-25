/** The languages whose sources are read fragment by fragment. `ts` covers TypeScript and JavaScript (.ts .tsx .mts .cts .js .jsx .mjs .cjs). */
export type FragmentLanguage = 'ts' | 'go' | 'rust' | 'shell' | 'python' | 'php' | 'swift' | 'c';

/** A comment that immediately precedes a fragment (blank lines end the run; attributes, decorators and annotations between the comment and the fragment do not). */
export interface LeadingComment {
  /** 1-based line of the comment */
  line: number;
  /** The comment text without its markers (`//`, `#`, `/*`, `*\/`, a leading `*`) */
  text: string;
  /** `line`: `//` or `#`; `doc`: `///`, `//!`, `/** *\/` (JSDoc, PHPDoc, Rust and Swift doc comments); `block`: other `/* *\/` */
  style: 'line' | 'doc' | 'block';
}

export interface Fragment {
  /** 1-based first line of the fragment: its first attribute or decorator line if it has one (not the comment) */
  line: number;
  /** 1-based last line */
  endLine: number;
  /** declaration: an outermost declaration; method: a member of a class, struct, impl, trait, protocol or extension; statement: a run of outermost statements; test: a test */
  kind: 'declaration' | 'method' | 'statement' | 'test';
  /** The declared name; a method is `Owner.method`; a statement is `<statement>`; a test is its function name or, for a TS call such as it('…'), its title */
  name: string;
  leadingComments: LeadingComment[];
}

export interface FragmentScanner {
  language: FragmentLanguage;
  /**
   * The fragments of one file. `test` is true when a tests glob selected the file: its test units are `test`, and its other fragments (the helpers
   * of its tests) are read as in any file. A scanner whose language marks tests itself
   * (Rust `#[test]` and `#[cfg(test)]`) also tells them apart by the marks in a file of no tests glob. `path` is the path of the file, for a scanner whose parse
   * depends on it (TypeScript: JSX or not).
   */
  scan(content: string, options: { test: boolean; path?: string }): Fragment[];
}
