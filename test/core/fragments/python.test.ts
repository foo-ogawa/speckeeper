/**
 * The fragments of Python files (src/core/fragments/python.ts).
 *
 * Test design:
 *  - Question: does the scanner return, for a file that is not a test file, every outermost def, async def, class and assignment once (with
 *    its decorators), the defs of an outermost class as `Class.method`, nothing for imports, docstrings and comments, and one statement for
 *    each run of other outermost statements; for a test file only `def test_*` and the `def test_*` of a `class Test*`; and for each fragment
 *    the comments that immediately precede it, without being misled by strings, triple-quoted strings, f-strings, prefixed strings, comments
 *    and line continuations?
 *  - Source: the units of the fragments of the SSOT model (Python: outermost def, async def and class with their decorators, outermost
 *    assignments named by their left side, defs in a class are methods, `if __name__ == '__main__':` is a statement, imports and docstrings
 *    are no fragment, consecutive statements without a blank line are one statement; tests are the outermost `def test_*` and the
 *    `def test_*` of a `class Test*`) and the types of src/core/fragments/types.ts (the fragment starts at its first decorator; decorators
 *    between the comment and the fragment do not end the leading comments; a blank line does; `#` comments are `line`).
 *  - Method: scan short invented sources and compare the whole list of fragments (kind, name, first and last line) with the list the rules give.
 *    Each rule has a negative control: an input that the rule keeps out of the list, or a variant that a scanner without the rule would read
 *    differently.
 *  - Criterion: the lists are equal; the negative controls are absent or differ.
 */
import { describe, expect, it } from 'vitest';
import { pythonScanner } from '../../../src/core/fragments/python.ts';
import type { Fragment } from '../../../src/core/fragments/types.ts';

const source = (...lines: string[]): string => lines.join('\n');
const shape = ({ kind, name, line, endLine }: Fragment) => ({ kind, name, line, endLine });
const shapes = (content: string, test = false) => pythonScanner.scan(content, { test }).map(shape);
const comments = (content: string, test = false) => pythonScanner.scan(content, { test }).map(({ name, leadingComments }) => ({ name, leadingComments }));

// @verifies FRAG-7-01
describe('declarations', () => {
  it('returns each outermost def, async def and class once, with a nested def as part of the outer one', () => {
    const content = source(
      'def total(items):',
      '    def add(a, b):',
      '        return a + b',
      '    return sum(items)',
      'async def fetch(url):',
      '    await get(url)',
      'class Cart:',
      '    pass',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'total', line: 1, endLine: 4 },
      { kind: 'declaration', name: 'fetch', line: 5, endLine: 6 },
      { kind: 'declaration', name: 'Cart', line: 7, endLine: 8 },
    ]);
    // negative control: the nested def is not a fragment of its own
    expect(shapes(content).map((f) => f.name)).not.toContain('add');
  });

  it('starts a decorated definition at its first decorator, also when the decorator spans lines', () => {
    const content = source('@register(', '    "x",', ')', '@cached', 'def lookup():', '    return 1');
    expect(shapes(content)).toEqual([{ kind: 'declaration', name: 'lookup', line: 1, endLine: 6 }]);
    // negative control: without decorators the fragment starts at the def
    expect(shapes(source('def lookup():', '    return 1'))).toEqual([{ kind: 'declaration', name: 'lookup', line: 1, endLine: 2 }]);
  });

  it('returns an assignment to names, an annotated assignment and a type alias as declarations named by the left side', () => {
    const content = source('LIMIT = 10', 'ratio: float = 0.5', 'pending: list', 'first, *rest = values()', 'a = b = 0', 'type Ids = list[int]');
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'LIMIT', line: 1, endLine: 1 },
      { kind: 'declaration', name: 'ratio', line: 2, endLine: 2 },
      { kind: 'declaration', name: 'pending', line: 3, endLine: 3 },
      { kind: 'declaration', name: 'first, *rest', line: 4, endLine: 4 },
      { kind: 'declaration', name: 'a', line: 5, endLine: 5 },
      { kind: 'declaration', name: 'Ids', line: 6, endLine: 6 },
    ]);
  });

  it('returns an assignment to an attribute or an item, an augmented assignment and a comparison as statements, not declarations', () => {
    const content = (line: string) => shapes(source(line));
    for (const line of ['config.debug = True', 'table["k"] = 1', 'count += 1', 'check(a == b)', 'lambda x=1: x', 'type(x)']) {
      expect(content(line), line).toEqual([{ kind: 'statement', name: '<statement>', line: 1, endLine: 1 }]);
    }
  });

  it('splits simple statements at `;` but not a compound statement whose body is on its line', () => {
    expect(shapes('X = 1; Y = 2')).toEqual([
      { kind: 'declaration', name: 'X', line: 1, endLine: 1 },
      { kind: 'declaration', name: 'Y', line: 1, endLine: 1 },
    ]);
    // negative control: `;` in the body of a one-line `if` does not make a declaration of `y`
    expect(shapes('if ok: x = 1; y = 2')).toEqual([{ kind: 'statement', name: '<statement>', line: 1, endLine: 1 }]);
  });
});

