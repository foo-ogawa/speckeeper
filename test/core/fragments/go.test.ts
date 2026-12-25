/**
 * The fragments of Go files (src/core/fragments/go.ts).
 *
 * Test design:
 *  - Question: does the scanner return, for a file that is not a test file, every outermost declaration once (a function with a receiver
 *    named `Type.Method`, a `var ( … )` group as one fragment), nothing for `package` and imports, a statement for an import that only runs
 *    its package; for a test file only the functions that go test runs; and for each fragment the comments that immediately precede it, without
 *    being misled by strings, runes, raw strings and comments?
 *  - Source: the units of the fragments of the SSOT model (outermost declarations; Go: func, type, var, const, a group is one fragment, a
 *    receiver gives `Type.Method`; `package` and imports are not fragments, `import _ "x"` is a statement; consecutive statements without a
 *    blank line are one statement; tests are `TestX`, `BenchmarkX`, `FuzzX`, `ExampleX` of a `_test.go` file) and the types of
 *    src/core/fragments/types.ts (Go `//` comments are `line`; a blank line ends the leading comments).
 *  - Method: scan short invented sources and compare the whole list of fragments (kind, name, first and last line) with the list the rules give.
 *    Each rule has a negative control: an input that the rule keeps out of the list, or a variant that a scanner without the rule would read
 *    differently.
 *  - Criterion: the lists are equal; the negative controls are absent or differ.
 */
import { describe, expect, it } from 'vitest';
import { goScanner } from '../../../src/core/fragments/go.ts';
import type { Fragment } from '../../../src/core/fragments/types.ts';

const source = (...lines: string[]): string => lines.join('\n');
const shape = ({ kind, name, line, endLine }: Fragment) => ({ kind, name, line, endLine });
const shapes = (content: string, test = false) => goScanner.scan(content, { test }).map(shape);

// @verifies FRAG-4-01
describe('declarations', () => {
  it('returns each outermost func, type, var and const once, with what is inside a function as part of it', () => {
    const content = source(
      'package shop',
      '',
      'func Total(items []int) int {',
      '\tadd := func(a, b int) int { return a + b }',
      '\tsum := 0',
      '\tfor _, v := range items {',
      '\t\tsum = add(sum, v)',
      '\t}',
      '\treturn sum',
      '}',
      'type Cart struct {',
      '\tItems []int `json:"items"`',
      '}',
      'type List[T any] []T',
      'var Default = Cart{Items: []int{1}}',
      'const Limit, Floor = 10, 1',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'Total', line: 3, endLine: 10 },
      { kind: 'declaration', name: 'Cart', line: 11, endLine: 13 },
      { kind: 'declaration', name: 'List', line: 14, endLine: 14 },
      { kind: 'declaration', name: 'Default', line: 15, endLine: 15 },
      { kind: 'declaration', name: 'Limit, Floor', line: 16, endLine: 16 },
    ]);
  });

  it('names a function with a receiver Type.Method, through a pointer and type parameters', () => {
    const content = source(
      'package shop',
      'func (c *Cart) Add(v int) { c.Items = append(c.Items, v) }',
      'func (Cart) Size() int { return 0 }',
      'func (s *Set[K, V]) Put(k K, v V) {}',
      'func Add(v int) {}',
    );
    expect(shapes(content).map((f) => f.name)).toEqual(['Cart.Add', 'Cart.Size', 'Set.Put', 'Add']);
  });

  it('reads a var, const or type group as one fragment named by its specs', () => {
    const content = source(
      'package shop',
      'var (',
      '\tfirst = 1',
      '\tsecond, third = 2, 3',
      '\tfourth = map[string]int{',
      '\t\t"x": 1,',
      '\t}',
      ')',
      'const (',
      '\tA = iota',
      '\tB',
      ')',
      'type (',
      '\tP struct{ x int }',
      '\tQ = P',
      ')',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'first, second, third, fourth', line: 2, endLine: 8 },
      { kind: 'declaration', name: 'A, B', line: 9, endLine: 12 },
      { kind: 'declaration', name: 'P, Q', line: 13, endLine: 16 },
    ]);
  });

  it('continues a declaration over a line that ends with an operator, and ends it where Go inserts a semicolon', () => {
    // negative control: the same two lines with the operator moved are two declarations
    expect(shapes(source('package p', 'var total = 1 +', '\t2', 'var next = 3'))).toEqual([
      { kind: 'declaration', name: 'total', line: 2, endLine: 3 },
      { kind: 'declaration', name: 'next', line: 4, endLine: 4 },
    ]);
    expect(shapes(source('package p', 'var a = 1; var b = 2'))).toEqual([
      { kind: 'declaration', name: 'a', line: 2, endLine: 2 },
      { kind: 'declaration', name: 'b', line: 2, endLine: 2 },
    ]);
  });
});

