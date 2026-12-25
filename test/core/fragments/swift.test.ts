/**
 * The fragments of Swift files (src/core/fragments/swift.ts).
 *
 * Test design:
 *  - Question: does the scanner return, for a file that is not a test file, its outermost declarations, the func, init, deinit and subscript of
 *    its types and extensions as methods named `Owner.name`, nothing for imports, and its runs of outermost statements; for a test file only the
 *    `func test…` of XCTestCase classes and the `@Test` functions; and for each fragment the comments that immediately precede it, without being
 *    misled by strings (multi-line, raw, with interpolations), nested block comments, attributes on their own lines and lines that continue?
 *  - Source: the units of the fragments of the SSOT model (Swift: the outermost func, class, struct, enum, protocol, extension, actor, let, var,
 *    typealias are declarations; the func, init, subscript of a type or extension are methods; imports are not fragments; consecutive
 *    statements without a blank line are one statement; tests are the `func test*` of a class that inherits XCTestCase and the functions with
 *    `@Test`) and the types of src/core/fragments/types.ts (the first line of a fragment is its first attribute line; `///` and `/** *\/` are
 *    `doc`, `//` is `line`, other `/* *\/` is `block`; a blank line ends the leading comments).
 *  - Method: scan short invented sources and compare the whole list of fragments (kind, name, first and last line) with the list the rules give.
 *    Each rule has a negative control: an input that the rule keeps out of the list, or a variant that a scanner without the rule would read
 *    differently.
 *  - Criterion: the lists are equal; the negative controls are absent or differ.
 */
import { describe, expect, it } from 'vitest';
import { swiftScanner } from '../../../src/core/fragments/swift.ts';
import type { Fragment } from '../../../src/core/fragments/types.ts';

const source = (...lines: string[]): string => lines.join('\n');
const shape = ({ kind, name, line, endLine }: Fragment) => ({ kind, name, line, endLine });
const shapes = (content: string, test = false) => swiftScanner.scan(content, { test }).map(shape);

// @verifies FRAG-9-01
describe('declarations and statements', () => {
  it('returns each outermost declaration once and nothing for imports', () => {
    const content = source(
      'import Foundation',
      '@testable import Shop',
      'public func total(_ items: [Int]) -> Int {',
      '  func add(_ a: Int, _ b: Int) -> Int { a + b }',
      '  return items.reduce(0, add)',
      '}',
      'final class Cart {}',
      'struct Point<T> { var x: T }',
      'enum Mode { case on, off }',
      'protocol Store {}',
      'extension Cart.Item: Equatable {}',
      'actor Counter {}',
      'let limit = 10',
      'var (low, high) = (1, 2)',
      'typealias Price = Int',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'total', line: 3, endLine: 6 },
      { kind: 'declaration', name: 'Cart', line: 7, endLine: 7 },
      { kind: 'declaration', name: 'Point', line: 8, endLine: 8 },
      { kind: 'declaration', name: 'Mode', line: 9, endLine: 9 },
      { kind: 'declaration', name: 'Store', line: 10, endLine: 10 },
      { kind: 'declaration', name: 'Cart.Item', line: 11, endLine: 11 },
      { kind: 'declaration', name: 'Counter', line: 12, endLine: 12 },
      { kind: 'declaration', name: 'limit', line: 13, endLine: 13 },
      { kind: 'declaration', name: 'low, high', line: 14, endLine: 14 },
      { kind: 'declaration', name: 'Price', line: 15, endLine: 15 },
    ]);
  });

  it('joins outermost statements into one statement until a blank line or a declaration', () => {
    const content = source(
      'print("start")',
      'if CommandLine.arguments.count > 1 {',
      '  print("args")',
      '} else {',
      '  print("none")',
      '}',
      '',
      'run()',
      'let done = true',
      'exit(0); print("never")',
    );
    expect(shapes(content)).toEqual([
      { kind: 'statement', name: '<statement>', line: 1, endLine: 6 },
      { kind: 'statement', name: '<statement>', line: 8, endLine: 8 },
      { kind: 'declaration', name: 'done', line: 9, endLine: 9 },
      { kind: 'statement', name: '<statement>', line: 10, endLine: 10 },
    ]);
  });

  it('continues an item over lines joined by an operator, a member access or a header before its body', () => {
    const content = source(
      'let names = items',
      '  .map { $0.name }',
      '  .sorted()',
      'let sum = 1 +',
      '  2',
      'func long(',
      '  a: Int',
      ') -> Int',
      '  where Int: Equatable',
      '{',
      '  a',
      '}',
      'let optional: Int?',
      'print(optional)',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'names', line: 1, endLine: 3 },
      { kind: 'declaration', name: 'sum', line: 4, endLine: 5 },
      { kind: 'declaration', name: 'long', line: 6, endLine: 12 },
      // negative control: a postfix `?` ends its line, so the next line is a statement of its own
      { kind: 'declaration', name: 'optional', line: 13, endLine: 13 },
      { kind: 'statement', name: '<statement>', line: 14, endLine: 14 },
    ]);
  });
});

