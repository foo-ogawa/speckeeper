/**
 * The imports that a fragment uses, and the places of a file that no fragment tells a change of (`withFingerprints` of src/core/fragments/common.ts, with the
 * imports of each reader).
 *
 * Test design:
 *  - Question 1: does each reader give the names that the imports of its language bind, with what each is of, to the fragments that hold them and to no other?
 *    Source: FINGERPRINT-6. Method: for each language one file with the forms of its imports and a fragment that uses some. Criterion: the exact list.
 *  - Question 2: are the imports that no name ties to a fragment, and the other code outside the fragments, counted? Method: the same files, whose places are
 *    counted by hand. Negative control: a file whose code is all in fragments and in imports that they use has none.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { prepareFragmentScanners, scanFile } from '../../../src/core/fragments/index.ts';

beforeAll(() => prepareFragmentScanners(['ts']));

const CASES: [language: string, path: string, content: string, imports: Record<string, string[]>, unseen: number][] = [
  [
    'ts', 'a.ts',
    [
      "import base, { x, y as z, type T } from './m';", "import * as all from 'all';", "import eq = require('eq');", "import { unused } from './none';", "import './effect';",
      "export { again } from './again';", 'export function f(): T { return base(z, all.x, eq); }', 'const g = () => x;',
    ].join('\n'),
    { f: ['base=./m default', 'x=./m x', 'z=./m y', 'T=./m T', 'all=all *', 'eq=require(\'eq\')'], g: ['x=./m x'], '<statement>': [] },
    2, // `unused`, and the export from another module
  ],
  [
    'go', 'a.go',
    'package a\n\nimport "fmt"\nimport (\n\tj "encoding/json"\n\t"example.com/m/v2"\n\t"gopkg.in/yaml.v3"\n\t. "math"\n)\n\nfunc F() { fmt.Print(j.X, m.Y, yaml.Z) }\nfunc G() { fmt.Print() }\n',
    { F: ['fmt=fmt', 'j=encoding/json', 'm=example.com/m/v2', 'yaml=gopkg.in/yaml.v3'], G: ['fmt=fmt'] },
    1, // `package a`
  ],
  [
    'python', 'a.py',
    'import os.path, sys as system\nfrom .m import (a, b as c)\nfrom n import *\nimport unused\n\ndef f():\n    return os.path.x(a, c)\n\nG = system.argv\n',
    { f: ['os=os.path', 'a=.m a', 'c=.m b'], G: ['system=sys'] },
    2, // `from n import *` and `unused`
  ],
  [
    'rust', 'a.rs',
    'use std::{io::{self, Read as R}, fmt::*};\nuse a::b;\nuse a::Trait;\n\nfn f() { io::x(R, b) }\nmod m {\n    use c::d;\n    fn g() { d(b) }\n}\n',
    { f: ['io=std::io', 'R=std::io::Read', 'b=a::b'], 'm::g': ['b=a::b', 'd=c::d'] },
    3, // the trait, which no name holds, and `mod m {` with its `}`
  ],
  [
    'php', 'a.php',
    '<?php\nnamespace N;\nuse A\\B as C, A\\D;\nuse E\\{F, G as H};\nuse function I\\j;\nuse K\\Unused;\n\nfunction f() { return new C(D::X, H\\Y, new F, j()); }\n',
    { f: ['C=A\\B', 'D=A\\D', 'F=E\\F', 'H=E\\G', 'j=function I\\j'] },
    2, // `<?php namespace N;` and `Unused`
  ],
  ['swift', 'a.swift', 'import Foundation\n\nfunc f() {}\n', { f: [] }, 1],
  ['c', 'a.c', '#include <stdio.h>\n#ifdef A\nint f(void) { return 1; }\n#endif\n', { f: [] }, 2],
  ['shell', 'a.sh', 'f() { echo; }\n. ./b.sh\n', { f: [], '<statement>': [] }, 0],
];

// @verifies FINGERPRINT-6-01, FINGERPRINT-6-02
describe('the imports of a fragment', () => {
  it.each(CASES)('are those whose names it holds, and the rest is counted (%s)', (_language, path, content, imports, unseen) => {
    const file = scanFile(path, content, { test: false })!;
    expect(Object.fromEntries(file.fragments.map((fragment) => [fragment.name, fragment.imports().map(({ name, from }) => `${name}=${from}`)]))).toEqual(
      Object.fromEntries(Object.entries(imports).map(([name, list]) => [name, list])),
    );
    expect(file.unseen()).toBe(unseen);
  });

  it('give the lines that are of the whole file to every fragment: the interpreter, and the constraint of a build', () => {
    const heads = (path: string, content: string) => scanFile(path, content, { test: false })!.fragments.map((fragment) => fragment.imports().map(({ from }) => from));
    expect(heads('a.sh', '#!/bin/bash -e\nf() { echo; }\necho\n')).toEqual([['#!/bin/bash -e'], ['#!/bin/bash -e']]);
    expect(heads('a.ts', "#!/usr/bin/env node\nimport { x } from './x';\nexport const y = x;\n")).toEqual([['#!/usr/bin/env node', './x x']]);
    expect(heads('a.go', '//go:build linux\n// +build linux\n\npackage a\n\nfunc F() {}\nfunc G() {}\n')).toEqual([['//go:build linux', '// +build linux'], ['//go:build linux', '// +build linux']]);
    expect(heads('a.rs', '#![allow(x)]\nfn f() {}\n')).toEqual([[]]);
    // the C code of cgo is in a comment
    expect(heads('a.go', 'package a\n\n// #include <a.h>\nimport "C"\n\nfunc F() { C.f() }\n')).toEqual([['C #include <a.h>']]);
    // and a test file that is one test holds its interpreter in its own value
    const whole = (line: string) => scanFile('test/a.sh', `${line}\n# @verifies X\necho\n`, { test: true })!.fileFingerprint();
    expect(whole('#!/bin/sh')).not.toBe(whole('#!/bin/bash'));
  });

  it('are none that is not seen in a file whose code is all in fragments and in imports that they use', () => {
    expect(scanFile('a.ts', "import { x } from './x';\nexport const y = x;\n", { test: false })!.unseen()).toBe(0);
  });
});
