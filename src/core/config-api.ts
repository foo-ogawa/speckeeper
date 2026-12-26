/**
 * Configuration API for speckeeper
 * 
 * Provides `defineConfig` and `defineModel` functions for users to
 * create speckeeper.config.ts files with custom model definitions.
 */

import { z } from 'zod';
import type {
  ModelDefinition,
  MarkdownExporter,
  MermaidExporter,
  JsonSchemaExporter,
  LintRule,
  ExternalChecker,
  ReferenceDefinition,
} from '../types/meta-model.js';
import type { Phase } from '../types/common.js';
import type { ReviewConfigInput } from '../review/types.js';
import { registerModelDefinitions } from './model-registry.js';

// ============================================================================
// Global Source Scan Types
// ============================================================================

/** A single match found by a source scanner */
// @implements CHECK-1016, EXTENSIBILITY-006
export interface SourceMatch {
  /** Matched spec ID */
  specId: string;
  /** Match location description (path key, table name, file:line, etc.) */
  location: string;
  /** Parsed object context for deep validation (e.g. OpenAPI operation, DDL table) */
  context?: unknown;
}

/**
 * Sink a scanner uses to report a diagnostic about the file it is scanning.
 * The scan orchestrator supplies the source type and file path.
 */
// @implements CHECK-1015
export type ScanReporter = (diagnostic: { severity: 'error' | 'warning'; message: string }) => void;

/**
 * Source scanner plugin interface.
 * Built-in scanners exist for 'openapi', 'ddl', and 'annotation'.
 * Users can provide custom scanners for additional file types.
 */
// @implements CHECK-1016, EXTENSIBILITY-006
export interface SourceScanner {
  /**
   * Search for spec IDs in a parsed document or raw content.
   * @param content - Parsed document (object for openapi/ddl) or raw string
   * @param specIds - Set of all known spec IDs to search for
   * @param filePath - Path to the source file being scanned
   * @param report - Sink for diagnostics raised while interpreting the content
   * @returns Array of matches found
   */
  findSpecIds(content: unknown, specIds: string[], filePath: string, report?: ScanReporter): SourceMatch[];
}

/**
 * External SSOT file paths — the glob patterns locating an external SSOT
 * (OpenAPI documents, DDL, test code, ...) on disk.
 *
 * These belong in speckeeper.config.ts: a mermaid flowchart is a scaffold-only
 * artifact and carries no runtime configuration.
 */
// @implements MODEL-201
export type ExternalSsotPaths = string[];

/** Source configuration for global scan */
// @implements MODEL-201, CHECK-1016
export interface SourceConfig {
  /** Source type identifier. Built-in: 'openapi', 'ddl', 'annotation' */
  type: string;
  /** External SSOT file paths to scan; the folders that a pattern also names are passed over */
  paths: ExternalSsotPaths;
  /** Exclusion patterns */
  exclude?: string[];
  /** Relation type: how matches relate to specs */
  relation: 'implements' | 'verifiedBy';
  /** Content search patterns (for annotation type) */
  contentPatterns?: RegExp[];
  /** Custom scanner plugin (required when type is not a built-in) */
  scanner?: SourceScanner;
}

/**
 * speckeeper configuration type
 */
// @implements COMMON-104, MODEL-201
export interface SpeckeeperConfigInput {
  /** The name of the project: a label for the reader. No check uses it */
  projectName?: string;
  /** The version of the project: a label for the reader. No check uses it */
  version?: string;
  /** Design files directory */
  designDir?: string;
  /** Docs output directory */
  docsDir?: string;
  /** Specs output directory */
  specsDir?: string;
  /** Custom model definitions (Model instances or ModelDefinition objects) */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  models?: any[];
  /** Spec data entries from design/index.ts via mergeSpecs() */
  specs?: import('../core/model.js').SpecEntry[];
  /** Global source definitions for spec ID scanning */
  sources?: SourceConfig[];
  /** Per-target LLM review: checks, record directory, adapter, and the lint gate */
  review?: ReviewConfigInput;
  /** Read the requirements of ssot.config.yaml as specs for `check` and `impact` */
  ssot?: import('./ssot-specs.js').SsotSettings;
  /** Coverage configuration */
  coverage?: {
    /** Relation types that enable transitive coverage (e.g. ['satisfies']) */
    transitiveRelations?: string[];
    /** Minimum coverage percent for `check --coverage` to pass (default 80) */
    threshold?: number;
  };
}

/**
 * Resolved speckeeper configuration
 */
// @implements USABILITY-002
export interface ResolvedSpeckeeperConfig extends SpeckeeperConfigInput {
  designDir: string;
  docsDir: string;
  specsDir: string;
}

// ============================================================================
// Config API
// ============================================================================

/**
 * Define speckeeper configuration
 * 
 * @example
 * ```typescript
 * // speckeeper.config.ts
 * import { defineConfig, defineModel } from 'speckeeper';
 * 
 * export default defineConfig({
 *   projectName: 'My Project',
 *   models: [
 *     // Custom model definitions
 *   ],
 * });
 * ```
 */
