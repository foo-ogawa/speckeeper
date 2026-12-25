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
| TYPE-1 | 要求の型は決めた人の記録の根拠と確認の状態を必須にする | TYPE |
| TYPE-2 | 設計は要求と別の型で、出どころと、出どころに応じた結び先を必須にする | TYPE |
| TYPE-3 | 設計と細かい決めの関係は、参照先の型を固定する | TYPE |
| TYPE-4 | 設計・細かい決めの依存の輪を失敗にする | TYPE |
| TYPE-5 | 要素どうしの関係は、種別が許すレベルと向きに従う | TYPE |
| TYPE-6 | 要求どうしの関係を、種別ごとの欄で持って読む | TYPE |
| TYPE-7 | 関係の 2 つの形の食い違いを失敗にする | TYPE |
| TYPE-8 | 説明は、説明してよい種類の項目だけを説明の対象にとる | TYPE |
| TYPE-9 | 設計と細かい決めは、約束を実現する言語を必須にする | TYPE |
| TRACE-1 | check は speckeeper の設定の ssot から SSOT の Instance を ID 付きで読む | TRACE |
| TRACE-2 | 2 件の項目が持つ ID を失敗にする | TRACE |
| TRACE-3 | 断片の直前の行のコメントの @implements と @verifies を ID の一覧として読む | TRACE |
| TRACE-4 | 読まれない形のコメントに書いた注釈を失敗にする | TRACE |
| TRACE-5 | SSOT に無い ID を指す注釈を失敗にする | TRACE |
| TRACE-6 | 試験の @verifies が、試験してよい種類でない項目を指すと失敗にする | TRACE |
| TRACE-7 | 注釈の一覧の、ID として読めない語を失敗にする | TRACE |
| TRACE-8 | 実装の断片のうち @implements の無い物を失敗にする | TRACE |
| TRACE-9 | 試験の断片のうち @verifies の無い物を失敗にする | TRACE |
| TRACE-10 | requireRequirementTrace で、要求に届かない実装の断片を失敗にする | TRACE |
| TRACE-11 | どの役の glob にも入らない、git で管理している file を失敗にする | TRACE |
| TRACE-12 | 宣言の単位の無い file は、頭のコメントの @implements で結ぶ | TRACE |
| TRACE-13 | 生成物として断片の検査から外す file は、生成物である事を確かめる | TRACE |
| TRACE-14 | 設定の by が指す ID は SSOT の Instance に在る | TRACE |
| TRACE-15 | 実装の断片を、届く先ごとに、断片 1 つずつ file と行で一覧にする | TRACE |
| TRACE-16 | 要求を、確認・根拠・設計の有無の状態ごとに数える | TRACE |
| TRACE-17 | SSOT の照合の結果は、終了コードで成否を返す | TRACE |
| FRAG-1 | file の言語を、拡張子と `#!` の行で決める | FRAG |
| FRAG-2 | ソースを宣言・メソッド・文・試験の断片に分け、直前のコメントを断片に付ける | FRAG |
| FRAG-3 | TypeScript と JavaScript の断片を、TypeScript の compiler API で読む | FRAG |
| FRAG-4 | Go の断片を読む | FRAG |
| FRAG-5 | Rust の断片を読む | FRAG |
| FRAG-6 | シェルの断片を読む | FRAG |
| FRAG-7 | Python の断片を読む | FRAG |
| FRAG-8 | PHP の断片を読む | FRAG |
| FRAG-9 | Swift の断片を読む | FRAG |
| FRAG-10 | C の断片を読む | FRAG |
| COVER-1 | 設計と細かい決めは、掛かる言語ごとに実装の断片と試験を持つ | COVER |
| COVER-2 | 要求は、それを満たす設計を通して、言語ごとに実装と試験を持つ | COVER |
| COVER-3 | 試験で確かめる受け入れ条件は、試験を持つ | COVER |
| COVER-4 | results の形では、結果が全部成功した試験だけを数える | COVER |
| COVER-5 | 試験の結果を、試験の断片に結ぶ | COVER |
| COVER-6 | 他の言語のコードを生成する glob の断片と生成物を、生成先の言語に数える | COVER |
| COVER-7 | 試験の @verifies の括弧の言語で、試験を数える言語を指定する | COVER |
| COVER-8 | カバレッジの数を、言語ごとに、満たした数と全体の数と未達の ID で出す | COVER |
| COVER-9 | 要求の実装と試験を、要求を満たす設計を通して数える | COVER |
| VALUE-1 | 同じ対象の同じ性質に、重なる範囲で違う値を書いた 2 件を失敗にする | VALUE |
| VALUE-2 | 設計に書いたエラーの名前を、その設計を実装する断片に求める | VALUE |
| DOCS-1 | embedoc の部品 ssot_text で、SSOT の項目の文を md に差し込む | DOCS |
| DOCS-2 | ssot_text の印が SSOT と合わない場合は embedoc の build を失敗にする | DOCS |
| DOCS-3 | embedoc の差し込みの印の外の文を失敗にする | DOCS |
| DOCS-4 | 機械が読む md と生成物の md を、印の外の文の検査から外す | DOCS |
| DOCS-5 | 差し込みの印は、embedoc と同じ規則で読む | DOCS |
| REVIEW-1214 | review の文脈 ssot-trace は、項目と、それに結ばれた断片と試験の本文を渡す | REVIEW |
| REVIEW-1215 | ssot-trace の review の記録は、項目・断片・試験の本文が変わると古くなる | REVIEW |
| REVIEW-1216 | 不一致の解消に要る見直しの記録を、要求の変更とコードの変更で別にする | REVIEW |
| TYPE-10 | 互いに排他と宣言した項目が同時に有効である事を失敗にする | TYPE |
| VALUE-3 | ソースコードと SSOT の矛盾に、項目の値・エラーの名前とコードの食い違いを含める | VALUE |
| ROLE-1 | 役割をエージェントに割り当てる仕組みは、役割ごとの依頼の形と結果の受け渡しの形を持つ | ROLE |
| DOCS-6 | API の説明を、型情報とコメントから機械的に生成して差し込む | DOCS |
| DOCS-7 | 文書の例のコードを、試験の file の区間から差し込む | DOCS |
| TRACE-18 | 試験の file の補助は、同じ file の試験が確かめる ID に結ぶ | TRACE |
| TRACE-19 | 実装の断片の @implements は、設計・細かい決め・要求を指せる | TRACE |
| TYPE-11 | 型が宣言していない欄を失敗にする | TYPE |
| COVER-10 | 受け入れ条件の網羅を、失敗にするか数えるだけにするかを設定で選ぶ | COVER |
| DOCS-8 | md の実装の印を、その md が実装する ID として読む | DOCS |
| CONFIG-1 | 設定の知らない欄を、読む時に失敗にする | CONFIG |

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
| SCOPE-005 | DO-178C・LOBSTER と同じ水準の追跡と検証は、規格への適合を表さない | SCOPE |

---

## COMMON-100: Common Requirements (All Models)

**Derived from**: implementation | **Area**: COMMON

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

**Derived from**: implementation | **Area**: BUILD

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

**Derived from**: implementation | **Area**: BUILD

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

**Derived from**: implementation | **Area**: CHECK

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

**Derived from**: implementation | **Area**: IMPACT

implements and verifiedBy relations have edge-type-specific schemas (ImplementsRelationSchema, VerifiedByRelationSchema) with additional properties beyond target ID

### Rationale

To define structured relation data (path, target type, etc.) per edge type instead of using generic relation schema

### Acceptance Criteria

- **IMPACT-703-01**: implements and verifiedBy have edge-type-specific schemas with additional properties (path, target type, etc.) [test]
- **IMPACT-703-02**: Scaffold generates checker binding guidance comments when implements/verifiedBy edges are detected [test]
- **IMPACT-703-03**: Edge-type-specific relation schemas are provided by core; no manual definition needed in model definitions [test]

---

## EXPORT-800: Artifact Export (optional)

**Derived from**: implementation | **Area**: EXPORT

Output aggregated JSON for machine processing

### Acceptance Criteria

- **EXPORT-800-01**: Can output aggregated JSON for machine processing (specs/index.json) [test]
- **EXPORT-800-02**: Can be used for future tool integration (dashboards, requirement lists, progress visualization) [review]

---

## CHECK-1000: External Checker Implementation

**Derived from**: record | **Area**: CHECK

speckeeper check validates the specs against OpenAPI and DDL files through the global scan of the sources declared in speckeeper.config.ts (the openapi and ddl scanners) and the deepValidation of the models, which replaced the per-model checker factories

### Acceptance Criteria

- **CHECK-1000-01**: All child requirements (CHECK-1001~CHECK-1019) are satisfied [review]

