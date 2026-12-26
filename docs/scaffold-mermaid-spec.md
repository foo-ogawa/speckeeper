# speckeeper scaffold: Mermaid Input Specification

<!--@embedoc:ssot_text id="SCAFFOLD-101"-->
The `speckeeper scaffold` command takes a mermaid flowchart describing a specification metamodel as input and auto-generates skeleton code for `design/_models/` and spec data files.

This document defines the format, constraints, and vocabulary of the mermaid flowchart accepted by scaffold.
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 1. Overall Structure

<!--@embedoc:ssot_text id="SCAFFOLD-102"-->
A Markdown file processed by scaffold must contain one or more mermaid code blocks. scaffold processes the first `flowchart` block found.

    ```mermaid
    flowchart TB
      Node definitions
      Edge definitions
      classDef / class definitions
    ```

- The direction specifier (`TB`, `LR`, etc.) is optional and does not affect scaffold behavior.
- The `graph` keyword is treated equivalently to `flowchart`.
- Lines starting with `%%` are ignored as comments.
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 2. Node Definitions

### 2.1 Syntax

<!--@embedoc:ssot_text id="SCAFFOLD-103"-->
```
ID[Label]
```

| Element | Required | Description |
|---------|----------|-------------|
| `ID` | Required | Alphanumeric characters and underscores. Must start with a letter or underscore |
| `[Label]` | Optional | Display text enclosed in square brackets. May contain any characters; a label with a `]` is written in double quotes (`ID["Orders [draft]"]`), as in Mermaid. If omitted, the ID is used as the label |

A label in double quotes is read without the quotes and holds no `"`. In a label without quotes, the first `]` is its end, as in Mermaid: scaffold warns when more text of the label follows (§8).
<!--@embedoc:end-->

### 2.2 Node Declaration Locations

<!--@embedoc:ssot_text id="SCAFFOLD-104"-->
Nodes may first appear within edge definitions. When the same ID appears multiple times, the first definition with a label takes precedence.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/scaffold/examples.md" region="node-declaration" fence="none"-->
```
AT -->|refines| FR[Functional Requirement]   %% FR label defined here
FR -->|satisfies| SR[System Requirement]     %% FR already defined, label ignored
```
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 3. Subgraph Definitions

<!--@embedoc:ssot_text id="SCAFFOLD-105"-->
Subgraphs determine the model level (L0–L3) for all nodes contained within them. The level is inferred from the subgraph label using keyword matching (case-insensitive). When the label has no keyword, or the subgraph has no label, the subgraph ID is matched the same way (`L1[Layer one]` gives L1). A title without brackets (`subgraph System Requirements`) is the ID, as in Mermaid.

| Subgraph Label Pattern | Inferred Level |
|------------------------|----------------|
| `L0`, `Business`, `Domain` | L0 |
| `L1`, `Requirements` | L1 |
| `L2`, `Design`, `Architecture` | L2 |
| `L3`, `Implementation`, `External` | L3 |
| (no subgraph, or no keyword) | L0 (default) |

`L0` to `L3` match as words of their own (`Level L2`, not `L20`), and the other keywords anywhere in the text. A text with the keywords of several levels has the first of them in this table.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/scaffold/examples.md" region="subgraphs" fence="none"-->
```
subgraph L0[Domain]
  TERM[Term]
  CDM[Conceptual Data Model]
end

subgraph L1[Requirements]
  SR[System Requirement]
  FR[Functional Requirement]
  NFR[Non-Functional Requirement]
  UC[Use Case]
end

subgraph L2[Design]
  LDM[Logical Data Model]
  AT[Acceptance Test]
end
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="SCAFFOLD-106"-->
Nested subgraphs are supported; the innermost subgraph determines the level.
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 4. Class Assignments

### 4.1 speckeeper-Managed Nodes

<!--@embedoc:ssot_text id="SCAFFOLD-107"-->
scaffold generates model files only for nodes explicitly declared as **speckeeper-managed** via `classDef` + `class`.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/scaffold/examples.md" region="managed-nodes" fence="none"-->
```
classDef speckeeper fill:#2563EB,stroke:#1D4ED8,color:#fff,stroke-width:2px
class TERM,SR,FR,NFR,CDM,UC,LDM,AT speckeeper
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="SCAFFOLD-108"-->
| Line | Required | Description |
|------|----------|-------------|
| `classDef speckeeper ...` | Required | CSS style definition. Style values are arbitrary |
| `class ID1,ID2,... speckeeper` | Required | Comma-separated list of speckeeper-managed node IDs |

