/**
 * The fragments of a PHP file, read in one pass by a lexer and by bracket depth.
 *
 * The lexer turns the file into tokens with their bracket depth: the PHP code between `<?php` (or `<?=`) and `?>`, the HTML outside it, and
 * the comments. It skips strings (single and double quotes, backticks, heredocs and nowdocs, and the `{$…}` and `${…}` parts of the
 * interpolated ones, which may hold strings of their own). `#[` opens an attribute and is not a comment. The statements are then cut at
 * their `;`, at the `}` of a block statement, and at `?>`; a braced `namespace` or `declare` holds outermost statements.
 */
import {
  CodeTokens, isDigit, isNamePart, isNameStart, leadingComments, lineBreaks, pushStatement, sourceComment, withFingerprints, type FoundFragment, type FoundImport,
  type LeadingPiece, type SourceComment,
} from './common.js';
import type { Fragment, FragmentScanner, LeadingComment, ScanOptions } from './types.js';

/** The opening of a doc comment (PHPDoc): `/**` and a white space */
// @implements FRAG-8
const DOC_COMMENT = /^\/\*\*\s/;

// @implements FRAG-8
interface Token {
  kind: 'name' | 'variable' | 'string' | 'number' | 'op' | 'html' | 'open' | 'close' | 'comment';
  text: string;
  /** The text in lower case (PHP keywords and names are case-insensitive) */
  lower: string;
  line: number;
  endLine: number;
  /** Offsets of the token in the source */
  start: number;
  end: number;
  /** The bracket depth of the token; an opening and its closing bracket have the depth outside them */
  depth: number;
  /** A comment: its style, its text without markers, and whether it trails the code on the line where it starts */
  comment?: SourceComment;
}

