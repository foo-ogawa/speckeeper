/**
 * The fragments of a Rust file (src/core/fragments/rust.ts).
 *
 * Test design:
 *  - Question: does the reader return the outermost items, the fn items of `impl` and `trait` blocks and the tests as the units of the
 *    fragment model say, and does it keep strings, character literals, lifetimes and comments out of the structure? Source: the units of the
 *    model (outermost items fn, struct, enum, union, trait, impl, const, static, type and `macro_rules!` are declarations; the fn items of
 *    `impl` and `trait` are methods named `Type.method`, `impl Trait for Type` too; the items of `mod x { … }` are named `x::item`; `use`,
 *    `extern crate` and `mod x;` are not fragments; an fn with `#[test]` or `#[….::test]` is a test wherever it is; the items under
 *    `#[cfg(test)]` that are not tests are not returned; in a file of a tests glob (the `test` option) only the tests are returned, as in the
 *    other languages), and the comment styles of the model (`///`,
 *    `//!` and `/** *\/` are doc, `//` is line).
 *  - Method: scan short invented sources and compare the whole list of fragments (kind, name, first and last line) or the comments with
 *    the expected ones. Each rule has a positive case and a negative control: a source that would give a different list if the rule were
 *    missing (an extra fragment, a missing one, or another name or line).
 *  - Criterion: the lists are equal.
 */
import { describe, it, expect } from 'vitest';
import { rustScanner } from '../../../src/core/fragments/rust.ts';
import type { Fragment } from '../../../src/core/fragments/types.ts';

const scan = (source: string, test = false): Fragment[] => rustScanner.scan(source, { test });
const units = (source: string, test = false): string[] =>
  scan(source, test).map((f) => `${f.kind} ${f.name} ${f.line}-${f.endLine}`);

// @verifies FRAG-5-01
describe('rustScanner: outermost items', () => {
  it('returns each outermost item as a declaration, with its whole extent', () => {
    const source = [
      'pub fn run(x: u32) -> u32 {', // 1
      '    let f = |y: u32| y + 1;', // 2
      '    fn inner() {}', // 3
      '    f(x)', // 4
      '}', // 5
      'pub(crate) struct Point { x: i32, y: i32 }', // 6
      'struct Unit;', // 7
      'struct Pair(u8, u8);', // 8
      'enum Shape { Circle { r: f64 }, Square(f64) }', // 9
      'union Bits { i: u32, f: f32 }', // 10
      'const LIMIT: usize = { 3 + 4 };', // 11
      'static mut COUNTER: u32 = 0;', // 12
      'type Id = u64;', // 13
      'macro_rules! square { ($x:expr) => { $x * $x }; }', // 14
      'thread_local! { static SLOT: u8 = 0; }', // 15
      'pub const unsafe extern "C" fn exported() {}', // 16
      'const _: () = ();', // 17
    ].join('\n');
    expect(units(source)).toEqual([
      'declaration run 1-5',
      'declaration Point 6-6',
      'declaration Unit 7-7',
      'declaration Pair 8-8',
      'declaration Shape 9-9',
      'declaration Bits 10-10',
      'declaration LIMIT 11-11',
      'declaration COUNTER 12-12',
      'declaration Id 13-13',
      'declaration square 14-14',
      'declaration thread_local! 15-15',
      'declaration exported 16-16',
      'declaration _ 17-17',
    ]);
  });

  it('does not return use, extern crate, mod x;, inner attributes and the file documentation', () => {
    const source = [
      '#!/usr/bin/env run-cargo-script', // 1
      '//! The crate documentation.', // 2
      '#![allow(dead_code)]', // 3
      '', // 4
      'extern crate alloc;', // 5
      'use std::fmt::{self, Display};', // 6
      'pub use crate::inner::*;', // 7
      'mod declared_elsewhere;', // 8
      '', // 9
      'fn only() {}', // 10
    ].join('\n');
    expect(units(source)).toEqual(['declaration only 10-10']);
  });

  it('names the items of a module with a body module::item and reads modules inside modules', () => {
    const source = [
      'mod outer {', // 1
      '    pub fn f() {}', // 2
      '    mod inner {', // 3
      '        pub struct S;', // 4
      '        impl S { fn m(&self) {} }', // 5
      '    }', // 6
      '}', // 7
      'fn f() {}', // 8
    ].join('\n');
    expect(units(source)).toEqual([
      'declaration outer::f 2-2',
      'declaration outer::inner::S 4-4',
      'declaration outer::inner::S 5-5',
      'method outer::inner::S.m 5-5',
      'declaration f 8-8',
    ]);
  });

  it('returns the items of an extern block as outermost items', () => {
    const source = ['extern "C" {', '    fn abs(x: i32) -> i32;', '    static errno: i32;', '}', 'unsafe extern "C" { safe fn labs(x: i64) -> i64; }'].join('\n');
    expect(units(source)).toEqual(['declaration abs 2-2', 'declaration errno 3-3', 'declaration labs 5-5']);
  });
});

