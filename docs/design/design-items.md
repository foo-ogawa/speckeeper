# Design Items

## Functional

| ID | Title | Area |
|----|-------|------|
| COMMON-100 | Common Requirements (All Models) | COMMON |
| COMMON-101 | ID Management | COMMON |
| COMMON-102 | Phase Management | COMMON |
| COMMON-104 | Model Definition | COMMON |
| COMMON-105 | Project Initialization | COMMON |
| COMMON-106 | Artifact Class-Based Scaffold | COMMON |
| COMMON-107 | Core-Provided Model Factories | COMMON |
| MODEL-200 | External SSOT Reference | MODEL |
| MODEL-201 | External SSOT Path Configuration | MODEL |
| BUILD-300 | Generation (build) | BUILD |
| BUILD-301 | Rendering Feature for External Programs | BUILD |
| BUILD-302 | Machine-readable Artifacts (specs/) | BUILD |
| LINT-400 | Lint/Validation | LINT |
| LINT-401 | Common Lint Items | LINT |
| LINT-402 | Custom Lint Rules | LINT |
| DRIFT-500 | Drift Check | DRIFT |
| CHECK-600 | External SSOT Consistency Check | CHECK |
| CHECK-601 | Three Categories of Consistency Check | CHECK |
| CHECK-602 | Check Command | CHECK |
| CHECK-603 | External Checker | CHECK |
| CHECK-604 | Coverage Verification | CHECK |
| CHECK-605 | Model-Integrated Check Architecture | CHECK |
| IMPACT-700 | Change Impact Analysis | IMPACT |
| IMPACT-701 | Inter-model Relations | IMPACT |
| IMPACT-702 | Verified-By / Verifies Relation Types | IMPACT |
| IMPACT-703 | Edge Type-Specific Relation Schema | IMPACT |
| EXPORT-800 | Artifact Export (optional) | EXPORT |
| CHECK-1000 | External Checker Implementation | CHECK |
| CHECK-1001 | OpenAPI YAML/JSON Parsing | CHECK |
| CHECK-1002 | OpenAPI Spec ID Verification | CHECK |
| CHECK-1003 | OpenAPI Missing Spec ID Warning | CHECK |
| CHECK-1004 | OpenAPI Method Check | CHECK |
| CHECK-1005 | OpenAPI Parameter/Response Check | CHECK |
| CHECK-1006 | OpenAPI Mismatch Warnings | CHECK |
| CHECK-1007 | OpenAPI File Not Found Error | CHECK |
| CHECK-1008 | OpenAPI Parse Failure Error | CHECK |
| CHECK-1009 | SQL DDL Parsing | CHECK |
| CHECK-1010 | SQL Table Existence Check | CHECK |
| CHECK-1011 | SQL Column Existence Check | CHECK |
| CHECK-1012 | SQL Type Consistency Check | CHECK |
| CHECK-1013 | SQL Checker Warnings | CHECK |
| CHECK-1014 | SQL File Not Found Error | CHECK |
| CHECK-1015 | SQL Parse Failure Graceful Degradation | CHECK |
| CHECK-1016 | Checker Pattern Consistency | CHECK |
| CHECK-1017 | Source Path Fallback | CHECK |
| CHECK-1018 | Minimal New Dependencies | CHECK |
| CHECK-1019 | Checker Documentation Accuracy | CHECK |
| LLM-1100 | LLM-Powered Requirement Audit | LLM |
| LLM-1101 | LLM-Powered Trace Link Proposal | LLM |
| LLM-1102 | LLM-Powered Impact Explanation | LLM |
| LLM-1103 | LLM-Powered Acceptance Criteria Proposal | LLM |
| CONVERSION-1104 | TypeScript to YAML Conversion | CONVERSION |
| REVIEW-1200 | Review Check Declaration | REVIEW |
| REVIEW-1201 | Review Context Provider | REVIEW |
| REVIEW-1202 | Review Packet Hash | REVIEW |
| REVIEW-1203 | Review Judge Execution | REVIEW |
| REVIEW-1204 | Review Credential Policy | REVIEW |
| REVIEW-1205 | Review Output Schema | REVIEW |
| REVIEW-1206 | Incremental Review Selection | REVIEW |
| REVIEW-1207 | Review Verifier | REVIEW |
| REVIEW-1208 | Judgment Record Store | REVIEW |
| REVIEW-1209 | Review Gate in Lint | REVIEW |
| REVIEW-1210 | Manual Review Emit and Ingest | REVIEW |
| LLM-1211 | Single LLM Runtime | LLM |
| REVIEW-1212 | Review Rebaseline | REVIEW |
| REVIEW-1213 | Review Rules | REVIEW |
| SSOT-1300 | SSOT Contracts Engine | SSOT |

## Non-Functional

| ID | Title | Area |
|----|-------|------|
| PERFORMANCE-001 | Command Execution Time | PERFORMANCE |
| PORTABILITY-002 | Node.js Compatibility | PORTABILITY |
| PORTABILITY-003 | Multi-OS Support | PORTABILITY |
| EXTENSIBILITY-004 | User-defined Models | EXTENSIBILITY |
| EXTENSIBILITY-005 | Input Format Diversity | EXTENSIBILITY |
| EXTENSIBILITY-006 | Rule Extensibility | EXTENSIBILITY |
| TRANSPARENCY-007 | Error Message Clarity | TRANSPARENCY |
| COMPATIBILITY-008 | TypeScript Compatibility | COMPATIBILITY |
| COMPATIBILITY-009 | ESM Support | COMPATIBILITY |
| DEPLOYABILITY-010 | npm Distribution | DEPLOYABILITY |
| TESTABILITY-011 | CLI Test Infrastructure | TESTABILITY |
| TESTABILITY-012 | CLI Command Test Coverage | TESTABILITY |
| TESTABILITY-013 | Test-Specification Traceability | TESTABILITY |
| TESTABILITY-014 | CLI Definition-Implementation Consistency | TESTABILITY |
| TESTABILITY-015 | CLI Backward Compatibility | TESTABILITY |
| RELIABILITY-016 | Lint Without Network or LLM Credentials | RELIABILITY |
| RELIABILITY-017 | Deterministic Review Packets | RELIABILITY |

## Constraints

| ID | Title | Area |
|----|-------|------|
| TECHNICAL-001 | Minimize External Dependencies | TECHNICAL |
| USABILITY-002 | Zero-config Startup | USABILITY |
| SCOPE-003 | No Implementation Code Generation | SCOPE |
| SCOPE-004 | Respect External SSOT | SCOPE |

---

## COMMON-100: Common Requirements (All Models)

**Derived from**: record | **Area**: COMMON

Defines common requirements that apply to all models.

### Acceptance Criteria

- **COMMON-100-01**: All child requirements (COMMON-101, COMMON-102, COMMON-104) are satisfied [review]

---

## COMMON-101: ID Management

**Derived from**: record | **Area**: COMMON

All model elements have a unique `id` and provide ID-based reference and consistency checking

