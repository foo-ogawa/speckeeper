/**
 * The fragments of PHP files (src/core/fragments/php.ts).
 *
 * Test design:
 *  - Question: does the scanner return, for a file that is not a test file, every outermost function, class, interface, trait, enum and
 *    const once (with its attributes), the methods of a class-like declaration as `Owner.method`, nothing for `<?php`, `namespace`, `use`,
 *    `declare` and `require`/`include`, and one statement for each run of other outermost statements (inline HTML included); for a test file
 *    only the test methods of a class that extends a TestCase; and for each fragment the comments that immediately precede it, without being
 *    misled by strings, heredocs, nowdocs, comments, attributes, `?>` and the HTML outside the PHP code?
 *  - Source: the units of the fragments of the SSOT model (PHP: outermost function, class, interface, trait, enum and const are declarations,
 *    methods are `method`; `<?php`, `namespace`, `use`, `declare`, `require`/`include` are no fragment; heredocs and nowdocs are skipped;
 *    consecutive statements without a blank line are one statement; tests are the methods of a class extending `TestCase` whose name starts
 *    with `test` or that have the `#[Test]` attribute) and the types of src/core/fragments/types.ts (the fragment starts at its first
 *    attribute; attributes between the comment and the fragment do not end the leading comments; a blank line does; `//` and `#` are `line`,
 *    `/** *\/` is `doc`, other `/* *\/` is `block`).
 *  - Method: scan short invented sources and compare the whole list of fragments (kind, name, first and last line) with the list the rules give.
 *    Each rule has a negative control: an input that the rule keeps out of the list, or a variant that a scanner without the rule would read
 *    differently.
 *  - Criterion: the lists are equal; the negative controls are absent or differ.
 */
import { describe, expect, it } from 'vitest';
import { phpScanner } from '../../../src/core/fragments/php.ts';
import type { Fragment } from '../../../src/core/fragments/types.ts';

const source = (...lines: string[]): string => lines.join('\n');
const shape = ({ kind, name, line, endLine }: Fragment) => ({ kind, name, line, endLine });
const shapes = (content: string, test = false) => phpScanner.scan(content, { test }).map(shape);
const comments = (content: string, test = false) => phpScanner.scan(content, { test }).map(({ name, leadingComments }) => ({ name, leadingComments }));
const statement = (line: number, endLine = line) => ({ kind: 'statement', name: '<statement>', line, endLine });

// @verifies FRAG-8-01
describe('declarations', () => {
  it('returns each outermost function, class, interface, trait, enum and const once, with closures and nested functions inside them', () => {
    const content = source(
      '<?php',
      'function total(array $items): int {',
      '    $add = function ($a, $b) { return $a + $b; };',
      '    function helper() {}',
      '    return array_sum($items);',
      '}',
      'function &reference() { static $x; return $x; }',
      'abstract class Cart {}',
      'interface Store {}',
      'trait Tagged {}',
      'enum Size: string { case S = "s"; }',
      'const LIMIT = 10, RATIO = 0.5;',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'total', line: 2, endLine: 6 },
      { kind: 'declaration', name: 'reference', line: 7, endLine: 7 },
      { kind: 'declaration', name: 'Cart', line: 8, endLine: 8 },
      { kind: 'declaration', name: 'Store', line: 9, endLine: 9 },
      { kind: 'declaration', name: 'Tagged', line: 10, endLine: 10 },
      { kind: 'declaration', name: 'Size', line: 11, endLine: 11 },
      { kind: 'declaration', name: 'LIMIT, RATIO', line: 12, endLine: 12 },
    ]);
    // negative control: a closure assigned to a variable and a variable are statements, not declarations
    expect(shapes(source('<?php', '$handler = function () { return 1; };', '$count = 0;'))).toEqual([statement(2, 3)]);
  });

  it('starts a declaration at its first attribute', () => {
    const content = source('<?php', '#[Attribute(', '    Attribute::TARGET_CLASS,', ')]', '#[Other]', 'final class Marker {}');
    expect(shapes(content)).toEqual([{ kind: 'declaration', name: 'Marker', line: 2, endLine: 6 }]);
  });
});

