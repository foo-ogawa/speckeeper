/**
 * The parts that the readers of the languages share: the text and style of a comment, the choice of the comments that lead a fragment, the
 * joining of consecutive statements, the fingerprints of the fragments, line numbers, bracket matching and the characters of names. A reader passes
 * what its language decides (which comment openings mark a doc comment, which comments trail code, which code lies between a comment and its
 * fragment, which characters are one operator, which line breaks end a statement).
 */
import { canonicalJson, normalizeLineEndings, sha256 } from '../../utils/canonical.js';
import type { Fragment, ImportedName, LeadingComment, ScanOptions } from './types.js';

/** A comment of the source, with what decides whether it leads a fragment */
// @implements FRAG-2
export interface SourceComment extends LeadingComment {
  /** 1-based last line */
  endLine: number;
  /**
   * True when the comment belongs to the code before it and does not lead what follows: code ends on the line where the comment begins
   * (or, in Python, the comment is at another indentation than the statement)
   */
  trailing: boolean;
}

/** A part of the run before a fragment: a comment, or code that belongs to the fragment (an attribute) and does not end the run */
// @implements FRAG-2
export type LeadingPiece = { comment: SourceComment } | { line: number; endLine: number };

/**
 * The comment `raw` (from its opening `//`, `/*` or `#` to its end) with its lines. `doc` matches the openings that make a comment of the
 * language a doc comment (each three characters long: `///`, `//!`, `/**`, `/*!`); the other comments are `block` (`/*`) or `line`.
 */
// @implements FRAG-2
export function sourceComment(raw: string, doc: RegExp | undefined, line: number, endLine: number, trailing: boolean): SourceComment {
  const isDoc = doc?.test(raw) ?? false;
  const block = raw.startsWith('/*');
  return {
    line,
    endLine,
    text: commentText(raw, isDoc ? 3 : raw.startsWith('#') ? 1 : 2, block),
    style: isDoc ? 'doc' : block ? 'block' : 'line',
    trailing,
  };
}

/**
 * The text of a comment without its markers: `markerLength` characters at the start, and for a block comment the closing `*\/` and a
 * leading `*` on each line.
 */
// @implements FRAG-2
function commentText(raw: string, markerLength: number, block: boolean): string {
  if (!block) return raw.slice(markerLength).trim();
  const body = raw.slice(markerLength, raw.length >= markerLength + 2 && raw.endsWith('*/') ? -2 : undefined);
  return body.split('\n').map((part) => part.trim().replace(/^\*\s?/, '').trim()).join('\n').trim();
}

/**
 * The comments that immediately precede a fragment whose first code is on `line`, from the pieces between the previous code and that code
 * (in source order). A blank line ends the run, and so does a comment that trails the code before the pieces; the code pieces (attributes,
 * decorators) do not, and a comment that trails one of them belongs to it: it is not a leading comment and does not end the run.
 */
// @implements FRAG-2
export function leadingComments(pieces: readonly LeadingPiece[], line: number): LeadingComment[] {
  const comments: LeadingComment[] = [];
  let top = line;
  for (let k = pieces.length - 1; k >= 0; k--) {
    const piece = pieces[k]!;
    const span = 'comment' in piece ? piece.comment : piece;
    if (span.endLine < top - 1) break;
    if ('comment' in piece) {
      if (!piece.comment.trailing) comments.push({ line: piece.comment.line, text: piece.comment.text, style: piece.comment.style });
      else if (!trailsCodePiece(pieces, k)) break;
    }
    top = span.line;
  }
  return comments.reverse();
}

/** True when the trailing comment `pieces[k]` trails a code piece: the last code piece before it ends on the line where it begins */
// @implements FRAG-2
function trailsCodePiece(pieces: readonly LeadingPiece[], k: number): boolean {
  const { line } = (pieces[k] as { comment: SourceComment }).comment;
  for (let j = k - 1; j >= 0; j--) {
    const piece = pieces[j]!;
    if (!('comment' in piece)) return piece.endLine === line;
  }
  return false;
}

/** The tokens of a lexer that keeps the comments apart, with the matching brackets */
// @implements FRAG-2
export interface Lexed<T extends { line: number; endLine: number }> {
  tokens: T[];
  /** The index of the matching bracket of each `(` `[` `{` `)` `]` `}`, -1 for the other tokens */
  match: Int32Array;
  comments: SourceComment[];
  /** The number of comments before each token */
  commentsBefore: Int32Array;
}

/**
 * The comments that lead the item whose first token is `first` and whose code begins at the token `code`: the comments before `first` and
 * between the attributes `attributes` (the first and last token of each, in order) that lie between `first` and `code`.
 */
