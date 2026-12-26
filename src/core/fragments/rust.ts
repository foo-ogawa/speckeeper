/**
 * The fragments of a Rust file, read in one pass: a lexer that skips strings (raw `r#"…"#`, byte `b"…"` and C `c"…"` strings), character
 * literals (told from the lifetimes and labels `'a`) and comments (block comments nest), and a reader of the items by the depth of the brackets.
 *
 * Outermost items (fn, struct, enum, union, trait, impl, const, static, type, `macro_rules!` and the other macro calls in item position) are
 * declarations; the fn items of an `impl` or a `trait` are methods named `Type.method` (`impl Trait for Type` too). The items of a module with
 * a body count as outermost items named `module::item`, and so do the items of an `extern` block. `use`, `extern crate` and `mod x;` are not
 * fragments. Code and tests share files, so the marks tell them apart: an fn with `#[test]` (or a `…::test` attribute such as
 * `#[tokio::test]`) is a test wherever it is, and the items under `#[cfg(test)]` that are not tests are not returned; in a file of a tests glob
 * (the `test` option) they are returned too, as the helpers of its tests, as in the other languages. The attributes of an item
 * are in its fragment, and the comments before them, or between them, lead it.
 */
import {
  CodeTokens, OPENING_BRACKETS, lineBreaks, matchBrackets, sourceComment, tokenLeadingComments, withFingerprints, type FoundFragment, type FoundImport, type Lexed,
  type SourceComment,
} from './common.js';
import type { Fragment, FragmentScanner, ScanOptions } from './types.js';

/** The openings of a doc comment: `///` (not `////`), `//!`, `/**` (not `/***` nor the empty `/**\/`) and `/*!` */
// @implements FRAG-5
const DOC_COMMENT = /^\/\/(?:\/(?!\/)|!)|^\/\*(?:\*(?![*/])|!)/;

// @implements FRAG-5
const IDENT = 0;
// @implements FRAG-5
const LIFETIME = 1;
// @implements FRAG-5
const LITERAL = 2;
// @implements FRAG-5
const PUNCT = 3;

// @implements FRAG-5
interface Token {
  type: typeof IDENT | typeof LIFETIME | typeof LITERAL | typeof PUNCT;
  /** The identifier (a raw identifier keeps its `r#`), the lifetime, the punctuation character, or the literal's source */
  text: string;
  line: number;
  endLine: number;
  /** Offsets of the token in the source */
  start: number;
  end: number;
}

/** The operators of more than one character (the reader takes them character by character), but those with `>` first: `Vec<Vec<u8>>` */
// @implements FRAG-5, FINGERPRINT-1
const OPERATORS: ReadonlySet<string> = new Set([
  '->', '=>', '<-', '::', '..', '...', '..=', '&&', '||', '<<', '<=', '==', '!=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=',
]);

// @implements FRAG-5
const ASCII_IDENT_START = /[A-Za-z_]/;
// @implements FRAG-5
const ASCII_IDENT_PART = /[A-Za-z0-9_]/;
// @implements FRAG-5
const IDENT_START = /[\p{XID_Start}_]/u;
// @implements FRAG-5
const IDENT_PART = /\p{XID_Continue}/u;

/** The keywords of the items that are declarations named by the identifier after the keyword (impl, static and macros are named otherwise) */
// @implements FRAG-5
const DECLARATIONS = new Set(['fn', 'struct', 'enum', 'union', 'trait', 'const', 'type']);
/** The words that begin a function pointer type (`fn(u8)`, `unsafe extern "C" fn()`, `for<'a> fn(&'a u8)`), which is not a path */
// @implements FRAG-5
const FUNCTION_TYPE_WORDS = new Set(['fn', 'unsafe', 'extern', 'for']);

// @implements FRAG-5
function isIdentStart(c: string | undefined): boolean {
  if (c === undefined) return false;
  return c < '\x80' ? ASCII_IDENT_START.test(c) : IDENT_START.test(c);
}

// @implements FRAG-5
function isIdentPart(c: string | undefined): boolean {
  if (c === undefined) return false;
  return c < '\x80' ? ASCII_IDENT_PART.test(c) : IDENT_PART.test(c);
}

