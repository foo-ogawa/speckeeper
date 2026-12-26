import { describe, it, expect } from 'vitest';
import { extractMermaidBlocks, parseFlowchart, parseMarkdownFlowchart } from '../../src/scaffold/mermaid-parser.js';
import { inferLevelFromSubgraph } from '../../src/scaffold/template-registry.js';

const SAMPLE_MERMAID = `flowchart TB
  TERM <--->|relatedTo| SR[System Requirement]
  SR -->|refines| FR[Functional Requirement]
  SR -->|refines| NFR[Non-Functional Requirement]

  %% Analysis layer (parallel)
  TERM[Term] <-->|relatedTo| CDM[Conceptual Data Model]
  FR -->|refines| UC[Use Case]
  FR <-->|relatedTo| CDM[Conceptual Data Model]
  UC -->|uses| CDM

  %% Design layer
  UC -->|implements| API[API Spec openapi SSoT]
  UC -->|implements| BJIF[Batch Spec IF TBD SSoT]
  CDM -->|refines| LDM[Logical Data Model]
  LDM -->|implements| DDL[DDL]
  LDM -->|refines| DT[Data Consistency Test]
  DT -->|implements| DUT[Model Unit Test]
  DDL -->|generate| DBS[DB Schema schema.sql]
  DDL -->|apply| DB[Database]
  DBS -->|parse & generate| ORM[litedbmodel Model]

  UC -->|implements| IT[Integration Test]

  IT -->|verify| COMPIMP
  API -->|generate| COMPIF[Component Design]
  BJIF -->|generate| COMPIF
  COMPIF -->|implement| COMPIMP[Component Implementation domain logic]
  COMPIMP -->|use| ORM
  UT[UnitTest] -->|verify| COMPIMP
  COMPIMP -->|deploy| CTN[Container]
  CTN -->|use| DB

  %% Test specifications
  FR -->|includes| AT[Acceptance Criterion]
  UC -->|includes| AT
  NFR -->|includes| AT
  FR -->|traces| VC[Validation Constraint]
  CDM -->|traces| VC
  VC -->|implements| UT
  DUT -->|verifies| ORM
  E2ET -->|verifies| CTN
  AT -->|implements| E2ET[E2E Test]

  %% Elements that speckeeper manages (specification SSoT: TypeScript)
  classDef speckeeper fill:#2563EB,stroke:#1D4ED8,color:#fff,stroke-width:2px
  class TERM,SR,FR,NFR,CDM,UC,LDM,AT,DT,VC speckeeper`;

const SAMPLE_MARKDOWN = `
# The model of the specifications

\`\`\`mermaid
${SAMPLE_MERMAID}
\`\`\`

## Edge definitions (who does what)
`;

// @verifies COMMON-108-01
describe('extractMermaidBlocks', () => {
  it('extracts mermaid blocks from markdown', () => {
    const blocks = extractMermaidBlocks(SAMPLE_MARKDOWN);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toContain('flowchart TB');
  });

  it('returns empty for markdown without mermaid', () => {
    const blocks = extractMermaidBlocks('# Just a heading\nSome text.');
    expect(blocks).toHaveLength(0);
  });
});

