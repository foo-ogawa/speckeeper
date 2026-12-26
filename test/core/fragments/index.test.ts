/**
 * The reading of one source file (src/core/fragments/index.ts): its language, the IDs of its fragments and the mark of a generated file.
 *
 * Test design:
 *  - Question: does a file get the language of its extension, or, without one, of the interpreter on its `#!` line; are `@implements` and
 *    `@verifies` read as IDs only from line comments, while those in documentation and block comments are returned apart; and is a file marked
 *    generated exactly when one of its first 10 lines holds both `generated` and `do not edit`?
 *  - Source: the SSOT model (IDs are written in plain line comments before a fragment, never in JSDoc, `///` or PHPDoc, as
 *    `@implements <ID>[ <ID>…]` with the IDs separated by spaces or commas; a file without an extension takes its language from its `#!`
 *    line; the mark of a generated file is a line among the first 10 with `generated` and `do not edit` in any case)
 *    and the form of an ID in src/core/spec-id.ts; `@verifies(<language>)` names the language of the test for each ID of its list (a value
 *    of `FragmentLanguage`), and parentheses that name no language, or that follow a space or `@implements`, are a word that is no ID.
 *    An outermost call of a TypeScript test file with `@verifies` right before it is a test though it is no `describe`, `it` or `test` (the
 *    report of a user whose suites are in functions of another file); without it, the call is a helper.
 *  - Method: call codeOf, detectLanguage, interpreterOf, hasGeneratedMark and scanFile on short invented files. Each rule has a negative control: an input that differs
 *    from a positive one only in what the rule looks at (the extension, the interpreter, the comment style, the line of the mark, the
 *    parentheses).
 *  - Criterion: the positive inputs give the language, the IDs or the mark; the negative controls give none.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { codeOf, detectLanguage, fragmentScanners, hasGeneratedMark, interpreterOf, prepareFragmentScanners, scanFile } from '../../../src/core/fragments/index.ts';

const source = (...lines: string[]): string => lines.join('\n');

// @verifies FRAG-1-01
describe('the scanners of the languages', () => {
  it('holds one scanner for each language, of that language', () => {
    expect(Object.entries(fragmentScanners).map(([language, scanner]) => [language, scanner.language])).toEqual([
      ['ts', 'ts'], ['go', 'go'], ['rust', 'rust'], ['shell', 'shell'], ['python', 'python'], ['php', 'php'], ['swift', 'swift'], ['c', 'c'],
    ]);
  });
});

// @verifies FRAG-1-01
describe('the language of a file', () => {
  it('takes the language of the extension', () => {
    const cases: [string, string][] = [
      ['a.ts', 'ts'], ['a.d.ts', 'ts'], ['a.tsx', 'ts'], ['a.mts', 'ts'], ['a.cts', 'ts'],
      ['a.js', 'ts'], ['a.jsx', 'ts'], ['a.mjs', 'ts'], ['a.cjs', 'ts'],
      ['a.go', 'go'], ['a.rs', 'rust'], ['a.sh', 'shell'], ['a.bash', 'shell'], ['a.zsh', 'shell'], ['a.bats', 'shell'], ['a.command', 'shell'],
      ['a.py', 'python'], ['a.php', 'php'], ['a.swift', 'swift'], ['a.c', 'c'], ['a.h', 'c'],
    ];
    expect(cases.map(([path]) => [path, detectLanguage(`src/${path}`, '')])).toEqual(cases);
  });

  it('reads the #! line only of a file without an extension', () => {
    // a template and a document may begin with the #! line of the file that they write or show
    for (const path of ['notes.txt', 'README.md']) expect(codeOf(path, () => '#!/bin/bash\necho hi\n'), path).toBeUndefined();
    expect(codeOf('tpl/run.sh.hbs', () => '#!/bin/bash\necho hi\n')).toEqual({ unread: 'the extension ".hbs"' });
    expect(detectLanguage('a.ts', '#!/usr/bin/env bash\n')).toBe('ts');
    expect(detectLanguage('a.rb', '#!/bin/bash\n')).toBeUndefined();
  });

  it('tells code of a language that is not read by its extension or its interpreter, and no other file', () => {
    const cases: [string, string, unknown][] = [
      ...['a.rb', 'a.pl', 'A.java', 'a.kt', 'a.kts', 'a.lua', 'a.cs', 'a.cpp', 'a.hpp', 'a.m', 'a.scala', 'a.dart', 'a.ex', 'a.R',
        'a.ksh', 'a.ps1', 'a.awk', 'a.bat', 'A.vue', 'A.svelte', 'A.astro',
        'a.sql', 'a.prisma', 'a.graphql', 'a.proto', 'a.tf', 'a.hbs', 'a.mustache', 'a.ejs', 'a.j2', 'a.erb', 'a.tpl', 'a.tmpl', 'a.template', 'a.mm', 'a.r', 'a.hcl', 'a.css', 'a.scss', 'a.less', 'a.html', 'a.htm', 'a.mk', 'a.cmake'].map((path): [string, string, unknown] => [path, '', { unread: `the extension "${path.slice(1)}"` }]),
      ...['Makefile', 'sub/GNUmakefile', 'CMakeLists.txt', 'Rakefile', 'Jenkinsfile'].map((path): [string, string, unknown] => [path, '', { unread: `the name "${path.split('/').at(-1)!}"` }]),
      ['bin/tool', '#!/usr/bin/perl\n', { unread: 'the interpreter "perl" of its #! line' }],
      ['a.h', '', { language: 'c' }],
      // documents and values
      ...['a.md', 'a.json', 'a.txt', 'a.csv', 'a.svg', 'a.toml', 'a.tfvars', 'a.yaml', 'LICENSE'].map((path): [string, string, unknown] => [path, 'text\n', undefined]),
    ];
    expect(cases.map(([path, content]) => [path, content, codeOf(path, () => content)])).toEqual(cases);
  });

  it('asks for the content only of a file without an extension', () => {
    const asked: string[] = [];
    for (const path of ['a.ts', 'a.rb', 'a.png', 'bin/tool']) codeOf(path, () => { asked.push(path); return ''; });
    expect(asked).toEqual(['bin/tool']);
  });

  it('takes a file without an extension that may be executed as code, when it has no #! line', () => {
    expect(codeOf('bin/tool', () => 'text\n', true)).toEqual({ unread: 'an executable file without an extension and a #! line' });
    expect(codeOf('bin/tool', () => '#!/bin/sh\n', true)).toEqual({ language: 'shell' });
    // the mode tells nothing of a file with an extension
    expect(codeOf('data.json', () => '{}\n', true)).toBeUndefined();
  });

  it('takes the language of the interpreter on the #! line of a file without an extension', () => {
    const cases: [string, string][] = [
      ['#!/bin/sh', 'shell'], ['#!/bin/bash', 'shell'], ['#!/usr/bin/env bash', 'shell'], ['#!/bin/zsh', 'shell'],
      ['#!/usr/bin/python', 'python'], ['#!/usr/bin/env python3', 'python'],
      ['#!/usr/bin/php', 'php'],
      ['#!/usr/bin/env node', 'ts'], ['#!/usr/bin/env tsx', 'ts'], ['#! /usr/bin/env -S deno run --allow-read', 'ts'],
      ['#!/usr/bin/env LANG=C bash', 'shell'],
      ['#!/usr/bin/env bats', 'shell'],
      ['#!/bin/dash', 'shell'], ['#!/usr/bin/env bun', 'ts'], ['#!/usr/bin/env -S bun run', 'ts'],
      // with the version in the name
      ['#!/usr/bin/env python3.12', 'python'], ['#!/usr/bin/python2.7', 'python'], ['#!/usr/bin/php8.3', 'php'], ['#!/usr/bin/env node20', 'ts'],
      ['#!/bin/bash5', 'shell'], ['#!/bin/zsh-5.9', 'shell'],
    ];
    expect(cases.map(([line]) => [line, detectLanguage('bin/tool', `${line}\nbody\n`)])).toEqual(cases);
  });

  it('takes no language from a file without an extension whose first line names no known interpreter or is not a #! line', () => {
    expect(detectLanguage('bin/tool', '#!/usr/bin/env ruby\n')).toBeUndefined();
    expect(detectLanguage('bin/tool', '#!/usr/bin/env ruby3.3\n')).toBeUndefined();
    expect(detectLanguage('bin/tool', '#!/usr/bin/env python3-config\n')).toBeUndefined();
    expect(detectLanguage('bin/tool', '#!/usr/bin/env\n')).toBeUndefined();
    expect(detectLanguage('bin/tool', 'echo hi\n')).toBeUndefined();
    expect(detectLanguage('bin/tool', '\n#!/bin/bash\n')).toBeUndefined();
    expect(detectLanguage('.bashrc', 'export A=1\n')).toBeUndefined();
  });

  it('tells the interpreter on the #! line, also one of no known language', () => {
    const lines: [string, string | undefined][] = [
      ['#!/bin/ksh', 'ksh'], ['#!/usr/bin/env -S LANG=C ruby3.3 -w', 'ruby3.3'], ['#!/usr/bin/perl -w', 'perl'], ['#!/usr/bin/env python3', 'python3'],
      ['#!/usr/bin/env', ''], ['echo #!/bin/sh', undefined], ['', undefined],
      // an attribute of Rust is no #! line
      ['#![allow(dead_code)]', undefined], ['#! [no_std]', undefined],
    ];
    expect(lines.map(([line]) => [line, interpreterOf(`${line}\nbody\n`)])).toEqual(lines);
  });

  it('reads the tests of a bats file without an extension', () => {
    const file = scanFile('test/orders', '#!/usr/bin/env bats\n\n# @verifies AC-1\n@test "stores the order" {\n  true\n}\n', { test: true })!;
    expect(file.fragments.map(({ kind, name, verifies }) => ({ kind, name, verifies }))).toEqual([{ kind: 'test', name: 'stores the order', verifies: ['AC-1'] }]);
  });
});

// @verifies TRACE-13-02
describe('the mark of a generated file', () => {
  it('finds generated and do not edit on one line among the first 10, in any case', () => {
    expect(hasGeneratedMark('// Code generated by x. DO NOT EDIT.\npackage a\n')).toBe(true);
    expect(hasGeneratedMark('/* eslint-disable */\n// GENERATED by y — DO NOT EDIT.\n')).toBe(true);
    expect(hasGeneratedMark('#!/bin/sh\n# Auto-generated by z. Do not edit.\n')).toBe(true);
    expect(hasGeneratedMark(`${'\n'.repeat(9)}// generated; do not edit`)).toBe(true);
  });

  it('does not find it in a line with only one of the words, in the two words on different lines, or on line 11', () => {
    expect(hasGeneratedMark('// generated by x\nexport const a = 1;\n')).toBe(false);
    expect(hasGeneratedMark('// do not edit by hand\n')).toBe(false);
    expect(hasGeneratedMark('// generated by x\n// do not edit\n')).toBe(false);
    expect(hasGeneratedMark(`${'\n'.repeat(10)}// Code generated by x. DO NOT EDIT.`)).toBe(false);
  });
});