---

## CHECK-1001: OpenAPI YAML/JSON Parsing

**Derived from**: record | **Area**: CHECK

The openapi scanner reads a source file whose name ends with .json as JSON and any other source file as YAML

### Acceptance Criteria

- **CHECK-1001-01**: YAML format OpenAPI files are parsed successfully [test]
- **CHECK-1001-02**: JSON format OpenAPI files are parsed successfully [test]

---

## CHECK-1002: OpenAPI Spec ID Verification

**Derived from**: record | **Area**: CHECK

The openapi scanner finds a spec ID by operationId, path segment, schema name and x-spec-id

### Acceptance Criteria

- **CHECK-1002-01**: Spec ID found via operationId [test]
- **CHECK-1002-02**: Spec ID found via exact path segment match [test]
- **CHECK-1002-03**: Spec ID found via schema name [test]
- **CHECK-1002-04**: Spec ID found via x-spec-id extension [test]

---

## CHECK-1003: OpenAPI Missing Spec ID Warning

**Derived from**: record | **Area**: CHECK

check warns that a spec ID is not found in any configured source for each spec ID that no source holds and that transitive coverage does not cover; the warning alone does not fail the run

### Acceptance Criteria

- **CHECK-1003-01**: Warning reported when spec ID is not found [test]

---

## CHECK-1004: OpenAPI Method Check

**Derived from**: record | **Area**: CHECK

With the deepValidation of its model, an openapi match is checked for the HTTP method that the mapper names; a path that has other methods only is warned as a method mismatch

### Acceptance Criteria

- **CHECK-1004-01**: Method check is opt-in via mapper config [test]
- **CHECK-1004-02**: Warning reported for method mismatch [test]

---

## CHECK-1005: OpenAPI Parameter/Response Check

**Derived from**: record | **Area**: CHECK

With the deepValidation of its model, an openapi match is checked for the parameter names and the response property names and types that the mapper names; types are compared by containment

### Acceptance Criteria

- **CHECK-1005-01**: Parameter check is opt-in via mapper config [test]
- **CHECK-1005-02**: Response property check is opt-in via mapper config [test]
- **CHECK-1005-03**: Type containment is used for type comparison [test]

---

## CHECK-1006: OpenAPI Mismatch Warnings

**Derived from**: record | **Area**: CHECK

The deep validation of an openapi match warns for a missing or other HTTP method, a missing parameter, a missing response property and a type that does not contain the type of the spec

### Acceptance Criteria

- **CHECK-1006-01**: Warning for missing/wrong HTTP method [test]
- **CHECK-1006-02**: Warning for missing request parameter [test]
- **CHECK-1006-03**: Warning for missing response property [test]
- **CHECK-1006-04**: Warning for type mismatch [test]

---

## CHECK-1007: OpenAPI File Not Found Error

**Derived from**: record | **Area**: CHECK

A pattern of the paths of a source that matches no file is an error of check (Source file not found)

### Acceptance Criteria

- **CHECK-1007-01**: Error reported with missing file path [test]

---

## CHECK-1008: OpenAPI Parse Failure Error

**Derived from**: record | **Area**: CHECK

An openapi source file that cannot be parsed or holds no document is an error of check (Failed to load)

### Acceptance Criteria

- **CHECK-1008-01**: Error reported for invalid YAML [test]
- **CHECK-1008-02**: Error reported for empty file [test]

---

## CHECK-1009: SQL DDL Parsing

**Derived from**: record | **Area**: CHECK

The ddl scanner parses DDL with node-sql-parser and extracts the tables with their columns and column types

### Acceptance Criteria

- **CHECK-1009-01**: DDL parsed with node-sql-parser [test]
- **CHECK-1009-02**: Table names, column names, and column types extracted [test]

---

## CHECK-1010: SQL Table Existence Check

**Derived from**: record | **Area**: CHECK

The ddl scanner finds a spec ID (or its lookup key) as a table name, case-insensitive and with the schema prefix stripped

### Acceptance Criteria

- **CHECK-1010-01**: Warning when referenced table is missing [test]

---

## CHECK-1011: SQL Column Existence Check

**Derived from**: record | **Area**: CHECK

With the deepValidation of its model, a ddl match is checked for the columns that the mapper names; a missing column is warned

### Acceptance Criteria

- **CHECK-1011-01**: Warning when referenced column is missing [test]
- **CHECK-1011-02**: Column check skipped when table is missing [test]

---

## CHECK-1012: SQL Type Consistency Check

**Derived from**: record | **Area**: CHECK

With the deepValidation of its model and checkTypes, a column type is checked by containment

### Acceptance Criteria

- **CHECK-1012-01**: Type check is opt-in via checkTypes config [test]
- **CHECK-1012-02**: Wider DDL type accepted (SMALLINT→INT OK) [test]
- **CHECK-1012-03**: Narrower DDL type produces warning (INT→SMALLINT NG) [test]

---

## CHECK-1013: SQL Checker Warnings

**Derived from**: record | **Area**: CHECK

A table that no ddl source holds is warned as a spec ID not found in any configured source; with the deepValidation of its model, a missing column and a column type that does not contain the type of the spec are warned

### Acceptance Criteria

- **CHECK-1013-01**: Warning for missing table [test]
- **CHECK-1013-02**: Warning for missing column [test]
- **CHECK-1013-03**: Warning for type mismatch [test]

---

## CHECK-1014: SQL File Not Found Error

**Derived from**: record | **Area**: CHECK

A pattern of the paths of a ddl source that matches no file is an error of check (Source file not found), as for every source

### Acceptance Criteria

- **CHECK-1014-01**: Error reported with missing file path [test]

---

## CHECK-1015: SQL Parse Failure Graceful Degradation

**Derived from**: record | **Area**: CHECK

When node-sql-parser rejects a DDL file, the ddl scanner extracts the tables with a regular expression and warns that it fell back

### Acceptance Criteria

- **CHECK-1015-01**: Regex fallback used when parser fails [test]
- **CHECK-1015-02**: Warning emitted for parse fallback [test]

---

## CHECK-1016: Checker Pattern Consistency

**Derived from**: record | **Area**: CHECK

The global scan treats every source the same way: it lists the files of the paths, loads each file and lets the scanner of the source type find the spec IDs

### Acceptance Criteria

- **CHECK-1016-01**: OpenAPI checker follows file→parse→verify pattern [test]
- **CHECK-1016-02**: SQL checker follows file→parse→verify pattern [test]

---

## CHECK-1017: Source Path Fallback

**Derived from**: implementation | **Area**: CHECK

The source path of a spec is the path that the sourcePath of the externalChecker of its model returns; a model whose specs carry no path returns a fixed path of its own

### Acceptance Criteria

- **CHECK-1017-01**: Config sourcePath used when provided [test]
- **CHECK-1017-02**: Default path used when no config [test]

---

## CHECK-1018: Minimal New Dependencies

**Derived from**: implementation | **Area**: CHECK

node-sql-parser, which parses DDL, is a devDependency bundled into the build output, not a runtime dependency

### Acceptance Criteria

- **CHECK-1018-01**: node-sql-parser is in devDependencies and not in dependencies [review]

---

## CHECK-1019: Checker Documentation Accuracy

**Derived from**: record | **Area**: CHECK

The README describes the sources of the global scan, the built-in scanners and their deep validation, and scaffold-mermaid-spec.md describes the entries under sources that the checker binding comments point to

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

**Derived from**: implementation | **Area**: LLM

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

**Derived from**: implementation | **Area**: PERFORMANCE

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

**Derived from**: implementation | **Area**: PORTABILITY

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

**Derived from**: implementation | **Area**: TRANSPARENCY

lint prints each issue with the ID of its spec when it has one, its message and the ID of its rule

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

**Derived from**: implementation | **Area**: COMPATIBILITY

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

**Derived from**: implementation | **Area**: TESTABILITY

All CLI commands have comprehensive test coverage with traceability to specifications

### Acceptance Criteria

- **TESTABILITY-011-01**: All child requirements (TESTABILITY-012~TESTABILITY-015) are satisfied [review]

---

## TESTABILITY-012: CLI Command Test Coverage

**Derived from**: implementation | **Area**: TESTABILITY

Each CLI command (lint, check, build, impact, drift, new) has a corresponding test file in test/cli/ with requirement ID references

### Rationale

To prevent regression bugs in CLI commands that directly affect all users and CI pipelines

### Acceptance Criteria

- **TESTABILITY-012-01**: Test files exist in test/cli/ for each CLI command (lint, check, build, impact, drift, new) [test]
- **TESTABILITY-012-02**: describe/it block names contain corresponding requirement IDs (FR-xxx) [test]
- **TESTABILITY-012-03**: CLI module statement coverage reaches 60% or above (from 0%) [test]