// @implements FRAG-5, FINGERPRINT-1
function lex(s: string): Lexed<Token> & { code: CodeTokens } {
  const tokens: Token[] = [];
  const code = new CodeTokens(s, OPERATORS);
  const comments: SourceComment[] = [];
  const before: number[] = [];
  const n = s.length;
  let line = 1;
  let i = 0;
  /** The last line of the last token: a comment that begins there trails it */
  let codeLine = 0;

  /** Advance `i` to `to`, counting the line breaks */
  const advance = (to: number): void => {
    line += lineBreaks(s, i, to);
    i = to;
  };
  const push = (type: Token['type'], start: number, startLine: number, text = s.slice(start, i)): void => {
    before.push(comments.length);
    tokens.push({ type, text, line: startLine, endLine: line, start, end: i });
    if (type === PUNCT) code.operator(start, i);
    else code.add(start, i);
    codeLine = line;
  };

  /** The end of the raw string whose `r` is at `at` (`r"…"`, `r#"…"#` …), or -1 when no raw string begins there */
  const rawStringEnd = (at: number): number => {
    let k = at + 1;
    while (s[k] === '#') k++;
    if (s[k] !== '"') return -1;
    const close = '"' + '#'.repeat(k - at - 1);
    const end = s.indexOf(close, k + 1);
    return end < 0 ? n : end + close.length;
  };
  /** The end of the string whose opening quote is at `at` */
  const stringEnd = (at: number): number => {
    let k = at + 1;
    while (k < n && s[k] !== '"') k += s[k] === '\\' ? 2 : 1;
    return Math.min(k + 1, n);
  };
  /**
   * The end of the character literal whose quote is at `at` (`'x'`, `'\n'`, `'\u{1F600}'`, `'''` is not one), or -1 when the quote begins a
   * lifetime or a label
   */
  const charEnd = (at: number): number => {
    if (s[at + 1] === '\\') {
      // the escaped character, then to the closing quote (`\u{…}`, `\x7f`)
      let k = at + 3;
      while (k < n && s[k] !== "'" && s[k] !== '\n') k++;
      return s[k] === "'" ? k + 1 : -1;
    }
    const cp = s.codePointAt(at + 1);
    if (cp === undefined || s[at + 1] === '\n') return -1;
    const width = cp > 0xffff ? 2 : 1;
    return s[at + 1 + width] === "'" ? at + 2 + width : -1;
  };

  // a `#!` line that is not an inner attribute (`#![…]`) is the interpreter line
  if (s.startsWith('#!') && !/^#!\s*\[/.test(s)) {
    const end = s.indexOf('\n');
    i = end < 0 ? n : end;
  }

  while (i < n) {
    const c = s[i]!;
    if (c === '\n') {
      line++;
      i++;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r') {
      i++;
      continue;
    }
    const start = i;
    const startLine = line;
    if (c === '/' && s[i + 1] === '/') {
      const end = s.indexOf('\n', i);
      i = end < 0 ? n : end;
      comments.push(sourceComment(s.slice(start, i), DOC_COMMENT, line, line, codeLine === line));
      continue;
    }
    if (c === '/' && s[i + 1] === '*') {
      // block comments nest
      let depth = 1;
      let k = i + 2;
      while (k < n && depth > 0) {
        if ((s[k] === '/' && s[k + 1] === '*') || (s[k] === '*' && s[k + 1] === '/')) {
          depth += s[k] === '/' ? 1 : -1;
          k += 2;
        } else {
          k++;
        }
      }
      advance(k);
      comments.push(sourceComment(s.slice(start, i), DOC_COMMENT, startLine, line, codeLine === startLine));
      continue;
    }
    if (c === '"') {
      advance(stringEnd(i));
      push(LITERAL, start, startLine);
      continue;
    }
    if (c === "'") {
      const end = charEnd(i);
      if (end >= 0) {
        advance(end);
        push(LITERAL, start, startLine);
      } else if (isIdentStart(s[i + 1]) || (s[i + 1] === 'r' && s[i + 2] === '#')) {
        i += s[i + 1] === 'r' && s[i + 2] === '#' ? 3 : 1;
        while (isIdentPart(s[i])) i++;
        push(LIFETIME, start, startLine);
      } else {
        i++;
        push(PUNCT, start, startLine);
      }
      continue;
    }
    if (c >= '0' && c <= '9') {
      // a number with its suffix; `1..2` and `x.0.1` keep their dots out
      i++;
      while (i < n && (isIdentPart(s[i]) || (s[i] === '.' && s[i + 1]! >= '0' && s[i + 1]! <= '9'))) i++;
      push(LITERAL, start, startLine);
      continue;
    }
    if (isIdentStart(c)) {
      // prefixed literals: r"…" r#"…"#, b"…" br"…" b'x', c"…" cr"…"
      const prefixed = c === 'r' ? 0 : (c === 'b' || c === 'c') && s[i + 1] === 'r' ? 1 : -1;
      const rawEnd = prefixed >= 0 ? rawStringEnd(i + prefixed) : -1;
      if (rawEnd >= 0) {
        advance(rawEnd);
        push(LITERAL, start, startLine);
        continue;
      }
      if ((c === 'b' || c === 'c') && s[i + 1] === '"') {
        advance(stringEnd(i + 1));
        push(LITERAL, start, startLine);
        continue;
      }
      if (c === 'b' && s[i + 1] === "'") {
        const end = charEnd(i + 1);
        if (end >= 0) {
          advance(end);
          push(LITERAL, start, startLine);
          continue;
        }
      }
      // a raw identifier r#type, or an identifier
      if (c === 'r' && s[i + 1] === '#' && isIdentStart(s[i + 2])) i += 2;
      i++;
      while (isIdentPart(s[i])) i++;
      push(IDENT, start, startLine);
      continue;
    }
    i += c.length;
    push(PUNCT, start, startLine);
  }

  return { tokens, code, match: matchBrackets(tokens, (t) => t.type === PUNCT), comments, commentsBefore: Int32Array.from(before) };
}

