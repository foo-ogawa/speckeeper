/**
 * Go source fragments.
 *
 * One lexical pass over the file: strings (interpreted, raw and rune literals) and comments are skipped, brackets give the depth, and the
 * semicolons that Go inserts at the end of a line (after an identifier, a literal, `break` `continue` `fallthrough` `return`, `++` `--`,
 * `)` `]` `}`) end the outermost declarations. Every outermost declaration is one fragment; a `var ( … )`, `const ( … )` or `type ( … )`
 * group is one fragment. A function with a receiver is a declaration named `Type.Method`. `package` and imports are not fragments, except an
 * import that only runs its package (`import _ "x"`, or a group that contains one), which is a statement.
 */
import { CodeTokens, leadingComments, lineIndex, pushStatement, sourceComment, withFingerprints, type FoundFragment, type FoundImport, type LeadingPiece } from './common.js';
import type { Fragment, FragmentScanner, LeadingComment, ScanOptions } from './types.js';

// @implements FRAG-4
const KEYWORDS = new Set([
  'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else', 'fallthrough', 'for', 'func', 'go', 'goto', 'if', 'import',
  'interface', 'map', 'package', 'range', 'return', 'select', 'struct', 'switch', 'type', 'var',
]);
// @implements FRAG-4
const ENDING_KEYWORDS = new Set(['break', 'continue', 'fallthrough', 'return']);
/** go test runs these (the next character is not a lower-case letter); TestMain is the test binary's entry point, not a test. */
// @implements FRAG-4
const TEST_NAME = /^(?:Test|Benchmark|Fuzz|Example)(?!\p{Ll})/u;
// @implements FRAG-4
const IDENT = /[\p{L}_][\p{L}\p{N}_]*/uy;
// @implements FRAG-4
const WHOLE_IDENT = /^[\p{L}_][\p{L}\p{N}_]*$/u;
// @implements FRAG-4
const NUMBER = /\.?[0-9](?:[eEpP][+-]|[0-9a-zA-Z_.])*/y;

/** The operators of more than one character (the reader takes most of them character by character) */
// @implements FRAG-4, FINGERPRINT-1
const OPERATORS: ReadonlySet<string> = new Set([
  '&&', '||', '<-', '<<', '>>', '&^', '==', '!=', '<=', '>=', ':=', '..', '...', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '&^=',
]);

/** The comments that a tool of Go obeys: `//go:embed` and the others, `//export` of cgo, and the older form of `//go:build` */
// @implements FRAG-4, FINGERPRINT-1
const DIRECTIVE = /^\/\/(?:go:[a-z]|export [\p{L}_]| ?\+build )/u;
/** Those that are of the whole file */
// @implements FRAG-4, FINGERPRINT-6
const FILE_DIRECTIVE = /^\/\/(?:go:build | ?\+build )/;

/** The characters that an operator of more than one begins with */
// @implements FRAG-4, FINGERPRINT-1
const OPERATOR_CHARACTERS = '&|<>=!:.+-*/%^';

// @implements FRAG-4
interface Token {
  text: string;
  /** the depth of the level the token is in (a bracket is in the level it opens or closes) */
  depth: number;
}

// @implements FRAG-4
interface Item {
  line: number;
  start: number;
  leadingComments: LeadingComment[];
  /** tokens at depth 0 and 1 of the header (until the body of a func or a non-grouped type), with `;` for the end of a grouped spec */
  tokens: Token[];
  collecting: boolean;
  lastEnd: number;
}

/** The names of one spec list: the identifiers at the start of each spec (`a, b` of `a, b = 1, 2`). */
// @implements FRAG-4
function specNames(tokens: Token[], depth: number, from: number): string[] {
  const names: string[] = [];
  let atStart = true;
  for (let k = from; k < tokens.length; k++) {
    const t = tokens[k];
    if (t.depth !== depth) continue;
    if (t.text === ';') {
      atStart = true;
      continue;
    }
    if (!atStart) continue;
    if (WHOLE_IDENT.test(t.text)) {
      names.push(t.text);
      const next = tokens[k + 1];
      if (next && next.depth === depth && next.text === ',') {
        k++;
        continue;
      }
    }
    atStart = false;
  }
  return names;
}