---

## TESTABILITY-013: Test-Specification Traceability

**Derived from**: implementation | **Area**: TESTABILITY

The test references of ssot/instances/test-ref.yaml provide bidirectional traceability between tests and specifications

### Rationale

To ensure all acceptance criteria are covered by test cases and maintain spec-test traceability

### Acceptance Criteria

- **TESTABILITY-013-01**: TestRef definitions exist in ssot/instances/test-ref.yaml for each CLI test file [test]
- **TESTABILITY-013-02**: TestRefs are linked to corresponding command IDs via implementsCommand [test]
- **TESTABILITY-013-03**: speckeeper check succeeds for all TestRefs [test]
- **TESTABILITY-013-04**: speckeeper check --coverage achieves 100% for target acceptance criteria [test]

---

## TESTABILITY-014: CLI Definition-Implementation Consistency

**Derived from**: implementation | **Area**: TESTABILITY

CLI command definitions in ssot/instances/cli-command.yaml match cli-contract.yaml and generated code in src/generated/

### Rationale

To ensure specification, DSL contract, and generated implementation stay synchronized

### Acceptance Criteria

- **TESTABILITY-014-01**: All command definitions in ssot/instances/cli-command.yaml match cli-contract.yaml and generated code (parameters, subcommands, exit codes) [test]
- **TESTABILITY-014-02**: The CLI rejects an option or argument value outside the values cli-contract.yaml declares for it (enum, integer, minimum) before the command runs, and ends with the contract's input-error exit (2 where the command declares it, 1 otherwise) [test]

---

## TESTABILITY-015: CLI Backward Compatibility

**Derived from**: implementation | **Area**: TESTABILITY

Existing public APIs and CLI behavior are not changed by test additions

### Rationale

To ensure test strengthening does not introduce regressions

### Acceptance Criteria

- **TESTABILITY-015-01**: All existing tests continue to pass (no regression) [test]
- **TESTABILITY-015-02**: No changes to existing public API or CLI behavior [review]

---

## RELIABILITY-016: Lint Without Network or LLM Credentials

**Derived from**: implementation | **Area**: RELIABILITY

lint uses no network access and no LLM credentials, including the review gate

### Rationale

The review gate runs in CI, where LLM credentials are not expected

### Acceptance Criteria

- **RELIABILITY-016-01**: lint evaluates REVIEW-001 to REVIEW-004 from records and packets only, with credential variables unset [test]

---

## RELIABILITY-017: Deterministic Review Packets

**Derived from**: implementation | **Area**: RELIABILITY

Packets built from the same specs and config hash identically regardless of OS, time, and concurrency

### Rationale

A record is current only while its packet hash matches; a hash that varied by environment would make records stale for no reason

### Acceptance Criteria

- **RELIABILITY-017-01**: Building a packet twice, in a different order, and from CRLF prompt files gives the same hash [test]

---

## TECHNICAL-001: Minimize External Dependencies

**Derived from**: implementation | **Area**: TECHNICAL

Limit the runtime dependencies to stable libraries (saxes, ssot-contracts, tsx, yaml, zod)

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

---

## TYPE-1: 要求の型は決めた人の記録の根拠と確認の状態を必須にする

**Derived from**: requirement | **Area**: TYPE

要求の型（機能要件・非機能要件・制約）は basis（根拠の一覧）と confirmation（unconfirmed・confirmed）を必須の欄に持ち、basis に kind が decision（決めた人の記録）の行が 1 件も無い要求を、不変条件 basisHasDecision で ssot-contracts validate の失敗にする。

### Acceptance Criteria

- **TYPE-1-01**: test/ssot/standard-contracts.test.ts の「the basis and the confirmation of a requirement」で、decision の行の無い basis・空の basis・record の行だけの basis を持つ要求が basisHasDecision の失敗になり、basis・confirmation の無い要求と列挙に無い confirmation が schema の失敗になり、decision の行を含む確認前の要求が成功する。 [test]

---

## TYPE-2: 設計は要求と別の型で、出どころと、出どころに応じた結び先を必須にする

**Derived from**: requirement | **Area**: TYPE

設計（speckeeper.design-item）は要求とは別の型で、derivedFrom（requirement・record・standard・implementation）・statement・appliesTo を必須の欄に持つ。derivedFrom が requirement の設計は satisfiesTargets に要求を 1 件以上持ち（不変条件 satisfiesWhenFromRequirement）、record の設計は basis に kind が record か decision の行を、standard の設計は kind が standard の行を持つ（不変条件 basisWhenFromRecordOrStandard）。

### Acceptance Criteria

- **TYPE-2-01**: test/ssot/standard-contracts.test.ts の「the shipped types of the trace」で、出どころごとの設計を持つ project が成功し、derivedFrom の無い設計・列挙に無い derivedFrom が schema の失敗に、satisfiesTargets の無い（または空の）requirement の設計が satisfiesWhenFromRequirement の失敗に、対応する basis の無い record・standard の設計が basisWhenFromRecordOrStandard の失敗になる。 [test]

---

## TYPE-3: 設計と細かい決めの関係は、参照先の型を固定する

**Derived from**: requirement | **Area**: TYPE

設計の satisfiesTargets は要求の系統（speckeeper.requirement を継承する型）の Instance だけを、細かい決め（speckeeper.decision）の refinesTargets は設計 1 件だけを参照先にとり、ほかの型の Instance・存在しない ID・2 件以上を指す関係を ssot-contracts validate の失敗にする。

### Acceptance Criteria

- **TYPE-3-01**: test/ssot/standard-contracts.test.ts の「the shipped types of the trace」で、用語・ユースケース・存在しない ID を満たす設計と、要求・細かい決め・説明を詳しくする細かい決めが relation の失敗に、2 件の設計を詳しくする細かい決めが schema の失敗になる。 [test]

---

## TYPE-4: 設計・細かい決めの依存の輪を失敗にする

**Derived from**: requirement | **Area**: TYPE

設計・細かい決め・説明の dependsOnTargets を推移的にたどって自分に戻る項目（自分自身への参照を含む）を、不変条件 dependsOnNoCycle で ssot-contracts validate の失敗にし、存在しない ID への依存を relation の失敗にする。

### Acceptance Criteria

- **TYPE-4-01**: test/ssot/standard-contracts.test.ts の「the shipped types of the trace」で、自分に依存する設計と、互いに依存する 2 件の設計が dependsOnNoCycle の失敗に、存在しない ID に依存する細かい決めが relation の失敗になる。 [test]

---

## TYPE-5: 要素どうしの関係は、種別が許すレベルと向きに従う

**Derived from**: requirement | **Area**: TYPE

要素（要求・ユースケース・用語ほか speckeeper.element を継承する型）どうしの関係（<種別>Targets）が、種別の許す対象のレベルと向きに従わない場合と、自分自身を指す場合を、不変条件 relationLevel で ssot-contracts validate の失敗にする。

### Acceptance Criteria

- **TYPE-5-01**: test/ssot/standard-contracts.test.ts の「the shipped Contracts stand alone」で、種別の許さないレベルの用語を includes で指す要求と、自分自身を uses で指す要求が relationLevel の失敗になる。 [test]

---

## TYPE-6: 要求どうしの関係を、種別ごとの欄で持って読む

**Derived from**: requirement | **Area**: TYPE

要素（要求を含む）は、ほかの要素との関係を種別（implements・satisfies・refines・verifies・verifiedBy・dependsOn・uses・includes・traces・relatedTo）ごとの <種別>Targets に書く。relationNotes（種別・対象・説明の注記）は、説明を添えたい関係にだけ書く任意の欄である。値の無い関係の欄は省けて、省いた場合と空の一覧の場合で、validate・check・impact が読む関係は同じになる。

### Acceptance Criteria

- **TYPE-6-01**: test/ssot/standard-contracts.test.ts の「the shipped Contracts stand alone」で、要求 FR-001 から要求 FR-002 への satisfies の関係を持つ project が成功する。 [test]
- **TYPE-6-02**: test/ssot/standard-contracts.test.ts の「a relation field with no value may be left out」で、値の無い関係の欄を省いた project と空の一覧で書いた project の validate の結果・check の ID と要求・impact の関係の図が一致し、書いた関係（存在しない ID への uses）は省いた場合も失敗になる。 [test]

---

## TYPE-7: 関係の 2 つの形の食い違いを失敗にする

**Derived from**: requirement | **Area**: TYPE

要素の relationNotes の行が、その種別の <種別>Targets に無い対象を指す場合と、知らない種別を持つ場合を、不変条件 relationNotesAgree で ssot-contracts validate の失敗にする。注記の無い関係は誤りにしない。