/** The names that the tree of a `use` binds, each with its path: `a::{self, b::c as d}` binds `a` and `d`; `*` binds none that is known */
// @implements FRAG-5, FINGERPRINT-6
function usedNames(tokens: readonly string[], prefix: readonly string[] = []): FoundImport['names'] {
  const names: FoundImport['names'] = [];
  let path = [...prefix];
  let alias: string | undefined;
  const bind = (): void => {
    const real = path.at(-1) === 'self' ? path.slice(0, -1) : path;
    const name = alias ?? real.at(-1);
    if (path.length > prefix.length && name !== undefined && name !== '*' && name !== '_') names.push({ name, from: real.join('::') });
    path = [...prefix];
    alias = undefined;
  };
  for (let k = 0; k < tokens.length; k++) {
    const text = tokens[k]!;
    if (text === ',') bind();
    else if (text === 'as') alias = tokens[++k];
    else if (text === '{') {
      let depth = 1;
      let end = k + 1;
      for (; end < tokens.length && depth > 0; end++) depth += tokens[end] === '{' ? 1 : tokens[end] === '}' ? -1 : 0;
      names.push(...usedNames(tokens.slice(k + 1, end - 1), path));
      path = [...prefix];
      k = end - 1;
    } else if (text !== ':') path.push(text);
  }
  bind();
  return names;
}

/** Where the items being read are: the module path that prefixes their names, the type whose methods they are, and `#[cfg(test)]` */
// @implements FRAG-5
interface Scope {
  /** `module::` for the items of `mod module { … }`, empty at the top of the file */
  path: string;
  /** The type of an `impl` or the name of a `trait`: its fn items are methods */
  owner?: string;
  /** Under `#[cfg(test)]`: only tests are returned */
  testOnly: boolean;
}

