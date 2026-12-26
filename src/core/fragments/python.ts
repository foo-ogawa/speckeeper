/**
 * The fragments of a Python file, read in one pass by a lexer and by indentation.
 *
 * The lexer turns the file into logical lines (a newline inside brackets or after `\` does not end one), comment lines and blank lines; it
 * skips strings (all prefixes, triple quotes, and the replacement fields of f- and t-strings, which may hold strings with the same quote) and
 * comments. A logical line's indentation decides which lines belong to a compound statement: the outermost statements are the logical lines
 * at indentation 0 with the deeper lines that follow them, and the methods of an outermost class are the `def`s at the indentation of its body.
 */
import {
  CodeTokens, MARKS, isDigit, isNamePart, isNameStart, leadingComments, pushStatement, sourceComment, withFingerprints, type FoundFragment, type FoundImport, type LeadingPiece,
} from './common.js';
import type { Fragment, FragmentScanner, LeadingComment, ScanOptions } from './types.js';

// @implements FRAG-7
interface Token {
  kind: 'name' | 'string' | 'number' | 'op';
  text: string;
  line: number;
  endLine: number;
  /** Offsets of the token in the source */
  start: number;
  end: number;
  /** The bracket depth of the token; an opening and its closing bracket have the depth outside them */
  depth: number;
  /** An f- or t-string, which runs the code in its replacement fields */
  formatted: boolean;
}

// @implements FRAG-7
interface CodeLine {
  type: 'code';
  tokens: Token[];
  line: number;
  endLine: number;
  indent: number;
}

// @implements FRAG-7
interface CommentLine {
  type: 'comment';
  line: number;
  indent: number;
  /** The comment from its `#` */
  raw: string;
}

// @implements FRAG-7
interface BlankLine {
  type: 'blank';
  line: number;
}

// @implements FRAG-7
type Item = CodeLine | CommentLine | BlankLine;

/** The string prefixes, in lower case */
// @implements FRAG-7
const STRING_PREFIXES = new Set(['r', 'u', 'b', 'br', 'rb', 'f', 'fr', 'rf', 't', 'tr', 'rt']);

// @implements FRAG-7
const OPERATORS_3 = new Set(['**=', '//=', '>>=', '<<=', '...']);
// @implements FRAG-7
const OPERATORS_2 = new Set(['==', '!=', '<=', '>=', ':=', '->', '+=', '-=', '*=', '/=', '%=', '@=', '&=', '|=', '^=', '**', '//', '<<', '>>']);

// @implements FRAG-7
const KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except',
  'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try',
  'while', 'with', 'yield',
]);

/** The first words of a compound statement, whose body may follow on the same line after `:` (and so may hold a `;` of its own) */
// @implements FRAG-7
const COMPOUND = new Set(['if', 'elif', 'else', 'while', 'for', 'try', 'except', 'finally', 'with', 'def', 'class', 'async', 'match', 'case']);

/** The clauses that go on a compound statement at its own indentation */
// @implements FRAG-7
const CLAUSES = new Set(['elif', 'else', 'except', 'finally']);


/**
 * The logical lines, comment lines and blank lines of a Python source, in order, and its tokens: with the end of each logical line, and with each
 * change of the indentation as one deeper or shallower level, whatever its width
 */
