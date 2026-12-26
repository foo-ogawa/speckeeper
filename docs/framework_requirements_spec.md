# Requirements Specification for Framework Managing Requirements and Design in TypeScript with Markdown Generation (Draft)

<!--@embedoc:ssot_text id="SPEC-101"-->
Created: 2026-02-03  
Version: 0.1
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 1. Background and Purpose

<!--@embedoc:ssot_text id="SPEC-102"-->
To maximize consistency and review quality in requirements definition, architecture design, and high-level design (upstream), upstream artifacts are managed with **TypeScript models as SSOT**, and review documents/diagrams are **automatically generated from TS**. Additionally, artifacts managed by existing tools/formats (OpenAPI, DDL, etc.) are treated as **external SSOT**, and **consistency checks** are performed with TS models.

Specifically:

- **Requirements definition** is maintained as structured data in TypeScript, generating Markdown
- **Logical architecture** is modeled in TypeScript, generating **Mermaid C4**
- **Conceptual model** (main entities/relations) is modeled in TypeScript, generating **Mermaid erDiagram**
- **Screen specifications** (screen list/transitions/forms/states) are modeled in TypeScript, generating **Mermaid flowchart/stateDiagram**
- **API specifications** (OpenAPI), **DB definitions** (DDL), etc. are directly managed as external SSOT, with **consistency checks** against TS models

Design artifacts (API specifications, screen specifications, DB schemas, etc.) and requirements are linked by ID, establishing a state where **artifact existence and consistency** can be mechanically checked.
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 2. Goals (Desired State)

<!--@embedoc:ssot_text id="SPEC-103"-->
- Requirements definition and design core can be managed with **TypeScript** as the source of truth (Single Source of Truth)
- **Logical architecture** can be modeled in TypeScript, generating **Mermaid C4 diagrams**
- **Conceptual model** (Entity/Relation/key attributes) can be modeled in TypeScript, generating **Mermaid erDiagram**
- **Screen specifications** (screen list/transitions/forms/states) can be modeled in TypeScript, generating **Mermaid flowchart/stateDiagram**
- Generated Markdown/Mermaid is **always reproducible from TS**, and CI fails if manual edits are mixed in
- **Consistency can be automatically checked** between **external SSOT** (OpenAPI, DDL, IaC, etc.) and TS models
- Traceability from requirements → design artifacts (HLD: API specs/logical architecture/conceptual model/screen specs, LLD: schemas, etc.) can be reliably linked by ID
- **TBD allowance/prohibition** gates can be enforced according to phase (REQ/HLD/LLD/OPS)
- Requirements in areas prone to omission, such as monitoring requirements (CloudWatch) and data model requirements, can be **made mandatory through types** and inspected
- Object types for modeling targets (monitoring, conceptual model, screen specifications, security, etc.) are **extensible by designers**
- **Existing artifact formats** (OpenAPI, DDL, Terraform, etc.) can be leveraged, coexisting with the ecosystem
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 3. Non-Goals (Not Covered by This Framework)

<!--@embedoc:ssot_text id="SPEC-104"-->
- Automatic "creation" of requirements (text generation) is not the primary purpose (input is done by humans)
- Formal verification of all logic specifications (model checking with TLA+/Alloy, etc.) is not a mandatory requirement (future extension is possible)
- Completely replacing requirements management tools (Jama/DOORS, etc.)
  - However, **export to ReqIF, etc.** will be considered in the future (for audit, baseline, collaboration with external partners)
- Complete management of review/approval workflows and audit trails (substituted by PR-based operations)
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 4. Terms and Definitions

<!--@embedoc:ssot_output file="ssot/generated/term-spec-terms.md"-->
- **TS-SSOT**: A policy where TypeScript is the source of truth and generated artifacts are regeneratable derivatives
- **External SSOT（External SSOT）**: Artifacts managed by existing tools/formats (OpenAPI, DDL, IaC, etc.). This framework does not generate them but checks consistency against them
- **External SSOT Reference（External SSOT Reference）**: Minimal interface for referencing external SSOT from TS models (ID, path, correspondence, etc.)
- **Model（Model）**: A unit of design information defined in TypeScript. Inherits from Model base class and has schema, lint rules, renderers, etc.
- **Design Artifact（Artifact）**: Design artifacts to satisfy requirements such as monitoring, Runbook, Dashboard, data schema, etc.
- **Concretization Slot（Concretization slot）**: Items to be filled in subsequent phases (allows TBD while having a deadline phase)
- **ID Linkage**: A mechanism that ensures componentId/entityId/requirementId from TS models appear in external SSOT, generated artifacts, implementation, and IaC to connect design and implementation
- **Drift（drift）**: A state where docs//specs/ that should have been generated from TS have differences due to manual edits, etc.
- **Reconciliation（Reconciliation）**: Checks to bridge gaps between design and external SSOT/implementation (design consistency, external SSOT consistency, implementation existence verification)
- **User-defined Model（User-defined Model）**: Project-specific models defined by users inheriting from the Model base class. The standard way to use speckeeper
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 5. Stakeholders

<!--@embedoc:ssot_output file="ssot/generated/actor-list-human.md"-->
- 👤 **Requirements Engineer**: PO/PM/Business representative. Defines requirements and acceptance criteria in TS models and generates documentation
- 👤 **Design Engineer**: Architect/Development lead. Defines logical architecture and concept models in TS models and generates C4/ER diagrams
- 👤 **Implementation Engineer**: App/Infrastructure developer. Defines screen specifications and process flows, checks consistency with external SSOT
- 👤 **Operations Engineer**: SRE/Operations staff. Manages observability requirements, Runbook and monitoring configuration consistency
- 👤 **Reviewer**: Quality/Security staff. Performs design reviews and verifies consistency check results
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 6. Expected Workflow (Standard)

### 6.1 Overall Pipeline

<!--@embedoc:ssot_text id="SPEC-105"-->
```
┌─────────────────────────────────────────────────────────────────┐
│ 1) SSOT (ssot/: YAML Instances and their Contracts)             │
│    ssot/instances/ (one file per model)                         │
│    - *-requirement, constraint  : Requirements                  │
│    - design-item                : Design items                  │
│    - usecase, actor             : Use cases/actors              │
│    - container, boundary, layer,                                │
│      actor-component, relation,                                 │
│      external-system            : Logical architecture          │
│    - entity                     : Conceptual model              │
│    - term                       : Glossary/abbreviations        │
│    - artifact, directory-entry  : Artifacts/directory structure │
│    - cli-command                : CLI command specifications    │
│    - test-ref                   : Test definitions/linkage      │
│    - explanation                : Texts of the documents        │
│    ssot/contracts/, ssot/standard/ : Schemas, relations, checks │
│    ssot/renderers/   : Templates of the generated documents     │
│    ssot.config.yaml  : Bindings and the list of the outputs     │
└─────────────────────────────────────────────────────────────────┘
                              ↓ npm run ci
┌─────────────────────────────────────────────────────────────────┐
│ 2) CI Pipeline (3 phases)                                       │
├─────────────────────────────────────────────────────────────────┤
│ Phase 1: ci:validate (Validation)                               │
│   ① tsc --noEmit            : Type checking                     │
│   ② eslint                  : Source code quality               │
│   ③ tsup                    : Build (dist/ generation)          │
│   ④ esbuild.bundle.mjs      : Bundle of the CLI                 │
│   ⑤ ssot-contracts validate : Design consistency and coverage   │
│      - TestRef → acceptance criteria (testCasePatterns)         │
│      - Container → design items (implementsDesignItems)         │
│   ⑥ vitest run              : Tests                             │
├─────────────────────────────────────────────────────────────────┤
│ Phase 2: ci:generate (Generation)                               │
│   ⑦ compile-contracts.mjs   : Code compiled from the Contracts  │
│   ⑧ ssot-contracts generate : docs/design/, ssot/generated/,    │
│                               docs/directory-entries.md, specs/ │
│   ⑨ embedoc build           : Marker sections of README.md,     │
│                               docs/ and ssot/README.md          │
├─────────────────────────────────────────────────────────────────┤
│ Phase 3: ci:verify (Reconciliation)                             │
│   ⑩ ssot-contracts generate --check,                            │
│      compile-contracts.mjs --check : No drift from the SSOT     │
│   ⑪ git diff --exit-code    : README.md, docs/, ssot/, specs/   │
│                               are committed as generated        │
└─────────────────────────────────────────────────────────────────┘
           ↓ Reference                        ↓ Consistency check
┌────────────────────────────────┐  ┌────────────────────────────────┐
│ 3a) Generated artifacts (docs/)│  │ 3b) External SSOT               │
│   - Markdown (updated by embedoc) │  │   - OpenAPI (YAML/JSON)        │
│   - Mermaid diagrams           │  │   - DDL / Prisma               │
│   → Texts come from ssot/      │  │   - CloudFormation / Terraform │
└────────────────────────────────┘  └────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│ 4) Implementation (src/)                                         │
│    - Implement by referencing external SSOT (OpenAPI/DDL, etc.)  │
│    - Link via TestRef which requirement/command corresponds to   │
│    - Declare which requirement is implemented via relations      │
└─────────────────────────────────────────────────────────────────┘
```
<!--@embedoc:end-->

### 6.2 Phase-based Work

