/**
 * The examples of the input specification of scaffold (test/docs/readme/scaffold/examples.md), which docs/scaffold-mermaid-spec.md takes from
 * their regions with the embed `test_example`.
 *
 * Test design:
 *  - Question: does `speckeeper scaffold` write, from the complete example, the files that the document lists, with the levels and the checker
 *    bindings that it tells? Source: the text of the document below the example (the explanation SCAFFOLD-120). Method: the built CLI scaffolds the
 *    file of the examples into a temporary folder; the list is read from the text itself. Criterion: the same files, the same level of each node,
 *    and in each model exactly the bindings of the text.
 *  - Question: does scaffold read the lines of each other example as the document says? Source: the text around each example. Method: the lines of
 *    the region alone as a flowchart, through the parser of scaffold. Criterion: the labels, the subgraphs, the levels and the classes of the nodes.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createMarkdownHelper } from 'embedoc';
import { afterAll, describe, expect, it } from 'vitest';
import { ssotText, testExample } from '../../src/embedoc/index.ts';
import { parseMarkdownFlowchart } from '../../src/scaffold/mermaid-parser.ts';
import { inferLevelFromSubgraph } from '../../src/scaffold/template-registry.ts';
import type { ParsedFlowchart } from '../../src/scaffold/types.ts';

const repoRoot = join(import.meta.dirname, '..', '..');
const examples = join(repoRoot, 'test/docs/readme/scaffold/examples.md');
const output = mkdtempSync(join(tmpdir(), 'speckeeper-scaffold-spec-'));
afterAll(() => rmSync(output, { recursive: true, force: true }));

const context = (params: Record<string, string>) => ({ params, filePath: 'docs/scaffold-mermaid-spec.md', markdown: createMarkdownHelper() });

/** The lines of the example `name`, which is one code block, as a flowchart of their own */
async function flowchartOf(name: string): Promise<ParsedFlowchart> {
  const { content } = await testExample.render(context({ file: examples, region: name, fence: 'none' }));
  const lines = content.split('\n').slice(1, -1).join('\n');
  return parseMarkdownFlowchart(`\`\`\`mermaid\nflowchart\n${lines}\n\`\`\``)!;
}

const classesOf = ({ nodes }: ParsedFlowchart) => Object.fromEntries([...nodes.values()].map(({ id, classes }) => [id, classes]));

// @verifies DOCS-7-01, COMMON-106-01, COMMON-106-03, COMMON-111
describe('the complete example of the specification of scaffold', () => {
  it('gives the files, the levels and the checker bindings that the document tells', async () => {
    const { content: text } = await ssotText.render(context({ id: 'SCAFFOLD-120', root: repoRoot }));
    const [models, specs] = text.split('**Spec data files:**').map((part) => part.split('\n').filter((line) => line.startsWith('- ')));
    const filesOf = (lines: string[]) => lines.flatMap((line) => [...line.matchAll(/`([a-z-]+\.ts)`/g)].map(([, file]) => file!));
    const flowchart = parseMarkdownFlowchart(readFileSync(examples, 'utf-8'))!;

    const { status, stderr } = spawnSync('node', [join(repoRoot, 'dist/speckeeper.bundle.mjs'), 'scaffold', '--source', examples, '--output', output], { encoding: 'utf8' });

    expect(status, stderr).toBe(0);
    expect(readdirSync(join(output, '_models')).sort()).toEqual(filesOf(models!).sort());
    expect(readdirSync(output).filter((file) => file !== '_models').sort()).toEqual(filesOf(specs!).sort());
    const described = models!.filter((line) => line.includes(' — '));
    expect(described).toHaveLength(6);
    for (const line of described) {
      const [, file, nodes, levels] = /^- `(.+?)` — ([A-Z, ]+) \(levels?: ([L0-9, ]+)\)/.exec(line)!;
      expect([...new Set(nodes!.split(', ').map((id) => inferLevelFromSubgraph(flowchart.nodes.get(id)!.subgraph)))], line).toEqual(levels!.split(', '));
      const bindings = [...readFileSync(join(output, '_models', file!), 'utf-8').matchAll(/^ \* - (.+ → .+)$/gm)].map(([, binding]) => binding);
      expect(bindings, line).toEqual([...line.matchAll(/`(\w+ → [^`]+)`/g)].map(([, binding]) => binding));
    }
  });
});

// @verifies DOCS-7-01, COMMON-108, COMMON-110
describe('the examples of the lines of a flowchart in the specification of scaffold', () => {
  it('takes the first label of a node that an edge declares', async () => {
    const { nodes } = await flowchartOf('node-declaration');

    expect([...nodes.values()].map(({ id, label }) => [id, label])).toEqual([['SR', undefined], ['FR', 'Functional Requirement'], ['AT', 'Acceptance Test']]);
  });

  it('gives the nodes of each subgraph its level', async () => {
    const { nodes } = await flowchartOf('subgraphs');

    const levels = [...nodes.values()].map(({ id, subgraph }) => [id, inferLevelFromSubgraph(subgraph)]);
    expect(Object.fromEntries(levels)).toEqual({ TERM: 'L0', CDM: 'L0', SR: 'L1', FR: 'L1', NFR: 'L1', UC: 'L1', LDM: 'L2', AT: 'L2' });
  });

  it('assigns the classes', async () => {
    const managed = await flowchartOf('managed-nodes');

    expect(managed.classDefs.map(({ name }) => name)).toEqual(['speckeeper']);
    expect([...managed.nodes.keys()]).toEqual(['TERM', 'SR', 'FR', 'NFR', 'CDM', 'UC', 'LDM', 'AT']);
    expect([...managed.nodes.values()].every(({ classes }) => classes.join() === 'speckeeper')).toBe(true);
    expect(classesOf(await flowchartOf('artifact-classes'))).toEqual({
      FR: ['requirement'], NFR: ['requirement'], TERM: ['term'], CDM: ['entity'], LDM: ['entity'],
      SR: ['systemRequirement'], UC: ['useCase'], AT: ['acceptanceTest'],
    });
    expect(classesOf(await flowchartOf('external-classes'))).toEqual({ API: ['openapi'], DDL: ['sqlschema'], UT: ['test'], IT: ['test'], E2ET: ['test'] });
  });
});
