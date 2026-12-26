/**
 * The fingerprints of what an item of the SSOT promises (src/core/ssot-fingerprints.ts), and of the code that is tied to the items (`tracedFragments`
 * of src/core/ssot-inventory.ts).
 *
 * Test design:
 *  - Question 1: is the fingerprint of each unit the same when only the writing of the YAML changes (quotes, the order of the keys and of the lists
 *    that have none, folded lines, comments), and when a field changes that promises nothing? Source: FR-014-02 and FINGERPRINT-5. Method: the same
 *    item written in other ways, parsed by the parser of the SSOT (`yaml`).
 *  - Question 2: does a change of one character of a statement, of an acceptance criterion, of a value or of appliesTo change the fingerprint of that
 *    unit, and of no other one? Source: FR-014-01 and FINGERPRINT-5. Method: one change each.
 *  - Question 3: does each kind of code that names an ID (a declaration, a helper of a test, a test of a whole file, a whole file of `files`) come with
 *    the fingerprint of its own content? Source: FR-015-01, FR-017-02, FINGERPRINT-2 and FINGERPRINT-4. Method: the inventory of a git repository
 *    before and after the change of one of them.
 *  - Criterion: the units, or the fragments, whose fingerprints differ are exactly those that the change asks for.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { checkSsotInventory, tracedFragments } from '../../src/core/ssot-inventory.ts';
import type { SsotSpecs } from '../../src/core/ssot-specs.ts';
import { itemFingerprints } from '../../src/core/ssot-fingerprints.ts';

const DESIGN = 'speckeeper.design-item';
const REQUIREMENT = 'speckeeper.functional-requirement';

const design = `id: DS-1
title: Totals
statement: The total is the sum of the prices, and an empty list gives 0.
rationale: Asked for
appliesTo:
  languages: [ts, go]
  dialects: [mysql]
values:
  - subject: total.empty
    property: default
    value: 0
  - subject: total.max
    property: max
    value: "1"
    language: ts
acceptanceCriteria:
  - id: DS-1-01
    description: An empty list gives 0.
    verificationMethod: test
  - id: DS-1-02
    description: The sum is right.
    verificationMethod: inspection
    evidence: [docs/a.md]
`;
const requirement = `id: FR-1
name: Totals
description: The order shows its total.
priority: must
confirmation: unconfirmed
acceptanceCriteria:
  - id: FR-1-01
    description: The total is shown.
    verificationMethod: test
`;
const units = (contract: string, yaml: string) => itemFingerprints(contract, parse(yaml) as Record<string, unknown>);
/** The units whose fingerprints differ */
const changed = (contract: string, yaml: string, from: string, to: string): string[] => {
  expect(yaml).toContain(from);
  const [before, after] = [units(contract, yaml), units(contract, yaml.replace(from, to))];
  return [...new Set([...before.keys(), ...after.keys()])].filter((unit) => before.get(unit) !== after.get(unit));
};

// @verifies FINGERPRINT-5-01
describe('the fingerprints of an item', () => {
  it('has one for each unit: the statement, each acceptance criterion, the values and appliesTo', () => {
    expect([...units(DESIGN, design).keys()]).toEqual(['statement', 'DS-1-01', 'DS-1-02', 'values', 'appliesTo']);
    expect([...units('speckeeper.decision', 'id: D-1\nstatement: a\nappliesTo: { languages: [ts] }\nvalues: []\n').keys()]).toEqual(['statement', 'appliesTo']);
    expect([...units(REQUIREMENT, requirement).keys()]).toEqual(['statement', 'FR-1-01']);
    expect(units(DESIGN, design).get('statement')).toMatch(/^sha256:[0-9a-f]{64}$/);
    // negative control: an explanation and an external item promise nothing
    expect(units('speckeeper.explanation', 'id: E-1\ntext: a\n').size).toBe(0);
  });

  it('is the same after a change of the writing only', () => {
    const rewritten = `# a comment
acceptanceCriteria:
  - verificationMethod: 'inspection'
    description: "The sum is right."
    id: DS-1-02
    evidence:
      - docs/a.md
  - { description: An empty list gives 0., id: "DS-1-01", verificationMethod: test }
values:
  - { language: ts, value: '1', property: max, subject: total.max }
  - { value: 0x0, property: "default", subject: total.empty }
appliesTo: { dialects: [mysql], languages: ["go", ts] }
title: 'Totals'
statement: >
  The total is the sum of the prices,
  and an empty list gives 0.
id: DS-1
`;
    const before = units(DESIGN, design);
    const after = units(DESIGN, rewritten);
    expect(Object.fromEntries(after)).toEqual(Object.fromEntries(before));
    expect(Object.fromEntries(units(DESIGN, design.replace(/\n/g, '\r\n')))).toEqual(Object.fromEntries(before));
  });

  it.each([
    [DESIGN, 'title: Totals', 'title: Sums', []],
    [DESIGN, 'rationale: Asked for', 'rationale: Needed', []],
    [DESIGN, '[docs/a.md]', '[docs/b.md]', []],
    [DESIGN, 'gives 0.\nrationale', 'gives 1.\nrationale', ['statement']],
    [DESIGN, 'the prices', 'the  prices', ['statement']],
    [DESIGN, 'An empty list gives 0.', 'An empty list gives 1.', ['DS-1-01']],
    [DESIGN, 'verificationMethod: test', 'verificationMethod: review', ['DS-1-01']],
    [DESIGN, 'id: DS-1-02', 'id: DS-1-03', ['DS-1-02', 'DS-1-03']],
    [DESIGN, 'value: "1"', 'value: 1', ['values']],
    [DESIGN, '[ts, go]', '[ts]', ['appliesTo']],
    [REQUIREMENT, 'name: Totals', 'name: Total', ['statement']],
    [REQUIREMENT, 'its total.', 'the total.', ['statement']],
    [REQUIREMENT, 'priority: must', 'priority: should', []],
    [REQUIREMENT, 'unconfirmed', 'confirmed', []],
    [REQUIREMENT, 'is shown', 'is not shown', ['FR-1-01']],
  ])('of %s, a change of %j to %j changes the units %j only', (contract, from, to, expected) => {
    expect(changed(contract, contract === DESIGN ? design : requirement, from, to)).toEqual(expected);
  });
});