// @implements FRAG-2
export function tokenLeadingComments<T extends { line: number; endLine: number }>(
  lexed: Lexed<T>,
  first: number,
  attributes: readonly (readonly [number, number])[],
  code: number,
): LeadingComment[] {
  const { tokens, comments, commentsBefore } = lexed;
  const pieces: LeadingPiece[] = [];
  let from = first > 0 ? commentsBefore[first - 1]! : 0;
  for (const [start, end] of attributes) {
    for (let c = from; c < commentsBefore[start]!; c++) pieces.push({ comment: comments[c]! });
    pieces.push({ line: tokens[start]!.line, endLine: tokens[end]!.endLine });
    from = commentsBefore[end]!;
  }
  for (let c = from; c < commentsBefore[code]!; c++) pieces.push({ comment: comments[c]! });
  return leadingComments(pieces, tokens[code]!.line);
}

/**
 * Add the statement fragment `statement`: it joins the statement fragment before it (which then ends where it ends) when `run` says that
 * no other item lies between them, it has no leading comment, and no blank line lies between them.
 */
// @implements FRAG-2
export function pushStatement(fragments: FoundFragment[], statement: FoundFragment, run: boolean): void {
  const previous = fragments[fragments.length - 1];
  if (run && previous?.kind === 'statement' && statement.leadingComments.length === 0 && statement.line <= previous.endLine + 1) {
    previous.endLine = statement.endLine;
    previous.end = statement.end;
  } else {
    fragments.push(statement);
  }
}

/** A part of a source, by its offsets */
// @implements FINGERPRINT-1
interface Range {
  start: number;
  end: number;
}

/**
 * What stands among the tokens for the layout that has a meaning: the end of a statement, a deeper and a shallower indentation (Python), and the place of the
 * fragments that are inside another one (Python, whose class runs its statements in their order)
 */
// @implements FINGERPRINT-1
export const MARKS = { end: 0, indent: 1, dedent: -1, inner: 2 } as const;
// @implements FINGERPRINT-1
type Mark = (typeof MARKS)[keyof typeof MARKS];

/**
 * The tokens of a source as its fingerprints read them, in the order of the source: each with its text as it is written (a string, a template
 * and a here-document with the white space in it), and the marks. Comments and the white space between tokens are not in it.
 */
// @implements FINGERPRINT-1
export class CodeTokens {
  // @implements FINGERPRINT-1
  private readonly texts: (string | Mark)[] = [];
  // @implements FINGERPRINT-1
  private readonly starts: number[] = [];
  /** The offset after the last token */
  // @implements FINGERPRINT-1
  private end = 0;
  /** True when the last token is an operator, which the next characters may go on */
  // @implements FINGERPRINT-1
  private open = false;

  /**
   * `operators` holds the operators of more than one character, each with its shorter beginnings, of a reader that reads an operator character by
   * character: `a --b` and `a - -b` are other tokens. Without those that no code can hold apart (`>>` of a language with `A<B<C>>`), as
   * nothing else tells the two. `closers` holds the tokens before which the end of a statement has no meaning. `ordered`: the place of the fragments inside
   * another one is a part of it.
   */
  // @implements FINGERPRINT-1
  constructor(
    private readonly src: string,
    private readonly operators: ReadonlySet<string> = new Set(),
    private readonly closers: readonly string[] = [],
    private readonly ordered = false,
  ) {}

  // @implements FINGERPRINT-1
  add(start: number, end: number, text = this.src.slice(start, end)): void {
    if (this.texts[this.texts.length - 1] === MARKS.end && this.closers.includes(text)) {
      this.texts.pop();
      this.starts.pop();
    }
    this.texts.push(text);
    this.starts.push(start);
    this.end = end;
    this.open = false;
  }

  /** Add the characters of an operator, which are one token with those right before them when `operators` has both together */
  // @implements FINGERPRINT-1
  operator(start: number, end: number): void {
    const last = this.texts.length - 1;
    const joined = this.open && this.end === start ? `${this.texts[last]}${this.src.slice(start, end)}` : '';
    if (this.operators.has(joined)) {
      this.texts[last] = joined;
      this.end = end;
    } else {
      this.add(start, end);
      this.open = true;
    }
  }

  /** Add a mark right after the last token */
  // @implements FINGERPRINT-1
  mark(mark: Mark = MARKS.end): void {
    this.texts.push(mark);
    this.starts.push(this.end);
    this.open = false;
  }

  /** Add the end of a statement, once where a `;` and a line break both end it */
  // @implements FINGERPRINT-1
  endStatement(): void {
    if (this.texts.length > 0 && this.texts[this.texts.length - 1] !== MARKS.end) this.mark();
  }