### Rationale

To prevent ID duplication, ensure reference integrity, and maintain traceability

### Acceptance Criteria

- **COMMON-101-01**: All model elements have a unique id [test]
- **COMMON-101-02**: id follows conventions (e.g., REQ-OBS-001, ENT-ORDER, COMP-API) [test]
- **COMMON-101-03**: References are expressed by ID and reference integrity checking is provided [test]
- **COMMON-101-04**: ID changes detect all reference locations via reference integrity check (lint) [test]

---

## COMMON-102: Phase Management

**Derived from**: record | **Area**: COMMON

Set phase (REQ/HLD/LLD/OPS) on models and verify phase gates

### Rationale

To ensure no items requiring resolution in subsequent phases remain

### Acceptance Criteria

- **COMMON-102-01**: Phase can be handled as REQ | HLD | LLD | OPS [test]
- **COMMON-102-02**: Can set phase in model definition and verify phase gate [test]
- **COMMON-102-03**: TBD is allowed/prohibited at specified phase [test]

---

## COMMON-104: Model Definition

**Derived from**: record | **Area**: COMMON

Define and register project-specific models in TypeScript

### Rationale

To define project-specific models (Requirement, Entity, Screen, Runbook, etc.) in a unified way

### Acceptance Criteria

- **COMMON-104-01**: Can define models by inheriting from Model base class [test]
- **COMMON-104-02**: Can define runtime validation with Zod schema [test]
- **COMMON-104-03**: Can define model-specific lint rules [test]
- **COMMON-104-04**: Can define model-specific renderers (text output functions) [test]
- **COMMON-104-05**: Can define external SSOT consistency checkers (optional) [test]
- **COMMON-104-06**: Can register as models: [...] in speckeeper.config.ts [demo]
- **COMMON-104-07**: Registered models become targets of lint/build/drift/check [test]
- **COMMON-104-08**: Can set modelLevel on models to enable relation constraint verification [test]
- **COMMON-104-09**: Can get model level (L0/L1/L2/L3) via Model.level property [test]

---

## COMMON-105: Project Initialization

**Derived from**: record | **Area**: COMMON

Initialize a new speckeeper project with starter templates and basic model definitions

### Rationale

To provide a quick start experience for new users by generating project structure, configuration, and basic model definitions

### Acceptance Criteria

- **COMMON-105-01**: speckeeper init creates design/ directory structure [test]
- **COMMON-105-02**: speckeeper init generates speckeeper.config.ts with default settings [test]
- **COMMON-105-03**: speckeeper init generates package.json with type: module and dependencies [test]
- **COMMON-105-04**: speckeeper init generates tsconfig.json for TypeScript support [test]
- **COMMON-105-05**: speckeeper init generates basic model definitions in design/_models/ [test]
- **COMMON-105-06**: speckeeper init generates sample specification files [test]
- **COMMON-105-07**: Generated project passes speckeeper lint without errors [test]
- **COMMON-105-08**: Generated project passes typecheck without errors [test]
- **COMMON-105-09**: speckeeper init --force overwrites existing files [test]
- **COMMON-105-10**: speckeeper init skips package.json if it already exists (without --force) [test]

---

## COMMON-106: Artifact Class-Based Scaffold

**Derived from**: record | **Area**: COMMON

Scaffold generates model files from a common base template based on artifact class specified in mermaid flowchart, replacing fixed node-to-template mappings

### Rationale

To eliminate fixed template mappings (NODE_ALIAS, TEMPLATE_META, CHECKER_ALIAS) and enable flexible artifact type addition via class specification

### Acceptance Criteria

- **COMMON-106-01**: Scaffold recognizes artifact class on mermaid flowchart nodes and generates model files from a common base template [test]
- **COMMON-106-02**: Artifact class is used for: (1) aggregating same-class nodes into one model file, (2) deriving model/file names from class name, (3) selecting checker bindings for external nodes [test]
- **COMMON-106-03**: Multiple nodes with same artifact class are aggregated into a single model file [test]
- **COMMON-106-04**: Nodes without artifact class are generated with base template using node ID as model name [test]
- **COMMON-106-05**: Model name is PascalCase of node ID/class name, file name is kebab-case (e.g., class "requirement" → Model "Requirement", file "requirement.ts") [test]
- **COMMON-106-06**: NODE_ALIAS (fixed node ID to template mapping) is removed [test]
- **COMMON-106-07**: TEMPLATE_META (fixed template name to level/type/filename registry) is removed [test]
- **COMMON-106-08**: CHECKER_ALIAS (fixed external node ID to checker template mapping) is removed [test]
- **COMMON-106-09**: Fixed model template functions (requirement.ts, usecase.ts, term.ts, etc.) are removed; only base template remains [test]

---

## COMMON-107: Core-Provided Model Factories

**Derived from**: record | **Area**: COMMON

speckeeper core provides generic lint rule, exporter, schema, test checker, and coverage checker factories to simplify model definitions

### Rationale

To reduce model definition verbosity by extracting common patterns into reusable core-provided factories

### Acceptance Criteria

- **COMMON-107-01**: Core provides generic lint rule factories: field required check, array min length check, ID format check, child element ID format check [test]
- **COMMON-107-02**: Core provides generic exporter factories: markdown single exporter (declarative title/metadata/section), markdown index exporter (declarative table columns) [test]
- **COMMON-107-03**: Core provides common schema base (id, name, description, relations) that models extend with custom fields [test]
- **COMMON-107-04**: Core provides test verification common logic (test file search, spec ID reference check, test result parsing for JSON and JUnit XML) usable by specifying test file path only [test]
- **COMMON-107-05**: Core provides relation-based coverage checker common logic (coverage calculation against all IDs of target model) [test]
- **COMMON-107-06**: All core-provided factories are optional; custom logic can coexist with core factories [test]

---

## MODEL-200: External SSOT Reference

**Derived from**: record | **Area**: MODEL

Can define references to external SSOT (OpenAPI, DDL, IaC, etc.)

### Rationale

To manage API specifications and DB definitions with external tools while ensuring model consistency

### Acceptance Criteria

- **MODEL-200-01**: Provides basic interfaces for APIRef/TableRef/IaCRef/BatchRef [test]
- **MODEL-200-02**: Can set file path and identifier for referenced target [test]
- **MODEL-200-03**: Can associate with related components and entities [test]

---

## MODEL-201: External SSOT Path Configuration

**Derived from**: record | **Area**: MODEL

External SSOT file paths (OpenAPI, DDL, test code, etc.) are configured in speckeeper.config.ts, not in mermaid flowcharts

### Rationale

To centralize runtime configuration (file paths) in config file, keeping mermaid flowcharts as scaffold-only artifacts

### Acceptance Criteria

- **MODEL-201-01**: External SSOT file paths are defined in speckeeper.config.ts via ExternalSsotPaths [test]
- **MODEL-201-02**: Mermaid flowchart is scaffold-only and does not contain runtime configuration such as file paths [review]

---

