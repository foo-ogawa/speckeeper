/**
 * `speckeeper check` with the fields `values`, `docs` and `requireUsecase` of `ssot` (src/core/ssot-rules.ts).
 *
 * Test design:
 *  - Question 1 (`values`): do two values of one subject and property whose language and dialect overlap, and that differ, fail with the two
 *    IDs and files, and does the name of an error that no fragment naming the item holds fail? Source: the field `values` of the design items
 *    and decisions (`subject`, `property`, `value`, `language`, `dialect`; a field left out is every language or dialect) and the rule that
 *    the name of an error is looked for as written in the fragments whose `@implements` names the item. Method: a git repository in a temporary
 *    folder with a short TypeScript source and an SSOT of a requirement, design items and a decision; the well-formed project passes, and each
 *    rule is broken once, with negative controls for the overlap (two languages, two dialects) and for the item of the fragment. Criterion: the
 *    exit code and the error with the IDs and files.
 *  - Question 2 (`docs`): does a line outside the embedoc marker blocks fail with its file and line, are the front matter and the generated
 *    documents not read, are the markers read in the comment style of the target of embedoc.config.yaml, are the documents of a pattern of `!`
 *    not read (as in the globs of the other roles), is a line that is only an implementation mark (`<!-- @implements <ID> -->`, read once for
 *    the check and the coverage of `doc`) no text while any other comment is, and does a glob that selects no document fail? Method: Markdown documents in the same
 *    repository; each rule has a document that fails without it.
 *  - Question 3 (`requireUsecase`): does a requirement that names no use case in its satisfiesTargets fail? Method: one requirement with a use
 *    case and one without.
 *  - Question 4: without the fields, does none of these checks run? Method: the broken projects with the fields left out report none of
 *    their findings.
 *
 * The Contracts of the design items, decisions and use cases are written here with their IDs only: the checks tell the kinds by the ID of
 * the Contract.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';
import { readEmbeds } from '../../src/core/docs-check.js';
import { repoRoot } from '../support/ssot-project.js';

const TYPES = ['implements', 'satisfies', 'refines', 'verifies', 'verifiedBy', 'dependsOn', 'uses', 'includes', 'traces', 'relatedTo'];
const requirement = (id: string, satisfies: string[] = []) => ({
  id,
  level: 'L1',
  name: id,
  description: id,
  type: 'functional',
  priority: 'must',
  acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
  ...Object.fromEntries(TYPES.map((type) => [`${type}Targets`, []])),
  satisfiesTargets: satisfies,
  relationNotes: [],
  confirmation: 'confirmed',
  basis: [{ kind: 'decision', note: 'Decided by the owner.', ref: 'https://example.com/decision/1' }],
});
type Value = { subject: string; property: string; value: unknown; language?: string; dialect?: string };
const design = (id: string, values: Value[]) => ({
  id,
  title: id,
  statement: 'The query returns at most the limit.',
  appliesTo: { languages: ['ts'] },
  derivedFrom: 'requirement',
  satisfiesTargets: ['FR-001'],
  values,
});
const decision = (id: string, refines: string, values: Value[]) => ({ id, title: id, statement: 'The limit of a dialect.', appliesTo: { languages: ['ts'] }, refinesTargets: [refines], values });

const LOCAL: Record<string, string> = { 'design.yaml': 'speckeeper.design-item', 'decision.yaml': 'speckeeper.decision', 'usecase.yaml': 'speckeeper.usecase' };
const INSTANCES: Record<string, object[]> = {
  'fr.yaml': [requirement('FR-001', ['UC-1'])],
  'design.yaml': [
    design('DS-1', [
      { subject: 'query.limit', property: 'max', value: 10 },
      { subject: 'query', property: 'error', value: 'LimitExceeded' },
    ]),
    // The same value for one language overlaps DS-1 and agrees with it; a default is another property
    design('DS-2', [
      { subject: 'query.limit', property: 'max', value: 10, language: 'ts' },
      { subject: 'query.limit', property: 'default', value: 5 },
    ]),
  ],
  'decision.yaml': [decision('DS-1-1', 'DS-1', [{ subject: 'query.limit', property: 'max', value: 10, dialect: 'mysql' }])],
  'usecase.yaml': [{ id: 'UC-1', name: 'Query the orders' }],
};

const SOURCES: Record<string, string> = {
  '.gitignore': 'node_modules\n',
  'src/a.ts': [
    '// @implements DS-1', // 1
    'export function query(n: number): number {', // 2
    "  if (n > 10) throw new Error('LimitExceeded');", // 3
    '  return n;', // 4
    '}', // 5
    '', // 6
    '// @implements DS-2, DS-1-1', // 7
    'export const DEFAULT_LIMIT = 5;', // 8
    '',
  ].join('\n'),
  'test/a.test.ts': ["import { it } from 'vitest';", '', '// @verifies DS-1', "it('queries', () => {});", ''].join('\n'),
  'docs/a.md': [
    '---', // 1
    'title: Orders', // 2
    '---', // 3
    '# Orders', // 4
    '', // 5
    '<!--@embedoc:ssot_text id="DS-1"-->', // 6
    'The query returns at most the limit.', // 7
    '<!--@embedoc:end-->', // 8
    '',
  ].join('\n'),
};

const FRAGMENTS = [{ sources: ['src/**/*.ts'], tests: ['test/**/*.test.ts'] }];

