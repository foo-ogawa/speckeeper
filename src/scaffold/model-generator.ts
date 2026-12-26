/**
 * Model file generator
 *
 * Generates _models/*.ts files for speckeeper-managed nodes
 * by resolving artifact class from mermaid node classes.
 * The text of each file is written by the Renderer Contracts of renderers/scaffold/; this module prepares their input.
 */
import type {
  MermaidNode,
  ResolvedEdge,
  GeneratedFile,
} from './types.js';
import { resolveModelTemplate } from './template-registry.js';
import { createRenderersSync } from './generated/renderers.js';
import { isCheckEdge } from './edge-vocabulary.js';

// @implements COMMON-106, BUILD-303
const renderers = createRenderersSync();

// ---------------------------------------------------------------------------
// Model file generation
// ---------------------------------------------------------------------------

/**
 * Checker-triggering edges leaving this model, as binding guidance, in flowchart order.
 *
 * `implements` and `verifiedBy` are the check-category labels, so they are the
 * edges that tell the author which external SSOT to bind a checker against.
 */
// @implements IMPACT-703
function collectCheckerBindings(
  outgoingEdges: ResolvedEdge[],
  allNodes?: Map<string, MermaidNode>,
): { relation: string; target: string }[] {
  return outgoingEdges
    .filter(edge => isCheckEdge(edge.vocabulary))
    .map(edge => {
      const label = allNodes?.get(edge.targetId)?.label;
      // The label is free text inside a comment; `*/` in it would end the comment.
      const target = label && label !== edge.targetId
        ? `${edge.targetId} (${label.replaceAll('*/', '*\\/')})`
        : edge.targetId;
      return { relation: edge.normalizedLabel, target };
    });
}

/**
 * Generate _models/*.ts file for a single speckeeper-managed node.
 */
// @implements COMMON-106, CHECK-605
export function generateModelFile(
  node: MermaidNode,
  _incomingEdges: ResolvedEdge[],
  outgoingEdges: ResolvedEdge[],
  allNodes?: Map<string, MermaidNode>,
): GeneratedFile {
  const templateInfo = resolveModelTemplate(node.id, node.classes, node.subgraph, node.subgraphLabel);

  const { content } = renderers['scaffold-model'].render({
    modelId: templateInfo.fileName,
    modelName: templateInfo.modelName,
    idPrefix: templateInfo.defaultIdPrefix,
    level: templateInfo.defaultLevel,
    description: node.label ?? node.id,
    checkerBindings: collectCheckerBindings(outgoingEdges, allNodes),
  });

  return {
    relativePath: `_models/${templateInfo.fileName}.ts`,
    content,
    className: `${templateInfo.modelName}Model`,
  };
}

/**
 * Generate a spec data file that exports a SpecModule via defineSpecs().
 */
// @implements COMMON-111
export function generateSpecDataFile(
  node: MermaidNode,
  format: 'ts' | 'yaml' = 'ts',
): GeneratedFile {
  const templateInfo = resolveModelTemplate(node.id, node.classes, node.subgraph, node.subgraphLabel);
  const { fileName, modelName } = templateInfo;

  const { content } = renderers[`scaffold-specs-${format}`].render({
    modelName,
    fileName,
    varName: toCamelCase(modelName) + 's',
    idPrefix: templateInfo.defaultIdPrefix,
  });

  return {
    relativePath: `${fileName}.${format}`,
    content,
  };
}

// @implements COMMON-111
function toCamelCase(pascalCase: string): string {
  return pascalCase.charAt(0).toLowerCase() + pascalCase.slice(1);
}

/**
 * Generate design/index.ts that merges all spec data files.
 */
// @implements COMMON-111
export function generateDesignIndex(
  speckeeperNodes: MermaidNode[],
  format: 'ts' | 'yaml' = 'ts',
): GeneratedFile {
  const generated = new Set<string>();
  const specs: { varName: string; fileName: string }[] = [];

  for (const node of speckeeperNodes) {
    const templateInfo = resolveModelTemplate(node.id, node.classes, node.subgraph, node.subgraphLabel);
    const hasArtifactClass = node.classes.some(c => c !== 'speckeeper');
    const key = hasArtifactClass ? templateInfo.fileName : `base:${node.id}`;

    if (generated.has(key)) continue;
    generated.add(key);

    specs.push({
      varName: toCamelCase(templateInfo.modelName),
      fileName: templateInfo.fileName,
    });
  }

  const { content } = renderers[`scaffold-index-${format}`].render({ specs });

  return {
    relativePath: 'index.ts',
    content,
  };
}

/**
 * Generate _models/index.ts, which re-exports the class of each model file and provides an allModels array.
 */
// @implements COMMON-106
export function generateModelsIndex(files: GeneratedFile[]): GeneratedFile {
  const models = files
    .flatMap(file => file.className === undefined
      ? []
      : [{ fileName: file.relativePath.replace(/^_models\//, '').replace(/\.ts$/, ''), className: file.className }])
    .sort((a, b) => a.fileName.localeCompare(b.fileName));

  return {
    relativePath: '_models/index.ts',
    content: renderers['scaffold-models-index'].render({ models }).content,
  };
}

/**
 * Generate all model files for speckeeper-managed nodes.
 *
 * Multiple nodes with the same artifact class are de-duplicated
 * into a single model file (e.g. FR, SR, NFR with class 'requirement').
 */
// @implements COMMON-106, CHECK-605
export function generateAllModelFiles(
  speckeeperNodes: MermaidNode[],
  resolvedEdges: ResolvedEdge[],
  allNodes?: Map<string, MermaidNode>,
  format: 'ts' | 'yaml' = 'ts',
): GeneratedFile[] {
  const files: GeneratedFile[] = [];
  const generated = new Set<string>();

  const templateNodeGroups = new Map<string, MermaidNode[]>();
  for (const node of speckeeperNodes) {
    const templateInfo = resolveModelTemplate(node.id, node.classes, node.subgraph, node.subgraphLabel);
    const hasArtifactClass = node.classes.some(c => c !== 'speckeeper');
    const key = hasArtifactClass ? templateInfo.fileName : `base:${node.id}`;
    const group = templateNodeGroups.get(key) ?? [];
    group.push(node);
    templateNodeGroups.set(key, group);
  }

  for (const node of speckeeperNodes) {
    const templateInfo = resolveModelTemplate(node.id, node.classes, node.subgraph, node.subgraphLabel);
    const hasArtifactClass = node.classes.some(c => c !== 'speckeeper');
    const key = hasArtifactClass ? templateInfo.fileName : `base:${node.id}`;

    if (generated.has(key)) continue;
    generated.add(key);

    const groupNodes = templateNodeGroups.get(key) ?? [node];
    const groupNodeIds = new Set(groupNodes.map(n => n.id));
    const incoming = resolvedEdges.filter(e => groupNodeIds.has(e.targetId));
    const outgoing = resolvedEdges.filter(e => groupNodeIds.has(e.sourceId));
    files.push(generateModelFile(node, incoming, outgoing, allNodes));
    files.push(generateSpecDataFile(node, format));
  }

  files.push(generateDesignIndex(speckeeperNodes, format));

  return files;
}
