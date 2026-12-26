# Model Definition Guide

<!--@embedoc:ssot_text id="GUIDE-101"-->
In the speckeeper model system, you define project-specific models by extending the `Model` base class. All models under `design/_models/` (Requirement, Entity, Component, etc.) are defined within the project.
<!--@embedoc:end-->

## Overview

<!--@embedoc:ssot_text id="GUIDE-102"-->
Defining a model enables the following capabilities:

- Define project-specific spec entities (Requirement, Entity, UseCase, RetryPolicy, Runbook, etc.)
- Type-safe validation with Zod schemas
- Validation through custom lint rules
- Automatic documentation generation (Markdown, and other text that you write in an exporter, such as a [diagram](#diagrams))
- Consistency checking with external SSOT (OpenAPI, DDL, etc.)
- Traceability through model relations
<!--@embedoc:end-->

## Architecture

<!--@embedoc:ssot_text id="GUIDE-103"-->
The speckeeper model system is designed with the following structure:

```
┌─────────────────────────────────────────────────────────────────┐
│ Model (Model Class): design/_models/                            │
│ = Defines the "type" of specifications                          │
│                                                                  │
│ ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│ │ RequirementModel│  │ UseCaseModel    │  │ EntityModel     │  │
│ │ - schema        │  │ - schema        │  │ - schema        │  │
│ │ - lintRules     │  │ - lintRules     │  │ - lintRules     │  │
│ │ - exporters     │  │ - exporters     │  │ - exporters     │  │
│ │ - modelLevel    │  │ - modelLevel    │  │ - modelLevel    │  │
│ └─────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ Spec (Spec Instance): design/                                   │
│ = Concrete specification data based on models                   │
│                                                                  │
│ ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│ │ FR-001          │  │ UC-001          │  │ E-001           │  │
│ │ FR-002          │  │ UC-002          │  │ E-010           │  │
│ │ ...             │  │ ...             │  │ ...             │  │
│ └─────────────────┘  └─────────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```
<!--@embedoc:end-->

## Model Definition Examples

<!--@embedoc:ssot_text id="GUIDE-104"-->
Below are examples of models of the example projects that the tests of speckeeper run (`test/docs/readme/validation` and `test/fixtures/project`).
<!--@embedoc:end-->

### Entity Model (with Deep Validation)

<!--@embedoc:ssot_text id="README-515"-->
A model can define `deepValidation` to check the structure and the types of the matched source objects. Without it, `check` still checks the existence of every spec ID in all configured sources.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/validation/design/_models/entity.ts" region="deep-validation"-->
```typescript
// design/_models/entity.ts, in class EntityModel extends Model<typeof EntitySchema>
protected deepValidation: DeepValidationConfig<Entity> = {
  ddl: {
    mapper: (spec) => ({
      tableName: spec.tableName,
      columns: spec.columns.map((c) => ({ name: c.name, type: c.type })),
      checkTypes: true,
    }),
  },
  openapi: {
    mapper: (spec) => ({
      path: spec.apiPath,
      method: spec.httpMethod,
      responseProperties: spec.fields.map((f) => ({ name: f.name, type: f.type })),
    }),
  },
};
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="README-518"-->
By default, the scan searches for the `id` of each spec. When the external identifier differs (for example, the entity `"user"` and the DDL table `"users"`), define `lookupKeys` on the model per source type:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/validation/design/_models/entity.ts" region="lookup-keys"-->
```typescript
// design/_models/entity.ts, in class EntityModel extends Model<typeof EntitySchema>
protected lookupKeys: LookupKeyConfig<Entity> = {
  ddl: (spec) => spec.tableName,
  openapi: (spec) => spec.schemaName ?? spec.id,
};
```
<!--@embedoc:end-->

### Model Registration (design/_models/index.ts)

<!--@embedoc:ssot_text id="GUIDE-105"-->
After adding a model, register it in the `allModels` array in `design/_models/index.ts`:
<!--@embedoc:end-->

<!--@embedoc:code_snippet file="test/fixtures/project/design/_models/index.ts" start="9" end="15" lang="typescript" title="design/_models/index.ts (excerpt)" no_source="true"-->
**design/_models/index.ts (excerpt)**

```typescript
export const allModels = [
  FunctionalRequirementModel.instance,
  NonFunctionalRequirementModel.instance,
  UseCaseModel.instance,
  CLICommandModel.instance,
  TestRefModel.instance,
];
```
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## Model Base Class

<!--@embedoc:ssot_text id="GUIDE-106"-->
All models extend the `Model` base class from `src/core/model.ts`.
<!--@embedoc:end-->

### Type Definitions

<!--@embedoc:code_snippet file="src/core/model.ts" start="24" end="166" lang="typescript" title="src/core/model.ts (Type Definitions)" no_source="true"-->
**src/core/model.ts (Type Definitions)**

```typescript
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
```
<!--@embedoc:end-->

### Model Class

<!--@embedoc:code_snippet file="src/core/model.ts" start="267" end="315" lang="typescript" title="src/core/model.ts (Model Class Properties)" no_source="true"-->
**src/core/model.ts (Model Class Properties)**

```typescript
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
```
<!--@embedoc:end-->

### Model Level (ModelLevel)

<!--@embedoc:ssot_text id="GUIDE-107"-->
Defines the abstraction level of a model:

| Level | Name | Description | Examples |
|-------|------|-------------|----------|
| `L0` | Business + Domain | Why / Problem space | UseCase, Actor, Term |
| `L1` | Requirements | What | Requirement, Constraint |
| `L2` | Design | How / Strategy | Component, Entity, Layer |
| `L3` | Detailed Design / Implementation | How to build | Screen, APIRef, TableRef |
<!--@embedoc:end-->

### Relation Types

<!--@embedoc:ssot_text id="GUIDE-108"-->
Each relation type allows only some levels for its source and target, and `speckeeper lint` reports a relation that joins other levels (`relation-level`). The levels each type allows are listed in the README's [Relation Types](../README.md#relation-types).
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## Other Model Examples

### Diagrams

<!--@embedoc:ssot_text id="GUIDE-111"-->
speckeeper draws no diagram by itself. A project that needs one writes its template in an exporter of the model. This example ([its files](https://github.com/foo-ogawa/speckeeper/tree/main/test/docs/readme/diagram)) writes the components and their relations as a Mermaid flowchart:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/diagram/component.ts" region="exporter"-->
```typescript
// design/component.ts, in class ComponentModel extends Model<typeof baseSpecSchema>
protected exporters: Exporter<Component>[] = [
  {
    format: 'mermaid',
    outputFile: 'architecture.mmd',
    index: (components) =>
      [
        'flowchart LR',
        ...components.map(({ id, name }) => `  ${id}["${name}"]`),
        ...components.flatMap(({ id, relations }) => (relations ?? []).map(({ type, target }) => `  ${id} -->|${type}| ${target}`)),
        '',
      ].join('\n'),
  },
];
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="GUIDE-112"-->
`speckeeper build` writes `docs/architecture.mmd` from the current specs, and `speckeeper drift --fail-on-drift` fails while the file is out of date:
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/outputs.md" region="diagram" fence="none"-->
```mermaid
flowchart LR
  COMP-WEB["Web app"]
  COMP-API["Order API"]
  COMP-WEB -->|dependsOn| COMP-API
```
<!--@embedoc:end-->

### TestRef Model (with Coverage Checker)

<!--@embedoc:ssot_text id="GUIDE-109"-->
An example of a coverage checker. The existence of the tests is checked by a source of the type `annotation` (see [Source configuration](../README.md#source-configuration)):
<!--@embedoc:end-->

<!--@embedoc:code_snippet file="test/fixtures/project/design/_models/test-ref.ts" start="152" end="239" lang="typescript" title="design/_models/test-ref.ts (excerpt)" no_source="true"-->
**design/_models/test-ref.ts (excerpt)**

```typescript
  /**
   * Coverage Checker
   * 
   * Verifies that Requirement acceptanceCriteria (verificationMethod: 'test')
   * are covered by TestRef.testCasePatterns.
   * 
   * Note: verificationMethod is a property defined in requirement.ts
   */
  protected coverageChecker: CoverageChecker<TestRef> = {
    targetModel: 'requirement',
    description: 'TestRef coverage verification for acceptanceCriteria (verificationMethod: test)',
    check: (specs, registry): CoverageResult => {
      interface AcceptanceCriteriaSpec {
        id: string;
        description: string;
        verificationMethod?: string;
      }

      interface RequirementSpec {
        id: string;
        acceptanceCriteria?: AcceptanceCriteriaSpec[];
      }

      // 1. Extract acceptanceCriteria with verificationMethod: 'test' from every
      //    registered requirement model. A model missing from the registry is a
      //    misconfiguration, not full coverage.
      const requirements: RequirementSpec[] = [];
      for (const modelId of REQUIREMENT_MODEL_IDS) {
        const registered = registry[modelId];
        if (!registered) {
          throw new Error(
            `TestRef coverage check requires the '${modelId}' model in the registry`,
          );
        }
        requirements.push(...(registered.values() as IterableIterator<RequirementSpec>));
      }

      const testableACs: Array<{ id: string; description: string; sourceId: string }> = [];
      for (const req of requirements) {
        if (!req.acceptanceCriteria) continue;
        for (const ac of req.acceptanceCriteria) {
          // only target verificationMethod: 'test'
          if (ac.verificationMethod === 'test') {
            testableACs.push({
              id: ac.id,
              description: ac.description,
              sourceId: req.id,
            });
          }
        }
      }

      // 2. Collect acceptanceCriteriaId from TestRef.testCasePatterns
      const coveredACIds = new Set<string>();
      for (const ref of specs) {
        if (!ref.testCasePatterns) continue;
        for (const pattern of ref.testCasePatterns) {
          coveredACIds.add(pattern.acceptanceCriteriaId);
        }
      }

      // 3. Determine coverage
      const coveredItems: CoverageResult['coveredItems'] = [];
      const uncoveredItems: CoverageResult['uncoveredItems'] = [];

      for (const ac of testableACs) {
        if (coveredACIds.has(ac.id)) {
          coveredItems.push({ id: ac.id, description: ac.description });
        } else {
          uncoveredItems.push({ id: ac.id, description: ac.description, sourceId: ac.sourceId });
        }
      }

      const total = testableACs.length;
      const covered = coveredItems.length;
      const uncovered = uncoveredItems.length;
      const coveragePercent = total > 0 ? (covered * 100) / total : 100;

      return {
        total,
        covered,
        uncovered,
        coveragePercent,
        coveredItems,
        uncoveredItems,
      };
    },
  };
```
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## Notes

<!--@embedoc:ssot_text id="GUIDE-110"-->
1. **ID Uniqueness**: Ensure the model's `id` does not duplicate other models
2. **Schema Validation**: Strict Zod schema definitions are recommended
3. **Model Level**: Set `modelLevel` appropriately to enable relation constraint validation
4. **Lint Rule Severity**: `error` requires a fix, `warning` is recommended, `info` is informational
5. **File Placement**: Model classes go in `design/_models/`, spec instances go in `design/`
6. **Model Registration**: Add to the `allModels` array in `design/_models/index.ts` to make it available in CLI and embedoc
<!--@embedoc:end-->