  /** Take the last token back */
  // @implements FINGERPRINT-1
  drop(): void {
    this.texts.pop();
    this.starts.pop();
  }

  /** The text that the tokens are of */
  // @implements FINGERPRINT-6
  get source(): string {
    return this.src;
  }

  /** The texts of all tokens */
  // @implements FINGERPRINT-1
  all(): readonly (string | Mark)[] {
    return this.texts;
  }

  /** The hash of the tokens of a range (`read`) */
  // @implements FINGERPRINT-1
  fingerprint(start: number, end: number, inner: readonly Range[]): string {
    return sha256(canonicalJson(this.read(start, end, inner)));
  }

  /** The tokens from `start` to `end` without those of the ranges `inner` (in order). Marks at the end of a range tell nothing */
  // @implements FINGERPRINT-1
  read(start: number, end: number, inner: readonly Range[]): (string | Mark)[] {
    const { texts } = this;
    const read: (string | Mark)[] = [];
    let k = this.first(start);
    for (const range of [...inner, { start: end, end }]) {
      const to = this.first(range.start);
      for (; k < to; k++) read.push(texts[k]!);
      k = Math.max(k, this.first(range.end));
      while (typeof texts[k] === 'number') k++;
      if (this.ordered && range.start !== end && read[read.length - 1] !== MARKS.inner) read.push(MARKS.inner);
    }
    while (typeof read[read.length - 1] === 'number') read.pop();
    return read;
  }

  /** The number of the runs of tokens that the ranges (in order) leave between them */
  // @implements FINGERPRINT-6
  runsOutside(ranges: readonly Range[]): number {
    let from = 0;
    let runs = 0;
    for (const range of [...ranges, { start: Infinity, end: Infinity }]) {
      if (this.texts.slice(this.first(from), this.first(range.start)).some((text) => typeof text === 'string' && text !== ';')) runs++;
      from = range.end;
    }
    return runs;
  }

  /** The texts of the tokens from `start` to `end`, without the marks */
  // @implements VALUE-3
  between(start: number, end: number): string[] {
    return this.texts.slice(this.first(start), this.first(end)).filter((text) => typeof text === 'string');
  }

  /** The index of the first token at or after `offset` */
  // @implements FINGERPRINT-1
  private first(offset: number): number {
    let lo = 0;
    let hi = this.starts.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.starts[mid]! < offset) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
}

/** A fragment as a reader finds it: with the offsets where its code begins and after its end, and without what is made of its tokens */
// @implements FINGERPRINT-1
export type FoundFragment = Omit<Fragment, 'fingerprint' | 'tokens' | 'imports'> & Range;

/** An import as a reader finds it, with the names that it binds; one that binds none that is known has none */
// @implements FINGERPRINT-6
export type FoundImport = Range & { names: ImportedName[] };

/** The `#!` line of a file, which says what runs all of it; an attribute of Rust (`#![…]`) is none */
// @implements FINGERPRINT-6
const INTERPRETER_LINE = /^#!(?!\s*\[).*/;

/** The names that tokens hold; of a qualified name of PHP (`A\B`) its first part */
// @implements FINGERPRINT-6
function namesIn(tokens: readonly (string | number)[]): Set<string> {
  const names = new Set<string>();
  for (const token of tokens) if (typeof token === 'string' && token !== '' && (isNameStart(token.charCodeAt(0)) || token.startsWith('$'))) names.add(token.split('\\', 1)[0]!);
  return names;
}

/** A value that is made at the first call, and once */
// @implements FINGERPRINT-1
function once<T>(make: () => T): () => T {
  let made: { value: T } | undefined;
  return () => (made ??= { value: make() }).value;
}

/**
 * The fragments with their fingerprints, over the tokens that `tokens` gives. A fragment inside another one (a method of a class) has its own, so its
 * tokens are not in that of the other: a change of a method is a change of the method only. `imports` are those that the reader of the language tells, and
 * `whole` the lines that it takes as said of the whole file.
 */
