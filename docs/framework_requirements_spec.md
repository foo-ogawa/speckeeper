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
To maximize consistency and review quality in requirements definition, architecture design, and high-level design (upstream), upstream artifacts are managed with **TypeScript models as SSOT**, and review documents are **automatically generated from TS**. Additionally, artifacts managed by existing tools/formats (OpenAPI, DDL, etc.) are treated as **external SSOT**, and **consistency checks** are performed with TS models.

Specifically:

- **Requirements definition** is maintained as structured data in TypeScript, generating Markdown
- **Logical architecture** is maintained as structured data in TypeScript
- **Conceptual model** (main entities/relations) is maintained as structured data in TypeScript
- **Screen specifications** (screen list/transitions/forms/states) are maintained as structured data in TypeScript
- **API specifications** (OpenAPI), **DB definitions** (DDL), etc. are directly managed as external SSOT, with **consistency checks** against TS models

Design artifacts (API specifications, screen specifications, DB schemas, etc.) and requirements are linked by ID, establishing a state where **artifact existence and consistency** can be mechanically checked.
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 2. Goals (Desired State)

<!--@embedoc:ssot_text id="SPEC-103"-->
- Requirements definition and design core can be managed with **TypeScript** as the source of truth (Single Source of Truth)
- **Logical architecture** can be modeled in TypeScript
- **Conceptual model** (Entity/Relation/key attributes) can be modeled in TypeScript
- **Screen specifications** (screen list/transitions/forms/states) can be modeled in TypeScript. speckeeper draws no diagram by itself: a project that needs one writes its template in an exporter ([Diagrams](model-guide.md#diagrams))
- The generated documents are **always reproducible from TS**, and CI fails if manual edits are mixed in
- **Consistency can be automatically checked** between **external SSOT** (OpenAPI and DDL) and TS models. A project adds a scanner for another format ([Custom scanners](../README.md#custom-scanners))
- Traceability from requirements → design artifacts (HLD: API specs/logical architecture/conceptual model/screen specs, LLD: schemas, etc.) can be reliably linked by ID
- **TBD allowance/prohibition** gates can be enforced according to phase (REQ/HLD/LLD/OPS)
- Requirements in areas prone to omission, such as monitoring requirements (CloudWatch) and data model requirements, can be **made mandatory through types** and inspected
- Object types for modeling targets (monitoring, conceptual model, screen specifications, security, etc.) are **extensible by designers**
- **Existing artifact formats** (OpenAPI, DDL, etc.) can be leveraged, coexisting with the ecosystem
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
- **External SSOT (External SSOT)**: Artifacts managed by existing tools/formats (OpenAPI, DDL, IaC, etc.). This framework does not generate them. Its built-in scanners check consistency against OpenAPI and DDL
- **External SSOT Reference (External SSOT Reference)**: Minimal interface for referencing external SSOT from TS models (ID, path, correspondence, etc.)
- **Model (Model)**: A unit of design information defined in TypeScript. Inherits from Model base class and has schema, lint rules, renderers, etc.
- **Design Artifact (Artifact)**: Design artifacts to satisfy requirements such as monitoring, Runbook, Dashboard, data schema, etc.
- **Concretization Slot (Concretization slot)**: Items to be filled in subsequent phases (allows TBD while having a deadline phase)
- **ID Linkage**: A mechanism that ensures componentId/entityId/requirementId from TS models appear in external SSOT, generated artifacts and implementation to connect design and implementation
- **Drift (drift)**: A state where docs//specs/ that should have been generated from TS have differences due to manual edits, etc.
- **Reconciliation (Reconciliation)**: Checks to bridge gaps between design and external SSOT/implementation (design consistency, external SSOT consistency, implementation existence verification)
- **User-defined Model (User-defined Model)**: Project-specific models defined by users inheriting from the Model base class. The standard way to use speckeeper
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 5. Stakeholders

<!--@embedoc:ssot_output file="ssot/generated/actor-list-human.md"-->
- 👤 **Requirements Engineer**: PO/PM/Business representative. Defines requirements and acceptance criteria in TS models and generates documentation
- 👤 **Design Engineer**: Architect/Development lead. Defines logical architecture and concept models in TS models and generates documentation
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
│   → Texts come from ssot/      │  │   - DDL                        │
│                                │  │   - Others by a custom scanner │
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
ssot/  # YAML specifications and their Contracts (source of truth) = upstream SSOT
├── instances/  # Specifications (one file for each model)
│   ├── functional-requirement.yaml  # Functional requirements
│   ├── nonfunctional-requirement.yaml  # Non-functional requirements
│   ├── constraint.yaml  # Constraints
│   ├── design-item.yaml  # Design items
│   ├── usecase.yaml  # Use cases
│   ├── actor.yaml  # Actors
│   ├── actor-component.yaml  # Actors in the architecture
│   ├── external-system.yaml  # External systems
│   ├── container.yaml  # Containers
│   ├── boundary.yaml  # System boundaries
│   ├── layer.yaml  # Architecture layers
│   ├── relation.yaml  # Relations between components
│   ├── entity.yaml  # Concept model (entities)
│   ├── term.yaml  # Glossary
│   ├── artifact.yaml  # Artifacts
│   ├── directory-entry.yaml  # Directory structure
│   ├── cli-command.yaml  # CLI command specifications
│   ├── test-ref.yaml  # Test definitions and requirement linkage
│   └── explanation.yaml  # Texts of the documents
├── contracts/  # Contracts of the models (schemas, relations, checks)
├── standard/  # Contracts that the package ships
├── renderers/  # Renderer Contracts and templates of the generated documents
├── models/  # The whole design and the list of the models
├── behaviors/  # Behaviors generated from the Contracts
└── generated/  # Generated sections that embedoc puts into docs/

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
| **SSOT** | `ssot/` | YAML specifications and their Contracts (source of truth) = requirement/design definitions | - |
| **Human-readable artifacts** | `docs/` | Markdown (for review) | Yes |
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

#### COMMON-108: scaffold reads the Mermaid flowcharts of Markdown

scaffold takes the flowcharts out of the mermaid code blocks of a Markdown file, and reads the direction, the IDs and the labels of the nodes (a node without a label where it comes first takes a later one; a label in double quotes is read with any characters, `]` and arrows included, without the quotes), the edges in one direction and in both with their labels, classDef, and the classes that are assigned. A line of class whose node ID or class name does not follow the rule of their characters is not read. `]` in a label without quotes ends the label, as in Mermaid, and when the label goes on after it, scaffold warns with the ID of the node and how to fix it. A Markdown file without a flowchart gives none.

- **COMMON-108-01**: The tests of test/scaffold/mermaid-parser.test.ts pass. [test]

#### COMMON-109: scaffold turns the label of an edge into a relation type, and warns for an edge that does not fit

scaffold turns the label of an edge into a relation type, in upper or lower case, and warns and takes relatedTo when the label of an edge at a managed node is that of no type or the edge has no label. The label of an edge between nodes that are not managed is not checked. It also warns when verifiedBy does not lead to a node of a test (one whose class, ID or label says that it is a test).

- **COMMON-109-01**: The tests "category helpers", "normalizeLabel" and "resolveEdges" of test/scaffold/edge-vocabulary.test.ts pass. [test]

#### COMMON-110: scaffold takes the level of a model from the title of its subgraph

scaffold takes the level of a model, L0 to L3, from the words of the title of the innermost subgraph that holds the node (in upper or lower case). When no word of the title matches, the words of the ID of the subgraph decide, and when there is no subgraph or no word of either matches, it is L0. The ID prefix of the model is the ID of the node in the same upper and lower case. A model of several nodes takes the level and the ID prefix of the first of them.

- **COMMON-110-01**: The tests "subgraph level inference", "idPrefix derivation" and "inferLevelFromSubgraph" of test/scaffold/template-registry.test.ts "the level of the nodes of a subgraph (section 3 of the specification)" of test/scaffold/mermaid-parser.test.ts, and "the complete example of the specification of scaffold" of test/docs/scaffold-spec.test.ts pass. [test]

#### COMMON-111: scaffold writes the data files of the specs in the form of --format

`scaffold --format yaml` writes the data of the specs to YAML files, and an entry index.ts that reads them by loadYamlDir. The default ts writes data in TypeScript and an index.ts with imports. The definitions of the models are TypeScript with either.

- **COMMON-111-01**: The tests of test/scaffold/yaml-format.test.ts pass. [test]

#### COMMON-112: new makes one file of an element with the ID of the next number

`speckeeper new <model ID>` makes the ID from the prefix of the model and the number after the highest one among the existing IDs of the same form (with as many digits as the highest ID, or 001 when there is none), and writes an element in TypeScript that compiles as it is. --name becomes the name of the element. It fails for the ID of a model that is not registered and for a file that is already there, which it does not overwrite.

- **COMMON-112-01**: The tests of test/cli/new.test.ts pass. [test]

#### COMMON-113: A combination of arguments that does not match the contract fails before the command runs

For an option that is not in the contract, an extra argument, a missing required argument or option, and options that cannot be used together, the CLI ends before the command runs with the exit code of an input error of the contract (2 for a command that declares 2, and 1 for the others). The ssot commands write the error in JSON. A repeatable option takes all values written after it and all values of its repetitions, in the order in which they are written.

- **COMMON-113-01**: The tests "options the contract does not declare", "invocations that leave out or combine what the contract constrains" and "several values after one repeated option" of test/cli/declared-values.test.ts pass. [test]

#### COMMON-114: The types of the common vocabulary are exported (for the priority and the link, the schema too)

The entry of the package exports the type and the schema of the priority (must, should, could and wont) and of the link to another element (its type, its ID and its display name), and only the type of a result of a check (severity, code, message, ID and suggestions) and of the lists of the models by kind.

### 8.2 External SSOT Reference

#### MODEL-200: External SSOT Reference

Can define references to external SSOT (OpenAPI, DDL, IaC, etc.). A reference names its target, and the built-in scanners read OpenAPI and DDL only

- **MODEL-200-01**: Provides basic interfaces for APIRef/TableRef/IaCRef/BatchRef [test]
- **MODEL-200-02**: Can set file path and identifier for referenced target [test]
- **MODEL-200-03**: Can associate with related components and entities [test]

| Reference | Target | What `check` compares |
|-----------|--------|------------------------|
| `APIRef` | OpenAPI | operationId existence, Entity consistency |
| `TableRef` | DDL, or a Prisma schema | Of a DDL, table existence and column consistency; a Prisma schema is not read |
| `IaCRef` | CloudFormation/Terraform | Nothing: the reference names the resource, and no built-in scanner reads the template |
| `BatchRef` | Step Functions/EventBridge | Nothing: the reference names the definition, and no built-in scanner reads it |

> [External SSOT Validation](../README.md#external-ssot-validation-check). A project can compare another format with a [custom scanner](../README.md#custom-scanners)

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

#### BUILD-303: The checks and the templates that the product runs are generated from the contracts in advance

The common checks of lint (the Contracts of contracts/) and the templates of the files that scaffold writes (the Renderer Contracts of renderers/scaffold/) are generated by `npm run ssot:generate` into src/ssot/generated and src/scaffold/generated and shipped in the package, and no Contract is interpreted at run time. `npm run ssot:check` fails when what is generated does not match the Contracts. Only what cannot be written in a contract is in TypeScript (input, output and external commands, calls of external runtimes, recursion and repetition until nothing changes, walking a value whose type is not known before run time, regular expressions on values of the run time, work whose cost grows too much in the language of the contracts, and work for which that language has no words).

- **BUILD-303-01**: npm run ssot:check ends without a difference. [demo]

#### BUILD-304: Only files whose content changed are written, and those created, updated and unchanged are counted

For a file that is generated, its folder is made when it is not there, and a file with the same content is not written. The result says which files were created, updated and unchanged, with their numbers.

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

#### LINT-403: lint gives its results in the forms text, json and github

`lint --format json` gives the numbers and all results in one JSON document, and does not cut a large result when it writes to a pipe. `--format github` makes each result one workflow command on one line, and escapes `%`, CR and LF in the message and the ID. With `--format json`, what the config of the project and the code of its models write to standard output goes to standard error.

- **LINT-403-01**: The tests "lint --format github writes one workflow command a finding" of test/cli/lint.test.ts and "writes the whole -f json report into a pipe when lint fails" of test/cli/config-load.test.ts pass. [test]
- **LINT-403-02**: The test "is the document alone in %s, and holds the text of the project without it" of test/utils/stdout.test.ts passes for lint. [test]

#### LINT-404: It is reported when the registered models have no spec at all

lint and check report on stderr when none of the registered models has a spec. It is no failure and does not count as a warning, and check goes on with the check of the sources.

- **LINT-404-01**: The test "a project whose registered models have no spec" of test/cli/verification.test.ts passes. [test]

#### LINT-405: A spec written in TypeScript is checked by the schema of its model

When a spec written in TypeScript does not match the schema of its model, lint gives an error of the rule schema, and does not give that spec to lintRules of the model. The data that the rules see is what was written, and not the result of the transforms of the schema. A spec of YAML and JSON is checked when it is loaded.

### 8.5 Drift Check

#### DRIFT-500: Drift Check

Detect if artifacts (docs/, specs/) have been manually edited

- **DRIFT-500-01**: After build execution, detect differences between generated docs//specs/ and committed files [test]
- **DRIFT-500-02**: Fail CI when differences are found [test]
- **DRIFT-500-03**: Output message prompting to "regenerate and commit" [test]
- **DRIFT-500-04**: Manual editing of artifacts is prohibited (detected by drift) [review]

### 8.6 External SSOT Consistency Check

#### CHECK-600: External SSOT Consistency Check

Verify consistency between TS models (external SSOT references) and external SSOT (OpenAPI, DDL, and any format that a project adds a scanner for)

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

The source path of a spec is the path that the sourcePath of the externalChecker of its model returns. A model whose specs hold no path returns a fixed path of its own

- **CHECK-1017-01**: When a spec holds a path, the sourcePath of its model returns that path [test]
- **CHECK-1017-02**: When the specs of a model hold no path, the sourcePath of the model returns one fixed path for all of them [test]

#### CHECK-1018: Minimal New Dependencies

node-sql-parser is the only external package added for the checkers, and it is included in the shipped files

- **CHECK-1018-01**: node-sql-parser is the only package added for the checkers. It is in devDependencies and not in dependencies [review]

#### CHECK-1019: Checker Documentation Accuracy

The README describes the sources of the global scan, the built-in scanners and their deep validation, and scaffold-mermaid-spec.md describes the entries under sources that the checker binding comments point to

- **CHECK-1019-01**: README checker table describes validation levels [review]
- **CHECK-1019-02**: scaffold-mermaid-spec.md Section 7 describes validation levels [review]

#### CHECK-606: A source annotation reads spec IDs from the annotations in comments

A source `annotation` reads the spec IDs after `@verifies`, `@implements` and `@traces`, in a comment of any form (`//`, `#`, `--`, `/* */` or `<!-- -->`), as a list separated by white space or commas, with the file and the line. An ID is read whole (`FR-1.2` is not `FR-1`), and a word with a `.` that is no spec ID ends the list. When the source has contentPatterns, they are used in place of the default forms, and the files of exclude are not read.

- **CHECK-606-01**: The tests of test/unit/annotation-checker.test.ts pass. [test]

#### CHECK-607: check --coverage passes or fails by the coverage that follows the relations and by the threshold

`check --coverage` takes a spec that is in a source as covered directly, and counts as covered too, step by step, a spec when all specs that point to it by the relations of coverage.transitiveRelations are covered. It compares this ratio, and those of coverageChecker of the models, without rounding, with coverage.threshold (80 by default), and fails when one is below it. It fails too when a type that is not in the config is named, and when targetModel of relationCoverage is neither a registered model nor a model of the specs. A registered model without a spec is 100%.

- **CHECK-607-01**: The test "computeTransitiveCoverage" of test/core/dsl/checkers.test.ts passes. [test]
- **CHECK-607-02**: The tests "check --coverage fails when it measures nothing or too little" of test/cli/check-sources.test.ts, and the tests of CHECK-604 of test/cli/verification.test.ts (the comparison without rounding, targetModel, and no source), pass. [test]

#### CHECK-608: lookupKeys of a model changes the name that is looked for in each type of source

For a type of source that lookupKeys of the model has, the sources are searched for that name and not for the ID of the spec, and what is found is given to the report and to the deep validation as a match of the ID of the spec. For a type without lookupKeys, the ID is searched for. When several specs have the same name, a match counts for all of them.

- **CHECK-608-01**: The tests "runGlobalScan with lookupKeyMap" of test/core/dsl/checkers.test.ts and "specs that share a lookup key" of test/cli/verification.test.ts pass. [test]

#### CHECK-609: check gives the same judgment as in text in JSON too

`check --format json` writes to standard output only one JSON document, in the form of the contract (components.schemas.CheckReport of cli-contract.yaml). The heading of the run and the notices go to standard error, and so does what the config of the project and the code of its models write to standard output. The failures, the warnings, the numbers and the exit code are made from the same judgment as in text, and are not counted again. A coverage of `--coverage` below the threshold is a failure that the text writes after the summary, so it is one error for each coverage (with `--strict`, one warning when there are only uncovered items), and the uncovered items are not one warning each and are all listed in coverage. The output without `--format` and that of text do not change.

Its head has the version of the tool and the commit (the commit that is checked out and the number of files with changes that are not in it, or null outside a git repository). Each failure and warning has separate fields for what found it, its severity, code, ID, field and message, and its places (the file and the line that the message names, and without one, the file and the line where its ID is written).

When the field ssot is there, it has how the coverage is counted (coverage.mode, or none without coverage), the values of coverage.criteria and coverage.evidence, the reason and the number of what reaches none when requireRequirementTrace is relaxed, the numbers and the ratios by kind and by language, and the judgment of each requirement. The ratios are not rounded (0 is only none and 100 only all; text writes them in 0.1% as in COVER-13), and are null when there is nothing to count. A kind without a binding of a Contract has `bound: false`, so that it is told from one where all of 0 are met.

There are three judgments of a requirement. met is one that has an implementation, and the test that it asks for (with results, a passed one) or, for a requirement verified otherwise than by a test, a record of every acceptance criterion, and, with coverage, has them in every language that it applies to, with a test of every acceptance criterion verified by test when criteria is error, and with every record that is asked for when evidence is error. none is one without an implementation, a test and a record. partial is what is between them.

- **CHECK-609-01**: In "says what the text says, in the form of the contract" of test/cli/check-json.test.ts, for a config without ssot, one without coverage, markers, results and an unknown mode, standard output is only JSON in the form of the contract, and the lines of the failures, the numbers and the exit code are those of text. The tests "is one JSON document when the config of the project writes to stdout, whose text goes to stderr" and "says a coverage below the threshold as one error, lists every item that is not covered, and counts what the text counts" pass. [test]
- **CHECK-609-02**: The tests "gives the verdict of each requirement, with its languages and its criteria", "counts by the results in the mode results, and by the annotations without coverage", "takes a language and a criterion without a test into the verdict, and the criterion only when it fails", "gives a share that is 0 for none only and 100 for all only" and "gives the methods of a criterion with several, and takes a record that one asks for into the verdict only when its lack fails" of test/cli/check-json.test.ts pass. [test]
- **CHECK-609-03**: The test "gives the commit and the number of the files that changed after it, and null outside a repository" of test/cli/check-json.test.ts passes. [test]
- **CHECK-609-04**: The tests of test/cli/check-json.test.ts whose names begin with "gives the places of an issue as fields" pass. [test]

The JSON of `check --format json` holds the verdict on each requirement (`met`, `partial` or `none`), the counts and the ratios, and the code and the place of each failure.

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

#### IMPACT-704: insights gives the relations of the specs in the JSON of ExternalInsight

`speckeeper insights` and SpeckeeperInsightProvider of `speckeeper/insight-provider` give the relations of the specs in the form of ExternalInsight, as edges with their type, the direction in which an impact goes, and the file and the line that they are based on, and as the files of the IDs of the specs. With changedFiles or artifactIds, only the edges at these are given.

- **IMPACT-704-01**: The tests of test/cli/insights.test.ts and test/external/insight-provider.test.ts pass. [test]

#### IMPACT-705: impact gives the relations of the requirements of the SSOT, and the places of the code and the tests tied to them

When the config has the field ssot, `speckeeper impact <ID>` follows the relations of the Instances of the SSOT too to list the impacted items, and gives the file and the line of the annotations that name the IDs of the target and the impacted items (the IDs of their acceptance criteria included), with whether each is an implementation or a test. With the settings of the roles such as ssot.fragments, it gives, from the fragments and the lines of the roles that check reads, the file and the first line of the code fragments (the files of files and generated included) and of the tests tied to the ID, and a test that names an acceptance criterion is given as a test of the item that holds it. The way from a place in the code and from the name of a test to the requirements is IMPACT-706. With `--format json`, what the config of the project and the code of its scanners write to standard output goes to standard error.

- **IMPACT-705-01**: The tests "impact lists the requirements that depend on the target and where annotations name them" and "impact keeps the relations of an Instance whose ID a spec of a model also has" of test/cli/check-ssot.test.ts, and "FR-018-01 lists the code and the tests of a requirement and of its design items, with ssot.fragments only" and "lists each place once when sources read the same annotations" of test/cli/impact.test.ts, pass. [test]
- **IMPACT-705-02**: The test "is the document alone in %s, and holds the text of the project without it" of test/utils/stdout.test.ts passes for impact. [test]

#### IMPACT-706: impact gives the requirements tied to a place in the code and to the name of a test too

With the settings of the roles such as ssot.fragments, `speckeeper impact` takes, besides an ID, a place in the code (`<file>:<line>`) and the name of a test. Among the fragments that check reads, it finds the innermost one with that line (a method before its class, with the lines of the comments right before it; a file of files and generated is one as a whole), or the tests of that name, and gives the IDs that it names and all requirements that it reaches through design items, decisions and acceptance criteria, with the IDs on the way. The impact from these IDs follows --depth and --direction, as it does for an ID.

An ID comes first, then a place in the code, then the name of a test. An ID comes first so that what was given before gives the same result. A test whose title is an ID is given by its place. The file may be a path relative to the current directory or the path from the root of the project that the outputs have.

The name of a test is compared first with the whole outermost title or name of the function (`Class.method` included). Without a match, the titles in the form that a runner writes (`outer title > inner title`) are looked at from the outermost, and the first match is taken, then the function of `TestX/case` of Go, and last the name without its class or module. When two or more tests have the same name, all of them are given.

When nothing matches, the exit code is 1, and it says whether there is no such file, check does not read the file, the line is in no fragment, or no test has that name. In a project without the settings of the roles, only an ID is taken.

- **IMPACT-706-01**: The tests "FR-018-02 lists the requirements of the block at %s", "takes a path relative to the current directory, and the path from the root that the outputs write", "follows the relations from the items of the block, as deep and in the direction that is asked for" and "writes the block and its requirements in the text, and a label that is no ID in the diagram" of test/cli/impact-code.test.ts pass. [test]
- **IMPACT-706-02**: The tests "lists the requirements of the tests of the name %s" and "takes an ID before the name of a test, and keeps what it gives for an ID" of test/cli/impact-code.test.ts pass. [test]
- **IMPACT-706-03**: The tests "says why a target is not found" and "gives the message of an ID only, as before, in a project whose code is not read by fragments" of test/cli/impact-code.test.ts pass. [test]

`impact <ID>` prints the affected requirements and the places of the annotations. With `fragments`, a place in the code or the name of a test finds the linked requirements too.

```bash
npx speckeeper impact src/order/total.ts:12   # the requirements that the code of this line is linked to
npx speckeeper impact TestTotal               # the title of a test (its outermost describe or it), or the name of its function
```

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

**PORTABILITY-004: The patterns of paths are expanded into files by one set of rules**

A pattern of paths of the config, of a spec or of a caller (`*`, `?`, `[…]`, `**` and `{a,b}`) is expanded into files and folders by one set of rules, and the paths are returned in order with `/` as the separator. A call that reads the content (paths of sources, results of ssot, and the search for test files) leaves the folders that match out. A pattern that leaves no file is taken as a pattern without files. A name that begins with `.` matches only when the pattern begins with `.` in that name. Upper and lower case are the same on macOS and Windows. An extended glob (such as `@(…)`), `{1..3}` and an escape by `\` are errors, and are not compared as they are.

- In "a pattern of sources that also names folders" of test/cli/check-sources.test.ts, a pattern that matches files and folders passes without the folders, and one that matches only folders fails.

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

**COMPATIBILITY-010: Published names stay until their removal is decided**

The names of the values and the types that the entries of the package (`speckeeper`, `speckeeper/dsl`, `speckeeper/insight-provider` and `speckeeper/ssot`) export stay exported with the same arguments, return values and types until their removal is decided. A name that the product itself no longer uses stays too. A function that judges the same thing as lint calls the check of lint and does not implement the judgment again.

- All names of the values and the types that the entries of the published version 0.21.1 export are exported from the same entries.
- The functions that judge the levels of relations, their cycles and the references of the registry, and the table of the constraints of each relation type, return the same values as in the published version 0.21.1.

### 9.6 Deployability

**DEPLOYABILITY-010: npm Distribution**

Can be distributed as npm package

- Can publish package via npm publish
- Can install via npm install speckeeper

**DEPLOYABILITY-011: The bundle of the bin runs in a folder without the optional dependencies too**

The shipped bin of `speckeeper` (dist/speckeeper.bundle.mjs) starts in a folder without the optional dependency (@aaac/runtime) too, and what calls no LLM (--version and --show-prompt) runs.

- The tests "starts without @aaac/runtime installed" and "constructs LLM prompt from isolated directory (--show-prompt)" of test/bundle/isolation.test.ts pass.

**DEPLOYABILITY-012: The version number comes only from version of package.json**

--version, the version of the dependency in the package.json that init writes, and sourceVersion of insights use the value of version of package.json that the build embeds, and give the same version wherever they are placed.

**DEPLOYABILITY-013: An update of dependencies for a vulnerability is checked to bring in no new vulnerability**

The workflow that updates the dependencies compares the vulnerabilities of all lockfiles of the repository before and after the update, by the pairs of the ID of an advisory and a lockfile, fails when the update added one, and lists those that remain.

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
