/**
 * The review context `ssot-trace` (src/review/context.ts), read from the registry of a project with `ssot` (src/review/registry.ts).
 *
 * Test design:
 *  - Question 1: does the context of a target hold the SSOT item, the fragments whose `@implements` names it and the tests whose `@verifies`
 *    names it or one of its acceptance criteria, each with its file, its lines and its text, and no fragment of another item? Source: the
 *    context `ssot-trace` gives the judge the item and the code and tests tied to it. Method: a git repository in a temporary folder with an SSOT
 *    of a requirement and two design items, a TypeScript source and a test; the packet of the target DS-1 is built by `planReview`.
 *    Criterion: the body holds the item and the texts and ranges of the fragment and the test of DS-1, and not the fragment of DS-2.
 *  - Question 2: does the review gate (`runReviewGate`, REVIEW-001) take a record judged before a change of a fragment, of a test or of the
 *    item as stale, and a record judged before a change of a fragment of another item as fresh? Source: a record is stale when the hash of its
 *    packet differs; the text of the fragments is in the packet. Method: a record written with the packet of the unchanged project, and the
 *    gate run after each change. Criterion: REVIEW-001 for the changes of DS-1, none for the unchanged project and for the change of DS-2.
 *  - Question 3: without `ssot`, is the registry the one of the specs of the config, with no fragment? Method: the same config without `ssot`.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { loadConfig } from '../../src/utils/config-loader.js';
import { planReview, resolveReviewSetup } from '../../src/review/checks.js';
import { runReviewGate } from '../../src/review/gate.js';
import { loadReviewRegistry } from '../../src/review/registry.js';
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
  const judge = async () => {
    const { setup, registry } = await load();
    const [planned] = (await planReview(setup, registry)).targets;
    writeRecord(recordPath(setup.dir, 'trace', 'DS-1'), {
      check: 'trace',
      target: 'DS-1',
      packetHash: planned!.packet.hash,
      inputs: planned!.packet.inputs,
      inputHashes: planned!.packet.inputHashes,
      judge: { adapter: 'claude' },
      judgedAt: '2026-12-26T00:00:00.000Z',
      findings: [],
    });
  };
  const stale = async () => {
    const { setup, registry } = await load();
    return (await runReviewGate(setup, registry)).filter((result) => result.ruleId === 'REVIEW-001').map((result) => result.message);
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-trace-'));
  });
  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('holds the item, its fragment and its test with their files, lines and texts, and not the fragment of another item', async () => {
    project(true);
    const { setup, registry } = await load();
    const [planned] = (await planReview(setup, registry)).targets;
    const body = planned!.packet.contextBody;
    expect(body).toContain('statement: The total is the sum of the prices.');
    expect(body).toContain('location: src/total.ts:2-4');
    expect(body).toContain('return prices.reduce((sum, price) => sum + price, 0);');
    expect(body).toContain('location: test/total.test.ts:4-4');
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
});