## BUILD-300: Generation (build)

**Derived from**: record | **Area**: BUILD

Generate "human-readable artifacts (docs/)" and "machine-readable artifacts (specs/)" from TS models

### Acceptance Criteria

- **BUILD-300-01**: Can output human-readable artifacts (docs/) [test]
- **BUILD-300-02**: Can output machine-readable artifacts (specs/) [test]
- **BUILD-300-03**: Manual editing of artifacts is prohibited (subject to drift check) [review]

---

## BUILD-301: Rendering Feature for External Programs

**Derived from**: record | **Area**: BUILD

Models provide text rendering functionality callable from external programs

### Rationale

To make model rendering functionality available to external programs (template engines, document generation tools, etc.)

### Acceptance Criteria

- **BUILD-301-01**: Can define rendering functions in Model class via renderers property [test]
- **BUILD-301-02**: Rendering can be invoked via common interface from external programs [test]
- **BUILD-301-03**: Rendering results switch internally based on model class [test]
- **BUILD-301-04**: Output format can be specified via format parameter [test]
- **BUILD-301-05**: Regeneration produces identical content (idempotency) [test]

---

## BUILD-302: Machine-readable Artifacts (specs/)

**Derived from**: record | **Area**: BUILD

Generate JSON Schema and requirement definitions from concept model entities

### Rationale

For use as contract definitions with external systems, validation, and input for lint/check/impact analysis

### Acceptance Criteria

- **BUILD-302-01**: Entity attributes are mapped to JSON Schema properties [test]
- **BUILD-302-02**: Can output reference resolution graph (specs/index.json) [test]

---

## LINT-400: Lint/Validation

**Derived from**: record | **Area**: LINT

Provides lint functionality to verify model consistency

### Acceptance Criteria

- **LINT-400-01**: Can verify common lint items [test]
- **LINT-400-02**: Can define and execute model-specific custom lint rules [test]

---

## LINT-401: Common Lint Items

**Derived from**: record | **Area**: LINT

Verify common lint items that apply to all models

### Rationale

ID duplication and reference inconsistencies break traceability

### Acceptance Criteria

- **LINT-401-01**: Verify IDs are not duplicated within the same type [test]
- **LINT-401-02**: Verify IDs follow conventions [test]
- **LINT-401-03**: Verify referenced targets exist [test]
- **LINT-401-04**: Verify no circular references exist [test]
- **LINT-401-05**: Verify no TBDs remain at specified phase [test]
- **LINT-401-06**: Detect orphan elements (entities without relations, etc.) [test]

---

## LINT-402: Custom Lint Rules

**Derived from**: record | **Area**: LINT

Each model can define lintRules to verify model-specific constraints

### Rationale

To verify model-specific constraints (layer violations, required attributes, etc.)

### Acceptance Criteria

- **LINT-402-01**: Can set lintRules in Model definition [test]
- **LINT-402-02**: Can set severity (error/warning/info) [test]
- **LINT-402-03**: Lint results include rule ID, message, and target ID [test]

---

## DRIFT-500: Drift Check

**Derived from**: record | **Area**: DRIFT

Detect if artifacts (docs/, specs/) have been manually edited

### Rationale

To detect divergence between TS models and artifacts and maintain SSOT principle

### Acceptance Criteria

- **DRIFT-500-01**: After build execution, detect differences between generated docs//specs/ and committed files [test]
- **DRIFT-500-02**: Fail CI when differences are found [test]
- **DRIFT-500-03**: Output message prompting to "regenerate and commit" [test]
- **DRIFT-500-04**: Manual editing of artifacts is prohibited (detected by drift) [review]

---

## CHECK-600: External SSOT Consistency Check

**Derived from**: record | **Area**: CHECK

Verify consistency between TS models (external SSOT references) and external SSOT (OpenAPI, DDL, IaC, etc.)

### Acceptance Criteria

- **CHECK-600-01**: Existence check (referenced items exist in external artifacts) [test]
- **CHECK-600-02**: Type check (expected type/class/category matches) [test]
- **CHECK-600-03**: Constraint check (non-functional/guardrails are satisfied) [test]

---

## CHECK-601: Three Categories of Consistency Check

**Derived from**: record | **Area**: CHECK

All external SSOT consistency checks are uniformly composed of existence, type, and constraint categories

### Acceptance Criteria

- **CHECK-601-01**: Existence: Referenced items exist in external artifacts [test]
- **CHECK-601-02**: Type: Expected type/class/category matches [test]
- **CHECK-601-03**: Constraints: Non-functional/guardrails are satisfied [test]

---

## CHECK-602: Check Command

**Derived from**: record | **Area**: CHECK

Provide CLI command to execute external SSOT consistency check

### Rationale

Since consistency checks are implemented per model, filter by model name

### Acceptance Criteria

- **CHECK-602-01**: speckeeper check runs external SSOT consistency check for all models [test]
- **CHECK-602-02**: speckeeper check [type] scans only the configured sources of that type (openapi, ddl, annotation, or a custom source type) [test]
- **CHECK-602-03**: Type argument corresponds to check categories, not model IDs [review]
- **CHECK-602-04**: Only models with externalChecker are targeted [test]

---

## CHECK-603: External Checker

**Derived from**: record | **Area**: CHECK

Each model can define externalChecker to implement consistency check with external SSOT

### Rationale

Clarify model responsibilities by including external SSOT consistency check logic in model definition

### Acceptance Criteria

- **CHECK-603-01**: Can set externalChecker in Model definition [test]
- **CHECK-603-02**: externalChecker includes target file reading and check logic [test]
- **CHECK-603-03**: Check results include success, errors, warnings [test]
- **CHECK-603-04**: speckeeper check command auto-detects and runs models with externalChecker [test]

---

## CHECK-604: Coverage Verification

**Derived from**: record | **Area**: CHECK

Use Model class coverageChecker to verify cross-model coverage

### Rationale

To verify cross-model consistency (coverage) and prevent gaps

### Acceptance Criteria

- **CHECK-604-01**: Execute coverage verification with speckeeper check --coverage [test]
- **CHECK-604-02**: Define coverageChecker interface in Model class [test]
- **CHECK-604-03**: Auto-detect and execute models with coverageChecker [test]
- **CHECK-604-04**: Calculate and display coverage rate (%) [test]
- **CHECK-604-05**: List uncovered items [test]

---

## CHECK-605: Model-Integrated Check Architecture

**Derived from**: record | **Area**: CHECK

External SSOT and test verification logic is integrated into _models/ definitions, eliminating the separate _checkers/ directory

### Rationale

To consolidate check logic with model definitions, reducing management overhead and ensuring model-check consistency

### Acceptance Criteria

- **CHECK-605-01**: Scaffold does not generate _checkers/ directory [test]
- **CHECK-605-02**: Verification logic is included in _models/ model definitions [test]
- **CHECK-605-03**: speckeeper check uses verification logic from _models/ model definitions only [test]
- **CHECK-605-04**: speckeeper check does not reference _checkers/ directory [test]
- **CHECK-605-05**: Checker template functions (src/scaffold/templates/checkers/) are removed; checker logic moves to core DSL (src/core/dsl/) [test]