- The class name must be `speckeeper`. scaffold filters by this class name.
- Nodes not listed in the `class` line are treated as "external nodes" and no model files are generated for them.
- In every `class` line, the node IDs follow the node ID rule (§2.1) and the class name consists of letters, digits, underscores and hyphens, starting with a letter or underscore. A `class` line that does not fit is not a class assignment and is ignored.
<!--@embedoc:end-->

### 4.2 Artifact Class Assignment

<!--@embedoc:ssot_text id="SCAFFOLD-109"-->
In addition to the `speckeeper` class, nodes can be assigned an **artifact class** that determines how they are grouped into model files.
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/scaffold/examples.md" region="artifact-classes" fence="none"-->
```
class FR,NFR requirement
class TERM term
class CDM,LDM entity
class SR systemRequirement
class UC useCase
class AT acceptanceTest
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="SCAFFOLD-110"-->
The artifact class controls three things:

1. **Model name**: PascalCase of the class name (e.g., `requirement` → `Requirement`, `acceptanceTest` → `AcceptanceTest`)
2. **File name**: kebab-case of the class name (e.g., `acceptanceTest` → `acceptance-test.ts`). The model name and the file name have the same words: a word begins after a `-` or a `_` and at a capital letter that follows a small one
3. **Node grouping**: Multiple nodes assigned the same class are consolidated into a single model file, with the level and the ID prefix of the first of them

Any class name that follows the class name rule (§4.1) is valid — there is no fixed registry. All artifact classes use the same base template (schema, lint rule stubs, exporter stubs).

If a speckeeper-managed node has no artifact class assigned, the node ID stands for the class: the model name and the file name follow the same rules (`MyNode` → `MyNode`, `my-node.ts`; `FR` → `Fr`, `fr.ts`).
<!--@embedoc:end-->

### 4.3 External Node Classes

<!--@embedoc:ssot_text id="SCAFFOLD-111"-->
Classes on external (non-speckeeper) nodes describe the external artifact in the diagram. scaffold generates no checker from them: which external SSOT `speckeeper check` reads is declared under `sources` in `speckeeper.config.ts` (see [Source configuration](../README.md#source-configuration)).

The one class scaffold reads on an external node is a test class: a node with the class `test`, `unit-test`, `integration-test`, `e2e-test` or any class that contains `test` is a test node for the `verifiedBy` check of §8.

| External Class | Matching entry under `sources` |
|----------------|--------------------------------|
| `openapi` | `{ type: 'openapi', paths: [...], relation: 'implements' }` |
| `sqlschema` | `{ type: 'ddl', paths: [...], relation: 'implements' }` |
| `test` | `{ type: 'annotation', paths: [...], relation: 'verifiedBy' }` |
<!--@embedoc:end-->

<!--@embedoc:test_example file="test/docs/readme/scaffold/examples.md" region="external-classes" fence="none"-->
```
class API openapi
class DDL sqlschema
class UT,IT,E2ET test
```
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 5. Edge Definitions

### 5.1 Syntax

<!--@embedoc:ssot_text id="SCAFFOLD-112"-->
```
SourceID -->|Label| TargetID[Label]
SourceID <-->|Label| TargetID[Label]
```

| Arrow | Name | Direction |
|-------|------|-----------|
| `-->` | Unidirectional | forward |
| `<-->` | Bidirectional | bidirectional |
| `--->`, `---->` | Unidirectional (long) | forward |
| `<--->`, `<---->` | Bidirectional (long) | bidirectional |
| `-.->` | Dotted unidirectional | forward |
| `==>` | Thick unidirectional | forward |

Labels (`|...|`) are optional, but scaffold takes the relation type from the label, so **labeling is strongly recommended**. An edge without a label at a speckeeper-managed node is not left out: scaffold warns and takes it as `relatedTo` (§8).
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 6. Edge Label Specification

### 6.1 Basic Rules

<!--@embedoc:ssot_text id="SCAFFOLD-113"-->
Labels on edges involving speckeeper-managed nodes (where at least one of source or target is speckeeper-managed) must be **strings matching speckeeper's `RELATION_TYPES`**.

Edges **between non-managed nodes only** may use any free-form label text.
<!--@embedoc:end-->

### 6.2 Available Labels (= speckeeper RELATION_TYPES)

<!--@embedoc:ssot_text id="SCAFFOLD-114"-->
**Category A: Lint (speckeeper ↔ speckeeper reference integrity)**

| Label | Arrow | Description |
|-------|-------|-------------|
| `refines` | `-->` | The lower-level source refines the higher-level target. Lint checks target existence + level constraint (source.level > target.level, target L0 or L1) |
| `relatedTo` | `<-->` | Bidirectional association. Lint checks target existence |
| `uses` | `-->` | Reference / dependency. Lint checks target existence |
| `dependsOn` | `-->` | Dependency. Lint checks target existence + level constraint (source.level >= target.level) |
| `satisfies` | `-->` | Satisfies a requirement. Lint checks target existence + level constraint (source.level >= target.level, target L0 or L1) |
| `includes` | `-->` | Parent contains child. Lint checks target existence + level constraint (source.level = target.level) |
| `traces` | `-->` | Derives target from source. Lint checks target existence |

**Category B: Check (speckeeper → external)**

| Label | Arrow | Description |
|-------|-------|-------------|
| `implements` | `-->` | Spec implemented as external artifact. `speckeeper check` scans it through a matching entry under `sources` (§7) |
| `verifiedBy` | `-->` | Spec verified by external test code. `speckeeper check` scans it through a matching entry under `sources` (§7) |

**Category C: External (no checker generated)**

| Label | Arrow | Description |
|-------|-------|-------------|
| `verifies` | `-->` | Test verifies implementation. Used between external nodes (external→external). No checker is generated |
<!--@embedoc:end-->

### 6.3 Labels Between Non-Managed Nodes (Free Text)

<!--@embedoc:ssot_text id="SCAFFOLD-115"-->
Edges between non-managed nodes may use any labels. scaffold does not validate these edges.

Commonly used external labels:

| Label | Example Usage |
|-------|---------------|
| `generate` | Auto-generation by external tools |
| `apply` | Application to external systems |
| `deploy` | Deployment |
<!--@embedoc:end-->

### 6.4 Label Normalization

<!--@embedoc:ssot_text id="SCAFFOLD-116"-->
For edges involving speckeeper-managed nodes, labels with modifiers are normalized using the following logic:

1. **Exact match**: Label matches a RelationType exactly (case-insensitive)
2. **Suffix match**: Label ends with a RelationType (longest match wins)
3. **Substring match**: Label contains a RelationType (longest match wins)
4. **Fallback**: If none of the above match, a warning is emitted and reference integrity lint is still applied
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 7. Checker Binding

<!-- @implements CHECK-1019 -->

<!--@embedoc:ssot_text id="SCAFFOLD-117"-->
When scaffold detects `implements` or `verifiedBy` edges from speckeeper-managed nodes to external nodes, it emits **checker binding guidance as a comment** in the generated model file: the edges of the model, and a reminder to declare a matching entry under `sources` in `speckeeper.config.ts` — its `type`, `paths` and `relation` — so that `speckeeper check` scans that external SSOT for the model's spec IDs. No separate `_checkers/` directory is generated, and no checker code is generated.

The check of each source is the global scan of `speckeeper check` (see [External SSOT Validation (check)](../README.md#external-ssot-validation-check)):

| Edge | Target | Entry under `sources` | What the check validates |
|------|--------|-----------------------|--------------------------|
| `implements` | OpenAPI document | `type: 'openapi'` | Existence (operationId, path segment, schema name, `x-spec-id`); with the model's `deepValidation`, structural (HTTP method) and type (parameter and response property types) |
| `implements` | DDL | `type: 'ddl'` | Existence (table name); with the model's `deepValidation`, structural (column names) and type (column type containment) |
| `verifiedBy` | Test code | `type: 'annotation'` | Existence (`@verifies` annotations in the test files) |
| `implements` / `verifiedBy` | Other artifact | A custom `type` with a `scanner` plugin | What the scanner finds |
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 8. scaffold Validation

<!--@embedoc:ssot_text id="SCAFFOLD-118"-->
At execution time, scaffold validates the mermaid diagram's consistency and emits diagnostic messages (warning/error).

| Rule | Severity | Condition |
|------|----------|-----------|
| Invalid label, or no label | warning | The label of an edge involving a speckeeper-managed node cannot be normalized to a RelationType, or the edge has no label. The edge is taken as `relatedTo` |
| Arrow direction mismatch | warning | `relatedTo` written with `-->`, or `refines` etc. written with `<-->` |
| `implements` between speckeeper nodes | warning | `implements` used between speckeeper → speckeeper (recommend `refines` etc.) |
| `verifiedBy` between speckeeper nodes | warning | `verifiedBy` used between speckeeper → speckeeper (should target external test nodes) |
| `verifiedBy` target is not a test node | warning | The target of `verifiedBy` has no test class (§4.3), its ID is none of `UT`, `IT`, `DUT`, `E2ET` and does not contain `TEST`, and its label does not contain `test` |
| `]` in a label without quotes | warning | More text and another `]` follow the first `]` of a node label (§2.1). The label is read up to the first one |
| No speckeeper-managed node declaration | error | No `class ... speckeeper` line exists |

Edges between non-managed nodes are not validated.
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 9. Generated Outputs

<!--@embedoc:ssot_text id="SCAFFOLD-119"-->
Files generated by scaffold:

| Path | Generation Condition | Content |
|------|---------------------|---------|
| `_models/<class>.ts` | Per artifact class (deduplicated) | Base model: schema, lint rule stubs (`requireField`), exporter stubs. Checker binding comments for `implements`/`verifiedBy` edges |
| `_models/index.ts` | Always | Re-exports all models + `allModels` array |
| `<class>.ts` | Per artifact class | Spec data file with `defineSpecs()` |
| `index.ts` | Always | Entry point with `mergeSpecs()` |
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 10. Complete Example

<!--@embedoc:test_example file="test/docs/readme/scaffold/examples.md" region="complete-example" fence="none"-->
```mermaid
flowchart TB
  subgraph L0[Domain]
    TERM[Term]
    CDM[Conceptual Data Model]
  end

  subgraph L1[Requirements]
    SR[System Requirement]
    FR[Functional Requirement]
    NFR[Non-Functional Requirement]
    UC[Use Case]
  end

  subgraph L2[Design]
    LDM[Logical Data Model]
    AT[Acceptance Test]
  end

  TERM <-->|relatedTo| SR
  TERM <-->|relatedTo| CDM
  FR -->|satisfies| SR
  NFR -->|satisfies| SR
  FR -->|satisfies| UC
  FR <-->|relatedTo| CDM
  UC -->|uses| CDM

  CDM -->|traces| LDM
  AT -->|refines| FR
  AT -->|refines| UC
  AT -->|refines| NFR

  UC -->|implements| API[API Spec]
  LDM -->|implements| DDL[DDL]
  FR -->|verifiedBy| UT[Unit Test]
  AT -->|verifiedBy| E2ET[E2E Test]

  DDL -->|generate| DBS[schema.sql]
  UT -->|verifies| API

  classDef speckeeper fill:#2563EB,stroke:#1D4ED8,color:#fff,stroke-width:2px
  class TERM,SR,FR,NFR,CDM,UC,LDM,AT speckeeper

  class TERM term
  class CDM,LDM entity
  class SR systemRequirement
  class FR,NFR requirement
  class UC useCase
  class AT acceptanceTest

  class API openapi
  class DDL sqlschema
  class UT,E2ET test
