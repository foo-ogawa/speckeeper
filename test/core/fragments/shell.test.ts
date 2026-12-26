/**
 * The fragments of shell files in the bash grammar (src/core/fragments/shell.ts).
 *
 * Test design:
 *  - Question: does the scanner return, for a file that is not a test file, each outermost function definition as a declaration and each run of
 *    outermost commands without a blank line as one statement; for a test file only the bats `@test` blocks, or in a file without them the
 *    outermost `test_*` functions; and for each fragment the `#` comments that immediately precede it, without being misled by quotes,
 *    here-documents, command substitutions, backquotes, `case` patterns and the other compound commands?
 *  - Source: the units of the fragments of the SSOT model (shell: an outermost function definition, `name() {` or `function name`, is a
 *    declaration; the other outermost commands are statements and consecutive statements without a blank line are one statement; `#!` lines
 *    and comments are not fragments; here-documents, quotes, `$( … )`, `case … esac`, `if … fi` are skipped as nested; tests are bats
 *    `@test "name" {` blocks, or outermost `test_*` functions in a test file that is not a bats file) and the types of
 *    src/core/fragments/types.ts (`#` comments are `line`; a blank line ends the leading comments).
 *  - Method: scan short invented sources and compare the whole list of fragments (kind, name, first and last line) with the list the rules give.
 *    Each rule has a negative control: an input that the rule keeps out of the list, or a variant that a scanner without the rule would read
 *    differently.
 *  - Criterion: the lists are equal; the negative controls are absent or differ.
 */
import { describe, expect, it } from 'vitest';
import { shellScanner } from '../../../src/core/fragments/shell.ts';
import type { Fragment } from '../../../src/core/fragments/types.ts';

const source = (...lines: string[]): string => lines.join('\n');
const shape = ({ kind, name, line, endLine }: Fragment) => ({ kind, name, line, endLine });
const shapes = (content: string, test = false) => shellScanner.scan(content, { test }).map(shape);

// @verifies FRAG-6-01
describe('declarations and statements', () => {
  it('returns each outermost function definition, in every form, as a declaration', () => {
    const content = source(
      '#!/usr/bin/env bash',
      'build() {',
      '  make all',
      '}',
      'function clean {',
      '  rm -f out',
      '}',
      'function check() { test -f out; }',
      'deploy()',
      '{',
      '  inner() { echo nested; }',
      '  inner',
      '}',
      'serve() ( cd site && python -m http.server )',
      'first() { :; }; second() { :; }',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'build', line: 2, endLine: 4 },
      { kind: 'declaration', name: 'clean', line: 5, endLine: 7 },
      { kind: 'declaration', name: 'check', line: 8, endLine: 8 },
      { kind: 'declaration', name: 'deploy', line: 9, endLine: 13 },
      { kind: 'declaration', name: 'serve', line: 14, endLine: 14 },
      { kind: 'declaration', name: 'first', line: 15, endLine: 15 },
      { kind: 'declaration', name: 'second', line: 15, endLine: 15 },
    ]);
  });

  it('joins outermost commands into one statement until a blank line or a declaration, with compound commands as one command', () => {
    const content = source(
      'set -euo pipefail',
      'cd "$(dirname "$0")"',
      '',
      'if [[ -n "${CI:-}" && ( -f a || -f b ) ]]; then',
      '  echo ci',
      'elif true; then',
      '  :',
      'fi',
      'for f in *.txt; do',
      '  while read -r line; do echo "$line"; done < "$f"',
      'done',
      'run() { :; }',
      'run &&',
      '  echo done',
    );
    expect(shapes(content)).toEqual([
      { kind: 'statement', name: '<statement>', line: 1, endLine: 2 },
      { kind: 'statement', name: '<statement>', line: 4, endLine: 11 },
      { kind: 'declaration', name: 'run', line: 12, endLine: 12 },
      { kind: 'statement', name: '<statement>', line: 13, endLine: 14 },
    ]);
  });

  it('does not read a word followed by arguments in parentheses of an array as a function', () => {
    // negative control: `items=( … )` is an assignment, `items() {` a function
    expect(shapes(source('items=(', '  one # first', '  two', ')', 'echo "${items[@]}"'))).toEqual([
      { kind: 'statement', name: '<statement>', line: 1, endLine: 5 },
    ]);
    expect(shapes(source('items() {', '  one', '}'))).toEqual([{ kind: 'declaration', name: 'items', line: 1, endLine: 3 }]);
  });
});