---

## IMPACT-700: Change Impact Analysis

**Derived from**: record | **Area**: IMPACT

Analyze and list impact scope when IDs change

### Rationale

To understand the impact of changes in advance and support safe refactoring

### Acceptance Criteria

- **IMPACT-700-01**: Analyze and list impact scope with speckeeper impact {ID} [test]
- **IMPACT-700-02**: Define relations between models and track associations [test]
- **IMPACT-700-03**: Reference depth (--depth) can be specified [test]
- **IMPACT-700-04**: Display impacted specs, components, and documents [test]

---

## IMPACT-701: Inter-model Relations

**Derived from**: record | **Area**: IMPACT

Define relations between models to enable impact scope tracking

### Rationale

Explicitly defining relations between models improves change impact analysis accuracy

### Acceptance Criteria

- **IMPACT-701-01**: Can define relations via relations property in model definition [test]
- **IMPACT-701-02**: Provides standard relation types [review]
- **IMPACT-701-03**: Relations are used as input for impact analysis [test]
- **IMPACT-701-04**: Define source/target model level constraints per relation type [test]
- **IMPACT-701-05**: Level violations and circular references can be detected by lint [test]

---

## IMPACT-702: Verified-By / Verifies Relation Types

**Derived from**: record | **Area**: IMPACT

Add verifiedBy relation type (spec→test code) and redefine verifies (test code→implementation code) for semantic accuracy

### Rationale

To express spec-test-implementation relationships with semantically accurate relation names instead of overloading implements

### Acceptance Criteria

- **IMPACT-702-01**: verifiedBy is added as RelationType with edge category "check" (spec→test code direction) [test]
- **IMPACT-702-02**: verifies is redefined as "test code tests implementation code" (test→implementation direction) [test]
- **IMPACT-702-03**: verifiedBy between speckeeper→speckeeper nodes produces a warning [test]
- **IMPACT-702-04**: Same source node can have both implements and verifiedBy edges, each verified independently [test]
- **IMPACT-702-05**: verifies (typically external→external) is recognized for traceability but not a checker generation target [test]

---

## IMPACT-703: Edge Type-Specific Relation Schema

**Derived from**: record | **Area**: IMPACT

implements and verifiedBy relations have edge-type-specific schemas (ImplementsRelationSchema, VerifiedByRelationSchema) with additional properties beyond target ID

### Rationale

To define structured relation data (path, target type, etc.) per edge type instead of using generic relation schema

### Acceptance Criteria

- **IMPACT-703-01**: implements and verifiedBy have edge-type-specific schemas with additional properties (path, target type, etc.) [test]
- **IMPACT-703-02**: Scaffold generates checker binding guidance comments when implements/verifiedBy edges are detected [test]
- **IMPACT-703-03**: Edge-type-specific relation schemas are provided by core; no manual definition needed in model definitions [test]

---

## EXPORT-800: Artifact Export (optional)

**Derived from**: record | **Area**: EXPORT

Output aggregated JSON for machine processing

### Acceptance Criteria

- **EXPORT-800-01**: Can output aggregated JSON for machine processing (specs/index.json) [test]
- **EXPORT-800-02**: Can be used for future tool integration (dashboards, requirement lists, progress visualization) [review]

---

## CHECK-1000: External Checker Implementation

**Derived from**: record | **Area**: CHECK

Implement actual validation logic for externalOpenAPIChecker and externalSqlSchemaChecker, replacing stubs with real file parsing and verification

### Acceptance Criteria

- **CHECK-1000-01**: All child requirements (CHECK-1001~CHECK-1019) are satisfied [review]

---

## CHECK-1001: OpenAPI YAML/JSON Parsing

**Derived from**: record | **Area**: CHECK

externalOpenAPIChecker MUST parse YAML and JSON format OpenAPI files

### Acceptance Criteria

- **CHECK-1001-01**: YAML format OpenAPI files are parsed successfully [test]
- **CHECK-1001-02**: JSON format OpenAPI files are parsed successfully [test]

---

## CHECK-1002: OpenAPI Spec ID Verification

**Derived from**: record | **Area**: CHECK

externalOpenAPIChecker MUST verify spec IDs via operationId, path segments, schema names, and x-spec-id extensions

### Acceptance Criteria

- **CHECK-1002-01**: Spec ID found via operationId [test]
- **CHECK-1002-02**: Spec ID found via exact path segment match [test]
- **CHECK-1002-03**: Spec ID found via schema name [test]
- **CHECK-1002-04**: Spec ID found via x-spec-id extension [test]

---

## CHECK-1003: OpenAPI Missing Spec ID Warning

**Derived from**: record | **Area**: CHECK

externalOpenAPIChecker MUST report a warning for each spec ID not found in the OpenAPI document

### Acceptance Criteria

- **CHECK-1003-01**: Warning reported when spec ID is not found [test]

---

## CHECK-1004: OpenAPI Method Check

**Derived from**: record | **Area**: CHECK

externalOpenAPIChecker MAY optionally verify HTTP method exists for matched path (opt-in via config)

### Acceptance Criteria

- **CHECK-1004-01**: Method check is opt-in via mapper config [test]
- **CHECK-1004-02**: Warning reported for method mismatch [test]

---

## CHECK-1005: OpenAPI Parameter/Response Check

**Derived from**: record | **Area**: CHECK

externalOpenAPIChecker MAY optionally verify parameter names, response property names and types (opt-in via config)

### Acceptance Criteria

- **CHECK-1005-01**: Parameter check is opt-in via mapper config [test]
- **CHECK-1005-02**: Response property check is opt-in via mapper config [test]
- **CHECK-1005-03**: Type containment is used for type comparison [test]

---

## CHECK-1006: OpenAPI Mismatch Warnings

**Derived from**: record | **Area**: CHECK

externalOpenAPIChecker MUST report warnings for method/parameter/property/type mismatches

### Acceptance Criteria

- **CHECK-1006-01**: Warning for missing/wrong HTTP method [test]
- **CHECK-1006-02**: Warning for missing request parameter [test]
- **CHECK-1006-03**: Warning for missing response property [test]
- **CHECK-1006-04**: Warning for type mismatch [test]

---

## CHECK-1007: OpenAPI File Not Found Error

**Derived from**: record | **Area**: CHECK

externalOpenAPIChecker MUST report an error when the OpenAPI file does not exist

### Acceptance Criteria

- **CHECK-1007-01**: Error reported with missing file path [test]

---

## CHECK-1008: OpenAPI Parse Failure Error

**Derived from**: record | **Area**: CHECK

externalOpenAPIChecker MUST report an error when the OpenAPI file cannot be parsed

### Acceptance Criteria

- **CHECK-1008-01**: Error reported for invalid YAML [test]
- **CHECK-1008-02**: Error reported for empty file [test]

---

