/**
 * The review context `ssot-trace` (src/review/context.ts), read from the registry of a project with `ssot` (src/review/registry.ts).
 *
 * Test design:
 *  - Question 1: does the context of a target hold the SSOT item, the fragments whose `@implements` names it and the tests whose `@verifies`
 *    names it or one of its acceptance criteria, each with its file, its name and its text, and no fragment of another item? Source: the
 *    context `ssot-trace` gives the judge the item and the code and tests tied to it. Method: a git repository in a temporary folder with an SSOT
 *    of a requirement and two design items, a TypeScript source and a test; the packet of the target DS-1 is built by `planReview`.
 *    Criterion: the body holds the item and the names and texts of the fragment and the test of DS-1, and not the fragment of DS-2.
 *  - Question 2: does the review gate (`runReviewGate`, REVIEW-001) take a record judged before a change of a fragment, of a test or of the
 *    item as stale, and a record judged before a change of a fragment of another item as fresh? Source: a record is stale when the hash of its
 *    packet differs; the text of the fragments is in the packet. Method: a record written with the packet of the unchanged project, and the
 *    gate run after each change. Criterion: REVIEW-001 for the changes of DS-1, none for the unchanged project, for the change of DS-2 and for a change
 *    that only moves the lines of the fragments of DS-1.
 *  - Question 5: does the failure name the block that changed and the requirement tied to it? Source: FR-016-02. Method: the text of the fragment, or of the
 *    test, of DS-1 is changed, a fragment is added, or its annotation names another item. Criterion: the reasons of the stale record, word by word; the record
 *    has the fields of the records without fragments, and one that lacks them is not stale for it.
 *  - Question 3: without `ssot`, is the registry the one of the specs of the config, with no fragment? Method: the same config without `ssot`.
 *  - Question 4: does the context take a registry without the field `fragments`? Source: the type `ReviewRegistry` of the release 0.21.1 has no such
 *    field, and code that makes a registry of that form still compiles and runs. Method: the registry of the project without the field.
 *    Criterion: the body holds the item with no fragment.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { loadConfig } from '../../src/utils/config-loader.js';
import { planReview, resolveReviewSetup } from '../../src/review/checks.js';
import { ssotTraceContext } from '../../src/review/context.js';
import { runReviewGate } from '../../src/review/gate.js';
import { loadReviewRegistry } from '../../src/review/registry.js';
import type { InputHashes } from '../../src/review/packet.js';
import { recordPath, writeRecord } from '../../src/review/record.js';
import type { ReviewConfigInput } from '../../src/review/types.js';
import { repoRoot } from '../support/ssot-project.js';

const TYPES = ['implements', 'satisfies', 'refines', 'verifies', 'verifiedBy', 'dependsOn', 'uses', 'includes', 'traces', 'relatedTo'];
const REQUIREMENT = {
  id: 'FR-001',
  level: 'L1',
  name: 'Totals',
  description: 'The order shows its total.',
  type: 'functional',
  priority: 'must',
  acceptanceCriteria: [{ id: 'FR-001-01', description: 'd', verificationMethod: 'test' }],
  ...Object.fromEntries(TYPES.map((type) => [`${type}Targets`, []])),
  relationNotes: [],
  confirmation: 'confirmed',
  basis: [{ kind: 'decision', note: 'Decided by the owner.', ref: 'https://example.com/decision/1' }],
};
const design = (id: string, statement: string) => ({
  id,
  title: id,
  statement,
  appliesTo: { languages: ['ts'] },
  derivedFrom: 'requirement',
  satisfiesTargets: ['FR-001'],
  acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
});

const SOURCE = [
  '// @implements DS-1', // 1
  'export function total(prices: number[]): number {', // 2
  '  return prices.reduce((sum, price) => sum + price, 0);', // 3
  '}', // 4
  '', // 5
  '// @implements DS-2', // 6
  "export const CURRENCY = 'EUR';", // 7
  '',
].join('\n');
const TEST = ["import { it } from 'vitest';", '', '// @verifies DS-1-01', "it('sums the prices', () => {});", ''].join('\n');

const REVIEW: ReviewConfigInput = {
  checks: [
    {
      id: 'trace',
      description: 'The code and the tests keep the promise of the design item.',
      select: () => [{ id: 'DS-1', specIds: ['DS-1'] }],
      context: 'ssot-trace',
      prompt: 'Judge whether the fragments keep the statement.',
    },
  ],
};

// @verifies REVIEW-1214-01, REVIEW-1215-01, FR-016-02
describe('review: the context ssot-trace', { timeout: 120_000 }, () => {
  let directory: string;

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const writeDesigns = (first: string) => write('design.yaml', [design('DS-1', first), design('DS-2', 'The currency is fixed.')].map((doc) => stringify(doc)).join('---\n'));
  const project = (ssot: boolean) => {
    cpSync(join(repoRoot, 'ssot', 'standard'), join(directory, 'node_modules', 'speckeeper', 'ssot', 'standard'), {
      recursive: true,
      filter: (path) => !['design-item', 'trace-item'].some((name) => basename(path) === `${name}.contract.yaml`),
    });
    write('node_modules/local/design.contract.yaml', stringify({ id: 'speckeeper.design-item', version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    write(
      'ssot.config.yaml',
      stringify({
        contracts: ['node_modules/speckeeper/ssot/standard', 'node_modules/local'],
        instances: [
          { files: ['fr.yaml'], contract: 'speckeeper.functional-requirement@1.0.0' },
          { files: ['design.yaml'], contract: 'speckeeper.design-item@1.0.0' },
        ],
      }),
    );
    write('fr.yaml', stringify(REQUIREMENT));
    writeDesigns('The total is the sum of the prices.');
    write('.gitignore', 'node_modules\nreview\n');
    write('src/total.ts', SOURCE);
    write('test/total.test.ts', TEST);
    write('speckeeper.config.yaml', stringify(ssot ? { ssot: { root: '.', fragments: [{ sources: ['src/**/*.ts'], tests: ['test/**/*.test.ts'] }] } } : {}));
    execFileSync('git', ['init', '-q'], { cwd: directory });
    execFileSync('git', ['add', '-A'], { cwd: directory });
  };
  /** The setup and the registry as `speckeeper review` and the lint gate read them from the project */
  const load = async () => {
    const config = await loadConfig(undefined, directory);
    return { setup: resolveReviewSetup(REVIEW, [], config.rootDir)!, registry: await loadReviewRegistry(config) };
  };
  /** A record of the packet of the project as it is now, as `speckeeper review` writes one */
  const judge = async (written: (hashes: InputHashes) => InputHashes = (hashes) => hashes) => {
    const { setup, registry } = await load();
    const [planned] = (await planReview(setup, registry)).targets;
    writeRecord(recordPath(setup.dir, 'trace', 'DS-1'), {
      check: 'trace',
      target: 'DS-1',
      packetHash: planned!.packet.hash,
      inputs: planned!.packet.inputs,
      inputHashes: written(planned!.packet.inputHashes),
      judge: { adapter: 'claude' },
      judgedAt: '2026-12-26T00:00:00.000Z',
      findings: [],
    });
  };
  const stale = async () => {
    const { setup, registry } = await load();
    return (await runReviewGate(setup, registry)).filter((result) => result.ruleId === 'REVIEW-001').map((result) => result.message);
  };

  /** The reasons that the gate gives for the one stale record */
  const reasons = async () => (await stale()).map((message) => /the record is stale \((.*)\); run/.exec(message)?.[1]).join();

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-trace-'));
  });
  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('holds the item, its fragment and its test with their files, names and texts, and not the fragment of another item', async () => {
    project(true);
    const { setup, registry } = await load();
    const [planned] = (await planReview(setup, registry)).targets;
    const body = planned!.packet.contextBody;
    expect(body).toContain('statement: The total is the sum of the prices.');
    expect(body).toContain('file: src/total.ts\n        name: total\n');
    expect(body).toContain('return prices.reduce((sum, price) => sum + price, 0);');
    expect(body).toContain('file: test/total.test.ts\n        name: sums the prices\n');
    expect(body).toContain("it('sums the prices', () => {});");
    expect(body).not.toContain('CURRENCY');
    expect(planned!.packet.inputs).toEqual(['DS-1']);
  });

  it('takes the record as fresh while nothing changed, and while only a fragment of another item changed', async () => {
    project(true);
    await judge();
    expect(await stale()).toEqual([]);
    write('src/total.ts', SOURCE.replace("'EUR'", "'USD'"));
    expect(await stale()).toEqual([]);
  });

  it('takes the record as stale after a change of the text of the fragment of the item', async () => {
    project(true);
    await judge();
    write('src/total.ts', SOURCE.replace('sum + price, 0', 'sum + price, 1'));
    const messages = await stale();
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain('review check "trace", target DS-1: the record is stale');
  });

  it('takes the record as stale after a change of the text of the test of the item', async () => {
    project(true);
    await judge();
    write('test/total.test.ts', TEST.replace('sums the prices', 'adds the prices'));
    expect(await stale()).toHaveLength(1);
  });

  it('names the block of code or test that changed and the requirement that its item satisfies', async () => {
    project(true);
    await judge();
    write('src/total.ts', SOURCE.replace('sum + price, 0', 'sum + price, 1'));
    expect(await reasons()).toBe('file:src/total.ts#total (implements DS-1) changed (DS-1 -satisfies-> FR-001)');
    write('src/total.ts', SOURCE);
    write('test/total.test.ts', TEST.replace('() => {}', '() => expect(1).toBe(1)'));
    expect(await reasons()).toBe('file:test/total.test.ts#sums the prices (verifies DS-1) changed (DS-1 -satisfies-> FR-001)');
  });

  it('names a block that is added and one that is removed', async () => {
    project(true);
    await judge();
    write('src/total.ts', `${SOURCE}\n// @implements DS-1\nexport const PRECISION = 2;\n`);
    expect(await reasons()).toBe('file:src/total.ts#PRECISION (implements DS-1) added (DS-1 -satisfies-> FR-001)');
    write('src/total.ts', SOURCE.replace('// @implements DS-1', '// @implements DS-2'));
    expect(await reasons()).toBe('file:src/total.ts#total (implements DS-1) removed');
  });

  it('writes the blocks into the record in the form of the records without them, and does not hash them into the packet a second time', async () => {
    project(true);
    const { setup, registry } = await load();
    const [planned] = (await planReview(setup, registry)).targets;
    expect(Object.keys(planned!.packet.inputHashes)).toEqual(['prompt', 'schema', 'specs', 'files']);
    expect(Object.keys(planned!.packet.inputHashes.files)).toEqual(['src/total.ts#total (implements DS-1)', 'test/total.test.ts#sums the prices (verifies DS-1)']);
    // a record made before the blocks were inputs of their own is as fresh as it was
    await judge((hashes) => ({ ...hashes, files: {} }));
    expect(await stale()).toEqual([]);
  });

  it('names the requirement of a decision through the design item that it refines, and none for the fragment of a requirement', async () => {
    const of = async (id: string) => {
      const specs = new Map<string, unknown>([[id, { id }]]);
      const nodes = [{ id: 'FR-001', model: 'functional-requirement' }, { id: 'DS-1', model: 'design-item' }, { id: 'DS-1-1', model: 'decision' }, { id: 'UC-1', model: 'usecase' }];
      const edges = [
        { from: 'DS-1-1', type: 'refines', to: 'DS-1' },
        { from: 'DS-1', type: 'satisfies', to: 'FR-001' },
        { from: 'FR-001', type: 'satisfies', to: 'UC-1' },
      ];
      const fragments = [{ path: 'src/a.ts', line: 1, endLine: 1, name: 'a', implements: [id], verifies: [], text: 'x' }];
      const { paths } = await ssotTraceContext().build({ id, specIds: [id] }, { models: {}, graph: { nodes, edges }, specs, fragments });
      return paths![`src/a.ts#a (implements ${id})`]?.map(({ from, type, to }) => `${from} ${type} ${to}`);
    };
    expect(await of('DS-1-1')).toEqual(['DS-1-1 refines DS-1', 'DS-1 satisfies FR-001']);
    expect(await of('FR-001')).toBeUndefined();
  });

  describe('the fragment of the item after one of another item', () => {
    const [total, currency] = SOURCE.split('\n\n') as [string, string];
    const source = (other: string, own = total) => `${other.trimEnd()}\n\n${own}\n`;
    beforeEach(async () => {
      project(true);
      write('src/total.ts', source(currency));
      await judge();
    });

    it('takes the record as fresh after a line is added before the fragments and the tests', async () => {
      write('src/total.ts', `// The totals of an order\n${source(currency)}`);
      expect(await stale()).toEqual([]);
      write('test/total.test.ts', TEST.replace('// @verifies', '// The sum\n\n// @verifies'));
      expect(await stale()).toEqual([]);
    });

    it('takes the record as fresh after the fragment of another item before it has more lines', async () => {
      write('src/total.ts', source(currency.replace("'EUR'", "[\n  'EUR',\n][0]")));
      expect(await stale()).toEqual([]);
    });

    it('takes the record as stale after a change of the text of the fragment, which moved too', async () => {
      write('src/total.ts', `// The totals of an order\n${source(currency, total.replace('sum + price, 0', 'sum + price, 1'))}`);
      expect(await reasons()).toBe('file:src/total.ts#total (implements DS-1) changed (DS-1 -satisfies-> FR-001)');
    });
  });

  it('tells two fragments of one name in a file by their order among the fragments of the item', async () => {
    const source = (second: string) => `// @implements DS-1\nregister(1);\n\n// @implements DS-2\nexport const CURRENCY = 'EUR';\n\n// @implements DS-1\nregister(${second});\n`;
    project(true);
    write('src/total.ts', source('2'));
    await judge();
    const { setup, registry } = await load();
    const body = (await planReview(setup, registry)).targets[0]!.packet.contextBody;
    expect(body).toContain('file: src/total.ts\n        name: <statement>\n        text: register(1);');
    expect(body).toContain('file: src/total.ts\n        name: <statement> [2]\n        text: register(2);');
    write('src/total.ts', source('3'));
    expect(await reasons()).toBe('file:src/total.ts#<statement> [2] (implements DS-1) changed (DS-1 -satisfies-> FR-001)');
  });

  it('takes the record as stale after a change of the item, naming the item as the changed input', async () => {
    project(true);
    await judge();
    writeDesigns('The total is the sum of the prices, rounded to cents.');
    const messages = await stale();
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain('spec:DS-1 changed');
  });

  it('reads the registry of the specs of the config without ssot, with no fragment', async () => {
    project(false);
    const config = await loadConfig(undefined, directory);
    const registry = await loadReviewRegistry(config);
    expect(registry.fragments).toEqual([]);
    expect(registry.specs.has('DS-1')).toBe(false);
  });

  it('takes a registry without the field fragments, which a user of the API made, as one with no fragment', async () => {
    project(true);
    const config = await loadConfig(undefined, directory);
    const { models, graph, specs } = await loadReviewRegistry(config);
    const target = { id: 'DS-1', specIds: ['DS-1'] };
    const { body } = await ssotTraceContext().build(target, { models, graph, specs });
    expect(body).toContain('statement: The total is the sum of the prices.');
    expect(body).toContain('implementedBy: []');
    expect(body).toContain('verifiedBy: []');
  });
});