// @verifies FRAG-6-01
describe('nested syntax', () => {
  it('skips here-documents, including their delimiter line, whatever they contain', () => {
    const content = source(
      'cat <<EOF > out.txt',
      'fake() {',
      '}',
      'EOF',
      'cat <<-\'END\'',
      '\tnot() { a function; }',
      '\tEND',
      '',
      'real() {',
      '  cat <<"X"',
      '}',
      'X',
      '}',
    );
    expect(shapes(content)).toEqual([
      { kind: 'statement', name: '<statement>', line: 1, endLine: 7 },
      { kind: 'declaration', name: 'real', line: 9, endLine: 13 },
    ]);
  });

  it('reads a case inside a command substitution without ending the substitution at a pattern or at an esac argument', () => {
    // a reader that ended the substitution at `c)` or at the argument `esac` would end the statement on line 3 and start another on line 6
    const content = source(
      'kind=$(case "$1" in',
      '  a|b) echo esac letter ;;',
      '  (*.txt) echo text ;;',
      '  c) echo other ;;',
      '',
      'esac)',
      'after() { echo "$kind"; }',
    );
    expect(shapes(content)).toEqual([
      { kind: 'statement', name: '<statement>', line: 1, endLine: 6 },
      { kind: 'declaration', name: 'after', line: 7, endLine: 7 },
    ]);
  });

  it('is not misled by braces, parentheses and # inside quotes, expansions, backquotes and arithmetic', () => {
    const content = source(
      'pick() {',
      '  echo "} fake() {" \'{ }\' $\'\\\'}\' `echo }` $(( (1 + 2) * 3 )) ${#1} ${x:-"}"} a#b $#',
      '  case "$1" in',
      '    x) { echo ")"; } ;;',
      '    *) echo $(echo ")") ;;',
      '  esac',
      '}',
      'next() { :; }',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'pick', line: 1, endLine: 7 },
      { kind: 'declaration', name: 'next', line: 8, endLine: 8 },
    ]);
  });
});

// @verifies FRAG-6-01
describe('leading comments', () => {
  it('returns the run of # comments right before a fragment, without the #! line, a far comment or a comment that trails code', () => {
    const content = source(
      '#!/bin/sh',
      '# far away',
      '',
      '# Builds it.',
      '# @implements X-1',
      'build() { :; } # trails build',
      'clean() { :; }',
    );
    expect(shellScanner.scan(content, { test: false }).map((f) => [f.name, f.leadingComments])).toEqual([
      [
        'build',
        [
          { line: 4, text: 'Builds it.', style: 'line' },
          { line: 5, text: '@implements X-1', style: 'line' },
        ],
      ],
      ['clean', []],
    ]);
  });
});

// @verifies FRAG-6-01
describe('tests', () => {
  it('returns the bats @test blocks of a bats file as tests, named by their titles, and its other fragments as its helpers', () => {
    const content = source(
      '#!/usr/bin/env bats',
      'setup() { cd "$BATS_TEST_DIRNAME"; }',
      'test_helper() { :; }',
      '# @verifies X-1',
      '@test "adds two numbers" {',
      '  run add 1 2',
      '  [ "$output" = 3 ]',
      '}',
      "@test 'rejects } in input' {",
      '  run add "}"',
      '}',
    );
    expect(shapes(content, true)).toEqual([
      { kind: 'declaration', name: 'setup', line: 2, endLine: 2 },
      { kind: 'declaration', name: 'test_helper', line: 3, endLine: 3 },
      { kind: 'test', name: 'adds two numbers', line: 5, endLine: 8 },
      { kind: 'test', name: 'rejects } in input', line: 9, endLine: 11 },
    ]);
    expect(shellScanner.scan(content, { test: true }).find((f) => f.kind === 'test')!.leadingComments).toEqual([{ line: 4, text: '@verifies X-1', style: 'line' }]);
  });

  it('returns the outermost test_* functions of a test file without @test blocks as tests, and its other fragments as its helpers', () => {
    const content = source('helper() { :; }', 'test_adds() { helper; }', 'function test_rejects { :; }', 'run_all() { test_adds; }', 'run_all');
    expect(shapes(content, true)).toEqual([
      { kind: 'declaration', name: 'helper', line: 1, endLine: 1 },
      { kind: 'test', name: 'test_adds', line: 2, endLine: 2 },
      { kind: 'test', name: 'test_rejects', line: 3, endLine: 3 },
      { kind: 'declaration', name: 'run_all', line: 4, endLine: 4 },
      { kind: 'statement', name: '<statement>', line: 5, endLine: 5 },
    ]);
    // negative control: the same file outside the tests is declarations and a statement
    expect(shapes(content, false).map((f) => f.kind)).toEqual(['declaration', 'declaration', 'declaration', 'declaration', 'statement']);
  });
});