// @verifies VALUE-1-01, VALUE-2-01, DOCS-3-01, DOCS-4-01, DOCS-5-01, DOCS-8-01, DOCS-14-01, TRACE-20-01, FR-005-03, FR-005-05, FR-060-01
describe('check: values, documents and use cases of the SSOT', { timeout: 180_000 }, () => {
  let directory: string;
  let output: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const project = (ssot: Record<string, unknown>, instances: Record<string, object[]> = INSTANCES) => {
    cpSync(join(repoRoot, 'ssot', 'standard'), join(directory, 'node_modules', 'speckeeper', 'ssot', 'standard'), {
      recursive: true,
      filter: (path) => !['design-item', 'decision', 'trace-item', 'usecase'].some((name) => basename(path) === `${name}.contract.yaml`),
    });
    for (const contract of Object.values(LOCAL)) {
      write(`node_modules/local/${contract}.contract.yaml`, stringify({ id: contract, version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    }
    write(
      'ssot.config.yaml',
      stringify({
        contracts: ['node_modules/speckeeper/ssot/standard', 'node_modules/local'],
        instances: Object.keys(instances).map((file) => ({ files: [file], contract: `${LOCAL[file] ?? 'speckeeper.functional-requirement'}@1.0.0` })),
      }),
    );
    for (const [file, docs] of Object.entries(instances)) write(file, docs.map((doc) => stringify(doc)).join('---\n'));
    // each requirement has an implementation and a test there: the requirements without one are no question of these tests
    const requirements = (instances['fr.yaml'] ?? []).map((item) => (item as { id: string }).id).join(' ');
    write('notes/implements.txt', `// @implements ${requirements}\n`);
    write('notes/verifies.txt', `// @verifies ${requirements}\n`);
    write('speckeeper.config.yaml', stringify({ ssot: { root: '.', ...ssot }, sources: [{ type: 'annotation', paths: ['notes/implements.txt'], relation: 'implements' }, { type: 'annotation', paths: ['notes/verifies.txt'], relation: 'verifiedBy' }] }));
    for (const [path, content] of Object.entries(SOURCES)) write(path, content);
  };
  const withDesign = (values: Record<string, Value[]>) => ({
    ...INSTANCES,
    'design.yaml': INSTANCES['design.yaml']!.map((doc) => {
      const id = (doc as { id: string }).id;
      return id in values ? { ...doc, values: values[id] } : doc;
    }),
  });
  const check = async () => {
    const git = (...args: string[]) => execFileSync('git', args, { cwd: directory, stdio: ['ignore', 'pipe', 'pipe'] });
    git('init', '-q');
    git('add', '-A');
    await checkCommand(undefined, {});
    return output.join('\n');
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-rules-'));
    output = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation((...args) => void output.push(args.join(' ')));
    process.exitCode = undefined;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });

  describe('1. values', () => {
    it('passes for values that agree where they overlap, and counts them', async () => {
      project({ fragments: FRAGMENTS, values: true });
      const text = await check();
      expect(text).not.toContain('✗');
      expect(text).toContain('Values: 5 (conflicting pairs 0), error names: 1 (in no fragment 0)');
      expect(process.exitCode).toBeUndefined();
    });

    it('fails for two values of one subject and property that differ where they overlap, with both IDs and files', async () => {
      project({ fragments: FRAGMENTS, values: true }, { ...INSTANCES, 'decision.yaml': [decision('DS-1-1', 'DS-1', [{ subject: 'query.limit', property: 'max', value: 20, dialect: 'mysql' }])] });
      const text = await check();
      // DS-1 leaves out the dialect, so it is every dialect and overlaps mysql; DS-2 is for ts and the decision for every language
      expect(text).toContain('The max of query.limit is 10 in DS-1 (design.yaml; every language and dialect) and 20 in DS-1-1 (decision.yaml; dialect mysql)');
      expect(text).toContain('The max of query.limit is 10 in DS-2 (design.yaml; language ts) and 20 in DS-1-1 (decision.yaml; dialect mysql)');
      expect(text).toContain('conflicting pairs 2');
      expect(process.exitCode).toBe(1);
    });

    it('passes for values that differ for two languages or for two dialects, which do not overlap', async () => {
      project(
        { fragments: FRAGMENTS, values: true },
        withDesign({
          'DS-1': [
            { subject: 'query.limit', property: 'max', value: 10, language: 'go' },
            { subject: 'query', property: 'error', value: 'LimitExceeded' },
          ],
          'DS-2': [
            { subject: 'query.limit', property: 'max', value: 30, language: 'ts', dialect: 'postgresql' },
            { subject: 'query.limit', property: 'default', value: 5 },
          ],
        }),
      );
      const text = await check();
      // DS-1-1 (every language, mysql) overlaps DS-1 (go) with the same value 10, and differs from DS-2 (ts, postgresql) in the dialect
      expect(text).toContain('conflicting pairs 0');
      expect(text).not.toContain('The max of query.limit');
      expect(process.exitCode).toBeUndefined();
    });

    it('fails for the name of an error that no fragment naming the item holds', async () => {
      project({ fragments: FRAGMENTS, values: true });
      write('src/a.ts', SOURCES['src/a.ts']!.replace("throw new Error('LimitExceeded')", "throw new Error('TooMany')"));
      const text = await check();
      expect(text).toContain('The error "LimitExceeded" of DS-1 is written in no fragment whose @implements names DS-1 (design.yaml)');
      expect(text).toContain('error names: 1 (in no fragment 1)');
      expect(process.exitCode).toBe(1);
    });

    it('fails for the name of an error that only a fragment of another item holds', async () => {
      project({ fragments: FRAGMENTS, values: true });
      write('src/a.ts', SOURCES['src/a.ts']!.replace("throw new Error('LimitExceeded')", "throw new Error('TooMany')") + "\n// @implements DS-2\nexport const NAME = 'LimitExceeded';\n");
      const text = await check();
      expect(text).toContain('The error "LimitExceeded" of DS-1 is written in no fragment whose @implements names DS-1');
      expect(process.exitCode).toBe(1);
    });

    it('fails when it sees no value', async () => {
      project({ fragments: FRAGMENTS, values: true }, { ...withDesign({ 'DS-1': [], 'DS-2': [] }), 'decision.yaml': [decision('DS-1-1', 'DS-1', [])] });
      expect(await check()).toContain('No value of a design item or a decision was seen');
      expect(process.exitCode).toBe(1);
    });

    it('does not compare the values without the field', async () => {
      project({ fragments: FRAGMENTS }, { ...INSTANCES, 'decision.yaml': [decision('DS-1-1', 'DS-1', [{ subject: 'query.limit', property: 'max', value: 20 }])] });
      const text = await check();
      expect(text).not.toContain('The max of query.limit');
      expect(text).not.toContain('Values:');
      expect(process.exitCode).toBeUndefined();
    });
  });

  describe('2. documents', () => {
    it('passes for headings, blank lines and marker blocks, and does not read the front matter', async () => {
      project({ docs: ['docs/**/*.md'] });
      const text = await check();
      expect(text).not.toContain('✗');
      expect(text).toContain('Documents: 1 (lines outside the marker blocks 0)');
      // The reading of the markers returns the front matter as text: the check passes it over
      expect(readEmbeds(SOURCES['docs/a.md']!).outside.map(({ line }) => line)).toEqual([1, 2, 3]);
      expect(process.exitCode).toBeUndefined();
    });

    it('lists the files that git tracks once for the fragments and the documents (before the change, twice)', async () => {
      project({ docs: ['docs/**/*.md'], fragments: FRAGMENTS });
      // a git that notes each call before the real one
      const calls = join(directory, '.git', 'calls');
      const real = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf-8' }).trim();
      const bin = join(directory, '.git', 'bin');
      mkdirSync(bin, { recursive: true });
      writeFileSync(join(bin, 'git'), `#!/bin/sh\necho "$1" >> '${calls}'\nexec '${real}' "$@"\n`, { mode: 0o755 });
      vi.stubEnv('PATH', `${bin}:${process.env['PATH']}`);
      try {
        expect(await check()).toContain('Documents: 1 (lines outside the marker blocks 0)');
      } finally {
        vi.unstubAllEnvs();
      }
      expect(readFileSync(calls, 'utf-8').split('\n').filter((call) => call === 'ls-files')).toHaveLength(1);
    });

    it('passes over the front matter of a document with CRLF line endings, and fails for the line after it', async () => {
      project({ docs: ['docs/**/*.md'] });
      write('docs/a.md', '---\r\ntitle: Orders\r\n---\r\nWritten by hand.\r\n');
      const text = await check();
      expect(text).toContain('The line is outside the embedoc marker blocks (docs/a.md:4): Written by hand.');
      expect(text).toContain('Documents: 1 (lines outside the marker blocks 1)');
    });

    it('fails for a line outside the marker blocks, with its file and line', async () => {
      project({ docs: ['docs/**/*.md'] });
      write('docs/a.md', `${SOURCES['docs/a.md']}Written by hand.\n`);
      const text = await check();
      expect(text).toContain('The line is outside the embedoc marker blocks (docs/a.md:9): Written by hand.');
      expect(text).toContain('Documents: 1 (lines outside the marker blocks 1)');
      expect(process.exitCode).toBe(1);
    });

    describe('the text of a ssot_text block beside the one of the SSOT', () => {
      const document = (block: string) => {
        project({ docs: ['docs/**/*.md'] });
        write('docs/a.md', `# Orders\n\n${block}\n`);
      };
      const errors = async () => {
        output.length = 0;
        process.exitCode = undefined;
        const lines = (await check()).split('\n').filter((line) => /[✗⚠]/.test(line)).map((line) => line.trim());
        expect(process.exitCode).toBe(lines.length > 0 ? 1 : undefined);
        return lines;
      };
      const TEXT = 'The query returns at most the limit.';
      const STALE = '✗ [DS-1] DOCUMENT-005 The text of the ssot_text block is not the one of the SSOT (docs/a.md:3): run embedoc build';

      it.each([
        ['another text', `<!--@embedoc:ssot_text id="DS-1"-->\nThe query returns all.\n<!--@embedoc:end-->`],
        ['a text that was added to', `<!--@embedoc:ssot_text id="DS-1"-->\n${TEXT}\nAnd more.\n<!--@embedoc:end-->`],
        ['no text, as before the first build', '<!--@embedoc:ssot_text id="DS-1"-->\n<!--@embedoc:end-->'],
        ['an empty line at its end', `<!--@embedoc:ssot_text id="DS-1"-->\n${TEXT}\n\n<!--@embedoc:end-->`],
        ['the text of another field', `<!--@embedoc:ssot_text id="DS-1" field="title"-->\n${TEXT}\n<!--@embedoc:end-->`],
      ])('fails for a block with %s, with the document and the ID (before the change, the check did not see it)', async (_, block) => {
        document(block);
        expect(await errors()).toEqual([STALE]);
      });

      it.each([
        ['by its default field', `<!--@embedoc:ssot_text id="DS-1"-->\n${TEXT}\n<!--@embedoc:end-->`],
        ['by a field', '<!--@embedoc:ssot_text id="DS-1" field="title"-->\nDS-1\n<!--@embedoc:end-->'],
        ['with the root of the SSOT', `<!--@embedoc:ssot_text id="DS-1" root="."-->\n${TEXT}\n<!--@embedoc:end-->`],
        ['on one line', `## <!--@embedoc:ssot_text id="DS-1" field="title"-->DS-1<!--@embedoc:end-->`],
        ['with an indented end marker', `<!--@embedoc:ssot_text id="DS-1"-->\n${TEXT}\n  <!--@embedoc:end-->`],
        ['with CRLF line ends', `<!--@embedoc:ssot_text id="DS-1"-->\r\n${TEXT}\r\n<!--@embedoc:end-->`],
        ['of the SSOT of another root', '<!--@embedoc:ssot_text id="X-1" root="other"-->\nAnything.\n<!--@embedoc:end-->'],
        ['whose ID the front matter gives', '<!--@embedoc:ssot_text id="${item}"-->\nAnything.\n<!--@embedoc:end-->'],
        ['of another embed', '<!--@embedoc:test_example file="test/a.test.ts" region="x"-->\nAnything.\n<!--@embedoc:end-->'],
      ])('passes a block with the text of the SSOT %s', async (_, block) => {
        document(block);
        expect(await errors()).toEqual([]);
      });

      it('fails for an ID and for a field that the SSOT does not have', async () => {
        document('<!--@embedoc:ssot_text id="DS-404"-->\nGone.\n<!--@embedoc:end-->\n\n<!--@embedoc:ssot_text id="DS-1" field="note"-->\nGone.\n<!--@embedoc:end-->');
        expect(await errors()).toEqual([
          '✗ [DS-404] DOCUMENT-006 The ssot_text block names what the SSOT does not have (docs/a.md:3): no Instance has the ID DS-404',
          '✗ [DS-1] DOCUMENT-006 The ssot_text block names what the SSOT does not have (docs/a.md:7): the field note of DS-1 is missing',
        ]);
      });

      it('compares nothing without the field docs', async () => {
        project({});
        write('docs/a.md', '<!--@embedoc:ssot_text id="DS-1"-->\nOld.\n<!--@embedoc:end-->\n');
        expect(await errors()).toEqual([]);
      });
    });

    it('does not count an implementation mark (<!-- @implements <ID> -->) as text, the same line that the coverage of doc reads', async () => {
      project({ docs: ['docs/**/*.md'] });
      write('docs/a.md', `${SOURCES['docs/a.md']}<!-- @implements DS-2 -->\n  <!-- @implements DS-1, DS-1-1 -->\n`);
      const text = await check();
      // before the change, both lines failed as lines outside the marker blocks
      expect(text).not.toContain('outside the embedoc marker blocks (docs/a.md');
      expect(text).toContain('Documents: 1 (lines outside the marker blocks 0)');
      expect(process.exitCode).toBeUndefined();
    });

    it.each([
      ['another comment', '<!-- A note written by hand. -->'],
      ['a mark with a word that is no ID', '<!-- @implements DS-2 (by hand) -->'],
      ['a mark with text after it', '<!-- @implements DS-2 --> by hand'],
      ['a mark without an ID', '<!-- @implements -->'],
      ['a verifies comment', '<!-- @verifies DS-2 -->'],
    ])('negative control: still counts %s as text', async (_name, line) => {
      project({ docs: ['docs/**/*.md'] });
      write('docs/a.md', `${SOURCES['docs/a.md']}${line}\n`);
      const text = await check();
      expect(text).toContain(`The line is outside the embedoc marker blocks (docs/a.md:9): ${line}`);
      expect(process.exitCode).toBe(1);
    });

    it('fails for an implementation mark that names an ID that the SSOT does not have, as for any annotation', async () => {
      project({ docs: ['docs/**/*.md'] });
      write('docs/a.md', `${SOURCES['docs/a.md']}<!-- @implements DS-2 DS-404 -->\n`);
      const text = await check();
      expect(text).toContain('Annotation names the unknown ID "DS-404" (docs/a.md:9)');
      expect(text).toContain('Documents: 1 (lines outside the marker blocks 0)');
      expect(process.exitCode).toBe(1);
    });

    it('does not read a generated document, and reads the same document when generated does not hold it', async () => {
      const generatedDoc = '<!-- Generated by a tool. Do not edit. -->\nThe list of the orders.\n';
      project({ docs: ['docs/**/*.md'], generated: [{ files: ['docs/gen.md'], items: ['DS-1'] }] });
      write('docs/gen.md', generatedDoc);
      expect(await check()).toContain('Documents: 1 (lines outside the marker blocks 0)');
      expect(process.exitCode).toBeUndefined();

      output.length = 0;
      project({ docs: ['docs/**/*.md'] });
      write('docs/gen.md', generatedDoc);
      expect(await check()).toContain('The line is outside the embedoc marker blocks (docs/gen.md:2): The list of the orders.');
      expect(process.exitCode).toBe(1);
    });

    it('reads the markers in the comment style of the target of embedoc.config.yaml', async () => {
      const notes = '# Notes\n\n/* @embedoc:ssot_text id="DS-1" */\nThe query returns at most the limit.\n/* @embedoc:end */\n';
      project({ docs: ['docs/**/*.md', 'notes/**/*.md'] });
      write('notes/b.md', notes);
      write('embedoc.config.yaml', stringify({ version: '1.0', targets: [{ pattern: './notes/**/*.md', comment_style: 'block' }, { pattern: './docs/**/*.md', comment_style: 'html' }] }));
      expect(await check()).toContain('Documents: 2 (lines outside the marker blocks 0)');
      expect(process.exitCode).toBeUndefined();

      // Without embedoc.config.yaml the markers are read as HTML comments, and the block of notes/b.md is text
      output.length = 0;
      rmSync(join(directory, 'embedoc.config.yaml'));
      rmSync(join(directory, '.git'), { recursive: true, force: true });
      expect(await check()).toContain('The line is outside the embedoc marker blocks (notes/b.md:4): The query returns at most the limit.');
      expect(process.exitCode).toBe(1);
    });

    it('fails for an unknown comment style of embedoc.config.yaml', async () => {
      project({ docs: ['docs/**/*.md'] });
      write('embedoc.config.yaml', stringify({ targets: [{ pattern: './docs/**/*.md', comment_style: 'percent' }] }));
      expect(await check()).toContain('embedoc.config.yaml names the unknown comment style "percent" for ./docs/**/*.md');
      expect(process.exitCode).toBe(1);
    });

    it('takes the documents of a pattern of ! out of the check, and reads them without the pattern', async () => {
      project({ docs: ['docs/**/*.md', '!docs/notes/**'] });
      write('docs/notes/c.md', 'Written by hand.\n');
      const text = await check();
      expect(text).not.toContain('docs/notes/c.md');
      expect(text).toContain('Documents: 1 (lines outside the marker blocks 0)');
      expect(process.exitCode).toBeUndefined();

      // negative control: without the pattern of ! the same document is read and fails
      output.length = 0;
      project({ docs: ['docs/**/*.md'] });
      write('docs/notes/c.md', 'Written by hand.\n');
      expect(await check()).toContain('The line is outside the embedoc marker blocks (docs/notes/c.md:1): Written by hand.');
      expect(process.exitCode).toBe(1);
    });

    it('fails when the globs select no document', async () => {
      project({ docs: ['manual/**/*.md'] });
      expect(await check()).toContain('No tracked document matches the globs of docs: manual/**/*.md');
      expect(process.exitCode).toBe(1);
    });

    it('does not read the documents without the field', async () => {
      project({});
      write('docs/a.md', `${SOURCES['docs/a.md']}Written by hand.\n`);
      const text = await check();
      expect(text).not.toContain('outside the embedoc marker blocks');
      expect(text).not.toContain('Documents:');
    });
  });

  describe('3. use cases', () => {
    const twoRequirements = (second: string[]) => ({ ...INSTANCES, 'fr.yaml': [requirement('FR-001', ['UC-1']), requirement('FR-002', second)] });

    it('passes when each requirement names a use case', async () => {
      project({ requireUsecase: true }, twoRequirements(['UC-1']));
      const text = await check();
      expect(text).toContain('Requirements that name a use case: 2 of 2 (use cases 1)');
      expect(text).not.toContain('names no use case');
    });

    it('fails for a requirement that names no use case in satisfiesTargets', async () => {
      project({ requireUsecase: true }, twoRequirements([]));
      const text = await check();
      expect(text).toContain('The requirement names no use case (speckeeper.usecase) in satisfiesTargets (fr.yaml)');
      expect(text).toContain('Requirements that name a use case: 1 of 2 (use cases 1)');
      expect(process.exitCode).toBe(1);
    });

    it('does not ask for a use case without the field', async () => {
      project({}, twoRequirements([]));
      expect(await check()).not.toContain('names no use case');
    });

    it('fails when it sees no requirement', async () => {
      const { 'fr.yaml': _requirements, ...withoutRequirements } = INSTANCES;
      project({ requireUsecase: true }, withoutRequirements);
      expect(await check()).toContain('No requirement was seen for requireUsecase');
      expect(process.exitCode).toBe(1);
    });
  });
});