<!--@embedoc:ssot_output file="ssot/generated/usecase-phase-workflow.md"-->
1. **REQ**
   - **UC-001** Define Requirements: Requirements engineer defines requirements using TypeScript DSL

2. **HLD**
   - **UC-002** Define Architecture: Design engineer defines components, boundaries, and layers

3. **LLD**
   - **UC-004** Define Concept Model: Design engineer defines entities, relations, and business rules

4. **IMPL**
   - **UC-006** Check External SSOT Consistency: Implementation engineer verifies consistency between TS models and external SSOT (OpenAPI/DDL)

5. **CI**
   - **UC-010** Check Design Consistency: CI/CD system verifies model consistency
   - **UC-011** Detect Drift: CI/CD system detects manual edits to generated artifacts
   - **UC-012** Check Contract Consistency: CI/CD system verifies consistency between implementation and contract
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 7. Main Artifacts (Repository Artifacts)

### 7.1 Directory Structure

<!--@embedoc:ssot_output file="ssot/generated/artifact-directory-tree.md"-->
```
design/  # YAML spec data and TypeScript models (source of truth) = upstream SSOT
├── _models/  # Model definitions (schemas, lint rules, exporters)
├── requirements.yaml  # Requirement definitions
├── usecases.yaml  # Use case and actor definitions
├── architecture.yaml  # Logical architecture (C4 System/Container)
├── concept-model.yaml  # Concept model (Entity/Relation)
├── glossary.yaml  # Glossary
├── artifacts.yaml  # Artifact and directory structure definitions
├── cli-commands.yaml  # CLI command specifications
├── test-refs.yaml  # Test definitions and requirement linkage
└── index.ts  # Design entry point (model and spec registration)

docs/  # Human-readable documents (generated; embedoc updates marker sections)
├── framework_requirements_spec.md  # Framework requirements specification (sections auto-updated via embedoc)
├── model-guide.md  # Model definition guide
├── model_entity_catalog.md  # Model and entity catalog
├── scaffold-mermaid-spec.md  # Mermaid-driven model scaffolding specification
├── cli-reference.md  # CLI reference (generated from cli-contract.yaml)
├── directory-entries.md  # Directory structure
└── design/  # Per-model specification documents

specs/  # Machine-readable artifacts (JSON Schema for consistency checking)
├── schemas/  # JSON Schema
│   └── entities/  # Entity JSON Schema (E-001.json, etc.)
└── index.json  # Aggregated data (reference graph for all models)

src/  # Application implementation code (not managed by speckeeper)
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="SPEC-106"-->
> **Note**: See constraint requirement SCOPE-003. speckeeper does not generate implementation code.
<!--@embedoc:end-->

### 7.2 Artifact Classification

<!--@embedoc:ssot_output file="ssot/generated/artifact-table.md"-->
| Category | Location | Purpose | Drift target |
| --- | --- | --- | --- |
| **SSOT** | `design/` | TypeScript models (source of truth) = requirement/design definitions | - |
| **Human-readable artifacts** | `docs/` | Markdown/Mermaid (for review) | Yes |
| **Machine-readable artifacts** | `specs/` | JSON/JSON Schema for consistency checking | Yes |
| **Implementation code** | `src/` | Application implementation (not managed by speckeeper) | - |
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="SPEC-107"-->
> **Note**: speckeeper does not generate implementation code. Implementation code is generated from external SSOT by micro-contracts (API contracts) or ORM (DB connections).
<!--@embedoc:end-->

### 7.3 CI Definition

<!--@embedoc:ssot_output file="ssot/generated/cli-command-ci-list.md"-->
- Execute the following in GitHub Actions (or equivalent)
  - `lint` (Design consistency)
  - `build` (Generate docs/specs)
  - `drift` (Detect manual edits to artifacts)
  - `check` (External SSOT consistency check)
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 8. Functional Requirements

<!--@embedoc:ssot_text id="SPEC-108"-->
This chapter defines the **common system functionality** that the speckeeper framework (`src/`) should implement.

> **Note**: For specific field definitions and usage examples of individual models (Requirement, Entity, Screen, etc.),
> see **[Model Definition Examples](model-guide.md)**.
<!--@embedoc:end-->

<!--@embedoc:ssot_output file="ssot/generated/requirement-spec-chapter.md"-->
### 8.1 Common Requirements (All Models)

#### COMMON-100: Common Requirements (All Models)

Defines common requirements that apply to all models.

- **COMMON-100-01**: All child requirements (COMMON-101, COMMON-102, COMMON-104) are satisfied [review]

#### COMMON-101: ID Management

All model elements have a unique `id` and provide ID-based reference and consistency checking

- **COMMON-101-01**: All model elements have a unique id [test]
- **COMMON-101-02**: id follows conventions (e.g., REQ-OBS-001, ENT-ORDER, COMP-API) [test]
- **COMMON-101-03**: References are expressed by ID and reference integrity checking is provided [test]
- **COMMON-101-04**: ID changes detect all reference locations via reference integrity check (lint) [test]

**Impact of ID Changes**
- ID changes detect all reference locations via reference integrity check (lint)
- **Change Impact Analysis CLI**: `speckeeper impact {ID}` lists the impact scope

#### COMMON-102: Phase Management

Set phase (REQ/HLD/LLD/OPS) on models and verify phase gates

- **COMMON-102-01**: Phase can be handled as REQ | HLD | LLD | OPS [test]
- **COMMON-102-02**: Can set phase in model definition and verify phase gate [test]
- **COMMON-102-03**: TBD is allowed/prohibited at specified phase [test]

#### COMMON-104: Model Definition

Define and register project-specific models in TypeScript

- **COMMON-104-01**: Can define models by inheriting from Model base class [test]
- **COMMON-104-02**: Can define runtime validation with Zod schema [test]
- **COMMON-104-03**: Can define model-specific lint rules [test]
- **COMMON-104-04**: Can define model-specific renderers (text output functions) [test]
- **COMMON-104-05**: Can define external SSOT consistency checkers (optional) [test]
- **COMMON-104-06**: Can register as models: [...] in speckeeper.config.ts [demo]
- **COMMON-104-07**: Registered models become targets of lint/build/drift/check [test]
- **COMMON-104-08**: Can set modelLevel on models to enable relation constraint verification [test]
- **COMMON-104-09**: Can get model level (L0/L1/L2/L3) via Model.level property [test]

**Model Definition Components**

| Element | Required | Description |
|---------|----------|-------------|
| `id` | ✓ | Unique identifier for the model |
| `name` | ✓ | Model name (for display) |
| `idPrefix` | ✓ | ID prefix (e.g., `REQ-`, `ENT-`) |
| `schema` | ✓ | Zod schema |
| `modelLevel` | | Model level (L0/L1/L2/L3) - Used for relation constraint verification |
| `lintRules` | | Model-specific lint rules |
| `renderers` | | Renderers (text output functions) |
| `externalChecker` | | External SSOT consistency checker |

**Defined Models (design/_models/)**

The following models are defined in this project:

| Model | ID Prefix | Purpose |
|-------|-----------|---------|
| Requirement | `REQ-` | Requirement definition |
| UseCase | `UC-` | Use case |
| Term | `TERM-` | Term definition |
| Architecture | `COMP-`/`LAYER-` | Architecture |
| ConceptModel | `ENT-`/`REL-` | Concept model |
| Screen | `SCR-` | Screen definition |
| ProcessFlow | `FLOW-` | Process flow |
| APIRef | `API-` | API reference (external SSOT) |
| TableRef | `TBL-` | Table reference (external SSOT) |
| IaCRef | `IAC-` | IaC reference (external SSOT) |
| BatchRef | `BATCH-` | Batch reference (external SSOT) |

**Runbook model definition example**

```typescript
// Model definition example
import { z } from 'zod';
import { Model } from 'speckeeper';

const RunbookSchema = z.object({
  id: z.string(),
  title: z.string(),
  severity: z.enum(['critical', 'high', 'medium', 'low']),
  symptoms: z.array(z.string()),
  steps: z.array(z.object({
    order: z.number(),
    action: z.string(),
    verification: z.string().optional(),
  })),
});

class RunbookModel extends Model<typeof RunbookSchema> {
  id = 'runbook';
  name = 'Runbook';
  idPrefix = 'RB';
  schema = RunbookSchema;
  
  lintRules = [
    {
      id: 'runbook-has-steps',
      severity: 'error',
      message: 'Runbook must have at least one step',
      check: (spec) => spec.steps.length === 0,
    },
  ];
  
  renderers = [
    {
      format: 'markdown',
      render: (specs, ctx) => specs.map(s => `# ${s.title}\n${s.symptoms.join('\n')}`).join('\n'),
    },
  ];
}
```

> [Model definition examples](model-guide.md)

#### COMMON-105: Project Initialization

Initialize a new speckeeper project with starter templates and basic model definitions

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

**Generated Files**

| Path | Description |
|------|-------------|
| `design/` | Design directory root |
| `design/_models/` | Model definitions directory |
| `design/_models/requirement.ts` | Requirement model |
| `design/_models/usecase.ts` | UseCase and Actor models |
| `design/_models/entity.ts` | Entity model |
| `design/_models/component.ts` | Component model |
| `design/_models/term.ts` | Term model |
| `design/_models/index.ts` | Model exports |
| `design/index.ts` | Design entry point |
| `design/requirements.ts` | Sample requirements |
| `speckeeper.config.ts` | Configuration file |
| `package.json` | Package manifest (if not exists) |
| `tsconfig.json` | TypeScript configuration |

The `package.json` depends on `speckeeper` in the version of the CLI that ran `init` (`^x.y.z`). `--format yaml` writes `design/requirements.yaml` and a `design/index.ts` that loads it in place of the TypeScript data. `init` exits 1 and writes nothing when the project is already initialized and `--force` is not given, or when the templates are missing.

**Project initialization examples**

```bash
# Initialize a new project
npx speckeeper init