// @verifies TRACE-3-01
describe('the IDs of the fragments', () => {
  beforeAll(() => prepareFragmentScanners(['ts']));

  const content = source(
    '// @implements FR-1, FR-1-01',
    '// @implements FR-2 and some words',
    '// @verifies AC-1.2.',
    'export function a() {}',
    '/** @implements DOC-1 */',
    'export function b() {}',
    '/* @verifies BLK-1 */',
    'export function c() {}',
    '/**',
    ' * @implements {Shape}',
    ' */',
    'export class D {}',
    '// @implements FR-9',
    '',
    'export const e = 1;',
    '/// @implements TRI-1',
    'export const f = 1;',
  );

  it('reads the IDs of the line comments before a fragment, and returns those of documentation and block comments apart', () => {
    const scanned = scanFile('src/a.ts', content, { test: false })!;
    expect(scanned.language).toBe('ts');
    expect(scanned.fragments.map(({ name, implements: impl, verifies }) => ({ name, implements: impl, verifies }))).toEqual([
      // each word of a list that is an ID is read (`and some words` too: check reports them as unknown IDs)
      { name: 'a', implements: ['FR-1', 'FR-1-01', 'FR-2', 'and', 'some', 'words'], verifies: ['AC-1.2'] },
      { name: 'b', implements: [], verifies: [] },
      { name: 'c', implements: [], verifies: [] },
      { name: 'D', implements: [], verifies: [] },
      { name: 'e', implements: [], verifies: [] },
      { name: 'f', implements: [], verifies: [] },
    ]);
    expect(scanned.misplacedAnnotations).toEqual([
      { line: 5, style: 'doc', tag: 'implements', ids: ['DOC-1'], fragment: 'b' },
      { line: 7, style: 'block', tag: 'verifies', ids: ['BLK-1'], fragment: 'c' },
      { line: 16, style: 'doc', tag: 'implements', ids: ['TRI-1'], fragment: 'f' },
    ]);
  });

  it('reads the same comment as a line comment as IDs', () => {
    const scanned = scanFile('src/a.ts', source('// @implements DOC-1', 'export function b() {}'), { test: false })!;
    expect(scanned.fragments[0]!.implements).toEqual(['DOC-1']);
    expect(scanned.misplacedAnnotations).toEqual([]);
  });

  it('gives the line comments before the first fragment of a test file, but those that follow code, and none for a source', () => {
    const content = source('#!/usr/bin/env node', '// a', "import { b } from './b.js'; // c", '/* d */', '/** e */', '/// f', "import { g } from './g.js'; /* h", '// i', '*/', '  // j', '', '// k', 'const l = `', '// m', '`;', '// n');
    expect(scanFile('test/a.test.ts', content, { test: true })!.headComments.map(({ line, text }) => `${line}: ${text}`)).toEqual(['2: a', '10: j', '12: k']);
    expect(scanFile('src/a.ts', content, { test: false })!.headComments).toEqual([]);
    // a file without a fragment is read to its end
    expect(scanFile('test/a.test.ts', source('// a', '', '// b'), { test: true })!.headComments.map(({ text }) => text)).toEqual(['a', 'b']);
  });

  it('gives nothing for a file of no language', () => {
    expect(scanFile('README.md', '# title\n', { test: false })).toBeUndefined();
  });
});