// @implements FINGERPRINT-1, FINGERPRINT-2, FINGERPRINT-6
export function withFingerprints(found: readonly FoundFragment[], tokens: () => CodeTokens, options: ScanOptions, imports: readonly FoundImport[] = [], whole: readonly string[] = []): Fragment[] {
  const code = once(tokens);
  const ofFile = once(() => [...(INTERPRETER_LINE.exec(code().source)?.slice() ?? []), ...whole].map((from): ImportedName => ({ name: '', from: from.trim() })));
  const byStart = once(() => [...found].sort((a, b) => a.start - b.start || b.end - a.end));
  /** The outermost of the fragments of `among` from the index `from` that begin before `end` */
  const outermost = (among: readonly FoundFragment[], from: number, end: number): FoundFragment[] => {
    const inner: FoundFragment[] = [];
    for (let k = from; k < among.length && among[k]!.start < end; k++) {
      if (among[k]!.start >= (inner[inner.length - 1]?.end ?? 0)) inner.push(among[k]!);
    }
    return inner;
  };
  const innerOf = (fragment: FoundFragment): FoundFragment[] => outermost(byStart(), byStart().indexOf(fragment) + 1, fragment.end);
  const fragments = found.map((fragment) => {
    const { start, end, ...rest } = fragment;
    const importsOf = (): ImportedName[] => {
      if (imports.length === 0) return ofFile();
      const held = namesIn(code().read(start, end, innerOf(fragment)));
      return [...ofFile(), ...imports.flatMap(({ names }) => names.filter(({ name }) => held.has(name)))];
    };
    return { ...rest, tokens: once(() => code().between(start, end)), fingerprint: once(() => code().fingerprint(start, end, innerOf(fragment))), imports: once(importsOf) };
  });
  const unseen = (): number => {
    const used = new Set(fragments.flatMap((fragment) => fragment.imports()));
    const untold = imports.filter(({ names }) => !names.some((name) => used.has(name)));
    const read = [...outermost(byStart(), 0, Infinity), ...imports].sort((a, b) => a.start - b.start);
    return untold.length + code().runsOutside(read);
  };
  const declared = (): FoundFragment[] => outermost(byStart().filter(({ kind }) => kind !== 'statement'), 0, Infinity);
  options.file?.(() => sha256(canonicalJson([ofFile(), code().read(0, Infinity, declared())])), unseen);
  return fragments;
}

/**
 * The fingerprint of a file that is not read fragment by fragment (YAML, SQL, a template): of its whole text, as nothing tells what in it is a
 * comment and which white space has no meaning. Only the line endings, which a checkout may change, are made the same.
 */
// @implements FINGERPRINT-4
export function wholeFileFingerprint(content: string): string {
  return sha256(normalizeLineEndings(content));
}

/**
 * 1-based line of an offset, over the line starts collected once. A reader asks in source order, so the answer moves forward from the
 * previous one; an earlier offset is found by a binary search.
 */
// @implements FRAG-2
export function lineIndex(src: string): (offset: number) => number {
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src.charCodeAt(i) === 10) starts.push(i + 1);
  let cursor = 0;
  return (offset) => {
    if (offset >= starts[cursor]) {
      while (cursor + 1 < starts.length && starts[cursor + 1] <= offset) cursor++;
      return cursor + 1;
    }
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

/** The number of line breaks in `src` from `from` to `to` */
// @implements FRAG-2
export function lineBreaks(src: string, from: number, to: number): number {
  let count = 0;
  for (let k = from; k < to; k++) if (src.charCodeAt(k) === 10) count++;
  return count;
}

// @implements FRAG-2
export const OPENING_BRACKETS = '([{';
// @implements FRAG-2
export const CLOSING_BRACKETS = ')]}';

/**
 * The index of the matching bracket of each bracket token (`isPunct` tells the tokens whose text is punctuation), -1 for the other tokens.
 * A close without its open (a branch of a conditional that opens what another branch closes) is left unmatched.
 */
// @implements FRAG-2
export function matchBrackets<T extends { text: string }>(tokens: readonly T[], isPunct: (token: T) => boolean): Int32Array {
  const match = new Int32Array(tokens.length).fill(-1);
  const stack: number[] = [];
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k]!;
    if (!isPunct(t)) continue;
    if (OPENING_BRACKETS.includes(t.text)) stack.push(k);
    else if (CLOSING_BRACKETS.includes(t.text) && stack.length > 0 && OPENING_BRACKETS[CLOSING_BRACKETS.indexOf(t.text)] === tokens[stack[stack.length - 1]!]!.text) {
      const open = stack.pop()!;
      match[open] = k;
      match[k] = open;
    }
  }
  return match;
}

/** The surrounding quotes of a quoted name or title removed (`'x'`, `"x"`); other text as it is */
// @implements FRAG-2
export function unquote(text: string): string {
  return text.replace(/^(['"])(.*)\1$/s, '$2');
}

/** The first character of a name (by its UTF-16 code): an ASCII letter, `_`, or any character beyond ASCII */
// @implements FRAG-2
export const isNameStart = (code: number): boolean => (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 95 || code >= 128;
/** A character of a name after the first: also a digit */
// @implements FRAG-2
export const isNamePart = (code: number): boolean => isNameStart(code) || isDigit(code);
/** An ASCII digit (a code beyond the source, NaN, is none) */
// @implements FRAG-2
export const isDigit = (code: number): boolean => code >= 48 && code <= 57;