# Force overwrite existing files
npx speckeeper init --force
```

#### COMMON-106: Artifact Class-Based Scaffold

Scaffold generates model files from a common base template based on artifact class specified in mermaid flowchart, replacing fixed node-to-template mappings

- **COMMON-106-01**: Scaffold recognizes artifact class on mermaid flowchart nodes and generates model files from a common base template [test]
- **COMMON-106-02**: Artifact class is used for: (1) aggregating same-class nodes into one model file, (2) deriving model/file names from class name, (3) selecting checker bindings for external nodes [test]
- **COMMON-106-03**: Multiple nodes with same artifact class are aggregated into a single model file [test]
- **COMMON-106-04**: Nodes without artifact class are generated with base template using node ID as model name [test]
- **COMMON-106-05**: Model name is PascalCase of node ID/class name, file name is kebab-case (e.g., class "requirement" → Model "Requirement", file "requirement.ts") [test]
- **COMMON-106-06**: NODE_ALIAS (fixed node ID to template mapping) is removed [test]
- **COMMON-106-07**: TEMPLATE_META (fixed template name to level/type/filename registry) is removed [test]
- **COMMON-106-08**: CHECKER_ALIAS (fixed external node ID to checker template mapping) is removed [test]
- **COMMON-106-09**: Fixed model template functions (requirement.ts, usecase.ts, term.ts, etc.) are removed; only base template remains [test]

#### COMMON-107: Core-Provided Model Factories

speckeeper core provides generic lint rule, exporter, schema, test checker, and coverage checker factories to simplify model definitions

- **COMMON-107-01**: Core provides generic lint rule factories: field required check, array min length check, ID format check, child element ID format check [test]
- **COMMON-107-02**: Core provides generic exporter factories: markdown single exporter (declarative title/metadata/section), markdown index exporter (declarative table columns) [test]
- **COMMON-107-03**: Core provides common schema base (id, name, description, relations) that models extend with custom fields [test]
- **COMMON-107-04**: Core provides test verification common logic (test file search, spec ID reference check, test result parsing for JSON and JUnit XML) usable by specifying test file path only [test]
- **COMMON-107-05**: Core provides relation-based coverage checker common logic (coverage calculation against all IDs of target model) [test]
- **COMMON-107-06**: All core-provided factories are optional; custom logic can coexist with core factories [test]

The spec ID reference check and the test result parsing do not take a longer ID for a shorter one. In a test title, an ID counts when no letter, digit or `-` touches it and no `.` followed by a digit comes after it (`FR-1` is not found in `FR-10`, `FR-1.2` or `FR-1-01`). In the name of a result file, `-` and `.` also join the ID to the words around it (`auth-FR-001.test.ts`, `FR-001-login.test.ts`), so only a letter or digit that touches it, or `-` or `.` followed by a digit after it, makes it another ID.

#### COMMON-108: scaffold は、Markdown の Mermaid の flowchart を読む

scaffold は Markdown の mermaid の code block から flowchart を取り出し、向き・node の ID と題（題の無い初出の node は後の題を採る）・題付きの単方向と双方向の辺・classDef・class の割り当てを読む。node の ID と class の名前の文字の規則に合わない class の行は読まない。flowchart の無い Markdown は無しを返す。

- **COMMON-108-01**: test/scaffold/mermaid-parser.test.ts の試験が成功する。 [test]

#### COMMON-109: scaffold は、辺の題を関係の種別に読み替え、合わない辺を警告する

scaffold は、辺の題を大文字と小文字を区別せずに関係の種別に読み替え、管理する node に掛かる辺の題がどの種別にも当たらない時は警告して relatedTo とする。管理しない node どうしの辺の題は検査しない。verifiedBy の先が試験の node（class・ID・題のどれかが試験を表す物）でない場合も警告する。

- **COMMON-109-01**: test/scaffold/edge-vocabulary.test.ts の「category helpers」「normalizeLabel」「resolveEdges」の試験が成功する。 [test]

#### COMMON-110: scaffold は、subgraph の題から model のレベルを決める

scaffold は、node の在る subgraph の題の語（大文字と小文字を区別しない）から model のレベルを L0〜L3 に決め、subgraph が無いか語が当たらない時は L0 とする。model の ID の接頭辞は node の ID を大文字と小文字のまま使う。

- **COMMON-110-01**: test/scaffold/template-registry.test.ts の「subgraph level inference」「idPrefix derivation」「inferLevelFromSubgraph」の試験が成功する。 [test]

#### COMMON-111: scaffold は、--format の形で spec の data の file を書く

`scaffold --format yaml` は、spec の data を YAML の file に、入口の index.ts を loadYamlDir で読む形に書く。既定の ts では TypeScript の data と import の index.ts を書く。model の定義はどちらでも TypeScript で書く。

- **COMMON-111-01**: test/scaffold/yaml-format.test.ts の試験が成功する。 [test]

#### COMMON-112: new は、次の番号の ID を持つ要素の file を 1 つ作る

`speckeeper new <model の ID>` は、model の接頭辞と、同じ形の既存の ID の最大の番号の次の番号（桁は最大の ID に合わせる。無ければ 001）で ID を決め、そのまま compile できる TypeScript の要素を書く。--name は要素の名前にする。登録の無い model の ID と、既に在る file は失敗にし、上書きしない。

- **COMMON-112-01**: test/cli/new.test.ts の試験が成功する。 [test]

#### COMMON-113: 契約に合わない引数の組み合わせを、command を動かす前に失敗にする

CLI は、契約に無い option、余分な引数、必須の引数か option の不足、同時に使えない option の組を、command を動かす前に契約の入力の誤りの終了コード（2 を宣言した command は 2、ほかは 1）で終える。ssot の command は誤りを JSON で出す。繰り返しの option は、続けて書いた値と、繰り返して書いた値を、書いた順に全部受け取る。

- **COMMON-113-01**: test/cli/declared-values.test.ts の「options the contract does not declare」「invocations that leave out or combine what the contract constrains」「several values after one repeated option」の試験が成功する。 [test]

#### COMMON-114: 共通の語彙の型を公開する（優先度とリンクは schema も）

優先度（must・should・could・wont）と、ほかの要素へのリンク（種別・ID・表示名）は型と schema を、検査の結果（重大度・code・文・ID・候補）と、種類ごとのモデルの一覧は型だけを、package の入口から公開する。

### 8.2 External SSOT Reference

#### MODEL-200: External SSOT Reference

Can define references to external SSOT (OpenAPI, DDL, IaC, etc.)

- **MODEL-200-01**: Provides basic interfaces for APIRef/TableRef/IaCRef/BatchRef [test]
- **MODEL-200-02**: Can set file path and identifier for referenced target [test]
- **MODEL-200-03**: Can associate with related components and entities [test]

| Reference | Target | Main Consistency Checks |
|-----------|--------|------------------------|
| `APIRef` | OpenAPI | operationId existence, Entity consistency |
| `TableRef` | DDL/Prisma | Table existence, column consistency |
| `IaCRef` | CloudFormation/Terraform | Resource existence, type consistency |
| `BatchRef` | Step Functions/EventBridge | Definition existence, schedule consistency |

> [External SSOT Validation](../README.md#external-ssot-validation-check)

#### MODEL-201: External SSOT Path Configuration

External SSOT file paths (OpenAPI, DDL, test code, etc.) are configured in speckeeper.config.ts, not in mermaid flowcharts

- **MODEL-201-01**: External SSOT file paths are defined in speckeeper.config.ts via ExternalSsotPaths [test]
- **MODEL-201-02**: Mermaid flowchart is scaffold-only and does not contain runtime configuration such as file paths [review]

The relative paths of the config are resolved against the folder of the project: the folder of the config file found by searching from the current directory upwards, or the current directory with `--config` and without a config file. Paths given on the command line stay relative to the current directory.

### 8.3 Generation (build)

#### BUILD-300: Generation (build)

Generate "human-readable artifacts (docs/)" and "machine-readable artifacts (specs/)" from TS models

- **BUILD-300-01**: Can output human-readable artifacts (docs/) [test]
- **BUILD-300-02**: Can output machine-readable artifacts (specs/) [test]
- **BUILD-300-03**: Manual editing of artifacts is prohibited (subject to drift check) [review]

#### BUILD-301: Rendering Feature for External Programs

Models provide text rendering functionality callable from external programs

- **BUILD-301-01**: Can define rendering functions in Model class via renderers property [test]
- **BUILD-301-02**: Rendering can be invoked via common interface from external programs [test]
- **BUILD-301-03**: Rendering results switch internally based on model class [test]
- **BUILD-301-04**: Output format can be specified via format parameter [test]
- **BUILD-301-05**: Regeneration produces identical content (idempotency) [test]

**Design Policy**

- speckeeper itself does not directly generate documents (docs/)
- External programs (template engines, etc.) invoke model rendering functionality to generate documents
- Model-specific rendering logic is consolidated in `design/_models/`
- Common rendering interface (`Renderer`) is provided

**Rendering Interface**

| Method | Description |
|--------|-------------|
| `model.render(format, specs, ctx)` | Render in specified format |
| `model.hasRenderer(format)` | Check if format is available |
| `model.getAvailableFormats()` | List available formats |

**RenderContext**

| Property | Description |
|----------|-------------|
| `params` | Parameters (filter conditions, etc.) |
| `markdown.table()` | Markdown table generation helper |

**Rendering functionality definition and invocation example**

```typescript
// Model renderers definition example
protected renderers: Renderer<MySpec>[] = [
  {
    format: 'table',
    render: (specs, ctx) => ctx.markdown.table(
      ['ID', 'Name'],
      specs.map(s => [s.id, s.name])
    ),
  },
  {
    format: 'list',
    render: (specs, _ctx) => specs.map(s => `- ${s.id}: ${s.name}`).join('\n'),
  },
];