// @implements FRAG-7, FINGERPRINT-1
function lex(source: string): { items: Item[]; code: CodeTokens } {
  const items: Item[] = [];
  const code = new CodeTokens(source, undefined, undefined, true);
  /** The indentations of the open blocks */
  const indents = [0];
  const length = source.length;
  let i = source.charCodeAt(0) === 0xfeff ? 1 : 0;
  let line = 1;
  let depth = 0;
  let current: CodeLine | undefined;
  let lineStart = true;

  const endOfLine = (from: number): number => {
    let j = from;
    while (j < length && source[j] !== '\n' && source[j] !== '\r') j++;
    return j;
  };

  /** The end of the string whose opening quote is at `from` */
  const string = (from: number, formatted: boolean, raw: boolean): number => {
    const quote = source[from];
    const triple = source[from + 1] === quote && source[from + 2] === quote;
    let j = from + (triple ? 3 : 1);
    while (j < length) {
      const c = source[j];
      if (c === '\\') {
        const next = source[j + 1];
        if (formatted && !raw && next === 'N' && source[j + 2] === '{') {
          // a named character `\N{…}` and not a replacement field
          const close = source.indexOf('}', j + 3);
          j = close < 0 ? length : close + 1;
          continue;
        }
        if (formatted && (next === '{' || next === '}')) {
          j++;
          continue;
        }
        if (next === '\n') line++;
        else if (next === '\r' && source[j + 2] === '\n') {
          line++;
          j++;
        }
        j += 2;
        continue;
      }
      if (c === '\n') {
        // a single-quoted string does not go on to the next line
        if (!triple) return j;
        line++;
        j++;
        continue;
      }
      if (c === quote && (!triple || (source[j + 1] === quote && source[j + 2] === quote))) return j + (triple ? 3 : 1);
      if (formatted && c === '{') {
        if (source[j + 1] === '{') {
          j += 2;
          continue;
        }
        j = field(j + 1);
        continue;
      }
      j++;
    }
    return j;
  };

  /** The end of a replacement field whose code starts at `from`: its closing `}`, after a format specification if it has one */
  const field = (from: number): number => {
    let j = from;
    let inner = 0;
    while (j < length) {
      const c = source[j]!;
      const code = source.charCodeAt(j);
      if (c === '\n') {
        line++;
        j++;
      } else if (c === '#') {
        j = endOfLine(j);
      } else if (c === '"' || c === "'") {
        j = string(j, false, false);
      } else if (isNameStart(code)) {
        let k = j + 1;
        while (k < length && isNamePart(source.charCodeAt(k))) k++;
        const prefix = source.slice(j, k).toLowerCase();
        if (STRING_PREFIXES.has(prefix) && (source[k] === '"' || source[k] === "'")) {
          j = string(k, prefix.includes('f') || prefix.includes('t'), prefix.includes('r'));
        } else {
          j = k;
        }
      } else if (c === '(' || c === '[' || c === '{') {
        inner++;
        j++;
      } else if (c === ')' || c === ']') {
        inner--;
        j++;
      } else if (c === '}') {
        if (inner === 0) return j + 1;
        inner--;
        j++;
      } else if (c === ':' && inner === 0) {
        return specification(j + 1);
      } else {
        j++;
      }
    }
    return j;
  };

  /** The end of a format specification that starts at `from`: the `}` that closes its field; `{` opens a nested field */
  const specification = (from: number): number => {
    let j = from;
    while (j < length) {
      const c = source[j];
      if (c === '{') {
        j = field(j + 1);
      } else if (c === '}') {
        return j + 1;
      } else {
        if (c === '\n') line++;
        j++;
      }
    }
    return j;
  };

  /** The indentation of the logical line that begins, after the end of the one before it */
  const indentation = (indent: number): void => {
    code.endStatement();
    for (; indent < indents[indents.length - 1]!; indents.pop()) code.mark(MARKS.dedent);
    if (indent === indents[indents.length - 1]) return;
    indents.push(indent);
    code.mark(MARKS.indent);
  };

  /** Push the token from `from` to `to`, which begins on the line `startLine` */
  const push = (kind: Token['kind'], from: number, to: number, startLine: number, tokenDepth: number, formatted = false): void => {
    // a `;` ends a statement as a line break does
    if (tokenDepth === 0 && kind === 'op' && source[from] === ';') code.endStatement();
    else code.add(from, to);
    const token: Token = { kind, text: source.slice(from, to), line: startLine, endLine: line, start: from, end: to, depth: tokenDepth, formatted };
    current!.tokens.push(token);
    current!.endLine = line;
  };

  while (i < length) {
    if (lineStart) {
      lineStart = false;
      if (!current) {
        let column = 0;
        let j = i;
        for (; j < length; j++) {
          const c = source[j];
          if (c === ' ') column++;
          else if (c === '\t') column = column - (column % 8) + 8;
          else if (c === '\f') column = 0;
          else break;
        }
        if (j >= length) break;
        const c = source[j];
        if (c === '\n' || c === '\r') {
          items.push({ type: 'blank', line });
          i = j;
          lineStart = true;
          if (c === '\r') i++;
          if (source[i] === '\n') i++;
          line++;
          continue;
        }
        if (c === '#') {
          const end = endOfLine(j);
          if (!(line === 1 && source[j + 1] === '!')) items.push({ type: 'comment', line, indent: column, raw: source.slice(j, end) });
          i = end;
          continue;
        }
        indentation(column);
        current = { type: 'code', tokens: [], line, endLine: line, indent: column };
        items.push(current);
        i = j;
      }
    }
    const c = source[i]!;
    const character = source.charCodeAt(i);
    const start = line;
    const from = i;
    if (c === '\n' || c === '\r') {
      i++;
      if (c === '\r' && source[i] === '\n') i++;
      line++;
      lineStart = true;
      if (depth === 0) current = undefined;
    } else if (c === ' ' || c === '\t' || c === '\f') {
      i++;
    } else if (c === '\\') {
      // a line continuation joins the next line to this logical line
      let j = i + 1;
      if (source[j] === '\r') j++;
      if (source[j] === '\n') {
        line++;
        j++;
      }
      i = j;
    } else if (c === '#') {
      i = endOfLine(i);
    } else if (c === '"' || c === "'") {
      i = string(i, false, false);
      push('string', from, i, start, depth);
    } else if (isNameStart(character)) {
      let j = i + 1;
      while (j < length && isNamePart(source.charCodeAt(j))) j++;
      const word = source.slice(i, j);
      const prefix = word.toLowerCase();
      if (STRING_PREFIXES.has(prefix) && (source[j] === '"' || source[j] === "'")) {
        i = string(j, prefix.includes('f') || prefix.includes('t'), prefix.includes('r'));
        push('string', from, i, start, depth, prefix.includes('f') || prefix.includes('t'));
      } else {
        i = j;
        push('name', from, i, start, depth);
      }
    } else if (isDigit(character) || (c === '.' && isDigit(source.charCodeAt(i + 1)))) {
      let j = i + 1;
      const hex = c === '0' && (source[j] === 'x' || source[j] === 'X');
      while (j < length) {
        const d = source[j]!;
        if (isNamePart(source.charCodeAt(j)) || d === '.') j++;
        else if ((d === '+' || d === '-') && !hex && (source[j - 1] === 'e' || source[j - 1] === 'E')) j++;
        else break;
      }
      push('number', from, j, start, depth);
      i = j;
    } else {
      const three = source.slice(i, i + 3);
      const two = source.slice(i, i + 2);
      const op = OPERATORS_3.has(three) ? three : OPERATORS_2.has(two) ? two : c;
      i += op.length;
      if (op === '(' || op === '[' || op === '{') {
        push('op', from, i, start, depth);
        depth++;
      } else if (op === ')' || op === ']' || op === '}') {
        if (depth > 0) depth--;
        push('op', from, i, start, depth);
      } else {
        push('op', from, i, start, depth);
      }
    }
  }
  return { items, code };
}

