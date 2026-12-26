/**
 * Model base class
 * 
 * All model definitions inherit from this class
 */
import { z, ZodType } from 'zod';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { ReviewCheck } from '../review/types.js';
import {
  type ModelLevel,
  type Relation,
} from './relation.js';

// Re-export relation types
export type { ModelLevel, Relation };
export { RELATION_TYPES, RelationSchema, RelationsFieldSchema } from './relation.js';

// ============================================================================
// Type Definitions
// ============================================================================

// #region type-definitions
/**
 * Lint rule definition
 */
// @implements LINT-402
export interface LintRule<T> {
  id: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  check: (spec: T) => boolean; // true if there is an issue
}

/**
 * Lint result
 */
// @implements LINT-402
export interface LintResult {
  ruleId: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  specId?: string;
}

/**
 * Exporter definition
 */
// @implements BUILD-300
export interface Exporter<T> {
  format: 'markdown' | 'json' | 'mermaid';
  single?: (spec: T) => string;
  index?: (specs: T[]) => string;
  /** Output tree this exporter writes into: human-readable docsDir or machine-readable specsDir */
  target?: 'docs' | 'specs';
  /** Subdirectory under the target root (used with single + index/index.md) */
  outputDir?: string;
  /** Direct output file path relative to the target root (used with index-only exporters) */
  outputFile?: string;
  filename?: (spec: T) => string;
}

/**
 * External checker definition
 */
// @implements CHECK-603
export interface ExternalChecker<T> {
  targetType: string; // 'openapi' | 'ddl' | 'cli' etc.
  sourcePath: (spec: T) => string;
  check: (spec: T, externalData: unknown) => CheckResult;
}

/**
 * Check result
 */
// @implements CHECK-603
export interface CheckResult {
  success: boolean;
  errors: { message: string; field?: string; specId?: string }[];
  warnings: { message: string; field?: string; specId?: string }[];
  /** Files where annotations matching this spec were found */
  matchedFiles?: Array<{
    specId: string;
    filePath: string;
    line: number;
    relationType: 'verifiedBy' | 'implements' | 'traces';
  }>;
}

// ============================================================================
// Deep Validation (replaces per-model externalChecker)
// ============================================================================

/** OpenAPI deep validation mapping */
// @implements CHECK-1004, CHECK-1005
export interface OpenAPIValidationMapping {
  path: string;
  method?: string;
  parameters?: Array<{ name: string; in?: string; type?: string }>;
  responseProperties?: Array<{ name: string; type?: string }>;
}

/** DDL deep validation mapping */
// @implements CHECK-1011, CHECK-1012
export interface DDLValidationMapping {
  tableName: string;
  columns?: Array<{ name: string; type?: string }>;
  checkTypes?: boolean;
}

/**
 * A non-functional requirement or guardrail the external SSOT must satisfy
 * (encryption required, PII classification, ...).
 *
 * `holds` reads the matched external object, so a constraint declared for a
 * source type whose match carries no object is reported as a failure rather
 * than passed over.
 */
// @implements CHECK-601
export interface ExternalConstraint<T, TContext = unknown> {
  /** Identifier of the constraint, reported with the violation */
  id: string;
  /** What the constraint requires */
  description: string;
  /** Severity of a violation; a guardrail fails the check unless declared otherwise */
  severity?: 'error' | 'warning';
  /** True when the constraint is satisfied */
  holds: (spec: T, context: TContext) => boolean;
}

/**
 * Deep validation rule for a specific source type.
 *
 * The mapper extracts expected structure from a spec for detailed comparison
 * against the matched source object (type category); the constraints assert
 * non-functional properties of that object (constraint category). A rule must
 * declare at least one of the two.
 */
// @implements CHECK-600, CHECK-601
export interface DeepValidationRule<T, TMapping = unknown> {
  mapper?: (spec: T) => TMapping;
  constraints?: ExternalConstraint<T>[];
}

/**
 * Deep validation configuration keyed by source type.
 * Models define this to enable Level 2/3 checks beyond existence.
 */
// @implements CHECK-600, CHECK-601
export interface DeepValidationConfig<T> {
  openapi?: DeepValidationRule<T, OpenAPIValidationMapping>;
  ddl?: DeepValidationRule<T, DDLValidationMapping>;
  [sourceType: string]: DeepValidationRule<T, unknown> | undefined;
}