## CHECK-1009: SQL DDL Parsing

**Derived from**: record | **Area**: CHECK

externalSqlSchemaChecker MUST parse SQL DDL files and extract table definitions

### Acceptance Criteria

- **CHECK-1009-01**: DDL parsed with node-sql-parser [test]
- **CHECK-1009-02**: Table names, column names, and column types extracted [test]

---

## CHECK-1010: SQL Table Existence Check

**Derived from**: record | **Area**: CHECK

externalSqlSchemaChecker MUST verify spec-referenced table names exist in parsed DDL

### Acceptance Criteria

- **CHECK-1010-01**: Warning when referenced table is missing [test]

---

## CHECK-1011: SQL Column Existence Check

**Derived from**: record | **Area**: CHECK

externalSqlSchemaChecker MUST verify spec-referenced columns exist in DDL table

### Acceptance Criteria

- **CHECK-1011-01**: Warning when referenced column is missing [test]
- **CHECK-1011-02**: Column check skipped when table is missing [test]

---

## CHECK-1012: SQL Type Consistency Check

**Derived from**: record | **Area**: CHECK

externalSqlSchemaChecker MAY optionally verify column type containment (opt-in via checkTypes)

### Acceptance Criteria

- **CHECK-1012-01**: Type check is opt-in via checkTypes config [test]
- **CHECK-1012-02**: Wider DDL type accepted (SMALLINT→INT OK) [test]
- **CHECK-1012-03**: Narrower DDL type produces warning (INT→SMALLINT NG) [test]

---

## CHECK-1013: SQL Checker Warnings

**Derived from**: record | **Area**: CHECK

externalSqlSchemaChecker MUST report warnings for missing table, column, and type mismatches

### Acceptance Criteria

- **CHECK-1013-01**: Warning for missing table [test]
- **CHECK-1013-02**: Warning for missing column [test]
- **CHECK-1013-03**: Warning for type mismatch [test]

---

## CHECK-1014: SQL File Not Found Error

**Derived from**: record | **Area**: CHECK

externalSqlSchemaChecker MUST report an error when the DDL file does not exist

### Acceptance Criteria

- **CHECK-1014-01**: Error reported with missing file path [test]

---

## CHECK-1015: SQL Parse Failure Graceful Degradation

**Derived from**: record | **Area**: CHECK

externalSqlSchemaChecker MUST handle DDL parse failures gracefully with regex fallback

### Acceptance Criteria

- **CHECK-1015-01**: Regex fallback used when parser fails [test]
- **CHECK-1015-02**: Warning emitted for parse fallback [test]

---

## CHECK-1016: Checker Pattern Consistency

**Derived from**: record | **Area**: CHECK

Both checkers follow the testChecker pattern: file existence check → content parsing → spec ID verification

### Acceptance Criteria

- **CHECK-1016-01**: OpenAPI checker follows file→parse→verify pattern [test]
- **CHECK-1016-02**: SQL checker follows file→parse→verify pattern [test]

---

## CHECK-1017: Source Path Fallback

**Derived from**: record | **Area**: CHECK

Both checkers use sourcePath from checker config, falling back to hardcoded defaults

### Acceptance Criteria

- **CHECK-1017-01**: Config sourcePath used when provided [test]
- **CHECK-1017-02**: Default path used when no config [test]

---

## CHECK-1018: Minimal New Dependencies

**Derived from**: record | **Area**: CHECK

Only node-sql-parser added as new runtime dependency (>100K weekly downloads)

### Acceptance Criteria

- **CHECK-1018-01**: Only node-sql-parser added as new dependency [review]

---

## CHECK-1019: Checker Documentation Accuracy

**Derived from**: record | **Area**: CHECK

README and scaffold-mermaid-spec.md accurately describe all three built-in checkers as fully implemented

### Acceptance Criteria

- **CHECK-1019-01**: README checker table describes validation levels [review]
- **CHECK-1019-02**: scaffold-mermaid-spec.md Section 7 describes validation levels [review]

---

## LLM-1100: LLM-Powered Requirement Audit

**Derived from**: record | **Area**: LLM

Provide LLM-based semantic quality audit for requirement definitions, detecting verifiability issues, ambiguity, granularity problems, terminology inconsistency, and design-mixing

### Rationale

Static lint rules cannot detect semantic issues such as ambiguous wording or design details mixed into requirements; LLM review complements structural checks

### Acceptance Criteria

- **LLM-1100-01**: audit-requirements command constructs a prompt from all registered specs and sends it to configured LLM adapter [test]
- **LLM-1100-02**: Audit report includes findings with severity (error/warning/info) and affected spec IDs [test]
- **LLM-1100-03**: --show-prompt outputs the constructed prompt without calling LLM [test]
- **LLM-1100-04**: --fail-on controls minimum severity that causes non-zero exit [test]
- **LLM-1100-05**: Report format is selectable via --report-format (json, text, yaml) [test]

---

## LLM-1101: LLM-Powered Trace Link Proposal

**Derived from**: record | **Area**: LLM

Propose candidate traceability links between specs with confidence scores and rationale using LLM analysis

### Rationale

Manual traceability maintenance is error-prone; LLM can identify semantically related specs that humans may overlook

### Acceptance Criteria

- **LLM-1101-01**: propose-trace-links command analyzes all specs and proposes missing trace links [test]
- **LLM-1101-02**: Each proposed link includes source ID, target ID, relation type, confidence score, and rationale [test]
- **LLM-1101-03**: --show-prompt outputs the constructed prompt without calling LLM [test]

---

## LLM-1102: LLM-Powered Impact Explanation

**Derived from**: record | **Area**: LLM

Translate impact analysis JSON output into human-readable explanation for PM/executive audiences using LLM

### Rationale

Raw impact analysis JSON is not consumable by non-technical stakeholders; LLM can generate natural language summaries

### Acceptance Criteria

- **LLM-1102-01**: explain-impact command reads impact analysis JSON from stdin [test]
- **LLM-1102-02**: Output is a human-readable explanation suitable for PM/executive audiences [review]
- **LLM-1102-03**: --show-prompt outputs the constructed prompt without calling LLM [test]

---

## LLM-1103: LLM-Powered Acceptance Criteria Proposal

**Derived from**: record | **Area**: LLM

Propose testable acceptance criteria in Given/When/Then format for specified specs using LLM

### Rationale

Writing testable acceptance criteria is time-consuming; LLM can propose initial criteria that humans refine

### Acceptance Criteria

- **LLM-1103-01**: propose-acceptance-criteria command generates criteria for specified spec IDs (or all) [test]
- **LLM-1103-02**: Proposed criteria follow Given/When/Then format [review]
- **LLM-1103-03**: --show-prompt outputs the constructed prompt without calling LLM [test]

---

## CONVERSION-1104: TypeScript to YAML Conversion

**Derived from**: record | **Area**: CONVERSION

Convert TypeScript spec data files to equivalent YAML format, enabling non-TypeScript workflows and interoperability

### Rationale