// @implements FRAG-7
const first = (code: CodeLine): string | undefined => code.tokens[0]?.text;
/** The offset after the last of `tokens` */
// @implements FRAG-7
const endOf = (tokens: readonly Token[]): number => tokens[tokens.length - 1]!.end;
// @implements FRAG-7
const isDecorator = (code: CodeLine): boolean => first(code) === '@';

/** The name of the `def` or `class` that a logical line starts, or undefined */
// @implements FRAG-7
function definition(code: CodeLine): { keyword: 'def' | 'class'; name: string } | undefined {
  const tokens = code.tokens;
  const at = tokens[0]?.text === 'async' && tokens[1]?.text === 'def' ? 1 : 0;
  const keyword = tokens[at]?.text;
  const name = tokens[at + 1];
  if ((keyword === 'def' || keyword === 'class') && name?.kind === 'name') return { keyword, name: name.text };
  return undefined;
}

/** True when the tokens of an assignment's target are names, possibly unpacked (`a, *b`, `(a, b)`, `[a, b]`): no attribute, subscript or call */
// @implements FRAG-7
function isNameTarget(tokens: Token[]): boolean {
  let names = 0;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    if (token.kind === 'name') {
      if (KEYWORDS.has(token.text)) return false;
      names++;
    } else if (token.text === '(' || token.text === '[') {
      const before = tokens[i - 1];
      if (before && (before.kind === 'name' || before.text === ')' || before.text === ']')) return false;
    } else if (!(token.text === ',' || token.text === '*' || token.text === ')' || token.text === ']')) {
      return false;
    }
  }
  return names > 0;
}

// @implements FRAG-7
const targetText = (tokens: Token[]): string => tokens.map((token) => token.text).join('').replace(/,/g, ', ');

/**
 * What a simple statement (one between `;`s) is: no fragment (an import, a docstring), a declaration (an assignment to names, an
 * annotated assignment to a name, a `type` alias) with its name, or a statement.
 */
