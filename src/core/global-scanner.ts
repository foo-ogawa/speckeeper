/**
 * Global Scanner — Scans all configured sources for spec IDs
 *
 * Replaces per-model externalChecker with a single global scan pass.
 * Built-in scanners: openapi, ddl, annotation.
 * Custom scanners can be plugged in via SourceConfig.scanner.
 */
import { readFileSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';
import type { SOURCE_TYPES } from '../utils/config-settings.js';
import { globSync } from '../utils/glob.js';
import { parse as parseYaml } from 'yaml';
import nodeSqlParser from 'node-sql-parser';
import type { ScanReporter, SourceConfig, SourceMatch, SourceScanner } from './config-api.js';
import type {
  CheckResult,
  DeepValidationConfig,
  ExternalConstraint,
  OpenAPIValidationMapping,
  DDLValidationMapping,
} from './model.js';
import { isTypeContainedBy } from './dsl/type-compat.js';
import { SPEC_ID_SOURCE } from './spec-id.js';

// ============================================================================
// Scan Result Types
// ============================================================================

// @implements CHECK-1016
export interface GlobalScanMatch extends SourceMatch {
  /** Which source config produced this match */
  sourceType: string;
  /** Relation type from the source config */
  relation: 'implements' | 'verifiedBy';
  /** File path where the match was found */
  filePath: string;
}

// @implements CHECK-1016
export type GlobalScanResult = Map<string, GlobalScanMatch[]>;

// ============================================================================
// Built-in: OpenAPI Scanner
// ============================================================================

// @implements CHECK-1005
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function resolveRef(doc: any, ref: string): any {
  if (!ref.startsWith('#/')) return undefined;
  const parts = ref.substring(2).split('/');
  let current = doc;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined;
    current = current[part];
  }
  return current;
}

// @implements CHECK-1005
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function maybeResolveRef(doc: any, value: any): any {
  if (value && typeof value === 'object' && typeof value.$ref === 'string') {
    return resolveRef(doc, value.$ref);
  }
  return value;
}

// @implements CHECK-1002, CHECK-1004
const HTTP_METHODS = ['get', 'post', 'put', 'delete', 'patch', 'options', 'head'];

// @implements CHECK-1002
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function findSpecIdInOpenAPI(doc: any, specId: string): { pathKey: string; operation?: any; method?: string } | null {
  const paths = doc.paths;
  if (!paths || typeof paths !== 'object') return null;

  for (const [pathKey, pathItem] of Object.entries(paths)) {
    if (pathItem == null || typeof pathItem !== 'object') continue;
    for (const method of HTTP_METHODS) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const op = (pathItem as any)[method];
      if (!op) continue;
      if (op.operationId === specId) return { pathKey, operation: op, method };
      if (op['x-spec-id'] === specId) return { pathKey, operation: op, method };
    }
  }

  for (const pathKey of Object.keys(paths)) {
    const segments = pathKey.split('/').filter(Boolean);
    const cleanSegments = segments.map(s => s.replace(/^\{|\}$/g, ''));
    if (cleanSegments.includes(specId)) return { pathKey };
  }

  const schemas = doc.components?.schemas;
  if (schemas && typeof schemas === 'object') {
    if (specId in schemas) return { pathKey: `#/components/schemas/${specId}` };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function searchXSpecId(obj: any): boolean {
    if (obj == null || typeof obj !== 'object') return false;
    if (obj['x-spec-id'] === specId) return true;
    for (const val of Object.values(obj)) {
      if (searchXSpecId(val)) return true;
    }
    return false;
  }
  if (searchXSpecId(doc)) return { pathKey: '(x-spec-id match)' };

  return null;
}

/** The scanner of the source type `openapi`: finds the specs in a parsed OpenAPI document. */
// @implements CHECK-1002
export const openapiScanner: SourceScanner = {
  findSpecIds(content: unknown, specIds: string[], filePath: string): SourceMatch[] {
    const doc = content;
    if (!doc || typeof doc !== 'object') return [];

    const matches: SourceMatch[] = [];
    for (const specId of specIds) {
      const match = findSpecIdInOpenAPI(doc, specId);
      if (match) {
        matches.push({
          specId,
          location: `${filePath}:${match.pathKey}`,
          context: { doc, match },
        });
      }
    }
    return matches;
  },
};