/** The opening line of a heredoc or nowdoc: `<<<`, its label (quoted or not) and the line break */
// @implements FRAG-8
const HEREDOC_HEAD = /<<<[ \t]*(["']?)([A-Za-z_\u0080-\uffff][A-Za-z0-9_\u0080-\uffff]*)\1\r?\n/y;

/** The operators of more than one character (the reader takes most of them character by character) */
// @implements FRAG-8, FINGERPRINT-1
const OPERATORS: ReadonlySet<string> = new Set([
  '++', '--', '&&', '||', '==', '===', '!=', '!==', '<=', '>=', '<=>', '<>', '<<', '>>', '**', '??', '..', '...', '|>',
  '+=', '-=', '*=', '/=', '.=', '%=', '&=', '|=', '^=', '<<=', '>>=', '**=', '??=',
]);

/** The reserved words, which PHP takes in any case; other names are not (a constant), or are those of the project */
// @implements FRAG-8, FINGERPRINT-1
const RESERVED = new Set([
  '__halt_compiler', 'abstract', 'and', 'array', 'as', 'break', 'callable', 'case', 'catch', 'class', 'clone', 'const', 'continue', 'declare', 'default', 'do', 'echo',
  'else', 'elseif', 'empty', 'enddeclare', 'endfor', 'endforeach', 'endif', 'endswitch', 'endwhile', 'enum', 'eval', 'exit', 'die', 'extends', 'false', 'final', 'finally', 'fn',
  'for', 'foreach', 'function', 'global', 'goto', 'if', 'implements', 'include', 'include_once', 'instanceof', 'insteadof', 'interface', 'isset', 'list', 'match',
  'namespace', 'new', 'null', 'or', 'parent', 'print', 'private', 'protected', 'public', 'readonly', 'require', 'require_once', 'return', 'self', 'static', 'switch', 'throw',
  'trait', 'true', 'try', 'unset', 'use', 'var', 'while', 'xor', 'yield',
]);
/** After these, a name is one of a member, a constant or a case, which may be a reserved word */
// @implements FRAG-8, FINGERPRINT-1
const BEFORE_A_NAME = new Set(['->', '?->', '::', 'const', 'case']);

/**
 * The annotations in the comments of a test that PHPUnit obeys (up to PHPUnit 11; PHPUnit 12 has attributes only, so the list is complete): those that decide which
 * tests run, with which values, in which order and state, and what they may do. Those that name a test for people (`@author`, `@ticket`, `@testdox`) are not in it.
 */
// @implements FRAG-8, FINGERPRINT-1
const PHPUNIT_ANNOTATION = new RegExp(`^@(?:${[
  'after', 'afterClass', 'backupGlobals', 'backupStaticAttributes', 'backupStaticProperties', 'before', 'beforeClass', 'covers', 'coversDefaultClass', 'coversNothing', 'dataProvider',
  'dataProviderExternal', 'depends', 'dependsExternal', 'dependsExternalUsingDeepClone', 'dependsExternalUsingShallowClone', 'dependsOnClass', 'dependsUsingDeepClone',
  'dependsUsingShallowClone', 'doesNotPerformAssertions', 'excludeGlobalVariableFromBackup', 'excludeStaticPropertyFromBackup', 'group', 'large', 'medium', 'postCondition',
  'preCondition', 'preserveGlobalState', 'requires', 'runClassInSeparateProcess', 'runInSeparateProcess', 'runTestsInSeparateProcesses', 'small', 'test', 'testWith', 'uses',
].join('|')})(?![\\w-])`);

/** The annotations of PHPUnit in the text of a comment, each with its values (those of `@testWith` go on over the next lines) */
// @implements FRAG-8, FINGERPRINT-1
function phpunitAnnotations(text: string): string[] {
  const found: string[] = [];
  let open = false;
  for (const line of text.split('\n')) {
    if (PHPUNIT_ANNOTATION.test(line)) found.push(line);
    else if (open && line !== '' && !line.startsWith('@')) found[found.length - 1] += ` ${line}`;
    open = line.startsWith('@testWith') || (open && line !== '' && !line.startsWith('@'));
  }
  return found.map((each) => each.replace(/\s+/g, ' ').trim());
}

/** The tokens of a PHP file, in order, and those of its fingerprints: without the comments, and with the white space of the HTML */
// @implements FRAG-8, FINGERPRINT-1
function lex(source: string, test: boolean): { all: Token[]; tokens: CodeTokens } {
  const tokens: Token[] = [];
  const code = new CodeTokens(source, OPERATORS);
  const length = source.length;
  let line = 1;
  let depth = 0;
  /** The line where the last token of code (not a comment) ends */
  let codeLine = 0;

  /** Push the token from `from` to `to`, which begins on the line `startLine` */
  const push = (kind: Token['kind'], from: number, to: number, startLine: number, tokenDepth: number): void => {
    const text = source.slice(from, to);
    tokens.push({ kind, text, lower: text.toLowerCase(), line: startLine, endLine: line, start: from, end: to, depth: tokenDepth });
    codeLine = line;
    if (kind === 'op') code.operator(from, to);
    else if (kind === 'name' && RESERVED.has(text.toLowerCase()) && !BEFORE_A_NAME.has(tokens[tokens.length - 2]?.lower ?? '')) code.add(from, to, text.toLowerCase());
    else if (kind !== 'html') code.add(from, to);
  };

  /** Push the comment from `from` to `to`, which starts on the line `start` */
  const pushComment = (from: number, to: number, start: number): void => {
    const raw = source.slice(from, to);
    const comment = sourceComment(raw, DOC_COMMENT, start, line, start === codeLine);
    if (test && comment.style === 'doc') for (const annotation of phpunitAnnotations(comment.text)) code.add(from, to, annotation);
    tokens.push({ kind: 'comment', text: raw, lower: raw.toLowerCase(), line: start, endLine: line, start: from, end: to, depth, comment });
  };

  /** Count the line breaks from `from` to `to` */
  const advance = (from: number, to: number): void => {
    line += lineBreaks(source, from, to);
  };

  /**
   * Read the HTML that starts at `from`, up to the next `<?php` or `<?=` or the end of the file, and push it as one token unless it is only
   * white space. Returns its end.
   */
  const html = (from: number): number => {
    let end = length;
    for (let j = from; ; ) {
      const open = source.indexOf('<?', j);
      if (open < 0) break;
      if (source[open + 2] === '=' || (source.slice(open + 2, open + 5).toLowerCase() === 'php' && (open + 5 >= length || /\s/.test(source[open + 5]!)))) {
        end = open;
        break;
      }
      j = open + 2;
    }
    const body = source.slice(from, end);
    const first = from + body.length - body.trimStart().length;
    const last = from + body.trimEnd().length;
    if (first < last) {
      advance(from, first);
      const start = line;
      advance(first, last);
      push('html', first, last, start, depth);
      advance(last, end);
      code.add(first, end, body);
    } else {
      advance(from, end);
      if (from < end) code.add(from, end);
    }
    return end;
  };

  /** The end of a `{$…}` or `${…}` part of an interpolated string, whose code starts at `from` after the opening `{` */
  const interpolation = (from: number): number => {
    let j = from;
    let inner = 0;
    while (j < length) {
      const c = source[j]!;
      if (c === '\n') {
        line++;
        j++;
      } else if (c === "'" || c === '"' || c === '`') {
        j = quoted(j);
      } else if (c === '/' && source[j + 1] === '*') {
        const close = source.indexOf('*/', j + 2);
        const end = close < 0 ? length : close + 2;
        advance(j, end);
        j = end;
      } else if (c === '{') {
        inner++;
        j++;
      } else if (c === '}') {
        if (inner === 0) return j + 1;
        inner--;
        j++;
      } else {
        j++;
      }
    }
    return j;
  };

  /** The end of the interpolated text from `from` that ends at `stop` (for a heredoc, at the end of the line), or at the end of the file */
  const interpolated = (from: number, stop: string | undefined): number => {
    let j = from;
    while (j < length) {
      const c = source[j];
      if (c === '\\') {
        const next = source[j + 1];
        j += 2;
        if (next === '\n') {
          line++;
          // the next line of a heredoc may hold its closing label
          if (stop === undefined) return j;
        }
      } else if (c === stop) {
        return j;
      } else if (c === '\n') {
        line++;
        j++;
        if (stop === undefined) return j;
      } else if ((c === '{' && source[j + 1] === '$') || (c === '$' && source[j + 1] === '{')) {
        j = interpolation(j + (c === '{' ? 1 : 2));
      } else {
        j++;
      }
    }
    return j;
  };

  /** The end of the quoted string whose opening quote is at `from` */
  const quoted = (from: number): number => {
    const quote = source[from]!;
    if (quote !== "'") return interpolated(from + 1, quote) + 1;
    let j = from + 1;
    while (j < length && source[j] !== "'") {
      if (source[j] === '\\') j++;
      if (source[j] === '\n') line++;
      j++;
    }
    return j + 1;
  };

  /** The end of the heredoc or nowdoc whose opening line `head` (`<<<LABEL`, `<<<"LABEL"`, `<<<'LABEL'`) starts at `from` */
  const heredoc = (from: number, head: RegExpExecArray): number => {
    const label = head[2]!;
    const nowdoc = head[1] === "'";
    let j = from + head[0].length;
    line++;
    while (j < length) {
      // the closing label: at the start of a line after spaces, and not followed by a character of a name
      let k = j;
      while (source[k] === ' ' || source[k] === '\t') k++;
      if (source.startsWith(label, k) && !isNamePart(source.charCodeAt(k + label.length))) return k + label.length;
      if (nowdoc) {
        const end = source.indexOf('\n', j);
        if (end < 0) return length;
        line++;
        j = end + 1;
      } else {
        j = interpolated(j, undefined);
      }
    }
    return j;
  };

  /** The end of a `//` or `#` comment at `from`: the end of the line or a `?>` */
  const lineComment = (from: number): number => {
    let j = from;
    while (j < length && source[j] !== '\n' && source[j] !== '\r' && !(source[j] === '?' && source[j + 1] === '>')) j++;
    return j;
  };

  /** The opening line of the heredoc or nowdoc at `from`, or null when no heredoc starts there */
  const headOfHeredoc = (from: number): RegExpExecArray | null => {
    HEREDOC_HEAD.lastIndex = from;
    return HEREDOC_HEAD.exec(source);
  };
  let heredocHead: RegExpExecArray | null;

  let i = html(0);
  while (i < length) {
    const c = source[i]!;
    const character = source.charCodeAt(i);
    const start = line;
    const from = i;
    if (c === '<' && source[i + 1] === '?') {
      const end = source[i + 2] === '=' ? i + 3 : i + 5;
      push('open', from, end, start, depth);
      i = end;
    } else if (c === '?' && source[i + 1] === '>') {
      push('close', from, i + 2, start, depth);
      i += 2;
      // the line break right after `?>` belongs to it
      if (source[i] === '\r') i++;
      if (source[i] === '\n') {
        line++;
        i++;
      }
      i = html(i);
    } else if (c === '\n') {
      line++;
      i++;
    } else if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v') {
      i++;
    } else if ((c === '/' && source[i + 1] === '/') || (c === '#' && source[i + 1] !== '[')) {
      const end = lineComment(i);
      pushComment(i, end, start);
      i = end;
    } else if (c === '/' && source[i + 1] === '*') {
      const close = source.indexOf('*/', i + 2);
      const end = close < 0 ? length : close + 2;
      advance(i, end);
      pushComment(i, end, start);
      i = end;
    } else if (c === "'" || c === '"' || c === '`') {
      i = quoted(i);
      push('string', from, i, start, depth);
    } else if (c === '<' && (heredocHead = headOfHeredoc(i))) {
      i = heredoc(i, heredocHead);
      push('string', from, i, start, depth);
    } else if (c === '$' && isNameStart(source.charCodeAt(i + 1))) {
      let j = i + 2;
      while (j < length && isNamePart(source.charCodeAt(j))) j++;
      push('variable', from, j, start, depth);
      i = j;
    } else if (isNameStart(character) || (c === '\\' && isNameStart(source.charCodeAt(i + 1)))) {
      // a name, qualified with `\` or not
      let j = i + 1;
      for (;;) {
        while (j < length && isNamePart(source.charCodeAt(j))) j++;
        if (source[j] === '\\' && isNameStart(source.charCodeAt(j + 1))) j++;
        else break;
      }
      push('name', from, j, start, depth);
      i = j;
    } else if (isDigit(character) || (c === '.' && isDigit(source.charCodeAt(i + 1)))) {
      let j = i + 1;
      while (j < length && (isNamePart(source.charCodeAt(j)) || source[j] === '.')) j++;
      push('number', from, j, start, depth);
      i = j;
    } else if (c === '#') {
      // `#[` opens an attribute
      push('op', from, i + 2, start, depth);
      depth++;
      i += 2;
    } else if (c === '(' || c === '[' || c === '{') {
      push('op', from, i + 1, start, depth);
      depth++;
      i++;
    } else if (c === ')' || c === ']' || c === '}') {
      if (depth > 0) depth--;
      push('op', from, i + 1, start, depth);
      i++;
    } else {
      const op = source.startsWith('::', i) ? '::' : source.startsWith('?->', i) ? '?->' : source.startsWith('->', i) ? '->' : source.startsWith('=>', i) ? '=>' : c;
      push('op', from, i + op.length, start, depth);
      i += op.length;
    }
  }
  return { all: tokens, tokens: code };
}

/** The modifiers that may precede a declaration or a member */
// @implements FRAG-8
const MODIFIERS = new Set(['abstract', 'final', 'readonly', 'public', 'protected', 'private', 'static', 'var']);

/** The statements that end at the `}` of their block (and may also end at a `;`) */
// @implements FRAG-8
const BLOCK_STATEMENTS = new Set(['if', 'elseif', 'else', 'while', 'for', 'foreach', 'switch', 'try', 'catch', 'finally', 'namespace', 'declare', 'use', '{']);

/** The clauses that go on an `if` or a `try` after its `;` or `}` */
// @implements FRAG-8
const CLAUSES = new Set(['else', 'elseif', 'catch', 'finally']);

/** The statements whose `(…)` may be followed by `:` and a body up to their `end…;` */
// @implements FRAG-8
const ALTERNATIVE_OPENERS = new Set(['if', 'while', 'for', 'foreach', 'switch', 'declare']);
// @implements FRAG-8
const ALTERNATIVE_CLOSERS = new Set(['endif', 'endwhile', 'endfor', 'endforeach', 'endswitch', 'enddeclare']);

/** The statements that are no fragment */
// @implements FRAG-8
const NO_FRAGMENT = new Set(['namespace', 'use', 'declare', 'require', 'require_once', 'include', 'include_once']);

// @implements FRAG-8
const CLASS_LIKE = new Set(['class', 'interface', 'trait', 'enum']);

/** The names that a `use` binds, each with its full name: `A\B as C, A\{D, E\F}` binds `C`, `D` and `F`; one of a function or a constant says so */
// @implements FRAG-8, FINGERPRINT-6
function usedNames(texts: readonly string[]): FoundImport['names'] {
  const names: FoundImport['names'] = [];
  let group = '';
  let part: string[] = [];
  for (const text of [...texts, ',']) {
    if (text === '{') {
      group = part.join('');
      part = [];
    } else if (text === ',' || text === ';' || text === '}') {
      const as = part.indexOf('as');
      const kind = /^(?:function|const)$/i.test(part[0] ?? '') ? `${part.shift()!} ` : '';
      const path = (as < 0 ? part : part.slice(0, as - (kind === '' ? 0 : 1))).join('');
      if (path !== '') names.push({ name: as < 0 ? path.split('\\').pop()! : part.at(-1)!, from: `${kind}${group}${path}` });
      part = [];
    } else part.push(text);
  }
  return names;
}

// @implements FRAG-8
interface Statement {
  /** The index of its first token (an attribute, a modifier or its keyword) */
  start: number;
  /** The index of the first token that is no attribute and no modifier */
  head: number;
  /** The index after its last token */
  end: number;
}

// @implements FRAG-8
export const phpScanner: FragmentScanner = {
  language: 'php',
  scan(content: string, options: ScanOptions): Fragment[] {
    const { all, tokens } = lex(content, options.test);
    options.comments?.push(...all.flatMap((token) => token.comment ?? []));
    const code = all.filter((token) => token.kind !== 'comment');
    /** The index of each token of code in `all` */
    const positions = new Map<Token, number>();
    all.forEach((token, index) => positions.set(token, index));

    /** The index of the token after the bracket that closes the one at `open` */
    const afterClose = (open: number, to: number): number => {
      const level = code[open]!.depth;
      let j = open + 1;
      while (j < to && !(code[j]!.depth === level && (code[j]!.text === ')' || code[j]!.text === ']' || code[j]!.text === '}'))) j++;
      return j + 1;
    };

    /** The index of the first token after the attributes and the modifiers at `start` */
    const headOf = (start: number, to: number): number => {
      let j = start;
      while (j < to) {
        if (code[j]!.text === '#[') j = afterClose(j, to);
        else if (MODIFIERS.has(code[j]!.lower) && code[j + 1]?.kind === 'name') j++;
        else break;
      }
      return j;
    };

    /** The name of the declaration whose first word is at `head`, or undefined when the statement declares nothing */
    const declared = (head: number): { keyword: string; name: string } | undefined => {
      const keyword = code[head]!.lower;
      if (keyword === 'function') {
        const name = code[code[head + 1]?.text === '&' ? head + 2 : head + 1];
        return name?.kind === 'name' ? { keyword, name: name.text } : undefined;
      }
      if (CLASS_LIKE.has(keyword) && code[head + 1]?.kind === 'name') return { keyword, name: code[head + 1]!.text };
      return undefined;
    };

    /** The statement that starts at `start` and is cut before `to` */
    const statementAt = (start: number, to: number): Statement => {
      const head = headOf(start, to);
      const level = code[start]!.depth;
      const first = code[head];
      if (!first) return { start, head, end: to };
      if (first.kind === 'html' || (first.kind === 'op' && first.text === ';')) return { start, head, end: head + 1 };
      const block = BLOCK_STATEMENTS.has(first.lower) || declared(head) !== undefined;
      let alternative = 0;
      let j = head;
      while (j < to) {
        const token = code[j]!;
        if (token.depth === level) {
          if (token.kind === 'name' && ALTERNATIVE_OPENERS.has(token.lower) && code[j + 1]?.text === '(') {
            const after = afterClose(j + 1, to);
            if (code[after]?.text === ':') alternative++;
            j = after;
            continue;
          }
          if (token.kind === 'name' && ALTERNATIVE_CLOSERS.has(token.lower)) alternative--;
          const ends = alternative <= 0 && (token.text === ';' || token.kind === 'close' || (block && token.text === '}'));
          if (ends) {
            const end = token.kind === 'close' ? j : j + 1;
            const next = code[end];
            if (next && next.depth === level && CLAUSES.has(next.lower)) {
              j = end;
              continue;
            }
            return { start, head, end: Math.max(end, start + 1) };
          }
        }
        j++;
      }
      return { start, head, end: to };
    };

    /**
     * The comments that lead the statement whose first token of code is `start` and whose keyword is `head`: the comments since the previous
     * token of code and between its attributes (the modifiers after them are code of the statement).
     */
    const commentsOf = (start: number, head: number): LeadingComment[] => {
      let first = start;
      while (first < head && code[first]!.text === '#[') first = afterClose(first, head);
      let from = positions.get(code[start]!)!;
      while (from > 0 && all[from - 1]!.comment) from--;
      const pieces: LeadingPiece[] = [];
      for (let i = from; i < positions.get(code[first]!)!; i++) {
        const token = all[i]!;
        pieces.push(token.comment ? { comment: token.comment } : { line: token.line, endLine: token.endLine });
      }
      return leadingComments(pieces, code[first]!.line);
    };

    /** The statements from `from` to `to`; a braced `namespace` or `declare` is not visited but its statements are */
    const statements = (from: number, to: number, visit: (statement: Statement) => void): void => {
      let k = from;
      while (k < to) {
        const token = code[k]!;
        if (token.kind === 'open' && token.text !== '<?=') {
          k++;
          continue;
        }
        if (token.kind === 'close') {
          k++;
          continue;
        }
        const statement = statementAt(k, to);
        const head = code[statement.head];
        if (head && (head.lower === 'namespace' || head.lower === 'declare')) {
          // the body of `namespace X { … }`, `declare(…) { … }` and `declare(…): … enddeclare;`
          let body = statement.head + 1;
          while (body < statement.end && !(code[body]!.depth === token.depth && (code[body]!.text === '{' || code[body]!.text === ':' || code[body]!.text === ';'))) {
            body = code[body]!.text === '(' ? afterClose(body, statement.end) : body + 1;
          }
          if (code[body] && code[body]!.text !== ';') {
            const last = code[statement.end - 1]!;
            const bodyEnd = last.text === '}' ? statement.end - 1 : statement.end - 2;
            statements(body + 1, bodyEnd, visit);
          }
          k = statement.end;
          continue;
        }
        visit(statement);
        if (head?.lower === '__halt_compiler') return;
        k = statement.end;
      }
    };

    /** Where the comments right before a token of code begin, which hold the annotations of PHPUnit that are of it, or else the token */
    const beginning = (k: number): number => {
      let from = positions.get(code[k]!)!;
      while (from > 0 && all[from - 1]!.comment) from--;
      return all[from]!.start;
    };

    const fragment = (statement: Statement, kind: Fragment['kind'], name: string): FoundFragment => ({
      line: code[statement.start]!.line,
      endLine: code[statement.end - 1]!.endLine,
      start: beginning(statement.start),
      end: code[statement.end - 1]!.end,
      kind,
      name,
      leadingComments: commentsOf(statement.start, statement.head),
    });

    /** The methods of the class-like declaration `statement` */
    const methods = (statement: Statement, visit: (member: Statement, name: string) => void): void => {
      let body = statement.head;
      while (body < statement.end && !(code[body]!.text === '{' && code[body]!.depth === code[statement.head]!.depth)) body++;
      const bodyEnd = statement.end - 1;
      let k = body + 1;
      while (k < bodyEnd) {
        const member = memberAt(k, bodyEnd);
        if (code[member.head]?.lower === 'function') {
          const name = code[code[member.head + 1]?.text === '&' ? member.head + 2 : member.head + 1];
          if (name) visit(member, name.text);
        }
        k = member.end;
      }
    };

    /** The member of a class body that starts at `start`: it ends at a `;` or `}` at its own depth */
    const memberAt = (start: number, to: number): Statement => {
      const head = headOf(start, to);
      const level = code[start]!.depth;
      let j = head;
      while (j < to && !(code[j]!.depth === level && (code[j]!.text === ';' || code[j]!.text === '}'))) j++;
      return { start, head, end: Math.min(j + 1, to) };
    };

    /** True when the attributes of a member (from `start` to `head`) hold `#[Test]` */
    const hasTestAttribute = (start: number, head: number): boolean => {
      for (let j = start; j < head; j++) {
        const token = code[j]!;
        const before = code[j - 1];
        if (token.kind === 'name' && (before?.text === '#[' || before?.text === ',') && token.depth === code[start]!.depth + 1) {
          if (token.text.split('\\').pop() === 'Test') return true;
        }
      }
      return false;
    };

    /** True when the class declaration at `head` extends a class whose name ends with `TestCase` */
    const extendsTestCase = (statement: Statement): boolean => {
      const head = statement.head;
      if (code[head]!.lower !== 'class') return false;
      const parent = code[head + 2]?.lower === 'extends' ? code[head + 3] : undefined;
      return parent?.kind === 'name' && (parent.text.split('\\').pop() ?? '').endsWith('TestCase');
    };

    const fragments: FoundFragment[] = [];
    const imports: FoundImport[] = [];

    // In a test file the tests are the methods of a class that extends a `TestCase` whose names begin with `test` or that have the attribute
    // `#[Test]`; the other fragments are its helpers
    /** The index of the token of code after the run of statements in the last fragment, while the run may go on */
    let run: number | undefined;
    statements(0, code.length, (statement) => {
      const head = code[statement.head];
      if (!head || head.text === ';' || NO_FRAGMENT.has(head.lower) || head.lower === '__halt_compiler') {
        run = undefined;
        if (head?.lower === 'use') {
          const texts = code.slice(statement.head + 1, statement.end).map((token) => token.text);
          imports.push({ start: head.start, end: code[statement.end - 1]!.end, names: usedNames(texts) });
        }
        return;
      }
      const found = declared(statement.head);
      if (found || head.lower === 'const') {
        run = undefined;
        const name = found ? found.name : constNames(statement);
        fragments.push(fragment(statement, 'declaration', name));
        if (found && CLASS_LIKE.has(found.keyword)) {
          const testCase = options.test && extendsTestCase(statement);
          const owner = code[statement.head + 1]!.text;
          methods(statement, (member, method) => {
            const test = testCase && (method.startsWith('test') || hasTestAttribute(member.start, member.head));
            fragments.push(test ? fragment(member, 'test', `${owner}.${method}`) : fragment(member, 'method', `${found.name}.${method}`));
          });
        }
        return;
      }
      // no token of code (`<?php`, `?>`) between the run and the statement; a comment between them is left to pushStatement
      pushStatement(fragments, fragment(statement, 'statement', '<statement>'), run === statement.start);
      run = statement.end;
    });
    return withFingerprints(fragments, () => tokens, options, imports);

    /** The names of a `const A = 1, B = 2;` statement */
    function constNames(statement: Statement): string {
      const level = code[statement.head]!.depth;
      const names: string[] = [];
      for (let j = statement.head + 1; j < statement.end; j++) {
        if (code[j]!.kind === 'name' && code[j]!.depth === level && code[j + 1]?.text === '=') names.push(code[j]!.text);
      }
      return names.join(', ');
    }
  },
};