YAML input lowers participation barriers for non-developers (EXTENSIBILITY-005) and enables interoperability with external tools

### Acceptance Criteria

- **CONVERSION-1104-01**: convert command reads a TS file exporting a SpecModule via defineSpecs() and writes equivalent YAML [test]
- **CONVERSION-1104-02**: Output defaults to same filename with .yaml extension [test]
- **CONVERSION-1104-03**: --output allows specifying a custom output path [test]
- **CONVERSION-1104-04**: --dry-run previews conversion without writing files [test]

---

## REVIEW-1200: Review Check Declaration

**Derived from**: record | **Area**: REVIEW

Declare per-target LLM review checks with target selection, context provider, prompt, output schema, model class, and optional verifier

### Rationale

Project-wide LLM audits (LLM-1100) cannot scale to large designs, cannot be tied to individual specs, and leave no record that lint or CI can consume

### Acceptance Criteria

- **REVIEW-1200-01**: Checks are declared in config review.checks or in a Model's reviewChecks [test]
- **REVIEW-1200-02**: A check's select() returns targets with their spec IDs; default is one target per spec of the model [test]
- **REVIEW-1200-03**: A check's output is built with defineReviewOutput; projects can add only extra and findingExtra fields [test]

---

## REVIEW-1201: Review Context Provider

**Derived from**: record | **Area**: REVIEW

Build the LLM context for one target and report the spec IDs and files it read

### Acceptance Criteria

- **REVIEW-1201-01**: build() may be sync or async and returns body, inputs, and optional files [test]
- **REVIEW-1201-02**: The built-in relations provider reuses the impact traversal over the same reference graph, with configurable depth, relation types, and edge filter, in a stable order [test]

---

## REVIEW-1202: Review Packet Hash

**Derived from**: record | **Area**: REVIEW

Hash the packet from check id, prompt, output JSON Schema, context body, file contents, and verifier prompt, excluding the model

### Acceptance Criteria

- **REVIEW-1202-01**: Identical specs and config produce identical hashes across OS, time, and concurrency [test]
- **REVIEW-1202-02**: --show-packet prints the packet without calling the LLM [test]
- **REVIEW-1202-03**: The judge signature (adapter, model, verifier model) is recorded separately from the packet hash [test]

---

## REVIEW-1203: Review Judge Execution

**Derived from**: record | **Area**: REVIEW

Run each packet through @aaac/runtime runTask with a read-only reviewer agent, no tools, and the check's output schema

### Acceptance Criteria

- **REVIEW-1203-01**: The adapter is created with tools [] and an empty temporary cwd [test]
- **REVIEW-1203-02**: Schema mismatches get one follow-up correction; persistent mismatches are reported as failures [test]
- **REVIEW-1203-03**: On usage-limit or rate-limit responses, no new calls start and completed records are kept [test]
- **REVIEW-1203-04**: Token usage from TaskRunResult, including input read from and written to the prompt cache, is stored in the record [test]
- **REVIEW-1203-05**: Every judge call, and a short check call made before judging, has a time limit (review.timeoutSeconds, default 600); a judge that does not answer is stopped with its process and reported as an adapter error (exit 12), and records already written are kept [test]
- **REVIEW-1203-06**: On an Apple silicon Mac with an x64 Node.js, review stops before judging with the reason and the fix, unless review.claudeExecutable is set; --dry-run, --show-packet and --emit are not stopped [test]
- **REVIEW-1203-07**: review.claudeExecutable sets the Claude Code executable the claude adapter runs [test]

---

## REVIEW-1204: Review Credential Policy

**Derived from**: record | **Area**: REVIEW

Classify adapter credentials before calling the LLM, skip the run when no credentials are available, and optionally refuse API-key billing

### Rationale

CI and other environments without credentials must not fail on review, while local runs must not silently fall back to unintended API-key billing

### Acceptance Criteria

- **REVIEW-1204-01**: With CI set and no credential variables, review exits 0 without touching records and reports the skip [test]
- **REVIEW-1204-02**: --require-judge turns an unavailable judge into exit code 14 [test]
- **REVIEW-1204-03**: With allowApiKey false and an API key present, review exits 13 without calling the LLM [test]
- **REVIEW-1204-04**: Rejected credentials (such as an expired login) are found by the check call before judging and handled like missing credentials (exit 0, or 14 with --require-judge), with how to log in again; a rejection while judging is an adapter error that also says how to log in again [test]

---

## REVIEW-1205: Review Output Schema

**Derived from**: record | **Area**: REVIEW

Provide a common finding shape (code, severity, message, subject, location, evidence, suggestion) owned by speckeeper, let projects add fields only through defineReviewOutput, and treat unknown IDs or quotes not found in the packet as a schema mismatch

### Acceptance Criteria

- **REVIEW-1205-01**: Severity uses the lint scale (error, warning, info) [test]
- **REVIEW-1205-02**: Unknown spec IDs in subject or evidence are handled as a schema mismatch (one follow-up, then target failure) [test]
- **REVIEW-1205-03**: A location.quote not contained in the packet context after whitespace normalization is handled as a schema mismatch [test]

---

## REVIEW-1206: Incremental Review Selection

**Derived from**: record | **Area**: REVIEW

Judge only targets whose record is missing or stale (packet hash changed, or judge signature changed under judgeChange stale) using the same staleness function as the gate; support --force, --check, --target, and --dry-run

### Acceptance Criteria

- **REVIEW-1206-01**: An unchanged target is skipped without calling the LLM [test]
- **REVIEW-1206-02**: --dry-run lists targets to run and to skip with the changed inputs as reasons, and estimates token usage from previous records (cached input included); a check without records is estimated from the packet text by character kind and the output says so [test]
- **REVIEW-1206-03**: --max-targets caps one run in a stable order so that split runs never judge a target twice [test]

---

## REVIEW-1207: Review Verifier

**Derived from**: record | **Area**: REVIEW

Optionally re-check each finding in a separate call and mark false positives without deleting them

### Acceptance Criteria

- **REVIEW-1207-01**: Findings judged false_positive keep their text and carry status false_positive and the verifier rationale [test]

---

## REVIEW-1208: Judgment Record Store

**Derived from**: record | **Area**: REVIEW

Store one deterministic YAML record per check and target, and carry finding status across re-judgments

### Acceptance Criteria

- **REVIEW-1208-01**: Records are written with stable key order and sorting [test]
- **REVIEW-1208-02**: speckeeper computes each finding's fingerprint from check, target, code, subject (or normalized quote), and sorted evidence, never from message [test]
- **REVIEW-1208-03**: dismissed requires statusNote [test]
- **REVIEW-1208-04**: Records store per-input hashes (prompt, schema, each spec, each file) used only to explain staleness [test]
- **REVIEW-1208-05**: Status carries over only for one-to-one fingerprint matches; other findings become open [test]

---

## REVIEW-1209: Review Gate in Lint

**Derived from**: record | **Area**: REVIEW