// @verifies FRAG-4-01
describe('package and imports', () => {
  it('returns nothing for package and imports, and a statement for an import that only runs its package', () => {
    const content = source(
      'package main',
      '',
      'import "fmt"',
      'import (',
      '\t"os"',
      '\tlog "example.com/log"',
      ')',
      '',
      'import _ "example.com/driver"',
      '',
      'import (',
      '\t"strings"',
      '\t_ "example.com/plugin"',
      ')',
      '',
      'func main() { fmt.Println(os.Args, log.X, strings.ToUpper("a")) }',
    );
    expect(shapes(content)).toEqual([
      { kind: 'statement', name: '<statement>', line: 9, endLine: 9 },
      { kind: 'statement', name: '<statement>', line: 11, endLine: 14 },
      { kind: 'declaration', name: 'main', line: 16, endLine: 16 },
    ]);
  });

  it('joins imports that only run their package into one statement unless a blank line separates them', () => {
    expect(shapes(source('package p', 'import _ "a"', 'import _ "b"', '', 'import _ "c"'))).toEqual([
      { kind: 'statement', name: '<statement>', line: 2, endLine: 3 },
      { kind: 'statement', name: '<statement>', line: 5, endLine: 5 },
    ]);
  });
});

// @verifies FRAG-4-01
describe('strings and comments', () => {
  it('is not misled by func, braces and parentheses inside strings, runes, raw strings and comments', () => {
    const content = source(
      'package p',
      'var open = "func fake() { ("',
      "var brace = '}'",
      'var quote = "\\" } func"',
      'var raw = `',
      'func inRaw() {',
      '`',
      '// func inComment() {',
      '/* func inBlock() {',
      '   } */',
      'func real() string { return "}" }',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'open', line: 2, endLine: 2 },
      { kind: 'declaration', name: 'brace', line: 3, endLine: 3 },
      { kind: 'declaration', name: 'quote', line: 4, endLine: 4 },
      { kind: 'declaration', name: 'raw', line: 5, endLine: 7 },
      { kind: 'declaration', name: 'real', line: 11, endLine: 11 },
    ]);
  });
});

// @verifies FRAG-4-01
describe('leading comments', () => {
  it('returns the run of comments right before a fragment, ended by a blank line, without a comment that trails code', () => {
    const content = source(
      'package p',
      '',
      '// far away',
      '',
      '// Total adds.',
      '// @implements X-1',
      'func Total() {}',
      'var a = 1 // trails a',
      'var b = 2',
      '/* Block',
      ' * text */',
      'func Block() {}',
    );
    const fragments = goScanner.scan(content, { test: false });
    expect(fragments.map((f) => [f.name, f.leadingComments])).toEqual([
      [
        'Total',
        [
          { line: 5, text: 'Total adds.', style: 'line' },
          { line: 6, text: '@implements X-1', style: 'line' },
        ],
      ],
      ['a', []],
      ['b', []],
      ['Block', [{ line: 10, text: 'Block\ntext', style: 'block' }]],
    ]);
  });
});

// @verifies FRAG-4-01
describe('tests', () => {
  const content = source(
    'package shop_test',
    '',
    'import "testing"',
    '',
    'func helper() int { return 1 }',
    'var fixture = 1',
    '',
    '// @verifies X-1',
    'func TestTotal(t *testing.T) {}',
    'func Test(t *testing.T) {}',
    'func Testing(t *testing.T) {}',
    'func BenchmarkTotal(b *testing.B) {}',
    'func FuzzTotal(f *testing.F) {}',
    'func ExampleTotal() {}',
    'func Example_second() {}',
    'func TestMain(m *testing.M) {}',
    'func (s *Suite) TestMethod(t *testing.T) {}',
  );

  it('returns the functions that go test runs as tests, and the other fragments of the test file as its helpers', () => {
    expect(shapes(content, true).filter((f) => f.kind === 'test')).toEqual([
      { kind: 'test', name: 'TestTotal', line: 9, endLine: 9 },
      { kind: 'test', name: 'Test', line: 10, endLine: 10 },
      { kind: 'test', name: 'BenchmarkTotal', line: 12, endLine: 12 },
      { kind: 'test', name: 'FuzzTotal', line: 13, endLine: 13 },
      { kind: 'test', name: 'ExampleTotal', line: 14, endLine: 14 },
      { kind: 'test', name: 'Example_second', line: 15, endLine: 15 },
    ]);
    // the helpers are the fragments of the same file outside the tests, read as in any file
    const tests = shapes(content, true).filter((f) => f.kind === 'test');
    expect(shapes(content, true).filter((f) => f.kind !== 'test')).toEqual(shapes(content).filter((f) => !tests.some((t) => t.name === f.name && t.line === f.line && t.endLine === f.endLine)));
    expect(shapes(content, true).map((f) => f.name)).toEqual(expect.arrayContaining(['helper', 'fixture', 'Testing', 'TestMain']));
    expect(goScanner.scan(content, { test: true }).find((f) => f.kind === 'test')!.leadingComments).toEqual([{ line: 8, text: '@verifies X-1', style: 'line' }]);
  });

  it('returns the same functions as declarations when the file is not a test file', () => {
    expect(shapes(content, false).map((f) => `${f.kind} ${f.name}`)).toEqual([
      'declaration helper',
      'declaration fixture',
      'declaration TestTotal',
      'declaration Test',
      'declaration Testing',
      'declaration BenchmarkTotal',
      'declaration FuzzTotal',
      'declaration ExampleTotal',
      'declaration Example_second',
      'declaration TestMain',
      'declaration Suite.TestMethod',
    ]);
  });
});