// @verifies FRAG-3-02
describe('the calls of shared tests in a TypeScript test file', () => {
  beforeAll(() => prepareFragmentScanners(['ts']));

  const read = (test: boolean, ...lines: string[]) =>
    scanFile('test/a.test.ts', source(...lines), { test })!.fragments.map(({ kind, name, line, endLine, verifies, titles }) => ({ kind, name, line, endLine, verifies, titles }));
  const unit = { kind: 'test', titles: 'shared' };
  const helper = { kind: 'statement', name: '<statement>', verifies: [], titles: undefined };

  it('reads an outermost call with @verifies before it as a test, named by its first argument when it is a string, or else by the function', () => {
    const lines = [
      '// @verifies FR-1', // 1
      'sharedSuite(makeRuntime);', // 2
      'prepare();', // 3
      '// @verifies FR-2', // 4
      "sharedSuite('the store', makeRuntime);", // 5
      '// @verifies FR-3', // 6
      'suites.shared(', // 7
      '  makeRuntime,', // 8
      ');', // 9
      '// @verifies FR-4', // 10
      'suiteOf(makeRuntime)();', // 11
      '// @verifies FR-5', // 12
      '(() => { sharedSuite(makeRuntime); })();', // 13
      '// @verifies FR-6', // 14
      "describe('own', () => {});", // 15
    ];
    expect(read(true, ...lines)).toEqual([
      { ...unit, name: 'sharedSuite', line: 2, endLine: 2, verifies: ['FR-1'] },
      // the statement after it is not a part of it
      { ...helper, line: 3, endLine: 3 },
      { ...unit, name: 'the store', line: 5, endLine: 5, verifies: ['FR-2'] },
      { ...unit, name: 'suites.shared', line: 7, endLine: 9, verifies: ['FR-3'] },
      { ...unit, name: 'suiteOf', line: 11, endLine: 11, verifies: ['FR-4'] },
      { ...unit, name: '<call>', line: 13, endLine: 13, verifies: ['FR-5'] },
      // a describe, it or test call is a test by its title, as without the rule
      { kind: 'test', titles: undefined, name: 'own', line: 15, endLine: 15, verifies: ['FR-6'] },
    ]);
  });

  it('negative control: a call without @verifies right before it stays a helper, joined with the statements after it as before', () => {
    expect(read(true, 'sharedSuite(a);', 'sharedSuite(b);')).toEqual([{ ...helper, line: 1, endLine: 2 }]);
    expect(read(true, '// The suites of the store.', 'sharedSuite(a);', 'sharedSuite(b);')).toEqual([{ ...helper, line: 2, endLine: 3 }]);
    expect(read(true, '// @implements FR-1', 'sharedSuite(a);')).toEqual([{ ...helper, line: 2, endLine: 2 }]);
    expect(read(true, '// @verifies FR-1', '', 'sharedSuite(a);')).toEqual([{ ...helper, line: 3, endLine: 3 }]);
    expect(read(true, '/** @verifies FR-1 */', 'sharedSuite(a);')).toEqual([{ ...helper, line: 2, endLine: 2 }]);
  });

  it('negative control: @verifies before a statement that is no call, or in a file that is not a test file, makes no test', () => {
    expect(read(true, '// @verifies FR-1', 'runtime = make();').map(({ kind }) => kind)).toEqual(['statement']);
    expect(read(true, '// @verifies FR-1', 'const runtime = make();').map(({ kind }) => kind)).toEqual(['declaration']);
    expect(read(false, '// @verifies FR-1', 'sharedSuite(a);').map(({ kind }) => kind)).toEqual(['statement']);
  });
});

