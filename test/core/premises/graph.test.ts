/**
 * What is reached in a graph of what the code uses (src/core/premises/graph.ts), whatever the language.
 *
 * Test design:
 *  - Question 1: is every block that is used reached, also in a circle, and no other one? Source: FR-050-01, FR-053-04. Method: graphs that are made at random with a fixed seed, read by a reader that tells what
 *    was made, compared with a slow and simple way to follow them (the pairs of the relation are joined until there are no more).
 *  - Question 2: does each way hold, step by step, and is it free of widened places when there is such a way? Source: CONFORM-5. Method: each step is looked up in what was made.
 *  - Question 3: does the order of the input change anything? Method: the blocks that a range begins with are given in another order.
 */
import { describe, expect, it } from 'vitest';
import { PremiseGraph, type Range } from '../../../src/core/premises/graph.js';
import type { Block, LanguageReader, ProjectBlocks, Use } from '../../../src/core/premises/types.js';

/** Numbers from 0 to 1 that are the same in each run (a linear congruential generator) */
function numbers(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 1_103_515_245 + 12_345) % 2_147_483_648) / 2_147_483_648;
}

interface Made {
  graph: PremiseGraph;
  /** What a block uses, by what is decided and by a widened place */
  uses: { decided: number[]; widened: number[] }[];
}

/** Files of one block each, `src/<n>.ts#f<n>`, that use others at random, a few of them by a place that is not decided */
function make(size: number, seed: number): Made {
  const next = numbers(seed);
  const pick = (count: number): number[] => Array.from({ length: count }, () => Math.floor(next() * size));
  const uses = Array.from({ length: size }, () => ({ decided: pick(Math.floor(next() * 3)), widened: next() < 0.2 ? pick(1) : [] }));
  const path = (index: number): string => `src/${String(index).padStart(3, '0')}.ts`;
  const blocks = uses.map((_, index): Block => ({ path: path(index), line: 1, name: `f${index}`, kind: 'declaration', start: 0, end: 1, language: 'ts', fingerprint: () => String(index), imports: () => [] }));
  const project: ProjectBlocks = {
    rootDir: '/', blocks, ofFile: new Map(blocks.map((block, index) => [block.path, [index]])), sources: new Map(blocks.map((block) => [block.path, { language: 'ts', content: '' }])),
    tracked: new Set(blocks.map((block) => block.path)), below: () => [], ignored: () => new Set(),
  };
  const reader: LanguageReader = {
    usesOf: (block) => {
      const { decided, widened } = uses[block]!;
      const found: Use[] = [{ blocks: decided }, ...(widened.length > 0 ? [{ blocks: widened, widened: { to: 'name', by: 'receiver-unknown', line: 7 } } as const] : [])];
      return { uses: found, names: [], paths: [], undecided: [] };
    },
    loadOf: () => ({ loads: [], uses: [], undecided: [] }), holding: () => [],
  };
  return { graph: new PremiseGraph(project, { ts: reader }, () => true), uses };
}

/** All that is reached from the starts, by joining until nothing is added */
function slowly(starts: number[], uses: Made['uses'], widening: boolean): number[] {
  const found = new Set(starts);
  for (let size = -1; size !== found.size;) {
    size = found.size;
    uses.forEach(({ decided, widened }, from) => { if (found.has(from)) for (const to of [...decided, ...(widening ? widened : [])]) found.add(to); });
  }
  return [...found].sort((a, b) => a - b);
}

/** A way as the numbers of its blocks, without the files between them */
const blocksOf = (range: Range, block: number): number[] => range.way(block).flatMap((step) => ('block' in step ? [step.block] : []));

// @verifies FINGERPRINT-7-02, CONFORM-5-01
describe.each([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => ({ seed })))('a graph that is made at random ($seed)', ({ seed }) => {
  const { graph, uses } = make(60, seed);
  const starts = [seed, seed * 5, seed * 7];

  it('is reached as far as it is by joining what is used until nothing is added', () => {
    const range = graph.rangeOf(starts);
    expect([...range.blocks.keys()]).toEqual(slowly(starts, uses, true));
    expect([...range.blocks].filter(([, widened]) => !widened).map(([block]) => block)).toEqual(slowly(starts, uses, false));
  });

  it('has a way for each block, whose steps are all there, and which is widened only where it has to be', () => {
    const range = graph.rangeOf(starts);
    for (const [block, isWidened] of range.blocks) {
      const way = blocksOf(range, block);
      expect(way[0]).toBe(block);
      expect(starts).toContain(way.at(-1));
      way.slice(1).forEach((from, index) => expect([...uses[from]!.decided, ...uses[from]!.widened]).toContain(way[index]));
      expect(range.way(block).some((step) => step.widened !== undefined)).toBe(isWidened);
    }
  });

  it('is the same in another order of the starts', () => {
    const [range, other] = [graph.rangeOf(starts), graph.rangeOf([...starts].reverse())];
    expect([...other.blocks]).toEqual([...range.blocks]);
    for (const block of range.blocks.keys()) expect(other.way(block)).toEqual(range.way(block));
  });
});
