# Model Definition Guide

In the speckeeper model system, you define project-specific models by extending the `Model` base class. All models under `design/_models/` (Requirement, Entity, Component, etc.) are defined within the project.

## Overview

Defining a model enables the following capabilities:

- Define project-specific spec entities (Requirement, Entity, UseCase, RetryPolicy, Runbook, etc.)
- Type-safe validation with Zod schemas
- Validation through custom lint rules
- Automatic documentation generation (Markdown, Mermaid diagrams)
- Consistency checking with external SSOT (OpenAPI, DDL, etc.)
- Traceability through model relations

## Architecture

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

## Model Definition Examples

Below are examples of models of the example project that the tests of speckeeper run against (`test/fixtures/project`).

### CLICommand Model (with External SSOT Checker)

<!--@embedoc:code_snippet file="test/fixtures/project/design/_models/cli-command.ts" lang="typescript" title="test/fixtures/project/design/_models/cli-command.ts" no_source="true"-->
**test/fixtures/project/design/_models/cli-command.ts**

```typescript
/**
 * CLI Command Model Definition
 *
 * Declares the commands of the example program and checks them against the program source as external SSOT verification.
 */
import { z } from 'zod';
import { Model, RelationSchema } from '../../../../../src/core/model.ts';
import type { ExternalChecker, CheckResult, ModelLevel } from '../../../../../src/core/model.ts';

export const CLICommandSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  relations: z.array(RelationSchema).optional(),
});

export type CLICommand = z.infer<typeof CLICommandSchema>;

/** The generated program every command specification is checked against */
const PROGRAM_PATH = 'src/generated/program.ts';

class CLICommandModel extends Model<typeof CLICommandSchema> {
  readonly id = 'cli-command';
  readonly name = 'CLICommand';
  readonly idPrefix = 'CMD';
  readonly schema = CLICommandSchema;
  readonly description = 'Defines CLI command specifications';
  protected modelLevel: ModelLevel = 'L3';

  protected externalChecker: ExternalChecker<CLICommand> = {
    targetType: 'typescript',
    sourcePath: () => PROGRAM_PATH,
    check: (spec, externalData): CheckResult => {
      const declared = String(externalData).includes(`.command('${spec.name}')`);
      return {
        success: declared,
        errors: declared
          ? []
          : [{ message: `Command '${spec.name}' is not defined in ${PROGRAM_PATH}`, specId: spec.id, field: 'name' }],
        warnings: [],
      };
    },
  };
}

export { CLICommandModel };

```
<!--@embedoc:end-->

### Model Registration (design/_models/index.ts)

After adding a model, register it in the `allModels` array in `design/_models/index.ts`:

<!--@embedoc:code_snippet file="test/fixtures/project/design/_models/index.ts" lang="typescript" title="test/fixtures/project/design/_models/index.ts" no_source="true"-->
**test/fixtures/project/design/_models/index.ts**

```typescript
/**
 * Model registration: every model the project uses, instantiated once (use XXXModel.instance).
 */
import { FunctionalRequirementModel, NonFunctionalRequirementModel } from './requirement.ts';
import { UseCaseModel } from './usecase.ts';
import { CLICommandModel } from './cli-command.ts';
import { TestRefModel } from './test-ref.ts';

export const allModels = [
  FunctionalRequirementModel.instance,
  NonFunctionalRequirementModel.instance,
  UseCaseModel.instance,
  CLICommandModel.instance,
  TestRefModel.instance,
];

```
<!--@embedoc:end-->

---

## Model Base Class

All models extend the `Model` base class from `src/core/model.ts`.

### Type Definitions

<!--@embedoc:code_snippet file="src/core/model.ts" start="25" end="84" lang="typescript" title="src/core/model.ts (Type Definitions)" no_source="true"-->
**src/core/model.ts (Type Definitions)**

```typescript
/**
 * Lint rule definition
 */
export interface LintRule<T> {
  id: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  check: (spec: T) => boolean; // true if there is an issue
}

/**
 * Lint result
 */
export interface LintResult {
  ruleId: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  specId?: string;
}

/**
 * Exporter definition
 */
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
export interface ExternalChecker<T> {
  targetType: string; // 'openapi' | 'ddl' | 'cli' etc.
  sourcePath: (spec: T) => string;
  check: (spec: T, externalData: unknown) => CheckResult;
}

/**
 * Check result
 */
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
```
<!--@embedoc:end-->

### Model Class

<!--@embedoc:code_snippet file="src/core/model.ts" start="251" end="298" lang="typescript" title="src/core/model.ts (Model Class Properties)" no_source="true"-->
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

Defines the abstraction level of a model:

| Level | Name | Description | Examples |
|-------|------|-------------|----------|
| `L0` | Business + Domain | Why / Problem space | UseCase, Actor, Term |
| `L1` | Requirements | What | Requirement, Constraint |
| `L2` | Design | How / Strategy | Component, Entity, Layer |
| `L3` | Detailed Design / Implementation | How to build | Screen, APIRef, TableRef |

### Relation Types

Each relation type allows only some levels for its source and target, and `speckeeper lint` reports a relation that joins other levels (`relation-level`). The levels each type allows are listed in the README's [Relation Types](../README.md#relation-types).

---

## Other Model Examples

### TestRef Model (with Coverage Checker)

An example implementing both an external SSOT checker and a coverage checker:

<!--@embedoc:code_snippet file="test/fixtures/project/design/_models/test-ref.ts" lang="typescript" title="test/fixtures/project/design/_models/test-ref.ts" no_source="true"-->
**test/fixtures/project/design/_models/test-ref.ts**