// @verifies FRAG-9-01
describe('methods', () => {
  it('returns the func, init, deinit and subscript of types and extensions as Owner.name, and not their properties or cases', () => {
    const content = source(
      'class Cart {',
      '  var items: [Int] = []',
      '  init(items: [Int]) { self.items = items }',
      '  convenience init?() { nil }',
      '  deinit {}',
      '  subscript(i: Int) -> Int { items[i] }',
      '  class func make() -> Cart { Cart(items: []) }',
      '  var count: Int {',
      '    func inside() {}',
      '    return items.count',
      '  }',
      '  struct Line {',
      '    func price() -> Int { 0 }',
      '  }',
      '  static func == (l: Cart, r: Cart) -> Bool { true }',
      '}',
      'enum Mode {',
      '  case on, off',
      '  mutating func toggle() {}',
      '}',
      'protocol Store {',
      '  func load() -> Int',
      '  func save(_ v: Int)',
      '}',
      'extension Cart: Store {',
      '  func load() -> Int { 1 }',
      '}',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'Cart', line: 1, endLine: 16 },
      { kind: 'method', name: 'Cart.init', line: 3, endLine: 3 },
      { kind: 'method', name: 'Cart.init', line: 4, endLine: 4 },
      { kind: 'method', name: 'Cart.deinit', line: 5, endLine: 5 },
      { kind: 'method', name: 'Cart.subscript', line: 6, endLine: 6 },
      { kind: 'method', name: 'Cart.make', line: 7, endLine: 7 },
      { kind: 'method', name: 'Cart.Line.price', line: 13, endLine: 13 },
      { kind: 'method', name: 'Cart.==', line: 15, endLine: 15 },
      { kind: 'declaration', name: 'Mode', line: 17, endLine: 20 },
      { kind: 'method', name: 'Mode.toggle', line: 19, endLine: 19 },
      { kind: 'declaration', name: 'Store', line: 21, endLine: 24 },
      { kind: 'method', name: 'Store.load', line: 22, endLine: 22 },
      { kind: 'method', name: 'Store.save', line: 23, endLine: 23 },
      { kind: 'declaration', name: 'Cart', line: 25, endLine: 27 },
      { kind: 'method', name: 'Cart.load', line: 26, endLine: 26 },
    ]);
  });

  it('starts a fragment at its first attribute line and counts the items inside #if as the items outside', () => {
    const content = source(
      'struct View {',
      '  @available(macOS 13, *)',
      '  @MainActor',
      '  public func draw() {}',
      '#if DEBUG',
      '  func debug() {}',
      '#else',
      '  func release() {}',
      '#endif',
      '}',
      '#if os(macOS)',
      '@main',
      'struct App {}',
      '#endif',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'View', line: 1, endLine: 10 },
      { kind: 'method', name: 'View.draw', line: 2, endLine: 4 },
      { kind: 'method', name: 'View.debug', line: 6, endLine: 6 },
      { kind: 'method', name: 'View.release', line: 8, endLine: 8 },
      { kind: 'declaration', name: 'App', line: 12, endLine: 13 },
    ]);
  });
});

