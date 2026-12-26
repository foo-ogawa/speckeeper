/**
 * The examples of the input specification of scaffold (test/docs/readme/scaffold/examples.md), which docs/scaffold-mermaid-spec.md takes from
 * their regions with the embed `test_example`.
 *
 * Test design:
 *  - Question: does `speckeeper scaffold` write, from the complete example, the files that the document lists, with the levels and the checker
 *    bindings that it tells? Source: the text of the document below the example (the explanation SCAFFOLD-120). Method: the built CLI scaffolds the
 *    file of the examples into a temporary folder; the list is read from the text itself. Criterion: the same files, the level of each model,
 *    which is that of its first node, and in each model exactly the bindings of the text.
 *  - Question: do the relations of the complete example satisfy the level constraints that the document tells of the labels (§6.2)? Source: the
 *    table of the labels, and `speckeeper lint`. Method: the scaffolded project, with one spec for each managed node, the relations of its edges
 *    and a model of its level, is linted by the built CLI. Criterion: no issue; with one edge against the constraint
 *    (`CDM refines LDM`, L0 to L2) lint fails and names it.
 *  - Question: does scaffold read the lines of each other example as the document says? Source: the text around each example. Method: the lines of
 *    the region alone as a flowchart, through the parser of scaffold. Criterion: the labels, the subgraphs, the levels and the classes of the nodes.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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
const project = mkdtempSync(join(tmpdir(), 'speckeeper-scaffold-lint-'));
afterAll(() => [output, project].forEach((folder) => rmSync(folder, { recursive: true, force: true })));
const cli = join(repoRoot, 'dist/speckeeper.bundle.mjs');

const context = (params: Record<string, string>) => ({ params, filePath: 'docs/scaffold-mermaid-spec.md', markdown: createMarkdownHelper() });

/** The lines of the example `name`, which is one code block, as a flowchart of their own */
async function flowchartOf(name: string): Promise<ParsedFlowchart> {
  const { content } = await testExample.render(context({ file: examples, region: name, fence: 'none' }));
  const lines = content.split('\n').slice(1, -1).join('\n');
  return parseMarkdownFlowchart(`\`\`\`mermaid\nflowchart\n${lines}\n\`\`\``)!;
}

const classesOf = ({ nodes }: ParsedFlowchart) => Object.fromEntries([...nodes.values()].map(({ id, classes }) => [id, classes]));