### Acceptance Criteria

- **TYPE-7-01**: test/ssot/standard-contracts.test.ts の「negative control: a note whose target is not in the <type>Targets of its type, and a note of an unknown type」で、Targets に無い対象を指す注記と知らない種別の注記が relationNotesAgree の失敗になり、「passes a relation written in <type>Targets only, without a note」で注記の無い関係が成功する。 [test]

---

## TYPE-8: 説明は、説明してよい種類の項目だけを説明の対象にとる

**Derived from**: requirement | **Area**: TYPE

説明（speckeeper.explanation）は text と describesTargets を持ち、要求・設計・細かい決め・外部の物・ユースケース・用語を説明の対象にとる。説明を説明する場合、存在しない ID を説明する場合（不変条件 describesKnownTargets）と、対象が無い場合（schema）を ssot-contracts validate の失敗にする。

### Acceptance Criteria

- **TYPE-8-01**: test/ssot/standard-contracts.test.ts の「the shipped types of the trace」と「an explanation describes every kind of item that it may name」で、要求・設計・細かい決め・外部の物・ユースケース・用語を説明する説明が成功し、説明を説明する説明と存在しない ID を説明する説明が describesKnownTargets の失敗に、対象の無い説明が schema の失敗になる。 [test]

---

## TYPE-9: 設計と細かい決めは、約束を実現する言語を必須にする

**Derived from**: requirement | **Area**: TYPE

設計と細かい決めは appliesTo.languages（約束を実現する言語・file・doc の 1 件以上の一覧）を必須の欄に持ち、appliesTo の無い項目、空の一覧、列挙に無い言語を ssot-contracts validate の失敗にする。言語ごとのカバレッジ（COVER-1）は、この一覧を母数にする。

### Acceptance Criteria

- **TYPE-9-01**: test/ssot/standard-contracts.test.ts の「the shipped types of the trace」で、appliesTo の無い設計、appliesTo.languages が空の設計、列挙に無い言語の設計、appliesTo の無い細かい決めが schema の失敗になり、file・doc・[ts, file] で実現する設計が成功する。 [test]

---

## TRACE-1: check は speckeeper の設定の ssot から SSOT の Instance を ID 付きで読む

**Derived from**: requirement | **Area**: TRACE

speckeeper check は、speckeeper の設定（speckeeper.config.yaml・TS・JS）に ssot の欄が在ると、ssot.config.yaml の binding の Instance を読み、各 Instance を ID・型・関係の欄とともに照合に使う。speckeeper.config.yaml と ssot.config.yaml だけ（モデルの定義なし）で動く。

### Acceptance Criteria

- **TRACE-1-01**: test/core/ssot-fragments-check.test.ts の「the well-formed project (only speckeeper.config.yaml)」で、speckeeper.config.yaml と ssot.config.yaml だけの project の check が失敗無しで終わり、SSOT の要求の状態（FR-002・FR-003 の ID）を要約に出す。 [test]

---

## TRACE-2: 2 件の項目が持つ ID を失敗にする

**Derived from**: requirement | **Area**: TRACE

ssot の欄が在る時、2 件の Instance（型が違っても）が同じ ID を持つ場合と、Instance の ID が受け入れ条件の ID と同じ場合に、check を失敗にし、その ID と、ID を持つ型と file を報告する。

### Acceptance Criteria

- **TRACE-2-01**: test/core/ssot-fragments-check.test.ts の「6. IDs that two items hold」で、型の違う 2 件の Instance の同じ ID と、受け入れ条件の ID を持つ Instance が、ID と型と file を挙げた失敗になる。 [test]

---

## TRACE-3: 断片の直前の行のコメントの @implements と @verifies を ID の一覧として読む

**Derived from**: requirement | **Area**: TRACE

ソースの断片の直前の行のコメント（`//`・`#`）に書いた `@implements <ID>…` と `@verifies <ID>…` を、空白かカンマで区切った ID の一覧として読み、断片と SSOT の項目の関係にする。一覧は次の注釈か文の終わりの句点で終わる。文書のコメントの中の文書の注釈（JSDoc の `@implements {型}` など）は注釈として読まない。

### Acceptance Criteria

- **TRACE-3-01**: test/core/fragments/index.test.ts の「the IDs of the fragments」で、断片の直前の行のコメントの ID が読まれ、文書のコメントとブロックのコメントの ID は別に返る。 [test]
- **TRACE-3-02**: test/core/ssot-annotations-settings.test.ts の「the list of an annotation」で、空白で並べた ID の全部が読まれ、次の注釈と文の終わりの句点で一覧が終わり、文書のコメントの中の文書の注釈は注釈として読まれない。 [test]

---

## TRACE-4: 読まれない形のコメントに書いた注釈を失敗にする

**Derived from**: requirement | **Area**: TRACE

文書のコメント（JSDoc・`///`・docstring・PHPDoc）とブロックのコメントに書いた `@implements`・`@verifies` は ID として読まず、行のコメントに書くよう、check を file と行を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-4-01**: test/core/ssot-fragments-check.test.ts の「fails for an annotation in a JSDoc comment, which is not read as the ID」で、JSDoc の中の注釈が file と行を挙げた失敗になる。 [test]

---

## TRACE-5: SSOT に無い ID を指す注釈を失敗にする

**Derived from**: requirement | **Area**: TRACE

断片の注釈と、file の頭のコメントの注釈が、SSOT の Instance と受け入れ条件のどれも持たない ID を指す場合に、check を失敗にし、その ID と file と行を、ID と場所ごとに 1 回報告する。

### Acceptance Criteria

- **TRACE-5-01**: test/core/ssot-fragments-check.test.ts の「2. IDs that the SSOT does not have, and IDs of a kind that the annotation may not name」で、知らない ID が file と行を挙げて 1 回だけ失敗になり、file の頭のコメントの知らない ID も失敗になる。 [test]
- **TRACE-5-02**: test/core/ssot-annotations-settings.test.ts の「the lists of the annotations」で、空白の後の知らない ID と、ID の後の ID の形の語が、知らない ID の失敗になる。 [test]

---

## TRACE-6: 試験の @verifies が、試験してよい種類でない項目を指すと失敗にする

**Derived from**: requirement | **Area**: TRACE

試験の断片の `@verifies` は設計・細かい決め・要求と、要求と設計の受け入れ条件を指せる。説明・外部の物など、ほかの種類の Instance を指す場合に、check を、その ID と種類と file と行を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-6-01**: test/core/ssot-fragments-check.test.ts の「2. IDs that the SSOT does not have, and IDs of a kind that the annotation may not name」で、設計・細かい決め・要求と両方の受け入れ条件を指す @verifies が成功し、説明と外部の物を指す @verifies が種類を挙げた失敗になる。 [test]

---

## TRACE-7: 注釈の一覧の、ID として読めない語を失敗にする

**Derived from**: requirement | **Area**: TRACE

注釈の一覧に ID として読めない語が在る場合に、check を、その語と file と行を挙げて失敗にする（断片の注釈と、file の頭のコメントの注釈の両方）。

### Acceptance Criteria

- **TRACE-7-01**: test/core/ssot-annotations-settings.test.ts の「fails for a word that is no ID, in a fragment and in the head of a whole file」で、断片の注釈と file の頭の注釈の ID でない語が、語と file と行を挙げた失敗になる。 [test]

---

## TRACE-8: 実装の断片のうち @implements の無い物を失敗にする

**Derived from**: requirement | **Area**: TRACE

ssot の fragments の sources の glob の file の、実装の断片（宣言・メソッド・文）のうち `@implements` の無い物を、check で、断片の種類と名前と file と行を挙げて失敗にし、要約の「設計に届かない物」に数える。

### Acceptance Criteria

- **TRACE-8-01**: test/core/ssot-fragments-check.test.ts の「fails for a declaration without @implements, and lists it as reaching no design item」で、@implements の無い宣言が file と行を挙げた失敗になり、reaching no design item の一覧に出る。 [test]

---

## TRACE-9: 試験の断片のうち @verifies の無い物を失敗にする

**Derived from**: requirement | **Area**: TRACE

ssot の fragments の tests と testSupport の glob の file の試験の断片（試験の関数・describe・it・test など）のうち `@verifies` の無い物を、check で、試験の名前と file と行を挙げて失敗にする。試験の関数も bats の塊も無いシェルの試験の file は、file 全体を 1 つの試験とし、頭のコメントの `@verifies` で結ぶ。

### Acceptance Criteria