// Invocation example from external program
import { myModel } from '../design/_models/my-model.ts';

const table = myModel.render('table', specs, ctx);
const list = myModel.render('list', specs, ctx);
```

#### BUILD-302: Machine-readable Artifacts (specs/)

Generate JSON Schema and requirement definitions from concept model entities

- **BUILD-302-01**: Entity attributes are mapped to JSON Schema properties [test]
- **BUILD-302-02**: Can output reference resolution graph (specs/index.json) [test]

| Output | Content |
|--------|---------|
| `specs/schemas/entities/` | JSON Schema (concept Entity common vocabulary) |
| `specs/index.json` | Reference resolution graph (ID list and reference relations for all models) |

> **Note**: speckeeper **does not generate implementation code**.
> Implementation code is generated by external tools from external SSOT:
> - API contract → External tools (generated from OpenAPI)
> - DB connection → ORM/DDL tools (generated from DDL/Prisma)

#### BUILD-303: 製品が動かす検査と雛形を、契約から事前に生成する

lint の共通の検査（contracts/ の Contract）と、scaffold が書く file の雛形（renderers/scaffold/ の Renderer Contract）は、`npm run ssot:generate` で src/ssot/generated と src/scaffold/generated に生成して package に含め、動かす時に Contract を解釈しない。`npm run ssot:check` は、生成物が Contract と合わない時に失敗にする。契約に書けない処理（入出力と外部の命令、外部の処理系の呼び出し、再帰と収束するまでの反復、型が実行時まで決まらない値の走査、実行時の値に対する正規表現、契約の言語で計算量が悪くなる処理、契約の言語に語彙の無い処理）だけを TypeScript に置く。

- **BUILD-303-01**: npm run ssot:check が差分なしで終わる。 [demo]

#### BUILD-304: 内容の変わった file だけを書き、作成・更新・変更なしを数える

生成する file は、folder が無ければ作り、同じ内容の file が在る時は書かない。書いた結果を、作成・更新・変更なしの別と、その件数で返す。

### 8.4 Lint/Validation

#### LINT-400: Lint/Validation

Provides lint functionality to verify model consistency

- **LINT-400-01**: Can verify common lint items [test]
- **LINT-400-02**: Can define and execute model-specific custom lint rules [test]

#### LINT-401: Common Lint Items

Verify common lint items that apply to all models

- **LINT-401-01**: Verify IDs are not duplicated within the same type [test]
- **LINT-401-02**: Verify IDs follow conventions [test]
- **LINT-401-03**: Verify referenced targets exist [test]
- **LINT-401-04**: Verify no circular references exist [test]
- **LINT-401-05**: Verify no TBDs remain at specified phase [test]
- **LINT-401-06**: Detect orphan elements (entities without relations, etc.) [test]

| Check Item | Description |
|------------|-------------|
| ID Uniqueness | IDs are not duplicated within the same type |
| ID Format | IDs follow conventions |
| Reference Integrity | Referenced targets exist |
| Circular Reference | No circular references |
| Phase Gate | No TBDs remain at specified phase |
| Orphan Elements | Detect entities without relations, etc. |
| Schema Validation | Specs written in TypeScript conform to the model's schema (YAML / JSON specs are validated when loaded); a violating spec is not passed to the model's lint rules |

#### LINT-402: Custom Lint Rules

Each model can define lintRules to verify model-specific constraints

- **LINT-402-01**: Can set lintRules in Model definition [test]
- **LINT-402-02**: Can set severity (error/warning/info) [test]
- **LINT-402-03**: Lint results include rule ID, message, and target ID [test]

**Custom lint rule definition example**

```typescript
lintRules: LintRule<T>[] = [
  {
    id: 'rule-id',
    severity: 'error' | 'warning' | 'info',
    message: 'Error message',
    check: (spec) => /* true if problem exists */,
  },
];
```

#### LINT-403: lint は、結果を text・json・github の形で出す

`lint --format json` は、件数と全部の結果を 1 つの JSON の文書で、pipe に大きな結果を書く時も途中で切らずに出す。`--format github` は、1 件を 1 行の workflow command にし、文と ID の `%`・CR・LF を escape する。

- **LINT-403-01**: test/cli/lint.test.ts の「lint --format github writes one workflow command a finding」と、test/cli/config-load.test.ts の「writes the whole -f json report into a pipe when lint fails」の試験が成功する。 [test]

#### LINT-404: 登録したモデルの spec が 1 件も無い事を知らせる

lint と check は、登録したモデルのどれにも spec が無い時、その事を stderr に知らせる。失敗にも警告の数にも入れず、check は source の検査を続ける。

- **LINT-404-01**: test/cli/verification.test.ts の「a project whose registered models have no spec」の試験が成功する。 [test]

#### LINT-405: TypeScript で書いた spec を、モデルの schema で検査する

lint は、TypeScript で書いた spec がモデルの schema に合わない時、規則 schema の error にし、その spec をモデルの lintRules に渡さない。規則が見る data は、書いたままの物で、schema の変換の結果ではない。YAML と JSON の spec は、読み込む時に検査する。

### 8.5 Drift Check

#### DRIFT-500: Drift Check

Detect if artifacts (docs/, specs/) have been manually edited

- **DRIFT-500-01**: After build execution, detect differences between generated docs//specs/ and committed files [test]
- **DRIFT-500-02**: Fail CI when differences are found [test]
- **DRIFT-500-03**: Output message prompting to "regenerate and commit" [test]
- **DRIFT-500-04**: Manual editing of artifacts is prohibited (detected by drift) [review]

### 8.6 External SSOT Consistency Check

#### CHECK-600: External SSOT Consistency Check

Verify consistency between TS models (external SSOT references) and external SSOT (OpenAPI, DDL, IaC, etc.)

- **CHECK-600-01**: Existence check (referenced items exist in external artifacts) [test]
- **CHECK-600-02**: Type check (expected type/class/category matches) [test]
- **CHECK-600-03**: Constraint check (non-functional/guardrails are satisfied) [test]

#### CHECK-601: Three Categories of Consistency Check

All external SSOT consistency checks are uniformly composed of existence, type, and constraint categories

- **CHECK-601-01**: Existence: Referenced items exist in external artifacts [test]
- **CHECK-601-02**: Type: Expected type/class/category matches [test]
- **CHECK-601-03**: Constraints: Non-functional/guardrails are satisfied [test]

| Category | Content | Examples |
|----------|---------|----------|
| **Existence** | Referenced items exist in external artifacts | operationId existence, table existence |
| **Type** | Expected type/class/category matches | resourceType match, columnType match |
| **Constraints** | Non-functional/guardrails are satisfied | Encryption required, PII classification |

#### CHECK-602: Check Command

Provide CLI command to execute external SSOT consistency check

- **CHECK-602-01**: speckeeper check runs external SSOT consistency check for all models [test]
- **CHECK-602-02**: speckeeper check [type] scans only the configured sources of that type (openapi, ddl, annotation, or a custom source type) [test]
- **CHECK-602-03**: Type argument corresponds to check categories, not model IDs [review]
- **CHECK-602-04**: Only models with externalChecker are targeted [test]

Sources are scanned even when there is no spec, so a configured file that does not exist fails the check. When models are registered but none of them has a spec, `check` and `lint` say so on stderr without changing the result. Specs may share a lookup key; a match on it counts for each of them.

An annotation names whole IDs: letters, digits, `_` and `-`, joined by `.` into one ID (`FR-1.2` is not `FR-1`); a period that ends a sentence is not part of the ID. A word with a `.` that is not a spec ID ends the list of the built-in annotation patterns.

**Check command examples**

```bash
# External SSOT consistency check for all models
speckeeper check