/**
 * Lookup key configuration keyed by source type.
 * When a model's spec ID differs from the external identifier
 * (e.g. entity ID "user" vs DDL table name "users"),
 * define a mapper per source type to derive the external key.
 * If not defined for a source type, spec.id is used as-is.
 */
// @implements CHECK-608
export interface LookupKeyConfig<T> {
  [sourceType: string]: ((spec: T) => string) | undefined;
}
// #endregion

/**
 * Coverage result
 */
// @implements CHECK-604
export interface CoverageResult {
  /** Total target count */
  total: number;
  /** Covered count */
  covered: number;
  /** Uncovered count */
  uncovered: number;
  /** Coverage rate (%) */
  coveragePercent: number;
  /** Details of covered items */
  coveredItems: { id: string; description?: string }[];
  /** Details of uncovered items */
  uncoveredItems: { id: string; description?: string; sourceId?: string }[];
}

/**
 * Coverage checker definition
 * 
 * Verify cross-model consistency (coverage).
 * Example: Whether TestRef covers acceptanceCriteria of Requirement
 */
// @implements CHECK-604
export interface CoverageChecker<T> {
  /** Target model ID for coverage (e.g. 'requirement') */
  targetModel: string;
  /** Description of coverage check */
  description: string;
  /** Execute coverage check */
  check: (
    specs: T[],
    registry: Record<string, Map<string, unknown>>
  ) => CoverageResult;
}

// ============================================================================
// Renderer (for embeds)
// ============================================================================

/**
 * Render context
 * Simplified version compatible with embedoc's EmbedContext
 */
// @implements BUILD-301
export interface RenderContext {
  /** Parameters (filter conditions other than format, etc.) */
  params: Record<string, string | undefined>;
  /** Markdown helpers */
  markdown: {
    /** Generate table */
    table: (headers: string[], rows: (string | unknown)[][]) => string;
  };
}

/**
 * Renderer definition
 * 
 * Model-specific rendering called from embeds
 */
// @implements BUILD-301
export interface Renderer<T> {
  /** Format ID ('table', 'list', 'detail', 'spec-chapter', etc.) */
  format: string;
  /** Rendering process */
  render: (specs: T[], ctx: RenderContext) => string;
}

// ============================================================================
// Model Base Class
// ============================================================================

/**
 * Model base class
 * 
 * @template TSchema - Zod schema type
 */
// @implements COMMON-104, EXTENSIBILITY-004
export abstract class Model<TSchema extends ZodType> {
  /** Singleton instance storage (per subclass) */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private static _instances: WeakMap<new () => any, Model<ZodType>> = new WeakMap();