- **TRACE-9-01**: test/core/ssot-fragments-check.test.ts の「fails for a test without @verifies」と「fails for a Go test without @verifies」で、@verifies の無い TS と Go の試験が file と行を挙げた失敗になる。 [test]
- **TRACE-9-02**: test/core/ssot-fragments-check.test.ts の「a shell test file without test functions is one test」で、試験の関数の無いシェルの試験の file が頭の @verifies で 1 つの試験に数えられ、@verifies の無い場合に失敗になる。 [test]

---

## TRACE-10: requireRequirementTrace で、要求に届かない実装の断片を失敗にする

**Derived from**: requirement | **Area**: TRACE

ssot の requireRequirementTrace が true の時、実装の断片の `@implements` が指す設計（または細かい決めと、それが詳しくする設計）がどの要求も満たさない場合に、check を、断片の名前と file と行と、設計の derivedFrom を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-10-01**: test/core/ssot-fragments-check.test.ts の「fails the fragments that reach no requirement with requireRequirementTrace」と「fails a design item derived from a standard that satisfies no requirement with requireRequirementTrace, and counts it by its origin」で、要求を満たさない設計に届く断片が失敗になる。 [test]

---

## TRACE-11: どの役の glob にも入らない、git で管理している file を失敗にする

**Derived from**: requirement | **Area**: TRACE

ssot の fragments の欄が在る時、git で管理している file のうち、断片の言語の file（拡張子か `#!` の行で決まる）と宣言の単位の無い種類の file（YAML・plist・Dockerfile・CI の workflow）で、fragments・files・generated・vendored・testSupport・testData のどの glob にも入らない物を、check で file を挙げて失敗にする。SSOT 自身の file（Instance・ssot.config.yaml・speckeeper の設定・Contract と schema・generate の renderer）は対象から外す。

### Acceptance Criteria

- **TRACE-11-01**: test/core/ssot-fragments-check.test.ts の「fails for tracked files of a fragment language or without declarations outside every glob, and passes over others」で、glob の外の断片の言語の file と宣言の単位の無い file が失敗になり、ほかの file は失敗にならない。 [test]
- **TRACE-11-02**: test/core/ssot-fragments-check.test.ts の「the files of the SSOT itself」で、contracts の folder の Contract と schema の file と generate の renderer の file が対象から外れ、それ以外の file と、どの binding も選ばない Instance の file は失敗になる。 [test]

---

## TRACE-12: 宣言の単位の無い file は、頭のコメントの @implements で結ぶ

**Derived from**: requirement | **Area**: TRACE

ssot の files の glob の file（宣言の単位の無い file）は file 全体を 1 つの断片とし、その glob の行の items の ID と、頭のコメント（plist では XML の宣言と文書型の後）の `@implements` が指す ID に結ぶ。断片の言語の file を files に入れた場合を check の失敗にする。

### Acceptance Criteria

- **TRACE-12-01**: test/core/ssot-fragments-check.test.ts の「fails for files on a file of a fragment language, and ties a whole file without @implements at its head to the items of its line」と「reads the head comments of a plist after its XML declaration」で、断片の言語の file が失敗になり、頭に @implements の無い file が行の items に結ばれ、plist の頭のコメントが読まれる。 [test]

---

## TRACE-13: 生成物として断片の検査から外す file は、生成物である事を確かめる

**Derived from**: requirement | **Area**: TRACE

ssot の generated の glob の file は、その行の items の ID に結んで断片の検査から外す。外すのは、頭の 10 行に `generated` と `do not edit` が同じ行に在る file（大文字・小文字を区別しない）、ssot.config.yaml の generate の出力、ssot-contracts compile-behaviors の registry が sha256 とともに挙げる file に限り、どれでもない file と、registry の sha256 と内容が合わない file を check の失敗にする。

### Acceptance Criteria

- **TRACE-13-01**: test/core/ssot-fragments-check.test.ts の「fails for a generated file without the mark that is no output of ssot-contracts」「takes an output of generate of ssot.config.yaml as generated」「takes a file that the registry of compile-behaviors lists with its sha256, and fails when the sha256 differs」で、印も出力でもない file と sha256 の合わない file が失敗になり、generate の出力と registry の file は生成物として受け付けられる。 [test]
- **TRACE-13-02**: test/core/fragments/index.test.ts の「the mark of a generated file」で、頭の 10 行の 1 行に generated と do not edit が在る file だけが生成物の印を持つと判定される。 [test]

---

## TRACE-14: 設定の by が指す ID は SSOT の Instance に在る

**Derived from**: requirement | **Area**: TRACE

ssot の files・generated・vendored・testSupport・testData の各行は `{ files, items }` の形で、items に 1 件以上の ID を持つ。items の無い行と空の行、どの Instance も持たない ID を items に書いた行を、check で役と行の番号と ID を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-14-01**: test/core/ssot-fragments-check.test.ts の「fails for a line of %s without items, and for one whose items are empty」と「fails for a line of %s that names an ID that no Instance has」で、5 つの役の各行が失敗になる。 [test]

---

## TRACE-15: 実装の断片を、届く先ごとに、断片 1 つずつ file と行で一覧にする

**Derived from**: requirement | **Area**: TRACE

check の要約で、実装の断片を、要求に届く物（確認前の要求だけに届く物を別に数える）・要求を満たさない設計に届く物（設計の derivedFrom ごと）・設計に届かない物の 3 つに分けて数え、各群の断片を 1 つずつ `<file>:<行> <名前>` で一覧にする。1 つの file の 2 つの断片は別々に挙がる。

### Acceptance Criteria

- **TRACE-15-01**: test/core/ssot-fragments-check.test.ts の「passes, and counts the fragments by language and by trace and the requirements by state」で、src/a.ts の 3 つの断片（add・LIMIT・MODE）がそれぞれの届く先の群に別々の行で挙がる。 [test]
- **TRACE-15-02**: test/core/ssot-fragments-check.test.ts の「3. counts」で、record・implementation の設計で要求を満たす物に届く断片が要求に届く物に、確認前の要求だけに届く断片が別の数に、要求を満たさない requirement の設計に届く断片が要求に届かない物に数えられる。 [test]

---

## TRACE-16: 要求を、確認・根拠・設計の有無の状態ごとに数える

**Derived from**: requirement | **Area**: TRACE

check の要約で、要求を、確認前（unconfirmed）の物・kind が decision の根拠の無い物・設計に満たされる物・どの設計にも満たされない物に分けて数え、確認前・根拠の無い物・設計の無い物は ID を挙げる。

### Acceptance Criteria

- **TRACE-16-01**: test/core/ssot-fragments-check.test.ts の「passes, and counts the fragments by language and by trace and the requirements by state」と「counts no requirement in a state when each is confirmed, decided and satisfied」で、Requirement states の行が状態ごとの数と ID を出す。 [test]

---

## TRACE-17: SSOT の照合の結果は、終了コードで成否を返す

**Derived from**: requirement | **Area**: TRACE

check の SSOT の照合（断片の一覧・カバレッジ・値・md）で error が 1 件でも在れば終了コードを 1 にし、無ければ 0 のままにする。照合は対話の入力を求めない。

### Acceptance Criteria

- **TRACE-17-01**: test/core/ssot-coverage.test.ts で、結果の名前が 2 つの断片に結ぶ project の check の終了コードが 1 になり、整った project の check（markers と results の両方）の終了コードが設定されない（0）。 [test]

---

## FRAG-1: file の言語を、拡張子と `#!` の行で決める

**Derived from**: requirement | **Area**: FRAG

ソースの file の言語（ts・go・rust・shell・python・php・swift・c）を拡張子で決め、拡張子の無い file だけ、1 行目の `#!` の行の処理系（`/usr/bin/env -S` の形を含む）で決める。言語の無い拡張子の file は、`#!` の行が在っても言語を持たない。

### Acceptance Criteria

- **FRAG-1-01**: test/core/fragments/index.test.ts の「the scanners of the languages」と「the language of a file」の試験が成功する。 [test]

---

## FRAG-2: ソースを宣言・メソッド・文・試験の断片に分け、直前のコメントを断片に付ける

**Derived from**: requirement | **Area**: FRAG

ソースの file を、一番外の宣言（declaration）・型の中のメソッド（method）・一番外の、読み込んだ時に動く文の連続（statement。空行かコメントで区切る）・試験の単位（test）の断片に分け、各断片に開始と終了の行と名前を付ける。import・再 export・package の宣言は断片にしない。断片の直前のコメント（空行で途切れる。属性・デコレータを挟んでよい）を、その断片のコメントとして付ける。試験の file では、試験の単位を test とし、ほかの断片も返す（試験の補助。TRACE-18）。

### Acceptance Criteria

- **FRAG-2-01**: test/core/fragments/common.test.ts の試験が成功する（直前のコメントの集め方と、属性と宣言の間のコメント・行末のコメントの扱いが全部の言語で同じになる）。 [test]