# Scan the sources of one type only
speckeeper check openapi         # OpenAPI sources only
speckeeper check ddl             # DDL sources only
speckeeper check annotation      # Annotated code and tests only
```

#### CHECK-603: External Checker

Each model can define externalChecker to implement consistency check with external SSOT

- **CHECK-603-01**: Can set externalChecker in Model definition [test]
- **CHECK-603-02**: externalChecker includes target file reading and check logic [test]
- **CHECK-603-03**: Check results include success, errors, warnings [test]
- **CHECK-603-04**: speckeeper check command auto-detects and runs models with externalChecker [test]

**External Checker Structure**

| Property | Description |
|----------|-------------|
| `sourcePath` | Function that returns the target file path |
| `check` | Check logic body |

**External checker definition example**

```typescript
// design/_models/test-ref.ts
protected externalChecker: ExternalChecker<TestRef> = {
  targetType: 'test',
  sourcePath: (spec) => spec.source.path,
  check: (spec): CheckResult => {
    const errors: CheckResult['errors'] = [];
    const warnings: CheckResult['warnings'] = [];
    const basePath = process.cwd();

    // 1. Check test file existence
    const pattern = spec.source.path;
    const testFiles = glob.sync(pattern, { cwd: basePath });

    if (testFiles.length === 0) {
      errors.push({
        message: `Test file(s) not found: ${pattern}`,
        specId: spec.id,
        field: 'source.path',
      });
      return { success: false, errors, warnings };
    }

    // ... requirement mention, test case pattern and test result checks

    return {
      success: errors.length === 0,
      errors,
      warnings,
    };
  },
};
```

#### CHECK-604: Coverage Verification

Use Model class coverageChecker to verify cross-model coverage

- **CHECK-604-01**: Execute coverage verification with speckeeper check --coverage [test]
- **CHECK-604-02**: Define coverageChecker interface in Model class [test]
- **CHECK-604-03**: Auto-detect and execute models with coverageChecker [test]
- **CHECK-604-04**: Calculate and display coverage rate (%) [test]
- **CHECK-604-05**: List uncovered items [test]

**coverageChecker Design**

| Property | Description |
|----------|-------------|
| `targetModel` | Target model ID for coverage ('requirement', etc.) |
| `description` | Coverage check description |
| `check` | Coverage check function (receives registry of all models) |

**Example: TestRef model coverageChecker**

Verifies that acceptanceCriteria with `verificationMethod: 'test'` specific to design/
are covered by TestRef.testCasePatterns.
Coverage logic is defined in each project's design/.

**Pass and fail**

`check --coverage` fails when the rate of a coverage checker or the transitive coverage is below `coverage.threshold`. The built-in rates (`relationCoverage` and transitive coverage) are compared unrounded and shown cut off to a whole percent. The `targetModel` of `relationCoverage` must be a registered model or a model of the specs; a registered model without specs counts as 100%. Transitive coverage is computed with or without `sources`.

**Coverage verification command execution example**

```bash
# Coverage verification
speckeeper check --coverage

# Output example
Test Coverage Report
─────────────────────────────────────
Total testable criteria:  70
Covered by TestRef:       70
Not covered:              0

Coverage: 100%
```

#### CHECK-605: Model-Integrated Check Architecture

External SSOT and test verification logic is integrated into _models/ definitions, eliminating the separate _checkers/ directory

- **CHECK-605-01**: Scaffold does not generate _checkers/ directory [test]
- **CHECK-605-02**: Verification logic is included in _models/ model definitions [test]
- **CHECK-605-03**: speckeeper check uses verification logic from _models/ model definitions only [test]
- **CHECK-605-04**: speckeeper check does not reference _checkers/ directory [test]
- **CHECK-605-05**: Checker template functions (src/scaffold/templates/checkers/) are removed; checker logic moves to core DSL (src/core/dsl/) [test]

#### CHECK-1000: External Checker Implementation

speckeeper check validates the specs against OpenAPI and DDL files through the global scan of the sources declared in speckeeper.config.ts (the openapi and ddl scanners) and the deepValidation of the models, which replaced the per-model checker factories

- **CHECK-1000-01**: All child requirements (CHECK-1001~CHECK-1019) are satisfied [review]

#### CHECK-1001: OpenAPI YAML/JSON Parsing

The openapi scanner reads a source file whose name ends with .json as JSON and any other source file as YAML

- **CHECK-1001-01**: YAML format OpenAPI files are parsed successfully [test]
- **CHECK-1001-02**: JSON format OpenAPI files are parsed successfully [test]

#### CHECK-1002: OpenAPI Spec ID Verification

The openapi scanner finds a spec ID by operationId, path segment, schema name and x-spec-id

- **CHECK-1002-01**: Spec ID found via operationId [test]
- **CHECK-1002-02**: Spec ID found via exact path segment match [test]
- **CHECK-1002-03**: Spec ID found via schema name [test]
- **CHECK-1002-04**: Spec ID found via x-spec-id extension [test]

#### CHECK-1003: OpenAPI Missing Spec ID Warning

check warns that a spec ID is not found in any configured source for each spec ID that no source holds and that transitive coverage does not cover; the warning alone does not fail the run

- **CHECK-1003-01**: Warning reported when spec ID is not found [test]

#### CHECK-1004: OpenAPI Method Check

With the deepValidation of its model, an openapi match is checked for the HTTP method that the mapper names; a path that has other methods only is warned as a method mismatch

- **CHECK-1004-01**: Method check is opt-in via mapper config [test]
- **CHECK-1004-02**: Warning reported for method mismatch [test]

A match on a schema name, a path segment or an `x-spec-id` outside an operation carries no operation. Deep validation then evaluates the operation the mapper names with `path` and `method`; if the path has other methods only, that is a method mismatch warning. When none of a spec's OpenAPI matches offers an operation to evaluate, the check fails with an error. A mapping without `method`, `parameters` and `responseProperties` evaluates nothing.

#### CHECK-1005: OpenAPI Parameter/Response Check

With the deepValidation of its model, an openapi match is checked for the parameter names and the response property names and types that the mapper names; types are compared by containment

- **CHECK-1005-01**: Parameter check is opt-in via mapper config [test]
- **CHECK-1005-02**: Response property check is opt-in via mapper config [test]
- **CHECK-1005-03**: Type containment is used for type comparison [test]

#### CHECK-1006: OpenAPI Mismatch Warnings

The deep validation of an openapi match warns for a missing or other HTTP method, a missing parameter, a missing response property and a type that does not contain the type of the spec

- **CHECK-1006-01**: Warning for missing/wrong HTTP method [test]
- **CHECK-1006-02**: Warning for missing request parameter [test]
- **CHECK-1006-03**: Warning for missing response property [test]
- **CHECK-1006-04**: Warning for type mismatch [test]

#### CHECK-1007: OpenAPI File Not Found Error

A pattern of the paths of a source that matches no file is an error of check (Source file not found)

- **CHECK-1007-01**: Error reported with missing file path [test]

#### CHECK-1008: OpenAPI Parse Failure Error

An openapi source file that cannot be parsed or holds no document is an error of check (Failed to load)

- **CHECK-1008-01**: Error reported for invalid YAML [test]
- **CHECK-1008-02**: Error reported for empty file [test]

#### CHECK-1009: SQL DDL Parsing

The ddl scanner parses DDL with node-sql-parser and extracts the tables with their columns and column types

- **CHECK-1009-01**: DDL parsed with node-sql-parser [test]
- **CHECK-1009-02**: Table names, column names, and column types extracted [test]

#### CHECK-1010: SQL Table Existence Check

The ddl scanner finds a spec ID (or its lookup key) as a table name, case-insensitive and with the schema prefix stripped

- **CHECK-1010-01**: Warning when referenced table is missing [test]

#### CHECK-1011: SQL Column Existence Check

With the deepValidation of its model, a ddl match is checked for the columns that the mapper names; a missing column is warned

- **CHECK-1011-01**: Warning when referenced column is missing [test]
- **CHECK-1011-02**: Column check skipped when table is missing [test]

#### CHECK-1012: SQL Type Consistency Check

With the deepValidation of its model and checkTypes, a column type is checked by containment

- **CHECK-1012-01**: Type check is opt-in via checkTypes config [test]
- **CHECK-1012-02**: Wider DDL type accepted (SMALLINT→INT OK) [test]
- **CHECK-1012-03**: Narrower DDL type produces warning (INT→SMALLINT NG) [test]

The type of the DDL must hold every value of the type the spec gives. Where both give a length, the DDL must not be shorter for the same type name, and `CHAR`, `VARCHAR` and `TEXT` compare the lengths across the type names too. `DECIMAL` (`NUMERIC`) must have at least the integer digits (precision − scale) and the scale of the spec, an omitted scale being 0.

#### CHECK-1013: SQL Checker Warnings

A table that no ddl source holds is warned as a spec ID not found in any configured source; with the deepValidation of its model, a missing column and a column type that does not contain the type of the spec are warned

- **CHECK-1013-01**: Warning for missing table [test]
- **CHECK-1013-02**: Warning for missing column [test]
- **CHECK-1013-03**: Warning for type mismatch [test]

#### CHECK-1014: SQL File Not Found Error

A pattern of the paths of a ddl source that matches no file is an error of check (Source file not found), as for every source

- **CHECK-1014-01**: Error reported with missing file path [test]

#### CHECK-1015: SQL Parse Failure Graceful Degradation

When node-sql-parser rejects a DDL file, the ddl scanner extracts the tables with a regular expression and warns that it fell back

- **CHECK-1015-01**: Regex fallback used when parser fails [test]
- **CHECK-1015-02**: Warning emitted for parse fallback [test]

#### CHECK-1016: Checker Pattern Consistency

The global scan treats every source the same way: it lists the files of the paths, loads each file and lets the scanner of the source type find the spec IDs

- **CHECK-1016-01**: OpenAPI checker follows file→parse→verify pattern [test]
- **CHECK-1016-02**: SQL checker follows file→parse→verify pattern [test]

#### CHECK-1017: Source Path Fallback

Both checkers use sourcePath from checker config, falling back to hardcoded defaults

- **CHECK-1017-01**: Config sourcePath used when provided [test]
- **CHECK-1017-02**: Default path used when no config [test]

#### CHECK-1018: Minimal New Dependencies

Only node-sql-parser added as new runtime dependency (>100K weekly downloads)

- **CHECK-1018-01**: Only node-sql-parser added as new dependency [review]

#### CHECK-1019: Checker Documentation Accuracy

The README describes the sources of the global scan, the built-in scanners and their deep validation, and scaffold-mermaid-spec.md describes the entries under sources that the checker binding comments point to

- **CHECK-1019-01**: README checker table describes validation levels [review]
- **CHECK-1019-02**: scaffold-mermaid-spec.md Section 7 describes validation levels [review]

#### CHECK-606: annotation の source は、コメントの注釈から spec ID を読む

`annotation` の source は、`@verifies`・`@implements`・`@traces` の後の spec ID を、コメントの形（`//`・`#`・`--`・`/* */`・`<!-- -->`）に依らず、空白かカンマで区切った一覧として file と行とともに読む。ID は全体を読み（`FR-1.2` は `FR-1` でない）、spec ID でない `.` を含む語で一覧を終える。source の contentPatterns が在ると既定の形に代えてそれで読み、exclude の file は読まない。