// @implements FRAG-7
function simpleRole(tokens: Token[]): { role: 'none' } | { role: 'declaration'; name: string } | { role: 'statement' } {
  const head = tokens[0];
  if (!head) return { role: 'none' };
  if (head.text === 'import' || head.text === 'from') return { role: 'none' };
  if (tokens.every((token) => token.kind === 'string' && !token.formatted)) return { role: 'none' };
  if (head.text === 'type' && tokens[1]?.kind === 'name' && (tokens[2]?.text === '=' || tokens[2]?.text === '[')) {
    return { role: 'declaration', name: tokens[1].text };
  }
  if (head.kind === 'name' && !KEYWORDS.has(head.text) && tokens[1]?.text === ':' && tokens[1].depth === 0) {
    return { role: 'declaration', name: head.text };
  }
  const targets: Token[][] = [];
  let from = 0;
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i]!.text === '=' && tokens[i]!.depth === 0) {
      targets.push(tokens.slice(from, i));
      from = i + 1;
    }
  }
  if (targets.length > 0 && targets.every(isNameTarget)) return { role: 'declaration', name: targetText(targets[0]!) };
  return { role: 'statement' };
}

/** The names of `import a.b, c as d` (`a`, `d`) and of `from m import x as y, z` (`y`, `z`), each with what it is of; `*` binds none that is known */
// @implements FRAG-7, FINGERPRINT-6
function importedNames(tokens: Token[]): FoundImport['names'] {
  const from = tokens[0]!.text === 'from';
  const at = from ? tokens.findIndex((token) => token.text === 'import') : 0;
  const module = from ? tokens.slice(1, at).map((token) => token.text).join('') : '';
  const names: FoundImport['names'] = [];
  let part: string[] = [];
  for (const { text } of [...tokens.slice(at + 1), { text: ',' }]) {
    if (text === '(' || text === ')') continue;
    if (text !== ',') {
      part.push(text);
      continue;
    }
    const as = part.indexOf('as');
    const path = (as < 0 ? part : part.slice(0, as)).join('');
    if (path !== '' && path !== '*') names.push({ name: as < 0 ? (from ? path : path.split('.', 1)[0]!) : part[as + 1]!, from: `${module} ${path}`.trim() });
    part = [];
  }
  return names;
}

/** The simple statements of a logical line that is not a compound statement, split at `;` */
// @implements FRAG-7
function simpleStatements(code: CodeLine): Token[][] {
  const head = first(code);
  if (head !== undefined && COMPOUND.has(head)) return [code.tokens];
  const statements: Token[][] = [];
  let from = 0;
  code.tokens.forEach((token, i) => {
    if (token.text === ';' && token.depth === 0) {
      statements.push(code.tokens.slice(from, i));
      from = i + 1;
    }
  });
  statements.push(code.tokens.slice(from));
  return statements.filter((statement) => statement.length > 0);
}