// @verifies FRAG-5-01
describe('rustScanner: impl and trait', () => {
  it('returns the fn items of an impl as Type.method, and an impl Trait for Type as Type.method too', () => {
    const source = [
      'struct Meters<T>(T);', // 1
      'impl<T: Into<f64>> Meters<T> where T: Copy {', // 2
      '    const ZERO: f64 = 0.0;', // 3
      '    pub fn new(v: T) -> Self { Self(v) }', // 4
      '    fn value(&self) -> f64 {', // 5
      '        fn helper() {}', // 6
      '        self.0.into()', // 7
      '    }', // 8
      '}', // 9
      "impl<'a, T> fmt::Display for &'a Meters<T> {", // 10
      "    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result { Ok(()) }", // 11
      '}', // 12
      'impl<F: Fn() -> u8> Run for F {}', // 13
      'impl Trait for [u8] { fn len(&self) {} }', // 14
    ].join('\n');
    expect(units(source)).toEqual([
      'declaration Meters 1-1',
      'declaration Meters 2-9',
      'method Meters.new 4-4',
      'method Meters.value 5-8',
      'declaration Display for Meters 10-12',
      'method Meters.fmt 11-11',
      'declaration Run for F 13-13',
      'declaration Trait for [u8] 14-14',
      'method [u8].len 14-14',
    ]);
  });

  it('returns the required and the provided fn items of a trait as methods, and not its associated types and constants', () => {
    const source = [
      'pub trait Store: Send + Sync {', // 1
      '    type Key;', // 2
      '    const NAME: &\'static str;', // 3
      '    fn get(&self, key: &Self::Key) -> Option<u8>;', // 4
      '    fn has(&self, key: &Self::Key) -> bool { self.get(key).is_some() }', // 5
      '}', // 6
    ].join('\n');
    expect(units(source)).toEqual(['declaration Store 1-6', 'method Store.get 4-4', 'method Store.has 5-5']);
  });
});

// @verifies FRAG-5-01
describe('rustScanner: tests', () => {
  const source = [
    'fn add(a: u8, b: u8) -> u8 { a + b }', // 1
    '#[test]', // 2
    'fn adds() { assert_eq!(add(1, 2), 3); }', // 3
    '#[tokio::test(flavor = "multi_thread")]', // 4
    'async fn adds_later() {}', // 5
    '#[test_case(1)]', // 6
    'fn not_a_test_attribute(x: u8) {}', // 7
    '#[cfg(test)]', // 8
    'mod tests {', // 9
    '    use super::*;', // 10
    '    fn helper() -> u8 { 1 }', // 11
    '    struct Fixture;', // 12
    '    impl Fixture { fn new() -> Self { Fixture } }', // 13
    '    #[test]', // 14
    '    fn uses_helper() { assert_eq!(helper(), 1); }', // 15
    '    mod nested { #[test] fn deep() {} fn deep_helper() {} }', // 16
    '}', // 17
    '#[cfg(all(feature = "slow", test))]', // 18
    'fn test_build_only() {}', // 19
    '#[cfg(not(test))]', // 20
    'fn real_build_only() {}', // 21
    '#[cfg(any(test, feature = "x"))]', // 22
    'fn either_build() {}', // 23
  ].join('\n');
  const expected = [
    'declaration add 1-1',
    'test adds 2-3',
    'test adds_later 4-5',
    'declaration not_a_test_attribute 6-7',
    'test tests::uses_helper 14-15',
    'test tests::nested::deep 16-16',
    'declaration real_build_only 20-21',
    'declaration either_build 22-23',
  ];

  it('returns #[test] and #[path::test] fn items as tests and leaves out what #[cfg(test)] holds that is not a test', () => {
    expect(units(source)).toEqual(expected);
  });

  it('returns in a file of a tests glob (the test option) the items under #[cfg(test)] too, as the helpers of its tests, as the other languages do', () => {
    const fragments = units(source, true);
    expect(fragments.filter((unit) => unit.startsWith('test '))).toEqual(expected.filter((unit) => unit.startsWith('test ')));
    expect(fragments).toEqual(expect.arrayContaining(expected));
    expect(fragments.length).toBeGreaterThan(expected.length);
  });

  it('negative control: the same file outside a tests glob leaves out the items under #[cfg(test)] that are not tests', () => {
    expect(units(source)).toEqual(expected);
  });
});

