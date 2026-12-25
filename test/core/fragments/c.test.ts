/**
 * The fragments of a C source or header (src/core/fragments/c.ts).
 *
 * Test design:
 *  - Question: does the reader return the outermost declarations of a C file and, in a test file, only its tests, as the units of the
 *    fragment model say, and does it read strings, characters, comments and preprocessor lines (with their `\` continuations) without
 *    being misled? Source: the units of the model (outermost function definitions, function declarations, struct, union, enum, typedef,
 *    global variables and `#define` macros are declarations named by what they declare; `#include`, `#pragma` and the include guard are
 *    not fragments; the items inside `#if` and `#ifdef` count as the items outside; in a test file the tests are the outermost functions
 *    whose names begin with `test_`), and the comment styles of the model (`//` is line, `/** *\/` is doc, `/* *\/` is block).
 *  - Method: scan short invented sources and compare the whole list of fragments (kind, name, first and last line) or the comments with
 *    the expected ones. Each rule has a positive case and a negative control: a source that would give a different list if the rule were
 *    missing (an extra fragment, a missing one, or another name or line).
 *  - Criterion: the lists are equal.
 */
import { describe, it, expect } from 'vitest';
import { cScanner } from '../../../src/core/fragments/c.ts';
import type { Fragment } from '../../../src/core/fragments/types.ts';

const scan = (source: string, test = false): Fragment[] => cScanner.scan(source, { test });
const units = (source: string, test = false): string[] =>
  scan(source, test).map((f) => `${f.kind} ${f.name} ${f.line}-${f.endLine}`);

// A header with each kind of declaration; also compiled by a C compiler to compare its functions and macros (see the report of the change)
const LIBRARY = String.raw`
/* Shapes library header. */
#ifndef SHAPES_H
#define SHAPES_H

#include <stddef.h>
#pragma once

#ifdef __cplusplus
extern "C" {
#endif

// @implements SPEC-1
#define MAX_SHAPES 16
#define AREA(w, h) \
  ((w) * (h))

/** A point. */
struct point { int x; int y; };
typedef struct { double r; } circle_t;
typedef int (*visit_fn)(const struct point *p, void *ctx);
enum color { RED, GREEN = 2, BLUE };
union number { int i; float f; };
struct forward;

extern int shape_count;
static const char *const names[] = { "a}", "b{", "c\"" };
static char open_brace = '{';
int width = 1, *height, depth[3];

int area(int w, int h);
static inline int *pick(int *a, int n) __attribute__((nonnull));
void (*signal_handler(int sig, void (*handler)(int)))(int);

/* the sum */
int sum(int a, int b) {
  // } is not the end
  const char *s = "}";
  return a + b;
}

struct point make_point(int x, int y)
{
  struct point p = { x, y };
  return p;
}

#if defined(USE_FAST)
int fast_path(void) { return 1; }
#else
int slow_path(void) { return 0; }
#endif

#ifdef __cplusplus
}
#endif
#endif
`.slice(1);

// @verifies FRAG-10-01
describe('cScanner: declarations', () => {
  it('returns each outermost declaration named by what it declares, and not the include guard, includes and pragmas', () => {
    expect(units(LIBRARY)).toEqual([
      'declaration MAX_SHAPES 13-13',
      'declaration AREA 14-15',
      'declaration point 18-18',
      'declaration circle_t 19-19',
      'declaration visit_fn 20-20',
      'declaration color 21-21',
      'declaration number 22-22',
      'declaration forward 23-23',
      'declaration shape_count 25-25',
      'declaration names 26-26',
      'declaration open_brace 27-27',
      'declaration width, height, depth 28-28',
      'declaration area 30-30',
      'declaration pick 31-31',
      'declaration signal_handler 32-32',
      'declaration sum 35-39',
      'declaration make_point 41-45',
      'declaration fast_path 48-48',
      'declaration slow_path 50-50',
    ]);
  });

  it('returns the comments that lead a declaration, and not the comment above the include guard', () => {
    const comments = Object.fromEntries(scan(LIBRARY).map((f) => [f.name, f.leadingComments]));
    expect(comments['MAX_SHAPES']).toEqual([{ line: 12, text: '@implements SPEC-1', style: 'line' }]);
    expect(comments['point']).toEqual([{ line: 17, text: 'A point.', style: 'doc' }]);
    expect(comments['sum']).toEqual([{ line: 34, text: 'the sum', style: 'block' }]);
    expect(Object.values(comments).flat().some((c) => c.text.includes('Shapes library'))).toBe(false);
  });

  it('returns a #define that only looks like a guard when it is not at the top of the file, and reads #if !defined(X) guards', () => {
    expect(units(['int before;', '#ifndef FEATURE', '#define FEATURE', '#endif'].join('\n'))).toEqual([
      'declaration before 1-1',
      'declaration FEATURE 3-3',
    ]);
    expect(units(['#if !defined(GUARD_H)', '#define GUARD_H 1', 'int inside;', '#endif'].join('\n'))).toEqual(['declaration inside 3-3']);
  });

  it('returns nothing for preprocessor lines other than #define, and nothing for the conditional lines around items', () => {
    const source = ['#include "local.h"', '#undef OLD', '#error "not here"', '#line 10', '#ifdef X', '#elif Y', '#else', '#endif'].join('\n');
    expect(units(source)).toEqual([]);
  });
});

