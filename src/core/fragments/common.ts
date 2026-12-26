/**
 * The parts that the readers of the languages share: the text and style of a comment, the choice of the comments that lead a fragment, the
 * joining of consecutive statements, line numbers, bracket matching and the characters of names. A reader passes what its language decides
 * (which comment openings mark a doc comment, which comments trail code, which code lies between a comment and its fragment).
 */
import type { Fragment, LeadingComment } from './types.js';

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
export function pushStatement(fragments: Fragment[], statement: Fragment, run: boolean): void {
  const previous = fragments[fragments.length - 1];
  if (run && previous?.kind === 'statement' && statement.leadingComments.length === 0 && statement.line <= previous.endLine + 1) {
    previous.endLine = statement.endLine;
  } else {
    fragments.push(statement);
  }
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