  /**
   * Get singleton instance of the model
   * Usage: RequirementModel.instance
   */
  // @implements COMMON-104, EXTENSIBILITY-004
  static get instance(): Model<ZodType> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ctor = this as unknown as new () => any;
    if (!this._instances.has(ctor)) {
      this._instances.set(ctor, new ctor());
    }
    return this._instances.get(ctor)!;
  }

  // #region model-properties
  /** Model ID ('requirement', 'usecase', etc.) */
  abstract readonly id: string;
  
  /** Model name ('Requirement', 'UseCase', etc.) */
  abstract readonly name: string;
  
  /** ID prefix ('REQ', 'UC', etc.) */
  abstract readonly idPrefix: string;
  
  /** Zod schema */
  abstract readonly schema: TSchema;
  
  /** Model description (optional) */
  readonly description?: string;
  
  /** External SSOT type (optional, e.g. 'OpenAPI', 'DDL/Prisma') */
  readonly externalSsotType?: string;
  
  /** Spec instance type */
  // @implements COMMON-104, EXTENSIBILITY-004
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  protected get specType(): z.infer<TSchema> { return undefined as any; }
  
  /** Lint rules (override in subclass) */
  protected lintRules: LintRule<z.infer<TSchema>>[] = [];
  
  /** Review checks judged per target by an LLM (override in subclass); targets default to one per spec */
  protected reviewChecks: ReviewCheck[] = [];
  
  /** Exporters (override in subclass) */
  protected exporters: Exporter<z.infer<TSchema>>[] = [];
  
  /** External checker (optional) — deprecated, use deepValidation instead */
  protected externalChecker?: ExternalChecker<z.infer<TSchema>>;
  
  /** Deep validation rules keyed by source type (replaces externalChecker) */
  protected deepValidation?: DeepValidationConfig<z.infer<TSchema>>;
  
  /** Lookup key overrides per source type (when spec ID differs from external identifier) */
  protected lookupKeys?: LookupKeyConfig<z.infer<TSchema>>;
  
  /** Coverage checker (optional) */
  protected coverageChecker?: CoverageChecker<z.infer<TSchema>>;
  
  /** Model level (set in _models/) */
  protected modelLevel?: ModelLevel;
  
  /** Renderers (for embeds, override in subclass) */
  protected renderers: Renderer<z.infer<TSchema>>[] = [];
  // #endregion
  
  /**
   * Get model level
   * Returns modelLevel set in _models/
   */
  // @implements COMMON-104, EXTENSIBILITY-004
  get level(): ModelLevel | undefined {
    return this.modelLevel;
  }
  
  /**
   * Execute schema validation
   */
  // @implements COMMON-104, EXTENSIBILITY-004
  validate(spec: unknown): z.infer<TSchema> {
    return this.schema.parse(spec);
  }
  
  /**
   * Schema validation (safe version, returns error object on failure)
   */
  // @implements COMMON-104, EXTENSIBILITY-004
  safeParse(spec: unknown): { success: true; data: z.infer<TSchema> } | { success: false; error: z.ZodError } {
    return this.schema.safeParse(spec);
  }
  
  /**
   * Execute lint
   */
  // @implements LINT-402
  lint(spec: z.infer<TSchema>): LintResult[] {
    const specId = (spec as { id?: string }).id;
    return this.lintRules
      .filter(rule => rule.check(spec))
      .map(rule => ({
        ruleId: rule.id,
        severity: rule.severity,
        message: rule.message,
        specId,
      }));
  }
  
  /**
   * Execute lint for multiple specs
   */
  // @implements LINT-402
  lintAll(specs: z.infer<TSchema>[]): LintResult[] {
    return specs.flatMap(spec => this.lint(spec));
  }
  
  /**
   * Export in specified format (single spec)
   */
  // @implements BUILD-300
  exportSingle(spec: z.infer<TSchema>, format: string): string | null {
    const exporter = this.exporters.find(e => e.format === format);
    if (!exporter?.single) return null;
    return exporter.single(spec);
  }
  
  /**
   * Export in specified format (index)
   */
  // @implements BUILD-300
  exportIndex(specs: z.infer<TSchema>[], format: string): string | null {
    const exporter = this.exporters.find(e => e.format === format);
    if (!exporter?.index) return null;
    return exporter.index(specs);
  }
  
  /**
   * Get exporter output directory
   */
  // @implements BUILD-300
  getOutputDir(format: string): string | null {
    const exporter = this.exporters.find(e => e.format === format);
    return exporter?.outputDir ?? null;
  }
  
  /**
   * Get filename
   */
  // @implements BUILD-300
  getFilename(spec: z.infer<TSchema>, format: string): string | null {
    const exporter = this.exporters.find(e => e.format === format);
    if (!exporter?.filename) return null;
    return exporter.filename(spec);
  }
  
  /**
   * Check consistency with external SSOT
   */
  // @implements CHECK-603
  check(spec: z.infer<TSchema>, externalData: unknown): CheckResult {
    if (!this.externalChecker) {
      return { success: true, errors: [], warnings: [] };
    }
    return this.externalChecker.check(spec, externalData);
  }
  
  /**
   * Get external SSOT path
   */
  // @implements CHECK-1017
  getExternalSourcePath(spec: z.infer<TSchema>): string | null {
    if (!this.externalChecker) return null;
    return this.externalChecker.sourcePath(spec);
  }
  
  /**
   * Execute coverage check
   * @param specs - Array of spec instances for this model
   * @param registry - Registry of all models
   */
  // @implements CHECK-604
  checkCoverage(
    specs: z.infer<TSchema>[],
    registry: Record<string, Map<string, unknown>>
  ): CoverageResult | null {
    if (!this.coverageChecker) return null;
    return this.coverageChecker.check(specs, registry);
  }
  
  /**
   * Get coverage checker
   */
  // @implements CHECK-604
  getCoverageChecker(): CoverageChecker<z.infer<TSchema>> | undefined {
    return this.coverageChecker;
  }
  
  /**
   * Get deep validation config
   */
  // @implements CHECK-600, CHECK-601
  getDeepValidation(): DeepValidationConfig<z.infer<TSchema>> | undefined {
    return this.deepValidation;
  }
  
  /**
   * Get lookup key config
   */
  // @implements CHECK-608
  getLookupKeys(): LookupKeyConfig<z.infer<TSchema>> | undefined {
    return this.lookupKeys;
  }
  
  /**
   * Resolve the lookup key for a spec and source type.
   * Returns the lookup key if an override is defined, otherwise spec.id.
   */
  // @implements CHECK-608
  resolveLookupKey(spec: z.infer<TSchema>, sourceType: string): string {
    const mapper = this.lookupKeys?.[sourceType];
    if (mapper) return mapper(spec);
    return (spec as { id: string }).id;
  }
  
  /**
   * Get lint rules
   */
  // @implements LINT-402
  getLintRules(): LintRule<z.infer<TSchema>>[] {
    return this.lintRules;
  }
  
  /**
   * Get review checks
   */
  // @implements REVIEW-1200
  getReviewChecks(): ReviewCheck[] {
    return this.reviewChecks;
  }
  
  /**
   * Get exporters
   */
  // @implements BUILD-300
  getExporters(): Exporter<z.infer<TSchema>>[] {
    return this.exporters;
  }
  
  // ============================================================================
  // Renderer (for embeds)
  // ============================================================================
  
  /**
   * Render in specified format
   * @param format - Format ID ('table', 'list', 'detail', etc.)
   * @param specs - Array of specs to render
   * @param ctx - Render context
   * @returns Rendered result (Markdown string), null if no matching renderer
   */
  // @implements BUILD-301
  render(format: string, specs: z.infer<TSchema>[], ctx: RenderContext): string | null {
    const renderer = this.renderers.find(r => r.format === format);
    if (!renderer) return null;
    return renderer.render(specs, ctx);
  }
  
  /**
   * Get list of available formats
   */
  // @implements COMPATIBILITY-010, BUILD-301
  getAvailableFormats(): string[] {
    return this.renderers.map(r => r.format);
  }
  
  /**
   * Get renderers
   */
  // @implements COMPATIBILITY-010, BUILD-301
  getRenderers(): Renderer<z.infer<TSchema>>[] {
    return this.renderers;
  }
  
  /**
   * Check if renderer exists for specific format
   */
  // @implements COMPATIBILITY-010, BUILD-301
  hasRenderer(format: string): boolean {
    return this.renderers.some(r => r.format === format);
  }
  
  /**
   * Register spec instances for this model.
   * Stores specs in the global specStore keyed by this model's id.
   */
  // @implements COMMON-101
  register(specs: z.infer<TSchema>[]): void {
    if (!specStore.has(this.id)) {
      specStore.set(this.id, new Map());
    }
    const map = specStore.get(this.id)!;
    for (const spec of specs) {
      map.set((spec as { id: string }).id, spec);
    }
  }
}