- **CHECK-606-01**: test/unit/annotation-checker.test.ts の試験が成功する。 [test]

#### CHECK-607: check --coverage は、関係をたどる網羅と閾値で成否を決める

`check --coverage` は、source に在る spec を直接の網羅とし、coverage.transitiveRelations の関係で自分を指す spec の全部が網羅された spec を、段を重ねて網羅に数える。この割合とモデルの coverageChecker の割合を、丸めずに coverage.threshold（既定 80）と比べ、下回ると失敗にする。設定に無い種類を指した場合と、relationCoverage の targetModel が登録したモデルでも spec のモデルでもない場合も失敗にし、spec の無い登録済みのモデルは 100% とする。

- **CHECK-607-01**: test/core/dsl/checkers.test.ts の「computeTransitiveCoverage」の試験が成功する。 [test]
- **CHECK-607-02**: test/cli/check-sources.test.ts の「check --coverage fails when it measures nothing or too little」と、test/cli/verification.test.ts の CHECK-604 の試験（丸めない比較・targetModel・source の無い場合）が成功する。 [test]

#### CHECK-608: モデルの lookupKeys で、source の種類ごとに探す名前を変える

モデルの lookupKeys が在る source の種類では、spec の ID でなく、その名前で source を探し、見つかった物を元の spec の ID の一致として報告と深い検査に渡す。lookupKeys の無い種類では ID で探す。同じ名前を持つ spec が複数在る時は、一致を全部の spec に数える。

- **CHECK-608-01**: test/core/dsl/checkers.test.ts の「runGlobalScan with lookupKeyMap」と、test/cli/verification.test.ts の「specs that share a lookup key」の試験が成功する。 [test]

#### CHECK-609: check は、text と同じ判定を JSON でも出す

`check --format json` は、契約（cli-contract.yaml の components.schemas.CheckReport）の形の JSON の文書 1 つだけを標準出力に出す。実行の見出しと知らせは標準エラーに出す。失敗と警告、件数、終了コードは text の時と同じ判定から作り、別に数え直さない。`--format` を書かない時と text の出力は変えない。

頭には、道具の版と commit（取り出している commit と、それに入っていない変更の file の数。git のリポの外では null）を置く。失敗と警告は 1 件ごとに、見つけた物・重大度・code・ID・欄・文と、場所（文が挙げる file と行。無い時は、その ID が書かれている file と行）を別の欄に分ける。

ssot の欄が在る時は、数え方の段（coverage.mode。coverage を書かない時は none）、coverage.criteria と coverage.evidence の値、requireRequirementTrace を緩めている時の理由と届かない物の件数、種類と言語ごとの件数と割合、要求 1 件ごとの判定を出す。割合は 0.1% の単位で切り捨て、数える物が無い時は null とする。Contract の binding の無い種類は `bound: false` とし、0 件が満たされた物と区別する。

要求の判定は 3 つとする。met（済み）は、実装が在り、求める試験（results を読む時は成功した結果）か、試験以外で確かめる要求では全部の受け入れ条件の記録が在り、coverage を書いた時はそれが掛かる全部の言語で揃い、criteria が error なら試験で確かめる受け入れ条件の全部に試験が、evidence が error なら求める記録の全部が在る物。none（無し）は、実装も試験も記録も無い物。partial（一部）は、その間の物。

- **CHECK-609-01**: test/cli/check-json.test.ts の「says what the text says, in the form of the contract」で、ssot の無い設定・coverage の無い設定・markers・results・知らない mode の全部で、標準出力が契約の形の JSON だけになり、失敗の行と件数と終了コードが text と一致する。 [test]
- **CHECK-609-02**: test/cli/check-json.test.ts の「gives the verdict of each requirement, with its languages and its criteria」「counts by the results in the mode results, and by the annotations without coverage」「takes a language and a criterion without a test into the verdict, and the criterion only when it fails」「gives the methods of a criterion with several, and takes a record that one asks for into the verdict only when its lack fails」の試験が成功する。 [test]
- **CHECK-609-03**: test/cli/check-json.test.ts の「gives the commit and the number of the files that changed after it, and null outside a repository」の試験が成功する。 [test]
- **CHECK-609-04**: test/cli/check-json.test.ts の「gives the places of an issue as fields」で始まる試験が成功する。 [test]

