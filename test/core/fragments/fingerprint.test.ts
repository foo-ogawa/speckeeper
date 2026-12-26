/**
 * The fingerprints of the fragments (`CodeTokens` and `withFingerprints` of src/core/fragments/common.ts, with the tokens of each reader).
 *
 * Test design:
 *  - Question 1: is the fingerprint of a fragment the same after a change of its layout, its line breaks or its comments (also of its annotation)
 *    only? Source: the requirement that a fingerprint tells a change of the content of a block (FR-015-01, FR-017-02), and the design of the
 *    tokens (FINGERPRINT-1: without comments and white space). Method: for each language the same code written in other ways.
 *  - Question 2: is it another after a change of one token, of white space inside a text (a string, a template, a here-document, the HTML of PHP, the text
 *    of JSX, a regular expression), and of the layout that has a meaning (the indentation of Python, the line breaks of Go, shell, TypeScript and
 *    Swift that end a statement, the line of a directive of C)? Method: one such change each; and, for every token of an example that is no
 *    bracket and no separator, another token of the same kind in its place, chosen at random from a fixed seed.
 *  - Question 3: are tokens apart that only their white space tells: `a b` and `ab`, `a - -b` and `a --b`? Method: both in each language. In Python and Rust
 *    `--` is no operator, so the two are the same tokens there: the case is another pair.
 *  - Question 5: are two ways to write one code the same (a `;` and a line break, the separators of a type, the case of a reserved word), and are the comments that a
 *    tool obeys part of the code (`//go:…`, the annotations of PHPUnit, the `#!` line)? Source: FINGERPRINT-1 and FINGERPRINT-6. Method: pairs of both kinds. Negative
 *    controls: a comment of the same place that no tool obeys, and the same annotation in a file of no test.
 *  - Question 4: does a change of a method leave the fingerprint of its class, and a change of the class that of its method? Source: FR-012-02.
 *  - Criterion: the fingerprints are equal, or differ, as asked; each kind of case is also the negative control of the other.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { prepareFragmentScanners, scanFile, wholeFileFingerprint } from '../../../src/core/fragments/index.ts';

beforeAll(() => prepareFragmentScanners(['ts']));

const scan = (path: string, content: string, test = false) => scanFile(path, content, { test })!;
/** The fingerprint of the first fragment, or of the one named `name` */
const print = (path: string, content: string, name?: string): string => {
  const { fragments } = scan(path, content);
  const found = name === undefined ? fragments[0] : fragments.find((fragment) => fragment.name === name);
  expect(found?.fingerprint?.(), content).toMatch(/^sha256:[0-9a-f]{64}$/);
  return found!.fingerprint!();
};

interface Language {
  path: string;
  /** The code that the others are compared with */
  code: string;
  /** What is the same code */
  same: Record<string, string>;
  /** What is other code */
  other: Record<string, string>;
  /** Pairs of other tokens, of the same characters but for white space */
  apart: [string, string][];
  /** An example with a space between all tokens, each of which takes the place of another in turn */
  tokens: string;
}