// ============================================================================
// Built-in: DDL Scanner
// ============================================================================

// @implements CHECK-1009
interface TableDefinition {
  name: string;
  columns: Array<{ name: string; type: string }>;
}

// @implements CHECK-1010
function stripSchemaPrefix(name: string): string {
  const dotIndex = name.lastIndexOf('.');
  return dotIndex >= 0 ? name.substring(dotIndex + 1) : name;
}

/**
 * Parse DDL with node-sql-parser.
 * Returns null when the parser rejects the content, an array otherwise
 * (an empty array means the content parsed but declared no tables).
 */
// @implements CHECK-1009
function parseDDLWithParser(content: string): TableDefinition[] | null {
  const parser = new nodeSqlParser.Parser();
  const tables: TableDefinition[] = [];

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ast = parser.astify(content) as any;
    const statements = Array.isArray(ast) ? ast : [ast];

    for (const stmt of statements) {
      if (stmt.type !== 'create' || stmt.keyword !== 'table') continue;

      const rawName: string = typeof stmt.table === 'string'
        ? stmt.table
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        : (stmt.table as any[])?.[0]?.table ?? '';
      const tableName = stripSchemaPrefix(rawName);

      const columns: Array<{ name: string; type: string }> = (stmt.create_definitions || [])
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .filter((def: any) => def.resource === 'column')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((def: any) => {
          const colName = def.column?.column ?? '';
          let colType = def.definition?.dataType ?? '';
          if (def.definition?.length) {
            colType += `(${def.definition.length})`;
          }
          if (def.definition?.scale) {
            colType = colType.replace(/\)$/, `,${def.definition.scale})`);
          }
          return { name: colName, type: colType };
        });

      if (tableName) {
        tables.push({ name: tableName, columns });
      }
    }

    return tables;
  } catch {
    return null;
  }
}