// @implements FRAG-5
export const rustScanner: FragmentScanner = {
  language: 'rust',
  scan(content: string, options: ScanOptions): Fragment[] {
    const lexed = lex(content);
    options.comments?.push(...lexed.comments);
    const { tokens, match } = lexed;
    const fragments: FoundFragment[] = [];
    const imports: FoundImport[] = [];
    const count = tokens.length;
    const isPunct = (k: number, text: string): boolean => tokens[k]?.type === PUNCT && tokens[k]!.text === text;
    const isWord = (k: number, text?: string): boolean => tokens[k]?.type === IDENT && (text === undefined || tokens[k]!.text === text);
    const groupEnd = (k: number): number => (match[k]! >= 0 ? match[k]! : count - 1);

    /** The `;` that ends the item from `k` (brackets skipped), or the last token */
    const toSemicolon = (k: number, hi: number): number => {
      while (k < hi) {
        const t = tokens[k]!;
        if (t.type === PUNCT && OPENING_BRACKETS.includes(t.text)) k = groupEnd(k) + 1;
        else if (t.type === PUNCT && t.text === ';') return k;
        else k++;
      }
      return hi - 1;
    };
    /** The close of the body `{ … }` (outside generic arguments), or the `;`, that ends the item from `k` */
    const toBodyEnd = (k: number, hi: number): number => {
      let angle = 0;
      while (k < hi) {
        const t = tokens[k]!;
        if (t.type === PUNCT) {
          if (t.text === '{' && angle === 0) return groupEnd(k);
          if (OPENING_BRACKETS.includes(t.text)) {
            k = groupEnd(k) + 1;
            continue;
          }
          if (t.text === ';') return k;
          if (t.text === '<') angle++;
          else if (t.text === '>' && angle > 0 && !isPunct(k - 1, '-') && !isPunct(k - 1, '=')) angle--;
        }
        k++;
      }
      return hi - 1;
    };
    /** The token after the generic parameters `<…>` that begin at `k` */
    const afterAngles = (k: number): number => {
      let angle = 0;
      do {
        const t = tokens[k]!;
        if (t.type === PUNCT && OPENING_BRACKETS.includes(t.text)) {
          k = groupEnd(k) + 1;
          continue;
        }
        if (isPunct(k, '<')) angle++;
        else if (isPunct(k, '>') && !isPunct(k - 1, '-')) angle--;
        k++;
      } while (k < count && angle > 0);
      return k;
    };

    /**
     * The name of a type in tokens [lo, hi), after its references, pointers, lifetimes and `dyn`: the last segment of a path without its
     * generic arguments (`fmt::Formatter<'a>` is `Formatter`), else the source of the type (`[u8]`, `(A, B)`, `fn(u8)`)
     */
    const typeName = (lo: number, hi: number): string => {
      let k = lo;
      while (k < hi && (isPunct(k, '&') || isPunct(k, '*') || isWord(k, 'mut') || isWord(k, 'const') || isWord(k, 'dyn') || tokens[k]!.type === LIFETIME)) k++;
      if (isPunct(k, ':') && isPunct(k + 1, ':')) k += 2;
      if (k >= hi || !isWord(k) || FUNCTION_TYPE_WORDS.has(tokens[k]!.text)) {
        return content.slice(tokens[k < hi ? k : lo]!.start, tokens[hi - 1]!.end).replace(/\s+/g, ' ');
      }
      let name = tokens[k]!.text;
      while (isPunct(k + 1, ':') && isPunct(k + 2, ':') && isWord(k + 3)) {
        k += 3;
        name = tokens[k]!.text;
      }
      return name;
    };

    /** True when the attribute `#[…]` whose `[` is at `open` is `#[test]` or `#[path::test]` (`#[tokio::test]`) */
    const isTestAttribute = (open: number): boolean => {
      let k = open + 1;
      let last: string | undefined;
      while (isWord(k)) {
        last = tokens[k]!.text;
        if (isPunct(k + 1, ':') && isPunct(k + 2, ':')) k += 3;
        else {
          k++;
          break;
        }
      }
      return last === 'test' && (k === match[open] || isPunct(k, '('));
    };
    /** True when the predicate in tokens [lo, hi) holds only in a test build: `test`, or `all(…)` with such a predicate */
    const testOnlyPredicate = (lo: number, hi: number): boolean => {
      if (hi - lo === 1) return isWord(lo, 'test');
      if (!isWord(lo, 'all') || !isPunct(lo + 1, '(') || match[lo + 1] !== hi - 1) return false;
      let from = lo + 2;
      for (let k = from; k <= hi - 1; k++) {
        if (k < hi - 1 && tokens[k]!.type === PUNCT && OPENING_BRACKETS.includes(tokens[k]!.text)) {
          k = groupEnd(k);
          continue;
        }
        if (k === hi - 1 || isPunct(k, ',')) {
          if (k > from && testOnlyPredicate(from, k)) return true;
          from = k + 1;
        }
      }
      return false;
    };
    /** True when the attribute whose `[` is at `open` is `#[cfg(…)]` with a predicate that holds only in a test build */
    const isCfgTest = (open: number): boolean =>
      isWord(open + 1, 'cfg') && isPunct(open + 2, '(') && match[open + 2] === match[open]! - 1 && testOnlyPredicate(open + 3, match[open + 2]!);

    /** Read the items in tokens [lo, hi): the items of the file, of a module, of an `extern` block, or of an `impl` or `trait` (`scope.owner`) */
    const readItems = (lo: number, hi: number, scope: Scope): void => {
      let i = lo;
      while (i < hi) {
        // inner attributes belong to the enclosing module
        if (isPunct(i, '#') && isPunct(i + 1, '!') && isPunct(i + 2, '[')) {
          i = groupEnd(i + 2) + 1;
          continue;
        }
        if (isPunct(i, ';')) {
          i++;
          continue;
        }
        const first = i;
        /** The `#` and the `]` of each attribute */
        const attributes: [number, number][] = [];
        let test = false;
        let cfgTest = false;
        while (isPunct(i, '#') && isPunct(i + 1, '[')) {
          attributes.push([i, groupEnd(i + 1)]);
          test ||= isTestAttribute(i + 1);
          cfgTest ||= isCfgTest(i + 1);
          i = groupEnd(i + 1) + 1;
        }
        const code = i;
        // under #[cfg(test)] only the tests are fragments, but in a file of a tests glob every item is (its helpers)
        const testOnly = !options.test && (scope.testOnly || cfgTest);
        const emit = (kind: Fragment['kind'], name: string, end: number): void => {
          const { line, start } = tokens[first]!;
          const last = tokens[end]!;
          fragments.push({
            line, endLine: last.endLine, start, end: last.end, kind, name, leadingComments: tokenLeadingComments(lexed, first, attributes, code),
          });
        };

        // visibility and qualifiers
        if (isWord(i, 'pub')) i = isPunct(i + 1, '(') ? groupEnd(i + 1) + 1 : i + 1;
        for (;;) {
          const next = tokens[i + 1];
          if (isWord(i, 'default') && next?.type === IDENT && ['fn', 'const', 'type', 'unsafe', 'async', 'impl', 'extern'].includes(next.text)) i++;
          else if (isWord(i, 'const') && next?.type === IDENT && ['fn', 'unsafe', 'async', 'extern'].includes(next.text)) i++;
          else if ((isWord(i, 'async') || isWord(i, 'unsafe') || isWord(i, 'safe')) && next?.type === IDENT) i++;
          else if (isWord(i, 'auto') && next?.type === IDENT && next.text === 'trait') i++;
          else if (isWord(i, 'extern') && isWord(next?.type === LITERAL ? i + 2 : i + 1, 'fn')) i += next!.type === LITERAL ? 2 : 1;
          else break;
        }
        if (i >= hi) break;
        /** The keyword of the item (or the first word of a macro call) */
        const at = i;
        const keyword = tokens[at]!.type === IDENT ? tokens[at]!.text : '';
        const name = tokens[at + 1]?.type === IDENT ? tokens[at + 1]!.text : '';
        const bang = macroBang(at);
        const end = itemEnd(keyword, at, bang, hi);
        const body = isPunct(end, '}') ? match[end]! : -1;
        i = end + 1;

        if (scope.owner !== undefined) {
          // a member of an impl or a trait: its fn items are methods, the rest is in the fragment of the impl or the trait
          if (keyword === 'fn' && !testOnly) emit('method', `${scope.path}${scope.owner}.${name}`, end);
          continue;
        }
        if (keyword === 'mod' || keyword === 'extern') {
          // the items of a module are named module::item, the items of an extern block are outermost items; `mod x;` and `extern crate` are not fragments
          if (body >= 0) readItems(body + 1, end, { path: keyword === 'mod' ? `${scope.path}${name}::` : scope.path, testOnly });
          continue;
        }
        if (keyword === 'use') {
          imports.push({ start: tokens[first]!.start, end: tokens[end]!.end, names: usedNames(tokens.slice(at + 1, end).map((token) => token.text)) });
          continue;
        }
        if (keyword === 'fn' && test) {
          emit('test', scope.path + name, end);
          continue;
        }
        let declared: string | undefined;
        let owner: string | undefined;
        if (bang >= 0) {
          // macro_rules! name { … }, or a macro call in item position (thread_local! { … })
          declared = keyword === 'macro_rules' && bang === at + 1 && isWord(at + 2) ? tokens[at + 2]!.text : content.slice(tokens[at]!.start, tokens[bang]!.end).replace(/\s+/g, '');
        } else if (keyword === 'impl') {
          ({ owner, label: declared } = implNames(at, body >= 0 ? body : end));
        } else if (keyword === 'static') {
          declared = tokens[isWord(at + 1, 'mut') ? at + 2 : at + 1]!.text;
        } else if (DECLARATIONS.has(keyword) && name !== '') {
          declared = name;
          if (keyword === 'trait') owner = name;
        }
        if (declared === undefined) continue;
        if (!testOnly) emit('declaration', scope.path + declared, end);
        if (owner !== undefined && body >= 0) readItems(body + 1, end, { path: scope.path, owner, testOnly });
      }
    };

    /** The last token of the item whose keyword is at `k` */
    function itemEnd(keyword: string, k: number, bang: number, hi: number): number {
      if (keyword === 'const' || keyword === 'static' || keyword === 'type' || keyword === 'use') return toSemicolon(k + 1, hi);
      if (keyword === 'extern') {
        const j = tokens[k + 1]?.type === LITERAL ? k + 2 : k + 1;
        return isPunct(j, '{') ? groupEnd(j) : toSemicolon(j, hi);
      }
      if (bang >= 0) {
        // its `{ … }`, or its `( … )` / `[ … ]` and the `;` after it; `macro_rules!` has a name before them
        const j = isWord(bang + 1) ? bang + 2 : bang + 1;
        const group = tokens[j]?.type === PUNCT && OPENING_BRACKETS.includes(tokens[j]!.text) ? groupEnd(j) : toSemicolon(j, hi);
        return isPunct(group + 1, ';') && !isPunct(j, '{') ? group + 1 : group;
      }
      return toBodyEnd(k + 1, hi);
    }

    /** The `!` of the macro call `path!` at `k`, or -1 */
    function macroBang(k: number): number {
      if (isPunct(k, ':') && isPunct(k + 1, ':')) k += 2;
      while (isWord(k)) {
        if (isPunct(k + 1, '!')) return k + 1;
        if (!isPunct(k + 1, ':') || !isPunct(k + 2, ':')) return -1;
        k += 3;
      }
      return -1;
    }

    /**
     * The type whose methods an `impl` at `k` holds and the name of the impl: `impl<…> [const] [!]Trait for Type where … {`, or
     * `impl<…> Type where … {`; the header ends at `headerEnd`
     */
    function implNames(k: number, headerEnd: number): { owner: string; label: string } {
      let j = isPunct(k + 1, '<') ? afterAngles(k + 1) : k + 1;
      if (isWord(j, 'const')) j++;
      if (isPunct(j, '!')) j++;
      let split = -1;
      let stop = headerEnd;
      let angle = 0;
      for (let t = j; t < headerEnd; t++) {
        const token = tokens[t]!;
        if (token.type === PUNCT && OPENING_BRACKETS.includes(token.text)) t = groupEnd(t);
        else if (isPunct(t, '<')) angle++;
        else if (isPunct(t, '>') && !isPunct(t - 1, '-')) angle--;
        else if (angle === 0 && split < 0 && isWord(t, 'for') && !isPunct(t + 1, '<')) split = t;
        else if (angle === 0 && isWord(t, 'where')) {
          stop = t;
          break;
        }
      }
      const owner = typeName(split >= 0 ? split + 1 : j, stop);
      return { owner, label: split >= 0 ? `${typeName(j, split)} for ${owner}` : owner };
    }

    readItems(0, count, { path: '', testOnly: false });
    return withFingerprints(fragments, () => lexed.code, options, imports);
  },
};