Add REVIEW-001 (missing or stale record), REVIEW-002 (open blocking finding), REVIEW-003 (orphaned record), and REVIEW-004 (judge change) to the common lint items when review is configured

### Acceptance Criteria

- **REVIEW-1209-01**: lint evaluates the gate without network access or LLM credentials [test]
- **REVIEW-1209-02**: Gate severities are configurable as error, warning, or off [test]
- **REVIEW-1209-03**: REVIEW-003 warns on records whose check or target no longer exists; review --prune removes them [test]
- **REVIEW-1209-04**: gate.judgeChange ignore, warning, and stale respectively skip, report REVIEW-004 for, and mark stale records whose judge signature differs from the configured one; review uses the same staleness function [test]

---

## REVIEW-1210: Manual Review Emit and Ingest

**Derived from**: record | **Area**: REVIEW

Emit packets for external judging and ingest schema-valid results whose packet hash still matches

### Acceptance Criteria

- **REVIEW-1210-01**: ingest rejects results whose packet hash differs from the current one; --emit and ingest take a directory relative to the project root, or an absolute one as is [test]

---

## LLM-1211: Single LLM Runtime

**Derived from**: record | **Area**: LLM

Run all LLM features through @aaac/runtime and declare it and the Claude Agent SDK as optional peerDependencies

### Rationale

agent-contracts-runtime is deprecated in favor of @aaac/runtime; two runtimes would split adapter, retry, and credential handling

### Acceptance Criteria

- **LLM-1211-01**: LLM-1100 to LLM-1103 commands execute via @aaac/runtime executeTask [test]
- **LLM-1211-02**: package.json declares @aaac/runtime as an optional peer dependency [inspection]

---

## REVIEW-1212: Review Rebaseline

**Derived from**: record | **Area**: REVIEW

Accept stale records as current without calling the LLM, keeping findings and recording the reason

### Rationale

A change to a widely shared input (prompt wording, a commonly included spec) otherwise forces every target to be judged again even when the change cannot affect the verdict

### Acceptance Criteria

- **REVIEW-1212-01**: rebaseline updates packetHash and inputHashes, keeps findings and status, and appends from, to, changedInputs, reason, at, gitHead, and gitDirty without any personal identity [test]
- **REVIEW-1212-02**: rebaseline requires --reason and skips targets that have no record [test]

---

## REVIEW-1213: Review Rules

**Derived from**: record | **Area**: REVIEW

Declare the points a review check judges as rules (code, severity, description); with rules, findings use only declared codes and take their rule's severity

### Rationale

A point written only in the prompt cannot bind the judge; a code outside it is recorded, and the judge's choice of severity makes the blocking gate depend on the judgment

### Acceptance Criteria

- **REVIEW-1213-01**: A check declares rules with a code, severity, and description; the packet lists them and its hash covers them; empty rules, malformed rules, and a code declared twice are configuration errors [test]
- **REVIEW-1213-02**: With rules, a finding code that is not a declared rule code is a schema mismatch [test]
- **REVIEW-1213-03**: With rules, the judge gives no severity and every finding is recorded with its rule's severity, including results taken in with review ingest [test]
- **REVIEW-1213-04**: A check without rules keeps the common output, where the judge chooses the code and the severity [test]

---

## SSOT-1300: SSOT Contracts Engine

**Derived from**: record | **Area**: SSOT

Validate, generate, resolve and trace the impact of SSOT Contracts (Contracts, Instances and ssot.config.yaml) read at run time, from the CLI and as a library

### Rationale

The users of the ssot-contracts CLI and library move to speckeeper, which receives the engine that reads the DSL of SSOT Contracts at run time

### Acceptance Criteria

- **SSOT-1300-01**: speckeeper ssot resolve, validate, generate and impact give the stdout, stderr, exit code and written files of the ssot-contracts commands of the same name [test]
- **SSOT-1300-02**: speckeeper/ssot exports the engine functions with the sources and ResolveError of the same engine [test]

---

## PERFORMANCE-001: Command Execution Time

**Derived from**: record | **Area**: PERFORMANCE

lint/build/drift within 1 minute for typical requirement scale (~500 items), check within 2 minutes (depends on file count)

### Acceptance Criteria

- **PERFORMANCE-001-01**: lint/build/drift within 60 seconds for 500 requirements scale [test]
- **PERFORMANCE-001-02**: check within 120 seconds for 1000 files scale [test]
- **PERFORMANCE-001-03**: build within 5 seconds for 1000 requirements, 100 entities, 50 screens [test]

---

## PORTABILITY-002: Node.js Compatibility

**Derived from**: record | **Area**: PORTABILITY

Works on Node.js (LTS)

### Acceptance Criteria

- **PORTABILITY-002-01**: Verified on Node.js 22 LTS [test]
- **PORTABILITY-002-02**: Verified on Node.js 24 LTS [test]

---

## PORTABILITY-003: Multi-OS Support

**Derived from**: record | **Area**: PORTABILITY

Avoid OS dependencies and work on Linux/macOS

### Acceptance Criteria

- **PORTABILITY-003-01**: Verified on Linux (Ubuntu) [test]
- **PORTABILITY-003-02**: Verified on macOS [test]
- **PORTABILITY-003-04**: Eliminate OS-dependent code such as path separators [review]

---

## EXTENSIBILITY-004: User-defined Models

**Derived from**: record | **Area**: EXTENSIBILITY

Users can define custom models by inheriting from Model base class

### Acceptance Criteria

- **EXTENSIBILITY-004-01**: Can define new models by inheriting from Model base class [test]
- **EXTENSIBILITY-004-02**: Can define model-specific schema, lint rules, and renderers [test]
- **EXTENSIBILITY-004-03**: Models registered in speckeeper.config.ts become targets of lint/build/check [test]

---

## EXTENSIBILITY-005: Input Format Diversity

**Derived from**: record | **Area**: EXTENSIBILITY

Allow YAML/JSON input to lower participation barriers for non-developers

### Acceptance Criteria

- **EXTENSIBILITY-005-01**: Support TypeScript DSL input [test]
- **EXTENSIBILITY-005-02**: Support YAML format input [demo]
- **EXTENSIBILITY-005-03**: Support JSON format input [demo]

---

## EXTENSIBILITY-006: Rule Extensibility

**Derived from**: record | **Area**: EXTENSIBILITY

Allow adding lint and check rules via plugin mechanism

### Acceptance Criteria

- **EXTENSIBILITY-006-01**: Custom lint rules can be added [demo]
- **EXTENSIBILITY-006-02**: Custom check rules (external SSOT verification) can be added [demo]
- **EXTENSIBILITY-006-03**: Rules are defined under Model._models/ [review]

---

## TRANSPARENCY-007: Error Message Clarity

**Derived from**: record | **Area**: TRANSPARENCY

Output errors showing requirement ID, file, and field name, providing messages that clearly show "why it failed"

### Acceptance Criteria