// @verifies FRAG-10-01
describe('cScanner: strings, characters, comments and preprocessor lines', () => {
  it('is not misled by braces in strings, characters, comments and macro bodies', () => {
    const source = [
      '#define BLOCK { \\', // 1
      '  int hidden_in_macro; }', // 2
      '#define TEXT "/* not a comment */ {" /* a comment', // 3
      '   that goes on */ + 1', // 4
      'const char *brace = "{\\"{";', // 5
      "char quote = '\\'';", // 6
      "char open = '{';", // 7
      'int big = 1\'000\'000;', // 8
      '/* { int hidden_in_comment; */', // 9
      '// { int hidden_in_line; \\', // 10
      '   still the line comment {', // 11
      'int after(void) {', // 12
      '  if (big) { return 1; }', // 13
      '  return 0;', // 14
      '}', // 15
    ].join('\n');
    expect(units(source)).toEqual([
      'declaration BLOCK 1-2',
      'declaration TEXT 3-4',
      'declaration brace 5-5',
      'declaration quote 6-6',
      'declaration open 7-7',
      'declaration big 8-8',
      'declaration after 12-15',
    ]);
  });

  it('tells line (//, ///), doc (/** */) and block (/* */, /**/) comments, ends the run at a blank line and leaves out trailing comments', () => {
    const source = [
      '// far away', // 1
      '', // 2
      '// plain line', // 3
      '/// three slashes', // 4
      '/** doc block */', // 5
      '/* plain block */', // 6
      '/**/', // 7
      'int a; // trails a', // 8
      'int b;', // 9
    ].join('\n');
    const [a, b] = scan(source);
    expect(a!.leadingComments).toEqual([
      { line: 3, text: 'plain line', style: 'line' },
      { line: 4, text: '/ three slashes', style: 'line' },
      { line: 5, text: 'doc block', style: 'doc' },
      { line: 6, text: 'plain block', style: 'block' },
      { line: 7, text: '', style: 'block' },
    ]);
    expect(b!.leadingComments).toEqual([]);
  });

  it('does not let a comment above a preprocessor line lead the declaration below it', () => {
    const [f] = scan(['// about the include', '#include <stdio.h>', 'int f(void);'].join('\n'));
    expect(f!.leadingComments).toEqual([]);
  });
});

// @verifies FRAG-10-01
describe('cScanner: tests', () => {
  const source = [
    '#include "shapes.h"', // 1
    '#define CHECK(x) assert(x)', // 2
    'static int fixture_value = 3;', // 3
    'static int helper(void) { return fixture_value; }', // 4
    '// @verifies SPEC-1', // 5
    'void test_area(void) {', // 6
    '  CHECK(area(2, 3) == 6);', // 7
    '}', // 8
    'void test_declared_only(void);', // 9
    'static void test_static(void) { }', // 10
    'int main(void) { test_area(); return helper(); }', // 11
  ].join('\n');

  it('returns the outermost function definitions whose names begin with test_ as tests in a test file, and its other fragments as its helpers', () => {
    expect(units(source, true)).toEqual([
      'declaration CHECK 2-2',
      'declaration fixture_value 3-3',
      'declaration helper 4-4',
      'test test_area 6-8',
      'declaration test_declared_only 9-9',
      'test test_static 10-10',
      'declaration main 11-11',
    ]);
    expect(scan(source, true).find((f) => f.kind === 'test')!.leadingComments).toEqual([{ line: 5, text: '@verifies SPEC-1', style: 'line' }]);
  });

  it('returns the same file as declarations when it is not a test file', () => {
    expect(units(source)).toEqual([
      'declaration CHECK 2-2',
      'declaration fixture_value 3-3',
      'declaration helper 4-4',
      'declaration test_area 6-8',
      'declaration test_declared_only 9-9',
      'declaration test_static 10-10',
      'declaration main 11-11',
    ]);
  });
});