```typescript
/**
 * Test Reference Model Definition
 *
 * Manages the association between test code and requirements/CLI commands.
 * Checks test code existence and requirement ID mentions as external SSOT verification.
 */
import { z } from 'zod';
import { Model, RelationSchema } from '../../../../../src/core/model.ts';
import type { ExternalChecker, CheckResult, CoverageChecker, CoverageResult, ModelLevel } from '../../../../../src/core/model.ts';
import { verifyTests } from '../../../../../src/core/dsl/index.ts';
import { REQUIREMENT_MODEL_IDS } from './requirement.ts';

// ============================================================================
// Schema Definition
// ============================================================================

/**
 * Test case pattern - Association between acceptance criteria ID and test case
 */
export const TestCasePatternSchema = z.object({
  /** Related acceptance criteria ID (e.g., FR-101-01) */
  acceptanceCriteriaId: z.string(),
  /** Test case name pattern (regex) */
  pattern: z.string(),
  /** Description (optional, can be derived from acceptance criteria) */
  description: z.string().optional(),
});

/**
 * Test source information
 */
export const TestSourceSchema = z.object({
  /** Test file path (glob pattern allowed) */
  path: z.string(),
  /** Test framework */
  framework: z.enum(['vitest', 'jest', 'mocha', 'playwright', 'cypress']),
  /** Test result JSON path (optional) */
  resultPath: z.string().optional(),
});

/**
 * TestRef Schema
 */
export const TestRefSchema = z.object({
  /** Unique ID */
  id: z.string(),
  /** Test suite description */
  description: z.string(),
  /** Test source */
  source: TestSourceSchema,
  /** Array of requirement IDs this test verifies */
  verifiesRequirements: z.array(z.string()).min(1),
  /** CLI command ID this test implements (optional) */
  implementsCommand: z.string().optional(),
  /** Association between requirement IDs and test case patterns */
  testCasePatterns: z.array(TestCasePatternSchema).optional(),
  /** Inter-model relation */
  relations: z.array(RelationSchema).optional(),
});

// ============================================================================
// Type Export
// ============================================================================

export type TestCasePattern = z.infer<typeof TestCasePatternSchema>;
export type TestSource = z.infer<typeof TestSourceSchema>;
export type TestRef = z.input<typeof TestRefSchema>;

// ============================================================================
// Model Class
// ============================================================================

class TestRefModel extends Model<typeof TestRefSchema> {
  readonly id = 'test-ref';
  readonly name = 'TestRef';
  readonly idPrefix = 'TEST';
  readonly schema = TestRefSchema;
  readonly description = 'Test reference (association between test code and requirements)';
  readonly externalSsotType = 'Test Code';
  protected modelLevel: ModelLevel = 'L3';

  protected externalChecker: ExternalChecker<TestRef> = {
    targetType: 'test',
    sourcePath: (spec) => spec.source.path,
    check: (spec): CheckResult => {
      const errors: CheckResult['errors'] = [];
      const warnings: CheckResult['warnings'] = [];

      const verified = verifyTests({
        path: spec.source.path,
        specIds: spec.verifiesRequirements,
        testCasePatterns: spec.testCasePatterns,
        resultPath: spec.source.resultPath,
      });

      if (verified.files.length === 0) {
        errors.push({
          message: `Test file(s) not found: ${spec.source.path}`,
          specId: spec.id,
          field: 'source.path',
        });
        return { success: false, errors, warnings };
      }

      for (const reqId of verified.unmentionedSpecIds) {
        warnings.push({
          message: `Requirement '${reqId}' not mentioned in test file(s)`,
          specId: spec.id,
          field: 'verifiesRequirements',
        });
      }

      for (const pattern of verified.unmatchedPatterns) {
        errors.push({
          message: `Test case pattern not matched for '${pattern.acceptanceCriteriaId}': ${pattern.pattern}`,
          specId: spec.id,
          field: 'testCasePatterns',
        });
      }

      if (verified.results && !verified.results.found) {
        warnings.push({
          message: `Test result file not readable: ${spec.source.resultPath}`,
          specId: spec.id,
          field: 'source.resultPath',
        });
      } else if (verified.results) {
        for (const reqId of verified.results.failed) {
          errors.push({
            message: `Test for requirement '${reqId}' failed`,
            specId: spec.id,
            field: 'verifiesRequirements',
          });
        }
        for (const reqId of verified.results.notFound) {
          warnings.push({
            message: `No test result found for requirement '${reqId}'`,
            specId: spec.id,
            field: 'verifiesRequirements',
          });
        }
      }

      return {
        success: errors.length === 0,
        errors,
        warnings,
      };
    },
  };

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
      const coveragePercent = total > 0 ? Math.round((covered / total) * 100) : 100;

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
}

// Singleton instance
export { TestRefModel };

```
<!--@embedoc:end-->

---

## Notes

1. **ID Uniqueness**: Ensure the model's `id` does not duplicate other models
2. **Schema Validation**: Strict Zod schema definitions are recommended
3. **Model Level**: Set `modelLevel` appropriately to enable relation constraint validation
4. **Lint Rule Severity**: `error` requires a fix, `warning` is recommended, `info` is informational
5. **File Placement**: Model classes go in `design/_models/`, spec instances go in `design/`
6. **Model Registration**: Add to the `allModels` array in `design/_models/index.ts` to make it available in CLI and embedoc