// @verifies DOCS-7-01, COMMON-106-01, COMMON-106-03, COMMON-110, COMMON-111, FR-034-01
describe('the complete example of the specification of scaffold', () => {
  it('gives the files, the levels and the checker bindings that the document tells', async () => {
    const { content: text } = await ssotText.render(context({ id: 'SCAFFOLD-120', root: repoRoot }));
    const [models, specs] = text.split('**Spec data files:**').map((part) => part.split('\n').filter((line) => line.startsWith('- ')));
    const filesOf = (lines: string[]) => lines.flatMap((line) => [...line.matchAll(/`([a-z-]+\.ts)`/g)].map(([, file]) => file!));
    const flowchart = parseMarkdownFlowchart(readFileSync(examples, 'utf-8'))!;

    const { status, stderr } = spawnSync('node', [cli, 'scaffold', '--source', examples, '--output', output], { encoding: 'utf8' });

    expect(status, stderr).toBe(0);
    expect(readdirSync(join(output, '_models')).sort()).toEqual(filesOf(models!).sort());
    expect(readdirSync(output).filter((file) => file !== '_models').sort()).toEqual(filesOf(specs!).sort());
    const described = models!.filter((line) => line.includes(' — '));
    expect(described).toHaveLength(6);
    for (const line of described) {
      const [, file, nodes, level] = /^- `(.+?)` — ([A-Z, ]+) \(level: (L[0-3])\b/.exec(line)!;
      // a model of several nodes has the level and the ID prefix of the first of them
      const [first] = nodes!.split(', ');
      expect(inferLevelFromSubgraph(flowchart.nodes.get(first!)!.subgraph), line).toBe(level);
      const model = readFileSync(join(output, '_models', file!), 'utf-8');
      expect(model, line).toContain(`modelLevel: ModelLevel = '${level}';`);
      expect(model, line).toContain(`idPrefix = '${first}';`);
      const bindings = [...model.matchAll(/^ \* - (.+ → .+)$/gm)].map(([, binding]) => binding);
      expect(bindings, line).toEqual([...line.matchAll(/`(\w+ → [^`]+)`/g)].map(([, binding]) => binding));
    }
  });
});

/** Lints a project with a spec and a model for each managed node of the flowchart, at its level, that has the edges between the managed nodes as relations */
function lint({ nodes, edges }: ParsedFlowchart): { status: number | null; output: string } {
  const managed = [...nodes.values()].filter(({ classes }) => classes.includes('speckeeper'));
  const ids = new Set(managed.map(({ id }) => id));
  const specs = managed.map(({ id, subgraph }) => {
    const relations = edges.filter((edge) => edge.sourceId === id && ids.has(edge.targetId)).map((edge) => ({ type: edge.rawLabel, target: `${edge.targetId}-001` }));
    return `defineSpecs([model('${id}', '${inferLevelFromSubgraph(subgraph)}'), [{ id: '${id}-001', relations: ${JSON.stringify(relations)} }]])`;
  });
  mkdirSync(join(project, 'node_modules', 'speckeeper'), { recursive: true });
  for (const name of ['package.json', 'dist']) {
    const link = join(project, 'node_modules', 'speckeeper', name);
    rmSync(link, { force: true });
    symlinkSync(join(repoRoot, name), link);
  }
  rmSync(join(project, 'node_modules', 'zod'), { force: true });
  symlinkSync(join(repoRoot, 'node_modules', 'zod'), join(project, 'node_modules', 'zod'));
  writeFileSync(join(project, 'package.json'), '{ "type": "module" }\n');
  writeFileSync(
    join(project, 'speckeeper.config.ts'),
    `import { z } from 'zod';
import { defineConfig, defineSpecs, mergeSpecs, Model, RelationSchema, type ModelLevel } from 'speckeeper';
const schema = z.object({ id: z.string(), relations: z.array(RelationSchema) });
const model = (node: string, level: ModelLevel) =>
  new (class extends Model<typeof schema> { id = node.toLowerCase(); name = node; idPrefix = node; schema = schema; modelLevel = level; })();
const design = mergeSpecs(${specs.join(', ')});
export default defineConfig({ models: design.models, specs: design.specs });
`,
  );
  const { status, stdout, stderr } = spawnSync('node', [cli, 'lint'], { cwd: project, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  return { status, output: stdout + stderr };
}

// @verifies DOCS-7-01, IMPACT-701
describe('the relations of the complete example of the specification of scaffold', () => {
  const flowchart = parseMarkdownFlowchart(readFileSync(examples, 'utf-8'))!;

  it('satisfy the level constraints of lint', () => {
    const { status, output: result } = lint(flowchart);

    expect(result).toContain('No issues found');
    expect(status).toBe(0);
  });

  it('fail lint with a relation from the more abstract level', () => {
    const edges = flowchart.edges.map((edge) => (edge.sourceId === 'CDM' && edge.targetId === 'LDM' ? { ...edge, rawLabel: 'refines' } : edge));

    const { status, output: result } = lint({ ...flowchart, edges });

    expect(result).toContain('"CDM-001" to "LDM-001"');
    expect(status).toBe(1);
  });
});

// @verifies DOCS-7-01, COMMON-108, COMMON-110
describe('the examples of the lines of a flowchart in the specification of scaffold', () => {
  it('takes the first label of a node that an edge declares', async () => {
    const { nodes } = await flowchartOf('node-declaration');

    expect([...nodes.values()].map(({ id, label }) => [id, label])).toEqual([['AT', undefined], ['FR', 'Functional Requirement'], ['SR', 'System Requirement']]);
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