// @verifies FRAG-8-01
describe('methods', () => {
  it('returns the methods of classes, interfaces, traits and enums as Owner.method, with properties and constants in the owner', () => {
    const content = source(
      '<?php',
      'class Shop extends Base implements Store {',
      '    use Tagged { label as protected tag; }',
      '    public const CURRENCY = "JPY";',
      '    private array $items = [];',
      '    public function __construct() {',
      '        $this->items = [new class { public function inner() {} }];',
      '    }',
      '    #[Pure]',
      '    public static function size(): int { return 0; }',
      '    abstract protected function &load();',
      '}',
      'interface Store { public function find(int $id); }',
      'enum Size { case S; public function label(): string { return "s"; } }',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'Shop', line: 2, endLine: 12 },
      { kind: 'method', name: 'Shop.__construct', line: 6, endLine: 8 },
      { kind: 'method', name: 'Shop.size', line: 9, endLine: 10 },
      { kind: 'method', name: 'Shop.load', line: 11, endLine: 11 },
      { kind: 'declaration', name: 'Store', line: 13, endLine: 13 },
      { kind: 'method', name: 'Store.find', line: 13, endLine: 13 },
      { kind: 'declaration', name: 'Size', line: 14, endLine: 14 },
      { kind: 'method', name: 'Size.label', line: 14, endLine: 14 },
    ]);
    // negative control: the method of an anonymous class is not a method of the outer class
    expect(shapes(content).map((f) => f.name)).not.toContain('Shop.inner');
  });
});

// @verifies FRAG-8-01
describe('what is no fragment', () => {
  it('returns nothing for <?php, namespace, use, declare, require and include, and reads a braced namespace as outermost', () => {
    const content = source(
      '<?php',
      'declare(strict_types=1);',
      'namespace Shop;',
      'use Shop\\Model\\Item;',
      'use function Shop\\helper;',
      'use Shop\\{Cart, Store};',
      'require_once __DIR__ . "/boot.php";',
      'include "extra.php";',
      'namespace Other {',
      '    function inside() {}',
      '}',
    );
    expect(shapes(content)).toEqual([{ kind: 'declaration', name: 'inside', line: 10, endLine: 10 }]);
    // negative control: a function in the block of an if is part of the if statement
    expect(shapes(source('<?php', 'if (!function_exists("inside")) {', '    function inside() {}', '}'))).toEqual([statement(2, 4)]);
  });
});

// @verifies FRAG-8-01
describe('statements', () => {
  it('makes one statement of a run of statements without a blank line, with the clauses of an if and a try', () => {
    const content = source(
      '<?php',
      '$a = 1;',
      'echo $a;',
      '',
      'if ($a) {',
      '    run();',
      '}',
      '',
      'else {',
      '    stop();',
      '}',
      'try { go(); } catch (Error $e) {} finally {}',
    );
    expect(shapes(content)).toEqual([statement(2, 3), statement(5, 12)]);
  });

  it('starts a new statement at a comment and at a declaration, and reads the alternative syntax up to its end keyword', () => {
    const content = source(
      '<?php',
      'setup();',
      '// @implements X-1',
      'start();',
      'function f() {}',
      'stop();',
      '',
      'if ($debug):',
      '    function dump() {}',
      '    dump();',
      'endif;',
    );
    expect(shapes(content)).toEqual([
      statement(2),
      statement(4),
      { kind: 'declaration', name: 'f', line: 5, endLine: 5 },
      statement(6),
      statement(8, 11),
    ]);
  });
});

// @verifies FRAG-8-01
describe('leading comments', () => {
  it('returns the comments right before a fragment, also across its attributes, with their styles and without their markers', () => {
    const content = source(
      '<?php',
      '/**',
      ' * The cart.',
      ' */',
      '// @implements A-1',
      '# second',
      '/* block */',
      '#[Entity]',
      '// between',
      'class Cart {}',
    );
    expect(comments(content)).toEqual([
      {
        name: 'Cart',
        leadingComments: [
          { line: 2, text: 'The cart.', style: 'doc' },
          { line: 5, text: '@implements A-1', style: 'line' },
          { line: 6, text: 'second', style: 'line' },
          { line: 7, text: 'block', style: 'block' },
          { line: 9, text: 'between', style: 'line' },
        ],
      },
    ]);
  });

  it('ends the leading comments at a blank line and does not take the comment on the line of earlier code', () => {
    const content = source('<?php', '// far away', '', 'function f() {} // after f', 'function g() {}', 'class C {', '    // @implements M-1', '    public function m() {}', '}');
    expect(comments(content)).toEqual([
      { name: 'f', leadingComments: [] },
      { name: 'g', leadingComments: [] },
      { name: 'C', leadingComments: [] },
      { name: 'C.m', leadingComments: [{ line: 7, text: '@implements M-1', style: 'line' }] },
    ]);
  });
});

