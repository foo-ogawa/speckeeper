/**
 * Swift source fragments.
 *
 * One lexical pass over the file: strings (with `\( … )` interpolations, multi-line `"""` strings and raw `#"…"#` strings), extended
 * regular expressions (`#/…/#`), nested block comments and line comments are skipped, brackets give the depth, and `#if` `#elseif` `#else`
 * `#endif` lines are read as directives (the items inside count as the items outside).
 *
 * At the outermost level and directly inside the body of a type (class, struct, enum, protocol, extension, actor), an item begins at a line
 * whose first token begins a declaration (an attribute, a modifier or a declaration keyword), after a `;`, or at a line that does not
 * continue the previous one (a line continues it when the previous item has not reached its body, or an operator joins the two lines).
 *
 * The outermost func, class, struct, enum, protocol, extension, actor, let, var, typealias (and macro, operator, precedencegroup) are
 * declarations; imports are not fragments; the other outermost items are statements, and consecutive statements without a blank line
 * between them are one statement. The func, init, deinit and subscript of a type or extension are methods named `Owner.name` (a nested type
 * gives `Outer.Inner.name`). In a test file the tests are the `func test…` of a class that inherits XCTestCase (and of the extensions of
 * such a class in the file), named `Class.testName`, and the functions with a `@Test` attribute; the other fragments are its helpers.
 */
import { leadingComments, lineIndex, pushStatement, sourceComment, type LeadingPiece } from './common.js';
import type { Fragment, FragmentScanner, LeadingComment, ScanOptions } from './types.js';

/** The openings of a doc comment: `///` (not `////`) and `/**` (not the empty `/**\/`) */
// @implements FRAG-9
const DOC_COMMENT = /^\/\/\/(?!\/)|^\/\*\*(?!\/)/;

// @implements FRAG-9
type TokenType = 'ident' | 'attribute' | 'number' | 'string' | 'op' | 'punct';

// @implements FRAG-9
interface Token {
  type: TokenType;
  text: string;
  start: number;
  /** offset of the last character */
  last: number;
  /** the depth of the level the token is in (a bracket is in the level it opens or closes) */
  depth: number;
  firstOnLine: boolean;
  spaceBefore: boolean;
  spaceAfter: boolean;
}

// @implements FRAG-9
interface Item {
  line: number;
  last: number;
  leadingComments: LeadingComment[];
  /** while only attributes (and their arguments) have been read: the comments before and between them, and the attributes as code */
  leading: LeadingPiece[] | undefined;
  /** tokens of the header at the item's level and one level deeper, until the body or an `=` */
  header: Token[];
  recording: boolean;
  /** only attributes and modifiers so far */
  attributesOnly: boolean;
  /** the item's `{ … }` at its level has been opened, or opened and closed */
  bodyOpened: boolean;
  complete: boolean;
}

// @implements FRAG-9
interface Container {
  /** the depth of the tokens directly inside */
  depth: number;
  /** `Outer.Inner` for a type body; empty at the outermost level */
  owner: string;
  item: Item | null;
  xctest: boolean;
  extension: boolean;
}

// @implements FRAG-9
interface Candidate {
  fragment: Fragment;
  /** the function's own name */
  funcName: string;
  container: Container;
  testAttribute: boolean;
}