// @verifies FRAG-7-01
describe('methods', () => {
  it('returns the defs of an outermost class as Class.method with the class attributes in the class fragment', () => {
    const content = source(
      'class Shop:',
      '    """A shop."""',
      '    currency = "JPY"',
      '',
      '    def __init__(self):',
      '        self.items = []',
      '',
      '    @property',
      '    def size(self):',
      '        return len(self.items)',
      '',
      '    async def load(self): pass',
      '',
      '    class Meta:',
      '        def inner(self): pass',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'Shop', line: 1, endLine: 15 },
      { kind: 'method', name: 'Shop.__init__', line: 5, endLine: 6 },
      { kind: 'method', name: 'Shop.size', line: 8, endLine: 10 },
      { kind: 'method', name: 'Shop.load', line: 12, endLine: 12 },
    ]);
    // negative control: a def of a nested class and a def nested in a function are no methods
    const nested = source('def outer():', '    class Local:', '        def m(self): pass');
    expect(shapes(nested)).toEqual([{ kind: 'declaration', name: 'outer', line: 1, endLine: 3 }]);
  });
});

// @verifies FRAG-7-01
describe('what is no fragment', () => {
  it('returns nothing for imports, docstrings, comments, blank lines and the #! line', () => {
    const content = source(
      '#!/usr/bin/env python3',
      '"""The module."""',
      '# a comment',
      '',
      'import os',
      'from typing import (',
      '    Any,',
      ')',
      '"""Another string."""',
    );
    expect(shapes(content)).toEqual([]);
    // negative control: an f-string runs code when the module is loaded, so it is a statement
    expect(shapes('f"{setup()}"')).toEqual([{ kind: 'statement', name: '<statement>', line: 1, endLine: 1 }]);
  });
});

// @verifies FRAG-7-01
describe('statements', () => {
  it('makes one statement of a run of statements without a blank line, and starts a new one after a blank line', () => {
    const content = source('setup()', 'logging.basicConfig()', '', 'if __name__ == "__main__":', '    main()', '', 'else:', '    pass');
    expect(shapes(content)).toEqual([
      { kind: 'statement', name: '<statement>', line: 1, endLine: 2 },
      // the else clause after a blank line goes on the if statement
      { kind: 'statement', name: '<statement>', line: 4, endLine: 8 },
    ]);
  });

  it('starts a new statement at a comment, at an import and at a declaration between statements', () => {
    const content = source('setup()', '# @implements X-1', 'start()', 'import os', 'stop()', 'N = 1', 'end()');
    expect(shapes(content)).toEqual([
      { kind: 'statement', name: '<statement>', line: 1, endLine: 1 },
      { kind: 'statement', name: '<statement>', line: 3, endLine: 3 },
      { kind: 'statement', name: '<statement>', line: 5, endLine: 5 },
      { kind: 'declaration', name: 'N', line: 6, endLine: 6 },
      { kind: 'statement', name: '<statement>', line: 7, endLine: 7 },
    ]);
  });
});

// @verifies FRAG-7-01
describe('leading comments', () => {
  it('returns the # comments right before a fragment, also across its decorators, as line comments without the marker', () => {
    const content = source('# @implements A-1', '#   second line  ', '@cached', '# between', '@other', 'def f():', '    pass');
    expect(comments(content)).toEqual([
      {
        name: 'f',
        leadingComments: [
          { line: 1, text: '@implements A-1', style: 'line' },
          { line: 2, text: 'second line', style: 'line' },
          { line: 4, text: 'between', style: 'line' },
        ],
      },
    ]);
  });

  it('ends the leading comments at a blank line and does not take a comment at another indentation or after code', () => {
    const content = source(
      '# far away',
      '',
      'def f():',
      '    x = 1',
      '    # the end of f',
      'def g():  # on the line of g',
      '    pass',
      'class C:',
      '    # @implements M-1',
      '    def m(self): pass',
    );
    expect(comments(content)).toEqual([
      { name: 'f', leadingComments: [] },
      { name: 'g', leadingComments: [] },
      { name: 'C', leadingComments: [] },
      { name: 'C.m', leadingComments: [{ line: 9, text: '@implements M-1', style: 'line' }] },
    ]);
  });
});