// @verifies FRAG-8-01
describe('lexing', () => {
  it('is not misled by function, braces and comment markers inside strings, heredocs and nowdocs', () => {
    const content = source(
      '<?php',
      "$a = 'function fake() { // \\' }';",
      '$b = "function fake() { {$map["}"]} ${name} # }";',
      '$c = <<<SQL',
      '    SELECT "}" -- function fake() {',
      '      SQL_NOT_END',
      '    SQL;',
      "$d = <<<'RAW'",
      '  } {$not} function fake() {',
      '  RAW;',
      '$e = `ls {`;',
      '',
      'function real() {}',
    );
    expect(shapes(content)).toEqual([statement(2, 11), { kind: 'declaration', name: 'real', line: 13, endLine: 13 }]);
  });

  it('reads #[ as an attribute and # as a comment', () => {
    expect(shapes(source('<?php', '#[Pure] function a() {}', '# function b() {}'))).toEqual([{ kind: 'declaration', name: 'a', line: 2, endLine: 2 }]);
  });
});

// @verifies FRAG-8-01
describe('?> and HTML', () => {
  it('ends a statement at ?>, returns HTML as a statement and reads the PHP code after the next <?php', () => {
    const content = source(
      '<html><?php',
      '$title = "x" ?>',
      '<h1>function fake() {</h1>',
      '<?php // a comment ends at ?> <p>more</p>',
      '<?php function real() {} ?>',
      '<?= $title ?>',
    );
    expect(shapes(content)).toEqual([
      statement(1),
      statement(2),
      statement(3),
      statement(4),
      { kind: 'declaration', name: 'real', line: 5, endLine: 5 },
      statement(6),
    ]);
    // negative control: HTML that is only white space is no fragment
    expect(shapes(source('<?php', 'function real() {}', '?>', '', '  '))).toEqual([{ kind: 'declaration', name: 'real', line: 2, endLine: 2 }]);
  });
});

// @verifies FRAG-8-01
describe('tests', () => {
  it('returns the test methods of a class that extends a TestCase as tests in a test file, and its other fragments as its helpers', () => {
    const content = source(
      '<?php',
      'use PHPUnit\\Framework\\TestCase;',
      'use PHPUnit\\Framework\\Attributes\\Test;',
      'function helper() {}',
      'final class CartTest extends TestCase {',
      '    private function make() {}',
      '    // @verifies A-1',
      '    public function testTotal(): void {}',
      '    #[Test, Group("slow")]',
      '    public function addsItems(): void {}',
      '}',
      'class StoreTest extends \\PHPUnit\\Framework\\TestCase { public function testFind() {} }',
      'class Plain { public function testNothing() {} }',
    );
    expect(shapes(content, true).filter((f) => f.kind === 'test')).toEqual([
      { kind: 'test', name: 'CartTest.testTotal', line: 8, endLine: 8 },
      { kind: 'test', name: 'CartTest.addsItems', line: 9, endLine: 10 },
      { kind: 'test', name: 'StoreTest.testFind', line: 12, endLine: 12 },
    ]);
    // the helpers are the fragments of the same file outside the tests, read as in any file
    const tests = shapes(content, true).filter((f) => f.kind === 'test');
    expect(shapes(content, true).filter((f) => f.kind !== 'test')).toEqual(shapes(content).filter((f) => !tests.some((t) => t.name === f.name && t.line === f.line && t.endLine === f.endLine)));
    expect(tests.length).toBeLessThan(shapes(content, true).length);
    expect(comments(content, true).find((f) => f.name === 'CartTest.testTotal')!.leadingComments).toEqual([{ line: 7, text: '@verifies A-1', style: 'line' }]);
    // negative control: the same file read as a source that is not a test file has no test fragments
    expect(shapes(content).filter((f) => f.kind === 'test')).toEqual([]);
  });
});