// ============================================================================
// Spec Store
// ============================================================================

// @implements COMMON-101
const specStore = new Map<string, Map<string, unknown>>();

// ============================================================================
// SpecModule: Common interface for spec data files
// ============================================================================

/**
 * A single (Model, data[]) pair.
 * Uses structural typing (not nominal Model<any>) so that
 * compiled dist/ Model instances are compatible with src/ types.
 */
// @implements EXTENSIBILITY-005
export interface SpecEntry {
  model: { id: string; register: (data: unknown[]) => void };
  data: unknown[];
}

/**
 * Common export interface for spec data files.
 * Each spec file exports a SpecModule via defineSpecs().
 */
// @implements EXTENSIBILITY-005
export interface SpecModule {
  entries: SpecEntry[];
}

/**
 * Aggregated result from mergeSpecs().
 */
// @implements EXTENSIBILITY-005
export interface MergedDesign {
  models: SpecEntry['model'][];
  specs: SpecEntry[];
}

/**
 * Define spec data in a spec file. Returns a SpecModule.
 *
 * @example
 * ```typescript
 * export default defineSpecs(
 *   [FunctionalRequirementModel.instance, functionalRequirements],
 *   [NonFunctionalRequirementModel.instance, nonFunctionalRequirements],
 * );
 * ```
 */