// @verifies FRAG-9-01
describe('strings and comments', () => {
  it('is not misled by func and braces inside multi-line, raw and interpolated strings and nested block comments', () => {
    const content = source(
      'let text = """',
      '  func fake() {',
      '  } \\(value.map { "}" })',
      '  """',
      'let raw = #"a "quoted" } \\( not interpolation"#',
      'let pattern = #/ \\} func /#',
      '/* outer /* inner */ func notReal() { */',
      'func real() -> String { "}\\("{")" }',
      'let tail = 1',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'text', line: 1, endLine: 4 },
      { kind: 'declaration', name: 'raw', line: 5, endLine: 5 },
      { kind: 'declaration', name: 'pattern', line: 6, endLine: 6 },
      { kind: 'declaration', name: 'real', line: 8, endLine: 8 },
      { kind: 'declaration', name: 'tail', line: 9, endLine: 9 },
    ]);
  });
});

// @verifies FRAG-9-01
describe('leading comments', () => {
  it('returns the run of comments right before a fragment and its attributes, with the doc and line styles', () => {
    const content = source(
      '// far away',
      '',
      '/// Totals.',
      '// @implements X-1',
      '@inlinable',
      'func total() {}',
      'let a = 1 // trails a',
      'let b = 2',
      'class Cart {',
      '  /** Adds. */',
      '  func add() {}',
      '  /* plain */',
      '  func drop() {}',
      '}',
    );
    expect(swiftScanner.scan(content, { test: false }).map((f) => [f.name, f.line, f.leadingComments])).toEqual([
      [
        'total',
        5,
        [
          { line: 3, text: 'Totals.', style: 'doc' },
          { line: 4, text: '@implements X-1', style: 'line' },
        ],
      ],
      ['a', 7, []],
      ['b', 8, []],
      ['Cart', 9, []],
      ['Cart.add', 11, [{ line: 10, text: 'Adds.', style: 'doc' }]],
      ['Cart.drop', 13, [{ line: 12, text: 'plain', style: 'block' }]],
    ]);
  });
});

// @verifies FRAG-9-01
describe('tests', () => {
  const content = source(
    'import XCTest',
    'import Testing',
    '',
    'func helper() -> Int { 1 }',
    'final class CartTests: XCTestCase {',
    '  override func setUp() {}',
    '  // @verifies X-1',
    '  func testAdds() {}',
    '  func makeCart() {}',
    '}',
    'extension CartTests {',
    '  func testDrops() {}',
    '}',
    'class Plain {',
    '  func testNotATest() {}',
    '}',
    '@Test("totals") func totals() {}',
    'struct Suite {',
    '  @Test func inSuite() {}',
    '}',
  );

  it('returns the test methods of XCTestCase classes and their extensions and the @Test functions as tests, and the other fragments as helpers', () => {
    const fragments = shapes(content, true);
    const tests = fragments.filter((f) => f.kind === 'test');
    expect(tests).toEqual([
      { kind: 'test', name: 'CartTests.testAdds', line: 8, endLine: 8 },
      { kind: 'test', name: 'CartTests.testDrops', line: 12, endLine: 12 },
      { kind: 'test', name: 'totals', line: 17, endLine: 17 },
      { kind: 'test', name: 'Suite.inSuite', line: 19, endLine: 19 },
    ]);
    // the helpers are the fragments of the same file outside the tests, read as in any file
    expect(fragments.filter((f) => f.kind !== 'test')).toEqual(shapes(content, false).filter((f) => !tests.some((t) => t.name === f.name && t.line === f.line && t.endLine === f.endLine)));
    expect(fragments.map((f) => f.name)).toContain('CartTests.makeCart');
    expect(swiftScanner.scan(content, { test: true }).find((f) => f.kind === 'test')!.leadingComments).toEqual([{ line: 7, text: '@verifies X-1', style: 'line' }]);
  });

  it('returns the same functions as declarations and methods when the file is not a test file', () => {
    expect(shapes(content, false).map((f) => `${f.kind} ${f.name}`)).toEqual([
      'declaration helper',
      'declaration CartTests',
      'method CartTests.setUp',
      'method CartTests.testAdds',
      'method CartTests.makeCart',
      'declaration CartTests',
      'method CartTests.testDrops',
      'declaration Plain',
      'method Plain.testNotATest',
      'declaration totals',
      'declaration Suite',
      'method Suite.inSuite',
    ]);
  });
});