// @verifies COMMON-108-01
describe('parseFlowchart', () => {
  const result = parseFlowchart(SAMPLE_MERMAID);

  it('parses flowchart direction', () => {
    expect(result.direction).toBe('TB');
  });

  describe('nodes', () => {
    it('extracts all unique nodes', () => {
      const nodeIds = [...result.nodes.keys()];
      expect(nodeIds).toContain('TERM');
      expect(nodeIds).toContain('SR');
      expect(nodeIds).toContain('FR');
      expect(nodeIds).toContain('NFR');
      expect(nodeIds).toContain('CDM');
      expect(nodeIds).toContain('UC');
      expect(nodeIds).toContain('LDM');
      expect(nodeIds).toContain('AT');
      expect(nodeIds).toContain('DT');
      expect(nodeIds).toContain('VC');
      expect(nodeIds).toContain('API');
      expect(nodeIds).toContain('DDL');
      expect(nodeIds).toContain('DBS');
      expect(nodeIds).toContain('ORM');
      expect(nodeIds).toContain('COMPIMP');
      expect(nodeIds).toContain('COMPIF');
      expect(nodeIds).toContain('UT');
      expect(nodeIds).toContain('CTN');
      expect(nodeIds).toContain('DB');
      expect(nodeIds).toContain('E2ET');
      expect(nodeIds).toContain('DUT');
      expect(nodeIds).toContain('IT');
      expect(nodeIds).toContain('BJIF');
    });

    it('extracts node labels', () => {
      expect(result.nodes.get('SR')?.label).toBe('System Requirement');
      expect(result.nodes.get('FR')?.label).toBe('Functional Requirement');
      expect(result.nodes.get('API')?.label).toBe('API Spec openapi SSoT');
      expect(result.nodes.get('DBS')?.label).toBe('DB Schema schema.sql');
    });

    it('assigns labels from later occurrences when first has none', () => {
      expect(result.nodes.get('TERM')?.label).toBe('Term');
    });
  });

  describe('edges', () => {
    it('extracts all edges', () => {
      expect(result.edges.length).toBeGreaterThanOrEqual(30);
    });

    it('parses forward edges with labels', () => {
      const srToFr = result.edges.find(e => e.sourceId === 'SR' && e.targetId === 'FR');
      expect(srToFr).toBeDefined();
      expect(srToFr?.rawLabel).toBe('refines');
      expect(srToFr?.direction).toBe('forward');
    });

    it('parses bidirectional edges with labels', () => {
      const glsToCdm = result.edges.find(e =>
        (e.sourceId === 'TERM' && e.targetId === 'CDM') ||
        (e.sourceId === 'CDM' && e.targetId === 'TERM')
      );
      expect(glsToCdm).toBeDefined();
      expect(glsToCdm?.rawLabel).toBe('relatedTo');
      expect(glsToCdm?.direction).toBe('bidirectional');
    });

    it('parses implements edges', () => {
      const ucToApi = result.edges.find(e => e.sourceId === 'UC' && e.targetId === 'API');
      expect(ucToApi).toBeDefined();
      expect(ucToApi?.rawLabel).toBe('implements');
    });

    it('parses edges with free-text labels between external nodes', () => {
      const itToCompimp = result.edges.find(e => e.sourceId === 'IT' && e.targetId === 'COMPIMP');
      expect(itToCompimp).toBeDefined();
      expect(itToCompimp?.rawLabel).toBe('verify');
    });
  });

  describe('classDef and class assignments', () => {
    it('parses classDef', () => {
      expect(result.classDefs).toHaveLength(1);
      expect(result.classDefs[0].name).toBe('speckeeper');
      expect(result.classDefs[0].styles).toContain('fill:#2563EB');
    });

    it('parses class assignments', () => {
      expect(result.classAssignments).toHaveLength(1);
      expect(result.classAssignments[0].className).toBe('speckeeper');
      expect(result.classAssignments[0].nodeIds).toEqual(
        expect.arrayContaining(['TERM', 'SR', 'FR', 'NFR', 'CDM', 'UC', 'LDM', 'AT', 'DT', 'VC'])
      );
    });

    it('applies class to nodes', () => {
      expect(result.nodes.get('TERM')?.classes).toContain('speckeeper');
      expect(result.nodes.get('SR')?.classes).toContain('speckeeper');
      expect(result.nodes.get('API')?.classes).not.toContain('speckeeper');
      expect(result.nodes.get('DDL')?.classes).not.toContain('speckeeper');
    });

    it('holds class lines to the node ID and class name grammar', () => {
      const parsed = parseFlowchart([
        'flowchart TB',
        '  REQ[Req]',
        '  class REQ speckeeper',
        '  class REQ acceptance-test',
        '  class REQ ../../escaped',
        '  class REQ a/b',
        '  class ../x,REQ requirement',
      ].join('\n'));
      expect(parsed.nodes.get('REQ')?.classes).toEqual(['speckeeper', 'acceptance-test']);
      expect([...parsed.nodes.keys()]).toEqual(['REQ']);
      expect(parsed.classAssignments.map(a => a.className)).toEqual(['speckeeper', 'acceptance-test']);
    });
  });
});

