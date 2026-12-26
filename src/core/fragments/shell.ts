/**
 * Shell (bash grammar) source fragments.
 *
 * One pass over the file with a lexer of shell words (quotes, `$'…'`, `$( … )`, `$(( … ))`, `${ … }`, backquotes, process substitutions,
 * arrays of assignments, and the bodies of here-documents, which begin after the end of the line) and a reader of the compound commands
 * (`if … fi`, `do … done`, `case … esac` with its pattern lists, `{ … }`, `( … )`, `[[ … ]]`) that recognises reserved words only where a
 * command begins. A command substitution is read by the same reader, so a `case` inside `$( … )` does not end it at a pattern's `)`.
 *
 * An outermost function definition (`name() …`, `function name …`) is a declaration; the other outermost commands are statements, and
 * consecutive statements without a blank line between them are one statement. In a test file the tests are the bats blocks
 * (`@test "name" { … }`); in a test file without them, the outermost functions whose names begin with `test_`. The other fragments of a test
 * file are its helpers.
 */
import {
  CodeTokens, leadingComments, lineIndex, pushStatement, sourceComment, unquote, withFingerprints, type FoundFragment, type LeadingPiece,
} from './common.js';
import type { Fragment, FragmentScanner, LeadingComment, ScanOptions } from './types.js';

// @implements FRAG-6
type TokenType = 'word' | 'op' | 'redirect' | 'newline' | 'comment' | 'end';

// @implements FRAG-6
interface Token {
  type: TokenType;
  text: string;
  start: number;
  /** offset of the last character; for a newline that ends here-documents, the last character of the last delimiter line */
  last: number;
  /** a word without quotes, escapes or expansions (only such a word can be a reserved word or a function name) */
  plain: boolean;
}

// @implements FRAG-6
type Frame =
  | { type: 'if' | 'do' | 'brace' | 'paren' | 'test' }
  | { type: 'case'; phase: 'word' | 'pattern' | 'body' };

// @implements FRAG-6
interface Item {
  line: number;
  start: number;
  last: number;
  kind: 'function' | 'test' | 'command';
  name: string;
  /** a function header has been read and its body has not begun (newlines may come between) */
  awaitingBody: boolean;
  leadingComments: LeadingComment[];
}

// @implements FRAG-6
const META = new Set([' ', '\t', '\n', ';', '&', '|', '<', '>', '(', ')']);
// @implements FRAG-6
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*(?:\[[^\]]*\])?\+?=/;
// @implements FRAG-6
const ARRAY_ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*(?:\[[^\]]*\])?\+?=$/;
// @implements FRAG-6
const OPERATORS = [';;&', ';;', ';&', ';', '&&', '&', '||', '|&', '|', '(', ')'];
// @implements FRAG-6
const REDIRECTIONS = ['<<<', '<<-', '<<', '<&', '<>', '<', '&>>', '&>', '>>', '>&', '>|', '>'];
/** reserved words that a line break may follow without a meaning */
// @implements FRAG-6, FINGERPRINT-1
const OPENING_WORDS = new Set(['if', 'then', 'else', 'elif', 'while', 'until', 'do', '{']);
/** words after which a command begins */
// @implements FRAG-6
const LIST_STARTERS = new Set(['then', 'else', 'elif', 'while', 'until', '!', 'time']);

/** The operators that end a command or open a list: a line break after them ends nothing */
// @implements FRAG-6, FINGERPRINT-1
const BREAKS = new Set([';;&', ';;', ';&', ';', '&&', '&', '||', '|&', '|', '(']);

