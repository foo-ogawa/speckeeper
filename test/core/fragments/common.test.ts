/**
 * The parts that the readers of the languages share (src/core/fragments/common.ts).
 *
 * Test design:
 *  - Question: does a comment lose its markers and get its style from the doc openings that the language passes; do the leading comments of a
 *    fragment end at a blank line and at a trailing comment but not at the code between them and the fragment (an attribute); does a statement
 *    join the statement before it only when the run goes on, it has no leading comment and no blank line lies between; and does every reader
 *    apply these rules the same way: a comment before a statement starts a new statement and stays its leading comment, a comment at the end of
 *    the line of a statement does not split the run, a comment between the attributes (decorators) and the declaration leads it, and a comment
 *    at the end of the line of an attribute neither leads the declaration nor ends the run of the comments before the attribute?
 *  - Source: the types of src/core/fragments/types.ts (LeadingComment: the text without its markers; `line`, `doc`, `block`; blank lines end
 *    the run, attributes between the comment and the fragment do not), the units of the fragments of the SSOT model (consecutive statements
 *    without a blank line are one statement, so that one comment binds them; a statement after a comment is a new statement), and the rule
 *    of the readers that a comment at the end of the line of code (a statement, an attribute) belongs to that code.
 *  - Method: call the shared functions with short invented inputs, and scan the same three lines (statement, comment, statement) in each
 *    language whose reader returns statements. Each rule has a negative control: the input without the condition that the rule tests.
 *  - Criterion: the results equal the ones the rules give; the negative controls differ.
 */
import { describe, expect, it } from 'vitest';
import { leadingComments, lineIndex, matchBrackets, pushStatement, sourceComment } from '../../../src/core/fragments/common.ts';
import { goScanner } from '../../../src/core/fragments/go.ts';
import { phpScanner } from '../../../src/core/fragments/php.ts';
import { pythonScanner } from '../../../src/core/fragments/python.ts';
import { rustScanner } from '../../../src/core/fragments/rust.ts';
import { shellScanner } from '../../../src/core/fragments/shell.ts';
import { swiftScanner } from '../../../src/core/fragments/swift.ts';
import { loadTypeScript, tsScanner } from '../../../src/core/fragments/ts.ts';
import type { Fragment } from '../../../src/core/fragments/types.ts';

const DOC = /^\/\/\/(?!\/)|^\/\*\*(?!\/)/;
const comment = (line: number, text: string, trailing = false) => ({ comment: sourceComment(`// ${text}`, undefined, line, line, trailing) });
const statement = (line: number, endLine = line, leading: Fragment['leadingComments'] = []): Fragment => ({
  line, endLine, kind: 'statement', name: '<statement>', leadingComments: leading,
});

// @verifies FRAG-2-01
describe('sourceComment', () => {
  it('removes the markers and takes the style from the doc openings of the language', () => {
    const texts = ['// a', '/// b', '/** c\n * d\n */', '/* e */', '# f'].map((raw) => sourceComment(raw, DOC, 1, 1, false));
    expect(texts.map(({ text, style }) => ({ text, style }))).toEqual([
      { text: 'a', style: 'line' },
      { text: 'b', style: 'doc' },
      { text: 'c\nd', style: 'doc' },
      { text: 'e', style: 'block' },
      { text: 'f', style: 'line' },
    ]);
    // negative control: a language without doc comments reads the same openings as line and block comments
    expect(['/// b', '/** c */'].map((raw) => sourceComment(raw, undefined, 1, 1, false)).map(({ text, style }) => ({ text, style }))).toEqual([
      { text: '/ b', style: 'line' },
      { text: 'c', style: 'block' },
    ]);
  });
});

// @verifies FRAG-2-01
describe('leadingComments', () => {
  it('takes the comments right before the fragment across the code between them, and ends at a blank line or a trailing comment', () => {
    expect(leadingComments([comment(1, 'a'), comment(2, 'b'), { line: 3, endLine: 3 }, comment(4, 'c')], 5).map((c) => c.text)).toEqual(['a', 'b', 'c']);
    // negative controls: a blank line (line 2) and a comment that trails code end the run
    expect(leadingComments([comment(1, 'a'), comment(3, 'b')], 4).map((c) => c.text)).toEqual(['b']);
    expect(leadingComments([comment(1, 'a'), comment(2, 'b', true), comment(3, 'c')], 4).map((c) => c.text)).toEqual(['c']);
  });

  it('skips a comment that trails a code piece (an attribute): it neither leads the fragment nor ends the run', () => {
    expect(leadingComments([comment(1, 'a'), { line: 2, endLine: 2 }, comment(2, 't', true)], 3).map((c) => c.text)).toEqual(['a']);
    // negative control: a trailing comment after the code piece's line trails the code before the pieces and ends the run
    expect(leadingComments([comment(1, 'a'), { line: 2, endLine: 2 }, comment(3, 't', true)], 4).map((c) => c.text)).toEqual([]);
  });
});

type Scanner = { scan(content: string, options: { test: boolean }): Fragment[] };
/** The leading comments of each fragment, by name */
const leadsOf = (scanner: Scanner, content: string) => scanner.scan(content, { test: false }).map((f) => [f.name, f.leadingComments.map((c) => c.text)]);