---

## FRAG-3: TypeScript と JavaScript の断片を、TypeScript の compiler API で読む

**Derived from**: requirement | **Area**: FRAG

ts の file（.ts・.tsx・.mts・.cts・.js・.jsx・.mjs・.cjs）を TypeScript の compiler API で読み、一番外の文とクラスのメンバーを断片にする。読み込むだけで動く import は statement に数える。試験の file では一番外の describe・it・test（.each・.skip・.only などの連鎖を含む）の呼び出しを、最初の引数の文字列を名前とする test にする。typescript が無い時は分かる誤りにする。

### Acceptance Criteria

- **FRAG-3-01**: test/core/fragments/ts.test.ts の試験が成功する。 [test]

---

## FRAG-4: Go の断片を読む

**Derived from**: requirement | **Area**: FRAG

Go の file の一番外の func（レシーバ付きは `Type.Method` の名前）・type・var・const（組は 1 断片）を declaration にし、`import _` を含む import を statement にする。文字列・rune・raw 文字列・コメントの中の語と括弧に惑わされない。`_test.go` では TestX・BenchmarkX・FuzzX・ExampleX だけを test にする。

### Acceptance Criteria

- **FRAG-4-01**: test/core/fragments/go.test.ts の試験が成功する。 [test]

---

## FRAG-5: Rust の断片を読む

**Derived from**: requirement | **Area**: FRAG

Rust の file の一番外の fn・struct・enum・union・trait・impl・const・static・type・macro_rules! を declaration に、impl と trait の中の fn を method（`Type.method`）にし、中身のある mod の中の項目を `x::item` の名前で一番外と同じに数える。use・extern crate・`mod x;` は断片にしない。`#[test]`（`…::test` を含む）の付いた fn は file の場所に依らず test にし、`#[cfg(test)]` の中の試験でない項目は返さない。

### Acceptance Criteria

- **FRAG-5-01**: test/core/fragments/rust.test.ts の試験が成功する。 [test]

---

## FRAG-6: シェルの断片を読む

**Derived from**: requirement | **Area**: FRAG

シェルの file を bash の文法で読み、一番外の関数の定義（`name() {`・`function name`）を declaration に、ほかの一番外の文を statement にする。ヒアドキュメント・引用符・`$( … )`・case・if などの入れ子を正しく飛ばす。試験の file では bats の `@test` の塊を、bats でない file では一番外の `test_*` の関数を test にする。

### Acceptance Criteria

- **FRAG-6-01**: test/core/fragments/shell.test.ts の試験が成功する。 [test]

---

## FRAG-7: Python の断片を読む

**Derived from**: requirement | **Area**: FRAG

Python の file の一番外の def・async def・class（デコレータを含む）と代入（左辺を名前とする）を declaration に、class の中の def を method にし、`if __name__ == '__main__':` などを statement にする。import は断片にしない。三重引用符の文字列を正しく飛ばす。試験の file では一番外の `def test_*` と `class Test*` の中の `def test_*`（`Class.method`）を test にする。

### Acceptance Criteria

- **FRAG-7-01**: test/core/fragments/python.test.ts の試験が成功する。 [test]

---

## FRAG-8: PHP の断片を読む

**Derived from**: requirement | **Area**: FRAG

PHP の file の一番外の function・class・interface・trait・enum・const を declaration に、メソッドを method にする。`<?php`・namespace・use・declare・require/include の系統は断片にしない。ヒアドキュメント・nowdoc を飛ばす。試験の file では TestCase を継承するクラスの、名前が test で始まるか `#[Test]` の属性を持つメソッドを test にする。

### Acceptance Criteria

- **FRAG-8-01**: test/core/fragments/php.test.ts の試験が成功する。 [test]

---

## FRAG-9: Swift の断片を読む

**Derived from**: requirement | **Area**: FRAG

Swift の file の一番外の func・class・struct・enum・protocol・extension・actor・let・var・typealias を declaration に、型と extension の中の func・init・subscript を method にする。試験の file では XCTestCase を継承するクラスの `func test*` と、`@Test` の付いた関数を test にする。

### Acceptance Criteria

- **FRAG-9-01**: test/core/fragments/swift.test.ts の試験が成功する。 [test]

---

## FRAG-10: C の断片を読む

**Derived from**: requirement | **Area**: FRAG

C の file（.c・.h）の一番外の関数の定義と宣言・struct・union・enum・typedef・大域の変数・`#define` のマクロを declaration にし、`#if`・`#ifdef` の中の項目を外と同じに数える。`#include`・`#pragma`・include の防ぎは断片にしない。試験の file では一番外の、名前が `test_` で始まる関数を test にする。

### Acceptance Criteria

- **FRAG-10-01**: test/core/fragments/c.test.ts の試験が成功する。 [test]

---

## COVER-1: 設計と細かい決めは、掛かる言語ごとに実装の断片と試験を持つ

**Derived from**: requirement | **Area**: COVER

ssot の coverage の欄が在る時、各設計と各細かい決めについて、appliesTo の言語ごとに実装が在るかを数える（断片の言語では、その ID を `@implements` で指す断片。file では files の file、doc では docs の md）。断片の言語では、その ID かその受け入れ条件を `@verifies` で指す試験も求める。欠けた言語を、check で項目の ID と言語と欠けた物を挙げて失敗にする。細かい決めの実装は、それが詳しくする設計の実装に数えない。試験の file の補助は、実装に数えない。

### Acceptance Criteria

- **COVER-1-01**: test/core/ssot-coverage.test.ts の「fails a design item without an implementation in one language; the implementation of its decision does not count for it」と「fails a decision without an implementation」で、実装の無い言語の設計と、実装の無い細かい決めが失敗になる。 [test]

---

## COVER-2: 要求は、それを満たす設計を通して、言語ごとに実装と試験を持つ

**Derived from**: requirement | **Area**: COVER

ssot の coverage の欄が在る時、各要求は、それを満たす derivedFrom が requirement の設計（とそれを詳しくする細かい決め）の言語ごとに、それらの実装の断片と、要求またはそれらを指す試験を持つ。要求を満たす設計が無い要求と、欠けた言語の在る要求を、check で要求の ID を挙げて失敗にする。

### Acceptance Criteria

- **COVER-2-01**: test/core/ssot-coverage.test.ts の「fails a requirement that no design item satisfies, and an acceptance criterion without a test」と「negative control: fails a design item and its requirement whose go test names neither them nor their criteria」で、設計に満たされない要求と、試験の無い言語の要求が失敗になる。 [test]

---

## COVER-3: 試験で確かめる受け入れ条件は、試験を持つ

**Derived from**: requirement | **Area**: COVER

ssot の coverage の欄が在る時、要求と設計の受け入れ条件のうち verificationMethod が test の物は、その ID を `@verifies` で指す試験（results の形では、結果が全部成功した試験）を持つ。受け入れ条件の試験は、その項目の試験にも数える。受け入れ条件を指す試験が、受け入れ条件の掛かる言語の全部を覆わない場合と、試験の無い受け入れ条件を、coverage の criteria が error（既定）の時に check の失敗にする（COVER-10）。

### Acceptance Criteria

- **COVER-3-01**: test/core/ssot-coverage.test.ts の「5. the acceptance criteria by language and the language of a test」で、5 言語の受け入れ条件が 3 言語と 2 言語の試験で満たされ、1 言語の試験の失敗と 1 言語の試験の欠けで満たされない。 [test]

---

## COVER-4: results の形では、結果が全部成功した試験だけを数える

**Derived from**: requirement | **Area**: COVER

coverage の mode が results の時、試験は、results の結果の file の中に結ばれた結果が 1 件以上在り、全部が成功した時だけ数える。失敗した結果・失敗した子の試験・skip だけの結果・結果の無い試験は数えず、results の結果の file が無い場合と、知らない mode を check の失敗にする。

### Acceptance Criteria

- **COVER-4-01**: test/core/ssot-coverage.test.ts の「fails a test whose result failed, and a test whose subtest failed」「fails a test that was only skipped, and a test without results」「fails the mode results without a result file」「fails a mode that is not known」で、各場合が失敗になる。 [test]

---

## COVER-5: 試験の結果を、試験の断片に結ぶ

**Derived from**: requirement | **Area**: COVER

results の結果の file（vitest・jest の JSON、JUnit XML、go test -json）の各結果を、file（無ければ entry の tests の glob の file）と、一番外の試験の名前（入れ子の suite の名前・子の試験の名前を含む）・Go の package・Rust の module のパス・Python の module で、試験の断片に結ぶ。結ばれない結果は失敗にせず数え、1 つの名前が 2 つの断片に結ぶ場合を check の失敗にする。結果の file は 1 回だけ読む。