// @implements FRAG-6, FINGERPRINT-1
function scanShell(src: string, options: ScanOptions): Fragment[] {
  const { test, comments } = options;
  const lineOf = lineIndex(src);
  const n = src.length;
  let i = 0;
  // the end of a command, at a `;` or a line break, tells nothing before the `)` of a list and the end of a clause of `case`
  const code = new CodeTokens(src, undefined, [')', ';;', ';&', ';;&']);
  /**
   * Where the part of a word that is not in `code` yet begins: a word is one token, but for the commands of its `$( … )` and the words of the array
   * that it assigns, which are tokens of their own between the parts of the word
   */
  let part = 0;
  /** True where a command begins, so that a line break ends none */
  let fresh = true;
  const heredocs: { delimiter: string; stripTabs: boolean }[] = [];

  // ---------------------------------------------------------------- lexer

  const skipSingle = (from: number): number => {
    const e = src.indexOf("'", from);
    return e < 0 ? n : e + 1;
  };
  const skipAnsi = (from: number): number => {
    let j = from;
    while (j < n && src[j] !== "'") j += src[j] === '\\' ? 2 : 1;
    return j + 1;
  };
  const skipBackquote = (from: number): number => {
    let j = from;
    while (j < n && src[j] !== '`') j += src[j] === '\\' ? 2 : 1;
    return j + 1;
  };
  /** after `((` or `$((`: to the end of the matching `))` */
  const skipArithmetic = (from: number): number => {
    let depth = 2;
    let j = from;
    while (j < n && depth > 0) {
      const c = src[j];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (c === '\\') j++;
      else if (c === "'") {
        j = skipSingle(j + 1);
        continue;
      } else if (c === '"') {
        j = skipDouble(j + 1);
        continue;
      } else if (c === '$') {
        j = skipDollar(j);
        continue;
      }
      j++;
    }
    return j;
  };
  /** after `$(`: the commands to the matching `)` */
  const skipCommandSubstitution = (from: number): number => {
    code.add(part, from);
    i = from;
    fresh = true;
    commands(true);
    // its `)` begins the rest of the word
    if (src[i - 1] === ')') code.drop();
    part = i - 1;
    return i;
  };
  /** at `$`: the expansion it begins, or the `$` alone */
  const skipDollar = (at: number): number => {
    const c = src[at + 1];
    if (c === "'") return skipAnsi(at + 2);
    if (c === '"') return skipDouble(at + 2);
    if (c === '(' && src[at + 2] === '(') return skipArithmetic(at + 3);
    if (c === '(') return skipCommandSubstitution(at + 2);
    if (c === '[') {
      const e = src.indexOf(']', at + 2);
      return e < 0 ? n : e + 1;
    }
    if (c === '{') {
      let j = at + 2;
      while (j < n && src[j] !== '}') {
        const d = src[j];
        if (d === '\\') j += 2;
        else if (d === "'") j = skipSingle(j + 1);
        else if (d === '"') j = skipDouble(j + 1);
        else if (d === '`') j = skipBackquote(j + 1);
        else if (d === '$') j = skipDollar(j);
        else j++;
      }
      return j + 1;
    }
    return at + 1;
  };
  /** after `"`: to the end of the closing `"` */
  function skipDouble(from: number): number {
    let j = from;
    while (j < n && src[j] !== '"') {
      const c = src[j];
      if (c === '\\') j += 2;
      else if (c === '`') j = skipBackquote(j + 1);
      else if (c === '$') j = skipDollar(j);
      else j++;
    }
    return j + 1;
  }
  /** a parenthesised list of words: an array of an assignment (`array`: its words are tokens), or an extended glob */
  const skipWordList = (from: number, array: boolean): number => {
    if (array) code.add(part, from);
    let j = from;
    while (j < n && src[j] !== ')') {
      const c = src[j];
      if (c === ' ' || c === '\t' || c === '\n' || c === '|') j++;
      else if (c === '#' && /[\s(]/.test(src[j - 1] ?? ' ')) {
        const e = src.indexOf('\n', j);
        j = e < 0 ? n : e;
      } else {
        if (array) part = j;
        j = Math.max(readWord(j).end, j + 1);
        if (array) code.add(part, j);
      }
    }
    if (array) part = j;
    return j + 1;
  };
  const readWord = (from: number): { end: number; plain: boolean } => {
    let j = from;
    let plain = true;
    if ((src[j] === '<' || src[j] === '>') && src[j + 1] === '(') return { end: skipCommandSubstitution(j + 2), plain: false };
    while (j < n) {
      const c = src[j];
      if (c === '\\') {
        plain = false;
        j += 2;
      } else if (c === "'") {
        plain = false;
        j = skipSingle(j + 1);
      } else if (c === '"') {
        plain = false;
        j = skipDouble(j + 1);
      } else if (c === '`') {
        plain = false;
        j = skipBackquote(j + 1);
      } else if (c === '$') {
        plain = false;
        j = skipDollar(j);
      } else if (c === '(' && ARRAY_ASSIGNMENT.test(src.slice(from, j))) {
        plain = false;
        j = skipWordList(j + 1, true);
      } else if ((c === '@' || c === '?' || c === '*' || c === '+' || c === '!') && src[j + 1] === '(' && (c !== '!' || j > from)) {
        plain = false;
        j = skipWordList(j + 2, false);
      } else if (META.has(c)) {
        break;
      } else j++;
    }
    return { end: Math.min(j, n), plain };
  };
  const readHeredocBodies = (): number => {
    let last = i - 1;
    for (const { delimiter, stripTabs } of heredocs.splice(0)) {
      while (i < n) {
        const e = src.indexOf('\n', i);
        const end = e < 0 ? n : e;
        const start = i;
        let text = src.slice(i, end);
        if (stripTabs) text = text.replace(/^\t+/, '');
        last = end - 1;
        i = end + 1;
        // the line break of each line of the body is a part of it
        code.add(start, Math.min(i, n));
        if (text === delimiter) break;
      }
    }
    i = Math.min(i, n);
    return last;
  };
  /** `descriptor`: where the file descriptor right before a redirection begins */
  const next = (commandPosition: boolean, descriptor?: number): Token => {
    for (;;) {
      const c = src[i];
      if (c === ' ' || c === '\t' || c === '\r') i++;
      else if (c === '\\' && src[i + 1] === '\n') i += 2;
      else break;
    }
    const start = i;
    if (i >= n) return { type: 'end', text: '', start, last: n - 1, plain: false };
    const c = src[i];
    if (c === '\n') {
      i++;
      if (!fresh) code.mark();
      fresh = true;
      const last = heredocs.length > 0 ? readHeredocBodies() : start;
      return { type: 'newline', text: '\n', start, last, plain: false };
    }
    if (c === '#') {
      const e = src.indexOf('\n', i);
      i = e < 0 ? n : e;
      return { type: 'comment', text: src.slice(start, i), start, last: i - 1, plain: false };
    }
    if (commandPosition && c === '(' && src[i + 1] === '(') {
      part = i;
      i = skipArithmetic(i + 2);
      code.add(part, i);
      fresh = false;
      return { type: 'word', text: src.slice(start, i), start, last: i - 1, plain: false };
    }
    const redirect = REDIRECTIONS.find((r) => src.startsWith(r, i) && !(r.length === 1 && src[i + 1] === '('));
    if (redirect) {
      i += redirect.length;
      code.add(descriptor ?? start, i);
      while (src[i] === ' ' || src[i] === '\t') i++;
      part = i;
      const target = readWord(i);
      code.add(part, target.end);
      fresh = false;
      if (redirect === '<<' || redirect === '<<-') {
        heredocs.push({ delimiter: src.slice(i, target.end).replace(/['"\\]/g, ''), stripTabs: redirect === '<<-' });
      }
      i = target.end;
      return { type: 'redirect', text: redirect, start, last: i - 1, plain: false };
    }
    const operator = OPERATORS.find((o) => src.startsWith(o, i));
    if (operator) {
      i += operator.length;
      if (operator === ';') code.mark();
      else code.add(start, i);
      fresh = BREAKS.has(operator);
      return { type: 'op', text: operator, start, last: i - 1, plain: false };
    }
    part = i;
    const word = readWord(i);
    i = word.end;
    // a file descriptor before a redirection: `2>&1`
    if (/^[0-9]+$/.test(src.slice(start, i)) && (src[i] === '<' || src[i] === '>')) {
      const redirectToken = next(false, start);
      return { ...redirectToken, start };
    }
    code.add(part, i);
    fresh = false;
    return { type: 'word', text: src.slice(start, i), start, last: i - 1, plain: word.plain };
  };
  /** `(` `)` after a word, with blanks around them: the rest of a function header */
  const takeFunctionParens = (): boolean => {
    let j = i;
    while (src[j] === ' ' || src[j] === '\t') j++;
    if (src[j] !== '(') return false;
    j++;
    while (src[j] === ' ' || src[j] === '\t') j++;
    if (src[j] !== ')') return false;
    i = j + 1;
    code.add(j, i, '()');
    // the body may begin on the next line
    fresh = true;
    return true;
  };

  // ---------------------------------------------------------------- reader

  const out: FoundFragment[] = [];
  // assigned inside the closures below, so the declared type is kept for the loop (no narrowing to null)
  let item = null as Item | null;
  let pieces: LeadingPiece[] = [];
  let lastCodeLine = 0;
  let bats = /^#!.*\bbats\b/.test(src);

  const finish = (): void => {
    const it = item!;
    item = null;
    const endLine = lineOf(it.last);
    const kind: Fragment['kind'] = it.kind === 'function' ? 'declaration' : it.kind === 'test' && test ? 'test' : 'statement';
    const fragment: FoundFragment = {
      line: it.line, endLine, start: it.start, end: it.last + 1, kind, name: kind === 'statement' ? '<statement>' : it.name, leadingComments: it.leadingComments,
    };
    if (kind === 'statement') pushStatement(out, fragment, true);
    else out.push(fragment);
  };

  /**
   * Reads commands to the end of the file, or (`substitution`) to the `)` that closes a command substitution. Only the outermost call
   * (not a substitution, with no open compound command) collects fragments.
   */
  function commands(substitution: boolean): void {
    const stack: Frame[] = [];
    let commandPosition = true;
    let continued = false;
    let afterFor = false;
    for (;;) {
      const tok = next(commandPosition || afterFor);
      afterFor = false;
      if (tok.type === 'end') return;
      const outermost = !substitution && stack.length === 0;
      if (tok.type === 'comment') {
        const line = lineOf(tok.start);
        if (outermost && !(line === 1 && tok.text.startsWith('#!'))) {
          const comment = sourceComment(tok.text, undefined, line, line, line === lastCodeLine);
          comments?.push(comment);
          pieces.push({ comment });
        }
        continue;
      }
      const top = stack[stack.length - 1];

      if (tok.type === 'newline') {
        if (!substitution && item) {
          item.last = Math.max(item.last, tok.last);
          if (outermost && !continued && !item.awaitingBody) finish();
        }
        if (top?.type === 'case' && top.phase === 'word') continue;
        commandPosition = true;
        continue;
      }

      // a token of code
      if (!substitution && !item && stack.length === 0) {
        const line = lineOf(tok.start);
        item = { line, start: tok.start, last: tok.last, kind: 'command', name: '', awaitingBody: false, leadingComments: leadingComments(pieces, line) };
        if (tok.type === 'word' && tok.plain && commandPosition) {
          if (tok.text === 'function') {
            const name = next(false);
            takeFunctionParens();
            fresh = true;
            Object.assign(item, { kind: 'function', name: name.text, awaitingBody: true, last: i - 1 });
            commandPosition = true;
            lastCodeLine = lineOf(i - 1);
            pieces = [];
            continue;
          }
          if (tok.text === '@test') {
            const title = next(false);
            fresh = true;
            Object.assign(item, { kind: 'test', name: unquote(title.text), awaitingBody: true, last: title.last });
            bats = true;
            commandPosition = true;
            lastCodeLine = lineOf(title.last);
            pieces = [];
            continue;
          }
          if (takeFunctionParens()) {
            Object.assign(item, { kind: 'function', name: tok.text, awaitingBody: true, last: i - 1 });
            commandPosition = true;
            lastCodeLine = lineOf(i - 1);
            pieces = [];
            continue;
          }
        }
      }
      if (!substitution) {
        if (item) {
          item.last = Math.max(item.last, tok.last);
          if (stack.length === 0) item.awaitingBody = false;
        }
        lastCodeLine = lineOf(tok.last);
        pieces = [];
      }

      if (tok.type === 'redirect') continue;

      if (tok.type === 'op') {
        continued = false;
        const op = tok.text;
        if (top?.type === 'case' && top.phase === 'pattern') {
          // the `(` before a pattern may be left out
          if (op === '(') code.drop();
          if (op === ')') {
            top.phase = 'body';
            commandPosition = true;
            fresh = true;
          }
          continue;
        }
        if (op === '(') {
          stack.push({ type: 'paren' });
          commandPosition = true;
        } else if (op === ')') {
          if (top?.type === 'paren') stack.pop();
          else if (substitution && stack.length === 0) return;
          commandPosition = false;
        } else if (op === ';;' || op === ';&' || op === ';;&') {
          if (top?.type === 'case') top.phase = 'pattern';
          commandPosition = true;
        } else {
          if (op === '&&' || op === '||' || op === '|' || op === '|&') continued = true;
          else if (stack.length === 0 && !substitution && item) finish();
          commandPosition = top?.type !== 'test';
        }
        continue;
      }

      // a word
      continued = false;
      const w = tok.plain ? tok.text : '';
      if (top?.type === 'test') {
        if (w === ']]') {
          stack.pop();
          commandPosition = false;
        }
        continue;
      }
      if (top?.type === 'case' && top.phase === 'word') {
        if (w === 'in') {
          top.phase = 'pattern';
          fresh = true;
        }
        continue;
      }
      if (top?.type === 'case' && top.phase === 'pattern') {
        if (w === 'esac') {
          stack.pop();
          commandPosition = false;
        }
        continue;
      }
      if (!commandPosition) continue;
      if (OPENING_WORDS.has(w)) fresh = true;
      if (w === 'if') stack.push({ type: 'if' });
      else if (w === 'fi') {
        if (top?.type === 'if') stack.pop();
        commandPosition = false;
      } else if (w === 'do') stack.push({ type: 'do' });
      else if (w === 'done') {
        if (top?.type === 'do') stack.pop();
        commandPosition = false;
      } else if (w === 'case') {
        stack.push({ type: 'case', phase: 'word' });
        commandPosition = false;
      } else if (w === 'esac') {
        if (top?.type === 'case') stack.pop();
        commandPosition = false;
      } else if (w === '{') stack.push({ type: 'brace' });
      else if (w === '}') {
        if (top?.type === 'brace') stack.pop();
        commandPosition = false;
      } else if (w === '[[') {
        stack.push({ type: 'test' });
        commandPosition = false;
      } else if (w === 'for' || w === 'select') {
        commandPosition = false;
        afterFor = true;
      } else if (w === 'function') {
        next(false);
        takeFunctionParens();
        fresh = true;
      } else if (LIST_STARTERS.has(w)) {
        // the next word begins a command
      } else if (w !== '' && takeFunctionParens()) {
        // a function defined inside a command: its body follows
      } else if (!ASSIGNMENT.test(tok.text)) commandPosition = false;
    }
  }

  commands(false);
  if (item) finish();

  const fragments = withFingerprints(out, () => code, options);
  if (!test) return fragments;
  // in a test file the tests are its bats blocks, or else its outermost test_ functions; the other fragments are its helpers
  return bats ? fragments : fragments.map((f) => (f.kind === 'declaration' && f.name.startsWith('test_') ? { ...f, kind: 'test' as const } : f));
}

// @implements FRAG-6
export const shellScanner: FragmentScanner = {
  language: 'shell',
  scan: scanShell,
};