// @verifies FRAG-5-01
describe('rustScanner: strings, characters, lifetimes and comments', () => {
  it('is not misled by braces and fn in raw, byte and C strings, character literals, lifetimes and nested block comments', () => {
    const source = [
      'const RAW: &str = r#"} fn fake_raw() { "#;', // 1
      'const RAW2: &str = r##"a "# } fn fake_raw2() {"##;', // 2
      'const BYTES: &[u8] = b"} \\" fn fake_bytes() {";', // 3
      'const BRAW: &[u8] = br#"}"#;', // 4
      'const CSTR: &CStr = c"}";', // 5
      "const OPEN: char = '{';", // 6
      "const QUOTE: char = '\"';", // 7
      "const APOS: char = '\\'';", // 8
      "const BYTE: u8 = b'}';", // 9
      "fn borrow<'a>(x: &'a str) -> &'a str { 'outer: loop { break 'outer; } x }", // 10
      '/* outer /* inner fn fake_comment() {} */ still a comment } */', // 11
      'fn r#match() {}', // 12
      'fn after() {', // 13
      '    let s = "multi', // 14
      '    line } string";', // 15
      '}', // 16
    ].join('\n');
    expect(units(source)).toEqual([
      'declaration RAW 1-1',
      'declaration RAW2 2-2',
      'declaration BYTES 3-3',
      'declaration BRAW 4-4',
      'declaration CSTR 5-5',
      'declaration OPEN 6-6',
      'declaration QUOTE 7-7',
      'declaration APOS 8-8',
      'declaration BYTE 9-9',
      'declaration borrow 10-10',
      'declaration r#match 12-12',
      'declaration after 13-16',
    ]);
  });
});

// @verifies FRAG-5-01
describe('rustScanner: lifetimes', () => {
  it('tells a lifetime from a character literal, so that quotes of lifetimes in two items are not read as one literal', () => {
    const source = [
      "fn first<'a>(x: &'a u8) -> u8 { *x }", // 1
      'fn second() {}', // 2
      "struct Holder<'b> { r: &'b u8, c: char }", // 3
      "const BRACE: char = '}';", // 4
    ].join('\n');
    expect(units(source)).toEqual([
      'declaration first 1-1',
      'declaration second 2-2',
      'declaration Holder 3-3',
      'declaration BRACE 4-4',
    ]);
  });
});

// @verifies FRAG-5-01
describe('rustScanner: leading comments', () => {
  it('returns the comments before the attributes and between them, and starts the fragment at its first attribute', () => {
    const source = [
      '// @implements SPEC-1', // 1
      '#[derive(Debug)]', // 2
      '// between the attributes', // 3
      '#[repr(C)]', // 4
      'pub struct Tagged;', // 5
    ].join('\n');
    expect(scan(source)).toEqual([
      {
        line: 2,
        endLine: 5,
        start: source.indexOf('#[derive'),
        end: source.length,
        kind: 'declaration',
        name: 'Tagged',
        leadingComments: [
          { line: 1, text: '@implements SPEC-1', style: 'line' },
          { line: 3, text: 'between the attributes', style: 'line' },
        ],
        fingerprint: expect.any(Function),
        imports: expect.any(Function),
        tokens: expect.any(Function),
      },
    ]);
  });

  it('tells doc comments (///, //!, /** */) from line (//, ////) and block (/* */, /*** */) comments', () => {
    const source = [
      '/// outer doc', // 1
      '//! inner doc', // 2
      '/** block doc */', // 3
      '/* plain block */', // 4
      '/*** not doc */', // 5
      '//// not doc', // 6
      '// plain line', // 7
      'fn f() {}', // 8
    ].join('\n');
    expect(scan(source)[0]!.leadingComments).toEqual([
      { line: 1, text: 'outer doc', style: 'doc' },
      { line: 2, text: 'inner doc', style: 'doc' },
      { line: 3, text: 'block doc', style: 'doc' },
      { line: 4, text: 'plain block', style: 'block' },
      { line: 5, text: '* not doc', style: 'block' },
      { line: 6, text: '// not doc', style: 'line' },
      { line: 7, text: 'plain line', style: 'line' },
    ]);
  });

  it('ends the run at a blank line and leaves out the comment that trails the previous item', () => {
    const source = [
      '// far away', // 1
      '', // 2
      '// near', // 3
      'fn a() {} // trails a', // 4
      'fn b() {}', // 5
      '#[inline]', // 6
      '', // 7
      '// after a blank line below the attribute', // 8
      'fn c() {}', // 9
    ].join('\n');
    const [a, b, c] = scan(source);
    expect(a!.leadingComments).toEqual([{ line: 3, text: 'near', style: 'line' }]);
    expect(b!.leadingComments).toEqual([]);
    expect(c!.line).toBe(6);
    expect(c!.leadingComments).toEqual([{ line: 8, text: 'after a blank line below the attribute', style: 'line' }]);
  });

  it('returns the comments of methods and of tests in a test module', () => {
    const source = [
      'impl Engine {', // 1
      '    // @implements SPEC-2', // 2
      '    pub fn start(&self) {}', // 3
      '}', // 4
      '#[cfg(test)]', // 5
      'mod tests {', // 6
      '    // @verifies SPEC-2', // 7
      '    #[test]', // 8
      '    fn starts() {}', // 9
      '}', // 10
    ].join('\n');
    const fragments = scan(source);
    expect(fragments.map((f) => [f.name, f.leadingComments.map((c) => c.text)])).toEqual([
      ['Engine', []],
      ['Engine.start', ['@implements SPEC-2']],
      ['tests::starts', ['@verifies SPEC-2']],
    ]);
  });
});