// @implements FRAG-9
const MODIFIERS = new Set([
  'public', 'private', 'fileprivate', 'internal', 'open', 'package', 'final', 'static', 'override', 'required', 'convenience',
  'mutating', 'nonmutating', 'lazy', 'weak', 'unowned', 'dynamic', 'optional', 'indirect', 'nonisolated', 'isolated', 'prefix',
  'postfix', 'infix', 'distributed', 'consuming', 'borrowing',
]);
// @implements FRAG-9
const DECLARATION_KEYWORDS = new Set([
  'func', 'class', 'struct', 'enum', 'protocol', 'extension', 'actor', 'let', 'var', 'typealias', 'associatedtype', 'import', 'init',
  'deinit', 'subscript', 'case', 'macro', 'operator', 'precedencegroup',
]);
// @implements FRAG-9
const TYPE_KEYWORDS = new Set(['class', 'struct', 'enum', 'protocol', 'extension', 'actor']);
// @implements FRAG-9
const METHOD_KEYWORDS = new Set(['func', 'init', 'deinit', 'subscript']);
/** declarations whose header goes on until their body */
// @implements FRAG-9
const BODY_KEYWORDS = new Set([...TYPE_KEYWORDS, ...METHOD_KEYWORDS, 'precedencegroup']);
// @implements FRAG-9
const OUTERMOST_DECLARATIONS = new Set([...TYPE_KEYWORDS, 'func', 'let', 'var', 'typealias', 'macro', 'operator', 'precedencegroup']);
/** words at the start of a line that continue the previous line */
// @implements FRAG-9
const CONTINUING_WORDS = new Set(['where', 'else', 'catch']);
// @implements FRAG-9
const IDENT = /[\p{L}_$][\p{L}\p{N}_$]*/uy;
// @implements FRAG-9
const NUMBER = /[0-9](?:[eEpP][+-]|[0-9a-zA-Z_.])*/y;
// @implements FRAG-9
const OPERATOR_CHARS = '/=-+!*%<>&|^~?.';
// @implements FRAG-9
const DIRECTIVE = /#(?:if|elseif|else|endif)\b/y;

/** The keyword of a header and the index after it: attributes, modifiers and their `( … )` come before it */
// @implements FRAG-9
function headerKeyword(header: Token[], depth: number): { keyword: string; at: number } | undefined {
  for (let k = 0; k < header.length; k++) {
    const t = header[k];
    if (t.depth !== depth) continue;
    if (t.type === 'attribute' || (t.type === 'ident' && MODIFIERS.has(t.text))) {
      if (header[k + 1]?.text === '(') while (k + 1 < header.length && !(header[k + 1].text === ')' && header[k + 1].depth === depth)) k++;
      continue;
    }
    if (t.text === ')') continue;
    // `class func`, `class var`: a modifier inside a class
    if (t.text === 'class' && DECLARATION_KEYWORDS.has(header[k + 1]?.text ?? '')) continue;
    return t.type === 'ident' ? { keyword: t.text, at: k + 1 } : undefined;
  }
  return undefined;
}

// @implements FRAG-9
function declaredName(keyword: string, header: Token[], at: number, depth: number): string {
  if (keyword === 'init' || keyword === 'deinit' || keyword === 'subscript') return keyword;
  const next = header[at];
  if (!next) return '';
  if ((keyword === 'let' || keyword === 'var') && next.text === '(') {
    const names: string[] = [];
    for (let k = at + 1; k < header.length && !(header[k].text === ')' && header[k].depth === depth); k++) {
      if (header[k].depth === depth + 1 && header[k].type === 'ident' && header[k + 1]?.text !== ':') names.push(header[k].text);
    }
    return names.join(', ');
  }
  if (keyword === 'extension') {
    let name = next.text;
    for (let k = at + 1; header[k]?.text === '.' && header[k + 1]?.type === 'ident'; k += 2) name += `.${header[k + 1].text}`;
    return name;
  }
  return next.text;
}