// @implements FRAG-4
function funcName(tokens: Token[]): string {
  let k = 1;
  let receiver = '';
  if (tokens[k]?.text === '(') {
    for (k = 2; k < tokens.length && !(tokens[k].text === ')' && tokens[k].depth === 0); k++) {
      if (tokens[k].depth === 1 && WHOLE_IDENT.test(tokens[k].text)) receiver = tokens[k].text;
    }
    k++;
  }
  const name = tokens[k]?.text ?? '';
  return receiver ? `${receiver}.${name}` : name;
}

/**
 * The names of the packages of an import: the name before the path, or else the last part of the path without a version (`…/v2`, `yaml.v3`). A package may
 * have another name than its path tells; no code then holds the name, and the import is one that is not told. Of `import "C"`, the comment before it is code in C.
 */
// @implements FRAG-4, FINGERPRINT-6
function importedPackages(tokens: Token[], comment: string): FoundImport['names'] {
  return tokens.flatMap(({ text }, k) => {
    if (!/^["`]/.test(text)) return [];
    const from = text.slice(1, -1);
    const before = tokens[k - 1]!.text;
    const name = WHOLE_IDENT.test(before) && before !== 'import' ? before : from.replace(/\/v\d+$/, '').split('/').pop()!.replace(/\.v\d+$/, '');
    return before === '.' ? [] : [{ name, from: from === 'C' ? `C ${comment}` : from }];
  });
}

// @implements FRAG-4, FINGERPRINT-1
function scanGo(src: string, options: ScanOptions): Fragment[] {
  const { test, comments } = options;
  const lineOf = lineIndex(src);
  /** The end of a statement, at a `;` or a line break, tells nothing before `)` and `}` */
  const code = new CodeTokens(src, OPERATORS, [')', '}']);
  const out: FoundFragment[] = [];
  const imports: FoundImport[] = [];
  const whole: string[] = [];
  /** Where the first directive since the last token begins: it is of what follows, as a token of it */
  let directive: number | undefined;
  const n = src.length;
  let depth = 0;
  let ends = false;
  // assigned inside the closures below, so the declared type is kept for the loop (no narrowing to null)
  let item = null as Item | null;
  /** the comments since the last token */
  let pieces: LeadingPiece[] = [];
  let lastTokenLine = 0;
  let i = 0;

  const finish = (): void => {
    const it = item!;
    item = null;
    const head = it.tokens[0]?.text;
    if (head === 'package') return;
    const endLine = lineOf(it.lastEnd);
    let kind: Fragment['kind'] = 'declaration';
    let name: string;
    if (head === 'import') {
      if (!it.tokens.some((t) => t.text === '_')) {
        imports.push({ start: it.start, end: it.lastEnd + 1, names: importedPackages(it.tokens, it.leadingComments.map((each) => each.text).join('\n')) });
        return;
      }
      kind = 'statement';
      name = '<statement>';
    } else if (head === 'func') {
      name = funcName(it.tokens);
      // In a test file the tests are the functions that go test runs; the other fragments are its helpers
      if (test && it.tokens[1]?.text !== '(' && TEST_NAME.test(name) && name !== 'TestMain') kind = 'test';
    } else if (head === 'type' || head === 'var' || head === 'const') {
      const grouped = it.tokens[1]?.text === '(';
      name = specNames(it.tokens, grouped ? 1 : 0, 1).join(', ');
    } else {
      kind = 'statement';
      name = '<statement>';
    }
    const fragment: FoundFragment = { line: it.line, endLine, start: it.start, end: it.lastEnd + 1, kind, name, leadingComments: it.leadingComments };
    if (kind === 'statement') pushStatement(out, fragment, true);
    else out.push(fragment);
  };

  const token = (start: number, end: number, text: string, endsStatement: boolean): void => {
    if (depth === 0 && !item) {
      const line = lineOf(start);
      item = {
        line,
        start: directive ?? start,
        leadingComments: leadingComments(pieces, line),
        tokens: [],
        collecting: true,
        lastEnd: end - 1,
      };
    }
    pieces = [];
    directive = undefined;
    const it = item!;
    if (it.collecting && depth <= 1) {
      const head = it.tokens[0]?.text;
      if (depth === 0 && text === '{' && (head === 'func' || it.tokens[1]?.text !== '(')) it.collecting = false;
      else it.tokens.push({ text, depth });
    }
    it.lastEnd = end - 1;
    lastTokenLine = lineOf(end - 1);
    ends = endsStatement;
    if (end - start === 1 && OPERATOR_CHARACTERS.includes(text)) code.operator(start, end);
    else code.add(start, end);
  };

  const newline = (): void => {
    if (!ends || !item) return;
    code.mark();
    if (depth === 0) finish();
    else if (depth === 1 && item.collecting) item.tokens.push({ text: ';', depth: 1 });
    ends = false;
  };

  const comment = (start: number, end: number): void => {
    const line = lineOf(start);
    const read = sourceComment(src.slice(start, end), undefined, line, lineOf(end - 1), line === lastTokenLine);
    comments?.push(read);
    pieces.push({ comment: read });
    const text = src.slice(start, end);
    if (depth > 0 || !DIRECTIVE.test(text)) return;
    code.add(start, end, text.trimEnd());
    directive ??= start;
    if (FILE_DIRECTIVE.test(text)) whole.push(text);
  };

  while (i < n) {
    const c = src[i];
    if (c === '\n') {
      newline();
      i++;
    } else if (c === ' ' || c === '\t' || c === '\r') {
      i++;
    } else if (c === '/' && src[i + 1] === '/') {
      const e = src.indexOf('\n', i);
      const end = e < 0 ? n : e;
      comment(i, end);
      i = end;
    } else if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2);
      const end = e < 0 ? n : e + 2;
      const multiline = src.slice(i, end).includes('\n');
      if (multiline) newline();
      comment(i, end);
      i = end;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      token(i, j + 1, src.slice(i, j + 1), true);
      i = j + 1;
    } else if (c === '`') {
      const e = src.indexOf('`', i + 1);
      const end = e < 0 ? n : e + 1;
      token(i, end, src.slice(i, end), true);
      i = end;
    } else {
      IDENT.lastIndex = i;
      const id = IDENT.exec(src);
      if (id) {
        const w = id[0];
        token(i, i + w.length, w, !KEYWORDS.has(w) || ENDING_KEYWORDS.has(w));
        i += w.length;
        continue;
      }
      NUMBER.lastIndex = i;
      const num = NUMBER.exec(src);
      if (num) {
        token(i, i + num[0].length, num[0], true);
        i += num[0].length;
        continue;
      }
      if (c === '(' || c === '[' || c === '{') {
        token(i, i + 1, c, false);
        depth++;
        i++;
      } else if (c === ')' || c === ']' || c === '}') {
        if (depth > 0) depth--;
        token(i, i + 1, c, true);
        i++;
      } else if (c === ';') {
        code.mark();
        if (item && depth === 0) {
          item.lastEnd = i;
          finish();
        } else if (item && depth === 1 && item.collecting) item.tokens.push({ text: ';', depth: 1 });
        ends = false;
        i++;
      } else if ((c === '+' || c === '-') && src[i + 1] === c) {
        token(i, i + 2, c + c, true);
        i += 2;
      } else {
        token(i, i + 1, c, false);
        i++;
      }
    }
  }
  if (item) finish();
  return withFingerprints(out, () => code, options, imports, whole);
}

// @implements FRAG-4
export const goScanner: FragmentScanner = {
  language: 'go',
  scan: scanGo,
};