// @verifies COMMON-108-01, COMMON-110-01
describe('the level of the nodes of a subgraph (section 3 of the specification)', () => {
  /** The levels of the nodes of a flowchart with these lines */
  const levelsOf = (...lines: string[]) =>
    Object.fromEntries([...parseFlowchart(['flowchart TB', ...lines].join('\n')).nodes.values()].map((node) => [node.id, inferLevelFromSubgraph(node.subgraph, node.subgraphLabel)]));

  it.each([
    ['L1[Layer one]', 'L1'],
    ['S [Requirements]', 'L1'],
    ['S[System Requirements]', 'L1'],
    ['S["Requirements [draft]"]', 'L1'],
    ['S[Software design]', 'L2'],
    ['S[Level L3]', 'L3'],
    ['S[l2 parts]', 'L2'],
    ['layer-two [Architecture]', 'L2'],
    ['L2', 'L2'],
    ['Design', 'L2'],
    ['System Requirements', 'L1'],
    ['"External systems"', 'L3'],
    // the label says the level before the ID does
    ['L0[Implementation]', 'L3'],
    ['design [Business]', 'L0'],
    // no keyword
    ['S[Parts]', 'L0'],
    ['S', 'L0'],
    ['XL2[Parts]', 'L0'],
    ['S[L20]', 'L0'],
  ])('subgraph %s gives %s', (subgraph, level) => {
    expect(levelsOf(`subgraph ${subgraph}`, 'A[A node]', 'end')).toEqual({ A: level });
  });

  it('is the one of the innermost subgraph, also after an edge of the outer one that names the node', () => {
    const inner = ['subgraph L2[Design]', 'A[A node]', 'end'];
    expect(levelsOf('subgraph L1[Requirements]', ...inner, 'B[B node]', 'end')).toEqual({ A: 'L2', B: 'L1' });
    expect(levelsOf('subgraph L1[Requirements]', ...inner, 'B -->|satisfies| A', 'end')).toEqual({ A: 'L2', B: 'L1' });
    expect(levelsOf('subgraph L1[Requirements]', 'B -->|satisfies| A', ...inner, 'end')).toEqual({ A: 'L2', B: 'L1' });
  });
});

// @verifies COMMON-108-01
describe('the label of a node (section 2.1 of the specification)', () => {
  const parse = (...lines: string[]) => parseFlowchart(['flowchart TB', ...lines].join('\n'));

  it.each([
    ['["Orders [draft]"]', 'Orders [draft]'],
    ['["a] --> b["]', 'a] --> b['],
    ['[ "with spaces" ]', 'with spaces'],
    ['["quoted"]', 'quoted'],
    ['[plain "text" here]', 'plain "text" here'],
    ['[日本語の題]', '日本語の題'],
  ])('reads %s, on a line of its own and on both sides of an edge', (written, label) => {
    const lines = parse(`A${written}`, `B${written} -->|satisfies| C${written}`);
    expect([...lines.nodes.values()].map((node) => [node.id, node.label])).toEqual([['A', label], ['B', label], ['C', label]]);
    expect(lines.edges).toEqual([{ sourceId: 'B', targetId: 'C', rawLabel: 'satisfies', direction: 'forward' }]);
    expect(lines.problems).toEqual([]);
  });

  it('says a "]" in a label without quotes, which Mermaid cannot read, and reads the label up to it', () => {
    const { nodes, problems } = parse('A[Orders [draft] list]', 'B[one] two] --> C[three] four]');
    expect([...nodes.values()].map((node) => [node.id, node.label])).toEqual([['A', 'Orders [draft'], ['B', 'one'], ['C', 'three']]);
    expect(problems).toEqual(['A', 'B', 'C'].map((id) => ({ severity: 'warning', message: expect.stringContaining(`write it in double quotes: ${id}["`), context: id })));
  });

  it.each(['A[x] --> B[y]', 'A[x]:::done', 'A[[routine]]', 'A[x] --> B[y] %% see 1]', 'A[x] & B[y] --> C[z]'])('negative control: says nothing of %s', (line) => {
    expect(parse(line).problems).toEqual([]);
  });
});

// @verifies COMMON-108-01
describe('parseMarkdownFlowchart', () => {
  it('parses flowchart from markdown', () => {
    const result = parseMarkdownFlowchart(SAMPLE_MARKDOWN);
    expect(result).not.toBeNull();
    expect(result!.nodes.size).toBeGreaterThan(0);
    expect(result!.edges.length).toBeGreaterThan(0);
  });

  it('returns null for markdown without flowchart', () => {
    const result = parseMarkdownFlowchart('# No mermaid here');
    expect(result).toBeNull();
  });
});