const LANGUAGES: Record<string, Language> = {
  ts: {
    path: 'a.ts',
    code: 'export function total(a: number, b: string) {\n  const c = `x ${a}  y`;\n  return a - b.replace(/a b/g, "c d");\n}\n',
    same: {
      'the layout': 'export function total( a : number,b:string )\n{\n\n\tconst c=`x ${ a }  y`\n    return a-b.replace( /a b/g ,\n "c d" )\n}\n',
      'comments': '// @implements X\n/** Doc. */\nexport function /* a */ total(a: number, b: string) { // b\n  const c = `x ${a /* c */}  y`; /* d\n */ return a - b.replace(/a b/g, "c d"); }\n',
      'the line endings': 'export function total(a: number, b: string) {\r\n  const c = `x ${a}  y`;\r\n  return a - b.replace(/a b/g, "c d");\r\n}\r\n',
    },
    other: {
      'a name': 'export function total(a: number, b: string) {\n  const c = `x ${b}  y`;\n  return a - b.replace(/a b/g, "c d");\n}\n',
      'white space in a string': 'export function total(a: number, b: string) {\n  const c = `x ${a}  y`;\n  return a - b.replace(/a b/g, "c  d");\n}\n',
      'white space in a template': 'export function total(a: number, b: string) {\n  const c = `x ${a} y`;\n  return a - b.replace(/a b/g, "c d");\n}\n',
      'white space in a regular expression': 'export function total(a: number, b: string) {\n  const c = `x ${a}  y`;\n  return a - b.replace(/a  b/g, "c d");\n}\n',
      'a line break that ends a statement': 'export function total(a: number, b: string) {\n  const c = `x ${a}  y`;\n  return\n  a - b.replace(/a b/g, "c d");\n}\n',
    },
    apart: [['f(a+ ++b);', 'f(a++ +b);'], ['typeof a;', 'typeofa;'], ['a\n++b', 'a++\nb']],
    tokens: 'function f ( a , b ) { const c = a + 1 ; if ( c === b ) return "x y" ; return a / b ; }',
  },
  go: {
    path: 'a.go',
    code: 'func Total(a int) string {\n\tx := a - 1\n\treturn fmt.Sprint(x, "a b", `c d`)\n}\n',
    same: {
      'the layout': 'func Total( a int )string{\n\n    x:=a-1; return fmt.Sprint( x,"a b",\n`c d` ) }\n',
      'comments': '// @implements X\n// Doc\nfunc Total(a int /* b */) string { // c\n\tx := a - 1 // d\n\n\t// e\n\treturn fmt.Sprint(x, "a b", `c d`)\n}\n',
      'the line endings': 'func Total(a int) string {\r\n\tx := a - 1\r\n\treturn fmt.Sprint(x, "a b", `c d`)\r\n}\r\n',
    },
    other: {
      'a name': 'func Total(a int) string {\n\tx := b - 1\n\treturn fmt.Sprint(x, "a b", `c d`)\n}\n',
      'white space in a string': 'func Total(a int) string {\n\tx := a - 1\n\treturn fmt.Sprint(x, "a  b", `c d`)\n}\n',
      'white space in a raw string': 'func Total(a int) string {\n\tx := a - 1\n\treturn fmt.Sprint(x, "a b", `c  d`)\n}\n',
      'a line break that ends a statement': 'func Total(a int) string {\n\tx := a - 1\n\treturn\n\tfmt.Sprint(x, "a b", `c d`)\n}\n',
      'a line break that ends none': 'func Total(a int) string {\n\tx := a\n\t- 1\n\treturn fmt.Sprint(x, "a b", `c d`)\n}\n',
    },
    apart: [['var x = a - -b', 'var x = a --b'], ['var x = a && b', 'var x = a & &b'], ['var x = a < -b', 'var x = a <-b'], ['var a b', 'var ab']],
    tokens: 'func f ( a int ) int { b := a + 1 ; if b == a { return "x y" } ; return a / b }',
  },
  rust: {
    path: 'a.rs',
    code: '#[inline]\nfn total<\'a>(a: &\'a str) -> u8 {\n    let c = r#"x  y"#;\n    a.len() - 1 && b(\' \', "c d")\n}\n',
    same: {
      'the layout': '#[ inline ] fn total< \'a >( a:&\'a str )->u8\n{ let c=r#"x  y"#; a.len()-1&&b(\' \',\n"c d") }\n',
      'comments': '// @implements X\n/// Doc\n#[inline]\n// a\nfn total<\'a>(a: &\'a str) -> u8 { /* b /* c */ */\n    let c = r#"x  y"#; // d\n    a.len() - 1 && b(\' \', "c d")\n}\n',
    },
    other: {
      'a name': '#[inline]\nfn total<\'a>(a: &\'a str) -> u8 {\n    let d = r#"x  y"#;\n    a.len() - 1 && b(\' \', "c d")\n}\n',
      'an attribute': '#[cold]\nfn total<\'a>(a: &\'a str) -> u8 {\n    let c = r#"x  y"#;\n    a.len() - 1 && b(\' \', "c d")\n}\n',
      'white space in a string': '#[inline]\nfn total<\'a>(a: &\'a str) -> u8 {\n    let c = r#"x  y"#;\n    a.len() - 1 && b(\' \', "c  d")\n}\n',
      'white space in a raw string': '#[inline]\nfn total<\'a>(a: &\'a str) -> u8 {\n    let c = r#"x y"#;\n    a.len() - 1 && b(\' \', "c d")\n}\n',
    },
    apart: [['const X: u8 = a && b;', 'const X: u8 = a & &b;'], ['const X: u8 = a < -b;', 'const X: u8 = a <-b;'], ['fn a() { mut b }', 'fn a() { mutb }']],
    tokens: 'fn f ( a : u8 ) -> u8 { let b = a + 1 ; if b == a { return "x y" ; } a / b }',
  },
  shell: {
    path: 'a.sh',
    code: 'total() {\n  local x="a  b" y=(1 2)\n  if [ "$1" = c ]; then\n    echo "$x" $(date +%s | cat) >out 2>&1\n  fi\n  cat <<END\n  d  e\nEND\n}\n',
    same: {
      'the layout': 'total ()\n{\n\n  local   x="a  b" y=( 1\n 2 );if [ "$1" = c ]\n  then echo "$x" \\\n  $( date  +%s |\n cat ) > out 2>&1; fi\n  cat << END\n  d  e\nEND\n}\n',
      'comments': '# @implements X\ntotal() { # a\n  # b\n  local x="a  b" y=(1 # c\n 2)\n  if [ "$1" = c ]; then # d\n    echo "$x" $(date +%s | cat # e\n ) >out 2>&1\n  fi\n  cat <<END\n  d  e\nEND\n}\n',
    },
    other: {
      'a word': 'total() {\n  local x="a  b" y=(1 2)\n  if [ "$1" = d ]; then\n    echo "$x" $(date +%s | cat) >out 2>&1\n  fi\n  cat <<END\n  d  e\nEND\n}\n',
      'white space in a string': 'total() {\n  local x="a b" y=(1 2)\n  if [ "$1" = c ]; then\n    echo "$x" $(date +%s | cat) >out 2>&1\n  fi\n  cat <<END\n  d  e\nEND\n}\n',
      'white space in a here-document': 'total() {\n  local x="a  b" y=(1 2)\n  if [ "$1" = c ]; then\n    echo "$x" $(date +%s | cat) >out 2>&1\n  fi\n  cat <<END\n d  e\nEND\n}\n',
      'a line break that ends a command': 'total() {\n  local x="a  b" y=(1 2)\n  if [ "$1" = c ]; then\n    echo "$x"\n $(date +%s | cat) >out 2>&1\n  fi\n  cat <<END\n  d  e\nEND\n}\n',
      'a command in a substitution': 'total() {\n  local x="a  b" y=(1 2)\n  if [ "$1" = c ]; then\n    echo "$x" $(date +%d | cat) >out 2>&1\n  fi\n  cat <<END\n  d  e\nEND\n}\n',
    },
    apart: [
      ['echo a b', 'echo ab'], ['echo a\nb', 'echo a b'], ['echo a$(b)c', 'echo a $(b) c'], ['echo $(b)c', 'echo $(b) c'], ['echo 2>&1', 'echo 2 >&1'],
      ['x=1\nb', 'x=1 b'], ['echo then\nb', 'echo then b'], ['a & b', 'a && b'], ['x=(a)', 'x= (a)'],
    ],
    tokens: 'f() { echo a "b c" ; if test $x = 1 ; then cat d > e ; fi ; }',
  },
  python: {
    path: 'a.py',
    code: '@cached\ndef total(a, b):\n    """Doc  string"""\n    if a:\n        c = f"x  {a}"\n        d = a - -b\n    return [c, d]\n',
    same: {
      'the layout': '@ cached\ndef total( a,b ) :\n\n  """Doc  string"""\n  if a:\n       c=f"x  {a}"\n\n       d=a \\\n  - - b\n  return [\n c,\nd]\n',
      'comments': '# @implements X\n@cached\n# a\ndef total(a, b):  # b\n    """Doc  string"""\n  # c\n    if a:\n# d\n        c = f"x  {a}"\n        d = a - -b\n        # e\n    return [c,  # f\n      d]\n',
      'the line endings': '@cached\r\ndef total(a, b):\r\n    """Doc  string"""\r\n    if a:\r\n        c = f"x  {a}"\r\n        d = a - -b\r\n    return [c, d]\r\n',
    },
    other: {
      'a name': '@cached\ndef total(a, b):\n    """Doc  string"""\n    if b:\n        c = f"x  {a}"\n        d = a - -b\n    return [c, d]\n',
      'the indentation': '@cached\ndef total(a, b):\n    """Doc  string"""\n    if a:\n        c = f"x  {a}"\n    d = a - -b\n    return [c, d]\n',
      'the indentation of the last line': '@cached\ndef total(a, b):\n    """Doc  string"""\n    if a:\n        c = f"x  {a}"\n        d = a - -b\n        return [c, d]\n',
      'white space in a string': '@cached\ndef total(a, b):\n    """Doc  string"""\n    if a:\n        c = f"x {a}"\n        d = a - -b\n    return [c, d]\n',
      'a line break that ends a statement': '@cached\ndef total(a, b):\n    """Doc  string"""\n    if a:\n        c = f"x  {a}"\n        d = a\n        - -b\n    return [c, d]\n',
    },
    apart: [['x = a * * b', 'x = a ** b'], ['x = not a', 'x = nota'], ['x = a < = b', 'x = a <= b']],
    tokens: 'def f ( a , b ) : return a + 1 if a == b else "x y" . join ( b )',
  },
  php: {
    path: 'a.php',
    code: '<?php\nfunction total($a) {\n    $c = "x  $a";\n    echo $a - 1, <<<END\n  d  e\n  END;\n    ?>\n  <b> f </b>\n<?php\n    return $a?->b;\n}\n',
    same: {
      'the layout': '<?php\nfunction total( $a )\n{ $c="x  $a";echo $a-1 ,\n<<<END\n  d  e\n  END; ?>\n  <b> f </b>\n<?php return $a ?->b ; }\n',
      'comments': '<?php\n// @implements X\n/** Doc */\nfunction total($a) { # a\n    $c = "x  $a"; // b\n    echo $a - 1, /* c */ <<<END\n  d  e\n  END;\n    ?>\n  <b> f </b>\n<?php\n    return $a?->b;\n}\n',
    },
    other: {
      'a name': '<?php\nfunction total($a) {\n    $d = "x  $a";\n    echo $a - 1, <<<END\n  d  e\n  END;\n    ?>\n  <b> f </b>\n<?php\n    return $a?->b;\n}\n',
      'white space in a string': '<?php\nfunction total($a) {\n    $c = "x $a";\n    echo $a - 1, <<<END\n  d  e\n  END;\n    ?>\n  <b> f </b>\n<?php\n    return $a?->b;\n}\n',
      'white space in a heredoc': '<?php\nfunction total($a) {\n    $c = "x  $a";\n    echo $a - 1, <<<END\n  d e\n  END;\n    ?>\n  <b> f </b>\n<?php\n    return $a?->b;\n}\n',
      'white space in the HTML': '<?php\nfunction total($a) {\n    $c = "x  $a";\n    echo $a - 1, <<<END\n  d  e\n  END;\n    ?>\n<b> f </b>\n<?php\n    return $a?->b;\n}\n',
    },
    apart: [['<?php f($a - -$b);', '<?php f($a --$b);'], ['<?php f($a && $b);', '<?php f($a & &$b);'], ['<?php return a;', '<?php returna;'], ['<?php function f() { ?> <?php }', '<?php function f() { ?><?php }']],
    tokens: '<?php function f ( $a , $b ) { $c = $a + 1 ; if ( $c === $b ) return "x y" ; return $a / $b ; }',
  },
  swift: {
    path: 'a.swift',
    code: 'func total(_ a: Int?) -> Array<Int> {\n    let c = "x  \\(a)" + b(-1)\n    #if DEBUG\n    print(a!, /c d/)\n    #endif\n    return [a!.d]\n}\n',
    same: {
      'the layout': 'func total( _ a:Int? )->Array<Int>\n{\n  let c="x  \\(a)"+b( -1 )\n #if  DEBUG\n  print( a!,/c d/\n)\n#endif\n\n  return [ a!\n   .d ]\n}\n',
      'comments': '// @implements X\n/// Doc\nfunc total(_ a: Int?) -> Array<Int> { // a\n    let c = "x  \\(a)" + b(-1) /* b /* c */ */\n    #if DEBUG // d\n    print(a!, /c d/)\n    #endif\n    return [a!.d]\n}\n',
    },
    other: {
      'a name': 'func total(_ a: Int?) -> Array<Int> {\n    let e = "x  \\(a)" + b(-1)\n    #if DEBUG\n    print(a!, /c d/)\n    #endif\n    return [a!.d]\n}\n',
      'a condition of the build': 'func total(_ a: Int?) -> Array<Int> {\n    let c = "x  \\(a)" + b(-1)\n    #if RELEASE\n    print(a!, /c d/)\n    #endif\n    return [a!.d]\n}\n',
      'white space in a string': 'func total(_ a: Int?) -> Array<Int> {\n    let c = "x \\(a)" + b(-1)\n    #if DEBUG\n    print(a!, /c d/)\n    #endif\n    return [a!.d]\n}\n',
      'white space in a regular expression': 'func total(_ a: Int?) -> Array<Int> {\n    let c = "x  \\(a)" + b(-1)\n    #if DEBUG\n    print(a!, /c  d/)\n    #endif\n    return [a!.d]\n}\n',
    },
    apart: [
      ['func f() {\n  let x = a - b\n}', 'func f() {\n  let x = a\n  -b\n}'], ['func f() {\n  a(b)\n}', 'func f() {\n  a\n  (b)\n}'],
      ['func f() { x(a - -b) }', 'func f() { x(a --b) }'], ['func f() { return a }', 'func f() { returna }'],
    ],
    tokens: 'func f ( a : Int ) -> Int { let b = a + 1 ; if b == a { return "x y" } ; return a / b }',
  },
  c: {
    path: 'a.c',
    code: 'static int total(int a, char *b) {\n#ifdef DEBUG\n    puts("x  y");\n#endif\n    int c = a - 1;\n    return c >= *b ? \' \' : a->d;\n}\n',
    same: {
      'the layout': 'static int\ntotal( int a,char*b )\n{\n  #  ifdef   DEBUG\n  puts( "x  y" );\n# \\\n endif\n  int c=a-1; return c>=*b?\' \':a -> d;\n}\n',
      'comments': '// @implements X\n/** Doc */\nstatic int total(int a, /* a */ char *b) { // b\n#ifdef DEBUG // c\n    puts("x  y");\n#endif /* d */\n    int c = a - 1; // e \\\n f\n    return c >= *b ? \' \' : a->d;\n}\n',
    },
    other: {
      'a name': 'static int total(int a, char *b) {\n#ifdef DEBUG\n    puts("x  y");\n#endif\n    int d = a - 1;\n    return c >= *b ? \' \' : a->d;\n}\n',
      'a condition of the build': 'static int total(int a, char *b) {\n#ifndef DEBUG\n    puts("x  y");\n#endif\n    int c = a - 1;\n    return c >= *b ? \' \' : a->d;\n}\n',
      'white space in a string': 'static int total(int a, char *b) {\n#ifdef DEBUG\n    puts("x y");\n#endif\n    int c = a - 1;\n    return c >= *b ? \' \' : a->d;\n}\n',
    },
    apart: [
      ['int x = a - -b;', 'int x = a --b;'], ['int x = a && b;', 'int x = a & &b;'], ['unsigned a;', 'unsigneda;'], ['#define F(a) (a)', '#define F (a) (a)'],
      ['void f(void) {\n#define A b\nc(); }', 'void f(void) {\n#define A\nb c(); }'],
    ],
    tokens: 'int f ( int a , int b ) { int c = a + 1 ; if ( c == b ) return "x y" ; return a / b ; }',
  },
};