// @implements EXTENSIBILITY-005
export function defineSpecs(...entries: [SpecEntry['model'], unknown[]][]): SpecModule {
  return {
    entries: entries.map(([model, data]) => ({ model, data })),
  };
}

/**
 * Merge multiple SpecModules into a single MergedDesign.
 * Models are deduplicated by model.id.
 *
 * @example
 * ```typescript
 * // design/index.ts
 * export default mergeSpecs(requirements, usecases, glossary);
 * ```
 */
// @implements EXTENSIBILITY-005
export function mergeSpecs(...modules: SpecModule[]): MergedDesign {
  const modelMap = new Map<string, SpecEntry['model']>();
  const allSpecs: SpecEntry[] = [];

  for (const mod of modules) {
    for (const entry of mod.entries) {
      modelMap.set(entry.model.id, entry.model);
      allSpecs.push(entry);
    }
  }

  return {
    models: Array.from(modelMap.values()),
    specs: allSpecs,
  };
}

/**
 * Build a registry (modelId -> Map<specId, spec>) from config.specs.
 * Pure function — no global state.
 */
// @implements COMMON-101
export function buildRegistryFromConfig(
  specs: SpecEntry[] | undefined
): Record<string, Map<string, unknown>> {
  const registry: Record<string, Map<string, unknown>> = {};
  if (!specs) return registry;
  for (const entry of specs) {
    if (!registry[entry.model.id]) {
      registry[entry.model.id] = new Map();
    }
    const map = registry[entry.model.id];
    for (const spec of entry.data) {
      map.set((spec as { id: string }).id, spec);
    }
  }
  return registry;
}

/**
 * Get specs for a model ID from config.specs.
 * Pure function — no global state.
 */
// @implements COMMON-101
export function getSpecsFromConfig(
  specs: SpecEntry[] | undefined,
  modelId: string
): unknown[] {
  if (!specs) return [];
  return specs
    .filter(e => e.model.id === modelId)
    .flatMap(e => e.data);
}

/**
 * Find which model type a spec ID belongs to, from config.specs.
 * Pure function — no global state.
 */
// @implements COMMON-101
export function findModelTypeFromConfig(
  specs: SpecEntry[] | undefined,
  specId: string
): string | null {
  if (!specs) return null;
  for (const entry of specs) {
    for (const spec of entry.data) {
      if ((spec as { id: string }).id === specId) {
        return entry.model.id;
      }
    }
  }
  return null;
}

/**
 * One spec in the reference graph.
 */
// @implements IMPACT-701, BUILD-302
export interface ReferenceGraphNode {
  /** Spec ID */
  id: string;
  /** ID of the model this spec belongs to */
  model: string;
}

/**
 * One declared relation in the reference graph.
 */
// @implements IMPACT-701, BUILD-302
export interface ReferenceGraphEdge {
  /** Spec ID declaring the relation */
  from: string;
  /** Relation type */
  type: string;
  /** Target ID of the relation */
  to: string;
  /** The relation's description, when it declares one */
  description?: string;
}

/**
 * Reference graph across every model: the spec ID list plus the relations
 * declared between them.
 */
// @implements IMPACT-701, BUILD-302
export interface ReferenceGraph {
  nodes: ReferenceGraphNode[];
  edges: ReferenceGraphEdge[];
}