### Acceptance Criteria

- **COVER-5-01**: test/core/ssot-coverage.test.ts の「1. the ties of the test results to the test fragments」の試験が成功する（vitest の file・go test -json の package・JUnit の entry の tests・Rust の module のパス・Python の module・入れ子の suite で結び、2 つの断片に結ぶ名前を失敗にする）。 [test]

---

## COVER-6: 他の言語のコードを生成する glob の断片と生成物を、生成先の言語に数える

**Derived from**: requirement | **Area**: COVER

fragments の glob の targets に挙げた言語ごとに、その glob の断片を数え、generated の file を、その行の items の ID の、その file の言語の実装に数える。coverage の languageNames が在る時、言語ごとに 1 回ずつ動く試験の子の試験は、名前の語の並びが言語の名前（1 つか一覧）の 1 つに当たる言語に数え、動いていない言語・子が失敗した言語を成功にしない。

### Acceptance Criteria

- **COVER-6-01**: test/core/ssot-coverage.test.ts の「3. targets, generated files and languageNames」の試験が成功する。 [test]

---

## COVER-7: 試験の @verifies の括弧の言語で、試験を数える言語を指定する

**Derived from**: requirement | **Area**: COVER

試験のうち `@verifies(<言語>) <ID>` の形の物は、その ID について、file の言語でなく括弧の言語に数える。1 つの ID の 2 つの印の言語は合わせる。括弧が言語を指さない場合と、空白の後・`@implements` の後の括弧は、ID でない語として失敗にする。

### Acceptance Criteria

- **COVER-7-01**: test/core/fragments/index.test.ts の「the language of @verifies」と、test/core/ssot-coverage.test.ts の「counts a test of a TypeScript file marked @verifies(go) for Go」「counts it for the language of the mark and not for the language of its file」「fails a mark whose parentheses name no language」の試験が成功する。 [test]

---

## COVER-8: カバレッジの数を、言語ごとに、満たした数と全体の数と未達の ID で出す

**Derived from**: requirement | **Area**: COVER

check の要約の 1 行目にカバレッジの mode を書き、設計・細かい決め・要求のそれぞれを言語ごとに `<満たした数>/<全体の数>` と未達の ID で、試験で確かめる受け入れ条件を同じ形で出し、DB（dialects）ごとには数えない事を 1 行で書く。binding の在る種類が Instance を 1 件も選ばない場合を失敗にし、binding の無い種類は `none (no instances)` と出す。

### Acceptance Criteria

- **COVER-8-01**: test/core/ssot-coverage.test.ts の「passes the well-formed project in the mode markers, the mode the first line of the summary」「passes a kind that no binding of ssot.config.yaml binds, as none (no instances)」「negative control: fails a kind whose binding is there and selects no Instance」で、要約の 1 行目が mode、binding の無い種類が none、binding が在って何も選ばない種類が失敗になる。 [test]

---

## COVER-9: 要求の実装と試験を、要求を満たす設計を通して数える

**Derived from**: requirement | **Area**: COVER

ssot の fragments の欄が在る時、check の要求の要約（実装の在る要求・試験の在る要求の数）は、要求を直に指す注釈に加え、要求を満たす設計と細かい決めを `@implements`・`@verifies` で指す断片を、その要求の実装・試験に数え、どの設計にも満たされない要求だけを、実装・試験の無い要求として warning にする。

### Acceptance Criteria

- **COVER-9-01**: test/core/ssot-annotations-settings.test.ts の「3. the requirements implemented and tested through the design items」で、fragments の在る設定ではどの設計にも満たされない要求だけが warning になり、fragments の無い設定では従来どおり注釈の無い要求の全部が warning になる。 [test]

---

## VALUE-1: 同じ対象の同じ性質に、重なる範囲で違う値を書いた 2 件を失敗にする

**Derived from**: requirement | **Area**: VALUE

ssot の values が true の時、設計と細かい決めの values のうち、subject と property が同じで、language と dialect が重なる（省いた欄は全部の言語・DB と重なる）2 件の value が違う場合に、check を、両方の ID と file と範囲を挙げて失敗にする。見た value が 0 件の場合も失敗にする。

### Acceptance Criteria

- **VALUE-1-01**: test/core/ssot-values-docs.test.ts の「1. values」で、重なる範囲で一致する値が成功し、重なる範囲で違う値が両方の ID と file を挙げた失敗になり、言語か DB が別の値は失敗にならず、値が 0 件の場合が失敗になり、values の無い設定では比べない。 [test]

---

## VALUE-2: 設計に書いたエラーの名前を、その設計を実装する断片に求める

**Derived from**: requirement | **Area**: VALUE

ssot の values が true の時、設計と細かい決めの values の property が error の value（エラーの名前）が、その項目を `@implements` で指す断片の本文のどれにも書かれていない場合に、check を、エラーの名前と項目の ID を挙げて失敗にする。名前は書いたとおりの文字列で探し、意味は読まない。

### Acceptance Criteria

- **VALUE-2-01**: test/core/ssot-values-docs.test.ts の「fails for the name of an error that no fragment naming the item holds」と「fails for the name of an error that only a fragment of another item holds」で、項目を実装する断片に無いエラーの名前が失敗になる。 [test]

---

## DOCS-1: embedoc の部品 ssot_text で、SSOT の項目の文を md に差し込む

**Derived from**: requirement | **Area**: DOCS

embedoc の部品 ssot_text は、`<!--@embedoc:ssot_text id="<ID>" field="<欄>"-->` の印に、root（既定は作業の folder）の SSOT の、その ID の Instance の欄の文を書く。field を省くと、説明は text を、ほかの項目は statement を書く。1 回の build で、1 つの root の Instance は 1 回だけ読む。

### Acceptance Criteria

- **DOCS-1-01**: test/embedoc/ssot-text.test.ts の「ssot_text writes a text field of an Instance」と「does not depend on embedoc at run time」の試験が成功する。 [test]

---

## DOCS-2: ssot_text の印が SSOT と合わない場合は embedoc の build を失敗にする

**Derived from**: requirement | **Area**: DOCS

ssot_text の印に id が無い場合、その ID の Instance が無い場合、指定した欄が無いか文字列でない場合に、印の在る md を挙げて embedoc の build を失敗にする。

### Acceptance Criteria

- **DOCS-2-01**: test/embedoc/ssot-text.test.ts の「ssot_text fails the build of embedoc」の試験が成功する。 [test]

---

## DOCS-3: embedoc の差し込みの印の外の文を失敗にする

**Derived from**: requirement | **Area**: DOCS

ssot の docs の glob の md で、embedoc の差し込みの印の塊の外に在る、見出しでも空行でも印でも実装の印（DOCS-8）でもない行を、check で md と行と文を挙げて失敗にする。docs の glob がどの md も選ばない場合も失敗にする。

### Acceptance Criteria

- **DOCS-3-01**: test/core/ssot-values-docs.test.ts の「2. documents」で、見出し・空行・印の塊だけの md が成功し、印の外の行が md と行を挙げた失敗になり、md を選ばない glob が失敗になり、docs の無い設定では md を読まない。 [test]

---

## DOCS-4: 機械が読む md と生成物の md を、印の外の文の検査から外す

**Derived from**: requirement | **Area**: DOCS

docs の検査は、`!` で始まる glob が選ぶ md と、generated の glob の md を読まず、md の頭の front matter を印の外の文に数えない（CRLF の改行を含む）。

### Acceptance Criteria

- **DOCS-4-01**: test/core/ssot-values-docs.test.ts の「takes the documents of a pattern of ! out of the check, and reads them without the pattern」「does not read a generated document, and reads the same document when generated does not hold it」「passes over the front matter of a document with CRLF line endings, and fails for the line after it」の試験が成功する。 [test]

---

## DOCS-5: 差し込みの印は、embedoc と同じ規則で読む

**Derived from**: requirement | **Area**: DOCS

印の塊は embedoc の読み方と同じ規則で読む。front matter の後の印だけを読み、code block の中の印は印にせず、終わりの印の無い始まりの印は塊を始めず、塊は入れ子にしない（始まりの後の最初の終わりの印で閉じる）。印のコメントの形は embedoc.config.yaml の、md に当たる最初の target の comment_style（既定は html）で決め、知らない comment_style を失敗にする。

### Acceptance Criteria

- **DOCS-5-01**: test/core/docs-check.test.ts の試験と、test/core/ssot-values-docs.test.ts の「reads the markers in the comment style of the target of embedoc.config.yaml」「fails for an unknown comment style of embedoc.config.yaml」の試験が成功する。 [test]

---