// @implements CHECK-1015
function parseDDLWithRegex(content: string): TableDefinition[] {
  const tables: TableDefinition[] = [];
  const tableRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:(?:[`"']?\w+[`"']?\s*\.\s*)?)[`"']?(\w+)[`"']?\s*\(([\s\S]*?)\);/gi;

  let match;
  while ((match = tableRegex.exec(content)) !== null) {
    const tableName = match[1];
    const body = match[2];
    const columns: Array<{ name: string; type: string }> = [];

    const lines = body.split(',').map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      if (/^\s*(PRIMARY\s+KEY|UNIQUE|CHECK|CONSTRAINT|INDEX|FOREIGN\s+KEY)/i.test(line)) continue;

      const colMatch = line.match(/^(?:`|"|')?(\w+)(?:`|"|')?\s+(\w+(?:\([^)]*\))?)/i);
      if (colMatch) {
        columns.push({ name: colMatch[1], type: colMatch[2] });
      }
    }

    if (tableName) {
      tables.push({ name: tableName, columns });
    }
  }

  return tables;
}

/** The scanner of the source type `ddl`: finds the specs as the tables of a DDL file. */
// @implements CHECK-1010, CHECK-1015
export const ddlScanner: SourceScanner = {
  findSpecIds(content: unknown, specIds: string[], filePath: string, report?: ScanReporter): SourceMatch[] {
    if (typeof content !== 'string') return [];

    const parsed = parseDDLWithParser(content);
    let tables = parsed ?? [];
    if (tables.length === 0) {
      tables = parseDDLWithRegex(content);
      if (parsed === null) {
        report?.({
          severity: 'warning',
          message: `Could not parse DDL ${filePath}; fell back to regex table extraction`,
        });
      }
    }

    const matches: SourceMatch[] = [];
    for (const specId of specIds) {
      const table = tables.find(
        (t) => t.name.toLowerCase() === specId.toLowerCase(),
      );
      if (table) {
        matches.push({
          specId,
          location: `${filePath}:${table.name}`,
          context: { table },
        });
      }
    }
    return matches;
  },
};

// ============================================================================
// Built-in: Annotation Scanner
// ============================================================================

// @implements CHECK-606
function extractSpecIds(captured: string): string[] {
  return captured.split(/[,\s]+/).map(s => s.trim()).filter(Boolean);
}

/** An annotation and the list of IDs it names */
// @implements CHECK-606
const ANNOTATION_SOURCE = `@(?:verifies|implements|traces)\\s+(${SPEC_ID_SOURCE}(?:[,\\s]+${SPEC_ID_SOURCE})*)`;

/** IDs with the form `FR-101` or `FR-101-01` */
// @implements TRACE-22
const NUMBERED_ID = /^[A-Z][A-Z0-9]*(-\d+)+$/;

/**
 * The numbered IDs that annotations name and `known` does not hold. The first word of a list and a word after a comma are IDs; a word after
 * a space is one only when its prefix is that of a known ID (the list `FR-101 UTF-8` names FR-101).
 */
// @implements TRACE-22
export function findUnknownAnnotationIds(content: string, known: Set<string>, filePath: string): { id: string; location: string }[] {
  const prefixOf = (id: string): string => id.slice(0, id.indexOf('-'));
  const prefixes = new Set([...known].filter((id) => NUMBERED_ID.test(id)).map(prefixOf));
  const unknown: { id: string; location: string }[] = [];
  content.split('\n').forEach((line, index) => {
    for (const match of line.matchAll(new RegExp(ANNOTATION_SOURCE, 'g'))) {
      // words at even positions, the separators between them at odd positions
      const parts = match[1]!.split(/([,\s]+)/);
      for (let i = 0; i < parts.length; i += 2) {
        const id = parts[i]!;
        const listed = i === 0 || parts[i - 1]!.includes(',');
        if (NUMBERED_ID.test(id) && !known.has(id) && (listed || prefixes.has(prefixOf(id)))) {
          unknown.push({ id, location: `${filePath}:${index + 1}` });
        }
      }
    }
  });
  return unknown;
}

/** The scanner of the source type `annotation`: finds the specs that the annotations of a file name. */
// @implements CHECK-606
export const annotationScanner: SourceScanner = {
  findSpecIds(content: unknown, specIds: string[], filePath: string): SourceMatch[] {
    if (typeof content !== 'string') return [];

    const specIdSet = new Set(specIds);
    const matches: SourceMatch[] = [];
    const defaultPattern = new RegExp(ANNOTATION_SOURCE, 'g');

    const lines = content.split('\n');
    for (let lineNum = 1; lineNum <= lines.length; lineNum++) {
      const line = lines[lineNum - 1];
      const copy = new RegExp(defaultPattern.source, defaultPattern.flags);
      let m: RegExpExecArray | null;
      while ((m = copy.exec(line)) !== null) {
        const ids = extractSpecIds(m[1] ?? '');
        for (const id of ids) {
          if (specIdSet.has(id)) {
            matches.push({
              specId: id,
              location: `${filePath}:${lineNum}`,
              context: { filePath, line: lineNum },
            });
          } else if (id.includes('.')) {
            // Only a spec ID may hold a `.`: a word such as `a.ts` is text after the list, which ends there
            break;
          }
        }
      }
    }
    return matches;
  },
};

/**
 * Create an annotation scanner with custom content patterns.
 */
// @implements CHECK-606
export function createAnnotationScanner(contentPatterns: RegExp[]): SourceScanner {
  return {
    findSpecIds(content: unknown, specIds: string[], filePath: string): SourceMatch[] {
      if (typeof content !== 'string') return [];

      const specIdSet = new Set(specIds);
      const matches: SourceMatch[] = [];

      const lines = content.split('\n');
      for (let lineNum = 1; lineNum <= lines.length; lineNum++) {
        const line = lines[lineNum - 1];
        for (const re of contentPatterns) {
          const copy = new RegExp(re.source, re.flags);
          let m: RegExpExecArray | null;
          while ((m = copy.exec(line)) !== null) {
            const ids = extractSpecIds(m[1] ?? '');
            for (const id of ids) {
              if (specIdSet.has(id)) {
                matches.push({
                  specId: id,
                  location: `${filePath}:${lineNum}`,
                  context: { filePath, line: lineNum },
                });
              }
            }
          }
        }
      }
      return matches;
    },
  };
}

// ============================================================================
// Scanner Registry
// ============================================================================

// @implements CHECK-1016, EXTENSIBILITY-006
const BUILT_IN_SCANNERS: Readonly<Record<string, SourceScanner>> = {
  openapi: openapiScanner,
  ddl: ddlScanner,
  annotation: annotationScanner,
} satisfies Record<(typeof SOURCE_TYPES)[number], SourceScanner>;

// @implements CHECK-1016, EXTENSIBILITY-006
function getScannerForSource(source: SourceConfig): SourceScanner | null {
  if (source.scanner) return source.scanner;
  if (source.type === 'annotation' && source.contentPatterns && source.contentPatterns.length > 0) {
    return createAnnotationScanner(source.contentPatterns);
  }
  return BUILT_IN_SCANNERS[source.type] ?? null;
}

// ============================================================================
// File Loading
// ============================================================================

/**
 * Read a source file and turn it into the content its scanner expects.
 * Throws when the file cannot yield a usable document; the caller reports it.
 */
// @implements CHECK-1001, CHECK-1008, SCOPE-004
function loadFileContent(filePath: string, sourceType: string): unknown {
  const content = readFileSync(filePath, 'utf-8');

  // Annotation and DDL sources treat the file as a haystack: an empty one simply
  // holds no spec IDs. An OpenAPI source *is* the document, so it must parse.
  if (sourceType !== 'openapi') return content;

  // An empty, blank or comment-only file yields no document; JSON.parse throws
  // outright. Either way the file cannot be checked against.
  const doc = filePath.endsWith('.json') ? JSON.parse(content) : parseYaml(content);
  if (doc == null) {
    throw new Error('file holds no OpenAPI document');
  }
  return doc;
}

// ============================================================================
// Global Scan Orchestrator
// ============================================================================

/** A problem found while scanning a source, carrying its own severity. */
// @implements CHECK-1007, CHECK-1008
export interface ScanDiagnostic {
  severity: 'error' | 'warning';
  message: string;
  sourceType: string;
  filePath?: string;
}

// @implements CHECK-1016
export interface GlobalScanOutput {
  matches: GlobalScanResult;
  diagnostics: ScanDiagnostic[];
}

/**
 * Lookup key map: specId -> Record<sourceType, lookupKey>.
 * When a model's spec ID differs from the external identifier
 * (e.g. entity "user" vs DDL table "users"), the check command
 * builds this map so the scanner searches for the correct key.
 */
// @implements CHECK-608
export type LookupKeyMap = Map<string, Record<string, string>>;

/** Throws for one of the `scanned` sources that would be read and has no `paths`, by its place in the `sources` of the config */
// @implements CHECK-602
export function requirePaths(sources: SourceConfig[], scanned: SourceConfig[] = sources): void {
  for (const source of scanned) {
    if (getScannerForSource(source) === null || (source.paths as string[] | null | undefined) != null) continue;
    throw new Error(`sources[${sources.indexOf(source)}] of the config (type: ${source.type}) has no paths: write the list of its files or globs, such as paths: ["src/**/*.ts"]`);
  }
}

/**
 * Run global scan across all configured sources.
 * Returns a map of specId -> matches for all spec IDs found.
 *
 * @param sources - Source configurations to scan
 * @param specIds - All known spec IDs
 * @param basePath - Base directory for resolving file paths
 * @param lookupKeyMap - Optional per-spec, per-source-type key overrides
 * @param onContent - Receives the content of each file that was loaded
 */
// @implements CHECK-1000, CHECK-1007, CHECK-1014, CHECK-1016, CHECK-608, PERFORMANCE-001, SCOPE-004
export function runGlobalScan(
  sources: SourceConfig[],
  specIds: string[],
  basePath?: string,
  lookupKeyMap?: LookupKeyMap,
  onContent?: (content: unknown, filePath: string, source: SourceConfig) => void,
): GlobalScanOutput {
  const cwd = basePath ?? process.cwd();
  const result: GlobalScanResult = new Map();
  const diagnostics: ScanDiagnostic[] = [];

  for (const source of sources) {
    const scanner = getScannerForSource(source);
    if (!scanner) {
      diagnostics.push({
        severity: 'warning',
        message: `No scanner found for source type "${source.type}". Provide a custom scanner.`,
        sourceType: source.type,
      });
      continue;
    }

    // Build lookup key -> original specIds mapping for this source type; specs may share a key
    const keyToSpecIds = new Map<string, Set<string>>();
    for (const specId of specIds) {
      const overrides = lookupKeyMap?.get(specId);
      const key = overrides?.[source.type] ?? specId;
      const sharing = keyToSpecIds.get(key);
      if (sharing) {
        sharing.add(specId);
      } else {
        keyToSpecIds.set(key, new Set([specId]));
      }
    }
    const keysToSearch = Array.from(keyToSpecIds.keys());

    const allFiles = new Set<string>();
    for (const pattern of source.paths) {
      const found = globSync(pattern, {
        cwd,
        ignore: source.exclude ?? [],
        filesOnly: true,
      });
      if (found.length === 0) {
        diagnostics.push({
          severity: 'error',
          message: `Source file not found: ${pattern}`,
          sourceType: source.type,
          filePath: pattern,
        });
        continue;
      }
      for (const f of found) {
        allFiles.add(f);
      }
    }

    for (const relPath of allFiles) {
      const fullPath = isAbsolute(relPath) ? relPath : join(cwd, relPath);

      let content: unknown;
      try {
        content = loadFileContent(fullPath, source.type);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        diagnostics.push({
          severity: 'error',
          message: `Failed to load ${relPath}: ${msg}`,
          sourceType: source.type,
          filePath: relPath,
        });
        continue;
      }

      onContent?.(content, relPath, source);

      let matches: SourceMatch[];
      try {
        matches = scanner.findSpecIds(content, keysToSearch, relPath, (d) => {
          diagnostics.push({ ...d, sourceType: source.type, filePath: relPath });
        });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        diagnostics.push({
          severity: 'error',
          message: `Scanner error for ${relPath}: ${msg}`,
          sourceType: source.type,
          filePath: relPath,
        });
        continue;
      }

      for (const match of matches) {
        // Map the lookup key back to the original specIds
        for (const originalSpecId of keyToSpecIds.get(match.specId) ?? [match.specId]) {
          const globalMatch: GlobalScanMatch = {
            ...match,
            specId: originalSpecId,
            sourceType: source.type,
            relation: source.relation,
            filePath: relPath,
          };

          const existing = result.get(originalSpecId);
          if (existing) {
            existing.push(globalMatch);
          } else {
            result.set(originalSpecId, [globalMatch]);
          }
        }
      }
    }
  }

  return { matches: result, diagnostics };
}

// ============================================================================
// Deep Validation
// ============================================================================

/**
 * Run deep validation for a spec against its matched sources.
 * Uses the model's deepValidation config to perform Level 2/3 checks.
 */
// @implements CHECK-600, CHECK-601, CHECK-1000
export function runDeepValidation(
  specId: string,
  matches: GlobalScanMatch[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  deepValidation: DeepValidationConfig<any>,
  spec: unknown,
): CheckResult {
  const errors: CheckResult['errors'] = [];
  const warnings: CheckResult['warnings'] = [];
  // An OpenAPI mapping fails only when none of the matches offers an operation to evaluate it against
  let openapiEvaluated = false;
  const openapiUnevaluated: string[] = [];

  for (const match of matches) {
    const rule = deepValidation[match.sourceType];
    if (!rule) continue;

    if (!rule.mapper && !rule.constraints) {
      throw new Error(
        `Deep validation rule for source type "${match.sourceType}" declares neither a mapper nor constraints`,
      );
    }

    validateConstraints(specId, match, rule.constraints, spec, errors, warnings);

    if (!rule.mapper) continue;

    if (match.sourceType === 'openapi') {
      const mapping = rule.mapper(spec) as OpenAPIValidationMapping;
      if (!mapping.method && !mapping.parameters && !mapping.responseProperties) continue;

      if (validateOpenAPIMatch(specId, mapping, match, warnings)) {
        openapiEvaluated = true;
      } else {
        openapiUnevaluated.push(`${match.location} (mapping: ${mapping.method?.toUpperCase() ?? 'no method'} ${mapping.path})`);
      }
    } else if (match.sourceType === 'ddl') {
      const mapping = rule.mapper(spec) as DDLValidationMapping;
      const ctx = match.context as { table: { name: string; columns: Array<{ name: string; type: string }> } } | undefined;
      if (!ctx?.table) continue;

      validateDDLDeep(specId, mapping, ctx.table, warnings);
    }
  }

  if (!openapiEvaluated && openapiUnevaluated.length > 0) {
    errors.push({
      message: `Deep validation of "${specId}" cannot be evaluated: no operation for the match at ${openapiUnevaluated.join(', ')}`,
      specId,
    });
  }

  return {
    success: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Constraint category: assert the declared non-functional requirements and
 * guardrails hold for the matched external object.
 *
 * A constraint with no matched object to read is reported as a failure — a
 * guardrail that could not be evaluated has not been satisfied.
 */
// @implements CHECK-601
function validateConstraints(
  specId: string,
  match: GlobalScanMatch,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constraints: ExternalConstraint<any>[] | undefined,
  spec: unknown,
  errors: CheckResult['errors'],
  warnings: CheckResult['warnings'],
): void {
  for (const constraint of constraints ?? []) {
    const target = constraint.severity === 'warning' ? warnings : errors;

    if (match.context === undefined) {
      errors.push({
        message: `Constraint "${constraint.id}" for "${specId}" cannot be evaluated: the ${match.sourceType} match at ${match.location} carries no object`,
        specId,
        field: constraint.id,
      });
      continue;
    }

    if (!constraint.holds(spec, match.context)) {
      target.push({
        message: `Constraint "${constraint.id}" violated for "${specId}" at ${match.location}: ${constraint.description}`,
        specId,
        field: constraint.id,
      });
    }
  }
}

/**
 * Evaluate the mapping against one OpenAPI match: against the operation the spec
 * ID was found on, or else (schema name, path segment, x-spec-id elsewhere)
 * against the operation the mapping names by path and method. Returns false when
 * there is no operation to evaluate it against.
 */
// @implements CHECK-1004, CHECK-1005
function validateOpenAPIMatch(
  specId: string,
  mapping: OpenAPIValidationMapping,
  match: GlobalScanMatch,
  warnings: CheckResult['warnings'],
): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ctx = match.context as { doc?: any; match?: { operation?: any; method?: string } } | undefined;
  if (ctx?.match?.operation) {
    validateOpenAPIDeep(specId, mapping, ctx.doc, ctx.match.operation, ctx.match.method, warnings);
    return true;
  }

  if (!mapping.method) return false;
  const method = mapping.method.toLowerCase();
  const pathItem = maybeResolveRef(ctx?.doc, ctx?.doc?.paths?.[mapping.path]);
  if (pathItem?.[method]) {
    validateOpenAPIDeep(specId, mapping, ctx?.doc, pathItem[method], method, warnings);
    return true;
  }

  const otherMethods = HTTP_METHODS.filter(m => pathItem?.[m]);
  if (otherMethods.length === 0) return false;
  warnings.push(methodMismatch(specId, method, otherMethods));
  return true;
}

// @implements CHECK-1004, CHECK-1006
function methodMismatch(specId: string, expected: string, found: string[]): CheckResult['warnings'][number] {
  return {
    message: `Method mismatch for "${specId}": expected ${expected.toUpperCase()}, found ${found.join(', ').toUpperCase()}`,
    specId,
  };
}

// @implements CHECK-1005, CHECK-1006
function validateOpenAPIDeep(
  specId: string,
  mapping: OpenAPIValidationMapping,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  doc: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  operation: any,
  method: string | undefined,
  warnings: CheckResult['warnings'],
): void {
  if (mapping.method && method && method.toLowerCase() !== mapping.method.toLowerCase()) {
    warnings.push(methodMismatch(specId, mapping.method, [method]));
  }

  if (mapping.parameters) {
    const opParams: Array<{ name: string; in?: string; schema?: { type?: string } }> =
      (operation.parameters || []).map(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (p: any) => maybeResolveRef(doc, p),
      );

    for (const expectedParam of mapping.parameters) {
      const found = opParams.find(
        (p) => p?.name === expectedParam.name && (!expectedParam.in || p?.in === expectedParam.in),
      );
      if (!found) {
        warnings.push({
          message: `Parameter "${expectedParam.name}" not found in operation "${specId}"`,
          specId,
          field: expectedParam.name,
        });
      } else if (expectedParam.type && found.schema?.type) {
        if (!isTypeContainedBy(expectedParam.type, found.schema.type)) {
          warnings.push({
            message: `Parameter "${expectedParam.name}" type mismatch: expected ${expectedParam.type}, found ${found.schema.type}`,
            specId,
            field: expectedParam.name,
          });
        }
      }
    }
  }

  if (mapping.responseProperties) {
    const successResponse = operation.responses?.['200'] || operation.responses?.['201'];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let responseSchema: any = successResponse?.content?.['application/json']?.schema;
    responseSchema = maybeResolveRef(doc, responseSchema);

    if (responseSchema?.type === 'array') {
      responseSchema = maybeResolveRef(doc, responseSchema.items);
    }

    const responseProps = responseSchema?.properties || {};

    for (const expectedProp of mapping.responseProperties) {
      const foundProp = responseProps[expectedProp.name];
      if (!foundProp) {
        warnings.push({
          message: `Response property "${expectedProp.name}" not found in operation "${specId}"`,
          specId,
          field: expectedProp.name,
        });
      } else if (expectedProp.type && foundProp.type) {
        if (!isTypeContainedBy(expectedProp.type, foundProp.type)) {
          warnings.push({
            message: `Response property "${expectedProp.name}" type mismatch: expected ${expectedProp.type}, found ${foundProp.type}`,
            specId,
            field: expectedProp.name,
          });
        }
      }
    }
  }
}

// @implements CHECK-1011, CHECK-1012, CHECK-1013
function validateDDLDeep(
  specId: string,
  mapping: DDLValidationMapping,
  table: { name: string; columns: Array<{ name: string; type: string }> },
  warnings: CheckResult['warnings'],
): void {
  if (!mapping.columns) return;

  for (const expectedCol of mapping.columns) {
    const foundCol = table.columns.find(
      (c) => c.name.toLowerCase() === expectedCol.name.toLowerCase(),
    );

    if (!foundCol) {
      warnings.push({
        message: `Column "${expectedCol.name}" not found in table "${mapping.tableName}"`,
        specId,
        field: expectedCol.name,
      });
      continue;
    }

    if (mapping.checkTypes && expectedCol.type && foundCol.type) {
      if (!isTypeContainedBy(expectedCol.type, foundCol.type)) {
        warnings.push({
          message: `Column "${expectedCol.name}" type mismatch in table "${mapping.tableName}": expected ${expectedCol.type}, found ${foundCol.type}`,
          specId,
          field: expectedCol.name,
        });
      }
    }
  }
}