- **TRANSPARENCY-007-01**: Errors include requirement ID/specification ID [test]
- **TRANSPARENCY-007-02**: Errors include file path and line number (when possible) [test]
- **TRANSPARENCY-007-03**: Errors include problematic field name [test]
- **TRANSPARENCY-007-04**: Provide hints for fixes [review]

---

## COMPATIBILITY-008: TypeScript Compatibility

**Derived from**: record | **Area**: COMPATIBILITY

Type checking passes on TypeScript 5.0+

### Acceptance Criteria

- **COMPATIBILITY-008-01**: Compiles successfully on TypeScript 5.0 [test]
- **COMPATIBILITY-008-02**: No type errors in strict mode [test]

---

## COMPATIBILITY-009: ESM Support

**Derived from**: record | **Area**: COMPATIBILITY

Provided in ES Modules format

### Acceptance Criteria

- **COMPATIBILITY-009-01**: Can be imported via import statement [test]
- **COMPATIBILITY-009-02**: Tree-shaking works [inspection]

---

## DEPLOYABILITY-010: npm Distribution

**Derived from**: record | **Area**: DEPLOYABILITY

Can be distributed as npm package

### Acceptance Criteria

- **DEPLOYABILITY-010-01**: Can publish package via npm publish [demo]
- **DEPLOYABILITY-010-02**: Can install via npm install speckeeper [demo]

---

## TESTABILITY-011: CLI Test Infrastructure

**Derived from**: record | **Area**: TESTABILITY

All CLI commands have comprehensive test coverage with traceability to specifications

### Acceptance Criteria

- **TESTABILITY-011-01**: All child requirements (TESTABILITY-012~TESTABILITY-015) are satisfied [review]

---

## TESTABILITY-012: CLI Command Test Coverage

**Derived from**: record | **Area**: TESTABILITY

Each CLI command (lint, check, build, impact, drift, new) has a corresponding test file in test/cli/ with requirement ID references

### Rationale

To prevent regression bugs in CLI commands that directly affect all users and CI pipelines

### Acceptance Criteria

- **TESTABILITY-012-01**: Test files exist in test/cli/ for each CLI command (lint, check, build, impact, drift, new) [test]
- **TESTABILITY-012-02**: describe/it block names contain corresponding requirement IDs (FR-xxx) [test]
- **TESTABILITY-012-03**: CLI module statement coverage reaches 60% or above (from 0%) [test]

---

## TESTABILITY-013: Test-Specification Traceability

**Derived from**: record | **Area**: TESTABILITY

TestRef definitions in design/test-refs.yaml provide bidirectional traceability between tests and specifications

### Rationale

To ensure all acceptance criteria are covered by test cases and maintain spec-test traceability

### Acceptance Criteria

- **TESTABILITY-013-01**: TestRef definitions (TEST-020~025) exist in design/test-refs.yaml for each CLI test file [test]
- **TESTABILITY-013-02**: TestRefs are linked to corresponding command IDs via implementsCommand [test]
- **TESTABILITY-013-03**: speckeeper check succeeds for all TestRefs [test]
- **TESTABILITY-013-04**: speckeeper check --coverage achieves 100% for target acceptance criteria [test]

---

## TESTABILITY-014: CLI Definition-Implementation Consistency

**Derived from**: record | **Area**: TESTABILITY

CLI command definitions in design/cli-commands.yaml match cli-contract.yaml and generated code in src/generated/

### Rationale

To ensure specification, DSL contract, and generated implementation stay synchronized

### Acceptance Criteria

- **TESTABILITY-014-01**: All command definitions in design/cli-commands.yaml match cli-contract.yaml and generated code (parameters, subcommands, exit codes) [test]
- **TESTABILITY-014-02**: The CLI rejects an option or argument value outside the values cli-contract.yaml declares for it (enum, integer, minimum) before the command runs, and ends with the contract's input-error exit (2 where the command declares it, 1 otherwise) [test]

---

## TESTABILITY-015: CLI Backward Compatibility

**Derived from**: record | **Area**: TESTABILITY

Existing public APIs and CLI behavior are not changed by test additions

### Rationale

To ensure test strengthening does not introduce regressions

### Acceptance Criteria

- **TESTABILITY-015-01**: All existing tests continue to pass (no regression) [test]
- **TESTABILITY-015-02**: No changes to existing public API or CLI behavior [review]

---

## RELIABILITY-016: Lint Without Network or LLM Credentials

**Derived from**: record | **Area**: RELIABILITY

lint uses no network access and no LLM credentials, including the review gate

### Rationale

The review gate runs in CI, where LLM credentials are not expected

### Acceptance Criteria

- **RELIABILITY-016-01**: lint evaluates REVIEW-001 to REVIEW-004 from records and packets only, with credential variables unset [test]

---

## RELIABILITY-017: Deterministic Review Packets

**Derived from**: record | **Area**: RELIABILITY

Packets built from the same specs and config hash identically regardless of OS, time, and concurrency

### Rationale

A record is current only while its packet hash matches; a hash that varied by environment would make records stale for no reason

### Acceptance Criteria

- **RELIABILITY-017-01**: Building a packet twice, in a different order, and from CRLF prompt files gives the same hash [test]

---

## TECHNICAL-001: Minimize External Dependencies

**Derived from**: record | **Area**: TECHNICAL

Limit external dependencies to stable libraries like Zod, Commander, Chalk

### Acceptance Criteria

- **TECHNICAL-001-01**: Keep dependency package count under 20 [inspection]
- **TECHNICAL-001-02**: Use only packages with stable major versions [review]

---

## USABILITY-002: Zero-config Startup

**Derived from**: record | **Area**: USABILITY

Basic functionality works without config file

### Acceptance Criteria

- **USABILITY-002-01**: build/lint/drift works without speckeeper.config.ts [test]
- **USABILITY-002-02**: Default settings cover typical use cases [review]

---

## SCOPE-003: No Implementation Code Generation

**Derived from**: record | **Area**: SCOPE

speckeeper does not generate implementation code. API contracts and DB connection code are handled by external tools

### Acceptance Criteria

- **SCOPE-003-01**: speckeeper does not generate or modify code under src/ [review]
- **SCOPE-003-02**: API contracts (TypeScript types, routes, clients) generated by external tools from OpenAPI [review]
- **SCOPE-003-03**: DB connections (Entity types, repositories) generated by ORM/DDL tools from DDL/schema [review]
- **SCOPE-003-04**: speckeeper only handles requirement definition and external SSOT consistency checks [review]

---

## SCOPE-004: Respect External SSOT

**Derived from**: record | **Area**: SCOPE

Treat API specs, DB definitions, IaC definitions as external SSOT, speckeeper only references and verifies

### Acceptance Criteria

- **SCOPE-004-01**: Do not directly generate or modify OpenAPI files [review]
- **SCOPE-004-02**: Do not directly generate or modify DDL/Prisma schemas [review]
- **SCOPE-004-03**: Do not directly generate or modify CloudFormation/Terraform [review]
- **SCOPE-004-04**: Principle is to fix speckeeper side when consistency check fails [review]