/**
 * The parts that the readers of the languages share (src/core/fragments/common.ts).
 *
 * Test design:
 *  - Question: does a comment lose its markers and get its style from the doc openings that the language passes; do the leading comments of a
 *    fragment end at a blank line and at a trailing comment but not at the code between them and the fragment (an attribute); does a statement
 *    join the statement before it only when the run goes on, it has no leading comment and no blank line lies between; and does every reader
 *    with statements apply that rule, so that a comment before a statement starts a new statement and stays its leading comment?
 *  - Source: the types of src/core/fragments/types.ts (LeadingComment: the text without its markers; `line`, `doc`, `block`; blank lines end
 *    the run, attributes between the comment and the fragment do not) and the units of the fragments of the SSOT model (consecutive statements
 *    without a blank line are one statement, so that one comment binds them; a statement after a comment is a new statement).
 *  - Method: call the shared functions with short invented inputs, and scan the same three lines (statement, comment, statement) in each
 *    language whose reader returns statements. Each rule has a negative control: the input without the condition that the rule tests.
 *  - Criterion: the results equal the ones the rules give; the negative controls differ.
 */
import { describe, expect, it } from 'vitest';
import { leadingComments, lineIndex, matchBrackets, pushStatement, sourceComment } from '../../../src/core/fragments/common.ts';
import { goScanner } from '../../../src/core/fragments/go.ts';
import { phpScanner } from '../../../src/core/fragments/php.ts';
import { pythonScanner } from '../../../src/core/fragments/python.ts';
import { shellScanner } from '../../../src/core/fragments/shell.ts';
import { swiftScanner } from '../../../src/core/fragments/swift.ts';
import { loadTypeScript, tsScanner } from '../../../src/core/fragments/ts.ts';
import type { Fragment } from '../../../src/core/fragments/types.ts';

const DOC = /^\/\/\/(?!\/)|^\/\*\*(?!\/)/;
const comment = (line: number, text: string, trailing = false) => ({ comment: sourceComment(`// ${text}`, undefined, line, line, trailing) });
const statement = (line: number, endLine = line, leading: Fragment['leadingComments'] = []): Fragment => ({
  line, endLine, kind: 'statement', name: '<statement>', leadingComments: leading,
});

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

describe('leadingComments', () => {
  it('takes the comments right before the fragment across the code between them, and ends at a blank line or a trailing comment', () => {
    expect(leadingComments([comment(1, 'a'), comment(2, 'b'), { line: 3, endLine: 3 }, comment(4, 'c')], 5).map((c) => c.text)).toEqual(['a', 'b', 'c']);
    // negative controls: a blank line (line 2) and a comment that trails code end the run
    expect(leadingComments([comment(1, 'a'), comment(3, 'b')], 4).map((c) => c.text)).toEqual(['b']);
    expect(leadingComments([comment(1, 'a'), comment(2, 'b', true), comment(3, 'c')], 4).map((c) => c.text)).toEqual(['c']);
  });
});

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
});

describe('lineIndex', () => {
  it('returns the 1-based line of an offset asked in order and out of order', () => {
    const lineOf = lineIndex('a\nbc\n\nd');
    expect([0, 2, 3, 5, 6, 1, 0].map(lineOf)).toEqual([1, 2, 2, 3, 4, 1, 1]);
  });
});

describe('matchBrackets', () => {
  it('matches each bracket with its pair and leaves a close without its open, and a bracket that is not punctuation, unmatched', () => {
    const tokens = ['(', '[', ']', ')', '}', '{'].map((text) => ({ text, punct: true })).concat([{ text: '(', punct: false }]);
    expect(Array.from(matchBrackets(tokens, (t) => t.punct))).toEqual([3, 2, 1, 0, -1, -1, -1]);
  });
});
