/**
 * Types for mermaid flowchart parsing and scaffold generation
 */

/** Arrow direction in mermaid */
// @implements COMMON-108
export type ArrowDirection = 'forward' | 'bidirectional';

/** Parsed mermaid node */
// @implements COMMON-108
export interface MermaidNode {
  /** Node ID (e.g. 'SR', 'FR', 'API') */
  id: string;
  /** Display label (e.g. 'System Requirement', 'API Spec openapi SSoT') */
  label: string | undefined;
  /** CSS classes applied (e.g. ['speckeeper']) */
  classes: string[];
  /** ID of the innermost subgraph that holds this node (if any) */
  subgraph?: string;
  /** Label of that subgraph (if it has one) */
  subgraphLabel?: string;
}

/** Parsed mermaid edge */
// @implements COMMON-108
export interface MermaidEdge {
  /** Source node ID */
  sourceId: string;
  /** Target node ID */
  targetId: string;
  /** Raw label text from |...| */
  rawLabel: string | undefined;
  /** Arrow direction */
  direction: ArrowDirection;
}

/** Parsed classDef */
// @implements COMMON-108
export interface MermaidClassDef {
  /** Class name (e.g. 'speckeeper') */
  name: string;
  /** CSS styles */
  styles: string;
}

/** Class assignment (class NODE1,NODE2 className) */
// @implements COMMON-108
export interface MermaidClassAssignment {
  /** Node IDs */
  nodeIds: string[];
  /** Class name */
  className: string;
}

/** Subgraph info */
// @implements COMMON-108, COMMON-110
export interface SubgraphInfo {
  /** Subgraph ID */
  id: string;
  /** Subgraph label */
  label: string | undefined;
  /** Node IDs contained in this subgraph */
  nodeIds: string[];
}

/** Result of parsing a mermaid flowchart block */
// @implements COMMON-108
export interface ParsedFlowchart {
  /** Flowchart direction (TB, LR, etc.) */
  direction: string;
  /** All nodes */
  nodes: Map<string, MermaidNode>;
  /** All edges */
  edges: MermaidEdge[];
  /** Class definitions */
  classDefs: MermaidClassDef[];
  /** Class assignments */
  classAssignments: MermaidClassAssignment[];
  /** Subgraphs */
  subgraphs: SubgraphInfo[];
  /** What Mermaid cannot read, as warnings */
  problems: ScaffoldDiagnostic[];
}

/** Edge label category determining what speckeeper generates */
// @implements COMMON-109
export type EdgeCategory =
  | 'lint'       // A: speckeeper lint (reference integrity)
  | 'check'      // B: speckeeper check (external SSOT)
  | 'coverage'   // C: speckeeper check --coverage
  | 'drift'      // D: speckeeper drift (generated file tampering)
  | 'external';  // E: outside speckeeper scope

/** Edge vocabulary entry */
// @implements COMMON-109
export interface EdgeVocabularyEntry {
  /** Canonical label */
  label: string;
  /** Expected arrow direction */
  expectedDirection: ArrowDirection;
  /** Corresponding speckeeper RelationType (if any) */
  relationType: string | undefined;
  /** Category determining generated code */
  category: EdgeCategory;
  /** Description */
  description: string;
}

/** Normalized edge with resolved vocabulary */
// @implements COMMON-109
export interface ResolvedEdge extends MermaidEdge {
  /** Normalized label (from vocabulary) */
  normalizedLabel: string;
  /** Matched vocabulary entry */
  vocabulary: EdgeVocabularyEntry;
  /** Modifier text stripped during normalization */
  modifier: string | undefined;
}

/** Validation diagnostic */
// @implements COMMON-109
export interface ScaffoldDiagnostic {
  severity: 'error' | 'warning' | 'info';
  message: string;
  /** Related node or edge info */
  context?: string;
}

/** Generated file output */
// @implements COMMON-106
export interface GeneratedFile {
  /** Relative path from output directory */
  relativePath: string;
  /** File content */
  content: string;
  /** The class a model file exports */
  className?: string;
}
