/**
 * The fragments of a C source or header (.c .h), read in one pass: a lexer that skips strings, characters and comments and reads each
 * preprocessor line (with its `\` continuations) as one token, and a reader of the outermost declarations by the depth of the brackets.
 *
 * Outermost function definitions, function declarations, struct, union and enum declarations, typedefs, global variables and `#define`
 * macros are declarations. `#include`, `#pragma`, the conditional lines and the include guard (`#ifndef X` `#define X` at the top of the
 * file) are not fragments; the items inside `#if` and `#ifdef` count as the items outside, and so do the items inside `extern "C" { … }`.
 * In a test file (`test: true`) the tests are the outermost function definitions whose names begin with `test_`; the other fragments are its
 * helpers, read as in any file.
 */
import {
  CodeTokens, OPENING_BRACKETS, isDigit, isNamePart, isNameStart, lineBreaks, matchBrackets, sourceComment, tokenLeadingComments, withFingerprints,
  type FoundFragment, type Lexed, type SourceComment,
} from './common.js';
import type { Fragment, FragmentScanner, LeadingComment, ScanOptions } from './types.js';

/** The openings of a doc comment: `/**` (Doxygen), but not the empty `/**\/` */
// @implements FRAG-10
const DOC_COMMENT = /^\/\*\*(?!\/)/;

// @implements FRAG-10
const IDENT = 0;
// @implements FRAG-10
const LITERAL = 1;
// @implements FRAG-10
const PUNCT = 2;
// @implements FRAG-10
const DIRECTIVE = 3;

// @implements FRAG-10
interface Token {
  type: typeof IDENT | typeof LITERAL | typeof PUNCT | typeof DIRECTIVE;
  /** The identifier, the punctuation character, the literal's source, or a directive's text without its comments and continuations */
  text: string;
  line: number;
  endLine: number;
  /** Offsets of the token in the source */
  start: number;
  end: number;
}