// @verifies FINGERPRINT-5-01
it('leaves the records out of a criterion that is verified in several ways too, and not its methods', () => {
  const several = requirement.replace(/( +)verificationMethod: test\n/, '$1verificationMethods:\n$1  all:\n$1    - method: test\n$1    - method: review\n');
  expect(several).not.toBe(requirement);
  expect(changed(REQUIREMENT, several, '- method: review\n', '- { method: review, evidence: [docs/a.md] }\n')).toEqual([]);
  expect(changed(REQUIREMENT, several, '- method: review\n', '- method: demo\n')).toEqual(['FR-1-01']);
  expect(changed(REQUIREMENT, several, '  all:', '  any:')).toEqual(['FR-1-01']);
});

// @verifies FINGERPRINT-5-01
it('has a unit for acceptsInput of a requirement when it is true, which asks for a criterion of its robustness, and for no field that explains the requirement', () => {
  const asked = `${requirement}acceptsInput: true\n`;
  expect([...units(REQUIREMENT, asked).keys()]).toEqual(['statement', 'FR-1-01', 'acceptsInput']);
  expect(changed(REQUIREMENT, asked, 'acceptsInput: true\n', '')).toEqual(['acceptsInput']);
  expect(changed(REQUIREMENT, asked, 'acceptsInput: true', 'acceptsInput: false')).toEqual(['acceptsInput']);
  // false is what a field left out says
  expect(changed(REQUIREMENT, `${requirement}acceptsInput: false\n`, 'acceptsInput: false\n', '')).toEqual([]);
  expect(changed(REQUIREMENT, `${requirement}type: security\n`, 'type: security', 'type: quality')).toEqual([]);
});

// @verifies FINGERPRINT-1-01, FINGERPRINT-1-02, FINGERPRINT-2-01, FINGERPRINT-4-01
describe('the fingerprints of the code that names an ID', () => {
  const FILES: Record<string, string> = {
    'src/a.ts': '// @implements DS-1\nexport const a = 1;\n',
    'test/a.ts': "// @verifies DS-1\nimport { a } from '../src/a';\n\nconst expected = 1;\ncheck(a, expected);\n",
    'db/a.sql': 'SELECT 1; -- a\n',
  };
  const specs: SsotSpecs = {
    ids: ['DS-1'], requirements: [], entries: [], files: [], items: new Map(), criteria: new Map(), config: {},
    owners: new Map([['DS-1', [{ contract: DESIGN, location: 'a.yaml', criterion: false }]]]),
  };
  let directory: string;
  const write = (path: string, content: string): void => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const prints = async (): Promise<Map<string, string>> => {
    execFileSync('git', ['add', '-A'], { cwd: directory });
    const inventory = await checkSsotInventory(
      specs, directory, { fragments: [{ sources: ['src/**'], tests: ['test/**'] }], files: [{ files: ['db/**'], items: ['DS-1'] }] }, join(directory, 'none.ts'),
    );
    return new Map(tracedFragments(inventory).map(({ path, name, fingerprint }) => [`${path} ${name}`, fingerprint()]));
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-fingerprints-'));
    execFileSync('git', ['init', '-q'], { cwd: directory });
    for (const [path, content] of Object.entries(FILES)) write(path, content);
  });
  afterEach(() => rmSync(directory, { recursive: true, force: true }));

  it.each([
    ['src/a.ts', 'a = 1', 'a = 2', ['src/a.ts a']],
    ['src/a.ts', 'a = 1;', 'a  =  1; // the first', []],
    ['test/a.ts', 'expected = 1', 'expected = 2', ['test/a.ts expected']],
    ['test/a.ts', 'check(a, expected)', 'check(expected, a)', ['test/a.ts test/a.ts']],
    ['db/a.sql', '-- a', '-- b', ['db/a.sql <file>']],
  ])('in %s, a change of %j to %j changes %j only', async (path, from, to, expected) => {
    const before = await prints();
    expect([...before.keys()].sort()).toEqual(['db/a.sql <file>', 'src/a.ts a', 'test/a.ts expected', 'test/a.ts test/a.ts']);
    write(path, FILES[path]!.replace(from, to));
    const after = await prints();
    expect([...after].filter(([name, value]) => before.get(name) !== value).map(([name]) => name)).toEqual(expected);
  });
});