// @verifies FRAG-2-01
describe('the leading comments of every reader with attributes', () => {
  /** language, reader, the line before the code (`<?php`), the attribute, the declaration, the comment marker */
  const readers = async (): Promise<[string, Scanner, string, string, string, string][]> => {
    await loadTypeScript();
    return [
      ['ts', tsScanner, '', '@d', 'class A {}', '//'],
      ['swift', swiftScanner, '', '@MainActor', 'func A() {}', '//'],
      ['rust', rustScanner, '', '#[d]', 'fn A() {}', '//'],
      ['python', pythonScanner, '', '@d', 'def A(): pass', '#'],
      ['php', phpScanner, '<?php\n', '#[D]', 'function A() {}', '//'],
    ];
  };

  it('takes a comment between the attribute and the declaration', async () => {
    for (const [language, scanner, open, attribute, declaration, marker] of await readers()) {
      const content = `${open}${attribute}\n${marker} c\n${declaration}\n`;
      expect({ language, leads: leadsOf(scanner, content) }).toEqual({ language, leads: [['A', ['c']]] });
      // negative control: a blank line between the comment and the declaration ends the run
      expect({ language, leads: leadsOf(scanner, content.replace(' c\n', ' c\n\n')) }).toEqual({ language, leads: [['A', []]] });
    }
    // the members of a TypeScript class and a Swift attribute with arguments too
    expect(leadsOf(tsScanner, 'class K {\n  @d()\n  // c\n  m() {}\n}\n')).toEqual([['K', []], ['K.m', ['c']]]);
    expect(leadsOf(swiftScanner, '@available(iOS 13,\n  *)\n// c\nfunc A() {}\n')).toEqual([['A', ['c']]]);
  });

  it('keeps the comment before an attribute that a comment trails, and does not take the trailing comment', async () => {
    for (const [language, scanner, open, attribute, declaration, marker] of await readers()) {
      const content = `${open}${marker} a\n${attribute} ${marker} t\n${declaration}\n`;
      expect({ language, leads: leadsOf(scanner, content) }).toEqual({ language, leads: [['A', ['a']]] });
      // negative control: a blank line between the comment and the attribute ends the run
      expect({ language, leads: leadsOf(scanner, content.replace(' a\n', ' a\n\n')) }).toEqual({ language, leads: [['A', []]] });
    }
  });
});

// @verifies FRAG-2-01
describe('pushStatement', () => {
  it('joins a statement to the one before it only when the run goes on, it has no leading comment and no blank line lies between', () => {
    const joined = [statement(1)];
    pushStatement(joined, statement(2, 3), true);
    expect(joined).toEqual([statement(1, 3)]);
    // negative controls: a leading comment, a blank line, and the end of the run each start a new statement
    const lead = [{ line: 2, text: 'x', style: 'line' as const }];
    for (const [next, run] of [[statement(3, 3, lead), true], [statement(3), true], [statement(2), false]] as const) {
      const fragments = [statement(1)];
      pushStatement(fragments, next, run);
      expect(fragments).toEqual([statement(1), next]);
    }
  });

  it('is the rule of every reader with statements: a comment before a statement starts a new statement that it leads', async () => {
    await loadTypeScript();
    const sources: [string, { scan(content: string, options: { test: boolean }): Fragment[] }, string][] = [
      ['go', goScanner, 'package p\nimport _ "a"\n// x\nimport _ "b"\n'],
      ['shell', shellScanner, 'a\n# x\nb\n'],
      ['swift', swiftScanner, 'a()\n// x\nb()\n'],
      ['ts', tsScanner, 'a();\n// x\nb();\n'],
      ['python', pythonScanner, 'a()\n# x\nb()\n'],
      ['php', phpScanner, '<?php\na();\n// x\nb();\n'],
    ];
    for (const [language, scanner, content] of sources) {
      const fragments = scanner.scan(content, { test: false });
      expect({ language, comments: fragments.map((f) => f.leadingComments.map((c) => c.text)) }).toEqual({ language, comments: [[], ['x']] });
      // negative control: without the comment the two statements are one
      expect({ language, count: scanner.scan(content.replace(/^(\/\/|#) x\n/m, ''), { test: false }).length }).toEqual({ language, count: 1 });
    }
  });

  it('is the rule of every reader with statements: a comment at the end of the line of a statement does not split the run', async () => {
    await loadTypeScript();
    const sources: [string, Scanner, string][] = [
      ['go', goScanner, 'package p\nimport _ "a" // t\nimport _ "b"\n'],
      ['shell', shellScanner, 'a # t\nb\n'],
      ['swift', swiftScanner, 'a() // t\nb()\n'],
      ['ts', tsScanner, 'a(); // t\nb();\n'],
      ['python', pythonScanner, 'a()  # t\nb()\n'],
      ['php', phpScanner, '<?php\na(); // t\nb();\n'],
    ];
    for (const [language, scanner, content] of sources) {
      expect({ language, fragments: leadsOf(scanner, content) }).toEqual({ language, fragments: [['<statement>', []]] });
      // negative control: the same comment on a line of its own starts a new statement
      expect({ language, count: scanner.scan(content.replace(/ +(\/\/|#) t\n/, '\n$1 t\n'), { test: false }).length }).toEqual({ language, count: 2 });
    }
  });
});

// @verifies FRAG-2-01
describe('lineIndex', () => {
  it('returns the 1-based line of an offset asked in order and out of order', () => {
    const lineOf = lineIndex('a\nbc\n\nd');
    expect([0, 2, 3, 5, 6, 1, 0].map(lineOf)).toEqual([1, 2, 2, 3, 4, 1, 1]);
  });
});

// @verifies FRAG-2-01
describe('matchBrackets', () => {
  it('matches each bracket with its pair and leaves a close without its open, and a bracket that is not punctuation, unmatched', () => {
    const tokens = ['(', '[', ']', ')', '}', '{'].map((text) => ({ text, punct: true })).concat([{ text: '(', punct: false }]);
    expect(Array.from(matchBrackets(tokens, (t) => t.punct))).toEqual([3, 2, 1, 0, -1, -1, -1]);
  });
});