/** Locale-independent string ordering, so generated output is byte-stable everywhere */
// @implements BUILD-302, REVIEW-1208
export function compareStrings(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Build the reference graph from config.specs.
 * Pure function — no global state. Nodes and edges are sorted so that
 * repeated builds produce identical output.
 */
// @implements IMPACT-701, BUILD-302
export function buildReferenceGraph(specs: SpecEntry[] | undefined): ReferenceGraph {
  const nodes: ReferenceGraphNode[] = [];
  const edges: ReferenceGraphEdge[] = [];

  for (const entry of specs ?? []) {
    for (const spec of entry.data) {
      const { id, relations } = spec as { id: string; relations?: Relation[] };
      nodes.push({ id, model: entry.model.id });
      for (const relation of relations ?? []) {
        edges.push({
          from: id,
          type: relation.type,
          to: relation.target,
          ...(relation.description !== undefined ? { description: relation.description } : {}),
        });
      }
    }
  }

  nodes.sort((a, b) => compareStrings(a.id, b.id) || compareStrings(a.model, b.model));
  edges.sort((a, b) =>
    compareStrings(a.from, b.from) ||
    compareStrings(a.type, b.type) ||
    compareStrings(a.to, b.to));

  return { nodes, edges };
}

/**
 * Which way a traversal follows the reference graph from its start spec.
 *
 * - `upstream`: the specs the start spec declares relations to (edges followed from → to)
 * - `downstream`: the specs that declare relations to the start spec (edges followed to → from)
 * - `both`: either way
 */
// @implements IMPACT-700
export type ReferenceDirection = 'upstream' | 'downstream' | 'both';

// @implements IMPACT-700
export interface ReferenceTraversalOptions {
  /** Maximum number of edges from the start spec (1 = directly related only) */
  depth: number;
  direction: ReferenceDirection;
  /** Follow only the edges this returns true for (every edge when omitted) */
  edgeFilter?: (edge: ReferenceGraphEdge) => boolean;
}

/**
 * One spec reached by a traversal.
 */
// @implements IMPACT-700
export interface ReachedSpec {
  id: string;
  /** ID of the model this spec belongs to */
  model: string;
  /** Number of edges on the shortest path from the start spec */
  depth: number;
  /** The edge that first reached this spec; following `via` back leads to the start spec */
  via: ReferenceGraphEdge;
}

/**
 * Collect the specs reachable from `startId` over the reference graph.
 *
 * Breadth-first, so each spec is reported at its shortest distance; within one
 * depth the specs are ordered by ID. Relation targets that are not specs (an
 * unresolved or external ID) are not reported. The start spec itself is never
 * reported.
 */
// @implements IMPACT-700
export function traverseReferenceGraph(
  graph: ReferenceGraph,
  startId: string,
  options: ReferenceTraversalOptions,
): ReachedSpec[] {
  const modelById = new Map(graph.nodes.map(node => [node.id, node.model]));
  const followUpstream = options.direction !== 'downstream';
  const followDownstream = options.direction !== 'upstream';

  const reached: ReachedSpec[] = [];
  const visited = new Set<string>([startId]);
  let frontier = [startId];

  for (let depth = 1; depth <= options.depth && frontier.length > 0; depth++) {
    const current = new Set(frontier);
    const found = new Map<string, ReferenceGraphEdge>();

    for (const edge of graph.edges) {
      if (options.edgeFilter && !options.edgeFilter(edge)) continue;
      const candidates: string[] = [];
      if (followUpstream && current.has(edge.from)) candidates.push(edge.to);
      if (followDownstream && current.has(edge.to)) candidates.push(edge.from);
      for (const id of candidates) {
        if (visited.has(id) || found.has(id) || !modelById.has(id)) continue;
        found.set(id, edge);
      }
    }

    const ids = [...found.keys()].sort(compareStrings);
    for (const id of ids) {
      visited.add(id);
      reached.push({ id, model: modelById.get(id)!, depth, via: found.get(id)! });
    }
    frontier = ids;
  }

  return reached;
}

// ============================================================================
// Exporter Output Paths
// ============================================================================

/** File extension written for each exporter format */
// @implements BUILD-300
const EXPORTER_FILE_EXTENSIONS: Record<Exporter<never>['format'], string> = {
  markdown: 'md',
  json: 'json',
  mermaid: 'mmd',
};

/** Absolute paths of the output trees a build writes into */
// @implements BUILD-300, SCOPE-003
export interface ExporterOutputRoots {
  /** Human-readable artifacts root (docsDir) */
  docs: string;
  /** Machine-readable artifacts root (specsDir) */
  specs: string;
}

/** The exporter fields that determine where its output lands */
// @implements BUILD-300
export type ExporterLocation = Pick<Exporter<never>, 'format' | 'target' | 'outputDir' | 'outputFile'>;

// @implements BUILD-300
function resolveExporterRoot(exporter: ExporterLocation, roots: ExporterOutputRoots): string {
  return exporter.target === 'specs' ? roots.specs : roots.docs;
}

/**
 * Directory holding the per-spec files of an exporter
 */
// @implements BUILD-300
export function getExporterOutputDir(exporter: ExporterLocation, roots: ExporterOutputRoots): string {
  const root = resolveExporterRoot(exporter, roots);
  return exporter.outputDir ? join(root, exporter.outputDir) : root;
}

/**
 * Path of the file a `single` exporter writes for one spec
 */
// @implements BUILD-300
export function getExporterSinglePath(
  exporter: ExporterLocation,
  roots: ExporterOutputRoots,
  filename: string,
): string {
  const extension = EXPORTER_FILE_EXTENSIONS[exporter.format];
  return join(getExporterOutputDir(exporter, roots), `${filename}.${extension}`);
}

/**
 * Path of the file an `index` exporter writes for all specs of a model
 */
// @implements BUILD-300
export function getExporterIndexPath(exporter: ExporterLocation, roots: ExporterOutputRoots): string {
  if (exporter.outputFile) {
    return join(resolveExporterRoot(exporter, roots), exporter.outputFile);
  }
  const extension = EXPORTER_FILE_EXTENSIONS[exporter.format];
  return join(getExporterOutputDir(exporter, roots), `index.${extension}`);
}

// ============================================================================
// Build Output Plan
// ============================================================================

/** One artifact file, with the content derived from the specs */
// @implements BUILD-300, DRIFT-500
export interface PlannedOutputFile {
  /** Absolute path of the file */
  path: string;
  /** Content derived from the specs */
  content: string;
}

/** Why a model produces no artifact file */
// @implements BUILD-300
export type ModelOutputSkipReason = 'no-exporters' | 'no-specs';

/** What one model produces */
// @implements BUILD-300
export interface PlannedModelOutput {
  /** Display name of the model */
  name: string;
  /** Reason the model produces no file, or null when it produces some */
  skipped: ModelOutputSkipReason | null;
}

/** Every artifact file the specs produce */
// @implements BUILD-300, DRIFT-500
export interface BuildOutputPlan {
  /** Every file, in write order */
  files: PlannedOutputFile[];
  /** Per-model outcome, in registration order */
  models: PlannedModelOutput[];
}

/** The model surface an artifact plan reads */
// @implements BUILD-300
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BuildableModel = Pick<Model<any>, 'id' | 'name' | 'getExporters' | 'getFilename'>;

/**
 * Derive every artifact file the specs produce: the output of each model
 * exporter plus the cross-model reference graph. `build` writes this set and
 * `drift` compares it against the files on disk, so both see the same files.
 */
// @implements BUILD-300, BUILD-302, DRIFT-500, EXPORT-800, PERFORMANCE-001
export function planBuildOutputs(
  models: BuildableModel[],
  specs: SpecEntry[] | undefined,
  roots: ExporterOutputRoots,
): BuildOutputPlan {
  const files: PlannedOutputFile[] = [];
  const modelOutputs: PlannedModelOutput[] = [];

  for (const model of models) {
    const exporters = model.getExporters();
    if (exporters.length === 0) {
      modelOutputs.push({ name: model.name, skipped: 'no-exporters' });
      continue;
    }

    const modelSpecs = getSpecsFromConfig(specs, model.id);
    if (modelSpecs.length === 0) {
      modelOutputs.push({ name: model.name, skipped: 'no-specs' });
      continue;
    }

    for (const exporter of exporters) {
      if (exporter.single) {
        for (const spec of modelSpecs) {
          const filename = model.getFilename(spec, exporter.format) || (spec as { id: string }).id;
          files.push({
            path: getExporterSinglePath(exporter, roots, filename),
            content: exporter.single(spec),
          });
        }
      }

      if (exporter.index) {
        files.push({
          path: getExporterIndexPath(exporter, roots),
          content: exporter.index(modelSpecs),
        });
      }
    }

    modelOutputs.push({ name: model.name, skipped: null });
  }

  const referenceGraph = buildReferenceGraph(specs);
  if (referenceGraph.nodes.length > 0) {
    files.push({
      path: join(roots.specs, 'index.json'),
      content: JSON.stringify(referenceGraph, null, 2) + '\n',
    });
  }

  return { files, models: modelOutputs };
}

// ============================================================================
// YAML / JSON Spec Loader
// ============================================================================

/** Single-model shorthand: `{ model, specs }` */
// @implements EXTENSIBILITY-005
interface YamlSingleModelFormat {
  model: string;
  specs: unknown[];
}

/** Multi-model entries: `{ entries: [{ model, specs }, ...] }` */
// @implements EXTENSIBILITY-005
interface YamlMultiModelFormat {
  entries: YamlSingleModelFormat[];
}

// @implements EXTENSIBILITY-005
type YamlSpecFormat = YamlSingleModelFormat | YamlMultiModelFormat;

// @implements EXTENSIBILITY-005
function isMultiModelFormat(data: YamlSpecFormat): data is YamlMultiModelFormat {
  return 'entries' in data && Array.isArray((data as YamlMultiModelFormat).entries);
}

// @implements EXTENSIBILITY-005
function resolveModel(
  modelId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  models: Model<any>[],
  filePath: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Model<any> {
  const found = models.find(m => m.id === modelId);
  if (!found) {
    const available = models.map(m => m.id).join(', ');
    throw new Error(
      `Unknown model "${modelId}" in ${filePath}. Available models: ${available}`,
    );
  }
  return found;
}

/**
 * Validate one spec against the model's schema, whether a YAML / JSON file or
 * TypeScript declares it. A rejected spec comes with one `path: message` per
 * issue and the name to report it by.
 */
// @implements EXTENSIBILITY-005, LINT-405
export function validateSpec(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: Pick<Model<any>, 'safeParse'>,
  spec: unknown,
  index: number,
): { success: true; data: object } | { success: false; specId: string; issues: string[] } {
  const result = model.safeParse(spec);
  if (result.success) return { success: true, data: result.data as object };
  return {
    success: false,
    specId: (spec as { id?: string })?.id ?? `[index ${index}]`,
    issues: result.error.issues.map(iss => `${iss.path.join('.')}: ${iss.message}`),
  };
}

// @implements EXTENSIBILITY-005
function validateSpecs(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: Model<any>,
  specs: unknown[],
  filePath: string,
): unknown[] {
  return specs.map((raw, i) => {
    const result = validateSpec(model, raw, i);
    if (!result.success) {
      const issues = result.issues.map(issue => `  - ${issue}`).join('\n');
      throw new Error(
        `Validation failed for spec "${result.specId}" (model: ${model.id}) in ${filePath}:\n${issues}`,
      );
    }
    return { ...result.data, _sourceFile: filePath };
  });
}

/**
 * Load spec data from a YAML or JSON file.
 * Supports two formats:
 *  - Single-model shorthand: `{ model: "term", specs: [...] }`
 *  - Multi-model entries: `{ entries: [{ model: "...", specs: [...] }, ...] }`
 *
 * Each spec is validated against the model's Zod schema.
 *
 * @param yamlPath - Path to the .yaml / .yml / .json file
 * @param models - Array of Model instances to resolve `model` field against
 */
// @implements EXTENSIBILITY-005
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function loadYamlSpecs(yamlPath: string, models: Model<any>[]): SpecModule {
  const ext = extname(yamlPath).toLowerCase();
  const raw = readFileSync(yamlPath, 'utf-8');

  let data: YamlSpecFormat;
  try {
    data = ext === '.json' ? JSON.parse(raw) : parseYaml(raw);
  } catch (err) {
    throw new Error(
      `Failed to parse ${yamlPath}: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }

  const groups: YamlSingleModelFormat[] = isMultiModelFormat(data)
    ? data.entries
    : [data as YamlSingleModelFormat];

  const entries: SpecEntry[] = groups.map(group => {
    const model = resolveModel(group.model, models, yamlPath);
    const validatedData = validateSpecs(model, group.specs, yamlPath);
    return { model, data: validatedData };
  });

  return { entries };
}

/**
 * Load all YAML / JSON spec files from a directory.
 * Scans for `*.yaml`, `*.yml`, `*.json` files, excluding `_models/` subdirectory.
 *
 * @param dirPath - Directory to scan (typically `design/`)
 * @param models - Array of Model instances
 */
// @implements EXTENSIBILITY-005
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function loadYamlDir(dirPath: string, models: Model<any>[]): SpecModule[] {
  const YAML_EXTENSIONS = new Set(['.yaml', '.yml', '.json']);
  const results: SpecModule[] = [];

  let entries: string[];
  try {
    entries = readdirSync(dirPath);
  } catch {
    return results;
  }

  for (const entry of entries) {
    if (entry === '_models') continue;

    const fullPath = join(dirPath, entry);
    const ext = extname(entry).toLowerCase();

    if (!YAML_EXTENSIONS.has(ext)) continue;

    try {
      if (!statSync(fullPath).isFile()) continue;
    } catch {
      continue;
    }

    results.push(loadYamlSpecs(fullPath, models));
  }

  return results;
}