// @verifies COVER-7-01
describe('the language of @verifies', () => {
  beforeAll(() => prepareFragmentScanners(['ts']));

  const scan = (...lines: string[]) => scanFile('test/a.test.ts', source(...lines, "it('a', () => {});"), { test: true })!;

  it('reads the language in parentheses right after @verifies for each ID of its list', () => {
    const scanned = scan('// @verifies(go) FR-1, FR-1-01', '// @verifies FR-2');
    expect(scanned.fragments[0]!.verifies).toEqual(['FR-1', 'FR-1-01', 'FR-2']);
    expect(Object.fromEntries(scanned.fragments[0]!.verifiedIn)).toEqual({ 'FR-1': ['go'], 'FR-1-01': ['go'] });
    expect(scanned.invalidAnnotations).toEqual([]);
  });

  it('gathers the languages of two marks of one ID', () => {
    const scanned = scan('// @verifies(go) FR-1', '// @verifies(rust) FR-1');
    expect(scanned.fragments[0]!.verifies).toEqual(['FR-1']);
    expect(Object.fromEntries(scanned.fragments[0]!.verifiedIn)).toEqual({ 'FR-1': ['go', 'rust'] });
  });

  it('gives no language without the parentheses', () => {
    const scanned = scan('// @verifies FR-1');
    expect(scanned.fragments[0]!.verifiedIn.size).toBe(0);
  });

  it('fails parentheses that name no language, after a space, or after @implements, as a word that is no ID', () => {
    const scanned = scan('// @verifies(golang) FR-1', '// @verifies (go) FR-2', '// @implements(go) FR-3', '// @verifies() FR-4');
    expect(scanned.fragments[0]!.verifies).toEqual(['FR-1', 'FR-2', 'FR-4']);
    expect(scanned.fragments[0]!.implements).toEqual(['FR-3']);
    expect(scanned.fragments[0]!.verifiedIn.size).toBe(0);
    expect(scanned.invalidAnnotations).toEqual([
      { line: 1, tag: 'verifies', words: ['(golang)'], fragment: 'a' },
      { line: 2, tag: 'verifies', words: ['(go)'], fragment: 'a' },
      { line: 3, tag: 'implements', words: ['(go)'], fragment: 'a' },
      { line: 4, tag: 'verifies', words: ['()'], fragment: 'a' },
    ]);
  });
});
