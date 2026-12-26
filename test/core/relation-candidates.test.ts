/**
 * The pairs of requirements that have something in common and no relation (src/core/relation-candidates.ts).
 *
 * Test design:
 *  - Question: does each clue count the pairs that it stands for, once each, until a relation or the finding of none decides them? Source: the plan of
 *    the verification of the tool: requirements of the same code, of the same subject of a value or of the same term stay until a relation is
 *    written or none is decided; they fail nothing. The numbers of three repositories showed that code of two requirements tells something, and that
 *    tests, code of more requirements and terms do not: the first two are no clue, and terms are only counted. Method: three requirements, with code,
 *    a test, two design items with values and a term that tie some of them; then a relation in either direction, and a finding. Criterion: the pairs
 *    with what they have in common, and the lines.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { stringify } from 'yaml';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkCommand } from '../../src/cli/check.ts';

const CONTRACTS: Record<string, string> = { 'fr.yaml': 'speckeeper.functional-requirement', 'design.yaml': 'speckeeper.design-item', 'term.yaml': 'speckeeper.term' };

// @verifies TRACE-26-01
describe('the pairs of requirements without a relation', { timeout: 60_000 }, () => {
  let directory: string;
  let output: string[];
  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-candidates-'));
    output = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });
  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const requirement = (id: string, description: string, fields: object = {}) => ({ id, name: id, description, ...fields });
  const design = (id: string, satisfies: string[], values: object[] = []) => ({ id, derivedFrom: 'requirement', satisfiesTargets: satisfies, values });
  const check = async (options: { requirements?: object[]; designs?: object[]; terms?: object[]; source?: string; test?: string; verbose?: boolean; ssot?: object } = {}) => {
    output.length = 0;
    const instances: Record<string, object[]> = {
      'fr.yaml': options.requirements ?? [requirement('FR-1', 'a'), requirement('FR-2', 'b'), requirement('FR-3', 'c')],
      'design.yaml': options.designs ?? [design('DS-1', ['FR-1']), design('DS-2', ['FR-2']), design('DS-3', ['FR-3'])],
      'term.yaml': options.terms ?? [{ id: 'TERM-1', term: 'unused' }],
    };
    for (const id of Object.values(CONTRACTS)) write(`node_modules/local/${id}.contract.yaml`, stringify({ id, version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    write('ssot.config.yaml', stringify({ contracts: ['node_modules/local'], instances: Object.entries(CONTRACTS).map(([file, id]) => ({ files: [file], contract: `${id}@1.0.0` })) }));
    write('.gitignore', 'node_modules\n');
    for (const [file, items] of Object.entries(instances)) write(file, items.map((item) => stringify(item)).join('---\n'));
    write('src/a.ts', options.source ?? '// @implements DS-1\nexport const A = 1;\n\n// @implements DS-2\nexport const B = 1;\n\n// @implements DS-3\nexport const C = 1;\n');
    write('test/a.test.ts', options.test ?? "// @verifies FR-1\nit('a', () => {});\n\n// @verifies FR-2\nit('b', () => {});\n\n// @verifies FR-3\nit('c', () => {});\n");
    write('speckeeper.config.yaml', stringify({ ssot: options.ssot ?? { fragments: [{ sources: ['src/**'], tests: ['test/**'] }] } }));
    execFileSync('git', ['init', '-q'], { cwd: directory });
    execFileSync('git', ['add', '-A'], { cwd: directory, stdio: 'ignore' });
    await checkCommand(undefined, { verbose: options.verbose ?? true });
    const lines = output.join('\n').split('\n');
    const from = lines.findIndex((line) => line.includes('Pairs of requirements whose relation'));
    return {
      failures: lines.filter((line) => /[✗⚠]/.test(line)),
      summary: lines.find((line) => line.includes('Pairs of requirements with something'))?.trim(),
      details: from < 0 ? [] : lines.slice(from).filter((line) => /relation|: /.test(line) && !line.includes('Not checked')).map((line) => line.replace(/^ {2}/, '')),
    };
  };
  const SUMMARY = (code: number, value: number, term: number, none = 0) =>
    `Pairs of requirements with something in common whose relation is not decided: by code of the two only ${code}, by the subject of a value ${value}${code + value > 0 ? ' (listed with --verbose)' : ''}; ` +
    `by a term ${term} (only counted); decided to have none: ${none}`;

  it('finds none among requirements that have nothing in common, and is not there without fragments', async () => {
    expect(await check()).toEqual({ failures: [], summary: SUMMARY(0, 0, 0), details: [] });
    expect((await check({ ssot: {} })).summary).toBeUndefined();
  });

  it('counts the pairs of code of two requirements once, with the first places and the number of the others, and none of tests and of wider code', async () => {
    const found = await check({
      source: ['DS-1, DS-2', 'DS-1, FR-2', 'DS-2, DS-1', 'DS-3', 'DS-1, DS-2, DS-3'].map((ids, i) => `// @implements ${ids}\nexport const ${'ABCDE'[i]} = 1;\n`).join('\n'),
      test: "// @implements DS-1, DS-3\nconst HELPER = 1;\n\n// @verifies FR-1, FR-2\nit('a', () => {});\n\n// @verifies FR-3, DS-1\nit('c', () => {});\n",
    });
    expect(found).toEqual({
      failures: [],
      summary: SUMMARY(1, 0, 0),
      details: ['Pairs of requirements whose relation is not decided, by code of the two only:', '  FR-1, FR-2: src/a.ts:2 A; src/a.ts:5 B and 1 more'],
    });
    expect((await check({ verbose: false })).details).toEqual([]);
  });

  it('counts the pairs of the subject of a value, and of a term by each of its names', async () => {
    const value = (value: number) => [{ subject: 'query.limit', property: value > 1 ? 'max' : 'min', value }];
    const found = await check({
      designs: [design('DS-1', ['FR-1'], value(10)), design('DS-2', ['FR-2'], value(1)), design('DS-3', ['FR-3'])],
      requirements: [requirement('FR-1', 'The API answers.'), requirement('FR-2', 'rapid', { acceptanceCriteria: [{ id: 'FR-2-01', description: '窓口が答える' }] }), requirement('FR-3', 'an api of its own')],
      terms: [{ id: 'TERM-1', term: '窓口', abbreviation: 'API' }, { id: 'TERM-2', term: 'none', synonyms: [{ term: 'rapid', preferred: false }] }],
    });
    expect(found.summary).toBe(SUMMARY(0, 1, 3));
    expect(found.details).toContain('  FR-1, FR-2: query.limit');
    // a term is only counted
    expect(found.details.join('\n')).not.toContain('窓口');
    // `rapid` holds no word API
    const word = await check({ requirements: [requirement('FR-1', 'the API'), requirement('FR-2', 'rapid'), requirement('FR-3', 'c')], terms: [{ id: 'TERM-1', term: 'API' }] });
    expect(word.summary).toBe(SUMMARY(0, 0, 0));
  });

  it.each([
    ['dependsOnTargets of the first', { dependsOnTargets: ['FR-2'] }, {}],
    ['relatedToTargets of the second', {}, { relatedToTargets: ['FR-1'] }],
    ['excludesTargets', { excludesTargets: ['FR-2'] }, {}],
    ['relationFindings of the first: none', { relationFindings: [{ target: 'FR-2', finding: 'none', note: 'n' }] }, {}, 1],
    ['relationFindings of both: none', { relationFindings: [{ target: 'FR-2', finding: 'none', note: 'n' }] }, { relationFindings: [{ target: 'FR-1', finding: 'none', note: 'n' }] }, 1],
    ['a contradiction that was resolved', {}, { relationFindings: [{ target: 'FR-1', finding: 'contradiction', note: 'n', resolution: 'r' }] }],
  ] as [string, object, object, number?][])('leaves out a pair that is decided: %s', async (_, first, second, none = 0) => {
    const requirements = [requirement('FR-1', 'a', first), requirement('FR-2', 'b', second), requirement('FR-3', 'c')];
    const source = ['DS-1, DS-2', 'DS-1, DS-3', 'DS-2, DS-3'].map((ids, i) => `// @implements ${ids}\nexport const ${'ABC'[i]} = 1;\n`).join('\n');
    expect((await check({ source, requirements: [requirement('FR-1', 'a'), requirement('FR-2', 'b'), requirement('FR-3', 'c')] })).summary).toBe(SUMMARY(3, 0, 0));
    expect((await check({ source, requirements: requirements.map((each) => ({ ...each, confirmation: 'unconfirmed' })) })).summary).toBe(SUMMARY(2, 0, 0, none));
  });
});