## REVIEW-1214: review の文脈 ssot-trace は、項目と、それに結ばれた断片と試験の本文を渡す

**Derived from**: requirement | **Area**: REVIEW

speckeeper review の文脈 ssot-trace は、対象の各項目（SSOT の Instance）を YAML で、その ID を `@implements` で指す断片と、その ID かその受け入れ条件を `@verifies` で指す試験を、file と行の範囲と本文とともに渡し、ほかの項目の断片は渡さない。

### Acceptance Criteria

- **REVIEW-1214-01**: test/review/ssot-trace-context.test.ts の「holds the item, its fragment and its test with their files, lines and texts, and not the fragment of another item」と「reads the registry of the specs of the config without ssot, with no fragment」の試験が成功する。 [test]

---

## REVIEW-1215: ssot-trace の review の記録は、項目・断片・試験の本文が変わると古くなる

**Derived from**: requirement | **Area**: REVIEW

ssot-trace の文脈は断片と試験の本文を packet に含めるので、review の記録は、対象の項目、それを実装する断片、それを確かめる試験の本文のどれかが変わると、review の gate（REVIEW-001）で古い記録として失敗になり、項目が変わった時はその項目を変わった入力として挙げる。ほかの項目の断片だけが変わった場合は古くならない。

### Acceptance Criteria

- **REVIEW-1215-01**: test/review/ssot-trace-context.test.ts の「takes the record as fresh while nothing changed, and while only a fragment of another item changed」「takes the record as stale after a change of the text of the fragment of the item」「takes the record as stale after a change of the text of the test of the item」「takes the record as stale after a change of the item, naming the item as the changed input」の試験が成功する。 [test]

---

## SCOPE-005: DO-178C・LOBSTER と同じ水準の追跡と検証は、規格への適合を表さない

**Derived from**: requirement | **Area**: SCOPE

NFR-001 の DO-178C・LOBSTER と同じ水準の追跡と検証は、CR-003 の制約の下で行い、規格への適合を表さない。speckeeper で出来るのは、追跡と網羅の確認と、その記録までとする。

### Rationale

提案（確認前）



---

## REVIEW-1216: 不一致の解消に要る見直しの記録を、要求の変更とコードの変更で別にする

**Derived from**: requirement | **Area**: REVIEW

要求とコードの不一致の解消に要る見直しの記録は、要求の変更による物とコードの変更による物で別にする。コードの側の変更による不一致は、要求の文の更新では解消されない。

### Rationale

提案（確認前）



---

## TYPE-10: 互いに排他と宣言した項目が同時に有効である事を失敗にする

**Derived from**: requirement | **Area**: TYPE

互いに排他と宣言した項目が同時に有効である事を、SSOT の中の形で決まる矛盾として検出し、検査を失敗にする。

### Rationale

提案（確認前）



---

## VALUE-3: ソースコードと SSOT の矛盾に、項目の値・エラーの名前とコードの食い違いを含める

**Derived from**: requirement | **Area**: VALUE

ソースコードと SSOT の矛盾には、項目に書いた値とエラーの名前が、その項目に結ばれたコードと食い違う事を含める。

### Rationale

提案（確認前）



---

## ROLE-1: 役割をエージェントに割り当てる仕組みは、役割ごとの依頼の形と結果の受け渡しの形を持つ

**Derived from**: requirement | **Area**: ROLE

役割をエージェントに割り当てて動かすための仕組みは、役割ごとの依頼の形と、結果の受け渡しの形を持つ。

### Rationale

提案（確認前）



---

## DOCS-6: API の説明を、型情報とコメントから機械的に生成して差し込む

**Derived from**: requirement | **Area**: DOCS

人が読む文書（README を含む）の API の説明は、ソースの型情報とコメントから機械的に生成し、embedoc の差し込みで文書に書く。手で書いた API の説明を文書に置かない。

### Rationale

提案（依頼者の返事待ち）



---

## DOCS-7: 文書の例のコードを、試験の file の区間から差し込む

**Derived from**: requirement | **Area**: DOCS

人が読む文書（README を含む）の例のコードは、試験の file の `#region <名前>` から `#endregion` までの区間を、embedoc の部品 test_example（`src/embedoc/index.ts` の testExample）で差し込んで書く。区間の行は共通の字下げを除き、file の言語の code block にする。区間が無い・閉じない・2 回宣言された場合と、参照する file が無い場合は、embedoc の build を失敗にする。

### Rationale

提案（依頼者の返事待ち）



---

## TRACE-18: 試験の file の補助は、同じ file の試験が確かめる ID に結ぶ

**Derived from**: requirement | **Area**: TRACE

試験の file（fragments の tests と testSupport の glob の file）の、試験の単位でない断片（試験の補助）は、その file の試験が `@verifies` で指す ID（testSupport の file では、その行の items の ID）に結び、補助自身の注釈を要らない。tests の file で、`@verifies` を持つ試験が 1 つも無い file の補助を、check で補助の名前と file と行を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-18-01**: test/core/ssot-fragments-check.test.ts の「1d. the helpers of a test file belong to the IDs that its tests verify, the same in each language」で、各言語の試験の file の補助が試験の ID に結ばれ、ID を指す試験の無い file の補助が失敗になる。 [test]

---

## TRACE-19: 実装の断片の @implements は、設計・細かい決め・要求を指せる

**Derived from**: requirement | **Area**: TRACE

実装の断片の `@implements` は、設計・細かい決め・要求を指せる。要求を直に指す断片は、その要求に届く物として数える。説明・外部の物・受け入れ条件など、ほかの種類を指す場合を、check でその ID と種類と file と行を挙げて失敗にする。

### Acceptance Criteria

- **TRACE-19-01**: test/core/ssot-fragments-check.test.ts の「passes for @implements of a requirement, and counts the fragment as reaching it (before the change it failed)」で、要求を指す @implements が成功し、要求に届く断片に数えられる。 [test]

---

## TYPE-11: 型が宣言していない欄を失敗にする

**Derived from**: requirement | **Area**: TYPE

要素（要求・ユースケース・用語ほか）・設計・細かい決め・説明・外部の物の型は、schema に宣言の無い欄を ssot-contracts validate の失敗にする（additionalProperties が false。利用者の Contract が子の型で足した欄は宣言に入る）。

### Acceptance Criteria

- **TYPE-11-01**: test/ssot/standard-contracts.test.ts の「a field that the Contract of an item does not declare」で、要求・用語・ユースケース・設計・細かい決め・説明・外部の物の綴りを誤った欄が失敗になり、利用者の Contract が足した欄は成功する。 [test]

---

## COVER-10: 受け入れ条件の網羅を、失敗にするか数えるだけにするかを設定で選ぶ

**Derived from**: requirement | **Area**: COVER

coverage の criteria が error（既定）の時は、試験の無い受け入れ条件を check の失敗にし、count の時は数えるだけにする。どちらでも、種類ごとの行に、網羅されていて試験の無い受け入れ条件を持つ項目を、ID を挙げて数える。count は項目の網羅の失敗を消さない。

### Acceptance Criteria

- **COVER-10-01**: test/core/ssot-coverage.test.ts の「8. the acceptance criteria, a check apart from the items」で、既定では試験の無い受け入れ条件が失敗になり、criteria が count の時は数えるだけになり、count でも項目の失敗は残る。 [test]

---

## DOCS-8: md の実装の印を、その md が実装する ID として読む

**Derived from**: requirement | **Area**: DOCS

ssot の docs の md の、差し込みの印の塊の外に在る、`@implements` と ID だけを持つ 1 つのコメントの行（実装の印。`<!-- @implements <ID> -->`）を、その md が実装する ID として読み、ssot_text の印の id とともに、言語 doc のカバレッジの実装に数える。実装の印は印の外の文に数えず、SSOT に無い ID を指す実装の印は check の失敗にする。

### Acceptance Criteria

- **DOCS-8-01**: test/core/ssot-values-docs.test.ts の「does not count an implementation mark (<!-- @implements <ID> -->) as text, the same line that the coverage of doc reads」と「fails for an implementation mark that names an ID that the SSOT does not have, as for any annotation」の試験が成功する。 [test]

---

## CONFIG-1: 設定の知らない欄を、読む時に失敗にする

**Derived from**: implementation | **Area**: CONFIG

speckeeper の設定（YAML・JSON・TypeScript・JavaScript）の上の段の知らない欄と、ssot の欄の知らない欄・違う形の値を、設定を読む時に、欄の道筋を挙げて失敗にする。

### Acceptance Criteria

- **CONFIG-1-01**: test/utils/config-fields.test.ts の「the fields of the top level of the config」と、test/core/ssot-annotations-settings.test.ts の「the form of the settings ssot」の試験が成功する。 [test]