/** The operators of more than one character (the reader takes them character by character) */
// @implements FRAG-10, FINGERPRINT-1
const OPERATORS: ReadonlySet<string> = new Set([
  '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '..', '...', '*=', '/=', '%=', '+=', '-=', '<<=', '>>=', '&=', '^=', '|=', '##', '::',
]);
/** The start of a macro with parameters: `F(` without a space, as `F (` begins the text of a macro without them */
// @implements FRAG-10, FINGERPRINT-1
const FUNCTION_LIKE_MACRO = /^define\s+[\w$\u0080-\uffff]+\(/;

/** A C name also takes `$` (an extension of the common compilers) */
// @implements FRAG-10
function isIdentStart(code: number): boolean {
  return isNameStart(code) || code === 36;
}

// @implements FRAG-10
function isIdentPart(code: number): boolean {
  return isNamePart(code) || code === 36;
}

// @implements FRAG-10, FINGERPRINT-1
function lex(s: string): Lexed<Token> & { code: CodeTokens } {
  const tokens: Token[] = [];
  const code = new CodeTokens(s, OPERATORS);
  const comments: SourceComment[] = [];
  const before: number[] = [];
  let line = 1;
  let i = 0;
  /** The last line of the last token: a comment that begins there trails it */
  let codeLine = 0;
  /** True from a line break until the first token of the line: a `#` there begins a directive */
  let lineStart = true;
  const n = s.length;

  const push = (type: Token['type'], text: string, startLine: number, start: number): void => {
    before.push(comments.length);
    tokens.push({ type, text, line: startLine, endLine: line, start, end: i });
    if (type === PUNCT) code.operator(start, i);
    else if (type !== DIRECTIVE) code.add(start, i);
    codeLine = line;
    lineStart = false;
  };

  /** Skip the comment at `i` and record it; returns false when there is none */
  const comment = (): boolean => {
    if (s[i] !== '/' || (s[i + 1] !== '/' && s[i + 1] !== '*')) return false;
    const start = i;
    const startLine = line;
    if (s[i + 1] === '/') {
      // a line comment goes on past a line break escaped by `\`
      i += 2;
      while (i < n && s[i] !== '\n') {
        if (s[i] === '\\' && (s[i + 1] === '\n' || (s[i + 1] === '\r' && s[i + 2] === '\n'))) {
          i += s[i + 1] === '\n' ? 1 : 2;
          line++;
        }
        i++;
      }
      comments.push(sourceComment(s.slice(start, i), DOC_COMMENT, startLine, line, codeLine === startLine));
      return true;
    }
    const close = s.indexOf('*/', i + 2);
    i = close < 0 ? n : close + 2;
    line += lineBreaks(s, start, i);
    comments.push(sourceComment(s.slice(start, i), DOC_COMMENT, startLine, line, codeLine === startLine));
    return true;
  };

  /** Skip the string or character literal that begins with the quote at `i` */
  const quoted = (): void => {
    const quote = s[i];
    i++;
    while (i < n && s[i] !== quote && s[i] !== '\n') {
      if (s[i] === '\\') {
        if (s[i + 1] === '\n') line++;
        i++;
      }
      i++;
    }
    if (s[i] === quote) i++;
  };

  while (i < n) {
    const c = s[i]!;
    if (c === '\n') {
      line++;
      i++;
      lineStart = true;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v') {
      i++;
      continue;
    }
    if (c === '\\' && (s[i + 1] === '\n' || (s[i + 1] === '\r' && s[i + 2] === '\n'))) {
      i += s[i + 1] === '\n' ? 2 : 3;
      line++;
      continue;
    }
    if (comment()) continue;
    const startLine = line;
    if (c === '#' && lineStart) {
      // a directive: to the end of the line, across `\` continuations and block comments, with the comments recorded and left out of the text
      let text = '';
      const start = i;
      i++;
      while (i < n && s[i] !== '\n') {
        if (s[i] === '\\' && (s[i + 1] === '\n' || (s[i + 1] === '\r' && s[i + 2] === '\n'))) {
          i += s[i + 1] === '\n' ? 2 : 3;
          line++;
          text += ' ';
          continue;
        }
        if (s[i] === '/' && (s[i + 1] === '/' || s[i + 1] === '*')) {
          // a comment inside a directive trails the directive
          codeLine = line;
          comment();
          text += ' ';
          continue;
        }
        if (s[i] === '"' || s[i] === "'") {
          const quote = i;
          quoted();
          text += s.slice(quote, i);
          continue;
        }
        text += s[i];
        i++;
      }
      text = text.trim();
      push(DIRECTIVE, text, startLine, start);
      // the end of its line ends a directive
      code.add(start, i, FUNCTION_LIKE_MACRO.test(text) ? '#()' : '#');
      for (const part of lex(text).code.all()) if (typeof part === 'string') code.add(start, i, part);
      code.mark();
      continue;
    }
    if (c === '"' || c === "'") {
      const start = i;
      quoted();
      push(LITERAL, s.slice(start, i), startLine, start);
      continue;
    }
    if (isDigit(s.charCodeAt(i)) || (c === '.' && isDigit(s.charCodeAt(i + 1)))) {
      // a preprocessing number, with exponent signs and the digit separators of C23 (1'000)
      const start = i;
      i++;
      for (;;) {
        const d = s[i];
        if (d === undefined) break;
        if ((d === 'e' || d === 'E' || d === 'p' || d === 'P') && (s[i + 1] === '+' || s[i + 1] === '-')) i += 2;
        else if (d === "'" && isIdentPart(s.charCodeAt(i + 1))) i += 2;
        else if (isIdentPart(s.charCodeAt(i)) || d === '.') i++;
        else break;
      }
      push(LITERAL, s.slice(start, i), startLine, start);
      continue;
    }
    if (isIdentStart(s.charCodeAt(i))) {
      const start = i;
      while (i < n && isIdentPart(s.charCodeAt(i))) i++;
      push(IDENT, s.slice(start, i), startLine, start);
      continue;
    }
    i++;
    push(PUNCT, c, startLine, i - 1);
  }

  return { tokens, code, match: matchBrackets(tokens, (t) => t.type === PUNCT), comments, commentsBefore: Int32Array.from(before) };
}

/** Words that are not the names of declarations */
// @implements FRAG-10
const KEYWORDS = new Set([
  'auto', 'char', 'const', 'double', 'enum', 'extern', 'float', 'inline', 'int', 'long', 'register', 'restrict', 'short', 'signed', 'static',
  'struct', 'typedef', 'union', 'unsigned', 'void', 'volatile', '_Bool', '_Complex', '_Imaginary', '_Atomic', '_Noreturn', '_Thread_local',
  'bool', 'thread_local', 'constexpr', '__inline', '__inline__', '__restrict', '__restrict__', '__volatile__', '__const', '__signed__',
  '__extension__', '__thread', '__attribute__', '__declspec', '__asm__', '__asm', 'asm', '_Alignas', 'alignas', 'typeof', '__typeof__',
  '__typeof', 'typeof_unqual',
]);

/** Words whose parenthesized argument is not a declarator */
// @implements FRAG-10
const GROUP_KEYWORDS = new Set([
  '__attribute__', '__declspec', '__asm__', '__asm', 'asm', '_Alignas', 'alignas', 'typeof', '__typeof__', '__typeof', 'typeof_unqual', '_Atomic',
]);

// @implements FRAG-10
const AGGREGATES = new Set(['struct', 'union', 'enum']);

/** A directive's name (`define`, `include` …), the identifier that follows it (the macro of `#define` and `#ifndef`), and the rest */
// @implements FRAG-10
function directiveParts(text: string): { name: string; macro: string | undefined; rest: string } {
  const m = /^([A-Za-z_]\w*)?\s*([A-Za-z_]\w*)?([\s\S]*)$/.exec(text)!;
  return { name: m[1] ?? '', macro: m[2], rest: m[3]!.trim() };
}

/** The macro that an include guard tests: `#ifndef X`, or `#if !defined X` / `#if !defined(X)` */
// @implements FRAG-10
function guardedMacro(text: string): string | undefined {
  const { name, macro, rest } = directiveParts(text);
  if (name === 'ifndef') return rest === '' ? macro : undefined;
  if (name === 'if') return /^!\s*defined\s*(?:\(\s*([A-Za-z_]\w*)\s*\)|([A-Za-z_]\w*))$/.exec(text.slice(2).trim())?.slice(1).find(Boolean);
  return undefined;
}

// @implements FRAG-10
export const cScanner: FragmentScanner = {
  language: 'c',
  scan(content: string, options: ScanOptions): Fragment[] {
    const lexed = lex(content);
    options.comments?.push(...lexed.comments);
    const { tokens, match } = lexed;
    const fragments: FoundFragment[] = [];
    const isPunct = (k: number, text: string): boolean => tokens[k]?.type === PUNCT && tokens[k]!.text === text;
    const isIdent = (k: number): boolean => tokens[k]?.type === IDENT;
    const leading = (first: number): LeadingComment[] => tokenLeadingComments(lexed, first, [], first);

    /**
     * The name that the declarator in tokens [lo, hi) declares: the identifier before the parameters of a function, the identifier before
     * `[`, `=` or `:`, or else the last identifier; a parenthesized declarator such as `(*handler)` is read inside.
     */
    const declaratorName = (lo: number, hi: number): string | undefined => {
      let last: string | undefined;
      for (let k = lo; k < hi;) {
        const t = tokens[k]!;
        if (t.type === IDENT) {
          if (GROUP_KEYWORDS.has(t.text) && isPunct(k + 1, '(') && match[k + 1]! >= 0) {
            k = match[k + 1]! + 1;
            continue;
          }
          if (!KEYWORDS.has(t.text)) last = t.text;
          k++;
          continue;
        }
        if (t.type === PUNCT) {
          if (t.text === '(') {
            if (last !== undefined && isIdent(k - 1) && tokens[k - 1]!.text === last) return last;
            const close = match[k]! >= 0 ? match[k]! : hi;
            const inner = declaratorName(k + 1, close);
            if (inner !== undefined) return inner;
            k = close + 1;
            continue;
          }
          if (t.text === '[' || t.text === '=' || t.text === ':') return last;
          if (t.text === '{' && match[k]! >= 0) {
            k = match[k]! + 1;
            continue;
          }
        }
        k++;
      }
      return last;
    };

    /** The names that a declaration in tokens [lo, hi) declares, one per declarator */
    const declarationName = (lo: number, hi: number, aggregate: string | undefined): string => {
      const names: string[] = [];
      let from = lo;
      for (let k = lo; k <= hi; k++) {
        if (k < hi && OPENING_BRACKETS.includes(tokens[k]!.text) && tokens[k]!.type === PUNCT && match[k]! >= 0) {
          k = match[k]!;
          continue;
        }
        if (k === hi || isPunct(k, ',')) {
          const name = declaratorName(from, k);
          if (name !== undefined) names.push(name);
          from = k + 1;
        }
      }
      return names.length > 0 ? names.join(', ') : (aggregate ?? '');
    };

    /** Index of the include guard's `#define`, -1 when the file has none */
    let guard = -1;
    const first = tokens[0];
    if (first?.type === DIRECTIVE) {
      const macro = guardedMacro(first.text);
      const next = tokens[1];
      if (macro !== undefined && next?.type === DIRECTIVE) {
        const define = directiveParts(next.text);
        if (define.name === 'define' && define.macro === macro) guard = 1;
      }
    }

    /** The number of `extern "C" {` blocks open around the current position: their items are outermost items */
    let linkage = 0;
    let i = 0;
    while (i < tokens.length) {
      const t = tokens[i]!;
      if (t.type === DIRECTIVE) {
        const { name, macro } = directiveParts(t.text);
        if (name === 'define' && macro !== undefined && i !== guard) {
          fragments.push({ line: t.line, endLine: t.endLine, start: t.start, end: t.end, kind: 'declaration', name: macro, leadingComments: leading(i) });
        }
        i++;
        continue;
      }
      if (isPunct(i, ';')) {
        i++;
        continue;
      }
      if (isPunct(i, '}') && linkage > 0) {
        linkage--;
        i++;
        continue;
      }
      if (t.type === IDENT && t.text === 'extern' && tokens[i + 1]?.type === LITERAL && isPunct(i + 2, '{')) {
        linkage++;
        i += 3;
        continue;
      }

      // a declaration: to its `;`, or to the body of a function
      const start = i;
      let end = tokens.length - 1;
      let body = -1;
      let initializer = false;
      let aggregate: string | undefined;
      for (let k = i; k < tokens.length;) {
        const u = tokens[k]!;
        if (u.type === IDENT && AGGREGATES.has(u.text) && !initializer) {
          aggregate ??= u.text;
          // struct, union or enum: attributes, a tag, an enum's underlying type, then its members
          let j = k + 1;
          const skipAttributes = (): void => {
            while (isIdent(j) && GROUP_KEYWORDS.has(tokens[j]!.text) && isPunct(j + 1, '(') && match[j + 1]! >= 0) j = match[j + 1]! + 1;
          };
          skipAttributes();
          if (isIdent(j) && !KEYWORDS.has(tokens[j]!.text)) j++;
          skipAttributes();
          if (u.text === 'enum' && isPunct(j, ':')) {
            j++;
            while (j < tokens.length && (isIdent(j) || tokens[j]!.type === DIRECTIVE)) j++;
          }
          k = isPunct(j, '{') && match[j]! >= 0 ? match[j]! + 1 : j;
          continue;
        }
        if (u.type === PUNCT) {
          if (u.text === ';') {
            end = k;
            break;
          }
          if (u.text === '=') initializer = true;
          if (u.text === '{' && !initializer) {
            body = k;
            end = match[k]! >= 0 ? match[k]! : tokens.length - 1;
            break;
          }
          if (OPENING_BRACKETS.includes(u.text) && match[k]! >= 0) {
            k = match[k]! + 1;
            continue;
          }
          if (u.text === '}' && linkage > 0) {
            // the close of an `extern "C"` block ends a declaration that has no `;`
            end = k - 1;
            break;
          }
        }
        k++;
      }
      const name = declarationName(start, body >= 0 ? body : end, aggregate);
      i = end + 1;
      if (end < start) continue;
      // in a test file the tests are the function definitions named test_*; the other fragments are its helpers
      const test = options.test && body >= 0 && name.startsWith('test_');
      const last = tokens[end]!;
      fragments.push({
        line: t.line, endLine: last.endLine, start: t.start, end: last.end, kind: test ? 'test' : 'declaration', name, leadingComments: leading(start),
      });
    }
    return withFingerprints(fragments, () => lexed.code, options);
  },
};