// @implements COMMON-104, USABILITY-002
export function defineConfig(input: SpeckeeperConfigInput): ResolvedSpeckeeperConfig {
  const resolved: ResolvedSpeckeeperConfig = {
    ...input,
    designDir: input.designDir ?? 'design',
    docsDir: input.docsDir ?? 'docs',
    specsDir: input.specsDir ?? 'specs',
  };
  
  // Register custom models
  if (input.models && input.models.length > 0) {
    registerModelDefinitions(input.models);
  }
  
  return resolved;
}

// ============================================================================
// Model Definition API
// ============================================================================

/**
 * Model definition input type
 */
// @implements COMMON-104
export interface ModelDefinitionInput<T extends z.ZodTypeAny> {
  /** Unique identifier for the model (kebab-case recommended) */
  id: string;
  /** Model name (PascalCase recommended) */
  name: string;
  /** Model description */
  description: string;
  /** Zod schema */
  schema: T;
  /** Prefix for ID generation */
  idPrefix: string;
  /** Exporter configuration */
  exporters?: {
    markdown?: MarkdownExporter<z.infer<T>>;
    mermaid?: MermaidExporter<z.infer<T>> | MermaidExporter<z.infer<T>>[];
    jsonSchema?: JsonSchemaExporter;
  };
  /** Lint rules */
  lintRules?: LintRule<z.infer<T>>[];
  /** External SSOT checker */
  externalChecker?: ExternalChecker<z.infer<T>>;
  /** Reference definitions */
  references?: ReferenceDefinition[];
  /** DSL function name */
  dslName?: string;
  /** Phase this model's elements belong to */
  phase?: Phase;
}

/**
 * Create a custom model definition
 * 
 * @example
 * ```typescript
 * const RetryPolicyModel = defineModel({
 *   id: 'retry-policy',
 *   name: 'RetryPolicy',
 *   description: 'Retry policy definition',
 *   schema: z.object({
 *     id: z.string(),
 *     name: z.string(),
 *     maxAttempts: z.number().min(1),
 *     initialDelay: z.number().min(0),
 *     backoffMultiplier: z.number().min(1),
 *   }),
 *   idPrefix: 'RETRY',
 *   exporters: {
 *     markdown: {
 *       single: (m) => `# ${m.name}\n\n- Max Attempts: ${m.maxAttempts}`,
 *       outputDir: 'docs/retry-policies',
 *     },
 *   },
 *   lintRules: [
 *     {
 *       id: 'retry-max-limit',
 *       description: 'maxAttempts should not exceed 10',
 *       severity: 'warning',
 *       check: (m) => m.maxAttempts > 10 
 *         ? { message: `maxAttempts ${m.maxAttempts} exceeds recommended limit` } 
 *         : null,
 *     },
 *   ],
 * });
 * ```
 */
// @implements COMMON-104
export function defineModel<T extends z.ZodTypeAny>(
  input: ModelDefinitionInput<T>
): ModelDefinition<T> {
  const definition: ModelDefinition<T> = {
    id: input.id,
    name: input.name,
    description: input.description,
    schema: input.schema,
    idPrefix: input.idPrefix,
    exporters: input.exporters,
    lintRules: input.lintRules,
    externalChecker: input.externalChecker,
    references: input.references,
    dslName: input.dslName,
    phase: input.phase,
  };
  
  return definition;
}

// ============================================================================
// Helper Functions for Creating Exporters
// ============================================================================

/**
 * Helper to create Markdown exporter
 */
// @implements BUILD-300
export function createMarkdownExporter<T>(
  config: {
    outputDir: string;
    single: (model: T, context: unknown) => string;
    index?: (models: T[], context: unknown) => string;
    filename?: (model: T) => string;
  }
): MarkdownExporter<T> {
  return {
    single: config.single,
    index: config.index,
    outputDir: config.outputDir,
    filename: config.filename,
  };
}

/**
 * Helper to create Mermaid diagram exporter
 */
// @implements BUILD-300
export function createMermaidExporter<T>(
  config: {
    diagramType: MermaidExporter<T>['diagramType'];
    outputPath: string;
    generate: (models: T[], context: unknown) => string;
    title?: string;
  }
): MermaidExporter<T> {
  return {
    diagramType: config.diagramType,
    outputPath: config.outputPath,
    generate: config.generate,
    title: config.title,
  };
}

/**
 * Helper to create lint rule
 */
// @implements LINT-402
export function createLintRule<T>(
  config: {
    id: string;
    description: string;
    severity: 'error' | 'warning' | 'info';
    check: (model: T, context: unknown) => { message: string; field?: string; suggestion?: string } | null;
  }
): LintRule<T> {
  return {
    id: config.id,
    description: config.description,
    severity: config.severity,
    check: config.check,
  };
}