// @implements FRAG-7
export const pythonScanner: FragmentScanner = {
  language: 'python',
  scan(content: string, options: ScanOptions): Fragment[] {
    const { items, code: tokens } = lex(content);
    options.comments?.push(...items.flatMap((item) => (item.type === 'comment' ? sourceComment(item.raw, undefined, item.line, item.line, false) : [])));
    const codes: CodeLine[] = [];
    /** The index of each logical line in `items` */
    const positions = new Map<CodeLine, number>();
    items.forEach((item, index) => {
      if (item.type !== 'code') return;
      codes.push(item);
      positions.set(item, index);
    });

    /** The index after the last logical line of the statement at `head`: its deeper lines and the clauses that go on it */
    const statementEnd = (head: number): number => {
      const indent = codes[head]!.indent;
      let j = head;
      for (;;) {
        j++;
        while (j < codes.length && codes[j]!.indent > indent) j++;
        const next = codes[j];
        if (next && next.indent === indent && CLAUSES.has(first(next) ?? '')) continue;
        return j;
      }
    };

    /**
     * The comments that lead the statement whose first logical line (its first decorator) is `start` and whose definition is the line `head`:
     * the comments since the previous line of code and between the decorators. A comment before `start` at another indentation belongs to
     * another block and ends the run.
     */
    const commentsOf = (start: number, head: number): LeadingComment[] => {
      const indent = codes[start]!.indent;
      const first = positions.get(codes[start]!)!;
      let from = first;
      while (from > 0 && items[from - 1]!.type !== 'code') from--;
      const pieces: LeadingPiece[] = [];
      for (let i = from; i < positions.get(codes[head]!)!; i++) {
        const item = items[i]!;
        if (item.type === 'comment') pieces.push({ comment: sourceComment(item.raw, undefined, item.line, item.line, i < first && item.indent !== indent) });
        else if (item.type === 'code') pieces.push({ line: item.line, endLine: item.endLine });
      }
      return leadingComments(pieces, codes[head]!.line);
    };

    /**
     * The statements at one indentation from `from` to `to`, each with its decorators: `visit` gets the index of its first line (the first
     * decorator), the index of the line that is not a decorator, and the index after its last line.
     */
    const statements = (from: number, to: number, indent: number, visit: (start: number, head: number, end: number) => void): void => {
      let k = from;
      while (k < to) {
        if (codes[k]!.indent !== indent) {
          k++;
          continue;
        }
        let head = k;
        while (head < to - 1 && isDecorator(codes[head]!) && codes[head + 1]!.indent === indent) head++;
        const end = Math.min(statementEnd(head), to);
        visit(k, head, end);
        k = end;
      }
    };

    const fragment = (start: number, head: number, end: number, kind: Fragment['kind'], name: string): FoundFragment => ({
      line: codes[start]!.line,
      endLine: codes[end - 1]!.endLine,
      start: codes[start]!.tokens[0]!.start,
      end: endOf(codes[end - 1]!.tokens),
      kind,
      name,
      leadingComments: commentsOf(start, head),
    });

    /** The `def`s of the body of the class at `head`, which ends before `end` */
    const methods = (head: number, end: number, visit: (start: number, methodHead: number, methodEnd: number, name: string) => void): void => {
      if (head + 1 >= end) return;
      statements(head + 1, end, codes[head + 1]!.indent, (start, methodHead, methodEnd) => {
        const found = definition(codes[methodHead]!);
        if (found?.keyword === 'def') visit(start, methodHead, methodEnd, found.name);
      });
    };

    const fragments: FoundFragment[] = [];
    const imports: FoundImport[] = [];

    // In a test file the tests are the outermost `def test_*` and the `def test_*` of a `class Test*`; the other fragments are its helpers
    /** True while the last fragment is a run of statements that the next statement may go on */
    let run = false;
    statements(0, codes.length, 0, (start, head, end) => {
      const found = definition(codes[head]!);
      if (found) {
        run = false;
        const test = options.test && found.keyword === 'def' && found.name.startsWith('test_');
        fragments.push(fragment(start, head, end, test ? 'test' : 'declaration', found.name));
        if (found.keyword === 'class') {
          const testClass = options.test && found.name.startsWith('Test');
          methods(head, end, (methodStart, methodHead, methodEnd, name) => {
            fragments.push(fragment(methodStart, methodHead, methodEnd, testClass && name.startsWith('test_') ? 'test' : 'method', `${found.name}.${name}`));
          });
        }
        return;
      }
      const code = codes[head]!;
      // a compound statement, or a run of decorators without a definition, is one statement; a logical line of simple statements has one or more
      const parts = start === head && end === head + 1 ? simpleStatements(code) : [code.tokens];
      parts.forEach((part, index) => {
        const role = start === head && end === head + 1 ? simpleRole(part) : { role: 'statement' as const };
        const last = parts.length === 1 ? codes[end - 1]!.tokens : part;
        const { endLine } = last[last.length - 1]!;
        if (role.role === 'none') {
          run = false;
          if (part[0]!.text === 'import' || part[0]!.text === 'from') imports.push({ start: part[0]!.start, end: endOf(part), names: importedNames(part) });
          return;
        }
        const leading = index === 0 ? commentsOf(start, head) : [];
        if (role.role === 'declaration') {
          run = false;
          const { line, start } = part[0]!;
          fragments.push({ line, endLine, start, end: endOf(last), kind: 'declaration', name: role.name, leadingComments: leading });
          return;
        }
        const first = index === 0 ? codes[start]!.tokens[0]! : part[0]!;
        pushStatement(
          fragments,
          { line: first.line, endLine, start: first.start, end: endOf(last), kind: 'statement', name: '<statement>', leadingComments: leading },
          run,
        );
        run = true;
      });
    });
    return withFingerprints(fragments, () => tokens, options, imports);
  },
};