```
<!--@embedoc:end-->

<!--@embedoc:ssot_text id="SCAFFOLD-120"-->
From this diagram, scaffold generates the following:

**_models/**
- `term.ts` — TERM (level: L0)
- `entity.ts` — CDM, LDM (level: L0, that of CDM, the first of them). Contains the checker binding comment for `implements → DDL`
- `system-requirement.ts` — SR (level: L1)
- `requirement.ts` — FR, NFR (level: L1). Contains the checker binding comment for `verifiedBy → UT (Unit Test)`
- `use-case.ts` — UC (level: L1). Contains the checker binding comment for `implements → API (API Spec)`
- `acceptance-test.ts` — AT (level: L2). Contains the checker binding comment for `verifiedBy → E2ET (E2E Test)`
- `index.ts`

**Spec data files:**
- `term.ts`, `entity.ts`, `system-requirement.ts`, `requirement.ts`, `use-case.ts`, `acceptance-test.ts` — each with `defineSpecs()` calls
- `index.ts` — entry point with `mergeSpecs()`
<!--@embedoc:end-->

<!--@embedoc:thematic_break-->
---
<!--@embedoc:end-->

## 11. CLI Reference

<!--@embedoc:ssot_text id="SCAFFOLD-121"-->
```
speckeeper scaffold --source <path> [--output <dir>] [--force] [--dry-run] [--format <ts|yaml>]
```

| Option | Required | Default | Description |
|--------|----------|---------|-------------|
| `--source`, `-s` | Required | - | Path to the Markdown file containing a mermaid flowchart |
| `--output`, `-o` | Optional | `design/` | Output directory |
| `--force`, `-F` | Optional | false | Overwrite existing files |
| `--dry-run` | Optional | false | Print generated content to stdout without writing files |
| `--format` | Optional | `ts` | Format of the spec data files: `ts`, or `yaml`, which writes `<class>.yaml` and an `index.ts` that loads them. The model files are TypeScript in both |
<!--@embedoc:end-->
