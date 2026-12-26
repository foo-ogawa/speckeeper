/**
 * Mermaid flowchart parser
 *
 * Extracts nodes, edges, classDefs, and class assignments
 * from a mermaid flowchart block embedded in Markdown.
 */
import type {
  ArrowDirection,
  MermaidNode,
  MermaidEdge,
  MermaidClassDef,
  MermaidClassAssignment,
  SubgraphInfo,
  ParsedFlowchart,
  ScaffoldDiagnostic,
} from './types.js';

/**
 * Node ID: letters, digits and underscores, not starting with a digit
 * (docs/scaffold-mermaid-spec.md §2.1). Every line that names a node reads
 * its ID with this, so an ID that does not fit is never a node.
 */
// @implements COMMON-108
const NODE_ID = '[A-Za-z_]\\w*';

/**
 * Class name: a node ID that may also contain `-` (`acceptance-test`). The
 * artifact class names the model and its file, so it is held to a name.
 */
// @implements COMMON-108
const CLASS_NAME = '[A-Za-z_][\\w-]*';

/**
 * Extract mermaid code blocks from Markdown content
 */
// @implements COMMON-108
export function extractMermaidBlocks(markdown: string): string[] {
  const blocks: string[] = [];
  const regex = /```mermaid\s*\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(markdown)) !== null) {
    blocks.push(match[1]);
  }
  return blocks;
}

/**
 * Parse a mermaid flowchart block into structured data
 */
// @implements COMMON-108
export function parseFlowchart(mermaidSource: string): ParsedFlowchart {
  const lines = mermaidSource.split('\n');
  const nodes = new Map<string, MermaidNode>();
  const edges: MermaidEdge[] = [];
  const classDefs: MermaidClassDef[] = [];
  const classAssignments: MermaidClassAssignment[] = [];
  const subgraphs: SubgraphInfo[] = [];
  let direction = 'TB';

  const problems: ScaffoldDiagnostic[] = [];

  const subgraphStack: SubgraphInfo[] = [];
  /** How deep the subgraph is that each node has its level from */
  const depths = new Map<string, number>();

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line || line.startsWith('%%')) continue;

    const flowchartMatch = line.match(/^flowchart\s+(\w+)/);
    if (flowchartMatch) {
      direction = flowchartMatch[1];
      continue;
    }

    if (line.startsWith('graph ')) {
      const gMatch = line.match(/^graph\s+(\w+)/);
      if (gMatch) direction = gMatch[1];
      continue;
    }

    const subgraphMatch = line.match(/^subgraph\s+(\S.*)$/);
    if (subgraphMatch) {
      subgraphStack.push({ ...readSubgraph(subgraphMatch[1]), nodeIds: [] });
      continue;
    }

    if (line === 'end' && subgraphStack.length > 0) {
      const depth = subgraphStack.length;
      const completed = subgraphStack.pop()!;
      subgraphs.push(completed);
      for (const nodeId of completed.nodeIds) {
        const node = nodes.get(nodeId);
        // an edge of an outer subgraph may name a node of an inner one, which keeps the inner one
        if (node && (depths.get(nodeId) ?? 0) <= depth) {
          node.subgraph = completed.id;
          node.subgraphLabel = completed.label;
          depths.set(nodeId, depth);
        }
      }
      continue;
    }

    const classDefMatch = line.match(/^classDef\s+(\S+)\s+(.*)/);
    if (classDefMatch) {
      classDefs.push({ name: classDefMatch[1], styles: classDefMatch[2] });
      continue;
    }

    const classAssignMatch = line.match(CLASS_ASSIGN_PATTERN);
    if (classAssignMatch) {
      const nodeIds = classAssignMatch[1].split(',').map(s => s.trim());
      classAssignments.push({ nodeIds, className: classAssignMatch[2] });
      for (const id of nodeIds) {
        ensureNode(nodes, id);
        const node = nodes.get(id)!;
        if (!node.classes.includes(classAssignMatch[2])) {
          node.classes.push(classAssignMatch[2]);
        }
      }
      continue;
    }

    const edgeParsed = tryParseEdgeLine(line, problems);
    if (edgeParsed) {
      for (const { sourceId, sourceLabel, targetId, targetLabel, label, direction: dir } of edgeParsed) {
        ensureNode(nodes, sourceId, sourceLabel);
        ensureNode(nodes, targetId, targetLabel);
        edges.push({
          sourceId,
          targetId,
          rawLabel: label,
          direction: dir,
        });
        if (subgraphStack.length > 0) {
          const current = subgraphStack[subgraphStack.length - 1];
          if (!current.nodeIds.includes(sourceId)) current.nodeIds.push(sourceId);
          if (!current.nodeIds.includes(targetId)) current.nodeIds.push(targetId);
        }
      }
      continue;
    }

    const standaloneNode = tryParseStandaloneNode(line, problems);
    if (standaloneNode) {
      ensureNode(nodes, standaloneNode.id, standaloneNode.label);
      if (subgraphStack.length > 0) {
        const current = subgraphStack[subgraphStack.length - 1];
        if (!current.nodeIds.includes(standaloneNode.id)) current.nodeIds.push(standaloneNode.id);
      }
    }
  }

  return { direction, nodes, edges, classDefs, classAssignments, subgraphs, problems };
}

/**
 * Parse Markdown and return the first flowchart found
 */
// @implements COMMON-108
export function parseMarkdownFlowchart(markdown: string): ParsedFlowchart | null {
  const blocks = extractMermaidBlocks(markdown);
  for (const block of blocks) {
    const trimmed = block.trim();
    if (trimmed.startsWith('flowchart') || trimmed.startsWith('graph')) {
      return parseFlowchart(trimmed);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

// @implements COMMON-108
function ensureNode(nodes: Map<string, MermaidNode>, id: string, label?: string): void {
  const existing = nodes.get(id);
  if (existing) {
    if (label && !existing.label) {
      existing.label = label;
    }
  } else {
    nodes.set(id, { id, label, classes: [] });
  }
}

/** A label in square brackets: any text in double quotes, or any text without a `]` */
// @implements COMMON-108
const LABEL = '\\[(?:\\s*"([^"]*)"\\s*\\]|([^\\]]*)\\])';

/** Node with optional label: ID[Label text], ID["Label text"] or ID */
// @implements COMMON-108
const NODE_PATTERN = new RegExp(`(${NODE_ID})(?:${LABEL})?`);

/** `ID[Label]` or `ID [Label]` of a subgraph, whose ID may hold any character but a space and a `[` */
// @implements COMMON-108
const SUBGRAPH_PATTERN = new RegExp(`^([^\\s[]+)\\s*${LABEL}`);

/** The ID and the label of a subgraph; a title without brackets (`subgraph System Requirements`) is its ID, as in Mermaid */
// @implements COMMON-108, COMMON-110
function readSubgraph(text: string): Pick<SubgraphInfo, 'id' | 'label'> {
  const labelled = text.match(SUBGRAPH_PATTERN);
  if (labelled) return { id: labelled[1], label: (labelled[2] ?? labelled[3]) || undefined };
  return { id: text.trim(), label: undefined };
}

/** The first node of `text`, with the text after it. A `]` in a label without quotes ends the label, which `problems` says */
// @implements COMMON-108
function readNode(text: string, problems: ScaffoldDiagnostic[]): { id: string; label: string | undefined; rest: string } | null {
  const match = text.match(NODE_PATTERN);
  if (!match) return null;
  const [found, id, quoted, plain] = match;
  const rest = text.slice(match.index! + found.length);
  if (plain !== undefined && !rest.trimStart().startsWith('%%') && /^[^[\]]+\]/.test(rest)) {
    problems.push({ severity: 'warning', message: `The label of ${id} holds a "]", which Mermaid reads as its end: write it in double quotes: ${id}["…"]`, context: id });
  }
  return { id, label: (quoted ?? plain) || undefined, rest };
}

/** `class ID1,ID2 className` */
// @implements COMMON-108
const CLASS_ASSIGN_PATTERN = new RegExp(`^class\\s+(${NODE_ID}(?:,${NODE_ID})*)\\s+(${CLASS_NAME})(?=\\s|$)`);

/** A line that begins with `ID[` */
// @implements COMMON-108
const STANDALONE_START = new RegExp(`^${NODE_ID}\\[`);

// @implements COMMON-108
interface ParsedEdgeResult {
  sourceId: string;
  sourceLabel: string | undefined;
  targetId: string;
  targetLabel: string | undefined;
  label: string | undefined;
  direction: ArrowDirection;
}

/**
 * Try to parse an edge line. Returns array of edges (a line can have chained edges).
 *
 * Supported arrow patterns:
 *   -->   --->   ---->         forward
 *   <-->  <--->  <---->        bidirectional
 *   -.->                       forward (dotted)
 *   ==>                        forward (thick)
 *   -->|label|                 forward with label
 *   <-->|label|                bidirectional with label
 */
// @implements COMMON-108
function tryParseEdgeLine(line: string, problems: ScaffoldDiagnostic[]): ParsedEdgeResult[] | null {
  // An arrow in a label in double quotes is text
  const unquoted = line.replace(/\[\s*"[^"]*"\s*\]/g, (label) => `[${'_'.repeat(label.length - 2)}]`);

  // Arrow patterns, ordered longest-first to avoid partial matches
  const arrowPatterns = [
    { regex: /<-{2,}>/, direction: 'bidirectional' as ArrowDirection },
    { regex: /<={2,}>/, direction: 'bidirectional' as ArrowDirection },
    { regex: /-{2,}>/, direction: 'forward' as ArrowDirection },
    { regex: /={2,}>/, direction: 'forward' as ArrowDirection },
    { regex: /-\.->/, direction: 'forward' as ArrowDirection },
  ];

  // Try to find any arrow in the line
  let bestMatch: {
    index: number;
    length: number;
    direction: ArrowDirection;
  } | null = null;

  for (const ap of arrowPatterns) {
    const m = unquoted.match(ap.regex);
    if (m && m.index !== undefined) {
      if (!bestMatch || m.index < bestMatch.index) {
        bestMatch = { index: m.index, length: m[0].length, direction: ap.direction };
      }
    }
  }

  if (!bestMatch) return null;

  // Split line at the arrow
  const leftPart = line.substring(0, bestMatch.index).trim();
  const rightPart = line.substring(bestMatch.index + bestMatch.length).trim();

  // Extract source node from left part
  const source = readNode(leftPart, problems);
  if (!source) return null;

  // Right part may be: |label| TargetNode  or  just TargetNode
  let label: string | undefined;
  let targetStr = rightPart;

  const labelMatch = rightPart.match(/^\|([^|]*)\|\s*(.*)/);
  if (labelMatch) {
    label = labelMatch[1].trim();
    targetStr = labelMatch[2];
  }

  // Extract target node
  const target = readNode(targetStr, problems);
  if (!target) return null;

  return [{
    sourceId: source.id,
    sourceLabel: source.label,
    targetId: target.id,
    targetLabel: target.label,
    label,
    direction: bestMatch.direction,
  }];
}

// @implements COMMON-108
function tryParseStandaloneNode(line: string, problems: ScaffoldDiagnostic[]): { id: string; label: string | undefined } | null {
  if (!STANDALONE_START.test(line)) return null;
  const said = problems.length;
  const node = readNode(line, problems);
  // the text after the label of a node that is read is none, or the rest of a label with a `]`
  return node !== null && (node.rest.trim() === '' || problems.length > said) ? node : null;
}