// @verifies FRAG-7-01
describe('lexing', () => {
  it('is not misled by def, class, brackets and # inside strings of every kind', () => {
    const content = source(
      'TEMPLATE = """',
      'def fake():',
      '    pass',
      '"""',
      "RAW = rb'\\' def x(): ('",
      'TEXT = "# not a comment ( [ {"',
      'def real(name):',
      '    return f"{name["key"]:>{width}} def g(): {{"',
      "BYTES = B'''",
      "class Fake:''' ",
      'NAMED = f"\\N{BULLET} {value}"',
      // the quote inside the replacement field is the quote of the f-string: read as its end, `(` would open a bracket
      'PAREN = f"{table["("]:>{width}}"',
      'class Real:',
      '    """def doc():',
      '    """',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'TEMPLATE', line: 1, endLine: 4 },
      { kind: 'declaration', name: 'RAW', line: 5, endLine: 5 },
      { kind: 'declaration', name: 'TEXT', line: 6, endLine: 6 },
      { kind: 'declaration', name: 'real', line: 7, endLine: 8 },
      { kind: 'declaration', name: 'BYTES', line: 9, endLine: 10 },
      { kind: 'declaration', name: 'NAMED', line: 11, endLine: 11 },
      { kind: 'declaration', name: 'PAREN', line: 12, endLine: 12 },
      { kind: 'declaration', name: 'Real', line: 13, endLine: 15 },
    ]);
  });

  it('joins the lines inside brackets and after a backslash into one logical line', () => {
    const content = source('VALUES = [', '    1,', '# inside', '2]', 'TOTAL = 1 + \\', '2', 'def f(', 'a,', '): pass');
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'VALUES', line: 1, endLine: 4 },
      { kind: 'declaration', name: 'TOTAL', line: 5, endLine: 6 },
      { kind: 'declaration', name: 'f', line: 7, endLine: 9 },
    ]);
    // negative control: the line after the backslash is not an outermost statement of its own
    expect(shapes(source('TOTAL = 1 + \\', 'run()'))).toEqual([{ kind: 'declaration', name: 'TOTAL', line: 1, endLine: 2 }]);
  });
});

// @verifies FRAG-7-01
describe('tests', () => {
  it('returns the outermost def test_* and the def test_* of a class Test* as tests in a test file, and its other fragments as its helpers', () => {
    const content = source(
      'import pytest',
      'HELPER = 1',
      'def make():',
      '    return 1',
      '# @verifies A-1',
      '@pytest.mark.slow',
      'def test_total():',
      '    assert make() == 1',
      'async def test_fetch(): pass',
      'def testcase_style(): pass',
      'class TestCart:',
      '    def setup_method(self): pass',
      '    def test_add(self): pass',
      'class CartTests:',
      '    def test_hidden(self): pass',
    );
    expect(shapes(content, true).filter((f) => f.kind === 'test')).toEqual([
      { kind: 'test', name: 'test_total', line: 6, endLine: 8 },
      { kind: 'test', name: 'test_fetch', line: 9, endLine: 9 },
      { kind: 'test', name: 'TestCart.test_add', line: 13, endLine: 13 },
    ]);
    // the helpers are the fragments of the same file outside the tests, read as in any file
    const tests = shapes(content, true).filter((f) => f.kind === 'test');
    expect(shapes(content, true).filter((f) => f.kind !== 'test')).toEqual(shapes(content).filter((f) => !tests.some((t) => t.name === f.name && t.line === f.line && t.endLine === f.endLine)));
    expect(shapes(content, true).map((f) => f.name)).toEqual(expect.arrayContaining(['HELPER', 'make', 'TestCart', 'TestCart.setup_method']));
    expect(comments(content, true).find((f) => f.name === 'test_total')!.leadingComments).toEqual([{ line: 5, text: '@verifies A-1', style: 'line' }]);
    // negative control: the same file read as a source that is not a test file has no test fragments
    expect(shapes(content).filter((f) => f.kind === 'test')).toEqual([]);
  });
});
