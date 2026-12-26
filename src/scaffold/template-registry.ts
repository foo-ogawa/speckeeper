/**
 * Template registry
 *
 * Resolves mermaid node classes to model template info.
 * All classes use the common base template (FR-SCF-028).
 * Class name is used only for model name / file name derivation
 * and node grouping — no class-specific templates exist.
 */

import type { ModelLevel } from '../core/relation.js';

// ---------------------------------------------------------------------------
// Model template metadata
// ---------------------------------------------------------------------------

// @implements COMMON-106, COMMON-110
export interface ModelTemplateInfo {
  /** Template identifier — always 'base' (FR-SCF-028) */
  templateName: 'base';
  /** Default model level (inferred from subgraph) */
  defaultLevel: ModelLevel;
  /** ID prefix for spec instances (= node ID) */
  defaultIdPrefix: string;
  /** Human-readable model name (PascalCase) */
  modelName: string;
  /** kebab-case file name (without .ts) */
  fileName: string;
}

// ---------------------------------------------------------------------------
// Subgraph → Level inference
// ---------------------------------------------------------------------------

// @implements COMMON-110
const LEVEL_PATTERNS: Array<{ pattern: RegExp; level: ModelLevel }> = [
  { pattern: /\bL0\b|business|domain/i, level: 'L0' },
  { pattern: /\bL1\b|requirement/i, level: 'L1' },
  { pattern: /\bL2\b|design|architecture/i, level: 'L2' },
  { pattern: /\bL3\b|implementation|external/i, level: 'L3' },
];

/** The level by the keywords of the label of a subgraph (docs/scaffold-mermaid-spec.md §3), or else by those of its ID; L0 without a keyword */
// @implements COMMON-110
export function inferLevelFromSubgraph(subgraphId: string | undefined, subgraphLabel?: string): ModelLevel {
  const levelOf = (text: string | undefined) => (text === undefined ? undefined : LEVEL_PATTERNS.find(({ pattern }) => pattern.test(text))?.level);
  return levelOf(subgraphLabel) ?? levelOf(subgraphId) ?? 'L0';
}

// ---------------------------------------------------------------------------
// Class-based resolution
// ---------------------------------------------------------------------------

// @implements COMMON-106
const SPECKEEPER_CLASS = 'speckeeper';

/**
 * Resolve a mermaid node to a model template.
 *
 * Always uses the base template (FR-SCF-028). The artifact class
 * (first non-speckeeper class) determines only model name and file name.
 * Level is inferred from subgraph membership.
 */
// @implements COMMON-106, COMMON-110
export function resolveModelTemplate(
  nodeId: string,
  nodeClasses?: string[],
  subgraphId?: string,
  subgraphLabel?: string,
): ModelTemplateInfo {
  // The ID of a node without an artifact class stands for one (docs/scaffold-mermaid-spec.md §4.2)
  const artifactClass = nodeClasses?.find(c => c !== SPECKEEPER_CLASS) ?? nodeId;
  const fileName = toKebabCase(artifactClass);

  return {
    templateName: 'base',
    defaultLevel: inferLevelFromSubgraph(subgraphId, subgraphLabel),
    defaultIdPrefix: nodeId,
    modelName: toPascalCase(fileName),
    fileName,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** The PascalCase of a kebab-case name, so that the model and its file have the same words */
// @implements COMMON-106
function toPascalCase(kebabCase: string): string {
  return kebabCase
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

// @implements COMMON-106
function toKebabCase(s: string): string {
  return s
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-')
    .toLowerCase();
}