- `check --coverage` also verifies the coverage of the specs (see [Transitive coverage](#transitive-coverage)).
- `check --format json` writes the same failures, counts and exit code as one JSON document, for CI and other tools. Its form is `CheckReport` in the [CLI reference](./docs/cli-reference.md#checkreport).
- `convert` fails when the output file already exists.

`check` の結果は次のとおりです。

- 失敗の行には、項目の ID の後に、失敗の種類を表す code（`SOURCE-003` など）を出します。code は、版が変わっても同じ種類の失敗を指します。
- 存在しない ID の注釈、2 件の項目が持つ ID、見つからないか読めない結果ファイルは、失敗になります。
- 実装のない要件、試験のない要件、試験が失敗か skip の要件は、失敗になります。`results` を書いた場合は、試験の結果のない要件も失敗になります。
- 受け入れ条件がすべて試験以外の要件には、試験も結果も求めません（[試験以外で確かめる受け入れ条件](#試験以外で確かめる受け入れ条件)）。
- `coverage` を書いた場合、同じ不足はカバレッジの失敗として 1 回だけ出します。

要約には、全部の要件のうち、コードのある要件と試験のある要件の件数と割合を出します。端数は切り捨てるので、100% は全部そろった時だけです。試験以外で確かめる要件は、試験のある要件に数えず、件数を別に出します。

コードと試験の注釈は、要件か受け入れ条件の ID のほか、要件を満たす設計や細かい決めの ID を書いても、要件に結ばれます。試験以外で確かめる要件だけは、要件か受け入れ条件の ID を直接書いた試験だけを、試験として数えます。

試験の結果は、試験の題名か関数の名前にある ID（要件か、要件を満たす設計・細かい決めと、それぞれの受け入れ条件）で要件に結びます（[多言語の試験の照合](#多言語の試験の照合)）。`fragments` を書いた設定では、題名の ID は使わず、`@verifies` の付いた試験に結んだ結果で決めます（[試験の結果の結び方](#試験の結果の結び方)）。

`check --format json` は、同じ判定を 1 つの JSON で出します。要件ごとの判定（`met`: 済み、`partial`: 一部、`none`: 無し）と、件数と割合、失敗の code と場所を、CI で読めます。

`impact <ID>` は、影響する要件と注釈の位置を出力します。`fragments` を書いた設定では、コードの場所と試験の名前からも、結ばれた要件を引けます。

```bash
npx speckeeper impact src/order/total.ts:12   # その行のコードが結ばれた要件
npx speckeeper impact TestTotal               # 試験の題名（一番外の describe か it）か関数の名前
```

注釈の source に `contentPatterns` か独自の `scanner` を指定した場合は、存在しない ID を調べません。

### 8.7 Change Impact Analysis

#### IMPACT-700: Change Impact Analysis

Analyze and list impact scope when IDs change

- **IMPACT-700-01**: Analyze and list impact scope with speckeeper impact {ID} [test]
- **IMPACT-700-02**: Define relations between models and track associations [test]
- **IMPACT-700-03**: Reference depth (--depth) can be specified [test]
- **IMPACT-700-04**: Display impacted specs, components, and documents [test]

#### IMPACT-701: Inter-model Relations

Define relations between models to enable impact scope tracking

- **IMPACT-701-01**: Can define relations via relations property in model definition [test]
- **IMPACT-701-02**: Provides standard relation types [review]
- **IMPACT-701-03**: Relations are used as input for impact analysis [test]
- **IMPACT-701-04**: Define source/target model level constraints per relation type [test]
- **IMPACT-701-05**: Level violations and circular references can be detected by lint [test]

**Model Level Definition**

Models are classified into the following levels by abstraction (L0 is most abstract):

| Level | Perspective | Model Examples | Description |
|-------|-------------|----------------|-------------|
| L0 (Business+Domain) | Why / Problem space | UseCase, Actor, Term, Goal | Outcomes/values to achieve, business flows, terminology, business rules |
| L1 (Requirements) | What | Requirement, Constraint | Functional/non-functional requirements, constraints, acceptance criteria |
| L2 (Design) | How (Policy) | Component, Entity, ProcessFlow | Architecture, structure, domain model, policies |
| L3 (Detailed Design/Implementation) | How to build | Screen, APIRef, TableRef, IaCRef | Concrete screen/API/DB definitions, external SSOT references |

```
Abstract ◄───────────────────────────────────────────────────► Concrete
   L0                L1              L2                L3
Business+Domain → Requirements → Design (Policy) → Detailed Design/Implementation
   (Why)           (What)           (How)           (How to build)
```

**Relation Types and Level Constraints**

| Type | Source(A) | Target(B) | Level Constraint | Description |
|------|-----------|-----------|------------------|-------------|
| `implements` | L2,L3 | L1 | A.level > B.level | Design/implementation implements requirements |
| `satisfies` | L1,L2,L3 | L0,L1 | A.level >= B.level | Design satisfies business/requirements |
| `refines` | L1,L2,L3 | L0,L1 | A.level > B.level | Requirements refine business, design refines requirements |
| `verifies` | any | L0,L1 | - | Tests verify business/requirements |
| `verifiedBy` | any | L2,L3 | - | Spec is verified by test code |
| `dependsOn` | any | any | A.level >= B.level | Same level or concrete→abstract |
| `uses` | any | any | - | Runtime reference (no level constraint) |
| `includes` | any | any | same level | Inclusion within same level |
| `traces` | any | any | - | Bidirectional tracking (no level constraint) |
| `relatedTo` | any | any | - | General relation (no level constraint) |

**Prohibited Relation Patterns (Lint Error)**

| Pattern | Reason | Example |
|---------|--------|---------|
| Abstract→Concrete `implements` | Wrong direction | Requirement → Screen ❌ |
| Abstract→Concrete `satisfies` | Wrong direction | UseCase → Component ❌ |
| Abstract→Concrete `refines` | Wrong direction | UseCase → Screen ❌ |
| Circular reference | Infinite loop | A→B→C→A ❌ |
| Self-reference | Meaningless | A→A ❌ |

**Circular Reference Detection Rules**

Circular references are detected under the following conditions:

1. **Direct cycle**: A implements B, B implements A
2. **Indirect cycle**: A→B→C→A (any combination of one-way relation types; relatedTo and traces link both ways by definition and do not form a cycle)
3. **Level violation cycle**: Concrete→Abstract→Concrete (level returns)

```
Cycle patterns to detect:
┌─────────────────────────────────────────────────┐
│ Allowed: L0 ← L1 ← L2 ← L3 (one direction only)│
│                                                 │
│ Prohibited: L0 ← L1 ← L2 → L1 (level returns) │
│             └───────────────────┘               │
│                   cycle                         │
└─────────────────────────────────────────────────┘
```

**Impact Propagation Direction**

| Type | Direction | Description |
|------|-----------|-------------|
| `implements` | A change→Check B | Verify requirement satisfaction on implementation change |
| `satisfies` | B change→Update A | Update design on business/requirement change |
| `refines` | B change→Update A | Update detail on parent change |
| `verifies` | B change→Update A | Update tests on business/requirement change |
| `dependsOn` | B change→A impacted | Dependent impacted by dependency change |
| `uses` | B change→A impacted | User impacted by used change |
| `includes` | B change→A impacted | Whole impacted by part change |
| `traces` | Bidirectional | Detect tracked element changes |
| `relatedTo` | Bidirectional | Detect related element changes |

**Typical Relations Between Levels**

```
L0 (Business+Domain)      L1 (Requirements)    L2 (Design)          L3 (Detailed Design/Impl)
┌──────────┐             ┌──────────┐        ┌──────────┐        ┌──────────┐
│ UseCase  │◄────────────│Requirement│◄───────│Component │◄───────│  Screen  │
│          │   refines   │          │implements          │dependsOn│          │
└──────────┘             └──────────┘        └──────────┘        └──────────┘
     ▲                        ▲                   ▲                   │
     │traces                  │satisfies          │uses               │uses
     │                        │                   │                   ▼
┌──────────┐             ┌──────────┐        ┌──────────┐        ┌──────────┐
│  Actor   │             │Constraint │       │  Entity  │        │ APIRef   │
│  Term    │             │          │        │ProcessFlow│       │ TableRef │
│  Goal    │             │          │        │          │        │          │
└──────────┘             └──────────┘        └──────────┘        └──────────┘
   Why /                     What               How                How to
   Problem space                              (Policy)             build
```

> [Relation implementation](../src/core/relation.ts)

#### IMPACT-702: Verified-By / Verifies Relation Types

Add verifiedBy relation type (spec→test code) and redefine verifies (test code→implementation code) for semantic accuracy

- **IMPACT-702-01**: verifiedBy is added as RelationType with edge category "check" (spec→test code direction) [test]
- **IMPACT-702-02**: verifies is redefined as "test code tests implementation code" (test→implementation direction) [test]
- **IMPACT-702-03**: verifiedBy between speckeeper→speckeeper nodes produces a warning [test]
- **IMPACT-702-04**: Same source node can have both implements and verifiedBy edges, each verified independently [test]
- **IMPACT-702-05**: verifies (typically external→external) is recognized for traceability but not a checker generation target [test]

#### IMPACT-703: Edge Type-Specific Relation Schema

implements and verifiedBy relations have edge-type-specific schemas (ImplementsRelationSchema, VerifiedByRelationSchema) with additional properties beyond target ID

- **IMPACT-703-01**: implements and verifiedBy have edge-type-specific schemas with additional properties (path, target type, etc.) [test]
- **IMPACT-703-02**: Scaffold generates checker binding guidance comments when implements/verifiedBy edges are detected [test]
- **IMPACT-703-03**: Edge-type-specific relation schemas are provided by core; no manual definition needed in model definitions [test]

#### IMPACT-704: insights は、spec の関係を ExternalInsight の JSON で出す

`speckeeper insights` と `speckeeper/insight-provider` の SpeckeeperInsightProvider は、spec の関係を、種別・影響の伝わる向き・根拠の file と行を持つ辺と、spec の ID と file の対応にして ExternalInsight の形で出す。changedFiles か artifactIds を渡すと、それに掛かる辺だけに絞る。

- **IMPACT-704-01**: test/cli/insights.test.ts と test/external/insight-provider.test.ts の試験が成功する。 [test]

#### IMPACT-705: impact は、SSOT の要求の関係と、結ばれたコードと試験の場所を出す

設定に ssot の欄が在る時、`speckeeper impact <ID>` は、SSOT の Instance の関係もたどって影響する項目を挙げ、対象と影響する項目の ID（受け入れ条件の ID を含む）を名指す注釈の file と行を、実装か試験かの別とともに出す。ssot.fragments などの役の設定がある時は、check が読む断片と役の行から、その ID に結ばれたコードの断片（役 files と generated の file を含む）と試験の file と最初の行を出し、受け入れ条件を指す試験は、その条件を持つ項目の試験として出す。コードの場所と試験の名前から要求を引く向きは IMPACT-706 で定める。

- **IMPACT-705-01**: test/cli/check-ssot.test.ts の「impact lists the requirements that depend on the target and where annotations name them」と「impact keeps the relations of an Instance whose ID a spec of a model also has」の試験と、test/cli/impact.test.ts の「FR-018-01 lists the code and the tests of a requirement and of its design items, with ssot.fragments only」「lists each place once when sources read the same annotations」の試験が成功する。 [test]

#### IMPACT-706: impact は、コードの場所と試験の名前からも、紐づく要求を出す

ssot.fragments などの役の設定が在る時、`speckeeper impact` は、ID のほかに、コードの場所（`<file>:<行>`）と試験の名前を受ける。check が読む断片から、その行を含む一番内側の断片（クラスよりメソッドを先にし、直前のコメントの行を含む。files と generated の file は全体で 1 つ）か、その名前の試験を引き、名指す ID と、設計・細かい決め・受け入れ条件を通して届く要求の全部を、経由した ID とともに出す。その ID から先の影響は、ID を指定した時と同じく --depth と --direction に従って挙げる。

引き当ての順は、ID、コードの場所、試験の名前とする。ID を先にするのは、今までの指定の結果を変えないためである。ID と同じ題名の試験は、場所で指定する。file は今のフォルダからの相対の path と、出力に出る project の根からの path のどちらでもよい。

試験の名前は、一番外の題名か関数の名前（`Class.method` を含む）の全体の一致を先に見る。無い時は、実行の道具が書く形（`外の題名 > 中の題名`、Go の `TestX/case`）と、クラスや module を省いた名前で引く。同じ名前の試験が 2 つ以上在る時は、全部を出す。

どれにも当たらない時は終了コードを 1 にし、file が無い・check が読まない file である・行がどの断片にも入らない・その名前の試験が無い、の別を示す。役の設定の無い project では、ID だけを受ける。

- **IMPACT-706-01**: test/cli/impact-code.test.ts の「FR-018-02 lists the requirements of the block at %s」「takes a path relative to the current directory, and the path from the root that the outputs write」「follows the relations from the items of the block, as deep and in the direction that is asked for」「writes the block and its requirements in the text, and a label that is no ID in the diagram」の試験が成功する。 [test]
- **IMPACT-706-02**: test/cli/impact-code.test.ts の「lists the requirements of the tests of the name %s」「takes an ID before the name of a test, and keeps what it gives for an ID」の試験が成功する。 [test]
- **IMPACT-706-03**: test/cli/impact-code.test.ts の「says why a target is not found」「gives the message of an ID only, as before, in a project whose code is not read by fragments」の試験が成功する。 [test]

`check` の結果は次のとおりです。

- 失敗の行には、項目の ID の後に、失敗の種類を表す code（`SOURCE-003` など）を出します。code は、版が変わっても同じ種類の失敗を指します。
- 存在しない ID の注釈、2 件の項目が持つ ID、見つからないか読めない結果ファイルは、失敗になります。
- 実装のない要件、試験のない要件、試験が失敗か skip の要件は、失敗になります。`results` を書いた場合は、試験の結果のない要件も失敗になります。
- 受け入れ条件がすべて試験以外の要件には、試験も結果も求めません（[試験以外で確かめる受け入れ条件](#試験以外で確かめる受け入れ条件)）。
- `coverage` を書いた場合、同じ不足はカバレッジの失敗として 1 回だけ出します。

要約には、全部の要件のうち、コードのある要件と試験のある要件の件数と割合を出します。端数は切り捨てるので、100% は全部そろった時だけです。試験以外で確かめる要件は、試験のある要件に数えず、件数を別に出します。

コードと試験の注釈は、要件か受け入れ条件の ID のほか、要件を満たす設計や細かい決めの ID を書いても、要件に結ばれます。試験以外で確かめる要件だけは、要件か受け入れ条件の ID を直接書いた試験だけを、試験として数えます。

試験の結果は、試験の題名か関数の名前にある ID（要件か、要件を満たす設計・細かい決めと、それぞれの受け入れ条件）で要件に結びます（[多言語の試験の照合](#多言語の試験の照合)）。`fragments` を書いた設定では、題名の ID は使わず、`@verifies` の付いた試験に結んだ結果で決めます（[試験の結果の結び方](#試験の結果の結び方)）。

`check --format json` は、同じ判定を 1 つの JSON で出します。要件ごとの判定（`met`: 済み、`partial`: 一部、`none`: 無し）と、件数と割合、失敗の code と場所を、CI で読めます。

`impact <ID>` は、影響する要件と注釈の位置を出力します。`fragments` を書いた設定では、コードの場所と試験の名前からも、結ばれた要件を引けます。

```bash
npx speckeeper impact src/order/total.ts:12   # その行のコードが結ばれた要件
npx speckeeper impact TestTotal               # 試験の題名（一番外の describe か it）か関数の名前
```

注釈の source に `contentPatterns` か独自の `scanner` を指定した場合は、存在しない ID を調べません。

### 8.8 Artifact Export

#### EXPORT-800: Artifact Export (optional)

Output aggregated JSON for machine processing

- **EXPORT-800-01**: Can output aggregated JSON for machine processing (specs/index.json) [test]
- **EXPORT-800-02**: Can be used for future tool integration (dashboards, requirement lists, progress visualization) [review]

<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 9. Non-Functional Requirements

<!--@embedoc:ssot_output file="ssot/generated/requirement-nfr-chapter.md"-->
### 9.1 Execution Time

**PERFORMANCE-001: Command Execution Time**

lint/build/drift within 1 minute for typical requirement scale (~500 items), check within 2 minutes (depends on file count)

- lint/build/drift within 60 seconds for 500 requirements scale
- check within 120 seconds for 1000 files scale
- build within 5 seconds for 1000 requirements, 100 entities, 50 screens

### 9.2 Portability

**PORTABILITY-002: Node.js Compatibility**

Works on Node.js (LTS)

- Verified on Node.js 22 LTS
- Verified on Node.js 24 LTS

**PORTABILITY-003: Multi-OS Support**

Avoid OS dependencies and work on Linux/macOS

- Verified on Linux (Ubuntu)
- Verified on macOS
- Eliminate OS-dependent code such as path separators

**PORTABILITY-004: path の pattern を、1 つの規則で file に展開する**

設定・spec・呼び出し元の path の pattern（`*`・`?`・`[…]`・`**`・`{a,b}`）を、1 つの規則で file と folder に展開し、`/` 区切りの path を並べて返す。`.` で始まる名前は、pattern がその名前で `.` から始まる時だけ当たる。大文字と小文字は macOS と Windows で区別しない。拡張の glob（`@(…)` など）・`{1..3}`・`\` の escape は、文字のまま比べずに誤りにする。

### 9.3 Modifiability (Extensibility)

**EXTENSIBILITY-004: User-defined Models**

Users can define custom models by inheriting from Model base class

- Can define new models by inheriting from Model base class
- Can define model-specific schema, lint rules, and renderers
- Models registered in speckeeper.config.ts become targets of lint/build/check

**EXTENSIBILITY-005: Input Format Diversity**

Allow YAML/JSON input to lower participation barriers for non-developers

- Support TypeScript DSL input
- Support YAML format input
- Support JSON format input

**EXTENSIBILITY-006: Rule Extensibility**

Allow adding lint and check rules via plugin mechanism

- Custom lint rules can be added
- Custom check rules (external SSOT verification) can be added
- Rules are defined under Model._models/

### 9.4 Transparency

**TRANSPARENCY-007: Error Message Clarity**

Output errors showing requirement ID, file, and field name, providing messages that clearly show "why it failed"

- Errors include requirement ID/specification ID
- Errors include file path and line number (when possible)
- Errors include problematic field name
- Provide hints for fixes

### 9.5 Compatibility

**COMPATIBILITY-008: TypeScript Compatibility**

Type checking passes on TypeScript 5.0+

- Compiles successfully on TypeScript 5.0
- No type errors in strict mode

**COMPATIBILITY-009: ESM Support**

Provided in ES Modules format

- Can be imported via import statement
- Tree-shaking works

**COMPATIBILITY-010: 公開した名前を、消すと決めるまで残す**

package の入口（`speckeeper`・`speckeeper/dsl`・`speckeeper/insight-provider`・`speckeeper/ssot`）が公開した値と型の名前は、消すと決めるまで、同じ引数・返す値・型で公開する。製品の中で使わなくなった名前も残す。lint と同じ物を判定する関数は、判定を別に実装せず、lint の検査を呼ぶ。

- 公開版 0.21.1 の入口が公開した値と型の名前の全部を、同じ入口から公開する。
- 関係の段階・循環・登録簿の参照を判定する関数と、関係の種別の制約の表が、公開版 0.21.1 と同じ値を返す。

### 9.6 Deployability

**DEPLOYABILITY-010: npm Distribution**

Can be distributed as npm package

- Can publish package via npm publish
- Can install via npm install speckeeper

**DEPLOYABILITY-011: bin の bundle は、任意の依存の無い folder でも動く**

配布する `speckeeper` の bin（dist/speckeeper.bundle.mjs）は、任意の依存（@aaac/runtime）を導入していない folder でも起動し、LLM を呼ばない機能（--version・--show-prompt）が動く。

- test/bundle/isolation.test.ts の「starts without @aaac/runtime installed」と「constructs LLM prompt from isolated directory (--show-prompt)」の試験が成功する。

**DEPLOYABILITY-012: 版の番号は、package.json の version だけから取る**

--version・init が書く package.json の依存の版・insights の sourceVersion は、package.json の version を build の時に埋め込んだ値を使い、置いた場所に依らず同じ版を示す。

**DEPLOYABILITY-013: 依存の脆弱性の更新が、新しい脆弱性を入れない事を確かめる**

依存の更新の workflow は、repository の全部の lockfile の脆弱性を、更新の前と後で advisory の ID と lockfile の組で比べ、更新で増えた物が在れば失敗にし、残る物を一覧にする。

<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 10. Security Requirements

<!--@embedoc:ssot_text id="SPEC-109"-->
- Secrets embedded in repository are prohibited
- External links such as Runbook URLs are allowed, but must not include authentication information
- Care must be taken to prevent sensitive information from appearing in CI logs (configure to avoid exposing template contents)
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 11. Acceptance Criteria

<!--@embedoc:ssot_text id="SPEC-110"-->
Refer to `acceptanceCriteria` defined in each requirement (FR-*, NFR-*, CR-*).

Verification of acceptance criteria is automated with `speckeeper check --coverage`,
which confirms that acceptance criteria with `verificationMethod: test` are covered by `TestRef`.

```bash
# Check acceptance criteria coverage
npx speckeeper check --coverage
```

---

End of Document
<!--@embedoc:end-->