// @implements FRAG-9
function scanSwift(src: string, { test, comments }: ScanOptions): Fragment[] {
  const lineOf = lineIndex(src);
  const n = src.length;
  const top: Container = { depth: 0, owner: '', item: null, xctest: false, extension: false };
  const containers: Container[] = [top];
  const out: Fragment[] = [];
  const candidates: Candidate[] = [];
  const xctestClasses = new Set<string>();
  let depth = 0;
  let pieces: LeadingPiece[] = [];
  let lastCodeLine = 0;
  let prev: Token | undefined;
  let i = 0;

  // ---------------------------------------------------------------- items

  const finish = (container: Container): void => {
    const it = container.item;
    if (!it) return;
    container.item = null;
    const found = headerKeyword(it.header, container.depth);
    const keyword = found?.keyword ?? '';
    const endLine = lineOf(it.last);
    const base = { line: it.line, endLine, leadingComments: it.leadingComments };
    if (container === top) {
      if (keyword === 'import') return;
      const declaration = OUTERMOST_DECLARATIONS.has(keyword);
      const fragment: Fragment = declaration
        ? { ...base, kind: 'declaration', name: declaredName(keyword, it.header, found!.at, container.depth) }
        : { ...base, kind: 'statement', name: '<statement>' };
      if (fragment.kind === 'statement') {
        pushStatement(out, fragment, true);
        return;
      }
      out.push(fragment);
      if (keyword === 'func') {
        candidates.push({ fragment, funcName: fragment.name, container, testAttribute: hasTestAttribute(it.header) });
      }
      return;
    }
    if (!METHOD_KEYWORDS.has(keyword)) return;
    const funcName = declaredName(keyword, it.header, found!.at, container.depth);
    const fragment: Fragment = { ...base, kind: 'method', name: `${container.owner}.${funcName}` };
    out.push(fragment);
    if (keyword === 'func') candidates.push({ fragment, funcName, container, testAttribute: hasTestAttribute(it.header) });
  };

  const hasTestAttribute = (header: Token[]): boolean => header.some((t) => t.type === 'attribute' && t.text === '@Test');

  const beginsDeclaration = (t: Token): boolean =>
    t.type === 'attribute' || (t.type === 'ident' && (DECLARATION_KEYWORDS.has(t.text) || MODIFIERS.has(t.text)));

  /** whether the line that begins with `t` continues the line that ended with `prev` */
  const continues = (t: Token): boolean => {
    if (prev && (prev.type === 'op' || prev.text === ',' || prev.text === ':')) {
      // a postfix `?` or `!` (`Int?`) ends the line
      if (!(prev.type === 'op' && (prev.text === '?' || prev.text === '!') && !prev.spaceBefore)) return true;
    }
    if (t.type === 'op') return t.text.startsWith('.') || t.spaceAfter;
    if (t.text === ':' || t.text === ',') return true;
    return t.type === 'ident' && CONTINUING_WORDS.has(t.text);
  };

  const begin = (container: Container, t: Token): void => {
    const line = lineOf(t.start);
    container.item = {
      line,
      last: t.last,
      leadingComments: leadingComments(pieces, line),
      leading: [],
      header: [],
      recording: true,
      attributesOnly: true,
      bodyOpened: false,
      complete: false,
    };
  };

  /**
   * Follow the attributes at the start of the item `it` with its token `t` (`deeper` inside brackets): when the first code after them comes,
   * the comments before and between them are its leading comments. Comments inside the arguments of an attribute are not.
   */
  const lead = (it: Item, t: Token, deeper: boolean): void => {
    const run = it.leading;
    if (!run) return;
    const last = run[run.length - 1];
    if (last && !('comment' in last) && (deeper || t.text === '(' || t.text === ')')) {
      last.endLine = lineOf(t.last);
      return;
    }
    run.push(...pieces);
    if (t.type === 'attribute') {
      run.push({ line: lineOf(t.start), endLine: lineOf(t.last) });
      return;
    }
    it.leadingComments = leadingComments(run, lineOf(t.start));
    it.leading = undefined;
  };

  const code = (t: Token): void => {
    const container = containers[containers.length - 1];
    // the `}` that closes a type body (it is in the level of the type)
    if (t.text === '}' && container !== top && t.depth === container.depth - 1) {
      finish(container);
      containers.pop();
      const parent = containers[containers.length - 1];
      if (parent.item) {
        parent.item.last = t.last;
        parent.item.complete = true;
      }
      return;
    }
    if (t.depth === container.depth) {
      let it = container.item;
      if (it && t.firstOnLine) {
        const closing = t.text === '}' || t.text === ')' || t.text === ']';
        const goesOn = beginsDeclaration(t)
          ? it.attributesOnly
          : closing ||
            it.attributesOnly ||
            (!it.complete && BODY_KEYWORDS.has(headerKeyword(it.header, container.depth)?.keyword ?? '')) ||
            continues(t);
        if (!goesOn) {
          finish(container);
          it = null;
        }
      }
      if (!it) {
        begin(container, t);
        it = container.item!;
      }
      lead(it, t, false);
      if (t.text === ';') {
        it.last = t.last;
        finish(container);
        return;
      }
      if (!(t.type === 'attribute' || t.text === '(' || t.text === ')' || (t.type === 'ident' && MODIFIERS.has(t.text)))) {
        it.attributesOnly = false;
      }
      if (t.text === '{') {
        const keyword = headerKeyword(it.header, container.depth)?.keyword;
        if (it.recording && keyword && TYPE_KEYWORDS.has(keyword) && !it.bodyOpened) {
          const name = declaredName(keyword, it.header, headerKeyword(it.header, container.depth)!.at, container.depth);
          const owner = container.owner ? `${container.owner}.${name}` : name;
          const xctest = keyword !== 'extension' && it.header.some((h) => h.text === 'XCTestCase');
          if (xctest) xctestClasses.add(owner);
          it.bodyOpened = true;
          it.recording = false;
          it.last = t.last;
          containers.push({ depth: t.depth + 1, owner, item: null, xctest, extension: keyword === 'extension' });
          return;
        }
        it.bodyOpened = true;
        it.recording = false;
      }
      if (t.text === '=') it.recording = false;
      if (it.recording) it.header.push(t);
      it.last = t.last;
      return;
    }
    // deeper than the items of the innermost container
    const it = container.item;
    if (!it) return;
    lead(it, t, true);
    if (it.recording && t.depth === container.depth + 1) it.header.push(t);
    it.last = t.last;
  };

  const token = (type: TokenType, start: number, end: number, text = src.slice(start, end)): void => {
    const opens = type === 'punct' && (text === '(' || text === '[' || text === '{');
    const closes = type === 'punct' && (text === ')' || text === ']' || text === '}');
    if (closes && depth > 0) depth--;
    const line = lineOf(start);
    const t: Token = {
      type,
      text,
      start,
      last: end - 1,
      depth,
      firstOnLine: line !== lastCodeLine,
      spaceBefore: start === 0 || /\s/.test(src[start - 1]),
      spaceAfter: end >= n || /\s/.test(src[end]),
    };
    code(t);
    // a `}` that returns to an item's level ends its body
    const container = containers[containers.length - 1];
    if (closes && text === '}' && depth === container.depth && container.item?.bodyOpened) container.item.complete = true;
    if (opens) depth++;
    lastCodeLine = lineOf(end - 1);
    pieces = [];
    prev = t;
  };

  // ---------------------------------------------------------------- lexer

  const skipBlockComment = (from: number): number => {
    let nesting = 1;
    let j = from + 2;
    while (j < n && nesting > 0) {
      if (src.startsWith('/*', j)) {
        nesting++;
        j += 2;
      } else if (src.startsWith('*/', j)) {
        nesting--;
        j += 2;
      } else j++;
    }
    return j;
  };
  /** after the `(` of an interpolation: to the end of the matching `)` */
  const skipInterpolation = (from: number): number => {
    let nesting = 1;
    let j = from;
    while (j < n) {
      const c = src[j];
      if (c === '(') nesting++;
      else if (c === ')' && --nesting === 0) return j + 1;
      else if (c === '"' || (c === '#' && /^#+"/.test(src.slice(j, j + 8)))) {
        j = skipString(j);
        continue;
      } else if (src.startsWith('//', j)) {
        const e = src.indexOf('\n', j);
        j = e < 0 ? n : e;
        continue;
      } else if (src.startsWith('/*', j)) {
        j = skipBlockComment(j);
        continue;
      }
      j++;
    }
    return n;
  };
  /** at the first `#` or `"` of a string literal: to its end */
  function skipString(at: number): number {
    let j = at;
    while (src[j] === '#') j++;
    const hashes = '#'.repeat(j - at);
    const multiline = src.startsWith('"""', j);
    const close = (multiline ? '"""' : '"') + hashes;
    j += multiline ? 3 : 1;
    while (j < n) {
      if (src.startsWith(close, j)) return j + close.length;
      if (src[j] === '\\' && src.startsWith(hashes, j + 1)) {
        const k = j + 1 + hashes.length;
        if (src[k] === '(') j = skipInterpolation(k + 1);
        else j = k + 1;
        continue;
      }
      if (!multiline && src[j] === '\n') return j;
      j++;
    }
    return n;
  }

  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r' || c === '\n') {
      i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '/') {
      const e = src.indexOf('\n', i);
      const end = e < 0 ? n : e;
      const line = lineOf(i);
      const comment = sourceComment(src.slice(i, end), DOC_COMMENT, line, line, line === lastCodeLine);
      comments?.push(comment);
      pieces.push({ comment });
      i = end;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const end = skipBlockComment(i);
      const line = lineOf(i);
      const comment = sourceComment(src.slice(i, end), DOC_COMMENT, line, lineOf(end - 1), line === lastCodeLine);
      comments?.push(comment);
      pieces.push({ comment });
      i = end;
      continue;
    }
    if (c === '#') {
      DIRECTIVE.lastIndex = i;
      if (DIRECTIVE.test(src)) {
        // a conditional compilation line: ends the item before it and is not code of any item
        const e = src.indexOf('\n', i);
        const container = containers[containers.length - 1];
        if (depth === container.depth) finish(container);
        pieces = [];
        lastCodeLine = lineOf(i);
        i = e < 0 ? n : e;
        continue;
      }
      let j = i;
      while (src[j] === '#') j++;
      if (src[j] === '"') {
        const end = skipString(i);
        token('string', i, end);
        i = end;
        continue;
      }
      if (src[j] === '/') {
        const close = '/' + src.slice(i, j);
        const e = src.indexOf(close, j + 1);
        const end = e < 0 ? n : e + close.length;
        token('string', i, end);
        i = end;
        continue;
      }
      IDENT.lastIndex = i + 1;
      const word = IDENT.exec(src);
      const end = word ? i + 1 + word[0].length : i + 1;
      token('ident', i, end);
      i = end;
      continue;
    }
    if (c === '"') {
      const end = skipString(i);
      token('string', i, end);
      i = end;
      continue;
    }
    if (c === '@') {
      IDENT.lastIndex = i + 1;
      const word = IDENT.exec(src);
      const end = word ? i + 1 + word[0].length : i + 1;
      token('attribute', i, end);
      i = end;
      continue;
    }
    if (c === '`') {
      const e = src.indexOf('`', i + 1);
      const end = e < 0 ? n : e + 1;
      token('ident', i, end, src.slice(i + 1, end - 1));
      i = end;
      continue;
    }
    IDENT.lastIndex = i;
    const word = IDENT.exec(src);
    if (word) {
      token('ident', i, i + word[0].length);
      i += word[0].length;
      continue;
    }
    NUMBER.lastIndex = i;
    const number = NUMBER.exec(src);
    if (number) {
      token('number', i, i + number[0].length);
      i += number[0].length;
      continue;
    }
    if (OPERATOR_CHARS.includes(c)) {
      let j = i + 1;
      if (c === '.') while (src[j] === '.' || (src[j] === '<' && src[j - 1] === '.')) j++;
      else while (j < n && OPERATOR_CHARS.includes(src[j]) && src[j] !== '.' && !src.startsWith('//', j) && !src.startsWith('/*', j)) j++;
      token('op', i, j);
      i = j;
      continue;
    }
    token('punct', i, i + 1);
    i++;
  }
  while (containers.length > 0) finish(containers.pop()!);

  // In a test file the tests are the candidates that are tests; the other fragments are its helpers
  const tests = new Set(
    test
      ? candidates
          .filter(({ funcName, container, testAttribute }) => {
            if (testAttribute) return true;
            const xctest = container.xctest || (container.extension && xctestClasses.has(container.owner));
            return xctest && funcName.startsWith('test');
          })
          .map(({ fragment }) => fragment)
      : [],
  );
  const fragments = tests.size === 0 ? out : out.map((fragment) => (tests.has(fragment) ? { ...fragment, kind: 'test' as const } : fragment));
  return fragments.sort((a, b) => a.line - b.line);
}

// @implements FRAG-9
export const swiftScanner: FragmentScanner = {
  language: 'swift',
  scan: scanSwift,
};