/** A generator of numbers from 0 to `n - 1` with a fixed seed (mulberry32), so that a failure comes again */
const random = (seed: number) => (n: number): number => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return Math.floor((((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * n);
};
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

// @verifies FINGERPRINT-1-01, FINGERPRINT-1-02
describe.each(Object.entries(LANGUAGES))('the fingerprint of a fragment of %s', (_language, { path, code, same, other, apart, tokens }) => {
  it.each(Object.entries(same))('is the same after a change of %s only', (_change, changed) => {
    expect(changed).not.toBe(code);
    expect(print(path, changed)).toBe(print(path, code));
  });

  it.each(Object.entries(other))('is another after a change of %s', (_change, changed) => {
    expect(print(path, changed)).not.toBe(print(path, code));
  });

  it.each(apart)('tells %j from %j', (a, b) => {
    // both by the fragment that holds the pair, which is the last one
    const [first, second] = [a, b].map((text) => scan(path, text).fragments.at(-1)!.fingerprint!());
    expect(first).toMatch(/^sha256:/);
    expect(first).not.toBe(second);
  });

  it('is another after a change of any one token, taken at random', () => {
    const next = random(20261226);
    const words = tokens.split(/ (?!y"|c")/);
    const expected = print(path, tokens);
    const changed = new Set<string>([expected]);
    let count = 0;
    words.forEach((word, k) => {
      let instead: string;
      if (/^[a-z$][a-z]?$/.test(word) && !['if', 'fi', 'fn'].includes(word)) instead = `${word}${LETTERS[next(26)]}${next(10)}`;
      else if (/^\d+$/.test(word)) instead = String(2 + next(1000));
      else if (word.startsWith('"')) instead = `"${' '.repeat(1 + next(5))}${next(1000)}"`;
      else if (/^[+/]$/.test(word)) instead = ['-', '*', '%'][next(3)]!;
      else return;
      count++;
      const print1 = print(path, words.map((w, at) => (at === k ? instead : w)).join(' '));
      expect(changed, `${word} → ${instead} (token ${k})`).not.toContain(print1);
      changed.add(print1);
    });
    expect(count).toBeGreaterThan(5);
    // negative control: the same words with other white space between them are the same
    expect(print(path, tokens.replace(/ (?=[:=+*/])(?!:=|= )| (?=\))/g, '  '))).toBe(expected);
  });
});

/** Two ways to write one code: by the last fragment of each */
const ALIKE: [string, string, string, string][] = [
  ['a `;;` on its own line', 'a.sh', 'case $x in a) b ;; c) d ;; esac', 'case $x in\na)\n  b\n  ;;\nc)\n  d\n  ;;\nesac'],
  ['the `(` before a pattern', 'a.sh', 'case $x in a) b ;; esac', 'case $x in (a) b ;; esac'],
  ['two statements on one line', 'a.py', 'def f():\n    a()\n    b()\n', 'def f():\n    a(); b()\n'],
  ['a `;` at the end of a line', 'a.py', 'def f():\n    a()\n    b()\n', 'def f():\n    a();\n    b();\n'],
  ['two statements on one line', 'a.swift', 'func f() {\n  a()\n  b()\n}', 'func f() { a(); b() }'],
  ['a `;` at the end of a line', 'a.swift', 'func f() {\n  let x = a\n  (b)\n}', 'func f() {\n  let x = a;\n  (b);\n}'],
  ['the separators of an interface', 'a.ts', 'interface A { a: string; b(): void; readonly [k: string]: unknown }', 'interface A {\n  a: string,\n  b(): void,\n  readonly [k: string]: unknown,\n}'],
  ['the separators of a type', 'a.ts', 'type A = { a: string; b?: number };', 'type A = { a: string, b?: number };'],
  ['the end of a mapped type', 'a.ts', 'type A = { [K in B]: C };', 'type A = { [K in B]: C; };'],
  ['a directive of a linter, and a word of a directive in a sentence', 'a.ts', 'function f() {\n  // eslint-disable-next-line no-new\n  return a.b(); // as with @ts-ignore\n}', 'function f() {\n  return a.b();\n}'],
  ['the case of the reserved words', 'a.php', '<?php\nfunction f() { return new A(NULL, true); }', '<?php\nFUNCTION f() { Return NEW A(null, TRUE); }'],
];
/** Two codes that differ in what a tool obeys, or in an order that has a meaning */
const APART: [string, string, string, string][] = [
  ['a directive of the compiler', 'a.go', '//go:noinline\nfunc f() {}', '//go:nosplit\nfunc f() {}'],
  ['a directive that is gone', 'a.go', '//go:embed a.txt\nvar text string', 'var text string'],
  ['the pattern of an embed, with a comment between', 'a.go', '//go:embed a.txt\n// The text.\nvar text string', '//go:embed b.txt\n// The text.\nvar text string'],
  ['the name of an export of cgo', 'a.go', '//export A\nfunc f() {}', '//export B\nfunc f() {}'],
  ['a line whose errors are ignored', 'a.ts', 'function f() {\n  // @ts-ignore\n  return a.b();\n}', 'function f() {\n  return a.b();\n}'],
  ['a declaration whose errors are ignored', 'a.ts', '// @ts-expect-error\nconst a = b;', 'const a = b;'],
  ['the name of the part of a build that an import is in', 'a.ts', "const a = () => import(/* webpackChunkName: 'one' */ './b');", "const a = () => import(/* webpackChunkName: 'two' */ './b');"],
  ['an import that a build leaves as it is', 'a.ts', "const a = () => import(/* @vite-ignore */ './b');", "const a = () => import('./b');"],
  ['the data provider of a test', 'ATest.php', PHP_TEST('/** @dataProvider one */'), PHP_TEST('/** @dataProvider two */')],
  ['the annotation that makes a method a test', 'ATest.php', PHP_TEST('/**\n   * Adds.\n   * @test\n   */'), PHP_TEST('/**\n   * Adds.\n   */')],
  ['a row of the data of a test', 'ATest.php', PHP_TEST('/**\n   * @testWith [1, 2]\n   *           [3, 4]\n   */'), PHP_TEST('/**\n   * @testWith [1, 2]\n   *           [3, 5]\n   */')],
  ['the order of a field and a method of a class', 'a.py', 'class A:\n    x = 1\n    def m(self): pass\n', 'class A:\n    def m(self): pass\n    x = 1\n'],
  ['the case of a constant and of a member that is a reserved word', 'a.php', '<?php f(A::Print);', '<?php f(A::PRINT);'],
  ['a statement between two others', 'a.swift', 'func f() { a; (b) }', 'func f() { a(b) }'],
  ['the end of a clause', 'a.sh', 'case $x in a) b ;; esac', 'case $x in a) b ;& esac'],
];
function PHP_TEST(comment: string): string {
  return `<?php\nclass ATest extends TestCase {\n  ${comment}\n  public function testA($a) { return $a; }\n}\n`;
}
/** The fingerprint of the innermost last fragment, or of the class of Python, whose order is asked for */
const last = (path: string, content: string, test = path.endsWith('Test.php')): string => {
  const { fragments } = scan(path, content, test);
  return (path === 'a.py' && content.startsWith('class') ? fragments[0]! : fragments.at(-1)!).fingerprint();
};

// @verifies FINGERPRINT-1-01, FINGERPRINT-1-02, FINGERPRINT-1-03
describe('two ways to write one code, and what a tool obeys', () => {
  it.each(ALIKE)('takes as the same code: %s (%s)', (_what, path, a, b) => {
    expect(last(path, b)).toBe(last(path, a));
  });

  it.each(APART)('tells apart: %s (%s)', (_what, path, a, b) => {
    expect(last(path, a)).not.toBe(last(path, b));
  });

  it('negative control: takes a comment that no tool obeys for a comment, and an annotation of PHPUnit in a file of no test', () => {
    expect(last('a.go', '// go:noinline\nfunc f() {}')).toBe(last('a.go', 'func f() {}'));
    expect(last('a.go', '//nolint\nfunc f() {}')).toBe(last('a.go', 'func f() {}'));
    expect(last('ATest.php', PHP_TEST('/** @param int $a @see B */'))).toBe(last('ATest.php', PHP_TEST('')));
    expect(last('ATest.php', PHP_TEST('/** @testdox Adds */'))).toBe(last('ATest.php', PHP_TEST('')));
    expect(last('ATest.php', PHP_TEST('/** @dataProvider one */'), false)).toBe(last('ATest.php', PHP_TEST(''), false));
    // a method more beside the others is no other order
    const methods = (more: string) => last('a.py', `class A:\n    x = 1\n    def m(self): pass\n${more}`);
    expect(methods('    def n(self): pass\n')).toBe(methods(''));
  });

  it.each(Object.values(LANGUAGES).map(({ path, code }) => [path, code]))('reads the same fragments with the same values from CRLF: %s', (path, code) => {
    const read = (content: string) => scan(path, content).fragments.map(({ name, line, endLine, kind, fingerprint }) => ({ name, line, endLine, kind, value: fingerprint() }));
    const more = `${code}\n${path.endsWith('.sh') ? 'other() {\n  echo b\n}\n' : ''}`;
    expect(read(more.replace(/\n/g, '\r\n'))).toEqual(read(more));
  });
});

// @verifies FINGERPRINT-1-01, FINGERPRINT-1-02
describe('the text of JSX', () => {
  const component = (text: string) => print('a.tsx', `export const A = () => <a b="c  d">${text}</a>;`);

  it('keeps the white space of a text, and leaves out the white space with a line break between the elements', () => {
    expect(component('x  y')).not.toBe(component('x y'));
    expect(component('{x} {y}')).not.toBe(component('{x}{y}'));
    expect(component('\n    <b />\n    {x}\n  ')).toBe(component('<b />{x}'));
    expect(component("it's // no comment")).not.toBe(component("it's"));
    expect(print('a.tsx', 'const a = <b c="d  e" />;')).not.toBe(print('a.tsx', 'const a = <b c="d e" />;'));
  });
});

// @verifies FINGERPRINT-2-01
describe('the fingerprint of a fragment that holds others', () => {
  const CLASSES: [string, string, (method: string, field: string) => string][] = [
    ['ts', 'a.ts', (method, field) => `class A {\n  x = ${field};\n  m() { return ${method}; }\n}\n`],
    ['python', 'a.py', (method, field) => `class A:\n    x = ${field}\n\n    def m(self):\n        ${method === '1' ? 'return 1' : 'if b:\n            return 2'}\n`],
    ['php', 'a.php', (method, field) => `<?php\nclass A {\n  public $x = ${field};\n  function m() { return ${method}; }\n}\n`],
    ['swift', 'a.swift', (method, field) => `class A {\n  let x = ${field}\n  func m() -> Int { return ${method} }\n}\n`],
    ['rust', 'a.rs', (method, field) => `impl A {\n  const X: u8 = ${field};\n  fn m() -> u8 { ${method} }\n}\n`],
  ];

  it.each(CLASSES)('leaves out its methods, which have their own (%s)', (_language, path, source) => {
    const prints = (content: string) => ({ owner: print(path, content, 'A'), method: print(path, content, 'A.m') });
    const before = prints(source('1', '1'));
    const method = prints(source('2', '1'));
    const field = prints(source('1', '2'));
    expect([method.owner === before.owner, method.method === before.method]).toEqual([true, false]);
    expect([field.owner === before.owner, field.method === before.method]).toEqual([false, true]);
  });

  it('is one for each fragment of a file, of which a change of one block changes one (FR-012-02)', () => {
    const prints = (content: string) => scan('a.ts', content).fragments.map(({ name, fingerprint }) => [name, fingerprint!()] as const);
    const before = prints('const a = 1;\nfunction b() {}\nsetup();\nrun();\n');
    const after = prints('// moved\nconst a = 1;\nfunction b() { a; }\nsetup();\nrun();\n');
    expect(after.map(([name, value], k) => [name, value === before[k]![1]])).toEqual([['a', true], ['b', false], ['<statement>', true]]);
    // a statement of a run of statements is a part of the one fragment of the run
    expect(prints('const a = 1;\nfunction b() {}\nsetup();\nstop();\n').map(([, value], k) => value === before[k]![1])).toEqual([true, true, false]);
  });
});

// @verifies FINGERPRINT-2-01
describe('the fingerprint of a test file without a test', () => {
  const file = (content: string) => scan('test/a.ts', content, true).fileFingerprint();

  it('holds its imports and statements, and not its declarations, which are helpers with their own', () => {
    const content = "// @verifies X\nimport { a } from './a';\nconst b = 1;\ncheck(a, b);\n";
    expect(file(content.replace('// @verifies X', '// @verifies Y\n// more'))).toBe(file(content));
    expect(file(content.replace('b = 1', 'b = 2'))).toBe(file(content));
    expect(file(content.replace('check(a, b)', 'check(b, a)'))).not.toBe(file(content));
    expect(file(content.replace("'./a'", "'./b'"))).not.toBe(file(content));
  });
});

// @verifies FINGERPRINT-4-01
describe('the fingerprint of a file that is not read fragment by fragment', () => {
  it('is that of its whole text, with the comments and the white space, but for the line endings', () => {
    const content = 'services:\n  a: x # comment\n';
    expect(wholeFileFingerprint(content.replace(/\n/g, '\r\n'))).toBe(wholeFileFingerprint(content));
    for (const changed of [content.replace('  a', 'a'), content.replace(' # comment', ''), content.replace('x', 'y'), `${content}\n`]) {
      expect(wholeFileFingerprint(changed)).not.toBe(wholeFileFingerprint(content));
    }
  });
});
